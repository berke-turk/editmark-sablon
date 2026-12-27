"""Arşiv portresinden harita üstü "kesik" (Arşiv Dosyası stili, cutout beat'i): lokal rembg ile arka planı siler,
siyah-beyaz + kontrast, beyaz kontur (kağıttan kesilmiş his), alfa PNG. Bulut servisi yok.

  python scripts/tools/cutout.py <girdi> <çıktı.png> [--stroke 18] [--color] [--crop x0,y0,x1,y1]
Çıktı AE'de paper_explainer `relief_map > cutout` ile haritanın üstüne konur (gölge AE'de).
İlk çalıştırmada rembg u2net modelini (~170 MB) ~/.u2net altına indirir.
"""
import argparse
import sys

from PIL import Image, ImageFilter, ImageOps


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("out")
    ap.add_argument("--stroke", type=int, default=18, help="beyaz kontur (px, çıktı ölçeğinde)")
    ap.add_argument("--color", action="store_true", help="renkli bırak (varsayılan siyah-beyaz)")
    ap.add_argument("--crop", help="x0,y0,x1,y1 (0–1) — önce kırp (ör. yalnız büst)")
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    from rembg import remove

    im = Image.open(a.src).convert("RGB")
    if a.crop:
        x0, y0, x1, y1 = [float(v) for v in a.crop.split(",")]
        im = im.crop((int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height)))
    cut = remove(im)                                  # RGBA
    alpha = cut.getchannel("A").point(lambda v: 255 if v > 128 else 0)   # sert kenar: kağıt kesiği
    rgb = cut.convert("RGB")
    if not a.color:
        rgb = ImageOps.autocontrast(ImageOps.grayscale(rgb), cutoff=1).convert("RGB")
    pad = a.stroke * 2
    W, H = im.width + pad * 2, im.height + pad * 2
    a_big = Image.new("L", (W, H), 0)
    a_big.paste(alpha, (pad, pad))
    ring = a_big.filter(ImageFilter.MaxFilter(a.stroke * 2 + 1)).filter(ImageFilter.GaussianBlur(1))
    out = Image.new("RGBA", (W, H), (255, 255, 255, 0))
    out.putalpha(ring)                                # beyaz kontur katmanı
    fg = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fg.paste(rgb, (pad, pad))
    fg.putalpha(a_big)
    out = Image.alpha_composite(out, fg)
    bbox = out.getchannel("A").getbbox()
    out.crop(bbox).save(a.out)
    print("OK", a.out, out.crop(bbox).size)


if __name__ == "__main__":
    main()
