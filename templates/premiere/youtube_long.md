# Premiere YouTube (uzun video) şablonu — video → outro

Sabit timeline kuralı. Claude her uzun videoda Premiere MCP ile bu kurala göre sekansı kurar
(araç adları/tarif: `.claude/skills/em-premiere-bridge/references/tool-cache.md`). Sayılar `youtube_long.json`'da.
Varsayılan belgesel tadında: **intro yok** — video doğrudan siyahtan açılır.

## Dil: sinematik, yumuşak — sert kesme yok
| An | Görüntü | Ses |
|---|---|---|
| **Açılış** | `overlays/fade_from_black_2s.mov` V3'te 0 sn'de: video siyahtan **2 sn**'de yumuşak (smoothstep) açılır | Video sesi −60 → 0 dB **2 sn**; müzik −60 → 0 dB **3 sn** |
| **Video → outro** | Outro `.mov` V2'de, videonun bitişinden **1.2 sn önce**: tüm ekran eşit, düz siyaha kararır (kenar/vinyet yok) | Video sesi son **1.2 sn**'de söner; müzik devam eder |
| **Kapanış** | Outro'nun son görseli siyaha söner | Müzik son **2 sn**'de söner |

**Neden overlay, Premiere efekti değil:** MCP ile `add_transition` (Dip to Black) "accepted_unverified" dönüp uygulanmadı;
opaklık keyframe'leri eklendi ama kare dışa aktarımında görünmedi. Alfa kanallı siyah overlay her yerde aynı davranır
ve doğrulanabilir (kontrol `export_frame` ile).

## Kanallar
| Kanal | İçerik |
|---|---|
| V1 | ana video (kurgulanmış klipler) |
| V2 | outro (`renders/<slug>_outro_L1080_v00N.mov`, `linkAudio:false`) |
| V3 | açılış overlay'i (`templates/premiere/overlays/fade_from_black_2s.mov`, `linkAudio:false`) |
| A1 | video sesleri (diyalog/ortam) |
| A2 | müzik (`<bölüm>/music/`) — 0'dan outro sonuna; **seviyeyi kullanıcı belirler**, Claude yalnızca fade'leri koyar |
| A3 | SFX |

## Sekans
`L1080` 30 fps (sinematik bölümde 24 — overlay'i `make-overlays.ps1 -Fps 24` ile üret) — `em-formats` tarifiyle.
Ad: `<slug>_YT_L1080`.

## Overlay (`overlays/`, ProRes 4444 + alfa, 1920×1080, 30 fps, siyah)
- `fade_from_black_2s.mov` — alfa 1 → 0, smoothstep (kullanılıyor)
- `dip_to_black_1s.mov` — alfa 0 → 1 → 0 (bölüm içi geçiş için)
Yeniden üretim: `scripts/tools/make-overlays.ps1`.
