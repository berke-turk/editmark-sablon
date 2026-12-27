"""Geniş aralıkla üretilmiş VO'yu (elevenlabs_tts.py --whole, at = i*9 gibi) cümleleri sıkı dizerek yeniden yerleştirir.

Cümle süreleri önceden bilinmediği için önce bol aralıkla okut, sonra bununla diz — ikinci API çağrısı (kredi) gerekmez.
  python vo_repack.py <raw.wav> <raw.wav.timeline.json> <out.wav> [--lead 0.3] [--gap 0.35] [--tail 1.2] [--gaps 7-10:0.22]
--gaps: "satırAralığı:sn" virgülle; o satırların ÖNÜNDEKİ boşluğu değiştirir (liste/sayım ritmi için kısa).
Çıktı: <out.wav> (aynı örnekleme) + <out.wav uzantısız>.timeline.json  (kelime zamanları kaydırılmış).
"""
import argparse
import json
import wave
from pathlib import Path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("raw")
    ap.add_argument("timeline")
    ap.add_argument("out")
    ap.add_argument("--lead", type=float, default=0.3)
    ap.add_argument("--gap", type=float, default=0.35)
    ap.add_argument("--tail", type=float, default=1.2)
    ap.add_argument("--gaps", default="")
    a = ap.parse_args()

    over = {}
    for part in filter(None, a.gaps.split(",")):
        rng, sec = part.split(":")
        lo, hi = (rng.split("-") + [rng])[:2]
        for i in range(int(lo), int(hi) + 1):
            over[i] = float(sec)

    with wave.open(a.raw, "rb") as w:
        rate, width, ch = w.getframerate(), w.getsampwidth(), w.getnchannels()
        pcm = w.readframes(w.getnframes())
    bps = width * ch
    tl = json.loads(Path(a.timeline).read_text(encoding="utf-8"))

    out, pos, new = bytearray(), a.lead, []
    out += b"\x00" * (int(a.lead * rate) * bps)
    pre, post = 0.03, 0.06  # nefes/sönüm payı
    for k, ln in enumerate(tl):
        if k:
            gap = over.get(ln["i"], a.gap)
            out += b"\x00" * (int(gap * rate) * bps)
            pos += gap
        s0, s1 = max(0.0, ln["start"] - pre), ln["end"] + post
        chunk = pcm[int(s0 * rate) * bps:int(s1 * rate) * bps]
        shift = pos - s0
        new.append({"i": ln["i"], "text": ln["text"], "start": round(ln["start"] + shift, 3),
                    "end": round(ln["end"] + shift, 3),
                    "words": [{"word": x["word"], "start": round(x["start"] + shift, 3), "end": round(x["end"] + shift, 3)}
                              for x in ln.get("words", [])]})
        out += chunk
        pos += len(chunk) / (rate * bps)
    out += b"\x00" * (int(a.tail * rate) * bps)

    with wave.open(a.out, "wb") as w:
        w.setnchannels(ch)
        w.setsampwidth(width)
        w.setframerate(rate)
        w.writeframes(bytes(out))
    tlp = Path(a.out).with_suffix(".timeline.json")
    tlp.write_text(json.dumps(new, ensure_ascii=False, indent=1), encoding="utf-8")
    for ln in new:
        print(f"{ln['i']:>2}. {ln['start']:6.2f}–{ln['end']:6.2f}  {ln['text'][:60]}")
    print(f"OK {a.out} | {len(out) / (rate * bps):.2f} sn")


if __name__ == "__main__":
    main()
