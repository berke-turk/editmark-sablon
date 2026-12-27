// em_lib.jsx — editmark ortak ExtendScript yardımcıları (ES3: var, no JSON/let/arrow).
// Generator'lar: #include "em_lib.jsx"  sonra  var B = emLoadBrand();

// Kök: wrapper (run-ae-script.ps1) EM_ROOT_PATH verir; yoksa scripts/ae -> scripts -> repo kökü.
var EM_ROOT = (typeof EM_ROOT_PATH !== "undefined") ? new Folder(EM_ROOT_PATH) : File($.fileName).parent.parent.parent;

function emLoadBrand() {
    var f = new File(EM_ROOT.fsName + "/brand/brand.json");
    if (!f.exists) throw new Error("brand.json bulunamadı: " + f.fsName);
    f.encoding = "UTF-8";
    f.open("r");
    var txt = f.read();
    f.close();
    return eval("(" + txt + ")"); // güvenilir lokal dosya
}

// Dışarıdan (MCP) EM_CONFIG verilirse varsayılanların üzerine yazar, sonra temizler.
function emConfig(defaults) {
    var out = {}, k;
    for (k in defaults) out[k] = defaults[k];
    if (typeof EM_CONFIG !== "undefined" && EM_CONFIG) {
        for (k in EM_CONFIG) out[k] = EM_CONFIG[k];
        EM_CONFIG = null;
    }
    return out;
}

function emFormat(code, B) {
    var fps = B.motion.fpsTalk;
    if (code === "L1080") return { w: 1920, h: 1080, fps: fps, vertical: false };
    if (code === "L1440") return { w: 2560, h: 1440, fps: fps, vertical: false };
    if (code === "V1080") return { w: 1080, h: 1920, fps: fps, vertical: true };
    throw new Error("Bilinmeyen format: " + code);
}

// 1080 referansına göre ölçek (dikeyde genişlik referans).
function emScale(fmt) {
    return Math.min(fmt.w, fmt.h) / 1080;
}

function emHex(hex) {
    var h = hex.replace("#", "");
    return [
        parseInt(h.substr(0, 2), 16) / 255,
        parseInt(h.substr(2, 2), 16) / 255,
        parseInt(h.substr(4, 2), 16) / 255
    ];
}

function emFolder(name) {
    var items = app.project.items, i;
    for (i = 1; i <= items.length; i++) {
        if (items[i] instanceof FolderItem && items[i].name === name) return items[i];
    }
    return items.addFolder(name);
}

function emComp(name, fmt, seconds) {
    if (!app.project) app.newProject();
    var comp = app.project.items.addComp(name, fmt.w, fmt.h, 1, seconds, fmt.fps);
    comp.parentFolder = emFolder("editmark");
    comp.bgColor = [0, 0, 0];
    return comp;
}

function emText(comp, str, font, size, hexColor, tracking) {
    var layer = comp.layers.addText(str);
    var prop = layer.property("ADBE Text Properties").property("ADBE Text Document");
    var doc = prop.value;
    doc.resetCharStyle();
    doc.font = font;
    doc.fontSize = size;
    doc.applyFill = true;
    doc.fillColor = emHex(hexColor);
    doc.applyStroke = false;
    doc.tracking = tracking || 0;
    doc.justification = ParagraphJustification.LEFT_JUSTIFY;
    prop.setValue(doc);
    return layer;
}

// Sol kenarı layer orijininde olan dikdörtgen (scale X ile soldan büyür).
function emRect(comp, name, w, h, hexColor) {
    var sh = comp.layers.addShape();
    sh.name = name;
    var grp = sh.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    var vecs = grp.property("ADBE Vectors Group");
    var rect = vecs.addProperty("ADBE Vector Shape - Rect");
    rect.property("ADBE Vector Rect Size").setValue([w, h]);
    rect.property("ADBE Vector Rect Position").setValue([w / 2, 0]);
    vecs.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(emHex(hexColor));
    return sh;
}

function emSolid(comp, name, hexColor) {
    var s = comp.layers.addSolid(emHex(hexColor), name, comp.width, comp.height, 1);
    return s;
}

function emEaseDims(prop) {
    var t = prop.propertyValueType;
    if (t === PropertyValueType.TwoD) return 2;
    if (t === PropertyValueType.ThreeD) return 3;
    return 1; // OneD ve spatial (Position) tek ease ister
}

// Tüm keyframe'lere marka easing'i (expo-out hissi).
function emEase(prop, B) {
    var n = emEaseDims(prop), i, d, inE, outE;
    for (i = 1; i <= prop.numKeys; i++) {
        inE = []; outE = [];
        for (d = 0; d < n; d++) {
            inE.push(new KeyframeEase(0, B.motion.aeInfluenceIn));
            outE.push(new KeyframeEase(0, B.motion.aeInfluenceOut));
        }
        prop.setTemporalEaseAtKey(i, inE, outE);
    }
}

function emKeys(prop, times, values, B) {
    prop.setValuesAtTimes(times, values);
    emEase(prop, B);
}

// Standart giriş/çıkış: opacity + Y kayması + blur. tIn/tOut saniye; tOut null ise çıkış yok.
function emAnimInOut(layer, tIn, tOut, B, fmt) {
    var f = 1 / fmt.fps;
    var inD = B.motion.inFrames * f, outD = B.motion.outFrames * f;
    var dy = 60 * emScale(fmt);
    var tr = layer.property("ADBE Transform Group");
    var op = tr.property("ADBE Opacity");
    var pos = tr.property("ADBE Position");
    var p = pos.value;
    var blur = layer.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
    var bl = blur.property("ADBE Gaussian Blur 2-0001");      // Blurriness
    blur.property("ADBE Gaussian Blur 2-0003").setValue(1);  // Repeat Edge Pixels (matchName: dil bağımsız)

    var tA = [tIn, tIn + inD], oA = [0, 100], pA = [[p[0], p[1] + dy], p], bA = [16, 0];
    if (tOut !== null) {
        tA.push(tOut - outD, tOut);
        oA.push(100, 0);
        pA.push(p, [p[0], p[1] - dy * 0.5]);
        bA.push(0, 10);
    }
    emKeys(op, tA, oA, B);
    emKeys(pos, tA, pA, B);
    emKeys(bl, tA, bA, B);
}

// Fontlar AE'de gerçekten kurulu mu? textDocument.font istenen adı döndürür ama AE yedekle çizer —
// bu yüzden app.fonts (isSubstitute hariç) üzerinden bak. Eksikse çizmeden dur.
function emRequireFonts(names) {
    var all = app.fonts.allFonts, ok = {}, i, j, miss = [];
    for (i = 0; i < all.length; i++)
        for (j = 0; j < all[i].length; j++)
            if (!all[i][j].isSubstitute) ok[all[i][j].postScriptName] = true;
    for (i = 0; i < names.length; i++) if (!ok[names[i]]) miss.push(names[i]);
    if (miss.length) throw new Error("Font yok: " + miss.join(", ") +
        " → powershell -ExecutionPolicy Bypass -File scripts/setup/fonts.ps1 -LoadOnly");
}

function emSafeName(s) {
    return String(s).replace(/[^A-Za-z0-9_\-]+/g, "_").substr(0, 40);
}
