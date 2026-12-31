"""움직임 묶음(all.zip)을 게임용 그림 한 장(units/이름.webp)과 자리표(units/이름.json)로. 왼쪽은 뒤집어 쓰므로 5방향만 담는다.
사용: python3 pack_units.py 결과폴더 이름 all.zip [plain]   (plain = 이름난 장수, 편 색을 입히지 않음)"""
import io,json,os,sys,zipfile
import numpy as np
from PIL import Image
D=['down','down_right','right','up_right','up']
MS=dict(idle=[150]*8,run=[85]*8,attack=[90,100,150,45,60,170,100,100],hit=[60,70,140,110,80,80,80,90],fall=[80,90,80,70,60,120,100,600]);MS.update(slash=MS['attack'],charge=MS['run'])
TALL=dict(infantry=290,spearman=290,archer=296)                       # 원본 자에서 서 있는 키
def pack(out,name,zp,plain=False,S=.46,Q=80):
    z=zipfile.ZipFile(zp);info=json.loads(z.read('info.json'));ax,ay=info['anchor'];clips=[c for c in('idle','run','attack','hit','fall','slash','charge') if f'right/{c}_01.png' in z.namelist()]
    g=lambda d,c,i:Image.open(io.BytesIO(z.read(f'{d}/{c}_{i+1:02}.png'))).convert('RGBA');b=np.array(g('right','idle',0))[...,3]>60
    if name in TALL:ys=np.where(b.any(1))[0];k=TALL[name]/(ys.max()-ys.min())
    else:k=json.load(open(os.path.join(os.path.dirname(__file__),'mount_scale.json')))['px']/json.load(open(os.path.join(os.path.dirname(zp),'unit.json')))
    fr=[]
    for d in D:
        for c in clips:
            for i in range(8):
                f=g(d,c,i);a=np.array(f)[...,3]>14;ys,xs=np.where(a);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
                q=f.crop((x0,y0,x1,y1)).convert('RGBa').resize((max(1,round((x1-x0)*S*k)),max(1,round((y1-y0)*S*k))),Image.LANCZOS).convert('RGBA');fr.append([q,(x0-ax)*k,(y0-ay)*k,(x1-x0)*k,(y1-y0)*k])
    W=2048 if name in TALL else 3072 if name=='cavalry' else 2560;P=4;x=y=P;row=0;pos=[None]*len(fr)
    for i in sorted(range(len(fr)),key=lambda i:-fr[i][0].height):
        q=fr[i][0]
        if x+q.width+P>W:x=P;y+=row+P;row=0
        pos[i]=(x,y);x+=q.width+P;row=max(row,q.height)
    H=(y+row+P+3)//4*4;at=Image.new('RGBA',(W,H))
    for f,p in zip(fr,pos):at.paste(f[0],p)
    os.makedirs(out,exist_ok=True);at.save(f'{out}/{name}.webp',quality=Q,method=6,alpha_quality=88 if Q>70 else 70)
    u=dict(w=W,h=H,f=[[*p,f[0].width,f[0].height,*[round(v) for v in f[1:]]] for f,p in zip(fr,pos)],ms={c:MS[c] for c in clips},hit=7 if name=='archer' else 5)
    if plain:u['plain']=1
    json.dump(u,open(f'{out}/{name}.json','w'),separators=(',',':'));print(name,W,H,os.path.getsize(f'{out}/{name}.webp')//1024,'KB')
if __name__=='__main__':pack(sys.argv[1],sys.argv[2],sys.argv[3],'plain' in sys.argv[4:])
