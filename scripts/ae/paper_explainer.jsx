// paper_explainer.jsx — "Paper Explainer" (em-design-2026 styles.md #11) stilinde, seslendirmeye zamanlı motion anlatı kesiti.
// Girdi (bölüm klasörü): beats.json · media/vo.wav + media/vo.timeline.json · subs/vo.short.srt + subs/vo.words.json
// Çıktı: ae/<slug>_<format>_v###.aep (+ render kuyruğu: renders/<slug>_<format>_v###.mp4) · cache/build_report.txt
// CONFIG: { episode: "<bölüm klasörü mutlak yol>", format: "V1080", version: 1 }
// Beat tipleri: flash_title, counter_ticks, stat_card, race_line, equation, ruler, stamp,
//   photo (full | card, + notes/dim), then_now, timeline, ident, cta, map, map_plates (+ movers, tag), options (+ tag),
//   quote, sign, section, clock;
//   Arşiv Dosyası (styles.md #12): relief_map, dossier, board, split + photo.duotone/darken + overlays (year, num, doc,
//   stat, chips, typed, inkQuote, stamp, credits) + beats.json > tabs (bölüm sekmesi), grain, mapPoints
//   Kinetik Atlas (em-style-kinetic-atlas, beats.json > style "kinetik-atlas"): slam, globe + relief_map ekleri (labs, booms,
//   ring, pins.color/side kutusuz etiket) + overlays (hud, nums, slam, draw, photos)
//   (aşağıda BEAT_FNS). Fotoğraf yolları bölüme göre;
//   "brand/..." ile başlayanlar repo köküne göre. beats.json > captionsUntil: bu VO cümlesinden itibaren altyazı yok.
#include "em_lib.jsx"

(function () {
    var B = emLoadBrand();
    var C = emConfig({ episode: "", format: "V1080", version: 1 });
    var EP = new Folder(C.episode);
    var report = [];
    var reportFile = new File(EP.fsName + "/cache/build_report.txt");

    function log(s) { report.push(s); }
    function writeReport() {
        reportFile.encoding = "UTF-8";
        reportFile.open("w");
        reportFile.write(report.join("\n"));
        reportFile.close();
    }
    function readJSON(rel) {
        var f = new File(EP.fsName + "/" + rel);
        if (!f.exists) throw new Error("dosya yok: " + rel);
        f.encoding = "UTF-8";
        f.open("r");
        var t = f.read();
        f.close();
        return eval("(" + t + ")");
    }
    function pad3(n) { return ("00" + n).slice(-3); }

    try {
        if (!C.episode || !EP.exists) throw new Error("episode klasörü yok: " + C.episode);
        var BEATS = readJSON("beats.json");
        var TL = readJSON("media/vo.timeline.json");
        var WORDS = readJSON("subs/vo.words.json");
        var P = BEATS.palette, F = BEATS.fonts;
        emRequireFonts([F.serif, F.sans, F.sansBold, F.mono].concat(F.serifItalic ? [F.serifItalic] : [])
            .concat(BEATS.style === "kinetik-atlas" ? [F.atlas || "ArchivoExpanded-Black", F.atlasBold || "ArchivoExpanded-Bold", F.impact || "Anton-Regular"] : []));
        var slug = EP.name.replace(/^\d{4}-\d{2}-\d{2}_/, "");

        var fmt = emFormat(C.format, B), s = emScale(fmt), f1 = 1 / fmt.fps;
        var W = fmt.w, H = fmt.h, CX = W / 2;
        // endAfter: video bu VO cümlesinden sonra biter (sonrası kesilir; outro Premiere'de eklenir)
        var END = BEATS.endAfter ? TL[BEATS.endAfter - 1].end + (BEATS.endPad || 0.8) : TL[TL.length - 1].end + 1.0;

        // --- zaman yardımcıları -------------------------------------------------------------
        function S(i) { return TL[i - 1].start; }
        function E(i) { return TL[i - 1].end; }
        // until VO satır sayısını aşarsa (ör. satır metinden çıktı) video sonuna kadar
        // untilWord / startWord: bir VO cümlesini kelimeden ikiye böl (ör. kancanın ilk yarısı şehir planı, ikinci yarısı geniş plan)
        function untilT(b) {
            if (b.untilWord) return wordAt(b.untilWord, S(b.from)) - 0.08;
            return b.until === "end" || b.until > TL.length ? END : S(b.until) - 0.08;
        }
        function beatStart(b) { return b.startWord ? wordAt(b.startWord, S(b.from)) - 0.08 : S(b.from) - 0.06; }
        function wordAt(re, after) {
            var r = new RegExp(re, "i"), k;
            for (k = 0; k < WORDS.length; k++) {
                if (WORDS[k].start >= after - 0.05 && r.test(WORDS[k].word)) return WORDS[k].start;
            }
            log("uyarı: kelime bulunamadı '" + re + "' (" + after.toFixed(2) + " sonrası)");
            return after;
        }

        // --- yeni proje (mevcut projeyi kaydedip kapatır; kaydedilmemiş isimsiz projeye dokunmaz) ---
        // Kaydedilmemiş isimsiz proje yalnızca tamamen bu generator'ın yarım kalmış çıktısıysa atılır
        function onlyOurLeftovers() {
            for (var k = 1; k <= app.project.numItems; k++) {
                var it = app.project.item(k), n = it.name;
                var ours = n === "editmark" || n === "audio" || n === "Solids" || n.indexOf(slug + "_") === 0 ||
                    (it instanceof FootageItem && it.mainSource instanceof SolidSource) ||
                    (it instanceof FootageItem && it.file && /assets[\\\/]sfx|media[\\\/]|brand[\\\/]logo/i.test(it.file.fsName)) ||
                n === "images";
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
        app.beginUndoGroup("em: paper_explainer");

        var comp = emComp(slug + "_" + C.format, fmt, END);
        comp.bgColor = emHex(P.paper);
        var audioFolder = app.project.items.addFolder("audio");

        // --- primitifler ----------------------------------------------------------------------
        function txt(str, font, size, hex, x, y, just, track) {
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
            d.leading = size * 1.05;
            d.justification = just === "L" ? ParagraphJustification.LEFT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY;
            p.setValue(d);
            L.property("ADBE Transform Group").property("ADBE Position").setValue([x, y]);
            return L;
        }
        function rect(name, w, h, hex, x, y, o) {
            o = o || {};
            var L = comp.layers.addShape();
            L.name = name;
            var v = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group");
            var r = v.addProperty("ADBE Vector Shape - Rect");
            r.property("ADBE Vector Rect Size").setValue([w, h]);
            if (o.left) r.property("ADBE Vector Rect Position").setValue([w / 2, 0]);
            if (o.round) r.property("ADBE Vector Rect Roundness").setValue(o.round);
            if (o.stroke) {
                var st = v.addProperty("ADBE Vector Graphic - Stroke");
                st.property("ADBE Vector Stroke Color").setValue(emHex(hex));
                st.property("ADBE Vector Stroke Width").setValue(o.stroke);
            } else {
                v.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(emHex(hex));
            }
            L.property("ADBE Transform Group").property("ADBE Position").setValue([x, y]);
            return L;
        }
        function ellipse(name, d, hex, x, y) {   // d: çap ya da [en, boy]
            var L = comp.layers.addShape();
            L.name = name;
            var v = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group");
            v.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue(d instanceof Array ? d : [d, d]);
            v.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(emHex(hex));
            L.property("ADBE Transform Group").property("ADBE Position").setValue([x, y]);
            return L;
        }
        // Açık path + stroke + trim (vertices comp koordinatında)
        function path(name, pts, hex, width) {
            var L = comp.layers.addShape();
            L.name = name;
            L.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
            var v = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group");
            var sh = new Shape();
            sh.vertices = pts;
            sh.closed = false;
            v.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(sh);
            var st = v.addProperty("ADBE Vector Graphic - Stroke");
            st.property("ADBE Vector Stroke Color").setValue(emHex(hex));
            st.property("ADBE Vector Stroke Width").setValue(width);
            st.property("ADBE Vector Stroke Line Cap").setValue(2);
            st.property("ADBE Vector Stroke Line Join").setValue(2);
            var tr = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Trim");
            return { layer: L, end: tr.property("ADBE Vector Trim End") };
        }
        // Yırtık kenarlı kağıt kart: rect + Turbulent Displace + yumuşak gölge
        function card(name, w, h, x, y) {
            var L = rect(name, w, h, P.card, x, y);
            var fx = L.property("ADBE Effect Parade");
            var td = fx.addProperty("ADBE Turbulent Displace");
            td.property(2).setValue(26);      // Amount (10'da düz kutu gibi durur)
            td.property(3).setValue(4 * s);   // Size → küçük, sık yırtık kenar
            var ds = fx.addProperty("ADBE Drop Shadow");
            ds.property(1).setValue(emHex(P.ink));
            ds.property(2).setValue(45);      // Opacity
            ds.property(4).setValue(12 * s);  // Distance
            ds.property(5).setValue(30 * s);  // Softness
            return L;
        }
        // El yapımı "kaynama": 12 fps titreşim — YALNIZ görselde ve yalnız girişte, `dur` sn içinde sönerek durur.
        // Kural: sürekli sallantı okumayı zorlaştırır → yazıda/çizgide asla.
        function boil(L, amt, t0, dur) {
            L.property("ADBE Transform Group").property("ADBE Position").expression =
                "posterizeTime(12); var u = (time - " + t0.toFixed(3) + ") / " + dur + ";" +
                " (u > 0 && u < 1) ? value + [random(-1,1), random(-1,1)] * " + amt + " * (1 - u) : value;";
        }
        function holdKeys(prop) {
            for (var k = 1; k <= prop.numKeys; k++) {
                prop.setInterpolationTypeAtKey(k, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
            }
        }
        // Stop-motion pop (HOLD keyframe'ler, 2 karede bir adım)
        function popIn(L, t) {
            var sc = L.property("ADBE Transform Group").property("ADBE Scale");
            sc.setValuesAtTimes([t, t + 2 * f1, t + 4 * f1], [[60, 60, 100], [108, 108, 100], [100, 100, 100]]);
            holdKeys(sc);
            L.inPoint = t;
        }
        // Stop-motion yukarı kayarak giriş
        function stepIn(L, t) {
            var pos = L.property("ADBE Transform Group").property("ADBE Position");
            var p = pos.value, dy = 36 * s;
            pos.setValuesAtTimes([t, t + 2 * f1, t + 4 * f1], [[p[0], p[1] + dy], [p[0], p[1] + dy * 0.35], p]);
            holdKeys(pos);
            L.inPoint = t;
        }
        // OUT_FR: sönme süresi (kare). relief_map zincirinde geçici olarak uzar → iki harita sahnesi üst üste erir.
        var OUT_FR = 3;
        function outAt(L, t) {
            var op = L.property("ADBE Transform Group").property("ADBE Opacity");
            op.setValuesAtTimes([t - OUT_FR * f1, t], [100, 0]);
            L.outPoint = t;
        }
        // outAt ama mevcut opaklıktan söner (yarı saydam karartma/hale katmanları; outAt hep 100'e çeker)
        function outAtKeep(L, t) {
            var op = L.property("ADBE Transform Group").property("ADBE Opacity"), v = op.value;
            op.setValuesAtTimes([t - OUT_FR * f1, t], [v, 0]);
            L.outPoint = t;
        }
        function life(layers, t0, t1, mode) {
            for (var k = 0; k < layers.length; k++) {
                if (mode === "pop") popIn(layers[k], t0); else if (mode === "step") stepIn(layers[k], t0); else layers[k].inPoint = t0;
                outAt(layers[k], t1);   // yazı/çizgi/kart: sallantı yok (bkz. boil)
            }
        }
        // Fosforlu kalem: metnin alt yarısına, soldan sağa süpürme (Multiply)
        function marker(target, t, t1) {
            var r = target.sourceRectAtTime(t + 1, false);
            var tp = target.property("ADBE Transform Group").property("ADBE Position").value;
            var padX = 14 * s;
            var L = rect("marker", r.width + padX * 2, r.height * 0.5, P.highlight,
                tp[0] + r.left - padX, tp[1] + r.top + r.height * 0.72, { left: true });
            L.blendingMode = BlendingMode.MULTIPLY;
            L.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-1.2);
            var sc = L.property("ADBE Transform Group").property("ADBE Scale");
            sc.setValuesAtTimes([t, t + 7 * f1], [[0, 100, 100], [100, 100, 100]]);
            emEase(sc, B);
            L.inPoint = t;
            outAt(L, t1);
            L.moveAfter(target); // kalem metnin altında
            sfx("marker", t, -8);
            return L;
        }
        var sfxItems = {};
        function sfx(name, t, db) {
            if (!sfxItems[name]) {
                var f = new File(EM_ROOT.fsName + "/assets/sfx/synth/" + name + ".wav");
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

        // --- fotoğraf primitifleri ------------------------------------------------------------------
        var imgFolder = null, imgItems = {};
        function item(rel) {
            if (!imgItems[rel]) {
                var f = new File((/^brand\//.test(rel) ? EM_ROOT.fsName : EP.fsName) + "/" + rel);
                if (!f.exists) throw new Error("görsel yok: " + rel);
                if (!imgFolder) imgFolder = app.project.items.addFolder("images");
                imgItems[rel] = app.project.importFile(new ImportOptions(f));
                imgItems[rel].parentFolder = imgFolder;
            }
            return imgItems[rel];
        }
        // crop = [x0,y0,x1,y1] (0–1); anchor kırpılan alanın ortasında → ölçek/konum kırpığa göre
        function photo(rel, crop) {
            var it = item(rel), L = comp.layers.add(it), c = crop || [0, 0, 1, 1];
            var x0 = c[0] * it.width, y0 = c[1] * it.height, x1 = c[2] * it.width, y1 = c[3] * it.height;
            L.name = "img_" + rel.replace(/^.*\//, "");
            if (crop) {
                var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape();
                sh.vertices = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
                sh.closed = true;
                m.property("ADBE Mask Shape").setValue(sh);
            }
            L.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([(x0 + x1) / 2, (y0 + y1) / 2]);
            return { layer: L, w: x1 - x0, h: y1 - y0 };
        }
        // Tam ekran (cover) + yavaş itme. focusX: kırpığın hangi yatay noktası ekran ortasına gelsin (0–1).
        function fullPhoto(rel, t0, t1, o) {
            o = o || {};
            var p = photo(rel, o.crop), k = Math.max(W / p.w, H / p.h) * 100;
            var span = p.w * k / 100, fx = o.focusX === undefined ? 0.5 : o.focusX;
            var dx = Math.max(-(span - W) / 2, Math.min((span - W) / 2, (0.5 - fx) * span));
            var tr = p.layer.property("ADBE Transform Group");
            tr.property("ADBE Position").setValue([CX + dx, H / 2]);
            var push = o.push || 1.06;
            tr.property("ADBE Scale").setValuesAtTimes([t0, t1], [[k, k, 100], [k * push, k * push, 100]]);
            p.layer.inPoint = t0;
            outAt(p.layer, t1);
            p.layer.moveBefore(vig);
            return p.layer;
        }
        // Basılı fotoğraf kartı: beyaz kenar + bant + gölge, eğik, stop-motion pop, yavaş büyüme, 12 fps kaynama.
        function printPhoto(rel, t0, t1, o) {
            o = o || {};
            var x = o.pos ? o.pos[0] * s : CX, y = o.pos ? o.pos[1] * s : 760 * s;
            var p = photo(rel, o.crop), k = (o.w || 820) * s / p.w;
            if (p.h * k > (o.maxH || 900) * s) k = (o.maxH || 900) * s / p.h;
            var pw = p.w * k, ph = p.h * k, bd = (o.border || 22) * s;
            var frame = rect("print_" + p.layer.name, pw + bd * 2, ph + bd * 2, P.card, x, y);
            var ds = frame.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
            ds.property(1).setValue(emHex(P.ink));
            ds.property(2).setValue(40);
            ds.property(4).setValue(10 * s);
            ds.property(5).setValue(26 * s);
            p.layer.property("ADBE Transform Group").property("ADBE Position").setValue([x, y]);
            p.layer.property("ADBE Transform Group").property("ADBE Scale").setValue([k * 100, k * 100, 100]);
            var tapes = [], tw = Math.min(150 * s, pw * 0.35), side;
            for (side = -1; side <= 1; side += 2) {
                var tp = rect("tape", tw, 40 * s, "#F1E6BE", x + side * (pw / 2 - tw * 0.2), y - ph / 2 - bd * 0.4);
                tp.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(side * 32);
                tp.property("ADBE Transform Group").property("ADBE Opacity").setValue(78);
                tapes.push(tp);
            }
            var nul = comp.layers.addNull();
            nul.name = "print_ctrl";
            nul.property("ADBE Transform Group").property("ADBE Position").setValue([x, y]);
            var parts = [frame, p.layer].concat(tapes), i, pp;
            var na = nul.property("ADBE Transform Group").property("ADBE Anchor Point").value;
            for (i = 0; i < parts.length; i++) {
                // setParentWithJump değerleri DEĞİŞTİRMEZ → konum ebeveyn uzayında verilmeli: dünya − null konumu + null anchor
                // (dünya koordinatı verilirse kartlar (x,y) kadar sağ-alta kaçar)
                pp = parts[i].property("ADBE Transform Group").property("ADBE Position");
                pp.setValue([pp.value[0] - x + na[0], pp.value[1] - y + na[1]]);
                parts[i].setParentWithJump(nul);   // .parent = … t=0 ölçeğini telafi eder (em-ae-bridge kuralı)
                parts[i].inPoint = t0;
                // opacity: soluk arka plan belgesi (dossier madde kartı); null opaklığı çocuklara geçmez → parça başına
                if (o.opacity !== undefined) {
                    parts[i].property("ADBE Transform Group").property("ADBE Opacity").setValue(o.opacity);
                    outAtKeep(parts[i], t1);
                } else outAt(parts[i], t1);
            }
            p.layer.moveAfter(tapes[0]);   // sıra: bantlar > fotoğraf > beyaz kenar
            frame.moveAfter(p.layer);
            nul.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(o.rot === undefined ? -2.5 : o.rot);
            popIn(nul, t0);
            var sc = nul.property("ADBE Transform Group").property("ADBE Scale");
            sc.setValueAtTime(t1, [104, 104, 100]);
            sc.setInterpolationTypeAtKey(3, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.LINEAR);
            boil(nul, 1.6 * s, t0, 0.5);   // fotoğraf "masaya düşer", yarım saniyede durulur
            nul.outPoint = t1;
            sfx("paper", t0, -10);
            return { w: pw + bd * 2, h: ph + bd * 2, x: x, y: y, layer: p.layer };
        }
        // Yıl/etiket: üst-sol mono etiket + fosforlu kalem (mat zeminde mürekkep okunmaz → tagBox)
        function tag(text, t0, t1, markAt) {
            if (GROUND === "mat") return tagBox(text, t0, t1);
            var L = txt(text, F.mono, 72 * s, P.ink, 110 * s, 330 * s, "L", 60);
            life([L], t0, t1, "step");
            marker(L, markAt === undefined ? t0 + 0.2 : markAt, t1);
            return L;
        }
        // Zemin varyantı "mat" (kesim matı): yeşil-gri mat + ince ızgara + her 5 hücrede kalın çizgi + üst kenarda cetvel
        // sayıları. Referans: kesim matı üstünde kağıttan kesik şekiller → kağıt temasının
        // ikinci zemini; yalnız kart/fotoğraf beat'lerinin arkasında (mürekkep yazı mat üstünde okunmaz). Sallantı yok.
        var GROUND = null;
        function groundMat(t0, t1) {
            var step = 60 * s, parts = [], x, y, k;
            parts.push(rect("mat", W, H, P.mat || "#2F4A42", CX, H / 2));
            function grid(name, every, width, op) {
                var g = comp.layers.addShape(), root = g.property("ADBE Root Vectors Group"), sh;
                g.name = name;
                g.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
                function line(a, z) {
                    sh = new Shape(); sh.vertices = [a, z]; sh.closed = false;
                    root.addProperty("ADBE Vector Group").property("ADBE Vectors Group")
                        .addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(sh);
                }
                for (x = step * every; x < W; x += step * every) line([x, 0], [x, H]);
                for (y = step * every; y < H; y += step * every) line([0, y], [W, y]);
                var st = root.addProperty("ADBE Vector Graphic - Stroke");
                st.property("ADBE Vector Stroke Color").setValue(emHex(P.matLine || "#6E8F84"));
                st.property("ADBE Vector Stroke Width").setValue(width);
                g.property("ADBE Transform Group").property("ADBE Opacity").setValue(op);
                return g;
            }
            parts.push(grid("mat_grid", 1, 1.5 * s, 45), grid("mat_grid5", 5, 3 * s, 70));
            for (k = 1; k * step * 5 < W; k++) {
                parts.push(txt(String(k * 5), F.mono, 22 * s, P.matLine || "#6E8F84", k * step * 5, 250 * s, "C", 60));
            }
            life(parts, t0, t1);
        }
        // Koyu harita üstünde etiket: Multiply kalem koyu zeminde kaybolur → vurgu renkli kutu + mürekkep yazı (harita callout dili)
        function tagBox(text, t0, t1) {
            var L = txt(text, F.mono, 60 * s, P.ink, 110 * s, 330 * s, "L", 60);
            var r = L.sourceRectAtTime(t0 + 0.1, false);
            var bg = rect("tagbox_bg", r.width + 40 * s, r.height + 30 * s, B.color.accent,
                110 * s + r.left + r.width / 2, 330 * s + r.top + r.height / 2);
            bg.moveAfter(L);
            life([L, bg], t0, t1, "step");
            return L;
        }
        // Basılı kart / tam ekran fotoğraf üstünde not (Vox tarzı işaretli fotoğraf): fosforlu çerçeve + etiket, ya da
        // ölçü çizgisi. spec: notes:[{ box:[x0,y0,x1,y1], label, at, below }], dim:{ x, y0, y1, label, at }
        // (kesirler kırpılmış alana göre, 0–1). Not, görsel katmana bağlanır → yavaş itme ve kart eğimiyle birlikte gider;
        // ara null ölçeği 1/k → çizgi kalınlığı ve yazı ekranda sabit. Çizgi girişte çizilir, sonra sabit (sallantı yok).
        function photoNotes(L, rel, crop, b, t0, t1) {
            var it = item(rel), c = crop || [0, 0, 1, 1];
            var ox = c[0] * it.width, oy = c[1] * it.height, cw = (c[2] - c[0]) * it.width, ch = (c[3] - c[1]) * it.height;
            var k = L.property("ADBE Transform Group").property("ADBE Scale").valueAtTime(t0 + 0.2, false)[0] / 100;
            var accent = B.color.accent, i;
            function at(w) { return w ? Math.max(wordAt(w, S(b.from)), t0 + 0.3) : t0 + 0.4; }
            function shadowed(Lr) {
                var ds = Lr.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
                ds.property(1).setValue(emHex(P.ink));
                ds.property(2).setValue(70);
                ds.property(4).setValue(0);
                ds.property(5).setValue(14 * s);
            }
            function label(text, x, y, t) {   // vurgu renginde kutu + mürekkep yazı (map callout ile aynı dil)
                var tx = txt(text, F.sansBold, 40 * s, P.ink, x, y);
                var r = tx.sourceRectAtTime(t + 0.1, false);
                var bg = rect("note_bg", r.width + 40 * s, r.height + 28 * s, accent, x + r.left + r.width / 2, y + r.top + r.height / 2);
                bg.moveAfter(tx);
                return [tx, bg];
            }
            function mount(parts, cx, cy, t) {
                var nul = comp.layers.addNull();
                nul.name = "note_ctrl";
                var na = nul.property("ADBE Transform Group").property("ADBE Anchor Point").value, q, pp;
                for (q = 0; q < parts.length; q++) {
                    pp = parts[q].property("ADBE Transform Group").property("ADBE Position");
                    pp.setValue([pp.value[0] + na[0], pp.value[1] + na[1]]);
                    parts[q].setParentWithJump(nul);
                    parts[q].inPoint = t;
                    outAt(parts[q], t1);
                }
                nul.property("ADBE Transform Group").property("ADBE Position").setValue([ox + cx * cw, oy + cy * ch]);
                nul.property("ADBE Transform Group").property("ADBE Scale").setValue([100 / k, 100 / k, 100]);
                nul.setParentWithJump(L);   // değerler görsel katmanın (piksel) uzayında
                nul.inPoint = t0; nul.outPoint = t1;
            }
            for (i = 0; b.notes && i < b.notes.length; i++) {
                var n = b.notes[i], tn = at(n.at), bw = (n.box[2] - n.box[0]) * cw * k, bh = (n.box[3] - n.box[1]) * ch * k, bx;
                if (n.ring) {   // ring: kırmızı el çizimi halka (Arşiv Dosyası — belgedeki satırı işaretler; circled ile aynı çizim)
                    var rp = [], q, ang, qq;
                    for (q = 0; q <= 40; q++) {
                        ang = -1.9 + q / 40 * 2 * Math.PI * 1.08; qq = 1 + 0.04 * Math.sin(q * 0.7) - 0.03 * q / 40;
                        rp.push([Math.cos(ang) * (bw / 2 + 24 * s) * qq, Math.sin(ang) * (bh / 2 + 20 * s) * qq]);
                    }
                    bx = path("note_ring", rp, P.warn, 9 * s).layer;
                } else bx = rect("note_box", bw, bh, accent, 0, 0, { stroke: 7 * s, round: 12 * s });
                var tr = bx.property("ADBE Root Vectors Group").property("ADBE Vector Filter - Trim") ?
                    bx.property("ADBE Root Vectors Group").property("ADBE Vector Filter - Trim").property("ADBE Vector Trim End") :
                    bx.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Trim").property("ADBE Vector Trim End");
                tr.setValuesAtTimes([tn, tn + 0.35], [0, 100]);
                emEase(tr, B);
                shadowed(bx);
                var ly = n.below ? bh / 2 + 70 * s : -bh / 2 - 44 * s, parts = [bx];
                if (n.label) {
                    var lb = label(n.label, 0, ly, tn);
                    popIn(lb[0], tn + 0.3); popIn(lb[1], tn + 0.3);
                    parts = parts.concat(lb);
                }
                mount(parts, (n.box[0] + n.box[2]) / 2, (n.box[1] + n.box[3]) / 2, tn);
                if (n.label) { parts[1].inPoint = tn + 0.3; parts[2].inPoint = tn + 0.3; }
                sfx("marker", tn, -10);
            }
            if (b.dim) {
                var d = b.dim, td = at(d.at), hh = (d.y1 - d.y0) * ch * k / 2, tk = 26 * s;
                var ln = path("dim_line", [[0, -hh], [0, hh]], accent, 6 * s);
                var c0 = path("dim_cap", [[-tk, -hh], [tk, -hh]], accent, 6 * s);
                var c1 = path("dim_cap", [[-tk, hh], [tk, hh]], accent, 6 * s);
                ln.end.setValuesAtTimes([td, td + 0.5], [0, 100]);
                emEase(ln.end, B);
                c0.end.setValue(100);
                c1.end.setValuesAtTimes([td + 0.45, td + 0.5], [0, 100]);
                shadowed(ln.layer); shadowed(c0.layer); shadowed(c1.layer);
                var dl = label(d.label, 0, 14 * s, td);
                popIn(dl[0], td + 0.5); popIn(dl[1], td + 0.5);
                mount([ln.layer, c0.layer, c1.layer].concat(dl), d.x, (d.y0 + d.y1) / 2, td);
                dl[0].inPoint = td + 0.5; dl[1].inPoint = td + 0.5;
                sfx("marker", td, -10);
                sfx("pop", td + 0.5, -8);
            }
        }
        // Parçaları origin (0,0) etrafında çizilmiş bir grubu null'a bağlar; null sonra hareket ettirilir.
        // setParentWithJump değer değiştirmez → konum null uzayına çevrilir: pp + null anchor (em-ae-bridge kuralı)
        function rig(name, parts) {
            var nul = comp.layers.addNull();
            nul.name = name;
            nul.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
            var na = nul.property("ADBE Transform Group").property("ADBE Anchor Point").value, i, pp;
            for (i = 0; i < parts.length; i++) {
                pp = parts[i].property("ADBE Transform Group").property("ADBE Position");
                pp.setValue([pp.value[0] + na[0], pp.value[1] + na[1]]);
                parts[i].setParentWithJump(nul);
            }
            return nul;
        }
        // Comp koordinatında çizilmiş parçaları (cx, cy)'de duran bir null'a bağlar (görünüm değişmez); null'ı ölçeklemek/
        // döndürmek grubu kendi merkezi etrafında oynatır (rig'in origin'li çiziminden farkı).
        function rigAt(name, parts, cx, cy) {
            var nul = comp.layers.addNull();
            nul.name = name;
            var na = nul.property("ADBE Transform Group").property("ADBE Anchor Point").value, i, pp;
            for (i = 0; i < parts.length; i++) {
                pp = parts[i].property("ADBE Transform Group").property("ADBE Position");
                pp.setValue([pp.value[0] - cx + na[0], pp.value[1] - cy + na[1]]);
                parts[i].setParentWithJump(nul);
            }
            nul.property("ADBE Transform Group").property("ADBE Position").setValue([cx, cy]);
            return nul;
        }
        function arr2(a) {   // ES3: JSON yok → ifade içine [[x,y],...] / [n,...] yaz
            var o = [], i;
            for (i = 0; i < a.length; i++) o.push(a[i] instanceof Array ? "[" + a[i][0].toFixed(1) + "," + a[i][1].toFixed(1) + "]" : a[i].toFixed(1));
            return "[" + o.join(",") + "]";
        }
        // Ok: gövde + uç, Trim ile çizilerek girer (yalnız girişte; sonra sabit)
        function arrow(name, x0, y0, x1, y1, hex, width, t, t1) {
            var dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy), ux = dx / l, uy = dy / l, hs = 34 * s;
            var body = path(name, [[x0, y0], [x1, y1]], hex, width);
            var head = path(name + "_head", [[x1 - ux * hs - uy * hs * 0.8, y1 - uy * hs + ux * hs * 0.8], [x1, y1],
                [x1 - ux * hs + uy * hs * 0.8, y1 - uy * hs - ux * hs * 0.8]], hex, width);
            body.end.setValuesAtTimes([t, t + 0.45], [0, 100]);
            emEase(body.end, B);
            head.end.setValuesAtTimes([t + 0.4, t + 0.5], [0, 100]);
            life([body.layer, head.layer], t, t1);
            sfx("marker", t, -12);
        }

        // options.style "strike" — çizgili fiş kartı: mavi satır çizgileri + kırmızı kenar çizgisi, maddeler büyük serif;
        // "yok" denen şey kelimesinde kırmızı kalemle üstü çizilir, yanında mono not ("→ 1923"). items: [{text, at, strikeAt, note}]
        // Düz beyaz kutulu liste tekdüze durur → editoryal üstü çizili liste.
        function optionsStrike(b) {
            var t0 = S(b.from) - 0.06, t1 = untilT(b), n = b.items.length, lh = 190 * s, k;
            var ch = n * lh + 220 * s, cy = (b.cy || 960) * s, top = cy - ch / 2, left = CX - 460 * s;
            var paper = rect("index_card", 920 * s, ch, P.card, CX, cy);
            var ds = paper.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
            ds.property(1).setValue(emHex(P.ink)); ds.property(2).setValue(45); ds.property(4).setValue(12 * s); ds.property(5).setValue(30 * s);
            var parts = [paper], ly;
            for (ly = top + 150 * s; ly < top + ch - 20 * s; ly += 95 * s) {
                var rl = path("card_rule", [[left + 30 * s, ly], [left + 890 * s, ly]], "#A9C1DD", 2.5 * s);
                rl.end.setValue(100); parts.push(rl.layer);
            }
            var mg = path("card_margin", [[left + 120 * s, top + 20 * s], [left + 120 * s, top + ch - 20 * s]], P.warn, 3 * s);
            mg.end.setValue(100); parts.push(mg.layer);
            if (b.header) parts.push(txt(b.header, F.mono, 34 * s, P.muted, left + 150 * s, top + 95 * s, "L", 200));
            // parça başına pop, (0,0)'da konumlu çizgi katmanlarını comp köşesine göre ölçekler → kart merkezli null pop
            var cn = rigAt("index_ctrl", parts, CX, cy), q;
            for (q = 0; q < parts.length; q++) { parts[q].inPoint = t0; outAt(parts[q], t1); }
            popIn(cn, t0); cn.outPoint = t1;
            sfx("paper", t0, -10);
            for (k = 0; k < n; k++) {
                var it = b.items[k], y = top + 150 * s + (k + 0.5) * lh + 30 * s;
                var ta = it.at ? Math.max(wordAt(it.at, S(b.from)), t0 + 0.15) : t0 + 0.2 + k * 0.4;
                var L = txt(it.text, F.serif, 108 * s, P.ink, left + 150 * s, y, "L");
                life([L], ta, t1, "step");
                var r = L.sourceRectAtTime(ta + 0.1, false), x0 = left + 150 * s + r.left - 14 * s, x1 = left + 150 * s + r.left + r.width + 14 * s;
                var ym = y + r.top + r.height * 0.58;
                var tsk = it.strikeAt ? Math.max(wordAt(it.strikeAt, S(b.from)), ta + 0.2) : ta + 0.45;
                var st = path("strike", [[x0, ym + 6 * s], [x1, ym - 10 * s]], P.warn, 13 * s);
                st.end.setValuesAtTimes([tsk, tsk + 0.28], [0, 100]);
                emEase(st.end, B);
                life([st.layer], tsk, t1);
                sfx("marker", tsk, -8);
                if (it.note) {
                    var nt = txt(it.note, F.mono, 40 * s, P.warn, left + 154 * s, y + 72 * s, "L", 60);   // satır altına: uzun maddede yan taraf taşar
                    life([nt], tsk + 0.3, t1, "step");
                }
            }
            if (b.tag) tag(b.tag, t0 + 0.1, t1);
        }
        // options.style "strips" — FT/Economist başlık şeritleri: her madde mürekkep şerit üstünde kart rengi yazı, soldan
        // stop-motion kayarak girer, ±1.2° eğim; vurgu: şeridin altında vurgu renkli çubuk. items: [{text, at, mark}]
        function optionsStrips(b) {
            var t0 = S(b.from) - 0.06, t1 = untilT(b), y0 = (b.y0 || 700) * s, dy = 150 * s, k;
            for (k = 0; k < b.items.length; k++) {
                var it = b.items[k], y = y0 + k * dy;
                var ta = it.at ? Math.max(wordAt(it.at, S(b.from)), t0 + 0.1) : t0 + 0.15 + k * 0.3;
                var L = txt(it.text, F.sansBold, 64 * s, P.card, 140 * s, y, "L", 20);
                var r = L.sourceRectAtTime(ta + 0.1, false);
                var bg = rect("strip", r.width + 56 * s, r.height + 44 * s, P.ink, 140 * s + r.left + r.width / 2, y + r.top + r.height / 2);
                bg.moveAfter(L);
                var nul = rig("strip_ctrl", [L, bg]);
                nul.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(k % 2 ? 1.2 : -1.2);
                L.inPoint = ta; bg.inPoint = ta; outAt(L, t1); outAt(bg, t1);
                var np = nul.property("ADBE Transform Group").property("ADBE Position");
                np.setValuesAtTimes([ta, ta + 2 * f1, ta + 4 * f1], [[-160 * s, 0], [-40 * s, 0], [0, 0]]);
                holdKeys(np);
                nul.inPoint = ta; nul.outPoint = t1;
                sfx("swoosh_fast", ta, -14);
                if (it.mark) {
                    var tm = Math.max(wordAt(it.mark, S(b.from)), ta + 0.2);
                    var bar = rect("strip_mark", r.width + 56 * s, 12 * s, B.color.accent, 140 * s + r.left - 28 * s, y + r.top + r.height + 30 * s, { left: true });
                    var sc = bar.property("ADBE Transform Group").property("ADBE Scale");
                    sc.setValuesAtTimes([tm, tm + 7 * f1], [[0, 100, 100], [100, 100, 100]]);
                    emEase(sc, B);
                    bar.inPoint = tm; outAt(bar, t1);
                }
            }
            if (b.tag) tag(b.tag, t0 + 0.1, t1);
        }
        // Fotoğraf yer/tarih etiketi + kaynak satırı (NYT/Economist dili): place {title, sub}: üst-sol mürekkep kutu (başlık
        // kalın, alt satır mono); credit: üst-sol altında küçük mono, gölgeli.
        // pl.y: başlık taban çizgisi (varsayılan 330; üstte bölüm sekmesi varsa alta alınabilir), creditY: kaynak satırı
        function placeLabel(pl, credit, t0, t1, creditY) {
            var x = 110 * s, y = (pl && pl.y ? pl.y : 330) * s, parts = [];
            if (pl) {
                var ti = txt(pl.title, F.sansBold, 56 * s, P.card, x, y, "L", 10);
                var r = ti.sourceRectAtTime(t0 + 0.1, false), w = r.width, h = r.height;
                var su = null;
                if (pl.sub) {
                    su = txt(pl.sub, F.mono, 32 * s, P.card, x, y + 62 * s, "L", 120);
                    var r2 = su.sourceRectAtTime(t0 + 0.1, false);
                    w = Math.max(w, r2.width); h = (y + 62 * s + r2.top + r2.height) - (y + r.top);
                }
                var bg = rect("place_bg", w + 48 * s, h + 40 * s, P.ink, x + r.left + w / 2, y + r.top + h / 2);
                bg.moveAfter(ti);
                parts.push(bg, ti);
                if (su) { su.moveBefore(bg); parts.push(su); }
            }
            if (credit) {
                var cr = txt(credit, F.mono, 24 * s, "#FFFFFF", x, creditY ? creditY * s : (pl ? y + 140 * s : 330 * s), "L", 40);
                var sh = cr.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
                sh.property(1).setValue(emHex(P.ink)); sh.property(2).setValue(80); sh.property(4).setValue(0); sh.property(5).setValue(8 * s);
                parts.push(cr);
            }
            life(parts, t0, t1, "step");
        }
        // Kapanış başlığı (tam ekran fotoğraf üstü): alttan mürekkebe karartma (Multiply rampa) + dergi tipografisi —
        // kicker vurgu renkli mono, line1 serif, line2 dev italik serif, ince kural + sub. Neden: düz bayrak + siyah
        // "KUTLU OLSUN" kutusu "kötü" → arşiv fotoğrafı + bu başlık. spec: closing {kicker, line1, line2, sub, at}
        function photoClosing(c, b, t0, t1) {
            var sh = emSolid(comp, "closing_shade", "#FFFFFF");
            var rp = sh.property("ADBE Effect Parade").addProperty("ADBE Ramp");
            // 0.38–0.78'de vurgu renkli kicker açık zeminde okunmuyordu → karartma daha yukarıdan
            rp.property(1).setValue([CX, H * 0.30]); rp.property(2).setValue(emHex("#FFFFFF"));
            rp.property(3).setValue([CX, H * 0.64]); rp.property(4).setValue(emHex(P.ink));
            sh.blendingMode = BlendingMode.MULTIPLY;
            sh.inPoint = t0; outAt(sh, t1);
            var op = sh.property("ADBE Transform Group").property("ADBE Opacity");
            op.setValuesAtTimes([t0, t0 + 0.6], [0, 92]);
            emEase(op, B);
            // blok y 900'den başlar: 1020'de alt satır altyazı çizgisine (≈1400) değer
            var ta = c.at ? Math.max(wordAt(c.at, S(b.from)), t0 + 0.5) : t0 + 0.5, x0 = 100 * s, y = (c.y || 900) * s;
            if (c.kicker) {
                var kk = txt(c.kicker, F.mono, 34 * s, B.color.accent, x0, y, "L", 300);
                life([kk], t0 + 0.25, t1, "step");
                y += 40 * s;
            }
            var l1 = txt(c.line1, F.serif, 104 * s, P.card, x0, 0, "L");
            var r1 = fitText(l1, W - 2 * x0);
            placeTL(l1, x0, y);
            l1.inPoint = t0 + 0.4; outAt(l1, t1);
            wipeIn(l1, t0 + 0.4, 0.5);
            y += r1.height + 18 * s;
            if (c.line2) {
                var l2 = txt(c.line2, F.serifItalic || F.serif, 168 * s, P.card, x0, 0, "L");
                var r2 = fitText(l2, W - 2 * x0);
                placeTL(l2, x0, y);
                l2.inPoint = ta; outAt(l2, t1);
                wipeIn(l2, ta, 0.55);
                y += r2.height + 40 * s;
                sfx("swoosh_fast", ta, -12);
            }
            var rule = rect("closing_rule", 220 * s, 4 * s, P.warn, x0, y, { left: true });
            var sc = rule.property("ADBE Transform Group").property("ADBE Scale");
            sc.setValuesAtTimes([ta + 0.3, ta + 0.7], [[0, 100, 100], [100, 100, 100]]);
            emEase(sc, B);
            rule.inPoint = ta + 0.3; outAt(rule, t1);
            if (c.sub) {
                var su = txt(c.sub, F.mono, 30 * s, P.card, x0, y + 60 * s, "L", 200);
                life([su], ta + 0.5, t1, "step");
            }
        }

        // --- zemin: kağıt + grain + kenar kararması ----------------------------------------------
        var bg = emSolid(comp, "paper", P.paper);
        var nz = bg.property("ADBE Effect Parade").addProperty("ADBE Noise");
        nz.property(1).setValue(5);   // Amount of Noise %
        nz.property(2).setValue(0);   // Use Color Noise kapalı
        var vig = emSolid(comp, "vignette", "#FFFFFF");
        var ramp = vig.property("ADBE Effect Parade").addProperty("ADBE Ramp");
        ramp.property(1).setValue([CX, H * 0.45]);
        ramp.property(2).setValue(emHex("#FFFFFF"));
        ramp.property(3).setValue([0, -H * 0.1]);
        ramp.property(4).setValue(emHex(P.paperEdge));
        ramp.property(5).setValue(2); // radial
        vig.blendingMode = BlendingMode.MULTIPLY;
        vig.property("ADBE Transform Group").property("ADBE Opacity").setValue(55);

        // --- sign stilleri ----------------------------------------------------------------------------
        // Tekdüzelik olmasın: iç tasarım anlatıma göre değişir, sabit olan altyazıdır.
        // Referanslar: Vox belge sayfası + tek satır vurgu, el çizimi
        // halka; DW/Guardian konum-tarih çipleri; The Atlantic dergi tipografisi; AJ+/FT tam ekran büyük yazı; telgraf.
        // Ortak spec: { style, kicker, line1, line2, lines, mark, num, sub, note:{text, at}, at, markAt }
        //   kicker yoksa note.text kullanılır; at = giriş kelimesi, markAt = vurgu kelimesi.
        function signTimes(b) {
            var t0 = S(b.from) - 0.06, t1 = untilT(b);
            var ts = b.at ? Math.max(wordAt(b.at, S(b.from)), t0 + 0.2) : t0 + 0.1;
            var tm = b.markAt ? Math.max(wordAt(b.markAt, S(b.from)), ts + 0.4) : ts + 0.6;
            return { t0: t0, t1: t1, ts: ts, tm: tm, kick: b.kicker || (b.note && b.note.text) || "" };
        }
        function softShadow(L, op, dist, soft, hex) {   // hex: kağıt haritada etiket halesi (kağıt rengi)
            var ds = L.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
            ds.property(1).setValue(emHex(hex || P.ink)); ds.property(2).setValue(op);
            ds.property(4).setValue(dist * s); ds.property(5).setValue(soft * s);
        }
        function fitText(L, maxW) {   // genişliği aşan yazının punto değerini küçült
            var r = L.sourceRectAtTime(0, false);
            if (r.width <= maxW) return r;
            var p = L.property("ADBE Text Properties").property("ADBE Text Document"), d = p.value;
            d.fontSize = d.fontSize * maxW / r.width; d.leading = d.fontSize * 1.05;
            p.setValue(d);
            return L.sourceRectAtTime(0, false);
        }
        function wipeIn(L, t, dur, angle) {   // Linear Wipe ile açılma (270: soldan sağa)
            var lw = L.property("ADBE Effect Parade").addProperty("ADBE Linear Wipe");
            lw.property(2).setValue(angle === undefined ? 270 : angle);
            lw.property(3).setValue(24 * s);
            lw.property(1).setValuesAtTimes([t, t + dur], [100, 0]);
            emEase(lw.property(1), B);
        }
        function smoothPop(L, t) {   // UI çipi: yumuşak büyüme (marka easing'i), stop-motion değil. Null opaklığı çocuklara
            var sc = L.property("ADBE Transform Group").property("ADBE Scale");   // geçmez → yalnız ölçek
            sc.setValuesAtTimes([t, t + 6 * f1, t + 10 * f1], [[0, 0, 100], [104, 104, 100], [100, 100, 100]]);
            emEase(sc, B);
            L.inPoint = t;
        }
        // Parçaları (cx, cy) merkezli null'a bağlar, girişte null'ı oynatır; parçalar t → t1 yaşar
        function group(name, parts, cx, cy, t, t1, mode) {
            for (var i = 0; i < parts.length; i++) { parts[i].inPoint = t; outAt(parts[i], t1); }
            var nul = rigAt(name, parts, cx, cy);
            if (mode === "smooth") smoothPop(nul, t); else if (mode === "step") stepIn(nul, t); else popIn(nul, t);
            nul.outPoint = t1;
            return nul;
        }
        function measure(L) { return L.sourceRectAtTime(0, false); }
        // Yazının üst-solunu (x, y)'ye koy (anchor taban çizgisinde olduğu için sourceRect ile kaydır)
        function placeTL(L, x, y) {
            var r = measure(L);
            L.property("ADBE Transform Group").property("ADBE Position").setValue([x - r.left, y - r.top]);
            return r;
        }
        function setText(L, str) {
            var p = L.property("ADBE Text Properties").property("ADBE Text Document"), d = p.value;
            d.text = str; p.setValue(d);
        }

        var SIGN_STYLES = {
            // Vox belge sayfası: yırtık kenarlı sayfa, gri satır çubukları (bağlam), asıl cümle serif; vurgu satırı kalemle.
            // lines (ya da line1), mark (satır no, varsayılan son), kicker = sayfa başlığı, sub = sayfa altı kaynak.
            doc: function (b) {
                var T = signTimes(b), lines = b.lines || [b.line1], n = lines.length, k;
                var pw = 900 * s, lh = 96 * s, x0 = CX - pw / 2 + 70 * s, top = 400 * s, parts = [];
                var ph = 150 * s + (n + 5) * lh + 40 * s, cy = top + ph / 2;
                var page = card("doc_page", pw, ph, CX, cy);
                parts.push(page);
                if (T.kick) {
                    var hd = txt(T.kick, F.mono, 30 * s, P.muted, x0, top + 80 * s, "L", 200);
                    parts.push(hd);
                }
                parts.push(rect("doc_rule", pw - 140 * s, 3 * s, P.ink, x0, top + 118 * s, { left: true }));
                var y = top + 150 * s + lh * 0.6, widths = [0.95, 0.88, 0.62], bars = [];
                for (k = 0; k < 3; k++, y += lh) bars.push(rect("doc_bar", (pw - 140 * s) * widths[k], 22 * s, P.muted, x0, y, { left: true }));
                var tl = [], tt;
                for (k = 0; k < n; k++, y += lh) {
                    tt = txt(lines[k], F.serif, 72 * s, P.ink, x0, y + 24 * s, "L");
                    fitText(tt, pw - 140 * s);
                    tl.push(tt);
                }
                for (k = 0; k < 2; k++, y += lh) bars.push(rect("doc_bar", (pw - 140 * s) * (k ? 0.45 : 0.9), 22 * s, P.muted, x0, y, { left: true }));
                for (k = 0; k < bars.length; k++) bars[k].property("ADBE Transform Group").property("ADBE Opacity").setValue(28);
                var mk = marker(tl[b.mark === undefined ? n - 1 : b.mark], T.tm, T.t1);
                // hepsi rigAt ile bağlanır (setParentWithJump t=0'daki pop/step anahtarlarını telafi edip kaydırır)
                var nul = group("doc_ctrl", parts.concat(bars, tl, [mk]), CX, cy, T.ts, T.t1, "step");
                mk.inPoint = T.tm;
                for (k = 0; k < n; k++) {
                    var tk = T.ts + 0.2 + k * 0.3;
                    tl[k].inPoint = tk;
                    wipeIn(tl[k], tk, 0.35);
                }
                nul.property("ADBE Transform Group").property("ADBE Scale").setValuesAtTimes([T.ts, T.t1], [[100, 100, 100], [103, 103, 100]]);
                sfx("paper", T.ts, -10);
                if (b.sub) {
                    var su = txt(b.sub, F.mono, 32 * s, P.muted, CX, top + ph + 70 * s, "C", 200);
                    life([su], T.ts + 0.4, T.t1, "step");
                }
            },
            // DW/Guardian UI çipleri: üstte konum çipi (vurgu renkli, nokta ikonu) + tarih/kaynak çipi (mürekkep), altında yuvarlak
            // beyaz manşet kartı (line1 kalın, line2 gri). Yumuşak (marka easing) girişler; vurguda line1 altına vurgu renkli çubuk.
            chip: function (b) {
                var T = signTimes(b), x0 = 100 * s, pad = 52 * s, cw = W - 2 * x0;
                var l1 = txt(b.line1, F.sansBold, 92 * s, P.ink, 0, 0, "L", -10);
                var r1 = fitText(l1, cw - 2 * pad);
                var l2 = b.line2 ? txt(b.line2, F.sans, 54 * s, P.muted, 0, 0, "L") : null;
                var r2 = l2 ? fitText(l2, cw - 2 * pad) : { height: 0 };
                var chh = pad * 2 + r1.height + (l2 ? 36 * s + r2.height : 0);
                var ctop = 860 * s - chh / 2 + 40 * s;
                var box = rect("chip_card", cw, chh, P.card, CX, ctop + chh / 2, { round: 40 * s });
                softShadow(box, 22, 10, 40);
                l1.moveBefore(box); if (l2) l2.moveBefore(box);   // yeni katman üste eklenir → yazı kartın altında kalır
                placeTL(l1, x0 + pad, ctop + pad);
                if (l2) placeTL(l2, x0 + pad, ctop + pad + r1.height + 36 * s);
                var parts = [box, l1].concat(l2 ? [l2] : []);
                group("chip_card_ctrl", parts, CX, ctop + chh / 2, T.ts, T.t1, "smooth");
                function pill(text, bgHex, fgHex, x, yc, dot, t) {
                    var tx = txt(text, F.mono, 34 * s, fgHex, 0, 0, "L", 120), r = measure(tx);
                    var ph = r.height + 34 * s, ix = dot ? 40 * s : 0, pw = r.width + 56 * s + ix;
                    var bgL = rect("pill", pw, ph, bgHex, x + pw / 2, yc, { round: ph / 2 });
                    tx.moveBefore(bgL);
                    placeTL(tx, x + 28 * s + ix, yc - r.height / 2);
                    var ps = [bgL, tx];
                    if (dot) ps.push(ellipse("pill_dot", 16 * s, fgHex, x + 36 * s, yc));
                    group("pill_ctrl", ps, x + pw / 2, yc, t, T.t1, "smooth");
                    sfx("ui_tap", t, -14);
                    return pw;
                }
                var yc = ctop - 64 * s, w1 = 0;
                if (T.kick) w1 = pill(T.kick, B.color.accent, P.ink, x0, yc, true, T.ts + 0.25) + 16 * s;
                if (b.sub) pill(b.sub, P.ink, P.card, x0 + w1, yc, false, T.ts + 0.45);
                var bar = rect("chip_mark", r1.width, 12 * s, B.color.accent, x0 + pad, ctop + pad + r1.height + 14 * s, { left: true });
                var sc = bar.property("ADBE Transform Group").property("ADBE Scale");
                sc.setValuesAtTimes([T.tm, T.tm + 8 * f1], [[0, 100, 100], [100, 100, 100]]);
                emEase(sc, B);
                bar.inPoint = T.tm; outAt(bar, T.t1);
                sfx("swoosh_fast", T.ts, -14);
            },
            // AJ+/FT tam ekran yazı: mürekkep zemin aşağıdan açılır, line1 dev kalın kart rengi yazı soldan açılır,
            // kicker üstte vurgu renkli mono, line2 vurgu kelimesinde vurgu renkli mono. Videoda ≤ 1 kez (kontrast anı).
            kinetic: function (b) {
                var T = signTimes(b);
                // bg:false → mürekkep zemin yok, yazı alttaki karartılmış arşiv fotoğrafının üstünde
                if (b.bg !== false) {
                    var ink = rect("kin_bg", W, H, P.ink, CX, H / 2);
                    ink.inPoint = T.ts; outAt(ink, T.t1);
                    wipeIn(ink, T.ts, 0.3, 0);
                }
                var l1 = txt(b.line1, F.sansBold, 230 * s, P.card, CX, 0, "C", -20);
                var r1 = fitText(l1, 940 * s);
                // line1b: aynı puntoda vurgu renkli vurgu satırı, markAt kelimesinde açılır (ör. soru cümlesinin son kelimesi)
                var l1b = null, r1b = { height: 0 };
                if (b.line1b) {
                    l1b = txt(b.line1b, F.sansBold, l1.property("ADBE Text Properties").property("ADBE Text Document").value.fontSize, B.color.accent, CX, 0, "C", -20);
                    r1b = fitText(l1b, 940 * s);
                }
                var y1 = 880 * s - (r1.height + (l1b ? 24 * s + r1b.height : 0)) / 2;
                placeTL(l1, CX - r1.width / 2, y1);
                l1.inPoint = T.ts + 0.2; outAt(l1, T.t1);
                wipeIn(l1, T.ts + 0.2, 0.45);
                if (l1b) {
                    placeTL(l1b, CX - r1b.width / 2, y1 + r1.height + 24 * s);
                    l1b.inPoint = T.tm; outAt(l1b, T.t1);
                    wipeIn(l1b, T.tm, 0.35);
                    sfx("swoosh_fast", T.tm, -12);
                }
                if (b.bg === false) { softShadow(l1, 60, 0, 24); if (l1b) softShadow(l1b, 60, 0, 24); }
                if (T.kick) {
                    var kk = txt(T.kick, F.mono, 38 * s, B.color.accent, CX, y1 - 70 * s, "C", 300);
                    life([kk], T.ts + 0.15, T.t1, "step");
                }
                if (b.line2) {
                    var l2 = txt(b.line2, F.mono, 52 * s, B.color.accent, CX, y1 + r1.height + 110 * s, "C", 200);
                    life([l2], T.tm, T.t1, "step");
                    sfx("pop", T.tm, -10);
                }
                sfx("swoosh_fast", T.ts, -10);
            },
            // The Atlantic dergi tipografisi: (num) kırmızı dev serif rakam, kicker aralıklı mono, ince çift kural ortadan
            // açılır, line1 italik serif büyük, line2 serif; sub kuralın altında mono. Ciddi, törensel anlar için.
            editorial: function (b) {
                var T = signTimes(b), y = 470 * s, rw = 800 * s, parts = [];
                function rule(yy, wd, t) {
                    var p = path("ed_rule", [[CX - rw / 2, yy], [CX + rw / 2, yy]], P.ink, wd);
                    var tr = p.layer.property("ADBE Root Vectors Group").property("ADBE Vector Filter - Trim");
                    tr.property("ADBE Vector Trim Start").setValuesAtTimes([t, t + 0.45], [50, 0]);
                    p.end.setValuesAtTimes([t, t + 0.45], [50, 100]);
                    emEase(tr.property("ADBE Vector Trim Start"), B); emEase(p.end, B);
                    p.layer.inPoint = t; outAt(p.layer, T.t1);
                }
                if (b.num) {
                    var nm = txt(b.num, F.serif, 300 * s, P.warn, CX, 0);
                    var rn = placeTL(nm, CX - measure(nm).width / 2, y);
                    popIn(nm, T.ts); outAt(nm, T.t1);
                    y += rn.height + 50 * s;
                } else y += 170 * s;
                if (T.kick) {
                    var kk = txt(T.kick, F.mono, 32 * s, P.ink, CX, y + 30 * s, "C", 400);
                    life([kk], T.ts + 0.1, T.t1, "step");
                    y += 80 * s;
                }
                rule(y, 4 * s, T.ts + 0.1); rule(y + 14 * s, 1.5 * s, T.ts + 0.2);
                y += 70 * s;
                var l1 = txt(b.line1, F.serifItalic || F.serif, 132 * s, P.ink, CX, 0);
                var r1 = fitText(l1, 900 * s);
                placeTL(l1, CX - r1.width / 2, y);
                l1.inPoint = T.ts + 0.3; outAt(l1, T.t1);
                wipeIn(l1, T.ts + 0.3, 0.5);
                y += r1.height + 40 * s;
                if (b.line2) {
                    var l2 = txt(b.line2, F.serif, 70 * s, P.ink, CX, 0);
                    var r2 = fitText(l2, 900 * s);
                    placeTL(l2, CX - r2.width / 2, y);
                    life([l2], T.tm, T.t1, "step");
                    y += r2.height + 50 * s;
                }
                rule(y, 1.5 * s, T.tm + 0.1);
                if (b.sub) {
                    var su = txt(b.sub, F.mono, 30 * s, P.muted, CX, y + 70 * s, "C", 200);
                    life([su], T.tm + 0.3, T.t1, "step");
                }
                sfx("paper", T.ts, -10);
            },
            // Vox el çizimi halka: line1 büyük serif kelime (kutusuz, kağıt üstünde), vurgu kelimesinde kırmızı kalem
            // halkası çizilir (üst üste binen el yapımı elips), altında ok + line2 el notu. Çizgi sabit (sallantı yok).
            circled: function (b) {
                var T = signTimes(b);
                var l1 = txt(b.line1, F.serif, 160 * s, P.ink, CX, 0);
                var r1 = fitText(l1, 820 * s), y1 = 880 * s - r1.height / 2;
                placeTL(l1, CX - r1.width / 2, y1);
                life([l1], T.ts, T.t1, "step");
                if (T.kick) {
                    var kk = txt(T.kick, F.mono, 36 * s, P.ink, CX, y1 - 210 * s, "C", 300);
                    life([kk], T.t0 + 0.1, T.t1, "step");
                }
                var cy = y1 + r1.height / 2, rx = r1.width / 2 + 70 * s, ry = r1.height / 2 + 70 * s, pts = [], k;
                for (k = 0; k <= 40; k++) {   // 1.1 tur, yarıçap hafif değişir → elle çizilmiş, uçlar üst üste biner
                    var a = -1.9 + k / 40 * 2 * Math.PI * 1.1, q = 1 + 0.05 * Math.sin(k * 0.7) - 0.03 * k / 40;
                    pts.push([CX + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q]);
                }
                var ring = path("circle_ring", pts, P.warn, 9 * s);
                ring.end.setValuesAtTimes([T.tm, T.tm + 0.5], [0, 100]);
                emEase(ring.end, B);
                ring.layer.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-3);
                ring.layer.inPoint = T.tm; outAt(ring.layer, T.t1);
                sfx("marker", T.tm, -6);
                if (b.line2) {
                    var by = cy + ry + 40 * s;
                    var ar = path("circle_arrow", [[CX + 150 * s, by + 130 * s], [CX + 60 * s, by + 10 * s]], P.warn, 7 * s);
                    var hd = path("circle_head", [[CX + 50 * s, by + 70 * s], [CX + 60 * s, by + 10 * s], [CX + 115 * s, by + 40 * s]], P.warn, 7 * s);
                    ar.end.setValuesAtTimes([T.tm + 0.5, T.tm + 0.7], [0, 100]);
                    hd.end.setValuesAtTimes([T.tm + 0.7, T.tm + 0.8], [0, 100]);
                    ar.layer.inPoint = T.tm + 0.5; hd.layer.inPoint = T.tm + 0.7;
                    outAt(ar.layer, T.t1); outAt(hd.layer, T.t1);
                    var l2 = txt(b.line2, F.sansBold, 56 * s, P.warn, CX + 180 * s, by + 190 * s, "C", 20);
                    life([l2], T.tm + 0.75, T.t1, "step");
                }
                if (b.sub) {
                    var su = txt(b.sub, F.mono, 30 * s, P.muted, CX, y1 - 155 * s, "C", 200);   // kicker altına (el notuna,
                    life([su], T.ts + 0.3, T.t1, "step");                                        // halkaya çarpmasın)
                }
            },
            // Telgraf / daktilo: kağıt şerit kart, kicker başlık + çizgi, line1 mono harf harf yazılır (imleç), bitince
            // line2 kalın satır kalemle vurgulanır. Kanun maddesi, telgraf, karar metni için.
            typewriter: function (b) {
                var T = signTimes(b), pw = 920 * s, x0 = CX - pw / 2 + 64 * s, cps = b.cps || 16;
                var body = txt(b.line1, F.mono, 58 * s, P.ink, 0, 0, "L");
                var rb = fitText(body, pw - 128 * s);
                var l2 = b.line2 ? txt(b.line2, F.sansBold, 84 * s, P.ink, 0, 0, "L") : null;
                var r2 = l2 ? fitText(l2, pw - 128 * s) : { height: 0 };
                var ph = 150 * s + rb.height + (l2 ? 70 * s + r2.height : 0) + 80 * s, top = 860 * s - ph / 2, cy = top + ph / 2;
                var page = card("tw_page", pw, ph, CX, cy), parts = [page];
                body.moveBefore(page); if (l2) l2.moveBefore(page);
                if (T.kick) parts.push(txt(T.kick, F.mono, 30 * s, P.muted, x0, top + 72 * s, "L", 200));
                parts.push(rect("tw_rule", pw - 128 * s, 3 * s, P.ink, x0, top + 104 * s, { left: true }));
                group("tw_ctrl", parts, CX, cy, T.t0 + 0.05, T.t1, "pop");
                sfx("paper", T.t0 + 0.05, -10);
                placeTL(body, x0, top + 150 * s);
                var tt = Math.max(T.ts, T.t0 + 0.4), str = String(b.line1);
                // yazma, sahne bitmeden ≥ 1.2 sn önce bitsin (line2 + okuma payı) — 3 sn'lik satırda yarım kaldı
                cps = Math.max(cps, str.length / Math.max(0.6, T.t1 - tt - 1.2));
                var dur = str.length / cps;
                body.property("ADBE Text Properties").property("ADBE Text Document").expression =
                    "var s = \"" + str.replace(/\\/g, "\\\\").replace(/"/g, "\\\"").replace(/\r|\n/g, "\\r") + "\";" +
                    " var n = Math.floor(Math.max(0, time - " + tt.toFixed(3) + ") * " + cps + ");" +
                    " s.substr(0, n) + ((n < s.length && Math.floor(time * 4) % 2 == 0) ? '_' : '');";
                body.inPoint = tt; outAt(body, T.t1);
                for (var k = 0; k < str.length; k += 3) sfx("tick", tt + k / cps, -22);
                if (l2) {
                    var t2 = Math.max(T.tm, tt + dur + 0.2);
                    placeTL(l2, x0, top + 150 * s + rb.height + 70 * s);
                    life([l2], t2, T.t1, "step");
                    marker(l2, t2 + 0.2, T.t1);
                    sfx("stamp", t2, -10);
                }
                if (b.sub) {
                    var su = txt(b.sub, F.mono, 32 * s, P.muted, CX, top + ph + 70 * s, "C", 200);
                    life([su], T.t0 + 0.4, T.t1, "step");
                }
            }
        };

        // --- Arşiv Dosyası (em-design-2026 styles.md #12) ----------------------------------------------
        // Referans dil: Epic History, HISTORY, Kings and Generals —
        // gri kabartma harita + dönem dolgusu, parlayan rota şeridi, dev serif yıl, vurgu renkli sayı kutusu, tonlanmış arşiv, manila dosya,
        // delil panosu, bölünmüş ekran, kalıcı bölüm sekmesi.
        var DARK = P.dark || "#0B0B0F", MANILA = P.manila || "#D6B878", TEAL = P.teal || "#1F3A3D";
        // zaman: sn (beat başından) | "end" | "kelime" | "kelime+0.4" | yok → t0 + d
        function tAt(b, v, t0, t1, d) {
            if (v === undefined || v === null) return t0 + (d === undefined ? 0.2 : d);
            if (v === "end") return t1;
            if (typeof v !== "string") return t0 + v;
            var m = v.split("+");
            return Math.max(wordAt(m[0], S(b.from)), t0) + (m.length > 1 ? parseFloat(m[1]) : 0);
        }
        function groundFill(hex, t0, t1, noise) {
            var g = rect("ground", W, H, hex, CX, H / 2);
            if (noise) {
                var nz = g.property("ADBE Effect Parade").addProperty("ADBE Noise");
                nz.property(1).setValue(noise); nz.property(2).setValue(0);
            }
            g.inPoint = t0; outAt(g, t1);
            return g;
        }
        // Tonlama: siyah → koyu lacivert, beyaz → sıcak kağıt + kontrast (HISTORY tarzı tonlanmış arşiv). o { black, white, contrast }
        function duotone(L, o) {
            o = o || {};
            var tn = L.property("ADBE Effect Parade").addProperty("ADBE Tint");
            tn.property(1).setValue(emHex(o.black || "#0E141C"));
            tn.property(2).setValue(emHex(o.white || "#EDE4D0"));
            var bc = L.property("ADBE Effect Parade").addProperty("ADBE Brightness & Contrast 2");
            bc.property(2).setValue(o.contrast === undefined ? 18 : o.contrast);
        }
        function darkenOver(op, t0, t1, y, h) {   // tam ekran (ya da y/h bandı) koyu örtü
            var d = rect("darken", W, h || H, DARK, CX, y === undefined ? H / 2 : y);
            d.property("ADBE Transform Group").property("ADBE Opacity").setValue(op);
            d.inPoint = t0; outAtKeep(d, t1);
            return d;
        }
        // Çip (DW/Guardian dili): kind l = vurgu renkli/mürekkep, i = mürekkep/kart, r = kırmızı/beyaz; dot = konum noktası.
        // spec { text, kind, x, y (sol-üst, 1080 uzayı), at, dot, size }
        function pillChip(c, b, t0, t1) {
            var K = c.kind === "i" ? [P.ink, P.card] : (c.kind === "r" ? [P.warn, "#FFFFFF"] : [B.color.accent, P.ink]);
            var t = tAt(b, c.at, t0, t1, 0.25), x = c.x * s, y = c.y * s;
            var tx = txt(c.text, F.mono, (c.size || 36) * s, K[1], 0, 0, "L", 100), r = measure(tx);
            var ph = r.height + 32 * s, ix = c.dot ? 40 * s : 0, pw = r.width + 56 * s + ix;
            var bgL = rect("chip", pw, ph, K[0], x + pw / 2, y + ph / 2, { round: ph / 2 });
            tx.moveBefore(bgL);
            placeTL(tx, x + 28 * s + ix, y + ph / 2 - r.height / 2);
            var ps = [bgL, tx];
            if (c.dot) ps.push(ellipse("chip_dot", 16 * s, K[1], x + 36 * s, y + ph / 2));
            group("chip_ctrl", ps, x + pw / 2, y + ph / 2, t, t1, "smooth");
            sfx("ui_tap", t, -14);
        }
        // Kaynak satırı (küçük mono). spec { text, x, y (taban), ink, at }
        function creditLine(c, b, t0, t1) {
            var cr = txt(c.text, F.mono, 24 * s, c.ink ? P.ink : "#FFFFFF", (c.x || 110) * s, c.y * s, "L", 40);
            if (!c.ink) softShadow(cr, 80, 0, 8);
            life([cr], tAt(b, c.at, t0, t1, 0.3), t1, "step");
        }
        // Dev serif yıl (Epic History "117 AD"). spec { text, at, x, y (sol-üst), size, ink }
        function bigYear(c, b, t0, t1) {
            var t = tAt(b, c.at, t0, t1, 0.15);
            var L = txt(c.text, F.serif, (c.size || 280) * s, c.ink ? P.ink : P.card, 0, 0, "L", -10);
            placeTL(L, (c.x || 65) * s, (c.y || 330) * s);
            if (!c.ink) softShadow(L, 55, 0, 30);
            L.inPoint = t; outAt(L, t1);
            wipeIn(L, t, 0.45);
            sfx("swoosh_fast", t, -14);
        }
        // Dev serif madde numarası ("01"…"04"). spec { text, at, x, y (sol-üst), size, color: ink | warn | card }
        function bigNum(c, b, t0, t1) {
            var t = tAt(b, c.at, t0, t1, 0.1), hex = c.color === "warn" ? P.warn : (c.color === "card" ? P.card : P.ink);
            var L = txt(c.text, F.serif, (c.size || 320) * s, hex, 0, 0, "L", -20);
            placeTL(L, c.x * s, c.y * s);
            if (c.color === "card") softShadow(L, 55, 0, 24);
            popIn(L, t); outAt(L, t1);
            sfx("pop", t, -8);
        }
        function thousands(n) {
            var str = String(Math.round(n)), o = "", k;
            for (k = 0; k < str.length; k++) { if (k && (str.length - k) % 3 === 0) o += "."; o += str.charAt(k); }
            return o;
        }
        // Lime sayı kutusu (Cleo Abram / Epic History istatistiği): kalın sayı + mono alt satır; count:[a, b] → a→b sayar.
        // spec { value, suffix, sub, count, at, x, y (kutu sol-üst; align "R" → x kutunun sağ kenarı), size }
        function statBox(c, b, t0, t1) {
            var t = tAt(b, c.at, t0, t1, 0.2), fs = (c.size || 140) * s, pad = 30 * s, suf = c.suffix || "";
            var num = txt(thousands(c.value) + suf, F.sansBold, fs, P.ink, 0, 0, "L", -10), rn = measure(num);
            var sub = c.sub ? txt(c.sub, F.mono, 32 * s, P.ink, 0, 0, "L", 100) : null, rs = sub ? measure(sub) : { width: 0, height: 0 };
            var bw = Math.max(rn.width, rs.width) + pad * 2, bh = rn.height + (sub ? 24 * s + rs.height : 0) + pad * 2;
            var x = c.align === "R" ? c.x * s - bw : c.x * s, y = c.y * s;
            var box = rect("stat_box", bw, bh, B.color.accent, x + bw / 2, y + bh / 2);
            num.moveBefore(box); if (sub) sub.moveBefore(box);
            placeTL(num, x + pad, y + pad);
            if (sub) placeTL(sub, x + pad, y + pad + rn.height + 24 * s);
            if (c.count) {   // kutu son değere göre ölçülü; sayaç soldan büyür
                var ca = tAt(b, c.count[0], t0, t1, 0.3), cb = Math.max(tAt(b, c.count[1], t0, t1, 1.5), ca + 0.4);
                var sl = num.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
                sl.property(1).setValuesAtTimes([ca, cb], [0, c.value]);
                emEase(sl.property(1), B);
                num.property("ADBE Text Properties").property("ADBE Text Document").expression =
                    'var n = Math.round(effect(1)(1).value).toString(); n.replace(/\\B(?=(\\d{3})+(?!\\d))/g, ".") + "' + suf + '";';
                for (var q = 0; q < 6; q++) sfx("tick", ca + (cb - ca) * q / 6, -20);
            }
            group("stat_ctrl", [box, num].concat(sub ? [sub] : []), x + bw / 2, y + bh / 2, t, t1, "smooth");
            sfx("pop", t, -10);
        }
        // Daktilo fişi: kart rengi kutu, mono satırlar sırayla harf harf yazılır (tick), mark satırı kalemle.
        // spec { lines, mark, at, x, y (sol-üst), w, size, color, bg:false (kutusuz, gölgeli yazı), blur, op, cps }
        function typedBox(c, b, t0, t1) {
            var t = tAt(b, c.at, t0, t1, 0.3), fs = (c.size || 50) * s, lh = fs * 1.4, pad = 34 * s, n = c.lines.length, k, q;
            var Ls = [], mw = 0, tot = 0;
            for (k = 0; k < n; k++) {
                var L = txt(c.lines[k], F.mono, fs, c.color || P.ink, 0, 0, "L", 20);
                mw = Math.max(mw, measure(L).width); tot += c.lines[k].length; Ls.push(L);
            }
            var x = c.x * s, y = c.y * s, bw = c.w ? c.w * s : mw + pad * 2, bh = n * lh - lh * 0.4 + fs * 0.75 + pad * 2, box = null;
            if (c.bg !== false) {
                box = rect("typed_box", bw, bh, P.card, x + bw / 2, y + bh / 2);
                softShadow(box, 25, 8, 24);
                for (k = 0; k < n; k++) Ls[k].moveBefore(box);
                life([box], t - 0.1, t1, "step");
            }
            // yazma, sahne bitmeden ≥ 1 sn önce bitsin (typewriter kuralı)
            var cps = Math.max(c.cps || 24, tot / Math.max(0.6, t1 - t - 1.0)), tk = t;
            for (k = 0; k < n; k++) {
                var Lk = Ls[k], str = String(c.lines[k]);
                Lk.property("ADBE Transform Group").property("ADBE Position").setValue([x + pad, y + pad + fs * 0.75 + k * lh]);
                if (c.bg === false) softShadow(Lk, 85, 0, 10);
                if (c.blur) Lk.property("ADBE Effect Parade").addProperty("ADBE Box Blur2").property(1).setValue(c.blur * s);
                Lk.property("ADBE Text Properties").property("ADBE Text Document").expression =
                    "var s = \"" + str.replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\";" +
                    " var n = Math.floor(Math.max(0, time - " + tk.toFixed(3) + ") * " + cps.toFixed(2) + ");" +
                    " s.substr(0, n) + ((n < s.length && Math.floor(time * 4) % 2 == 0) ? '_' : '');";
                Lk.inPoint = tk;
                if (c.op !== undefined) { Lk.property("ADBE Transform Group").property("ADBE Opacity").setValue(c.op); outAtKeep(Lk, t1); }
                else outAt(Lk, t1);
                for (q = 0; q < str.length; q += 3) sfx("tick", tk + q / cps, -22);
                if (k === c.mark) marker(Lk, tk + str.length / cps + 0.1, t1);
                tk += str.length / cps + 0.12;
            }
        }
        // Mürekkep alıntı kutusu (dolaylı anlatım): italik serif satırlar + markAt kelimesinde mark satırının altına vurgu renkli çubuk
        // + vurgu renkli mono kaynak. spec { lines, mark, markAt, source, kicker, at, y (kutu üst) }
        function inkQuote(c, b, t0, t1) {
            var t = tAt(b, c.at, t0, t1, 0.2), fs = 78 * s, lh = fs * 1.18, pad = 50 * s, n = c.lines.length, k;
            var x = 65 * s, w = W - 130 * s, y = c.y * s, h = pad * 2 + (c.kicker ? 60 * s : 0) + n * lh + 70 * s;
            var box = rect("inkq_box", w, h, P.ink, x + w / 2, y + h / 2);
            softShadow(box, 35, 12, 36);
            var parts = [box], yy = y + pad, Ls = [];
            if (c.kicker) { parts.push(txt(c.kicker, F.mono, 30 * s, "#B8B4AA", x + pad, yy + 26 * s, "L", 160)); yy += 60 * s; }
            for (k = 0; k < n; k++) Ls.push(txt(c.lines[k], F.serifItalic || F.serif, fs, P.card, x + pad, yy + fs * 0.8 + k * lh, "L"));
            var src = txt(c.source, F.mono, 28 * s, B.color.accent, x + pad, yy + n * lh + 40 * s, "L", 120);
            group("inkq_ctrl", parts.concat(Ls, [src]), x + w / 2, y + h / 2, t, t1, "step");
            for (k = 0; k < n; k++) { Ls[k].inPoint = t + 0.15 + k * 0.25; wipeIn(Ls[k], t + 0.15 + k * 0.25, 0.4); }
            src.inPoint = t + 0.3 + n * 0.25;
            if (c.mark !== undefined) {
                var tm = Math.max(tAt(b, c.markAt, t0, t1, 0.8), t + 0.4), r = Ls[c.mark].sourceRectAtTime(tm + 0.5, false);
                var bar = rect("inkq_mark", r.width, 10 * s, B.color.accent, x + pad + r.left, yy + fs * 0.8 + c.mark * lh + 18 * s, { left: true });
                var sc = bar.property("ADBE Transform Group").property("ADBE Scale");
                sc.setValuesAtTimes([tm, tm + 8 * f1], [[0, 100, 100], [100, 100, 100]]);
                emEase(sc, B);
                bar.inPoint = tm; outAt(bar, t1);
                sfx("marker", tm, -10);
            }
            sfx("paper", t, -10);
        }
        // Belge sayfası (Vox): beyaz kart, mono başlık + kural, serif satırlar (her biri sırayla açılır), mark satırı kalemle,
        // altında mono kaynak. sign.doc'un aksine sabit gri çubuk yok → uzun alıntı sığar. spec { kicker, lines, mark, markAt, sub, at, y, size }
        function docCard(c, b, t0, t1) {
            var t = tAt(b, c.at, t0, t1, 0.1), fs = (c.size || 62) * s, lh = fs * 1.28, n = c.lines.length, k;
            var pw = 950 * s, x0 = CX - pw / 2 + 60 * s, top = (c.y || 360) * s, ph = 150 * s + n * lh + 50 * s, cy = top + ph / 2;
            var page = card("docc_page", pw, ph, CX, cy), parts = [page], Ls = [];
            if (c.kicker) {   // uzun başlık kartın sağından taşmasın → sığdır
                var kk = txt(c.kicker, F.mono, 30 * s, P.muted, x0, top + 72 * s, "L", 160);
                fitText(kk, pw - 120 * s); parts.push(kk);
            }
            parts.push(rect("docc_rule", pw - 120 * s, 3 * s, P.ink, x0, top + 104 * s, { left: true }));
            for (k = 0; k < n; k++) {
                var L = txt(c.lines[k], F.serif, fs, P.ink, x0, top + 150 * s + fs * 0.8 + k * lh, "L");
                fitText(L, pw - 120 * s); Ls.push(L);
            }
            var mk = c.mark !== undefined ? marker(Ls[c.mark], Math.max(tAt(b, c.markAt, t0, t1, 1.0), t + 0.3 + n * 0.2), t1) : null;
            group("docc_ctrl", parts.concat(Ls, mk ? [mk] : []), CX, cy, t, t1, "step");
            for (k = 0; k < n; k++) { Ls[k].inPoint = t + 0.2 + k * 0.2; wipeIn(Ls[k], t + 0.2 + k * 0.2, 0.35); }
            if (mk) mk.inPoint = Math.max(tAt(b, c.markAt, t0, t1, 1.0), t + 0.3 + n * 0.2);
            sfx("paper", t, -10);
            if (c.sub) life([txt(c.sub, F.mono, 28 * s, P.muted, CX, top + ph + 60 * s, "C", 160)], t + 0.4, t1, "step");
        }
        // GİZLİ damgası: kırmızı çerçeve + kalın yazı, eğik, 185 → 92 → 100 (HOLD) + damga SFX + kısa sarsıntı yok (stamp beat'inde var).
        // spec { text, x, y (merkez), rot, at, size }
        function stampMark(c, b, t0, t1) {
            var t = tAt(b, c.at, t0, t1, 0.4), x = c.x * s, y = c.y * s;
            var tx = txt(c.text || "GİZLİ", F.sansBold, (c.size || 96) * s, P.warn, 0, 0, "L", 80), r = measure(tx);
            placeTL(tx, x - r.width / 2, y - r.height / 2);
            var bx = rect("stamp_frame", r.width + 64 * s, r.height + 48 * s, P.warn, x, y, { stroke: 10 * s, round: 10 * s });
            var nul = rigAt("stampm_ctrl", [tx, bx], x, y);
            nul.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(c.rot === undefined ? -8 : c.rot);
            var sc = nul.property("ADBE Transform Group").property("ADBE Scale");
            sc.setValuesAtTimes([t, t + 2 * f1, t + 4 * f1], [[185, 185, 100], [92, 92, 100], [100, 100, 100]]);
            holdKeys(sc);
            tx.inPoint = t; bx.inPoint = t; outAt(tx, t1); outAt(bx, t1);
            nul.outPoint = t1;
            sfx("stamp", t + 2 * f1, -4);
        }
        // Manila dosya: gövde + sekme + üst kenar gölgesi. spec { y (üst), h, at }
        function folderShape(c, b, t0, t1) {
            var x0 = 65 * s, w = W - 130 * s, top = (c.y || 300) * s, h = (c.h || 1000) * s;
            var tab = rect("folder_tab", w * 0.34, 70 * s, MANILA, x0 + w * 0.17, top - 24 * s, { round: 14 * s });
            var body = rect("folder", w, h, MANILA, x0 + w / 2, top + h / 2, { round: 12 * s });
            softShadow(body, 40, 14, 50);
            var edge = rect("folder_edge", w, 8 * s, "#B4955A", x0 + w / 2, top + 4 * s);
            group("folder_ctrl", [tab, body, edge], CX, top + h / 2, tAt(b, c.at, t0, t1, 0), t1, "pop");
            sfx("paper", tAt(b, c.at, t0, t1, 0), -8);
        }
        // İkiye bölünmüş iki kutu (02: görünüşte ↔ gerçekte): sol kart rengi, sağ mürekkep. spec { y, h, left:{k, v, at}, right:{k, v, at} }
        function splitBoxes(c, b, t0, t1) {
            var y = (c.y || 840) * s, h = (c.h || 440) * s, bw = 450 * s, xs = [65 * s + bw / 2, W - 65 * s - bw / 2], sides = [c.left, c.right], q;
            for (q = 0; q < 2; q++) {
                var sd = sides[q], ta = tAt(b, sd.at, t0, t1, 0.2 + q * 0.6), dk = q === 1;
                var box = rect("split_box", bw, h, dk ? P.ink : P.card, xs[q], y + h / 2);
                softShadow(box, 30, 10, 30);
                var kk = txt(sd.k, F.mono, 34 * s, dk ? B.color.accent : P.muted, 0, 0, "L", 160);
                var vv = txt(sd.v, F.serif, 104 * s, dk ? P.card : P.ink, 0, 0, "L");
                fitText(vv, bw - 80 * s);
                kk.moveBefore(box); vv.moveBefore(box);
                placeTL(kk, xs[q] - bw / 2 + 40 * s, y + 44 * s);
                placeTL(vv, xs[q] - bw / 2 + 40 * s, y + 124 * s);
                group("split_ctrl", [box, kk, vv], xs[q], y + h / 2, ta, t1, "step");
                sfx("paper", ta, -12);
            }
        }
        // Ekran uzayında kesik portre (scripts/tools/cutout.py: rembg + beyaz kontur): gölge, alttan kayarak + 0.5 sn kaynama.
        // spec { file, x, y (merkez), w, at }
        function cutoutImg(c, b, t0, t1) {
            var t = tAt(b, c.at, t0, t1, 0.4), it = item(c.file), L = comp.layers.add(it), k = c.w * s / it.width;
            L.name = "cutout_" + c.file.replace(/^.*\//, "");
            L.property("ADBE Transform Group").property("ADBE Position").setValue([c.x * s, c.y * s]);
            L.property("ADBE Transform Group").property("ADBE Scale").setValue([k * 100, k * 100, 100]);
            softShadow(L, 65, 18, 44);
            stepIn(L, t); outAt(L, t1);
            boil(L, 1.6 * s, t, 0.5);
            sfx("paper", t, -8);
        }
        // --- Kinetik Atlas (em-style-kinetic-atlas; beats.json > style "kinetik-atlas") ------------------------------------
        // Referans dil: harita tabanlı, kamera hareketli kısa videolar + kinetik tipografi.
        // Koyu doğal renk harita + sürekli kamera (relief_map zinciri), Anton dev sayı, Archivo Expanded etiket (kutusuz, gölgeli),
        // mono HUD, kelime kelime sert kesmeli Anton yazı (slam/lockup), Trim ile çizilen çizgi.
        var ATLAS = BEATS.style === "kinetik-atlas";
        var FA = F.atlas || "ArchivoExpanded-Black", FAB = F.atlasBold || "ArchivoExpanded-Bold", FI = F.impact || "Anton-Regular";
        // paperMap (tarihsel kağıt harita, historical-maps.md): etiket mürekkep rengi + kağıt halesi; vurgu renkli = fosforlu kalem kutusu
        var PAPERMAP = !!BEATS.paperMap, INKC = P.mapInk || "#2C2822", PAPERC = P.mapPaper || "#F3DFC5";
        function atlasHex(c) { return c === "warn" || c === "red" ? P.warn : (c === "ink" ? (PAPERMAP ? INKC : "#F4F2EE") : (c === "white" ? "#F4F2EE" : B.color.accent)); }
        function markerBox(name, r, t, t1) {   // yazının arkasında hafif eğik fosforlu kalem şeridi (soldan çizilir)
            var hb = rect(name, r.width + 34 * s, r.height * 0.86, B.color.accent, 0, r.height * 0.04, {});
            hb.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-1.2);
            hb.property("ADBE Transform Group").property("ADBE Opacity").setValue(88);
            hb.inPoint = t; outAt(hb, t1); wipeIn(hb, t, 0.25);
            return hb;
        }
        function atlasHud(c, b, t0, t1) {   // sol üst yıl/yer göstergesi (sekme yerine). spec { text, at }
            var t = tAt(b, c.at, t0, t1, 0), tx = txt(c.text, F.mono, 30 * s, "#F4F2EE", 0, 0, "L", 140), r = measure(tx);
            var h = r.height + 28 * s, w = r.width + 70 * s, x0 = 65 * s, y0 = (BEATS.tabY || 236) * s;
            var bg = rect("hud_bg", w, h, DARK, x0 + w / 2, y0 + h / 2);
            bg.property("ADBE Transform Group").property("ADBE Opacity").setValue(60);
            var bar = rect("hud_bar", 12 * s, h, B.color.accent, x0 + 6 * s, y0 + h / 2);
            tx.moveBefore(bar);
            placeTL(tx, x0 + 34 * s, y0 + h / 2 - r.height / 2);
            bg.inPoint = t; outAtKeep(bg, t1); bar.inPoint = t; outAt(bar, t1); tx.inPoint = t; outAt(tx, t1);
            wipeIn(bg, t, 0.3); wipeIn(tx, t + 0.05, 0.3);   // kutu yazıyla açılır (boş koyu kutu bir an göründü)
        }
        // Dev Anton sayı + mono birim satırı (geopicofficial "450 KM"). spec { text | value+suffix, sub, at, x, y (sol-üst ya da
        // align R → sağ-üst), size, color (lime = vurgu rengi | white | warn), count:[a, b] (sayaç, value gerekir) }
        function atlasNum(c, b, t0, t1) {
            var t = tAt(b, c.at, t0, t1, 0.15), hex = atlasHex(c.color), suf = c.suffix || "";
            var str = c.text !== undefined ? c.text : thousands(c.value) + suf;
            var L = txt(str, FI, (c.size || 300) * s, hex, 0, 0, "L", 0), r = measure(L);
            var x = c.align === "R" ? c.x * s - r.width : c.x * s, y = c.y * s;
            placeTL(L, x, y);
            if (PAPERMAP) softShadow(L, 100, 0, 16, PAPERC); else softShadow(L, 70, 0, 30);
            var parts = [L];
            if (c.sub) {
                var sb = txt(c.sub, F.mono, 34 * s, PAPERMAP ? INKC : "#F4F2EE", 0, 0, "L", 140), rs = measure(sb);
                placeTL(sb, c.align === "R" ? c.x * s - rs.width : x + 6 * s, y + r.height + 22 * s);
                if (PAPERMAP) softShadow(sb, 100, 0, 8, PAPERC); else softShadow(sb, 85, 0, 10);
                parts.push(sb);
            }
            if (c.count) {
                var ca = tAt(b, c.count[0], t0, t1, 0.2), cb = Math.max(tAt(b, c.count[1], t0, t1, 1.4), ca + 0.4);
                // adla eriş: softShadow önce eklendi → effect(1) gölge olur, sayaç NaN
                var sl = L.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
                sl.name = "count";
                L.property("ADBE Effect Parade").property("count").property(1).setValuesAtTimes([ca, cb], [0, c.value]);
                emEase(L.property("ADBE Effect Parade").property("count").property(1), B);
                L.property("ADBE Text Properties").property("ADBE Text Document").expression =
                    'var n = Math.round(effect("count")(1).value).toString(); n.replace(/\\B(?=(\\d{3})+(?!\\d))/g, ".") + "' + suf + '";';
                for (var q = 0; q < 8; q++) sfx("tick", ca + (cb - ca) * q / 8, -20);
            }
            var rb = measure(L);
            group("num_ctrl", parts, x + rb.width / 2, y + rb.height / 2, t, t1, "smooth");
            sfx("hit", t, -12);
        }
        // Kelime kelime sert kesme (grafficmars/stin113): Anton satırlar kendi kelimelerinde, easing yok — yalnız 3 karelik
        // 112 → 100 vuruş. spec { lines:[{text, at, color, size, font}], x, y (ilk satır üstü), lh (satır aralığı katsayısı) }
        function slamLines(c, b, t0, t1) {
            var y = (c.y || 420) * s, x = (c.x || 70) * s, k;
            for (k = 0; k < c.lines.length; k++) {
                var ln = c.lines[k], fs = (ln.size || c.size || 200) * s, t = tAt(b, ln.at, t0, t1, 0.05 + k * 0.25);
                var L = txt(ln.text, ln.font === "atlas" ? FA : FI, fs, ln.color ? atlasHex(ln.color) : "#F4F2EE", 0, 0, "L", ln.font === "atlas" ? 20 : 0);
                fitText(L, W - x - 60 * s);
                var r = placeTL(L, x, y);
                softShadow(L, 60, 0, 24);
                var sc = L.property("ADBE Transform Group").property("ADBE Scale");
                sc.setValuesAtTimes([t, t + 3 * f1], [[112, 112, 100], [100, 100, 100]]);
                L.inPoint = t; outAt(L, t1);
                sfx(ln.sfx || "hit", t, ln.db || -10);
                y += measure(L).height + (c.gap === undefined ? 26 : c.gap) * s;
            }
        }
        // Trim ile çizilen ekran uzayı çizgisi (kılıç, işaret). spec [{pts:[[x,y]...] (1080 uzayı), at, dur, color, width}]
        function drawLines(list, b, t0, t1) {
            for (var k = 0; k < list.length; k++) {
                var c = list[k], pts = [], q, t = tAt(b, c.at, t0, t1, 0.2);
                for (q = 0; q < c.pts.length; q++) pts.push([c.pts[q][0] * s, c.pts[q][1] * s]);
                var p = path("line", pts, atlasHex(c.color), (c.width || 10) * s);
                p.end.setValuesAtTimes([t, t + (c.dur || 0.8)], [0, 100]);
                emEase(p.end, B);
                var gl = p.layer.property("ADBE Effect Parade").addProperty("ADBE Glo2");
                gl.property("ADBE Glo2-0003").setValue(30 * s);
                p.layer.inPoint = t; outAt(p.layer, t1);
                sfx("swoosh_fast", t, -14);
            }
        }
        // Alfa PNG nesne (kesik kılıç vb.): ekran uzayı, açı, vurgu renkli dış parlama, soldan silinerek giriş + yavaş itme.
        // spec [{file, x, y (merkez), w, rot, at, wipe (sn), glow:false}] — nesne iki çizgiyle değil gerçek kesik görselle gösterilir
        function imageObjs(list, b, t0, t1) {
            for (var k = 0; k < list.length; k++) {
                var c = list[k], t = tAt(b, c.at, t0, t1, 0.2), L = comp.layers.add(item(c.file));
                var kk = (c.w || 900) * s / L.source.width * 100, tr = L.property("ADBE Transform Group");
                tr.property("ADBE Position").setValue([c.x * s, c.y * s]);
                tr.property("ADBE Rotate Z").setValue(c.rot || 0);
                tr.property("ADBE Scale").setValuesAtTimes([t, t1], [[kk, kk, 100], [kk * 1.05, kk * 1.05, 100]]);
                if (c.glow !== false) {
                    var gs = L.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
                    gs.property(1).setValue(emHex(B.color.accent)); gs.property(2).setValue(70);
                    gs.property(4).setValue(0); gs.property(5).setValue(36 * s);
                }
                L.inPoint = t; outAt(L, t1);
                wipeIn(L, t, c.wipe || 0.9, 270);
                sfx("swoosh_fast", t, -10);
            }
        }
        // Arşiv beat'lerinin ortak üst katmanı (sıra: yıl/numara → sayı → çipler → daktilo → alıntı → damga → kaynak)
        function overlays(b, t0, t1) {
            var k;
            if (b.hud) atlasHud(b.hud, b, t0, t1);
            for (k = 0; b.nums && k < b.nums.length; k++) atlasNum(b.nums[k], b, t0, t1);
            if (b.slam) slamLines(b.slam, b, t0, t1);
            if (b.draw) drawLines(b.draw, b, t0, t1);
            if (b.images) imageObjs(b.images, b, t0, t1);
            // photos: iğneli arşiv kartları (Kinetik Atlas pinPhoto; `cards` adı dossier'nin — çift basılmasın)
            for (k = 0; b.photos && k < b.photos.length; k++) printPhoto(b.photos[k].file, tAt(b, b.photos[k].at, t0, t1, 0.2), t1, b.photos[k]);
            if (b.year) bigYear(b.year, b, t0, t1);
            if (b.num) bigNum(b.num, b, t0, t1);
            if (b.doc) docCard(b.doc, b, t0, t1);
            if (b.stat) statBox(b.stat, b, t0, t1);
            for (k = 0; b.chips && k < b.chips.length; k++) pillChip(b.chips[k], b, t0, t1);
            if (b.typed) typedBox(b.typed, b, t0, t1);
            if (b.inkQuote) inkQuote(b.inkQuote, b, t0, t1);
            if (b.stamp) stampMark(b.stamp, b, t0, t1);
            for (k = 0; b.credits && k < b.credits.length; k++) creditLine(b.credits[k], b, t0, t1);
        }

        // relief_map — gri kabartma plaka (scripts/tools/relief_map.py çıktısı: base + grup dolguları + relief_out.json) üstünde
        // kamera (CX/CY %, Z) + dolguların silinerek gelişi + rota şeridi/yay (plaka uzayında çizilen shape, Trim ile ilerler,
        // ekranda sabit kalınlık) + iğne/etiket (toComp ile plakaya kilitli, etiket kenarda güvenli alana kıstırılır) + mover.
        // Z: plaka yüksekliği / kare yüksekliği (1 = plaka boyu ekran boyu; < 1 kapak ölçeğine kıstırılır → harita hep tam ekran),
        // CX/CY: ekran ortasındaki plaka noktası (%). Plaka kenarı kadraja girmez (AX/AY clamp; maps.md).
        // spec { dir, base, layers:[{id, at, wipe, dur, op}], cam:[[t, cx, cy, z]], routes:[{id, at:[a,b] | stops:[[nokta, t]]}],
        //   arcs:[{id, from, to, bend, at|keys, dash, flow, arrow}], pins:[{point, label, lime (vurgu rengi), at, until, below}],
        //   movers:[{path, at|keys, label}], cutout, card, place + overlays (year, num, stat, chips, credits…) }
        // Art arda gelen relief_map beat'leri tek harita gibi akar ("iki harita arasında sert geçiş yerine
        // dinamik"): yeni beat öncekinin bitişinde 2 kare üst üste başlar, kamera önceki son konumdan 0.9 sn'de süzülür, ortak
        // dolgular kesintisiz sürer, yeni dolgu solarak gelir, düşen dolgu solarak gider. b.chain:false → eski sert kesme.
        var RELIEF_PREV = null, RM_N = 0, RM_IDS = {};
        function reliefMap(b) {
            // beat bazında paperMap: koyu atlas plakası (beyaz etiket) ile kağıt pafta (mürekkep etiket) aynı videoda
            PAPERMAP = b.paperMap !== undefined ? !!b.paperMap : !!BEATS.paperMap;
            var chain = RELIEF_PREV && Math.abs(RELIEF_PREV.t1 - beatStart(b)) < 0.25 && b.chain !== false;
            // Zincir geçişi (haritalar arası ani atlama olmasın): sonraki beat zincirliyse bu beat'in
            // katmanları OV sn daha yaşar ve OV boyunca söner; yeni beat'in zemini/plakası OV'de belirir → eski iğne, yay, çip
            // bir karede yok olmaz, üst üste erir. Kamera ve RELIEF_PREV nominal bitişi (tN) kullanır.
            var OV = 0.4, nb = null, bi2;
            for (bi2 = 0; bi2 < BEATS.beats.length; bi2++)
                if (BEATS.beats[bi2] !== b && BEATS.beats[bi2].type === "relief_map" && Math.abs(beatStart(BEATS.beats[bi2]) - untilT(b)) < 0.25) nb = BEATS.beats[bi2];
            // Farklı plakaya geçiş (tam-harita "haritanın içinden harita": geniş harita → pafta → şehir planı
            // ): XF sn çapraz geçiş; kamera ve dolgular yeni plakaya devredilmez (koordinatlar başka plakanın).
            var sameNext = nb && (nb.dir || "media/map/relief") === (b.dir || "media/map/relief");
            var ovOut = nb && nb.chain !== false ? (sameNext ? OV : (BEATS.mapCrossfade || 0.6)) : 0;
            var ovIn = chain ? RELIEF_PREV.ov : 0, sameDir = chain && RELIEF_PREV.dir === (b.dir || "media/map/relief");
            var t0 = chain ? RELIEF_PREV.t1 - 2 * f1 : beatStart(b), tN = untilT(b), t1 = tN + ovOut, dir = b.dir || "media/map/relief", D = readJSON(dir + "/relief_out.json");
            OUT_FR = ovOut ? Math.round(ovOut / f1) : 6;
            // id benzersiz olmalı: ifadeler katmanı adla bulur; aynı satırdan bölünmüş iki beat (startWord) "rm1_cam"ı paylaşınca
            // ilki ikincinin kamerasını kullanır
            RM_N++;
            var pw = D.size[0], ph = D.size[1], id = "rm" + b.from + (RM_N > 1 && RM_IDS["rm" + b.from] ? "_" + RM_N : ""), k, q;
            RM_IDS[id] = true;
            function T(v, d) { return tAt(b, v, t0, t1, d); }
            function pt(p) {   // nokta adı (relief_out > points | beats.json > mapPoints %) ya da [x%, y%]
                if (typeof p === "string") {
                    if (D.points[p]) return D.points[p];
                    if (!BEATS.mapPoints || !BEATS.mapPoints[p]) throw new Error("harita noktası yok: " + p);
                    p = BEATS.mapPoints[p];
                }
                return [p[0] / 100 * pw, p[1] / 100 * ph];
            }
            var rgnd = groundFill(DARK, t0, t1);
            if (ovIn) rgnd.property("ADBE Transform Group").property("ADBE Opacity").setValuesAtTimes([t0, t0 + ovIn], [0, 100]);
            comp.motionBlur = true;
            var cam = comp.layers.addNull();
            cam.name = id + "_cam";
            // efekt eklemek önceki efekt referanslarını geçersiz kılar ("Object is invalid") → önce hepsini ekle, sonra adla al
            var cfx = cam.property("ADBE Effect Parade"), snames = ["CX", "CY", "Z", "K", "AX", "AY"];
            for (k = 0; k < snames.length; k++) cfx.addProperty("ADBE Slider Control").name = snames[k];
            function slider(nm) { return cam.property("ADBE Effect Parade").property(nm).property(1); }
            var pcx = slider("CX"), pcy = slider("CY"), pz = slider("Z"), pk = slider("K"), pax = slider("AX"), pay = slider("AY");
            var ts = [], vx = [], vy = [], vz = [];
            if (sameDir) { ts.push(t0); vx.push(RELIEF_PREV.cx); vy.push(RELIEF_PREV.cy); vz.push(RELIEF_PREV.z); }
            for (k = 0; k < b.cam.length; k++) {
                var tk0 = ts.length ? ts[ts.length - 1] + (chain && k === 0 ? 0.9 : 0.1) : t0;
                // kamera gerçekten yer değiştiriyorsa en az 0.7 sn (kelime erken/bulunamadı → iki anahtar 0.1 sn arayla
                // kalıyor, kamera bir karede zıplıyordu)
                if (ts.length) {
                    var mv = Math.abs(b.cam[k][1] - vx[vx.length - 1]) + Math.abs(b.cam[k][2] - vy[vy.length - 1]) + Math.abs(b.cam[k][3] - vz[vz.length - 1]) * 20;
                    if (mv > 0.5) tk0 = Math.max(tk0, ts[ts.length - 1] + 0.7);
                }
                ts.push(Math.min(Math.max(T(b.cam[k][0], 0), tk0), Math.max(tN - 0.05, tk0)));
                vx.push(b.cam[k][1]); vy.push(b.cam[k][2]); vz.push(b.cam[k][3]);
            }
            if (ts.length === 1) { pcx.setValue(vx[0]); pcy.setValue(vy[0]); pz.setValue(vz[0]); }
            else {
                pcx.setValuesAtTimes(ts, vx); pcy.setValuesAtTimes(ts, vy); pz.setValuesAtTimes(ts, vz);
                emEase(pcx, B); emEase(pcy, B); emEase(pz, B);
            }
            var cref = 'thisComp.layer("' + cam.name + '").effect';
            // Harita her zaman ekranı TAM kaplar (bant/boş şerit yok) → ölçek kapak değerinin altına inmez.
            // Geniş bölge sığmıyorsa plakayı dikey üret (relief_map.py size, ör. 4320×5760) ya da takip kamerası kullan.
            pk.expression = "Math.max(" + cref + '("Z")(1) * ' + H + " / " + ph + ", " + (W / pw).toFixed(5) + ", " + (H / ph).toFixed(5) + ");";
            pax.expression = "var k = " + cref + '("K")(1), a = ' + cref + '("CX")(1) / 100 * ' + pw + ", h = " + (W / 2) + " / k;" +
                " (" + pw + " * k >= " + W + ") ? clamp(a, h, " + pw + " - h) : " + (pw / 2) + ";";
            pay.expression = "var k = " + cref + '("K")(1), a = ' + cref + '("CY")(1) / 100 * ' + ph + ", h = " + (H / 2) + " / k;" +
                " (" + ph + " * k >= " + H + ") ? clamp(a, h, " + ph + " - h) : " + (ph / 2) + ";";
            cam.inPoint = t0; cam.outPoint = t1;
            function lockToCam(L) {   // plaka uzayı: anchor = kamera noktası (plaka px), konum = ekran ortası, ölçek = K
                var tr = L.property("ADBE Transform Group");
                tr.property("ADBE Anchor Point").expression = "[" + cref + '("AX")(1), ' + cref + '("AY")(1)];';
                tr.property("ADBE Position").setValue([CX, H / 2]);
                tr.property("ADBE Scale").expression = "var k = " + cref + '("K")(1) * 100; [k, k];';
                L.motionBlur = true;
                L.inPoint = t0; L.outPoint = t1;
            }
            var base = comp.layers.add(item(dir + "/" + (b.base || "base") + ".png"));
            base.name = id + "_base";
            lockToCam(base);
            if (ovIn) base.property("ADBE Transform Group").property("ADBE Opacity").setValuesAtTimes([t0, t0 + ovIn], [0, 100]);
            var bref = 'thisComp.layer("' + base.name + '")';
            for (k = 0; b.layers && k < b.layers.length; k++) {
                var ly = b.layers[k], LL = comp.layers.add(item(dir + "/" + ly.id + ".png"));
                LL.name = id + "_" + ly.id;
                lockToCam(LL);
                var lop = ly.op === undefined ? 100 : ly.op, lopP = LL.property("ADBE Transform Group").property("ADBE Opacity");
                var pop = sameDir ? RELIEF_PREV.layers[ly.id] : undefined;
                if (sameDir && ly.at === undefined && pop !== lop) lopP.setValuesAtTimes([t0, t0 + 0.5], [pop === undefined ? 0 : pop, lop]);
                else if (ly.op !== undefined) lopP.setValue(ly.op);
                var ta = T(ly.at, 0);
                if (ta > t0 + 0.01) {   // dolgu silinerek gelir (270 soldan → Mısır'dan Hindistan'a sırayla)
                    var wp = LL.property("ADBE Effect Parade").addProperty("ADBE Linear Wipe");
                    wp.property("ADBE Linear Wipe-0002").setValue(ly.wipe === undefined ? 270 : ly.wipe);
                    wp.property("ADBE Linear Wipe-0003").setValue(300);
                    wp.property("ADBE Linear Wipe-0001").setValuesAtTimes([ta, ta + (ly.dur || 1.2)], [100, 0]);
                    emEase(wp.property("ADBE Linear Wipe-0001"), B);
                    sfx("swoosh_fast", ta, -14);
                }
            }
            var nowLayers = {};
            for (k = 0; b.layers && k < b.layers.length; k++) nowLayers[b.layers[k].id] = b.layers[k].op === undefined ? 100 : b.layers[k].op;
            if (sameDir) for (var pid in RELIEF_PREV.layers) {   // önceki beat'te olup bunda olmayan dolgu solarak gider
                if (nowLayers[pid] !== undefined) continue;
                var GL = comp.layers.add(item(dir + "/" + pid + ".png"));
                GL.name = id + "_" + pid + "_out";
                lockToCam(GL);
                GL.property("ADBE Transform Group").property("ADBE Opacity").setValuesAtTimes([t0, t0 + 0.6], [RELIEF_PREV.layers[pid], 0]);
                GL.outPoint = t0 + 0.6;
            }
            // --- şerit/yay: plaka px'inde shape; Trim End = parçalı ease ifadesi; kalınlık ekranda sabit
            function fixTimes(K) { for (var i = 1; i < K.length; i++) if (K[i][0] < K[i - 1][0] + 0.05) K[i][0] = K[i - 1][0] + 0.05; return K; }
            function keysOf(spec, dflt) {   // keys:[[t, f]] | at:[a, b] → [[t, f]] (f 0–1)
                var K = [], a;
                if (spec.keys) for (a = 0; a < spec.keys.length; a++) K.push([T(spec.keys[a][0]), spec.keys[a][1]]);
                else { a = spec.at || dflt; K.push([T(a[0]), 0], [Math.max(T(a[1]), T(a[0]) + 0.3), 1]); }
                return fixTimes(K);
            }
            function fracExpr(K) {   // zaman → f (0–1), anahtarlar arası ease
                var o = [], a;
                for (a = 0; a < K.length; a++) o.push("[" + K[a][0].toFixed(3) + "," + K[a][1].toFixed(4) + "]");
                return "var K = [" + o.join(",") + "], f = K[0][1], i;" +
                    " for (i = 0; i < K.length - 1; i++) { if (time < K[i + 1][0]) { f = time < K[i][0] ? K[i][1] :" +
                    " ease(time, K[i][0], K[i + 1][0], K[i][1], K[i + 1][1]); break; } f = K[i + 1][1]; }";
            }
            function polyLen(pts) {
                var cum = [0], tot = 0, a;
                for (a = 1; a < pts.length; a++) { tot += Math.sqrt(Math.pow(pts[a][0] - pts[a - 1][0], 2) + Math.pow(pts[a][1] - pts[a - 1][1], 2)); cum.push(tot); }
                return { cum: cum, tot: tot };
            }
            function arcPts(a, z, bend) {   // kuadratik yay; bend > 0 → gidiş yönünün soluna (doğuya giderken kuzeye) bükülür
                var cx = (a[0] + z[0]) / 2 + (z[1] - a[1]) * bend, cy = (a[1] + z[1]) / 2 - (z[0] - a[0]) * bend, o = [], i, u;
                for (i = 0; i <= 24; i++) {
                    u = i / 24;
                    o.push([(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * cx + u * u * z[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * cy + u * u * z[1]]);
                }
                return o;
            }
            function strokePath(name, pts, spec, K) {
                var L = comp.layers.addShape();
                L.name = name;
                var root = L.property("ADBE Root Vectors Group"), sh = new Shape();
                sh.vertices = pts; sh.closed = false;
                var g = root.addProperty("ADBE Vector Group").property("ADBE Vectors Group");
                g.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(sh);
                var inv = " / (thisLayer.transform.scale[0] / 100)", wd = (spec.width || 9) * s, strokes = [], a;
                function stroke(w, op) {   // ilk eklenen üstte: çekirdek, sonra geniş yarı saydam hale (parlayan şerit)
                    var st = g.addProperty("ADBE Vector Graphic - Stroke");
                    st.property("ADBE Vector Stroke Color").setValue(emHex(spec.color || B.color.accent));
                    st.property("ADBE Vector Stroke Width").setValue(w);
                    st.property("ADBE Vector Stroke Width").expression = "value" + inv + ";";
                    st.property("ADBE Vector Stroke Opacity").setValue(op);
                    st.property("ADBE Vector Stroke Line Cap").setValue(2);
                    st.property("ADBE Vector Stroke Line Join").setValue(2);
                    strokes.push(g.numProperties);   // referans değil sıra no: kardeş eklemek referansı geçersiz kılar
                }
                stroke(wd, 100);
                if (spec.glow !== false) stroke(wd * 3.4, 26);
                for (a = 0; spec.dash && a < strokes.length; a++) {
                    var ds = g.property(strokes[a]).property("ADBE Vector Stroke Dashes");
                    var d1 = ds.addProperty("ADBE Vector Stroke Dash 1");
                    d1.setValue((spec.flow ? 8 : 28) * s); d1.expression = "value" + inv + ";";
                    var g1 = g.property(strokes[a]).property("ADBE Vector Stroke Dashes").addProperty("ADBE Vector Stroke Gap 1");
                    g1.setValue(24 * s); g1.expression = "value" + inv + ";";
                    if (spec.flow) {   // telgraf: kesikler hat boyunca akar (mors sinyali)
                        var off = g.property(strokes[a]).property("ADBE Vector Stroke Dashes").addProperty("ADBE Vector Stroke Offset");
                        off.expression = "-time * 140" + inv + ";";
                    }
                }
                root.addProperty("ADBE Vector Filter - Trim").property("ADBE Vector Trim End").expression = fracExpr(K) + " f * 100;";
                lockToCam(L);
                return L;
            }
            var paths = {};
            for (k = 0; b.routes && k < b.routes.length; k++) {
                var rs = b.routes[k], rp = D.routes[rs.id], pl, K;
                if (!rp) throw new Error("rota yok: " + rs.id);
                pl = polyLen(rp);
                if (rs.stops) {   // her durak kendi kelimesinde: f = durağa en yakın köşenin rota boyundaki payı
                    K = [];
                    for (q = 0; q < rs.stops.length; q++) {
                        var sp = pt(rs.stops[q][0]), best = 0, bd = 1e15, v, dd;
                        for (v = 0; v < rp.length; v++) { dd = Math.pow(rp[v][0] - sp[0], 2) + Math.pow(rp[v][1] - sp[1], 2); if (dd < bd) { bd = dd; best = v; } }
                        K.push([T(rs.stops[q][1]), pl.cum[best] / pl.tot]);
                    }
                    K = fixTimes(K);
                } else K = keysOf(rs, [0.2, 1.4]);
                paths[rs.id] = { pts: rp, cum: pl.cum, tot: pl.tot, K: K };
                strokePath(id + "_route_" + rs.id, rp, rs, K);
                sfx("swoosh_fast", K[0][0], -14);
            }
            for (k = 0; b.arcs && k < b.arcs.length; k++) {
                var ar = b.arcs[k], ap = arcPts(pt(ar.from), pt(ar.to), ar.bend === undefined ? 0.16 : ar.bend), apl = polyLen(ap);
                var AK = keysOf(ar, [0.2, 1.2]);
                paths[ar.id] = { pts: ap, cum: apl.cum, tot: apl.tot, K: AK };
                strokePath(id + "_arc_" + ar.id, ap, ar, AK);
                if (ar.arrow) {   // ok ucu: son parçanın açısıyla, yay bitince
                    var e = ap[ap.length - 1], e0 = ap[ap.length - 3], ang = Math.atan2(e[1] - e0[1], e[0] - e0[0]) * 180 / Math.PI, hs = 34 * s;
                    var hd = path(id + "_arrowhead", [[-hs, -hs * 0.8], [0, 0], [-hs, hs * 0.8]], ar.color || B.color.accent, (ar.width || 9) * s);
                    hd.end.setValue(100);
                    hd.layer.property("ADBE Transform Group").property("ADBE Position").expression = bref + ".toComp([" + e[0].toFixed(1) + "," + e[1].toFixed(1) + "]);";
                    hd.layer.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(ang);
                    hd.layer.inPoint = AK[AK.length - 1][0] - 0.05; outAt(hd.layer, t1);
                }
                sfx("swoosh_fast", AK[0][0], -14);
            }
            // --- iğne + etiket (storyboard .pin / .lbl: kırmızı ya da vurgu renkli nokta, beyaz halka; teal ya da vurgu renkli etiket kutusu)
            for (k = 0; b.pins && k < b.pins.length; k++) {
                var pn = b.pins[k], tp = T(pn.at, 0.3), tu = pn.until !== undefined ? T(pn.until) : t1, pq = pt(pn.point);
                var col = pn.color ? atlasHex(pn.color) : (pn.lime ? B.color.accent : P.warn), at2 = "[" + pq[0].toFixed(1) + "," + pq[1].toFixed(1) + "]";
                if (pn.color === "lime" || pn.color === "accent") pn.lime = true;   // vurgu rengi
                var halo = ellipse("pin_halo", 70 * s, col, 0, 0);
                halo.property("ADBE Transform Group").property("ADBE Opacity").setValue(28);
                var dot = ellipse("pin_dot", 30 * s, col, 0, 0);
                var ring = rect("pin_ring", 46 * s, 46 * s, "#FFFFFF", 0, 0, { stroke: 8 * s, round: 23 * s });
                var pnul = rig(id + "_pin" + k, [halo, dot, ring]);
                pnul.property("ADBE Transform Group").property("ADBE Position").expression = bref + ".toComp(" + at2 + ");";
                halo.inPoint = tp; outAtKeep(halo, tu); dot.inPoint = tp; outAt(dot, tu); ring.inPoint = tp; outAt(ring, tu);
                smoothPop(pnul, tp); pnul.outPoint = tu;
                sfx("pop", tp, -10);
                if (pn.label && ATLAS) {   // Kinetik Atlas: kutusuz Archivo Expanded etiket, gölgeli; side r | l | b | t
                    var acol = PAPERMAP ? (pn.color === "red" || pn.color === "warn" ? P.warn : INKC) : (pn.lime ? B.color.accent : "#F4F2EE");
                    var al = txt(pn.label, FAB, 40 * s, acol, 0, 0, "L", 60), ar2 = measure(al);
                    if (PAPERMAP) softShadow(al, 100, 0, 9, PAPERC); else softShadow(al, 95, 0, 14);
                    placeTL(al, -ar2.width / 2, -ar2.height / 2);
                    var sd = pn.side || (pn.below ? "b" : "r"), gx = ar2.width / 2 + 36 * s, gy = ar2.height / 2 + 34 * s;
                    var adx = sd === "r" ? gx : (sd === "l" ? -gx : 0), ady = sd === "b" ? gy : (sd === "t" ? -gy : 0);
                    var aparts = [al];
                    if (PAPERMAP && pn.lime) { var ahb = markerBox(id + "_alhl" + k, ar2, tp + 0.05, tu); al.moveBefore(ahb); aparts = [ahb, al]; }
                    var alo = 60 * s + ar2.width / 2, ahi = W - 140 * s - ar2.width / 2, anul = rig(id + "_alb" + k, aparts);
                    anul.property("ADBE Transform Group").property("ADBE Position").expression =
                        "var p = " + bref + ".toComp(" + at2 + "); [clamp(p[0] + " + adx.toFixed(1) + ", " + alo.toFixed(1) + ", " + ahi.toFixed(1) + "), p[1] + " + ady.toFixed(1) + "];";
                    al.inPoint = tp + 0.1; outAt(al, tu);
                    al.property("ADBE Transform Group").property("ADBE Opacity").expression =
                        "var p = " + bref + ".toComp(" + at2 + "); value * linear(Math.min(p[0], " + W + " - p[0]), 0, " + (40 * s) + ", 0, 1);";
                    wipeIn(al, tp + 0.1, 0.3, sd === "l" ? 90 : 270);
                    anul.outPoint = tu;
                } else if (pn.label) {
                    var lt = txt(pn.label, F.mono, 34 * s, pn.lime ? P.ink : "#F4F2EE", 0, 0, "L", 100), lr = measure(lt);
                    var lw = lr.width + 36 * s, lh2 = lr.height + 26 * s;
                    var lbg = rect("pin_lbl", lw, lh2, pn.lime ? B.color.accent : TEAL, 0, 0);
                    lt.moveBefore(lbg);
                    placeTL(lt, -lr.width / 2, -lr.height / 2);
                    var lnul = rig(id + "_lbl" + k, [lbg, lt]);
                    var lo = 60 * s + lw / 2, hi = W - 140 * s - lw / 2, dy = (pn.below ? 1 : -1) * (lh2 / 2 + 38 * s);
                    lnul.property("ADBE Transform Group").property("ADBE Position").expression =
                        "var p = " + bref + ".toComp(" + at2 + "); [clamp(p[0], " + lo.toFixed(1) + ", " + hi.toFixed(1) + "), p[1] + " + dy.toFixed(1) + "];";
                    lbg.inPoint = tp + 0.12; outAt(lbg, tu); lt.inPoint = tp + 0.12; outAt(lt, tu);
                    // iğne kadrajdan çıkınca etiket kenarda yığılmasın (kamera hedefe yaklaşınca eski duraklar üst üste biner)
                    lbg.property("ADBE Transform Group").property("ADBE Opacity").expression = lt.property("ADBE Transform Group").property("ADBE Opacity").expression =
                        "var p = " + bref + ".toComp(" + at2 + "); value * linear(Math.min(p[0], " + W + " - p[0]), 0, " + (40 * s) + ", 0, 1);";
                    smoothPop(lnul, tp + 0.12); lnul.outPoint = tu;
                }
            }
            // --- mover: şerit/yay boyunca kayan işaret (map_plates mover dili), varsayılan şeridin kendi anahtarları
            for (k = 0; b.movers && k < b.movers.length; k++) {
                var mv = b.movers[k], P0 = paths[mv.path];
                if (!P0) throw new Error("mover yolu yok: " + mv.path);
                var MK = mv.keys || mv.at ? keysOf(mv) : P0.K, tin = mv.from !== undefined ? T(mv.from) : MK[0][0] - 0.1;
                var mg = ellipse("mover_glow", 84 * s, B.color.accent, 0, 0);
                mg.property("ADBE Transform Group").property("ADBE Opacity").setValue(30);
                var md = ellipse("mover_dot", 30 * s, B.color.accent, 0, 0);
                var mr = rect("mover_ring", 52 * s, 52 * s, "#FFFFFF", 0, 0, { stroke: 4 * s, round: 26 * s });
                // labelLeft: etiket noktanın solunda (sağ kenara yakın hedef; uzun etiket kadrajdan taşar)
                var ml = txt(mv.label || "", F.sansBold, 36 * s, "#FFFFFF", 0, -30 * s, "L", 80);
                ml.property("ADBE Transform Group").property("ADBE Position").setValue([mv.labelLeft ? -46 * s - measure(ml).width : 46 * s, -30 * s]);
                softShadow(ml, 80, 0, 10);
                var mparts = [mg, md, mr, ml], mnul = rig(id + "_mover" + k, mparts);
                mg.inPoint = tin; outAtKeep(mg, t1);
                for (q = 1; q < mparts.length; q++) { mparts[q].inPoint = tin; outAt(mparts[q], t1); }
                mnul.property("ADBE Transform Group").property("ADBE Position").expression = fracExpr(MK) +
                    " var P = " + arr2(P0.pts) + ", C = " + arr2(P0.cum) + ", L = " + P0.tot.toFixed(1) + ";" +
                    " var d = f * L, j = 0; while (j < P.length - 2 && C[j + 1] < d) j++;" +
                    " var u = clamp((d - C[j]) / Math.max(C[j + 1] - C[j], 0.001), 0, 1);" +
                    " " + bref + ".toComp([P[j][0] + (P[j + 1][0] - P[j][0]) * u, P[j][1] + (P[j + 1][1] - P[j][1]) * u]);";
                mnul.inPoint = tin; mnul.outPoint = t1;
                sfx("pop", tin, -10);
            }
            // --- Kinetik Atlas: coğrafyaya yatık dev etiket (themapgpt "BAB EL-MANDEB"). labs:[{point | [x%, y%], text, angle,
            //     size, color, at, until}] — plakaya kilitli konum, ekranda sabit punto (kamera zoom'unda büyümez)
            for (k = 0; b.labs && k < b.labs.length; k++) {
                var lb = b.labs[k], lq = pt(lb.point), lta = T(lb.at, 0.2), ltu = lb.until !== undefined ? T(lb.until) : t1;
                var LB = txt(lb.text, lb.bold ? FAB : FA, (lb.size || 110) * s, atlasHex(lb.color || (PAPERMAP ? "ink" : "white")), 0, 0, "L", 40), lbr = measure(LB);
                placeTL(LB, -lbr.width / 2, -lbr.height / 2);
                if (PAPERMAP) softShadow(LB, 100, 0, 12, PAPERC); else softShadow(LB, 90, 0, 26);
                var lparts = [LB];
                if (lb.hl) { var lhb = markerBox(id + "_labhl" + k, lbr, lta - 0.05, ltu); LB.moveBefore(lhb); lparts = [lhb, LB]; }
                var lbn = rig(id + "_lab" + k, lparts);
                lbn.property("ADBE Transform Group").property("ADBE Position").expression = bref + ".toComp([" + lq[0].toFixed(1) + "," + lq[1].toFixed(1) + "]);";
                lbn.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(lb.angle || 0);
                LB.inPoint = lta; outAt(LB, ltu); lbn.outPoint = ltu;
                wipeIn(LB, lta, 0.4);
                sfx("swoosh_fast", lta, -12);
            }
            // --- dönem bayrağı (historical-maps.md): flags:[{point, file, ax, ay, at, until, scale}] — sprite (direk tabanı = anchor,
            //     make_plates.py > sprites.json), plakaya kilitli, ekranda sabit boy. Giriş: direk tabanından yükselir (ölçek Y,
            //     0.35 sn, küçük taşma); sonra durağan — sürekli dalgalanma yok (kanal kuralı).
            for (k = 0; b.flags && k < b.flags.length; k++) {
                var fg = b.flags[k], fq = pt(fg.point), fta = T(fg.at, 0.2), ftu = fg.until !== undefined ? T(fg.until) : t1;
                var FLG = comp.layers.add(item(fg.file)), ftr = FLG.property("ADBE Transform Group"), fk = (fg.scale || 1) * s * 100;
                FLG.name = id + "_flag" + k;
                ftr.property("ADBE Anchor Point").setValue([fg.ax, fg.ay]);
                ftr.property("ADBE Position").expression = bref + ".toComp([" + fq[0].toFixed(1) + "," + fq[1].toFixed(1) + "]);";
                var fsc = ftr.property("ADBE Scale");
                fsc.setValuesAtTimes([fta, fta + 9 * f1, fta + 13 * f1], [[fk, 0, 100], [fk, fk * 1.07, 100], [fk, fk, 100]]);
                emEase(fsc, B);
                softShadow(FLG, 45, 5, 9);
                FLG.inPoint = fta; outAt(FLG, ftu);
                FLG.property("ADBE Transform Group").property("ADBE Opacity").expression =   // kadrajdan çıkınca kenarda yığılmasın
                    "var p = " + bref + ".toComp([" + fq[0].toFixed(1) + "," + fq[1].toFixed(1) + "]); value * linear(Math.min(p[0], " + W + " - p[0]), -" + (20 * s) + ", " + (30 * s) + ", 0, 1);";
                sfx("pop", fta, -12);
            }
            // --- patlama / kesik işareti (demiryolu saldırıları): booms:[{point, at}] — kırmızı ✕ + halka, 2 karelik vuruş
            for (k = 0; b.booms && k < b.booms.length; k++) {
                var bm = b.booms[k], bq = pt(bm.point), bta = T(bm.at, 0.2), bs = 30 * s;
                var x1 = path("boom_a", [[-bs, -bs], [bs, bs]], P.warn, 10 * s), x2 = path("boom_b", [[bs, -bs], [-bs, bs]], P.warn, 10 * s);
                x1.end.setValue(100); x2.end.setValue(100);
                var brg = rect("boom_ring", 96 * s, 96 * s, P.warn, 0, 0, { stroke: 6 * s, round: 48 * s });
                brg.property("ADBE Transform Group").property("ADBE Opacity").setValue(55);
                var bnul = rig(id + "_boom" + k, [x1.layer, x2.layer, brg]);
                bnul.property("ADBE Transform Group").property("ADBE Position").expression = bref + ".toComp([" + bq[0].toFixed(1) + "," + bq[1].toFixed(1) + "]);";
                var bsc = bnul.property("ADBE Transform Group").property("ADBE Scale");
                bsc.setValuesAtTimes([bta, bta + 2 * f1, bta + 4 * f1], [[180, 180, 100], [90, 90, 100], [100, 100, 100]]);
                holdKeys(bsc);
                x1.layer.inPoint = bta; outAt(x1.layer, t1); x2.layer.inPoint = bta; outAt(x2.layer, t1); brg.inPoint = bta; outAtKeep(brg, t1);
                bnul.inPoint = bta; bnul.outPoint = t1;
                sfx("hit", bta, -12);
            }
            // --- mesafe halkası (1.300 km): ring {point, km, lat, at, dur, color} — plaka uzayında kesikli elips, Trim ile açılır
            if (b.ring) {
                var rg = b.ring, rq = pt(rg.point), rta = T(rg.at, 0.2);
                var ppdLon = pw / D.spanLon, spanLat = D.spanLon * Math.cos(D.center[1] * Math.PI / 180) * ph / pw, ppdLat = ph / spanLat;
                var rx = rg.km / (111.32 * Math.cos((rg.lat || D.center[1]) * Math.PI / 180)) * ppdLon, ry = rg.km / 110.57 * ppdLat;
                var RL = comp.layers.addShape();
                RL.name = id + "_ring";
                var rgv = RL.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group");
                var re = rgv.addProperty("ADBE Vector Shape - Ellipse");
                re.property("ADBE Vector Ellipse Size").setValue([rx * 2, ry * 2]);
                re.property("ADBE Vector Ellipse Position").setValue(rq);
                var rst = rgv.addProperty("ADBE Vector Graphic - Stroke");
                rst.property("ADBE Vector Stroke Color").setValue(emHex(atlasHex(rg.color || "warn")));
                rst.property("ADBE Vector Stroke Width").setValue(7 * s);
                rst.property("ADBE Vector Stroke Width").expression = "value / (thisLayer.transform.scale[0] / 100);";
                var rds = rgv.property(rgv.numProperties).property("ADBE Vector Stroke Dashes");
                rds.addProperty("ADBE Vector Stroke Dash 1").setValue(30 * s);
                rgv.property(rgv.numProperties).property("ADBE Vector Stroke Dashes").addProperty("ADBE Vector Stroke Gap 1").setValue(22 * s);
                var rtr = RL.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Trim").property("ADBE Vector Trim End");
                rtr.setValuesAtTimes([rta, rta + (rg.dur || 1.2)], [0, 100]);
                emEase(rtr, B);
                lockToCam(RL);
                sfx("swoosh_fast", rta, -12);
            }
            if (b.cutout) cutoutImg(b.cutout, b, t0, t1);
            if (b.card) printPhoto(b.card.file, T(b.card.at, 0.2), t1, b.card);
            if (b.place) placeLabel(b.place, null, T(b.place.at, 0.3), t1);
            overlays(b, t0, t1);
            RELIEF_PREV = { until: b.until, t1: tN, ov: ovOut, dir: dir, cx: pcx.valueAtTime(tN, false), cy: pcy.valueAtTime(tN, false), z: pz.valueAtTime(tN, false), layers: nowLayers };
            OUT_FR = 3;
        }

        // --- beat'ler ---------------------------------------------------------------------------
        var BEAT_FNS = {
            flash_title: function (b) {
                var t1 = untilT(b);
                var bolt = path("bolt", [[600 * s, 300 * s], [470 * s, 500 * s], [575 * s, 500 * s], [455 * s, 690 * s]], P.ink, 14 * s);
                bolt.end.setValuesAtTimes([0, 4 * f1], [0, 100]);
                holdKeys(bolt.end);
                life([bolt.layer], 0, t1);
                var c = card("title_card", 920 * s, 230 * s, CX, 860 * s);
                var tx = txt(b.text, F.serif, 118 * s, P.ink, CX, 900 * s);
                life([c, tx], S(b.from) - 0.05, t1, "pop");
                var fl = emSolid(comp, "flash", "#FFFFFF");
                var op = fl.property("ADBE Transform Group").property("ADBE Opacity");
                op.setValuesAtTimes([0, 2 * f1, 5 * f1, 7 * f1], [100, 0, 75, 0]);
                holdKeys(op);
                fl.outPoint = 0.4;
                sfx("thunder_flash", 0, -3);
                sfx("paper", S(b.from) - 0.08, -10);
            },
            counter_ticks: function (b) {
                var t1 = untilT(b), step = Math.min(0.55, (E(b.from) - S(b.from)) / b.count), k;
                var lab = txt(b.label, F.mono, 34 * s, P.muted, CX, 1330 * s, "C", 300);
                life([lab], S(b.from) + 0.1, t1, "step");
                for (k = 1; k <= b.count; k++) {
                    var t = S(b.from) + 0.15 + (k - 1) * step;
                    var d = txt(String(k), F.mono, 230 * s, P.ink, CX, 1250 * s);
                    life([d], t, k < b.count ? t + step : t1, "pop");
                    sfx("tick", t, -4);
                }
            },
            stat_card: function (b) {
                var t0 = S(b.from), t1 = untilT(b);
                var lab = txt(b.label, F.mono, 36 * s, P.ink, 120 * s, 440 * s, "L", 200);
                var rule = rect("rule", 840 * s, 3 * s, P.ink, 120 * s, 470 * s, { left: true });
                var c = card("stat_card", 900 * s, 400 * s, CX, 760 * s);
                var val = txt("0", F.serif, 176 * s, P.ink, CX, 800 * s);
                var unit = txt(b.unit, F.mono, 44 * s, P.muted, CX, 890 * s, "C", 100);
                var sl = val.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
                sl.property(1).setValuesAtTimes([t0 + 0.25, t0 + 1.05], [0, b.value]);
                emEase(sl.property(1), B);
                val.property("ADBE Text Properties").property("ADBE Text Document").expression =
                    'var n = Math.round(effect(1)(1).value).toString(); n.replace(/\\B(?=(\\d{3})+(?!\\d))/g, ".");';
                life([lab, rule], t0, t1, "step");
                life([c, val, unit], t0 + 0.08, t1, "pop");
                sfx("paper", t0, -10);
                var mt = wordAt(b.mark, t0);
                marker(val, Math.max(mt, t0 + 1.1), t1);
            },
            race_line: function (b) {
                var t0 = S(b.from), t1 = untilT(b);
                var y = (1110 + b.row * 130) * s;
                var col = b.row === 0 ? P.ink : P.warn;
                var lab = txt(b.label, F.mono, 30 * s, col, 120 * s, y - 22 * s, "L", 200);
                var ln = path("race_" + b.label, [[120 * s, y], [960 * s, y]], col, 9 * s);
                if (b.speed === "instant") {
                    var ta = wordAt(b.at, t0);
                    ln.end.setValuesAtTimes([ta, ta + 3 * f1], [0, 100]);
                    sfx("swoosh_fast", ta - 2 * f1, -6);
                } else {
                    // ses "sürünür": cümle boyunca yalnızca ~%30 yol alır, beat sonuna kadar devam
                    ln.end.setValuesAtTimes([t0 + 0.3, t1], [0, 34]);
                }
                life([lab, ln.layer], t0, t1, "step");
            },
            // { lines: [a, "=", b] | [a, b], ys, labels: [üst etiket her değer için] }
            equation: function (b) {
                var t0 = S(b.from), t1 = untilT(b), ys = b.ys || [760, 930, 1120], k, last;
                for (k = 0; k < b.lines.length; k++) {
                    var isSym = b.lines.length === 3 && k === 1;
                    var L = txt(b.lines[k], isSym ? F.mono : F.serif, (isSym ? 130 : 200) * s, isSym ? P.muted : P.ink, CX, ys[k] * s);
                    life([L], t0 + k * 0.28, t1, "pop");
                    sfx("pop", t0 + k * 0.28, -8);
                    if (b.labels && b.labels[k]) {
                        var lb = txt(b.labels[k], F.mono, 36 * s, P.muted, CX, (ys[k] - 190) * s, "C", 200);
                        life([lb], t0 + k * 0.28, t1, "step");
                    }
                    last = L;
                }
                marker(last, Math.max(wordAt(b.mark, t0), t0 + 0.7), t1);
                // tag (üst-sol) + note {text, at}: altta kalın satır (ör. "20.45 · KARAR" / isim)
                if (b.tag) tag(b.tag, t0 + 0.1, t1);
                if (b.note) {
                    var tn = Math.max(wordAt(b.note.at, t0), t0 + 0.8);
                    var nt = txt(b.note.text, F.sansBold, 64 * s, P.ink, CX, 1330 * s);
                    life([nt], tn, t1, "pop");
                    sfx("stamp", tn, -8);
                }
            },
            ruler: function (b) {
                var t0 = S(b.from), t1 = untilT(b), y = 1010 * s, xs = [140 * s, 540 * s, 940 * s], labs = ["0", "1 KM", "2 KM"], k;
                var title = txt(b.title, F.serif, 130 * s, P.ink, CX, 700 * s);
                life([title], t0, t1, "pop");
                sfx("paper", t0, -10);
                var base = path("ruler", [[xs[0], y], [xs[2], y]], P.ink, 6 * s);
                base.end.setValuesAtTimes([t0 + 0.1, t0 + 0.45], [0, 100]);
                emEase(base.end, B);
                life([base.layer], t0, t1);
                for (k = 0; k < 3; k++) {
                    var tk = path("tick" + k, [[xs[k], y - 26 * s], [xs[k], y + 26 * s]], P.ink, 6 * s);
                    tk.end.setValue(100);
                    var tl = txt(labs[k], F.mono, 34 * s, P.muted, xs[k], y + 90 * s, "C", 100);
                    life([tk.layer, tl], t0 + 0.2 + k * 0.1, t1, "step");
                }
                var dot = ellipse("dot", 40 * s, P.warn, xs[0], y);
                var ta = Math.max(wordAt(b.moveOn, t0), t0 + 0.6), tb = Math.max(E(b.from) - 0.1, ta + 0.8);
                var pos = dot.property("ADBE Transform Group").property("ADBE Position");
                pos.setValuesAtTimes([ta, tb], [[xs[0], y], [xs[2], y]]);
                emEase(pos, B);
                life([dot], t0 + 0.3, t1, "pop");
                sfx("tick", ta + (tb - ta) * 0.5, -6);
                sfx("pop", tb, -6);
            },
            stamp: function (b) {
                var t0 = S(b.from), t1 = untilT(b);
                var title = txt(b.title, F.serif, 96 * s, P.ink, CX, 640 * s);
                life([title], t0, t1, "pop");
                sfx("thunder_low", t0, -8);
                var ts = Math.max(wordAt(b.at, t0) - 0.1, t0 + 0.8);
                var box = rect("stamp_box", 780 * s, 220 * s, P.warn, CX, 1000 * s, { stroke: 12 * s, round: 22 * s });
                var st = txt(b.text, F.sansBold, 124 * s, P.warn, CX, 1045 * s);
                var nul = comp.layers.addNull();
                nul.name = "stamp_ctrl";
                nul.property("ADBE Transform Group").property("ADBE Position").setValue([CX, 1000 * s]);
                box.parent = nul;
                st.parent = nul;
                nul.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-8);
                var sc = nul.property("ADBE Transform Group").property("ADBE Scale");
                sc.setValuesAtTimes([ts, ts + 2 * f1, ts + 4 * f1], [[185, 185, 100], [92, 92, 100], [100, 100, 100]]);
                holdKeys(sc);
                box.inPoint = ts;
                st.inPoint = ts;
                box.outPoint = t1;
                st.outPoint = t1;
                sfx("stamp", ts + 2 * f1, -2);
                // sub {text, at}: damgadan sonra ikinci bilgi satırı (damga erken gelince sahne boş kalmasın)
                if (b.sub) {
                    var tsub = Math.max(wordAt(b.sub.at, t0), ts + 0.6);
                    var su = txt(b.sub.text, F.sansBold, 58 * s, P.ink, CX, 1240 * s);   // kırmızı yazı kalem vurgusunda okunmuyor
                    life([su], tsub, t1, "pop");
                    marker(su, tsub + 0.2, t1);
                }
                // Damga anında kağıt sarsıntısı (Transform efektli ayar katmanı)
                var adj = emSolid(comp, "shake", "#FFFFFF");
                adj.adjustmentLayer = true;
                var tf = adj.property("ADBE Effect Parade").addProperty("ADBE Geometry2");
                tf.property(2).expression = "var t = time - " + (ts + 2 * f1).toFixed(3) +
                    "; posterizeTime(24); (t > 0 && t < 0.35) ? value + [random(-16,16), random(-16,16)] * (1 - t / 0.35) : value;";
            },
            // { time:"20.30", fromTime:"18.00", at (kelime: süpürme), tag, label, labelAt, mark } — saat kadranı:
            // kart rengi kadran + mürekkep çerçeve/çentik, akrep-yelkovan fromTime'dan time'a 0.7 sn'de süpürür (yelkovan aradaki
            // her saat için tam tur), altında büyük serif dijital saat (süpürme bitince değişir) + mono etiket. Sallantı yok.
            clock: function (b) {
                var t0 = S(b.from) - 0.06, t1 = untilT(b), cy = 760 * s, R = 280 * s, k;
                function hm(v) { var p = String(v).split(/[.:]/); return [+p[0], +(p[1] || 0)]; }
                var to = hm(b.time), fr = hm(b.fromTime || b.time);
                var m0 = fr[0] * 60 + fr[1], m1 = to[0] * 60 + to[1];
                if (m1 < m0) m1 += 24 * 60;
                var ts = b.at ? Math.max(wordAt(b.at, S(b.from)) - 0.15, t0 + 0.3) : t0 + 0.3, te = ts + 0.7;
                var face = ellipse("clock_face", 2 * R, P.card, CX, cy);
                var ds = face.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
                ds.property(1).setValue(emHex(P.ink)); ds.property(2).setValue(45); ds.property(4).setValue(12 * s); ds.property(5).setValue(30 * s);
                var ring = rect("clock_ring", 2 * R, 2 * R, P.ink, CX, cy, { stroke: 10 * s, round: R });
                var parts = [face, ring];
                for (k = 0; k < 12; k++) {
                    var a = k * Math.PI / 6, r0 = R - (k % 3 ? 22 : 44) * s, r1 = R - 10 * s;
                    var tk = path("clock_tick", [[CX + Math.sin(a) * r0, cy - Math.cos(a) * r0], [CX + Math.sin(a) * r1, cy - Math.cos(a) * r1]], P.ink, (k % 3 ? 4 : 8) * s);
                    tk.end.setValue(100);
                    parts.push(tk.layer);
                }
                life(parts, t0, t1, "pop");
                sfx("paper", t0, -10);
                // akrep/yelkovan: dikey çubuk merkez null'a bağlı; null döner
                function hand(name, len, wid, hex, deg0, deg1) {
                    var bar = rect(name, wid, len, hex, CX, cy - len / 2 + 14 * s, { round: wid / 2 });
                    var nul = rigAt(name + "_ctrl", [bar], CX, cy), rz = nul.property("ADBE Transform Group").property("ADBE Rotate Z");
                    rz.setValuesAtTimes([ts, te], [deg0, deg1]);
                    emEase(rz, B);
                    bar.inPoint = t0; outAt(bar, t1); nul.inPoint = t0; nul.outPoint = t1;
                    return bar;
                }
                hand("clock_hour", R * 0.55, 18 * s, P.ink, (m0 % 720) * 0.5, (m0 % 720) * 0.5 + (m1 - m0) * 0.5);
                hand("clock_min", R * 0.82, 10 * s, P.ink, (m0 % 60) * 6, (m0 % 60) * 6 + (m1 - m0) * 6);
                var hub = ellipse("clock_hub", 40 * s, B.color.accent, CX, cy);
                var hubR = rect("clock_hub_ring", 40 * s, 40 * s, P.ink, CX, cy, { stroke: 5 * s, round: 20 * s });
                life([hub, hubR], t0, t1);
                if (b.fromTime) {
                    var d0 = txt(b.fromTime, F.serif, 170 * s, P.muted, CX, cy + R + 190 * s);
                    life([d0], t0 + 0.1, te, "step");
                }
                var d1 = txt(b.time, F.serif, 170 * s, P.ink, CX, cy + R + 190 * s);
                life([d1], b.fromTime ? te : t0 + 0.1, t1, "pop");
                sfx("swoosh_fast", ts, -10);
                sfx("tick", te, -4);
                if (b.mark) marker(d1, te + 0.1, t1);
                if (b.label) {
                    var tl = b.labelAt ? Math.max(wordAt(b.labelAt, S(b.from)), te) : te + 0.1;
                    var lb = txt(b.label, F.mono, 40 * s, P.ink, CX, cy + R + 270 * s, "C", 160);
                    life([lb], tl, t1, "step");
                }
                if (b.tag) tag(b.tag, t0 + 0.1, t1);
            },
            // { file, mode: "full"|"card", crop, focusX, push, pos:[x,y], w, maxH, rot, delay, tag, tagAt, title,
            //   notes:[{box,label,at,below}], dim:{x,y0,y1,label,at} } — notlar: photoNotes
            photo: function (b) {
                var t0 = S(b.from) - 0.06 + (b.delay || 0), t1 = untilT(b), imgL;
                if (b.mode === "full") imgL = fullPhoto(b.file, t0, t1, b);
                else {
                    var pr = printPhoto(b.file, t0, t1, b);
                    imgL = pr.layer;
                    if (b.title) {
                        // titleAt: başlık bir kelimede girsin (ör. ident orta-altta oynarken çakışmasın)
                        var ti = txt(b.title, F.serif, 100 * s, P.ink, CX, pr.y + pr.h / 2 + 120 * s);
                        life([ti], b.titleAt ? Math.max(wordAt(b.titleAt, S(b.from)), t0 + 0.15) : t0 + 0.15, t1, "pop");
                    }
                }
                // Arşiv Dosyası: duotone (tonlanmış arşiv) + darken (koyu örtü %) + overlays (yıl, çip, sayı, kaynak…)
                if (b.duotone) duotone(imgL, b.duotone === true ? {} : b.duotone);
                if (b.darken) darkenOver(b.darken, t0, t1);
                if (b.notes || b.dim) photoNotes(imgL, b.file, b.crop, b, t0, t1);
                if (b.closing) photoClosing(b.closing, b, t0, t1);
                if (b.place || b.credit) placeLabel(b.place, b.credit, t0 + 0.15, t1, b.creditY);
                overlays(b, t0, t1);
                // tagBox: tam ekran fotoğrafta mürekkep etiket nesneye binince okunmuyor → vurgu renginde kutu
                if (b.tag && b.tagBox) tagBox(b.tag, b.tagAt ? Math.max(wordAt(b.tagAt, S(b.from)), t0 + 0.2) : t0 + 0.1, t1);
                else if (b.tag) tag(b.tag, t0 + 0.1, t1, b.tagAt ? Math.max(wordAt(b.tagAt, S(b.from)), t0 + 0.2) : undefined);
            },
            // { from, until, lines:[...], mark (satır no, 0'dan), markAt (kelime), source, kicker } — belge alıntı kartı:
            // büyük tırnak + italik serif satırlar (her satır kendi kelimesinde girer) + kaynak satırı (mono, çizgi üstü).
            // Belgenin kendisi gösterilemiyorsa (lisans: NC) alıntı kendi dizgimizle.
            quote: function (b) {
                // 92 px'te 24 karakterlik satır kart kenarına taştı → 80 px, satır ≤ 24 karakter
                var t0 = S(b.from) - 0.06, t1 = untilT(b), n = b.lines.length, fs = (b.size || 80) * s, lh = fs * 1.25, k;
                var top = 960 * s - (n - 1) * lh / 2;
                var c = card("quote_card", 960 * s, n * lh + 430 * s, CX, 960 * s);
                var qm = txt("“", F.serif, 300 * s, B.color.accent, 120 * s, top - 40 * s, "L");
                var kick = txt(b.kicker || "BELGE", F.mono, 34 * s, P.muted, 130 * s, top - 150 * s, "L", 300);
                life([c], t0, t1, "pop");
                life([kick], t0 + 0.1, t1, "step");
                popIn(qm, t0 + 0.15); outAt(qm, t1);
                sfx("paper", t0, -10);
                var fi = F.serifItalic || F.serif, ats = b.ats || [];
                for (k = 0; k < n; k++) {
                    var tl = ats[k] ? Math.max(wordAt(ats[k], S(b.from)), t0 + 0.2) : t0 + 0.25 + k * 0.35;
                    var L = txt(b.lines[k], fi, fs, P.ink, 130 * s, top + k * lh, "L");
                    life([L], tl, t1, "step");
                    if (k === b.mark) marker(L, Math.max(b.markAt ? wordAt(b.markAt, S(b.from)) : tl + 0.3, tl + 0.2), t1);
                }
                var ry = top + (n - 1) * lh + 110 * s;
                var rule = rect("quote_rule", 160 * s, 4 * s, P.ink, 130 * s, ry, { left: true });
                var src = txt(b.source, F.mono, 32 * s, P.ink, 130 * s, ry + 66 * s, "L", 160);
                life([rule, src], t0 + 0.4, t1, "step");
            },
            // { from, until, line1, line2, sub, note:{text, at}, at } — sokak tabelası: mürekkep plaka, kart rengi çerçeve ve yazı,
            // altında mono alt yazı; "at" kelimesinde stop-motion asılır (sallantı yok).
            // style: plate (varsayılan, eski bölümler) | doc | chip | kinetic | editorial | circled | typewriter → SIGN_STYLES
            sign: function (b) {
                var st = b.style || "plate";
                if (st !== "plate") {
                    if (!SIGN_STYLES[st]) throw new Error("bilinmeyen sign.style: " + st);
                    return SIGN_STYLES[st](b);
                }
                var t0 = S(b.from) - 0.06, t1 = untilT(b), ts = b.at ? Math.max(wordAt(b.at, S(b.from)), t0 + 0.2) : t0 + 0.1;
                var y = 900 * s;
                var plate = rect("sign_plate", 940 * s, 340 * s, P.ink, CX, y, { round: 26 * s });
                var frame = rect("sign_frame", 900 * s, 300 * s, P.card, CX, y, { stroke: 6 * s, round: 18 * s });
                var l1 = txt(b.line1, F.sansBold, 70 * s, P.card, CX, y - 10 * s);   // 84 px çerçeveye taştı
                var l2 = txt(b.line2, F.sansBold, 66 * s, P.card, CX, y + 84 * s, "C", 200);
                var parts = [plate, frame, l1, l2], k, nul = rig("sign_ctrl", []);
                var na = nul.property("ADBE Transform Group").property("ADBE Anchor Point").value;
                for (k = 0; k < parts.length; k++) {
                    var pp = parts[k].property("ADBE Transform Group").property("ADBE Position");
                    pp.setValue([pp.value[0] - CX + na[0], pp.value[1] - y + na[1]]);
                    parts[k].setParentWithJump(nul);
                    parts[k].inPoint = ts; outAt(parts[k], t1);
                }
                nul.property("ADBE Transform Group").property("ADBE Position").setValue([CX, y]);
                nul.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-2);
                popIn(nul, ts);
                nul.outPoint = t1;
                sfx("stamp", ts + 2 * f1, -6);
                if (b.sub) {
                    var su = txt(b.sub, F.mono, 36 * s, P.muted, CX, y + 260 * s, "C", 300);
                    life([su], ts + 0.25, t1, "step");
                }
                if (b.note) {
                    var tn = Math.max(wordAt(b.note.at, S(b.from)), t0 + 0.1);
                    var nt = txt(b.note.text, F.mono, 52 * s, P.ink, CX, 640 * s, "C", 160);
                    life([nt], tn, t1, "step");
                    marker(nt, tn + 0.2, t1);
                }
            },
            // { old, new, at (kelime), oldTag, newTag, oldFocusX, newFocusX } — eski fotoğraf aynı karede bugüne erir
            then_now: function (b) {
                var t0 = S(b.from) - 0.06, t1 = untilT(b);
                var ta = Math.max(wordAt(b.at, t0), t0 + 0.8), td = 1.2;
                var oldL = fullPhoto(b.old, t0, ta + td, { focusX: b.oldFocusX, push: 1.08 });
                var newL = fullPhoto(b["new"], ta, t1, { focusX: b.newFocusX, push: 1.05 });
                newL.moveBefore(oldL);
                var op = newL.property("ADBE Transform Group").property("ADBE Opacity");
                op.setValuesAtTimes([ta, ta + td], [0, 100]);
                tag(b.oldTag, t0 + 0.1, ta + td * 0.5);
                tag(b.newTag, ta + td * 0.5, t1);
                sfx("whoosh_soft", ta, -12);
            },
            // { from, until, rows: [{ from, year, name, sub, photo }] } — dikey zaman çizelgesi, satır VO cümlesiyle girer
            timeline: function (b) {
                var t1 = untilT(b), n = b.rows.length, y0 = 430 * s, dy = 235 * s, k;
                var lineX = 76 * s, last = y0 + (n - 1) * dy;
                var ln = path("tl_line", [[lineX, y0 - 40 * s], [lineX, last + 40 * s]], P.ink, 5 * s);
                var times = [], vals = [];
                for (k = 0; k < n; k++) { times.push(S(b.rows[k].from) - 0.05); vals.push((k + 0.5) / n * 100); }
                times.push(S(b.rows[n - 1].from) + 0.4); vals.push(100);
                ln.end.setValuesAtTimes([times[0] - 0.2].concat(times), [0].concat(vals));
                life([ln.layer], times[0] - 0.2, t1);
                for (k = 0; k < n; k++) {
                    var r = b.rows[k], t = S(r.from) - 0.05, y = y0 + k * dy;
                    var dot = ellipse("tl_dot", 26 * s, P.ink, lineX, y - 22 * s);
                    var yr = txt(r.year, F.mono, 78 * s, P.ink, 120 * s, y, "L", 40);
                    var nm = txt(r.name, F.serif, 74 * s, P.ink, 120 * s, y + 76 * s, "L");
                    var sb = txt(r.sub || "", F.mono, 30 * s, P.muted, 124 * s, y + 124 * s, "L", 120);
                    life([dot, yr, nm, sb], t, t1, "step");
                    marker(yr, t + 0.15, t1);
                    if (r.photo) printPhoto(r.photo, t + 0.1, t1, { pos: [880, (y + 30 * s) / s], w: 210, maxH: 200, border: 10, rot: k % 2 ? 4 : -4 });
                }
            },
            // { after (VO #), file, sfx, scale, y } — fosforlu kalem ident'i, küçük, orta-alt (brand/logo/README.md)
            ident: function (b) {
                var t = E(b.after) + 0.05, kk = (b.scale || 60) / 100;
                var vs = B.layout.verticalSafe, safeCx = (vs.left + (W - vs.right)) / 2;
                var L = comp.layers.add(item(b.file));
                L.name = "ident";
                L.startTime = t;
                L.property("ADBE Transform Group").property("ADBE Scale").setValue([kk * 100, kk * 100, 100]);
                // ident comp'unda wordmark (safeCx, 0.40H)'de → hedef (CX, y)'ye gelsin
                L.property("ADBE Transform Group").property("ADBE Position").setValue(
                    [CX + kk * (CX - safeCx), b.y * s + kk * (H / 2 - 0.40 * H)]);
                if (b.sfx) {
                    var a = comp.layers.add(item(b.sfx));
                    a.name = "ident_sfx";
                    a.startTime = t;
                    a.property("ADBE Audio Group").property("ADBE Audio Levels").setValue([-4, -4]);
                    a.moveToEnd();
                }
            },
            // { file (map json, km; origin = 0,0), from, until, s0, s1 (px/km), p0, p1 (km merkez), zoomAt, zoomDur,
            //   draw (kıyı çizilir), pinAt, pinLabel, courtAt, courtLabel, labels } — mürekkep çizgisi harita + siyah callout
            // Renkli vurgulu bölge + siyah etiket kutusu, kağıt diline uyarlanmış.
            map: function (b) {
                var t0 = S(b.from) - 0.06, t1 = untilT(b), K = 100, CY = H * 0.42;
                var M = readJSON(b.file);
                var cam = comp.layers.addNull();
                cam.name = "map_cam_" + b.from;
                var ca = cam.property("ADBE Transform Group").property("ADBE Anchor Point").value;
                var z = cam.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
                z.name = "z";
                var tz = b.zoomAt ? Math.max(wordAt(b.zoomAt, S(b.from)), t0 + 0.8) : t0;
                if (b.s0 !== b.s1) {
                    z.property(1).setValuesAtTimes([tz, tz + (b.zoomDur || 1.6)], [0, 1]);
                    var ke = [new KeyframeEase(0, 75)];
                    z.property(1).setTemporalEaseAtKey(1, ke, ke);
                    z.property(1).setTemporalEaseAtKey(2, ke, ke);
                }
                var cn = '"' + cam.name + '"';
                cam.property("ADBE Transform Group").property("ADBE Scale").expression =
                    "var z=effect('z')(1); var s=" + b.s0 + "*Math.pow(" + (b.s1 / b.s0) + ",z)*" + (100 / K) + "; [s,s];";
                cam.property("ADBE Transform Group").property("ADBE Position").expression =
                    "var z=effect('z')(1); var s=transform.scale[0]/100;" +
                    " var px=" + b.p0[0] + "+(" + (b.p1[0] - b.p0[0]) + ")*z, py=" + b.p0[1] + "+(" + (b.p1[1] - b.p0[1]) + ")*z;" +
                    " [" + CX + "-(px*" + K + "-" + ca[0] + ")*s, " + CY + "-(py*" + K + "-" + ca[1] + ")*s];";
                cam.inPoint = t0;
                cam.outPoint = t1;
                // Kamera konumundan ekran koordinatı (z = 0 veya 1)
                function scr(p, end) {
                    var sc = (end ? b.s1 : b.s0), c = end ? b.p1 : b.p0;
                    return [CX + (p[0] - c[0]) * sc, CY + (p[1] - c[1]) * sc];
                }
                function lines(name, L, hex, width, closedFill) {
                    var ly = comp.layers.addShape(), g, v, k2, j, sh, pts;
                    ly.name = name;
                    var root = ly.property("ADBE Root Vectors Group");
                    for (k2 = 0; k2 < L.length; k2++) {
                        pts = [];
                        for (j = 0; j < L[k2].length; j++) pts.push([L[k2][j][0] * K, L[k2][j][1] * K]);
                        g = root.addProperty("ADBE Vector Group");
                        sh = new Shape();
                        sh.vertices = pts;
                        sh.closed = !!closedFill;
                        g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(sh);
                    }
                    if (closedFill) {
                        root.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(emHex(hex));
                    } else {
                        var st = root.addProperty("ADBE Vector Graphic - Stroke");
                        st.property("ADBE Vector Stroke Color").setValue(emHex(hex));
                        st.property("ADBE Vector Stroke Width").setValue(width);
                        st.property("ADBE Vector Stroke Width").expression =
                            "value*100/thisComp.layer(" + cn + ").transform.scale[0];";   // zoom'da kalınlık sabit
                        st.property("ADBE Vector Stroke Line Cap").setValue(2);
                        st.property("ADBE Vector Stroke Line Join").setValue(2);
                    }
                    ly.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
                    ly.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
                    // Ebeveyn uzayında konum (0,0) → köşe v dünyada: kamPos + (v − kamAnchor)·ölçek; kamera ifadesi buna göre
                    ly.setParentWithJump(cam);
                    ly.inPoint = t0;
                    outAt(ly, t1);
                    return ly;
                }
                var roads = lines("map_roads", M.roads, P.paperEdge, 2.4 * s);
                var streets = lines("map_streets", M.streets || [], P.paperEdge, 2 * s);
                streets.property("ADBE Transform Group").property("ADBE Opacity").expression =
                    "linear(thisComp.layer(" + cn + ").transform.scale[0], 400, 1200, 0, 100)";
                var coast = lines("map_coast", M.coast, P.ink, 3.2 * s);
                if (b.draw) {
                    // Trim Paths 100+ OSM parçasını aynı anda kırpar → dağınık noktalar. Tek süpürme: Linear Wipe 270.
                    var lw = coast.property("ADBE Effect Parade").addProperty("ADBE Linear Wipe");
                    lw.property("ADBE Linear Wipe-0002").setValue(270);
                    lw.property("ADBE Linear Wipe-0003").setValue(80 * s);   // yumuşak kenar
                    // hook: ilk kare boş kalmasın (0.3 sn boş kağıt) → 0. sn'den, 0.6 sn
                    lw.property("ADBE Linear Wipe-0001").setValuesAtTimes([Math.max(0, t0 - 0.2), t0 + 0.4], [100, 0]);
                    emEase(lw.property("ADBE Linear Wipe-0001"), B);
                    roads.property("ADBE Transform Group").property("ADBE Opacity").setValuesAtTimes([t0 + 0.2, t0 + 0.6], [0, 100]);
                    sfx("marker", t0, -12);
                }
                var park = lines("map_park", [M.park], P.highlight, 0, true);
                park.property("ADBE Transform Group").property("ADBE Opacity").expression =
                    "linear(thisComp.layer(" + cn + ").transform.scale[0], 600, 1500, 0, 100)";
                // ekran etiketleri (yalnız geniş görünüm, zoom başlayınca söner)
                var k3, lb, sp;
                if (b.labels && M.labels) {
                    for (k3 = 0; k3 < M.labels.length; k3++) {
                        sp = scr(M.labels[k3].at, false);
                        lb = txt(M.labels[k3].text, F.mono, 34 * s, P.muted, sp[0], sp[1], "C", 300);
                        life([lb], t0 + 0.7 + k3 * 0.15, tz + 0.35, "step");
                    }
                }
                if (BEATS.mapCredit !== "description") {   // bkz. map_plates
                    var attr = txt(M.attribution, F.mono, 22 * s, P.muted, 60 * s, 250 * s, "L", 40);
                    life([attr], t0, t1);
                }
                // iğne + siyah callout
                function callout(text, p, t) {
                    var bx = txt(text, F.sansBold, 40 * s, "#FFFFFF", p[0], p[1] - 92 * s);
                    var r = bx.sourceRectAtTime(t + 0.1, false);
                    var bg = rect("callout_bg", r.width + 44 * s, r.height + 30 * s, "#0B0B0F",
                        p[0] + r.left + r.width / 2, p[1] - 92 * s + r.top + r.height / 2);
                    var tip = rect("callout_tip", 22 * s, 22 * s, "#0B0B0F", p[0], p[1] - 92 * s + r.top + r.height + 14 * s);
                    tip.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(45);
                    bg.moveAfter(bx); tip.moveAfter(bg);
                    life([bx, bg, tip], t, t1, "pop");
                    sfx("pop", t, -8);
                }
                if (b.pinLabel) {
                    // pinDelay: yavaş itmede iğne zoom bitmesini beklemez (5 sn itmede 61. sn'ye kaydı)
                    var tp = b.pinDelay !== undefined ? t0 + b.pinDelay :
                        Math.max(wordAt(b.pinAt, S(b.from)), tz + (b.s0 !== b.s1 ? (b.zoomDur || 1.6) * 0.8 : 0.2));
                    var pp = scr([0, 0], true);
                    var pin = ellipse("pin", 34 * s, P.warn, pp[0], pp[1]);
                    var ring = rect("pin_ring", 64 * s, 64 * s, P.ink, pp[0], pp[1], { stroke: 5 * s, round: 32 * s });
                    var ppos = pin.property("ADBE Transform Group").property("ADBE Position");
                    ppos.setValuesAtTimes([tp, tp + 2 * f1, tp + 4 * f1], [[pp[0], pp[1] - 160 * s], [pp[0], pp[1] + 8 * s], pp]);
                    holdKeys(ppos);
                    life([pin], tp, t1);
                    life([ring], tp + 4 * f1, t1, "pop");
                    sfx("stamp", tp + 3 * f1, -6);
                    callout(b.pinLabel, pp, tp + 0.15);
                }
                if (b.courtLabel && M.court) {
                    var tcourt = Math.max(wordAt(b.courtAt, S(b.from)), t0 + 0.4);
                    var cp2 = scr(M.court.center, true);
                    var sq = rect("court", 30 * s, 30 * s, P.ink, cp2[0], cp2[1]);
                    life([sq], tcourt, t1, "pop");
                    callout(b.courtLabel, cp2, tcourt + 0.1);
                }
            },
            // MapLibre plakaları (scripts/tools/map_plates.mjs) üzerinde kesintisiz zoom.
            // Spec: { data (plates_out.json), plates:[{id,in:[z0,z1],out:[z2,z3]}],
            //   focus (nokta adı | "mid" = pin ile court ortası; yoksa pin.point), screen:[x,y], zoom:[[t|"end"|kelime, Z]...], labels:{plateId:[[nokta,metin]]},
            //   hlAt, pin:{point,label,at}, court:{point,label,at} }  — t = beat başından sn
            map_plates: function (b) {
                var t0 = S(b.from) - 0.06, t1 = untilT(b), D = readJSON(b.data), i, k4, plateNames = {};
                var SX = b.screen ? b.screen[0] * s : CX, SY = b.screen ? b.screen[1] * s : H * 0.42;
                // zaman: sn (beat başından) | "end" | "kelime" | "kelime+1.5" (kelimeden sonra sn)
                function tt(v) {
                    if (v === "end") return t1;
                    if (typeof v !== "string") return t0 + v;
                    var m = v.split("+");
                    return Math.max(wordAt(m[0], S(b.from)), t0) + (m.length > 1 ? parseFloat(m[1]) : 0);
                }
                var ctrl = comp.layers.addNull();
                ctrl.name = "mapctrl_" + b.from;
                var zs = ctrl.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
                zs.name = "Z";
                var zt = [], zv = [];
                for (i = 0; i < b.zoom.length; i++) { zt.push(tt(b.zoom[i][0])); zv.push(b.zoom[i][1]); }
                zs.property(1).setValuesAtTimes(zt, zv);
                emEase(zs.property(1), B);
                ctrl.inPoint = t0; ctrl.outPoint = t1;
                var cref = 'thisComp.layer("' + ctrl.name + '").effect("Z")(1)';
                function focusPx(pl) {
                    var P2 = pl.points, pA = b.pin ? P2[b.pin.point] : null, pB = b.court ? P2[b.court.point] : null, kp;
                    if (!pA) for (kp in P2) { pA = P2[kp]; break; }   // iğne yoksa ilk nokta
                    var f = (b.focus === "mid" && pB) ? [(pA[0] + pB[0]) / 2, (pA[1] + pB[1]) / 2] :
                        (b.focus && b.focus !== "mid" ? P2[b.focus] : pA);
                    return [f[0] * 2, f[1] * 2];   // viewport px → plaka px (DPR 2)
                }
                // in/out (Z aralığı): plaka ancak Z ≥ pl.zoom'da kadrajı doldurur → gelenin `in`'i kendi zoom'unda bitsin, gidenin
                // `out`'u ondan sonra başlasın (erken sönen plaka → küçük kutu + kağıt zemin görünür; maps.md).
                function opExpr(spec) {
                    var e = "var Z=" + cref + "; var o=100;";
                    if (spec["in"]) e += " o*=linear(Z," + spec["in"][0] + "," + spec["in"][1] + ",0,1);";
                    if (spec.out) e += " o*=linear(Z," + spec.out[0] + "," + spec.out[1] + ",1,0);";
                    return e + " o;";
                }
                function plateLayer(file, pl, spec, name) {
                    var L = comp.layers.add(item(file)), fp = focusPx(pl);
                    L.name = name;
                    var tr = L.property("ADBE Transform Group");
                    tr.property("ADBE Anchor Point").setValue(fp);
                    tr.property("ADBE Scale").expression = "var s=50*Math.pow(2," + cref + "-" + pl.zoom + ")*" + s + "; [s,s];";
                    // Odak ekranda sabit, AMA plaka kenarı asla kadraja girmesin (kenarda kağıt şeridi göründü) → sınırla.
                    // İğne/etiketler toComp ile plakaya kilitli olduğundan sınırlama onları kaydırmaz.
                    var pw = item(file).width, ph = item(file).height;
                    tr.property("ADBE Position").expression = "var k=transform.scale[0]/100;" +
                        " [clamp(" + SX + "," + W + "-(" + pw + "-" + fp[0] + ")*k," + fp[0] + "*k)," +
                        " clamp(" + SY + "," + H + "-(" + ph + "-" + fp[1] + ")*k," + fp[1] + "*k)];";
                    tr.property("ADBE Opacity").expression = opExpr(spec);
                    L.motionBlur = true;
                    L.inPoint = t0; L.outPoint = t1;
                    return L;
                }
                comp.motionBlur = true;
                var top = null, topName = "", base;
                for (i = 0; i < b.plates.length; i++) {
                    var spec = b.plates[i], pl = D.plates[spec.id];
                    // hlOnly: aynı kameradan ikinci rota — taban plakası eklenirse
                    // öncekinin vurgusunu örter → yalnız vurgu katmanı; iğne/etiket referansı da o katman.
                    base = spec.hlOnly ? null : plateLayer(pl.file, pl, spec, "plate_" + spec.id + "_" + b.from);
                    var hl = plateLayer(pl.hl, pl, spec, "platehl_" + spec.id + "_" + b.from);
                    if (!base) base = hl;
                    plateNames[spec.id] = base.name;
                    // plaka başına hlAt/hlWipe (rota yönü: 0 yukarıdan, 90 sağdan, 180 aşağıdan, 270 soldan açılır)
                    var th = spec.hlAt !== undefined ? tt(spec.hlAt) : (b.hlAt !== undefined ? tt(b.hlAt) : t0);
                    var w = hl.property("ADBE Effect Parade").addProperty("ADBE Linear Wipe");   // vurgu çizilerek belirir
                    w.property("ADBE Linear Wipe-0002").setValue(spec.hlWipe !== undefined ? spec.hlWipe : (b.hlWipe !== undefined ? b.hlWipe : 270));
                    w.property("ADBE Linear Wipe-0003").setValue(120 * s);
                    w.property("ADBE Linear Wipe-0001").setValuesAtTimes([th, th + 0.6], [100, 0]);
                    emEase(w.property("ADBE Linear Wipe-0001"), B);
                    var lbs = b.labels && b.labels[spec.id];
                    for (k4 = 0; lbs && k4 < lbs.length; k4++) {
                        var pp0 = pl.points[lbs[k4][0]];
                        var lt = txt(lbs[k4][1], F.mono, 34 * s, "#C9C9D2", SX, SY, "C", 300);
                        lt.property("ADBE Transform Group").property("ADBE Position").expression =
                            'thisComp.layer("' + base.name + '").toComp([' + (pp0[0] * 2) + "," + (pp0[1] * 2) + "])";
                        lt.property("ADBE Transform Group").property("ADBE Opacity").expression =
                            'thisComp.layer("' + base.name + '").transform.opacity * linear(' + cref + "," + (pl.zoom + 0.5) + "," + (pl.zoom + 0.9) + ",1,0)";
                        lt.inPoint = t0 + 0.25 + k4 * 0.12; lt.outPoint = t1;
                    }
                    top = base; topName = base.name;
                }
                // beats.json > mapCredit: "description" → ekranda atıf yok; atıf + openstreetmap.org/copyright linki
                // caption.md'de (OSMF LWG 2022: harita yapımın odağı değilse açıklamada atıf kabul).
                if (BEATS.mapCredit !== "description") {
                    var attr = txt(D.attribution, F.mono, 22 * s, "#9A9AA6", 60 * s, 250 * s, "L", 40);
                    attr.inPoint = t0; outAt(attr, t1);
                }
                // iğne/etiket: son plakaya toComp ile kilitli (zoom'da yerinde kalır, yazı büyümez)
                var lastPl = D.plates[b.plates[b.plates.length - 1].id];
                // spec2.plate: iğne bu plakaya kilitli (varsayılan son plaka); spec2.until: erken çıkış
                function marker2(spec2, kind) {
                    var tp = tt(spec2.at), pl2 = spec2.plate ? D.plates[spec2.plate] : lastPl, pp1 = pl2.points[spec2.point];
                    var ref = spec2.plate ? plateNames[spec2.plate] : topName, t1p = spec2.until !== undefined ? tt(spec2.until) : t1;
                    var nul = comp.layers.addNull();
                    nul.name = kind + "_" + b.from;
                    var na = nul.property("ADBE Transform Group").property("ADBE Anchor Point").value;
                    var parts = [];
                    if (kind === "pin") {
                        var pin = ellipse("pin", 34 * s, P.warn, na[0], na[1]);
                        var ring = rect("pin_ring", 64 * s, 64 * s, "#FFFFFF", na[0], na[1], { stroke: 5 * s, round: 32 * s });
                        var ppos = pin.property("ADBE Transform Group").property("ADBE Position");
                        ppos.setValuesAtTimes([tp, tp + 2 * f1, tp + 4 * f1], [[na[0], na[1] - 160 * s], [na[0], na[1] + 8 * s], [na[0], na[1]]]);
                        holdKeys(ppos);
                        parts.push(pin, ring);
                        sfx("stamp", tp + 3 * f1, -6);
                    } else {
                        var sq = rect("court_sq", 26 * s, 26 * s, "#FFFFFF", na[0], na[1]);
                        parts.push(sq);
                    }
                    var bx = txt(spec2.label, F.sansBold, 40 * s, "#0B0B0F", na[0], na[1] - 96 * s);
                    var r = bx.sourceRectAtTime(tp + 0.2, false);
                    var bg = rect("callout_bg", r.width + 44 * s, r.height + 30 * s, kind === "pin" ? B.color.accent : "#FFFFFF",
                        na[0] + r.left + r.width / 2, na[1] - 96 * s + r.top + r.height / 2);
                    var tip = rect("callout_tip", 22 * s, 22 * s, kind === "pin" ? B.color.accent : "#FFFFFF", na[0], na[1] - 96 * s + r.top + r.height + 14 * s);
                    tip.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(45);
                    bg.moveAfter(bx); tip.moveAfter(bg);
                    parts.push(bx, bg, tip);
                    for (var q = 0; q < parts.length; q++) {
                        parts[q].setParentWithJump(nul);   // değerler zaten null uzayında (na = null anchor'ı)
                        parts[q].inPoint = q < 2 && kind === "pin" ? tp : tp + 0.15;
                        outAt(parts[q], t1p);
                    }
                    popIn(bx, tp + 0.15); popIn(bg, tp + 0.15); popIn(tip, tp + 0.15);
                    nul.property("ADBE Transform Group").property("ADBE Position").expression =
                        'thisComp.layer("' + ref + '").toComp([' + (pp1[0] * 2) + "," + (pp1[1] * 2) + "])";
                    nul.inPoint = t0; nul.outPoint = t1p;
                    sfx("pop", tp + 0.15, -8);
                }
                if (b.pin) marker2(b.pin, "pin");
                if (b.pins) for (k4 = 0; k4 < b.pins.length; k4++) marker2(b.pins[k4], "pin");
                if (b.court) marker2(b.court, "court");
                // movers: [{ plate, route (plates_out > routes), at:[t,t], range:[0–1,0–1], from, until, label }]
                // "SEN" (ya da label) işareti rota boyunca kayar. Plakaya toComp ile kilitli.
                function mover(m) {
                    var R = D.plates[m.plate].routes[m.route], pts = [], cum = [0], tot = 0, k5;
                    for (k5 = 0; k5 < R.length; k5++) {
                        pts.push([R[k5][0] * 2, R[k5][1] * 2]);
                        if (k5) {
                            tot += Math.sqrt(Math.pow(pts[k5][0] - pts[k5 - 1][0], 2) + Math.pow(pts[k5][1] - pts[k5 - 1][1], 2));
                            cum.push(tot);
                        }
                    }
                    var ta = tt(m.at[0]), tb = Math.max(tt(m.at[1]), ta + 0.04);
                    var r0 = m.range ? m.range[0] : 0, r1 = m.range ? m.range[1] : 1;
                    var tin = m.from !== undefined ? tt(m.from) : t0, tu = m.until !== undefined ? tt(m.until) : t1;
                    var glow = ellipse("mover_glow", 84 * s, B.color.accent, 0, 0);
                    glow.property("ADBE Transform Group").property("ADBE Opacity").setValue(30);
                    var dot = ellipse("mover_dot", 32 * s, B.color.accent, 0, 0);
                    var ring = rect("mover_ring", 54 * s, 54 * s, "#FFFFFF", 0, 0, { stroke: 4 * s, round: 27 * s });
                    var lb = txt(m.label || "SEN", F.sansBold, 36 * s, "#FFFFFF", 46 * s, -30 * s, "L", 80);
                    var parts = [glow, dot, ring, lb], nul = rig("mover_" + b.from + "_" + m.route, parts);
                    for (k5 = 0; k5 < parts.length; k5++) { parts[k5].inPoint = tin; outAt(parts[k5], tu); }
                    popIn(dot, tin); popIn(ring, tin); stepIn(lb, tin + 0.15);
                    nul.property("ADBE Transform Group").property("ADBE Position").expression =
                        "var P=" + arr2(pts) + ", C=" + arr2(cum) + ", T=" + tot.toFixed(1) + ";" +
                        " var d=ease(time," + ta.toFixed(3) + "," + tb.toFixed(3) + "," + r0 + "," + r1 + ")*T, i=0;" +
                        " while (i < P.length-2 && C[i+1] < d) i++;" +
                        " var u=clamp((d-C[i])/Math.max(C[i+1]-C[i],0.001),0,1);" +
                        ' thisComp.layer("' + plateNames[m.plate] + '").toComp([P[i][0]+(P[i+1][0]-P[i][0])*u, P[i][1]+(P[i+1][1]-P[i][1])*u]);';
                    nul.inPoint = tin; nul.outPoint = tu;
                    sfx("pop", tin, -8);
                }
                if (b.movers) for (k4 = 0; k4 < b.movers.length; k4++) mover(b.movers[k4]);
                if (b.tag) tagBox(b.tag, b.tagAt !== undefined ? tt(b.tagAt) : t0 + 0.1, t1);   // ör. "12 MART 1950"
            },
            // { items: [{ n, text, at (kelime: metin o an girer), mark (kelime: fosforlu), size }], y0, note: { text, at } }
            // Numaralı cevap kartları — soru ("?") ve sonda cevaplar
            options: function (b) {
                if (b.style === "strike") return optionsStrike(b);
                if (b.style === "strips") return optionsStrips(b);
                var t0 = S(b.from) - 0.06, t1 = untilT(b), y0 = (b.y0 || 520) * s, dy = 270 * s, k;
                for (k = 0; k < b.items.length; k++) {
                    var it = b.items[k], y = y0 + k * dy, tk = t0 + 0.1 + k * 0.22;
                    var c = card("opt_card", 900 * s, 210 * s, CX, y);
                    var num = txt(it.n, F.serif, 150 * s, P.ink, 150 * s, y + 52 * s, "L");
                    var tx = txt(it.text, F.sansBold, (it.size || 58) * s, P.ink, 300 * s, y + 20 * s, "L");
                    life([c, num], tk, t1, "pop");
                    var tt2 = it.at ? Math.max(wordAt(it.at, S(b.from)), tk + 0.1) : tk + 0.1;
                    life([tx], tt2, t1, "step");
                    sfx("pop", tk, -8);
                    if (it.mark) marker(tx, Math.max(wordAt(it.mark, S(b.from)), tt2 + 0.2), t1);
                }
                if (b.tag) tag(b.tag, t0 + 0.1, t1);
                if (b.note) {
                    var tn = Math.max(wordAt(b.note.at, S(b.from)), t0 + 0.5);
                    var nt = txt(b.note.text, F.sansBold, (b.note.size || 64) * s, P.warn, CX, y0 + b.items.length * dy - 40 * s);   // "\r" = iki satır
                    life([nt], tn, t1, "pop");
                    sfx("stamp", tn, -8);
                }
            },
            // { labels:{left,right,upper,depth,lower,marker}, sinkAt, depthAt, lowerAt, flowAt } — iki katmanlı kesit (su, toprak, atmosfer…):
            // üst katman sağa, alt katman sola akar; işaret yüzeyde başlar, batınca alt katmanla ters yöne sürüklenir
            section: function (b) {
                var LB = b.labels || {};
                var t0 = S(b.from) - 0.06, t1 = untilT(b), L0 = 90 * s, R0 = 990 * s, top = 560 * s, mid = 840 * s, bot = 1260 * s;
                function at(w, d) { return Math.max(wordAt(w, S(b.from)), t0 + (d || 0.3)); }
                var upper = rect("sec_upper", R0 - L0, mid - top, "#CFE2E6", CX, (top + mid) / 2);
                var lower = rect("sec_lower", R0 - L0, bot - mid, "#2E5A70", CX, (mid + bot) / 2);
                var bed = path("sec_bed", [[L0, bot], [300 * s, bot - 30 * s], [540 * s, bot + 10 * s], [780 * s, bot - 25 * s], [R0, bot]], P.ink, 6 * s);
                bed.end.setValue(100);
                var surfL = path("sec_surface", [[L0, top], [R0, top]], P.ink, 4 * s);
                surfL.end.setValue(100);
                life([upper, lower, bed.layer, surfL.layer], t0, t1, "step");
                var ln = txt(LB.left || "SOL", F.mono, 32 * s, P.muted, L0, top - 36 * s, "L", 200);
                var rn = txt(LB.right || "SAĞ", F.mono, 32 * s, P.muted, R0 - 150 * s, top - 36 * s, "C", 200);
                var ul = txt(LB.upper || "ÜST KATMAN", F.mono, 32 * s, P.ink, CX, top + 90 * s, "C", 100);
                life([ln, rn, ul], t0 + 0.15, t1, "step");
                arrow("sec_up_arrow", 220 * s, top + 180 * s, 860 * s, top + 180 * s, P.ink, 9 * s, t0 + 0.4, t1);
                var dl = txt(LB.depth || "DERİNLİK", F.mono, 34 * s, P.ink, L0 + 24 * s, mid - 24 * s, "L", 60);
                life([dl], at(b.depthAt || "metre"), t1, "step");
                var ll = txt(LB.lower || "ALT KATMAN", F.mono, 32 * s, P.card, CX, mid + 120 * s, "C", 100);
                life([ll], at(b.lowerAt || "alt"), t1, "step");
                arrow("sec_low_arrow", 860 * s, mid + 230 * s, 220 * s, mid + 230 * s, P.card, 9 * s, at(b.flowAt || "ters"), t1);
                // işaret: kağıt etiketli vurgu renkli nokta (koyu katmanda da okunur)
                var dot = ellipse("sec_dot", 34 * s, P.highlight, 0, 0);
                var ring = rect("sec_ring", 56 * s, 56 * s, P.ink, 0, 0, { stroke: 4 * s, round: 28 * s });
                var lb = txt(LB.marker || "SEN", F.sansBold, 34 * s, P.ink, 62 * s, -24 * s, "L", 80);
                var lbg = rect("sec_lbg", 100 * s, 50 * s, P.card, 102 * s, -36 * s, { round: 8 * s });
                lbg.moveAfter(lb);
                var me = rig("sec_me", [dot, ring, lb, lbg]);
                var parts = [dot, ring, lb, lbg], k;
                for (k = 0; k < parts.length; k++) { parts[k].inPoint = t0 + 0.2; outAt(parts[k], t1); }
                popIn(dot, t0 + 0.2);
                var ts = at(b.sinkAt || "bat", 0.6), tf = at(b.flowAt || "ters", 1.6);
                var mp = me.property("ADBE Transform Group").property("ADBE Position");
                mp.setValuesAtTimes([ts, ts + 1.0, tf, tf + 2.2], [[420 * s, top], [420 * s, 1150 * s], [420 * s, 1150 * s], [170 * s, 1150 * s]]);
                emEase(mp, B);
                me.inPoint = t0; me.outPoint = t1;
                sfx("whoosh_soft", ts, -12);
            },
            // Arşiv Dosyası beat'leri (yukarıda: reliefMap, overlays ve bileşenler)
            relief_map: reliefMap,
            // Kinetik Atlas: koyu zemin (ya da bulanık/kararmış fotoğraf) + üst katmanlar (slam, nums, typed, stamp, draw, chips).
            // { from, until, bg:{file, blur, darken, duotone, push, crop}, slam, nums, typed, stamp, draw, chips, hud, credits }
            slam: function (b) {
                var t0 = S(b.from) - 0.06 + (b.delay || 0), t1 = untilT(b);
                var gnd = groundFill(DARK, t0, t1);
                if (b.bg) {
                    var bl = fullPhoto(b.bg.file, t0, t1, b.bg);
                    gnd.moveAfter(bl);   // fullPhoto vinyetin önüne iner → koyu zemin onu örtüyordu
                    if (b.bg.duotone) duotone(bl, b.bg.duotone === true ? {} : b.bg.duotone);
                    if (b.bg.blur) bl.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2").property(1).setValue(b.bg.blur * s);
                    darkenOver(b.bg.darken === undefined ? 55 : b.bg.darken, t0, t1);
                }
                overlays(b, t0, t1);
            },
            // Kinetik Atlas küre: scripts/tools/globe_frames.py kare dizisi (1080×1920, PNG). Son kare donar (time remap);
            // zoomAt kelimesinde zoom_through (ölçek ×3.2 + parlama, 0.45 sn) → sonraki harita beat'i aynı noktadan açılır.
            // { from, until, seq: "media/map/globe_spin", fps, zoomAt, dot:[x, y] (1080×1920 uzayı, hedef), + overlays }
            globe: function (b) {
                var t0 = S(b.from) - 0.06 + (b.delay || 0), t1 = untilT(b);
                groundFill("#06080C", t0, t1);
                var sq = new Folder(EP.fsName + "/" + b.seq), fl = sq.getFiles("*.png");
                if (!fl.length) throw new Error("küre karesi yok: " + b.seq);
                fl.sort();
                var io = new ImportOptions(fl[0]);
                io.sequence = true;
                var it = app.project.importFile(io);
                it.mainSource.conformFrameRate = b.fps || 30;
                if (!imgFolder) { imgFolder = app.project.items.addFolder("images"); }
                it.parentFolder = imgFolder;
                var G = comp.layers.add(it);
                G.name = "globe_" + b.from;
                G.startTime = t0;
                G.timeRemapEnabled = true;
                G.property("ADBE Time Remapping").expression = "Math.min(Math.max(time - inPoint, 0), " + (it.duration - 1 / (b.fps || 30)).toFixed(3) + ");";
                var gk = W / it.width * 100, gtr = G.property("ADBE Transform Group");
                gtr.property("ADBE Position").setValue([CX, H / 2]);
                G.inPoint = t0; G.outPoint = t1;
                var dot = b.dot ? [b.dot[0] * s, b.dot[1] * s] : [CX, H / 2];
                gtr.property("ADBE Anchor Point").setValue([dot[0] / gk * 100, dot[1] / gk * 100]);
                gtr.property("ADBE Position").setValue(dot);
                if (b.zoomAt) {
                    var tz = tAt(b, b.zoomAt, t0, t1, 1.2);
                    gtr.property("ADBE Scale").setValuesAtTimes([t0, tz, Math.min(tz + 0.45, t1)], [[gk, gk, 100], [gk * 1.08, gk * 1.08, 100], [gk * 3.2, gk * 3.2, 100]]);
                    var gsc = gtr.property("ADBE Scale");
                    var ke = new KeyframeEase(0, 75);
                    gsc.setTemporalEaseAtKey(3, [ke, ke, ke], [ke, ke, ke]);   // ölçek 3 boyutlu: 3 ease
                    var gb = G.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
                    gb.property(1).setValuesAtTimes([tz + 0.2, Math.min(tz + 0.45, t1)], [0, 40 * s]);
                    sfx("whoosh_soft", tz, -10);
                } else gtr.property("ADBE Scale").setValuesAtTimes([t0, t1], [[gk * (b.from0 || 1), gk * (b.from0 || 1), 100], [gk * (b.to || 1.04), gk * (b.to || 1.04), 100]]);
                if (b.pulse !== false) {   // hedefte vurgu renginde nabız noktası
                    var pg = ellipse("globe_pulse", 90 * s, B.color.accent, dot[0], dot[1]);
                    pg.property("ADBE Transform Group").property("ADBE Opacity").expression = "40 + 35 * Math.sin(time * 6);";
                    var pd = ellipse("globe_dot", 28 * s, B.color.accent, dot[0], dot[1]);
                    var tp0 = tAt(b, b.pulseAt, t0, t1, 0.6);
                    pg.inPoint = tp0; pd.inPoint = tp0; pg.outPoint = t1; pd.outPoint = t1;
                    pg.property("ADBE Transform Group").property("ADBE Scale").expression = "var k = thisComp.layer(\"" + G.name + "\").transform.scale[0] / " + gk.toFixed(3) + "; [100 * k, 100 * k];";
                    pd.property("ADBE Transform Group").property("ADBE Scale").expression = "var k = thisComp.layer(\"" + G.name + "\").transform.scale[0] / " + gk.toFixed(3) + "; [100 * k, 100 * k];";
                }
                overlays(b, t0, t1);
            },
            // { ground: "manila"|"paper", folder:{y, h, at}, cards:[printPhoto spec + at, opacity, notes:[{box, ring, at}]],
            //   split:{y, h, left:{k, v, at}, right}, place + overlays } — gizli dosya sahnesi (kapak, belge kartı, madde)
            dossier: function (b) {
                var t0 = S(b.from) - 0.06, t1 = untilT(b), k;
                if (b.ground === "manila") groundFill(MANILA, t0, t1, 6);
                else if (b.ground === "dark") groundFill(DARK, t0, t1);
                if (b.folder) folderShape(b.folder, b, t0, t1);
                for (k = 0; b.cards && k < b.cards.length; k++) {
                    var c = b.cards[k], tc = tAt(b, c.at, t0, t1, 0.1 + k * 0.3), pr = printPhoto(c.file, tc, t1, c);
                    if (c.duotone) duotone(pr.layer, c.duotone === true ? { black: "#16130F", white: "#F4F1EA", contrast: 10 } : c.duotone);
                    if (c.notes) photoNotes(pr.layer, c.file, c.crop, { from: b.from, notes: c.notes }, tc, t1);
                }
                if (b.split) splitBoxes(b.split, b, t0, t1);
                if (b.place) placeLabel(b.place, null, tAt(b, b.place.at, t0, t1, 0.3), t1);
                overlays(b, t0, t1);
            },
            // { items:[{file, crop, label, at, x, y, rot}], center:{title, sub, x, y, at} } — delil panosu: mantar zemin, iğneli
            // siyah-beyaz polaroidler (isim kelimesinde), kırmızı ip ortadaki fişe çizilir (Trim). Sallantı yok.
            board: function (b) {
                var t0 = S(b.from) - 0.06, t1 = untilT(b), k, c = b.center, cx = c.x * s, cy = c.y * s;
                groundFill("#3B2E22", t0, t1, 14);
                var vg = emSolid(comp, "board_vig", "#FFFFFF"), vr = vg.property("ADBE Effect Parade").addProperty("ADBE Ramp");
                vr.property(1).setValue([CX, H * 0.45]); vr.property(2).setValue(emHex("#FFFFFF"));
                vr.property(3).setValue([0, -H * 0.1]); vr.property(4).setValue(emHex("#000000")); vr.property(5).setValue(2);
                vg.blendingMode = BlendingMode.MULTIPLY;
                vg.property("ADBE Transform Group").property("ADBE Opacity").setValue(55);
                vg.inPoint = t0; outAtKeep(vg, t1);
                var tcen = tAt(b, c.at, t0, t1, 0.15), iw = (b.photoW || 300) * s, ih = iw * 1.25, fw = iw + 36 * s, fh = ih + 110 * s;
                // önce ipler (polaroidlerin ve fişin altında)
                for (k = 0; k < b.items.length; k++) {
                    var it = b.items[k], ta = tAt(b, it.at, t0, t1, 0.4 + k * 0.5), px = it.x * s, py = it.y * s - fh / 2 + 22 * s;
                    var str = path("board_string", [[px, py], [(px + cx) / 2, (py + cy) / 2 + 40 * s], [cx, cy - 70 * s]], P.warn, 5 * s);
                    str.end.setValuesAtTimes([ta + 0.25, ta + 0.7], [0, 100]);
                    emEase(str.end, B);
                    softShadow(str.layer, 50, 6, 8);
                    str.layer.inPoint = ta + 0.25; outAt(str.layer, t1);
                }
                var note = rect("board_note", 430 * s, 210 * s, P.card, cx, cy);
                softShadow(note, 45, 10, 26);
                var nt = txt(c.title, F.sansBold, 58 * s, P.warn, cx, cy - 4 * s, "C", 40);
                var ns = txt(c.sub, F.mono, 36 * s, P.ink, cx, cy + 62 * s, "C", 120);
                var npin = ellipse("board_pin", 30 * s, P.warn, cx, cy - 70 * s);
                var nn = group("board_note_ctrl", [note, nt, ns, npin], cx, cy, tcen, t1, "pop");
                nn.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-3);
                sfx("paper", tcen, -10);
                for (k = 0; k < b.items.length; k++) {
                    var im = b.items[k], tb = tAt(b, im.at, t0, t1, 0.4 + k * 0.5), x = im.x * s, y = im.y * s;
                    var fr = rect("polaroid", fw, fh, "#FFFFFF", x, y);
                    softShadow(fr, 55, 12, 26);
                    var p = photo(im.file, im.crop), kk = iw / p.w;
                    p.layer.property("ADBE Transform Group").property("ADBE Scale").setValue([kk * 100, kk * 100, 100]);
                    p.layer.property("ADBE Transform Group").property("ADBE Position").setValue([x, y - fh / 2 + 18 * s + p.h * kk / 2]);
                    duotone(p.layer, { black: "#141414", white: "#F2F0EA", contrast: 12 });
                    var cap = txt(im.label, F.mono, 30 * s, P.ink, x, y + fh / 2 - 34 * s, "C", 60);
                    var pin = ellipse("pushpin", 30 * s, P.warn, x, y - fh / 2 + 22 * s);
                    var hl = ellipse("pushpin_hl", 10 * s, "#FFFFFF", x - 5 * s, y - fh / 2 + 17 * s);
                    var pg = group("polaroid_ctrl", [fr, p.layer, cap, pin, hl], x, y, tb, t1, "pop");
                    pg.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(im.rot || 0);
                    sfx("stamp", tb + 2 * f1, -12);
                }
                overlays(b, t0, t1);
            },
            // { top:{file, focus:[fx, fy], chips, typed, credits}, bottom:{chips, typed}, at (çizgi kelimesi) } — yatay bölünmüş ekran:
            // üst yarı açıkta söylenen (siyah-beyaz arşiv + koyu örtü), alt yarı gizli olan (kağıt). Fotoğraf yarıya maskeli, itme yok.
            split: function (b) {
                var t0 = S(b.from) - 0.06, t1 = untilT(b), tp = b.top, it = item(tp.file), asp = W / (H / 2);
                var fx = tp.focus ? tp.focus[0] : 0.5, fy = tp.focus ? tp.focus[1] : 0.5, cw = it.width, ch = it.height;
                if (cw / ch > asp) cw = ch * asp; else ch = cw / asp;
                var x0 = Math.max(0, Math.min(it.width - cw, fx * it.width - cw / 2)), y0 = Math.max(0, Math.min(it.height - ch, fy * it.height - ch / 2));
                var p = photo(tp.file, [x0 / it.width, y0 / it.height, (x0 + cw) / it.width, (y0 + ch) / it.height]), kk = W / p.w;
                p.layer.property("ADBE Transform Group").property("ADBE Scale").setValue([kk * 100, kk * 100, 100]);
                p.layer.property("ADBE Transform Group").property("ADBE Position").setValue([CX, H / 4]);
                duotone(p.layer, { black: "#101014", white: "#EEEAE2", contrast: 15 });
                p.layer.inPoint = t0; outAt(p.layer, t1);
                darkenOver(tp.darken || 35, t0, t1, H / 4, H / 2);
                var tl = tAt(b, b.at, t0, t1, 0.2), dv = path("split_line", [[0, H / 2], [W, H / 2]], B.color.accent, 8 * s);
                dv.end.setValuesAtTimes([tl, tl + 0.4], [0, 100]);
                emEase(dv.end, B);
                dv.layer.inPoint = tl; outAt(dv.layer, t1);
                sfx("swoosh_fast", tl, -12);
                tp.from = b.from; overlays(tp, t0, t1);
                if (b.bottom) { b.bottom.from = b.from; overlays(b.bottom, t0, t1); }
            },
            // { from, title, sub, subAt } — kapanış kartı (sting/logo kartı DEĞİL: CTA metni).
            // Sabit outro kullanan kanalda KULLANILMAZ: kapanış = Premiere'deki outro (reels-pipeline.md > Kanal kararları).
            cta: function (b) {
                var t0 = S(b.from) - 0.06, t1 = END;
                var c = card("cta_card", 940 * s, 560 * s, CX, 900 * s);
                var ti = txt(b.title, F.serif, 112 * s, P.ink, CX, 790 * s);   // "\r" ile iki satır
                life([c, ti], t0, t1, "pop");
                marker(ti, t0 + 0.35, t1);
                var su = txt(b.sub, F.sansBold, 50 * s, P.ink, CX, 1090 * s);
                life([su], Math.max(wordAt(b.subAt || "Sen", t0), t0 + 0.6), t1, "step");
            }
        };

        var bi, bt;
        for (bi = 0; bi < BEATS.beats.length; bi++) {
            bt = BEATS.beats[bi];
            if (!BEAT_FNS[bt.type]) { log("uyarı: bilinmeyen beat tipi " + bt.type); continue; }
            GROUND = bt.ground || null;
            if (GROUND === "mat") groundMat(S(bt.from) - 0.06, untilT(bt));
            BEAT_FNS[bt.type](bt);
            GROUND = null;
        }

        // --- film greni (Arşiv Dosyası): beats.json > grain = Noise miktarı (%), tüm görüntüye; altyazı/sekme üstte kalır ---
        if (BEATS.grain) {
            var gr = emSolid(comp, "grain", "#808080");
            gr.adjustmentLayer = true;
            var gn = gr.property("ADBE Effect Parade").addProperty("ADBE Noise");
            gn.property(1).setValue(BEATS.grain); gn.property(2).setValue(0);
        }
        // --- bölüm sekmesi (Arşiv Dosyası `tab`, Kings and Generals üst plakası): beats.json > tabs [{from, text}] —
        // üst güvenli alanda mono etiket + sol vurgu renkli çubuk; beat.dark → koyu zemin. Bölüm değişince soldan açılır; aynı bölümde
        // beat değişince sert kesme (solup gelmez). Beat'ler (aynı from'lu üst üste beat'ler tek sayılır) sırayla.
        if (BEATS.tabs) {
            var starts = [], seen = {}, tk2, ch, prevCh = null;
            for (bi = 0; bi < BEATS.beats.length; bi++) {
                bt = BEATS.beats[bi];
                if (seen[bt.from] || bt.type === "ident") continue;
                seen[bt.from] = true;
                starts.push(bt);
            }
            for (bi = 0; bi < starts.length; bi++) {
                bt = starts[bi];
                ch = null;
                for (tk2 = 0; tk2 < BEATS.tabs.length; tk2++) if (BEATS.tabs[tk2].from <= bt.from) ch = BEATS.tabs[tk2];
                if (!ch) continue;
                var tb0 = S(bt.from) - 0.06, tb1 = bi + 1 < starts.length ? S(starts[bi + 1].from) - 0.06 : END, dk = !!bt.dark;
                var ttx = txt(ch.text, F.mono, 34 * s, dk ? "#F4F2EE" : P.ink, 0, 0, "L", 140), tr0 = measure(ttx);
                var tbh = tr0.height + 30 * s, tbw = tr0.width + 74 * s, tx0 = 65 * s, ty0 = (BEATS.tabY || 236) * s;
                var tbg = rect("tab_bg", tbw, tbh, dk ? DARK : P.paper, tx0 + tbw / 2, ty0 + tbh / 2);
                if (dk) tbg.property("ADBE Transform Group").property("ADBE Opacity").setValue(82);
                var tbar = rect("tab_bar", 14 * s, tbh, B.color.accent, tx0 + 7 * s, ty0 + tbh / 2);
                ttx.moveBefore(tbar);
                placeTL(ttx, tx0 + 36 * s, ty0 + tbh / 2 - tr0.height / 2);
                var tparts = [tbg, tbar, ttx];
                for (tk2 = 0; tk2 < tparts.length; tk2++) {
                    tparts[tk2].inPoint = tb0; tparts[tk2].outPoint = tb1;
                    if (ch !== prevCh) wipeIn(tparts[tk2], tb0 + (tk2 === 2 ? 0.08 : 0), 0.3);
                }
                if (ch !== prevCh && bi > 0) sfx("ui_tap", tb0, -16);
                prevCh = ch;
            }
        }

        // --- altyazı (vo.short.srt): karışık büyük/küçük kalın, anahtar kelimede fosforlu kalem -------
        var srtF = new File(EP.fsName + "/subs/vo.short.srt");
        srtF.encoding = "UTF-8";
        srtF.open("r");
        var raw = srtF.read().replace(/\r/g, "");
        srtF.close();
        function tc(t) {
            var m = t.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
            return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000;
        }
        var blocks = raw.split(/\n\s*\n/), kw = new RegExp(BEATS.captionKeywords, "i"), capY = H - B.layout.verticalSafe.bottom - 70 * s, nCap = 0;
        var capStop = BEATS.captionsUntil ? S(BEATS.captionsUntil) - 0.1 : 1e9;
        // endAfter: kesilen cümlenin SONU altyazı sınırıdır, END değil — END'e eklenen pay (endPad) içinde bir sonraki
        // cümlenin ilk parçası başlıyordu (sonda yarım altyazı kalır).
        if (BEATS.endAfter) capStop = Math.min(capStop, E(BEATS.endAfter) + 0.05);
        // Parça bitişi en geç bir sonrakinin başı: +0.05 sn pay hızlı okumada iki parçayı üst üste bindirdi
        // (yarım kelimeler görünür).
        var cues = [];
        for (bi = 0; bi < blocks.length; bi++) {
            var ls0 = blocks[bi].split("\n");
            while (ls0.length && ls0[0] === "") ls0.shift();
            if (ls0.length >= 3) cues.push(ls0);
        }
        for (bi = 0; bi < cues.length; bi++) {
            var ls = cues[bi];
            var tm = ls[1].split("-->");
            var a = tc(tm[0]), z = tc(tm[1]), text = ls.slice(2).join(" ");
            var zEnd = Math.min(z + 0.05, bi + 1 < cues.length ? tc(cues[bi + 1][1].split("-->")[0]) : 1e9);
            if (a >= capStop || a >= END) continue;   // kapanış kartı metni zaten ekranda / video bitti
            // identWindow {after, dur}: Premiere'deki ident etiketi altyazı yerinde (orta-alt) → bu pencerede altyazı yer açar
            // (ident ile altyazı üst üste iki etiket gibi durur). Pencereye taşan parça pencere sonunda başlar.
            if (BEATS.identWindow) {
                var iw0 = E(BEATS.identWindow.after) + 0.05, iw1 = iw0 + BEATS.identWindow.dur;
                if (a < iw1 && z > iw0) { if (z <= iw1 + 0.25) continue; a = iw1; }
            }
            var cap = txt(text, F.sansBold, 66 * s, P.ink, CX, capY);
            cap.name = "cap_" + (++nCap);
            // Fotoğraf üstünde okunurluk: her parçanın arkasında kağıt etiket
            var cr = cap.sourceRectAtTime(a + 0.05, false);
            var cbg = rect("capbg_" + nCap, cr.width + 44 * s, cr.height + 30 * s, P.card, CX + cr.left + cr.width / 2, capY + cr.top + cr.height / 2);
            cbg.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(nCap % 2 ? -0.8 : 0.8);
            cbg.inPoint = a;
            cbg.outPoint = zEnd;
            cbg.moveAfter(cap);
            var cpos = cap.property("ADBE Transform Group").property("ADBE Scale");
            cpos.setValuesAtTimes([a, a + 2 * f1], [[94, 94, 100], [100, 100, 100]]);
            holdKeys(cpos);
            cap.inPoint = a;
            cap.outPoint = zEnd;
            if (kw.test(text)) marker(cap, a, zEnd);
        }

        // --- seslendirme ---------------------------------------------------------------------
        // includeVO:false → render yalnız görsel + SFX; seslendirme Premiere'de A1'e (kullanıcı kaydı)
        if (BEATS.includeVO !== false) {
            var vo = app.project.importFile(new ImportOptions(new File(EP.fsName + "/media/vo.wav")));
            vo.parentFolder = audioFolder;
            var voL = comp.layers.add(vo);
            voL.name = "VO";
            voL.moveToEnd();
        }

        app.endUndoGroup();

        // --- kaydet + render kuyruğu ---------------------------------------------------------
        var base = slug + "_" + C.format + "_v" + pad3(C.version);
        var aep = new File(EP.fsName + "/ae/" + base + ".aep");
        var rq = app.project.renderQueue.items.add(comp);
        // En yüksek bit hızlı H.264 şablonu (ilk bulunan 5 Mbps — Shorts için düşük)
        var om = rq.outputModule(1), tpl = null, best = -1, ti, mb;
        for (ti = 0; ti < om.templates.length; ti++) {
            if (!/H\.264/i.test(om.templates[ti])) continue;
            mb = parseFloat((om.templates[ti].match(/(\d+)\s*Mbps/i) || [0, 0])[1]);
            if (mb > best) { best = mb; tpl = om.templates[ti]; }
        }
        if (tpl) om.applyTemplate(tpl);
        om.file = new File(EP.fsName + "/renders/" + base + (tpl ? ".mp4" : ".mov"));
        app.project.save(aep);

        log("OK " + comp.name + " | " + W + "x" + H + " " + fmt.fps + "fps " + END.toFixed(2) + " sn | " + comp.numLayers + " katman, " + nCap + " altyazı");
        log("aep: " + aep.fsName);
        log("render şablonu: " + (tpl || "(H.264 yok → varsayılan)") + " → " + om.file.fsName);
    } catch (e) {
        log("HATA: " + e.toString() + (e.line ? " (satır " + e.line + ")" : ""));
        try { app.endUndoGroup(); } catch (e2) {}
    }
    writeReport();
    return report.join("\n");
})();
