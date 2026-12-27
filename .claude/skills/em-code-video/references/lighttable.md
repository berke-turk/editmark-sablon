# Arşiv Işık Masası (`arsiv-isik-masasi`) — motor ve kurallar

Motor: `scripts/hf/lighttable.mjs` (Film sınıfı) + `scripts/hf/build.mjs`. Çalışan örnek: `templates/code-video/film.mjs`.
Kaynak stil: lemo-opuscar `archive-lighttable` (gerçek arşiv nesneleri arkadan aydınlatılmış masada; büyüteç; satır yanar;
iki kayıt yan yana; masa = dizin). Uyarlama: sinyal rengi **fosforlu kalem** (`brand.json > color.accent`),
iddia/hüküm **kırmızı damga** (#E0322B), Geist / Geist Mono / Instrument Serif, altyazı koyu plaka + vurgu renginde alt çizgi.

## 1. Dünya ve kamera
- Tek dünya: `F.obj(id, {img, iw, ih, w, x, y, rot})` (görüntü) ya da `{html, w, h, cls:'html'}` (transkripsiyon kartı).
  `w` dünya pikseli; `wpt(id, px, py)` görüntü pikselini (dönüş dahil) dünya noktasına çevirir.
- Kamera: `F.cam(t, dur, {x, y, z})` bakış noktası + zoom; `F.look(t, dur, id, {fill, dx, dy})` nesneyi çerçeveler.
  `fit()` hem yüksekliğe hem genişliğe (%90) bakar — kart kenardan kesilmez.
- Kesme yok: sahne değişimi kamera kayması (whoosh_soft). Kanca klibi bittiğinde dünya **aynı kareyle** başlar
  (klip son karesi masada `claimA`, zoom = 1920 / nesne yüksekliği) → görünmez geçiş, sonra geri çekilme.
- Nesne masaya `F.drop()` ile iner (kağıt sesi). Bölüm sırası masada yukarıdan aşağı; kapanışta masanın tamamı (dizin).

## 2. Bileşenler (ekran katmanı, hepsi zaman pencereli `.clip`)
| Çağrı | Ne | Not |
|---|---|---|
| `card(t,dur,{label,text,source,y,size,serif,hl:[{w,t}]})` | koyu okuma plakası, sol kenar vurgu renginde | `hl` kelimeleri fosforla boyanır (renk açık→mürekkep) |
| `big(t,dur,text,{y,size,sub,band})` | söz = ekran dev kelime | boyut metne göre otomatik küçülür (genişlik ≤ 900), `y` başlığın altına itilir, süre ≥ 0.8 + 0.3/kelime |
| `stamp(...)` / `stampOn(id,t,text,{px,py})` | kırmızı damga (ekranda / nesne üstünde) | yüzün üstüne basma (kişi fotoğrafında göğüs hizası) |
| `mark(id,t,[[x0,y0,x1,y1]…])` | belge üstünde fosforlu kalem | koordinatlar ölçülür (§4) |
| `ring(id,t,rc)` | ince mürekkep çerçeve | madde numarası, kelime |
| `loupe(id,t,dur,{px,py,mag,d,sx,sy})` | büyüteç; içi nesnenin büyütülmüş kopyası | tarama px başına ≤ ~1.7 ekran px; kamera dururken |
| `ribbon(t,dur,[{pos,y,label,t,hot}])` | zaman şeridi | 1950 → 1962 → 1980 gibi |
| `header(t,text,right)` | üst plaka (y 232) | sol metin ≤ ~28 karakter, sağ etiket kısa |
| `clipVideo(c,{scale})`, `overlayVideo(src,t,d)` | kaynak klip (tam/kart), ident | ident süresi `hideCaptions()` ile boş |

Altyazı satırlardan otomatik: okuma süresi (0.5 sn + 0.3 sn/kelime) dolana kadar kelime eklenir, en çok 36 karakter,
iki satır; BÜYÜK harf vurgular küçültülür, `proper` listesi (özel adlar) baş harfi büyük kalır.

## 2b. Müzik ve boş anlar
- `export function music(F)` (film.mjs) → `{src, from, lufs:-30, ducks:[[t0,t1,dB]], tail:[t,dB]}`; build.mjs zarfı ffmpeg ile
  `assets/media/music_bed.wav`'a yazar (0.7 sn rampa), tek `<audio>`. Kaynak klip ve ağır an −14/−16 dB, outro +7 dB.
- Ses yavaşsa beat'ler uzar: klip dışı > 3 sn hareketsizlikte build `#stage`'e yavaş itme (1 → 1.045) ekler.

## 2c. Tekrar yok
Ekranda aynı şey iki yerde yazmaz. `big()` yalnız altyazıda **olmayan** bilgi için (ya da finalde, altyazı gizliyken);
VO'nun söylediği kelimeyi büyütme. Alıntı kartı / vurgulu belge satırı ekrandayken o satırın altyazısı `hideCaptions()` ile susar.
Belgedeki fosfor + aynı metnin kartı + altyazı = üçlü tekrar → yalnız belgedeki fosfor kalır.
Render öncesi 2 sn'de bir kare tara (`fps=1/2` contact sheet) ve tekrar/çakışma ara.

## 2d. Tema ve izletme
- Bölüme özel tema: film.mjs `export const css` → taban stilin ardından eklenir (ör. ağıt: koyu sıcak masa `--table:#211C17`, güçlü vinyet).
- Lamba: `#stage` filter brightness tween'i (açılış 0.4→1, kapanış →0.06). Yıl sayacı = `header(t, yer, YIL)` sağ etiketi.
- Açık döngü nesnesi (zarf) kancada masaya düşer, payoff'ta `lift` + aynı yere yeni nesne (mektup) → kapanış döngüsü.
- Arşiv sesi (ör. konuşma kaydı) = seq'te `clip` bloğu: ffmpeg ile foto + ses → mp4 (bulanık arka plan, hafif zoom).

## 2e. QA dersleri (kare kare inceleme)
- Masa nesneleri seyrek: komşu belgeler odaktaki karenin kenarına girmesin (sütun x≈420 / 1820, satır aralığı ≥ 1000 dünya px); güçlü vinyet.
- HTML kart yüksekliği içeriğe göre (alt yarısı boş kağıt kalmasın). Uzun alıntı yerine kısa alıntı + `tag()` künyesi.
- Kaynak = küçük künye etiketi `F.tag(t,dur,text)` (sol alt, okuma tabanı otomatik); kağıt kart yalnız gerçek alıntı için.
- Coğrafi yolculuk = harita nesnesi (html: `<img>` + SVG `path pathLength=1` + `strokeDashoffset` tween, etiket `paint-order:stroke`); kamera harita kenarını aşmasın (dx ile kaydır).
- Bölüm değişince önceki fotoğrafları `lift` et; aynı nesneye geri dönüşte (harita) eski polaroidler görünmesin.
- Altyazı bölme: bağlaçla biten parça yok, tek kelime kalmaz (motor kuralı).
- Masa yüksekliği tema CSS'inde (`#table{height:40000px}`); dünya 16000 px'i aşınca alt kısım siyah kalıyordu.

## 3. Yerleşim (1080×1920)
- Başlık plakası y 232–284; içerik `SAFE_TOP = 300` altında. Üst bölge (kart / dev kelime) 300–700, belge ortada,
  alt dev kelime ~1150–1190, altyazı 1350–1510 (güvenli alt 420). Aynı anda üst bölgede tek öğe.
- Belgenin üstünü örten kart → belge altına (`y ≈ 1010`) al.

## 4. Belge koordinatı ölçme
- PDF metin katmanı varsa: `page.search_for("aranan kelime")` → 72 dpi kutu × (dpi/72).
- Tarama (metin katmanı yok): bölgede `gray < 110` mürekkep maskesi, satır bandı = satır toplamı > eşik; sütunlar 40 px+ boşlukla
  ayrılır. Gözle kırpıp okumak 60–120 px kaydırır → hep ölçerek yaz.

## 5. Öğrenilen tuzaklar (motor kuralına çevrildi)
| Tuzak | Çözüm |
|---|---|
| Aynı hedefe birden çok `fromTo` → geri sarmada dinlenme hali bozulur (lint 42 uyarı) | `baseline()` en erkenden sonrakilere `immediateRender:false` ekler |
| Opaklığı 0 ama DOM'da duran öğeler layout denetimini boğdu (250 bulgu) | tüm ekran öğeleri `.clip` pencere içinde (`win()`), `#ui` kapsayıcı z 60 |
| Kaynak video (z 50) başlığı örttü | `#ui` z 60 > klip, < ident 90 / outro 95 |
| SFX `data-duration` yok → sona kadar uzar, aynı izde çakışma (2211 uyarı) | dosya süresi ffprobe ile; çakışan SFX ayrı ize (30+k) |
| `paper.wav` sessiz (−52 dB): ffmpeg `bandpass` `w` varsayılanı Q | `make-sfx.ps1`: `t=h` (Hz) |
| GSAP'ın döndürdüğü öğede CSS `transform` | `translate`/`rotate` bireysel CSS özellikleri |
| Dev kelimenin alt etiketi aynı satıra kaydı, kanvastan taştı | `.bsub{display:table;margin:auto}` + otomatik boyut (0.86 em/karakter) |
| Koyu kartta mürekkep renkli vurgu, kalem gelmeden okunmuyor | vurgu rengi açıktan mürekkebe birlikte tween |
| HTML nesnede `iw` yok → damga konumu NaN | html nesnede `iw = w, ih = h` |
| Geniş kart (w 1000) yükseklik oranıyla kenardan kesildi | `fit()` genişlik sınırı |
| Kullanıcı kaydında satır eksik (ilk 3 satır okunmamış) → `vo_lines.py` 1. satırda durur | eksik satırları ayrı dosya iste; arada yer tutucu + kullanıcı sesi birleştirilir (`media/vo_mix_v###`), loudnorm ikisine ayrı |
| Whisper kesmeli ek (`Paris'ti`) ↔ metin `PARİSTİ` | satıra `\| ti` bitiş ipucu |
| Başlık 2 satıra kırıldı, dev kelimeyle çakıştı | kısa başlık + `SAFE_TOP` |
