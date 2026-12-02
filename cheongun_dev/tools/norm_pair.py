# 런팟 짝 정규화: 시작·끝 그림을 같은 캔버스·같은 몸 크기·같은 발 위치로 맞춤
import sys,numpy as np,re,json
from PIL import Image
from scipy import ndimage
A='/home/claude/art_test/'
F=json.loads(re.search(r'const CHAF = (\{.*?\});',open(A+'cha.js').read(),re.S).group(1))
def load(k):
    im=Image.open(f'{A}spr_{k}.png').convert('RGBA'); return im.crop(im.getbbox())
def core_area(im):
    m=np.asarray(im)[...,3]>128; m=ndimage.binary_erosion(m,iterations=max(2,im.height//80)); return m.sum()
def feet_x(im):
    a=np.asarray(im)[...,3]>128; h=a.shape[0]; rows=a[int(h*0.85):]; xs=np.where(rows.any(0))[0]; return (xs.min()+xs.max())/2 if len(xs) else a.shape[1]/2
def pair(ka,kb,W=640,H=640,size=0.62):
    a,b=load(ka),load(kb)
    # 크기: 두 그림의 몸통 면적이 같아지게 (가는 무기는 깎아서 제외)
    sa=H*size/a.height; a2=a.resize((round(a.width*sa),round(a.height*sa)),Image.LANCZOS)
    r=(core_area(a2)/max(1,core_area(b)))**0.5; b2=b.resize((max(1,round(b.width*r)),max(1,round(b.height*r))),Image.LANCZOS)
    out=[]
    for im in (a2,b2):
        c=Image.new('RGB',(W,H),(255,0,255)); fx=feet_x(im); x=int(W/2-fx); y=int(H*0.92-im.height); c.paste(im,(x,y),im); out.append(c)
    return out,r
if __name__=='__main__':
    for p in sys.argv[1:]:
        a,b=p.split(':'); (A_,B_),r=pair(a,b); print(p,round(r,3))
