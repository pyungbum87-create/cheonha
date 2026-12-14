import json,numpy as np
from PIL import Image
K='/home/claude/kit/nanse-zhaoyun-directions/'
O='/home/claude/game/img/'
d=json.load(open(K+'atlas.json'))
S=0.5
out={'frame_duration_ms':d['frame_duration_ms'],'direction_map':d['direction_map'],'sheets':{}}
for k,s in d['sheets'].items():
    im=np.array(Image.open(K+s['file']).convert('RGBA'))
    a=im[:,:,3].astype(np.float32);lo,hi=s['alpha_zero_through'],s['alpha_opaque_at']
    im[:,:,3]=np.clip((a-lo)/(hi-lo)*255,0,255).astype(np.uint8)
    p=Image.fromarray(im).resize((int(1536*S),int(1024*S)),Image.LANCZOS)
    p.save(O+f'zy-{k}.webp',quality=88,method=4)
    out['sheets'][k]={'file':f'img/zy-{k}.webp','scale':s['display_scale']/S,
      'frames':[{'r':[round(v*S) for v in f['rect_px']],'g':[round(v*S) for v in f['ground_px']]} for f in s['frames']]}
json.dump(out,open('/home/claude/game/zy.json','w'))
# other sprites: trim + scale
R='/home/claude/raw/'
spec={'shield':0.26,'cav':0.26,'arch':0.26,'zatk':0.30}
for n in ['shield1','shield2','shield3','shield4','cav1','cav2','arch1','arch2','zatk1','zatk2','zatk3','zatk4']:
    im=Image.open(R+n+'.png');bb=im.getbbox();im=im.crop(bb)
    sc=[v for k,v in spec.items() if n.startswith(k)][0]
    im=im.resize((round(im.width*sc),round(im.height*sc)),Image.LANCZOS)
    im.save(O+n+'.webp',quality=88,method=4);print(n,im.size)
bg=Image.open('/mnt/user-data/uploads/7fec60cf-image.png').convert('RGB');bg.save(O+'field.webp',quality=85)
