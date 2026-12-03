# 사용: cut_poses.py 소스png 사람번호  — 2x2 자세 시트(대기·챔질·들어올림·바늘빼기)를 같은 축척·같은 발 위치로 잘라
#       src/tex/icons/pose_<사람>_<자세>.webp (260x520, 초록 제거) 저장. 축척은 '대기' 자세 키를 400px로 맞춤
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
src, who = sys.argv[1], int(sys.argv[2])
CW, CH, BODY = 260, 520, 400
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
R, G, B = a[..., 0], a[..., 1], a[..., 2]
d = G - np.maximum(R, B); k = np.clip((d - 40) / 60, 0, 1); a[..., 1] -= np.clip(d, 0, None) * 0.85 * (k < 1)
al = (1 - k) * 255
H, W = al.shape
cells = []
for i in range(4):
    c, r = i % 2, i // 2
    x0, x1, y0, y1 = W * c // 2, W * (c + 1) // 2, H * r // 2, H * (r + 1) // 2
    m = al[y0:y1, x0:x1] > 128
    lab, n = ndimage.label(ndimage.binary_dilation(m, np.ones((5, 5))))
    sizes = ndimage.sum(m, lab, range(1, n + 1)); keep = np.isin(lab, 1 + np.where(sizes > sizes.max() * 0.03)[0])
    rgba = np.dstack([a[y0:y1, x0:x1], al[y0:y1, x0:x1] * keep]).clip(0, 255).astype(np.uint8)
    ys, xs = np.where(rgba[..., 3] > 128)
    bot, top = ys.max(), ys.min()
    low = xs[ys > bot - (bot - top) * 0.35]          # 아래쪽(다리·의자)으로 가로 중심 → 자세가 바뀌어도 의자 위치 고정
    cells.append((Image.fromarray(rgba, 'RGBA'), bot, top, (low.min() + low.max()) / 2))
s = BODY / (cells[0][1] - cells[0][2])
for i, (im, bot, top, cx) in enumerate(cells):
    im2 = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    out = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    out.paste(im2, (round(CW / 2 - cx * s), round(CH - 2 - bot * s)), im2)
    out.save(f'src/tex/icons/pose_{who}_{i}.webp', quality=85, method=6)
print('ok', who, round(s, 3))
