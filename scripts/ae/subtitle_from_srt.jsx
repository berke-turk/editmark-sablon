// subtitle_from_srt.jsx — SRT'den altyazı katmanları. Dikeyde kelime grupları + pop, uzun videoda satır altyazı.
#include "em_lib.jsx"

(function () {
    var B = emLoadBrand();
    var C = emConfig({
        srtPath: "",          // mutlak yol; boşsa dosya seçtirir
        format: "L1080",
        wordsPerChunk: null,  // null: dikeyde 3, uzunda tüm cue
        highlightWords: []   // vurgu rengi alacak kelimeler (küçük harf)
    });
    var fmt = emFormat(C.format, B), s = emScale(fmt), f = 1 / fmt.fps;
    var per = C.wordsPerChunk || (fmt.vertical ? 3 : 0);

    var file = C.srtPath ? new File(C.srtPath) : File.openDialog("SRT seç", "*.srt");
    if (!file || !file.exists) return "HATA: SRT bulunamadı";
    file.encoding = "UTF-8";
    file.open("r");
    var raw = file.read().replace(/\r/g, "");
    file.close();

    function tc(t) {
        var m = t.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
        return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000;
    }

    var blocks = raw.split(/\n\s*\n/), cues = [], i, lines, tm;
    for (i = 0; i < blocks.length; i++) {
        lines = blocks[i].split("\n");
        while (lines.length && lines[0].replace(/\s/g, "") === "") lines.shift();
        if (lines.length < 3) continue;
        tm = lines[1].split("-->");
        if (tm.length !== 2) continue;
        cues.push({ a: tc(tm[0]), b: tc(tm[1]), text: lines.slice(2).join(" ") });
    }
    if (!cues.length) return "HATA: SRT boş/okunamadı";

    // Dikey: cue'yu kelime gruplarına böl, süreyi kelime sayısına göre dağıt.
    var chunks = [], c, words, j, n, step;
    for (i = 0; i < cues.length; i++) {
        c = cues[i];
        if (!per) { chunks.push(c); continue; }
        words = c.text.split(/\s+/);
        n = Math.ceil(words.length / per);
        step = (c.b - c.a) / n;
        for (j = 0; j < n; j++) {
            chunks.push({ a: c.a + j * step, b: c.a + (j + 1) * step, text: words.slice(j * per, (j + 1) * per).join(" ") });
        }
    }

    var hl = {};
    for (i = 0; i < C.highlightWords.length; i++) hl[C.highlightWords[i].toLowerCase()] = true;

    app.beginUndoGroup("em: subtitles");
    var comp = emComp("em_subs_" + emSafeName(file.name) + "_" + C.format, fmt, chunks[chunks.length - 1].b + 1);
    var size = (fmt.vertical ? B.type.subtitleVertical : B.type.subtitle1080) * s;
    var y = fmt.vertical ? fmt.h - B.layout.verticalSafe.bottom - size * 0.5 : fmt.h - B.layout.marginY1080 * s;

    for (i = 0; i < chunks.length; i++) {
        c = chunks[i];
        var txt = fmt.vertical ? c.text.toUpperCase() : c.text;
        var isHl = false;
        words = c.text.toLowerCase().split(/\s+/);
        for (j = 0; j < words.length; j++) if (hl[words[j].replace(/[^\wçğıöşü]/g, "")]) isHl = true;

        var L = emText(comp, txt, fmt.vertical ? B.font.subtitleShort : B.font.subtitle, size, isHl ? B.color.accent : B.color.ink, 0);
        var tp = L.property("ADBE Text Properties").property("ADBE Text Document");
        var doc = tp.value;
        doc.justification = ParagraphJustification.CENTER_JUSTIFY;
        doc.applyStroke = true;
        doc.strokeColor = emHex(B.color.bg);
        doc.strokeWidth = (fmt.vertical ? 10 : 6) * s;
        doc.strokeOverFill = false;
        tp.setValue(doc);
        L.property("ADBE Transform Group").property("ADBE Position").setValue([fmt.w / 2, y]);
        L.inPoint = c.a;
        L.outPoint = c.b;
        if (fmt.vertical) {
            emKeys(L.property("ADBE Transform Group").property("ADBE Scale"),
                [c.a, c.a + 4 * f], [[88, 88, 100], [100, 100, 100]], B);
        }
    }
    app.endUndoGroup();
    return "OK " + comp.name + " (" + chunks.length + " parça)";
})();
