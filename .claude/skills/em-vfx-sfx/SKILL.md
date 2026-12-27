---
name: em-vfx-sfx
description: VFX (film grain, glow/bloom, light leak, halation, chromatic aberration, glitch, ekran/HUD, parçacık, sky replace, tracking) ve SFX (whoosh, riser, hit, UI tık, ambiyans) yerleşimi ve ses miksajı. Kullanıcı efekt, VFX, SFX, ses efekti, ses miksi istediğinde kullan.
---

# VFX & SFX

## VFX — tamamı lokal (AE yerleşik + ücretsiz araçlar)
| Efekt | AE yolu | Not |
|---|---|---|
| Film grain | Add Grain / Noise (8–12%) adjustment layer | Tüm sinematik sekanslara hafif |
| Halation / bloom | Duplicate → Levels (highlight izole) → Blur 40 → Add, renk turuncu | 2026 film look |
| Glow (UI/metin) | Glow, threshold 60%, radius 30 | Metinde abartma |
| Chromatic aberration | Kanal ayırma (Shift Channels ×3) ±2–4 px | Kenarlarda |
| Glitch | Displacement Map + Turbulent Displace + RGB split, 3–5 kare | Geçişlerde |
| Light leak | Fractal Noise renkli + Screen, ya da stok overlay | `assets/overlays/` |
| Tracking metin/HUD | 3D Camera Tracker → null → metin | Ekrana yapışık bilgi |
| Sky/obje temizleme | Roto Brush 3 + Content-Aware Fill | AE |
| Parçacık | CC Particle World / toz overlay | Sade tut |
| Lens/kamera sarsıntısı | wiggle(3,4) position + rotation 0.3 | Vuruşlarda |

Overlay'ler render: ProRes 4444 (alpha) veya Screen blend ile H.264 siyah zemin.

## SFX
Klasör: `assets/sfx/{whoosh,hit,riser,ui,glitch,ambience,foley}/` — dosya adı `kategori_tanım_##.wav`.
Sentetik temel set (lisanssız, ffmpeg): `scripts/tools/make-sfx.ps1` → `assets/sfx/synth/` — tick, pop, swoosh_fast,
paper, marker, stamp, thunder_flash, thunder_low. Gerçek kayıtlı SFX gelene kadar varsayılan.
| An | SFX |
|---|---|
| Metin girişi | ui tick / soft pop |
| Geçiş | whoosh (görüntüden 1–2 kare önce) |
| Bölüm/başlık | riser → hit (hit = kesme karesi) |
| Sayaç | tick döngüsü |
| Glitch | glitch_tick |

## Miks (brand.json > audio)
- Diyalog −14 LUFS entegre (YouTube), peak ≤ −1 dBTP.
- Müzik diyalog altında `musicUnderDialogDb`; diyalogsuz yerlerde −14'e yaklaş. Ducking: Premiere Essential Sound.
- SFX peak `sfxPeakDb`; çok katmanlı SFX'te her biri −3 dB.
- Ses ölçümü (ffmpeg kuruluysa): `ffmpeg -i out.mp4 -af loudnorm=print_format=summary -f null -`.

## Kaynak/lisans
Ücretsiz/lisanslı kaynaklar ve lisans kaydı: `library/tools-stack.md`, `assets/LICENSES.md`. Lisanssız ses ekleme.
