---
name: em-style-kinetic-atlas
description: "Kinetik Atlas" görsel stili — harita tabanlı, kamera hareketiyle akan Reels/Shorts dili: uydu/kabartma harita üzerinde sürekli kamera (itme, uçuş, dalış, küre), ülke dolgusu/parlama/kalkma, coğrafyaya yatık etiketler, kesikli rotalar, dev sayılar ve kinetik tipografi (kelime kilidi, sert kesme). Kullanıcı stil menüsünden "kinetik-atlas"ı seçtiğinde ya da "harita üzerinde oynasın", "kamera hareketli geçiş", "tipografik harita" dediğinde kullan.
---

# Kinetik Atlas (stil id: `kinetik-atlas`)

`em-design-2026` (Kağıt Arşiv) ile aynı kanal sabitleri, farklı sahne dili.
Stil menüsü ve seçim kuralı: `editmark/references/style-menu.md`.

## Fikir
Video **tek bir dünya haritasında** geçer; kamera her cümlede yeni hedefe gider ve **kesme yerine kamera hareketi** sahneyi
değiştirir. Harita dışı anlar (kanca, iddia, sayı) kinetik tipografiyle 1–2 sn'lik sert kesmelerle araya girer ve kamera
haritaya geri dalar. Kağıt Arşiv "masaya konan belge" ise Kinetik Atlas "haritada uçan göz".

## Mod: `tam-harita`
Her kare harita, siyah tipografi kartı yok; araçları sahneye göre Claude seçer, kinetik tipografi şart değil. Amaç izletmek, AI işi gibi durmamak → **`references/full-map.md`** (izletme motoru, anti-slop kuralları, render öncesi QA). Bu mod seçildiyse aşağıdaki "Fikir" paragrafındaki tipografi araları uygulanmaz.

## Sabit kalanlar (her stilde aynı — değiştirme)
Altyazı (anlatım metni), ident ve sabit outro (kanal profilinde açıksa), VO (Premiere), `brand.json`
paleti ve fontları, 9:16 güvenli alan, harita kuralları (tam ekran, dönem sınırı, ekranda atıf yok → `caption.md`).

## Akış
1. Menüden seçildiyse `edit-plan.md > Stil: kinetik-atlas` yaz; bölüm boyunca değiştirme.
2. **Kamera senaryosu** yaz: her VO cümlesi için hedef (lon/lat veya plaka pikseli), zoom, eğim, hareket tipi, iniş kelimesi
   → `references/camera.md` grameri.
3. Plakalar: ülke/kıta ölçeği `relief_map.py` (`raster` = doğal renk, tema `atlas`), şehir ölçeği MapLibre koyu 3D,
   küre dokusu NASA Blue Marble → `references/maps.md`.
4. Sahne bileşenleri: `references/beats.md` (durum sütununa bak — "planlandı" olanlar önce storyboard'da denenir).
5. Yeni bileşen/ilk bölüm: önce `storyboard/storyboard.html` (9:16 kareler + kamera okları) → kullanıcı onayı → generator.
6. Render/Premiere/teslim: Reels hattı aynen (`editmark/references/reels-pipeline.md` adım 4–8).

## Görünüm (özet — ayrıntı `references/look.md`)
- Zemin: doğal renkli uydu/kabartma harita, %20 desatüre + %38 karartılmış (`brand.json > styles.kinetik-atlas`); deniz koyu.
- Vurgu: **`color.accent`** = konu (dolgu + parlama), **warn kırmızı** = karşı taraf/tehlike (dolgu veya tarama), beyaz = bağlam.
- Etiket: BÜYÜK, kalın genişletilmiş grotesk, beyaz + koyu gölge, **coğrafyaya yatık** (boğaz/nehir/kıyı açısında).
- Sayı: Anton, dev (≥ 220 px), vurgu rengi veya beyaz; birim satırı mono.
- Tipografi sahnesi: koyu zemin `#0B0B0F`, beyaz + tek renk kelime, kelime kelime sert kesme, kelime kilidi bloğu.

## İlkeler
- **Söz = ekran:** VO'da geçen her aktör, terim, yer, tarih ve sayı **söylendiği anda**
  ekranda büyük ve hareketli belirir. Küçük mono chip karşılık sayılmaz. Harita
  boş beklemez, ekrana 3 sn'den uzun süre yeni öğe girmeyen aralık olmaz. Plan önce bu tabloyla yazılır, render öncesi
  `scripts/tools/sync_audit.py` ile denetlenir → `references/full-map.md` §Söz–ekran senkronu.
- **Oyuncu kadrosu (v2):** adı geçen her aktör kendi bölgesine portre/amblem rozetiyle iner ve sahnede kalır; ilişkiler
  etiketli oklarla, olaylar rozet durumu ile gösterilir → `references/cast.md`.
- Kamera hiç tamamen durmaz (en az 1.00→1.03 kayma), ama **2 sn'de bir** yeni hedef/olay — sürekli savrulma da yok.
- Hareket kelimesine iner: kamera hareketi VO'daki hedef kelimeden 0.2–0.4 sn önce başlar, kelimede oturur.
- Aynı anda tek yeni öğe (dolgu, etiket, rota); ikincisi ≥ 0.3 sn sonra.
- Yazıda sallantı/kaynama yok (kanal kuralı); hareket kamerada ve girişlerde.
- Yavaş zarif açılış yok: ilk kare hareketin ortasında başlar (küre dönüyor / kamera zaten itiyor).
