# Kodla video — araç kararı

**Render motoru HyperFrames**, **stil kaynağı lemo-opuscar**, Remotion yedek. AE+Premiere yoluna ikinci seçenek.

| Araç | Ne | Lisans | Karar |
|---|---|---|---|
| **HyperFrames** (heygen-com/hyperframes, CLI 0.9.16) | Düz HTML + GSAP zaman çizelgesi → kare kare seek → deterministik MP4/MOV(ProRes 4444 alfa)/PNG dizisi. `check` (lint + layout + kontrast + okuma süresi + ses çakışması), `snapshot` (contact sheet), Studio önizleme. Ajan için tasarlanmış. | Apache-2.0 | **Kullanılıyor.** HTML = en az soyutlama; denetimleri QA raporunun yerini tutuyor; Windows'ta ek kurulum yok (npx). |
| Remotion (remotion-dev/remotion) | React bileşenleri → video; olgun ekosistem (`@remotion/maps` vb.). | Bireysel/≤3 kişi ücretsiz, şirket lisanslı | Yedek: React bileşen kütüphanesi gerekirse ya da harita (remotion-maps) için. HyperFrames'te `/remotion-to-hyperframes` dönüştürücü var. |
| lemo-opuscar (lemomo-ai, 66 stil) | Kodla film stilleri (STYLE.md = stil yönergesi + demo). Kendi pipeline'ı macOS/WSL (`sh`). | MIT + CC BY 4.0 | **Stil yönergesi olarak** kullanıldı: `styles/archive-lighttable` ("Arşiv Işık Masası") ve `visual-investigation`. Pipeline'ı kullanılmaz (Windows, kendi ses/müzik hattımız). Stil dosyasını depodan oku: https://github.com/lemomo-ai/lemo-opuscar |
| UI UX Pro Max (nextlevelbuilder) | Uygulama/web arayüzü tasarım zekâsı (renk, tipografi, UX). | MIT | Video için gereksiz; `em-app-promo` (uygulama tanıtımı) arayüz ekranları için düşünülebilir. |

## Yeni stil eklerken
lemo-opuscar `styles/<slug>/STYLE.md` → kanal sabitleriyle uyarla (`color.accent` = sinyal rengi, Geist/Instrument Serif, 9:16
güvenli alan, altyazı/ident/outro) → `scripts/hf/` içine motor ya da `lighttable.mjs`'e bileşen → `style-menu.md` satırı.
Adayları: `visual-investigation` (tek saat üzerinde çok kaynak), `halftone-dossier`, `newsreel`, `briefing-board`.
