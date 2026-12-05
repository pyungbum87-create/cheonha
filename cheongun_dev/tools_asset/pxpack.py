"""pixelfx 그림 묶음(png+json) → 게임용 작은 묶음. 2장마다 1장(15fps), 빈 테두리 잘라 격자로, webp. 기준점 = 첫 장 섬광의 무게중심."""
import json, sys, numpy as np
from PIL import Image
def pack(src, dst, step=2, maxn=28, cols=7):
    J = json.load(open(src + '.json')); S = Image.open(src + '.png').convert('RGBA')
    fr = [S.crop((f['frame']['x'], f['frame']['y'], f['frame']['x'] + f['frame']['w'], f['frame']['y'] + f['frame']['h'])) for f in J['frames']][::step][:maxn]
    fr = [f for f in fr]; bb = None
    for f in fr:
        b = f.getbbox()
        if b: bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
    a0 = np.array(fr[0]).astype(float); w = a0[..., 3] * a0[..., :3].mean(-1); ys, xs = np.mgrid[0:a0.shape[0], 0:a0.shape[1]]
    cx, cy = (xs * w).sum() / w.sum(), (ys * w).sum() / w.sum()
    fr = [f.crop(bb) for f in fr]; fw, fh = fr[0].size; rows = (len(fr) + cols - 1) // cols
    sh = Image.new('RGBA', (fw * cols, fh * rows))
    for i, f in enumerate(fr): sh.paste(f, ((i % cols) * fw, (i // cols) * fh))
    sh.save(dst + '.webp', quality=85, method=6)
    meta = {"n": len(fr), "fw": fw, "fh": fh, "cols": cols, "fps": 30 / step, "ax": round((cx - bb[0]) / fw, 3), "ay": round((cy - bb[1]) / fh, 3), "srcw": J['frames'][0]['frame']['w']}
    json.dump(meta, open(dst + '.json', 'w')); print(dst, meta, sh.size)
for k in sys.argv[1:]: pack('/tmp/pxo/' + k, '/home/claude/m1/fx/' + k)
