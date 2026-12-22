"""장수 전용 전투 그림 만들기 (2026-12-22, 런팟 없이 지피티 그림 + 코드)
usage: python3 hero_sheet.py <원본 폴더> <id>
원본(마젠타 배경)은 두 방식 중 하나
  3장: <폴더>/{A,B,C}.png  A = 5줄(아래·오른아래·오른쪽·오른위·위)×5칸(서기 + 걷기 키포즈 4), B = 5줄×4칸(사이 걸음), C = 4·5·4칸(F / G / H)
  14장: <폴더>/{turn,wS,wSE,wE,wNE,wN,mS,mSE,mE,mNE,mN,F,G,H}.png (한 줄에 나란히)
  turn 5방향 서기 / w* 걷기 키포즈 4 / m* 그 사이 걸음 4 / F 베기 4 / G 휘두르기 3+호령 2 / H 맞음·비틀·무릎·쓰러짐
결과: samguk/battle/anim/<id>.webp+json (정지 그림도 "=<자세>" 칸으로 같이 들어감 → 게임의 HeroArt.still이 꺼내 씀)"""
import cv2, numpy as np, json, sys, os
import sprite_lib
from sprite_lib import key, split, grid, tone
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
def head_x(p): h = p.shape[0]; a, b = cfg.get('hx', (0, .15)); xs = np.where((p[int(h * a):int(h * b), :, 3] > 60).any(0))[0]; return xs.mean()   # hx: 긴 깃털 때문에 머리 가운데가 밀리면 높이 범위를 얼굴로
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
if 'sat' in cfg: sprite_lib.SAT = cfg['sat']     # 갈색 옷이 붉어 보이는 장수는 채도를 덜 올린다
DIRS = ['S', 'SE', 'E', 'NE', 'N']; med = lambda ps: float(np.median([p.shape[0] for p in ps])); C = {}
if rd('A') is not None:     # 3장 방식: 한 장 안에서는 크기가 같으므로 장마다 배율 하나
    a = grid(key(rd('A')), [5] * 5); m = grid(key(rd('B')), [cfg.get('bn', 4)] * 5) if rd('B') is not None else None; bc = cfg.get('bcols'); m = [[r[i] for i in bc] for r in m] if m and bc else m;   # B를 5칸으로 그려 온 경우 쓸 칸 고르기
    ci = rd('C'); FF, GG, HH = grid(key(ci), [4, 5, 4]); want = ci.shape[0] * .218; hC = FF[3].shape[0]; hC = hC if abs(hC / want - 1) < .15 else want
    ref = [p for r in a for p in r]; hA = med(ref); turn = [r[0] for r in a]; walk = [r[1:] for r in a]; sW = [STD / hA] * 5; th = hA
    if m: q = iter(tone([p for r in m for p in r], ref)); hB = med([p for r in m for p in r]); mid = [[next(q) for _ in r] for r in m]; sM = [STD / hB] * 5
    else: mid = None
    q = iter(tone(FF + GG + HH, ref)); FF, GG, HH = [[next(q) for _ in r] for r in (FF, GG, HH)]; sF = sG = sH = STD / cfg.get('hC', hC)
else:
    turn = split(key(rd('turn')), 5); th = np.mean([p.shape[0] for p in turn]); walk = [split(key(rd('w' + d)), 4) for d in DIRS]; sW = [STD / max(P[1].shape[0], P[3].shape[0]) for P in walk]
    mid = [tone(split(key(rd('m' + d)), 4), P) for d, P in zip(DIRS, walk)] if rd('mS') is not None else None; sM = [STD * .99 / med(Q) for Q in mid] if mid else None
    FF, GG, HH = split(key(rd('F')), 4), split(key(rd('G')), 5), split(key(rd('H')), 4); sF, sG, sH = [STD / cfg.get(k, v) for k, v in (('hF', FF[3].shape[0]), ('hG', 358), ('hH', 405))]
STEP = [1, .82, .76, .82, 1]     # 보폭 줄이기(방향별): 2026-12-22 사장님 "발이 넓게 걷는다" → 허리 아래를 가운데로 모음
def narrow(f, k):
    if k >= 1: return f
    y = np.arange(H, dtype=np.float32); t = np.clip((y - (FY - STD * .50)) / (STD * .38), 0, 1); s = 1 - (1 - k) * t * t * (3 - 2 * t); X, Y = np.meshgrid(np.arange(W, dtype=np.float32), y)
    return cv2.remap(f, CX + (X - CX) / s[:, None], Y, cv2.INTER_LINEAR)
stand = {d: place(p, STD / th, head_x(p)) for d, p in zip(DIRS, turn)}
for n, d in enumerate(DIRS):
    F = [place(p, sW[n], head_x(p)) for p in walk[n]]
    if mid: F = [x for ab in zip(F, [place(q, sM[n], head_x(q)) for q in mid[n]]) for x in ab]
    C['w' + d] = [narrow(x, cfg.get('step', STEP)[n]) for x in F]
C['idle'] = [breathe(stand['SE'], k) for k in (0, .005, .010, .013, .010, .005)]
cx = cfg.get('cx', {})
f = [place(p, sF, cx.get(f'F{i+1}', feet_x(p) if i < 3 else head_x(p))) for i, p in enumerate(FF)]
g = [place(p, sG, cx.get(f'G{i+1}', feet_x(p) if i < 3 else head_body(p))) for i, p in enumerate(GG)]; h = [place(p, sH, cx.get(f'H{i+1}', body_x(p) if i < 3 else p.shape[1] * .45)) for i, p in enumerate(HH)]
A = lambda a, b='': f'{ID}{a}>{ID}{b}'
C[A('', '_atk')] = [f[0], f[1], f[2], f[2]]; C[A('_atk')] = [f[2], f[3]]; C[A('', '_sweep')] = [g[0], g[1], g[2], g[2]]; C[A('_sweep')] = [g[2], f[3]]
C[A('', '_command')] = [g[3], g[4]]; C[A('_command')] = [g[3]]; C[A('', '_hurt')] = [h[0]]; C[A('_hurt')] = [h[0], stand['SE']]; C[A('', '_down')] = [h[0], h[1], h[2], h[3], h[3]]
for k, v in {'': stand['SE'], '_wS': stand['S'], '_wE': stand['E'], '_wNE': stand['NE'], '_wN': stand['N'], '_atk': f[2], '_sweep': g[2], '_command': g[4], '_hurt': h[0], '_down': h[3]}.items(): C['=' + k] = [v]   # 정지 그림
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
def enlist(path, pre, name):   # 게임의 전용 그림 명단에 이름 추가
    f = os.path.join(ROOT, 'samguk_dev', path); t = open(f).read(); i = t.index(pre) + len(pre); q = t[i]; j = t.index(q, i + 1); L = t[i + 1:j].split()
    if name not in L: open(f, 'w').write(t[:i + 1] + ' '.join(L + [name]) + t[j:])
enlist('src/render/hero_art.js', 'OWN = new Set(', ID); enlist('strategy/src/js/13_battle_plan_rt.js', 'own: new Set(', ID[1:])
print('sheet', S.shape, os.path.getsize(os.path.join(an, ID + '.webp')) // 1024, 'KB', {k: v['n'] for k, v in meta.items()})
