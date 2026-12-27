"""Font dosyalarının PostScript (nameID 6) ve aile (nameID 1/16) adlarını listeler — bağımlılıksız.

Kullanım: python scripts/tools/font_names.py assets/fonts
"""
import struct
import sys
from pathlib import Path


def names(path):
    data = path.read_bytes()
    num_tables = struct.unpack(">H", data[4:6])[0]
    for i in range(num_tables):
        tag, _, offset, _ = struct.unpack(">4sIII", data[12 + 16 * i: 28 + 16 * i])
        if tag != b"name":
            continue
        _, count, str_off = struct.unpack(">HHH", data[offset: offset + 6])
        found = {}
        for r in range(count):
            pid, eid, lid, nid, length, off = struct.unpack(
                ">HHHHHH", data[offset + 6 + 12 * r: offset + 18 + 12 * r])
            if nid not in (1, 6, 16) or nid in found:
                continue
            raw = data[offset + str_off + off: offset + str_off + off + length]
            found[nid] = raw.decode("utf-16-be" if pid in (0, 3) else "latin-1", "replace")
        return found.get(6, "?"), found.get(16) or found.get(1, "?")
    return "?", "?"


for f in sorted(Path(sys.argv[1]).rglob("*")):
    if f.suffix.lower() in (".otf", ".ttf"):
        ps, fam = names(f)
        print(f"{ps:40} | {fam:28} | {f.name}")
