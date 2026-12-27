# Tam Harita modu — sonuna kadar izlet, AI işi gibi durmasın

Amaç insanların sonuna kadar izlemesi; araçları sahneye göre Claude seçer. → `edit-plan.md > Stil: kinetik-atlas / tam-harita`.
Bu mod seçilince aşağıdakiler `SKILL.md > İlkeler`in önüne geçer.

## 1. Tek dünya, tek kamera
- **Her kare haritadır.** Siyah tipografi kartı (`slam`/`lockup`) yok. Metin, sayı, belge, fotoğraf haritanın **üstüne, olduğu yere**
  konur (iğneli kağıt, gölgeli kart, zemine yatık etiket) ve kamera ona uçar.
- Araç seçimi serbesttir. Her cümle için "izleyici burada neyi **görmeli**?" sorusu sorulur, bileşen ona göre seçilir
  (dolgu, rota, sayı, belge kartı, 3D bina, sokak ölçeği). Kinetik tipografi yalnız harita üstünde bir anlam taşıyorsa kullanılır.
- Kesme yok, sahne değişimini kamera yapar. İstisna: kancanın ilk karesi, yani hareketin ortasından giriş.

## 2. İzletme motoru (retention)
| Kural | Nasıl |
|---|---|
| **Açık döngü** | Kanca bir soru açar, cevap (payoff) yalnız sonda görsel olarak verilir. Ortada ipucu gösterme |
| **Ara kanca** | ~20–25 sn'de bir dönüm cümlesi ("Ama…", "Peki sonra?"). Kamera o anda ölçek değiştirir (kıta → sokak) |
| **Görsel değişim ritmi** | 1,5–2,5 sn'de bir yeni olay (hedef, katman, ölçek). Hiçbir kare 2,5 sn'den uzun aynı kalmaz. Ama aynı anda tek fikir |
| **Ölçek merdiveni** | Makro (ülke) ↔ mikro (meydan, bina, belge) dönüşümlü. Kritik anlarda sokak ölçeğine dalış = his anı |
| **İlerleme hissi** | Köşede sessiz bir yıl/tarih sayacı (HUD) olay ilerledikçe akar. İzleyici "nereye gidiyor" diye merak eder |
| **Kapanış döngüsü** | Son içerik karesi, kancanın kamera açısına geri döner ama durum değişmiştir. Tekrar izleme isteği yaratır |
| **Ses taşır** | Her kamera hareketi, dolgu ve rota için bir ses. İlk 2 sn müziksiz, VO + tek vuruş |

## 3. AI slop görünümünü önleyen kurallar
**Yasak:**
- Yapay zekâyla üretilmiş görsel, insan ya da "temsilî" sahne. Yalnız gerçek arşiv fotoğrafı/belge (kaynaklı, `media/SOURCES.md`), gerçek harita
  verisi ve **dönem sınırı** kullanılır.
- Hazır "epik" süsler: ard arda lens flare, rastgele parçacık, her kesmede glitch, sahte film yanığı, turuncu-turkuaz renk düzeltmesi, ortada
  "THE STORY OF…" başlık kartı, emoji.
- Her öğenin aynı anda ve aynı easing'le hareket etmesi, lineer anahtar kare, her geçişte aynı whip-zoom.
- Ekranı etiketle doldurmak. Yalnız VO'da adı geçen yer etiketlenir. Altyazı dışında ekranda ≤ 3 kelime.

**Zorunlu (el emeği hissi):**
- **Kesinlik:** gerçek koordinat (ilçe merkezi, meydanın kapısı), gerçek tarih ve gerçek belge taraması. Belirsiz "bir yer" yok.
  Kesinlik, AI'ın taklit edemediği şeydir.
- **Ağırlıklı kamera:** hafif hazırlık (anticipation), speed-graph easing (lineer değil), küçük sönümlü oturma, hareket bulanıklığı (180°).
  Uçuşta irtifa yükselir ve iner (yay), düz çizgi değil.
- **Katman derinliği:** arazi / sınır-dolgu / etiket / pus-bulut ayrı katman, kamera hareketinde hafif paralaks. Yüksek irtifada atmosfer pusu.
- **Elde çizilmiş iz:** rota çizgisi değişken kalınlıkta, kalem baskısı hissiyle (Trim Paths + hafif Roughen, ucu yuvarlak). İşaretler haritaya
  keçeli kalemle yapılmış gibi, sonradan yapıştırılmış ikon gibi değil.
- **Tek ışık, tek doku:** bütün videoda aynı harita görünümü, aynı ışık yönü, aynı ince grain. Kart ve iğnelerin gölgesi aynı yöne düşer.
- **Hiyerarşi ve boşluk:** her karede bir kahraman öğe, kalan yer nefes alır. Renk kuralı: vurgu rengi = konu, kırmızı = tehlike/hüküm, beyaz = bağlam.
- **Belge haritada:** belge kartı haritada olayın yerine iner, gölgesiyle durur. Kamera belgeye yaklaşır ve fosforlu
  kalem tek satırı çizer, sonra kamera kalkıp haritaya döner.

## 3b. Tarihî konu
Harita dönemin haritası olur, taraflar bayrakla gösterilir → `em-design-2026/references/historical-maps.md`. Kağıt haritada etiket mürekkep
renginde, vurgu rengi fosforlu kalem gibi kullanılır.

## 3c. Söz–ekran senkronu
En sık hata: VO bir aktörden söz ederken haritanın boş durması ya da karşılığın küçük bir chip olması. Kural:
1. **Senaryo tablosu önce:** VO'daki her aktör, terim, yer, tarih ve sayı için bir satır yazılır: kelime → ekrandaki öğe → nasıl
   girer. Örnek: "şirketin kurucusu" → portre rozeti; "kuzeyden gelen ordu" → bayrak ve kuzeyden gelen ok; "üç milyon" → dev sayaç.
2. **Söylendiği an girer:** Öğe kelimenin başından 0.1–0.3 sn önce girmeye başlar ve kelimede oturur (`at: "<kelime>"`).
   Soyut terim ("enflasyon", "ateşkes") de **büyük** kinetik yazıyla ya da bir sembolle girer. Mono chip yalnız ikincil bilgidir
   (tarih, kaynak), terimin kendisi olamaz.
3. **Boşluk yok:** Ekrana 3 sn'den uzun süre yeni öğe girmeyen aralık olmaz. Kamera kayması tek başına yetmez; harita üstünde
   gelişen bir şey olmalı (ok çizilir, dolgu yayılır, sayaç döner, portre iğnelenir).
4. **Yazı kalitesi:** Ekrandaki terim büyük ve okunur olmalı: atlas fontu ≥ 90 px, koyu gölge ya da kutu. Aynı renk zemin
   üstüne aynı renk yazı yok. Kenardan taşan ya da kırpılan yazı yok.
5. **Denetim:** render öncesi `python -I -X utf8 scripts/tools/sync_audit.py <bölüm>` → boşluklar ve karşılıksız kelimeler listesi
   boş olmalı (ya da her satırın gerekçesi `qa/` raporunda yazılı).

## 4. Render öncesi öz-denetim (QA)
1. Videoyu sessiz ve 1× hızda izle: 2,5 sn'den uzun durağan kare var mı? (`qa/` raporuna zaman kodu yaz.)
2. Aynı anda iki yeni öğe giriyor mu?
3. Ekranda VO'da geçmeyen etiket var mı? Tersi: VO'da geçip ekranda karşılığı olmayan ad/terim var mı? (`sync_audit.py`, §3c)
4. Lineer hareket, tekrar eden aynı geçiş var mı?
5. Her görselin kaynağı `SOURCES.md`'de var mı? AI üretimi ya da temsilî görsel var mı?
6. Kapanış karesi kancaya dönüyor mu? Payoff sondan önce görsel olarak ele verilmiş mi?
7. Harita dönem sınırını mı gösteriyor (`maps.md`)?

## QA aracı
`tools/whisper/.venv/Scripts/python.exe scripts/tools/render_qa.py <bölüm> <render.mp4>` → `qa/<render>_sheet.jpg` (her cümleden 2 kare) +
`qa/<render>_static.txt` (10 fps kare farkıyla ≥ 2,5 sn durağan bölüm).
