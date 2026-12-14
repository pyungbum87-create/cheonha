"""크로마키(초록/마젠타) 제거 → 여백 자르기 → 크기 맞춤 → 팔레트 PNG.
사용: python3 tools_keyit.py 입력.png 출력.png [최대높이] [green|magenta] [최대폭]"""
import sys
from PIL import Image
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
maxh = int(sys.argv[3]) if len(sys.argv) > 3 else 600
key = sys.argv[4] if len(sys.argv) > 4 else 'green'
maxw = int(sys.argv[5]) if len(sys.argv) > 5 else 10000

im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
if key == 'green':
    d = g - np.maximum(r, b)          # 초록이 얼마나 튀는가
else:
    d = np.minimum(r, b) - g
alpha = np.clip(1 - (d - 40) / 90, 0, 1)  # d<=40 불투명, d>=130 투명
# 색 번짐 제거: 키 색 성분을 나머지 채널 수준으로 눌러 줌
if key == 'green':
    g2 = np.minimum(g, np.maximum(r, b) + 10)
    a[..., 1] = np.where(alpha < 1, g2, g)
else:
    m = g + 10
    a[..., 0] = np.where(alpha < 1, np.minimum(r, np.maximum(m, b * 0 + m)), r)
    a[..., 2] = np.where(alpha < 1, np.minimum(b, m), b)
out = np.dstack([a, alpha * 255]).clip(0, 255).astype(np.uint8)
img = Image.fromarray(out, 'RGBA')
bbox = img.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
img = img.crop(bbox)
s = min(1, maxh / img.height, maxw / img.width)
if s < 1:
    img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
img.quantize(colors=256, method=Image.FASTOCTREE, dither=Image.NONE).save(dst, optimize=True)
print(dst, img.size)
