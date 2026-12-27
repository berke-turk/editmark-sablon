"""Kullanıcının kendi okuduğu VO'yu metin satırlarına eşler → paper_explainer'ın beklediği vo.timeline.json.

Cümle sayısıyla eşleme kırılgan: aynı metni okuyan iki take farklı bölünür (bir cümle iki parça
olabilir). Bu araç her satırı SON kelimesinden tanır: Whisper kelimeleri sırayla yürünür, satır i bir önceki
satırdan sonra satır i'nin son kelimesi (harf-normal) görülünce biter. Sayılar yazıyla/rakamla farklı olabilir → son kelime
sayı olmayan bir kelime olmalı (değilse satıra "| bitiş-kelimesi" yaz).

  python vo_lines.py <satırlar.txt> <whisper.words.json> <out.timeline.json>
satırlar.txt: her satır bir beat cümlesi (ElevenLabs etiketleri [..] yok sayılır). İsteğe bağlı: "metin | bitiş" .
"""
import json
import re
import sys
from pathlib import Path


def norm(t):
    # Türkçe büyük harf: Python "I".lower() = "i" (ı değil) → "YOLLADI" Whisper'ın "yolladı"sıyla eşleşmiyordu
    t = t.replace("I", "ı").replace("İ", "i").lower().replace("’", "'")
    t = re.sub(r"\[[^\]]*\]", "", t)
    return re.sub(r"[^\wçğıöşüâî']", "", t).strip("'")


def main():
    """Tüm metin ↔ Whisper kelimeleri sıra hizalaması (difflib). Eski yöntem satır sonunu 'endswith' ile arıyordu:
    kısa kelime uzun kelimenin sonuna denk gelince satır erken kesiliyor, sonrakiler kayıyordu. Artık her metin
    kelimesi kök (ilk 5 harf) ile Whisper kelimesine eşlenir, eşleşmeyenler komşulardan aradeğerlenir; satır sonu = satırın
    son kelimesinin eşlendiği Whisper kelimesi. "| bitiş" ipucu hâlâ geçerli (satırın son kelimesi yerine o kelime aranır)."""
    import difflib
    lines_p, words_p, out_p = sys.argv[1:4]
    lines = [l.strip() for l in Path(lines_p).read_text(encoding="utf-8").splitlines() if l.strip()]
    words = json.loads(Path(words_p).read_text(encoding="utf-8"))
    num = {"0": "sıfır", "1": "bir", "2": "iki", "3": "üç", "4": "dört", "5": "beş", "6": "altı", "7": "yedi", "8": "sekiz", "9": "dokuz", "10": "on"}
    def key(t):
        t = norm(t).replace("'", "")
        m = re.match(r"^(\d+)", t)
        if m and m.group(1) in num: t = num[m.group(1)] + t[len(m.group(1)):]
        return t[:5]
    toks, owner, texts, hint = [], [], [], {}
    for i, raw in enumerate(lines):
        text, _, end = raw.partition("|")
        text = re.sub(r"\[[^\]]*\]\s*", "", text).strip()
        texts.append(text)
        for w in text.split():
            if norm(w): toks.append(key(w)); owner.append(i)
        if end.strip(): hint[i] = key(end)
    wk = [key(w["word"]) for w in words]
    sm = difflib.SequenceMatcher(None, toks, wk, autojunk=False)
    mp = [None] * len(toks)
    for a, b, n in sm.get_matching_blocks():
        for d in range(n): mp[a + d] = b + d
    # eşleşmeyenler: komşu eşleşmelerden doğrusal aradeğer
    known = [(ti, wi) for ti, wi in enumerate(mp) if wi is not None]
    for ti in range(len(mp)):
        if mp[ti] is None:
            lo = max([k for k in known if k[0] < ti], default=(-1, -1), key=lambda k: k[0])
            hi = min([k for k in known if k[0] > ti], default=(len(toks), len(words)), key=lambda k: k[0])
            mp[ti] = int(round(lo[1] + (hi[1] - lo[1]) * (ti - lo[0]) / (hi[0] - lo[0])))
    tl, k = [], 0
    for i in range(len(lines)):
        idx = [ti for ti, o in enumerate(owner) if o == i]
        j = max(mp[idx[-1]], k) if i < len(lines) - 1 else len(words) - 1
        if i in hint:  # ipucu: tahmini sonun çevresinde ipucu kelimesini ara
            c = [x for x in range(max(k, j - 4), min(len(words), j + 5)) if wk[x] == hint[i]]
            if c: j = min(c, key=lambda x: abs(x - j))
        j = min(max(j, k), len(words) - 1)
        ws = words[k:j + 1]
        tl.append({"i": i + 1, "text": texts[i], "start": round(ws[0]["start"], 3), "end": round(ws[-1]["end"], 3),
                   "words": [{"word": w["word"].strip(), "start": round(w["start"], 3), "end": round(w["end"], 3)} for w in ws]})
        print(f"{i + 1:>2} {tl[-1]['start']:6.2f}–{tl[-1]['end']:6.2f}  {' '.join(w['word'].strip() for w in ws)[:70]}")
        k = j + 1
    if k < len(words):
        print(f"UYARI: {len(words) - k} kelime satırlara girmedi: {' '.join(w['word'] for w in words[k:])[:80]}")
    Path(out_p).write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding="utf-8")
    print("OK", out_p)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
