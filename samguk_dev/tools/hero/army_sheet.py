"""병사 앞·뒤 서기와 공격 칸을 동작 시트에 더한다 (2026-12-22)
usage: python3 army_sheet.py <그림.png> <m_aspear 등> [폭 배율]
그림 = 마젠타 배경, 2줄 × 4칸: 윗줄 뒷모습(위쪽을 봄) / 아랫줄 앞모습. 칸 = 서기 · 젖힘 · 침 · 거둠 (궁병: 서기 · 시위 메김 · 당김 · 놓음)
더하는 동작: sN·sS(서기 1칸), aN·aS(젖힘·침·거둠 3칸)"""
import sys, os, json, cv2, numpy as np
from sprite_lib import key, split, tone
from PIL import Image
SRC, K = sys.argv[1:3]; WK = float(sys.argv[3]) if len(sys.argv) > 3 else 1  # 폭 배율(그림이 뚱뚱하게 나왔을 때)
AN = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'samguk', 'battle', 'anim'))
J = json.load(open(f'{AN}/{K}.json')); S = np.array(Image.open(f'{AN}/{K}.webp').convert('RGBA'))[..., [2, 1, 0, 3]]
NEW = ('sN', 'aN', 'sS', 'aS')
if 'sN' in J:                                       # 다시 돌릴 때: 앞서 더한 줄은 걷어 낸다
    y0 = min(J[n]['f'][0][1] for n in NEW); S = S[:y0]
    for n in NEW: del J[n]
def top(p):                                         # 투구 꼭대기(창·칼처럼 가는 것은 뺀다)
    h, w = p.shape[:2]
    for y in range(h):
        run = best = 0
        for v in p[y, :, 3] > 90: run = run + 1 if v else 0; best = max(best, run)
        if best > h * .085: return y
def cx(p): h = p.shape[0]; xs = np.where(p[int(h * .55):, :, 3] > 90)[1]; return float(np.median(xs))
ref = {d: [S[y:y + h, x:x + w] for x, y, w, h in J['w' + d]['f']] for d in 'NS'}; B = J['wN']['b']
img = cv2.imdecode(np.fromfile(SRC, np.uint8), 1); half = img.shape[0] // 2; out = {}
for r, d in enumerate('NS'):
    P = split(key(img[half * r:half * (r + 1)]), 4); body = np.median([f.shape[0] - top(f) for f in ref[d]]); s = body / (P[0].shape[0] - top(P[0]))
    P = tone(P, ref[d]); Q = []
    for p in P:
        f = p.astype(np.float32); f[..., :3] *= f[..., 3:] / 255; q = cv2.resize(f, None, fx=s * WK, fy=s, interpolation=cv2.INTER_AREA); a = np.maximum(q[..., 3:], 1e-3); q[..., :3] = q[..., :3] / a * 255; Q.append(q.clip(0, 255).astype(np.uint8))
    out['s' + d] = Q[:1]; out['a' + d] = Q[1:]
y = S.shape[0] + 2; x = rh = 0; cells = []
for nm, F in out.items():
    ax, up = max(cx(q) for q in F) + 2, max(q.shape[0] for q in F) + 2; w = int(np.ceil(max(q.shape[1] - cx(q) for q in F) + ax)) + 2; rs = []
    for q in F:
        if x + w > S.shape[1]: x = 0; y += rh + 2; rh = 0
        c = np.zeros((up, w, 4), np.uint8); x0 = int(round(ax - cx(q))); c[up - q.shape[0]:, x0:x0 + q.shape[1]] = q; cells.append((x, y, c)); rs.append([x, y, w, up]); x += w + 2; rh = max(rh, up)
    J[nm] = dict(ax=round(ax, 1), ay=up - 1, b=B, n=len(F), f=rs)
O = np.zeros((y + rh, S.shape[1], 4), np.uint8); O[:S.shape[0]] = S
for X, Y, c in cells: O[Y:Y + c.shape[0], X:X + c.shape[1]] = c
cv2.imwrite(f'{AN}/{K}.webp', O, [cv2.IMWRITE_WEBP_QUALITY, 90]); json.dump(J, open(f'{AN}/{K}.json', 'w'), separators=(',', ':')); print(K, O.shape, os.path.getsize(f'{AN}/{K}.webp') // 1024, 'KB')
