"""editmark transkript: ses/video -> SRT (+ kelime zamanlı JSON), faster-whisper ile, tamamen lokal.

tools/whisper/.venv içindeki python ile çalışır; genelde transcribe.ps1 üzerinden çağrılır.
  python transcribe.py <girdi> <cikti.srt> [--lang tr] [--model large-v3-turbo] [--device auto|cuda|cpu]
                       [--max-chars 42] [--max-lines 2] [--max-dur 6.0]
GPU (CUDA) denenir; açılamazsa CPU int8'e düşer ve bunu çıktıda söyler.
"""
import argparse
import json
import os
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / "tools" / "whisper" / "models"


def add_cuda_dlls():
    """pip'le gelen nvidia-cublas/cudnn DLL klasörlerini Windows DLL aramasına ekle."""
    if os.name != "nt":
        return
    site = Path(sys.prefix) / "Lib" / "site-packages" / "nvidia"
    for sub in ("cublas", "cudnn", "cuda_runtime", "cuda_nvrtc"):
        d = site / sub / "bin"
        if d.is_dir():
            os.add_dll_directory(str(d))
            os.environ["PATH"] = str(d) + os.pathsep + os.environ["PATH"]


def load_model(name, device):
    from faster_whisper import WhisperModel

    # Önce scripts/setup/whisper-model.ps1 ile indirilmiş yerel klasör (Python'un HF indirmesi TLS hatası veriyor)
    local = MODELS / name
    src = str(local) if (local / "model.bin").is_file() else name
    tries = [("cuda", "float16"), ("cpu", "int8")] if device == "auto" else \
        [(device, "float16" if device == "cuda" else "int8")]
    last = None
    for dev, ctype in tries:
        try:
            m = WhisperModel(src, device=dev, compute_type=ctype, download_root=str(MODELS))
            if dev == "cuda":
                # Model yüklense bile kernel'ler ilk çalıştırmada patlayabilir (yeni GPU mimarisi) -> kısa deneme
                import numpy as np
                list(m.transcribe(np.zeros(16000, dtype=np.float32), language="en")[0])
            return m, dev, ctype
        except Exception as e:  # GPU açılamazsa bir sonrakine geç
            last = e
            # stdout'a: PowerShell 5.1 native stderr'i hata kaydına çevirip çağıranı düşürebiliyor
            print(f"[uyarı] {dev}/{ctype} açılamadı: {str(e).splitlines()[0][:200]}")
    raise SystemExit(f"Model yüklenemedi: {last}")


def fmt(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def wrap(words, max_chars):
    lines, cur = [], ""
    for w in words:
        cand = (cur + " " + w).strip()
        if cur and len(cand) > max_chars:
            lines.append(cur)
            cur = w
        else:
            cur = cand
    if cur:
        lines.append(cur)
    return lines


def cues_from_words(words, max_chars, max_lines, max_dur):
    """Kelime zamanlarından okunabilir altyazı parçaları: satır/uzunluk/süre sınırı + noktalamada kes."""
    cues, buf = [], []
    for w in words:
        buf.append(w)
        text = [x["word"].strip() for x in buf]
        too_long = len(wrap(text, max_chars)) > max_lines
        too_slow = buf[-1]["end"] - buf[0]["start"] > max_dur
        if too_long or too_slow:
            last = buf.pop()
            if buf:
                cues.append(buf)
            buf = [last]
        # Cümle sonunda her zaman kes (taşınan kelime cümle sonu olsa bile): "başla. Işık" gibi
        # cümle aşan parçalar okumayı bozuyor
        if buf and buf[-1]["word"].strip()[-1:] in ".?!…:":
            cues.append(buf)
            buf = []
    if buf:
        cues.append(buf)
    out = []
    for c in cues:
        out.append({
            "start": c[0]["start"],
            "end": c[-1]["end"],
            "lines": wrap([x["word"].strip() for x in c], max_chars),
        })
    # Komşu parçalar çakışmasın, çok kısa parçalar en az 0.7 sn kalsın
    for i, c in enumerate(out):
        nxt = out[i + 1]["start"] if i + 1 < len(out) else None
        c["end"] = max(c["end"], c["start"] + 0.7)
        if nxt is not None:
            c["end"] = min(c["end"], nxt - 0.02)
    return out


def write_srt(path, cues):
    with path.open("w", encoding="utf-8") as f:
        for i, c in enumerate(cues, 1):
            f.write(f"{i}\n{fmt(c['start'])} --> {fmt(c['end'])}\n" + "\n".join(c["lines"]) + "\n\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("output")
    ap.add_argument("--lang", default="tr")
    ap.add_argument("--model", default="large-v3-turbo")
    ap.add_argument("--device", default="auto", choices=["auto", "cuda", "cpu"])
    ap.add_argument("--max-chars", type=int, default=42)
    ap.add_argument("--max-lines", type=int, default=2)
    ap.add_argument("--max-dur", type=float, default=6.0)
    ap.add_argument("--fixes", help="satır başına 'yanlış => doğru' (özel isim/telaffuz düzeltmeleri)")
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")  # Türkçe karakterler konsolda bozulmasın

    add_cuda_dlls()
    t0 = time.time()
    model, dev, ctype = load_model(a.model, a.device)
    segments, info = model.transcribe(
        a.input, language=a.lang, word_timestamps=True, vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 400}, beam_size=5,
    )
    # Whisper sessizlikte YouTube kapanış cümleleri uydurur
    # ("İzlediğiniz için teşekkür ederim."). Bu kalıpları içeren segmentler atılır.
    halluc = re.compile(r"izlediğiniz için teşekkür|abone olmayı unutmayın|altyazı m\.k\.|thanks for watching", re.I)
    segments = [s for s in segments if not halluc.search(s.text)]
    words = [{"word": w.word, "start": w.start, "end": w.end, "p": round(w.probability, 3)}
             for s in segments for w in (s.words or [])]
    # Türkçe ek kesme işaretiyle ayrı token gelir ("İstanbul" + " 'un" → altyazıda "İstanbul 'un")
    # → önceki kelimeye yapıştır, zaman aralığı birleşir.
    k = 1
    while k < len(words):
        if re.match(r"\s*['’]\w", words[k]["word"]):
            words[k - 1] = {**words[k - 1], "word": words[k - 1]["word"].rstrip() + words[k]["word"].strip(), "end": words[k]["end"]}
            del words[k]
        else:
            k += 1
    # Düzeltmeler parçalamadan ÖNCE kelime dizisine: çok kelimeli kalıp kısa altyazıda iki parçaya bölünürse kaçıyordu
    # Eşleşme boşluk/büyük-küçük/son noktalamadan bağımsız.
    if a.fixes:
        def norm(t):
            return re.sub(r"\s+", "", t).lower().rstrip(".,!?;:")
        fx = [l.split("=>", 1) for l in Path(a.fixes).read_text(encoding="utf-8").splitlines() if "=>" in l]
        fx = sorted([(norm(w), r.strip()) for w, r in fx if norm(w)], key=lambda p: -len(p[0]))   # uzun kalıp önce
        i = 0
        while i < len(words):
            for key, rep in fx:
                hit = False
                for n in range(1, 6):
                    seg = words[i:i + n]
                    if len(seg) < n:
                        break
                    joined = "".join(x["word"] for x in seg)
                    if norm(joined) == key:
                        tail = re.search(r"[.,!?;:]*$", joined.strip()).group(0)
                        lead = " " if seg[0]["word"].startswith(" ") else ""
                        words[i] = {**seg[0], "word": lead + rep.rstrip(".,!?;:") + tail, "end": seg[-1]["end"]}
                        del words[i + 1:i + n]
                        hit = True
                        break
                if hit:
                    break
            i += 1
    cues = cues_from_words(words, a.max_chars, a.max_lines, a.max_dur)
    # Shorts/Reels: gerçek kelime zamanlarıyla 1 satır, ~2-3 kelimelik parçalar (AE V1080 bunu kullanır)
    short = cues_from_words(words, 18, 1, 1.6)

    # Güven skoru telaffuz hatalarını yakalamıyor (ör. "Şimşeği gördün" -> "Şimşeyi gördük", p>0.6):
    # bilinen düzeltmeler satırlara ve kelimelere uygulanır.
    if a.fixes:
        pairs = [l.split("=>", 1) for l in Path(a.fixes).read_text(encoding="utf-8").splitlines() if "=>" in l]
        pairs = [(w.strip(), r.strip()) for w, r in pairs]
        for c in cues + short:
            for w, r in pairs:
                c["lines"] = [ln.replace(w, r) for ln in c["lines"]]
        for wd in words:
            for w, r in pairs:
                if wd["word"].strip() == w:
                    wd["word"] = wd["word"].replace(w, r)

    out = Path(a.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    write_srt(out, cues)
    write_srt(out.with_suffix(".short.srt"), short)
    out.with_suffix(".words.json").write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")

    low = sum(1 for w in words if w["p"] < 0.5)
    print(f"OK {out} (+ .short.srt {len(short)} parça) | {len(cues)} parça, {len(words)} kelime, düşük güvenli {low} | "
          f"{dev}/{ctype} | ses {info.duration:.1f} sn, süre {time.time() - t0:.1f} sn")


if __name__ == "__main__":
    main()
