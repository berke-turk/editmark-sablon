// channel_logo.jsx — kanal logosu (hızlı başlangıç): iki parçalı wordmark (koyu/açık/şeffaf) + avatar.
// Kelimeler brand.json > channel.wordmark {word, tail}; renk ve font da brand.json'dan. Özgün logo için: logo-design skill'i.
// Çıktı: brand/logo/*.png + AE projesi.
// QA raporu: tools/cache/channel_logo_report.txt (font yedeğe düştü mü, ölçüler).
#include "em_lib.jsx"

(function () {
    var B = emLoadBrand();
    var C = emConfig({
        word: (B.channel.wordmark && B.channel.wordmark.word) || "kanal",
        tail: (B.channel.wordmark && B.channel.wordmark.tail) || "adı",
        exportPng: true,
        saveProject: true,
        freshProject: true

    });
    var OUT = EM_ROOT.fsName + "/brand/logo";
    var report = [];

    // Metin katmanı: sol hizalı, orijin = taban çizgisi sol ucu. Font kontrolü emRequireFonts'ta (aşağıda).
    function txt(comp, str, font, size, hex, tracking) {
        return emText(comp, str, font, size, hex, tracking);
    }

    function setPos(l, x, y) {
        l.property("ADBE Transform Group").property("ADBE Position").setValue([x, y]);
    }

    // Wordmark'ı (x,y merkezli) kurar; iki katman + ölçüleri döner.
    // tail serif italik: x-height'ı sans'tan küçük olduğu için 1.18× boyut; aynı taban çizgisine oturur.
    // maxW: wordmark bu genişliği aşarsa boyut orantılı küçültülür (font metriği önceden bilinemez → ölç, sığdır).
    function wordmark(comp, cx, cy, size, inkHex, tailHex, highlightHex, maxW) {
        var w = txt(comp, C.word, B.font.display, size, inkHex, B.type.tracking);
        var k = txt(comp, C.tail, B.font.serifAccent, size * 1.18, tailHex, 0);
        w.name = "logo_word"; k.name = "logo_tail";
        var rw = w.sourceRectAtTime(0, false), rk = k.sourceRectAtTime(0, false);
        var gap = size * 0.26;
        var total = rw.width + gap + rk.width;
        if (maxW && total > maxW) {
            w.remove(); k.remove();
            return wordmark(comp, cx, cy, Math.floor(size * maxW / total), inkHex, tailHex, highlightHex, maxW);
        }
        var x0 = cx - total / 2 - rw.left;
        var base = cy - (rw.top + rw.height / 2);   // kelimenin görsel merkezi cy'de
        setPos(w, x0, base);
        var kx = x0 + rw.left + rw.width + gap - rk.left;
        setPos(k, kx, base);
        var hl = null;
        if (highlightHex) {
            // Fosforlu kalem şeridi tail'in arkasında; hafif eğik, el yapımı his.
            var padX = size * 0.10, hh = rk.height * 0.62;
            hl = emRect(comp, "logo_highlight", rk.width + padX * 2, hh, highlightHex);
            setPos(hl, kx + rk.left - padX, base + rk.top + rk.height * 0.62);
            hl.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-2);
            hl.moveAfter(k);
        }
        report.push(comp.name + ": word " + Math.round(rw.width) + "px, tail " + Math.round(rk.width) +
            "px, toplam " + Math.round(total) + "px / comp " + comp.width + "px (" +
            Math.round(total / comp.width * 100) + "%)");
        return { word: w, tail: k, hl: hl, total: total, base: base, rk: rk, kx: kx };
    }

    function bg(comp, hex) {
        var s = emSolid(comp, "bg", hex);
        s.moveToEnd();
        return s;
    }

    function png(comp, t, name) {
        if (!C.exportPng) return;
        var f = new File(OUT + "/" + name);
        comp.saveFrameToPng(t, f);
        report.push("PNG " + name);
    }

    emRequireFonts([B.font.display, B.font.serifAccent, B.font.mono]);
    if (C.freshProject && app.project) {
        app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES);
        app.newProject();
    }
    app.beginUndoGroup("em: channel_logo");
    new Folder(OUT).create();
    var still = { w: 2400, h: 800, fps: B.motion.fpsTalk, vertical: false };
    var sq = { w: 1080, h: 1080, fps: B.motion.fpsTalk, vertical: false };

    // 1) Koyu zemin
    var cd = emComp("logo_wordmark_dark", still, 1);
    bg(cd, B.color.bg);
    wordmark(cd, still.w / 2, still.h / 2, 300, B.color.ink, B.color.accent, null, still.w * 0.76);

    // 2) Açık zemin — vurgu renginde metin açık zeminde okunmayabilir: tail koyu, arkasında vurgu renginde şerit.
    var cl = emComp("logo_wordmark_light", still, 1);
    bg(cl, B.color.ink);
    wordmark(cl, still.w / 2, still.h / 2, 300, B.color.bg, B.color.bg, B.color.accent, still.w * 0.76);

    // 3) Şeffaf (koyu zemin rengi olmadan, ink + accent)
    var ca = emComp("logo_wordmark_alpha", still, 1);
    wordmark(ca, still.w / 2, still.h / 2, 300, B.color.ink, B.color.accent, null, still.w * 0.76);

    // 4) Avatar — yalnız italik tail, daire kırpmada güvenli: genişlik/yükseklik ≤ %60 olacak şekilde küçülür.
    var cv = emComp("logo_avatar", sq, 1);
    bg(cv, B.color.bg);
    var ak = txt(cv, C.tail, B.font.serifAccent, 640, B.color.accent, 0);
    var ra = ak.sourceRectAtTime(0, false), rmax = Math.max(ra.width, ra.height);
    if (rmax > sq.w * 0.6) {   // uzun kelime: ölç, sığdır
        ak.remove();
        ak = txt(cv, C.tail, B.font.serifAccent, Math.floor(640 * sq.w * 0.6 / rmax), B.color.accent, 0);
        ra = ak.sourceRectAtTime(0, false);
    }
    ak.name = "avatar_tail";
    setPos(ak, sq.w / 2 - (ra.left + ra.width / 2), sq.h / 2 - (ra.top + ra.height / 2));
    report.push("avatar: '" + C.tail + "' " + Math.round(ra.width) + "×" + Math.round(ra.height) + "px / 1080 (" +
        Math.round(Math.max(ra.width, ra.height) / 1080 * 100) + "%)");

    // Marka anı: fosforlu kalem ident'i ve sabit outro → scripts/ae/channel_ident.jsx.

    png(cd, 0, "wordmark_dark.png");
    png(cl, 0, "wordmark_light.png");
    png(ca, 0, "wordmark_alpha.png");
    png(cv, 0, "avatar.png");

    if (C.saveProject) {
        new Folder(OUT + "/ae").create();
        var v = 1, pf;
        do { pf = new File(OUT + "/ae/channel_logo_v" + ("00" + v).slice(-3) + ".aep"); v++; } while (pf.exists);
        app.project.save(pf);
        report.push("AEP " + pf.name);
    }
    app.endUndoGroup();

    var rf = new File(EM_ROOT.fsName + "/tools/cache/channel_logo_report.txt");
    rf.encoding = "UTF-8";
    rf.open("w");
    rf.write("DONE\n" + report.join("\n"));
    rf.close();
    return "OK";
})();
