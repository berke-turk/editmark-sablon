// Kodla video örneği — "Arşiv Işık Masası" motoru (scripts/hf/lighttable.mjs), konu: bal. Görsel dosya gerekmez.
// Satır numaraları = vo_lines.txt. Zamanlar F.L[i].s / .e (satır) ve F.at(i, 'kelime') ile; ses değişince build yeniden hizalar.
// API ve kurallar: .claude/skills/em-code-video/references/lighttable.md
export const title = 'Bal neden bozulmaz?';
export const proper = [];   // altyazıda baş harfi büyük kalacak özel adlar (küçük harfle yaz)
export const fonts = [
  ['Geist', 'Geist-Medium.otf', 500], ['Geist', 'Geist-SemiBold.otf', 600], ['Geist', 'Geist-Bold.otf', 700], ['Geist', 'Geist-Black.otf', 900],
  ['Geist Mono', 'GeistMono-Regular.otf', 400], ['Geist Mono', 'GeistMono-Medium.otf', 500],
  ['Instrument Serif', 'InstrumentSerif-Regular.ttf', 400],
];
// Sıra: VO satırları → kısa bekleme. Outro'n varsa sona ekle: { outro: 3, src: 'assets/media/outro.mov' }
export const seq = [{ lines: [1, 5] }, { hold: 1.2 }];

const paper = (kicker, body) => `<div style="width:100%;height:100%;padding:54px;background:#FBFAF6;color:#15171A">
  <div style="font-family:'Geist Mono';font-weight:500;font-size:28px;letter-spacing:.06em;color:#5b5f66">${kicker}</div>
  <div style="font-family:'Instrument Serif';font-size:92px;line-height:1.08;margin-top:26px">${body}</div></div>`;

export default function film(F) {
  const L = F.L;
  // ---- masa: üç kağıt ----
  F.obj('soru', { html: paper('SORU', 'Bal neden<br>bozulmaz?'), w: 820, h: 420, x: 640, y: 900, rot: -2, cls: 'html' });
  F.obj('su', { html: paper('NEDEN 1 · SU', 'Balın yaklaşık<br>%18’i sudur'), w: 860, h: 420, x: 1500, y: 1900, rot: 1.5, cls: 'html' });
  F.obj('asit', { html: paper('NEDEN 2 · ASİT + KAPAK', 'Asitli ortam,<br>kapalı kavanoz'), w: 860, h: 420, x: 640, y: 2900, rot: -1, cls: 'html' });

  // ---- 1: kanca ----
  F.look(0, 0.01, 'soru', { fill: 0.26 });
  F.drop('soru', 0.05);
  F.look(0.6, Math.max(0.8, L[1].e - 0.6), 'soru', { fill: 0.29 });

  // ---- 2–3: su ----
  F.look(L[2].s - 0.35, 0.9, 'su', { fill: 0.27 });
  F.drop('su', L[2].s);
  F.mark('su', F.at(2, 'sekiz'), [[54, 208, 222, 300]]);
  F.stampOn('su', F.at(3, 'çoğalamaz'), 'BAKTERİ YOK', { px: 600, py: 350, size: 62 });
  F.look(L[3].s, 1.4, 'su', { fill: 0.3 });

  // ---- 4: asit + kapak ----
  F.look(L[4].s - 0.35, 0.9, 'asit', { fill: 0.27 });
  F.drop('asit', L[4].s);
  F.mark('asit', F.at(4, 'asitlidir'), [[54, 108, 236, 200]]);
  F.mark('asit', F.at(4, 'kapalı'), [[54, 208, 248, 300]]);

  // ---- 5: kancaya dönüş ----
  F.look(L[5].s - 0.3, 1.1, 'soru', { fill: 0.3 });
  F.stampOn('soru', F.at(5, 'yıllarca'), 'YILLARCA', { px: 560, py: 330, size: 84 });
  F.look(L[5].e, 1.1, 'soru', { fill: 0.27 });
}
