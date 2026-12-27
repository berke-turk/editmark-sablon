// app_promo.jsx — uygulama tanıtım videosu (em-app-promo): glass UI kartları, telefon mockup'ı, kinetik başlık, SFX.
// Girdi (proje klasörü): promo.json (+ templates/app-promo/themes.json) · media/ (logo PNG, mockup PNG) · music/ (opsiyonel)
// Çıktı: ae/<slug>_<format>_v###.aep (+ render kuyruğu: renders/<slug>_<format>_v###.mp4) · cache/build_report.txt
// CONFIG: { project: "<proje klasörü mutlak yol>", format: "V1080" | "L1080", version: 1, audio: "ae" | "premiere" (varsayılan promo.json > audio) }
// Beat tipleri: hook_text, logo_reveal, feature (ui: tap, card, checklist, pill, notify), montage, cta.
// Glass tarifi: .claude/skills/em-app-promo/references/glass-ae.md (A: frosted panel).
#include "em_lib.jsx"

(function () {
    var B = emLoadBrand(); // yalnızca motion.aeInfluence* ve fps yardımcıları için; renk/font promo.json'dan
    var C = emConfig({ project: "", format: "V1080", version: 1, audio: "" });
    var EP = new Folder(C.project);
    var report = [];
    var reportFile = new File(EP.fsName + "/cache/build_report.txt");

    function log(s) { report.push(s); }
    function writeReport() {
        reportFile.encoding = "UTF-8";
        reportFile.open("w");
        reportFile.write(report.join("\n"));
        reportFile.close();
    }
    function readJSONAbs(path) {
        var f = new File(path);
        if (!f.exists) throw new Error("dosya yok: " + path);
        f.encoding = "UTF-8";
        f.open("r");
        var t = f.read();
        f.close();
        return eval("(" + t + ")"); // güvenilir lokal dosya
    }
    function pad3(n) { return ("00" + n).slice(-3); }
    function merge(a, b) { // sığ + bir seviye derin
        var o = {}, k, j;
        for (k in a) o[k] = a[k];
        for (k in b) {
            if (typeof b[k] === "object" && b[k] !== null && !(b[k] instanceof Array) && typeof o[k] === "object") {
                var m = {};
                for (j in o[k]) m[j] = o[k][j];
                for (j in b[k]) m[j] = b[k][j];
                o[k] = m;
            } else o[k] = b[k];
        }
        return o;
    }

    try {
        if (!C.project || !EP.exists) throw new Error("proje klasörü yok: " + C.project);
        var P = readJSONAbs(EP.fsName + "/promo.json");
        var THEMES = readJSONAbs(EM_ROOT.fsName + "/templates/app-promo/themes.json");
        var TH = THEMES[P.theme];
        if (!TH) throw new Error("tema yok: " + P.theme);
        if (P.themeOverrides) TH = merge(TH, P.themeOverrides);
        var COL = P.brand.colors, FO = P.brand.fontOverride || {};
        var FONT = {
            display: FO.display || TH.font.display,
            body: FO.body || TH.font.body,
            bodyStrong: FO.bodyStrong || FO.body || TH.font.body,
            kicker: FO.kicker || TH.font.body
        };
        // layout-rules #11: font yoksa AE sessizce serif'e düşer (yeniden başlatma sonrası oturum fontları) → kurmadan dur
        var fontMiss = [], fk, fi, fj, have = {}, AF = app.fonts.allFonts;
        for (fi = 0; fi < AF.length; fi++) for (fj = 0; fj < AF[fi].length; fj++) if (!AF[fi][fj].isSubstitute) have[AF[fi][fj].postScriptName] = 1;
        for (fk in FONT) if (!have[FONT[fk]]) fontMiss.push(FONT[fk]);
        if (fontMiss.length) throw new Error("font yok: " + fontMiss.join(", ") +
            " → powershell -ExecutionPolicy Bypass -File scripts/setup/fonts.ps1 -LoadOnly, sonra tekrar çalıştır");
        var LY = P.layout[C.format];
        var AUDIO = C.audio || P.audio || "ae";
        if (!LY) throw new Error("layout yok: " + C.format);
        var slug = EP.name.replace(/^\d{4}-\d{2}-\d{2}_/, "");

        var fmt = emFormat(C.format, B);
        fmt.fps = P.fps || fmt.fps;
        var s = emScale(fmt), f1 = 1 / fmt.fps, V = fmt.vertical;
        var W = fmt.w, H = fmt.h, CX = W / 2, CY = H / 2;
        var END = P.duration;
        var GL = TH.glass, IN = TH.motion.inFrames * f1, OUT = TH.motion.outFrames * f1, STG = TH.motion.stagger * f1;

        // --- yeni proje (mevcut kaydedilmişse kaydet; kaydedilmemiş isimsiz projede yalnızca bizim artıklarımız atılır) ---
        function onlyOurLeftovers() {
            for (var k = 1; k <= app.project.numItems; k++) {
                var it = app.project.item(k), n = it.name;
                var ours = n === "editmark" || n === "audio" || n === "media" || n === "Solids" || n.indexOf(slug + "_") === 0 ||
                    (it instanceof FootageItem && it.mainSource instanceof SolidSource) ||
                    (it instanceof FootageItem && it.file && (/assets[\\\/]sfx/i.test(it.file.fsName) || it.file.fsName.indexOf(EP.fsName) === 0));
                if (!ours) return false;
            }
            return true;
        }
        if (app.project.file) app.project.save();
        else if (app.project.numItems > 0) {
            if (!onlyOurLeftovers()) throw new Error("Açık proje kaydedilmemiş ve başka içerik var; önce kaydet.");
            app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES);
        }
        app.newProject();
        app.project.bitsPerChannel = 16; // koyu gradyan + blur bantlanmasın
        app.beginUndoGroup("em: app_promo");

        var comp = emComp(slug + "_" + C.format, fmt, END);
        comp.bgColor = emHex(TH.color.bg);
        comp.motionBlur = true;
        comp.shutterAngle = 180;
        var audioFolder = app.project.items.addFolder("audio");
        var mediaFolder = app.project.items.addFolder("media");

        // --- yardımcılar ---------------------------------------------------------------------
        var footage = {};
        function media(rel) {
            if (!footage[rel]) {
                var f = new File(EP.fsName + "/" + rel);
                if (!f.exists) throw new Error("medya yok: " + rel);
                footage[rel] = app.project.importFile(new ImportOptions(f));
                footage[rel].parentFolder = mediaFolder;
            }
            return footage[rel];
        }
        function tr(L) { return L.property("ADBE Transform Group"); }
        function fx(L, mn) { return L.property("ADBE Effect Parade").addProperty(mn); }
        function dims(prop) {
            var t = prop.propertyValueType;
            if (t === PropertyValueType.TwoD) return 2;
            if (t === PropertyValueType.ThreeD) return 3;
            return 1;
        }
        // mode "out" = expo-out (girişler), "in" = hızlanan (çıkışlar), "io" = taşıma
        // Yalnız verilen zamanlardaki key'lere ease uygular (önceki key'lerin ease'i korunur).
        function keys(prop, times, values, mode) {
            prop.setValuesAtTimes(times, values);
            var n = dims(prop), i, d, a, b, ie, oe;
            if (mode === "in") { a = 15; b = 75; } else if (mode === "io") { a = 70; b = 70; } else { a = 88; b = 25; }
            for (i = 0; i < times.length; i++) {
                ie = []; oe = [];
                for (d = 0; d < n; d++) { ie.push(new KeyframeEase(0, a)); oe.push(new KeyframeEase(0, b)); }
                prop.setTemporalEaseAtKey(prop.nearestKeyIndex(times[i]), ie, oe);
            }
        }
        function span(L, t0, t1) {
            L.inPoint = Math.max(0, t0);
            L.outPoint = Math.min(END, t1);
        }
        function shapeLayer(name) {
            var L = comp.layers.addShape();
            L.name = name;
            return L;
        }
        function addGroup(L) {
            return L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group");
        }
        function rr(vecs, w, h, r) {
            var R = vecs.addProperty("ADBE Vector Shape - Rect");
            R.property("ADBE Vector Rect Size").setValue([w, h]);
            R.property("ADBE Vector Rect Roundness").setValue(r);
            return R;
        }
        function ell(vecs, d) {
            vecs.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([d, d]);
        }
        function fill(vecs, hex, op) {
            var F = vecs.addProperty("ADBE Vector Graphic - Fill");
            F.property("ADBE Vector Fill Color").setValue(emHex(hex));
            if (op !== undefined) F.property("ADBE Vector Fill Opacity").setValue(op);
            return F;
        }
        function stroke(vecs, hex, w, op) {
            var S = vecs.addProperty("ADBE Vector Graphic - Stroke");
            S.property("ADBE Vector Stroke Color").setValue(emHex(hex));
            S.property("ADBE Vector Stroke Width").setValue(w);
            if (op !== undefined) S.property("ADBE Vector Stroke Opacity").setValue(op);
            return S;
        }
        // Varsayılan gradyan beyaz→siyah; Screen modda beyaz→şeffaf olur (gradyan renkleri script'le ayarlanamıyor).
        function gradFill(vecs, from, to) {
            var G = vecs.addProperty("ADBE Vector Graphic - G-Fill");
            G.property("ADBE Vector Grad Start Pt").setValue(from);
            G.property("ADBE Vector Grad End Pt").setValue(to);
            return G;
        }
        function gradStroke(vecs, w, from, to) {
            var G = vecs.addProperty("ADBE Vector Graphic - G-Stroke");
            G.property("ADBE Vector Stroke Width").setValue(w);
            G.property("ADBE Vector Grad Start Pt").setValue(from);
            G.property("ADBE Vector Grad End Pt").setValue(to);
            return G;
        }
        function setMatte(L, matte) {
            if (typeof L.setTrackMatte === "function") {
                L.setTrackMatte(matte, TrackMatteType.ALPHA);
                matte.enabled = false;
            } else { // eski API: matte hemen üstte olmalı
                matte.moveBefore(L);
                L.trackMatteType = TrackMatteType.ALPHA;
            }
        }
        function txt(str, font, size, hex, track, just) {
            var L = comp.layers.addText(str);
            var p = L.property("ADBE Text Properties").property("ADBE Text Document");
            var d = p.value;
            d.resetCharStyle();
            d.font = font;
            d.fontSize = size;
            d.applyFill = true;
            d.fillColor = emHex(hex);
            d.applyStroke = false;
            d.tracking = track || 0;
            d.justification = just === "C" ? ParagraphJustification.CENTER_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY;
            p.setValue(d);
            L.name = "T_" + emSafeName(str);
            return L;
        }
        // Metni maxW'ye sığdır; anchor'ı dikey ortaya (ve C ise yatay ortaya) al.
        function fitAnchor(L, maxW, just) {
            var p = L.property("ADBE Text Properties").property("ADBE Text Document");
            var r = L.sourceRectAtTime(0, false);
            if (maxW && r.width > maxW) {
                var d = p.value;
                d.fontSize = d.fontSize * maxW / r.width;
                p.setValue(d);
                r = L.sourceRectAtTime(0, false);
            }
            var ax = just === "C" ? r.left + r.width / 2 : (just === "R" ? r.left + r.width : r.left);
            tr(L).property("ADBE Anchor Point").setValue([ax, r.top + r.height / 2]);
            // layout-rules #13: script ölçümü render'dakinden dar çıkabiliyor → anchor render anında metinden hesaplanır
            tr(L).property("ADBE Anchor Point").expression = "var r = sourceRectAtTime(time, false); [" +
                (just === "C" ? "r.left + r.width / 2" : (just === "R" ? "r.left + r.width" : "r.left")) + ", r.top + r.height / 2];";
            return r;
        }
        // Standart metin giriş/çıkışı: opacity + Y + blur (tOut null → çıkış yok)
        function animText(L, tIn, tOut, dy) {
            dy = dy === undefined ? 44 * s : dy;
            var pos = tr(L).property("ADBE Position"), p = pos.value;
            var op = tr(L).property("ADBE Opacity");
            var bl = fx(L, "ADBE Gaussian Blur 2");
            bl.property("ADBE Gaussian Blur 2-0003").setValue(1);
            keys(op, [tIn, tIn + IN * 0.7], [0, 100], "out");
            keys(pos, [tIn, tIn + IN], [[p[0], p[1] + dy], p], "out");
            keys(bl.property("ADBE Gaussian Blur 2-0001"), [tIn, tIn + IN], [14, 0], "out");
            if (tOut !== null) {
                keys(op, [tOut - OUT, tOut], [100, 0], "in");
                keys(pos, [tOut - OUT, tOut], [p, [p[0], p[1] - dy * 0.45]], "in");
                keys(bl.property("ADBE Gaussian Blur 2-0001"), [tOut - OUT, tOut], [0, 10], "in");
            }
            span(L, tIn, tOut === null ? END : tOut);
        }
        // Ses: AUDIO "ae" → SFX katmanları comp'a; "premiere" → yalnız cue listesi (cache/sfx_cues_*.json), miks Premiere'de
        var sfxItems = {}, CUES = [];
        function sfx(name, t, db) {
            if (t < 0 || t >= END) return null;
            if (AUDIO === "premiere") {
                CUES.push({ name: name, file: EM_ROOT.fsName + "/assets/sfx/synth/" + name + ".wav", t: Math.round(t * 1000) / 1000, db: db || 0 });
                return null;
            }
            if (!sfxItems[name]) {
                var f = new File(EM_ROOT.fsName + "/assets/sfx/synth/" + name + ".wav");
                if (!f.exists) { log("uyarı: sfx yok " + name); return null; }
                sfxItems[name] = app.project.importFile(new ImportOptions(f));
                sfxItems[name].parentFolder = audioFolder;
            }
            var L = comp.layers.add(sfxItems[name]);
            L.startTime = t;
            L.name = "sfx_" + name;
            L.property("ADBE Audio Group").property("ADBE Audio Levels").setValue([db || 0, db || 0]);
            L.moveToEnd();
            return L;
        }
        // --- QA: yerleşim kayıt defteri (references/layout-rules.md) — render'dan önce çakışma/güvenli alan raporu ---------
        var BOXES = [];
        function box(kind, name, cx, cy, w, h, t0, t1) {
            BOXES.push({ k: kind, n: name, x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2, t0: t0, t1: t1 });
        }
        // fitAnchor sonrası metin kutusu (anchor: C = merkez, L = sol-orta, R = sağ-orta)
        function textBox(name, r, just, x, y, t0, t1) {
            var cx = just === "C" ? x : (just === "R" ? x - r.width / 2 : x + r.width / 2);
            box("text", name, cx, y, r.width, r.height, t0, t1);
        }
        var CONFLICT = { "text|ui": 1, "text|device": 1, "text|pill": 1, "pill|device": 1, "ui|ui": 1, "pill|pill": 1, "text|text": 1, "logo|text": 1, "pill|text": 1 };
        function qa() {
            var i, j, a, b2, n = 0, tol = 4 * s, SA = V ? P.layout.safe || { top: 200, bottom: 380, side: 48 } : { top: 40, bottom: 40, side: 60 };
            for (i = 0; i < BOXES.length; i++) {
                a = BOXES[i];
                if (a.k !== "device" && (a.x0 < SA.side || a.x1 > W - SA.side || a.y0 < SA.top || (a.k !== "ui" && a.y1 > H - SA.bottom))) {
                    log("QA güvenli alan: " + a.k + " '" + a.n + "' [" + Math.round(a.x0) + "," + Math.round(a.y0) + "–" + Math.round(a.x1) + "," + Math.round(a.y1) + "] @" + a.t0.toFixed(2)); n++;
                }
                for (j = i + 1; j < BOXES.length; j++) {
                    b2 = BOXES[j];
                    if (!(CONFLICT[a.k + "|" + b2.k] || CONFLICT[b2.k + "|" + a.k])) continue;
                    if (Math.min(a.t1, b2.t1) - Math.max(a.t0, b2.t0) < 0.1) continue;
                    var ox = Math.min(a.x1, b2.x1) - Math.max(a.x0, b2.x0), oy = Math.min(a.y1, b2.y1) - Math.max(a.y0, b2.y0);
                    // metin içeren çiftlerde nefes payı: ≥ 24 px boşluk yoksa da sorun (16:9'da "Bildirim." karta 12 px yapışıktı)
                    // (yalnız metin × metin-olmayan; aynı başlık bloğunun satırları satır aralığıyla bilinçli olarak yakın)
                    var gap = ((a.k === "text") !== (b2.k === "text")) ? -24 * s : tol;
                    if (ox > gap && oy > gap) {
                        log("QA çakışma: " + a.k + " '" + a.n + "' × " + b2.k + " '" + b2.n + "' (" + Math.round(ox) + "x" + Math.round(oy) + " px) @" + Math.max(a.t0, b2.t0).toFixed(2)); n++;
                    }
                }
            }
            log("QA: " + BOXES.length + " kutu, " + n + " sorun");
        }
        function linkOpacity(L, ctrlName, base) {
            tr(L).property("ADBE Opacity").expression =
                "thisComp.layer(\"" + ctrlName + "\").transform.opacity * " + (base === undefined ? 100 : base) + " / 100;";
        }
        function child(L, ctrl, dx, dy, base) {
            // layout-rules #14: `L.parent = ctrl` dünya görünümünü korumak için çocuğun scale/pos'unu telafi eder —
            // ctrl t=0'da %90 ölçekteyse çocuk %111 olur (kart/pill metinleri taşıyordu). Jump = değerler olduğu gibi kalır.
            L.setParentWithJump(ctrl);
            var an = tr(ctrl).property("ADBE Anchor Point").value; // AE 2026 null anchor'ı [0,0] (eskiden [50,50]) — varsayma, oku
            tr(L).property("ADBE Position").setValue([an[0] + dx, an[1] + dy]);
            linkOpacity(L, ctrl.name, base);
            span(L, ctrl.inPoint, ctrl.outPoint);
            return L;
        }

        // --- glass panel (glass-ae.md A): ctrl null + gölge + blur adj (matte) + tint + sheen + kenar ---------
        var nGlass = 0;
        function glass(w, h, r, x, y, tIn, tOut, o) {
            o = o || {};
            var id = "GL" + (++nGlass) + (o.name ? "_" + o.name : "");
            // o.fitText = { layer, extraW, h }: genişlik render anında metinden okunur (layout-rules #13 — script ölçümü
            // render'daki metinden dar çıkabiliyor; sabit genişlikte "Hazır" taştı)
            function SZ(R, d) {
                if (o.fitText) R.property("ADBE Vector Rect Size").expression =
                    "var r = thisComp.layer(\"" + o.fitText.layer + "\").sourceRectAtTime(time, false); [r.width + " +
                    (o.fitText.extraW - d).toFixed(2) + ", " + (o.fitText.h - d).toFixed(2) + "];";
                return R;
            }
            var ctrl = comp.layers.addNull();
            ctrl.name = id + "_ctrl";
            tr(ctrl).property("ADBE Position").setValue([x, y]);
            span(ctrl, tIn, tOut);

            var sh = shapeLayer(id + "_shadow");
            var v = addGroup(sh); SZ(rr(v, w, h, r), 0); fill(v, "#000000");
            var sb = fx(sh, "ADBE Box Blur2");
            sb.property(1).setValue(46 * s); sb.property(2).setValue(3);
            child(sh, ctrl, 0, 22 * s, GL.shadowOpacity);

            var matte = shapeLayer(id + "_matte");
            v = addGroup(matte); SZ(rr(v, w, h, r), 0); fill(v, "#FFFFFF");
            child(matte, ctrl, 0, 0);

            var adj = comp.layers.addSolid([1, 1, 1], id + "_blur", W, H, 1);
            adj.adjustmentLayer = true;
            var bb = fx(adj, "ADBE Box Blur2");
            bb.property(1).setValue(GL.blur * s); bb.property(2).setValue(3);
            try { bb.property(4).setValue(1); } catch (e0) {}
            linkOpacity(adj, ctrl.name, 100);
            span(adj, tIn, tOut);
            setMatte(adj, matte);

            var tint = shapeLayer(id + "_tint");
            v = addGroup(tint); SZ(rr(v, w, h, r), 0); fill(v, o.tint || GL.tint);
            child(tint, ctrl, 0, 0, o.tintOpacity || GL.tintOpacity); // açık zemin üstünde koyu tint (ui "dark": true)

            var sheen = shapeLayer(id + "_sheen");
            v = addGroup(sheen); SZ(rr(v, w, h, r), 0); gradFill(v, [-w / 2, -h / 2], [w * 0.1, h * 0.6]);
            sheen.blendingMode = BlendingMode.SCREEN;
            child(sheen, ctrl, 0, 0, 22);

            var edge = shapeLayer(id + "_edge");
            v = addGroup(edge); SZ(rr(v, w - 2, h - 2, r), 2); gradStroke(v, 2.2 * s, [-w / 2, -h / 2], [w / 2, h / 2]);
            edge.blendingMode = BlendingMode.SCREEN;
            child(edge, ctrl, 0, 0, GL.edgeOpacity + 15);

            // giriş: scale 90→101→100 + y 40→0 + opacity; çıkış kısa
            var sc = tr(ctrl).property("ADBE Scale"), op = tr(ctrl).property("ADBE Opacity"), ps = tr(ctrl).property("ADBE Position");
            var ia = o.inFrames ? o.inFrames * f1 : IN;
            if (o.scaleAnim !== false) keys(sc, [tIn, tIn + ia * 0.7, tIn + ia * 1.3], [[90, 90], [101.5, 101.5], [100, 100]], "out");
            keys(op, [tIn, tIn + ia * 0.5], [0, 100], "out");
            if (o.dy !== 0) keys(ps, [tIn, tIn + ia], [[x, y + (o.dy === undefined ? 40 * s : o.dy)], [x, y]], "out");
            if (tOut < END) {
                keys(op, [tOut - OUT, tOut], [100, 0], "in");
                if (o.scaleAnim !== false) keys(sc, [tOut - OUT, tOut], [[100, 100], [96, 96]], "in");
            }
            if (o.bob !== false) ps.expression = "value + [0, Math.sin(time * 1.3 + " + nGlass + ") * " + (4 * s).toFixed(1) + "];";
            if (o.kind !== null) box(o.kind || "ui", id, x, y, w, h, tIn, tOut);
            return ctrl;
        }
        function checkIcon(ctrl, dx, dy, t, size) {
            var c = shapeLayer("check");
            var v = addGroup(c); ell(v, size); fill(v, COL.success, 100);
            var v2 = addGroup(c);
            var path = v2.addProperty("ADBE Vector Shape - Group");
            var sh = new Shape();
            var k = size / 44;
            sh.vertices = [[-9 * k, 0], [-2.5 * k, 7 * k], [10 * k, -6.5 * k]];
            sh.closed = false;
            path.property("ADBE Vector Shape").setValue(sh);
            var st = stroke(v2, "#FFFFFF", 4.2 * k);
            st.property("ADBE Vector Stroke Line Cap").setValue(2);
            st.property("ADBE Vector Stroke Line Join").setValue(2);
            var trim = v2.addProperty("ADBE Vector Filter - Trim");
            keys(trim.property("ADBE Vector Trim End"), [t + 2 * f1, t + 10 * f1], [0, 100], "out");
            child(c, ctrl, dx, dy);
            keys(tr(c).property("ADBE Scale"), [t, t + 4 * f1, t + 8 * f1], [[0, 0], [115, 115], [100, 100]], "out");
            return c;
        }

        // --- zemin: renk + hareketli blob'lar + grain (glass görünsün diye şart) ----------------
        var bg = emSolid(comp, "BG", TH.color.bg);
        var blobs = TH.color.bgBlobs || [], bi;
        var blobSpec = [[0.22, 0.30, 1.10, 75], [0.82, 0.62, 0.95, 55], [0.40, 0.88, 0.70, 22]];
        for (bi = 0; bi < blobs.length && bi < blobSpec.length; bi++) {
            var bs = blobSpec[bi], bl = shapeLayer("BG_blob" + (bi + 1));
            var bv = addGroup(bl); ell(bv, Math.max(W, H) * bs[2] * 0.55); fill(bv, blobs[bi]);
            var bb2 = fx(bl, "ADBE Box Blur2");
            bb2.property(1).setValue((TH.bg.blobBlur || 300) * s); bb2.property(2).setValue(3);
            tr(bl).property("ADBE Opacity").setValue(bs[3]);
            tr(bl).property("ADBE Position").setValue([W * bs[0], H * bs[1]]);
            tr(bl).property("ADBE Position").expression =
                "value + [Math.sin(time * 0.23 + " + bi * 2 + ") * " + (140 * s).toFixed(0) + ", Math.cos(time * 0.19 + " + bi + ") * " + (110 * s).toFixed(0) + "];";
        }

        // --- beat'ler --------------------------------------------------------------------------
        var phones = [];
        function phone(rel, scalePct, pos, tIn, tOut, o) {
            o = o || {};
            var L = comp.layers.add(media(rel));
            L.name = "PHONE_" + emSafeName(rel.split("/").pop());
            // Kural (layout-rules.md #3): aynı karede birden çok cihaz → 2D (flat). 3D katmanlar aynı Z'de birbirini keser.
            L.threeDLayer = !o.flat;
            L.motionBlur = true;
            var t3 = tr(L), ia = o.inDur || 0.7, sq = scalePct * 0.94;
            var p3 = o.flat ? [pos[0], pos[1]] : [pos[0], pos[1], 0];
            function P3(dx, dy) { return o.flat ? [pos[0] + dx, pos[1] + dy] : [pos[0] + dx, pos[1] + dy, 0]; }
            function S3(v) { return o.flat ? [v, v] : [v, v, v]; }
            t3.property("ADBE Scale").setValue(S3(scalePct));
            var rz = t3.property(o.flat ? "ADBE Rotate Z" : "ADBE Rotate Z");
            if (o.rotZ) keys(rz, [tIn, tIn + ia * 1.1], [o.rotZ * 2.2, o.rotZ], "out");
            keys(t3.property("ADBE Position"), [tIn, tIn + ia], [P3(0, H * 0.55), p3], "out");
            if (!o.flat) keys(t3.property("ADBE Rotate X"), [tIn, tIn + ia * 1.15], [o.rotX === undefined ? 24 : o.rotX, 0], "out");
            keys(t3.property("ADBE Opacity"), [tIn, tIn + 0.2], [0, 100], "out");
            if (o.drift !== false && !o.flat) t3.property("ADBE Rotate Y").expression = "Math.sin((time - " + tIn.toFixed(2) + ") * 0.8) * 4;";
            if (tOut < END) {
                keys(t3.property("ADBE Position"), [tOut - 0.35, tOut], [p3, P3(0, -70 * s)], "in");
                keys(t3.property("ADBE Scale"), [tOut - 0.35, tOut], [S3(scalePct), S3(sq)], "in");
                keys(t3.property("ADBE Opacity"), [tOut - 0.3, tOut], [100, 0], "in");
            }
            span(L, tIn, tOut);
            phones.push(L);
            var pw0 = L.source.width * scalePct / 100, ph0 = L.source.height * scalePct / 100;
            box("device", L.name, pos[0], pos[1], pw0 * 0.86, Math.min(ph0, (pos[1] + ph0 / 2 > H ? (H - (pos[1] - ph0 / 2)) * 2 : ph0)), tIn + ia, tOut);
            // arka parıltı (marka mor)
            if (o.glow !== false) {
                var g = shapeLayer(L.name + "_glow");
                var gv = addGroup(g); ell(gv, 900 * s * scalePct / 31); fill(gv, COL.primary);
                var gb = fx(g, "ADBE Box Blur2"); gb.property(1).setValue(180 * s); gb.property(2).setValue(3);
                tr(g).property("ADBE Position").setValue([pos[0], pos[1] - 120 * s]);
                keys(tr(g).property("ADBE Opacity"), [tIn, tIn + 0.8, tOut - 0.3, tOut], [0, 38, 38, 0], "out");
                span(g, tIn, tOut);
                g.moveAfter(L);
            }
            return L;
        }
        function title(b, tIn, tOut) {
            var just = LY.just, x = LY.textX, i, L;
            var r;
            if (b.kicker) {
                L = txt(b.kicker, FONT.kicker, LY.kickerSize * s, COL.muted, 320, just);
                r = fitAnchor(L, LY.maxW, just);
                tr(L).property("ADBE Position").setValue([x, LY.kickerY * (V ? s : 1)]);
                animText(L, tIn, tOut, 20 * s);
                textBox(b.kicker, r, just, x, LY.kickerY * (V ? s : 1), tIn, tOut);
            }
            for (i = 0; i < b.title.length; i++) {
                L = txt(b.title[i], FONT.display, LY.titleSize * s, "#FFFFFF", -25, just);
                r = fitAnchor(L, LY.maxW, just);
                tr(L).property("ADBE Position").setValue([x, LY.lineY[i]]);
                animText(L, tIn + 0.08 + (i + 1) * STG * 1.6, tOut);
                textBox(b.title[i], r, just, x, LY.lineY[i], tIn, tOut);
            }
            // başlık bloğunun alt sınırı (pill akışı vb. bunun altına yerleşir)
            return LY.lineY[b.title.length - 1] + LY.titleSize * s * 0.6;
        }
        function tapRing(ph, tAbs, mx, my) {
            var ring = shapeLayer("tap_ring");
            var v = addGroup(ring); ell(v, 240); stroke(v, "#FFFFFF", 12, 100);
            ring.threeDLayer = true;
            ring.setParentWithJump(ph); // #14: telafi yok (telefonun t=0 eğimi halkaya geçmesin)
            tr(ring).property("ADBE Position").setValue([mx, my, -2]);
            keys(tr(ring).property("ADBE Scale"), [tAbs, tAbs + 12 * f1], [[30, 30, 100], [170, 170, 100]], "out");
            keys(tr(ring).property("ADBE Opacity"), [tAbs, tAbs + 2 * f1, tAbs + 12 * f1], [0, 90, 0], "out");
            span(ring, tAbs, tAbs + 14 * f1);
            var dot = shapeLayer("tap_dot");
            v = addGroup(dot); ell(v, 150); fill(v, "#FFFFFF", 100);
            dot.threeDLayer = true;
            dot.setParentWithJump(ph);
            tr(dot).property("ADBE Position").setValue([mx, my, -1]);
            keys(tr(dot).property("ADBE Scale"), [tAbs - 3 * f1, tAbs, tAbs + 8 * f1], [[60, 60, 100], [100, 100, 100], [120, 120, 100]], "out");
            keys(tr(dot).property("ADBE Opacity"), [tAbs - 3 * f1, tAbs, tAbs + 8 * f1], [0, 45, 0], "out");
            span(dot, tAbs - 3 * f1, tAbs + 9 * f1);
            sfx("ui_tap", tAbs, -6);
        }
        function pos2(p) { return V ? p.v : p.l; }
        function tintOpts(u, o) {
            o = o || {};
            if (u.dark) { o.tint = COL.dark; o.tintOpacity = 72; }
            return o;
        }
        function wid(w) { return V ? w.v : w.l; }

        function uiCard(u, t, tOut) {
            var p = pos2(u.pos), w = wid(u.w) * (V ? s : 1), pad = 40 * s;
            var rowH = 64 * s, h = pad * 2 + 46 * s + u.rows.length * rowH;
            var ctrl = glass(w, h, GL.radius1080 * s, p[0], p[1], t, tOut, tintOpts(u, { name: "card" }));
            var k = txt(u.kicker, FONT.kicker, 24 * s, COL.primarySoft, 260, "L");
            fitAnchor(k, w - pad * 2, "L");
            child(k, ctrl, -w / 2 + pad, -h / 2 + pad + 12 * s);
            var spark = shapeLayer("spark");
            var sv = addGroup(spark); ell(sv, 14 * s); fill(sv, COL.spark);
            child(spark, ctrl, w / 2 - pad - 7 * s, -h / 2 + pad + 12 * s);
            keys(tr(spark).property("ADBE Scale"), [t + 0.2, t + 0.45, t + 0.7], [[0, 0], [160, 160], [100, 100]], "out");
            for (var i = 0; i < u.rows.length; i++) {
                var ry = -h / 2 + pad + 46 * s + rowH * (i + 0.5) + 8 * s, td = t + 0.25 + i * 0.12;
                var a = txt(u.rows[i][0], FONT.bodyStrong, 30 * s, COL.muted, 0, "L");
                fitAnchor(a, 0, "L");
                child(a, ctrl, -w / 2 + pad, ry);
                var b = txt(u.rows[i][1], FONT.bodyStrong, 32 * s, "#FFFFFF", -5, "L");
                fitAnchor(b, w - pad * 2 - 190 * s, "L");
                child(b, ctrl, -w / 2 + pad + 190 * s, ry);
                keys(tr(b).property("ADBE Scale"), [td, td + 8 * f1], [[96, 96], [100, 100]], "out");
                if (i < u.rows.length - 1) {
                    var ln = shapeLayer("sep");
                    var lv = addGroup(ln); rr(lv, w - pad * 2, 1.5 * s, 0); fill(lv, "#FFFFFF");
                    child(ln, ctrl, 0, ry + rowH / 2, 10);
                }
            }
            sfx("whoosh_soft", t - 0.08, -14);
            if (u.sfx) sfx(u.sfx, t + 0.3, -10);
        }
        function uiChecklist(u, t, tOut) {
            var p = pos2(u.pos), w = wid(u.w) * (V ? s : 1), pad = 38 * s, rowH = 78 * s;
            var h = pad * 2 + u.items.length * rowH - 20 * s;
            var ctrl = glass(w, h, GL.radius1080 * s, p[0], p[1], t, tOut, tintOpts(u, { name: "check" }));
            for (var i = 0; i < u.items.length; i++) {
                var ry = -h / 2 + pad + rowH * i + (rowH - 20 * s) / 2, tc = t + 0.35 + i * u.interval;
                var L = txt(u.items[i], FONT.bodyStrong, 34 * s, "#FFFFFF", -5, "L");
                fitAnchor(L, w - pad * 2 - 80 * s, "L");
                child(L, ctrl, -w / 2 + pad + 72 * s, ry);
                var ring = shapeLayer("ring");
                var rv = addGroup(ring); ell(rv, 44 * s); stroke(rv, "#FFFFFF", 2.5 * s, 35);
                child(ring, ctrl, -w / 2 + pad + 22 * s, ry);
                checkIcon(ctrl, -w / 2 + pad + 22 * s, ry, tc, 44 * s);
                sfx("tick", tc, -12);
            }
            sfx("whoosh_soft", t - 0.08, -14);
        }
        function uiPill(u, t, tOut, o) {
            o = o || {};
            var p = o.xy || pos2(u.pos), size = (o.size || 32) * s;
            var L = txt(u.text, FONT.bodyStrong, size, "#FFFFFF", -5, "C");
            L.name = "PILLTXT_" + (nGlass + 1);
            var r = fitAnchor(L, 0, "C");
            var dotW = u.dot ? 34 * s : 0, padX = 34 * s;
            var w = r.width + padX * 2 + dotW, h = size * 2.3;
            var go = tintOpts(u, { name: "pill", inFrames: 10, dy: 24 * s, kind: o.kind || "pill" });
            go.fitText = { layer: L.name, extraW: padX * 2 + dotW, h: h };
            if (o.bob === false) go.bob = false;
            var ctrl = glass(w, h, h / 2, p[0], p[1], t, tOut, go);
            L.moveToBeginning(); // metin ölçüm için önce oluştu; camın üstüne al
            child(L, ctrl, dotW / 2, 0); // ortalı: camın genişliği metinle büyüdüğü için iki yandan eşit pay
            if (u.dot) {
                var d = shapeLayer("dot");
                var dv = addGroup(d); ell(dv, 16 * s); fill(dv, COL[u.dot] || u.dot);
                child(d, ctrl, -w / 2 + padX + 8 * s, 0);
                tr(d).property("ADBE Position").expression = "var r = thisComp.layer(\"" + L.name + "\").sourceRectAtTime(time, false);" +
                    " var a = parent.transform.anchorPoint; [a[0] - (r.width + " + (padX * 2 + dotW).toFixed(2) + ") / 2 + " + (padX + 8 * s).toFixed(2) + ", a[1]];";
            }
            if (u.sfx) sfx(u.sfx, t + 0.05, -10);
            return w;
        }
        // Pill genişliği/yüksekliği (uiPill ile aynı formül) — yerleşimi oluşturmadan önce hesaplamak için
        function pillSize(text, size, dot) {
            var L = txt(text, FONT.bodyStrong, size * s, "#FFFFFF", -5, "L");
            var r = fitAnchor(L, 0, "L");
            L.remove();
            return [r.width + 68 * s + (dot ? 34 * s : 0), size * s * 2.3];
        }
        // Kural (layout-rules.md #4/#5): pill grubu = ölçülen genişliklerle akış; satırlar "L" ise metin kolonuna
        // (textX) yaslanır, "C" ise grup olarak ortalanır; eşit boşluk, aynı satır aynı hareket fazı.
        function flowPills(texts, t, tOut, x0, y0, just, maxW, size, stagger) {
            var gap = 18 * s, rowGap = 16 * s, rows = [[]], ws = [], i, h = 0, rw = 0;
            for (i = 0; i < texts.length; i++) {
                var sz = pillSize(texts[i], size, false);
                ws.push(sz[0]); h = sz[1];
                if (rw + sz[0] > maxW && rows[rows.length - 1].length) { rows.push([]); rw = 0; }
                rows[rows.length - 1].push(i); rw += sz[0] + gap;
            }
            var k = 0, ri, ci;
            for (ri = 0; ri < rows.length; ri++) {
                var row = rows[ri], tot = -gap;
                for (ci = 0; ci < row.length; ci++) tot += ws[row[ci]] + gap;
                var x = just === "C" ? x0 - tot / 2 : x0, y = y0 + h / 2 + ri * (h + rowGap);
                for (ci = 0; ci < row.length; ci++) {
                    var ii = row[ci];
                    uiPill({ text: texts[ii] }, t + k * stagger, tOut, { xy: [x + ws[ii] / 2, y], size: size, bob: false });
                    sfx("pop", t + k * stagger, -20);
                    x += ws[ii] + gap; k++;
                }
            }
            return y0 + rows.length * (h + rowGap) - rowGap; // alt sınır
        }
        function uiNotify(u, t, tOut) {
            var p = pos2(u.pos), w = wid(u.w) * (V ? s : 1), step = wid(u.step) * (V ? s : 1), h = step - 18 * s, pad = 28 * s;
            for (var i = 0; i < u.items.length; i++) {
                var it = u.items[i], tn = t + i * u.gap, y = p[1] + i * step;
                var ctrl = glass(w, h, 30 * s, p[0], y, tn, tOut, { name: "notify", dy: -90 * s, inFrames: 12 });
                var ic = shapeLayer("icon");
                var iv = addGroup(ic); rr(iv, 62 * s, 62 * s, 18 * s); fill(iv, COL.warning);
                child(ic, ctrl, -w / 2 + pad + 31 * s, 0);
                var bang = txt("!", FONT.display, 40 * s, "#FFFFFF", 0, "C");
                fitAnchor(bang, 0, "C");
                child(bang, ctrl, -w / 2 + pad + 31 * s, 0);
                var a = txt(it[0], FONT.bodyStrong, 30 * s, "#FFFFFF", -5, "L");
                fitAnchor(a, w - 330 * s, "L");
                child(a, ctrl, -w / 2 + pad + 86 * s, -17 * s);
                var b = txt(it[1], FONT.body, 24 * s, COL.muted, 0, "L");
                fitAnchor(b, w - 330 * s, "L");
                child(b, ctrl, -w / 2 + pad + 86 * s, 19 * s);
                var c = txt(it[2], FONT.bodyStrong, 28 * s, COL.warning, 0, "R");
                fitAnchor(c, 0, "R");
                child(c, ctrl, w / 2 - pad, 0);
                sfx("ui_ding", tn + 0.1, -10 - i * 2);
            }
        }

        // --- logo açılışı: kullanıcının shape logosu + kendi animasyonu (references/logo-reveal.md) ----------------
        // brand.logoShapes = { aep, comp, layers:[çizgi, dolgu], center, size, textColor, keep:[korunacak renkler],
        //                      formed: logonun tamamlandığı sn, exit: { v:[x,y], l:[x,y] }, exitScale, helmet:[x,y] }
        function hexNear(c, hex) {
            var h = emHex(hex);
            return Math.abs(c[0] - h[0]) + Math.abs(c[1] - h[1]) + Math.abs(c[2] - h[2]) < 0.12;
        }
        function recolor(g, LS) {
            for (var i = 1; i <= g.numProperties; i++) {
                var p = g.property(i);
                if (p.matchName === "ADBE Vector Fill Color" || p.matchName === "ADBE Vector Stroke Color") {
                    var c = p.value, keep = false;
                    for (var k = 0; k < (LS.keep || []).length; k++) if (hexNear(c, LS.keep[k])) keep = true;
                    if (!keep) { var nc = emHex(LS.textColor); p.setValue([nc[0], nc[1], nc[2], 1]); }
                } else if (p.numProperties > 0) recolor(p, LS);
            }
        }
        function logoShapes(t0, t1) {
            var LS = P.brand.logoShapes;
            app.beginSuppressDialogs();
            var impF = app.project.importFile(new ImportOptions(new File(EP.fsName + "/" + LS.aep)));
            app.endSuppressDialogs(false);
            var srcC = null, i;
            for (i = 1; i <= app.project.numItems; i++) {
                var it = app.project.item(i);
                if (it instanceof CompItem && it.name === LS.comp && it.parentFolder === impF) srcC = it;
            }
            if (!srcC) throw new Error("logo comp yok: " + LS.comp);
            var Ls = [];
            for (i = LS.layers.length - 1; i >= 0; i--) { // dolgu önce kopyalanır → çizgi üstte kalır
                srcC.layer(LS.layers[i]).copyToComp(comp);
                // copyToComp kopyayı 1. sıraya koymayabilir → adla bul, hemen yeniden adlandır (sonraki arama karışmasın)
                var cp = null;
                for (var ci3 = 1; ci3 <= comp.numLayers; ci3++) if (comp.layer(ci3).name === LS.layers[i]) cp = comp.layer(ci3);
                if (!cp) throw new Error("logo kopyası bulunamadı: " + LS.layers[i]);
                cp.name = "LOGO_" + (i === 0 ? "stroke" : "fill");
                cp.moveToBeginning();
                Ls.push(cp);
            }
            impF.remove();
            // QA: dışarıdan gelip işlenmemiş katman kalmasın (ör. logo çizgi katmanı hook'un üstünde kalır)
            for (var qi = 1; qi <= comp.numLayers; qi++)
                for (var qj = 0; qj < LS.layers.length; qj++)
                    if (comp.layer(qi).name === LS.layers[qj]) log("QA yabancı katman: '" + LS.layers[qj] + "' işlenmeden kaldı");
            var lw = LY.logoW * s, sc = lw / LS.size[0] * 100, cy = CY - (V ? 40 * s : 0);
            var ex = V ? LS.exit.v : LS.exit.l, exS = sc * (LS.exitScale || 0.2), fm = LS.formed || 1.45;
            var tA = t0 + fm + 0.3, tB = tA + 0.13, tC = tB + 0.28;
            for (i = 0; i < Ls.length; i++) {
                var L = Ls[i];
                L.startTime = t0;                     // kullanıcının key'leri olduğu gibi kayar
                recolor(L.property("ADBE Root Vectors Group"), LS);
                tr(L).property("ADBE Anchor Point").setValue(LS.center);
                // Intro-2 hareketi: bekle → hafif büyü (anticipation) → küçülerek köşeye/başlığa uç → sön
                keys(tr(L).property("ADBE Position"), [tA, tB, tC], [[CX, cy], [CX + 40 * s, cy + 18 * s], ex], "in");
                keys(tr(L).property("ADBE Scale"), [tA, tB, tC], [[sc, sc], [sc * 1.07, sc * 1.07], [exS, exS]], "in");
                if (tr(L).property("ADBE Opacity").numKeys === 0 || i === 0) keys(tr(L).property("ADBE Opacity"), [tC - 0.04, tC + 0.12], [100, 0], "in");
                L.motionBlur = true;
                span(L, t0, Math.min(t1, tC + 0.15));
            }
            box("logo", "logo", CX, cy, lw, lw * LS.size[1] / LS.size[0], t0, tA);
            // baret parıltısı (pop anında)
            if (LS.helmet) {
                var hx = CX + (LS.helmet[0] - LS.center[0]) * sc / 100, hy = cy + (LS.helmet[1] - LS.center[1]) * sc / 100;
                var hg = shapeLayer("helmet_glow");
                var hv = addGroup(hg); ell(hv, 170 * s); fill(hv, COL.spark);
                var hb = fx(hg, "ADBE Box Blur2"); hb.property(1).setValue(46 * s); hb.property(2).setValue(3);
                hg.blendingMode = BlendingMode.ADD;
                tr(hg).property("ADBE Position").setValue([hx, hy]);
                keys(tr(hg).property("ADBE Opacity"), [t0 + 0.75, t0 + 0.9, t0 + 1.6], [0, 70, 0], "out");
                keys(tr(hg).property("ADBE Scale"), [t0 + 0.75, t0 + 1.6], [[50, 50], [170, 170]], "out");
                span(hg, t0 + 0.7, t0 + 1.7);
                hg.moveAfter(Ls[Ls.length - 1]);
            }
            // SFX logo animasyonunun anlarına: çizim, vurgu pop, detay iniş, nokta sekme, uçuş
            sfx("whoosh_soft", t0, -14);
            sfx("pop", t0 + 0.67, -10);
            sfx("hit", t0 + 1.0, -14);
            sfx("ui_tap", t0 + 1.2, -8);
            sfx("tick", t0 + 1.25, -12);
            sfx("tick", t0 + 1.42, -15);
            sfx("swoosh_fast", tB - 0.05, -12);
        }

        var bi2, b, t0, t1;
        for (bi2 = 0; bi2 < P.beats.length; bi2++) {
            b = P.beats[bi2]; t0 = b.from; t1 = b.to;

            if (b.type === "hook_text") {
                var size = LY.hookSize * s, lineGap = size * 1.12, words = [], li, wi;
                var y0 = CY - (b.lines.length - 1) * lineGap / 2 - (V ? 60 * s : 0), k2 = 0;
                for (li = 0; li < b.lines.length; li++) {
                    var parts = b.lines[li].split(" "), Ls = [], widths = [], total = 0, sp = size * 0.26;
                    for (wi = 0; wi < parts.length; wi++) {
                        var WL = txt(parts[wi], FONT.display, size, "#FFFFFF", -30, "L");
                        var rr0 = fitAnchor(WL, 0, "L");
                        Ls.push(WL); widths.push(rr0.width); total += rr0.width + (wi ? sp : 0);
                    }
                    var xc = (V || LY.just === "C") ? CX - total / 2 : CX - total / 2;
                    for (wi = 0; wi < Ls.length; wi++) {
                        tr(Ls[wi]).property("ADBE Position").setValue([xc, y0 + li * lineGap]);
                        animText(Ls[wi], t0 + 0.15 + k2 * 4 * f1, t1, 36 * s);
                        if (parts[wi] === b.underlineWord) {
                            var ul = emRect(comp, "underline", widths[wi], 9 * s, COL.spark);
                            tr(ul).property("ADBE Position").setValue([xc, y0 + li * lineGap + size * 0.58]);
                            var tu = t0 + 1.35;
                            keys(tr(ul).property("ADBE Scale"), [tu, tu + 9 * f1], [[0, 100], [100, 100]], "out");
                            keys(tr(ul).property("ADBE Opacity"), [t1 - OUT, t1], [100, 0], "in");
                            span(ul, tu, t1);
                            sfx("tick", tu, -8);
                        }
                        xc += widths[wi] + sp;
                        k2++;
                    }
                    box("text", b.lines[li], CX, y0 + li * lineGap, total, size, t0, t1);
                }
                sfx("whoosh_soft", t0, -12);
                sfx("swoosh_fast", t1 - 0.2, -14);

            } else if (b.type === "logo_reveal" && P.brand.logoShapes) {
                logoShapes(t0, t1);

            } else if (b.type === "logo_reveal") { // yedek: PNG logo + glass küre (shape logosu olmayan markalar)
                var lw = LY.logoW * s, logo = comp.layers.add(media(P.brand.logo));
                var lsc = lw / logo.source.width * 100;
                logo.name = "LOGO_reveal";
                tr(logo).property("ADBE Position").setValue([CX, CY]);
                var tl = t0 + 0.45;
                keys(tr(logo).property("ADBE Scale"), [tl, tl + 0.55, t1 - 0.4, t1], [[lsc * 0.86, lsc * 0.86], [lsc, lsc], [lsc * 1.02, lsc * 1.02], [lsc * 1.12, lsc * 1.12]], "out");
                keys(tr(logo).property("ADBE Opacity"), [tl, tl + 0.3, t1 - 0.3, t1], [0, 100, 100, 0], "out");
                var lbl = fx(logo, "ADBE Gaussian Blur 2");
                lbl.property("ADBE Gaussian Blur 2-0003").setValue(1);
                keys(lbl.property("ADBE Gaussian Blur 2-0001"), [tl, tl + 0.5, t1 - 0.3, t1], [24, 0, 0, 16], "out");
                span(logo, tl, t1);
                // baret parıltısı
                var hx = CX + (P.brand.logoHelmet[0] - 0.5) * lw, hy = CY + (P.brand.logoHelmet[1] - 0.5) * lw * logo.source.height / logo.source.width;
                var hg = shapeLayer("helmet_glow");
                var hv = addGroup(hg); ell(hv, 150 * s); fill(hv, COL.spark);
                var hb = fx(hg, "ADBE Box Blur2"); hb.property(1).setValue(40 * s); hb.property(2).setValue(3);
                hg.blendingMode = BlendingMode.ADD;
                tr(hg).property("ADBE Position").setValue([hx, hy]);
                keys(tr(hg).property("ADBE Opacity"), [tl + 0.45, tl + 0.6, tl + 1.3], [0, 85, 0], "out");
                keys(tr(hg).property("ADBE Scale"), [tl + 0.45, tl + 1.3], [[60, 60], [190, 190]], "out");
                span(hg, tl + 0.4, tl + 1.4);
                // glass küre (lensli) → logoya "erir"
                var orbT = t0 + 0.05, orbD = 420 * s;
                var orb = glass(orbD, orbD, orbD / 2, CX, CY, orbT, tl + 0.75, { name: "orb", bob: false, inFrames: 12, dy: 0, scaleAnim: false });
                keys(tr(orb).property("ADBE Scale"), [orbT, orbT + 0.45, tl + 0.75], [[20, 20], [100, 100], [190, 190]], "out");
                // kırılma (glass-ae.md B): küre maskesiyle sınırlı Bulge — CC Lens dışarıyı siyaha boyuyor
                var lensAdj = comp.layers.addSolid([1, 1, 1], "orb_lens", W, H, 1);
                lensAdj.adjustmentLayer = true;
                var bulge = fx(lensAdj, "ADBE Bulge"), rExp = "thisComp.layer(\"" + orb.name + "\").transform.scale[0] / 100 * " + (orbD / 2).toFixed(1) + ";";
                bulge.property(1).expression = rExp;
                bulge.property(2).expression = rExp;
                bulge.property(3).setValue([CX, CY]);
                bulge.property(4).setValue(2.2);
                linkOpacity(lensAdj, orb.name, 100);
                span(lensAdj, orbT, tl + 0.75);
                setMatte(lensAdj, comp.layer(orb.name.replace(/_ctrl$/, "_matte")));
                lensAdj.moveBefore(comp.layer(orb.name.replace(/_ctrl$/, "_blur")));
                // speküler parlama (sol üst)
                var spec = shapeLayer("orb_specular");
                var spv = addGroup(spec);
                spv.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([orbD * 0.34, orbD * 0.11]);
                fill(spv, "#FFFFFF");
                var spb = fx(spec, "ADBE Box Blur2"); spb.property(1).setValue(14 * s); spb.property(2).setValue(3);
                tr(spec).property("ADBE Rotate Z").setValue(-28);
                spec.blendingMode = BlendingMode.SCREEN;
                child(spec, orb, -orbD * 0.16, -orbD * 0.27, 55);
                setMatte(spec, comp.layer(orb.name.replace(/_ctrl$/, "_matte"))); // küre dışına taşmasın
                sfx("riser", tl - 0.65, -12);
                sfx("hit", tl + 0.55, -8);

            } else if (b.type === "feature") {
                title(b, t0, t1);
                var ph = phone(b.mockup, LY.phoneScale, LY.phonePos, t0 + 0.12, t1);
                sfx("whoosh_soft", t0 + 0.05, -12);
                for (var ui = 0; ui < (b.ui || []).length; ui++) {
                    var u = b.ui[ui], ta = t0 + u.at;
                    if (u.type === "tap") tapRing(ph, ta, u.x, u.y);
                    else if (u.type === "card") uiCard(u, ta, t1);
                    else if (u.type === "checklist") uiChecklist(u, ta, t1);
                    else if (u.type === "pill") uiPill(u, ta, t1, { kind: "ui" }); // cihaz üstü overlay: bilinçli
                    else if (u.type === "notify") uiNotify(u, ta, t1);
                    else log("uyarı: bilinmeyen ui " + u.type);
                }

            } else if (b.type === "montage") {
                var titleBottom = title(b, t0, t1);
                var n = b.mockups.length, mi, order = [];
                var ML2 = (LY.montage || {});
                var msc = ML2.scale || (V ? 17 : 13.5), mc = ML2.center || (V ? [CX, 1420 * s] : [1340, 600]), spread = ML2.spread || (V ? 225 * s : 215);
                // dıştan içe oluştur → ortadakiler üstte (yelpaze); hepsi 2D: kesişme yok
                for (mi = 0; mi < n; mi++) order.push(mi);
                order.sort(function (a, c) { return Math.abs(c - (n - 1) / 2) - Math.abs(a - (n - 1) / 2); });
                for (var oi = 0; oi < n; oi++) {
                    mi = order[oi];
                    var off = mi - (n - 1) / 2;
                    phone(b.mockups[mi], msc, [mc[0] + off * spread, mc[1] + Math.abs(off) * 34 * s], t0 + 0.1 + mi * 3 * f1, t1,
                        { rotZ: off * 7, inDur: 0.6, glow: oi === n - 1, drift: false, flat: true });
                }
                // pill'ler başlık bloğunun altında, metin kolonuna hizalı akış
                flowPills(b.pills, t0 + 0.55, t1, LY.textX, titleBottom + (V ? 56 : 48) * s, LY.just, ML2.pillsMaxW || LY.maxW * (V ? 0.92 : 0.62), 28, 0.12);
                sfx("whoosh_soft", t0, -12);

            } else if (b.type === "cta") {
                // Kural (layout-rules.md #6): dikey yığın ölçülerek kurulur (sabit Y yok); boşluklar token'dan.
                var cl = comp.layers.add(media(P.brand.logo)), cw = LY.logoW * s * (V ? 0.92 : 0.8);
                var csc = cw / cl.source.width * 100, ch = cw * cl.source.height / cl.source.width;
                var sSize = (V ? 66 : 60) * s, subSize = (V ? 28 : 26) * s, pSize = V ? 32 : 28, urlSize = (V ? 30 : 26) * s;
                var GAP = { logo: 44 * s, line: 8 * s, sub: 26 * s, pills: 64 * s, url: 30 * s };
                var stores = P.brand.cta.stores, pws = [], pH = 0, si, rowW = -24 * s;
                for (si = 0; si < stores.length; si++) { var psz = pillSize(stores[si], pSize, false); pws.push(psz[0]); pH = psz[1]; rowW += psz[0] + 24 * s; }
                var stackH = ch + GAP.logo + sSize * 2 + GAP.line + GAP.sub + subSize + GAP.pills + pH + GAP.url + urlSize;
                var yy = CY - stackH / 2 - (V ? 40 * s : 0);
                cl.name = "LOGO_cta";
                tr(cl).property("ADBE Position").setValue([CX, yy + ch / 2]);
                keys(tr(cl).property("ADBE Scale"), [t0, t0 + 0.6], [[csc * 0.9, csc * 0.9], [csc, csc]], "out");
                keys(tr(cl).property("ADBE Opacity"), [t0, t0 + 0.3], [0, 100], "out");
                span(cl, t0, END);
                box("logo", "cta_logo", CX, yy + ch / 2, cw, ch, t0, END);
                yy += ch + GAP.logo;
                var ctaLine = function (str, font, size, hex, track, tIn, dy) {
                    var L = txt(str, font, size, hex, track, "C");
                    var r = fitAnchor(L, W * 0.86, "C");
                    tr(L).property("ADBE Position").setValue([CX, yy + r.height / 2]);
                    animText(L, tIn, null, dy);
                    textBox(str, r, "C", CX, yy + r.height / 2, tIn, END);
                    return r.height;
                };
                yy += ctaLine(P.brand.slogan[0], FONT.display, sSize, "#FFFFFF", -25, t0 + 0.35) + GAP.line;
                yy += ctaLine(P.brand.slogan[1], FONT.display, sSize, COL.muted, -25, t0 + 0.5) + GAP.sub;
                yy += ctaLine(P.brand.subline, FONT.body, subSize, COL.muted, 40, t0 + 0.8, 16 * s) + GAP.pills;
                var px = CX - rowW / 2;
                for (si = 0; si < stores.length; si++) { // aynı satır: bob yok, eşit boşluk, grup ortalı
                    uiPill({ text: stores[si] }, t0 + 1.1 + si * 0.12, END, { xy: [px + pws[si] / 2, yy + pH / 2], size: pSize, bob: false });
                    px += pws[si] + 24 * s;
                }
                yy += pH + GAP.url;
                ctaLine(P.brand.cta.url, FONT.bodyStrong, urlSize, "#FFFFFF", 60, t0 + 1.5, 14 * s);
                sfx("hit", t0 + 0.05, -9);
                sfx("pop", t0 + 1.1, -16);
                // son 0.6 sn siyaha
                var fade = emSolid(comp, "fade_out", "#000000");
                keys(tr(fade).property("ADBE Opacity"), [END - 0.6, END], [0, 100], "io");
                span(fade, END - 0.6, END);
            }
        }

        // --- grain (en üst) + müzik ----------------------------------------------------------
        var grain = comp.layers.addSolid([1, 1, 1], "grain", W, H, 1);
        grain.adjustmentLayer = true;
        var nz = fx(grain, "ADBE Noise");
        nz.property(1).setValue(TH.bg.grain || 3);
        nz.property(2).setValue(0);
        grain.moveToBeginning();

        var mf = new File(EP.fsName + "/" + P.music.file);
        if (AUDIO === "premiere") log("ses: Premiere modu — SFX cue listesi yazılıyor, müzik/VO Premiere'de");
        else if (mf.exists) {
            var mu = app.project.importFile(new ImportOptions(mf));
            mu.parentFolder = audioFolder;
            var ML = comp.layers.add(mu);
            ML.name = "MUSIC";
            ML.startTime = -(P.music.offset || 0);
            var lv = ML.property("ADBE Audio Group").property("ADBE Audio Levels");
            var mdb = P.music.db || -10;
            lv.setValuesAtTimes([END - 1.5, END], [[mdb, mdb], [-48, -48]]);
            if (ML.outPoint > END) ML.outPoint = END;
            ML.moveToEnd();
            log("müzik: " + mf.fsName);
        } else log("uyarı: müzik yok (" + P.music.file + ") — yalnız SFX");

        // tüm görsel katmanlarda motion blur
        for (var li2 = 1; li2 <= comp.numLayers; li2++) {
            var LL = comp.layer(li2);
            if (LL.hasVideo && !LL.adjustmentLayer && !(LL.source && LL.source.mainSource instanceof SolidSource)) {
                try { LL.motionBlur = true; } catch (eM) {}
            }
        }

        app.endUndoGroup();
        qa();

        // --- kaydet + render kuyruğu ---------------------------------------------------------
        var base = slug + "_" + C.format + "_v" + pad3(C.version);
        if (AUDIO === "premiere") {
            var cf = new File(EP.fsName + "/cache/sfx_cues_" + base + ".json"), parts2 = [], ci2;
            for (ci2 = 0; ci2 < CUES.length; ci2++) {
                var cu = CUES[ci2];
                parts2.push('  {"name": "' + cu.name + '", "file": "' + cu.file.replace(/\\/g, "/") + '", "t": ' + cu.t + ', "db": ' + cu.db + '}');
            }
            cf.encoding = "UTF-8";
            cf.open("w");
            cf.write("[\n" + parts2.join(",\n") + "\n]\n");
            cf.close();
            log("sfx cue: " + CUES.length + " → " + cf.fsName);
        }
        var aep = new File(EP.fsName + "/ae/" + base + ".aep");
        if (aep.exists) throw new Error("sürüm zaten var (üzerine yazılmaz): " + aep.fsName);
        var rq = app.project.renderQueue.items.add(comp);
        var om = rq.outputModule(1), tpl = null, best = -1, ti, mb;
        for (ti = 0; ti < om.templates.length; ti++) {
            if (!/H\.264/i.test(om.templates[ti])) continue;
            mb = parseFloat((om.templates[ti].match(/(\d+)\s*Mbps/i) || [0, 0])[1]);
            if (mb > best) { best = mb; tpl = om.templates[ti]; }
        }
        if (tpl) om.applyTemplate(tpl);
        om.file = new File(EP.fsName + "/renders/" + base + (tpl ? ".mp4" : ".mov"));
        app.project.save(aep);

        log("OK " + comp.name + " | " + W + "x" + H + " " + fmt.fps + "fps " + END + " sn | " + comp.numLayers + " katman, " + nGlass + " glass");
        log("aep: " + aep.fsName);
        log("render şablonu: " + (tpl || "(H.264 yok → varsayılan)") + " → " + om.file.fsName);
    } catch (e) {
        log("HATA: " + e.toString() + (e.line ? " (satır " + e.line + ")" : ""));
        try { app.endUndoGroup(); } catch (e2) {}
    }
    writeReport();
    return report.join("\n");
})();
