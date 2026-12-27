# Ortak/kaynak logosunu sabit outro'nun üstüne binen tam kare alfa overlay'e çevirir (Premiere V3, outro ile aynı an).
# Outro'nun kendisi değişmez; overlay yalnız o videoya eklenir.
# Kullanım:
#   python scripts/tools/outro_partner.py assets/partners/<ad>
#   -> <klasör>/logo_white.png, logo_black.png (temiz, büyütülmüş) + templates/premiere/overlays/partner_<ad>_V1080_v###.mov
# Klasörde logo_source.png (koyu yazı, açık zemin) ve isteğe bağlı partner.json {"label": "KAYNAK", "width": 230} olur.
import json, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W, H, DUR, FPS = 1080, 1920, 3.0, 30


def clean_logo(src, scale=6):
    """Siyah-beyaz logoyu büyütüp eşikle: küçük kaynak da keskin kalır."""
    im = Image.open(src).convert("RGBA")
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
    g = Image.alpha_composite(bg, im).convert("L")
    g = g.resize((g.width * scale, g.height * scale), Image.LANCZOS)
    ink = ImageOps.invert(g).point(lambda v: 0 if v < 70 else (255 if v > 185 else int((v - 70) * 255 / 115)))
    box = ink.getbbox()
    ink = ink.crop(box)
    out = {}
    for name, rgb in (("white", (255, 255, 255)), ("black", (0, 0, 0))):
        l = Image.new("RGBA", ink.size, rgb + (0,))
        l.putalpha(ink)
        out[name] = l
    return out


def main(folder):
    folder = os.path.abspath(folder)
    slug = os.path.basename(folder)
    cfg = {"label": "KAYNAK", "width": 230, "y": 1330}
    pj = os.path.join(folder, "partner.json")
    if os.path.exists(pj):
        cfg.update(json.load(open(pj, encoding="utf-8")))
    logos = clean_logo(os.path.join(folder, "logo_source.png"))
    for k, l in logos.items():
        l.save(os.path.join(folder, "logo_%s.png" % k))

    brand = json.load(open(os.path.join(ROOT, "brand", "brand.json"), encoding="utf-8"))
    frame = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(frame)
    font = ImageFont.truetype(os.path.join(ROOT, "assets", "fonts", "Geist", "GeistMono-Regular.otf"), 26)
    label = cfg["label"]
    tw = d.textlength(label, font=font)
    y = cfg["y"]
    # outro'daki @handle satırıyla aynı gri ton, harf aralıklı
    spaced = " ".join(label)
    tw = d.textlength(spaced, font=font)
    d.text(((W - tw) / 2, y), spaced, font=font, fill=(150, 150, 150, 255))
    lg = logos["white"]
    lw = int(cfg["width"]); lh = int(lg.height * lw / lg.width)
    lg = lg.resize((lw, lh), Image.LANCZOS)
    frame.alpha_composite(lg, ((W - lw) // 2, y + 56))

    odir = os.path.join(ROOT, "templates", "premiere", "overlays")
    vers = [int(m.group(1)) for f in os.listdir(odir) for m in [re.match(r"partner_%s_V1080_v(\d+)\.mov$" % re.escape(slug), f)] if m]
    v = max(vers + [0]) + 1
    png = os.path.join(folder, "outro_frame.png")
    frame.save(png)
    out = os.path.join(odir, "partner_%s_V1080_v%03d.mov" % (slug, v))
    # outro'da kullanıcı adı ~1,0 sn'de belirir; logo hemen ardından 0,4 sn'de gelir, sonuna kadar kalır
    subprocess.check_call(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-loop", "1", "-framerate", str(FPS), "-i", png,
                           "-t", str(DUR), "-vf", "format=yuva444p,fade=t=in:st=1.1:d=0.4:alpha=1",
                           "-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", out])
    print("OK", out)


if __name__ == "__main__":
    main(sys.argv[1])
