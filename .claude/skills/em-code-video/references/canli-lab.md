# Stil `canli-lab` — Canlı Laboratuvar (Remotion) · tarif

**Durum:** görünüm ve hat tarifi. Hazır motor kodu şablonda yok; ilk bölümde `<bölüm>/remotion/` altında yazılır, beğenilirse
`scripts/remotion/`'a taşınıp bu satır güncellenir. Gramer kaynağı: lemo-opuscar `styles/microscope/STYLE.md`
(ölçek = kamera, odak nefesi, ölçülmüş okuma, tek vurgu rengi).

## Görünüm
- Koyu tezgâh (`brand.color.bg` radyal) + ortada **mikroskop görüş alanı**: daire Ø860, merkez (540, 880), kesik halka.
- İçerik ya **gerçek kare** (CC BY / kamu malı) ya kod: parçacık simülasyonu, izometrik voksel, ağ çizimi.
- Sağ üstte her zaman etiket: `GERÇEK GÖRÜNTÜ` (vurgu rengi) · `CANLANDIRMA` · `BİLGİSAYAR TASARIMI` · `ÖLÇEKLİ ÇİZİM` (gri).
- Sol üstte mono okuma, altında **ölçek çubuğu**: px/μm figürün kendi ölçek çubuğundan ölçülür, × ekrandaki cover ölçeği.
- Kaynak satırı daire altında (22 px mono). Altyazı Geist SemiBold 66, vurgulu kelime `color.accent`.

## Hat
1. `vo_lines.txt` → `tts.py --speed 0.85 --gap 0.35 --lead 0.2` → `media/vo_placeholder_v###.wav` + `.timeline.json` → `remotion/src/timeline.json`, `public/audio/vo.wav`.
2. Makale PDF'i → `pymupdf` gömülü görüntü + 600 dpi `clip` → `public/img/` (panel harfleri ve figür içi etiket kırpılır).
3. `remotion/src/Film.jsx`: `SCENES = [{a,b,C}]` VO satır aralığı → sahne; içerik zamanları kelime zamanından.
4. QA: `npx remotion render … --scale=0.4` → satır başı 2 karelik temas sayfası → bak.
5. Final: `remotion render … --crf=16` → ffmpeg ile ident slot + outro + marka SFX → `deliver.ps1 -Target reels`.
6. Final ses gelince: `transcribe.ps1` → `vo_lines.py` → `timeline.json` + `vo.wav` değiştir → 4–5 tekrar.

Remotion sürümünü sabitle. Bireysel ve küçük ekip kullanımı ücretsiz, şirketler için lisans gerekir (`tools.md`).

## Tuzaklar
| Sorun | Kural |
|---|---|
| Büyük sayı altyazıyla çakışır | Büyük sayı/etiket y ≤ 1130; alt 1390–1500 bandı yalnız altyazı |
| Altyazı yatayda ortalanmaz (left 60 / right 140 → merkez x 500) | Ortalanan her metin simetrik kenar boşluğu alır: 140 → merkez 540 |
| Mono okuma sağ üst etikete biner | Okuma değeri ≤ ~28 karakter; uzunsa iki satıra böl |
| Figür kırpımında panel harfi kalır | Kırpım harf köşesini dışarıda bırakır |
| Tam ekran ident ortaya büyük biner | Kısa videoda `identslot_V1080_v###.mov` (orta-alt) kullan |
| `amix duration=first` outro SFX'ini keser | `duration=longest` + `apad` |
| Figür CC BY-NC-ND | NC/ND figür kullanılmaz → kod canlandırması + `CANLANDIRMA` etiketi + "olgular: …" satırı |
| Basın sayıyı büyütür | Sayılar makale metninden; basın yalnız ⚠️ |

## Kapak
Remotion `Still` ile: kicker mono · serif başlık · vaat satırı **tam boy** vurgu renginde kutuda koyu yazı · gerçek kare mikroskop
dairesinde, kaynak ≤ 1.6× büyütülür. Izgara bandı y 240–1680.
