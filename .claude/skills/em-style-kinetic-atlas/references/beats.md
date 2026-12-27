# Kinetik Atlas beat kataloğu (Reels 9:16)

Durum: `globe`, `slam` (lockup dahil), `atlas.labs`, `booms`, `ring`, `nums`, `hud`, `photos`, `draw`,
kutusuz iğne etiketi **var**. Hâlâ planlandı: `tilt` (3D eğim), `word_window`, `compare` siluet, `pinPhoto` bağlantı çizgisi, `follow` kamera.
Uygulama planı: ayrı generator yazma — `paper_explainer.jsx`'e `beats.json > "style": "kinetik-atlas"` teması (zemin, palet,
etiket stili) + yeni beat fonksiyonları. Altyazı, ident, VO zamanlaması, `relief_map` kamerası ortak kalır.

## Katalog
| Beat | Ne için | Kural | Durum |
|---|---|---|---|
| `atlas` | harita sahnesi (ana beat) | `relief_map` üstüne: `theme:"atlas"`, `cam` hareket tipli (`camera.md`), `layers[].mode` = `fill` / `hatch` / `glow` / `lift`, etiket `angle` | `relief_map` **var**; tema + mod planlandı |
| `atlas.labels` | ülke/boğaz/şehir adı | coğrafyaya yatık (`angle` derece), kelimesinde girer; aynı anda ≤ 3 etiket; y ≤ 1450 | planlandı |
| `atlas.routes` / `arcs` / `movers` | yol, sefer, akış | kesikli rota + uçta ikon (gemi, tren, atlı, uçak — kendi çizimimiz/ikon seti); `follow:true` kamera rotayı izler | rota **var**; ikon + follow planlandı |
| `atlas.stat` | haritada sayı ("%20 PETROL", "3.247 KM") | Anton dev sayı kıyı/rota boyunca, birim mono; videoda ≤ 3 | `stat` **var** (kutulu) → kutusuz/yatık varyant planlandı |
| `globe` | açılış, kıtalar arası atlama | CC Sphere + Blue Marble; hedefte düz plakaya erir; videoda ≤ 1 | planlandı |
| `slam` | kanca, tek iddia | kelime kelime sert kesme, koyu zemin, beyaz + tek renk kelime; ≤ 2 sn; videoda ≤ 2 | `sign.kinetic` **var** → kelime kelime planlandı |
| `lockup` | 3–6 kelimelik kilit cümle | kelimeler blok halinde kilitlenir (bazıları 90° döner), dikdörtgeni doldurur; videoda ≤ 1 | planlandı |
| `word_window` | sahne açılışı (`type_to_map`) | dev yer adı harflerinin içinden harita, kelime büyüyüp çıkar | planlandı |
| `compare` | ölçek kıyası ("X gölü = Y ülkesi") | iki siluet aynı ölçek, biri kayıp diğerinin üstüne oturur | planlandı |
| `pinPhoto` | haritada arşiv fotoğrafı | fotoğraf kartı iğneye ince çizgiyle bağlı, kamera geçerken parallax (Z ayrı); aynı foto ≤ 1 | planlandı |
| `hud` | koordinat/ölçek göstergesi | mono, sol üst güvenli alanda; yalnız kamera hareketinde akar | planlandı |
| `count` | sıra sayacı (5→1) | sol üst rozet, vurgu renginde daire; liste videolarında | planlandı |

## Tarihsel kağıt harita eklentileri (`paper_explainer.jsx` içinde var)
| Alan | Ne yapar |
|---|---|
| `beats.json > paperMap: true` | pin/lab/sayı etiketleri mürekkep (`palette.mapInk`) + kağıt halesi (`mapPaper`); `color:"accent"` → fosforlu kalem kutusu |
| `relief_map.flags:[{point, file, ax, ay, at, until, scale}]` | dönem bayrağı sprite'ı (direk tabanı anchor = `ax, ay`), plakaya kilitli, direkten yükselir, sonra durağan |
| `labs[].hl` / `labs[].bold` | etiketin arkasında fosforlu kalem şeridi / Archivo Expanded Bold |
| `untilWord` / `startWord` | bir VO cümlesini kelimeden iki beat'e böl (kanca: şehir planı → geniş plan) |
| `mapCrossfade` (sn, vars. 0.6) | farklı plaka klasörüne geçişte çapraz geçiş ("haritanın içinden harita"); kamera/dolgu devralınmaz |
| plaka klasörü | herhangi bir tarama/plan → `base.png` + `relief_out.json {size, points}`: eski pafta, şehir planı, belge sayfası |

## Kompozisyon (1080×1920)
- Güvenli alan `brand.json > layout.verticalSafe`; etiket/iğne/sayı y ≤ 1450 (altında altyazı + Reels arayüzü).
- Odak noktası kamerada **y ≈ 760–900** (kadrajın üst-orta bölümü), altyazıya yer kalsın.
- Ritim: 1.5–3 sn'de bir görsel olay; harita bloğunda olay = kamera hareketi veya yeni dolgu/etiket.

## Örnek kurgu (45 sn, 10 cümle)
1. `globe` (hareket ortasında açılış) → 2. `fly` + `fill` ülke → 3. `slam` iddia → 4. `zoom_through` → `atlas` rota + mover →
5. `stat` rota üstünde → 6. `whip` → ikinci bölge `hatch` → 7. `pinPhoto` → 8. `lockup` kilit cümle → 9. `tilt` hedefe iniş + son
etiket → 10. son içerik cümlesi (kapanış sabit outro, Premiere'de).
