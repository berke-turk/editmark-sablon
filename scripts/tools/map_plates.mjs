// Harita "plakaları": MapLibre + OpenFreeMap (ücretsiz, anahtarsız, OSM) → yüksek çözünürlüklü sabit PNG'ler + nokta projeksiyonları.
// Neden plaka: kamerayı her karede jumpTo ile oynatmak titreme yapar (remotion-dev/skills > remotion-maps > render-stability).
// Doğru yöntem: sabit plaka render al, zoom/pan'ı AE'de 2D dönüşümle yap (paper_explainer.jsx > map_plates beat'i).
// Stil: OpenFreeMap "liberty" → kanalın koyu marka paleti (etiketler kapalı; etiketleri AE çizer) + vurgu renginde parlama.
//
// Kullanım:  node scripts/tools/map_plates.mjs <bölüm>/media/map/plates.json
// plates.json: { "highlight": "highlight.geojson" (isteğe bağlı), "points": {ad:[lon,lat]}, "routes": {ad:{plate, coords}} (isteğe bağlı),
//   "plates": [{ id, center:[lon,lat], zoom, pitch, bearing, court (true: bağlam sınırını da çiz) }] }
// Çıktı: <plates.json klasörü>/plates/<id>.png (1080×1920 viewport, DPR 2 → 2160×3840) + plates_out.json (nokta px, viewport biriminde)
// Bağımlılık: tools/map_plates/node_modules (npm i puppeteer-core) + sistem Chrome. Atıf: © OpenFreeMap © OpenMapTiles © OpenStreetMap.
import { createRequire } from "module";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(path.join(ROOT, "tools", "map_plates", "package.json"));
const puppeteer = require("puppeteer-core");

const cfgPath = path.resolve(process.argv[2]);
const dir = path.dirname(cfgPath);
const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
const brand = JSON.parse(fs.readFileSync(path.join(ROOT, "brand", "brand.json"), "utf8"));
const ACCENT = brand.color.accent;
const PAL = { bg: "#0F0F14", land: "#14141A", water: "#1B2633", building: "#1C1C24", building3d: "#272731",
    roadMajor: "#4C4C58", roadMinor: "#2A2A33", court: "#E8E6E1" };

// minimal: { land, water, coast } → yalnız kara + su (yol, bina, yazı yok); keskin vektör kıyı. Tarihî Reels'in sade şehir zemini
// (DEM şehir ölçeğinde tırtıklı kıyı + bulanık tepe verir).
function minimalStyle(st, m) {
    const out = { ...st, layers: [] };
    delete out.sources.ne2_shaded;
    out.layers.push({ id: "background", type: "background", paint: { "background-color": m.land } });
    for (const l0 of st.layers) {
        if (!/^water$|^water_/.test(l0.id) || l0.type !== "fill") continue;
        const l = JSON.parse(JSON.stringify(l0));
        l.paint = { "fill-color": m.water, "fill-antialias": true };
        out.layers.push(l);
        out.layers.push({ ...JSON.parse(JSON.stringify(l0)), id: l0.id + "_coast", type: "line",
            paint: { "line-color": m.coast || "#C9CFC5", "line-width": m.coastWidth || 1.2, "line-opacity": 0.55 } });
    }
    return out;
}

function brandStyle(st) {
    const out = { ...st, layers: [] };
    delete out.sources.ne2_shaded;
    for (const l0 of st.layers) {
        const l = JSON.parse(JSON.stringify(l0));
        const id = l.id;
        if (l.type === "symbol" || l.source === "ne2_shaded") continue;          // etiket yok (AE çizer), kabartma yok
        if (/rail|boundary|aeroway|ferry|cablecar/.test(id)) continue;
        l.paint = l.paint || {};
        if (l.type === "background") l.paint["background-color"] = PAL.bg;
        else if (/water/.test(id) && l.type === "fill") l.paint["fill-color"] = PAL.water;
        else if (/water/.test(id) && l.type === "line") l.paint["line-color"] = PAL.water;
        else if (l.type === "fill-extrusion") {
            l.paint["fill-extrusion-color"] = PAL.building3d;
            l.paint["fill-extrusion-opacity"] = 0.92;
        } else if (/building/.test(id) && l.type === "fill") l.paint["fill-color"] = PAL.building;
        else if (l.type === "fill") { delete l.paint["fill-pattern"]; l.paint["fill-color"] = PAL.land; l.paint["fill-outline-color"] = PAL.land; }
        else if (l.type === "line") {
            delete l.paint["line-pattern"];
            l.paint["line-color"] = /motorway|trunk|primary/.test(id) ? PAL.roadMajor : PAL.roadMinor;
        }
        out.layers.push(l);
    }
    return out;
}

function highlightLayers(court, plateId) {
    const L = [];
    if (court) {
        L.push({ id: "court-fill", type: "fill", source: "hl", filter: ["==", ["get", "kind"], "court"], paint: { "fill-color": PAL.court, "fill-opacity": 0.10 } });
        L.push({ id: "court-line", type: "line", source: "hl", filter: ["==", ["get", "kind"], "court"], paint: { "line-color": PAL.court, "line-width": 2.5, "line-dasharray": [2, 1.5], "line-opacity": 0.9 } });
    }
    L.push({ id: "park-glow", type: "line", source: "hl", filter: ["==", ["get", "kind"], "park"], paint: { "line-color": ACCENT, "line-width": 20, "line-blur": 14, "line-opacity": 0.55 } });
    L.push({ id: "park-fill", type: "fill", source: "hl", filter: ["==", ["get", "kind"], "park"], paint: { "fill-color": ACCENT, "fill-opacity": 0.26 } });
    L.push({ id: "park-line", type: "line", source: "hl", filter: ["==", ["get", "kind"], "park"], paint: { "line-color": ACCENT, "line-width": 4 } });
    // Akıntı/rota çizgisi: yalnız kendi plakasında
    const rf = ["all", ["==", ["get", "kind"], "route"], ["==", ["get", "plate"], plateId]];
    L.push({ id: "route-glow", type: "line", source: "hl", filter: rf, layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ACCENT, "line-width": 26, "line-blur": 16, "line-opacity": 0.5 } });
    L.push({ id: "route-line", type: "line", source: "hl", filter: rf, layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ACCENT, "line-width": 7 } });
    return L;
}

const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));
const baseStyle = await (await fetch("https://tiles.openfreemap.org/styles/liberty")).json();
const style = cfg.minimal ? minimalStyle(baseStyle, cfg.minimal) : brandStyle(baseStyle);
const DPR = cfg.dpr || 2;
const hl = cfg.highlight ? JSON.parse(fs.readFileSync(path.join(dir, cfg.highlight), "utf8")) : { type: "FeatureCollection", features: [] };
// routes: { ad: { plate, coords:[[lon,lat]...] } } → vurgu plakasında çizgi + her plakada piksel izdüşümü (AE'de "uyuyan" işaret bunu izler)
const routes = cfg.routes || {};
for (const k in routes) hl.features.push({ type: "Feature", properties: { kind: "route", plate: routes[k].plate, name: k },
    geometry: { type: "LineString", coordinates: routes[k].coords } });
const outDir = path.join(dir, "plates");
fs.mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({ executablePath: chrome, headless: true,
    args: ["--ignore-gpu-blocklist", "--enable-webgl", "--use-angle=d3d11", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: DPR });
await page.setContent(`<html><head><link href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" rel="stylesheet">
<script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
<style>html,body{margin:0;background:${PAL.bg}}#m{width:1080px;height:1920px}</style></head><body><div id="m"></div></body></html>`,
    { waitUntil: "networkidle0" });

const results = {};
for (const p of cfg.plates) {
    const st = { ...style, sources: { ...style.sources, hl: { type: "geojson", data: hl } }, layers: [...style.layers, ...highlightLayers(!!p.court, p.id)] };
    const proj = await page.evaluate(async (st, p, pts, routes) => {
        if (window.__map) window.__map.remove();
        const map = new maplibregl.Map({ container: "m", style: st, preserveDrawingBuffer: true, center: p.center, zoom: p.zoom, pitch: p.pitch || 0,
            bearing: p.bearing || 0, interactive: false, attributionControl: false, fadeDuration: 0,
            maxPitch: 85 });
        window.__map = map;
        await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("idle timeout")), 90000);
            map.once("idle", () => { clearTimeout(t); res(); }); });
        const out = {};
        for (const k in pts) { const q = map.project(pts[k]); out[k] = [q.x, q.y]; }
        const rt = {};
        for (const k in routes) rt[k] = routes[k].coords.map((c) => { const q = map.project(c); return [q.x, q.y]; });
        return { points: out, routes: rt };
    }, st, p, cfg.points, routes);
    await new Promise((r) => setTimeout(r, 400));
    const file = path.join(outDir, p.id + ".png");
    // Taban plaka: vurgu katmanları gizli (vurgu ayrı şeffaf plakada → AE'de çizilerek belirir, parlaması atar)
    await page.evaluate(() => { for (const id of ["court-fill", "court-line", "park-glow", "park-fill", "park-line", "route-glow", "route-line"])
        if (window.__map.getLayer(id)) window.__map.setLayoutProperty(id, "visibility", "none"); });
    const idle = () => page.evaluate(() => new Promise((r) => { window.__map.once("idle", r); window.__map.triggerRepaint();
        setTimeout(r, 15000); }));
    await idle();
    await page.screenshot({ path: file, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
    // Vurgu plakası: yalnız vurgu katmanları, şeffaf zemin
    await page.evaluate(() => { const m = window.__map;
        for (const l of m.getStyle().layers) m.setLayoutProperty(l.id, "visibility",
            /^(court-|park-|route-)/.test(l.id) ? "visible" : "none");
        document.body.style.background = "transparent"; document.documentElement.style.background = "transparent"; });
    await idle();
    const hlFile = path.join(outDir, p.id + "_hl.png");
    await page.screenshot({ path: hlFile, clip: { x: 0, y: 0, width: 1080, height: 1920 }, omitBackground: true });
    await page.evaluate((bg) => { document.body.style.background = bg; document.documentElement.style.background = bg; }, PAL.bg);
    const rel = (f) => path.relative(path.resolve(dir, "..", ".."), f).replace(/\\/g, "/");   // bölüm köküne göre
    results[p.id] = { file: rel(file), hl: rel(hlFile), ...p, points: proj.points, routes: proj.routes };
    console.log("OK", p.id, "z", p.zoom, "pitch", p.pitch || 0, "→", file);
}
await browser.close();
fs.writeFileSync(path.join(dir, "plates_out.json"), JSON.stringify({ viewport: [1080, 1920], dpr: DPR,
    attribution: "© OpenFreeMap © OpenMapTiles © OpenStreetMap", plates: results }, null, 1));
console.log("plates_out.json yazıldı");
