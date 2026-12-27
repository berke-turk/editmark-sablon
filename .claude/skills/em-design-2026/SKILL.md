---
name: em-design-2026
description: Kanalın görsel dili ve 2026 modern motion/tasarım stilleri — stil seçimi, brand.json token'larını güncelleme, yeni şablon tasarlama, referans kütüphanesi. Görsel stil, tasarım, şablon, "modern görünüm", thumbnail dili istendiğinde kullan.
---

# Tasarım sistemi 2026

> Kısa videonun hazır dili **`kagit-arsiv`** = `references/styles.md` #11 Paper Explainer + #12 Arşiv Dosyası; bileşenleri
> `paper-beats.md`. Kanal bu stili kilitlediyse (`brand/channel.md`) istenmeden değiştirme; yeni fikir = yeni stil
> (`em-style-*` skill + `editmark/references/style-menu.md` satırı). Kardeş stil: `em-style-kinetic-atlas`.

## Akış
1. Video tonuna göre `references/styles.md`'den **bir ana + en fazla bir yardımcı** stil seç.
2. Stil token'larını yalnızca `brand/brand.json` üzerinden uygula (yeni renk gerekiyorsa oraya ekle).
3. Yeni şablon = yeni AE generator (`scripts/ae/`) + `em-motion-text` tablosuna satır.
4. Seçilen stili `edit-plan.md`'ye yaz; tutarlılık için bölüm boyunca değiştirme.

## Şablon varsayılanı (kanal kurulumunda değişir)
"Editorial Dark + tek vurgu": koyu nötr zemin, sıcak beyaz metin, tek vurgu rengi (`color.accent`), sıkı grotesk
(Geist / Inter Tight), expo-out hareket, hafif grain. Gerekçe: okunabilir, mobilde güçlü kontrast, 2026
editoryal/teknoloji içeriklerinde baskın dil.

## Font rolleri (`brand.json > font`, hepsi kurulu ve AE'de doğrulandı)
| Rol | Font | Ne zaman |
|---|---|---|
| display / body / subtitle | Geist Bold / Medium / SemiBold | Varsayılan her şey |
| subtitleShort | Montserrat ExtraBold | Shorts/Reels altyazı (büyük harf) |
| impact | Anton | Tek kelimelik vurucu hook, sayılar |
| displayTrend | Clash Display Semibold | Bölüm/başlık kartında "trend" görünüm |
| serifAccent | Instrument Serif Italic | Editoryal vurgu kelimesi (grotesk içinde 1 kelime) |
| mono / pixel | Geist Mono / Geist Pixel | Etiket, HUD, veri, retro-dijital |

Diğer kurulu aileler (alternatif stiller için): Inter Tight, Space Grotesk, Manrope, Bricolage Grotesque 48pt,
Unbounded, Archivo (+Expanded), Syne, Satoshi, General Sans, Cabinet Grotesk, Bebas Neue, Fraunces 72pt,
DM Serif Display, JetBrains Mono, Space Mono. Script'lerde **PostScript adı** kullan (ör. `Inter24pt-Medium`,
`BricolageGrotesque48pt-Bold`); emin değilsen `scripts/tools/font_names.py assets/fonts` çalıştır.
Font kontrolü: `run-ae-script.ps1 -Script scripts/ae/verify_fonts.jsx` → `tools/cache/fonts_report.txt`.

## İlkeler
- Bir karede tek odak; vurgu rengi kare alanının %10'unu geçmez.
- Tipografi hareketi metinden önemli değil: okunma süresi ≥ (kelime sayısı × 0.3 sn) + 0.5 sn.
- Hareket fiziği tutarlı: tüm girişler aynı easing ailesinden.
- Dikey videoda daha büyük, daha az metin.

Ayrıntılı stil kataloğu ve kaynaklar: `references/styles.md`, `library/design-styles-2026.md`.
Harita / konum gösterme: `references/maps.md` (MapLibre sabit plaka + AE zoom).
Reels sahne seçimi (kanıt merdiveni, beat kataloğu, kompozisyon, harita grameri): `references/paper-beats.md`.
Reels/Shorts kapağı (thumbnail): `references/cover.md` — `scripts/tools/reels_cover.py` + bölümün `thumbs/cover.json`.
