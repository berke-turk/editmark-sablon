// Altyazı ↔ ses denetimi: her altyazı parçasını o pencerede gerçekten söylenen Whisper kelimeleriyle karşılaştırır.
// node scripts/hf/capcheck.mjs <bölüm>   ('<%75 eşleşme' satırlarını listeler; yazım farkı (On/10) sahte alarm olabilir)
import fs from 'node:fs';
import { Film, trLower } from './lighttable.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const ep = path.resolve(process.argv[2]);
const lines = fs.readFileSync(path.join(ep, 'vo_lines.txt'), 'utf8').split(/\r?\n/).filter((l) => l.trim());
const timing = JSON.parse(fs.readFileSync(path.join(ep, 'media/vo.timeline.json'), 'utf8'));
const mod = await import(pathToFileURL(path.join(ep, 'hf/film.mjs')).href + '?x=' + Date.now());
const F = new Film({ brand: { accent: '#fff', muted: '#888' }, lines, timing, seq: mod.seq, proper: mod.proper });
F.sfxDur = {}; mod.default(F); F.buildCaptions();
const norm = (s) => trLower(s).replace(/[^a-zçğıöşüâîû0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
const allW = Object.values(F.L).flatMap((l) => l.words.map((w) => ({ ...w, i: l.i })));
let bad = 0;
for (const c of F.caps) {
  const spoken = allW.filter((w) => (w.s + w.e) / 2 >= c.s - 0.05 && (w.s + w.e) / 2 <= c.e + 0.05).map((w) => w.w).join(' ');
  const a = norm(c.text), b = norm(spoken);
  const hit = a.filter((x) => b.some((y) => y.slice(0, 4) === x.slice(0, 4))).length / Math.max(1, a.length);
  if (hit < 0.75) { bad++; console.log(`${c.s.toFixed(2)}-${c.e.toFixed(2)} ${(hit * 100) | 0}% | CAP: ${c.text} | SPOKEN: ${spoken}`); }
}
console.log('caps', F.caps.length, 'bad', bad);
// satır bazında: metin token sayısı vs whisper kelime sayısı
for (const l of Object.values(F.L)) { const t = l.text.replace(/\[[^\]]*\]\s*/g, '').replace(/\s*\|.*$/, '').split(/\s+/).length; if (t !== l.words.length) console.log('L' + l.i, 'tok', t, 'words', l.words.length); }
