# App promo tipografisi

## Glif kontrolü (`assets/fonts` taraması, ğĞşŞıİçÇöÖüÜ + ₺)
Türkçe harfler **tüm** kurulu fontlarda var. **₺ (U+20BA) eksik:** Geist, Geist Mono, Satoshi, Clash Display,
Cabinet Grotesk, Syne, Bebas Neue, DM Serif Display, Instrument Serif, JetBrains Mono, Space Mono.
**₺ var:** Inter / Inter Tight, Manrope, General Sans, Space Grotesk, Montserrat, Archivo, Bricolage Grotesque,
Unbounded, Fraunces, Anton.
→ Para/fiyat gösteren her metin (fintech!) ₺ içeren fonttan; display font ₺'siz ise rakam satırı ayrı katman.
Kontrol script'i: `python scripts/tools/font_names.py assets/fonts` (adlar) — glif testi için fontTools gerekir.

## Ücretli 2026 favorilerinin kurulu karşılıkları
(Creative Boom "50 fonts 2026" anketi: GT America, Söhne, Graphik, Aeonik, Neue Montreal, Circular, GT Walsheim…)
| Ücretli | Kurulu yakın karşılık | Not |
|---|---|---|
| SF Pro (Apple) | **Inter / Inter Tight** | Liquid Glass temalarında ilk tercih, ₺ var |
| Söhne, Neue Montreal, Suisse | Inter Tight, Geist | Geist'te ₺ yok |
| Circular, GT Walsheim, Aeonik | **General Sans**, Satoshi, Manrope | General Sans ₺ var |
| Druk, Bebas (condensed impact) | Anton | Tek kelime vurgu |
| GT Sectra, Canela (editoryal serif) | Fraunces 72pt, Instrument Serif Italic | Serif 1 kelime vurgu |

## Tema başına eşleme (themes.json ile aynı)
| Tema | Display | Body/UI | Vurgu |
|---|---|---|---|
| liquid-light | InterTight-SemiBold (−2% tracking) | Inter24pt-Medium | InstrumentSerif-Italic (₺'siz kelimede) |
| midnight-glass | GeneralSans-Semibold | Inter24pt-Regular | GeistMono-Regular (etiket) |
| aurora-mesh | ClashDisplay-Semibold | Satoshi-Medium | — (₺ gerekirse Manrope) |
| soft-clay | BricolageGrotesque48pt-Bold | Manrope-Medium | Fraunces72pt-SemiBold |
| neo-brutal-pop | Unbounded-Black | SpaceGrotesk-Medium | Anton-Regular |
| editorial-mono | Fraunces72pt-Regular | InterTight-Regular | InstrumentSerif-Italic |
Markanın kendi fontu varsa (ör. kurumsal font) ve lisansı kullanıcıda ise **o kazanır**; yukarıdaki tablo yalnızca
yedek. PostScript adını `font_names.py` ile doğrula.

## Kinetik tipografi kalıpları (app promo'ya uygun)
- **Kelime kelime giriş:** her kelime Y +40 → 0, blur 8 → 0, opacity, stagger 2–3 kare; ease-out quint.
- **Maske kaydırma (line reveal):** satır kendi kutusundan yukarı kayar (track matte = satır kutusu).
- **Vurgu kelimesi değişimi:** "Hızlı. → Güvenli. → Senin." aynı konumda kelime değişir, alt kısım sabit.
- **Glass etiket (pill):** küçük kelime glass pill içinde, büyük başlığın üstünde (`kicker`).
- **Rakam sayacı:** `Math.round(linear(time, t0, t1, 0, hedef))` + binlik ayıracı nokta (TR), ₺ son ek boşluklu: `12.500 ₺`.
- **Variable font ekseni:** AE 2025+ variable axis scripting — ağırlık 300 → 700 "nefes" animasyonu (Inter variable).

## Boyutlar (1080 referans)
| Rol | 16:9 (1920) | 9:16 (1080×1920) |
|---|---|---|
| Hook / bölüm başlığı | 110–140 px | 96–120 px |
| Özellik başlığı | 72–88 px | 72–84 px |
| UI etiketi / kicker | 28–34 px, +4% tracking, BÜYÜK HARF değil (Türkçe İ/ı riski) | 30–36 px |
| CTA | 56–64 px | 60–72 px |
Büyük harf kullanılacaksa metni elle Türkçe büyüt ("i"→"İ"); `toUpperCase()` ExtendScript'te Türkçe-duyarlı değil.
