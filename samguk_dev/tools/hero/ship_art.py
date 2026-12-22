"""배 그림 만들기: python3 ship_art.py <그림.png> <이름> [left|right]  → samguk/battle/bg/<이름>.webp (마젠타 배경 지움, 높이 640)
left·right = 한 장에 두 척을 나란히 그린 그림에서 그쪽만"""
import sys, os, cv2, numpy as np
import sprite_lib as L
L.SAT, L.VAL = 1.05, 1.0
src, nm = sys.argv[1:3]; im = cv2.imdecode(np.fromfile(src, np.uint8), 1); w = im.shape[1]
if len(sys.argv) > 3: im = im[:, :w // 2] if sys.argv[3] == 'left' else im[:, w // 2:]
p = L.key(im); k, lab, st, _ = cv2.connectedComponentsWithStats((p[..., 3] > 40).astype(np.uint8), 8); big = max(range(1, k), key=lambda i: st[i, 4])
for i in range(1, k):
    if st[i, 4] < 60: p[lab == i] = 0
ys, xs = np.where(p[..., 3] > 40); p = p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
cx = np.where(lab[ys.min():ys.max() + 1, xs.min():xs.max() + 1] == big)[1]; c = (cx.min() + cx.max()) / 2; half = int(max(c, p.shape[1] - c)) + 2; q = np.zeros((p.shape[0], half * 2, 4), np.uint8); x0 = int(half - c); q[:, x0:x0 + p.shape[1]] = p
f = q.astype(np.float32); f[..., :3] *= f[..., 3:] / 255; s = 640 / q.shape[0]; g = cv2.resize(f, None, fx=s, fy=s, interpolation=cv2.INTER_AREA); a = np.maximum(g[..., 3:], 1e-3); g[..., :3] = g[..., :3] / a * 255
out = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'samguk', 'battle', 'bg', nm + '.webp')); cv2.imwrite(out, g.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86]); print(nm, g.shape, os.path.getsize(out) // 1024, 'KB')
