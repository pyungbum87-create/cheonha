# 모든 프레임을 아틀라스 1장으로: 이름 -> [x,y,w,h, 발x, 발y, 그리기배율]
import json, numpy as np
from PIL import Image, ImageDraw, ImageFilter
G='/home/claude/game/'; I=G+'img/'; O='/home/claude/gwakju/'
anch=json.load(open(G+'anchors.json')); zy=json.load(open(G+'zy.json'))
items=[]  # (name, PIL image, ax, ay, ds)
def add(name, im, ax, ay, ds, shrink=1.0):
    if shrink!=1.0:
        im=im.resize((max(1,round(im.width*shrink)),max(1,round(im.height*shrink))),Image.LANCZOS); ax*=shrink; ay*=shrink; ds/=shrink
    items.append((name,im,ax,ay,ds))
DS={'shield':.62,'arch':.62,'cav':.66,'axe':.66,'gen':.76,'ally':.58,'dead_':.62,'drop_':.62,'zfa':1,'zid':1,'zatk':.85*1.3,'banner':1.15}
for n,(ax,h) in anch.items():
    if not n.startswith('zy'): continue  # 옛 임시 병사 그림은 더 안 씀
    im=Image.open(I+n+'.webp').convert('RGBA')
    ds=[v for k,v in DS.items() if n.startswith(k)][0]
    if ax is None or n.startswith(('dead_','drop_','zfa','zid')): ax=im.width/2
    if n.startswith('zatk'): ax=im.width*.5
    # 병사는 화면에서 작으니 저장 크기를 줄여 아틀라스를 가볍게
    sh=.8 if n.startswith(('shield','arch','ally','axe','dead_','drop_','cav')) else 1.0
    add(n,im,ax,im.height,ds,sh)
for k,s in ({} if __import__('os').path.exists('/home/claude/gwakju/units/yg_on') else zy['sheets']).items():
    sheet=Image.open(I+f'zy-{k}.webp').convert('RGBA')
    for i,f in enumerate(s['frames']):
        x,y,w,h=f['r']; gx,gy=f['g']
        add(f'zy-{k}-{i}',sheet.crop((x,y,x+w,y+h)),gx,gy,s['scale']*1.3,.8)
# 만든 그림: 그림자, 먼지, 화살, 붉은 고리
def soft_ellipse(w,h,col,a):
    im=Image.new('RGBA',(w*4,h*4),(0,0,0,0));d=ImageDraw.Draw(im);d.ellipse((w*.4,h*.4,w*3.6,h*3.6),fill=col+(a,))
    return im.filter(ImageFilter.GaussianBlur(w*.35)).resize((w,h),Image.LANCZOS)
add('shadow',soft_ellipse(64,22,(42,22,6),200),32,11,1)
rng=np.random.default_rng(3)
dust=Image.new('RGBA',(256,256),(0,0,0,0))
for i in range(10):
    x,y,r=128+rng.uniform(-50,50),132+rng.uniform(-36,36),rng.uniform(40,70)
    b=Image.new('RGBA',(256,256),(0,0,0,0));d=ImageDraw.Draw(b);c=(226,198,156) if i<3 else (196,156,108)
    d.ellipse((x-r,y-r,x+r,y+r),fill=c+(80,));dust=Image.alpha_composite(dust,b.filter(ImageFilter.GaussianBlur(r*.45)))
add('dust',dust.resize((64,64),Image.LANCZOS),32,32,1)
ar=Image.new('RGBA',(208,24),(0,0,0,0));d=ImageDraw.Draw(ar)
d.line((20,12,180,12),fill=(74,52,32,255),width=7);d.polygon([(178,2),(206,12),(178,22)],fill=(212,214,216,255));d.polygon([(0,2),(26,12),(0,22),(10,12)],fill=(232,228,220,255))
add('arrow',ar.resize((52,6),Image.LANCZOS),40,3,1)
ring=Image.new('RGBA',(512,192),(0,0,0,0));d=ImageDraw.Draw(ring);d.ellipse((8,8,504,184),outline=(224,52,42,255),width=10,fill=(224,52,42,60))
add('ring',ring.resize((256,96),Image.LANCZOS),128,48,1)
# 장수 베기 궤적(초승달 모양, 오른쪽을 향함): 그림 원점 = 장수 위치
import math as _m
sl=Image.new('RGBA',(1024,1024),(0,0,0,0));_px=sl.load()
for _y in range(0,1024,1):
    for _x in range(512,1024):
        _dx,_dy=_x-420,_y-512;_r=_m.hypot(_dx,_dy);_a=_m.atan2(_dy,_dx)
        if abs(_a)<1.25 and 330<_r<470:
            _t=1-abs(_a)/1.25;_w=60*_t+6;_mid=430-30*(1-_t)
            if abs(_r-_mid)<_w:
                _e=1-abs(_r-_mid)/_w;_al=int(255*min(1,_e*1.6)*(_t**.7))
                _px[_x,_y]=(255,int(200+50*_e),int(90+120*_e),_al)
add('slash',sl.resize((160,160),Image.LANCZOS),66,80,1)
add('white',Image.new('RGBA',(4,4),(255,255,255,255)),2,2,1)
import glob as _g
PDS={'ws':1,'wn':1,'wv':1,'gs':1,'gn':1,'stair':1,'ladder':1,'rub':1,'sg':1,'wsm':1,'sgh':1,'fw':1,'fg':1,'fsg':1,'fct':1,'tower':.9,'house':.9,'pine':.9,'civ':.85,'torch':1,'glow':1,'snow':1.6,'stream':1.8}
for f in sorted(_g.glob('/home/claude/gwakju/props/*.png')):
    n=f.split('/')[-1][:-4]
    if n.startswith(('house','pine','tower','civ','snow')): continue
    im=Image.open(f).convert('RGBA'); ds=[v for k,v in PDS.items() if n.startswith(k)][0]
    ay=im.height if not n.startswith(('glow','snow','stream')) else im.height/2
    add(n,im,im.width/2,ay,ds)
# 지피티 새 병사 동작(units/): 이름 앞말별 그리기 배율
UDS={'gs_':.6,'ga_':.6,'ks_':.6,'ka_':.6,'kx_':.64,'kc_':.66,'e_':1,'cm_':.5,'cf_':.5,'yg-':1,'vw':1,'vg':1,'kv_':.73,'gc_':.73}
_ua=json.load(open('/home/claude/gwakju/units/anchors.json'))
for n,(ax,h) in _ua.items():
    im=Image.open(f'/home/claude/gwakju/units/{n}.png').convert('RGBA'); ds=[v for k,v in UDS.items() if n.startswith(k)][0]
    add(n,im,ax,h if not n.endswith('dead') else im.height*.8,ds)
# 선반 방식으로 쌓기
items.sort(key=lambda t:-t[1].height)
W=2048; x=y=rowh=0; pos={}
for n,im,ax,ay,ds in items:
    if x+im.width+2>W: x=0;y+=rowh+2;rowh=0
    pos[n]=(x,y);x+=im.width+2;rowh=max(rowh,im.height)
H=y+rowh; H2=1<<(H-1).bit_length()
atlas=Image.new('RGBA',(W,H2),(0,0,0,0));meta={}
for n,im,ax,ay,ds in items:
    px,py=pos[n];atlas.paste(im,(px,py));meta[n]=[px,py,im.width,im.height,round(ax,1),round(ay,1),round(ds,4)]
atlas.save(O+'img/atlas.webp',quality=90,method=5)
json.dump({'w':W,'h':H2,'f':meta},open(O+'atlas.json','w'))
Image.open(I+'field.webp').save(O+'img/field.webp')
print(W,H2,len(meta))
