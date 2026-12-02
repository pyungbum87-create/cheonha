import sys, numpy as np
from PIL import Image
# split.py sheet.png base.png outprefix names(4, comma) [mode=walk|act]
sheet,base,pre,names=sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[4].split(',')
mode=sys.argv[5] if len(sys.argv)>5 else 'walk'
def alpha(im):
    a=np.array(im.convert('RGB')).astype(int); r,g,b=a[...,0],a[...,1],a[...,2]
    key=np.clip((np.minimum(r,b)-g-95)/60,0,1)*((r>150)&(b>150))   # 마젠타 정도
    al=(1-key)*255
    rgb=a.copy(); m=key>0; # 색 번짐 제거
    rgb[...,0]=np.where(m,np.minimum(r,g+ (r-g)*(1-key)),r); rgb[...,2]=np.where(m,np.minimum(b,g+(b-g)*(1-key)),b)
    out=np.dstack([rgb,al]).astype(np.uint8); return Image.fromarray(out,'RGBA')
import scipy.ndimage as ndi
def bbox(im):
    a=np.array(im)[...,3]>40
    lab,n=ndi.label(a)
    if n==0: return None
    sz=ndi.sum(a,lab,range(1,n+1)); big=max(sz)
    keep=np.isin(lab,[i+1 for i,v in enumerate(sz) if v>=big*0.02])  # 큰 덩어리(무기 조각 포함)만
    ys,xs=np.where(keep); return (xs.min(),ys.min(),xs.max()+1,ys.max()+1)
B=alpha(Image.open(base)); bh=bbox(B)[3]-bbox(B)[1]
S=Image.open(sheet); W,H=S.size; Al=alpha(S)
qs=[(0,0,W//2,H//2),(W//2,0,W,H//2),(0,H//2,W//2,H),(W//2,H//2,W,H)]
crops=[]
for q in qs:
    c=Al.crop(q); bb=bbox(c)
    # 가장 큰 덩어리만 (잡티 제거)
    crops.append(c.crop(bb) if bb else None)
hs=[c.height for c in crops if c]
area=lambda im:(np.array(im.crop(bbox(im)))[...,3]>40).sum()
import os
if mode=='walk': s=bh/np.mean(hs[:4]); open(pre+'_scale.txt','w').write(str(s))
elif os.path.exists(pre+'_scale.txt'): s=float(open(pre+'_scale.txt').read())  # 같은 2x2 칸 크기 → 걷기 시트와 같은 배율
else: s=float(np.sqrt(area(B)/np.median([area(c) for c in crops if c])))
for c,n in zip(crops,names):
    if not c: print('EMPTY',n); continue
    r=c.resize((max(1,round(c.width*s)),max(1,round(c.height*s))),Image.LANCZOS)
    r.save(f'{pre}_{n}.png'); print(n,r.size)
