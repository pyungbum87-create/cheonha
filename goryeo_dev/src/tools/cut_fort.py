import numpy as np, json
from PIL import Image
import importlib.util
spec=importlib.util.spec_from_file_location('c','/home/claude/tools/cut_gk.py'); c=importlib.util.module_from_spec(spec); spec.loader.exec_module(c)
src=np.array(Image.open('/mnt/user-data/uploads/Downloads/gk_fort.png').convert('RGB')); H,W=src.shape[:2]
A=c.key(np.dstack([src,np.full((H,W),255,np.uint8)]))
O='/home/claude/gwakju/props/'
def piece(box,size,name):
    x0,y0,x1,y1=box; p=A[y0:y1,x0:x1]; im=Image.fromarray(p); bb=im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox(); im=im.crop(bb)
    im.resize(size,Image.LANCZOS).save(O+name+'.png'); print(name,bb,size)
# 벽: 지피티가 알려준 정확한 반복 구간
wall=Image.fromarray(A[313:313+314,119:119+444]); wall.resize((303,214),Image.LANCZOS).save(O+'fw.png'); print('fw')
piece((683,0,1365,683),(290,264),'fg0'); piece((1365,0,2048,683),(290,264),'fg1')
piece((0,683,683,1365),(170,290),'fsg'); piece((683,683,1365,1365),(160,230),'fct')
