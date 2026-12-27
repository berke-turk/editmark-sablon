---
name: em-cinematic-edit
description: Ham kesitlerden sinematik kurgu planı ve Premiere'de uygulaması — hook, ritim, J/L cut, match cut, b-roll katmanı, hız rampası, renk/look. Kullanıcı "kurguyu yap", "sinematik edit", "kesitleri birleştir" dediğinde kullan.
---

# Sinematik kurgu

## Yapı (uzun video)
1. **Hook 0–3 sn:** en güçlü görüntü/cümle önce. Sonra başlık kartı (≤1.5 sn).
2. **Kurulum → gelişim → payoff:** her 20–40 sn'de bir "pattern interrupt" (açı değişimi, b-roll, motion, SFX vuruşu).
3. **Kapanış:** payoff + CTA, son 5 sn temiz (end screen alanı).

Short: hook ilk 1 sn, toplam 20–45 sn, ilk 2 sn'de metin overlay, döngüye uygun son kare.

## Kesme dili
| Teknik | Ne zaman |
|---|---|
| Hard cut on action | Hareket ortasında — en görünmez kesme |
| J-cut (ses önce) | Yeni sahneye geçerken merak; 6–12 kare önden |
| L-cut (ses sonra) | Duygu/cümleyi taşırken |
| Match cut (şekil/hareket) | Mekan/zaman sıçraması |
| Jump cut | Anlatım videosunda nefes/duraklama temizliği |
| Speed ramp | Aksiyon vuruşunda 100%→20%→100%, optik akış ile |
| Smash cut | Ton değişimi, komedi |

## Ritim
- Anlatım: kesitler 2–6 sn; sinematik b-roll: 1–3 sn, müzik vuruşuna (beat grid) hizala.
- Müzik BPM → 1 vuruş = 60/BPM sn. Kesmeleri vuruşa veya yarım vuruşa koy.
- Sessizlik/nefes boşlukları: >0.35 sn olanları kırp (anlatımda).

## Görüntü
- 24 fps sinematik: 180° shutter varsayılır; yavaş çekim kesitleri 50/60 fps → 24 timeline'da interpret.
- Look: önce normalize (Lumetri Basic / LUT girişi), sonra creative look; tutarlılık için Adjustment Layer.
- Letterbox 2.39:1 sadece sinematik sekanslarda, anlatımda değil.
- Hafif zoom (100→104% 4 sn) statik konuşma çekimine canlılık katar.

## Uygulama (Premiere MCP)
1. `edit-plan.md` beat tablosunu oku.
2. `em-premiere-bridge` ile: sequence oluştur → klipleri in/out TC ile sırayla ekle → J/L için audio offset → adjustment layer → marker'lar (her beat).
3. Sonucu oku (sequence içeriği), plan ile karşılaştır, sapma varsa raporla.
