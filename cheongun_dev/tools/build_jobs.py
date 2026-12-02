import json,sys,os
sys.path.insert(0,'/home/claude/tools')
exec(open('/home/claude/tools/pairs.py').read().split("from collections import Counter")[0])
from norm_pair import pair
DIRS={'S':'walking toward the camera (facing down-screen)','SE':'walking diagonally toward the camera and to the right','E':'walking to the right (side view)','NE':'walking diagonally away from the camera and to the right','N':'walking away from the camera (back view)'}
MOUNT=('wolf','nk','m_ecav','n_')
def desc(k):
    if k.startswith(('hero')): return 'a warrior hero'
    if k.startswith(('wolf','nk')): return 'a mounted general on a horse'
    if k.startswith(('m_ecav','n_')): return 'a cavalry rider on a horse'
    if k.startswith(('row','oar')): return 'a soldier rowing a boat oar'
    if k.startswith(('sail','pennant','banner')): return 'a cloth sail/banner'
    return 'a soldier'
jobs=[]
for i,(cat,name,a,b,kind,note) in enumerate(R,1):
    d=desc(a); mounted=a.startswith(MOUNT)
    if kind=='반복' and cat.startswith(('A','C')):
        dk=name.split()[-1]; act=(f"The horse gallops in place with a natural four-beat leg cycle, {DIRS.get(dk,'')}, rider bouncing slightly." if mounted else f"The character walks in place with natural alternating leg steps, {DIRS.get(dk,'')}.")+" The body stays in the center of the frame, it does not move across the screen. Seamless loop: last frame equals first frame."
    elif cat.startswith('B'):
        act=("The horse and rider stand still, breathing gently, horse shifts weight slightly, hooves fixed." if mounted else "The character stands still breathing gently: only chest and shoulders rise and fall slightly, feet stay fixed, weapon steady.")+" Seamless loop."
    elif cat.startswith('H') and kind=='반복':
        act="The cloth flutters gently in the wind, the pole/frame stays fixed. Seamless loop."
    else:
        act=f"The character moves smoothly and powerfully from the first pose into the final pose ({name}). Feet stay planted on the same ground line, natural weight shift, no teleporting."
    prompt=f"2D painted game sprite of {d}, detailed painted style, on a pure flat magenta background. Static camera. {act} Same character design, same colors and same costume in every frame. Same lighting from upper left, no lighting change. Background stays pure flat magenta."
    (A_,B_),r=pair(a,b)
    fa=f'{i:03d}_a.png'; fb=f'{i:03d}_b.png'; A_.save('/home/claude/rp/in/'+fa); B_.save('/home/claude/rp/in/'+fb)
    jobs.append(dict(i=i,cat=cat,name=name,a=a,b=b,kind=kind,fa=fa,fb=fb,prompt=prompt,r=round(r,3)))
json.dump(jobs,open('/home/claude/rp/jobs.json','w'),ensure_ascii=False,indent=0)
print(len(jobs))
