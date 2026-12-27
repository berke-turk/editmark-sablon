# Kısa video hattı (Reels / Shorts / TikTok) — uçtan uca

Çekimsiz (arşiv + harita + grafik) bölüm için yazıldı. Saha çekimli bölümde 4–6 aynı, görüntü V1'e kesitlerden gelir.
Kanala özel kararlar (`brand/channel.md`) bu dosyadaki varsayılanların önüne geçer.

## Akış
0. **Stil seçimi:** stil menüsünü sor (`style-menu.md`) → `edit-plan.md > Stil`. Adım 5 seçilen stilin skill'ine göre yapılır.
1. **Konu + doğrulama:** `ideas/havuz.md` kartı → `em-research`. Her olgu ✅/⚠️. Görseller: kamu malı / CC (Commons, LoC, Openverse,
   kurum arşivleri); kanal para kazanıyorsa NC lisans **yok**. Kaynak + lisans `media/SOURCES.md`; atıf `caption.md`'ye.
   Telifli metin (gazete köşe yazısı vb.) görsel olarak kullanılmaz.
2. **Metin:** cümle = beat; **ilk cümle ≤ 2–3 sn (≈ 5–7 kelime)**, merak boşluğu açar, bağlam 2. cümlede. `narration.md`
   kurallarını ve kontrol listesini uygula. Dosya: `vo_lines.txt` (satır = beat).
   ElevenLabs kullanılacaksa `vo_elevenlabs.md`: **aynı** `[excited]` etiketi başta ve her bölüm dönüşünde (3–4 satırda bir)
   tekrar (tek etiketle ton 4–5 cümle sonra düzleşir); farklı duygu etiketi yok; dönüm cümlelerinde ünlem, uzun kelimede BÜYÜK
   harf vurgu; v3 Stability Creative/Natural (Robust etiketi dinlemez); sayılar yazıyla.
3. **Ses:** kullanıcı kaydeder/üretir → `media/` (orijinal ada dokunma, `vo_user_v###.mp3` kopyası). Ses gelmeden zamanlama için
   yer tutucu: `tts.py --speed 0.7` (lokal Piper).
4. **Zamanlama:** `transcribe.ps1` (bölüm `subs/fixes.txt` ile) → `python scripts/tools/vo_lines.py vo_lines.txt
   subs/vo_user_v###.words.json media/vo.timeline.json` → `subs/vo.words.json`, `subs/vo.short.srt` kopyala;
   `media/vo.wav` = ses (48k mono).
5. **Görsel (AE yolu):** `beats.json` (örnek `templates/episode/beats.example.json`) → `run-ae-script.ps1 scripts/ae/paper_explainer.jsx
   {"episode","format":"V1080","version"}` → `aerender.exe -project ae/<slug>_V1080_v###.aep`. Beat tipleri ve sahne seçimi:
   `em-design-2026/references/paper-beats.md`. Harita: `maps.md`; haritada kesik portre `cutout.py`.
   Yeni stil/bileşen denemesi önce `storyboard/storyboard.html` (9:16 kareler) → kullanıcı onayı → generator.
   **Kod yolu:** 5–6 yerine `em-code-video` — `hf/film.mjs` → `scripts/hf/build.mjs` → HyperFrames render (VO, SFX, ident, outro
   içinde); ses gelince yalnız build + render tekrarlanır.
6. **Premiere** (`templates/premiere/reels_short.md`): V1 render'ın `-an` kopyası + outro, V2 identslot overlay, A1 VO (−16 LUFS),
   A2 render'ın sesi (SFX yatağı), A3 marka SFX, A4 müzik. Güncellemede `replace_clip` + `move_clip`.
7. **Teslim:** Premiere `exportAsMediaDirect` (kullanıcı onayıyla; köprü 30 sn'de zaman aşımı verir, export sürer → dosya boyutu
   sabitlenene kadar bekle) → `deliver.ps1 -Target reels` (≈ 25–30 MB/dk, −14 LUFS, ≤ −1.5 dBTP). Aynı dosya Reels, Shorts, TikTok.
8. **Kapak:** `python scripts/tools/reels_cover.py <bölüm>/thumbs/cover.json` → `thumbs/cover_v###.jpg` + `_grid34.jpg`
   (profil ızgarası 3:4 kırpım kontrolü, y 240–1680). Tarif: `em-design-2026/references/cover.md`.
9. **Açıklama:** `caption.md` — ilk satır merak, kaynak/atıflar, harita atfı, etiketler (Instagram en fazla **5** etiket kabul eder).

## Kanal kararları (varsayılanlar — `brand/channel.md` ile değişir)
- Final seslendirme kullanıcının seçtiği ses, Premiere'de; TTS yalnız zamanlama yer tutucusu.
- Marka anı = kısa fosforlu kalem ident'i, orta-alt, altyazının yerinde (ident süresince altyazı yer açar). Tam ekran hali = **sabit outro**
  (`brand/logo/outro_V1080_v###.mov`). İkisi de `em-kanal-kur` ile üretilir; kapalıysa V2 ve outro adımları atlanır.
- Kapanış = sabit outro; video içi CTA kartı ve "abone ol" cümlesi yok, yorum sorusu `caption.md`'ye.
- Yazı/altyazıda sürekli sallantı yok; fotoğraf yalnız girişte 0.5 sn titrer.
- Harita kareyi tam doldurur; ekranda OSM atıf yazısı yoksa (`"mapCredit": "description"`) atıf + openstreetmap.org/copyright
  linki `caption.md`'de **zorunlu**.
- Aynı fotoğraf bir videoda bir kez kullanılır.
- AE render'ı ara master'dır (paylaşılmaz); paylaşılan = reels teslim dosyası.

## Bilinen tuzaklar
| Tuzak | Çözüm / yer |
|---|---|
| AE açılışta HKCU fontlarını görmez → serif'e düşer, hizalar bozulur | `fonts.ps1 -AllUsers`; her generator `emRequireFonts` |
| Ayar katmanındaki Linear Wipe alttakileri silmez | efekti her katmana ver (`em-ae-bridge`) |
| `setParentWithJump` değer değiştirmez → çocuk kayar | konumu önce ebeveyn uzayına çevir (`em-ae-bridge`) |
| Premiere'in kullandığı .mov'un üstüne AE render → modal hata, AE kilitlenir | her render yeni `_v###` |
| AE "Crash Repair" / takılı ikinci AfterFX süreci → script'ler işlenmez | Continue; penceresiz süreç kendi başlattığımızsa kapat |
| Premiere silinen ara render'lar için "Link Media" sorar | sekansta yoksa **Offline All** |
| Whisper sessizlikte "İzlediğiniz için teşekkür…" uydurur | `transcribe.py` filtreler |
| Çok kelimeli düzeltme kısa altyazıda bölününce kaçar | düzeltmeler kelime dizisinde, uzun kalıp önce (`transcribe.py`) |
| Kesilen cümleden sonraki altyazı sona sızar | `endAfter` sınırı = o cümlenin sonu |
| Hızlı okumada iki altyazı parçası üst üste | parça bitişi ≤ sonraki parçanın başı |
| Trim Paths 100+ parçayı aynı anda kırpar (noktalar) | harita kıyısı Linear Wipe ile açılır |
| Haritada kamerayı karede oynatmak titrer | sabit plaka + AE 2D zoom (`map_plates.mjs`) |
| Plaka kenarı kadraja girer | konum `clamp` |
| Büyük ident'i ffmpeg ile küçültmek bulanık | AE'de son boyutunda render (`slot`) |
| Tek geçiş loudnorm tepeyi aşar | `deliver.ps1` alimiter 0.72 |
| Yapay zekâ müziği `[Break]` etiketine uymaz, baştan sona aynı yükseklik | 2 sn RMS ile kontrol et; sessizliği Premiere'de müzik keyframe'iyle yap (taban −15 dB, kırılma anında −32 dB, ~0.7 sn rampalar) |
| AE'de efekt/shape kardeşi eklemek önceki referansı geçersiz kılar ("Object is invalid") | önce hepsini ekle, sonra adla/sıra no ile al |
| Aynı `from`'lu iki relief_map beat'i aynı katman adını alır → ifadeler yanlış kamerayı bulur | beat id'si benzersiz (`RM_N`, `paper_explainer.jsx`) |
| AE `-r` kanalı tek seferlik tanı script'ini çalıştırmayabilir | tanı için çıktıya bak (qa kareleri) |
| Overpass zaman aşımı | aynalar: overpass-api.de / kumi.systems / private.coffee |
