# Araç yığını (lokal)

| İş | Araç | Kurulum |
|---|---|---|
| Kurgu | Premiere Pro 2026 | Adobe Creative Cloud (kendi lisansın) |
| Motion/VFX | After Effects 2026 | Adobe Creative Cloud (kendi lisansın) |
| Kodla video | HyperFrames (npx) + Chrome + ffmpeg | `em-code-video` skill'i |
| Transkript/SRT | faster-whisper + large-v3-turbo, `tools/whisper/.venv` | `scripts/setup/setup-tools.ps1` → `scripts/tools/transcribe.ps1` |
| Yer tutucu seslendirme | Piper TTS + `tr_TR-dfki-medium` — `scripts/tools/tts.py` | `setup-tools.ps1` |
| Yapay seslendirme (isteğe bağlı) | ElevenLabs — `scripts/tools/elevenlabs_tts.py` | `.env > ELEVENLABS_API_KEY` |
| Sentetik SFX | ffmpeg `scripts/tools/make-sfx.ps1` | hazır set `assets/sfx/synth/` |
| Harita, kapak, kesik portre | Pillow, numpy, scipy, pyshp, rembg | `setup-tools.ps1` (aynı Python ortamı) |
| Ses ölçümü/dönüşüm | ffmpeg | `winget install Gyan.FFmpeg.Essentials` |
| Sessizlik kesme (isteğe bağlı) | auto-editor → Premiere XML | — |

Python araçlarını bu ortamla çalıştır: `tools/whisper/.venv/Scripts/python.exe scripts/tools/<araç>.py …`
GPU yoksa `setup-tools.ps1 -NoCuda` ve `transcribe.ps1 -Device cpu` (daha yavaş).

## SFX/müzik kaynakları (lisansı `assets/LICENSES.md`'ye yaz)
- YouTube Audio Library (ücretsiz, YouTube için güvenli)
- Freesound (CC0 filtresiyle)
- Pixabay Sound Effects
- incompetech.com (Kevin MacLeod, CC BY — atıf zorunlu)
- Ücretli: Artlist / Epidemic Sound (abonelik varsa)
