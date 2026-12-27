---
name: em-kanal-kur
description: Şablonu indiren kişinin kendi kanalını kurması — ortam kontrolü, kanal adı/konu/kitle/ton/renk/ses kararlarını sorma, brand/brand.json ve brand/channel.md'yi doldurma, logo/ident/outro üretme, ilk konu havuzu ve ilk bölüm. "Kanalımı kur", "kanal oluştur", "ilk kurulum", "markayı değiştir", "ikinci kanal" denildiğinde ve brand.json'da kanal adı hâlâ "KANAL ADI" ise herhangi bir video işinden önce kullan.
---

# Kanal kurulumu

Amaç: şablonu bu kişinin kanalına dönüştürmek. Kanala özel **her** karar iki dosyada durur:
`brand/brand.json` (ad, renk, font, hareket) ve `brand/channel.md` (kitle, ton, üretim kararları). Skill dosyalarına kanal
bilgisi yazma; şablon güncellenince üzerine yazılır.

## 0. Ortam kontrolü (salt okunur)
Şunları denetle ve tek tabloda "var / yok / gerekli mi" olarak göster:
`git`, `node` (≥ 22 kod yolu, ≥ 20 diğerleri), `py -3`, `ffmpeg`, Chrome/Edge, After Effects + Premiere (yalnız AE yolu),
`.mcp.json`, `tools/whisper/.venv`, `assets/fonts/`, `.env`. Eksikler için `README.md > Kurulum` adımını söyle;
büyük indirmeleri (Whisper modeli ~1.6 GB, fontlar) kullanıcı onayıyla çalıştır.
**After Effects yoksa** kod yolu (`em-code-video`) tek başına yeter; bunu söyle, kurulumu durdurma.

## 1. Sor (AskUserQuestion, en fazla 2 tur × 4 soru)
Kullanıcı bir bilgiyi zaten verdiyse sorma. Ad ve handle gibi serbest metinleri düz mesajla iste.
1. Tur: kanal adı + handle + dil · konu alanı ve hedef kitle · ana format (Reels/Shorts, YouTube uzun, ikisi) · üretim yolu (AE+Premiere, kod, ikisi)
2. Tur: ton · vurgu rengi (3 öneri + kendi rengi) · seslendirme (kendi sesi, ElevenLabs) · ident/outro istiyor mu

Kontrast: vurgu rengi `color.bg` (#0B0B0F) üstünde ≥ 4.5:1 olmalı; değilse aynı tonun açığını öner. Kağıt stilinde vurgu
fosforlu kalem gibi kullanılır, bu yüzden açık/doygun tonlar daha iyi durur.

## 2. Yaz
- `brand/brand.json > channel`: `name`, `handle`, `wordmark {word, tail}`, `language`, `tagline`, `niche`; `color.accent` (ve gerekirse `accent2`).
  Başka anahtarı silme, script'ler okuyor.
- `brand/channel.md`: tüm başlıklar. Bilinmeyen alan `…` kalır; uydurma.
- Sonucu özetle, onay al.

## 3. Logo, ident, outro
- **Özgün logo:** `logo-design` skill'i kuruluysa onu kullan (kurulum: `scripts/setup/install-skills.ps1`).
- **Hızlı wordmark (AE):** `run-ae-script.ps1 -Script scripts/ae/channel_logo.jsx` → `brand/logo/*.png`.
- **Ident + outro (AE):** `brand/logo/README.md` tablosundaki üç komut + `ident_sfx.wav`. Rapor `tools/cache/channel_*_report.txt`;
  önizleme karelerine bak, kullanıcıya göster.
- `templates/premiere/reels_short.json > assets` en son `_v###` dosyalarını göstersin.
- Kullanıcı ident/outro istemediyse bu adımı atla ve `channel.md`'de "kapalı" yaz; ilgili skill'ler o zaman eklemez.

## 4. İlk konu havuzu
`em-research` ile kanalın konusuna uygun 8–10 fikir → `ideas/havuz.md` (kart şablonu `ideas/README.md`). Her kartın durumu
✅/⚠️/🔍 olmalı; kaynaksız iddia ✅ olamaz.

## 5. İlk deneme bölümü
`new-episode.ps1 -Slug deneme` → havuzdan bir konu, 20–30 sn. AE yolunda `templates/episode/beats.example.json`,
kod yolunda `templates/code-video/` örneğinden başla. Önce yer tutucu sesle göster; kullanıcı beğenince gerçek kayıt.

## 6. Depo
- Kullanıcı kendi deposunda çalışsın (GitHub'da "Use this template"). Kanal içeriği özelse depo **private** olmalı.
- `.gitignore` bölümleri, fikir havuzunu ve logoları dışlar. Private depoda sürümlemek isterse "kanal içeriği" bloğunu kaldır;
  public depoda kaldırma.
- `.env` ve `.mcp.json` hiçbir zaman commit'lenmez.

## İkinci kanal
Aynı klasöre ikinci marka ekleme; şablondan yeni klasör aç. Marka dosyaları ve hafıza karışmaz.
