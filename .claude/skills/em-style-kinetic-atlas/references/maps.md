# Kinetik Atlas — harita plakaları (lokal, lisans temiz)

Genel harita kuralları (tam ekran, dönem sınırı, zoom zinciri, atıf `caption.md`'de): `em-design-2026/references/maps.md`.

| Ölçek | Kaynak (lisans) | Araç |
|---|---|---|
| Küre / kıta | NASA Blue Marble Next Generation (kamu malı) — `assets/maps/bluemarble/` (eşdikdörtgen 21600×10800, git dışı) | AE CC Sphere doku; kıta plakası `relief_map.py` `raster` |
| Ülke / bölge | Natural Earth `NE1_HR_LC_SR_W_DR.tif` (doğal renk + kabartma + su) veya `HYP_HR_SR_OB_DR.tif` (kamu malı) — `assets/maps/naturalearth/` | `relief_map.py` (`raster` alanı var), `theme: "atlas"` + **`"dem": {"zoom": 9}` zorunlu** (keskin gölge + kıyı; raster tek başına yakın planda bulanık, `historical-maps.md`) |
| Şehir / semt | OSM + MapLibre koyu 3D (ODbL, atıf açıklamada) | `map_plates.mjs` (mevcut) |

Kullanılmaz: Esri World Imagery (ticari video koşulu), Sentinel-2 cloudless 2018+ (NC), Google Earth Studio (Google atıf +
kullanım koşulu).

## `relief_map.py` teması
- `theme: "atlas"`: raster → `landDesat`/`landDarken` uygula, deniz `sea` ile Multiply; sınırlar 1 px %25 beyaz.
- Grup modları: `fill` (dolgu + kontur), `hatch` (45° tarama), `glow` (dolgu + ayrı `<grup>_glow.png` bulanık hale),
  `lift` (siluet ayrı PNG + gölge PNG → AE'de Y ofseti).
- Etiket konumu için `relief_out.json > points` (piksel izdüşümü) zaten var; yatık etiket açısı spec'te elle (`angle`).
- 50m raster ülke ölçeğinde yumuşak → yakın plan için 10m (`NE1_HR_LC_SR_W_DR`, 21600 px) indir.

## Tarihsel tema
`relief_map.py` `"theme": "kiepert"`: kabartma gölgesi → kağıt/kahverengi palet, yeşil-mavi kıyı çizgisi, isteğe bağlı kağıt dokusu
(`brand.json > styles.kinetik-atlas.kiepert.paperTexture`; dosya yoksa atlanır). Bölge/şehir ölçeğinde gerçek pafta/plan → `em-design-2026/references/historical-maps.md`.

## İndirme notu
- Natural Earth: naciscdn.org/naturalearth/10m/raster/NE1_HR_LC_SR_W_DR.zip (~300 MB) — kullanıcı onayıyla indir.
- Blue Marble: visibleearth.nasa.gov "Blue Marble Next Generation" (ör. Temmuz, 21600×10800 parça) — kullanıcı onayıyla indir.
- `caption.md`: "Harita: Natural Earth · NASA Blue Marble" (zorunlu değil, önerilir).

## Tuzaklar
- `glow` dolu halo yakın planda (z ≥ 3) kocaman leke olur → halka (kenar parlak, iç %25); `relief_map.py` düzeltildi.
- Plaka kenar payı: kadraja girecek her nokta ≥ %15 içeride; değilse plakayı genişlet.
- Etiket/iğne y ≤ 1450 (≈ %75): uzun rota karelerinde merkezi aşağı değil yukarı kaydır, alt uç noktası altyazıya düşmesin.
- Wikimedia Commons toplu indirmede 429 verir → dosya başına ≥ 5 sn bekle, arka planda yeniden dene; LoC Cloudflare doğrulaması
  gösterir (aşılmaz) — Commons kopyasını bekle.
