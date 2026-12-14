import numpy as np
from PIL import Image
G='/home/claude/gpt/';O='/home/claude/game/img/'
S=0.45
def cells(f,cols,rows,names):
    im=Image.open(G+f).convert('RGBA');W,H=im.size;cw,ch=W//cols,H//rows;out={}
    for i,n in enumerate(names):
        if not n: continue
        c=im.crop(((i%cols)*cw,(i//cols)*ch,(i%cols+1)*cw,(i//cols+1)*ch))
        a=np.array(c)[:,:,3];a[a<12]=0;arr=np.array(c);arr[:,:,3]=a;c=Image.fromarray(arr)
        bb=c.getbbox();c=c.crop(bb)
        # check touching edges
        edge=(bb[0]<=1 or bb[1]<=1 or bb[2]>=cw-1 or bb[3]>=ch-1)
        c=c.resize((max(1,round(c.width*S)),max(1,round(c.height*S))),Image.LANCZOS)
        c.save(O+n+'.webp',quality=88,method=4);out[n]=(c.size,edge)
    print(f,out)
cells('A_hero_front_attack.png',2,2,['zfa1','zfa2','zfa3','zfa4'])
cells('B_hero_idle.png',2,2,['zid_s1','zid_s2','zid_e1','zid_e2'])
cells('C_enemy_axe_brute.png',2,2,['axe1','axe2','axe3','axe4'])
cells('D_allied_spear_shield.png',2,2,['ally1','ally2','ally3','ally4'])
cells('E_enemy_general.png',2,2,['gen1','gen2','gen3','gen4'])
cells('F_fallen_units_and_props.png',3,2,['dead_shield','dead_arch','dead_axe','dead_ally','drop_bows','banner'])
