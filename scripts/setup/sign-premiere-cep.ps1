# Premiere 26.5+ imzasız CEP panelini reddediyor ("Signature verification failed", PlayerDebugMode'a rağmen).
# Çözüm (upstream issue #100 / PR #95): MCP Bridge panelini kendinden imzalı sertifikayla imzala ve kurulu kopyanın üzerine aç.
# Kullanım (Premiere KAPALIYKEN):
#   powershell -ExecutionPolicy Bypass -File scripts/setup/sign-premiere-cep.ps1
# Premiere MCP paketi güncellenince (setup-mcp.ps1 -Update) bu script'i tekrar çalıştır.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$sign = Join-Path $root 'tools\signing'
$pkg = Join-Path $root 'tools\premiere-mcp\node_modules\adobe-premiere-pro-mcp'
$installed = Join-Path $env:APPDATA 'Adobe\CEP\extensions\MCPBridgeCEP'
New-Item -ItemType Directory -Force $sign | Out-Null

if (Get-Process 'Adobe Premiere Pro' -ErrorAction SilentlyContinue) { throw 'Önce Premiere Pro''yu kapat.' }

# 1) Adobe'nin resmi ZXPSignCmd'si (Adobe-CEP/CEP-Resources, 4.1.3 x64)
$exe = Join-Path $sign 'ZXPSignCmd.exe'
if (-not (Test-Path $exe)) {
    Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/Adobe-CEP/CEP-Resources/master/ZXPSignCMD/4.1.3/x64/ZXPSignCmd.exe' -OutFile $exe
}

# 2) Kendinden imzalı sertifika (bir kez). Şifre yalnızca tools/signing altında (git dışı).
$cert = Join-Path $sign 'editmark-cep.p12'
$pwFile = Join-Path $sign 'cert-password.txt'
if (-not (Test-Path $cert)) {
    $pw = [Convert]::ToBase64String((1..24 | ForEach-Object { Get-Random -Maximum 256 }) -as [byte[]]) -replace '[+/=]', 'x'
    Set-Content -NoNewline -Encoding ascii $pwFile $pw
    & $exe -selfSignedCert TR IST editmark 'editmark local CEP' $pw $cert -validityDays 3650
    if ($LASTEXITCODE) { throw 'Sertifika oluşturulamadı.' }
}
$pw = Get-Content -Raw $pwFile

# 3) Paneli kopyala ve arka plan uyutmasını kapat: Premiere arka plandayken (ör. Claude penceresi öndeyken)
#    CEF panelin 250 ms'lik polling setInterval'ını donduruyor → heartbeat bayatlıyor → "MCP Bridge is not running".
#    Paket dosyalarına dokunmadan kopyada manifest'e CEF bayrakları eklenir; imza bu kopyayı kapsar.
$src = Join-Path $sign 'cep-src'
if (Test-Path $src) { Remove-Item -Recurse -Force $src }
Copy-Item (Join-Path $pkg 'cep-plugin') $src -Recurse
$manifest = Join-Path $src 'CSXS\manifest.xml'
$xml = Get-Content -Raw -Encoding UTF8 $manifest
$flags = '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'
$add = ($flags | Where-Object { $xml -notmatch [regex]::Escape($_) } | ForEach-Object { "            <Parameter>$_</Parameter>" }) -join "`r`n"
if ($add) { $xml = $xml -replace '(\s*)</CEFCommandLine>', "`r`n$add`$1</CEFCommandLine>" }
if ($xml -notmatch 'disable-background-timer-throttling') { throw 'Manifest yamalanamadı (CEFCommandLine bulunamadı).' }
[IO.File]::WriteAllText($manifest, $xml, [Text.UTF8Encoding]::new($false))

# 4) İmzala + doğrula
$zxp = Join-Path $sign 'MCPBridgeCEP-signed.zxp'
Remove-Item $zxp -ErrorAction SilentlyContinue
& $exe -sign $src $zxp $cert $pw -tsa http://timestamp.digicert.com
if ($LASTEXITCODE) { throw 'İmzalama başarısız.' }
& $exe -verify $zxp
if ($LASTEXITCODE) { throw 'İmza doğrulanamadı.' }

# 5) İmzalı içeriği (META-INF + mimetype dahil) kurulu panelin yerine aç.
#    Tüm dosyalar paketteki imzalı haliyle değişir (imza dosya içeriklerini kapsar; değişen dosya imzayı bozar).
$x = Join-Path $sign 'unpacked'
if (Test-Path $x) { Remove-Item -Recurse -Force $x }
Copy-Item $zxp "$x.zip"
Expand-Archive "$x.zip" $x
Remove-Item "$x.zip"
Copy-Item (Join-Path $x '*') $installed -Recurse -Force
Write-Output "İmzalı panel kuruldu: $installed. Premiere'i aç > Window > Extensions > MCP Bridge."
