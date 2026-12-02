import sys
from PIL import Image, ImageDraw
# stitch2.py out.png top.jpg bottom.jpg shift size  : full image shown at size×size at left 0
out,a,b,sh,S=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
A=Image.open(a).convert('RGB'); B=Image.open(b).convert('RGB'); W,H=A.size
C=Image.new('RGB',(S,S),(255,0,255)); C.paste(B.crop((0,0,S,H)),(0,sh)); C.paste(A.crop((0,0,S,H-60)),(0,0))
d=ImageDraw.Draw(C); d.rectangle((0,H-50,50,H),fill=(255,0,255)); d.rectangle((0,S-50,50,S),fill=(255,0,255))
C.save(out); print(C.size)
