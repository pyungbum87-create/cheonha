# 사용: stitch.py 출력파일 타일크기 가로칸 세로칸 원본가로 원본세로 [최종크기]
import sys, glob, os
from PIL import Image
out, t, cols, rows, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
final = int(sys.argv[7]) if len(sys.argv) > 7 else 0
files = os.environ['FILES'].split(',') if os.environ.get('FILES') else sorted(glob.glob('/tmp/claude-tool-results/*/*.png'), key=os.path.getmtime)[-cols*rows:]  # FILES=캡처 순서대로(같은 시각 저장 시 순서 보장)
img = Image.new('RGB', (W, H))
k = 0
for r in range(rows):
    for c in range(cols):
        tile = Image.open(files[k]).convert('RGB'); k += 1
        th = tile.height  # 타일 세로 크기는 캡처한 그대로(가로 t와 다를 수 있음)
        img.paste(tile.crop((0, 0, min(t, W - c*t), min(th, H - r*th))), (c*t, r*th))
# 타일 경계 한 줄(캡처 가장자리 번짐) 메우기 (seam)
import numpy as np
a = np.asarray(img).astype(np.float32)
for r in range(1, rows):
    y = r * th - 1
    if 0 < y < H - 1: a[y] = (a[y - 1] + a[y + 1]) / 2
img = Image.fromarray(a.clip(0, 255).astype(np.uint8))
if final: img = img.resize((final, int(final * H / W)), Image.LANCZOS)
img.save(out, quality=88)
print(out, img.size)
