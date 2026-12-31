"""보병류: python man.py 이름(infantry|spearman|archer) 방향=그림 ... -> work/이름/all.zip"""
import sys,os,json;from pathlib import Path;sys.path.insert(0,'/home/claude/rig');import ink,puppet;from PIL import Image
C=('idle','run','attack','hit','fall')
def one(a):
    u,v,f,clips=a;p=ink.load(f'old/{u}/{v}',Image.open(f));import rig3d
    for c in clips:
        cells,webp,z,meta=puppet.pack(p.frames(c,8),c,view=v,origin=p.origin(c));d=Path(f'work/{u}/out/{v}_{c}');d.mkdir(parents=True,exist_ok=True)
        for i,im in enumerate(cells):im.save(d/f'cut{i}.png')
        (d/'info.json').write_text(json.dumps(dict(clip=c,view=v,count=8,anchor=meta['anchor'],unit=meta['unit'])),'utf8')
def build(u,pics,clips=C):
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(2) as p:list(p.map(one,[(u,v,f,clips) for v,f in pics.items()]))
    if len(pics)==5:Path(f'work/{u}/all.zip').write_bytes(puppet.bundle([Path(f'work/{u}/out/{v}_{c}') for v in pics for c in clips]))
