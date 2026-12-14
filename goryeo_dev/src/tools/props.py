# 곽주성 임시 지형 조각(코드로 그림)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
O='/home/claude/gwakju/props/'
rng=np.random.default_rng(7)
def noise_fill(w,h,base,var,seed=0):
    r=np.random.default_rng(seed); a=np.zeros((h,w,4),np.uint8)
    n=r.normal(0,var,(h//4+1,w//4+1)); n=np.kron(n,np.ones((4,4)))[:h,:w]
    for c in range(3): a[:,:,c]=np.clip(base[c]+n,0,255)
    a[:,:,3]=255; return Image.fromarray(a)
# 1) 가로 성벽 조각 256x96: 윗면(밝은 흙돌) + 앞면(돌 쌓기)
def wall_h(seed):
    im=Image.new('RGBA',(256,96),(0,0,0,0))
    top=noise_fill(256,26,(150,140,120),10,seed); im.paste(top,(0,0))
    face=noise_fill(256,70,(98,90,80),12,seed+1); d=ImageDraw.Draw(face)
    for row in range(5):
        y=row*14; off=(row%2)*18
        for x in range(-36+off,256,36):
            d.rectangle((x+2,y+2,x+34,y+12),outline=(60,55,50,255),width=2)
    im.paste(face,(0,26))
    d=ImageDraw.Draw(im)
    for x in range(0,256,32): d.rectangle((x+4,0,x+20,10),fill=(120,112,98,255))   # 여장(성가퀴)
    # 눈
    for _ in range(40):
        x=rng.integers(0,256);y=rng.integers(10,26); d.ellipse((x-6,y-2,x+6,y+2),fill=(228,234,242,255))
    return im
for i in range(3): wall_h(i*3).save(O+f'wallh{i}.png')
# 2) 세로 성벽(위에서 보는 윗면) 40x200
def wall_v(seed):
    im=noise_fill(40,200,(140,132,115),10,seed); d=ImageDraw.Draw(im)
    d.rectangle((0,0,8,200),fill=(92,85,75,255)); d.rectangle((32,0,40,200),fill=(80,74,66,255))
    for y in range(0,200,30): d.rectangle((12,y+4,28,y+14),fill=(118,110,96,255))
    for _ in range(25):
        x=rng.integers(8,32);y=rng.integers(0,200); d.ellipse((x-5,y-2,x+5,y+2),fill=(228,234,242,255))
    return im
for i in range(2): wall_v(i*5+11).save(O+f'wallv{i}.png')
# 3) 성문(닫힘/열림) 160x150: 문루 지붕 + 문짝
def gate(open_):
    im=Image.new('RGBA',(160,150),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rectangle((0,50,160,150),fill=(96,88,78,255))                 # 성벽 몸체
    d.polygon([(-4,52),(80,8),(164,52)],fill=(58,48,40,255))         # 문루 지붕
    d.rectangle((14,36,146,56),fill=(110,80,52,255))
    for x in range(20,146,14): d.line((x,38,x,54),fill=(70,50,32,255),width=3)
    d.polygon([(0,40),(80,0),(160,40),(150,44),(80,10),(10,44)],fill=(230,236,244,255))   # 지붕 눈
    if open_:
        d.rectangle((44,70,116,150),fill=(30,24,20,255))
        d.polygon([(44,70),(28,78),(28,150),(44,150)],fill=(104,72,44,255)); d.polygon([(116,70),(132,78),(132,150),(116,150)],fill=(104,72,44,255))
    else:
        d.rectangle((44,70,116,150),fill=(110,76,46,255)); d.line((80,70,80,150),fill=(60,40,26,255),width=4)
        for y in (88,118): d.line((44,y,116,y),fill=(70,48,30,255),width=5)
    return im
gate(False).save(O+'gate0.png'); gate(True).save(O+'gate1.png')
# 4) 망루 110x170
im=Image.new('RGBA',(110,170),(0,0,0,0)); d=ImageDraw.Draw(im)
for x in (20,86): d.rectangle((x,60,x+6,170),fill=(80,56,36,255))
d.line((23,170,89,80),fill=(70,48,30,255),width=4); d.line((89,170,23,80),fill=(70,48,30,255),width=4)
d.rectangle((10,48,100,70),fill=(110,78,50,255)); d.polygon([(2,50),(55,8),(108,50)],fill=(70,58,46,255)); d.polygon([(10,40),(55,6),(100,40),(92,42),(55,14),(18,42)],fill=(232,238,246,255))
im.save(O+'tower.png')
# 5) 초가 190x130
def house(seed):
    im=Image.new('RGBA',(190,130),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rectangle((22,62,168,126),fill=(150,128,96,255)); d.rectangle((22,62,168,70),fill=(90,72,52,255))
    d.rectangle((84,88,106,126),fill=(60,44,30,255)); d.rectangle((40,84,60,100),fill=(210,170,90,255)); d.rectangle((130,84,150,100),fill=(210,170,90,255))
    roof=noise_fill(190,70,(150,128,84),14,seed); mask=Image.new('L',(190,70),0); ImageDraw.Draw(mask).ellipse((0,0,190,120),fill=255)
    im.paste(roof,(0,0),mask); ImageDraw.Draw(im).ellipse((30,4,160,40),fill=(226,232,240,255))
    return im
for i in range(2): house(20+i).save(O+f'house{i}.png')
# 6) 눈 덮인 소나무 120x170
def pine(seed):
    r=np.random.default_rng(seed); im=Image.new('RGBA',(120,170),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rectangle((54,120,66,170),fill=(70,50,34,255))
    for k,(y,w) in enumerate([(20,30),(50,44),(80,56),(110,60)]):
        d.polygon([(60,y-22),(60-w,y+22),(60+w,y+22)],fill=(34,62,50,255))
        d.polygon([(60,y-22),(60-w*0.7,y+8),(60+w*0.5,y+4)],fill=(222,230,240,255))
    return im
for i in range(2): pine(30+i).save(O+f'pine{i}.png')
# 7) 백성(걷기 2장) 48x80
def civ(step):
    im=Image.new('RGBA',(48,80),(0,0,0,0)); d=ImageDraw.Draw(im)
    lx=[(16,26),(22,30)][step]
    d.line((20,58,lx[0],78),fill=(70,56,44,255),width=5); d.line((28,58,lx[1]+6,78),fill=(70,56,44,255),width=5)
    d.polygon([(12,26),(36,26),(40,62),(8,62)],fill=(196,184,160,255)); d.polygon([(12,26),(36,26),(38,34),(10,34)],fill=(150,138,116,255))
    d.ellipse((15,6,33,26),fill=(214,170,130,255)); d.ellipse((13,2,35,14),fill=(40,32,28,255))
    d.ellipse((28,30,46,50),fill=(140,110,80,255))   # 봇짐
    return im
civ(0).save(O+'civ1.png'); civ(1).save(O+'civ2.png')
# 8) 횃불 기둥 24x70, 빛 원 256
im=Image.new('RGBA',(24,70),(0,0,0,0)); d=ImageDraw.Draw(im); d.rectangle((9,20,15,70),fill=(70,48,30,255)); d.ellipse((2,0,22,26),fill=(255,180,60,255)); d.ellipse((7,6,17,20),fill=(255,236,170,255)); im.save(O+'torch.png')
g=np.zeros((256,256,4),np.uint8); yy,xx=np.mgrid[0:256,0:256]; rr=np.hypot(xx-128,yy-128)/128
a=np.clip(1-rr,0,1)**2; g[:,:,0]=255; g[:,:,1]=170; g[:,:,2]=70; g[:,:,3]=(a*255).astype(np.uint8); Image.fromarray(g).save(O+'glow.png')
# 9) 눈 무더기·얼음 개울 조각
def snow(seed,w,h):
    r=np.random.default_rng(seed); im=Image.new('RGBA',(w,h),(0,0,0,0)); d=ImageDraw.Draw(im)
    for _ in range(14):
        x=r.uniform(0.15,0.85)*w; y=r.uniform(0.25,0.75)*h; rx=r.uniform(.08,.22)*w; ry=rx*.45
        d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=(226,232,242,210))
    return im.filter(ImageFilter.GaussianBlur(3))
for i in range(3): snow(40+i,256,128).save(O+f'snow{i}.png')
im=Image.new('RGBA',(160,256),(0,0,0,0)); d=ImageDraw.Draw(im)
pts=[(60,0),(100,0),(118,64),(96,128),(120,192),(104,256),(56,256),(70,192),(44,128),(66,64)]
d.polygon(pts,fill=(150,180,200,235)); d.line(pts+[pts[0]],fill=(230,238,246,255),width=6)
for _ in range(20):
    x,y=rng.integers(50,110),rng.integers(0,256); d.line((x,y,x+rng.integers(-14,14),y+rng.integers(4,18)),fill=(210,226,238,255),width=2)
im.filter(ImageFilter.GaussianBlur(1)).save(O+'stream.png')
print('ok')
