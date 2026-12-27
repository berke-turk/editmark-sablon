# Premiere MCP araç önbelleği

`search_tools` ile bulunan araç adlarını buraya yaz ki tekrar aranmasın.

| İş | Araç adı | Kritik parametreler | Doğrulandı (tarih) |
|---|---|---|---|
| Bağlantı testi | verify_premiere_connection | `launchIfNeeded:false` | 2026-10-21 |
| Sequence listesi | list_sequences | — (timebase 8467200000 = 30 fps) | 2026-10-21 |
| Sequence oluştur | create_sequence | `name`, `presetPath` (.sqpreset zorunlu, frame rate'i yok sayabilir) | 2026-10-21 |
| Ayar değiştir | set_sequence_settings | `sequenceId`, `settings:{width,height,frameRate,pixelAspectRatio}`; before/after döner | 2026-10-21 |
| Boş kopya | duplicate_sequence | `sequenceId`, `newName`, `clearContents:true` (ayarları korur) | 2026-10-21 |
| Ayar oku | get_sequence_settings | `sequenceId` | — |
| Kaydet | save_project | — | 2026-10-21 |
| Medya al | import_media | `filePath`, `binName` → `id` (projectItemId) | 2026-10-22 |
| Klasör al | import_folder | `folderPath`, `binName`, `recursive` | — |
| Timeline'a koy | add_to_timeline | `sequenceId`, `projectItemId`, `trackIndex` (0 tabanlı; ses dosyası → ses kanalı), `time`, `insertMode:"overwrite"`, `linkAudio:false` (alfa overlay'in sessiz sesi müziği ezmesin) → klip `id` | 2026-10-22 |
| Toplu yerleştir | add_to_timeline_batch | `clips:[{projectItemId,trackIndex,time,linkAudio,sourceInPoint,sourceOutPoint}]` | — |
| Kırp | trim_clip | `clipId`, `duration` veya `outPoint` | 2026-10-22 |
| Ses keyframe | add_audio_keyframes | `clipId`, `keyframes:[{time,level(dB)}]` (klip kaynak zamanı) | 2026-10-22 |
| Müzik ducking | setup_ducking | `clipId`, `baseDb`, `duckingWindows` | — |
| Track/klip listesi | list_sequence_tracks | `sequenceId` | 2026-10-22 |
| Kare dışa aktar | export_frame | `sequenceId`, `time`, `outputPath`, `format:"png"` — görsel kontrol için | 2026-10-22 |

| Opaklık keyframe | add_keyframe / get_keyframes / remove_keyframe | `componentName:"Opacity"`, `paramName:"Opacity"` — **eklenir ama export_frame'de görünmedi; geçiş için kullanma** | 2026-10-22 |
| Geçiş | add_transition / add_transition_to_clip | **"accepted_unverified", Dip to Black uygulanmadı — kullanma; overlay kullan** | 2026-10-22 ✗ |
| Render | export_sequence / add_to_render_queue | **Media Encoder kurulu değilse çalışmaz.** Kontrol `export_frame` ile | 2026-10-22 ✗ |

## Tarif: YouTube uzun video sekansı (video → outro, intro YOK) — doğrulandı 2026-10-22
Kural ve sayılar: `templates/premiere/youtube_long.md|json`. Video süresi `T`, outro süresi `L` → outro bitişi `O = T − 1.2 + L`.
1. Sekans: `duplicate_sequence clearContents:true` (L1080 30 fps şablonundan) → `<slug>_YT_L1080`.
2. `import_media`: kurgulanmış video (veya klipler), outro `.mov`, `music/<dosya>`, `templates/premiere/overlays/fade_from_black_2s.mov` (bin `editmark_overlays`).
3. `add_to_timeline_batch` (overwrite):
   - V1 (0): video @0 → bitiş `T`
   - V2 (1): outro @ `T − 1.2`, `linkAudio:false`
   - V3 (2): `fade_from_black_2s` @0, `linkAudio:false`
   - A2: müzik @0 (ses dosyası → `trackIndex:1` ses kanalına düşer)
4. `list_sequence_tracks` → A1 video ses klip id'si.
5. `add_audio_keyframes` (zamanlar klip KAYNAK zamanı):
   - Video A1: `0:−60, 2:0, T−1.2:0, T−0.03:−60` (birden çok klip varsa: fade-in ilk klipte, fade-out son klipte)
   - Müzik: `trim_clip duration:O`; `0:−60, 3:0, O−2:0, O−0.03:−60` (taban seviye kullanıcının)
6. Doğrula: `export_frame` @0.3/1.0/2.5 (açılış), @T−0.9/T−0.5/T−0.15 (outro kararması), outro ortası →
   kareleri yan yana diz, bak. `save_project`.
| Farklı kaydet (yeni sürüm) | save_project_as | `name`, `location` (klasör) | — |

## Tarif: format sequence'leri (em-formats)
1. `create_sequence` preset: `<Premiere klasörü>\Settings\SequencePresets\Legacy\AVCHD\1080p\AVCHD 1080p30.sqpreset`
   → **29.97 verir**; ardından `set_sequence_settings {frameRate: 30}` (24 için `24`).
2. L1440: aynı sequence'e `{width:2560,height:1440}`.
3. V1080: `duplicate_sequence clearContents:true` → `{width:1080,height:1920}`.
Ad kalıbı: `<slug>_<L1080|L1440|V1080>_<fps>`.

## Doğrulananlar 2026-10-22 (app promo)
| İş | Araç | Kritik | Durum |
|---|---|---|---|
| Yeni proje | create_project | `name`, `location` (klasör) → açılır | ✓ |
| Klipten sequence (ayar eşleşir) | create_sequence_from_clips | `name`, `projectItemIds:[id]` — 1080x1920/30 fps otomatik | ✓ |
| Track ekle | add_tracks | `sequenceId`, `audioTracks:N`, `videoTracks:N` (QE) | ✓ |
| Track adı | rename_track | `trackType:"audio"`, `trackIndex`, `name` | ✓ |
| Kaynak değiştir | replace_clip | `clipId`, `newProjectItemId`, `preserveEffects` → yeni clipId döner | ✓ |
| Sabit seviye | add_audio_keyframes | tek keyframe `{time:0, level:dB}` = klip boyunca sabit (kalibre dB) | ✓ |
| Raw script | evaluate_expression | yalnız **nokta yolu** çözer (`app.version`), kod çalıştırmaz; kod = `execute_extendscript` (kullanıcı onayı şart) | bilgi |
| Export | export_sequence | `app.encoder.encodeSequence` → **AME kurulu olmalı**; preset: `<Premiere klasörü>\MediaIO\systempresets\4E49434B_48323634\00 - Match Source - High bitrate.epr` | AME gerekir |

## Tarif: app promo ses miksi (em-app-promo adım 7)
1. `create_project` → `import_media` (AE render, VO, SFX'ler bin "sfx") → `create_sequence_from_clips` (render'dan).
2. `add_tracks audioTracks:2` → A1 VO · A2 MÜZİK · A3–A5 SFX (cue'lar çakışmasız track'lere: `cache/sfx_plan_*.json`).
3. `add_to_timeline_batch` tek çağrı (VO @0 + tüm cue'lar). `add_audio_keyframes` her SFX'e cue dB'si.
4. VO önce ffmpeg ile normalize: `loudnorm=I=-16:TP=-1.5:LRA=11 -ar 48000` (ElevenLabs çıktısı ~ -24 LUFS).
5. `rename_track`, `save_project`, `export_frame` ile bir kare kontrol. Render: `export_sequence` (AME).

## Final render — doğrulandı 2026-10-23
- `export_sequence` AME'yi yalnız `C:\Program Files\Adobe` altında arar; AME başka yerdeyse
  → `MEDIA_ENCODER_NOT_INSTALLED` (yanlış negatif).
- Çalışan yol (**kullanıcının açık onayıyla**): `execute_extendscript` `{"script": "...seq.exportAsMediaDirect(out, epr, 0)..."}`
  (Premiere'in kendi exporter'ı, AME gerekmez). Preset: `…\MediaIO\systempresets\4E49434B_48323634\00 - Match Source - High bitrate.epr`.
  Export senkron → bridge 30 sn'de zaman aşımına düşüp "bridge not running" der; **render devam eder**.
  `execute_extendscript` script'i fonksiyon gövdesi olarak çalışır → sonuç için **`return`** yaz; `return`suz ifade `undefined`
  döner ve hata görünmez (sessizce dosya üretmez).
  Doğrula: `ffprobe` (süre, 1080x1920, h264+aac) + `loudnorm` özeti + `transcribe.ps1` ile VO metni.

## Tarif: ikinci format (aynı ses miksi) — doğrulandı 2026-10-23
`duplicate_sequence clearContents:false` (VO/müzik/SFX ve keyframe'leri kopyalar) → `set_sequence_settings {width,height}`
→ yeni formatın AE render'ını `import_media` → V1 klibine `replace_clip preserveEffects:false` → `export_frame` kontrol → export.
SFX cue'ları formatlar arasında aynıysa (`cache/sfx_cues_*` karşılaştır) ses yeniden kurulmaz.
