"""그림 공통 도구: 마젠타 배경 지우기(key) · 칸 나누기(split 한 줄 · grid 여러 줄) · 밝기 맞춤(tone)"""
import cv2, numpy as np
SAT, VAL = 1.28, 1.16
def key(img):
    f = img.astype(np.float32); m = np.minimum(f[..., 2], f[..., 0]) - f[..., 1]; a = 1 - np.clip((m - 40) / 130, 0, 1)
    c = np.clip((f - (1 - a[..., None]) * np.array([255, 0, 255], np.float32)) / np.maximum(a, .05)[..., None], 0, 255)
    ex = np.maximum(0, np.minimum(c[..., 0], c[..., 2]) - c[..., 1] * 1.05); c[..., 0] -= ex; c[..., 2] -= ex
    # 전장 바닥이 어두워 옷 색이 죽지 않게 채도·밝기를 조금 올린다 (흰옷은 분홍, 진한 색은 형광처럼 되지 않게 채도는 가운데만)
    hsv = cv2.cvtColor((c / 255).astype(np.float32), cv2.COLOR_BGR2HSV); hsv[..., 1] = np.clip(hsv[..., 1] * (1 + (SAT - 1) * np.clip((hsv[..., 1] - .15) / .15, 0, 1) * np.clip((.9 - hsv[..., 1]) / .4, 0, 1)), 0, 1); hsv[..., 2] = np.clip(hsv[..., 2] * VAL, 0, 1); c = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR) * 255
    return np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8)
def split(rgba, n):
    k, lab, st, cen = cv2.connectedComponentsWithStats((rgba[..., 3] > 40).astype(np.uint8), 8)
    ids = sorted(sorted(range(1, k), key=lambda i: -st[i, 4])[:n], key=lambda i: cen[i][0]); own = {i: i for i in ids}
    for i in range(1, k):
        if i not in own and st[i, 4] >= 30: own[i] = min(ids, key=lambda j: max(0, st[j, 0] - st[i, 0] - st[i, 2], st[i, 0] - st[j, 0] - st[j, 2]))
    out = []
    for j in ids:
        m = np.isin(lab, [i for i, v in own.items() if v == j]); im = rgba.copy(); im[~m] = 0; ys, xs = np.where(m); out.append(im[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return out
def grid(rgba, rows):  # 여러 줄 그림: 큰 덩어리 sum(rows)개를 발 높이로 줄, 가로 위치로 칸을 정하고 떨어진 조각은 가장 가까운 인물에 붙인다
    n, lab, st, cen = cv2.connectedComponentsWithStats((rgba[..., 3] > 40).astype(np.uint8), 8); N = sum(rows)
    big = sorted(range(1, n), key=lambda i: -st[i, 4])[:N + 1]
    if len(big) > N:
        if st[big[N], 4] > st[big[N - 1], 4] * .6: raise SystemExit(f'인물 수가 {N}보다 많아 보임')
        big = big[:N]
    if st[big[-1], 4] < st[big[0], 4] * .25: raise SystemExit(f'인물이 서로 붙었거나 모자람 (가장 작은 덩어리 {st[big[-1], 4]} / 가장 큰 {st[big[0], 4]})')
    B = lambda i: st[i, 1] + st[i, 3]; own = {i: [i] for i in big}; gap = lambda i, j, a, w: max(0, st[j, a] - st[i, a] - st[i, w], st[i, a] - st[j, a] - st[j, w])
    for i in range(1, n):
        if i not in own and st[i, 4] >= 30: own[min(big, key=lambda j: np.hypot(gap(i, j, 0, 2), gap(i, j, 1, 3)))].append(i)
    big.sort(key=B); out = []; k = 0
    for c in rows:
        row = []
        for j in sorted(big[k:k + c], key=lambda i: cen[i][0]): m = np.isin(lab, own[j]); im = rgba.copy(); im[~m] = 0; ys, xs = np.where(m); row.append(im[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
        out.append(row); k += c
    return out
def tone(q, ref):     # 따로 그려 온 칸의 밝기·색을 기준 칸에 맞춘다(걸을 때 깜빡임 방지)
    lab = lambda x: cv2.cvtColor((x[..., :3] / 255).astype(np.float32), cv2.COLOR_BGR2LAB); sel = lambda ps: np.concatenate([lab(p)[p[..., 3] > 240] for p in ps]); a, b = sel(q), sel(ref); k = np.clip(b.std(0) / a.std(0), .8, 1.25); o = []
    for p in q: g = cv2.cvtColor(((lab(p) - a.mean(0)) * k + b.mean(0)).astype(np.float32), cv2.COLOR_LAB2BGR) * 255; o.append(np.dstack([g, p[..., 3].astype(np.float32)]).clip(0, 255).astype(np.uint8))
    return o
