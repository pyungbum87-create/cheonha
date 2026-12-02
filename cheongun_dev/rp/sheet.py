import cv2,numpy as np,sys
ids=[int(x) for x in sys.argv[2].split(',')]; out=sys.argv[1]; S=int(sys.argv[3]) if len(sys.argv)>3 else 130
rows=[]
for i in ids:
    c=cv2.VideoCapture(f'/home/claude/rp/out/{i:03d}.mp4'); fr=[]
    while True:
        ok,f=c.read()
        if not ok: break
        fr.append(f)
    if not fr: continue
    idx=np.linspace(0,len(fr)-1,9).astype(int)
    row=np.hstack([cv2.resize(fr[k],(S,S)) for k in idx]); cv2.putText(row,str(i),(3,15),0,0.5,(255,255,255),1); rows.append(row)
cv2.imwrite(out,np.vstack(rows))
