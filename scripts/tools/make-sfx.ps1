# Temel SFX setini ffmpeg ile sentezler (lisans derdi yok, tamamen lokal). Çıktı: assets/sfx/synth/*.wav (48 kHz).
# Kullanım: & scripts/tools/make-sfx.ps1 [-Out <klasör>]
param([string]$Out)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
if (-not $Out) { $Out = Join-Path $root 'assets\sfx\synth' }
New-Item -ItemType Directory -Force $Out | Out-Null
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')

$sfx = [ordered]@{
    # kısa yüksek tık (sayaç)
    'tick'          = @('-f', 'lavfi', '-i', "aevalsrc='0.6*sin(2*PI*2200*t)*exp(-90*t)':s=48000:d=0.08")
    # UI pop (yukarı süpürme)
    'pop'           = @('-f', 'lavfi', '-i', "aevalsrc='0.7*sin(2*PI*(380+2600*t)*t)*exp(-28*t)':s=48000:d=0.18")
    # hızlı swoosh (yükselen bant geçiren pembe gürültü)
    'swoosh_fast'   = @('-f', 'lavfi', '-i', 'anoisesrc=c=pink:r=48000:d=0.35:a=0.8', '-af', 'highpass=f=700,lowpass=f=9000,afade=t=in:d=0.12:curve=exp,afade=t=out:st=0.14:d=0.21')
    # kağıt hışırtısı (titreşimli beyaz gürültü)
    'paper'         = @('-f', 'lavfi', '-i', 'anoisesrc=c=white:r=48000:d=0.55:a=0.5', '-af', 'bandpass=f=3800:t=h:w=3000,tremolo=f=23:d=0.85,afade=t=in:d=0.05,afade=t=out:st=0.3:d=0.25')
    # fosforlu kalem çizgisi
    'marker'        = @('-f', 'lavfi', '-i', 'anoisesrc=c=white:r=48000:d=0.4:a=0.45', '-af', 'highpass=f=2500,tremolo=f=60:d=0.4,afade=t=in:d=0.04,afade=t=out:st=0.25:d=0.15')
    # damga (alçak darbe)
    'stamp'         = @('-f', 'lavfi', '-i', "aevalsrc='0.9*sin(2*PI*70*t)*exp(-18*t)+0.25*(random(0)*2-1)*exp(-120*t)':s=48000:d=0.45")
    # şimşek: çatırtı + uzun gürleme
    'thunder_flash' = @('-f', 'lavfi', '-i', 'anoisesrc=c=brown:r=48000:d=3.2:a=1', '-af', 'lowpass=f=260,volume=6,afade=t=in:d=0.02,afade=t=out:st=0.6:d=2.6:curve=exp')
    # uzak gürleme
    'thunder_low'   = @('-f', 'lavfi', '-i', 'anoisesrc=c=brown:r=48000:d=3.5:a=1', '-af', 'lowpass=f=140,volume=5,afade=t=in:d=0.6,afade=t=out:st=1.4:d=2.1')
    # --- UI / app promo seti (em-app-promo > sfx.md) ---
    # dokunma / buton tık (kuru, kısa)
    'ui_tap'        = @('-f', 'lavfi', '-i', "aevalsrc='0.5*sin(2*PI*1400*t)*exp(-140*t)+0.3*(random(0)*2-1)*exp(-400*t)':s=48000:d=0.06")
    # bildirim (iki nota, yukarı: E6 → A6)
    'ui_ding'       = @('-f', 'lavfi', '-i', "aevalsrc='0.35*(sin(2*PI*1318.5*t)*exp(-9*t)*lt(t,0.09)+sin(2*PI*1760*t)*exp(-6*(t-0.09))*gte(t,0.09))':s=48000:d=0.7")
    # başarı (üç nota arpej C6-E6-G6)
    'ui_success'    = @('-f', 'lavfi', '-i', "aevalsrc='0.3*(sin(2*PI*1046.5*t)*exp(-10*t)+sin(2*PI*1318.5*t)*exp(-10*(t-0.07))*gte(t,0.07)+sin(2*PI*1568*t)*exp(-5*(t-0.14))*gte(t,0.14))':s=48000:d=0.9")
    # yumuşak whoosh (geçiş, kart kayma)
    'whoosh_soft'   = @('-f', 'lavfi', '-i', 'anoisesrc=c=pink:r=48000:d=0.6:a=0.7', '-af', 'highpass=f=400,lowpass=f=5000,afade=t=in:d=0.28,afade=t=out:st=0.3:d=0.3,volume=1.5')
    # riser (yükselen filtreli gürültü + ton, 1.2 sn)
    'riser'         = @('-f', 'lavfi', '-i', "aevalsrc='0.25*sin(2*PI*(200*t+300*t*t))*t/1.2+0.2*(random(0)*2-1)*(t/1.2)^3':s=48000:d=1.2", '-af', 'highpass=f=150,afade=t=in:d=0.4')
    # hit (alçak boom + parlak transient)
    'hit'           = @('-f', 'lavfi', '-i', "aevalsrc='0.9*sin(2*PI*(55+40*exp(-30*t))*t)*exp(-5*t)+0.3*(random(0)*2-1)*exp(-60*t)':s=48000:d=1.4")
}
foreach ($k in $sfx.Keys) {
    & ffmpeg -hide_banner -loglevel error -y @($sfx[$k]) -ac 2 -ar 48000 -c:a pcm_s16le (Join-Path $Out "$k.wav")
    if ($LASTEXITCODE) { throw "SFX üretilemedi: $k" }
}
Get-ChildItem $Out -Filter *.wav | ForEach-Object { '{0,-18} {1,6:N0} KB' -f $_.Name, ($_.Length / 1KB) }
