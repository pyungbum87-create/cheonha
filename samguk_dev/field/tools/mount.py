"""말 탄 병종·장수: python mount.py 이름 무기 방향=그림 ...  (work/이름 폴더 준비)"""
import sys,json,os,shutil;sys.path.insert(0,'/home/claude/rig');sys.path.insert(0,'/home/claude/rig/b5')
import ink,numpy as np;from PIL import Image;from scipy import ndimage as N
def prep(name,pics,weapon='old/cavalry/lance_cut.png',general=True,team=True):
    d=f'work/{name}';os.makedirs(d,exist_ok=True);bad=[]
    for v,f in pics.items():
        g=Image.open(f'old/cavalry/horse_{v}.png').convert('RGB').resize((768,768));ga=np.asarray(Image.open(f'old/cavalry/horse_{v}_cut.png').convert('RGBA').resize((768,768),Image.LANCZOS))[...,3]
        rgb,c=ink.cutnew(Image.open(f),(768,768));rgb=ink.shade(rgb,team);Y,X=np.mgrid[0:768,0:768];zone=N.binary_dilation(ga>60,iterations=5)
        if general:zone|=(Y<330)&N.binary_dilation(ga>60,iterations=46)&~((Y>230)&(v in('side','front','back'))&(X>470))      # 투구 깃·관·꿩 깃은 살린다
        if v=='up':zone&=N.binary_dilation(ga>60,iterations=4)|((Y<60)&(abs(X-384)<76)|(Y<118)&(abs(X-384)<36))      # 뒷모습: 어깨 옆으로 삐친 머리카락·말 귀는 버린다
        a=np.where(zone,c[...,3],0);a=np.where((rgb.min(-1)>186)&(N.distance_transform_edt(a>60)<5)&(ga<120),0,a);lab,n=N.label(a>60)
        if n>1:z=np.bincount(lab.ravel());z[0]=0;a[(lab>0)&(lab!=z.argmax())&(z[lab]<900)]=0
        a[(Y>676)&(N.binary_dilation(ga>60,iterations=2)==0)]=0      # 발밑에 남은 땅 그림자
        m=(a>60);fit=(m&(ga>60)).sum()/(m|(ga>60)).sum();low=Y>430;legs=(m&(ga>60)&low).sum()/max(1,((m|(ga>60))&low).sum())
        if legs<.86:bad.append(f'{name} {v} 다리 겹침 {legs:.2f}')
        solid=N.binary_erosion(a>200);full=ink.bleed(rgb,solid);full=np.where((a>0)[...,None],full,255)
        # 말 다리·몸에서 새 그림이 비어 있는 곳은 원래 윤곽을 지켜 메운다
        hole=((ga>200)&low|N.binary_erosion(ga>200,iterations=3)|(v=='down')&(Y<320)&(N.binary_fill_holes(ga>60)))&(a<200);near=N.gaussian_filter(np.where(solid,rgb.mean(-1),0),9)/np.maximum(N.gaussian_filter(solid.astype(float),9),.02);a=np.where(hole,ga,a);full=np.where(hole[...,None],np.where((near>112)[...,None]&(rgb.min(-1)>120)[...,None],np.minimum(rgb,[214,206,194]),ink.bleed(rgb,solid)),full)
        im=Image.fromarray(np.dstack([full,a]).clip(0,255).astype('uint8'),'RGBA');im.save(f'{d}/horse_{v}_cut.png');w=Image.new('RGBA',im.size,'white');w.alpha_composite(im);w.convert('RGB').save(f'{d}/horse_{v}.png');g.save(f'{d}/guide_{v}.png')
    q=np.asarray(Image.open(weapon).convert('RGBA')).astype('float32');q[...,:3]*=q[...,3:]/255;ink.puppet.unmult(ink.steel(q)).save(f'{d}/lance_cut.png')
    M=json.load(open('old/cavalry/marks.json'))
    if general:
        m=M['side']['man'];M['side']['man']=[[215,-60],[500,-60],[482,150],[466,196]]+m[3:-1]+[[300,128],[215,124]]
        m=M['front']['man'];M['front']['man']=[[215,-60],[515,-60],[502,196]]+m[4:-1]+[[300,120],[215,118]]
        m=M['back']['man'];M['back']['man']=[[215,-60],[495,-60],[470,110]]+m[2:-1]+[[300,130],[215,126]]
    json.dump(M,open(d+'/marks.json','w'));return bad
def lance(cut,length=520,at=.3,old=[]):      # 540x80 칸에 맞춰 둔 무기(WEAPON)는 길이를 바꾸지 않는다
    import horse;return (horse.premult(np.asarray(cut.convert('RGBA'))),(166,40),1.) if cut.size==(540,80) else old[0](cut)
def arm():
    import horse
    if horse.lance is not lance:lance.__defaults__[2].append(horse.lance);horse.lance=lance
def one(a):
    arm()
    import horse;horse.make(a[0],[a[1]],a[2],say=lambda *x:None)
def build(name,clips,views=('side','front','back','down','up')):
    from concurrent.futures import ProcessPoolExecutor;from pathlib import Path;import puppet,horse,horse
    with ProcessPoolExecutor(min(len(views),os.cpu_count())) as p:list(p.map(one,[(f'work/{name}',v,clips) for v in views]))
    if len(views)==5:Path(f'work/{name}/all.zip').write_bytes(puppet.bundle([Path(f'work/{name}/out/{v}_{c}') for v in views for c in clips]));json.dump(min(json.load(open(f'work/{name}/out/{v}_{c}/info.json'))['unit'] for v in views for c in clips),open(f'work/{name}/unit.json','w'))
