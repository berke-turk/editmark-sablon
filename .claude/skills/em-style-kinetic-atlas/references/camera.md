# Kinetik Atlas — kamera grameri ve geçişler

Temel: sabit plaka(lar) + AE dönüşümü (tarayıcıda kamera oynatma titrer — `em-design-2026/references/maps.md`).
Kamera = null (`CX, CY, Z` slider; mevcut `relief_map.cam [[t, cx%, cy%, z]]` biçimi) + eğim için plakanın 3D katman olması
ve AE kamerası. Comp motion blur açık (shutter 180°, faz −90) — yalnız kamera hareketinde fark edilir.

## Hareket sözlüğü
| Hareket | Ne zaman | Nasıl | Süre |
|---|---|---|---|
| `push` | aynı yerde vurgu ("tam burada") | Z +%8–15, hedef sabit | 0.8–1.5 sn |
| `pan` | yakın komşu hedef (≤ 1 ekran) | CX/CY kayar, Z sabit | 0.6–1.0 sn |
| `fly` | uzak hedef (Lizbon → Pekin) | **yay**: Z önce %30–50 düşer, ortada en geniş, hedefte geri çıkar (MapLibre flyTo mantığı); CX/CY expo in-out | 1.0–1.6 sn |
| `tilt` | arazi/ölçek hissi, "oraya iniyoruz" | plaka 3D, X rotasyonu 0 → 35–50° + Z artışı; etiketler 2D kalır (ekrana bakar) | 1.0–1.4 sn |
| `whip` | konu değişimi, sahneyi saklayan kesme | 6–8 karede hızlı pan + Directional Blur (açı = hareket yönü) → kesme blur'un tepesinde | 0.3 sn |
| `zoom_through` | haritadan sahneye/sahneden haritaya | hedef noktaya hızlı dalış (Z ×3, 10 kare) + Radial/Camera blur; sonraki sahne aynı noktadan ölçek 1.3 → 1.0 açılır | 0.4–0.6 sn |
| `globe` | açılış, kıtalar arası atlama | CC Sphere (Blue Marble eşdikdörtgen doku) döner → hedef ülkeye gelince düz plakaya erit (dissolve 8 kare, aynı merkez) | 1.5–2.5 sn |
| `drift` | bekleme (tutuş) | Z +%2–3 / 2 sn, doğrusal | — |

Easing: varış expo-out (`brand.json > motion.easeIn`), kalkış hızlı; `fly`/`tilt` expo in-out. Overshoot yok (harita sallanır).

## Zamanlama
- Hareket **iniş kelimesi**ne göre: `land: "Pekin"` → kamera o kelimenin başlangıcında yerinde, başlangıç = iniş − süre.
- Bir cümlede en fazla 1 büyük hareket (`fly`/`tilt`/`globe`) + 1 küçük (`push`/`drift`).
- Ardışık harita beat'leri kesmesiz zincir (önceki son kamera konumundan devam; `chain` mevcut generator'da var).
- Harita bloğu ≤ 12 sn ise araya tipografi sahnesi koymadan sürdür; daha uzunsa bir `slam`/`count` ile nefes ver.

## Harita ↔ tipografi geçişleri
| Geçiş | Akış |
|---|---|
| `type_to_map` (kelime pencere) | dev kelime (ülke/şehir adı) kareyi doldurur → harflerin içi haritayı gösterir (track matte) → kelime büyüyüp ekranı aşar → harita tam kalır |
| `map_to_type` | kamera hedefe `zoom_through` → koyu zemin, aynı kelime `slam` ile gelir |
| `match_shape` | haritadaki ülke silueti kalkar (`lift`) → harita söner, siluet kart/ikon olarak tipografi sahnesinde kalır |
| `whip` | iki uzak harita hedefi arasında `fly` yerine (konu değişiyorsa) |

## Kurallar (mevcut tuzaklardan)
- Plaka kenarı asla kadrajda değil: CX/CY `clamp`; `fly` ortasındaki geniş Z'de de (plakayı yeterince büyük üret).
- Plakayı kendi zoom'unun üstünde > ×1.6 büyütme (yumuşar) → yakın plan için ikinci, dar plaka; zincir kuralı `maps.md`.
- 9:16 her zaman tam dolu; bant harita yok.
- Eğik (`tilt`) karede etiket/iğne plakaya bağlı değil ekran uzayında tutulur (`toComp` ile konumu izler), okunur kalır.

## Generator kuralları (haritalar arası ani atlama olmasın)
- Zincirli `relief_map` geçişi: eski beat katmanları 0,4 sn daha yaşar ve söner, yeni beat'in zemini/plakası 0,4 sn'de belirir →
  iğne, yay, çip, sayı bir karede kaybolmaz (`paper_explainer.jsx` OV/OUT_FR).
- Kamera anahtar kareleri arası, konum/zoom değişiyorsa en az 0,7 sn (kelime erken/bulunamadığında anahtarlar 0,1 sn arayla
  kalıp kamera bir karede zıplıyordu). İniş kelimesi Whisper'da önceki cümleye düşebilir → bulunamazsa beat başına düşer.
- HUD kutusu yazıyla birlikte silinerek açılır (boş koyu kutu görünmesin).
- Nesne görseli iki çizgiyle değil gerçek/temsilî kesik görselle (`images`), "TEMSİLÎ" kaynak satırıyla.
