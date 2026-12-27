---
name: em-code-video
description: Kodla video üretimi (HTML→MP4, HyperFrames) — editmark'ın AE+Premiere yoluna ikinci seçenek. Bölümün sahnelerini hf/film.mjs'te kodla tarif eder, scripts/hf/build.mjs ile HyperFrames projesi üretir, lokal Chrome+ffmpeg ile render eder; VO değişince tek komutla yeniden hizalar. Stil "Arşiv Işık Masası" (arsiv-isik-masasi) seçildiğinde, kullanıcı "kodla yap", "html to video", "Remotion/HyperFrames ile", "AE açmadan" dediğinde ya da belge/doğrulama (iddia vs belge) videosu istendiğinde kullan.
---

# Kodla video (`em-code-video`)

editmark'ta iki üretim yolu var; ikisi de lokal, bulut üretimi yok:

| Yol | Ne zaman | Motor |
|---|---|---|
| **AE + Premiere** | Kağıt Arşiv / Kinetik Atlas generator'ları, AE efekti, elle Premiere kurgusu | `scripts/ae/*.jsx` + MCP |
| **Kod (bu skill)** | belge/delil videosu, hızlı revizyon, VO değişince otomatik yeniden zamanlama, AE açmadan | `scripts/hf/` + HyperFrames |

Araç seçimi ve gerekçe (HyperFrames / Remotion / lemo-opuscar / UI UX Pro Max): `references/tools.md`.
Stil `canli-lab` (bilim/biyoloji, mikroskop alanı, **Remotion**): `references/canli-lab.md`.
Stil `gece-taramasi` (anma/olay yeri, three.js + DEM, HyperFrames'siz): `references/gece-taramasi.md`.
Video skill kataloğu (awesome-claude-video-skills, 489 repo + test sonuçları): `references/awesome-video-skills.md`.

## Kurulum (bir kez)
Node ≥ 22, ffmpeg. `npx --yes hyperframes@0.9.16 --version` (CLI'yi indirir; Windows'ta headless Chrome kendisi gelir).
Telemetri kapalı: komutlardan önce `DO_NOT_TRACK=1`. Kaynak ve belgeler: https://github.com/heygen-com/hyperframes.

Çalışan küçük örnek: `templates/code-video/` (README'si kurulum komutlarını verir). Yeni bölümde oradan kopyala.

## Bölüm akışı
1. Stil menüsü (`editmark/references/style-menu.md`) → `edit-plan.md > Stil`. Bu skill'in stili `arsiv-isik-masasi`.
2. `vo_lines.txt` (satır = beat; `narration.md` kuralları) → yer tutucu ses: `tools/whisper/.venv/Scripts/python.exe
   scripts/tools/tts.py vo_lines.txt media/vo_placeholder_v001.wav --speed 0.85 --gap 0.35 --lead 0.2`.
3. Varlıklar `hf/assets/{img,media,fonts,sfx}`: belge taraması (PDF → `pymupdf` 200 dpi), kaynak klip, fontlar
   (`assets/fonts`), SFX (`assets/sfx/synth`), varsa `outro.mov` + `ident.mov` (en son `_v###`, `brand/logo/README.md`).
4. **Koordinatlar ölçülür, gözle tahmin edilmez:** metin katmanı olan PDF'te `page.search_for()`; taramada satır bandı
   = mürekkep izdüşümü (numpy, `references/lighttable.md` §4). Vurgu kutuları bu sayılarla yazılır.
5. `hf/film.mjs`: `seq` (klip + satır + outro sırası) ve `default(F)` sahne tarifi → `references/lighttable.md` API'si.
6. `node scripts/hf/build.mjs <bölüm>` → `hf/index.html` + `build.report.json` (süre, altyazı, >3 sn boşluk).
7. `cd <bölüm>/hf && DO_NOT_TRACK=1 npx --yes hyperframes@0.9.16 check --json` → layout/contrast/craft/audio **0 hata**.
8. `npx hyperframes snapshot . --frames 30 --no-end -o ../qa/snap_v###` → contact sheet'lere bak (tek bakış).
9. Render: `npx hyperframes render . -q looks --fps 30 -o ../renders/<slug>_V1080_v###.mp4` (≈ 2.5 dk video ≈ 10–15 dk).
10. **Kullanıcı sesi gelince:** `transcribe.ps1` → `vo_lines.py` → `media/vo.wav` + `media/vo.timeline.json` →
    6–9 tekrar. build bunları otomatik seçer; sahne zamanları kelime zamanına yeniden oturur (film.mjs değişmez).
11. Teslim: render zaten VO + SFX + ident + outro içerir → `deliver.ps1 -Target reels`. Premiere'de müzik eklenecekse
    render'ı V1/A1'e koy, A4 müzik (`templates/premiere/reels_short.md`); müzik yoksa doğrudan teslim.

## Değişmezler (kanal)
- Altyazı, ident, sabit outro (kanal profilinde açıksa), 9:16 güvenli alan, `brand.json` renkleri — AE yoluyla aynı.
- Final ses kullanıcının seçtiği ses; TTS yalnız zamanlama yer tutucusu.
- Kaynak video alıntısı kısa ve atıflı (eleştiri/yanıt), ekranda kaynak + tarih; tam video yeniden yayımlanmaz.
- Transkripsiyon kartı arşiv belgesi taklidi yapmaz: üstünde "TRANSKRİPSİYON" + aktaran kaynak yazar.
- Her hata → `lighttable.mjs` kuralı + `references/lighttable.md` tuzak satırı (her hata kurala çevrilir).
