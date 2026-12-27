# Harita animasyonu (konum gösterme) — editmark tarifi

Düz kağıt üstü çizgi harita zayıf durur; varsayılan koyu 3D plaka + vurgu renginde konu.

## Stil
- Zemin koyu marka (`#0F0F14`), deniz koyu mavi-gri, yollar kısık gri, eğik planda 3D binalar.
- Konu = **vurgu renginde** (`color.accent`) parlayan sınır + yarı saydam dolgu; bağlam (komşu yapı) = **beyaz kesikli** sınır.
- Etiket: kutulu callout (konu vurgu renginde kutu + koyu yazı, bağlam beyaz kutu), iğne kırmızı + beyaz halka.
- Yer adları AE'de mono, aralıklı; harita sağlayıcısının etiketleri kapalı.
- Atıf ekranda istenmiyorsa beats.json `"mapCredit": "description"` → atıf + `openstreetmap.org/copyright`
  linki her bölümün `caption.md` açıklamasına zorunlu (OSMF LWG 2022: harita yapımın odağı değilse açıklama yeterli).

## Akış (Reels kanca, ~4 sn)
1. Geniş şehir (üstten) — yer adları belirir.
2. Kesintisiz zoom → semt (üstten) → hedef (eğik 3D), plakalar Z aralığında erir.
3. Vurgu sınırı çizilir (Linear Wipe) → iğne düşer (stamp SFX) → callout pop.

## Nasıl
1. `media/map/plates.json` (merkez, zoom, pitch, bearing, noktalar) + `highlight.geojson` (OSM poligonları, Overpass).
2. `node scripts/tools/map_plates.mjs <bölüm>/media/map/plates.json` → `plates/*.png` + `*_hl.png` + `plates_out.json`.
3. beats.json `map_plates` beat'i (bkz. paper_explainer.jsx yorumu). Zoom anahtarları: [[t, Z]...]; plaka `in/out` Z aralıkları.

## Rota / akıntı
- `plates.json > routes: {ad: {plate, coords}}` → o plakanın vurgu PNG'sinde rota + `plates_out.json` piksel izdüşümü.
- Elle yazılan lon/lat rota dar su yolunda karaya taşar → `python scripts/tools/route_snap.py <plates.json> <rota>` suyun ortasına
  oturtur (yalnız pitch 0), sonra `map_plates.mjs` yeniden. Ters yön rota: `"reverseOf": "<rota>"`.
- AE: `map_plates.movers` ("SEN" işareti rota boyunca kayar, `range` 0–1), rota açılışı `hlWipe` (0 yukarıdan, 90 sağdan,
  180 aşağıdan, 270 soldan). MapLibre 512 px karo: zoom z'de m/px ≈ 78271·cos(enlem)/2^z (256 px formülü 2× yanıltır).

## Kabartma (ülke/kıta ölçeği harita)
Epic History tarzı: gri kabartma kara, koyu deniz, ince sınırlar; taraflar dolgu (karşı taraf = kırmızı tarama, konu = vurgu rengi).
Koyu 3D MapLibre şehir/semt ölçeğinde kalır; ülke→şehir zinciri gerekiyorsa kabartma plakadan MapLibre plakasına erit.
- Veri (kamu malı, git dışı): `assets/maps/naturalearth/` — `GRAY_50M_SR.tif` + `ne_50m_admin_0_countries` (naciscdn.org/naturalearth).
  Yakın zoom için 10m `GRAY_HR_SR` indir (50m ≈ 30 px/derece; 4320 px plakada ~2.5× büyütme, yumuşak).
- `python scripts/tools/relief_map.py <bölüm>/media/map/relief.json` → `relief/base.png`, `<grup>.png`, `<rota>_route.png`, `relief_out.json`.
  Spec: `center`, `spanLon`, `size`, `groups {iso[], color, alpha, hatch}`, `points`, `routes`.
- Modern sınırla dönem yaklaşığı (birden çok bugünkü ülkenin birleşimi) → ekranda "≈ yıl" etiketi.
- Natural Earth atıf istemez; yine de `caption.md`'ye "Harita: Natural Earth" yaz.

**Tam ekran kuralı:** harita karesi her zaman 9:16'yı tam kaplar; bant harita kullanılmaz. Kabartma plakası
dikey üretilir (`relief_map.py` `size` ör. [4320, 5760]); generator ölçeği kapak değerinin altına indirmez.

**Dönem sınırı kuralı:** tarihî haritada modern sınır gösterilmez. `relief_map.py` grup `subtract` / `add` ile bugünkü ülke
poligonundan bölge çıkar ya da ekle (`[[lon, lat], …]`). Yaklaşık sınır → ekranda "≈ yıl" çipi.

## Tarihsel konu → dönem haritası + bayraklar
Her tarihî videoda: `historical-maps.md` (ölçek merdiveni, eski pafta kullanımı, dönem bayrakları, hizalama).

## Kurallar
- Kamerayı tarayıcıda karede oynatma (titrer) → sabit plaka + AE dönüşümü.
- Plaka ölçeği büyütme yapmasın (yalnız geçişlerde kısa süre); plaka kenarı kadraja girmesin (`clamp`).
- **Zoom zinciri geçişi:** plaka yalnız Z ≥ kendi zoom'unda kadrajı doldurur (altında küçük kutu). Gelen plakanın `in`
  aralığı kendi zoom'unda **biter** (ör. zoom 9.2 → `in: [8.6, 9.2]`), giden plakanın `out`'u ondan **sonra** başlar
  (`out: [9.2, 9.5]`). Aksi halde kenarları görünen küçük kutu ve arkada kağıt görünür.
- Overpass zaman aşımında aynaları dene: overpass-api.de, overpass.kumi.systems, overpass.private.coffee.
