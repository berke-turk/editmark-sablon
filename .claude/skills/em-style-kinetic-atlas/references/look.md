# Kinetik Atlas — palet, tipografi, hareket

Token'lar: `brand/brand.json > styles.kinetik-atlas` (script'ler buradan okur; değer kopyalama). Kanal rengi/fontu `color`/`font`.

## Palet
| Rol | Değer | Not |
|---|---|---|
| Harita kara | doğal renk raster, `landDesat` 0.2 + `landDarken` 0.38 | Altyazı ve beyaz etiket her yerde okunur kalsın |
| Deniz | `sea` | raster denizi bu tona çarpılır (Multiply) |
| Konu | `color.accent` | dolgu %45 + 6 px kontur + dış parlama (Glow 40 px, %60) |
| Karşı taraf / tehlike | `color.warn` `#FF5A36` | dolgu %55 veya 45° tarama (`hatch`) — boğaz/geçit = tarama |
| Bağlam | `color.ink` | 3 px kesikli kontur, dolgu yok |
| Etiket gölgesi | `color.bg` | Drop Shadow 0 px uzaklık, 18 px yumuşaklık, %85 — kutusuz okunurluk |
| Tipografi zemini | `color.bg` `#0B0B0F` | `slam`/`lockup` sahneleri |

Bir karede en fazla **iki** dolgu rengi (vurgu + kırmızı); üçüncü güç gerekiyorsa beyaz kontur.

## Tipografi
| Rol | Font (PostScript) | Kullanım |
|---|---|---|
| Harita etiketi (ülke/boğaz/şehir) | `ArchivoExpanded-Black` | BÜYÜK, tracking +40, 64–120 px; coğrafyaya yatık (`angle`) |
| Küçük yer adı / iğne | `ArchivoExpanded-Bold` | 34–42 px, beyaz + gölge |
| Dev sayı | `Anton-Regular` | ≥ 220 px; `450 KM`, `+18 GÜN`; vurgu rengi veya beyaz |
| Birim / koordinat HUD | `GeistMono-Regular` | BÜYÜK, +200; köşede `41.01° K · 28.97° D` kamera hareketinde akar |
| Kinetik kelime | `Anton-Regular` / `ClashDisplay-Bold` | `slam`, `lockup`; beyaz + tek vurgulu kelime |
| Altyazı | kanal sabiti (`subtitleShort`) | değişmez |

Türkçe büyük harf: `İ/I` ayrımı için metni JS'de `toUpperCase` etme — beats.json'a büyük harfle yaz.

## Hareket
- Giriş: etiket ölçek 90→100 + opaklık, 8 kare expo-out; dolgu Linear Wipe (yön = anlatı yönü) 10–14 kare.
- Rota: kesikli çizgi Trim Paths, uçta ikon/nokta (`mover`); rota boyunca kamera takip edebilir (`follow`).
- `lift` (ülke kalkar): siluet kopyası Y −18 px + gölge, alt katman kararır; 10 kare.
- Kelime sahneleri: 1–2 sn'de bir sert kesme; kelime girişleri 4–6 kare, hareket bulanıklığı açık.
- Ses (em-vfx-sfx): kamera `fly`/`whip` = whoosh (−18 dB), dolgu = düşük "thump", rota = tik/kalem, sayı = sayaç tıkırtısı.
