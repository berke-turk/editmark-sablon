# App promo ses tasarımı

İlke (Motion The Agency 2026, cinevva): SFX = animasyonun noktalaması. Her harekete ses koyma; **etkileşime** koy.
UI sesleri **≤ 200 ms**, birbiriyle aynı "aileden" (tek paket) — karışık paketler ucuz duyulur.

## Harita
| An | SFX | Zamanlama | Seviye (peak) |
|---|---|---|---|
| Glass kart açılır | soft whoosh + cam "tink" (çok kısık) | whoosh görüntüden 2 kare önce | −14 / −22 dB |
| Buton tık / tap | ui click (kuru, kısa) | temas karesinde | −16 dB |
| Bildirim | notification ding (2 nota, yukarı) | pill durduğu kare | −14 dB |
| Başarı / ✓ | success chime | ✓ çizimi bittiği kare | −12 dB |
| Yazma | keyboard tick (her 2–3 karakterde bir, rastgele pitch ±2 st) | — | −24 dB |
| Kart kaydırma | swipe / short whoosh | hareket başı | −18 dB |
| Sahne geçişi | whoosh (orta) | geçişten 1–2 kare önce başlar | −12 dB |
| Logo reveal | riser (1–2 sn) → hit / sub drop | hit = logo tam karesi | −8 dB |
| Sayaç | tick döngüsü | her rakam değişiminde değil, 3'te 1 | −26 dB |
| Arka plan | müzik: upbeat elektronik/perküsif, VO yoksa −14 LUFS'a yakın | — | — |

Miks: VO varsa müzik VO altında −20…−24 dB (ducking). SFX toplamı müzikle yarışmasın; aynı karede ≤ 2 SFX.
Varyasyon: aynı tık tekrarlanıyorsa 2–3 farklı dosya + pitch ±1–2 semitone.

## Kaynaklar (lisans notuyla)
| Kaynak | Lisans | Ne için |
|---|---|---|
| **Kenney – Interface Sounds** (kenney.nl/assets/interface-sounds) | CC0 | Tutarlı UI tık/onay/hata seti — varsayılan |
| **Mixkit** SFX (mixkit.co/free-sound-effects/whoosh) | Mixkit SFX License (ticari serbest, atıf yok; dosya olarak yeniden dağıtılamaz) | whoosh, pop, transition |
| **Freesound** | Dosya bazlı: CC0 / CC-BY / CC-BY-SA | Sadece CC0 veya CC-BY (atıf `LICENSES.md`); BY-SA alma |
| **Sonniss GDC bundle** (yıllık ücretsiz) | Royalty-free, ticari | Kaliteli whoosh/hit/riser |
| Yerel sentetik (`scripts/tools/make-sfx.ps1`) | Kendi üretim | tick/pop/swoosh — gerçek set gelene kadar |
| Epidemic / Artlist / Soundly | Ücretli abonelik | Kullanıcının hesabı varsa |
Klasör: `assets/sfx/{ui,whoosh,hit,riser,notification}/kategori_tanım_##.wav`; her indirmeyi `assets/LICENSES.md`'ye satır olarak ekle.
İndirme = kullanıcı onayı gerekir (dosya adı, kaynak, boyut söyle).

## Müzik (Suno) — örnek prompt (arka plan, akışı taşır)
Style: `minimal corporate tech, soft electronic, warm analog synth pads, gentle plucked arpeggio, light airy percussion,
subtle pulse, clean modern, optimistic but calm, background underscore for voiceover, no vocals, no drops, no heavy bass,
118 BPM, steady, sparse, wide stereo` · Lyrics: `[Instrumental] [Intro: soft pads only] [Verse: …] [Build: gentle lift]
[Outro: warm resolve, clean ending]` · 40–60 sn üret, 30 sn'ye kes. 118 BPM ≈ 0.5 sn vuruş → saniye başı kesmeler oturur.
