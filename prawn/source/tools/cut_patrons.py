# 사용: cut_patrons.py 소스png 시작번호  — 3명 가로 배치 사진을 잘라 patron_N.webp(210x420, 초록 제거) 저장
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
src, start = sys.argv[1], int(sys.argv[2])
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
R, G, B = a[..., 0], a[..., 1], a[..., 2]
k = np.clip((G - np.maximum(R, B) - 40) / 60, 0, 1)
a[..., 1] -= np.clip(G - np.maximum(R, B), 0, None) * 0.85 * (k < 1)
alpha = (1 - k)
W = a.shape[1]
for i in range(3):
    x0, x1 = W * i // 3, W * (i + 1) // 3
    m = alpha[:, x0:x1] > 0.5
    lab, n = ndimage.label(ndimage.binary_opening(m, np.ones((3, 3))))
    if n: sizes = ndimage.sum(m, lab, range(1, n + 1)); keep = lab == (np.argmax(sizes) + 1); keep = ndimage.binary_dilation(keep, np.ones((5, 5)))
    rgba = np.dstack([a[:, x0:x1], alpha[:, x0:x1] * keep * 255]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA'); im = im.crop(im.getbbox())
    s = min(420 / im.height, 210 / im.width); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    out = Image.new('RGBA', (210, 420), (0, 0, 0, 0)); out.paste(im, ((210 - im.width) // 2, 420 - im.height), im)
    out.save(f'src/tex/icons/patron_{start + i}.webp', quality=85, method=6)
print('ok')
