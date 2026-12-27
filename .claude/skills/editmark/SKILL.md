---
name: editmark
description: editmark video post-prodüksiyon sisteminin giriş noktası. Kullanıcı bir video/bölüm/kesit/short/reel kurgusu, After Effects veya Premiere işi, motion, altyazı, geçiş, VFX/SFX isterse önce bunu kullan; hangi em-* skill'inin çalışacağını ve iş akışını belirler.
---

# editmark — ana iş akışı

**Önce:** `brand/brand.json > channel.name` hâlâ "KANAL ADI" ise kanal kurulmamıştır → `em-kanal-kur`. Kuruluysa
`brand/channel.md`'yi oku; kanala özel kararlar oradadır.

## Yönlendirme
| İstek | Skill |
|---|---|
| Kanal kurma, markayı değiştirme, ilk kurulum | `em-kanal-kur` |
| Kesitlerden kurgu, ritim, hook, sinematik his | `em-cinematic-edit` |
| Başlık kartı, lower third, altyazı, kinetik tipografi, motion anlatı | `em-motion-text` |
| Kesitler arası geçiş | `em-transitions` |
| VFX (glow, grain, light leak, glitch…) ve SFX yerleşimi | `em-vfx-sfx` |
| 16:9 ↔ 9:16, export, güvenli alan | `em-formats` |
| Video sonu outro'su (görsel dizisi + müzik slotu) | `em-outro` |
| Uzun video Premiere sekansı (video → outro, intro yok; siyahtan açılış, düz kararma) | `templates/premiere/youtube_long.md` + `em-premiere-bridge` |
| Görsel stil / 2026 trendleri / yeni şablon (stil `kagit-arsiv`) | `em-design-2026` |
| Harita tabanlı, kamera hareketli, kinetik tipografi stili (stil `kinetik-atlas`) | `em-style-kinetic-atlas` |
| **Kodla video** (HTML→MP4, HyperFrames; AE açmadan, VO değişince otomatik yeniden zamanlama; stil `arsiv-isik-masasi`) | `em-code-video` |
| Uygulama tanıtım / app promo / reklam (glass UI, telefon mockup, kendi markası) | `em-app-promo` |
| After Effects'i MCP/script ile sürmek | `em-ae-bridge` |
| Premiere'i MCP ile sürmek | `em-premiere-bridge` |
| Trend/referans/repo araştırması | `em-research` |
| VO / seslendirme metni, kanca, anlatım | **`references/narration.md`** (metin yazmadan önce oku) |
| **Kısa video (Reels/Shorts/TikTok)** (metin → ses → AE ya da kod → Premiere → teslim) | **`references/reels-pipeline.md`** (önce oku) |

## Bölüm akışı (her video)
0. **Stil sor:** `AskUserQuestion` ile "Hangi tarzda üretelim?" — seçenekler `references/style-menu.md`'den;
   cevap `edit-plan.md > Stil`. (Kullanıcı stili zaten söylediyse ya da kanal profilinde sabitse sorma.)
1. `scripts/tools/new-episode.ps1 -Slug <slug>` → `projects/<tarih>_<slug>/`.
2. Kullanıcı kesitleri `media/` içine koyar; `brief.md` + `shotlist.md` birlikte doldurulur.
3. **Plan:** `edit-plan.md` beat tablosunu doldur (kurgu → motion → altyazı → renk/ses → teslim). Kullanıcıya göster.
4. **Premiere (MCP):** proje + sequence (em-formats preset'i), kesitleri beat sırasıyla yerleştir, kaba kurgu.
5. **AE (MCP/script):** motion grafikler `scripts/ae/` generator'larıyla, `ae/<slug>_v###.aep` içinde; Premiere'e Dynamic Link veya ProRes 4444 alpha render ile döner.
6. Altyazı, geçiş, VFX/SFX, renk, ses miksajı (brand.json > audio).
7. Long master export → aynı timeline'dan short(lar) (em-formats > reframe).
8. `edit-plan.md > 0. Durum` güncelle. Kalıcı öğrenimleri ilgili skill'in `references/` dosyasına yaz.

**İki üretim yolu:** AE+Premiere (adım 4–5) ya da kod (`em-code-video`: `hf/film.mjs` → `scripts/hf/build.mjs` → HyperFrames render; ses, ident, outro render'da). Yol stile göre seçilir (`style-menu.md` Skill sütunu).

## Değişmez kurallar
- Değerler `brand/brand.json`'dan; renk/font/süre hardcode etme.
- Her kayıt yeni sürüm: `_v001`, `_v002`… Üzerine yazma yok.
- Kullanıcı elle müdahale ettiyse (timeline değişti) önce mevcut durumu MCP ile oku, sonra devam et.
- Bulut üretim servisi yok; her efekt lokal üretilir.
- Kanal adı, kitle, ton gibi bilgiler skill dosyasına değil `brand/channel.md`'ye yazılır.
