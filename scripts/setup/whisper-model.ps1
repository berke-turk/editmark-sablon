# faster-whisper modelini Hugging Face'ten tools/whisper/models/<ad>/ içine indirir.
# Neden PowerShell: venv'deki Python 3.10 OpenSSL 1.1.1 ile HF'nin dosya CDN'iyle TLS el sıkışması başarısız
# (SSLV3_ALERT_HANDSHAKE_FAILURE); Windows'un kendi TLS katmanı sorunsuz.
# Kullanım: & scripts/setup/whisper-model.ps1 [-Name large-v3-turbo]
param([ValidateSet('large-v3-turbo', 'large-v3', 'medium', 'small')][string]$Name = 'large-v3-turbo')
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$repo = @{
    'large-v3-turbo' = 'mobiuslabsgmbh/faster-whisper-large-v3-turbo'
    'large-v3'       = 'Systran/faster-whisper-large-v3'
    'medium'         = 'Systran/faster-whisper-medium'
    'small'          = 'Systran/faster-whisper-small'
}[$Name]
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$dir = Join-Path $root "tools\whisper\models\$Name"
New-Item -ItemType Directory -Force $dir | Out-Null

$files = Invoke-RestMethod "https://huggingface.co/api/models/$repo/tree/main" | Where-Object { $_.type -eq 'file' -and $_.path -notmatch '^\.|README' }
foreach ($f in $files) {
    $dst = Join-Path $dir $f.path
    if ((Test-Path $dst) -and (Get-Item $dst).Length -eq $f.size) { "atlandı  $($f.path)"; continue }
    Invoke-WebRequest -UseBasicParsing "https://huggingface.co/$repo/resolve/main/$($f.path)" -OutFile $dst
    if ((Get-Item $dst).Length -ne $f.size) { throw "Boyut uyuşmuyor: $($f.path)" }
    '{0,-28} {1,8:N1} MB' -f $f.path, ($f.size / 1MB)
}
"Model hazır: $dir"
