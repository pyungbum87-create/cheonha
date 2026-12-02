import sys
from PIL import Image
# stitch.py out.png top.jpg bottom.jpg shift  (bottom tile = image moved up by shift px)
out,a,b,sh=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4])
A=Image.open(a).convert('RGB'); B=Image.open(b).convert('RGB'); W,H=A.size
C=Image.new('RGB',(W,H+sh),(255,0,255)); C.paste(B,(0,sh)); C.paste(A.crop((0,0,W,H-60)),(0,0))
# 테두리 초록·아이콘 정리: 마젠타 영역만 남기기
px=C.load()
for y in range(C.height):
    for x in range(C.width):
        r,g,b_=px[x,y]
        if g>200 and r<80: px[x,y]=(255,0,255)
C=C.crop((0,0,1036,C.height))
# 왼쪽 아래 아이콘(약 40px) 칠하기
from PIL import ImageDraw
d=ImageDraw.Draw(C); d.rectangle((0,H-45,45,H),fill=(255,0,255)); d.rectangle((0,C.height-45,45,C.height),fill=(255,0,255))
C.save(out); print(C.size)
