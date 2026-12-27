# Söz–ekran senkron denetimi: VO'daki özel ad/sayı/terim söylendiği an ekranda yeni bir öğe beliriyor mu,
# ve ekranda yeni öğe girmeden geçen boşluklar (kamera hariç) ne kadar? Kullanım: python -I cache/sync_audit.py
import json, os, re, sys

EP = os.path.abspath(sys.argv[1])
B = json.load(open(os.path.join(EP, 'beats.json'), encoding='utf8'))
T = json.load(open(os.path.join(EP, 'media', 'vo.timeline.json'), encoding='utf8'))
lines = T if isinstance(T, list) else T.get('lines', T)
words = [w for L in lines for w in L.get('words', [])]
if not words:
    W = json.load(open(os.path.join(EP, 'subs', 'vo.words.json'), encoding='utf8'))
    words = W if isinstance(W, list) else W.get('words', [])
norm = lambda s: re.sub(r"[^\wçğıöşüâîû']", '', s.lower())
wt = [(norm(w.get('word', w.get('text', ''))), w['start'], w['end']) for w in words]

events = []   # (zaman, açıklama)
for b in B['beats']:
    L = lambda n: lines[min(max(n - 1, 0), len(lines) - 1)]   # beats.json satır no 1 tabanlı
    t0 = L(b['from'])['start'] if 'from' in b else 0
    u = b.get('until')   # bitiş hariç; 'end' = son satır
    t1 = L(u)['start'] if isinstance(u, int) else lines[-1]['end']
    events.append((t0, f"beat {b['type']}"))
    for key, v in b.items():
        if not isinstance(v, list):
            continue
        for el in v:
            if not isinstance(el, dict) or 'at' not in el:
                continue
            at = el['at']
            if isinstance(at, list):   # ["kelime", ofset] biçimi
                at = next((x for x in at if isinstance(x, str)), at[0])
            if isinstance(at, (int, float)):
                t = t0 + at
            else:
                cand = [s for w, s, e in wt if t0 - 0.05 <= s <= t1 + 0.05 and w.startswith(norm(at))]
                t = cand[0] if cand else None
            if t is not None:
                events.append((t, f"{key}:{el.get('text') or el.get('label') or el.get('point') or el.get('file', '')}"))
events.sort()

print('== Yeni öğe girmeden geçen boşluklar (> 3 sn) ==')
for (a, _), (b2, nxt) in zip(events, events[1:]):
    if b2 - a > 3:
        print(f'{a:6.1f}–{b2:6.1f}  {b2 - a:4.1f} sn  (sonra: {nxt})')

print('\n== Söylendiği an (−0.3/+1.0 sn) ekranda karşılığı olmayan özel ad / sayı ==')
STOP = {'bu', 'bir', 've', 'ama', 'yani', 'neden', 'adı', 'kemal'}
prev_end = ''
for i, w in enumerate(words):
    raw = w.get('word', w.get('text', '')).strip()
    s = w['start']
    sent_start = i == 0 or re.search(r'[.?!;:]$', words[i - 1].get('word', w.get('text', '')).strip())
    key = (raw[:1].isupper() and not sent_start) or re.search(r'\d', raw)
    if key and norm(raw) not in STOP and not any(s - 0.3 <= t <= s + 1.0 for t, _ in events):
        print(f'{s:6.1f}  {raw}')

