"""Kaba elle verilmiş deniz rotasını plakadaki suyun orta çizgisine oturtur (map_plates.mjs çıktısı üzerinde).

Neden: elle yazılan lon/lat rota boğazda kıyıya/karaya taşar.
Yöntem: taban plakada su rengi maskesi → kaba rota boyunca her ~step px'te normal doğrultuda tarama → içinde bulunulan
(yoksa en yakın) su şeridinin ortası → hareketli ortalama ile yumuşatma → piksel→lon/lat (plakadaki bilinen noktalarla
doğrusal uydurma; yalnız pitch 0 plakalar) → plates.json'daki rotanın coords'u güncellenir. Sonra map_plates.mjs yeniden çalıştırılır.

  python scripts/tools/route_snap.py <bölüm>/media/map/plates.json <rota> [--step 60] [--reach 500] [--smooth 3]
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

WATER = np.array([0x1B, 0x26, 0x33])   # map_plates.mjs > PAL.water


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plates")
    ap.add_argument("route")
    ap.add_argument("--step", type=float, default=60, help="örnek aralığı (plaka px, DPR 2)")
    ap.add_argument("--reach", type=float, default=500, help="normal doğrultuda tarama yarıçapı (plaka px)")
    ap.add_argument("--smooth", type=int, default=3, help="hareketli ortalama yarı penceresi")
    a = ap.parse_args()

    cfg_p = Path(a.plates)
    cfg = json.loads(cfg_p.read_text(encoding="utf-8"))
    out = json.loads((cfg_p.parent / "plates_out.json").read_text(encoding="utf-8"))
    rt = cfg["routes"][a.route]
    pl = out["plates"][rt["plate"]]
    if pl.get("pitch"):
        raise SystemExit("yalnız pitch 0 plakalar")
    ep = cfg_p.parent.parent.parent
    img = np.asarray(Image.open(ep / pl["file"]).convert("RGB")).astype(int)
    water = (np.abs(img - WATER).sum(axis=2) < 24)
    H, W = water.shape

    rough = np.array(pl["routes"][a.route], float) * 2   # viewport → plaka px
    # kaba rotayı eşit aralıkla örnekle
    seg = np.diff(rough, axis=0)
    L = np.hypot(seg[:, 0], seg[:, 1])
    cum = np.concatenate([[0], np.cumsum(L)])
    ss = np.arange(0, cum[-1] + 1e-6, a.step)
    pts, nrm = [], []
    for s in ss:
        i = min(np.searchsorted(cum, s, side="right") - 1, len(L) - 1)
        u = (s - cum[i]) / L[i]
        pts.append(rough[i] + seg[i] * u)
        d = seg[i] / L[i]
        nrm.append(np.array([-d[1], d[0]]))
    snapped = []
    for p, n in zip(pts, nrm):
        ts = np.arange(-a.reach, a.reach + 1, 2.0)
        xy = np.rint(p + ts[:, None] * n).astype(int)
        ok = (xy[:, 0] >= 0) & (xy[:, 0] < W) & (xy[:, 1] >= 0) & (xy[:, 1] < H)
        wet = np.zeros(len(ts), bool)
        wet[ok] = water[xy[ok, 1], xy[ok, 0]]
        if not wet.any():
            snapped.append(p)
            continue
        # su şeritleri; merkeze (t=0) en yakın olanı seç
        runs, k = [], 0
        while k < len(ts):
            if wet[k]:
                j = k
                while j + 1 < len(ts) and wet[j + 1]:
                    j += 1
                runs.append((ts[k], ts[j]))
                k = j + 1
            else:
                k += 1
        best = min(runs, key=lambda r: 0 if r[0] <= 0 <= r[1] else min(abs(r[0]), abs(r[1])))
        snapped.append(p + n * (best[0] + best[1]) / 2)
    snapped = np.array(snapped)
    sm = snapped.copy()
    for i in range(1, len(snapped) - 1):
        lo, hi = max(0, i - a.smooth), min(len(snapped), i + a.smooth + 1)
        sm[i] = snapped[lo:hi].mean(axis=0)
    sm[0], sm[-1] = rough[0], rough[-1]   # uç noktalar (pin/etiket) sabit

    # piksel → lon/lat: bilinen noktalarla doğrusal uydurma (lon ~ x, lat ~ y; Mercator yerelde doğrusal)
    names = [k for k in cfg["points"] if k in pl["points"]]
    px = np.array([pl["points"][k] for k in names], float) * 2
    ll = np.array([cfg["points"][k] for k in names], float)
    ax = np.polyfit(px[:, 0], ll[:, 0], 1)
    ay = np.polyfit(px[:, 1], ll[:, 1], 1)
    coords = [[round(float(np.polyval(ax, x)), 5), round(float(np.polyval(ay, y)), 5)] for x, y in sm]
    rt["coords"] = coords
    # aynı yolu ters izleyen rotalar (ör. orkoz) için: "reverseOf"
    for k, r in cfg["routes"].items():
        if r.get("reverseOf") == a.route:
            r["coords"] = coords[::-1]
    cfg_p.write_text(json.dumps(cfg, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"OK {a.route}: {len(rough)} kaba nokta → {len(coords)} nokta (plaka {rt['plate']})")


if __name__ == "__main__":
    main()
