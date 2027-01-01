"""새로 그린 초상을 지금 초상들(누런 종이, 목판 느낌, 꽉 찬 화면)과 같은 결로 맞춰 256×256 으로 넣는다.
python3 portrait_fit.py 그림폴더 id=파일[:위쪽여백%] ...   → samguk/portraits/<id>.webp"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
PAPER = np.array([228, 196, 160], float); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../samguk/portraits/')
def fit(path, out, up=3, zoom=.84, tone=.9):
  a = np.asarray(Image.open(path).convert('RGB').resize((768, 768), Image.LANCZOS), float)
  edge = np.median(np.concatenate([a[:70, :70].reshape(-1, 3), a[:70, -70:].reshape(-1, 3)]), 0)
  r = np.clip(a / edge, 0, 1.06); g = r.mean(-1, keepdims=True); r = g + (r - g) * tone
  w = int(768 * zoom); ink = np.where((g[..., 0] < .8).sum(0) > 40)[0]; cx = np.clip((ink.min() + ink.max()) / 2, w / 2, 768 - w / 2); x = int(cx - w / 2); top = np.where((g[..., 0] < .7).sum(1) > 6)[0].min(); y = int(np.clip(top - w * up / 100, 0, 768 - w)); r = r[y:y + w, x:x + w]
  r = np.asarray(Image.fromarray(np.clip(r * 235, 0, 255).astype('uint8')).resize((512, 512), Image.LANCZOS), float) / 235
  rng = np.random.default_rng(abs(hash(out)) % 999); fine = rng.normal(0, 1, (512, 512)); mid = nd.gaussian_filter(rng.normal(0, 1, (512, 512)), 1.6); mid /= mid.std(); big = nd.gaussian_filter(rng.normal(0, 1, (512, 512)), 40); big /= big.std()
  speck = np.clip((mid - 1.9) * .5, 0, .35)[..., None]   # 목판처럼 물감이 벗겨진 점
  r = r ** 1.08; r = r + (1 - r) * speck * .8; im = r * PAPER * (1 + (.018 * fine + .012 * mid + .02 * big))[..., None]
  Image.fromarray(np.clip(im, 0, 255).astype('uint8')).resize((256, 256), Image.LANCZOS).save(OUT + out + '.webp', quality=86)
for t in sys.argv[2:]:
  i, f = t.split('='); f, _, u = f.partition(':'); fit(f'{sys.argv[1]}/{f}.png', i, **({'up': int(u)} if u else {}))
