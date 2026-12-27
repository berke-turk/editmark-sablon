// extract_layer.jsx — başka bir .aep'teki tek katmanı (ör. kullanıcının shape'e çevirdiği logo) küçük bir asset projesine çıkarır.
// Kaynak proje değiştirilmez: yeni projeye import edilir, katman kopyalanır, import edilenler silinir.
// CONFIG: { src: "<kaynak aep>", comp: "<comp adı>", layer: "<katman adı>", out: "<hedef aep>", name: "LOGO_SHAPES" }
// Çıktı projede tek comp: <name> (katman ortalanmış, anchor = içerik merkezi). Rapor: <out>.txt
#include "em_lib.jsx"

(function () {
    var C = emConfig({ src: "", comp: "", layer: "", out: "", name: "LOGO_SHAPES", discardUnsaved: false });
    var log = [];
    try {
        if (app.project.file) app.project.save();
        else if (app.project.numItems > 0) {
            // discardUnsaved: yalnızca bu script'in yarım kalmış artığı açıksa (çağıran emin olmalı)
            if (!C.discardUnsaved) throw new Error("Açık proje kaydedilmemiş; önce kaydet.");
            app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES);
        }
        app.newProject();
        app.beginSuppressDialogs();
        var imp = app.project.importFile(new ImportOptions(new File(C.src))); // FolderItem
        app.endSuppressDialogs(false);
        var src = null, i, it;
        for (i = 1; i <= app.project.numItems; i++) {
            it = app.project.item(i);
            if (it instanceof CompItem && it.name === C.comp) src = it;
        }
        if (!src) throw new Error("comp yok: " + C.comp);
        // layer: "A|B" ile birden çok katman (sıra korunur). Key'ler korunur — kullanıcının animasyonu asıl tasarımdır.
        var names = C.layer.split("|"), k, N, r;
        var dst = app.project.items.addComp(C.name, 1200, 1200, 1, src.duration, src.frameRate);
        for (k = names.length - 1; k >= 0; k--) {
            var L = src.layer(names[k]);
            if (!L) throw new Error("katman yok: " + names[k]);
            L.copyToComp(dst);
        }
        for (k = 1; k <= dst.numLayers; k++) {
            N = dst.layer(k);
            var info = "";
            try { // stroke genişliği 0'a inen katmanda sınır hesaplanamayabilir
                r = N.sourceRectAtTime(Math.min(1.5, src.duration / 2), false);
                info = " | içerik " + Math.round(r.width) + "x" + Math.round(r.height) + " @ " + Math.round(r.left) + "," + Math.round(r.top);
            } catch (eR) { info = " | sınır yok"; }
            log.push("katman " + k + ": " + N.name + info);
            var g = N.property("ADBE Root Vectors Group");
            for (i = 1; i <= g.numProperties; i++) log.push("  " + g.property(i).name);
        }
        imp.remove(); // import edilen kaynak proje klasörü (footage dahil) — kopyalanan shape katmanı bağımsız
        app.project.save(new File(C.out));
        log.push("OK " + C.out);
    } catch (e) {
        log.push("HATA: " + e.toString() + (e.line ? " (satır " + e.line + ")" : ""));
    }
    var f = new File(C.out + ".txt");
    f.encoding = "UTF-8";
    f.open("w");
    f.write(log.join("\n"));
    f.close();
    return log.join("\n");
})();
