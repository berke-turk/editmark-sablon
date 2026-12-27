# AE/Premiere master render'ından platform teslim dosyası üretir: H.264 (CRF + tavan bit hızı) + ses -14 LUFS / -1.5 dBTP.
# Kullanım: & scripts/tools/deliver.ps1 -InputFile renders/x_V1080_v002.mp4 [-Target shorts|youtube|web]
#   reels: IG Reels/TikTok/Shorts yüklemesi (CRF 20, tavan 8 Mbps; 66 sn ≈ 50-60 MB) — platform zaten ~3-5 Mbps'e
#          yeniden sıkıştırır, daha yüksek bit hızı boyut büyütür ama görünür kalite kazandırmaz
#   web: paylaşım/WhatsApp/site için küçük dosya (CRF 21, ~3 Mbps; 30 sn ≈ 11 MB, SSIM ≈ 0.99 — gözle fark yok)
# Çıktı: aynı klasörde <ad>_<target>.mp4 + loudness ölçümü. Tek geçiş loudnorm tepeyi aşabiliyor (ör. −0.3 dBTP)
# → arkasında alimiter 0.72 (≈ −2.9 dBFS; AAC kodlaması tepeyi ~1 dB yükseltir → sonuç ≤ −1.5 dBTP).
param(
    [Parameter(Mandatory = $true)][string]$InputFile,
    [ValidateSet('reels', 'shorts', 'youtube', 'web')][string]$Target = 'shorts'
)
$ErrorActionPreference = 'Stop'
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')

$in = (Resolve-Path $InputFile).Path
$out = [IO.Path]::Combine([IO.Path]::GetDirectoryName($in), [IO.Path]::GetFileNameWithoutExtension($in) + "_$Target.mp4")
# em-formats: Shorts 12-16 Mbps, YouTube 1080p 16-20 Mbps
$max = @{ reels = '8M'; shorts = '16M'; youtube = '20M'; web = '6M' }[$Target]
$crf = @{ reels = 20; shorts = 18; youtube = 18; web = 21 }[$Target]
$abr = @{ reels = '256k'; shorts = '320k'; youtube = '320k'; web = '160k' }[$Target]

& ffmpeg -hide_banner -loglevel error -y -i $in `
    -c:v libx264 -preset slow -crf $crf -maxrate $max -bufsize 32M -pix_fmt yuv420p -profile:v high -movflags +faststart `
    -af 'loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.72:level=disabled' -ar 48000 -c:a aac -b:a $abr $out
if ($LASTEXITCODE) { throw 'ffmpeg teslim kodlaması başarısız.' }

$size = (Get-Item $out).Length / 1MB
# ffmpeg ölçümü stderr'e yazar; PS 5.1 'Stop' modunda bunu hata sayıp script'i düşürüyor
$ErrorActionPreference = 'Continue'
$loud = & ffmpeg -hide_banner -nostats -i $out -af 'loudnorm=I=-14:TP=-1.5:print_format=summary' -f null - 2>&1 |
    Select-String 'Input Integrated|Input True Peak' | ForEach-Object { ($_ -replace '\s+', ' ').Trim() }
'OK {0} | {1:N1} MB | {2}' -f $out, $size, ($loud -join ' | ')
