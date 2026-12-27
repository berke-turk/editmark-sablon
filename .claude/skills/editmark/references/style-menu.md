# Stil menüsü — her yeni videoda kullanıcıya sorulur

**Kural:** her yeni bölümde, metin/görsel üretimine başlamadan önce `AskUserQuestion` ile "Bu videoyu hangi tarzda üretelim?"
sor; seçenekler bu tablodan (en fazla 4; konuya en uygun olanı ilk sıraya koy, "(Önerilen)" ekle, açıklamaya bir satırlık görünüm
yaz). Cevabı `edit-plan.md > Stil`e yaz; bölüm boyunca değiştirme. Kullanıcı stili zaten söylediyse ya da `brand/channel.md`
sabit bir stil tanımlıyorsa sorma. After Effects kurulu değilse yalnız **kod** satırlarını sun.

Yeni stil eklemek = yeni `em-style-*` skill'i (veya `em-design-2026` içinde stil) + bu tabloya satır + `brand.json > styles`
token'ları. Başka yerde stil listesi tutma.

| id | Ad | Skill / yol | Görünüm (menü açıklaması) | En iyi konu | Durum |
|---|---|---|---|---|---|
| `kagit-arsiv` | Kağıt Arşiv | `em-design-2026` (#11 Paper Explainer + #12 Arşiv Dosyası) · AE | Sıcak kağıt zemin, basılı fotoğraf, fosforlu kalem, gri kabartma harita, dosya/delil panosu | belge ağırlıklı konu, olgu açıklama | hazır |
| `kinetik-atlas` | Kinetik Atlas | `em-style-kinetic-atlas` · AE | Uydu/kabartma harita üstünde sürekli kamera (uçuş, dalış, küre), ülke dolgusu, yatık etiketler, dev sayılar, kinetik tipografi. Alt mod `tam-harita`: her kare harita (`full-map.md`) | coğrafya, rota, "nerede/ne kadar uzak" | hazır |
| `arsiv-isik-masasi` | Arşiv Işık Masası | `em-code-video` · **kod** (HyperFrames) | Arkadan aydınlatılmış masada gerçek belgeler, kamera belgeden belgeye kayar, fosforlu kalemle satır yanar, damga, büyüteç, zaman şeridi | iddia–belge yanıtı, doğrulama, kanun metni | hazır |
| `gece-taramasi` | Gece Taraması | `em-code-video/references/gece-taramasi.md` · **kod** (three.js) | Simsiyah gerçek arazi; ışık taraması dağları yazar, soğuk mavi kontur, tek sıcak hedef halkası | tek olay yeri, ciddi ve sakin ton | tarif (motor ilk bölümde yazılır) |
| `canli-lab` | Canlı Laboratuvar | `em-code-video/references/canli-lab.md` · **kod** (Remotion) | Koyu tezgâh, yuvarlak mikroskop alanında gerçek kare, ölçek çubuğu, "gerçek / canlandırma" etiketi, parçacık simülasyonu | bilim, biyoloji, laboratuvar | tarif (motor ilk bölümde yazılır) |
| `karma` | Karma | ilk iki satır birlikte · AE | Anlatı ve belge sahneleri Kağıt Arşiv, harita blokları Kinetik Atlas kamerasıyla | hem belge hem yolculuk olan konu | hazır |

## Stili kilitlemek
Kanal bir stilde karar kılınca `brand/channel.md`'ye yaz: palet, font ve bileşen davranışı istenmeden değiştirilmez.
İç varyasyon (sign.style stoku, liste/zemin rotasyonu — `em-design-2026/references/paper-beats.md`) kilidin parçasıdır, devam eder.
Yeni deneme fikri → yeni stil satırı, mevcut stili bozmadan.
