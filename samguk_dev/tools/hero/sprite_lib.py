"""그림 공통 도구: 마젠타 배경 지우기(key) · 칸 나누기(split) · 밝기 맞춤(tone)"""
import cv2, numpy as np
SAT, VAL = 1.28, 1.16
def key(img):
    f = img.astype(np.float32); m = np.minimum(f[..., 2], f[..., 0]) - f[..., 1]; a = 1 - np.clip((m - 40) / 130, 0, 1)
    c = np.clip((f - (1 - a[..., None]) * np.array([255, 0, 255], np.float32)) / np.maximum(a, .05)[..., None], 0, 255)
    ex = np.maximum(0, np.minimum(c[..., 0], c[..., 2]) - c[..., 1] * 1.05); c[..., 0] -= ex; c[..., 2] -= ex
    # 전장 바닥이 어두워 옷 색이 죽지 않게 채도·밝기를 조금 올린다
    hsv = cv2.cvtColor((c / 255).astype(np.float32), cv2.COLOR_BGR2HSV); hsv[..., 1] = np.clip(hsv[..., 1] * SAT, 0, 1); hsv[..., 2] = np.clip(hsv[..., 2] * VAL, 0, 1); c = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR) * 255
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
def tone(q, ref):     # 따로 그려 온 칸의 밝기·색을 기준 칸에 맞춘다(걸을 때 깜빡임 방지)
    lab = lambda x: cv2.cvtColor((x[..., :3] / 255).astype(np.float32), cv2.COLOR_BGR2LAB); sel = lambda ps: np.concatenate([lab(p)[p[..., 3] > 240] for p in ps]); a, b = sel(q), sel(ref); k = np.clip(b.std(0) / a.std(0), .8, 1.25); o = []
    for p in q: g = cv2.cvtColor(((lab(p) - a.mean(0)) * k + b.mean(0)).astype(np.float32), cv2.COLOR_LAB2BGR) * 255; o.append(np.dstack([g, p[..., 3].astype(np.float32)]).clip(0, 255).astype(np.uint8))
    return o
