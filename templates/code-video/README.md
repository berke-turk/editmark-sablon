# Kodla video — çalışan küçük örnek

5 satırlık örnek (konu: bal). After Effects gerekmez; Node 22+, ffmpeg ve kurulu fontlar (`scripts/setup/fonts.ps1`) yeter.
Komutları depo kökünde çalıştır; `<tarih>` yerine oluşan klasörün tarihini yaz.

```powershell
powershell -ExecutionPolicy Bypass -File scripts/tools/new-episode.ps1 -Slug bal
```
```powershell
node scripts/hf/new.mjs projects/<tarih>_bal
```
Yer tutucu ses (lokal Piper, `setup-tools.ps1` kurar):
```powershell
tools/whisper/.venv/Scripts/python.exe scripts/tools/tts.py projects/<tarih>_bal/vo_lines.txt projects/<tarih>_bal/media/vo_placeholder_v001.wav --speed 0.85 --gap 0.35 --lead 0.2
```
```powershell
node scripts/hf/build.mjs projects/<tarih>_bal
```
Denetim ve render (bölümün `hf/` klasöründe):
```powershell
npx --yes hyperframes@0.9.16 check
```
```powershell
npx --yes hyperframes@0.9.16 render . -q looks --fps 30 -o ../renders/bal_V1080_v001.mp4
```
Gerçek ses gelince `media/vo.wav` + `media/vo.timeline.json` koy (`transcribe.ps1` → `vo_lines.py`), son üç adımı tekrarla;
`film.mjs` değişmez. Ayrıntı: `em-code-video` skill'i.
