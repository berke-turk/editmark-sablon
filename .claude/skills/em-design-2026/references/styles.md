# 2026 motion stil kataloğu

Her stil: ne zaman · token önerisi · hareket · AE notu.

## 1. Editorial Dark (varsayılan)
Bilgi/anlatım. Zemin #0B0B0F, metin #F4F2EE, tek vurgu. Expo-out 14 kare, blur-in. Grain %8.

## 2. Swiss Grid / Neo-brutalist
Liste, karşılaştırma, veri. Görünür grid çizgileri, büyük numaralar, mono font etiketler, sert kesme (easing yok
veya step). AE: guide layer grid + `posterizeTime(12)` ile stop-motion hissi.

## 3. Kinetic Type (tam ekran tipografi)
Alıntı, hook, short açılışı. Kelime kelime stagger, büyük ölçek değişimleri, maske reveal.

## 4. Tactile / Paper & Grain
Hikâye, kişisel anlatım. Kağıt dokusu, hafif kenar titremesi (wiggle 2,1), sıcak renk, el yazısı vurgu.

## 5. Glass / Soft UI (Liquid Glass sonrası)
Teknoloji, ürün. Blur arka plan kartlar (Fast Box Blur + %20 beyaz + ince kenar), yumuşak gölge, spring easing.

## 6. Cinematic Minimal
Sinematik b-roll sekansları. Letterbox, küçük geniş aralıklı başlık (tracking +200), çok yavaş fade+blur.

## 7. Y2K / Chrome / Glitch (dikkatli)
Enerjik short'lar. Krom metin (CC Glass / gradient), RGB split, hızlı zoom punch.

## 8. Data-viz Motion
İstatistik. Çubuk/çizgi büyüme, sayaç, tek renk + vurgu; dataviz okunabilirliği önce.

## 9. Mixed-media Collage
Belgesel/tarih. Kesilmiş fotoğraf (Roto), gölge, kağıt, stop-motion 12 fps parallax.

## 10. 3D-lite (AE Advanced 3D)
Ürün/logo. AE 3D model import (GLB), basit kamera dolly, gerçek gölge. Ağır sahne yok.

## 11. Paper Explainer
Bilim/olgu anlatımı, Shorts. Vox editoryal netliği + el yapımı kağıt dokusu. Zemin sıcak kağıt `#EFE9DD` + grain + lif;
mürekkep `#16130F`; tek vurgu **fosforlu kalem** (`color.accent`; beats.json `palette.highlight`, metnin arkasında, eğik süpürme) ve uyarı kırmızısı
`#E8442E`. Başlık serif (Instrument Serif / Fraunces 72pt), gövde grotesk (Geist), etiket mono (Geist Mono, BÜYÜK, +200).
Yırtık kenarlı kağıt kartlar (hafif gölge), editoryal grid + numaralı etiketler (`01 — IŞIK`).
Hareket: kartlar `posterizeTime(12)` ile stop-motion girer, çizgiler trim path ile çizilir, kelime grubu 600–900 ms.
**Sallantı kuralı:** yazı, altyazı, çizgi ve metin kartlarında sürekli titreme/kaynama/wiggle **yok** —
okumayı zorlaştırır. Yalnız fotoğraf kartlarında girişte ≤0.5 sn sönen titreşim ("masaya düştü"), sonra sabit.
Arşiv fotoğrafı "basılı fotoğraf" kartı (beyaz kenar + bant).
Belgesel açıklayıcı bileşenler (işaretli fotoğraf, belge vurgusu): fotoğraf üstü vurgu renginde çerçeve + etiket
ve ölçü çizgisi (`photo.notes/dim`), italik serif belge alıntı kartı (`quote`), mürekkep sokak tabelası (`sign`) → `paper-beats.md`.
Varyantlar (NYT/Economist/FT dili): kesim matı zemini, üstü çizili fiş kartı, mürekkep şerit liste,
yer/kaynak etiketi — her bölüm farklı set (rotasyon kuralı `paper-beats.md`). SFX: kağıt hışırtısı, kısa swoosh, kalem çizgisi, tik sesi. Ritim: 1.5–3 sn'de bir değişim.

## 12. Arşiv Dosyası (Epic History / HISTORY / Kings and Generals dili)
Belge ağırlıklı kısa video (emir, antlaşma, rapor). #11'in paleti/fontları/altyazısı/ident'i aynen; değişen sahne dili:
ülke/kıta ölçeğinde **gri kabartma harita** (koyu deniz, kırmızı tarama = karşı taraf, vurgu rengi = konu), **tonlanmış tam ekran arşiv**
(gri + koyu lacivert kaldırma + sıcak kağıt çarpma, yavaş itme ≤ 1.08), **manila dosya** (GİZLİ damgası, el yazısı belge + daktilo
transkript, kırmızı halka), **delil panosu** (iğneli fotoğraf + kırmızı ip), **açık/gizli bölünmüş ekran**, kalıcı **bölüm sekmesi**
(üst güvenli alanda mono + vurgu renginde kenar). Dev serif yıl ve vurgu renginde sayı kutusu (3.247 KM, 75 GÜN).
Bileşen durumu `paper-beats.md` > Arşiv Dosyası; harita `maps.md` > Kabartma. Generator: `paper_explainer.jsx`.

## 13. Kinetik Atlas
Harita tabanlı, kamera hareketiyle akan dil — ayrı skill: `em-style-kinetic-atlas` (stil menüsü id `kinetik-atlas`).

Yeni stil eklerken bu formatı koru ve kaynağı `library/design-styles-2026.md`'ye yaz; kanal stili olacaksa
`editmark/references/style-menu.md`'ye satır ekle (her videoda kullanıcıya sorulan liste).
