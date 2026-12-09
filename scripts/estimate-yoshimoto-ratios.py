"""吉本の写真の下端にある透かし「©YOSHIMOTO KOGYO CO.,LTD.」から、元画像の縦横比を推定する。

以前の変換で 400x400 に引き伸ばした吉本の写真は、元画像が Wayback Machine にしか残っておらず、
取り直せないことがある。元画像の透かしは同じ大きさで入っているので、引き伸ばし後の透かしの
横・縦の倍率を測れば、元画像の縦横比が分かる。

  基準テンプレート（3:4 の縦長画像を 400x400 にしたものの透かし）に対し、
  横 sx 倍・縦 sy 倍のとき 元の幅/高さ = (sy / sx) * 3/4

透かしの © の丸の歪み具合（平均像）で確かめた結果、元画像は次の2種類がほとんど:
  3:4 の縦長（sx≈1.0, sy≈1.0） / 4:3 の横長（sx≈0.75, sy≈1.26〜1.36）
少数だが 2:3 の縦長（sx≈1.0, sy≈0.9 / sx≈1.1, sy≈0.98）もある。
これ以外の倍率は誤検出が多いので、推定不可として扱う。

透かしには太字に白い縁取りのもの（scripts/assets/yoshimoto-watermark.png）と、縁取りのない細字のもの
（scripts/assets/yoshimoto-watermark-thin.png）がある。両方で照合し、よく合う方を使う。
背景の模様に引きずられないよう、相関はテンプレートの文字の部分だけで取る。

結果は data/photo-ratio-check.json の吉本の項目に estimate として書き込む。
作り直しは node scripts/fix-photo-ratios.mjs --from-estimate で行う。

  python3 scripts/estimate-yoshimoto-ratios.py            未推定（または古い版で推定した）吉本の項目を推定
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
TEMPLATES = [
    ROOT / "scripts" / "assets" / "yoshimoto-watermark.png",
    ROOT / "scripts" / "assets" / "yoshimoto-watermark-thin.png",
]
# 推定方法を変えたら上げる。古い版の推定はやり直す
VERSION = 3
MIN_SCORE = 0.3
CLASSES = [
    # (比率, sx の範囲, sy の範囲)。範囲が重なるときは後のものを使う
    ("2:3", (0.97, 1.13), (0.88, 1.00)),
    ("3:4", (0.97, 1.03), (0.94, 1.06)),
    ("4:3", (0.72, 0.78), (1.20, 1.42)),
]

BASES = [np.asarray(Image.open(p).convert("L"), dtype=np.float32) for p in TEMPLATES]


# テンプレートを sx, sy 倍にし、文字（と縁取り）の部分のマスクと、マスク内で正規化した値を作る
def template(base, sx, sy):
    th, tw = base.shape
    w, h = int(round(tw * sx)), int(round(th * sy))
    t = np.asarray(Image.fromarray(base).resize((w, h), Image.BILINEAR), dtype=np.float32)
    m = (np.abs(t - np.median(t)) > 40).astype(np.float32)
    mp = np.pad(m, 1)
    m = np.maximum.reduce([mp[1 + dy : 1 + dy + h, 1 + dx : 1 + dx + w] for dy in (-1, 0, 1) for dx in (-1, 0, 1)])
    n = m.sum()
    tc = m * (t - (m * t).sum() / n)
    return m, n, tc / (np.sqrt((tc * tc).sum()) + 1e-6)


COARSE = None


def init():
    global COARSE
    # 3:4（1.0, 1.0）と 4:3（0.75, 1.3）の周りだけを粗く探す
    COARSE = [
        (k, sx, sy, template(base, sx, sy))
        for k, base in enumerate(BASES)
        for sx in np.round(np.arange(0.6, 1.16, 0.03), 3)
        for sy in np.round(np.arange(0.82, 1.5, 0.08), 3)
    ]


# 透かしは左下にある。マスク付きの正規化相互相関が最も高いテンプレート・倍率を探す
def search(a, temps):
    h_img, w_img = a.shape
    best = (-1.0, 0, 0.0, 0.0)
    for k, sx, sy, (m, n, tc) in temps:
        h, w = m.shape
        if w + 1 > w_img:
            continue
        y0 = max(0, h_img - h - 14)
        win = sliding_window_view(a[y0:h_img, 0 : min(w_img, w + 40)], (h, w))
        s1 = np.tensordot(win, m, axes=([2, 3], [0, 1]))
        s2 = np.tensordot(win * win, m, axes=([2, 3], [0, 1]))
        st = np.tensordot(win, tc, axes=([2, 3], [0, 1]))
        c = st / np.sqrt(np.maximum(s2 - s1 * s1 / n, 1e-6))
        v = float(c.max())
        if v > best[0]:
            best = (v, k, float(sx), float(sy))
    return best


def measure(path):
    a = np.asarray(Image.open(path).convert("L"), dtype=np.float32)
    coarse = search(a, COARSE)
    _, k, sx, sy = coarse
    # 粗い探索の最良点の周りを細かく探す
    fine = [
        (k, x, y, template(BASES[k], x, y))
        for x in np.arange(sx - 0.03, sx + 0.031, 0.01)
        for y in np.arange(sy - 0.08, sy + 0.081, 0.02)
    ]
    score, k, sx, sy = max(coarse, search(a, fine))
    ratio = None
    if score >= MIN_SCORE:
        for name, (x0, x1), (y0, y1) in CLASSES:
            if x0 <= sx <= x1 and y0 <= sy <= y1:
                ratio = name
    return path, {
        "ratio": ratio,
        "template": TEMPLATES[k].name,
        "score": round(score, 3),
        "sx": round(sx, 3),
        "sy": round(sy, 3),
        "version": VERSION,
    }


def main():
    redo = "--all" in sys.argv
    entries = json.loads(LIST.read_text())
    todo = [
        e
        for e in entries
        if e["source"] == "yoshimoto"
        and e["status"] in ("unchecked", "unavailable")
        and (redo or e.get("estimate", {}).get("version") != VERSION)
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
