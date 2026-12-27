"""Render QA: her VO satırından 2 kare → temas sayfası; kare farkıyla ≥ 2,5 sn durağan bölüm taraması.

  python render_qa.py <bölüm klasörü> <render.mp4>
Girdi: <bölüm>/media/vo.timeline.json. Çıktı: <bölüm>/qa/<render>_sheet.jpg ve _static.txt. Gereken: ffmpeg, numpy, Pillow.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

W, H, COLS = 270, 480, 8


def grab(mp4, t):
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", str(mp4), "-frames:v", "1", "-vf",
                        f"scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:-1:-1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                       capture_output=True)
    if len(r.stdout) != W * H * 3:   # video satırdan önce bitmiş
        return Image.new("RGB", (W, H), "gray")
    return Image.frombytes("RGB", (W, H), r.stdout)


def main():
    ep, mp4 = Path(sys.argv[1]), Path(sys.argv[2])
    if not mp4.exists():
        sys.exit(f"render yok: {mp4}")
    qa = ep / "qa"
    qa.mkdir(exist_ok=True)
    tl = json.loads((ep / "media" / "vo.timeline.json").read_text(encoding="utf-8"))
    shots = [(k + 1, t) for k, s in enumerate(tl) for t in (s["start"] + 0.7, s["end"] - 0.25)]
    rows = (len(shots) + COLS - 1) // COLS
    sheet = Image.new("RGB", (COLS * W, rows * (H + 20)), "white")
    d = ImageDraw.Draw(sheet)
    for i, (n, t) in enumerate(shots):
        x, y = (i % COLS) * W, (i // COLS) * (H + 20)
        sheet.paste(grab(mp4, t), (x, y))
        d.text((x + 4, y + H + 3), f"{n} - {t:.1f}s", fill="black")
    out = qa / f"{mp4.stem}_sheet.jpg"
    sheet.save(out, quality=82)

    # durağanlık: 10 fps gri 96×170 kareler, ardışık fark < eşik
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp4), "-vf", "fps=10,scale=96:170,format=gray", "-f", "rawvideo", "-"], capture_output=True)
    fr = np.frombuffer(r.stdout, np.uint8).reshape(-1, 170, 96).astype(np.int16)
    still = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2)) < 0.35
    run, found = 0, []
    for i, s in enumerate(still):
        run = run + 1 if s else 0
        if run == 25:
            found.append(f"{(i - 24) / 10:.1f}s: duragan >= 2.5 sn")
    (qa / f"{mp4.stem}_static.txt").write_text("\n".join(found) or "durağan bölüm yok", encoding="utf-8")
    print(f"{out} | {len(found)} durağan bölüm")


if __name__ == "__main__":
    main()
