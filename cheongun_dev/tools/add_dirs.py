import re,json,io,base64,sys,os
from PIL import Image
A='/home/claude/art_test/'
s=open(A+'cha.js').read()
mC=re.search(r'const CHA = (\{.*?\});',s,re.S); cha=json.loads(mC.group(1))
mF=re.search(r'const CHAF = (\{.*?\});',s,re.S); chaf=json.loads(mF.group(1))
for k in sys.argv[1:]:
  ims={d:Image.open(f'{A}spr_{k}_w{d}.png') for d in ['S','E','NE','N']}
  hS=ims['S'].height
  for d,im in ims.items():
    f=round(im.height/hS,3); H=round(160*f) if f<1 else 160
    im2=im.resize((max(1,round(im.width*H/im.height)),H),Image.LANCZOS)
    b=io.BytesIO(); im2.save(b,'WEBP',quality=82,method=6)
    cha[f'{k}_w{d}']='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
    chaf[f'{k}_w{d}']=f
  print(k,{d:chaf[f'{k}_w{d}'] for d in ims})
s=s[:mC.start(1)]+json.dumps(cha)+s[mC.end(1):]
mF=re.search(r'const CHAF = (\{.*?\});',s,re.S); s=s[:mF.start(1)]+json.dumps(chaf)+s[mF.end(1):]
open(A+'cha.js','w').write(s)
print(len(s)//1024,'KB')
