# Kinetik Atlas küre kare dizisi (em-style-kinetic-atlas > beats.md `globe`): Natural Earth doğal renk raster'ın ortografik
# izdüşümü, atlas tonunda (brand.json > styles.kinetik-atlas), koyu uzay zemini + atmosfer halkası. Kamera hedefe ease-out döner.
# Kullanım: python scripts/tools/globe_frames.py <çıktı klasörü> --from LON LAT --to LON LAT --frames 66
#           [--size 1080 1920] [--center 540 900] [--radius 470]
# Çıktı: g_0000.png … (AE paper_explainer `globe` beat'i kare dizisi olarak alır, son kare donar).
import argparse, json, math, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NE = os.path.join(ROOT, 'assets', 'maps', 'naturalearth')
Image.MAX_IMAGE_PIXELS = None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out')
    ap.add_argument('--from', dest='a', nargs=2, type=float, required=True)
    ap.add_argument('--to', dest='b', nargs=2, type=float, required=True)
    ap.add_argument('--frames', type=int, default=66)
    ap.add_argument('--size', nargs=2, type=int, default=[1080, 1920])
    ap.add_argument('--center', nargs=2, type=int, default=[540, 900])
    ap.add_argument('--radius', type=int, default=470)
    ap.add_argument('--raster', default=os.path.join('NE1_50M_SR_W', 'NE1_50M_SR_W.tif'))
    a = ap.parse_args()
    brand = json.load(open(os.path.join(ROOT, 'brand', 'brand.json'), encoding='utf-8'))
    tok = brand.get('styles', {}).get('kinetik-atlas', {})
    os.makedirs(a.out, exist_ok=True)

    src = Image.open(os.path.join(NE, a.raster)).convert('RGB')
    if src.width > 6000:
        src = src.resize((src.width // 2, src.height // 2), Image.LANCZOS)
    tex = np.asarray(src).astype(np.float32)
    gray = tex.mean(axis=2, keepdims=True)
    d = tok.get('landDesat', 0.2)
    tex = (tex * (1 - d) + gray * d) * (1 - tok.get('landDarken', 0.38) * 0.6)   # küre biraz daha aydınlık (gölgelenecek)
    th, tw = tex.shape[:2]
    # deniz = plakalarla aynı koyu ton (NE1 suyu açık mavi; relief_map atlas teması da denizi düz koyu boyar)
    import shapefile
    from PIL import ImageDraw, ImageFilter
    land = Image.new('L', (tw, th), 0)
    dl = ImageDraw.Draw(land)
    for shp in shapefile.Reader(os.path.join(NE, 'ne_50m_admin_0_countries')).shapes():
        pts, parts = shp.points, list(shp.parts) + [len(shp.points)]
        for k in range(len(parts) - 1):
            ring = [((lo + 180) / 360 * tw, (90 - la) / 180 * th) for lo, la in pts[parts[k]:parts[k + 1]]]
            if len(ring) > 2:
                dl.polygon(ring, fill=255)
    lm = (np.asarray(land.filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32) / 255)[..., None]
    sea = np.array([int(tok.get('sea', '#0E1A22')[i:i + 2], 16) for i in (1, 3, 5)], np.float32) * 1.6
    tex = tex * lm + sea * (1 - lm)

    W, H = a.size
    cx, cy = a.center
    R = a.radius
    yy, xx = np.mgrid[0:H, 0:W]
    x = (xx - cx) / R
    y = -(yy - cy) / R
    rho = np.sqrt(x * x + y * y)
    mask = rho <= 1
    z = np.sqrt(np.clip(1 - rho * rho, 0, 1))
    shade = (0.3 + 0.7 * z)[..., None]
    halo = (np.exp(-((rho - 1.0) ** 2) / 0.0009) * (rho > 0.985))[..., None] * np.array([80, 130, 180], np.float32) * 0.7
    space = np.array([6, 8, 12], np.float32)

    for i in range(a.frames):
        u = i / max(1, a.frames - 1)
        e = 1 - (1 - u) ** 3                     # ease-out (kamera hedefte yavaşlar)
        lon0 = a.a[0] + (a.b[0] - a.a[0]) * e
        lat0 = a.a[1] + (a.b[1] - a.a[1]) * e
        phi0, lam0 = math.radians(lat0), math.radians(lon0)
        lat = np.arcsin(np.clip(z * math.sin(phi0) + y * math.cos(phi0), -1, 1))
        lon = lam0 + np.arctan2(x, z * math.cos(phi0) - y * math.sin(phi0))
        tu = (((np.degrees(lon) + 180) % 360) / 360 * (tw - 1)).astype(np.int32)
        tv = ((90 - np.degrees(lat)) / 180 * (th - 1)).astype(np.int32)
        img = np.empty((H, W, 3), np.float32)
        img[:] = space
        img[mask] = (tex[tv, tu] * shade)[mask]
        img += halo
        Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(os.path.join(a.out, 'g_%04d.png' % i), optimize=False)
    print(a.out, a.frames)


if __name__ == '__main__':
    main()
