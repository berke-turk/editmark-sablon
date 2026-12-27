# Tarihsel harita + güç sembolleri — tarihî konularda

**Önce sadelik:** kısa videoda zemin haritası **yazısız** olur; basılı yazılı eski paftalar zemin olarak kullanılmaz, okunmaz.
Zemin = `relief_map.py` atlas + `dem` (geniş, z9). **Şehir ölçeğinde DEM yok** (tırtıklı kıyı, bulanık tepe) → `map_plates.mjs`
`"minimal": {land, water, coast}, "dpr": 4` (OSM vektör kara/su; yol, bina, yazı yok); modern kıyı dolgularını dönem kıyısına göre düzelt.
Ekrandaki tek yazı kendi iğne/etiket/çiplerin. Eski pafta yalnız kısa bir "belge" kartı olarak (fotoğraf gibi) girebilir.

Kural: tarihî konuda sınırlar **dönemin sınırı** olur ve **kimin elinde** olduğu bayrak ya da dolguyla söylenir. Stil fark etmez.

## 1. Ölçek merdiveni (kamu malı kaynaklar)
| Ölçek | Kaynak | Araç |
|---|---|---|
| Geniş (ülke, iki şehir aynı karede) | Natural Earth + AWS Terrain Tiles DEM | `relief_map.py` `"theme": "atlas"`, `"raster": "NE1_HR_LC_SR_W.tif"`, `"dem": {"zoom": 9}`, `"borderWidth": 0`; beat'te `"paperMap": false` |
| Bölge (il, ilçe) | dönemin kamu malı paftası (Library of Congress, Commons, David Rumsey — lisansı kontrol et) | `assets/maps/<ad>/` (git dışı) |
| Şehir | dönem şehir planı ya da OSM `minimal` | `map_plates.mjs` |

**Yakın planda DEM'siz Natural Earth kabartma kullanma:** 50m raster ≈ 30 px/derece, plaka 360 px/derece → 12× büyür, bulanık.
Plakanın px/derece'sini karşılayan veri şart: `dem` = terrarium z9 ≈ 364 px/derece (önbellek `assets/maps/terrain/`, git dışı).
Yeni plakayı önce plaka pikseliyle 1:1 kırpıp bak. Geçiş: kamera şehre dalarken bir sonraki haritaya **çapraz geçiş**
("haritanın içinden harita"). Aynı videoda kaynaklar değişse de tek ışık + aynı grain.

### Eski paftayı hizalama
- Eski haritalarda iç bölgelerde **5–10 km çizim sapması** olur. Serbest affine fit bunları içine alıp paftayı bozar → paftayı kendi
  derece ölçeğiyle kullan. **İğneyi haritanın çizdiği kasaba simgesine** koy, modern koordinata değil.
- Komşu iki paftayı ortak enlem/boylam çizgisinden, ölçek oranlarını eşitleyerek dik.
- Kadraj paftanın iç çerçevesinde kalmalı: lejant, kütüphane damgası ve kenar yırtığı kareye girmez.
- Arşiv sitesi otomasyonu engelliyorsa (403, bot doğrulaması) zorlamadan Commons kopyasını kullan.

## 2. Bayrak ve güç sembolleri
- Taraflar sınıra/şehre dikilen **dönem bayrağıyla** gösterilir (iğne + direk + bayrak, tek seferlik açılma, sonra durağan).
- **Aynı bayrağı kullanan iki taraf rozetle ayrılır** (arma, kurum amblemi). Olmayan bayrağı uydurma.
- Modern bayrak değil, dönem bayrağı. Set: `assets/flags/` (nasıl ekleneceği `assets/flags/README.md`).
- Bir karede en fazla 3–4 bayrak; gerisi tek renk tarama ile verilir.

## 3. Renk dili (kağıt harita üstünde)
Vurgu rengi = **fosforlu kalem** (konu): dolgu ≤ %16 veya kalem halkası, düz boya yok. Kırmızı = hüküm / tehlike (tarama veya iğne).
Mürekkep (`ink`) = etiket, kağıt halesiyle. Beyaz etiket ve koyu gölge kağıt haritada kullanılmaz.
