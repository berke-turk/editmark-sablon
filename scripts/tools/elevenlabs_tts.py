"""ElevenLabs seslendirme: sahneye zamanlı VO planı -> tek WAV + cümle/kelime zaman çizelgesi. Bağımlılıksız (urllib).

Anahtar: .env > ELEVENLABS_API_KEY (yalnız .env'de; çıktıya/loga yazılmaz).
  python elevenlabs_tts.py --list-voices                         # Türkçe için uygun sesleri listele
  python elevenlabs_tts.py vo_plan.json media/vo.wav --whole [--voice <id>] [--model eleven_multilingual_v2] [--duration 30]
vo_plan.json: {"voice": "<id>", "lines": [{"text": "...", "at": 0.4, "maxDur": 2.2}, ...]}
  at     = cümlenin videoda başlayacağı saniye (beat başı); maxDur aşılırsa uyarı verir (VO sahneye sığmıyor).
Çıktı: <wav> (24 kHz mono 16-bit, toplam --duration sn) + <wav>.timeline.json
  [{"i", "text", "start", "end", "words": [{"word", "start", "end"}]}]
Her cümle ayrı istek: previous_text/next_text verilir ki tonlama cümleler arası kopmasın.
"""
import argparse
import base64
import json
import sys
import urllib.request
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
API = "https://api.elevenlabs.io/v1"
RATE = 24000  # pcm_44100 yalnız Pro planda; 24 kHz tüm planlarda (VO için yeterli, Premiere yeniden örnekler)


def api_key():
    env = ROOT / ".env"
    for line in env.read_text(encoding="utf-8").splitlines() if env.exists() else []:
        if line.startswith("ELEVENLABS_API_KEY=") and line.split("=", 1)[1].strip():
            return line.split("=", 1)[1].strip()
    sys.exit("ELEVENLABS_API_KEY .env içinde yok — https://elevenlabs.io/app/settings/api-keys adresinden alıp .env'e ekle.")


def call(path, key, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None,
                                 headers={"xi-api-key": key, "Content-Type": "application/json"},
                                 method="POST" if body else "GET")
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")


def fade(pcm, fin=0.008, fout=0.04):
    """16-bit mono PCM'e kısa fade-in/out: cümle sınırında tık/ani kesik olmasın."""
    import array
    s = array.array("h", pcm)
    n_in, n_out = int(RATE * fin), int(RATE * fout)
    for k in range(min(n_in, len(s))):
        s[k] = int(s[k] * k / n_in)
    for k in range(min(n_out, len(s))):
        s[-1 - k] = int(s[-1 - k] * k / n_out)
    return s.tobytes()


def words_from_alignment(al, offset):
    chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    words, cur, ws = [], "", None
    for c, s, e in zip(chars, st, en):
        if c.isspace():
            if cur:
                words.append({"word": cur, "start": round(offset + ws, 3), "end": round(offset + we, 3)})
            cur, ws = "", None
            continue
        if ws is None:
            ws = s
        cur, we = cur + c, e
    if cur:
        words.append({"word": cur, "start": round(offset + ws, 3), "end": round(offset + we, 3)})
    return words


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plan", nargs="?")
    ap.add_argument("output", nargs="?")
    ap.add_argument("--voice")
    ap.add_argument("--model", default="eleven_multilingual_v2")
    ap.add_argument("--duration", type=float, default=0, help="toplam WAV süresi (0 = son cümle + 1 sn)")
    ap.add_argument("--stability", type=float, default=0.45)
    ap.add_argument("--style", type=float, default=0.25)
    ap.add_argument("--speed", type=float, default=1.0, help="0.7–1.2 (reklamda 1.05–1.1)")
    ap.add_argument("--whole", action="store_true", help="tüm metni tek seferde oku, cümlelere bölüp sahnelere yerleştir (önerilen)")
    ap.add_argument("--list-voices", action="store_true")
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    key = api_key()

    if a.list_voices:
        for v in call("/voices", key)["voices"]:
            lab = v.get("labels") or {}
            print(f"{v['voice_id']}  {v['name']:<24} {lab.get('gender', ''):<7} {lab.get('accent', ''):<12} "
                  f"{lab.get('age', ''):<12} {lab.get('use_case', '')}")
        return
    if not (a.plan and a.output):
        ap.error("plan ve output gerekli")

    plan = json.loads(Path(a.plan).read_text(encoding="utf-8"))
    voice = a.voice or plan.get("voice")
    if not voice:
        sys.exit("ses yok: --voice <id> ya da plan.voice (liste: --list-voices)")
    lines = plan["lines"]
    # Telaffuz sözlüğü: ekranda/altyazıda yazım korunur, sese fonetik hali gider (uzun anahtar önce).
    # ör. {"ABC App": "A Be Ce Ep"} — kısaltmaları model harf harf/yanlış okur.
    pron = sorted((plan.get("pron") or {}).items(), key=lambda kv: -len(kv[0]))

    def spoken(text):
        for k, v in pron:
            text = text.replace(k, v)
        return text

    timeline, clips = [], []

    def place(i, ln, pcm, words):
        dur = len(pcm) / (RATE * 2)
        at = float(ln["at"])
        if ln.get("maxDur") and dur > ln["maxDur"]:
            print(f"UYARI satır {i + 1}: {dur:.2f} sn > maxDur {ln['maxDur']} — metni kısalt")
        if timeline and at < timeline[-1]["end"]:
            print(f"UYARI satır {i + 1}: önceki cümleyle çakışıyor ({at} < {timeline[-1]['end']})")
        timeline.append({"i": i + 1, "text": ln["text"], "start": round(at, 3), "end": round(at + dur, 3), "words": words})
        clips.append((at, pcm))
        print(f"{i + 1:>2}. {at:6.2f}–{at + dur:6.2f}  {ln['text']}")

    if a.whole:
        # Tek parça anlatım: tüm metin tek istekte okunur (ton/tempo/enerji kopmaz), sonra karakter zamanlarıyla
        # her cümle kendi sınırından kesilip sahnesinin başına (at) yerleştirilir.
        parts, pos, sep = [], 0, " "
        for ln in lines:
            t = spoken(ln["text"])
            parts.append((pos, pos + len(t)))
            pos += len(t) + len(sep)
        full = sep.join(spoken(ln["text"]) for ln in lines)
        body = {"text": full, "model_id": a.model,
                "voice_settings": {"stability": a.stability, "similarity_boost": 0.8, "style": a.style,
                                   "use_speaker_boost": True, "speed": a.speed}}
        r = call(f"/text-to-speech/{voice}/with-timestamps?output_format=pcm_{RATE}", key, body)
        raw = base64.b64decode(r["audio_base64"])
        al = r["alignment"]
        if len(al["characters"]) != len(full):
            sys.exit(f"hizalama uzunluğu metinle uyuşmuyor ({len(al['characters'])} ≠ {len(full)})")
        cst, cet = al["character_start_times_seconds"], al["character_end_times_seconds"]
        total_raw = len(raw) / (RATE * 2)
        for i, ln in enumerate(lines):
            s0, s1 = parts[i]
            st, en = cst[s0], cet[s1 - 1]
            nxt = cst[parts[i + 1][0]] if i + 1 < len(lines) else total_raw
            a0, a1 = max(0.0, st - 0.03), min(nxt - 0.02, en + 0.15)  # nefes payı, sonraki cümleye taşmadan
            pcm = fade(raw[int(a0 * RATE) * 2:int(a1 * RATE) * 2])
            sub = {"characters": al["characters"][s0:s1], "character_start_times_seconds": cst[s0:s1],
                   "character_end_times_seconds": cet[s0:s1]}
            place(i, ln, pcm, words_from_alignment(sub, float(ln["at"]) - a0))
        lines_iter = []
    else:
        lines_iter = lines
    for i, ln in enumerate(lines_iter):
        body = {"text": spoken(ln["text"]), "model_id": a.model,
                "voice_settings": {"stability": a.stability, "similarity_boost": 0.8, "style": a.style,
                                   "use_speaker_boost": True, "speed": a.speed}}
        # Yalnız önceki cümle bağlam: next_text verince model sonraki cümleye kayıp hece ekleyip kesiliyordu
        # ("İsegecep-em…"). Tonlama sürekliliği için previous_text yeterli.
        if i > 0 and a.model != "eleven_v3":  # v3 previous/next_text desteklemiyor (HTTP 400 unsupported_model)
            body["previous_text"] = spoken(lines[i - 1]["text"])
        r = call(f"/text-to-speech/{voice}/with-timestamps?output_format=pcm_{RATE}", key, body)
        pcm = fade(base64.b64decode(r["audio_base64"]))
        place(i, ln, pcm, words_from_alignment(r.get("normalized_alignment") or r["alignment"], float(ln["at"])))

    total = a.duration or (timeline[-1]["end"] + 1.0)
    buf = bytearray(int(total * RATE) * 2)
    for at, pcm in clips:  # sessiz tampona yerleştir (çakışmada sonraki üstüne yazar)
        o = int(at * RATE) * 2
        buf[o:o + len(pcm)] = pcm[:max(0, len(buf) - o)]
    out = Path(a.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(RATE)
        wf.writeframes(bytes(buf))
    out.with_suffix(".timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"OK {out} | {len(lines)} cümle | {total:.2f} sn")


if __name__ == "__main__":
    main()
