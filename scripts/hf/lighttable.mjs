// editmark — kodla video (HyperFrames HTML→MP4) "Arşiv Işık Masası" motoru.
// Bir bölümün film.mjs'i bu kütüphaneyle sahneleri tarif eder; build.mjs HyperFrames projesini (hf/out/) yazar.
// Tek dünya + tek kamera: belgeler aydınlatılmış masada (world px), kamera bakış noktası + zoom ile gezer.
// Ekran katmanı: okuma kartları, dev kelimeler, damgalar, büyüteç, altyazı, başlık plakası.
// Kurallar: references/lighttable.md (em-code-video skill'i). Değerler brand/brand.json'dan.

const SAFE_TOP = 300; // başlık plakası 232–284 px; içerik bunun altında
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r3 = (n) => Math.round(n * 1000) / 1000;
const r1 = (n) => Math.round(n * 10) / 10;
const win = (tr, a, b, inner) => `<div class="clip win" data-start="${r3(a)}" data-duration="${r3(Math.max(0.05, b - a))}" data-track-index="${tr}">${inner}</div>`;

export function trLower(s) { return s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase(); }
export function trUpper(s) { return s.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase(); }

export class Film {
  constructor({ W = 1080, H = 1920, fps = 30, brand, lines, timing, seq, audio = 'assets/media/vo.wav', proper = [] }) {
    Object.assign(this, { W, H, fps, brand, audio, proper: proper.map(trLower) });
    this.objs = []; this.screen = []; this.media = []; this.tw = []; this.sfxs = []; this.caps = [];
    this.camKeys = [{ t: 0, x: W / 2, y: H / 2, z: 1 }];
    this.uid = 0;
    this.layout(lines, timing, seq);
  }

  // ---- zaman düzeni: kaynak klipler + VO satırları + outro, sırayla --------------------------------
  layout(lines, timing, seq) {
    this.L = {}; let t = 0; this.blocks = [];
    for (const b of seq) {
      if (b.clip) {
        const d = b.to - b.from; this.blocks.push({ ...b, s: t, e: t + d }); this[b.clip] = { s: t, e: t + d, ...b }; t += d + (b.gap ?? 0.15);
      } else if (b.lines) {
        const [a, z] = b.lines;
        for (let i = a; i <= z; i++) {
          const tm = timing.find((x) => x.i === i); if (!tm) throw new Error(`timing yok: satır ${i}`);
          const next = timing.find((x) => x.i === i + 1);
          const natGap = next ? next.start - tm.end : 0.3;
          const d = tm.end - tm.start;
          const off = t - tm.start;
          const words = (tm.words || []).map((w) => ({ w: w.word.trim(), s: w.start + off, e: w.end + off }));
          this.L[i] = { i, s: t, e: t + d, text: lines[i - 1], words, src: tm.start, dur: d };
          t += d + Math.min(0.7, Math.max(0.18, natGap)) + (b.pause?.[i] ?? 0);
        }
      } else if (b.outro) {
        this.outro = { s: t, e: t + b.outro, src: b.src }; t += b.outro;
      } else if (b.hold) { t += b.hold; }
    }
    this.T = t;
  }

  // satır i içinde bir kelimenin ekran zamanı (gerçek kelime zamanı yoksa karakter oranıyla tahmin)
  at(i, word, which = 's') {
    const l = this.L[i]; const key = trLower(word).replace(/[^\wçğıöşüâî]/g, '');
    if (l.words.length) {
      const w = l.words.find((x) => trLower(x.w).replace(/[^\wçğıöşüâî]/g, '').startsWith(key));
      if (w) return which === 's' ? w.s : w.e;
    }
    const plain = cleanLine(l.text); const idx = trLower(plain).indexOf(trLower(word));
    if (idx < 0) throw new Error(`kelime yok: "${word}" satır ${i}`);
    const f = (idx + (which === 's' ? 0 : word.length)) / plain.length;
    return l.s + f * (l.e - l.s);
  }

  // ---- dünya nesneleri ---------------------------------------------------------------------------
  obj(id, o) { // o: {img, iw, ih, w, x, y, rot, html, h, cls, pad, glow}
    const w = o.w, h = o.h ?? (o.iw ? (w * o.ih) / o.iw : w);
    if (!o.iw) { o.iw = w; o.ih = h; } // html nesne: piksel = dünya birimi
    const k = w / o.iw;
    const ob = { id, ...o, h, k, marks: [] };
    this.objs.push(ob); return ob;
  }
  // görüntü pikselinden dünya noktası (nesnenin dönüşü dahil)
  wpt(id, px, py) {
    const o = this.objs.find((x) => x.id === id);
    const dx = (px - o.iw / 2) * o.k, dy = (py - o.ih / 2) * o.k, a = ((o.rot || 0) * Math.PI) / 180;
    return { x: o.x + dx * Math.cos(a) - dy * Math.sin(a), y: o.y + dx * Math.sin(a) + dy * Math.cos(a) };
  }
  // nesneyi ekran yüksekliğinin `fill` oranına sığdıran zoom
  fit(id, fill = 0.62, axis = 'h') {
    const o = this.objs.find((x) => x.id === id);
    // yükseklik oranı, ama genişlik ekranın %90'ını aşmasın (kart kenardan kesilmesin)
    return Math.min((this.H * fill) / o.h, (this.W * 0.9) / o.w);
  }

  // ---- kamera --------------------------------------------------------------------------------------
  camAt(t) { let c = this.camKeys[0]; for (const k of this.camKeys) if (k.t <= t) c = k; return c; }
  cam(t, dur, to, ease = 'power3.inOut') {
    const from = { ...this.camKeys[this.camKeys.length - 1] };
    const tgt = { x: to.x ?? from.x, y: to.y ?? from.y, z: to.z ?? from.z };
    const st = (c) => ({ x: r1(this.W / 2 - c.x * c.z), y: r1(this.H / 2 - c.y * c.z), scale: r3(c.z) });
    this.tw.push(`tl.fromTo('#world',${JSON.stringify(st(from))},{...${JSON.stringify(st(tgt))},duration:${r3(dur)},ease:'${ease}'},${r3(t)});`);
    this.camKeys.push({ t: t + dur, ...tgt });
    return this;
  }
  look(t, dur, id, { fill = 0.62, dx = 0, dy = 0, z, ease } = {}) {
    const o = this.objs.find((x) => x.id === id);
    return this.cam(t, dur, { x: o.x + dx, y: o.y + dy, z: z ?? this.fit(id, fill) }, ease);
  }
  toScreen(p, t) { const c = this.camAt(t); return { x: this.W / 2 + (p.x - c.x) * c.z, y: this.H / 2 + (p.y - c.y) * c.z, z: c.z }; }

  // ---- nesne olayları --------------------------------------------------------------------------------
  drop(id, t, { dur = 0.55, sfx = 'paper', vol = 0.35 } = {}) {
    this.tw.push(`tl.fromTo('#o-${id}',{opacity:0,scale:1.07,y:-26},{opacity:1,scale:1,y:0,duration:${dur},ease:'power2.out'},${r3(t)});`);
    if (sfx) this.sfx(sfx, t, vol);
    return this;
  }
  lift(id, t, { dur = 0.4 } = {}) { this.tw.push(`tl.fromTo('#o-${id}',{opacity:1},{opacity:0,duration:${dur},ease:'power1.in'},${r3(t)});`); return this; }
  dim(id, t, to = 0.35, dur = 0.4) { this.tw.push(`tl.to('#o-${id} .body',{opacity:${to},duration:${dur}},${r3(t)});`); return this; }
  // fosforlu kalem: görüntü pikseli dikdörtgenleri, soldan sağa çizilir
  mark(id, t, rects, { dur = 0.45, color, sfx = 'marker', vol = 0.4, stagger = 0.32 } = {}) {
    const o = this.objs.find((x) => x.id === id);
    rects.forEach((rc, j) => {
      const cls = `mk${++this.uid}`;
      o.marks.push({ cls, rc, color: color || this.brand.accent });
      const tt = t + j * stagger;
      this.tw.push(`tl.fromTo('.${cls}',{scaleX:0},{scaleX:1,duration:${dur},ease:'power2.inOut'},${r3(tt)});`);
      if (sfx && j === 0) this.sfx(sfx, tt, vol);
    });
    return this;
  }
  // nesne üstüne çember/kutu çizgisi (ince, mürekkep)
  ring(id, t, rc, { color = '#15171A', dur = 0.5, w = 5 } = {}) {
    const o = this.objs.find((x) => x.id === id); const cls = `rg${++this.uid}`;
    o.marks.push({ cls, rc, ring: true, color, w });
    this.tw.push(`tl.fromTo('.${cls}',{opacity:0,scale:1.25},{opacity:1,scale:1,duration:${dur},ease:'back.out(1.6)'},${r3(t)});`);
    return this;
  }
  stampOn(id, t, text, { color = '#E0322B', px, py, rot = -12, size = 120, sfx = 'stamp', vol = 0.6 } = {}) {
    const o = this.objs.find((x) => x.id === id); const cls = `st${++this.uid}`;
    o.marks.push({ cls, stamp: text, px: px ?? o.iw / 2, py: py ?? o.ih / 2, rot, color, size });
    this.tw.push(`tl.fromTo('.${cls}',{opacity:0,scale:1.9},{opacity:0.92,scale:1,duration:0.28,ease:'power4.in'},${r3(t)});`);
    if (sfx) this.sfx(sfx, t + 0.24, vol);
    return this;
  }

  // ---- büyüteç: ekranda, hedef noktanın üstüne iner; içi nesnenin büyütülmüş kopyası -----------------
  loupe(id, t, dur, { px, py, mag = 2.4, d = 600, sx, sy, sfx = 'tick' } = {}) {
    const P = this.wpt(id, px, py); const S = this.toScreen(P, t + 0.01);
    const cx = sx ?? S.x, cy = sy ?? S.y; const zz = S.z * mag; const u = ++this.uid;
    this.screen.push({ kind: 'loupe', win: [t, t + dur], u, id, d, cx, cy, inner: { x: r1(d / 2 - P.x * zz), y: r1(d / 2 - P.y * zz), s: r3(zz) } });
    this.tw.push(`tl.fromTo('#lp${u}',{opacity:0,scale:1.35},{opacity:1,scale:1,duration:0.4,ease:'power3.out'},${r3(t)});`);
    this.tw.push(`tl.fromTo('#lp${u}',{opacity:1,scale:1},{opacity:0,scale:1.3,duration:0.35,ease:'power2.in'},${r3(t + dur - 0.35)});`);
    if (sfx) this.sfx(sfx, t, 0.5);
    return this;
  }

  // ---- ekran katmanı ----------------------------------------------------------------------------------
  // okuma kartı: koyu plaka, üstte küçük etiket, ortada metin (serif), altta kaynak (mono)
  card(t, dur, { label, text, source, y = 330, x = 70, w = 940, size = 58, serif = true, hl = [], align = 'left', tone = 'dark', sfx = 'tick' }) {
    const u = ++this.uid;
    y = Math.max(y, SAFE_TOP);
    this.screen.push({ kind: 'card', win: [t, t + dur], u, t, label, text, source, x, y, w, size, serif, hl, align, tone });
    this.tw.push(`tl.fromTo('#cd${u}',{opacity:0,y:40},{opacity:1,y:0,duration:0.45,ease:'power3.out'},${r3(t)});`);
    this.tw.push(`tl.fromTo('#cd${u}',{opacity:1},{opacity:0,duration:0.3},${r3(t + dur - 0.3)});`);
    hl.forEach((h, j) => this.tw.push(`tl.fromTo('#cd${u} .h${j}',{backgroundSize:'0% 100%',color:'${tone === 'dark' ? '#F4F2EE' : '#15171A'}'},{backgroundSize:'100% 100%',color:'#15171A',duration:0.5,ease:'power2.inOut'},${r3(h.t ?? t + 0.5)});`));
    if (sfx) this.sfx(sfx, t, 0.35);
    return u;
  }
  // dev kelime (söz = ekran): ekranda büyük, kalem bandıyla
  big(t, dur, text, { y = 760, size = 150, color = '#15171A', band = true, font = 'Geist', weight = 900, sub, subSize = 40, x = 540, sfx = 'pop', vol = 0.35, rot = 0 } = {}) {
    const u = ++this.uid;
    size = Math.min(size, Math.floor(900 / (text.length * 0.68 + 0.3)));
    if (sub) subSize = Math.min(subSize, Math.floor(900 / (sub.length * 0.62)));
    y = Math.max(y, SAFE_TOP + size * 0.62 + 20);
    dur = Math.max(dur, 0.8 + 0.3 * (text + ' ' + (sub || '')).trim().split(/\s+/).length);
    this.screen.push({ kind: 'big', win: [t, t + dur], u, text, y, size, color, band, font, weight, sub, subSize, x, rot });
    this.tw.push(`tl.fromTo('#bg${u}',{opacity:0,scale:0.86,y:30},{opacity:1,scale:1,y:0,duration:0.32,ease:'back.out(1.7)'},${r3(t)});`);
    if (band) this.tw.push(`tl.fromTo('#bg${u} .band',{scaleX:0},{scaleX:1,duration:0.35,ease:'power2.out'},${r3(t + 0.12)});`);
    this.tw.push(`tl.fromTo('#bg${u}',{opacity:1},{opacity:0,duration:0.25},${r3(t + dur - 0.25)});`);
    if (sfx) this.sfx(sfx, t, vol);
    return u;
  }
  stamp(t, dur, text, { x = 540, y = 900, color = '#E0322B', rot = -10, size = 140, sfx = 'stamp' } = {}) {
    const u = ++this.uid;
    size = Math.min(size, Math.floor(860 / (text.length * 0.78 + 0.6)));
    y = Math.max(y, SAFE_TOP + size * 0.75);
    this.screen.push({ kind: 'stamp', win: [t, t + dur], u, text, x, y, color, rot, size });
    this.tw.push(`tl.fromTo('#sp${u}',{opacity:0,scale:2.0},{opacity:0.95,scale:1,duration:0.26,ease:'power4.in'},${r3(t)});`);
    this.tw.push(`tl.fromTo('#sp${u}',{opacity:0.95},{opacity:0,duration:0.3},${r3(t + dur - 0.3)});`);
    if (sfx) this.sfx(sfx, t + 0.22, 0.6);
    return u;
  }
  // zaman şeridi: [{y:'1924', t, label}] ekran genişliğinde, noktalar sırayla yanar
  ribbon(t, dur, items, { y = 1160 } = {}) {
    const u = ++this.uid;
    this.screen.push({ kind: 'ribbon', win: [t, t + dur], u, items, y });
    this.tw.push(`tl.fromTo('#rb${u}',{opacity:0},{opacity:1,duration:0.35},${r3(t)});`);
    this.tw.push(`tl.fromTo('#rb${u} .line',{scaleX:0},{scaleX:1,duration:0.6,ease:'power2.inOut'},${r3(t)});`);
    items.forEach((it, j) => {
      this.tw.push(`tl.fromTo('#rb${u} .n${j}',{opacity:0.0,y:16},{opacity:1,y:0,duration:0.3,ease:'power2.out'},${r3(it.t)});`);
      if (it.hot) this.tw.push(`tl.fromTo('#rb${u} .n${j} .dot',{scale:1},{scale:1.6,duration:0.25,yoyo:true,repeat:1},${r3(it.t + 0.1)});`);
      this.sfx('tick', it.t, 0.3);
    });
    this.tw.push(`tl.fromTo('#rb${u}',{opacity:1},{opacity:0,duration:0.3},${r3(t + dur - 0.3)});`);
    return this;
  }
  // küçük künye etiketi (kaynak ekranda küçük, görsel önde): sol alt, altyazının üstü
  tag(t, dur, text, { y = 1268, x = 60 } = {}) {
    dur = Math.max(dur, 0.9 + 0.22 * String(text).split(/\s+/).length); // okuma tabanı (craft line_unread)
    const u = ++this.uid;
    this.screen.push({ kind: 'tag', win: [t, t + dur], u, text, x, y });
    this.tw.push(`tl.fromTo('#tg${u}',{opacity:0,x:-12},{opacity:1,x:0,duration:0.35,ease:'power2.out'},${r3(t)});`);
    this.tw.push(`tl.fromTo('#tg${u}',{opacity:1},{opacity:0,duration:0.3},${r3(t + dur - 0.3)});`);
    return this;
  }
  header(t, text, right = '') { this.screen.push({ kind: 'hdr', u: ++this.uid, t, text, right }); return this; }
  sfx(name, t, vol = 0.4) { this.sfxs.push({ name, t: r3(Math.max(0, t)), vol }); return this; }
  // kaynak video klibi: ekranda (tam kare veya kart)
  clipVideo(c, { scale = 1, y = 0, label, stampText } = {}) { this.media.push({ kind: 'clip', ...c, scale, y }); return this; }
  overlayVideo(src, t, d, opts = {}) { this.media.push({ kind: 'ov', src, s: t, d, ...opts }); return this; }
  hideCaptions(t0, t1) { (this.capHide ||= []).push([t0, t1]); return this; }
  tween(code) { this.tw.push(code); return this; }

  // ---- altyazı: satırı 2–4 kelimelik parçalara böl, gerçek kelime zamanı varsa onu kullan --------------
  buildCaptions() {
    const out = [];
    for (const l of Object.values(this.L)) {
      const plain = cleanLine(l.text);
      const toks = plain.split(/\s+/).filter(Boolean);
      const groups = []; let cur = [];
      toks.forEach((w, j) => {
        cur.push(w);
        const len = cur.join(' ').length;
        const punct = /[.,;:!?…]$/.test(w);
        const need = 0.5 + 0.3 * cur.length, have = (len / plain.length) * (l.e - l.s);
        if ((have >= need && cur.length >= 3) || len >= 36 || j === toks.length - 1) { groups.push(cur); cur = []; }
      });
      // okunur bölme: parça bağlaçla bitmez ("…ama", "… gibi"), son parça tek kelime kalmaz ("muyuz?")
      const WEAK = new Set(['ama', 've', 'bir', 'gibi', 'ile', 'da', 'de', 'ki', 'hem', 'ya', 'çünkü', 'bu', 'o', 'onu', 'ona', 'en']);
      for (let g = 0; g < groups.length - 1; g++) {
        const last = groups[g][groups[g].length - 1];
        if (groups[g].length > 1 && !/[.,;:!?…]$/.test(last) && WEAK.has(trLower(last).replace(/[^a-zçğıöşüâî]/g, ''))) groups[g + 1].unshift(groups[g].pop());
      }
      if (groups.length > 1 && groups[groups.length - 1].length === 1 && (groups[groups.length - 2].join(' ') + ' ' + groups[groups.length - 1][0]).length <= 50) {
        groups[groups.length - 2].push(groups.pop()[0]);
      }
      // zaman: kelime sayısına göre (ya da gerçek kelimeler)
      let wi = 0; const total = plain.length;
      let acc = 0;
      groups.forEach((g) => {
        let s, e;
        // gerçek kelime zamanı: metindeki karakter konumu → Whisper kelimesindeki aynı orandaki konum (QA:
        // sıra numarasıyla eşleme, Whisper'ın böldüğü/birleştirdiği kelimede ("Her Türk, ün") sonraki her parçayı kaydırıyordu)
        if (l.words.length) {
          const W = l.words, cum = []; let c0 = 0; for (const w of W) { cum.push(c0); c0 += w.w.length + 1; }
          const p4 = (x) => trLower(x).replace(/[^a-zçğıöşüâîû0-9]/g, '').replace(/[âî]/g, (m) => ({ 'â': 'a', 'î': 'i' })[m]).slice(0, 4);
          // oran → kelime indisi, sonra ±3 kelimede aynı kökü (ilk 4 harf) ara: parça gerçek kelimesine kenetlenir
          const idx = (ratio, tok) => {
            const target = ratio * c0; let k = 0; while (k < W.length - 1 && cum[k + 1] <= target) k++;
            const want = p4(tok); let best = k;
            for (let d = 1; d <= 3 && want; d++) for (const q of [k - d, k + d]) if (q >= 0 && q < W.length && p4(W[q].w) === want && p4(W[best].w) !== want) best = q;
            return best;
          };
          const a = acc / total, chars = g.join(' ').length + 1; acc += chars; const b = Math.min(1, acc / total);
          const k0 = idx(a + 0.001, g[0]), k1 = Math.max(k0, idx(Math.max(a + 0.001, b - 0.002), g[g.length - 1]));
          s = W[k0].s; e = W[k1].e;
        } else {
          const a = acc / total, chars = g.join(' ').length + 1; acc += chars; const b = Math.min(1, acc / total);
          s = l.s + a * (l.e - l.s); e = l.s + b * (l.e - l.s);
        }
        wi += g.length;
        out.push({ s, e, text: g.map((w) => this.capWord(w)).join(' ') });
      });
    }
    // sıra: bitiş ≤ sonrakinin başı; ident penceresi boş
    out.sort((a, b) => a.s - b.s);
    for (let j = 0; j < out.length - 1; j++) { const n = out[j + 1]; out[j].e = n.s - out[j].e < 0.35 ? n.s : Math.min(Math.max(out[j].e, out[j].s + 0.9), n.s); }
    for (const [a, b] of this.capHide || []) for (const c of out) { if (c.s < b && c.e > a) { if (c.s >= a) c.s = Math.min(b, c.e); else c.e = a; } }
    this.caps = out.filter((c) => c.e - c.s > 0.12);
  }
  capWord(w) {
    const letters = w.replace(/[^A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû]/g, '');
    if (letters.length > 1 && letters === trUpper(letters)) {
      let lw = trLower(w);
      if (this.proper.some((p) => lw.replace(/^[^a-zçğıöşüâî]+/, '').startsWith(p))) lw = lw.replace(/[a-zçğıöşüâî]/, (ch) => trUpper(ch));
      return lw;
    }
    return w;
  }

  // ---- HTML çıktısı --------------------------------------------------------------------------------
  html({ title = 'editmark', fonts = [], css = '' }) { // css: bölüme özel tema (film.mjs > export const css), taban stilin ardından
    this.buildCaptions();
    const B = this.brand; const W = this.W, H = this.H;
    const ff = fonts.map(([fam, file, wt = 400, st = 'normal']) => `@font-face{font-family:'${fam}';src:url('assets/fonts/${file}');font-weight:${wt};font-style:${st};}`).join('\n');
    const objHtml = (o, inLens = false) => {
      const body = o.img ? `<img class="body" src="${o.img}" style="width:100%;height:100%;display:block">` : `<div class="body" style="width:100%;height:100%">${o.html}</div>`;
      const marks = o.marks.map((m) => {
        if (m.stamp) return `<div class="${m.cls} stmp" style="left:${r1((m.px / o.iw) * 100)}%;top:${r1((m.py / o.ih) * 100)}%;color:${m.color};font-size:${m.size}px;translate:-50% -50%;rotate:${m.rot}deg">${esc(m.stamp)}</div>`;
        const [x0, y0, x1, y1] = m.rc; const L = (x0 / o.iw) * 100, T = (y0 / o.ih) * 100, Wd = ((x1 - x0) / o.iw) * 100, Hd = ((y1 - y0) / o.ih) * 100;
        if (m.ring) return `<div class="${m.cls} ring" style="left:${r3(L)}%;top:${r3(T)}%;width:${r3(Wd)}%;height:${r3(Hd)}%;border:${m.w}px solid ${m.color}"></div>`;
        return `<div class="${m.cls} mk" style="left:${r3(L)}%;top:${r3(T)}%;width:${r3(Wd)}%;height:${r3(Hd)}%;background:${m.color}"></div>`;
      }).join('');
      return `<div ${inLens ? '' : `id="o-${o.id}"`} class="obj${o.cls ? ' ' + o.cls : ''}" style="left:${r1(o.x - o.w / 2)}px;top:${r1(o.y - o.h / 2)}px;width:${r1(o.w)}px;height:${r1(o.h)}px;rotate:${o.rot || 0}deg;${inLens ? '' : 'opacity:0;'}">${body}${marks}</div>`;
    };
    const objs = this.objs.map((o) => objHtml(o)).join('\n');
    const scrItem = (s) => {
      if (s.kind === 'loupe') {
        const o = this.objs.find((x) => x.id === s.id);
        return `<div id="lp${s.u}" class="loupe" style="left:${r1(s.cx - s.d / 2)}px;top:${r1(s.cy - s.d / 2)}px;width:${s.d}px;height:${s.d}px"><div class="lens"><div class="lw" style="translate:${s.inner.x}px ${s.inner.y}px;scale:${s.inner.s}">${objHtml(o, true)}</div></div></div>`;
      }
      if (s.kind === 'card') {
        let txt = esc(s.text);
        s.hl.forEach((h, j) => { txt = txt.replace(esc(h.w), `<span class="hl h${j}">${esc(h.w)}</span>`); });
        return `<div id="cd${s.u}" class="card ${s.tone}" style="left:${s.x}px;top:${s.y}px;width:${s.w}px;opacity:0;text-align:${s.align}">${s.label ? `<div class="lbl">${esc(s.label)}</div>` : ''}<div class="txt ${s.serif ? 'serif' : 'sans'}" style="font-size:${s.size}px">${txt}</div>${s.source ? `<div class="src">${esc(s.source)}</div>` : ''}</div>`;
      }
      if (s.kind === 'big') return `<div id="bg${s.u}" class="big" style="left:${s.x}px;top:${s.y}px;opacity:0"><div class="bw" style="rotate:${s.rot}deg"><span class="bt" style="font-family:'${s.font}';font-weight:${s.weight};font-size:${s.size}px;color:${s.color}">${s.band ? `<i class="band"></i>` : ''}<b>${esc(s.text)}</b></span>${s.sub ? `<div class="bsub" style="font-size:${s.subSize}px">${esc(s.sub)}</div>` : ''}</div></div>`;
      if (s.kind === 'tag') return `<div id="tg${s.u}" class="tag" style="left:${s.x}px;top:${s.y}px;opacity:0">${esc(s.text)}</div>`;
      if (s.kind === 'stamp') return `<div id="sp${s.u}" class="stamp" style="left:${s.x}px;top:${s.y}px;color:${s.color};font-size:${s.size}px;opacity:0"><span style="rotate:${s.rot}deg">${esc(s.text)}</span></div>`;
      if (s.kind === 'ribbon') return `<div id="rb${s.u}" class="ribbon" style="top:${s.y}px;opacity:0"><div class="line"></div>${s.items.map((it, j) => `<div class="node n${j}${it.hot ? ' hot' : ''}" style="left:${it.pos}%"><div class="dot"></div><div class="yr">${esc(it.y)}</div><div class="lb">${esc(it.label)}</div></div>`).join('')}</div>`;
      return '';
    };
    const scr = this.screen.filter((s) => s.kind !== 'hdr').map((s) => win(20, s.win[0], s.win[1], scrItem(s))).join('\n');
    // başlık plakası: zaman sırasıyla metin değişir (her biri kendi penceresinde)
    const hdrs = this.screen.filter((s) => s.kind === 'hdr');
    const hdrHtml = hdrs.map((h, j) => {
      const end = hdrs[j + 1]?.t ?? (this.outro?.s ?? this.T);
      this.tw.push(`tl.fromTo('#hd${h.u}',{opacity:0},{opacity:1,duration:0.3},${r3(h.t)});`);
      return win(21, h.t, end, `<div id="hd${h.u}" class="hdr" style="opacity:0"><span>${esc(h.text)}</span><span class="r">${esc(h.right)}</span></div>`);
    }).join('\n');
    const caps = this.caps.map((c, j) => {
      const fs = c.text.length <= 30 ? 60 : 56;
      return win(22, c.s, c.e, `<div id="cp${j}" class="cap"><span style="font-size:${fs}px">${esc(c.text)}</span></div>`);
    }).join('\n');
    // medya: kaynak klipler, overlay, VO satırları, SFX
    let z = 50; const med = [];
    for (const m of this.media) {
      if (m.kind === 'clip') med.push(`<video id="${m.clip}" class="clip srcclip" src="${m.src}" data-start="${r3(m.s)}" data-duration="${r3(m.e - m.s)}" data-media-start="${r3(m.from)}" data-track-index="2" playsinline data-has-audio="true" data-volume="${m.vol ?? 1}" style="z-index:${z++};${m.scale !== 1 ? `scale:${m.scale};translate:0 ${m.y}px;border-radius:28px;box-shadow:0 40px 90px rgba(0,0,0,.45);` : ''}"></video>`);
      if (m.kind === 'ov') med.push(`<video id="ov${++this.uid}" class="clip" src="${m.src}" data-start="${r3(m.s)}" data-duration="${r3(m.d)}" data-track-index="3" muted playsinline style="z-index:${m.z ?? 90}"></video>`);
    }
    if (this.outro) med.push(`<video id="outro" class="clip" src="${this.outro.src}" data-start="${r3(this.outro.s)}" data-duration="${r3(this.outro.e - this.outro.s)}" data-track-index="4" muted playsinline style="z-index:95"></video>`);
    // satır sesi: build.mjs sessizlik noktalarından a0/a1 (kaynak saniye) verir → satırlar üst üste binmez.
    // (QA: boşluksuz satır geçişinde ±pay hece tekrarı yapıyordu — "gelecek-cek", "taşıyor-yor")
    const vo = Object.values(this.L).map((l) => {
      const a0 = l.a0 ?? Math.max(0, l.src - 0.04), a1 = l.a1 ?? l.src + l.dur + 0.08;
      return `<audio id="vo${l.i}" class="clip" src="${this.audio}" data-start="${r3(l.s - (l.src - a0))}" data-duration="${r3(a1 - a0)}" data-media-start="${r3(a0)}" data-track-index="5" data-volume="1"></audio>`;
    }).join('\n');
    // SFX: dosya süresi kadar, üst üste binenler ayrı izde (aynı izde çakışma = katmanlı çalma uyarısı)
    const tracks = [];
    const sfx = [...this.sfxs].sort((a, b) => a.t - b.t).map((s, j) => {
      const d = (this.sfxDur?.[s.name] ?? 1) + 0.02;
      let k = tracks.findIndex((e) => e <= s.t); if (k < 0) { tracks.push(0); k = tracks.length - 1; }
      tracks[k] = s.t + d;
      return `<audio id="sx${j}" class="clip" src="assets/sfx/${s.name}.wav" data-start="${s.t}" data-duration="${r3(d)}" data-track-index="${30 + k}" data-volume="${s.vol}"></audio>`;
    }).join('\n');

    return `<!doctype html>
<html lang="tr">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=${W}, height=${H}">
<title>${esc(title)}</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
${ff}
:root{--ink:#15171A;--table:#F3F5F7;--accent:${B.accent};--warn:#E0322B;--plate:rgba(14,15,17,.86);--muted:${B.muted}}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#0B0B0F}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:'Geist',sans-serif;background:#0B0B0F}
#stage{position:absolute;inset:0;overflow:hidden;transform-origin:50% 45%}
#world{position:absolute;left:0;top:0;width:10px;height:10px;transform-origin:0 0}
#table{position:absolute;left:-3000px;top:-3000px;width:9000px;height:16000px;background-color:var(--table);
 background-image:radial-gradient(rgba(255,255,255,.9) 0,rgba(255,255,255,0) 60%),url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='7'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .05 0'/></filter><rect width='240' height='240' filter='url(%23n)'/></svg>");
 background-size:2400px 2400px,240px 240px}
.obj{position:absolute;transform-origin:50% 50%;box-shadow:0 18px 40px rgba(20,24,30,.16),0 2px 6px rgba(20,24,30,.12)}
.obj.paper .body{filter:none}
.obj.html{background:#FBFAF6}
.mk{position:absolute;transform-origin:0 50%;mix-blend-mode:multiply;opacity:.85;border-radius:3px}
.ring{position:absolute;border-radius:14px}
.stmp{position:absolute;font-family:'Geist';font-weight:900;letter-spacing:.04em;border:.09em solid currentColor;padding:.02em .22em;border-radius:.1em;white-space:nowrap;mix-blend-mode:multiply;opacity:0}
#ui{position:absolute;inset:0;z-index:60;pointer-events:none}
.win{position:absolute;inset:0}
#vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,rgba(10,12,16,.28) 100%);z-index:30}
.loupe{position:absolute;z-index:40;border-radius:50%;opacity:0}
.loupe .lens{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:var(--table);box-shadow:0 0 0 14px #111,0 0 0 17px #3a3d42,0 30px 70px rgba(0,0,0,.45),inset 0 0 40px rgba(0,0,0,.25)}
.loupe .lw{position:absolute;left:0;top:0;width:10px;height:10px;transform-origin:0 0}
.loupe .lw .obj{box-shadow:none}
.loupe .lw .mk,.loupe .lw .ring,.loupe .lw .stmp{}
.card{position:absolute;z-index:45;padding:34px 40px 32px;border-radius:22px}
.card.dark{background:var(--plate);color:#F4F2EE;box-shadow:0 30px 60px rgba(0,0,0,.35);border-left:8px solid var(--accent)}
.card.light{background:#FBFAF6;color:var(--ink);box-shadow:0 26px 50px rgba(20,24,30,.22);border-left:8px solid var(--ink)}
.card .lbl{font-family:'Geist Mono';font-weight:500;font-size:28px;letter-spacing:.06em;color:var(--accent);margin-bottom:16px;text-transform:uppercase}
.card.light .lbl{color:#5b5f66}
.card .txt.serif{font-family:'Instrument Serif';line-height:1.12}
.card .txt.sans{font-family:'Geist';font-weight:700;line-height:1.15}
.card .src{font-family:'Geist Mono';font-size:28px;color:#a7a9b0;margin-top:20px;line-height:1.35}
.card.light .src{color:#666a71}
.hl{background-image:linear-gradient(var(--accent),var(--accent));background-repeat:no-repeat;background-size:0% 100%;color:var(--ink);padding:0 .12em;border-radius:4px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.big{position:absolute;z-index:44;width:0;height:0}
.big .bw{position:absolute;left:0;top:0;transform:translate(-50%,-50%);text-align:center;white-space:nowrap}
.big .bt{position:relative;display:inline-block;line-height:1;letter-spacing:-.02em;padding:0 .14em}
.big .bt b{position:relative;font-weight:inherit}
.big .band{position:absolute;left:0;right:0;top:18%;bottom:8%;background:var(--accent);transform-origin:0 50%;border-radius:6px}
.big .bsub{font-family:'Geist Mono';font-weight:500;color:var(--ink);margin:18px auto 0;letter-spacing:.04em;background:rgba(243,245,247,.92);display:table;padding:6px 14px;border-radius:8px}
.stamp{position:absolute;z-index:46;width:0;height:0}
.stamp span{position:absolute;left:0;top:0;transform:translate(-50%,-50%);display:block;font-family:'Geist';font-weight:900;letter-spacing:.05em;border:.08em solid currentColor;padding:.04em .26em;border-radius:.12em;white-space:nowrap;background:rgba(243,245,247,.55)}
.ribbon{position:absolute;z-index:44;left:90px;width:900px;height:200px}
.ribbon .line{position:absolute;left:0;right:0;top:60px;height:6px;background:var(--ink);transform-origin:0 50%;border-radius:3px}
.ribbon .node{position:absolute;top:0;width:0;opacity:0}
.ribbon .dot{position:absolute;left:-17px;top:46px;width:34px;height:34px;border-radius:50%;background:#F3F5F7;border:6px solid var(--ink)}
.ribbon .hot .dot{background:var(--accent)}
.ribbon .yr{position:absolute;left:-110px;width:220px;top:-6px;text-align:center;font-family:'Geist';font-weight:900;font-size:46px;color:var(--ink)}
.ribbon .lb{position:absolute;left:-120px;width:240px;top:98px;text-align:center;font-family:'Geist Mono';font-weight:500;font-size:28px;color:#33363b;line-height:1.2}
.hdr{position:absolute;z-index:47;left:60px;right:60px;top:232px;display:flex;justify-content:space-between;gap:16px;font-family:'Geist Mono';font-weight:500;font-size:28px;letter-spacing:.04em;color:var(--ink)}
.hdr span{background:rgba(243,245,247,.9);padding:8px 14px;border-radius:8px}
.hdr .r{background:var(--ink);color:var(--accent)}
.cap{position:absolute;z-index:48;left:60px;right:60px;top:1350px;height:160px;display:flex;align-items:center;justify-content:center}
.cap span{font-family:'Geist';font-weight:600;color:#F4F2EE;background:var(--plate);padding:12px 26px 14px;border-radius:14px;border-bottom:5px solid var(--accent);max-width:920px;text-align:center;line-height:1.12;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.srcclip{object-fit:cover}
.tag{position:absolute;z-index:47;max-width:900px;font-family:'Geist Mono';font-weight:500;font-size:28px;letter-spacing:.03em;color:#EDE6D8;background:rgba(20,18,15,.72);padding:6px 12px;border-radius:6px;border-left:4px solid var(--accent)}
${css}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${r3(this.T)}" data-width="${W}" data-height="${H}" data-fps="${this.fps}">
<div id="stage" data-layout-ignore><div id="world"><div id="table"></div>
${objs}
</div></div>
<div id="vig"></div>
<div id="ui">
${hdrHtml}
${scr}
${caps}
</div>
${med.join('\n')}
${vo}
${sfx}
${this.bed ? `<audio id="music" class="clip" src="${this.bed}" data-start="0" data-duration="${r3(this.T)}" data-track-index="7" data-volume="1"></audio>` : ''}
</div>
<script>
const tl = gsap.timeline({ paused: true });
gsap.set('#world',{x:${r1(this.W / 2 - this.camKeys[0].x * this.camKeys[0].z)},y:${r1(this.H / 2 - this.camKeys[0].y * this.camKeys[0].z)},scale:${this.camKeys[0].z}});
${baseline(this.tw).join('\n')}
tl.set({}, {}, ${r3(this.T)});
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>`;
  }
}

function baseline(tw) {
  // aynı hedefe birden çok fromTo: en erkenden sonrakiler immediateRender:false (geri sarmada dinlenme hali bozulmasın)
  const first = {};
  const P = tw.map((c) => { const m = c.match(/^tl\.fromTo\('([^']+)',/); const t = +(c.match(/,([\d.]+)\);$/) || [])[1]; if (m && (!(m[1] in first) || t < first[m[1]])) first[m[1]] = t; return { c, sel: m?.[1], t }; });
  const used = {};
  return P.map(({ c, sel, t }) => {
    if (!sel) return c;
    if (t === first[sel] && !used[sel]) { used[sel] = 1; return c; }
    const i = c.indexOf('},{'); return c.slice(0, i + 3) + 'immediateRender:false,' + c.slice(i + 3);
  });
}

export function cleanLine(t) { return t.replace(/\[[^\]]*\]\s*/g, '').replace(/\s*\|.*$/, '').trim(); }
