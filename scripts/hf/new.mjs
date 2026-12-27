// Bölümde kod yolu klasörünü açar: <bölüm>/hf/ (film.mjs örneği, HyperFrames ayarı, SFX ve fontlar).
//   node scripts/hf/new.mjs projects/<tarih>_<slug>
// Var olan film.mjs ve vo_lines.txt'ye dokunmaz. Fontlar için önce scripts/setup/fonts.ps1 çalışmış olmalı.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!process.argv[2]) { console.error('kullanım: node scripts/hf/new.mjs <bölüm klasörü>'); process.exit(1); }
const ep = path.resolve(process.argv[2]), hf = path.join(ep, 'hf'), tpl = path.join(ROOT, 'templates/code-video');
for (const d of ['img', 'media', 'fonts', 'sfx']) fs.mkdirSync(path.join(hf, 'assets', d), { recursive: true });
fs.mkdirSync(path.join(ep, 'media'), { recursive: true });

const put = (from, to) => { if (!fs.existsSync(to)) fs.copyFileSync(from, to); };
put(path.join(tpl, 'film.mjs'), path.join(hf, 'film.mjs'));
put(path.join(tpl, 'vo_lines.txt'), path.join(ep, 'vo_lines.txt'));
put(path.join(tpl, 'hyperframes.json'), path.join(hf, 'hyperframes.json'));
const pkg = path.join(hf, 'package.json');
if (!fs.existsSync(pkg)) fs.writeFileSync(pkg, JSON.stringify({ name: path.basename(ep).replace(/^\d{4}-\d{2}-\d{2}_/, ''), private: true, type: 'module' }, null, 2));
const sfx = path.join(ROOT, 'assets/sfx/synth');
for (const f of fs.readdirSync(sfx)) if (f.endsWith('.wav')) put(path.join(sfx, f), path.join(hf, 'assets/sfx', f));

const want = ['Geist-Medium.otf', 'Geist-SemiBold.otf', 'Geist-Bold.otf', 'Geist-Black.otf', 'GeistMono-Regular.otf', 'GeistMono-Medium.otf',
  'InstrumentSerif-Regular.ttf', 'InstrumentSerif-Italic.ttf'];
const fdir = path.join(ROOT, 'assets/fonts');
const all = fs.existsSync(fdir) ? fs.readdirSync(fdir, { recursive: true }).map(String) : [];
const missing = [];
for (const w of want) {
  const hit = all.find((f) => path.basename(f) === w);
  if (hit) put(path.join(fdir, hit), path.join(hf, 'assets/fonts', w)); else missing.push(w);
}
if (missing.length) console.log('EKSİK FONT (önce scripts/setup/fonts.ps1): ' + missing.join(', '));
console.log('Hazır: ' + hf);
