import cv2,numpy as np,json,re,os,sys
sys.path.insert(0,'/home/claude/art_test'); import strip
from PIL import Image
A='/home/claude/art_test/'
F=json.loads(re.search(r'const CHAF = (\{.*?\});',open(A+'cha.js').read(),re.S).group(1))
J=json.load(open('/home/claude/rp/jobs.json'))
NOGREEN={'gcheol','gkang','ghan','gbaek','gyun','gmuk','gwi','gjin','hero','hero2','hero3','hero4','hero5','hero6','cspear','thug','bandit','brute','chief','wolf'}
TGTM=56; TGT=96; CAN=640; FEETY=0.92*CAN
def ch(k):  # 캐릭터 이름
    for p in ['gcheol','gkang','ghan','gbaek','gyun','gmuk','gwi','gjin','hero2','hero3','hero4','hero5','hero6','hero','cspear','cshield','thug','bandit','brute','chief','wolf','nk','m_aspear','m_espear','m_ashield','m_eshield','m_earcher','m_ecav','m_aarcher','m_acav','n_harch','n_lcav','n_hcav','row','sail_t','sail_e','pennant_a','banner_e']:
        if k==p or k.startswith(p+'_'): return p
    return k
from PIL import Image as _I
def fac(k,seen=()):
    if k in F: return F[k]
    c=ch(k)
    if k==c or k[len(c):] in ('_wS','_wSE','_wE','_wNE','_wN'): return 1.0
    for j in J:   # 파생 자세: 그 자세로 가는 영상의 크기 비율로 계산
        if j['b']==k and j['a']!=k and j['a'] not in seen:
            fa=fac(j['a'],seen+(k,))
            if fa is not None: return _bh(k)*j['r']/(0.62*640)*fa
    return None
def _bh(k):
    im=_I.open(f'/home/claude/art_test/spr_{k}.png').convert('RGBA'); return im.crop(im.getbbox()).height
def _ah(k): return _bh(k)
def key(f,tight=False):
    if tight:
        a=f.astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
        al=1-np.clip((np.minimum(r,b)-g-80)/60,0,1)*((r>140)&(b>140))
        C=a.copy(); sp=np.clip(np.minimum(C[...,0],C[...,2])-C[...,1],0,None)*(1-al); C[...,0]-=sp; C[...,2]-=sp
        return np.dstack([np.clip(C,0,255),al*255]).astype(np.uint8)
    a=f.astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    m=np.minimum(r,b)-g                      # 마젠타 정도
    al=np.clip(1-(m-40)/110,0,1); al[(r>200)&(b>200)&(g<90)]=0
    A3=np.maximum(al,0.05)[...,None]; M=np.array([255,0,255.])
    C=a.copy()                               # 분홍 번짐만 회색 쪽으로 (초록으로 넘어가지 않게)
    C=np.clip(C,0,255); sp=np.minimum(C[...,0],C[...,2])-C[...,1]; fix=sp>0
    C[...,0]=np.where(fix,C[...,0]-sp,C[...,0]); C[...,2]=np.where(fix,C[...,2]-sp,C[...,2])
    return np.dstack([C,al*255]).astype(np.uint8)
def frames(i):
    c=cv2.VideoCapture(f'/home/claude/rp/out/{i:03d}.mp4'); fr=[]
    while True:
        ok,f=c.read()
        if not ok: break
        fr.append(cv2.cvtColor(f,cv2.COLOR_BGR2RGB))
    return fr
def pick(j,n):
    if j['kind']=='반복': return list(range(0,32,4))   # 8장 (마지막=처음이라 32 제외)
    return [int(round(x)) for x in np.linspace(0,n-1,6)]
def clip(j):
    fa=fac(j['a'])
    if fa is None: return None
    fr=frames(j['i'])
    if len(fr)<20: return None
    tg=TGTM if ch(j['a']).startswith(('m_','n_')) else TGT
    base_px=j.get('bpx',0.62*CAN/fa); s=tg/base_px
    idx=pick(j,len(fr)); ims=[]
    for k in idx:
        im=key(fr[k],tight=ch(j['a']).startswith('g'))
        if ch(j['a']) in NOGREEN:  # 영상 압축(색 번짐)으로 생긴 초록 기운 제거 — 초록 옷이 없는 인물만
            c=im[...,:3].astype(int); mx=np.maximum(c[...,0],c[...,2]); c[...,1]=np.minimum(c[...,1],mx+6); im[...,:3]=c.astype(np.uint8)
        ims.append(im)
    al=np.max([im[...,3] for im in ims],axis=0); ys,xs=np.where(al>20)
    x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    out=[Image.fromarray(im[y0:y1,x0:x1]).resize((max(1,round((x1-x0)*s)),max(1,round((y1-y0)*s))),Image.LANCZOS) for im in ims]
    return dict(frames=out,ax=(CAN/2-x0)*s,ay=(FEETY-y0)*s,b=tg)
if __name__=='__main__':
    ids=[int(x) for x in sys.argv[1].split(',')]
    for i in ids:
        j=J[i-1]; r=clip(j)
        if not r: print(i,'skip'); continue
        w=sum(f.width for f in r['frames']); h=max(f.height for f in r['frames'])
        sh=Image.new('RGBA',(w,h),(60,60,60,255)); x=0
        for f in r['frames']: sh.paste(f,(x,0),f); x+=f.width
        sh.save(f'/tmp/clip_{i}.png'); print(i,j['name'],len(r['frames']),sh.size,round(r['ax']),round(r['ay']))
