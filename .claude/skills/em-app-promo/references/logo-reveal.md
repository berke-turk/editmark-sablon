# Logo açılışı (logo reveal)

## Öncelik
1. **Markanın kendi animasyonu** (kullanıcı AE'de yaptıysa): `dump_project.jsx` ile oku → `extract_layer.jsx` ile shape
   katman(lar)ını `media/logo/<ad>-shapes.aep`'e çıkar → promo.json `brand.logoShapes` → generator key'leri olduğu gibi
   kullanır (yalnız `startTime` kaydırılır, renkler temaya göre değişir).
2. Yoksa aşağıdaki **reçeteyi** logoya uygula (logo SVG → AE "Create Shapes from Vector Layer").
3. Son çare: PNG + glass küre (generator yedeği); ucuz durur, tercih etme.

Kullanıcının AE projesini açarken `app.beginSuppressDialogs()` şart — eksik footage uyarısı modal açar ve sonraki tüm script'leri kilitler.

## Parça parça kurulan logo reçetesi (60 fps)
| Zaman (sn) | Ne olur | Teknik |
|---|---|---|
| 0.00–0.65 | Harf konturları çizilir | Ayrı "çizgi" katmanı: her grupta Stroke 2 px (büyük harf 4 px) + Trim Paths End 0→100 |
| 0.67–1.17 | Dolgular belirir | "Dolgu" katmanı: Fill Opacity 0→100 |
| 0.77–1.02 | Çizgiler söner | çizgi katmanı Opacity 100→0, Stroke Width 2→0 (1.17–1.33) |
| 0.67–1.07 | **Vurgu öğesi pop** (logodaki renkli parça) | grup Scale 0→120→100 |
| 1.17–1.25 | **Detay yukarıdan iner** (küçük parça) | grup Scale 0→100 (2 kare) + Position y −56→0 |
| 1.17–1.45 | **"i" noktası sekerek oturur** | Position y: +83 → −64 → +23 → 0 (sönümlü sekme), Scale 0→100 |
| +0.3 bekle | — | |
| 1.75–1.88 | **Anticipation** | tüm logo Scale ×1.07, hafif sağ-alt kayma |
| 1.88–2.17 | **Köşeye uçuş** | Scale → %20, Position → sol üst (16:9: 160,144) / 9:16: başlık alanı (540,300); sonra sön |
SFX eşleşmesi: çizim whoosh_soft · vurgu pop · dolgu hit (kısık) · detay ui_tap · nokta 2× tick · uçuş swoosh_fast.
Koyu temada harf rengi beyaz, vurgu rengi korunur: `logoShapes.keep`.

## Genel ilkeler (araştırma + bu reçete)
- Logo **parça parça** kurulur: kontur → dolgu → vurgu → detay → son dokunuş (nokta/aksan). Hepsi aynı anda değil, 3–5 kare arayla.
- Her parçanın kendi fiziği: vurgu overshoot (120%), düşen detay hızlı iniş, küçük nokta sönümlü sekme.
- Bitince ≥ 0.3 sn nefes, sonra anticipation → çıkış (sonraki sahneye bağlanır: köşe filigranı ya da başlık konumu).
- Toplam 1.5–2.2 sn; reklamın ilk 5 sn'sinde logo + hook birlikte ≤ 5 sn.
