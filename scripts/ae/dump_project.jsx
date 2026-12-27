// dump_project.jsx — bir .aep'i SALT OKUNUR açar; tüm comp/katman/keyframe/ease/efekt/expression/matte bilgisini dosyaya yazar,
// kaydetmeden kapatır. Kullanıcının elle yaptığı animasyonları öğrenmek (tersine mühendislik) için.
// CONFIG: { file: "<aep mutlak yol>", out: "<txt mutlak yol>", maxKeys: 12 }
#include "em_lib.jsx"

(function () {
    var C = emConfig({ file: "", out: "", maxKeys: 12 });
    var out = [];
    function w(s) { out.push(s); }
    function fmt(v) {
        if (v instanceof Array) {
            var a = [], i;
            for (i = 0; i < v.length; i++) a.push(typeof v[i] === "number" ? Math.round(v[i] * 100) / 100 : v[i]);
            return "[" + a.join(",") + "]";
        }
        if (typeof v === "number") return String(Math.round(v * 100) / 100);
        if (v && v.text !== undefined) return "\"" + v.text + "\"";
        return String(v);
    }
    function easeStr(p, k) {
        try {
            var ie = p.keyInTemporalEase(k)[0], oe = p.keyOutTemporalEase(k)[0];
            var it = p.keyInInterpolationType(k), ot = p.keyOutInterpolationType(k);
            var tn = { 6612: "lin", 6613: "bez", 6614: "hold" };
            return " in(" + (tn[it] || it) + " " + Math.round(ie.influence) + "%/" + Math.round(ie.speed) + ")" +
                " out(" + (tn[ot] || ot) + " " + Math.round(oe.influence) + "%/" + Math.round(oe.speed) + ")";
        } catch (e) { return ""; }
    }
    // Animasyonlu / expression'lı / varsayılandan farklı özellikleri gez
    function walk(g, ind, depth) {
        var i, p;
        for (i = 1; i <= g.numProperties; i++) {
            p = g.property(i);
            if (!p) continue;
            if (p.propertyType === PropertyType.PROPERTY) {
                var animated = p.numKeys > 0, ex = p.canSetExpression && p.expressionEnabled && p.expression;
                if (!animated && !ex) {
                    if (depth <= 2 || !p.isModified) continue; // statik: yalnız değiştirilmişleri yaz
                    try { w(ind + p.name + " = " + fmt(p.value)); } catch (e0) {}
                    continue;
                }
                var line = ind + p.name + " (" + p.matchName + ")";
                if (ex) line += " EXPR: " + p.expression.replace(/\r?\n/g, " ⏎ ");
                w(line);
                for (var k = 1; k <= p.numKeys && k <= C.maxKeys; k++) {
                    var val;
                    try { val = fmt(p.keyValue(k)); } catch (e1) { val = "?"; }
                    w(ind + "  k" + k + " t=" + p.keyTime(k).toFixed(3) + " v=" + val + easeStr(p, k));
                }
                if (p.numKeys > C.maxKeys) w(ind + "  … +" + (p.numKeys - C.maxKeys) + " key");
            } else if (p.numProperties > 0 && (p.isModified || depth < 2 || p.propertyType === PropertyType.INDEXED_GROUP)) {
                w(ind + "▸ " + p.name + " (" + p.matchName + ")");
                walk(p, ind + "  ", depth + 1);
            }
        }
    }
    try {
        var f = new File(C.file);
        if (!f.exists) throw new Error("dosya yok: " + C.file);
        if (app.project.file) app.project.save();
        app.beginSuppressDialogs(); // eksik footage/font uyarıları modal açıp sonraki script'leri kilitlemesin
        app.open(f);
        app.endSuppressDialogs(false);
        w("proje: " + f.fsName + " | bpc " + app.project.bitsPerChannel);
        var i, j, it, L;
        for (i = 1; i <= app.project.numItems; i++) {
            it = app.project.item(i);
            if (it instanceof FootageItem) {
                w("FOOTAGE " + it.name + " | " + (it.file ? it.file.fsName : (it.mainSource instanceof SolidSource ? "solid" : "?")) +
                    " | " + it.width + "x" + it.height);
            }
        }
        for (i = 1; i <= app.project.numItems; i++) {
            it = app.project.item(i);
            if (!(it instanceof CompItem)) continue;
            w("");
            w("COMP " + it.name + " | " + it.width + "x" + it.height + " | " + it.frameRate + " fps | " + it.duration.toFixed(2) +
                " sn | motionBlur " + it.motionBlur + " | renderer " + it.renderer);
            for (j = 1; j <= it.numLayers; j++) {
                L = it.layer(j);
                var head = "── L" + j + " " + L.name + " [" + L.inPoint.toFixed(2) + "→" + L.outPoint.toFixed(2) + "]";
                if (L.source) head += " src=" + L.source.name;
                if (L.parent) head += " parent=" + L.parent.name;
                if (L.threeDLayer) head += " 3D";
                if (L.adjustmentLayer) head += " ADJ";
                if (L.hasTrackMatte) head += " matte=" + L.trackMatteType;
                if (!L.enabled) head += " (gizli)";
                try { if (L.blendingMode !== BlendingMode.NORMAL) head += " blend=" + L.blendingMode; } catch (e2) {}
                if (L instanceof TextLayer) {
                    var d = L.property("ADBE Text Properties").property("ADBE Text Document").value;
                    head += " TEXT \"" + d.text + "\" font=" + d.font + " " + Math.round(d.fontSize) + "px track=" + d.tracking;
                }
                w(head);
                walk(L, "   ", 0);
            }
        }
    } catch (e) {
        w("HATA: " + e.toString() + (e.line ? " (satır " + e.line + ")" : ""));
    }
    try { app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES); } catch (e3) {}
    var of = new File(C.out || (EM_ROOT.fsName + "/tools/cache/aep_dump.txt"));
    of.encoding = "UTF-8";
    of.open("w");
    of.write(out.join("\n"));
    of.close();
    return "OK";
})();
