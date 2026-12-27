// channel_ident.jsx — fosforlu kalem kanal ident'i (1.3 sn, şeffaf, footage ÜSTÜNE). Kelimeler: brand.json > channel.wordmark.
// Klasik intro değil: hook'tan sonra, ilk şaşırtıcı anda 1.3 sn bindirilir (templates/premiere/reels_short.md).
// Zaman çizgisi (30 fps): f0–8 kalem şeridi soldan çizilir · f3–11 word şeritle açılır ·
// f14 tail damga gibi düşer · f30–38 her şey soldan sağa silinir. Posterize 12 fps = el yapımı/stop-motion hissi.
// SFX: assets/sfx/synth/marker.wav @f0, stamp.wav @f14 → brand/logo/ident_sfx.wav (ffmpeg ile birleştirilir).
// outro:true → her videonun SABİT outro'su: tam ekran koyu marka zemini, çıkış silmesi yok,
//   f24'te handle belirir, toplam 3 sn → brand/logo/outro_<format>.mov. SFX aynı (ident_sfx.wav).
#include "em_lib.jsx"

(function () {
    var B = emLoadBrand();
    var C = emConfig({
        format: "V1080",       // V1080 | L1080
        word: (B.channel.wordmark && B.channel.wordmark.word) || "kanal",
        tail: (B.channel.wordmark && B.channel.wordmark.tail) || "adı",
        posterizeFps: 12,
        previewPng: true,      // gri zemin üstünde birkaç kare PNG (QA kontak sayfası için)
        outro: false,
        outroSeconds: 3,
        slot: null             // {size, y}: Reels ident'i SON boyut/konumda (ölçeklenmeden, keskin) + koyu etiket kutusu
                               // → templates/premiere/overlays/identslot_V1080_v###.mov (ffmpeg ile küçültmek bulanık,
                               //   açık zeminde vurgu renginde tail okunmaz, üst-orta konum karta biner → orta-alt)
    });
    emRequireFonts([B.font.display, B.font.serifAccent]);
    var fmt = emFormat(C.format, B), f = 1 / fmt.fps, s = emScale(fmt);
    var OUT = EM_ROOT.fsName + "/brand/logo";
    var report = [];
    var KIND = C.outro ? "outro" : (C.slot ? "identslot" : "ident");

    app.beginUndoGroup("em: channel_ident");
    // Yeniden çalıştırmada kopya birikmesin: aynı adlı comp'u sil.
    var it, n;
    for (n = app.project.numItems; n >= 1; n--) {
        it = app.project.item(n);
        if (it instanceof CompItem && it.name === "logo_" + KIND + "_" + C.format) it.remove();
    }
    var comp = emComp("logo_" + KIND + "_" + C.format, fmt, C.outro ? C.outroSeconds : 1.3);
    if (C.outro) emSolid(comp, "outro_bg", B.color.bg);

    // Konum: dikeyde güvenli alanın ortası, üst-orta (yüz/altyazıyla çakışmasın); yatayda tam orta.
    var vs = B.layout.verticalSafe;
    // Ident (footage üstü): dikeyde güvenli alanın ortası (sağda Reels butonları). Outro tam ekran kendi karesi →
    // gerçek orta (güvenli alan ortası outro'yu sola kaydırır).
    var cx = (fmt.vertical && !C.outro && !C.slot) ? (vs.left + (fmt.w - vs.right)) / 2 : fmt.w / 2;
    var cy = C.slot ? C.slot.y * s : (C.outro ? fmt.h * 0.47 : (fmt.vertical ? fmt.h * 0.40 : fmt.h * 0.5));
    var maxW = fmt.vertical ? (fmt.w - vs.left - vs.right) * 0.92 : fmt.w * 0.62;

    // Ölç → sığdır (wordmark kuralı: channel_logo.jsx ile aynı oranlar).
    var size = C.slot ? C.slot.size * s : 140 * s * (fmt.vertical ? 1 : 1.4), w, k, rw, rk, gap, total;
    while (true) {
        w = emText(comp, C.word, B.font.display, size, B.color.bg, B.type.tracking);
        k = emText(comp, C.tail, B.font.serifAccent, size * 1.18,
            (C.slot && C.slot.style === "sticker") ? B.color.bg : B.color.accent, 0);
        rw = w.sourceRectAtTime(0, false); rk = k.sourceRectAtTime(0, false);
        gap = size * 0.34;   // şeridin payı kadar ekstra boşluk
        total = rw.width + gap + rk.width;
        if (total <= maxW) break;
        w.remove(); k.remove();
        size = Math.floor(size * maxW / total);
    }
    w.name = "ident_word"; k.name = "ident_tail";
    // Görsel bütün = kalem şeridinin sol ucu (yazı − padX) … tail'in sağı → ortalamaya şerit payı dahil
    // (yalnız yazıya göre ortalanırsa outro solda kalır)
    var x0 = cx - total / 2 + size * 0.16 / 2 - rw.left, base = cy - (rw.top + rw.height / 2);
    w.property("ADBE Transform Group").property("ADBE Position").setValue([x0, base]);
    var kx = x0 + rw.left + rw.width + gap - rk.left;

    // tail: anchor görsel merkezde → damga ölçek/dönmesi yerinde.
    var ktr = k.property("ADBE Transform Group");
    var anc = [rk.left + rk.width / 2, rk.top + rk.height / 2];
    ktr.property("ADBE Anchor Point").setValue(anc);
    ktr.property("ADBE Position").setValue([kx + anc[0], base + anc[1]]);
    var tS = 14 * f;
    ktr.property("ADBE Opacity").setValuesAtTimes([tS - f, tS], [0, 100]);
    emKeys(ktr.property("ADBE Scale"), [tS, tS + 5 * f], [[145, 145, 100], [100, 100, 100]], B);
    emKeys(ktr.property("ADBE Rotate Z"), [tS, tS + 5 * f], [-12, 0], B);
    // Footage üstünde okunurluk: yumuşak koyu gölge.
    var sh = k.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
    sh.property("ADBE Drop Shadow-0002").setValue(60);        // Opacity
    sh.property("ADBE Drop Shadow-0004").setValue(4 * s);     // Distance
    sh.property("ADBE Drop Shadow-0005").setValue(18 * s);    // Softness

    // Kalem şeridi: kelimenin arkasında, hafif eğik, soldan büyür.
    var padX = size * 0.16, padY = size * 0.12;
    var bar = emRect(comp, "ident_marker", rw.width + padX * 2, rw.height + padY * 2, B.color.accent);
    var btr = bar.property("ADBE Transform Group");
    btr.property("ADBE Position").setValue([x0 + rw.left - padX, base + rw.top + rw.height / 2]);
    btr.property("ADBE Rotate Z").setValue(-1.5);
    emKeys(btr.property("ADBE Scale"), [0, 8 * f], [[0, 100, 100], [100, 100, 100]], B);
    bar.moveAfter(w);
    var card = null;
    if (C.slot) {
        // Koyu etiket kutusu (belgesel haritalardaki siyah callout dili) — her zeminde okunur
        var cp = size * 0.32, cL = x0 + rw.left - padX - cp, cR = kx + rk.left + rk.width + cp;
        var cT = Math.min(base + rw.top - padY, base + rk.top) - cp * 0.6, cB = base + rw.top + rw.height + padY + cp * 0.6;
        // style "sticker": koyu kutu altyazının üstünde 2. etiket gibi ağır durdu → videonun kağıt dili:
        // yırtık kenarlı kağıt etiket + gölge, tail mürekkep rengi (her zeminde okunur). "box" = eski koyu kutu.
        var sticker = C.slot.style === "sticker";
        card = emRect(comp, "ident_card", cR - cL, cB - cT, sticker ? "#FBF8F2" : B.color.bg);
        if (sticker) {
            var cfx = card.property("ADBE Effect Parade");
            var td = cfx.addProperty("ADBE Turbulent Displace");
            td.property(2).setValue(18); td.property(3).setValue(3 * s);
            var cds = cfx.addProperty("ADBE Drop Shadow");
            cds.property(1).setValue(emHex(B.color.bg)); cds.property(2).setValue(55);
            cds.property(4).setValue(6 * s); cds.property(5).setValue(16 * s);
            card.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-1.5);
        }
        card.property("ADBE Transform Group").property("ADBE Position").setValue([cL, (cT + cB) / 2]);
        emKeys(card.property("ADBE Transform Group").property("ADBE Scale"), [0, 5 * f], [[0, 100, 100], [100, 100, 100]], B);
        card.moveToEnd();
    }

    // Kelime şeritle birlikte soldan açılır (Linear Wipe, açı 270 = soldan sağa açılım).
    var wipeIn = w.property("ADBE Effect Parade").addProperty("ADBE Linear Wipe");
    wipeIn.property("ADBE Linear Wipe-0002").setValue(270);
    emKeys(wipeIn.property("ADBE Linear Wipe-0001"), [3 * f, 11 * f], [100, 0], B);

    // Çıkış + posterize HER katmana ayrı: ayar katmanındaki Linear Wipe alttakileri silmez,
    // yalnızca efektin uygulandığı alanı daraltır (çıkış hiç görünmez).
    var parts = card ? [w, k, bar, card] : [w, k, bar], i, wo, po;
    for (i = 0; i < parts.length; i++) {
        if (!C.outro) {   // outro'da çıkış yok: video logo üstünde biter
            wo = parts[i].property("ADBE Effect Parade").addProperty("ADBE Linear Wipe");
            // Açı 90 = önce sol taraf silinir (giriş 270'in tersi; 270'te çıkış sağdan başlıyordu).
            wo.property("ADBE Linear Wipe-0002").setValue(90);
            // Wipe her katmanın kendi sınırında çalışır → tek süpürme hissi için tail (sağdaki) kademeli gecikir.
            emKeys(wo.property("ADBE Linear Wipe-0001"),
                (parts[i] === k || parts[i] === card) ? [35 * f, 38 * f] : [30 * f, 36 * f], [0, 100], B);
        }
        po = parts[i].property("ADBE Effect Parade").addProperty("ADBE Posterize Time");
        po.property("ADBE Posterize Time-0001").setValue(C.posterizeFps);
    }

    if (C.outro) {
        var hd = emText(comp, B.channel.handle, B.font.mono, 40 * s, B.color.muted, 80);
        var rh = hd.sourceRectAtTime(0, false);
        hd.property("ADBE Transform Group").property("ADBE Position").setValue(
            [cx - (rh.left + rh.width / 2), base + rw.height * 0.5 + size * 0.95]);
        emAnimInOut(hd, 24 * f, null, B, fmt);
    }

    report.push(comp.name + ": boyut " + size + "px, genişlik " + Math.round(total) + " / izinli " + Math.round(maxW) +
        ", x " + Math.round(cx - total / 2) + "–" + Math.round(cx + total / 2));

    if (C.previewPng) {
        var pv = emSolid(comp, "PREVIEW_bg", "#5A5A60");
        pv.moveToEnd();
        var times = C.outro ? [9, 20, 40, 80] : [4, 9, 15, 22, 34], i;
        for (i = 0; i < times.length; i++) {
            comp.saveFrameToPng(times[i] * f, new File(EM_ROOT.fsName + "/tools/cache/" + KIND + "_" + C.format + "_f" + times[i] + ".png"));
        }
        pv.remove();
        report.push("önizleme kareleri: tools/cache/" + KIND + "_" + C.format + "_f*.png");
    }
    app.endUndoGroup();

    if (C.render) {
        // Alfa: önce ProRes 4444, sonra "High Quality with Alpha" ("Alpha Only" yalnız maske verir — outro.jsx kuralı).
        var rq = app.project.renderQueue.items.add(comp);
        var om = rq.outputModule(1), tpl = null, ti, prefs = [/prores.*4444/i, /with alpha/i], pi;
        for (pi = 0; pi < prefs.length && !tpl; pi++)
            for (ti = 0; ti < om.templates.length; ti++)
                if (prefs[pi].test(om.templates[ti]) && !/only/i.test(om.templates[ti])) { tpl = om.templates[ti]; break; }
        if (tpl) om.applyTemplate(tpl);
        // Asla üzerine yazma: Premiere kullandığı .mov'u kilitler → AE render'ı modal hatayla durur ve sonraki
        // tüm script'leri kilitler. Her render yeni _v### (proje kuralı 4).
        var vN = 1, outF;
        var ODIR = C.slot ? EM_ROOT.fsName + "/templates/premiere/overlays" : OUT;
        do { outF = new File(ODIR + "/" + KIND + "_" + C.format + "_v" + ("00" + vN).slice(-3) + ".mov"); vN++; } while (outF.exists);
        om.file = outF;
        app.project.renderQueue.render();   // 1.3 sn — senkron render kabul edilebilir
        rq.remove();
        report.push("render: " + (tpl || "(alfa şablonu yok!)") + " → " + outF.fsName);
    }

    var rf = new File(EM_ROOT.fsName + "/tools/cache/channel_" + KIND + "_" + C.format + "_report.txt");
    rf.encoding = "UTF-8";
    rf.open("w");
    rf.write("DONE\n" + report.join("\n"));
    rf.close();
    return "OK";
})();
