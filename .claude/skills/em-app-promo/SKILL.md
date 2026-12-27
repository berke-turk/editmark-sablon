---
name: em-app-promo
description: Mobil/web uygulama tanıtım (app promo, launch, reklam) videoları — After Effects'te modern glass / Liquid Glass UI, kinetik tipografi, telefon mockup'ı, UI animasyonu; ElevenLabs seslendirme + SFX + müzik Premiere'de, final render Premiere'den. Tema + font + hareket + ses kataloğu, beat şablonları ve otomatik yerleşim QA'sı. "Uygulama tanıtımı", "app promo", "reklam videosu", "launch video", "glass efekt" denildiğinde kullan.
---

# App tanıtım videoları (AE → Premiere)

Kanal brand.json'u **kullanılmaz** — her uygulamanın kendi markası vardır. Kanal kuralları (sürümleme, plan önce,
MCP salt-okunur doğrulama, lisanslı asset) aynen geçerli. **Önce `references/layout-rules.md`'yi oku** — her markada
baştan uygulanacak yerleşim kuralları ve token tasarruflu kontrol akışı orada.

## Akış
1. **Brief:** `templates/app-promo/brief.md` → `projects/<tarih>_<app>-promo/`. Marka kaynak kodu/web projesi varsa
   önce oradan topla (renk teması, font, logo SVG, store görselleri, özellik metinleri, şeffaf mockup'lar).
   Kullanıcının elle yaptığı AE projesi varsa yolunu iste, `scripts/ae/dump_project.jsx` ile oku.
2. **Marka token'ları:** `templates/app-promo/promo.json` → `brand`. Font eşleme: `references/typography.md`
   (**₺ / Türkçe glif kontrolü zorunlu**). Logo animasyonu: `references/logo-reveal.md` (`brand.logoShapes`).
3. **Tema:** `templates/app-promo/themes.json`'dan **bir** tema (`references/themes.md`).
4. **Beat planı + VO metni:** `references/structure.md` → `edit-plan.md` + `vo_plan.json` (cümle başına `at`, `maxDur`).
   Kullanıcıya göster, onay al.
5. **AE (yalnız görüntü):** fontlar OK mi → generator → **raporu oku, QA 0 sorun olana kadar promo.json düzelt**
   → render (aerender). Önce tek oran (kullanıcının seçtiği, varsayılan 9:16); diğeri onaydan sonra.
6. **Seslendirme:** `scripts/tools/elevenlabs_tts.py vo_plan.json media/vo.wav --whole --model eleven_v3 --speed 1.08`
   (**--whole**: tüm anlatım tek seferde okunur, cümleler karakter zamanlarıyla kesilip sahnelere yerleşir — ayrı ayrı
   üretmek ton/tempo kopukluğu yapar) (anahtar
   `.env > ELEVENLABS_API_KEY`; ücretsiz planda: 24 kHz, Library sesleri API'de kapalı → hazır ses ya da sitede üret).
   Model: **`--model eleven_v3`** (Türkçe'de en doğal; ücretsiz planda çalışır, previous_text desteklemez — script atlar).
   Hazır sesler İngilizce kökenli; yerli Türkçe ses = Library (API'de ücretli) ya da sitede üretim.
   Sahneye sığmayan cümle için uyarı verir → metni kısalt (reklam cümlesi ≤ 7 kelime).
   **Marka adı/kısaltma telaffuzu:** `vo_plan.json > pron` sözlüğü (ör. `"ABC App": "A Be Ce Ep"`); ekran metni değişmez.
   Kontrol: `transcribe.ps1` ile VO'yu yazıya çevir, marka adının doğru duyulduğunu gör (dinlemeden doğrulama).
   VO'yu Premiere'e koymadan önce `loudnorm=I=-16:TP=-1.5` ile normalize et.
   **Dışarıda üretilen tek parça VO** (sitede/kullanıcı kaydı): `transcribe.ps1` → `scripts/tools/vo_place.py <ses> <words.json>
   vo_plan.json <çıktı.wav>` — cümleleri sessiz aralardan kesip sahnelere koyar, hızı değiştirmez, sığmayanı uyarır.
   Gelen dosyayı doğrula (süre/akış/MD5): yanlış dosya (ör. müzik) konabiliyor.
7. **Premiere (ses + final render):** `em-premiere-bridge` → sequence (format preset) → V1: AE render; A1: VO;
   A2: müzik (VO altında ducking); A3+: `cache/sfx_cues_<base>.json`'daki SFX'ler kendi zamanlarında/seviyelerinde →
   miks (`em-vfx-sfx`) → export (Premiere). AE'de ses miksleme.
   **Müzik:** Suno prompt'u `references/sfx.md > Müzik`; MP3'te kapak görseli (mjpeg) varsa önce `-map 0:a` ile WAV'a
   çevir (yoksa Premiere video sanar). Enerji eğrisine bak (ebur128): temiz bitiş yoksa 0–30 kullan, sonu kararmayla fade.
   Seviye: taban −18 dB (VO'nun ~15 LU altı), cümle araları ≥1 sn ise −13 dB'e aç, son 2.5 sn → −60. Doğrula: momentary
   LUFS konuşma vs boşluk + Whisper (VO müzik altında anlaşılıyor mu).
8. Öğrenilen her yeni teknik/hata → ilgili `references/` dosyası (kural olarak, tek seferlik yama değil).

## Tema seçimi (özet)
| Ürün tonu | Tema | Neden |
|---|---|---|
| Fintech / banka / güven | `liquid-light` veya `midnight-glass` | Apple Liquid Glass dili = premium + güven; ₺ rakamları net |
| AI / SaaS / geliştirici | `midnight-glass` veya `aurora-mesh` | Koyu mod teknik kitlede "güvenlik/ileri teknoloji" algısı |
| Tüketici / yaşam / sağlık | `soft-clay` | Yumuşak, sıcak, erişilebilir |
| Genç kitle / sosyal / oyun | `neo-brutal-pop` | Yüksek kontrast, sticker tipografi, hızlı ritim |
| Lüks / editoryal | `editorial-mono` | Sessiz sans + tek serif vurgu, az hareket |

## Değişmez kurallar (araştırmadan)
- **İlk 1.5 sn hook:** problem cümlesi *veya* en etkileyici UI anı; logo kısa reveal (≤ 2.5 sn) ve sonda.
- **Glass yalnızca yüzen katmanda;** açık içerik üstünde koyu tint; ekranda aynı anda ≤ 2 glass grubu.
- **Glass'ın arkasında hareket eden, renkli bir şey olmalı** (blob, UI); düz zeminde glass görünmez.
- **Hiç lineer keyframe yok.** Girişler ease-out, çıkışlar kısa. Stagger ≈ 3 kare. Motion blur 180°.
- **Her 1.5–3 sn'de bir değişim**, aynı anda tek odak. SFX anlamlı etkileşime, her harekete değil.
- **Kapanış:** logo + slogan + CTA (store + URL), ≥ 2 sn sabit.
- Marka logosu/rengi kullanıcının verdiği asset'ten; gerçek bir markanın görselini uydurma.

## Süreler & format
| Kullanım | Süre | Format |
|---|---|---|
| Sosyal reklam / Reels / Shorts | 15–20 sn | 1080×1920, 30 fps |
| Store önizleme / launch | 30 sn | 1080×1920 (önce) + 1920×1080 |
| Ürün tanıtım (özellik turu) | 45–60 sn | 1920×1080, 30 fps |
UI içeren her şey **30 fps**. Güvenli alan: `em-formats` + layout-rules #9.

## Generator & araçlar
```
& scripts/tools/run-ae-script.ps1 -Script scripts/ae/app_promo.jsx -ConfigFile <cfg.json>
# cfg: {"project":"<repo>/projects/<klasör>","format":"V1080"|"L1080","version":N}
#  → ae/<slug>_<format>_v###.aep (üzerine yazmaz) · cache/build_report.txt (QA) · cache/sfx_cues_*.json
& "C:\Program Files\Adobe\Adobe After Effects 2026\Support Files\aerender.exe" -project <aep> -rqindex 1   # ~7 dk / 30 sn
```
- Beat tipleri: hook_text, logo_reveal (logoShapes ya da yedek glass küre), feature (ui: tap, card, checklist,
  pill, notify), montage (2D yelpaze + pill akışı), cta (ölçülü yığın). Yerleşim: `promo.json > layout`, ui `pos.v/.l`.
- `dump_project.jsx` (aep → metin döküm, salt okunur) · `extract_layer.jsx` (aep katmanı → asset aep).
- Tuzaklar: `references/glass-ae.md > F`.
