"""새로 칠한 그림을 검증된 움직임 틀에 입힌다. 부위 나누기와 관절은 원래 그림(old)으로 하고, 색만 새 그림(new)에서 가져온다."""
import sys,json,math,io,zipfile;from pathlib import Path;sys.path.insert(0,'/home/claude/rig/b5')
import numpy as np;from PIL import Image;from scipy import ndimage as N;from scipy.spatial import cKDTree
import puppet,motion
W,H,WIDE,OFF=640,960,1360,240
def cutnew(im,size,alpha0=None,grow=0):
    im=im.convert('RGB').resize(size,Image.LANCZOS);c=np.asarray(motion.cut_white(im)).copy()
    if alpha0 is not None:c[~(N.binary_dilation(alpha0>60,iterations=grow)),3]=0          # 원래 윤곽에서 멀리 떨어진 것(바닥 그림자)은 버린다
    return np.asarray(im).astype('float32'),c
def shade(rgb,team=False):
    """합격본 색에 맞춘다: 조금 어둡고 따뜻하게, 바랜 붉은 천은 짙은 벽돌색으로"""
    l=(rgb@np.array([.3,.59,.11]))[...,None];c=l+(rgb-l)*1.32;c=c*np.array([.90,.865,.81])-6;r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
    k=np.clip((r-np.maximum(g,b)-16)/16,0,1)*np.clip((b-g*.80)/(.08*g+1),0,1)*np.clip((.68-g/np.maximum(r,1))/.08,0,1)
    if team:      # 붉은 천 안의 얼룩(누렇게 바랜 자리)까지 고르게 메워 편 색이 한 덩어리로 물든다
        seed=N.binary_opening(k>.45,iterations=1);full=N.binary_dilation(seed,iterations=16,mask=(r>g*1.24)&(r-b>15)&(b>g*.72)|seed)&(N.gaussian_filter(seed.astype(float),9)>.3);full|=N.binary_closing(seed,iterations=2)&(r>g*1.1);k=np.maximum(k,N.gaussian_filter(full.astype(float),.8))
    k=N.gaussian_filter(k,.7)[...,None]*(1. if team else .55);red=np.stack([l[...,0]*1.42+8,l[...,0]*.40+4,l[...,0]*.36+3],-1);red=np.minimum(red,[168,62,54])
    return (c*(1-k)+red*k).clip(0,255)
def bleed(rgb,ok):
    _,(iy,ix)=N.distance_transform_edt(~ok,return_indices=True);return rgb[iy,ix]
def steel(q):   # 무기: 번쩍이는 쇠를 먹회색으로, 가장자리에 먹선
    o=q.copy();a=o[...,3:]/255;c=np.where(a>.02,o[...,:3]/np.maximum(a,.02),0);l=c@[.3,.59,.11];s=c.max(-1)-c.min(-1);wood=(s>38)&(c[...,0]>c[...,2]+25)
    g=np.stack([38+l*.66,37+l*.65,35+l*.62],-1);w=np.stack([44+l*.62,32+l*.46,22+l*.30],-1);c=np.where(wood[...,None],w,g)
    rim=(a[...,0]>.05)&~N.binary_erosion(a[...,0]>.5,iterations=2);c[rim]*=.5;o[...,:3]=c.clip(0,255)*a;return o
class Ink(puppet.Puppet):
    def dress(self,base,new):
        old=np.asarray(base.convert('RGB').resize((W,H),Image.LANCZOS)).astype('float32');a0=np.asarray(self.cut0.resize((W,H),Image.LANCZOS))[...,3]
        rgb,c=cutnew(new,(W,H),a0,26);rgb=shade(rgb,True);solid=N.binary_erosion(c[...,3]>200,iterations=1);full=bleed(rgb,solid);inside=N.binary_erosion(a0>200,iterations=3)&solid
        ys,xs=np.where(inside);k=np.random.default_rng(1).choice(len(ys),min(26000,len(ys)),replace=False);self.tree=cKDTree(old[ys[k],xs[k]]);self.to=N.gaussian_filter(full,(1.2,1.2,0))[ys[k],xs[k]]
        wide=lambda q:puppet.wide(q);O,F=wide(old),wide(full);neck=self.J['neck'][1]-(self.J['neck'][1]-self.J['head'][1])*.35;Y=np.mgrid[0:H,0:WIDE][0]
        def paint(q):
            if q is None:return None
            a=q[...,3:]/255;on=a[...,0]>.01;src=np.where(a>.01,q[...,:3]/np.maximum(a,.01),0);far=on&(np.abs(src-O).max(-1)>26);out=F.copy()
            if far.any():out[far]=self.lut(src[far])
            soft=N.gaussian_filter(far.astype('float32'),2)[...,None];mix=np.where(far[...,None],out,F*(1-soft)+out*soft);r=q.copy();r[...,:3]=mix.clip(0,255)*a;return r
        done={}
        def once(q):
            if q is None:return None
            if id(q) not in done:done[id(q)]=(paint(q),q)
            return done[id(q)][0]
        for n in('rear','panel','cap','lid','cap_ahead','far_plate','inner','cuffed'):
            if getattr(self,n,None) is not None:setattr(self,n,once(getattr(self,n)))
        for L in self.limb.values():
            if not getattr(L,'inked',0):L.im=once(L.im);L.inked=1
        head=puppet.wide(np.dstack([full,np.where(solid|(c[...,3]>60),c[...,3],0)]));ramp=np.clip((neck-Y)/8+.5,0,1)[...,None]
        for n in('body','core'):
            q=once(getattr(self,n)).copy();h=head.copy();h[...,:3]*=h[...,3:]/255;setattr(self,n,(q*(1-ramp)+h*ramp).astype('float32'))
        tone=lambda c:tuple(float(v) for v in self.lut(np.array([c[:3]],'float32'))[0])
        self.skin={k:(tone(v) if v is not None else None) for k,v in self.skin.items()}
        if self.weapon!='none':
            h,b,f=self.parts;P=lambda q:self.flat(q);h,b,f=P(h),steel(b),P(f);self.parts=(h,b,f);x=h.copy();puppet.over(x,b);puppet.over(x,f);self.held=x
            if hasattr(self,'bare'):self.bare=steel(self.bare)
            w,r,col=self.root;self.root=(w,r,np.array(tone(col),'float32'))
        return self
    def lut(self,c):
        d,i=self.tree.query(c,k=12);w=1/(d+3)[...,None];return ((self.to[i]*w).sum(1)/w.sum(1)).astype('float32')
    def flat(self,q):   # 손: 살색을 새 그림의 살색으로
        a=q[...,3:]/255;on=a[...,0]>.01;o=q.copy();c=q[on][:,:3]/np.maximum(a[on],.01);t=self.lut(c);l=c.mean(1,keepdims=True)/np.maximum(np.median(c.mean(1)),1);o[on,:3]=(np.median(t,0)*(.55+.45*l)).clip(0,255)*a[on]
        rim=on&~N.binary_erosion(a[...,0]>.5,iterations=2);o[rim,:3]*=.55;return o
def load(d,new):
    d=Path(d);q=json.loads((d/'info.json').read_text('utf8'));b=Image.open(d/'base.png').convert('RGB');cut=Image.open(d/'base_cut.png').convert('RGBA');blade=d/'blade_cut.png'
    p=Ink(b,cut,q['build'],q['colors'],q['beard'],q.get('coat') or False,weapon=q.get('weapon','none'),blade=Image.open(blade) if blade.exists() else None,view=q['view'],armor=True);p.cut0=cut;p.q=q;return p.dress(b,new)
