import sys,numpy as np
from PIL import Image
from scipy import ndimage
def slice_sheet(path,n,size=96):
    im=Image.open(path).convert('RGB');a=np.asarray(im).astype(int)
    r,g,b=a[...,0],a[...,1],a[...,2]
    mag=(r>180)&(b>180)&(g<110)
    fg=~mag
    fg=ndimage.binary_opening(fg,iterations=2)
    lab,k=ndimage.label(fg)
    objs=ndimage.find_objects(lab)
    sizes=ndimage.sum(fg,lab,range(1,k+1))
    idx=[i for i in np.argsort(-sizes)[:n]]
    boxes=[(objs[i],i+1) for i in idx]
    # sort rows then cols
    boxes.sort(key=lambda t:(round(t[0][0].start/ (im.height/6)),t[0][1].start))
    out=[]
    alpha=np.clip(255-np.maximum(0,(np.minimum(r,b)-g-60))*3,0,255).astype(np.uint8)
    rgba=np.dstack([a.astype(np.uint8),alpha])
    # despill: reduce magenta tint at edges
    for (sl,li) in boxes:
        y0,y1,x0,x1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop
        crop=Image.fromarray(rgba[y0:y1,x0:x1],'RGBA')
        w,h=crop.size;s=max(w,h)
        sq=Image.new('RGBA',(s,s),(0,0,0,0));sq.paste(crop,((s-w)//2,(s-h)//2))
        out.append(sq.resize((size,size),Image.LANCZOS))
    return out
if __name__=='__main__':
    o=slice_sheet(sys.argv[1],int(sys.argv[2]))
    print(len(o))
