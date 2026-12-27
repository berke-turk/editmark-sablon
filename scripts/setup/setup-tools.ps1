# editmark yardımcı araç kurulumu (repo klonlandıktan sonra bir kez): Whisper (altyazı/zamanlama) + Piper (yer tutucu TTS)
# + harita/kapak araçlarının paketleri tek Python ortamında, Türkçe Piper sesi ve harita plakası aracı (puppeteer-core). Hepsi tools/ altına (git dışı) kurulur.
# Kullanım:
#   powershell -ExecutionPolicy Bypass -File scripts/setup/setup-tools.ps1          # NVIDIA GPU varsa CUDA kütüphaneleriyle
#   powershell -ExecutionPolicy Bypass -File scripts/setup/setup-tools.ps1 -NoCuda  # GPU yoksa (transcribe.ps1 -Device cpu)
# Gerekenler: Python 3.10+ (py launcher), Node.js 20+, ffmpeg (winget install Gyan.FFmpeg.Essentials), Chrome ya da Edge.
param([switch]$NoCuda)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$tools = Join-Path $root 'tools'

# --- Whisper + Piper: tek venv (transcribe.ps1 ve tts.py tools\whisper\.venv'i kullanır) ---
$venv = Join-Path $tools 'whisper\.venv'
if (-not (Test-Path (Join-Path $venv 'Scripts\python.exe'))) {
    New-Item -ItemType Directory -Force (Join-Path $tools 'whisper') | Out-Null
    py -3 -m venv $venv
}
$py = Join-Path $venv 'Scripts\python.exe'
& $py -m pip install --upgrade pip --quiet
$pkgs = @('faster-whisper', 'piper-tts', 'pillow', 'numpy', 'scipy', 'pyshp', 'rembg', 'onnxruntime', 'pymupdf')   # + harita, kapak, kesik portre, belge araçları
if (-not $NoCuda) { $pkgs += @('nvidia-cublas-cu12', 'nvidia-cudnn-cu12') }   # transcribe.py add_cuda_dlls bunları arar
& $py -m pip install @pkgs --quiet
& (Join-Path $PSScriptRoot 'whisper-model.ps1')

# --- Piper Türkçe ses (yer tutucu seslendirme; final ses her zaman kullanıcının kaydı) ---
$voices = Join-Path $tools 'piper\voices'
New-Item -ItemType Directory -Force $voices | Out-Null
$base = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/tr/tr_TR/dfki/medium/tr_TR-dfki-medium.onnx'
foreach ($ext in @('', '.json')) {
    $out = Join-Path $voices ("tr_TR-dfki-medium.onnx" + $ext)
    if (-not (Test-Path $out)) { Invoke-WebRequest -Uri ($base + $ext) -OutFile $out }
}

# --- Harita plakaları (scripts/tools/map_plates.mjs → tools/map_plates/package.json) ---
$mp = Join-Path $tools 'map_plates'
New-Item -ItemType Directory -Force $mp | Out-Null
if (-not (Test-Path (Join-Path $mp 'package.json'))) {
    Set-Content -Encoding utf8 (Join-Path $mp 'package.json') '{ "name": "map_plates", "private": true }'
}
npm install --prefix $mp puppeteer-core@^23.11.1 --no-audit --no-fund

Write-Output 'Araçlar hazır: tools\whisper\.venv (tüm Python araçları), tools\piper\voices, tools\map_plates.'
