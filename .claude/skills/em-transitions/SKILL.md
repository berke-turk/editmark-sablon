---
name: em-transitions
description: Kesitler arası geçişler — görünmez kesmeler, whip/zoom/blur geçişleri, mask ve shape wipe'lar, light leak, glitch; Premiere'de uygulama veya AE'de üretim. Kullanıcı geçiş, transition, sahne arası efekt istediğinde kullan.
---

# Geçişler

**Kural:** Varsayılan hard cut. Geçiş bir anlam taşımalı (zaman/mekan/ton değişimi). Uzun videoda 60 sn'de ≤2 süslü geçiş.

## Katalog
| Ad | Süre | Nasıl | Kullan |
|---|---|---|---|
| Whip pan | 6–8 kare | A sonu + B başı: Directional Blur 0→80 + Transform X kayması, motion blur açık + `whoosh_short` | Enerji, mekan değişimi |
| Zoom punch | 6 kare | A sonu scale 100→130, B başı 130→100, Gaussian blur peak 20 | Vurgu, beat drop |
| Blur dissolve | 10–14 kare | Cross dissolve + Gaussian blur peak 30 | Sakin zaman geçişi |
| Shape wipe | 12 kare | AE: brand accent dikdörtgen soldan sağa (expo), arkasında B | Bölüm geçişi (chapter_card ile) |
| Luma/light leak | 12–20 kare | Light leak overlay (Screen/Add) üstte | Sıcak, nostaljik |
| Glitch cut | 3–5 kare | RGB split + displacement + `glitch_tick` SFX | Teknoloji, ton kırılması |
| Match cut | 0 | Şekil/hareket/renk eşleşmesi — planla, efekt değil | Sinematik |
| Dip to black | 8–16 kare | Bölüm sonu | Ağır geçiş |

## Uygulama
- **Premiere (MCP):** basit olanlar (dissolve, dip, blur) yerleşik transitions + adjustment layer üzerinde keyframe.
- **AE:** shape wipe, glitch, kompleks olanlar → `scripts/ae/` generator (yoksa yaz), 4444 alpha render → `assets/overlays/transitions/` → Premiere'de üst track.
- Her geçişin SFX'i olsun (`em-vfx-sfx`), görüntüden 1–2 kare önce başlasın.
- Geçişler kesim noktasına simetrik; transition ortası = beat.
