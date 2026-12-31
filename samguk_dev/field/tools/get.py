import sys;from PIL import Image
for l in sys.stdin.read().strip().split('\n'):
  f,*L=l.split();im=Image.open('/mnt/user-data/uploads/BAEPA04/art/'+f).convert('RGBA');r,g,b,_=im.split();im=Image.merge('RGB',(r,g,b))
  for q in L:k,x,y,w,h=q.split(',');x,y,w,h=map(int,(x,y,w,h));im.crop((x,y,x+w,y+h)).save(f'pics/{k}.png')
