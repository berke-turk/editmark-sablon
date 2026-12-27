// report_project.jsx — AE projesindeki kompozisyonları ve katmanlarını dosyaya yazar (MCP paneli kapalıyken yedek okuma).
// Sonuç: tools/cache/ae_report.txt
#include "em_lib.jsx"

(function () {
    var out = [], i, j, it, L, doc;
    out.push("proje: " + (app.project.file ? app.project.file.fsName : "(kaydedilmemiş)"));
    for (i = 1; i <= app.project.numItems; i++) {
        it = app.project.item(i);
        if (!(it instanceof CompItem)) continue;
        out.push("");
        out.push("COMP " + it.name + " | " + it.width + "x" + it.height + " | " + it.frameRate + " fps | " +
            it.duration.toFixed(2) + " sn | " + it.numLayers + " katman");
        for (j = 1; j <= it.numLayers && j <= 12; j++) {
            L = it.layer(j);
            var line = "  " + j + ". " + L.name + " [" + L.inPoint.toFixed(2) + "-" + L.outPoint.toFixed(2) + "]";
            if (L instanceof TextLayer) {
                doc = L.property("ADBE Text Properties").property("ADBE Text Document").value;
                line += " font=" + doc.font + " size=" + Math.round(doc.fontSize);
            }
            out.push(line);
        }
        if (it.numLayers > 12) out.push("  … +" + (it.numLayers - 12) + " katman");
    }
    var f = new File(EM_ROOT.fsName + "/tools/cache/ae_report.txt");
    f.encoding = "UTF-8";
    f.open("w");
    f.write(out.join("\n"));
    f.close();
    return "OK";
})();
