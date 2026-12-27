# Edit planı (Claude bunu doldurur, sonra MCP ile uygular)

## 0. Durum
- Premiere proje: `premiere/<slug>_v001.prproj`
- AE proje: `ae/<slug>_v001.aep`
- Son uygulanan adım: —

## 1. Kurgu (beat listesi)
| # | Kaynak (ID + TC in/out) | Rol (hook/anlatı/b-roll/payoff) | Kesme tipi | Geçiş | Metin/Motion | SFX |
|---|---|---|---|---|---|---|
| 1 | | hook | hard cut | — | title_card | whoosh_short |

## 2. Motion / grafik listesi (AE)
| ID | Generator (`scripts/ae/…`) | Metin | Süre | Format |
|---|---|---|---|---|

## 3. Altyazı
- Kaynak: `subs/<slug>.srt` · Stil: `em-motion-text` > subtitle

## 4. Renk & ses
- LUT/look: 
- Diyalog −14 LUFS, müzik diyalog altında −22 dB (brand.json > audio)

## 5. Outro + müzik (YouTube uzun videolar)
- Outro görselleri: `outro/` (01.jpg, 02.jpg… sırayla) — adet: __ · görsel başına 2.5 sn → süre ≈ 0.8 + N×2.5 + 1.2 sn (≤ 20 sn)
- Müzik: `music/` içindeki tek dosya (kullanıcı seçer) — video başından outro sonuna, sonda 2 sn fade out
- [ ] outro render (`em-outro`)  - [ ] Premiere'de V2'ye bindirildi  - [ ] müzik A2'de

## 6. Teslim
- [ ] long master  - [ ] short(lar)  - [ ] thumbnail kare(ler)i
