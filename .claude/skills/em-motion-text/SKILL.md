---
name: em-motion-text
description: Başlık kartı, lower third, altyazı (alt yazı/caption), kinetik tipografi ve kesit arası motion anlatı grafikleri. After Effects generator script'leri (scripts/ae/) ile brand.json'a uygun üretir. Kullanıcı metin, yazı, altyazı, başlık, lower third, motion anlatı istediğinde kullan.
---

# Motion & metin

## Generator'lar (`scripts/ae/`, hepsi `em_lib.jsx` kullanır)
| Script | Üretir | Parametre (dosya başındaki `CONFIG`) |
|---|---|---|
| `title_card.jsx` | Başlık kartı (mask reveal + blur-in) | `title`, `kicker`, `format` |
| `lower_third.jsx` | İsim/rol bandı | `name`, `role`, `format`, `hold` |
| `subtitle_from_srt.jsx` | SRT → kelime vurgulu altyazı katmanları | `srtPath`, `format`, `highlightWords` |
| `chapter_card.jsx` | Bölüm arası motion anlatı kartı ("01 — Başlık") | `index`, `title`, `format` |
| `paper_explainer.jsx` | **Tam kesit**: seslendirmeye zamanlı motion anlatı (Paper Explainer stili) + altyazı + SFX + render kuyruğu | `episode`, `format`, `version`; içerik `<bölüm>/beats.json` |

### Seslendirmeli anlatı kesiti akışı (örnek spec: `templates/episode/beats.example.json`)
1. `vo.txt` (satır = cümle) → `tts.py vo.txt media/vo.wav` (yer tutucu Piper TR sesi; final ses
   `media/vo.wav` olarak konur, timeline için `transcribe` çıktısındaki cümle zamanları kullanılır).
2. `transcribe.ps1 -InputFile media/vo.wav -Out subs/vo.srt` (+ `subs/fixes.txt` telaffuz düzeltmeleri).
3. `beats.json`: palet, fontlar, beat listesi (`from`/`until` = cümle no; `mark`/`at`/`moveOn` = kelime regex'i →
   `vo.words.json`'dan gerçek zaman). Beat tipleri: flash_title, counter_ticks, stat_card, race_line, equation, ruler, stamp.
4. `run-ae-script.ps1 -Script scripts/ae/paper_explainer.jsx -Config '{"episode":"<yol>","format":"V1080","version":N}'`
   → `ae/<slug>_V1080_v00N.aep`, rapor `cache/build_report.txt`.
5. `aerender.exe -project <aep>` → `renders/…mp4` (40 Mbps master) → `deliver.ps1 -Target shorts`.
6. Kontrol: `ffmpeg -i <mp4> -vf "fps=1/2.9,scale=360:-1,tile=5x2" -frames:v 1 cache/frames/contact.png` ve kareye bak.

Çalıştırma: `scripts/tools/run-ae-script.ps1 -Script <jsx> -Config '<json>'` (AE açık olmalı; bkz. `em-ae-bridge`).
Script'i değiştirmek yerine CONFIG'i düzenle; yeni tip gerekiyorsa yeni generator yaz, `em_lib.jsx`'i yeniden kullan.

## Stil kuralları
- Font/renk/süre: `brand.json`. Giriş `motion.inFrames`, çıkış `motion.outFrames`, easing expo-out.
- Hareket: opacity + 40–80 px Y kayması + 8→0 blur; asla sadece fade değil.
- Lower third: sol alt, `layout.lowerThirdY1080`, ekranda `motion.holdSeconds`.
- Bir anda ekranda en fazla 2 metin bloğu.

## Altyazı
- Uzun video: alt-orta, 1–2 satır, ≤42 karakter/satır, kutu `color.subtitleBox`.
- Short/Reels: orta-alt (güvenli alan içinde), 1–3 kelime/parça, aktif kelime `color.accent`, pop (scale 92→100).
- SRT üretimi (lokal, GPU): `& scripts/tools/transcribe.ps1 -InputFile <bölüm>/media/<klip>` →
  `<bölüm>/subs/<klip>.srt` (uzun video: ≤42 karakter, 2 satır) + `<klip>.short.srt` (Shorts: 1 satır, 2-3 kelime,
  **gerçek kelime zamanları**) + `.words.json` (kelime zamanları, güven skoru). Model `large-v3-turbo`, dil `tr`, GPU.
  Model yoksa: `scripts/setup/whisper-model.ps1` (PowerShell ile indirilir).
- **V1080 için her zaman `.short.srt` ver**; uzun SRT'yi dikeye verirsen parçalar eşit bölünür, konuşmayla kayar.
- Çıktıdaki "düşük güvenli" kelime sayısı > 0 ise SRT'yi kullanıcıya göstermeden önce o kelimeleri `.words.json`'dan
  bulup kontrol et (özel isimler, marka adları en sık hata).
- AE'ye: `run-ae-script.ps1 -Script scripts/ae/subtitle_from_srt.jsx -Config '{"srtPath":"<mutlak yol>","format":"V1080"}'`.
- Premiere'in kendi caption track'i de olur (MCP captions) — hızlı iş için; stil gerekiyorsa AE.

## Motion anlatı (kesit araları)
- Bilgi/istatistik: büyük sayı sayaç animasyonu + tek satır açıklama.
- Harita/akış: shape layer path trim (0→100%) + nokta etiketleri.
- Alıntı: tam ekran tipografi, kelime kelime stagger (2 kare).
- Ayrıntılı tarifler: `references/recipes.md` (öğrendikçe büyüt).
