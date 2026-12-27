# Temalar — ne zaman hangisi

Değerler tek yerde: `templates/app-promo/themes.json` (renk, font, glass parametreleri, arka plan, hareket).
Marka renkleri temaya şu sırayla oturur: marka ana rengi → `accent`; marka koyu tonu → koyu temada `bg`;
marka logosu her temada orijinal renginde (glass üstünde değil, düz zeminde).

| Tema | Görünüm | Glass | Hareket karakteri | Referans |
|---|---|---|---|---|
| `liquid-light` | Açık nötr zemin (#F4F5F8), pastel blob'lar, siyah metin | Liquid Glass (kırılma + specular), beyaz tint | Yumuşak spring, yavaş push-in | Apple iOS 26 tanıtımları |
| `midnight-glass` | Lacivert-siyah zemin, marka renginde 2 parlak blob, beyaz metin | Frosted + ince ışıklı kenar, %8 beyaz tint | Expo-out, net, sakin | Fintech/SaaS "dark tech" |
| `aurora-mesh` | Koyu zemin üstünde hareketli fractal mesh gradyan | Frosted, güçlü blur (60+) | Akışkan, morph ağırlıklı | AI ürün lansmanları |
| `soft-clay` | Krem/pastel zemin, yumuşak gölgeli 3D şekiller | Hafif glass (blur 20), sıcak tint | Bouncy spring, oyuncu | Sağlık/yaşam uygulamaları |
| `neo-brutal-pop` | Düz canlı renk blokları, kalın siyah kontur | Glass yok/az (yalnız CTA) | Hızlı kesme, snap, sticker pop | Genç/sosyal ürünler |
| `editorial-mono` | Siyah-beyaz + tek vurgu, bol boşluk | Sadece tek hero kartta | Az ve yavaş, uzun tutuş | Lüks/premium hizmetler |

## Uygulama notları
- Açık temada glass görünürlüğü düşük → blob doygunluğunu artır, `GL_edge` opaklığı %50'ye çık, gölge %25.
- Koyu temada bantlanma → grain %4 zorunlu; blob'ları 10-bit/16-bpc projede blur'la (Project Settings 16 bpc).
- Bir videoda **tek tema**; açık↔koyu geçiş yalnız ürünün kendi tema özelliğini gösterirken (motion.md).
- Yeni tema eklemek: themes.json'a giriş + bu tabloya satır + kaynak `library/research/`.
