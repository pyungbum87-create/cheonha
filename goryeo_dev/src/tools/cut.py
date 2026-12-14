import sys,numpy as np,cv2,json
from PIL import Image
# cut 2x2 sprite sheet into components using alpha threshold
def cut(path, names, lo, hi, out):
    im=np.array(Image.open(path).convert('RGBA'))
    a=im[:,:,3].astype(np.float32)
    a2=np.clip((a-lo)/(hi-lo)*255,0,255).astype(np.uint8)
    im[:,:,3]=a2
    m=(a2>60).astype(np.uint8)
    m=cv2.dilate(m,np.ones((25,25),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(m)
    comps=[st[i] for i in range(1,n) if st[i][4]>4000]
    comps.sort(key=lambda s:(s[1]//400,s[0]))
    res={}
    for nm,s in zip(names,comps):
        x,y,w,h=s[:4]
        x0,y0=max(0,x),max(0,y)
        crop=im[y0:y0+h,x0:x0+w].copy()
        # remove pixels belonging to other components
        sub=lab[y0:y0+h,x0:x0+w]
        idx=[i for i in range(1,n) if (st[i]==s).all()][0]
        crop[:,:,3]=np.where(sub==idx,crop[:,:,3],0)
        Image.fromarray(crop).save(f'{out}/{nm}.png')
        res[nm]=[int(w),int(h)]
    print(path,len(comps),res)
lo,hi=int(sys.argv[1]),int(sys.argv[2])
U='/mnt/user-data/uploads/'
O='/home/claude/raw'
import os;os.makedirs(O,exist_ok=True)
cut(U+'acfea2d8-image.png',['shield1','shield2','shield3','shield4'],lo,hi,O)
cut(U+'14a9c2dd-image.png',['cav1','cav2','arch1','arch2'],lo,hi,O)
cut(U+'a3e20114-image.png',['zatk1','zatk2','zatk3','zatk4'],lo,hi,O)
