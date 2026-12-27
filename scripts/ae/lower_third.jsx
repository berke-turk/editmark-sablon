// lower_third.jsx — isim/rol bandı, sol alt. Şeffaf comp.
#include "em_lib.jsx"

(function () {
    var B = emLoadBrand();
    var C = emConfig({
        name: "Ad Soyad",
        role: "Unvan / bağlam",
        format: "L1080",
        hold: null // saniye; null = brand.motion.holdSeconds
    });
    var fmt = emFormat(C.format, B), s = emScale(fmt), f = 1 / fmt.fps;
    var hold = C.hold || B.motion.holdSeconds;
    var inD = B.motion.inFrames * f, outD = B.motion.outFrames * f;
    var dur = inD + hold + outD;

    app.beginUndoGroup("em: lower_third");
    var comp = emComp("em_l3_" + emSafeName(C.name) + "_" + C.format, fmt, dur);
    var x = B.layout.marginX1080 * s * (fmt.vertical ? 0.6 : 1);
    var y = fmt.vertical ? fmt.h - B.layout.verticalSafe.bottom - 40 * s : B.layout.lowerThirdY1080 * s;
    var nameSize = B.type.lowerThirdName1080 * s, roleSize = B.type.lowerThirdRole1080 * s;
    var barW = Math.max(C.name.length * nameSize * 0.58, C.role.length * roleSize * 0.55) + 80 * s;

    var bar = emRect(comp, "bar", barW, nameSize + roleSize + 56 * s, B.color.surface);
    var barTr = bar.property("ADBE Transform Group");
    barTr.property("ADBE Position").setValue([x - 28 * s, y + roleSize * 0.2]);
    emKeys(barTr.property("ADBE Scale"),
        [0, inD, dur - outD, dur], [[0, 100, 100], [100, 100, 100], [100, 100, 100], [0, 100, 100]], B);

    var stripe = emRect(comp, "accent_stripe", 8 * s, nameSize + roleSize + 56 * s, B.color.accent);
    stripe.property("ADBE Transform Group").property("ADBE Position").setValue([x - 28 * s, y + roleSize * 0.2]);
    emKeys(stripe.property("ADBE Transform Group").property("ADBE Opacity"),
        [0, 2 * f, dur - 2 * f, dur], [0, 100, 100, 0], B);

    var nm = emText(comp, C.name, B.font.display, nameSize, B.color.ink, B.type.tracking);
    nm.property("ADBE Transform Group").property("ADBE Position").setValue([x, y - 4 * s]);
    emAnimInOut(nm, 4 * f, dur, B, fmt);

    var rl = emText(comp, C.role, B.font.body, roleSize, B.color.muted, 0);
    rl.property("ADBE Transform Group").property("ADBE Position").setValue([x, y + roleSize * 1.3]);
    emAnimInOut(rl, 7 * f, dur - f, B, fmt);

    comp.openInViewer();
    app.endUndoGroup();
    return "OK " + comp.name;
})();
