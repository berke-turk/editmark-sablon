# App promo — yapı ve beat şablonları

Kaynak: çok izlenen 7 app/SaaS launch videosunun sahne dökümü.

## Gözlenen ortak iskelet (7/7 videoda)
1. **Problem / soru (0–15%)** — açık zeminde büyük metin veya baloncuklar ("bilgi yağmuru", "bankacılık hep aynıydı").
   Sıklıkla SFX: pop / tık.
2. **"Meet X" anı (10–20%)** — logo ya da isim kısa, hemen ürün ekranına geçiş.
3. **Özellik turu (50–60%)** — her özellik = 1 başlık + 1 UI anı (imleç tıklar, kart kayar, bildirim düşer,
   tema açık↔koyu değişir). Tipik özellik başına 4–8 sn.
4. **Kanıt / sonuç** — dashboard, sayı, "görev tamamlandı" bildirim yağmuru, kullanıcı kolajı.
5. **Kapanış (10–15%)** — slogan + logo + CTA (store sayfası, URL butonu, "ücretsiz dene"). Müzik söner / siyaha.
Müzik: tüm örneklerde **upbeat, ritmik elektronik/perküsif**, VO'lu olanlarda VO önde.
Arka plan: SaaS'ta açık (beyaz/açık mavi) baskın; Apple dahil premium örneklerde siyah zemin + ikon/metin.

## 15 sn (Reels/Shorts reklam, 9:16) — ≈ 450 kare @30
| Beat | Zaman | İçerik | SFX |
|---|---|---|---|
| Hook | 0–1.5 | Tek cümle problem *veya* en çarpıcı UI anı (glass kart açılışı) | whoosh-in / pop |
| Ürün | 1.5–4 | Telefon mockup push-in, uygulama açılır | soft riser → tık |
| Özellik ×2 | 4–11 | Her biri: 2–4 kelimelik başlık + UI olayı | ui tık, bildirim |
| Kapanış | 11–15 | Logo + slogan + CTA rozet | hit + müzik çıkışı |

## 30 sn (store önizleme / launch) — ≈ 900 kare
| Beat | Zaman | İçerik |
|---|---|---|
| Hook | 0–2 | Problem metni, kinetik (kelime kelime) |
| Reveal | 2–5 | Logo morph → ürün ekranı (glass panel maskeyle açılır) |
| Özellik 1–3 | 5–23 | 3 × 6 sn: başlık kartı (1.5 sn) + UI demo (4.5 sn) |
| Kanıt | 23–26 | Sayı sayacı / bildirim yağmuru / açık↔koyu tema geçişi |
| CTA | 26–30 | Slogan + logo + "App Store / Google Play" |

## 45–60 sn (özellik turu, 16:9)
30 sn şablonu + özellik sayısı 4–5'e çıkar, aralara **bölüm başlığı** (büyük tipografi tek kelime) koy,
bir yerde **ürün olmayan nefes anı** (yalnız tipografi + gradient, 2 sn).

## VO metni kontrol listesi (sese gitmeden önce her cümle)
1. **Doğal Türkçe söz dizimi:** İngilizce kalıp çevirisi yok. ✗ "Tanışın: X." → ✓ "X ile tanışın." ✗ "Tek tıkla PDF." → ✓ "… tek tıkla imzaya hazır."
2. **Ekranı tamamlar, tekrar etmez:** ekranda "Fotoğrafını Çekin. Yapay Zeka Analiz Etsin." → VO "Fişi çekin, gideriniz kendiliğinden kategorilensin."
3. **Her cümle bir fayda/eylem**; kısaltma yığını yok (✗ "CRM, ERP, B2B: uçtan uca." → ✓ "Tüm müşterileriniz, tek uygulamada.").
4. **≤ 7–8 kelime**, sahnenin `maxDur`'una sığar (`elevenlabs_tts.py` uyarısı 0 olmalı).
5. **Marka adı doğal bir cümlede ve kapanışta eylem** ("Hemen indirin.").
6. Marka/kısaltma okunuşu `pron` sözlüğünde; son kontrol `transcribe.ps1` ile yazıya çevirip okumak.

## VO / metin
- VO varsa ekran metni VO'yu **tekrar etmez**, anahtar kelimeyi gösterir (≤ 4 kelime).
- VO yoksa metin taşıyıcıdır: okunma süresi ≥ kelime × 0.3 sn + 0.5 sn.
- Türkçe metinde sondan eklemeli uzun kelimeler: satır başına ≤ 18 karakter (9:16), ≤ 28 (16:9).

## Kontrol listesi (render öncesi)
- [ ] İlk karede hareket var (statik logo değil)  - [ ] Sessizde de anlaşılıyor (metin taşıyor)
- [ ] Her beat'te tek odak  - [ ] CTA ≥ 2 sn  - [ ] Güvenli alan  - [ ] Marka rengi alanın ≤ %10–15'i vurgu
