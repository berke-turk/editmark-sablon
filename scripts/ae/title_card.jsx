// title_card.jsx — kicker + başlık + vurgu çizgisi. Şeffaf comp (footage üstüne).
#include "em_lib.jsx"

(function () {
    var B = emLoadBrand();
    var C = emConfig({
        title: "Başlık buraya",
        kicker: "BÖLÜM 01",
        format: "L1080",   // L1080 | L1440 | V1080
        seconds: 4
    });
    var fmt = emFormat(C.format, B), s = emScale(fmt), f = 1 / fmt.fps;

    app.beginUndoGroup("em: title_card");
    var comp = emComp("em_title_" + emSafeName(C.title) + "_" + C.format, fmt, C.seconds);
    var x = B.layout.marginX1080 * s * (fmt.vertical ? 0.6 : 1);
    var y = fmt.h * (fmt.vertical ? 0.42 : 0.5);
    var size = B.type.titleSize1080 * s * (fmt.vertical ? 0.85 : 1);

    var line = emRect(comp, "accent_line", 140 * s, 6 * s, B.color.accent);
    line.property("ADBE Transform Group").property("ADBE Position").setValue([x, y - size * 1.05]);
    emKeys(line.property("ADBE Transform Group").property("ADBE Scale"),
        [0, B.motion.inFrames * f], [[0, 100, 100], [100, 100, 100]], B);

    var kick = emText(comp, C.kicker, B.font.mono, 30 * s, B.color.accent, 200);
    kick.property("ADBE Transform Group").property("ADBE Position").setValue([x, y - size * 0.75]);
    emAnimInOut(kick, 3 * f, C.seconds - 2 * f, B, fmt);

    var title = emText(comp, C.title, B.font.display, size, B.color.ink, B.type.tracking);
    title.property("ADBE Transform Group").property("ADBE Position").setValue([x, y + size * 0.35]);
    emAnimInOut(title, 6 * f, C.seconds, B, fmt);

    comp.openInViewer();
    app.endUndoGroup();
    return "OK " + comp.name;
})();
