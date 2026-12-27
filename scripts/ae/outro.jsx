// outro.jsx — YouTube video sonu outro'su: tam ekran düz kararma (alfa üstünde videoya biner)
// + görseller ekranın ortasında, sabit, sade çapraz solma.
// Sabit şablon (templates/outro/README.md): her videoda tasarım aynı, değişen yalnız görseller (+ Premiere'de müzik).
// Görsel sayısı süreyi belirler: süre = geçiş + N × perImage + kapanış.
// Çıktı: <out>/ae/<ad>_outro_<format>_v###.aep + render kuyruğu (alfa .mov) → <out>/renders/ · rapor <out>/cache/outro_report.txt
// CONFIG: { episode: "<bölüm yolu>", format: "L1080", version: 1, perImage: 2.5 }
//   veya bölümsüz: { images: "<görsel klasörü>", out: "<çıktı klasörü>", name: "<ad>", ... }
//   episode verilirse images = <bölüm>/outro, out = <bölüm>, ad = bölüm slug'ı.
#include "em_lib.jsx"

(function () {
    var B = emLoadBrand();
    var C = emConfig({ episode: "", images: "", out: "", name: "", format: "L1080", version: 1, perImage: 2.5, darken: 1.2 });
    var EP = C.episode ? new Folder(C.episode) : null;
    var OUT = new Folder(C.out || (EP ? EP.fsName : EM_ROOT.fsName + "/projects/_sandbox/outro"));
    var report = [];
    function log(s) { report.push(s); }
    function pad(n, k) { return ("000" + n).slice(-k); }
    function ensure(sub) { var f = new Folder(OUT.fsName + "/" + sub); if (!f.exists) f.create(); return f; }

    try {
        if (EP && !EP.exists) throw new Error("episode klasörü yok: " + C.episode);
        if (!OUT.exists) OUT.create();
        ensure("cache");
        var slug = C.name || (EP ? EP.name.replace(/^\d{4}-\d{2}-\d{2}_/, "") : "outro");
        var imgDir = new Folder(C.images || (EP ? EP.fsName + "/outro" : ""));
        var files = imgDir.exists ? imgDir.getFiles(function (f) { return f instanceof File && /\.(jpe?g|png|tiff?|psd)$/i.test(f.name); }) : [];
        if (!files.length) throw new Error("görsel yok (jpg/png/tif/psd): " + imgDir.fsName);
        files.sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });

        var fmt = emFormat(C.format, B), f1 = 1 / fmt.fps;
        var W = fmt.w, H = fmt.h, N = files.length;
        // Sinematik kararma süresi = Premiere'de videonun sonuna bindirme süresi (kare sınırına yuvarlı)
        var T_IN = Math.round(C.darken * fmt.fps) * f1;
        var D = C.perImage, FADE = 0.5;  // görsel süresi, çapraz solma
        var T_IMG = T_IN + 0.35;         // siyahta kısa nefes, sonra ilk görsel
        var END = T_IMG + N * D + FADE + 0.7;
        // Görseller ekranın tam ortasında, kırpılmadan sığdırılır
        var maxW = W * 0.82, maxH = H * (fmt.vertical ? 0.62 : 0.8);

        if (app.project.file) app.project.save();
        else if (app.project.numItems > 0) throw new Error("Açık proje kaydedilmemiş; önce kaydet.");
        app.newProject();
        app.beginUndoGroup("em: outro");

        var comp = emComp(slug + "_outro_" + C.format, fmt, END);
        var imgFolder = app.project.items.addFolder("outro_images");

        // --- kapanış: tüm ekran eşit, düz siyaha kararır (alfa üstünde, videonun son T_IN saniyesine biner) ---
        // Kenar/vinyet yok, şerit yok — yalnız tam ekran fade to black (yumuşak S eğrisi).
        var bg = emSolid(comp, "black", "#000000");
        var bop = bg.property("ADBE Transform Group").property("ADBE Opacity");
        bop.setValuesAtTimes([0, T_IN], [0, 100]);
        bop.setTemporalEaseAtKey(1, [new KeyframeEase(0, 50)], [new KeyframeEase(0, 50)]);
        bop.setTemporalEaseAtKey(2, [new KeyframeEase(0, 50)], [new KeyframeEase(0, 50)]);
        bg.moveToEnd();
        var k;

        // --- görseller: ortada sabit, yalnız opaklık (önceki görselin üstünde açılarak çapraz solma) ------
        for (k = 0; k < N; k++) {
            var ft = app.project.importFile(new ImportOptions(files[k]));
            ft.parentFolder = imgFolder;
            var fit = Math.min(maxW / ft.width, maxH / ft.height) * 100;
            var tk = T_IMG + k * D;
            var isLast = k === N - 1;
            var L = comp.layers.add(ft);
            L.name = "img_" + pad(k + 1, 2) + "_" + files[k].name;
            var tr = L.property("ADBE Transform Group");
            tr.property("ADBE Position").setValue([W / 2, H / 2]);
            tr.property("ADBE Scale").setValue([fit, fit, 100]);
            L.quality = LayerQuality.BEST;
            L.inPoint = tk;
            // Çapraz solma: sonraki görsel açılırken bu aynı sürede söner (farklı en-boy oranında kenar "pat" diye kaybolmasın);
            // son görsel siyaha söner
            L.outPoint = isLast ? END : tk + D + FADE;
            var op = tr.property("ADBE Opacity");
            if (isLast) op.setValuesAtTimes([tk, tk + FADE, END - 0.9, END - 0.2], [0, 100, 100, 0]);
            else op.setValuesAtTimes([tk, tk + FADE, tk + D, tk + D + FADE], [0, 100, 100, 0]);
        }
        app.endUndoGroup();

        // --- kaydet + render kuyruğu (alfa: ilk 20 kare şeffaf, Premiere'de videonun üstüne biner) ---------
        var base = slug + "_outro_" + C.format + "_v" + pad(C.version, 3);
        var rq = app.project.renderQueue.items.add(comp);
        // Renk + alfa şablonu: önce ProRes 4444, sonra "High Quality with Alpha" ("Alpha Only" yalnız maske verir!)
        var om = rq.outputModule(1), tpl = null, ti, prefs = [/prores.*4444/i, /with alpha/i], pi;
        for (pi = 0; pi < prefs.length && !tpl; pi++) {
            for (ti = 0; ti < om.templates.length; ti++) {
                if (prefs[pi].test(om.templates[ti]) && !/only/i.test(om.templates[ti])) { tpl = om.templates[ti]; break; }
            }
        }
        if (tpl) om.applyTemplate(tpl);
        om.file = new File(ensure("renders").fsName + "/" + base + ".mov");
        app.project.save(new File(ensure("ae").fsName + "/" + base + ".aep"));

        log("OK " + comp.name + " | " + W + "x" + H + " " + fmt.fps + "fps | " + N + " görsel × " + D + " sn = " + END.toFixed(2) + " sn");
        log("geçiş (tam ekran kararma): ilk " + T_IN.toFixed(3) + " sn — Premiere'de videonun son " + T_IN.toFixed(3) + " sn'sine bindir");
        log("render: " + (tpl || "(alfa şablonu yok!)") + " → " + om.file.fsName);
        if (END > 20) log("uyarı: " + END.toFixed(1) + " sn > 20 sn — YouTube bitiş ekranı en fazla 20 sn; perImage'i düşür veya görsel azalt");
    } catch (e) {
        log("HATA: " + e.toString() + (e.line ? " (satır " + e.line + ")" : ""));
        try { app.endUndoGroup(); } catch (e2) {}
    }
    var rf = new File(OUT.fsName + "/cache/outro_report.txt");
    rf.encoding = "UTF-8";
    rf.open("w");
    rf.write(report.join("\n"));
    rf.close();
    return report.join("\n");
})();
