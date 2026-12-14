# 받은 그림을 게임용으로 손질: 배경 제거 → 여백 자르기 → 크기·용량 맞추기
import sys,os
from PIL import Image,ImageFilter,ImageChops
from collections import deque
U='art_src_in/'
M={'7f9e134a':'mal_happy','f9179947':'splash','d7e4bac4':'logo_en','2ee92826':'app_icon','80c20f41':'bg','9b88cc5c':'crow_laugh','5a91a1d6':'hand',
 'aca0442e':'icon_chest','974b6c9d':'icon_hammer','31aa34ae':'icon_reroll','5c8e9592':'t4','87922593':'mal_idle','54b1c378':'mal_point',
 '9fcf98a8':'story1','e2f5ca5e':'story2','54b4a87e':'story3','c06951ab':'t0','0e755a72':'t1','26cdd67e':'t2','76a6e2fa':'t3','bfd24002':'t5'}
def flood(im,isbg):
    im=im.convert('RGBA');w,h=im.size;px=im.load();seen=bytearray(w*h);q=deque()
    for x in range(w):q.append((x,0));q.append((x,h-1))
    for y in range(h):q.append((0,y));q.append((w-1,y))
    mask=Image.new('L',(w,h),255);mp=mask.load()
    while q:
        x,y=q.popleft();i=y*w+x
        if seen[i]:continue
        seen[i]=1
        if not isbg(px[x,y]):continue
        mp[x,y]=0
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
            nx,ny=x+dx,y+dy
            if 0<=nx<w and 0<=ny<h and not seen[ny*w+nx]:q.append((nx,ny))
    mask=mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    a=ImageChops.multiply(im.getchannel('A'),mask);im.putalpha(a);return im
checker=lambda p:min(p[:3])>205 and max(p[:3])-min(p[:3])<14
black=lambda p:max(p[:3])<46
def crop(im,pad=0.02):
    bb=im.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox();im=im.crop(bb)
    w,h=im.size;p=int(max(w,h)*pad);c=Image.new('RGBA',(w+2*p,h+2*p),(0,0,0,0));c.paste(im,(p,p));return c
def fit(im,maxw,maxh):
    w,h=im.size;s=min(maxw/w,maxh/h,1);return im.resize((max(1,round(w*s)),max(1,round(h*s))),Image.LANCZOS)
def square(im,size):
    w,h=im.size;s=size/max(w,h);im=im.resize((round(w*s),round(h*s)),Image.LANCZOS);c=Image.new('RGBA',(size,size),(0,0,0,0));c.paste(im,((size-im.size[0])//2,(size-im.size[1])//2));return c
def savepng(im,path,colors=None):
    im.save(path,optimize=True)
    if colors:
        q=im.quantize(colors=colors,method=Image.FASTOCTREE,dither=Image.FLOYDSTEINBERG)
        q.save(path+'.q.png',optimize=True)
        if os.path.getsize(path+'.q.png')<os.path.getsize(path)*0.6:os.replace(path+'.q.png',path)
        else:os.remove(path+'.q.png')
out='web/res/'
for k,n in M.items():
    im=Image.open('art_src/'+n+'.png')
    if n in('splash','bg'):
        im.convert('RGB').resize((900,1600),Image.LANCZOS).save(out+n+'.jpg',quality=74,optimize=True,progressive=True,subsampling=2);continue
    if n.startswith('story'):
        im.convert('RGB').resize((720,720),Image.LANCZOS).save(out+n+'.jpg',quality=76,optimize=True,progressive=True,subsampling=2);continue
    if n=='app_icon':
        w,h=im.size;i=int(w*0.075);im.convert('RGB').crop((i,i,w-i,h-i)).resize((1024,1024),Image.LANCZOS).save('store/app_icon_1024.png',optimize=True)
        for s in(512,192,144):Image.open('store/app_icon_1024.png').resize((s,s),Image.LANCZOS).save(f'store/app_icon_{s}.png',optimize=True)
        continue
    if im.mode!='RGBA':im=flood(im,black if n=='mal_happy' else checker)
    im=crop(im)
    if n[0]=='t' and len(n)==2:savepng(square(im,256),out+n+'.png',256)
    elif n.startswith(('mal','crow')):savepng(fit(im,480,600),out+n+'.png',256)
    elif n=='logo_en':savepng(fit(im,800,400),out+n+'.png',256)
    else:savepng(square(im,256),out+n+'.png',256)
tot=0
for f in sorted(os.listdir(out)):s=os.path.getsize(out+f);tot+=s;print(f,Image.open(out+f).size,s//1024,'KB')
print('TOTAL',tot//1024,'KB')
