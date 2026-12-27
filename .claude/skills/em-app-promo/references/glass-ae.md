# Glass / Liquid Glass — After Effects tarifleri (eklentisiz)

## Kavram (Apple WWDC25 "Meet Liquid Glass" + liquidglassdesign.com)
- **Glassmorphism** (2020): arkayı *bulanıklaştırır* + yarı saydam dolgu + ince açık kenar + yumuşak gölge. Statik.
- **Liquid Glass** (Apple, Haziran 2025): arkayı *büker* (lensing/kırılma), hareketle kayan **specular highlight**,
  arkasındaki içeriğe göre tint/gölge uyarlar, şekiller birbirine **morph** olur; büyüdükçe "kalınlaşır"
  (daha derin gölge, daha güçlü kırılma, daha yumuşak saçılma). Kaybolurken *fade* değil, kırılma azalarak "erir".
- Video için: hızlı/kalabalık sahnede Glassmorphism; hero anlar (logo, ana kart, CTA butonu) Liquid Glass.

## A) Frosted glass panel (temel, her temada)
Katman sırası (üstten alta), panel = `GL_<ad>` önekli grup:
1. `GL_edge` — panel şeklinin kopyası, dolgu yok, **stroke 1.5 px** beyaz, opaklık 35–50%, mod **Screen**;
   Gradient (Linear Wipe değil → stroke'a *Gradient Ramp* + Set Matte) ile üst-sol parlak, alt-sağ sönük.
2. `GL_sheen` — panel boyutunda gradient (beyaz %18 → %0, 135°), mod **Overlay**, %50 opaklık, panel'e alpha matte.
3. `GL_tint` — panel şekli, dolgu tema `glass.tint` (açık temada beyaz, koyuda #FFFFFF @ 6–10%), opaklık tema'dan.
4. `GL_blur` — **adjustment layer**: *Fast Box Blur* (radius tema `glass.blur`, iterations 3, Repeat Edge Pixels ✓)
   + *Exposure* +0.1–0.2 (açık tema) / *Hue/Sat* saturation +15 (koyu tema) → **Track Matte = panel şekli (Alpha)**.
5. `GL_shadow` — panel şekli siyah, *Fast Box Blur* 40–60, opaklık 18–30%, Y +20–30 px.
   Position/Scale/Rotation → pick-whip ile panelin null'una bağla (birlikte hareket).
Hepsini bir **null (`GL_<ad>_ctrl`)**'a parent et; animasyon yalnız null'da.
Köşe yarıçapı: telefon UI'ında 28–44 px @1080; "eşmerkezli köşe" kuralı: iç eleman yarıçapı = dış − padding.

## B) Liquid Glass (kırılma + specular) — hero anlar
A'ya ek olarak `GL_blur` adjustment'ın **altına** (blur'dan önce çalışsın diye ayrı adjustment):
1. `LG_lensmap` (gizli kaynak, 3D değil): panel şeklinin içine **Bevel Alpha** (edge 30–60 px, light 0.8) veya
   şekle *Inner Shadow*'lu gri dolgu → kenarda gradyan, merkezde düz = **displacement haritası**. Pre-comp et.
2. `LG_refract` adjustment: *Displacement Map* (Map Layer = `LG_lensmap`, Use For H = Red/Luminance, V = Green/Luminance,
   max ±25–60 px, **Wrap Pixels Around** kapalı, **Expand Output** ✓) → track matte = panel şekli.
   Kırılma kenarda güçlü, merkezde ~0 olmalı (arkadaki düz çizgiler kenarda bükülür — Liquid Glass'ın imzası).
3. Kromatik saçılma (isteğe bağlı, hafif): `LG_refract` kopyası ×3, *Shift Channels* ile R/G/B ayrı, max değeri
   ±2 px farkla; mod Screen. Sadece hero karede.
4. `LG_specular` — ince beyaz ışık bandı (panel genişliğinde ince elips, blur 20), mod **Add**, %40,
   panel'e alpha matte; X pozisyonu panelin hareketine bağlı kayar:
   ```
   // LG_specular > Position (ES3)
   var c = thisComp.layer("GL_hero_ctrl");
   var v = c.transform.position.velocity;
   var base = c.transform.position;
   [base[0] - 0.08 * v[0] + Math.sin(time * 0.6) * 40, base[1] - 120]
   ```
5. "Materyalize": giriş animasyonu = `LG_refract` max displacement 0 → hedef + `GL_tint` opaklık 0 → hedef +
   scale 92 → 100 (overshoot 102, 6 kare). Çıkış tersini 8 karede.
6. **Morph (iki glass birleşir):** iki şekli aynı shape layer'da, *Merge Paths* yerine **Gooey**:
   Fast Box Blur 30 + *Simple Choker* / *Levels* alpha (input black 120, white 140) — "sıvı" birleşme.
   Bu katmanı tüm glass yığınının **matte kaynağı** yap.

## C) Arka plan (glass'ın görünmesi için şart)
- **Gradient blobs:** 3–4 büyük daire (tema `bgBlobs` renkleri), Fast Box Blur 250–400, yavaş drift:
  `[value[0] + Math.sin(time*0.25 + index)*120, value[1] + Math.cos(time*0.2 + index)*90]`.
- **Mesh / aurora:** *Fractal Noise* (Evolution `time*20`, contrast 120) → *Colorama* tema renkleri → blur 80.
- **UI arkadan:** glass kartın arkasında gerçek uygulama ekranı (kaydırılan liste) — kırılma burada en çok okunur.
- Hafif grain (Noise 3–5%) bantlanmayı kırar; koyu temada şart.

## D) Cihaz mockup
- **2D (hızlı):** ekran kaydı/ekran görüntüsü → yuvarlak köşe maske (iPhone: 1080 genişlikte ≈ 120 px radius),
  çerçeve shape (stroke 14–18 px, #1C1C1E), Dynamic Island pill. 3D katman + kamera ile hafif tilt (X 8–15°, Y ±12°).
- **3D (premium):** AE 24.1+ `GLB/GLTF/OBJ/FBX` import, **Advanced 3D** renderer. Ekran için
  *"Use layers as material sources"* → ekran comp'u modelin ekran materyaline. Environment light (HDRI) +
  DOF. GLB tercih (tek dosya). Model lisansını `assets/LICENSES.md`'ye yaz.
- Telefonu **arka planla aynı ışık yönünde** gölgelendir; gölge yere (contact shadow) blur 30 + uzun yumuşak gölge.

## E) Performans
- Blur/displacement pahalı: glass yığınını pre-comp → **Collapse Transformations kapalı**; önizlemede yarım çözünürlük.
- Aynı arka planı tekrar tekrar blur'lamak yerine bir kez blur'lanmış BG kopyası + panel matte (çok kartlı sahne).
- Render: master ProRes 422 HQ; teslim H.264/H.265 (`em-formats`).

## F) Script ile kurarken öğrenilenler
- **CC Lens** adjustment layer'da merceğin dışını siyaha boyar → kırılma için matte'li **Bulge** kullan.
- Yeni track matte API: `layer.setTrackMatte(matte, TrackMatteType.ALPHA)`; aynı matte birden çok katmana bağlanabilir
  (blur adj + lens + speküler). Matte `enabled=false` olsa da çalışır.
- Ölçüm için önce oluşturulan metin, sonra kurulan camın **altında** kalır → `moveToBeginning()`.
- Shape gradyan renkleri script'le ayarlanamaz; varsayılan beyaz→siyah + **Screen** = beyaz→şeffaf (kenar/parlama).
- Null opacity çocuklara geçmez → çocuklara `thisComp.layer("ctrl").transform.opacity * x / 100` expression'ı.
- Speküler/parlama katmanını ölçeklenen kontrol null'una bağlarsan büyür → camın matte'ine bağla.
- ES3: `float`, `char`, `int`, `class`… nesne anahtarı bile olamaz ("Illegal use of reserved word").
- **Null anchor'ını varsayma:** AE 2026'da `addNull()` anchor'ı [0,0]; eski sürümlerde [50,50]. Çocuk konumu =
  `ctrl.anchorPoint + offset` (yoksa tüm cam paneller +50,+50 kayar, CTA butonları URL'ye biner).
- Kullanıcı projesi açarken `app.beginSuppressDialogs()`; aksi halde eksik footage modal'ı sonraki script'leri kilitler.

## Ticari kestirmeler (opsiyonel, lisans gerekir)
aescripts **AE Glass**, **LiquidGlass FX Pro**, "One Click Liquid Glass" script (displacement + inner glow kurar),
ToolsForMotion ücretsiz Liquid Glass eklentisi. Varsayılan: yukarıdaki yerleşik tarif.
