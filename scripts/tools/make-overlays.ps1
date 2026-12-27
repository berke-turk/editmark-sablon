# Premiere YouTube şablonunun siyah geçiş overlay'lerini (ProRes 4444 + alfa, smoothstep eğri) üretir.
# Kullanım: & scripts/tools/make-overlays.ps1 [-Fps 30] [-Width 1920] [-Height 1080] [-Open 2] [-Dip 1]
# Çıktı: templates/premiere/overlays/fade_from_black_<Open>s.mov, dip_to_black_<Dip>s.mov (24 fps ise dosya adına _24p eklenir)
param([int]$Fps = 30, [int]$Width = 1920, [int]$Height = 1080, [double]$Open = 2, [double]$Dip = 1)
$ErrorActionPreference = 'Stop'
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$o = Join-Path $root 'templates\premiere\overlays'
New-Item -ItemType Directory -Force $o | Out-Null
$sfx = if ($Fps -ne 30) { "_${Fps}p" } else { '' }
$enc = @('-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-alpha_bits', '16')
$src = "color=c=black:s=${Width}x${Height}:r=${Fps}"
$h = $Dip / 2
# smoothstep s(x) = x²(3−2x); siyah = limited 16
& ffmpeg -hide_banner -loglevel error -y -f lavfi -i "$src`:d=$Open,format=yuva444p" `
    -vf "geq=lum='16':cb='128':cr='128':a='st(0,clip(T/$Open,0,1));255*(1-ld(0)*ld(0)*(3-2*ld(0)))'" @enc (Join-Path $o "fade_from_black_${Open}s$sfx.mov")
& ffmpeg -hide_banner -loglevel error -y -f lavfi -i "$src`:d=$Dip,format=yuva444p" `
    -vf "geq=lum='16':cb='128':cr='128':a='st(0,if(lt(T,$h),T/$h,1-(T-$h)/$h));st(0,clip(ld(0),0,1));255*ld(0)*ld(0)*(3-2*ld(0))'" @enc (Join-Path $o "dip_to_black_${Dip}s$sfx.mov")
Get-ChildItem $o -Filter *.mov | ForEach-Object { '{0,-32} {1,6:N1} MB' -f $_.Name, ($_.Length / 1MB) }
