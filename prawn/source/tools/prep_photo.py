# 사진 → 투영 텍스처: 초록 배경 제거 후 바깥으로 색 번지기(가장자리 초록 테두리 방지) + 등선(윗선) 표 생성
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage
src, out_img, out_json, x0, y0, x1, y1 = sys.argv[1], sys.argv[2], sys.argv[3], *map(int, sys.argv[4:8])
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)[y0:y1, x0:x1]
R, G, B = a[..., 0], a[..., 1], a[..., 2]
bg = (G > 140) & (R < 150) & (B < 150) & (G - np.maximum(R, B) > 50)
fg = ~bg
# 초록 번짐 제거
spill = np.clip(G - np.maximum(R, B), 0, None); a[..., 1] -= spill * fg * 0.6
body = ndimage.binary_opening(fg, structure=np.ones((11, 11)))
lab, n = ndimage.label(body); sizes = ndimage.sum(body, lab, range(1, n + 1)); body = lab == (np.argmax(sizes) + 1)
# 색 번지기 (push-pull)
col = a.copy(); known = fg.copy()
for _ in range(60):
    if known.all(): break
    s = np.zeros_like(col); c = np.zeros(known.shape, np.float32)
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
        k = np.roll(np.roll(known, dy, 0), dx, 1); v = np.roll(np.roll(col, dy, 0), dx, 1)
        s += v * k[..., None]; c += k
    new = (~known) & (c > 0)
    col[new] = s[new] / c[new][:, None]; known = known | new
col[~known] = col[known].mean(0)
Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(out_img, quality=90)
top = []; bot = []
for x in range(body.shape[1]):
    ys = np.nonzero(body[:, x])[0]
    top.append(int(ys.min()) if len(ys) else -1); bot.append(int(ys.max()) if len(ys) else -1)
top = np.array(top, float); top[top < 0] = np.nan
idx = np.arange(len(top)); good = ~np.isnan(top)
top = np.interp(idx, idx[good], top[good]); top = ndimage.uniform_filter1d(top, 15)
json.dump({'w': int(body.shape[1]), 'h': int(body.shape[0]), 'top': [round(v, 1) for v in top[::4]], 'step': 4}, open(out_json, 'w'))
print('ok', body.shape)
