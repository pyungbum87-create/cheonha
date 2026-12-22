"""장수 전용 전투 그림 만들기 (2026-12-22, 런팟 없이 지피티 그림 + 코드)
usage: python3 hero_sheet.py <원본 폴더> <id>
원본(마젠타 배경, 한 줄에 나란히) = <폴더>/{turn,wS,wSE,wE,wNE,wN,mS,mSE,mE,mNE,mN,F,G,H}.png
  turn 5방향 서기 / w* 걷기 키포즈 4 / m* 그 사이 걸음 4 / F 베기 4 / G 휘두르기 3+호령 2 / H 맞음·비틀·무릎·쓰러짐
결과: samguk/battle/anim/<id>.webp+json, src/assets/hero_<id>.js(정지 그림)"""
import cv2, numpy as np, json, sys, os, base64
from sprite_lib import key, split, tone
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(D, '..', '..', '..')); B = 128           # 선 키(px)
SRC, ID = sys.argv[1], sys.argv[2]; W, H, CX, FY = 1400, 1000, 700, 900
def rd(n):
    f = os.path.join(SRC, n + '.png'); return cv2.imdecode(np.fromfile(f, np.uint8), 1) if os.path.exists(f) else None
def body_x(p):   # 아래(발) 쪽이 아니라 몸통 가운데: 허리띠 높이 근처 몸 폭의 중심
    h = p.shape[0]; xs = np.where((p[int(h * .30):int(h * .42), :, 3] > 60).sum(0) > h * .05)[0]; return (xs.min() + xs.max()) / 2
def feet_x(p): xs = np.where((p[-int(p.shape[0] * .10):, :, 3] > 60).any(0))[0]; return (xs.min() + xs.max()) / 2
def head_body(p):   # 무기를 세워 든 자세: 무기 자루를 빼고 허리 높이의 가장 넓은 덩어리 가운데
    row = p[int(p.shape[0] * .55), :, 3] > 60; best, st = (0, 0), None
    for x, v in enumerate(list(row) + [False]):
        if v and st is None: st = x
        elif not v and st is not None: best = max(best, (x - st, (x + st) / 2)); st = None
    return best[1]
def head_x(p): h = p.shape[0]; xs = np.where((p[:int(h * .15), :, 3] > 60).any(0))[0]; return xs.mean()
def place(p, s, cx, dy=0):
    q = cv2.resize(prem(p), None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    c = np.zeros((H, W, 4), np.float32); x = int(round(CX - cx * s)); y = FY - q.shape[0] + dy; c[y:y + q.shape[0], x:x + q.shape[1]] = q; return c
def prem(p): f = p.astype(np.float32); f[..., :3] *= f[..., 3:] / 255; return f
STD = 600.0                                                       # 작업 칸에서 선 키
def clip(frames):
    """같은 동작의 칸들을 함께 자르고 B 크기로 줄인다 → (칸 목록, ax, ay)"""
    a = np.max([f[..., 3] for f in frames], 0) > 20; ys, xs = np.where(a); s = B / STD
    x0, x1, y0, y1 = xs.min() - 6, xs.max() + 7, ys.min() - 6, ys.max() + 7; w, h = int(np.ceil((x1 - x0) * s)), int(np.ceil((y1 - y0) * s)); out = []
    for f in frames:
        g = cv2.resize(f[y0:y1, x0:x1], (w, h), interpolation=cv2.INTER_AREA); al = np.maximum(g[..., 3:], 1e-3); g[..., :3] = g[..., :3] / al * 255; out.append(g.clip(0, 255).astype(np.uint8))
    return out, (CX - x0) * w / (x1 - x0), (FY - y0) * h / (y1 - y0)
def breathe(f, k):    # 숨쉬기: 발을 고정하고 위로 k만큼 늘림
    M = np.float32([[1, 0, 0], [0, 1 + k, -k * FY]]); return cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR)
cfg = json.load(open(os.path.join(SRC, 'cfg.json'))) if os.path.exists(os.path.join(SRC, 'cfg.json')) else {}
turn = split(key(rd('turn')), 5); th = np.mean([p.shape[0] for p in turn]); stand = dict(zip(['S', 'SE', 'E', 'NE', 'N'], [place(p, STD / th, head_x(p)) for p in turn])); C = {}
for d in ['S', 'SE', 'E', 'NE', 'N']:
    P = split(key(rd('w' + d)), 4); s = STD / max(P[1].shape[0], P[3].shape[0]); F = [place(p, s, head_x(p)) for p in P]; m = rd('m' + d)
    if m is not None:
        Q = tone(split(key(m), 4), P); s2 = STD * .99 / np.median([q.shape[0] for q in Q]); G = [place(q, s2, head_x(q)) for q in Q]; F = [x for ab in zip(F, G) for x in ab]
    C['w' + d] = F
C['idle'] = [breathe(stand['SE'], k) for k in (0, .005, .010, .013, .010, .005)]
FF, GG, HH = split(key(rd('F')), 4), split(key(rd('G')), 5), split(key(rd('H')), 4)
sF, sG, sH = [STD / cfg.get(k, v) for k, v in (('hF', FF[3].shape[0]), ('hG', 358), ('hH', 405))]; cx = cfg.get('cx', {})
f = [place(p, sF, cx.get(f'F{i+1}', feet_x(p) if i < 3 else head_x(p))) for i, p in enumerate(FF)]
g = [place(p, sG, cx.get(f'G{i+1}', feet_x(p) if i < 3 else head_body(p))) for i, p in enumerate(GG)]; h = [place(p, sH, cx.get(f'H{i+1}', body_x(p) if i < 3 else p.shape[1] * .45)) for i, p in enumerate(HH)]
A = lambda a, b='': f'{ID}{a}>{ID}{b}'
C[A('', '_atk')] = [f[0], f[1], f[2], f[2]]; C[A('_atk')] = [f[2], f[3]]; C[A('', '_sweep')] = [g[0], g[1], g[2], g[2]]; C[A('_sweep')] = [g[2], f[3]]
C[A('', '_command')] = [g[3], g[4]]; C[A('_command')] = [g[3]]; C[A('', '_hurt')] = [h[0]]; C[A('_hurt')] = [h[0], stand['SE']]; C[A('', '_down')] = [h[0], h[1], h[2], h[3], h[3]]
# 시트: 같은 칸은 한 번만
AW = 2048; cells = []; meta = {}; x = y = rh = 0; seen = {}
for nm, fr in C.items():
    im, ax, ay = clip(fr); rs = []
    for i in im:
        k = i.tobytes()
        if k not in seen:
            hh, ww = i.shape[:2]
            if x + ww > AW: x = 0; y += rh + 2; rh = 0
            seen[k] = [x, y, ww, hh]; cells.append((x, y, i)); x += ww + 2; rh = max(rh, hh)
        rs.append(seen[k])
    meta[nm] = dict(ax=round(ax, 1), ay=round(ay, 1), b=B, n=len(im), f=rs)
S = np.zeros((y + rh, AW, 4), np.uint8)
for cxx, cy, i in cells: S[cy:cy + i.shape[0], cxx:cxx + i.shape[1]] = i
an = os.path.join(ROOT, 'samguk', 'battle', 'anim'); cv2.imwrite(os.path.join(an, ID + '.webp'), S, [cv2.IMWRITE_WEBP_QUALITY, 88]); json.dump(meta, open(os.path.join(an, ID + '.json'), 'w'), separators=(',', ':'))
ix = json.load(open(os.path.join(an, 'index.json')));
if ID not in ix: ix.append(ID); json.dump(ix, open(os.path.join(an, 'index.json'), 'w'))
# 정지 그림 (동작 시트를 못 받았을 때 대신 보임)
st = {'': stand['SE'], '_wS': stand['S'], '_wE': stand['E'], '_wNE': stand['NE'], '_wN': stand['N'], '_atk': f[2], '_sweep': g[2], '_command': g[4], '_hurt': h[0], '_down': h[3]}; js, hf = {}, {}
for k, v in st.items():
    i = clip([v])[0][0]; ok, b = cv2.imencode('.webp', i, [cv2.IMWRITE_WEBP_QUALITY, 84]); js[ID + k] = 'data:image/webp;base64,' + base64.b64encode(b).decode(); hf[ID + k] = round(i.shape[0] / B, 3)
open(os.path.join(ROOT, 'samguk_dev', 'src', 'assets', f'hero_{ID}.js'), 'w').write(f'// {ID} 정지 그림(자동 생성: tools/hero/hero_sheet.py). 손으로 고치지 않는다\nObject.assign(CHA, {json.dumps(js)}); Object.assign(CHAF, {json.dumps(hf)});\n')
print('sheet', S.shape, os.path.getsize(os.path.join(an, ID + '.webp')) // 1024, 'KB', {k: v['n'] for k, v in meta.items()})
