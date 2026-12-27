---
name: em-outro
description: YouTube (uzun, 16:9) videoların sonundaki sabit outro şablonu — videonun üstüne binen tam ekran düz kararma, ardından kullanıcının verdiği görseller ekranın ortasında, sabit, sade çapraz solmayla; alfa kanallı render ve Premiere'de video sonuna bindirme + music/ klasöründeki arka plan müziği. "Outro", "video sonu", "kapanış görselleri" denildiğinde ve her yeni uzun video üretiminde kullan.
---

# Görselli outro (uzun video, sabit şablon)

Şablon: `templates/outro/README.md`. **Tasarım her videoda aynı; istenmeden değiştirme.** Kanal profilinde outro kapalıysa atla.
Değişen yalnız girdiler:
- `<bölüm>/outro/` — kullanıcının verdiği görseller, **dosya adına göre sıralanır** (01.jpg, 02.jpg…), jpg/png/tif/psd,
  her en-boy oranı (kırpılmaz, sığdırılır).
- `<bölüm>/music/` — arka plan müziği. **Kullanıcı seçer/değiştirir; Claude müzik seçmez/üretmez.** Yoksa müziksiz devam et, söyle.

## Tasarım
Videonun son **1.2 sn**'sinde **tam ekran düz kararma** (fade to black, yumuşak S eğrisi; outro'nun ilk 1.2 sn'si alfa).
Şerit ve kenardan/vinyetli kararma yok. → siyahta kısa nefes → görseller
**ekranın ortasında, hareketsiz** (zoom/kayma/bulanıklık yok), birbirine **0.5 sn çapraz solma** ile geçer, son görsel
siyaha söner. Altta sayaç/ilerleme çizgisi **yok**. Kısa videonun outro'su ayrıdır (`channel_ident.jsx`, `brand/logo/README.md`).

## Akış (yeni uzun video)
1. Görsel sayısı N → süre ≈ 1.55 + N × 2.5 + 1.2 sn. **> 20 sn ise** (YouTube bitiş ekranı sınırı) kullanıcıya söyle,
   `perImage`'i düşür (ör. 10 görsel → 1.7).
2. AE: `run-ae-script.ps1 -Script scripts/ae/outro.jsx -Config '{"episode":"<bölüm yolu>","format":"L1080","version":N,"perImage":2.5}'`
   → `ae/<slug>_outro_L1080_v00N.aep`, rapor `cache/outro_report.txt`. (Bölümsüz test: `images`/`out`/`name` — README.)
3. Render: `aerender.exe -project <aep>` → `renders/<slug>_outro_L1080_v00N.mov` (ProRes 4444 + alfa; "Alpha Only" değil).
4. Kontrol (alfa + sıralama): mavi zemine bindir →
   `ffmpeg -f lavfi -i color=c=0x4a90d9:s=1920x1080:d=20 -i <mov> -filter_complex "[0][1]overlay=format=auto,fps=1/1.4,scale=384:-1,tile=4x3" -frames:v 1 cache/frames/outro_contact.png`
5. Premiere: tam sekans kuralı `templates/premiere/youtube_long.md` (video → outro, intro yok, siyahtan açılış):
   - Outro `.mov` → **V2**, başlangıç = ana videonun bitişi − **1.2 sn**; video sesi son 1.2 sn söner.
   - Müzik (varsa) → **A2**, 0'dan outro bitişine; 3 sn fade in, son 2 sn fade out. Seviyeyi kullanıcı ayarlar.

## Notlar
- YouTube bitiş ekranı öğeleri (video/abone ol) ortadaki görselin üstüne gelebilir — kullanıcı bitiş ekranını eklerken
  yerleşimi YouTube Studio'da ayarlar.
- AE generator'ı yeni projeye geçmeden önce açık projeyi **kaydeder**: açık projenin dosyası taşındıysa eski yerine
  yeniden yazılır — generator'ı çalıştırmadan önce taşınmış proje açık olmasın.
- Logo kartı istenirse son görselin ardına `brand/logo` dosyası eklenir (şablonda hazır değil).
