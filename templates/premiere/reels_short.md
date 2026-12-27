# Premiere Reels/Shorts şablonu (9:16)

Sabit timeline kuralı. Claude her Reels/Shorts bölümünde Premiere MCP ile bu kurala göre sekansı kurar
(araçlar: `.claude/skills/em-premiere-bridge/references/tool-cache.md`). Sayılar `reels_short.json`'da.
Seslendirme **Premiere'de** (final ses; TTS yalnız yer tutucu); ident ve outro AE render'ına **gömülmez**, burada sabit yerlerinde
eklenir. Ident/outro dosyaları `brand/logo/README.md` ile üretilir; `brand/channel.md`'de kapalıysa V2, A3 ve outro atlanır.
Yalnız kanalın kendi videoları için (müşteri projelerine uygulanmaz).

## Kanallar
| Kanal | İçerik | Not |
|---|---|---|
| V1 | AE görsel render'ı (`renders/<slug>_V1080_v###.mp4`, `linkAudio:false`) → hemen ardından **outro** `brand/logo/outro_V1080_v###.mov` (her zaman en son sürüm; render asla üzerine yazmaz) | outro 3 sn, koyu zemin, tam ekran |
| V2 | **ident** `templates/premiere/overlays/identslot_V1080_v###.mov` (kağıt etiket) | **konum/ölçek ayarlama yok** — AE'de son boyutunda (66 px) render: orta-alt, altyazı yerinde (y≈1415); ident süresince AE altyazısı yer açar (beats.json `identWindow`) |
| V3 (isteğe bağlı) | **kaynak logosu** `templates/premiere/overlays/partner_<ad>_V1080_v###.mov` — yalnız kullanıcı o video için isterse | outro başıyla aynı an (`T`), 3 sn; tam kare alfa, konum ayarı yok (`assets/partners/README.md`) |
| A1 | **VO** (kullanıcı kaydı; yoksa `media/vo_placeholder_norm.wav`) | −16 LUFS'e normalize edilmiş gelir |
| A2 "SFX" | SFX yatağı (`media/sfx_bed_v###.wav` = AE render'ının sesi; V1'e video-only `_video.mp4` konur) | |
| A3 "MARKA SFX" | `brand/logo/ident_sfx.wav` ident başında ve outro başında | ayrı kanal: SFX yatağını ezmesin |
| A4 "MÜZİK" | müzik (kullanıcı seçer; boş kalabilir — IG/YT kütüphanesinden de eklenir) | seviye kullanıcının |

Kurulum: `import_media` ×6 → `create_sequence_from_clips` (V1 video-only render; köprü zaman aşımı verse de sekans oluşur →
`verify_premiere_connection` ile kontrol) → `add_tracks audioTracks:1` → tek `add_to_timeline_batch` → `rename_track` → `save_project`.

## Zamanlama
- **Ident:** hook cümlesi biter bitmez (`VO cümle 1 sonu + 0.05 sn`), 1.3 sn.
- **Outro:** V1 videosunun bittiği an (`T`), 3 sn → sekans süresi `T + 3`.
- VO son cümleden sonra ~0.3 sn içinde biter; video `endAfter` cümlesinden 0.8 sn sonra kesilir (beats.json).

## Neden overlay (ident) — Premiere Motion değil
Ident'i Premiere'de ölçekleyip konumlamak her bölümde elle iş ve MCP'de efekt/keyframe uygulaması doğrulanmadı
(youtube_long.md notu). Overlay tam kare (1080×1920, alfa), içinde ident son yerinde: V2'ye bırakmak yeter.
**Asla** büyük ident'i ffmpeg ile küçültme (bulanık) — boyut değişecekse `channel_ident.jsx` `slot.size` ile AE'de yeniden render.

## AE tarafı kuralı (çakışmasın)
beats.json: `"identWindow": {"after": 1, "dur": 1.3}` → ident penceresinde altyazı parçası pencere sonunda başlar (ident altyazının yerinde).
Ident, altyazının yerinde kağıt etiket olarak durur (altyazıyla üst üste iki etiket ağır görünür):
`channel_ident.jsx {"slot":{"size":66,"y":1415,"style":"sticker"},"render":true}`.

## Dosya boyutu / teslim
- AE render'ı (`_V1080_v###.mp4`, 40 Mbps, ~300+ MB) **ara master**: paylaşılmaz, yalnız Premiere'e girer (kuşak kaybı olmasın).
- Yüklenecek dosya: `scripts/tools/deliver.ps1 -Target reels` (CRF 20, tavan 8 Mbps, −14 LUFS) — 66 sn ≈ **47 MB**,
  ortalama 5.7 Mbps. IG/YT zaten ~3–5 Mbps'e yeniden sıkıştırır.
- Eski ara render'lar birikir (her sürüm ~300 MB) → bölüm bitince yalnız son master + teslim dosyası kalsın (silmeden önce kullanıcıya sor).

## Önizleme (Premiere'siz, ffmpeg)
Kullanıcıya kontrol için aynı düzen ffmpeg ile birleştirilebilir: `renders/<slug>_V1080_v###_preview.mp4`.
Final dışa aktarım Premiere'den (`exportAsMediaDirect`, kullanıcı onayıyla — tool-cache.md "Final render").
