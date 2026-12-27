---
name: em-ae-bridge
description: After Effects'i Claude'dan sürmek — AE MCP sunucusu (bridge panel) ile kompozisyon/katman/keyframe/expression işlemleri ve scripts/ae/ generator'larını çalıştırma; ExtendScript yazım kuralları. AE'de bir şey oluşturulacak, değiştirilecek veya render edilecekse kullan.
---

# After Effects köprüsü

## Bağlantı
- MCP sunucusu: `aftereffects` (`.mcp.json`) → `tools/after-effects-mcp/build/index.js` (Dakkshin/after-effects-mcp).
- AE içinde: **Window > mcp-bridge-auto.jsx** açık ve **Auto-run commands** işaretli olmalı.
- AE tercihleri: *Scripting & Expressions > Allow Scripts to Write Files and Access Network* açık.
- Kurulum/sorun: `scripts/setup/setup-mcp.ps1`, `library/mcp-servers.md`.
- Kurulum yeri makineye göre değişir (varsayılan `C:\Program Files\Adobe\…`; başka yerdeyse `ADOBE_DIR` ortam değişkeni,
  `run-ae-script.ps1` ikisini de arar). aerender: `<AE klasörü>\Support Files\aerender.exe`. Panel dosyası
  `Support Files\Scripts\ScriptUI Panels\mcp-bridge-auto.jsx`.
- Sonuç "stale" dönerse panel kapalı/Auto-run kapalıdır — kullanıcıya söyle, tekrar deneme döngüsüne girme.

## Kullanım sırası
1. `get-help` (bağlantı testi) → `run-script` `getProjectInfo` / `listCompositions` ile durumu oku.
2. Basit işler (MCP): `create-composition`, `setLayerProperties`, `setLayerKeyframe`, `setLayerExpression`, `setLayerMask`.
   Not: MCP `run-script` **yalnızca önceden tanımlı** script adlarını kabul eder (listCompositions, createTextLayer…), dosya çalıştırmaz.
3. Generator'lar (title/lower third/chapter/subtitle) — PowerShell ile, CONFIG JSON vererek:
   `powershell -File scripts/tools/run-ae-script.ps1 -Script scripts/ae/lower_third.jsx -Config '{"name":"…","format":"V1080"}'`
   Sıfırdan uzun ExtendScript'i MCP'ye satır satır gönderme — dosyaya yaz, bu yolla çalıştır (token tasarrufu).
4. Sonucu MCP `getProjectInfo`/`getLayerInfo` ile doğrula; hata varsa düzelt.
5. Projeyi `ae/<slug>_v###.aep` olarak kaydet.

## Fontlar görünmüyorsa (yeniden başlatma sonrası)
`verify_fonts.jsx` raporunda hepsi "YOK" ise AE kullanıcı fontlarını (HKCU) yüklememiştir:
`powershell -ExecutionPolicy Bypass -File scripts/setup/fonts.ps1 -LoadOnly` (AddFontResource + WM_FONTCHANGE) —
AE yeniden başlatmadan görür; aerender de görür. Bu **geçici**: AE 2026 her açılışta HKCU fontlarını yine görmez.
Kalıcı çözüm (kullanıcı, yönetici PowerShell'de bir kez): `fonts.ps1 -AllUsers`; AE yeniden başlatmada fontları görür. Yeni font eklenirse tekrar çalıştırılmalı. Yedek fontla açılan projede
hizalar bozuk görünür (ölçü Geist'e göre alındı) — font yükleyince File > Revert.
Aksi halde aerender "Project has missing fonts" der ve metin serif'e düşer. Generator'dan **önce** kontrol et.
**Kural:** her generator çizmeden önce `emRequireFonts([...])` çağırır (em_lib). `textDocument.font` istenen adı
döndürür ama AE yedekle çizer — font kontrolü bununla yapılmaz (QA "temiz" der, PNG serif çıkar).

## ExtendScript kuralları (AE = ES3)
- `var` kullan; `let/const`, arrow function, template string, `Array.map/forEach`, `JSON` (garanti değil) **yok**.
- Her işi `app.beginUndoGroup("em: …")` / `endUndoGroup()` içine al.
- Parent: `child.setParentWithJump(p)` değerleri değiştirmez → çocuğun konumunu ÖNCE ebeveyn uzayına çevir
  (dünya − ebeveyn konumu + ebeveyn anchor), sonra bağla. Bunu kullan; `child.parent = p` ebeveynin o anki (t=0) scale/rotasyonunu telafi
  eder (ebeveyn %90'dan başlıyorsa çocuk %111 olur). Null anchor'ını oku (AE 2026'da [0,0]).
- Kullanıcı projesi açarken/import ederken `app.beginSuppressDialogs()` — modal uyarı sonraki script'leri kilitler.
- `layer.copyToComp(comp)` kopyayı her zaman 1. sıraya koymaz → kopyayı **adla bul**, hemen yeniden adlandır.
- Renkler 0–1 aralığında `[r,g,b]`; `em_lib.jsx > emHex()` kullan.
- Ayar katmanına konan **Linear Wipe / maske alttakileri silmez**, yalnız efektin uygulandığı alanı daraltır →
  silme/çıkışı her katmana ayrı ver (veya precomp'a). Linear Wipe açısı: 270 = soldan açılır/sağdan silinir, 90 = soldan silinir.
- Yol: `File($.fileName).parent` ile script klasörüne göre çöz.
- brand.json'u `emLoadBrand()` ile oku (eval tabanlı, sadece güvenilir lokal dosya).
- Easing: `KeyframeEase(0, influence)`; değerler `brand.motion.aeInfluenceIn/Out`.
- Render çıktısı **asla mevcut dosyanın üzerine** yazılmaz: Premiere'de kullanılan dosya kilitli → AE modal hata verir
  ve bridge/`-r` script'leri pencere kapanana kadar durur. Hep yeni `_v###` adı; Premiere'de `replace_clip`.
- Render: `app.project.renderQueue` + output module template "ProRes 4444" (alpha) — template adı kurulumda kontrol et.
