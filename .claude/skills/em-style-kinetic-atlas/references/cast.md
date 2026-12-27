# Oyuncu kadrosu (cast) — Kinetik Atlas v2 sahne dili

Referans dil: harita tabanlı uzun belgeseller (Johnny Harris vb.). Dayandığı kural: "söz = ekran" (`full-map.md` §3c).

## Fikir
Haritada bir **oyuncu kadrosu** vardır. VO'da adı geçen her aktör (kişi, hükümet, ordu, ülke, kurum) o anda **kendi bölgesinin
üstüne rozet olarak iner ve sahnede kalır**. Harita bu yüzden boş kalmaz: yeni cümle kadroya ekleme yapar ya da kadroyu değiştirir
(ok, durum, renk). Seyirci kimin nerede olduğunu her karede görür.

## Bileşenler
| Bileşen | Görünüm | Ne zaman |
|---|---|---|
| **Rozet** | Daire portre (Ø 180–210 px) + taraf renginde halka (8 px) + altında koyu etiket (Archivo Expanded Bold 30, BÜYÜK) + renkli alt satır (mono: yer/rol) | Kişi/kurum adı geçtiği kelimede: ölçek 0→108→100 %, 0.35 sn, gölge |
| **Amblem rozeti** | Portre yoksa krem dairede amblem: kurum logosu, arma, bayrak | Kurum adı geçtiğinde |
| **Mini bayrak** | Ø 96 daire bayrak, rozetin sol üstünde (kime bağlı olduğunu gösterir) | bağlı taraf söylendiğinde |
| **Sayı rozeti** | Portre olmayan topluluk: koyu daire + Anton sayı + iki satır etiket (ör. "12 / KİŞİLİK EKİP / 3 AY YOLDA") | Sayı ya da topluluk geçtiğinde |
| **Bağ** | Rozetten gerçek yerine ince beyaz çizgi + iğne noktası | Rozet indiğinde birlikte |
| **İlişki oku** | Kavisli ok, taraf renginde, ortasında etiket kutusu ("SATIN ALDI · 1998", "TEKLİF", "DAVA") | Fiil söylendiğinde: ok çizilir (trim 0.5 sn), sonra etiket belirir |
| **Durum değişimi** | Rozet griye döner + alt satır "İSTİFA ETTİ · 2001"; aktör sahnede kalır | Olay söylendiğinde |
| **Başlık plakası** | Sol üst (y 236), vurgu renginde çubuk + koyu kutu, mono: "1998 → 2001 · BİRLEŞME" | Bölüm boyunca, bölüm değişince güncellenir |
| **Büyüteç** | Haritada daire inset (şehir ölçeği), kenarı beyaz, ana haritaya çizgiyle bağlı | Şehir/meydan adı geçince (ayrı haritaya kesme yerine) |
| **Arşiv penceresi** | Arşiv foto/belge yuvarlak köşeli pencerede, haritanın üstünde, rozetin yanında | Belge/fotoğraf anlatıldığında |

## Kurallar
1. **Kadro tablosu** (edit-plan'da, senaryodan önce): aktör → rozet görseli → renk → hangi kelimede girer → hangi kelimede durumu değişir.
2. Taraf renkleri bölüm boyunca sabit: `accent` = konu, warn kırmızı = karşı taraf/hüküm, gri = ölen/düşen, beyaz = nötr.
3. Kadrada aynı anda ≤ 5 rozet; fazlası küçülür (Ø 120) ya da kamera dışında kalır. Etiketler çakışmaz, kenardan taşmaz (QA).
4. Portre kaynağı `media/SOURCES.md`; portre yoksa amblem ya da sayı rozeti. Yüz canlandırma yok.
5. Büyük kinetik kelime yalnız harita dışı vurgu anında; rozet + etiketli ok anlamı zaten veriyorsa ekleme.
6. Doku: hafif tane (%9) + vinyet; harita zemini DEM atlas.

## Uygulama durumu
- AE generator'da (`paper_explainer.jsx` relief_map beat'i) `cast` alanı **planlandı, henüz yok**. Şimdilik portre için `cutout`,
  etiket için `pins`, ok için `arcs` kullan. Önerilen beats.json biçimi:
  `"cast": [{"id":"a","img":"media/archive/X.jpg","color":"accent","label":"A ŞİRKETİ","sub":"PARİS","point":"paris","pos":[720,560],"at":"şirket"}]`,
  `"links": [{"from":"b","to":"a","color":"warn","label":"DAVA · 2001","at":"dava"}]`,
  `"state": [{"id":"a","grey":true,"sub":"KAPANDI · 2003","at":"kapandı"}]`. Kadro beat'ler arasında taşınır (aynı `id` = aynı katman).
