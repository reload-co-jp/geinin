"""吉本の写真の下端にある透かし「©YOSHIMOTO KOGYO CO.,LTD.」から、元画像の縦横比を推定する。

以前の変換で 400x400 に引き伸ばした吉本の写真は、元画像が Wayback Machine にしか残っておらず、
取り直せないことがある。元画像の透かしは同じ大きさで入っているので、引き伸ばし後の透かしの
横・縦の倍率を測れば、元画像の縦横比が分かる。

  基準テンプレート scripts/assets/yoshimoto-watermark.png（3:4 の縦長画像を 400x400 にしたものの透かし）に対し、
  横 sx 倍・縦 sy 倍のとき 元の幅/高さ = (sy / sx) * 3/4

透かしの © の丸の歪み具合（平均像）で確かめた結果、元画像は次の2種類がほとんど:
  3:4 の縦長（sx≈1.0, sy≈1.0） / 4:3 の横長（sx≈0.75, sy≈1.26〜1.36）
これ以外の倍率は透かしのデザインが違う画像での誤検出が多いので、推定不可として扱う。

結果は data/photo-ratio-check.json の吉本の項目に estimate として書き込む。
作り直しは node scripts/fix-photo-ratios.mjs --from-estimate で行う。

  python3 scripts/estimate-yoshimoto-ratios.py            estimate がない吉本の項目を推定
  python3 scripts/estimate-yoshimoto-ratios.py --all      すべて推定し直す
要 numpy, Pillow
"""

import json
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LIST = ROOT / "data" / "photo-ratio-check.json"
TEMPLATE = ROOT / "scripts" / "assets" / "yoshimoto-watermark.png"
MIN_SCORE = 0.3
CLASSES = [
    # (比率, sx の範囲, sy の範囲)
    ("3:4", (0.97, 1.03), (0.94, 1.06)),
    ("4:3", (0.72, 0.78), (1.20, 1.42)),
]

T = np.asarray(Image.open(TEMPLATE).convert("L"), dtype=np.float32)
TH, TW = T.shape


def template(sx, sy):
    w, h = int(round(TW * sx)), int(round(TH * sy))
    t = np.asarray(Image.fromarray(T).resize((w, h), Image.BILINEAR), dtype=np.float32)
    t = t - t.mean()
    return t / (np.linalg.norm(t) + 1e-6)


COARSE = None


def init():
    global COARSE
    COARSE = [
        (sx, sy, template(sx, sy))
        for sx in np.round(np.arange(0.45, 1.56, 0.03), 3)
        for sy in np.round(np.arange(0.7, 1.71, 0.08), 3)
    ]


# 透かしは左下にある。テンプレートと正規化相互相関が最も高い倍率と位置を探す
def search(a, temps):
    h_img, w_img = a.shape
    best = (-1.0, 0.0, 0.0)
    for sx, sy, t in temps:
        h, w = t.shape
        if w + 1 > w_img:
            continue
        y0 = max(0, h_img - h - 14)
        region = a[y0:h_img, 0 : min(w_img, w + 40)]
        win = sliding_window_view(region, (h, w))
        d = win - win.mean(axis=(-1, -2), keepdims=True)
        c = (d * t).sum(axis=(-1, -2)) / (np.sqrt((d * d).sum(axis=(-1, -2))) + 1e-6)
        m = float(c.max())
        if m > best[0]:
            best = (m, float(sx), float(sy))
    return best


def measure(path):
    a = np.asarray(Image.open(path).convert("L"), dtype=np.float32)
    score, sx, sy = search(a, COARSE)
    # 粗い探索の最良点の周りを細かく探す
    fine = [
        (x, y, template(x, y))
        for x in np.arange(sx - 0.03, sx + 0.031, 0.01)
        for y in np.arange(sy - 0.08, sy + 0.081, 0.02)
    ]
    score, sx, sy = max((score, sx, sy), search(a, fine))
    ratio = None
    if score >= MIN_SCORE:
        for name, (x0, x1), (y0, y1) in CLASSES:
            if x0 <= sx <= x1 and y0 <= sy <= y1:
                ratio = name
    return path, {"ratio": ratio, "score": round(score, 3), "sx": round(sx, 3), "sy": round(sy, 3)}


def main():
    redo = "--all" in sys.argv
    entries = json.loads(LIST.read_text())
    todo = [
        e
        for e in entries
        if e["source"] == "yoshimoto"
        and e["status"] in ("unchecked", "unavailable")
        and (redo or "estimate" not in e)
    ]
    by_path = {str(ROOT / "public" / e["photo"].lstrip("/")): e for e in todo}
    print(f"推定する写真: {len(by_path)}件", flush=True)
    with Pool(initializer=init) as pool:
        for n, (path, est) in enumerate(pool.imap_unordered(measure, list(by_path), chunksize=4)):
            by_path[path]["estimate"] = est
            if (n + 1) % 100 == 0:
                print(f"[{n + 1}/{len(by_path)}]", flush=True)
    LIST.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n")
    counts = {}
    for e in by_path.values():
        k = e["estimate"]["ratio"] or "推定不可"
        counts[k] = counts.get(k, 0) + 1
    print("完了:", counts)


if __name__ == "__main__":
    main()
