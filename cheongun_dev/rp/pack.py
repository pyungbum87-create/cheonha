import json,os,sys
sys.path.insert(0,'/home/claude/rp')
from extract import clip,ch,J
from PIL import Image
OUT='/home/claude/m1/anim/'; os.makedirs(OUT,exist_ok=True)
MASS=['m_aspear','m_ashield','m_espear','m_eshield','m_earcher','m_ecav','m_aarcher','m_acav']
NAMED=['hero','hero2','hero3','hero4','hero5','hero6','cspear','cshield','thug','bandit','brute','chief','wolf','nk']
def cname(j):
    if j['cat'].startswith(('A','C')): return 'w'+j['name'].split()[-1]
    if j['cat'].startswith('B'): return 'idle'
    return j['a']+'>'+j['b']
def pack(c):
    jobs=[j for j in J if ch(j['a'])==c and os.path.exists(f"/home/claude/rp/out/{j['i']:03d}.mp4")]
    clips={}; frames=[]
    for j in jobs:
        r=clip(j)
        if not r: continue
        clips[cname(j)]=dict(ax=round(r['ax'],1),ay=round(r['ay'],1),b=r['b'],n=len(r['frames']),f=[]); frames+= [(cname(j),f) for f in r['frames']]
    if not frames: return None
    W=2048; x=y=rh=0; pos=[]
    for nm,f in frames:
        if x+f.width>W: x=0; y+=rh+2; rh=0
        pos.append((nm,f,x,y)); x+=f.width+2; rh=max(rh,f.height)
    H=y+rh; sh=Image.new('RGBA',(W,H))
    for nm,f,x,y in pos: sh.paste(f,(x,y)); clips[nm]['f'].append([x,y,f.width,f.height])
    sh.save(OUT+c+'.webp',quality=88,method=6); json.dump(clips,open(OUT+c+'.json','w'),separators=(',',':'))
    return len(clips),len(frames),(W,H),os.path.getsize(OUT+c+'.webp')//1024
if __name__=='__main__':
    for c in (sys.argv[1:] or NAMED+MASS): print(c,pack(c))
    idx=sorted(f[:-5] for f in os.listdir(OUT) if f.endswith('.json') and f!='index.json'); json.dump(idx,open(OUT+'index.json','w'))
