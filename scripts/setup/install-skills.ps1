# Ek skill kurar: bir GitHub deposundaki skill klasörünü .claude/skills/<ad>/ altına kopyalar.
# Kullanım:
#   powershell -ExecutionPolicy Bypass -File scripts/setup/install-skills.ps1
#       -> logo-design (kaankiziltug/logo-design-skill, MIT)
#   powershell -ExecutionPolicy Bypass -File scripts/setup/install-skills.ps1 -Repo kullanici/depo -Path skills/skill-adi
#   -Global : proje yerine tüm projeler için ~/.claude/skills altına   -Force : var olanın yerine yenisini koy
# Skill'ler Claude'a talimat verir ve script çalıştırabilir: kurmadan önce deponun SKILL.md dosyasını oku.
param(
    [string]$Repo = 'kaankiziltug/logo-design-skill',
    [string]$Path = 'skills/logo-design',
    [switch]$Global,
    [switch]$Force
)
$ErrorActionPreference = 'Stop'
if ($Repo -notmatch '^[\w.-]+/[\w.-]+$') { throw "Repo 'kullanici/depo' biçiminde olmalı: $Repo" }
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$dest = if ($Global) { Join-Path $env:USERPROFILE '.claude\skills' } else { Join-Path $root '.claude\skills' }

$tmp = Join-Path ([IO.Path]::GetTempPath()) ('em_skill_' + [guid]::NewGuid().ToString('N').Substring(0, 8))
try {
    git clone --quiet --depth 1 "https://github.com/$Repo.git" $tmp
    if ($LASTEXITCODE -ne 0) { throw "Depo indirilemedi: $Repo" }
    $src = Join-Path $tmp $Path
    if (-not (Test-Path (Join-Path $src 'SKILL.md'))) {
        $found = Get-ChildItem $tmp -Recurse -Filter SKILL.md | ForEach-Object { $_.DirectoryName.Substring($tmp.Length + 1) -replace '\\', '/' }
        throw "'$Path' içinde SKILL.md yok. Depodaki skill klasörleri: $($found -join ', ')"
    }
    $name = Split-Path $src -Leaf
    if ($name -eq '.') { $name = ($Repo -split '/')[1] }
    $target = Join-Path $dest $name
    if (Test-Path $target) {
        if (-not $Force) { Write-Output "Zaten kurulu: $target (yenilemek için -Force)"; return }
        Remove-Item -Recurse -Force $target
    }
    New-Item -ItemType Directory -Force $dest | Out-Null
    Copy-Item -Recurse $src $target
    # lisans dosyası depo kökündeyse yanına al
    $lic = Get-ChildItem $tmp -File -Filter 'LICENSE*' | Select-Object -First 1
    if ($lic -and -not (Test-Path (Join-Path $target 'LICENSE'))) { Copy-Item $lic.FullName (Join-Path $target 'LICENSE') }
    Write-Output "Kuruldu: $target"
    Write-Output 'Claude Code açıksa yeni oturum başlat.'
} finally {
    if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
}
