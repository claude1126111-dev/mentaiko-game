#!/usr/bin/env python3
"""
素材處理：切立繪、去背、縮放、輸出 WebP 背景，並產生預覽圖。

用法（在專案根目錄執行）：
    python tools/prepare_assets.py

需要：Pillow、numpy（scipy 可選，有的話 flood fill 會快很多）

去背策略：
- 如果原圖「已經有透明背景」（四個角落透明、且透明像素佔一定比例），
  直接沿用原本的 alpha，不再做白底 flood fill，避免破壞已經乾淨的邊緣。
- 否則視為白底圖：從四邊做 flood fill，只移除和邊緣相連的近白色像素，
  角色內部的白色（米白外套、雪花、娃娃身體）因為不和邊緣相連而保留；
  接著做 1px 邊緣羽化，並把半透明邊緣的白色「反混色」去掉，避免白邊。
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

try:
    from scipy import ndimage  # type: ignore
except Exception:  # pragma: no cover
    ndimage = None

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "src"
OUT = ROOT / "assets"

# 非白色門檻：任一通道 < 230 才算角色（排除底部的淺色 / 白色文字）
NONWHITE_THRESHOLD = 230
# 白底 flood fill 的容差：三個通道都 >= 這個值才算「近白色背景」
WHITE_TOL = 245
SPRITE_MAX_H = 1200
CG_MAX_W = 1200
ITEM_W = 512
BG_W = 1920

SPRITES = {
    "lingling": ["cold", "smile", "shy", "surprised", "fierce", "gentle"],
    "yurou": ["happy", "sparkle", "shy", "scared", "surprised", "moved"],
    "villain": ["creepy", "smug", "rage"],
}
SPRITE_LABELS = {
    "lingling": ["冷淡", "微笑", "害羞", "驚訝", "霸氣", "溫柔"],
    "yurou": ["開心", "發亮", "害羞", "驚嚇", "驚訝", "感動"],
    "villain": ["猥瑣笑", "得意", "惱羞成怒"],
}
BACKGROUNDS = ["bg_restaurant", "bg_door", "bg_market", "bg_tree"]


# ---------------------------------------------------------------- 去背工具

def has_transparent_background(im: Image.Image) -> bool:
    """四個角落都透明，且透明像素超過 5%，就當作已經去背。"""
    if im.mode != "RGBA":
        return False
    a = np.asarray(im.getchannel("A"))
    h, w = a.shape
    corners = [a[0, 0], a[0, w - 1], a[h - 1, 0], a[h - 1, w - 1]]
    return max(corners) < 8 and (a < 8).mean() > 0.05


def _border_connected(mask: np.ndarray) -> np.ndarray:
    """回傳 mask 中和影像四邊相連的區域。"""
    if ndimage is not None:
        labels, _ = ndimage.label(mask)
        edge_labels = np.unique(np.concatenate([
            labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]]))
        edge_labels = edge_labels[edge_labels != 0]
        return np.isin(labels, edge_labels)
    # 沒有 scipy：用 PIL floodfill（較慢但可用）
    h, w = mask.shape
    m = Image.new("L", (w + 2, h + 2), 255)
    m.paste(Image.fromarray((mask * 255).astype(np.uint8)), (1, 1))
    ImageDraw.floodfill(m, (0, 0), 128, thresh=0)
    return np.asarray(m)[1:-1, 1:-1] == 128


def remove_white_background(im: Image.Image) -> Image.Image:
    """白底 → 透明。只移除和四邊相連的近白色，再做 1px 羽化與去白邊。"""
    rgba = np.asarray(im.convert("RGBA")).astype(np.float32)
    rgb = rgba[..., :3]
    alpha = rgba[..., 3] / 255.0

    near_white = rgb.min(axis=-1) >= WHITE_TOL
    bg = _border_connected(near_white)

    fg_alpha = np.where(bg, 0.0, 1.0)
    # 1px 羽化：只在背景邊界做，內部不動
    soft = np.asarray(
        Image.fromarray((fg_alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    ).astype(np.float32) / 255.0
    if ndimage is not None:
        boundary = ndimage.binary_dilation(bg, iterations=1) & ~ndimage.binary_erosion(bg, iterations=1)
    else:
        b = Image.fromarray(bg.astype(np.uint8) * 255)
        boundary = (np.asarray(b.filter(ImageFilter.MaxFilter(3))) > 0) & ~(np.asarray(b.filter(ImageFilter.MinFilter(3))) > 0)
    new_a = np.where(boundary, np.minimum(soft, fg_alpha + soft), fg_alpha)
    # 邊界上的前景像素：依「多白」給部分透明，然後對白色反混色
    whiteness = np.clip((rgb.min(axis=-1) - 200.0) / (255.0 - 200.0), 0, 1)
    edge_fg = boundary & ~bg
    new_a = np.where(edge_fg, np.minimum(new_a, 1.0 - 0.85 * whiteness), new_a)
    new_a = np.clip(new_a * alpha, 0, 1)

    # 反混色：c = (c_obs - (1-a)*255) / a，去掉白邊
    a3 = np.maximum(new_a[..., None], 1e-3)
    unmixed = np.clip((rgb - (1.0 - a3) * 255.0) / a3, 0, 255)
    rgb_out = np.where((new_a > 0)[..., None] & (new_a < 1)[..., None], unmixed, rgb)
    rgb_out = np.where((new_a <= 0)[..., None], 0, rgb_out)

    out = np.dstack([rgb_out, new_a * 255.0]).round().astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def cutout(im: Image.Image) -> tuple[Image.Image, str]:
    if has_transparent_background(im):
        return im.convert("RGBA"), "已有透明背景，沿用原 alpha"
    return remove_white_background(im), "白底 flood fill + 1px 羽化"


# ---------------------------------------------------------------- 立繪切割

def character_mask(rgba: np.ndarray) -> np.ndarray:
    """角色像素：不透明，且任一通道 < 門檻（排除白色 / 淡灰色文字）。"""
    return (rgba[..., 3] > 24) & (rgba[..., :3].min(axis=-1) < NONWHITE_THRESHOLD)


def find_runs(profile: np.ndarray, min_len: int) -> list[tuple[int, int]]:
    runs, start = [], None
    for i, v in enumerate(profile):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start >= min_len:
                runs.append((start, i))
            start = None
    if start is not None and len(profile) - start >= min_len:
        runs.append((start, len(profile)))
    return runs


def split_by_projection(mask: np.ndarray, n: int) -> list[np.ndarray] | None:
    """垂直投影：找完全空白的欄位切割。找到的段數多於 n 時，
    依序合併「間隔最小」的相鄰兩段（同一角色的手臂與身體之間）；少於 n 就失敗。"""
    h, w = mask.shape
    col = mask.sum(axis=0) > 0
    runs = [list(r) for r in find_runs(col, min_len=3)]
    while len(runs) > n:
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        i = int(np.argmin(gaps))
        runs[i][1] = runs[i + 1][1]
        del runs[i + 1]
    # 每一段寬度至少要有平均寬度的 35%，否則視為切錯
    if len(runs) != n or min(e - s for s, e in runs) < w / n * 0.35:
        return None
    owners = []
    for i, (s, e) in enumerate(runs):
        left = 0 if i == 0 else (runs[i - 1][1] + s) // 2
        right = w if i == n - 1 else (e + runs[i + 1][0]) // 2
        o = np.zeros_like(mask)
        o[:, left:right] = True
        owners.append(o)
    return owners


def split_by_components(rgba: np.ndarray, mask: np.ndarray, n: int) -> list[np.ndarray] | None:
    """2D 連通區域：角色彼此在水平方向重疊、但實際沒有相連時使用。
    以 alpha 找區域（角色內部的白色也算在內），去掉以白色為主的文字區域，
    取最大的 n 塊當作角色，其餘小碎片（髮絲等）歸給水平距離最近的角色。"""
    if ndimage is None:
        return None
    solid = rgba[..., 3] > 24
    labels, count = ndimage.label(solid, structure=np.ones((3, 3)))
    if count < n:
        return None
    idx = np.arange(1, count + 1)
    area = ndimage.sum(solid, labels, idx)
    nonwhite = ndimage.sum(mask, labels, idx)
    keep = (nonwhite / np.maximum(area, 1)) > 0.5  # 文字（白色為主）排除
    big = [i for i in np.argsort(-area) if keep[i]][:n]
    if len(big) != n or area[big[-1]] < solid.size * 0.01:
        return None
    # 第 n+1 大的角色級區域不該存在（否則代表角色被切成兩半或彼此相連）
    rest = [i for i in np.argsort(-area) if keep[i] and i not in big]
    if rest and area[rest[0]] > area[big[-1]] * 0.25:
        return None
    centers = ndimage.center_of_mass(solid, labels, idx)
    big.sort(key=lambda i: centers[i][1])
    owner_of = np.zeros(count + 1, dtype=np.int32)  # 0 = 不屬於任何角色
    for k, i in enumerate(big):
        owner_of[i + 1] = k + 1
    big_x = np.array([centers[i][1] for i in big])
    for i in rest:
        owner_of[i + 1] = int(np.argmin(np.abs(big_x - centers[i][1]))) + 1
    owner_map = owner_of[labels]
    owners = []
    for k in range(1, n + 1):
        own = owner_map == k
        # 往外擴 2px，把 alpha <= 24 的柔邊一起帶進來，但不搶別人的像素
        own = ndimage.binary_dilation(own, iterations=2) & ((owner_map == 0) | own)
        owners.append(own)
    return owners


def split_characters(rgba: np.ndarray, mask: np.ndarray, n: int) -> tuple[list[np.ndarray], str]:
    owners = split_by_projection(mask, n)
    if owners is not None:
        return owners, f"投影切割（{n} 段）"
    owners = split_by_components(rgba, mask, n)
    if owners is not None:
        return owners, f"投影找不到空白欄位 → 改用連通區域切割（{n} 塊）"
    h, w = mask.shape
    step = w / n
    owners = []
    for i in range(n):
        o = np.zeros_like(mask)
        o[:, round(i * step):round((i + 1) * step)] = True
        owners.append(o)
    return owners, "等寬切割（投影與連通區域都切不出來）"


def process_sprite_sheet(name: str, exprs: list[str]) -> list[Path]:
    src = Image.open(SRC / f"{name}.png")
    im, how = cutout(src)
    rgba = np.asarray(im)
    mask = character_mask(rgba)
    owners, split_how = split_characters(rgba, mask, len(exprs))
    print(f"  {name}: {how}；{split_how}")

    frames = []
    for own in owners:
        # 裁掉下方文字區：用水平投影找出「最大的一段連續列」= 角色本體，
        # 和它之間隔著空白列的文字（白字的灰色抗鋸齒邊也會被算成非白色）一併去掉
        body = mask & own
        row_runs = find_runs(body.sum(axis=1) > 0, min_len=1)
        top, bottom = max(row_runs, key=lambda r: body[r[0]:r[1]].sum())
        own = own.copy()
        own[:top] = False
        own[bottom:] = False
        ys, xs = np.nonzero(mask & own)
        left, right = xs.min(), xs.max() + 1
        # 底部錨點：下方 25% 的角色像素水平重心（不受手臂伸出影響）
        sel = ys >= top + (bottom - top) * 0.75
        anchor = xs[sel].mean()
        # 這個角色專屬的圖層：別的角色的像素和文字一律清成透明
        layer = rgba.copy()
        layer[..., 3] = np.where(own, layer[..., 3], 0)
        frames.append(dict(top=top, bottom=bottom, left=left, right=right, anchor=anchor,
                           im=Image.fromarray(layer, "RGBA")))

    top = min(f["top"] for f in frames)
    bottom = max(f["bottom"] for f in frames)
    half_w = max(max(f["anchor"] - f["left"], f["right"] - f["anchor"]) for f in frames)
    W = int(np.ceil(half_w * 2)) + 8
    H = bottom - top
    scale = min(1.0, SPRITE_MAX_H / H)

    out_dir = OUT / "sprites" / name
    out_dir.mkdir(parents=True, exist_ok=True)
    paths = []
    for f, expr in zip(frames, exprs):
        # 只取這個角色的外框；bottom 是角色像素的最下緣，下方的文字區因此被裁掉
        piece = f["im"].crop((f["left"], top, f["right"], bottom))
        canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ox = int(round(W / 2 - (f["anchor"] - f["left"])))
        canvas.paste(piece, (ox, 0))
        if scale < 1.0:
            canvas = canvas.resize((round(W * scale), round(H * scale)), Image.LANCZOS)
        p = out_dir / f"{expr}.png"
        canvas.save(p, optimize=True)
        paths.append(p)
    print(f"    輸出 {len(paths)} 張，尺寸 {Image.open(paths[0]).size}，縮放 {scale:.3f}")
    return paths


# ---------------------------------------------------------------- 其他圖片

def process_cg(src_name: str, out_name: str) -> Path:
    im, how = cutout(Image.open(SRC / f"{src_name}.png"))
    if im.width > CG_MAX_W:
        im = im.resize((CG_MAX_W, round(im.height * CG_MAX_W / im.width)), Image.LANCZOS)
    p = OUT / "cg" / f"{out_name}.png"
    p.parent.mkdir(parents=True, exist_ok=True)
    im.save(p, optimize=True)
    print(f"  cg/{out_name}: {how}，{im.size}")
    return p


def process_item() -> Path:
    im, how = cutout(Image.open(SRC / "item_albatross.png"))
    # 去掉去背殘留的淡雜點（否則外框會被拉寬、娃娃看起來偏一邊）
    arr = np.array(im)
    arr[arr[:, :, 3] < 24] = 0
    im = Image.fromarray(arr)
    bbox = im.getchannel("A").getbbox()
    im = im.crop(bbox)
    # 以「視覺重心」（alpha 加權）水平置中：尾巴翹在右邊，用外框置中身體會偏左
    a = np.array(im.getchannel("A"), dtype=float)
    cx = (a.sum(0) * np.arange(im.width)).sum() / a.sum()
    half_w = max(cx, im.width - cx)
    side = int(max(2 * half_w, im.height) * 1.06)
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sq.paste(im, (round(side / 2 - cx), (side - im.height) // 2))
    sq = sq.resize((ITEM_W, ITEM_W), Image.LANCZOS)
    p = OUT / "items" / "albatross.png"
    p.parent.mkdir(parents=True, exist_ok=True)
    sq.save(p, optimize=True)
    print(f"  items/albatross: {how}，{sq.size}")
    return p


def process_backgrounds() -> list[Path]:
    out = []
    (OUT / "bg").mkdir(parents=True, exist_ok=True)
    for n in BACKGROUNDS:
        im = Image.open(SRC / f"{n}.png").convert("RGB")
        if im.width != BG_W:
            im = im.resize((BG_W, round(im.height * BG_W / im.width)), Image.LANCZOS)
        p = OUT / "bg" / f"{n.removeprefix('bg_')}.webp"
        im.save(p, "WEBP", quality=82, method=6)
        print(f"  bg/{p.name}: {im.size}，{p.stat().st_size // 1024} KB")
        out.append(p)
    return out


# ---------------------------------------------------------------- 預覽

def checkerboard(w: int, h: int, s: int = 16) -> Image.Image:
    yy, xx = np.mgrid[0:h, 0:w]
    c = (((xx // s) + (yy // s)) % 2).astype(np.uint8)
    arr = np.where(c[..., None] == 0, 205, 150).astype(np.uint8).repeat(3, axis=2)
    # 加一點彩色：讓白邊更容易看出來
    arr[..., 0] = np.where(c == 0, 120, 60)
    arr[..., 1] = np.where(c == 0, 150, 90)
    arr[..., 2] = np.where(c == 0, 200, 140)
    return Image.fromarray(arr, "RGB")


def load_font(size: int):
    for f in ["msjh.ttc", "msjhbd.ttc", "msyh.ttc"]:
        try:
            return ImageFont.truetype(f"C:/Windows/Fonts/{f}", size)
        except Exception:
            continue
    try:
        return ImageFont.truetype("NotoSansCJK-Regular.ttc", size)
    except Exception:
        return ImageFont.load_default()


def make_preview(sprite_paths: dict[str, list[Path]], cgs: list[Path], item: Path) -> Path:
    cell_h = 520
    font = load_font(26)
    title_font = load_font(34)
    rows = []
    for name, paths in sprite_paths.items():
        ims = [Image.open(p) for p in paths]
        sc = cell_h / ims[0].height
        ims = [i.resize((round(i.width * sc), cell_h), Image.LANCZOS) for i in ims]
        rows.append((name, ims, SPRITE_LABELS[name]))
    cg_ims = [Image.open(p) for p in cgs] + [Image.open(item)]
    cg_h = 760
    cg_ims = [i.resize((round(i.width * cg_h / i.height), cg_h), Image.LANCZOS) for i in cg_ims]
    cg_labels = ["cg/kiss", "cg/happyend", "items/albatross"]

    pad = 24
    width = max(
        max(sum(i.width for i in ims) + pad * (len(ims) + 1) for _, ims, _ in rows),
        sum(i.width for i in cg_ims) + pad * (len(cg_ims) + 1),
    )
    label_h = 40
    height = pad + len(rows) * (label_h + cell_h + 40 + pad) + label_h + cg_h + 40 + pad
    board = checkerboard(width, height)
    d = ImageDraw.Draw(board)

    y = pad
    for name, ims, labels in rows:
        d.text((pad, y), f"sprites/{name}", fill=(255, 255, 255), font=title_font)
        y += label_h
        x = pad
        for im, lab in zip(ims, labels):
            board.paste(im, (x, y), im)
            d.rectangle([x, y, x + im.width - 1, y + im.height - 1], outline=(255, 230, 0), width=1)
            d.text((x + 6, y + cell_h + 4), lab, fill=(255, 255, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0))
            x += im.width + pad
        y += cell_h + 40 + pad
    d.text((pad, y), "CG / 道具", fill=(255, 255, 255), font=title_font)
    y += label_h
    x = pad
    for im, lab in zip(cg_ims, cg_labels):
        board.paste(im, (x, y), im)
        d.rectangle([x, y, x + im.width - 1, y + im.height - 1], outline=(255, 230, 0), width=1)
        d.text((x + 6, y + cg_h + 4), lab, fill=(255, 255, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0))
        x += im.width + pad

    p = ROOT / "tools" / "preview.png"
    board.save(p, optimize=True)
    print(f"預覽圖：{p.relative_to(ROOT)}（{board.size}）")
    return p


def main() -> int:
    if not SRC.exists():
        print(f"找不到 {SRC}", file=sys.stderr)
        return 1
    print("立繪：")
    sprite_paths = {n: process_sprite_sheet(n, e) for n, e in SPRITES.items()}
    print("CG／道具：")
    cgs = [process_cg("cg_kiss", "kiss"), process_cg("cg_happyend", "happyend")]
    item = process_item()
    print("背景：")
    process_backgrounds()
    make_preview(sprite_paths, cgs, item)
    return 0


if __name__ == "__main__":
    sys.exit(main())
