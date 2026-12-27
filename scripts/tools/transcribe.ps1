# Videodan/sesten SRT üretir (lokal faster-whisper). Bölüm klasöründe çalıştırılırsa subs/ altına yazar.
# Kullanım:
#   & scripts/tools/transcribe.ps1 -InputFile projects/<tarih>_<slug>/media/S01_T01.mp4
#   & scripts/tools/transcribe.ps1 -InputFile <dosya> -Out <cikti.srt> -Lang en -Device cpu
param(
    [Parameter(Mandatory = $true)][string]$InputFile,
    [string]$Out,
    [string]$Lang = 'tr',
    [string]$Model = 'large-v3-turbo',
    [ValidateSet('auto', 'cuda', 'cpu')][string]$Device = 'auto',
    [string]$Fixes  # 'yanlış => doğru' satırları; bölümde subs/fixes.txt varsa otomatik kullanılır
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$py = Join-Path $root 'tools\whisper\.venv\Scripts\python.exe'
if (-not (Test-Path $py)) { throw 'faster-whisper kurulu değil (tools\whisper\.venv yok).' }

# ffmpeg: winget kullanıcı PATH'ine ekler ama açık shell'ler eski PATH'le kalır -> kayıttan tazele
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
$ffmpeg = (Get-Command ffmpeg -ErrorAction SilentlyContinue).Source
if (-not $ffmpeg) { throw 'ffmpeg bulunamadı (winget install Gyan.FFmpeg.Essentials).' }

$in = (Resolve-Path $InputFile).Path
$name = [IO.Path]::GetFileNameWithoutExtension($in)
# Bölüm klasörü: .../projects/<ep>/media/x.mp4 -> <ep>
$ep = Split-Path -Parent (Split-Path -Parent $in)
$inEpisode = (Split-Path -Leaf (Split-Path -Parent $in)) -eq 'media'
if (-not $Out) { $Out = if ($inEpisode) { Join-Path $ep "subs\$name.srt" } else { [IO.Path]::ChangeExtension($in, '.srt') } }
$cache = if ($inEpisode) { Join-Path $ep 'cache' } else { Join-Path $root 'tools\cache' }
New-Item -ItemType Directory -Force $cache, (Split-Path -Parent $Out) | Out-Null

# 16 kHz mono WAV: hızlı ve deterministik girdi
$wav = Join-Path $cache "$name.16k.wav"
& $ffmpeg -hide_banner -loglevel error -y -i $in -vn -ac 1 -ar 16000 -c:a pcm_s16le $wav
if ($LASTEXITCODE) { throw 'ffmpeg ses çıkaramadı.' }

if (-not $Fixes) { $auto = Join-Path (Split-Path -Parent $Out) 'fixes.txt'; if (Test-Path $auto) { $Fixes = $auto } }
$extra = @(); if ($Fixes) { $extra = @('--fixes', $Fixes) }
[Console]::OutputEncoding = [Text.Encoding]::UTF8
& $py -I (Join-Path $PSScriptRoot 'transcribe.py') $wav $Out --lang $Lang --model $Model --device $Device @extra
if ($LASTEXITCODE) { throw 'Transkript başarısız.' }
