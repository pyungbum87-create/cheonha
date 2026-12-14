# 지피티 마젠타 시트 → 칸별로 배경 빼고 잘라 저장 + 발 기준점
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage
O='/home/claude/gwakju/units/'
def key(arr):
    r,g,b=[arr[:,:,k].astype(float) for k in range(3)]
    # 마젠타와의 거리 → 알파, 가장자리 분홍 번짐 제거
    m=np.minimum(r,b)-g
    a=np.clip(1-(m-40)/90,0,1)
    a[(r>200)&(b>200)&(g<80)]=0
    out=arr.copy().astype(float)
    spill=np.clip(np.minimum(r,b)-g-10,0,None)*(1-a)*0+np.clip(np.minimum(r,b)-np.maximum(g,0)-30,0,None)*.6
    out[:,:,0]=np.clip(r-spill*(a<1),0,255); out[:,:,2]=np.clip(b-spill*(a<1),0,255)
    out[:,:,3]=a*255; return out.astype(np.uint8)
def cut(path,cols,rows,names,target_h=150,stand_rows=(0,),scale=None,baseline=None):
    im=np.array(Image.open(path).convert('RGB')); H,W=im.shape[:2]; cw,ch=W/cols,H/rows
    A=key(np.dstack([im,np.full((H,W),255,np.uint8)]))
    cells=[]
    for i,n in enumerate(names):
        cx,cy=i%cols,i//cols; c=A[int(cy*ch):int((cy+1)*ch),int(cx*cw):int((cx+1)*cw)].copy()
        al=c[:,:,3]>40; lab,nl=ndimage.label(al)
        if nl: sizes=ndimage.sum(al,lab,range(1,nl+1)); keep=np.isin(lab,[k+1 for k,s in enumerate(sizes) if s>max(300,sizes.max()*.02)]); c[~keep,3]=0
        ys,xs=np.nonzero(c[:,:,3]>40); cells.append((n,c,ys,xs))
    hs=[ys.max()-ys.min() for k,(n,c,ys,xs) in enumerate(cells) if k//cols in stand_rows]
    S=scale or target_h/np.median(hs); meta={}
    for n,c,ys,xs in cells:
        if not n: continue
        y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
        crop=Image.fromarray(c[y0:y1,x0:x1])
        hh=y1-y0; band=c[y0+int(hh*.3):y0+int(hh*.6),:,3]>120; bx=np.nonzero(band)[1]
        ax=(np.median(bx) if len(bx) and not n.endswith('dead') and not n.startswith('e_') else (x0+x1)/2)-x0
        w,h=max(1,round((x1-x0)*S)),max(1,round((y1-y0)*S))
        crop.resize((w,h),Image.LANCZOS).save(O+n+'.png'); meta[n]=[round(ax*S,1),round((baseline*ch-y0)*S,1) if baseline else h]
    return meta
if __name__=='__main__':
    meta=json.load(open(O+'anchors.json')) if __import__('os').path.exists(O+'anchors.json') else {}
    spec=json.loads(sys.argv[1]); meta.update(cut(**spec)); json.dump(meta,open(O+'anchors.json','w'),indent=0); print(meta)
