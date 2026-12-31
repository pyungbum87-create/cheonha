"""총대장 고화질 대기 그림: python hd.py 이름 [plain]  → units/이름_hd.webp·json (원본 화소 그대로, 뒤·앞은 4장 숨쉬기, 나머지는 1장)"""
import sys,os,json;sys.path.insert(0,'/home/claude/rig');sys.path.insert(0,'/home/claude/rig/b5')
import numpy as np;from PIL import Image;from pathlib import Path;import puppet,horse,mount
VIEW=dict(down='down',down_right='front',right='side',up_right='back',up='up')
def make(out,name,plain,px=.5544,q=84):
    mount.arm();d=Path(f'work/{name}');M=json.load(open(d/'marks.json'));pole=horse.lance(Image.open(d/'lance_cut.png'));cells=[];order=[]
    for face in ['down','down_right','right','up_right','up']:
        v=VIEW[face];m=M[v];r=horse.Rider(Image.open(d/f'horse_{v}.png'),Image.open(d/f'horse_{v}_cut.png'),m,pole,v,Image.open(d/f'guide_{v}.png'));ox,oy=m['pivot'][0]+horse.PX,m['ground']+horse.PT
        ks=[0,2,4,6] if v in('up','back','front') else [0];ids=[]
        for k in ks:
            f=r.frame('idle',k/8);a=f[...,3]>14;ys,xs=np.where(a);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
            c=puppet.shrunk(f[y0:y1,x0:x1],(int(x1-x0),int(y1-y0)));ids.append(len(cells));cells.append((c,(x0-ox)*px,(y0-oy)*px,(x1-x0)*px,(y1-y0)*px))
        order+=[ids[i*len(ids)//8] for i in range(8)]
    W,P=2560,4;x=y=P;row=0;pos=[None]*len(cells)
    for i in sorted(range(len(cells)),key=lambda i:-cells[i][0].height):
        c=cells[i][0]
        if x+c.width+P>W:x=P;y+=row+P;row=0
        pos[i]=(x,y);x+=c.width+P;row=max(row,c.height)
    H=(y+row+P+3)//4*4;at=Image.new('RGBA',(W,H))
    for c,p in zip(cells,pos):at.paste(c[0],p)
    at.save(f'{out}/{name}_hd.webp',quality=q,method=6,alpha_quality=90);u=dict(w=W,h=H,f=[[*pos[i],cells[i][0].width,cells[i][0].height,*[round(float(t),1) for t in cells[i][1:]]] for i in order],ms=dict(idle=[240]*8),hit=5)
    if plain:u['plain']=1
    json.dump(u,open(f'{out}/{name}_hd.json','w'),separators=(',',':'));print(name,'hd',W,H,os.path.getsize(f'{out}/{name}_hd.webp')//1024,'KB')
if __name__=='__main__':make('/home/claude/cheonha/samguk_dev/field/source/units',sys.argv[1],'plain' in sys.argv[2:])
