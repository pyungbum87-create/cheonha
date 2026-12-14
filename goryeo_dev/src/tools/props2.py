# 높은 성벽 조각(코드로 그림): 윗면 통로 40 + 앞면 HW
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
O='/home/claude/gwakju/props/'; HW=160; TOP=40
def noise(w,h,base,var,seed,blk=3):
    r=np.random.default_rng(seed); n=r.normal(0,var,(h//blk+1,w//blk+1)); n=np.kron(n,np.ones((blk,blk)))[:h,:w]
    a=np.zeros((h,w,4),np.uint8)
    for c in range(3): a[:,:,c]=np.clip(base[c]+n,0,255)
    a[:,:,3]=255; return a
def stone_face(w,h,seed):
    r=np.random.default_rng(seed); a=noise(w,h,(128,120,108),9,seed).astype(float)
    im=Image.fromarray(a.astype(np.uint8)); d=ImageDraw.Draw(im)
    y=0; row=0
    while y<h:
        bh=int(r.integers(14,20)); x=-int(r.integers(0,30))
        while x<w:
            bw=int(r.integers(28,46)); t=int(r.integers(-14,14))
            col=(126+t,118+t,106+t,255)
            d.rectangle((x+1,y+1,x+bw-2,y+bh-2),fill=col)
            d.line((x+2,y+1,x+bw-3,y+1),fill=(140+t,134+t,122+t,255),width=2)   # 위 밝은 모서리
            d.line((x+2,y+bh-2,x+bw-3,y+bh-2),fill=(64,58,52,255),width=2)
            x+=bw
        y+=bh; row+=1
    a=np.array(im).astype(float)
    g=np.linspace(1.08,.78,h)[:,None,None]   # 아래로 갈수록 어둡게(밤 그림자)
    a[:,:,:3]*=g; return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def walkway(w,h,seed):
    im=Image.fromarray(noise(w,h,(132,124,108),8,seed)); d=ImageDraw.Draw(im)
    for x in range(0,w,22): d.line((x,0,x,h),fill=(112,104,92,255),width=1)
    r=np.random.default_rng(seed+9)
    for _ in range(w//12):
        x=r.uniform(0,w); y=r.uniform(0,h); d.ellipse((x-7,y-2.5,x+7,y+2.5),fill=(226,232,240,255))
    return im
def merlons(d,w,y0,y1,step=30):
    for x in range(4,w,step):
        d.rectangle((x,y0,x+18,y1),fill=(122,114,102,255)); d.rectangle((x,y0,x+18,y0+4),fill=(214,222,232,255)); d.line((x,y1,x+18,y1),fill=(60,54,48,255),width=2)
def wallS(seed,breach=False):     # 남쪽 벽: 바깥(남)에 성가퀴, 앞면 보임
    W=256; im=Image.new('RGBA',(W,TOP+HW+14),(0,0,0,0))
    im.paste(walkway(W,TOP,seed),(0,14)); im.paste(stone_face(W,HW,seed+1),(0,TOP+14))
    d=ImageDraw.Draw(im); d.line((0,TOP+14+2,W,TOP+14+2),fill=(70,64,56,255),width=3)
    return im
def wallN(seed):                   # 북쪽 벽(안쪽 면이 보임): 성가퀴는 먼 쪽(북)에
    W=256; im=Image.new('RGBA',(W,TOP+HW+14),(0,0,0,0))
    im.paste(walkway(W,TOP,seed),(0,14)); im.paste(stone_face(W,HW,seed+1),(0,TOP+14))
    d=ImageDraw.Draw(im); merlons(d,W,0,16)
    d.line((0,TOP+14,W,TOP+14),fill=(150,142,126,255),width=2)
    return im
def wallV(seed):                   # 동·서 벽 윗면(통로) 48x128, 양쪽 낮은 난간
    im=Image.fromarray(noise(48,128,(132,124,108),8,seed)); d=ImageDraw.Draw(im)
    d.rectangle((0,0,7,128),fill=(96,90,80,255)); d.rectangle((40,0,48,128),fill=(84,78,70,255))
    for y in range(4,128,30): d.rectangle((0,y,9,y+18),fill=(126,118,104,255)); d.rectangle((0,y,9,y+3),fill=(214,222,232,255))
    r=np.random.default_rng(seed)
    for _ in range(8): x=r.uniform(12,36); y=r.uniform(0,128); d.ellipse((x-6,y-2,x+6,y+2),fill=(226,232,240,255))
    return im
def gateS(open_):                  # 남문: 문루 지붕 + 홍예 문
    W=230; H=TOP+HW+14+70; im=Image.new('RGBA',(W,H),(0,0,0,0)); oy=70
    im.paste(walkway(W,TOP,77),(0,oy+14)); im.paste(stone_face(W,HW,78),(0,oy+TOP+14))
    d=ImageDraw.Draw(im)
    # 문루(누각)
    d.rectangle((30,oy-6,200,oy+30),fill=(96,60,40,255))
    for x in range(38,200,18): d.rectangle((x,oy-2,x+6,oy+30),fill=(150,40,32,255))
    d.polygon([(4,oy),(40,oy-50),(190,oy-50),(226,oy),(196,oy+4),(34,oy+4)],fill=(44,40,40,255))
    d.polygon([(10,oy-4),(42,oy-46),(188,oy-46),(220,oy-4),(206,oy-6),(44,oy-38)],fill=(226,232,242,255))
    # 홍예(아치 문)
    fx0,fx1=78,152; fy=oy+TOP+14+24
    if open_:
        d.rectangle((fx0,fy+20,fx1,H),fill=(22,18,16,255)); d.ellipse((fx0,fy,fx1,fy+44),fill=(22,18,16,255))
        d.polygon([(fx0,fy+24),(fx0-16,fy+32),(fx0-16,H),(fx0,H)],fill=(110,72,42,255)); d.polygon([(fx1,fy+24),(fx1+16,fy+32),(fx1+16,H),(fx1,H)],fill=(110,72,42,255))
    else:
        d.rectangle((fx0,fy+20,fx1,H),fill=(112,74,44,255)); d.ellipse((fx0,fy,fx1,fy+44),fill=(112,74,44,255)); d.line(((fx0+fx1)//2,fy,(fx0+fx1)//2,H),fill=(58,38,24,255),width=4)
        for y in (fy+40,fy+70): d.line((fx0,y,fx1,y),fill=(66,44,28,255),width=5)
        for y in (fy+40,fy+70):
            for x in range(fx0+8,fx1,14): d.ellipse((x-2,y-2,x+2,y+2),fill=(170,160,140,255))
    d.arc((fx0-6,fy-6,fx1+6,fy+50),180,360,fill=(150,142,128,255),width=6)
    return im
def gateN():                       # 북문(안쪽에서 봄, 열려 있음)
    im=wallN(91).crop((0,0,256,TOP+HW+14)); W=256; d=ImageDraw.Draw(im)
    fx0,fx1=90,166; fy=TOP+14+20
    d.rectangle((fx0,fy+20,fx1,im.height),fill=(20,16,14,255)); d.ellipse((fx0,fy,fx1,fy+44),fill=(20,16,14,255))
    d.arc((fx0-6,fy-6,fx1+6,fy+50),180,360,fill=(150,142,128,255),width=6)
    return im
def stair():                       # 북벽 안쪽 계단(성벽 위로 오르는 경사로) 90x(HW)
    im=Image.new('RGBA',(110,HW+4),(0,0,0,0)); d=ImageDraw.Draw(im)
    n=8
    for k in range(n):
        y=HW-(k+1)*HW/n; x0=k*110/n*0.6
        d.rectangle((x0,y,110,y+HW/n+2),fill=(118-k*2,110-k*2,98-k*2,255)); d.line((x0,y,110,y),fill=(206,214,226,255),width=3)
    return im
def ladder():                      # 사다리(성벽에 기댐) 34 x (HW+40)
    h=HW+44; im=Image.new('RGBA',(36,h),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.line((6,h,10,0),fill=(96,66,38,255),width=5); d.line((30,h,26,0),fill=(96,66,38,255),width=5)
    for y in range(8,h,13): d.line((8,y,28,y),fill=(130,92,56,255),width=3)
    return im
def rubble(seed):                  # 무너진 돌무더기 200x70
    r=np.random.default_rng(seed); im=Image.new('RGBA',(200,90),(0,0,0,0)); d=ImageDraw.Draw(im)
    for _ in range(46):
        x=r.uniform(10,190); y=r.uniform(20,86)-abs(x-100)*.25+30; s=r.uniform(8,20); t=int(r.integers(-15,15))
        d.polygon([(x-s,y),(x-s*.4,y-s*.8),(x+s*.6,y-s*.7),(x+s,y)],fill=(108+t,100+t,90+t,255))
    for _ in range(14): x=r.uniform(20,180); y=r.uniform(20,80); d.ellipse((x-8,y-3,x+8,y+3),fill=(224,230,240,255))
    return im
def sideGate(open_):               # 동쪽 옆문(윗면에서 본 문 자리) 60x90
    im=Image.new('RGBA',(60,96),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rectangle((6,0,54,96),fill=(60,44,30,255) if not open_ else (20,16,14,255))
    if not open_:
        for y in range(8,96,16): d.line((6,y,54,y),fill=(96,68,42,255),width=4)
    return im
for i in range(3): wallS(i*7+1).save(O+f'ws{i}.png'); wallN(i*7+31).save(O+f'wn{i}.png')
for i in range(2): wallV(i*5+51).save(O+f'wv{i}.png')
gateS(False).save(O+'gs0.png'); gateS(True).save(O+'gs1.png'); gateN().save(O+'gn.png')
stair().save(O+'stair.png'); ladder().save(O+'ladder.png')
for i in range(2): rubble(60+i).save(O+f'rub{i}.png')
sideGate(False).save(O+'sg0.png'); sideGate(True).save(O+'sg1.png')
m=Image.new('RGBA',(256,26),(0,0,0,0)); merlons(ImageDraw.Draw(m),256,2,24); m.save(O+'wsm.png')
# 동·서문 문루(위에서 비스듬히 본 탑 + 지붕). 폭 84, 윗면 80 + 앞면 HW + 지붕
def sideGate():
    W=96; top=80; H=top+HW+60; im=Image.new('RGBA',(W,H),(0,0,0,0)); oy=60
    im.paste(walkway(W-12,top,201).resize((W-12,top)),(6,oy)); im.paste(stone_face(W-12,HW,202),(6,oy+top))
    d=ImageDraw.Draw(im)
    d.rectangle((14,oy-4,W-14,oy+top-10),fill=(96,60,40,255))
    for y in range(oy,oy+top-10,16): d.rectangle((14,y,W-14,y+5),fill=(150,40,32,255))
    d.polygon([(0,oy+6),(10,oy-40),(W-10,oy-40),(W,oy+6),(W-6,oy+top-6),(6,oy+top-6)],fill=(44,40,40,255))
    d.polygon([(6,oy),(14,oy-34),(W-14,oy-34),(W-6,oy),(W//2,oy+10)],fill=(226,232,242,255))
    d.line((W//2,oy-40,W//2,oy+top-6),fill=(30,28,28,255),width=4)
    return im
sideGate().save(O+'sgh.png')
print('ok')
