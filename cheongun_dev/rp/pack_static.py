# 런팟 전 임시 묶음: 열쇠 그림만으로 대군 유닛 애니메이션 시트를 만든다 (나중에 런팟 결과로 교체)
import json,os,sys,math
import numpy as np
from PIL import Image
sys.path.insert(0,'/home/claude/tools'); from norm_pair import load,core_area,feet_x
OUT='/home/claude/m1/anim/'; B=56
def scaled(k,ref=None):
    im=load(k)
    if ref is None: s=B/im.height
    else:
        r=ref; s=(core_area(r)/max(1,core_area(im)))**0.5
    return im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))),Image.LANCZOS)
def compose(ims):
    """ims: list of (img, dx, dy, rot). feet anchored at a common point; returns cropped frames + ax, ay"""
    S=400; fx0,fy0=S//2,S-60; outs=[]
    for im,dx,dy,rot in ims:
        c=Image.new('RGBA',(S,S)); fx=feet_x(im)
        if rot:
            # 발 기준으로 회전 (쓰러지는 중간 자세)
            big=Image.new('RGBA',(im.width*3,im.height*3)); big.paste(im,(im.width,im.height)); cx,cy=im.width+fx,im.height*2
            big=big.rotate(rot,resample=Image.BICUBIC,center=(cx,cy)); c.paste(big,(round(fx0-cx+dx),round(fy0-cy+dy)),big)
        else: c.paste(im,(round(fx0-fx+dx),round(fy0-im.height+dy)),im)
        outs.append(c)
    al=np.max([np.asarray(o)[...,3] for o in outs],axis=0); ys,xs=np.where(al>10)
    x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    return [o.crop((x0,y0,x1,y1)) for o in outs],fx0-x0,fy0-y0
def walk(im,cav):
    bob=[0,-1,-2,-1,0,-1,-2,-1] if not cav else [0,-2,-3,-1,0,-2,-3,-1]
    rot=[0,0.6,0,-0.6,0,0.6,0,-0.6] if not cav else [0,1.2,0.4,-1,0,1.2,0.4,-1]
    return compose([(im,0,b,r) for b,r in zip(bob,rot)])
def shot(a,b,fall=False,cav=False):
    if fall and cav: seq=[(a,0,0,0),(a,0,0,-5),(a,0,2,-10),(b,0,0,0),(b,0,0,0),(b,0,0,0)]
    elif fall: seq=[(a,0,0,0),(a,0,0,-12),(a,0,1,-30),(b,0,0,0),(b,0,0,0),(b,0,0,0)]
    else: seq=[(a,0,0,0),(a,0,-1,0),(b,0,0,0),(b,0,0,0),(b,0,0,0),(b,0,0,0)]
    return compose(seq)
def pack(c,cav,poses,H={}):
    W={d:scaled(f'{c}_w{d}') for d in 'SEN'}; clips={}; frames=[]
    for d in 'SEN':
        fr,ax,ay=walk(W[d],cav); clips['w'+d]=dict(ax=round(float(ax),1),ay=round(float(ay),1),b=B,n=8,f=[]); frames+=[('w'+d,f) for f in fr]
    P={'wE':W['E']}
    for a,b in poses:
        if b not in P: P[b]=scaled(f'{c}_{b}',ref=W['E']) if b not in H else load(f'{c}_{b}').resize((round(load(f'{c}_{b}').width*H[b]/load(f'{c}_{b}').height),H[b]),Image.LANCZOS)
        fr,ax,ay=shot(P[a],P[b],fall=b=='down',cav=cav); nm=f'{c}_{a}>{c}_{b}'
        clips[nm]=dict(ax=round(float(ax),1),ay=round(float(ay),1),b=B,n=6,f=[]); frames+=[(nm,f) for f in fr]
    Wd=2048; x=y=rh=0; pos=[]
    for nm,f in frames:
        if x+f.width>Wd: x=0; y+=rh+2; rh=0
        pos.append((nm,f,x,y)); x+=f.width+2; rh=max(rh,f.height)
    sh=Image.new('RGBA',(Wd,y+rh))
    for nm,f,x,y in pos: sh.paste(f,(x,y)); clips[nm]['f'].append([x,y,f.width,f.height])
    sh.save(OUT+c+'.webp',quality=88,method=6); json.dump(clips,open(OUT+c+'.json','w'),separators=(',',':'))
    print(c,{k:(v['ax'],v['ay'],v['f'][0][2:]) for k,v in clips.items()},sh.size,os.path.getsize(OUT+c+'.webp')//1024,'KB')
pack('m_aarcher',False,[('wE','draw'),('draw','loose'),('wE','down')],H={'draw':63,'loose':63})
pack('m_acav',True,[('wE','atk'),('wE','down')])
idx=sorted(f[:-5] for f in os.listdir(OUT) if f.endswith('.json') and f!='index.json'); json.dump(idx,open(OUT+'index.json','w')); print(idx)
