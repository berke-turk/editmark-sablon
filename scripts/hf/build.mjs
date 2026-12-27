// editmark kodla video derleyici: bölümün hf/film.mjs'ini çalıştırır → hf/index.html (HyperFrames projesi).
//   node scripts/hf/build.mjs <bölüm> [--timeline media/vo.timeline.json] [--audio media/vo.wav]
// Varsayılan: kullanıcı sesi (media/vo.timeline.json + media/vo.wav) varsa o, yoksa en son vo_placeholder_v###.
// Sonra: cd <bölüm>/hf && npx hyperframes check --json && npx hyperframes render . -o ../renders/<slug>_V1080_v###.mp4
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { Film } from './lighttable.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../..');
const args = process.argv.slice(2);
const ep = path.resolve(args[0]);
const opt = (k) => { const i = args.indexOf(k); return i > 0 ? args[i + 1] : null; };

const brand = JSON.parse(fs.readFileSync(path.join(ROOT, 'brand/brand.json'), 'utf8'));
const lines = fs.readFileSync(path.join(ep, 'vo_lines.txt'), 'utf8').split(/\r?\n/).filter((l) => l.trim());

let tlPath = opt('--timeline'), auPath = opt('--audio');
if (!tlPath) {
  if (fs.existsSync(path.join(ep, 'media/vo.timeline.json')) && fs.existsSync(path.join(ep, 'media/vo.wav'))) { tlPath = 'media/vo.timeline.json'; auPath = 'media/vo.wav'; }
  else {
    const ph = fs.readdirSync(path.join(ep, 'media')).filter((f) => /^vo_placeholder_v\d+\.wav$/.test(f)).sort().pop();
    if (!ph) throw new Error('VO yok: media/vo.wav + vo.timeline.json ya da vo_placeholder_v###.wav gerekli');
    auPath = 'media/' + ph; tlPath = 'media/' + ph.replace('.wav', '.timeline.json');
  }
}
const timing = JSON.parse(fs.readFileSync(path.join(ep, tlPath), 'utf8'));
// VO → hf/assets/media/vo.wav (48k mono, sabit ad)
const hf = path.join(ep, 'hf');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(ep, auPath), '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '48000', '-ac', '1', path.join(hf, 'assets/media/vo.wav')]);

const mod = await import(pathToFileURL(path.join(hf, 'film.mjs')).href + '?t=' + Date.now());
const film = new Film({ brand: brand.color, lines, timing, seq: mod.seq, proper: mod.proper || [] });
film.sfxDur = Object.fromEntries(fs.readdirSync(path.join(hf, 'assets/sfx')).filter((f) => f.endsWith('.wav')).map((f) => [f.slice(0, -4),
  +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(hf, 'assets/sfx', f)]).toString().trim()]));
mod.default(film);
// satır ses kesimleri: komşu iki satır arasında kaynak sesin en sessiz 10 ms'lik penceresi (QA:
// Whisper boşluksuz geçişte kelime sınırını yapıştırıyor, ±pay hece tekrarı yapıyordu). Kesim payı en çok 0.3 sn.
{
  const SR = 8000, pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(hf, 'assets/media/vo.wav'), '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'], { maxBuffer: 1 << 28 });
  const smp = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1);
  const quietest = (t0, t1) => { // [t0,t1] içinde en düşük enerjili 10 ms penceresinin ortası
    const w = SR / 100; let best = t0, be = Infinity;
    for (let i = Math.max(0, Math.floor(t0 * SR)); i + w <= Math.min(smp.length, Math.ceil(t1 * SR)); i += w / 2) {
      let e = 0; for (let k = i; k < i + w; k++) e += smp[k] * smp[k];
      if (e < be) { be = e; best = (i + w / 2) / SR; }
    }
    return best;
  };
  const Ls = Object.values(film.L).sort((a, b) => a.src - b.src);
  Ls.forEach((l, j) => {
    const p = Ls[j - 1], n = Ls[j + 1], end = l.src + l.dur;
    // tek kesim noktası: önceki satır tam burada biter, sonraki tam burada başlar (kaynakta asla üst üste binmez)
    l.a0 = p ? Math.max(p.a1, l.src - 0.3) : Math.max(0, l.src - 0.15);
    l.a1 = n ? Math.min(Math.max(quietest(end - 0.12, Math.max(end + 0.04, n.src + 0.12)), end - 0.12), end + 0.3) : end + 0.3;
    l.a1 = Math.max(l.a1, l.a0 + 0.1);
  });
}
// müzik yatağı: film.mjs > music(F) → {src, lufs, ducks:[[t0,t1,dB]], tail:[t,dB], ramp}; zarf ffmpeg'de, tek <audio>
if (mod.music) {
  const m = mod.music(film); const r = m.ramp ?? 0.7; const T = film.T;
  const g = (db) => Math.pow(10, db / 20).toFixed(4);
  const fac = (t0, t1, db) => `(1-(1-${g(db)})*clip(min((t-${(t0 - r).toFixed(3)})/${r},(${(t1 + r).toFixed(3)}-t)/${r}),0,1))`;
  let expr = m.ducks.map(([a, b, db]) => fac(a, b, db)).join('*') || '1';
  if (m.tail) expr += `*(1+(${g(m.tail[1])}-1)*clip((t-${m.tail[0].toFixed(3)})/1.5,0,1))`;
  const out = path.join(hf, 'assets/media/music_bed.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(ep, m.src), '-af',
    `atrim=${m.from ?? 0}:${(m.from ?? 0) + T + 1},asetpts=N/SR/TB,loudnorm=I=${m.lufs ?? -30}:TP=-6,volume='${expr}':eval=frame,afade=t=in:d=1.2,afade=t=out:st=${(T - 2.5).toFixed(2)}:d=2.5`, '-ar', '48000', '-ac', '2', out]);
  film.bed = 'assets/media/music_bed.wav';
}
// söz = ekran: kaynak klip dışında > 3 sn yeni hareket yoksa masaya yavaş itme (sahne asla donmaz)
const clipWin = film.blocks.filter((b) => b.clip).map((b) => [b.s, b.e]);
for (const [g0, g1] of sceneGaps(film)) {
  if (clipWin.some(([a, b]) => g0 >= a - 0.5 && g1 <= b + 0.5)) continue;
  const d = g1 - g0;
  film.tween(`tl.fromTo('#stage',{scale:1},{scale:1.045,duration:${(d - 0.7).toFixed(3)},ease:'sine.inOut'},${(g0 + 0.2).toFixed(3)});`);
  film.tween(`tl.fromTo('#stage',{scale:1.045},{scale:1,duration:0.6,ease:'power2.inOut'},${(g1 - 0.5).toFixed(3)});`);
}
const html = film.html({ title: mod.title, fonts: mod.fonts, css: mod.css || '' });
fs.writeFileSync(path.join(hf, 'index.html'), html);
const rep = { vo: auPath, timeline: tlPath, duration: +film.T.toFixed(2), lines: Object.keys(film.L).length, captions: film.caps.length, sfx: film.sfxs.length,
  gaps: sceneGaps(film) };
fs.writeFileSync(path.join(hf, 'build.report.json'), JSON.stringify(rep, null, 1));
// altyazı ↔ ses denetimi: bad > 0 → node scripts/hf/capcheck.mjs <bölüm> listesini oku
if (tlPath.includes('vo.timeline')) {
  try { const r = execFileSync('node', [path.join(ROOT, 'scripts/hf/capcheck.mjs'), ep]).toString(); console.log('altyazı↔ses: ' + ((r.match(/caps \d+ bad \d+/) || ['?'])[0])); }
  catch (e) { console.log('capcheck hata: ' + e.message.split('\n')[0]); }
}
console.log(`OK hf/index.html | ${rep.duration} sn | VO ${auPath} | ${rep.captions} altyazı | ${rep.sfx} sfx | >3 sn boşluk: ${rep.gaps.length}`);

// söz = ekran denetimi: ekranda yeni bir şey olmadan geçen > 3 sn aralıklar (tween başlangıçlarına bakar)
function sceneGaps(f) {
  const ts = f.tw.map((c) => +(c.match(/,([\d.]+)\);$/) || [])[1]).filter((x) => !isNaN(x)).sort((a, b) => a - b);
  const g = []; for (let i = 1; i < ts.length; i++) if (ts[i] - ts[i - 1] > 3) g.push([ts[i - 1], ts[i]]);
  return g;
}
