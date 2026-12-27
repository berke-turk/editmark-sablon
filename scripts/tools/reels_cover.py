"""Reels/Shorts kapak görseli (1080×1920) — Paper Explainer dili: kağıt zemin + serif başlık (vurgu renginde kalem) + basılı fotoğraf
kartı + isteğe bağlı kırmızı damga. Video karesi yerine tasarım kapağı. Vurgu rengi brand.json > color.accent.

  python reels_cover.py <bölüm>/thumbs/cover.json
cover.json: { "out": "thumbs/cover_v001.jpg", "photo": "media/photos/X.jpg", "crop": [x0,y0,x1,y1] (0–1),
  "kicker": "YER · YIL", "lines": [{"text": "...", "size": 112, "mark": false}, ...],
  "stamp": {"text": "KELİME", "sub": "ALT SATIR"}, "photoTop": 880, "photoW": 860, "rot": -2 }
Yollar bölüm klasörüne göre. Instagram profil ızgarası kapağı 3:4 kırpar (y ≈ 240–1680): başlık ve fotoğrafın önemli kısmı
bu bantta kalmalı; çıktının yanına `_grid34.jpg` önizlemesi yazılır.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops, ImageOps

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / "assets" / "fonts"
W, H = 1080, 1920
PAPER, EDGE, INK, CARD, WARN, MUTED = "#EFE9DD", "#CDBFA6", "#16130F", "#FBF8F2", "#E8442E", "#7A7266"
ACCENT = json.loads((ROOT / "brand" / "brand.json").read_text(encoding="utf-8"))["color"]["accent"]


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)


def paper():
    img = Image.new("RGB", (W, H), PAPER)
    noise = Image.effect_noise((W, H), 10).convert("RGB")
    img = Image.blend(img, ImageChops.multiply(img, noise.point(lambda v: 200 + v // 4)), 0.35)
    # kenar kararması (radyal, paperEdge)
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).ellipse((-W * 0.35, -H * 0.15, W * 1.35, H * 1.1), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(220))
    edge = Image.new("RGB", (W, H), EDGE)
    return Image.composite(img, edge, mask)


def shadowed(base, layer, pos, blur=26, offset=(0, 14), alpha=110):
    sh = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    a = layer.split()[3].point(lambda v: v * alpha // 255)
    sh.putalpha(a)
    pad = blur * 3
    big = Image.new("RGBA", (layer.width + pad * 2, layer.height + pad * 2), (0, 0, 0, 0))
    big.paste(sh, (pad, pad))
    big = big.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(big, (pos[0] - pad + offset[0], pos[1] - pad + offset[1]))
    base.alpha_composite(layer, pos)


def main():
    cfg_path = Path(sys.argv[1]).resolve()
    ep = cfg_path.parent.parent
    c = json.loads(cfg_path.read_text(encoding="utf-8"))
    img = paper().convert("RGBA")
    d = ImageDraw.Draw(img)

    # --- fotoğraf kartı (önce: başlık ve damga üstüne biner) ---
    ph = Image.open(ep / c["photo"]).convert("RGB")
    x0, y0, x1, y1 = c.get("crop", [0, 0, 1, 1])
    ph = ph.crop((int(x0 * ph.width), int(y0 * ph.height), int(x1 * ph.width), int(y1 * ph.height)))
    pw = c.get("photoW", 860)
    ph = ph.resize((pw, round(ph.height * pw / ph.width)), Image.LANCZOS)
    bd = 24
    card = Image.new("RGBA", (ph.width + bd * 2, ph.height + bd * 2), CARD)
    card.paste(ph, (bd, bd))
    cw = card.width
    card = card.rotate(c.get("rot", -2), expand=True, resample=Image.BICUBIC)
    top = c.get("photoTop", 880)
    cx0 = (W - card.width) // 2
    shadowed(img, card, (cx0, top))
    # bant: kartın üst köşelerine, kartın üstüne (video'daki basılı fotoğraf kartıyla aynı)
    for side in (-1, 1):
        t = Image.new("RGBA", (150, 40), (241, 230, 190, 205)).rotate(side * -32, expand=True, resample=Image.BICUBIC)
        tx = W // 2 + side * (cw // 2 - 30) - t.width // 2
        img.alpha_composite(t, (tx, top + (8 if side < 0 else 34) - t.height // 2))

    # --- ek polaroidler (konu kişilerse) — belgenin üstüne iğneli, s/b,
    # altında mono isim. prints: [{file, crop, w, pos:[x, y] (sol-üst), rot, label}]
    for pr in c.get("prints", []):
        im = Image.open(ep / pr["file"]).convert("L").convert("RGB")
        a0, b0, a1, b1 = pr.get("crop", [0, 0, 1, 1])
        im = im.crop((int(a0 * im.width), int(b0 * im.height), int(a1 * im.width), int(b1 * im.height)))
        iw = pr.get("w", 280)
        im = ImageOps.autocontrast(im.resize((iw, round(im.height * iw / im.width)), Image.LANCZOS), cutoff=1)
        pb, lab_h = 18, 70 if pr.get("label") else 18
        pol = Image.new("RGBA", (im.width + pb * 2, im.height + pb + lab_h), (255, 255, 255, 255))
        pol.paste(im, (pb, pb))
        if pr.get("label"):
            ImageDraw.Draw(pol).text((pol.width // 2, im.height + pb + lab_h // 2), pr["label"],
                                     font=font("Geist/GeistMono-Medium.otf", 28), fill=INK, anchor="mm")
        pd = ImageDraw.Draw(pol)
        pd.ellipse((pol.width // 2 - 16, 4, pol.width // 2 + 16, 36), fill=WARN)   # iğne
        pd.ellipse((pol.width // 2 - 9, 10, pol.width // 2 - 1, 18), fill=(255, 255, 255, 220))
        pol = pol.rotate(pr.get("rot", 0), expand=True, resample=Image.BICUBIC)
        shadowed(img, pol, tuple(pr["pos"]))

    # --- üst etiket ---
    y = c.get("kickerY", 300)
    if c.get("kicker"):
        d.text((110, y), c["kicker"], font=font("Geist/GeistMono-Medium.otf", 38), fill=INK, spacing=0)
        y += 80
    # --- başlık satırları (serif; mark: vurgu kalemi alt yarıda, Multiply) ---
    for ln in c["lines"]:
        f = font("InstrumentSerif/InstrumentSerif-Regular.ttf", ln["size"])
        bb = d.textbbox((100, y), ln["text"], font=f)
        if ln.get("mark"):
            hl = Image.new("RGBA", (bb[2] - bb[0] + 40, int((bb[3] - bb[1]) * 0.55)), ACCENT)
            hl = hl.rotate(1.2, expand=True, resample=Image.BICUBIC)
            layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
            layer.alpha_composite(hl, (bb[0] - 20, int(bb[1] + (bb[3] - bb[1]) * 0.45)))
            rgb = ImageChops.multiply(img.convert("RGB"), Image.alpha_composite(Image.new("RGBA", img.size, "white"), layer).convert("RGB"))
            img = rgb.convert("RGBA")
            d = ImageDraw.Draw(img)
        d.text((100, y), ln["text"], font=f, fill=INK)
        y = bb[3] + ln.get("gap", 18)

    # --- damga ---
    st = c.get("stamp")
    if st:
        f = font("Geist/Geist-Bold.otf", 96)
        tw = d.textbbox((0, 0), st["text"], font=f)
        sw, sh = tw[2] - tw[0] + 90, tw[3] - tw[1] + 70
        s_img = Image.new("RGBA", (sw, sh + (60 if st.get("sub") else 0)), (0, 0, 0, 0))
        sd = ImageDraw.Draw(s_img)
        oy = 60 if st.get("sub") else 0
        if st.get("sub"):
            sd.text((sw // 2, 22), st["sub"], font=font("Geist/GeistMono-Medium.otf", 30), fill=WARN, anchor="mm")
        sd.rounded_rectangle((6, oy + 6, sw - 6, oy + sh - 6), radius=20, outline=WARN, width=11)
        sd.text((sw // 2, oy + sh // 2 + 4), st["text"], font=f, fill=WARN, anchor="mm")
        s_img = s_img.rotate(st.get("rot", -8), expand=True, resample=Image.BICUBIC)
        img.alpha_composite(s_img, tuple(st.get("pos", [W - s_img.width - 70, top - 40])))

    out = ep / c["out"]
    out.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(out, quality=93)
    img.convert("RGB").crop((0, 240, W, 1680)).save(out.with_name(out.stem + "_grid34.jpg"), quality=88)
    print("OK", out)


if __name__ == "__main__":
    main()
