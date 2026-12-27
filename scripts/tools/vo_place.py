"""Dışarıda üretilmiş tek parça seslendirmeyi (ör. ElevenLabs sitesi, kullanıcı kaydı) sahnelere yerleştirir.

Önce kelime zamanları:  & scripts/tools/transcribe.ps1 -InputFile media/vo_x.mp3 -Out subs/vo_x.srt   (→ subs/vo_x.words.json)
Sonra:                  python vo_place.py media/vo_x.mp3 subs/vo_x.words.json vo_plan.json media/vo_x_placed.wav [--duration 30]
Eşleme: Whisper cümleleri (. ! ? ile biten) plan satırlarına sırayla dağıtılır; bir plan satırı kaç cümle içeriyorsa
(ör. "…cebinizde. Hemen indirin." = 2) o kadar Whisper cümlesi alır. Kesim sessiz aralardan yapılır (önceki/sonraki
cümleye taşmadan nefes payı), her satır plan'daki `at` saniyesine konur. Çıktı 48 kHz mono 16-bit + .timeline.json.
Ses hızlandırılmaz/yavaşlatılmaz; sığmayan satır için UYARI verir → `at`'ı sahne içinde kaydır ya da metni kısalt.
"""
import argparse
import json
import re
import subprocess
import sys
import wave
from pathlib import Path

RATE = 48000


def decode(path):
    """ffmpeg ile 48 kHz mono s16le ham PCM (kapak görseli vb. video akışları atlanır)."""
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-ac", "1", "-ar", str(RATE),
                        "-f", "s16le", "-"], capture_output=True, check=True)
    return p.stdout


def fade(pcm, fin=0.01, fout=0.05):
    import array
    s = array.array("h", pcm)
    n_in, n_out = int(RATE * fin), int(RATE * fout)
    for k in range(min(n_in, len(s))):
        s[k] = int(s[k] * k / n_in)
    for k in range(min(n_out, len(s))):
        s[-1 - k] = int(s[-1 - k] * k / n_out)
    return s.tobytes()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("words")
    ap.add_argument("plan")
    ap.add_argument("output")
    ap.add_argument("--duration", type=float, default=30)
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    words = json.loads(Path(a.words).read_text(encoding="utf-8"))
    lines = json.loads(Path(a.plan).read_text(encoding="utf-8"))["lines"]

    sents, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[.!?…]\s*$", w["word"].strip()):
            sents.append(cur)
            cur = []
    if cur:
        sents.append(cur)
    need = [max(1, len(re.findall(r"[.!?…]", ln["text"]))) for ln in lines]
    if sum(need) != len(sents):
        print("Whisper cümleleri:")
        for s in sents:
            print("  ", "".join(w["word"] for w in s).strip())
        sys.exit(f"eşleşmedi: plan {sum(need)} cümle bekliyor, kayıtta {len(sents)} cümle var")

    groups, k = [], 0
    for n in need:
        g = [w for s in sents[k:k + n] for w in s]
        groups.append(g)
        k += n

    raw = decode(a.audio)
    total_raw = len(raw) / (RATE * 2)
    buf = bytearray(int(a.duration * RATE) * 2)
    timeline, warn = [], 0
    for i, (ln, g) in enumerate(zip(lines, groups)):
        st, en = g[0]["start"], g[-1]["end"]
        prev_en = groups[i - 1][-1]["end"] if i else 0.0
        nxt_st = groups[i + 1][0]["start"] if i + 1 < len(groups) else total_raw
        a0 = max(0.0, st - min(0.08, (st - prev_en) / 2))
        a1 = min(total_raw, en + min(0.3, (nxt_st - en) / 2))  # Whisper bitişi erken olabilir → nefes payı
        pcm = fade(raw[int(a0 * RATE) * 2:int(a1 * RATE) * 2])
        at, dur = float(ln["at"]), len(pcm) / (RATE * 2)
        if ln.get("maxDur") and dur > ln["maxDur"] + 0.05:
            print(f"UYARI satır {i + 1}: {dur:.2f} sn > maxDur {ln['maxDur']}"); warn += 1
        if timeline and at < timeline[-1]["end"]:
            print(f"UYARI satır {i + 1}: önceki satırla çakışıyor ({at} < {timeline[-1]['end']})"); warn += 1
        if at + dur > a.duration:
            print(f"UYARI satır {i + 1}: video sonunu aşıyor ({at + dur:.2f} > {a.duration})"); warn += 1
        o = int(at * RATE) * 2
        buf[o:o + len(pcm)] = pcm[:max(0, len(buf) - o)]
        timeline.append({"i": i + 1, "text": ln["text"], "src": [round(a0, 3), round(a1, 3)],
                         "start": round(at, 3), "end": round(at + dur, 3),
                         "words": [{"word": w["word"].strip(), "start": round(at + w["start"] - a0, 3),
                                    "end": round(at + w["end"] - a0, 3)} for w in g]})
        print(f"{i + 1:>2}. {at:6.2f}–{at + dur:6.2f}  (kayıt {a0:5.2f}–{a1:5.2f})  {''.join(w['word'] for w in g).strip()}")

    out = Path(a.output)
    with wave.open(str(out), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(RATE)
        wf.writeframes(bytes(buf))
    out.with_suffix(".timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"OK {out} | {len(lines)} satır | {warn} uyarı")


if __name__ == "__main__":
    main()
