# editmark MCP kurulumu: AE ve Premiere MCP sunucularını tools/ altına kurar.
# Kullanım:
#   powershell -ExecutionPolicy Bypass -File scripts/setup/setup-mcp.ps1            # kur / derle
#   powershell -ExecutionPolicy Bypass -File scripts/setup/setup-mcp.ps1 -Update    # git pull + yeniden derle
#   powershell -ExecutionPolicy Bypass -File scripts/setup/setup-mcp.ps1 -Bridges   # AE + Premiere kurulduktan SONRA panelleri yükle
param([switch]$Update, [switch]$Bridges)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$tools = Join-Path $root 'tools'
New-Item -ItemType Directory -Force $tools | Out-Null

# --- After Effects MCP (Dakkshin/after-effects-mcp) ---
$ae = Join-Path $tools 'after-effects-mcp'
if (-not (Test-Path $ae)) {
    git clone --depth 1 https://github.com/Dakkshin/after-effects-mcp.git $ae
} elseif ($Update) {
    git -C $ae pull --ff-only
}
Push-Location $ae
npm install --no-audit --no-fund
npm run build
Pop-Location

# --- Premiere Pro MCP (hetpatel-11 / npm: adobe-premiere-pro-mcp), proje-lokal ---
$pr = Join-Path $tools 'premiere-mcp'
New-Item -ItemType Directory -Force $pr | Out-Null
if (-not (Test-Path (Join-Path $pr 'package.json'))) {
    Set-Content -Encoding utf8 (Join-Path $pr 'package.json') '{ "name": "editmark-premiere-mcp", "private": true }'
}
if ($Update) {
    npm install --prefix $pr adobe-premiere-pro-mcp@latest --no-audit --no-fund
} elseif (-not (Test-Path (Join-Path $pr 'node_modules\adobe-premiere-pro-mcp'))) {
    npm install --prefix $pr adobe-premiere-pro-mcp --no-audit --no-fund
}

if ($Bridges) {
    # AE: bridge script'ini AE ScriptUI Panels klasörüne kopyalar (yönetici izni isteyebilir)
    Push-Location $ae
    npm run install-bridge
    Pop-Location
    # Premiere: CEP panelini kurar ve CEP debug modunu açar
    & (Join-Path $pr 'node_modules\.bin\premiere-pro-mcp.cmd') --install-cep
    & (Join-Path $pr 'node_modules\.bin\premiere-pro-mcp.cmd') --doctor
    Write-Output 'AE: Edit > Preferences > Scripting & Expressions > "Allow Scripts to Write Files and Access Network" aç.'
    Write-Output 'AE: Window > mcp-bridge-auto.jsx > Auto-run commands.  Premiere: Window > Extensions > MCP Bridge (CEP) > Start.'
}

if ($Update) { Write-Output 'Premiere paneli güncellendiyse: Premiere kapalıyken scripts/setup/sign-premiere-cep.ps1 çalıştır (26.5+ imza şartı).' }
# .mcp.json: makineye özel mutlak yollar → her makinede üretilir (git dışı; örnek .mcp.json.example)
$mcp = [ordered]@{ mcpServers = [ordered]@{
        aftereffects   = [ordered]@{ command = 'node'; args = @((Join-Path $ae 'build\index.js')) }
        'premiere-pro' = [ordered]@{ command = 'node'; args = @((Join-Path $pr 'node_modules\adobe-premiere-pro-mcp\dist\index.js'))
            env = [ordered]@{ PREMIERE_MCP_TELEMETRY = '0'; PREMIERE_TEMP_DIR = (Join-Path $env:TEMP 'premiere-mcp-bridge') } }
    } }
$mcpPath = Join-Path $root '.mcp.json'
if (-not (Test-Path $mcpPath)) {
    [IO.File]::WriteAllText($mcpPath, ($mcp | ConvertTo-Json -Depth 6), (New-Object Text.UTF8Encoding $false))
}
Write-Output "Hazır. MCP config: $mcpPath"
