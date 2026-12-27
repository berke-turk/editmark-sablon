# Yerleşim kuralları (her markada baştan uygulanır — elle kare kare kontrol etme)

Gerçek projelerde yakalanan hatalardan derlendi. Kuralların çoğu `app_promo.jsx` içinde **kod olarak**
uygulanır; geri kalanını generator'ın QA raporu (`cache/build_report.txt` > `QA ...`) yakalar.

## Akış (token tasarrufu)
1. promo.json yaz → generator'ı çalıştır → **yalnız raporu oku** (`QA: N kutu, 0 sorun` olmalı).
2. Sorun varsa promo.json'daki konum/genişliği düzelt → yeniden kur (render yok). 0 sorun olunca render.
3. Render sonrası **tek** kontak sayfası (9–12 kare: her beat'in giriş+orta karesi). Kare kare izleme yok.

## Kurallar
| # | Kural | Nasıl uygulanıyor |
|---|---|---|
| 1 | **Ölç, sabit sayı yazma.** Metin/pill boyutu `sourceRectAtTime` ile ölçülür, yığınlar ölçülen yükseklik + boşluk token'ıyla kurulur. | `fitAnchor`, `pillSize`, CTA yığını |
| 2 | **Tek hizalama ekseni.** "L" düzende kicker, başlık, pill grubu aynı sol kenara (`textX`) yaslanır; "C" düzende grup olarak ortalanır. Bir öğeyi kendi merkezine göre konumlayıp kolondan kaydırma. | `title`, `flowPills` |
| 3 | **Birden çok cihaz aynı karede → 2D.** 3D katmanlar aynı Z'de dönerken birbirinin içinden geçer (girişte "telefonlar birbirine giriyor"). Yelpazede ortadakiler üstte, giriş stagger'lı. | `phone(..., {flat:true})`, montaj sırası |
| 4 | **Aynı tür öğe grubu = eşit boşluk, eşit yükseklik, aynı hareket fazı.** Bir satırdaki pill'lere ayrı ayrı `sin(time+index)` salınımı verme (biri yukarı biri aşağı → "kayık" görünür). | `bob:false` satırlarda |
| 5 | **Pill/etiket grubu başlığın altında, ölçülmüş mesafeyle** (≥ 0.6 × başlık boyu). Telefonlarla çakışmaz. | `flowPills(titleBottom + gap)` |
| 6 | **Dikey yığında boşluk token'ları:** logo→slogan 44, satır arası 8, slogan→alt satır 26, alt satır→butonlar 64, butonlar→URL 30 (1080 ref). URL hiçbir zaman buton satırına değmez. | CTA `GAP` |
| 7 | **Metin; cihaz, UI kartı veya başka metinle çakışmaz ve ≥ 24 px nefes payı bırakır** (değmek de hata). UI kartı/pill'in cihaz üstüne binmesi bilinçli overlay'dir (serbest). | QA `CONFLICT` tablosu |
| 8 | **Açık içerik (beyaz sayfa) üstündeki cam koyu tint** (`"dark": true`), yoksa beyaz yazı okunmaz. | `tintOpts` |
| 9 | **Güvenli alan:** 9:16'da metin/pill y ∈ [200, H−380], kenar ≥ 48 px; 16:9 kenar ≥ 60 px. | QA güvenli alan |
| 10 | **Logo animasyonu:** markanın shape logosu + kendi animasyonu varsa o kullanılır (`logo-reveal.md`); PNG'yi blur/scale ile açmak "ucuz" durur. | `logoShapes()` |
| 11 | **Font oturumu:** generator'dan önce `verify_fonts.jsx` OK değilse `fonts.ps1 -LoadOnly`. | em-ae-bridge |
| 13 | **Metne sarılan kap (pill/buton) genişliği ve metin anchor'ı render anında metinden okunur** (`sourceRectAtTime(time)` expression) — boyut değişse de sığar, metin kabın içinde ortalı kalır. | `glass(o.fitText)`, `fitAnchor` |
| 14 | **Parent atarken `setParentWithJump`**, asla `layer.parent =`. Atama dünya görünümünü korumak için çocuğun scale/rotasyonunu telafi eder: kontrol null'u t=0'da %90 ise çocuk %111 olur ("Hazır" taştı, kart metinleri büyüdü); telefon t=0'da 24° eğikse tap halkası ters eğilir. **Null anchor'ı da okunur** (AE 2026: [0,0]); çocuk ofseti = `anchor + offset`. | `child()`, `tapRing()` |
| 12 | **Ses AE'de değil Premiere'de miksleniyor** (VO + müzik + SFX cue). AE yalnız görüntü verir. | `audio: "premiere"` → `cache/sfx_cues_*.json` |

## QA çakışma tablosu (generator)
Çakışma sayılan çiftler: metin×UI, metin×cihaz, metin×pill, pill×cihaz (montaj), UI×UI, pill×pill, metin×metin,
logo×metin. Zaman aralıkları 0.1 sn'den fazla örtüşüyor ve alan > 4 px ise raporlanır.
Yeni beat tipi eklerken her görünür öğe için `box(kind, …)` / `textBox(…)` kaydet — yoksa QA onu göremez.
