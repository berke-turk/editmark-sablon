// chapter_card.jsx — accent shape wipe ile tam ekran bölüm kartı ("01 — Başlık"). Kesit arası motion anlatı.
#include "em_lib.jsx"

(function () {
    var B = emLoadBrand();
    var C = emConfig({
        index: "01",
        title: "Bölüm başlığı",
        format: "L1080",
        seconds: 2.5
    });
    var fmt = emFormat(C.format, B), s = emScale(fmt), f = 1 / fmt.fps;
    var wipe = 12 * f, dur = C.seconds;

    app.beginUndoGroup("em: chapter_card");
    var comp = emComp("em_chapter_" + C.index + "_" + C.format, fmt, dur);

    var bg = emSolid(comp, "bg", B.color.bg);
    bg.inPoint = wipe * 0.5;
    bg.outPoint = dur - wipe * 0.5;

    var x = B.layout.marginX1080 * s * (fmt.vertical ? 0.6 : 1);
    var idx = emText(comp, C.index, B.font.display, 220 * s, B.color.accent, B.type.tracking);
    idx.property("ADBE Transform Group").property("ADBE Position").setValue([x, fmt.h * 0.5]);
    idx.inPoint = wipe * 0.5;
    emAnimInOut(idx, wipe * 0.6, dur - wipe * 0.5, B, fmt);

    var ttl = emText(comp, C.title, B.font.display, 72 * s, B.color.ink, B.type.tracking);
    ttl.property("ADBE Transform Group").property("ADBE Position").setValue([x, fmt.h * 0.5 + 110 * s]);
    ttl.inPoint = wipe * 0.5;
    emAnimInOut(ttl, wipe * 0.8, dur - wipe * 0.5, B, fmt);

    // Wipe: ekranı soldan kapatır, ortada açılır (giriş), çıkışta tekrar geçer.
    var w = emRect(comp, "wipe", fmt.w, fmt.h, B.color.accent);
    var wp = w.property("ADBE Transform Group").property("ADBE Position");
    var cy = fmt.h / 2;
    emKeys(wp,
        [0, wipe * 0.5, wipe, dur - wipe, dur - wipe * 0.5, dur],
        [[-fmt.w, cy], [0, cy], [fmt.w, cy], [-fmt.w, cy], [0, cy], [fmt.w, cy]], B);
    // Ortadaki atlamada wipe görünmesin
    emKeys(w.property("ADBE Transform Group").property("ADBE Opacity"),
        [wipe, wipe + f, dur - wipe - f, dur - wipe], [100, 0, 0, 100], B);
    w.property("ADBE Transform Group").property("ADBE Opacity").setInterpolationTypeAtKey(2, KeyframeInterpolationType.HOLD);
    w.property("ADBE Transform Group").property("ADBE Opacity").setInterpolationTypeAtKey(3, KeyframeInterpolationType.HOLD);

    comp.openInViewer();
    app.endUndoGroup();
    return "OK " + comp.name;
})();
