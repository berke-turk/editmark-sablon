---
name: em-formats
description: YouTube 1080p/2K (16:9) ve Shorts/Reels/TikTok (9:16) formatları — sequence ayarları, güvenli alanlar, long→short reframe, export preset'leri ve dosya adlandırma. Format, çözünürlük, export, render, dikey video istendiğinde kullan.
---

# Formatlar & teslim

## Sequence preset'leri
| Kod | Boyut | FPS | Kullanım |
|---|---|---|---|
| `L1080` | 1920×1080 | 24 / 30 | Varsayılan uzun |
| `L1440` | 2560×1440 | 24 / 30 | 2K master — YouTube daha yüksek bitrate (VP9/AV1) verir |
| `V1080` | 1080×1920 | master ile aynı | Shorts/Reels/TikTok |

Kural: footage 4K ise L1440 master; aksi halde L1080. Short'lar her zaman V1080.

## Güvenli alanlar
- 16:9: başlık/metin `layout.marginX1080`/`marginY1080` içinde; son 5–20 sn end screen alanı boş.
- 9:16: `layout.verticalSafe` (üst 220, alt 420, sağ 140 — UI butonları). Altyazı alt güvenli sınırın hemen üstü.

## Long → Short reframe
1. Long timeline'dan 20–45 sn'lik bağımsız anı seç (kendi hook'u olmalı).
2. Yeni V1080 sequence, klibi nest et; Premiere Auto Reframe (MCP) veya elle position keyframe.
3. Metinleri dikey versiyondan üret (`format: "V1080"` CONFIG); 16:9 grafikleri ölçekleme.
4. İlk karede metin hook'u, son kare ilk kareye döngü yapsın.

## Export (Premiere / Media Encoder)
| Hedef | Codec | Bitrate | Ses |
|---|---|---|---|
| YouTube L1080 | H.264 High, VBR 2-pass | 16–20 Mbps (24/30) | AAC 320k 48 kHz |
| YouTube L1440 | H.264/H.265 | 30–40 Mbps | AAC 320k |
| Shorts/Reels | H.264 | 12–16 Mbps | AAC 320k |
| Ara/overlay | ProRes 422 HQ / 4444 (alpha) | — | PCM |
| Arşiv master | ProRes 422 HQ | — | PCM |

**Teslim kodlaması:** AE/Premiere'den yüksek bit hızlı master al, sonra
`& scripts/tools/deliver.ps1 -InputFile <master.mp4> -Target shorts|youtube` → x264 CRF 18 + tavan bit hızı,
ses `loudnorm` -14 LUFS / -1.5 dBTP (sentetik gök gürültüsü gibi SFX'ler tepeyi 0 dBTP'ye vurabiliyor).

## Adlandırma
`renders/<slug>_<L1080|L1440|V1080>_v###.mp4` · short'lar `_short01`, `_short02`.
