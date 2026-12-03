# 사용: cut_cells.py 소스png 열 행 이름1,이름2,... [최대크기] [배경 g|m]
# 크로마키(초록 #00FF00 또는 마젠타 #FF00FF) 제거 → 칸별로 물체(작은 조각 포함) 잘라 src/tex/icons/이름.webp
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
src, cols, rows, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(',')
mx = int(sys.argv[5]) if len(sys.argv) > 5 else 400
mode = sys.argv[6] if len(sys.argv) > 6 else 'g'
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
R, G, B = a[..., 0], a[..., 1], a[..., 2]
if mode == 'g':
    d = G - np.maximum(R, B); k = np.clip((d - 40) / 60, 0, 1); a[..., 1] -= np.clip(d, 0, None) * 0.9 * (k < 1)
else:
    d = np.minimum(R, B) - G; k = np.clip((d - 40) / 60, 0, 1); sp = np.clip(d, 0, None) * 0.9 * (k < 1); a[..., 0] -= sp; a[..., 2] -= sp
al = (1 - k) * 255
H, W = al.shape
for i, n in enumerate(names):
    if not n: continue
    c, r = i % cols, i // cols
    x0, x1, y0, y1 = W * c // cols, W * (c + 1) // cols, H * r // rows, H * (r + 1) // rows
    m = al[y0:y1, x0:x1] > 60
    lab, nn = ndimage.label(ndimage.binary_dilation(m, np.ones((9, 9))))
    sizes = ndimage.sum(m, lab, range(1, nn + 1)); keep = np.isin(lab, 1 + np.where(sizes > sizes.max() * 0.05)[0])
    rgba = np.dstack([a[y0:y1, x0:x1], al[y0:y1, x0:x1] * keep]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA'); im = im.crop(im.getbbox())
    s = min(1, mx / max(im.size)); im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    im.save(f'src/tex/icons/{n}.webp', quality=88, method=6); print(n, im.size)
