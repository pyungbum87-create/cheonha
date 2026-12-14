"""그리드 시트를 덩어리(연결 성분) 기준으로 나눠 칸 순서대로 저장.
사용: python3 tools_split.py 시트.png 열 행 출력접두어 최대높이 이름1 이름2 ... ('-'는 건너뜀)
큰 덩어리 = 그림 본체, 작은 덩어리(반짝이 등)는 가장 가까운 본체에 붙인다. 칸 배정은 본체 중심 위치로."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, cols, rows, pre, maxh = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], int(sys.argv[5])
names = sys.argv[6:]
key = 'green'
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
d = g - np.maximum(r, b)
alpha = np.clip(1 - (d - 40) / 90, 0, 1)
g2 = np.minimum(g, np.maximum(r, b) + 10)
a[..., 1] = np.where(alpha < 1, g2, g)
rgba = np.dstack([a, alpha * 255]).clip(0, 255).astype(np.uint8)
mask = alpha > 0.1
lab, n = ndimage.label(mask)
objs = ndimage.find_objects(lab)
sizes = ndimage.sum(mask, lab, range(1, n + 1))
H, W = mask.shape
big = [i for i in range(n) if sizes[i] > H * W * 0.004]
small = [i for i in range(n) if sizes[i] <= H * W * 0.004 and sizes[i] > 30]
boxes = {i: [objs[i][1].start, objs[i][0].start, objs[i][1].stop, objs[i][0].stop] for i in big}
members = {i: [i + 1] for i in big}
for s in small:
    sl = objs[s]
    cx, cy = (sl[1].start + sl[1].stop) / 2, (sl[0].start + sl[0].stop) / 2
    best, bd = None, 1e9
    for i, bx in boxes.items():
        dx = max(bx[0] - cx, 0, cx - bx[2]); dy = max(bx[1] - cy, 0, cy - bx[3])
        dist = (dx * dx + dy * dy) ** 0.5
        if dist < bd: best, bd = i, dist
    if best is not None and bd < W / cols * 0.15:
        members[best].append(s + 1)
        bx = boxes[best]; bx[0] = min(bx[0], sl[1].start); bx[1] = min(bx[1], sl[0].start); bx[2] = max(bx[2], sl[1].stop); bx[3] = max(bx[3], sl[0].stop)
# 칸 배정 (같은 칸에 여러 본체면 합침)
cells = {}
for i in big:
    bx = boxes[i]
    c = int(((bx[0] + bx[2]) / 2) / (W / cols)); rr = int(((bx[1] + bx[3]) / 2) / (H / rows))
    k = rr * cols + c
    if k in cells:
        cb, ml = cells[k]; cells[k] = ([min(cb[0], bx[0]), min(cb[1], bx[1]), max(cb[2], bx[2]), max(cb[3], bx[3])], ml + members[i])
    else:
        cells[k] = (list(bx), list(members[i]))
for k in range(cols * rows):
    name = names[k] if k < len(names) else f'{k + 1}'
    if name == '-' or k not in cells:
        if k not in cells: print('빈 칸', k)
        continue
    bx, ml = cells[k]
    keep = np.isin(lab, ml)
    out = rgba.copy(); out[..., 3] = np.where(keep, out[..., 3], 0)
    img = Image.fromarray(out, 'RGBA').crop((bx[0], bx[1], bx[2], bx[3]))
    s = min(1, maxh / img.height)
    if s < 1: img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    img.quantize(colors=256, method=Image.FASTOCTREE, dither=Image.NONE).save(f'{pre}{name}.png', optimize=True)
    print(f'{pre}{name}.png', img.size)
