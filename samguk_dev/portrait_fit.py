"""새로 그린 초상을 지금 초상들(누런 종이, 목판 느낌, 꽉 찬 화면)과 같은 결로 맞춰 256×256 으로 넣는다.
python3 portrait_fit.py 그림폴더 id=파일[:위쪽여백%] ...   → samguk/portraits/<id>.webp"""
import sys, os
import numpy as np
from PIL import Image
PAPER = np.array([228, 196, 160], float); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../samguk/portraits/')
def fit(path, out, up=3, zoom=.94, tone=.84):
  """지금 초상을 1번 참고로 주고 그린 그림(이미 누런 종이·목판 결)이라 종이색과 채도만 맞추고 조금 당긴다"""
  a = np.asarray(Image.open(path).convert('RGB').resize((768, 768), Image.LANCZOS), float)
  edge = max((np.median(a[20:170, q].reshape(-1, 3), 0) for q in (slice(20, 110), slice(-110, -20))), key=lambda v: v.sum())   # 얼룩 없는 쪽 종이
  r = a / edge; g = r.mean(-1, keepdims=True); r = g + (r - g) * tone; w = int(768 * zoom); x = (768 - w) // 2; y = max(0, min(768 - w, int((768 - w) * up / 10))); r = r[y:y + w, x:x + w]
  rng = np.random.default_rng(7); im = r * PAPER * (1 + .022 * rng.normal(0, 1, (w, w)))[..., None]
  Image.fromarray(np.clip(im, 0, 255).astype('uint8')).resize((256, 256), Image.LANCZOS).save(OUT + out + '.webp', quality=86)
for t in sys.argv[2:]:
  i, f = t.split('='); f, _, u = f.partition(':'); fit(f'{sys.argv[1]}/{f}.png', i, **({'up': int(u)} if u else {}))
