# Ortak / kaynak logoları

Bazı videolarda ana kaynağın logosu sabit outro'nun altında görünür ("KAYNAK"). Outro dosyası değişmez; logo, outro'nun üstüne binen
ayrı bir alfa overlay olarak yalnız o videonun Premiere sekansına (V3) eklenir. Bu klasördeki logolar git'e girmez.

Yeni ortak: `assets/partners/<ad>/` klasörü aç, `logo_source.png` (koyu yazı, açık zemin) + isteğe bağlı `partner.json`
(`{"label": "KAYNAK", "width": 230, "y": 1330}`) koy →
`python scripts/tools/outro_partner.py assets/partners/<ad>` → `templates/premiere/overlays/partner_<ad>_V1080_v###.mov`.
Başkasının logosunu yalnız izniyle kullan.
