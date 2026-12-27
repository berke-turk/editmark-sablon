# Yeni bölüm klasörü oluşturur: projects/<YYYY-MM-DD_slug>/
# Kullanım: powershell -File scripts/tools/new-episode.ps1 -Slug ilk-video
param([Parameter(Mandatory = $true)][string]$Slug)

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$name = "{0}_{1}" -f (Get-Date -Format 'yyyy-MM-dd'), $Slug
$dir = Join-Path $root "projects\$name"
if (Test-Path $dir) { Write-Error "Zaten var: $dir"; exit 1 }

# outro/: video sonu görselleri (adına göre sıralanır) · music/: arka plan müziği (her videoda sen seçersin)
foreach ($sub in 'media', 'premiere', 'ae', 'subs', 'sfx', 'renders', 'cache', 'thumbs', 'outro', 'music') {
    New-Item -ItemType Directory -Force (Join-Path $dir $sub) | Out-Null
}
Copy-Item (Join-Path $root 'templates\episode\*') $dir
Write-Output $dir
