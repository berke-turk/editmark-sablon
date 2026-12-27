# Reels/Shorts kapağı

Video karesi değil, **tasarım kapağı**: videonun kağıt dili (Paper Explainer) + tek büyük vaat. Araç:
`python scripts/tools/reels_cover.py <bölüm>/thumbs/cover.json` → `thumbs/cover_v###.jpg` + `thumbs/cover_v###_grid34.jpg`.

## Yerleşim (1080×1920, yukarıdan aşağı)
| Bölge | İçerik | Kural |
|---|---|---|
| 0–220 | boş kağıt | Reels üst arayüzü |
| ~300 | **kicker**: mono, BÜYÜK, "YER · YIL" | 38 px Geist Mono, mürekkep |
| ~380–900 | **başlık**: Instrument Serif, 2–3 satır; vaat kelimesi en büyük satır (≈250 px), arkasında **vurgu renginde kalem** (alt %55, Multiply, −1.2°) | satır ≤ ~17 karakter @112 px, ≤ 8 karakter @250 px; tipografik kesme işareti (’), düz ' değil |
| ~960 → alt | **basılı fotoğraf kartı**: beyaz kenar 24 px, iki köşede bant, gölge, −2° eğim, genişlik ~820 | konunun en tanınır, en net fotoğrafı (tam boy nesne); düşük çözünürlükte büyütme yok (`photoW` ≤ kaynak genişlik) |
| kartın boş alanı | isteğe bağlı **damga** (kırmızı çerçeve + kalın yazı, −8°) + üstünde küçük mono alt satır | tek kelime; **nesnenin/yüzün üstüne binmez** (gökyüzü ya da boş kağıt) |

## Kurallar
- **IG profil ızgarası 3:4 kırpar (y ≈ 240–1680)**: kicker, başlık ve nesnenin en önemli kısmı bu bantta. Her üretimde
  `_grid34.jpg`'e bak. TikTok/Shorts tam 9:16 gösterir.
- Başlık videonun **dil kurallarına** uyar (brief > Dil kuralı / Hassasiyet). Kapak, videonun söylemediğini vaat etmez.
- Renk: yalnız marka paleti (kağıt `#EFE9DD`, mürekkep, `color.accent`, uyarı kırmızısı `#E8442E`). Logo/wordmark gerekmez (kanal adı
  zaten profilde).
- Fotoğraf atfı kapakta yazılmaz; `caption.md`'de.
- Sürüm: her değişiklik yeni `cover_v###.jpg` (`out` alanı); eskisinin üstüne yazma.
- Teslim: `caption.md` > **Kapak** satırı. Yükleme: Reels "Kapağı düzenle → Film rulosundan ekle".

## cover.json alanları
`out`, `photo` (bölüme göre), `crop` [x0,y0,x1,y1] (0–1; alttaki boşluğu/havuzu atmak için), `kicker`,
`lines` [{text, size, gap, mark}], `photoTop` (kart üst y), `photoW`, `rot`, `stamp` {text, sub, rot, pos [x,y]}, `kickerY`.

## Rotasyon
Kapak düzeni sabit (kanal tanınırlığı); değişen: fotoğraf, vaat kelimesi, damga var/yok. Damgayı her kapakta kullanma —
yalnız videonun kanca kırılması tek kelimeyse ("öyle değil → BÖYLE").
`stamp.pos` = döndürülmüş damganın **sol üst** köşesi (≈ 375×250 px). Kalabalık fotoğrafta boş kağıda koy
(ör. başlığın sağı [670, 440]); sağ kenardan taşan damga ızgara dışında kalır.
- **Kişi polaroidleri** (`prints`): konu kişilerse belge/fotoğraf kartının üstüne iğneli s/b polaroid + mono isim; ızgara kırpımında (y 240–1680) yüzler kalsın.
