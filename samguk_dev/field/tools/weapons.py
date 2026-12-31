"""무기 8종을 540x80 칸(쥐는 자리 166,40)에 맞춘다. 언월도·방천화극·장팔사모의 날은 여기서 그린다."""
import sys;sys.path.insert(0,'b5');import numpy as np;from PIL import Image,ImageDraw,ImageFilter,ImageChops;import ink
P=Image.open('/mnt/user-data/uploads/BAEPA04/art/1798731962432941800.png').convert('RGB')
AT=dict(axe=(1056,768),trident=(2112,768),sword=(0,1344),spear=(1056,1344),mace=(2112,1344))
def cut(n):
    x,y=AT[n];im=P.crop((x,y,x+1056,y+576));rgb,c=ink.cutnew(im,im.size);r=Image.fromarray(np.dstack([np.asarray(rgb)[...,:3],np.asarray(c)[...,3]]).clip(0,255).astype('uint8'),'RGBA')
    a=np.asarray(r)[...,3]>110;ys,xs=np.where(a);return r.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
def place(im,length,grip,cy,thick=1.,dy=0):      # grip: 무기 길이에서 쥐는 자리 비율, cy: 자루 중심 높이 비율
    k=length/im.width;w,h=length,max(1,round(im.height*k*thick));q=im.convert('RGBa').resize((w,h),Image.LANCZOS).convert('RGBA');c=Image.new('RGBA',(540,80));c.paste(q,(round(166-grip*w),round(40-cy*h)+dy));return c
def blade(pts,ridge,scale=8,cur=None):       # 날: 먹선 테두리 + 강철 명암
    m=Image.new('L',(540*scale,80*scale));d=ImageDraw.Draw(m);d.polygon([(x*scale,y*scale) for x,y in pts],fill=255);inn=m.filter(ImageFilter.MinFilter(9));inn=inn.filter(ImageFilter.MinFilter(5))
    r=Image.new('L',m.size,150);dr=ImageDraw.Draw(r);dr.polygon([(x*scale,y*scale) for x,y in ridge],fill=222);r=r.filter(ImageFilter.GaussianBlur(10));n=Image.fromarray(np.random.default_rng(3).normal(0,1,(80,540)).astype('float32')).resize(m.size,Image.BICUBIC)
    g=np.asarray(r).astype(float)+np.asarray(n)*7;g=np.where(np.asarray(inn)>128,g,38);im=np.dstack([g*.97,g*.98,g,np.asarray(m)]).clip(0,255).astype('uint8');return Image.fromarray(im,'RGBA').convert('RGBa').resize((540,80),Image.LANCZOS).convert('RGBA')
def pole(sp,to):                             # 창에서 날과 술을 뗀 자루
    c=place(sp,520,.3,.36,1.,6);a=np.asarray(c).copy();a[:,to:]=0;a[50:]=0;return Image.fromarray(a)
curve=lambda f,n=24:[f(i/(n-1)) for i in range(n)]
def bez(*p):return curve(lambda t:tuple(sum(c*(1-t)**(len(p)-1-i)*t**i*v[j] for i,(v,c) in enumerate(zip(p,[1,3,3,1] if len(p)==4 else [1,2,1]))) for j in(0,1)))
sp=cut('spear');out={}
out['spear']=place(sp,520,.3,.36,1.,6)
band=lambda b,x:ImageDraw.Draw(b).rounded_rectangle((x,34,x+12,46),3,fill=(168,128,58,255),outline=(40,28,16,255))
b=pole(sp,400);b.alpha_composite(blade([(404,36)]+bez((404,36),(430,34),(470,30),(531,8))+bez((531,8),(528,40),(490,68),(440,63))+bez((440,63),(425,60),(418,46),(404,44)),bez((420,58),(470,72),(520,45),(531,8))+bez((531,8),(505,40),(470,52),(425,50))));band(b,396);out['guandao']=b
b=pole(sp,400);b.alpha_composite(blade([(404,37),(486,36),(494,31),(531,40),(494,49),(486,44),(404,43)],[(404,40),(531,40),(494,49),(486,44),(404,43)]))
for e in(1,-1):
    f=lambda y:40+e*y
    for x in(450,468):b.alpha_composite(blade([(x,f(2)),(x+6,f(2)),(x+6,f(20)),(x,f(20))],[(x,f(2)),(x+6,f(2)),(x+6,f(8))]))
    b.alpha_composite(blade([(x,f(y)) for x,y in bez((420,38),(440,14),(480,14),(500,34))+bez((500,34),(484,24),(440,24),(420,38))][:],[(x,f(y)) for x,y in bez((420,38),(440,32),(480,32),(500,34))+bez((500,34),(484,24),(440,24),(420,38))]))
band(b,396);out['halberd']=b
b=pole(sp,400);u=[];l=[]
for i in range(48):
    t=i/47;x=404+t*127;c=40+7*np.sin(t*11)*(1-t*.55);w=1+7*np.sin(min(1,t*4)*1.57)*(1-t)**.55;u.append((x,c-w));l.append((x,c+w))
b.alpha_composite(blade(u+l[::-1],[(x,(y+y2)/2) for (x,y),(_,y2) in zip(u,l)]+l[::-1]));band(b,396);out['snake']=b
out['trident']=place(cut('trident'),520,.3,.5);out['axe']=place(cut('axe'),400,.35,.44,.62);out['mace']=place(cut('mace'),380,.3,.47,.9)
s=cut('sword').transpose(Image.Transpose.FLIP_LEFT_RIGHT);A=np.asarray(s).copy();w=A.shape[1];v=slice(int(w*.24),int(w*.80));t=A[:,v];al=t[...,3]>128;cy=A.shape[0]//2;h=int(np.percentile(al.sum(0),90)/2)+1
Y=np.arange(A.shape[0])[:,None];mask=(abs(Y-np.median(np.where(al)[0]))<=h)&~al;t[mask]=[196,198,200,255];A[:,v]=t;s=Image.fromarray(A);out['sword']=place(s,330,.13,.5)
sh=Image.new('RGB',(1080,80*8*2),(150,150,125));y=0
for n,i in out.items():i.save(f'weapons/{n}.png');q=i.resize((1080,160));sh.paste(q,(0,y),q);y+=160
sh.save('/tmp/t/w.png')
