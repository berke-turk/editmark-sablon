# Bir editmark generator'ını (scripts/ae/*.jsx) açık After Effects'te çalıştırır, isteğe bağlı CONFIG ile.
# AE MCP'nin run-script aracı yalnızca önceden tanımlı script'leri kabul ettiği için generator'lar bu yoldan çalışır.
# Kullanım:
#   powershell -File scripts/tools/run-ae-script.ps1 -Script scripts/ae/lower_third.jsx -Config '{"name":"Ada","role":"Yönetmen","format":"V1080"}'
#   (iç içe "powershell -File" tırnakları yutar; ya & ile çağır ya da -ConfigFile kullan)
param(
    [Parameter(Mandatory = $true)][string]$Script,
    [string]$Config = '{}',
    [string]$ConfigFile
)
$ErrorActionPreference = 'Stop'
if ($ConfigFile) { $Config = Get-Content -Raw -Encoding UTF8 $ConfigFile }

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
# Önce çalışan AE'yi kullan; yoksa bilinen kurulum klasörlerinde ara.
$exe = (Get-Process AfterFX -ErrorAction SilentlyContinue | Select-Object -First 1).Path
if (-not $exe) {
    # farklı bir yere kurduysan: ortam değişkeni ADOBE_DIR (ör. D:\Adobe)
    $ae = Get-ChildItem (@($env:ADOBE_DIR, 'C:\Program Files\Adobe') | Where-Object { $_ }) -Directory -Filter 'Adobe After Effects*' -ErrorAction SilentlyContinue |
        Sort-Object Name -Descending | Select-Object -First 1
    if (-not $ae) { Write-Error 'After Effects bulunamadı.'; exit 1 }
    $exe = Join-Path $ae.FullName 'Support Files\AfterFX.exe'
}

$null = $Config | ConvertFrom-Json  # geçerli JSON mu?
$gen = (Resolve-Path $Script).Path -replace '\\', '/'
$rootFwd = $root -replace '\\', '/'
$cache = Join-Path $root 'tools\cache'
New-Item -ItemType Directory -Force $cache | Out-Null
# Her çalıştırmaya ayrı wrapper: AE dosyayı asenkron okur, ortak dosya ardışık çağrılarda ezilir.
Get-ChildItem $cache -Filter 'em_run_*.jsx' | Where-Object { $_.LastWriteTime -lt (Get-Date).AddHours(-1) } | Remove-Item
$wrapper = Join-Path $cache ("em_run_{0}.jsx" -f [guid]::NewGuid().ToString('N').Substring(0, 8))

@"
var EM_ROOT_PATH = "$rootFwd";
var EM_CONFIG = $Config;
`$.evalFile(new File("$gen"));
"@ | Set-Content -Encoding utf8 $wrapper

& $exe -r $wrapper
