// verify_fonts.jsx — brand.json font adları AE'de var mı + kurulu editmark ailelerinin PostScript adları.
// Sonuç: tools/cache/fonts_report.txt
#include "em_lib.jsx"

(function () {
    var B = emLoadBrand();
    var families = /^(Geist|Inter|Space|Manrope|Bricolage|Unbounded|Archivo|Syne|Montserrat|Anton|Bebas|Instrument|Fraunces|DM ?Serif|JetBrains|Satoshi|Clash|General|Cabinet)/i;
    var out = [], k, i, j, found, all = app.fonts.allFonts, ps = {};

    for (i = 0; i < all.length; i++) {
        for (j = 0; j < all[i].length; j++) {
            if (all[i][j].isSubstitute) continue; // projede eksik olup yerine yedek konan font = kurulu değil
            ps[all[i][j].postScriptName] = all[i][j].familyName;
        }
    }

    out.push("== brand.json font kontrolü");
    for (k in B.font) {
        found = ps[B.font[k]] !== undefined;
        out.push((found ? "OK   " : "YOK  ") + k + " = " + B.font[k]);
    }
    out.push("");
    out.push("== Kurulu aileler (PostScript adı | aile)");
    var names = [];
    for (k in ps) if (families.test(ps[k])) names.push(k + " | " + ps[k]);
    names.sort();
    out = out.concat(names);

    var f = new File(EM_ROOT.fsName + "/tools/cache/fonts_report.txt");
    f.encoding = "UTF-8";
    f.open("w");
    f.write(out.join("\n"));
    f.close();
    return "OK " + names.length + " font";
})();
