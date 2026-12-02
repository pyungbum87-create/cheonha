# 사용: cut_grid.py 소스png 열 행 이름1,이름2,... (빈 이름은 건너뜀)
import sys, os
from PIL import Image
import numpy as np
src, cols, rows, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(',')
im = Image.open(src).convert('RGBA'); a = np.asarray(im).astype(np.float32); R,G,B = a[...,0],a[...,1],a[...,2]
k = np.clip((G-np.maximum(R,B)-40)/60,0,1); a[...,1] -= np.clip(G-np.maximum(R,B),0,None)*0.85*(k<1); a[...,3]=(1-k)*255
out = Image.fromarray(np.clip(a,0,255).astype(np.uint8)); W,H = out.size; cw,ch = W/cols, H/rows
for i,n in enumerate(names):
    if not n: continue
    c,r = i%cols, i//cols
    cell = out.crop((int(c*cw),int(r*ch),int((c+1)*cw),int((r+1)*ch))); bb = cell.getbbox(); cell = cell.crop(bb)
    s = 180/max(cell.size); cell = cell.resize((max(1,int(cell.width*s)),max(1,int(cell.height*s))), Image.LANCZOS)
    cell.save(f'src/tex/icons/prize_{n}.webp', quality=80, method=6)
print('ok', len([n for n in names if n]))
