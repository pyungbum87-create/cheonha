# 사용: stitch.py 출력파일 타일크기 가로칸 세로칸 원본가로 원본세로 [최종크기]
import sys, glob, os
from PIL import Image
out, t, cols, rows, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
final = int(sys.argv[7]) if len(sys.argv) > 7 else 0
files = sorted(glob.glob('/tmp/claude-tool-results/*/*.png'), key=os.path.getmtime)[-cols*rows:]
img = Image.new('RGB', (W, H))
k = 0
for r in range(rows):
    for c in range(cols):
        tile = Image.open(files[k]).convert('RGB'); k += 1
        img.paste(tile.crop((0, 0, min(t, W - c*t), min(t, H - r*t))), (c*t, r*t))
if final: img = img.resize((final, int(final * H / W)), Image.LANCZOS)
img.save(out, quality=88)
print(out, img.size)
