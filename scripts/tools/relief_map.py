# Gri kabartma harita plakası (Epic History tarzı ülke/kıta ölçeği): Natural Earth GRAY_*_SR + ülke sınırları.
# Kullanım: python scripts/tools/relief_map.py <bölüm>/media/map/relief.json
# Çıktı (spec'in yanındaki "out" klasörü): base.png (koyu deniz + gri kabartma + ince sınırlar),
#   <grup>.png (RGBA dolgu + kontur, isteğe bağlı tarama), <rota>_route.png (vurgu renginde çizgi), relief_out.json (piksel izdüşümü).
# Veri: assets/maps/naturalearth/ (kamu malı; indir: naciscdn.org/naturalearth/50m/raster/GRAY_50M_SR.zip,
#   .../50m/cultural/ne_50m_admin_0_countries.zip). Renkler brand.json'dan; AE plakayı sabit tutar, zoom/pan AE'de (maps.md).
# "theme": "atlas" (Kinetik Atlas stili, em-style-kinetic-atlas/references/maps.md): doğal renk raster (NE1_50M_SR_W, kamu malı)
#   desatüre + karartılmış kara, düz koyu deniz, ince beyaz sınır; token'lar brand.json > styles.kinetik-atlas.
#   Grup "mode": fill (varsayılan) · hatch · glow (+ <grup>_glow.png yumuşak hale) · lift (+ <grup>_lift.png düz siluet +
#   <grup>_shadow.png gölge; AE'de siluet Y −18 px kalkar).
import json, math, os, sys
import shapefile
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NE = os.path.join(ROOT, 'assets', 'maps', 'naturalearth')
Image.MAX_IMAGE_PIXELS = None


def hex_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


TERRAIN = os.path.join(ROOT, 'assets', 'maps', 'terrain')
TILE_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'   # Mapzen/AWS Terrain Tiles (açık veri)


def dem_grid(lon0, lat1, span_lon, span_lat, W, H, z):
    """Plaka ızgarasında yükseklik (m). Terrarium karoları (z9 ≈ 300 m) assets/maps/terrain/ altına önbelleklenir."""
    import numpy as np, urllib.request
    from scipy.ndimage import map_coordinates
    n = 2 ** z

    def mx(lon): return (lon + 180) / 360 * n * 256

    def my(lat):
        s = math.sin(math.radians(lat)); return (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n * 256
    x0, x1 = int(mx(lon0) // 256), int(mx(lon0 + span_lon) // 256)
    y0, y1 = int(my(lat1) // 256), int(my(lat1 - span_lat) // 256)
    mos = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    for ty in range(y0, y1 + 1):
        for tx in range(x0, x1 + 1):
            f = os.path.join(TERRAIN, str(z), '%d_%d.png' % (tx, ty))
            if not os.path.exists(f):
                os.makedirs(os.path.dirname(f), exist_ok=True)
                urllib.request.urlretrieve(TILE_URL.format(z=z, x=tx, y=ty), f)
            a = np.asarray(Image.open(f).convert('RGB'), np.float32)
            mos[(ty - y0) * 256:(ty - y0 + 1) * 256, (tx - x0) * 256:(tx - x0 + 1) * 256] = \
                a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    lons = lon0 + (np.arange(W) + 0.5) / W * span_lon
    lats = lat1 - (np.arange(H) + 0.5) / H * span_lat
    cx = mx(lons) - x0 * 256
    cy = np.array([my(v) for v in lats]) - y0 * 256
    gy, gx = np.meshgrid(cy, cx, indexing='ij')
    return map_coordinates(mos, [gy, gx], order=1, mode='nearest')


def hillshade(elev, mpp, exag=1.6):
    """Çok yönlü gölgeleme (0–1): yumuşak ama keskin sırtlar; mpp = piksel başına metre."""
    import numpy as np
    gy, gx = np.gradient(elev * exag, mpp)
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)
    out = np.zeros_like(elev)
    for az, w in ((315, 0.5), (270, 0.2), (0, 0.2), (225, 0.1)):
        a, alt = math.radians(az), math.radians(45)
        out += w * (np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(a - aspect))
    return np.clip(out, 0, 1)


def main(spec_path):
    spec = json.load(open(spec_path, encoding='utf-8'))
    brand = json.load(open(os.path.join(ROOT, 'brand', 'brand.json'), encoding='utf-8'))
    out = os.path.join(os.path.dirname(os.path.abspath(spec_path)), spec.get('out', 'relief'))
    os.makedirs(out, exist_ok=True)
    W, H = spec.get('size', [4320, 3840])
    clon, clat = spec['center']
    span_lon = spec['spanLon']
    span_lat = span_lon * math.cos(math.radians(clat)) * H / W
    lon0, lat1 = clon - span_lon / 2, clat + span_lat / 2

    def px(lon, lat):
        return ((lon - lon0) / span_lon * W, (lat1 - lat) / span_lat * H)

    kiepert = spec.get('theme') == 'kiepert'
    atlas = spec.get('theme') == 'atlas' or kiepert
    tok = brand.get('styles', {}).get('kinetik-atlas', {}) if atlas else {}
    ktok = tok.get('kiepert', {}) if kiepert else {}
    # kabartma: 360° raster'dan kes, hedef boyuta büyüt
    default_raster = os.path.join('NE1_50M_SR_W', 'NE1_50M_SR_W.tif') if atlas else 'GRAY_50M_SR.tif'
    src = Image.open(os.path.join(NE, spec.get('raster', default_raster)))
    sw, sh = src.size
    box = ((lon0 + 180) / 360 * sw, (90 - lat1) / 180 * sh,
           (lon0 + span_lon + 180) / 360 * sw, (90 - lat1 + span_lat) / 180 * sh)
    relief = src.crop(tuple(int(round(v)) for v in box)).resize((W, H), Image.LANCZOS)
    relief = relief.filter(ImageFilter.UnsharpMask(radius=3, percent=60, threshold=2))
    water = None
    if kiepert:  # tarihsel: kabartma gölgesi → Kiepert 1908 kağıt/kahverengi paleti (brand.json > styles.kinetik-atlas.kiepert)
        relief = relief.convert('RGB')
        rch, _, bch = relief.split()
        water = ImageChops.subtract(bch, rch).point(lambda v: 255 if v > 14 else 0).filter(ImageFilter.MaxFilter(3))
        lum = relief.convert('L')
        if 'levels' in spec:
            lo, hi = spec['levels']
        else:  # kara pikselinin %3–%97 aralığı: düzlük = kağıt, dağ = kahverengi (sabit eşik soluk kalıyordu)
            hist = ImageChops.multiply(lum, ImageChops.invert(water)).histogram()
            hist[0] = 0
            tot, acc, lo, hi = sum(hist), 0, 0, 255
            for v, c in enumerate(hist):
                acc += c
                if acc < tot * 0.03:
                    lo = v
                if acc < tot * 0.97:
                    hi = v
        g = spec.get('hillGamma', ktok.get('hillGamma', 1.25))
        t = lum.point(lambda v: int(255 * (1 - max(0.0, min(1.0, (v - lo) / (hi - lo)))) ** g))
        land_c, hill_c, deep_c = (hex_rgb(ktok.get(k, d)) for k, d in (('land', '#FAE9D5'), ('hill', '#B58B6E'), ('hillDeep', '#755C46')))
        mid = Image.composite(Image.new('RGB', (W, H), hill_c), Image.new('RGB', (W, H), land_c), t)
        relief = Image.composite(Image.new('RGB', (W, H), deep_c), mid, t.point(lambda v: max(0, (v - 170) * 3)))
        relief = relief.filter(ImageFilter.GaussianBlur(0.6))
    elif atlas:  # doğal renk: desatüre + karart (altyazı ve beyaz etiket her yerde okunsun)
        relief = relief.convert('RGB')
        rch, _, bch = relief.split()   # NE1 suyu açık mavi: 50m sınırla kayan kıyı saçağı da deniz sayılsın
        water = ImageChops.subtract(bch, rch).point(lambda v: 255 if v > 14 else 0).filter(ImageFilter.MaxFilter(3))
        gray = relief.convert('L').convert('RGB')
        relief = Image.blend(relief, gray, spec.get('landDesat', tok.get('landDesat', 0.35)))
        dark = 1 - spec.get('landDarken', tok.get('landDarken', 0.25))
        relief = relief.point(lambda v: int(v * dark))
    elev = None
    if spec.get('dem'):  # keskin kabartma (50m raster yakın planda 12× büyür, bulanık kalır)
        import numpy as np
        d = spec['dem'] if isinstance(spec['dem'], dict) else {}
        elev = dem_grid(lon0, lat1, span_lon, span_lat, W, H, d.get('zoom', 9))
        mpp = span_lon / W * 111320 * math.cos(math.radians(clat))
        hs = hillshade(elev, mpp, d.get('exaggeration', 1.6))
        k = d.get('strength', 0.9)   # renk raster'ı yalnız renk verir (yumuşatılır), doku DEM gölgesinden gelir
        col = np.asarray(relief.convert('RGB'), np.float32)
        ne_water = np.asarray(water) > 0 if water is not None else np.zeros((H, W), bool)
        # raster suyu → kara medyanı: kıyıda mavi saçak kalmasın ve bulanıklaştırma suyu karaya taşımasın (deniz rengi DEM'den gelir)
        landpx = ~ne_water & (elev > 0)
        col[ne_water] = np.median(col[landpx], axis=0) if landpx.any() else np.median(col.reshape(-1, 3), axis=0)
        col = np.asarray(Image.fromarray(col.astype(np.uint8)).filter(ImageFilter.GaussianBlur(d.get('colorBlur', 2.5))), np.float32)
        mul = (1 - k) + k * hs / 0.707
        relief = Image.fromarray(np.clip(col * mul[..., None], 0, 255).astype(np.uint8))
        water = Image.fromarray(((elev <= 0) * 255).astype(np.uint8))
    else:
        lo, hi = spec.get('levels', [70, 235])  # kontrast: kabartma gölgesi belirgin, düzlükler orta gri
        relief = relief.point(lambda v: max(0, min(255, int((v - lo) * 255 / (hi - lo)))))

    reader = shapefile.Reader(os.path.join(NE, 'ne_50m_admin_0_countries'))
    fields = [f[0] for f in reader.fields[1:]]
    countries = []
    for sr in reader.iterShapeRecords():
        rec = dict(zip(fields, sr.record))
        pts, parts = sr.shape.points, list(sr.shape.parts) + [len(sr.shape.points)]
        rings = [[px(*p) for p in pts[parts[i]:parts[i + 1]]] for i in range(len(parts) - 1)]
        countries.append((rec['ADM0_A3'], rings))

    land = Image.new('L', (W, H), 0)
    dl = ImageDraw.Draw(land)
    for _, rings in countries:
        for r in rings:
            if len(r) > 2:
                dl.polygon(r, fill=255)
    if elev is not None:   # kıyı DEM'den: 50m ülke poligonu yakın planda köşeli kalıyordu
        land = ImageChops.invert(water)
    elif water is not None:
        land = ImageChops.multiply(land, ImageChops.invert(water))
    land = land.filter(ImageFilter.GaussianBlur(1.2))

    sea = hex_rgb(spec.get('sea', ktok.get('sea') or tok.get('sea') or brand['color'].get('bg', '#0F0F14')))
    if atlas:
        land_rgb = relief
    else:
        tint = hex_rgb(spec.get('landTint', '#D9D6CF'))
        land_rgb = Image.merge('RGB', [relief.point(lambda v, c=c: int(v * c / 255)) for c in tint])
    base = Image.composite(land_rgb, Image.new('RGB', (W, H), sea), land)
    if kiepert:  # kıyı: Kiepert'in yeşil-mavi kıyı çizgisi + denize sönen hale; sonra gerçek kağıt dokusu (çarpma)
        coast = hex_rgb(ktok.get('coast', '#79A091'))
        cw, cf = ktok.get('coastWidth', 4), ktok.get('coastFade', 34)
        hard = land.point(lambda v: 255 if v > 127 else 0)
        ring = ImageChops.subtract(hard.filter(ImageFilter.MaxFilter(2 * cw + 1)), hard)
        halo = ImageChops.subtract(hard.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(cf)), hard)
        a = ImageChops.lighter(ring, halo.point(lambda v: int(v * 0.55)))
        base = Image.composite(Image.new('RGB', (W, H), coast), base, a)
        tex_path = os.path.join(ROOT, ktok.get('paperTexture', 'assets/maps/kiepert/paper_tex.jpg'))
        if os.path.exists(tex_path):
            tex = Image.open(tex_path).convert('RGB')
            tile = Image.new('RGB', (W, H))
            tw, th = tex.size
            for yy in range(0, H, th):
                for xx in range(0, W, tw):
                    tt = tex if ((xx // tw) + (yy // th)) % 2 == 0 else tex.transpose(Image.FLIP_LEFT_RIGHT)
                    tile.paste(tt, (xx, yy))
            m = [sum(c) / len(c) for c in zip(*tile.resize((64, 64)).getdata())]   # kağıt ortalaması → 1.0
            tile = Image.merge('RGB', [ch.point(lambda v, mm=mm: min(255, int(v * 255 / mm))) for ch, mm in zip(tile.split(), m)])
            base = ImageChops.multiply(base, tile)
    bd = ImageDraw.Draw(base, 'RGBA')
    bw = spec.get('borderWidth', 2 if atlas else 3)
    border = (255, 255, 255, int(255 * tok.get('borderAlpha', 0.25))) if atlas else (20, 20, 24, 150)
    if kiepert:
        border = hex_rgb(ktok.get('ink', '#2C2822')) + (int(255 * spec.get('borderAlpha', 0.0)),)
    for _, rings in countries:
        for r in rings:
            if len(r) > 2 and border[3] > 0:
                bd.line(r + [r[0]], fill=border, width=bw)
    base.save(os.path.join(out, 'base.png'))

    res = {'size': [W, H], 'center': [clon, clat], 'spanLon': span_lon, 'groups': {}, 'points': {}, 'routes': {}}
    for name, g in spec.get('groups', {}).items():
        col = hex_rgb(g['color'])
        mask = Image.new('L', (W, H), 0)
        dm = ImageDraw.Draw(mask)
        for code, rings in countries:
            if code in g['iso']:
                for r in rings:
                    if len(r) > 2:
                        dm.polygon(r, fill=255)
        # subtract: dönem sınırı — modern ülke poligonundan [[lon, lat], ...] bölgeleri çıkar (bugünkü ülke sınırı
        # tarihî haritada kullanılmaz). add: modern sınır dışı ek bölgeler.
        for poly in g.get('subtract', []):
            dm.polygon([px(lon, lat) for lon, lat in poly], fill=0)
        for poly in g.get('add', []):
            dm.polygon([px(lon, lat) for lon, lat in poly], fill=255)
        if g.get('subtract') or g.get('add'):
            mask = ImageChops.multiply(mask, land.point(lambda v: 255 if v > 127 else 0))   # denize taşmasın
        mode = g.get('mode', 'hatch' if g.get('hatch') else 'fill')
        fill_a = int(255 * g.get('alpha', 0.55))
        layer = Image.new('RGBA', (W, H), col + (0,))
        a = mask.point(lambda v: v * fill_a // 255)
        if mode == 'glow':  # Kinetik Atlas: konu bölgesi yumuşak hale (AE'de ayrı katman, nabız/opaklık animasyonu)
            r = g.get('glowRadius', tok.get('glowRadius', 40))
            # kenarda parlak, içi yarı saydam (yakın planda dolu leke olmasın)
            halo = mask.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(r))
            inner = mask.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(r // 2))
            ga = ImageChops.subtract(halo.point(lambda v: min(255, int(v * 1.6))), inner.point(lambda v: int(v * 0.75)))
            gl = Image.new('RGBA', (W, H), col + (0,))
            gl.putalpha(ga)
            gl.save(os.path.join(out, name + '_glow.png'))
        if mode == 'lift':  # Kinetik Atlas: ülke kalkar — düz siluet + beyaz kontur, ayrı gölge
            sil = Image.new('RGBA', (W, H), col + (0,))
            ring = ImageChops.subtract(mask.filter(ImageFilter.MaxFilter(9)), mask)
            sil.putalpha(mask)
            white = Image.new('RGBA', (W, H), (255, 255, 255, 0))
            white.putalpha(ring)
            Image.alpha_composite(sil, white).save(os.path.join(out, name + '_lift.png'))
            sh_ = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            sh_.putalpha(mask.filter(ImageFilter.GaussianBlur(24)).point(lambda v: v * 200 // 255))
            sh_.save(os.path.join(out, name + '_shadow.png'))
        if mode == 'hatch':  # çapraz tarama: "işgal/denetim" dili, düz dolgudan ayrışır
            hatch = Image.new('L', (W, H), 0)
            dh = ImageDraw.Draw(hatch)
            step = g.get('hatchStep', 28)
            for x in range(-H, W, step):
                dh.line([(x, H), (x + H, 0)], fill=255, width=max(2, step // 5))
            a = ImageChops.lighter(mask.point(lambda v: v * fill_a // 2 // 255), ImageChops.multiply(mask, hatch))
        edge = mask.filter(ImageFilter.MaxFilter(7))
        edge = ImageChops.subtract(edge, mask.filter(ImageFilter.MinFilter(3)))
        layer.putalpha(ImageChops.lighter(a, edge))
        layer.save(os.path.join(out, name + '.png'))
        bb = mask.getbbox()
        res['groups'][name] = {'bbox': bb}
    for name, (lon, lat) in spec.get('points', {}).items():
        res['points'][name] = [round(v, 1) for v in px(lon, lat)]
    accent = hex_rgb(spec.get('routeColor', brand['color'].get('accent', '#FFD23F')))
    for name, coords in spec.get('routes', {}).items():
        pts = [px(lon, lat) for lon, lat in coords]
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        dr = ImageDraw.Draw(layer)
        dr.line(pts, fill=accent + (255,), width=spec.get('routeWidth', 10), joint='curve')
        glow = layer.filter(ImageFilter.GaussianBlur(14))
        Image.alpha_composite(glow, layer).save(os.path.join(out, name + '_route.png'))
        res['routes'][name] = [[round(x, 1), round(y, 1)] for x, y in pts]
    json.dump(res, open(os.path.join(out, 'relief_out.json'), 'w', encoding='utf-8'), indent=1)
    print(out)


if __name__ == '__main__':
    main(sys.argv[1])
