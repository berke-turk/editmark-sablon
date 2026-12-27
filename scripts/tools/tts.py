"""editmark yer tutucu seslendirme: satır başına bir cümle -> tek WAV + cümle zaman çizelgesi (lokal Piper).

tools/whisper/.venv python'u ile:
  python tts.py <metin.txt> <cikti.wav> [--voice tr_TR-dfki-medium] [--gap 0.45] [--lead 0.6] [--speed 1.0]
Çıktı: <cikti.wav> + <cikti>.timeline.json  [{"i":1,"text":..,"start":s,"end":s}, ...]
Her cümle ayrı sentezlenip araya sabit sessizlik konur → beat zamanları kesin bilinir (hizalama tahmini yok).
"""
import argparse
import json
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
VOICES = ROOT / "tools" / "piper" / "voices"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("text")
    ap.add_argument("output")
    ap.add_argument("--voice", default="tr_TR-dfki-medium")
    ap.add_argument("--gap", type=float, default=0.45, help="cümleler arası sessizlik (sn)")
    ap.add_argument("--lead", type=float, default=0.6, help="baştaki sessizlik (sn) — hook görseli için")
    ap.add_argument("--speed", type=float, default=1.0, help=">1 daha yavaş (Piper length_scale)")
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    from piper import PiperVoice, SynthesisConfig

    voice = PiperVoice.load(str(VOICES / f"{a.voice}.onnx"))
    cfg = SynthesisConfig(length_scale=a.speed)
    lines = [l.strip() for l in Path(a.text).read_text(encoding="utf-8").splitlines() if l.strip()]

    rate, frames, timeline, t = None, bytearray(), [], 0.0
    tmp = Path(a.output).with_suffix(".part.wav")
    for i, line in enumerate(lines, 1):
        with wave.open(str(tmp), "wb") as wf:
            voice.synthesize_wav(line, wf, syn_config=cfg)
        with wave.open(str(tmp), "rb") as rf:
            rate, width, ch = rf.getframerate(), rf.getsampwidth(), rf.getnchannels()
            pcm = rf.readframes(rf.getnframes())
        silence = bytes(int(rate * (a.lead if i == 1 else a.gap)) * width * ch)
        frames += silence
        t += len(silence) / (rate * width * ch)
        dur = len(pcm) / (rate * width * ch)
        timeline.append({"i": i, "text": line, "start": round(t, 3), "end": round(t + dur, 3)})
        frames += pcm
        t += dur
    frames += bytes(int(rate * 1.0) * width * ch)  # sonda 1 sn nefes
    tmp.unlink(missing_ok=True)

    out = Path(a.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out), "wb") as wf:
        wf.setnchannels(ch)
        wf.setsampwidth(width)
        wf.setframerate(rate)
        wf.writeframes(bytes(frames))
    out.with_suffix(".timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"OK {out} | {len(lines)} cümle | {t + 1.0:.2f} sn")


if __name__ == "__main__":
    main()
