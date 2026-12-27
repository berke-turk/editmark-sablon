# Paper Explainer beat kataloğu (Reels 9:16) — ne zaman hangisi

Generator: `scripts/ae/paper_explainer.jsx` (beat → `BEAT_FNS`). Stil: `styles.md` #11. Hat: `editmark/references/reels-pipeline.md`.
Küçük örnek spec: `templates/episode/beats.example.json`. Her beat'in tüm alanları generator'daki yorumda yazar.

## Kanıt merdiveni (sahneyi neyle göstereyim?)
Anlatılan olguyu gösterebilen en güçlü kanıtı seç; yoksa bir alt basamak:
1. **Belge**: `quote` (alıntı kendi dizgimizle; belge sayfası NC/telifliyse gösterme).
2. **Yerinde iz**: kitabe, tabela, yazıt → `photo` + `notes` (çerçeve + etiket). "Bak, burada yazıyor" hissi.
3. **Fotoğraf**: `photo` card/full, eski/yeni → `then_now`.
4. **Yer/yol**: `map_plates` (iğne, rota, gezgin işaret).
5. **Soyut**: `equation`, `stat_card`, `options`, `stamp`, `sign`.

## Katalog
| Beat | Ne için | Kural |
|---|---|---|
| `photo` full | hook, "bugün" | ilk kare dolu; yavaş itme ≤ 1.07; etiket nesneye binecekse `tagBox: true` (vurgu renginde kutu) |
| `photo` card | arşiv/kanıt fotoğrafı | basılı kart, eğim ±1–3°; aynı fotoğraf bir videoda **bir kez** |
| `photo` + `notes` | kitabe/tabela/ayrıntı | çerçeve kelimede çizilir, etiket 0.3 sn sonra; foto başına **≤ 2 not**; etiket ≤ 34 karakter (≈ 750 px) |
| `photo` + `dim` | ölçek ("≈ 9 m") | ölçü çizgisi nesnenin yanında, üstüne binmez; etiket ortada |
| `photo` full + `closing` | kapanış/bayram/anma cümlesi | düz bayrak/logo + kutu yerine **dönemin arşiv fotoğrafı** (dikey kadraj ara) + `closing {kicker, line1, line2, sub, at, y}`: alttan karartma + serif başlık; blok y 900–1300 (altyazı ≈1400); `push` ≤ 1.02 (baş üstten kesilmesin) |
| `then_now` | taşınma, değişim | iki fotoğraf aynı ölçekte; geçiş kelimede, ≥ 1.2 sn |
| `quote` | belge cümlesi | ≤ 3 satır, satır ≤ 24 karakter; vurgu tek satır (kalem); kaynak mono satırı zorunlu |
| `sign` | ad verme, madde, manşet, kilit cümle | `style` zorunlu seçim (aşağıdaki stok); eski `plate` (mürekkep plaka) yalnız eski bölümler için |
| `stamp` | kanca kırılması ("YANLIŞ", "BOZULMAZ") | tek kelime; kırmızı damga + sarsıntı; videoda ≤ 1 kez |
| `options` (+ `tag`, `style`) | yok/var listesi, cevaplar | ≤ 3 madde; madde metni kelimesinde girer; stil rotasyonu aşağıda |
| `equation` | süre/fark ("1950–1980 = 30 yıl") | uzun ifade tire ile, ok karakteri sığmaz |
| `timeline` | 3–4 tarihli olay | her satır kendi cümlesinde |
| `clock` | saat saat ilerleyen hikâye ("10.00 → 18.00 → 20.30") | `time`, `fromTime`, `at` (süpürme kelimesi; Whisper rakam yazar → `"10\|onda"`), `label`, `tag`, `mark`; videoda 2–3 kez |
| `map_plates` | yer, yol, yolculuk | aşağıdaki harita grameri |
| `section` | iki katmanlı kesit (su, toprak, atmosfer) | yazılar `labels {left, right, upper, depth, lower, marker}` |
| `cta` | video içi kapanış kartı | kanal sabit outro kullanıyorsa kullanma; yorum sorusu açıklamaya |

## Varyantlar ve rotasyon (hep aynı tasarım olmasın)
| Eksen | Seçenekler | Ne zaman |
|---|---|---|
| Zemin (`ground`) | kağıt (varsayılan) · `"mat"` kesim matı | mat yalnız kart/fotoğraf beat'inde (mürekkep yazı mat üstünde okunmaz; `tag` otomatik kutulu olur) |
| Liste (`options.style`) | kartlar (varsayılan) · `"strike"` çizgili fiş kartı + kırmızı üstü çizme · `"strips"` mürekkep şeritler | strike: "yoktu / yanlış / iptal" listesi (maddeler baştan görünür — `at` verme, kart boş kalır; çizgi `strikeAt` kelimesinde) · strips: 2–3 kısa başlık cümlesi · kartlar: numaralı cevaplar |
| Fotoğraf etiketi | `tag` (mono + kalem) · `tagBox` · `place {title, sub}` + `credit` | gerçek bir yer/kişi fotoğrafında `place`; atıf gerekiyorsa `credit` |

### `sign.style` stoku
Sabit kalan: altyazı (anlatım metni), ident, outro, palet, fontlar. Değişen: beat'in iç tasarımı, **anlatıya göre** seçilir.
Ortak alanlar: `kicker` (yoksa `note.text`), `line1`, `line2`, `sub`, `at` (giriş), `markAt` (vurgu).
| style | Kaynak | Ne zaman | Özel alan |
|---|---|---|---|
| `doc` | Vox belge sayfası | kanun maddesi, tutanak, karar cümlesi: "bak, metinde böyle yazıyor" | `lines[]` (≤ 3, ≤ 26 kr.), `mark` (vurgulu satır) |
| `chip` | DW/Guardian çipleri | olay bildirimi: yer + tarih + ne oldu (haber anı) | `kicker` = yer (vurgu renginde çip), `sub` = tarih (mürekkep çip) |
| `kinetic` | AJ+/FT tam ekran | kanca kırılması, tek büyük iddia; videoda ≤ 1 | `line1` `\r` ile 2 satır, BÜYÜK HARF |
| `editorial` | The Atlantic | ciddi/törensel alıntı, yıl dönümü | `num` (kırmızı dev rakam: "10", "1") |
| `circled` | Vox el çizimi halka | tek kelimenin anlamı/çelişkisi ("adı buydu") | `line1` tek kelime, `line2` el notu (kırmızı) |
| `typewriter` | telgraf/daktilo | metnin "o an yazılması" (ilan, telgraf, karar) | `line1` mono, `\r` satırlar, `cps` (harf/sn) |
Kurallar: bir videoda aynı stil ≤ 2 kez; art arda iki bölümde aynı **ilk** sign stili yok; `plate` artık seçilmez.
Alıntı metni birincil kaynaktan harfi harfine.

**Rotasyon kuralı:** her bölüm `edit-plan.md > Stil`e kullandığı seti yazar; aynı liste stili ve aynı zemin dağılımı art arda
iki bölümde kullanılmaz. Bir videoda mat en fazla 2–3 beat (yoksa yeni monotonluk). Yeni varyant eklemek için önce referans taraması yap.

### Arşiv Dosyası bileşenleri (styles.md #12 — generator'da **var**)
| Beat / alan | Ne için | Kural |
|---|---|---|
| `relief_map` | ülke/kıta ölçeği tarihî harita, güç dengesi | plaka `relief_map.py`; `cam:[[t, cx%, cy%, z]]`; dönem dolgusu `layers` (Linear Wipe, 270 = soldan sırayla) modern sınırla yaklaşık → "≈ yıl" çipi zorunlu; harita **her zaman tam ekran** (z ≥ 1; bant/boş şerit YOK); geniş bölge için plaka **dikey** üretilir (`size` 4320×5760: Z=1'de plaka eninin %75'i görünür) ya da **takip kamerası**; bölge kenarındaki noktalar plakanın içinde kalsın (≥ %15 pay) |
| `relief_map.routes` / `arcs` | yolculuk, elçi, haber | plaka uzayında shape + Trim (ekranda sabit kalınlık, çekirdek + yarı saydam hale); `stops:[[nokta, kelime]]` → her durak kendi kelimesinde; `arcs` iki nokta yay (`dash`, `flow` = akan telgraf, `arrow`); `movers` şerit anahtarlarını izler; ara güzergâh tahminse yalnız kaynaktaki duraklar etiketlenir |
| `relief_map.pins` | yer | kırmızı ya da vurgu renginde nokta (`lime: true` / `color: "accent"`) + beyaz halka, etiket; etiket güvenli alana kıstırılır (sol 60, sağ 140); yakın iki durakta biri `below` |
| `cutout` | kişi + yer ("X, Paris'te") | `scripts/tools/cutout.py` (lokal rembg + beyaz kontur, s/b); ekran uzayında, hedef iğneyi örtmez; videoda ≤ 2 |
| `dossier` | gizli emir, madde madde belge | `folder` (manila kapak), `cards` (printPhoto + `opacity` soluk belge + `notes[].ring` kırmızı halka), `num` dev serif 01–04, `typed` daktilo fişi, `split` iki kutu, `stamp` "GİZLİ" (≤ 1 / 30 sn) |
| `board` | "bunu kim biliyordu?" | ≤ 3 polaroid (s/b, 4:5 kırpım), isim kelimesinde iğne; kırmızı ip Trim; ortada fiş; **her kişiye ayrı, kimliği doğrulanmış portre** (grup fotoğrafından tahmin kırpım yok) |
| `split` | söylenen ↔ gizlenen | üst yarı s/b arşiv + karartma + alıntı (`typed bg:false`), alt kağıt + bulanık metin (`blur`, `op`) + kırmızı çip; videoda ≤ 1 |
| `tabs` (beats.json) | bölüm sekmesi | `tabY` 236 (üst güvenli 220); `dark` beat'te koyu zemin; bölüm değişince açılır; içerik y ≥ 330; **kancada sekme yok**, ilk sekme 1. bölümle başlar |
| ardışık `relief_map` | harita bölümleri arası | kesme yok: kamera önceki son konumdan süzülür, ortak dolgu sürer (`chain`, varsayılan açık) |
| `year` / `stat` / `chips` / `credits` | dev yıl, vurgu renginde sayı kutusu, çip, kaynak | yıl ≤ 1 / 20 sn; `stat.count` sayaç, birim satırıyla ("KM · KUŞ UÇUŞU"); kaynak satırı y ≤ 1320 (altyazı üstü) |
| `photo.duotone` / `darken` | tonlanmış arşiv | Tint (lacivert → sıcak kağıt) + kontrast; üstüne kinetik yazı gelecekse `darken` 50–60 + `sign.kinetic bg:false` |
| `docCard` (`doc`) / `inkQuote` | uzun belge alıntısı / dolaylı anlatım | `doc`: sabit gri çubuksuz belge sayfası (5 satıra kadar); `inkQuote`: mürekkep kutu, vurgu renginde alt çizgi (koyu zeminde Multiply kalem görünmez) |

## Kompozisyon (1080×1920)
- Güvenli alan `brand.json > layout.verticalSafe` (üst 220, alt 420). Altyazı `H − 420 − 70` çizgisinde → not, etiket,
  iğne **y ≤ ~1450**'de kalsın (altında altyazı ve Reels arayüzü).
- Tek odak: aynı anda en fazla bir yeni vurgu öğesi girer (çerçeve, iğne, kalem); ikincisi ≥ 0.3 sn sonra.
- Okuma süresi ≥ kelime × 0.3 + 0.5 sn; etiketi okunmayacak kadar kısa sahneye koyma.
- Ritim: 1.5–3 sn'de bir görsel değişim; bir beat 6 sn'yi geçiyorsa içinde ikinci olay (not, iğne, kalem) olsun.
- Sallantı yok (yazı, çizgi, not); yalnız fotoğraf kartı girişte ≤ 0.5 sn titrer.

## Harita grameri (`maps.md` + bu bölüm)
- **Ülke ölçeği** (z≈5): rota vurgu renginde yay (`plates.json > routes`, Bezier), yön `hlWipe` ile (batı→doğu 270,
  doğu→batı 90, güney→kuzey 180). Rotada **aktör işareti** (`movers.label`: "KERVAN", "HABER", "SEN"): kim yolculuk ediyor?
- **Aynı kamera, iki olay**: ikinci plakayı `hlOnly: true` ver (taban eklenmez, ilk rotayı örtmez), her rota kendi kelimesinde.
- **Zoom zinciri** (ülke → şehir → 3D): plakalar ~3–4 zoom aralıkla (5.0 → 9.2 → 13.3 → 15.9); gelen plaka `in`'i kendi
  zoom'unda biter, giden `out`'u ondan sonra başlar (`maps.md`); kullanılmayan vurgu `hlAt: "end"` ile gizlenir. Son plakada
  iğne + callout (vurgu renginde kutu).
- **Çerçeve:** ülke plakasında beat sırasında zoom ≤ +0.15 ve `screen` = odak noktasının plakadaki doğal pikseli
  (`plates_out.json > points`); aksi halde odak ortaya kayar, kenardaki şehir etiketi kesilir.
- Yıl/olay etiketi koyu haritada `tag` → otomatik `tagBox` (vurgu renginde kutu); Multiply kalem koyu zeminde görünmez.

## Yeni bileşen eklerken
1. `BEAT_FNS`'e fonksiyon + üstüne spec yorumu; sabit sayı yerine `s` ölçeği ve `P`/`B.color` paleti.
2. Bu tabloya satır + `reels-pipeline.md` beat listesi.
3. İlk kullanıldığı bölümün `edit-plan.md`'sine ve QA karelerine bak; hata → kural (generator yorumu + bu dosya).
