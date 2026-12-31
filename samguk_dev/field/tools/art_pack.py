"""나무·소품(n_), 재질(t_), 먼 풍경(sky_)을 게임용 그림으로. python art_pack.py 결과(source 폴더)"""
import sys,os,numpy as np;sys.path.insert(0,'/home/claude/rig');import ink,motion
from PIL import Image;from scipy import ndimage as N
O=sys.argv[1];P='pics/'
def warm(a,sat=1.,mul=(1,.985,.94)):l=(a@np.array([.3,.59,.11]))[...,None];return (l+(a-l)*sat)*np.array(mul)
def tile(a,b):
  for ax in(0,1):
    n=a.shape[ax];s=np.roll(a,n//2,ax);x=np.minimum(np.arange(n),n-1-np.arange(n));k=np.clip(x/b,0,1);k=k*k*(3-2*k);k=k[:,None,None] if ax==0 else k[None,:,None];a=a*k+s*(1-k)
  return a
def flat(a,s=70,k=.7):lo=np.stack([N.gaussian_filter(a[...,c],s,mode='wrap') for c in range(3)],-1);return a-lo*k+lo.mean((0,1))*k
A=lambda n,z:np.asarray(Image.open(P+n+'.png').convert('RGB').resize((z,z),Image.LANCZOS)).astype('float32')
# 땅 4칸: 풀밭, 흙길, 다리 목재, 성벽 돌
up='/mnt/user-data/uploads/49a77d58-image.png';at=Image.open('/home/claude/manggun_x/manggun/source/atlas.webp').convert('RGB').resize((1254,1254));g=np.asarray(Image.open(up).convert('RGB')).astype('float32');w=lambda a:Image.fromarray(a.clip(0,255).astype('uint8'))
def field(a):   # 합격한 풀밭에 아주 옅은 붓자국만 더해 가까이서도 밋밋하지 않게
  r=np.random.default_rng(5);h=N.gaussian_filter(r.normal(size=a.shape[:2]),(1.1,4),mode='wrap');h/=h.std();d=N.gaussian_filter(r.normal(size=a.shape[:2]),2.2,mode='wrap');d/=d.std();return a+(h*3.2-np.clip(d-1.7,0,2)*17)[...,None]
gr=field(g);dirt=field(warm(g,.62,(1.03,.96,.86))*.97)
at.paste(w(gr).resize((627,627),Image.LANCZOS),(0,0));at.paste(w(dirt).resize((627,627),Image.LANCZOS),(627,0))
if os.path.exists(P+'t_timber.png'):at.paste(w(tile(warm(A('t_timber',627)),26)),(0,627))
if os.path.exists(P+'t_brick.png'):at.paste(w(tile(flat(warm(np.asarray(Image.open(P+'t_brick.png').convert('RGB').crop((40,300,468,728)).resize((627,627),Image.LANCZOS)).astype('float32')),50,.6),40)),(627,627))
at.save(O+'/atlas.webp',quality=88)
T=['roof','rock','wall','gate','sail','cloth','pave','plank'];SOFT={'rock':120,'cloth':90,'sail':40,'pave':26,'plank':26,'roof':18,'gate':1,'wall':8}
p=Image.open('/home/claude/manggun_x/manggun/source/props.webp').convert('RGB')
for i,n in enumerate(T):
  if os.path.exists(P+f't_{n}.png'):
    a=warm(A('t_'+n,512))
    if n in('rock','cloth','sail','pave','plank'):a=flat(a)
    p.paste(w(tile(a,SOFT[n]) if n!='gate' else a),(i%4*512,i//4*512))
p.save(O+'/props.webp',quality=86,method=6)
L=['zelkova','willow','pine','pine2','grass','bush','reed','boulder','tent','drum','rack','palisade','supply','ram','catapult','tower','bamboo','deadtree','jungle','snowpine','ladder','cauldron','cart','watchtower','hut','logs']
C=384;S=Image.new('RGBA',(C*8,C*4))
for i,n in enumerate(L):
  if n in('pine','pine2'):im=Image.open('/mnt/user-data/uploads/7d41d15d-image.png').convert('RGBA');im=im.transpose(0).resize((int(im.width*.8),im.height)) if n=='pine2' else im;q=np.asarray(im).copy()
  else:
    f=P+f'n_{n}.png'
    if not os.path.exists(f):print('없음',n);continue
    q=np.asarray(motion.cut_white(Image.open(f).convert('RGB').resize((1024,1024),Image.LANCZOS))).copy();c=q[...,:3].astype(int);H=1024
    leaf=n in('zelkova','willow','grass','bush','reed','bamboo','deadtree','jungle','rack','ladder','catapult','cart','tower','watchtower','palisade','logs')
    if leaf:q[(c.min(2)>206)&(c.max(2)-c.min(2)<30),3]=0
    low=(np.arange(H)[:,None]>H*.72)&(c.max(2)-c.min(2)<22)&(c.min(2)>150);q[low,3]=0
    lab,k=N.label(q[...,3]>60);z=np.bincount(lab.ravel());z[0]=0;q[(lab>0)&(z[lab]<max(60,z.max()*.004)),3]=0
  al=N.minimum_filter(q[...,3],3);solid=al>200;rgb=ink.bleed(q[...,:3].astype('float32'),solid);rgb=warm(rgb,1.12)*.94;k=np.clip((rgb[...,2]-rgb[...,0]+4)/22,0,1)[...,None]*(n not in('boulder','rack','tent','drum'));gl=rgb[...,1:2];rgb=rgb*(1-k)+np.concatenate([gl*.93,gl*.98,gl*.66],-1)*k
  q=np.dstack([rgb,al]).clip(0,255).astype('uint8');im=Image.fromarray(q,'RGBA');im=im.crop(Image.fromarray(al).point(lambda v:255*(v>60)).getbbox());k=min((C-14)/im.width,(C-14)/im.height);im=im.convert('RGBa').resize((round(im.width*k),round(im.height*k)),Image.LANCZOS).convert('RGBA');S.paste(im,(i%8*C+(C-im.width)//2,i//8*C+C-4-im.height))
S.save(O+'/trees.webp',quality=84,method=6,alpha_quality=88)
os.makedirs(O+'/sky',exist_ok=True)
for k in('plain','mountain','river','dusk','snow','desert','jungle'):
  f=P+f'sky_{k}.png'
  if os.path.exists(f):im=Image.open(f).convert('RGB');a=warm(np.asarray(im).astype('float32'),{'dusk':.5,'plain':1.35,'river':1.25}.get(k,1.05));w(a).resize((1536,864),Image.LANCZOS).save(f'{O}/sky/{k}.webp',quality=84)
o=Image.new('RGB',(1536,1300),(168,150,100));t=S.resize((1536,768));o.paste(t,(0,0),t);o.paste(p.resize((1024,512)),(0,770));o.paste(at.resize((512,512)),(1024,770));o.save('/tmp/t/art.jpg')
