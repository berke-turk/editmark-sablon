# App promo hareket dili & UI animasyon kalıpları

## Easing (AE `KeyframeEase(speed, influence)`)
| Ad | Ne zaman | Out (çıkan key) / In (gelen key) |
|---|---|---|
| expo-out (giriş) | Her giriş | out 0/30, in 0/**85–90** |
| quint-in-out (taşıma) | Kamera push, kart yer değiştirme | out 0/70, in 0/70 |
| snap (UI tıklama) | Buton bas-bırak | scale 100→94 (3 kare) → 100 (5 kare, in 85) |
| spring (Liquid Glass) | Glass açılış, bildirim düşüşü | aşağıdaki expression |
Lineer key yasak. Çıkışlar girişin ~%60'ı süre, daha az mesafe. Stagger ≈ 3 kare.

```
// Spring overshoot — Scale/Position'a (ES3; son key'den sonra sönümlü salınım)
var n = 0; if (numKeys > 0) { n = nearestKey(time).index; if (key(n).time > time) n--; }
if (n > 0 && n <= numKeys) {
  var t = time - key(n).time, v = velocityAtTime(key(n).time - thisComp.frameDuration/10);
  var amp = 0.045, freq = 2.6, decay = 7.0;
  value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);
} else { value; }
```

## Kamera & kompozisyon
- **Push-in:** 3D kamera Z 8–12% yaklaşma, tüm sahne boyunca yavaş (quint-in-out) — "pahalı" hissi.
- **Tilted phone:** telefon X 10°, Y −15° başlar, özelliğe geçerken 0°'a döner (ekran okunur hale gelir).
- **Float:** bekleyen glass kartlar `wiggle(0.4, 6)` Y ekseninde; dönme `wiggle(0.3, 0.6)`.
- Arka plan ön plandan **daha yavaş** (parallax 0.3×).

## UI animasyon kalıpları (araştırmada en sık görülenler)
| Kalıp | Kurulum | SFX |
|---|---|---|
| **İmleç tıklar** | İmleç shape (beyaz, ince siyah kontur), hedefe quint-in-out; tıkta imleç 100→85→100 + hedef buton snap + halka (ellipse stroke scale 0→160, opacity 60→0, 10 kare) | ui tık |
| **Dokunmatik tap** (mobil) | Yarı saydam beyaz daire 0→1 scale + fade (telefon ekranında) | soft tap |
| **Prompt yazımı** | Text Animator > Character Offset / `text.sourceText.substr(0, Math.floor((time-t0)*hız))` + yanıp sönen imleç | klavye tık dizisi (seyrek) |
| **Kart yığını / carousel** | Kartlar Z'de dizili, aktif kart öne (scale 100, blur 0), diğerleri 88% + blur 6 | swipe whoosh |
| **Bildirim düşer** | Glass pill üstten Y −120 → 0 spring, 2 sn kalır, yukarı çıkar; çoklu bildirim stagger 6 kare | notification ding |
| **Checklist / yükleme** | Satırlar sırayla: spinner (rotation `time*360`) → ✓ (path trim 0→100, 8 kare) | tick + son satırda success chime |
| **Açık ↔ koyu tema** | Daire maske büyüyerek (dokunma noktasından) yeni temayı açar, 14 kare expo | soft swoosh |
| **Ekran kaydırma** | Uzun ekran görüntüsü Y'de kayar, telefon maskesi içinde; motion blur | — |
| **Dashboard sayıları** | Sayaç + bar/çizgi grafik path trim, stagger | tick döngüsü (çok kısık) |
| **Logo morph** | Glass blob → logo şekli (Gooey matte, bkz. glass-ae.md B6) | riser → hit |
| **Shape morph geçiş** | Daire → kart → ekran (aynı shape'in path key'leri) — kesme yerine akış | whoosh |

## Geçişler (app promo'da)
- Tercih: **match/morph** (bir UI elemanı büyüyüp sonraki sahne olur) > maske wipe > whip pan.
- Glass panel tüm ekranı kaplayıp "camın içinden" yeni sahneye geçiş: panel scale → 300%, refraction max → 0.
- Glitch/dijital bozulma app promo'da kaçın (güven duygusunu bozar), sadece neo-brutal-pop temada.

## Zamanlama
- Müzik BPM'ini bul (120 BPM = 15 kare/vuruş @30). Önemli UI olayları vuruşa, metin girişleri vuruştan 1–2 kare önce.
- Özellik başlığı 1.2–1.8 sn, UI demo 3–5 sn, CTA ≥ 2 sn sabit.
