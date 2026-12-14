# 개울 그림(세로 한 조각, 위아래로 이어 붙음): 가운데 물, 얼음 가장자리, 눈 덮인 둑, 위아래 끝은 부드럽게 사라짐
import numpy as np
from PIL import Image, ImageFilter
W, H = 160, 256
y = np.arange(H)[:, None]; x = np.arange(W)[None, :]
P = 2 * np.pi / H
half = 40 + 6 * np.sin(P * y + .7) + 3 * np.sin(2 * P * y + 2.1) + 2 * np.sin(3 * P * y)   # 위아래로 이어지는 물폭
cx = 80 + 7 * np.sin(P * y + 1.9) + 3 * np.sin(2 * P * y)
d = np.abs(x - cx) - half                                   # <0 물, 0~5 얼음 가장자리, 5~14 눈 둑
img = np.zeros((H, W, 4), float)
t = np.clip(-d / half, 0, 1)                                  # 물 가운데 1
deep, shal = np.array([48, 74, 96]), np.array([96, 128, 146])
water = shal + (deep - shal) * (t[..., None] ** .7)
rip = (np.sin(x * .9 + 6 * np.sin(P * y * 3)) * np.sin(P * y * 6 + x * .05)) > .86       # 잔물결
water = water + rip[..., None] * 26
ice = np.array([196, 212, 222]); snow = np.array([232, 234, 238])
col = np.where((d < 0)[..., None], water, np.where((d < 5)[..., None], ice, snow))
a = np.where(d < 0, 1, np.where(d < 5, 1, np.clip(1 - (d - 5) / 10, 0, 1)))
edge = (np.abs(d) < 1.5) | ((d > 4) & (d < 6))
col = np.where(edge[..., None], col * .62, col)               # 가는 테두리(그림체 맞춤)
fade = np.clip(np.minimum(y, H - 1 - y) / 44, 0, 1); a = a * (fade * fade * (3 - 2 * fade))
img[..., :3] = col; img[..., 3] = a * 255
im = Image.fromarray(img.clip(0, 255).astype(np.uint8), 'RGBA')
im.save('/home/claude/raw_new/stream.png'); print('ok')
