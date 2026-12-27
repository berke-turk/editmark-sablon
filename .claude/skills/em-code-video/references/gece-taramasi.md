# Gece Taraması (`gece-taramasi`) — kodla olay yeri / arazi stili · tarif

**Durum:** görünüm ve hat tarifi. Hazır motor kodu şablonda yok; ilk bölümde `<bölüm>/code/` altında three.js ile yazılır, beğenilirse
`scripts/`'e taşınıp bu satır güncellenir. Kaynak gramer: lemo-opuscar `styles/dark-documentary/STYLE.md` (Radar Sweep
Documentary). Uyarlama: gerçek DEM arazisi, 9:16, kanalın sesi.

## Ne zaman
Tek olay yeri olan ciddi konu: anma, doğa olayı, keşif, kaza-afet "bilinenler" videosu. Ton sakin; kinetik tipografi yok.
**Bilinmeyen canlandırılmaz:** rota, an ve sebep resmî kaynakta yoksa çizilmez/söylenmez; ekranda "henüz belirlenemedi".

## Görünüm
- Siyah = "henüz görülmedi". Arazi yalnız taramayla var olur: radyal ping (hedeften) + düzlem tarama.
- Yankı geometrisi: 50 m kontur, 250 m ana kontur, 5 km grid, hedef çevresinde 2 km menzil halkaları. Renk `#B3DBFF`, cephe beyaz.
- **Tek sıcak öğe** `#F2C48D`: hedef halkası + etiketi.
- Yazı: başlık Geist ExtraLight 62–92 px; okuma Geist Mono 20–26 px BÜYÜK HARF, iz +2 px. Her yazı tarama çubuğuyla yazılır
  (soldan büyüyen klip + 1 px parlak kenar). Ortalanmış başlık yok, sol 80 px.
- Etiket nesnenin yanında öncü çizgiyle; düzlem cephesi değince yazılır; kenara taşarsa sola döner.
- Altyazı sol altta (y≈1540, 44 px) + 1 px dikey çizgi; ekranda büyük yazıyla olan satır altyazılanmaz.
- Kaynak künyesi küçük mono, altyazının altında; arazi ölçeği/abartı yazılır (ör. ×2.4).
- Kamera Catmull-Rom anahtarlarla, hiç ölü durma yok. Kapanış: son radyal ping → yankılar siyaha söner → sabit outro.

## Hat
1. DEM: Terrarium z10 (`scripts/tools/relief_map.py > dem_grid`) → `assets/dem.bin` + `dem.json` (yer u/v + yükseklik; kaynakla karşılaştır).
2. Yer tutucu ses + zaman çizelgesi; satırları sıralı yerleştir (`at` = önceki son + 0.4–0.9 sn). TTS yazımı ≠ ekran yazımı: eşleme tablosu tut.
3. puppeteer ile kare kare yakala: önce `--stills` temas sayfası → bak, sonra 30 fps PNG.
4. Miks: drone −21 dB, ping −16/−19, akor −24. ffmpeg: kareler + miks → film + outro concat.
5. Final ses gelince: transcribe → yeni timeline → 3–4 tekrar.

## Tuzaklar
- Radyal ping maksimum yarıçapta durunca cephe ufukta beyaz yay olarak kalır → cephe/parıltı genliği zamanla sönsün.
- İlk sürüm genelde çok karanlık olur → gölgeleme 0.16·shade^1.6, kontur .30/.50; bloom 0.6 (fazlası sisli lekeye döner).
- Etiketler okuma bloğunun altına girmesin → okuma başlamadan sönsün.
- puppeteer: PNG ekran görüntüsü `quality` kabul etmez.
