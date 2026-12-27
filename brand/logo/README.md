# Kanal logosu, ident ve outro

Bu klasörün içi sana özeldir ve git'e girmez (`.gitignore`). Dosyaları After Effects üretir; "kanalımı kur" dersen Claude
bu adımları kendisi çalıştırır (`em-kanal-kur`).

| Dosya | Nasıl üretilir |
|---|---|
| `wordmark_*.png`, `avatar.png` | `scripts/ae/channel_logo.jsx` (hızlı wordmark) ya da `logo-design` skill'i (özgün logo) |
| `ident_V1080_v###.mov` | `scripts/ae/channel_ident.jsx` + `{"render":true}` |
| `../../templates/premiere/overlays/identslot_V1080_v###.mov` | `channel_ident.jsx` + `{"slot":{"size":66,"y":1415,"style":"sticker"},"render":true}` |
| `outro_V1080_v###.mov` | `channel_ident.jsx` + `{"outro":true,"render":true}` |
| `ident_sfx.wav` | aşağıdaki ffmpeg komutu |

```powershell
ffmpeg -i assets/sfx/synth/marker.wav -i assets/sfx/synth/stamp.wav -filter_complex "[1]adelay=467|467[b];[0][b]amix=inputs=2:duration=longest:normalize=0" brand/logo/ident_sfx.wav
```
Kelimeler `brand.json > channel.wordmark` alanından gelir: `word` düz yazı, `tail` italik vurgu (ör. "kanal" + "adı").
