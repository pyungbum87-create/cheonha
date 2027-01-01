"""한 명씩 그린 병사 그림을 병종 그림(384×384, 앞 1명 + 뒤 2명)으로 합친다.
한 장에 셋을 그리게 하면 손발이 늘어나므로 꼭 한 명씩 그려서 손 2·발 2·무기를 세고 합친다(2026-12-31 사장님 지적).
python3 unit_card.py 앞.png 뒤왼쪽.png 뒤오른쪽.png 결과.webp"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
PAPER = np.array([232, 203, 166], float)   # 다른 병종 그림의 종이색(가운데값)
SAT = .62
def cut(path):
  a = np.asarray(Image.open(path).convert('RGB').resize((768, 768), Image.LANCZOS), float)
  edge = np.median(np.concatenate([a[:60].reshape(-1, 3), a[:, :50].reshape(-1, 3), a[:, -50:].reshape(-1, 3)]), 0)
  d = np.abs(a - edge).max(-1); near = d < 26
  lab, n = nd.label(near); rim = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}; out = np.isin(lab, list(rim)); fy = np.where(~out)[0]; low = fy.min() + (fy.max() - fy.min()) * .62
  for i, s in enumerate(nd.sum(near, lab, range(1, n + 1))):   # 다리 사이처럼 갇힌 종이만 비운다. 얼굴은 종이색과 비슷해도 남긴다
    if i + 1 not in rim and s > 1500 and np.where(lab == i + 1)[0].mean() > low: out |= lab == i + 1
  body = nd.binary_opening(~out, iterations=1); L, n = nd.label(body); s = nd.sum(body, L, range(1, n + 1)); k = int(np.argmax(s)) + 1
  m = L == k; ys, xs = np.where(m)
  for i in range(1, n + 1):   # 발밑 그림자는 남기고 먼지는 지운다
    if i != k and s[i - 1] > 120:
      yy, xx = np.where(L == i)
      if yy.mean() > ys.max() - 110 and xx.min() > xs.min() - 70 and xx.max() < xs.max() + 70: m |= L == i
  al = nd.gaussian_filter(m.astype(float), .8)
  r = np.clip(a / edge, 0, 1.12); g = r.mean(-1, keepdims=True); r = g + (r - g) * SAT
  return np.clip(r * PAPER, 0, 255), al, (xs.min(), ys.min(), xs.max(), ys.max())
def put(base, src, h, cx, foot, fade):
  rgb, al, (x0, y0, x1, y1) = src; k = h / (y1 - y0); S = round(768 * k)
  R = np.asarray(Image.fromarray(rgb.astype('uint8')).resize((S, S), Image.LANCZOS), float); A = np.asarray(Image.fromarray((al * 255).astype('uint8')).resize((S, S), Image.LANCZOS), float)[..., None] / 255
  R = R * (1 - fade) + PAPER * fade; ox = round(cx - (x0 + x1) / 2 * k); oy = round(foot - y1 * k); H, W = base.shape[:2]
  X0, Y0, X1, Y1 = max(0, ox), max(0, oy), min(W, ox + S), min(H, oy + S); s = np.s_[Y0 - oy:Y1 - oy, X0 - ox:X1 - ox]
  base[Y0:Y1, X0:X1] = base[Y0:Y1, X0:X1] * (1 - A[s]) + R[s] * A[s]
def card(front, left, right, out, h=560, back=430, dx=235):
  N = 768; rng = np.random.default_rng(7); t = nd.gaussian_filter(rng.normal(0, 1, (N, N)), 14); t = t / t.std() * .9 + rng.normal(0, 1.2, (N, N)); b = PAPER + t[..., None]
  put(b, cut(left), back, N / 2 - dx, 610, .42); put(b, cut(right), back, N / 2 + dx, 610, .42); put(b, cut(front), h, N / 2, 690, 0)
  Image.fromarray(np.clip(b, 0, 255).astype('uint8')).resize((384, 384), Image.LANCZOS).save(out, quality=88)
if __name__ == '__main__': card(*sys.argv[1:5], **{k: int(v) for k, v in (x.split('=') for x in sys.argv[5:])})
