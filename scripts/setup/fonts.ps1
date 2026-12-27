# editmark font kurulumu — resmi kaynaklardan (Google Fonts, Vercel/Geist GitHub, Fontshare) indirir,
# assets/fonts/<aile>/ altına koyar ve kullanıcı için Windows'a kurar (yönetici izni gerekmez).
# Kullanım:
#   powershell -ExecutionPolicy Bypass -File scripts/setup/fonts.ps1 -Plan      # sadece liste + boyut
#   powershell -ExecutionPolicy Bypass -File scripts/setup/fonts.ps1            # indir + kur
#   powershell -ExecutionPolicy Bypass -File scripts/setup/fonts.ps1 -LoadOnly  # kurulu fontları bu oturuma yükle (AE görmüyorsa)
#   (yönetici PowerShell) ... fonts.ps1 -AllUsers   # KALICI: C:\Windows\Fonts + HKLM. AE 2026 açılışta kullanıcı
#                                                   # (HKCU) fontlarını yüklemiyor → her yeniden başlatmada yedek serif.
param([switch]$Plan, [switch]$LoadOnly, [switch]$AllUsers)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$dest = Join-Path $root 'assets\fonts'
$userFonts = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Fonts'
$n = 0
if ($AllUsers) {
    $admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
        [Security.Principal.WindowsBuiltInRole]::Administrator)
    if (-not $admin) { Write-Error 'Yönetici PowerShell gerekli (sağ tık > Yönetici olarak çalıştır).'; exit 1 }
    $sysFonts = Join-Path $env:WINDIR 'Fonts'
    $sysReg = 'HKLM:\Software\Microsoft\Windows NT\CurrentVersion\Fonts'
    Get-ChildItem $dest -Recurse -Include *.ttf, *.otf | ForEach-Object {
        $target = Join-Path $sysFonts $_.Name
        if (-not (Test-Path $target)) { Copy-Item $_.FullName $target }
        $type = if ($_.Extension -eq '.otf') { 'OpenType' } else { 'TrueType' }
        New-ItemProperty -Path $sysReg -Name ("{0} ({1})" -f $_.BaseName, $type) -Value $_.Name -PropertyType String -Force | Out-Null
        $n++
    }
    "Sisteme kuruldu: $n font. AE/Premiere'i yeniden başlat — artık her açılışta görünür."
    exit 0
}
if (-not $LoadOnly) {

# Google Fonts (OFL). Statik dosyalar tercih edilir: AE script'leri PostScript adıyla (Aile-Ağırlık) font seçer.
$google = @(
    'Inter', 'Inter Tight', 'Space Grotesk', 'Manrope', 'Bricolage Grotesque', 'Unbounded',
    'Archivo', 'Syne', 'Montserrat', 'Anton', 'Bebas Neue', 'Instrument Serif', 'Fraunces',
    'DM Serif Display', 'JetBrains Mono', 'Space Mono'
)
# Fontshare (ITF Free Font License — ticari kullanım serbest)
$fontshare = @('satoshi', 'clash-display', 'general-sans', 'cabinet-grotesk')
$geistUrl = 'https://github.com/vercel/geist-font/releases/download/v1.8.1/geist-font-v1.8.1.zip'

# Çok kesimli ailelerde sadece video için anlamlı olanı tut (menü kalabalığını önler).
$keep = @{
    'Inter'               = '^Inter_24pt-'
    'Bricolage Grotesque' = '^BricolageGrotesque_48pt-'
    'Archivo'             = '^Archivo(_Expanded)?-'
    'Fraunces'            = '^Fraunces_72pt-'
}
$italicOk = @('Instrument Serif')

function Get-GoogleFiles($family) {
    $raw = (Invoke-WebRequest -UseBasicParsing ("https://fonts.google.com/download/list?family=" + [uri]::EscapeDataString($family))).Content
    $m = ($raw -replace "^\)\]\}'\s*", '') | ConvertFrom-Json
    $refs = $m.manifest.fileRefs
    $files = @($refs | Where-Object { $_.filename -like 'static/*.ttf' })
    if (-not $files.Count) { $files = @($refs | Where-Object { $_.filename -like '*.ttf' }) }
    $files = @($files | Where-Object {
        $leaf = Split-Path $_.filename -Leaf
        ($italicOk -contains $family -or $leaf -notmatch 'Italic') -and
        (-not $keep.ContainsKey($family) -or $leaf -match $keep[$family])
    })
    return $files
}

$jobs = @()
foreach ($f in $google) {
    foreach ($r in (Get-GoogleFiles $f)) {
        $jobs += [pscustomobject]@{ Family = $f; Name = (Split-Path $r.filename -Leaf); Url = $r.url; Kind = 'file' }
    }
}
foreach ($f in $fontshare) {
    $jobs += [pscustomobject]@{ Family = $f; Name = "$f.zip"; Url = "https://api.fontshare.com/v2/fonts/download/$f"; Kind = 'zip' }
}
$jobs += [pscustomobject]@{ Family = 'Geist'; Name = 'geist-font-v1.8.1.zip'; Url = $geistUrl; Kind = 'zip' }

if ($Plan) {
    $total = 0
    $jobs | Group-Object Family | ForEach-Object {
        $size = 0
        foreach ($j in $_.Group) {
            try { $size += [int64](Invoke-WebRequest -UseBasicParsing -Method Head $j.Url).Headers['Content-Length'] } catch { }
        }
        $total += $size
        '{0,-22} {1,3} dosya  {2,7:N1} MB' -f $_.Name, $_.Count, ($size / 1MB)
    }
    '{0,-22}            {1,7:N1} MB' -f 'TOPLAM', ($total / 1MB)
    return
}

# --- indir ---
$tmp = Join-Path $env:TEMP 'editmark-fonts'
New-Item -ItemType Directory -Force $tmp | Out-Null
foreach ($j in $jobs) {
    $dir = Join-Path $dest ($j.Family -replace ' ', '')
    New-Item -ItemType Directory -Force $dir | Out-Null
    if ($j.Kind -eq 'file') {
        Invoke-WebRequest -UseBasicParsing $j.Url -OutFile (Join-Path $dir $j.Name)
    } else {
        $zip = Join-Path $tmp $j.Name
        Invoke-WebRequest -UseBasicParsing $j.Url -OutFile $zip
        $x = Join-Path $tmp ($j.Family + '_x')
        if (Test-Path $x) { Remove-Item -Recurse -Force $x }
        Expand-Archive $zip $x
        # Statik, italik olmayan dosyalar; aynı font hem OTF hem TTF ise sadece OTF (menüde çift görünmesin)
        $cands = @(Get-ChildItem $x -Recurse -Include *.otf, *.ttf |
            Where-Object { $_.FullName -notmatch '(?i)variable|webfont|\\web\\|\[' -and $_.Name -notmatch 'Italic' })
        $otfNames = @($cands | Where-Object Extension -eq '.otf' | ForEach-Object BaseName)
        $cands | Where-Object { $_.Extension -eq '.otf' -or $otfNames -notcontains $_.BaseName } |
            Copy-Item -Destination $dir -Force
    }
}

# --- kullanıcı için kur (HKCU, admin gerekmez) ---
New-Item -ItemType Directory -Force $userFonts | Out-Null
$reg = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts'
Get-ChildItem $dest -Recurse -Include *.ttf, *.otf | ForEach-Object {
    $target = Join-Path $userFonts $_.Name
    if (-not (Test-Path $target)) { Copy-Item $_.FullName $target }
    $type = if ($_.Extension -eq '.otf') { 'OpenType' } else { 'TrueType' }
    New-ItemProperty -Path $reg -Name ("{0} ({1})" -f $_.BaseName, $type) -Value $target -PropertyType String -Force | Out-Null
    $n++
}
} # -LoadOnly değilse
# Registry kaydı ancak bir sonraki oturum açılışında yüklenir; bu oturumda da görünmesi için fontları
# GDI'ye yükle ve tüm pencerelere WM_FONTCHANGE yayınla.
Add-Type -Namespace EmFonts -Name Native -MemberDefinition @'
[DllImport("gdi32.dll", CharSet = CharSet.Unicode)] public static extern int AddFontResourceW(string file);
[DllImport("user32.dll")] public static extern IntPtr SendMessageTimeoutW(IntPtr hWnd, uint msg, IntPtr w, IntPtr l, uint flags, uint timeout, out IntPtr result);
'@
$loaded = 0
Get-ChildItem $userFonts -Include *.ttf, *.otf -Recurse | ForEach-Object { $loaded += [EmFonts.Native]::AddFontResourceW($_.FullName) }
$r = [IntPtr]::Zero
[void][EmFonts.Native]::SendMessageTimeoutW([IntPtr]0xffff, 0x001D, [IntPtr]::Zero, [IntPtr]::Zero, 2, 2000, [ref]$r)
if ($LoadOnly) { "Oturuma yüklendi: $loaded font. AE yeniden başlatmadan görür; açık projede File > Revert." }
else { "Kuruldu: $n font dosyası, oturuma yüklendi: $loaded. Açık AE/Premiere'i yeniden başlat." }
