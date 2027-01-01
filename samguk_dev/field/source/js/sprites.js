// 동작 그림(2.5D) 병사. 병종마다 그림 한 장, 그리기 한 번으로 수천 명을 처리한다.
import * as T from 'three';
import {lookOf} from './look.js';
export {lookOf};
import {COMMON} from './shaders.js';
// 가장자리가 반투명해도 화면 자체는 불투명하게 남긴다(페이지 배경이 하얗게 비치는 것 방지)
export const SOLID={blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
// 반투명한 것도 화면 불투명도를 깎지 않는다
export const VEIL={blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
const TAU=Math.PI*2;
const PX=2.12/310;                                    // 원본 그림 1픽셀이 전장에서 차지하는 길이
export const TROOPS=['infantry','spearman','archer','cavalry'],SPARE='gen_a';      // 병종은 늘, 장수는 싸울 때만 받는다
const UNITS={},FEW={has:k=>!TROOPS.includes(k)},MOUNT={has:k=>RIDE.has(k)||FEW.has(k)};
const RIDE=new Set(['cavalry']),PLAIN=new Set();                                // 편 색을 입히지 않는 이름난 장수   // 장수는 몇 명뿐, 말 탄 병종
const V=COMMON+`attribute vec4 iA,iB,iC,iD,iE;varying vec2 vU;varying float vS,vD,vL,vH,vA;
void main(){vA=iE.y;vH=-iC.y-(1.-position.y)*iC.w;vec2 q=position.xy;vec4 m=viewMatrix*vec4(iA.xyz,1.);vec2 o=vec2((iC.x+q.x*iC.z)*iD.x,-iC.y-(1.-q.y)*iC.w);float ts=sin(iE.x),tc=cos(iE.x);m.xy+=vec2(o.x*tc-o.y*ts,o.x*ts+o.y*tc)*iA.w;
 vU=vec2(mix(iB.x,iB.z,q.x),mix(iB.w,iB.y,q.y));vS=iD.y;vL=iD.z;vD=-m.z;gl_Position=projectionMatrix*m;
 vec4 n=projectionMatrix*vec4(m.xy,min(m.z+.95,-.31),1.);gl_Position.z=n.z/n.w*gl_Position.w;}`;       // 발이 땅에 파묻히지 않게 깊이만 살짝 앞으로
const F=COMMON+`uniform sampler2D uTex;uniform vec3 uTA,uTB,uFA,uFB;varying vec2 vU;varying float vS,vD,vL,vH,vA;
void main(){vec4 t=texture2D(uTex,vU);float cut=mix(.5,.3,smoothstep(40.,260.,vD));float a=clamp((t.a-cut)/max(fwidth(t.a),.001)+.5,0.,1.)*vA;if(a<.25)discard;
 vec3 c=min(t.rgb/max(t.a,.12),vec3(1.));float mx=max(c.g,c.b),gr=c.g/max(c.r,.02),red=smoothstep(.03,.09,c.r-mx)*max(smoothstep(.47,.37,gr),smoothstep(.80,.90,c.b/max(c.g,.02))*smoothstep(.72,.58,gr));
 if(vS>1.5){}else if(vS<.5)c=mix(c,mix(uTA*.72,uTA,smoothstep(12.,90.,vD))*(c.r*2.2+.04),red);else c=mix(c,mix(uTB*.78,uTB,smoothstep(12.,90.,vD))*(c.r*1.95+.04),red);
 if(vS<1.5){float l=dot(c,vec3(.3,.59,.11));c=mix(c,(vS<.5?uFA:uFB)*(l*1.25+.03),.19+.17*smoothstep(60.,260.,vD));}   // 멀수록 부대 전체에 편 색이 돈다
 float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,mix(1.,1.35,smoothstep(60.,240.,vD)));c=(c-.10*smoothstep(60.,220.,vD))*mix(1.02,1.5,smoothstep(60.,240.,vD))*vL;   // 들판의 햇빛과 같은 따뜻한 색
 c*=mix(.58,1.,smoothstep(-.05,.62,vH));gl_FragColor=vec4(mix(c,vec3(.79,.79,.73),smoothstep(600.,2000.,vD)*.6),a);}`;
// 같은 그림을 햇빛 반대쪽 땅에 눕혀 그림자로 쓴다
const SV=COMMON+`attribute vec4 iA,iB,iC,iD;varying vec2 vU;varying float vF;
void main(){vec2 q=position.xy;float x=(iC.x+q.x*iC.z)*iD.x*iA.w,h=(-iC.y-(1.-q.y)*iC.w)*iA.w;vec2 d=vec2(.66,-.42);vec3 p=iA.xyz+vec3(d.x*h+.54*x,.07,d.y*h+.84*x);
 vU=vec2(mix(iB.x,iB.z,q.x),mix(iB.w,iB.y,q.y));vec4 m=viewMatrix*vec4(p,1.);vF=(1.-smoothstep(110.,230.,-m.z))*iD.w;m.z+=.12;gl_Position=vF<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m;}`;
const SF=COMMON+`uniform sampler2D uTex;varying vec2 vU;varying float vF;void main(){float a=texture2D(uTex,vU).a;if(a<.2)discard;gl_FragColor=vec4(.06,.055,.03,smoothstep(.2,.7,a)*.42*vF);}`;
// 무기 궤적: 칼은 초승달, 창은 앞으로 뻗는 빛줄기
const TV=`attribute vec4 iA,iB;varying vec2 v;varying vec2 vK;void main(){v=position.xy*2.-1.;vK=iB.xy;vec3 f=vec3(sin(iA.w),0.,cos(iA.w)),p=iA.xyz;
 if(iB.x<.5){vec3 n=normalize(vec3(f.z,0.,-f.x)*.45+vec3(0.,.9,0.));p+=(f*v.x+n*v.y)*iB.z;}
 else{vec3 w=normalize(cross(f,cameraPosition-p));p+=f*(mix(-.1,1.,smoothstep(0.,.45,iB.y))*(.5+.5*v.x))*iB.z+w*v.y*.045*iB.w;}
 vec4 m=viewMatrix*vec4(p,1.);m.z+=1.;gl_Position=projectionMatrix*m;}`;
const TF=`varying vec2 v;varying vec2 vK;void main(){float a,fade=1.-smoothstep(.55,1.,vK.y);
 if(vK.x<.5){float r=length(v),g=atan(v.y,v.x),h=mix(2.1,-.75,smoothstep(0.,.65,vK.y)),t=(g-h)/1.5;a=smoothstep(0.,.06,t)*(1.-smoothstep(.06,.8,t))*smoothstep(.76,.93,r)*(1.-smoothstep(.95,1.,r))*.6;}
 else a=(1.-smoothstep(.15,1.,abs(v.y)/max(.05,1.-smoothstep(.55,1.,v.x))))*smoothstep(-1.,.6,v.x)*.8;
 a*=fade;if(a<.01)discard;gl_FragColor=vec4(1.,.97,.88,a);}`;
class Trails{
  constructor(scene,max=260){this.max=max;this.n=0;const g=this.g=quad();this.a=['iA','iB'].map(n=>{const b=new T.InstancedBufferAttribute(new Float32Array(max*4),4);b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b);return b;});g.instanceCount=0;
    const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:TV,fragmentShader:TF,transparent:true,depthWrite:false,side:T.DoubleSide,...VEIL}));m.frustumCulled=false;m.renderOrder=2;scene.add(m);}
  put(x,y,z,h,thrust,t,size,fat){if(this.n>=this.max)return;const i=this.n++*4,[A,B]=this.a.map(b=>b.array);A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=h;B[i]=thrust?1:0;B[i+1]=t;B[i+2]=size;B[i+3]=fat;}
  flush(){this.g.instanceCount=this.n;for(const b of this.a){b.clearUpdateRanges();b.addUpdateRange(0,this.n*4);b.needsUpdate=true;}this.n=0;}
}
// 병종별 공격 몸짓: 내딛는 거리, 몸 기울기, 궤적(창=찌르기), 무기 높이·길이·굵기
const MOVES={infantry:{step:.6,lean:.07,rear:.06,y:1.15,size:1.5,fat:1},spearman:{step:.75,lean:.05,rear:.03,thrust:1,y:1.2,size:2.6,fat:1},cavalry:{step:1.5,lean:.09,rear:.2,thrust:1,y:2.05,size:4.3,fat:1.7},slash:{step:1.3,lean:.03,rear:.05,y:2.1,size:2.5,fat:1}};
const ease=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const loaded={},made={};
// 그림 한 장(units/이름.webp)과 자리표(units/이름.json)를 받는다. 없으면 이름 없는 부장으로 대신한다
const calls={};
const fetchOne=k=>calls[k]??=Promise.all([fetch('units/'+k+'.json').then(r=>r.ok?r.json():Promise.reject(k)),new Promise((ok,no)=>{const i=new Image();i.onload=()=>(i.decode?.()||Promise.resolve()).catch(()=>{}).then(()=>ok(i));i.onerror=no;i.src='units/'+k+'.webp';})]).then(([u,i])=>{UNITS[k]=u;loaded[k]=i;if(u.plain)PLAIN.add(k);return true;}).catch(()=>{delete calls[k];return false;});
export const loadSprites=()=>Promise.all([...TROOPS,SPARE].map(fetchOne)).then(r=>r.every(Boolean));
let cast=[];
// 작전을 짜는 동안 미리 받아 둔다(출진을 눌렀을 때 기다리지 않게)
export function preload(list){list=[...new Set(list)];cast=[...new Set([...cast,...list])];list.forEach(fetchOne);}
// list: 이번 전투에 나오는 장수들, chief: 우리 총대장(제 그림이 없으면 이름 없는 부장의 고화질)
export async function loadGenerals(list,chief){
  const was={...SHRINK};for(const k in SHRINK)delete SHRINK[k];
  const now=[...new Set([...list,...(chief?[chief,chief+HD]:[])])],wait=(L,ms)=>Promise.race([Promise.all(L.map(fetchOne)),new Promise(r=>setTimeout(r,ms))]);
  const drop=k=>{for(const s of'+-')if(made[k+s]){made[k+s].dispose();delete made[k+s];}delete loaded[k];delete calls[k];};
  for(const k of cast)if(!now.includes(k)&&k!==SPARE)drop(k);   // 지난 전투에만 나온 장수 그림은 버려서 폰 메모리를 지킨다
  cast=now;await wait(now,12000);if(!chief)return;
  const c=loaded[chief]?chief:SPARE;if(c===SPARE){cast=[...now,SPARE+HD];await wait([SPARE+HD],6000);}
  SHRINK[c]=SHRINK[c+HD]=.75;const redo=[...new Set([...Object.keys(was),c,c+HD])].filter(k=>was[k]!==SHRINK[k]&&(made[k+'-']||made[k+'+']));redo.forEach(drop);await wait(redo.filter(k=>cast.includes(k)||k===SPARE),8000);
}
const quad=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);return g;};
// 병사 그림은 한 번만 올리고 전투가 바뀌어도 다시 쓴다. 가벼운 설정은 4분의 3 크기
// 총대장은 줄이지 않는다. 가까이서 서 있을 때는 고화질 그림(이름_hd)을 쓴다
const HD='_hd',HDRANGE=80*80,SHRINK={};
function textureOf(key,light){
  const id=key+(light?'-':'+');if(made[id])return made[id];if(loaded[key]===true)return made[key+(light?'+':'-')];
  const u=UNITS[key],k=light?SHRINK[key]??(FEW.has(key)?.6:.75):1,c=document.createElement('canvas');c.width=u.w*k;c.height=u.h*k;c.getContext('2d').drawImage(loaded[key],0,0,c.width,c.height);
  const t=made[id]=new T.CanvasTexture(c);t.premultiplyAlpha=true;t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.keep=true;t.size=k;
  // 큰 원본은 놓아주고, 잠깐 나오는 장수는 올린 뒤 캔버스도 비운다(폰 메모리)
  loaded[key]=true;if(FEW.has(key)&&key!==SPARE)t.onUpdate=()=>{t.onUpdate=null;c.width=c.height=1;t.hollow=true;};return t;
}
// 두 군대의 옷 색. 그림은 그대로 두고 색 값만 바꾸므로 속도 차이가 없다
const TEAM={uTA:{value:new T.Vector3()},uTB:{value:new T.Vector3()},uFA:{value:new T.Vector3()},uFB:{value:new T.Vector3()}};
export function dye(a,b){for(const [k,c,l] of[['A',a,.38],['B',b,.36]]){const [r,g,v]=c,y=r*.3+g*.59+v*.11,m=Math.max(r,g,v,.01),n=l/Math.max(.12,y*.55+m*.45);
  TEAM['uT'+k].value.set(r*n*1.55,g*n*1.55,v*n*1.55);const f=.66/Math.max(.1,y),q=x=>Math.min(1.4,.18+x*f*.85);TEAM['uF'+k].value.set(q(r),q(g),q(v));}}
class Sheet{
  constructor(scene,key,max,half){
    const u=this.u=UNITS[key],t=textureOf(key,half);
    this.max=max;this.n=0;const g=this.g=quad();this.a=['iA','iB','iC','iD','iE'].map(n=>{const b=new T.InstancedBufferAttribute(new Float32Array(max*4),4);b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b);return b;});g.instanceCount=0;
    const mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:V,fragmentShader:F,uniforms:{uTex:{value:t},...TEAM,uTime:{value:0},uPaper:{value:new T.Color()},uInk:{value:new T.Color()},uSideA:{value:new T.Color()},uSideB:{value:new T.Color()}},side:T.DoubleSide,alphaToCoverage:true,...SOLID}));mesh.frustumCulled=false;scene.add(mesh);
    const sh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:SV,fragmentShader:SF,uniforms:{uTex:{value:t}},transparent:true,depthWrite:false,side:T.DoubleSide}));sh.frustumCulled=false;sh.renderOrder=1;scene.add(sh);this.meshes=[mesh,sh];
    this.clips=Object.keys(u.ms);this.ends=Object.fromEntries(this.clips.map(c=>{let s=0;return[c,u.ms[c].map(v=>s+=v)];}));
  }
  // 동작의 지난 시간(ms) → 장면 번호
  at(clip,ms){const e=this.ends[clip];for(let i=0;i<8;i++)if(ms<e[i])return i;return 7;}
  put(x,y,z,scale,dir,flip,clip,frame,side,light,tilt=0,fade=1){
    if(this.n>=this.max)return;const [A,B,C,D,E]=this.a.map(b=>b.array),i=this.n++*4,f=this.u.f[(dir*this.clips.length+this.clips.indexOf(clip))*8+frame],W=this.u.w,H=this.u.h;
    A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=scale;B[i]=f[0]/W;B[i+1]=f[1]/H;B[i+2]=(f[0]+f[2])/W;B[i+3]=(f[1]+f[3])/H;
    C[i]=f[4]*PX;C[i+1]=f[5]*PX;C[i+2]=f[6]*PX;C[i+3]=f[7]*PX;D[i]=flip;D[i+1]=side;D[i+2]=light;D[i+3]=clip==='fall'?0:1;E[i]=tilt*flip;E[i+1]=fade;
  }
  flush(){const on=this.n>0;for(const m of this.meshes)m.visible=on;this.g.instanceCount=this.n;if(on)for(const b of this.a){b.clearUpdateRanges();b.addUpdateRange(0,this.n*4);b.needsUpdate=true;}this.n=0;}   // 그릴 것이 없으면 보내지 않는다
}
export class SpriteArmy{
  constructor(scene,light,gl){
    const all=[...TROOPS,SPARE];this.ready=all.every(k=>loaded[k]);if(!this.ready)return;for(const k of cast)if(loaded[k]&&!all.includes(k))all.push(k);
    this.sheets=Object.fromEntries(all.map(k=>[k,new Sheet(scene,k,FEW.has(k)?60:RIDE.has(k)?2600:5200,light)]));
    if(gl)for(const k of all)gl.initTexture(textureOf(k,light));   // 싸움 도중에 처음 올리느라 멈칫하지 않게
    this.trails=new Trails(scene);const g=this.sg=quad();this.sa=new T.InstancedBufferAttribute(new Float32Array(1400*4),4);this.sa.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',this.sa);g.instanceCount=0;this.sn=0;
    const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 iA;varying vec2 v;void main(){v=position.xy-.5;vec4 m=viewMatrix*vec4(iA.x+v.x*iA.w,iA.y,iA.z+v.y*iA.w*.75,1.);m.z+=.14;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.05,.045,.02,.72*(1.-smoothstep(.05,.5,length(v))));}'}));m.frustumCulled=false;m.renderOrder=1;scene.add(m);
  }
  // 폰이 그래픽 메모리를 회수했다가 돌려준 뒤: 비운 장수 그림은 쓰지 않고 부장 그림으로 대신한다
  restored(){for(const k in made)if(made[k].hollow){const n=k.slice(0,-1);made[k].dispose();delete made[k];delete loaded[n];delete calls[n];delete this.sheets?.[n];}}
  aim(camera){const e=camera.matrixWorld.elements;this.yaw=Math.atan2(e[8]+e[4]*.0001,e[10]);}   // 카메라 뒤쪽 방향
  // st: {down:쓰러진 비율(초), att:공격 진행 0~1, amp:이동 세기, ph:걸음 위상, hit:맞는 동작 ms}
  draw(look,x,y,z,rot,cam,time,seed,side,scale,st,keep=null,at=0){
    // 카메라가 보는 방향을 모두에게 똑같이 써서 한 대열이 같은 쪽을 본다. 경계에서는 전에 보던 쪽을 지킨다(깜빡임 방지)
    if(!this.sheets[look])look=SPARE;const s=this.sheets[look];if(PLAIN.has(look))side=2;const rel=(rot-this.yaw)/(Math.PI/4);let k=Math.round(rel);
    if(keep){const p=keep[at];let d=(rel-p)%8;if(d>4)d-=8;if(d<-4)d+=8;if(Math.abs(d)<.68)k=p;}
    k=((k%8)+8)%8;if(k>4)k-=8;if(keep)keep[at]=k;
    let clip='idle',fr,tilt=0;const blow=st.mv&&s.ends.slash?'slash':'attack';
    if(st.down>0){clip='fall';fr=s.at('fall',st.down*1000);}
    else if(st.att<1&&st.amp<.75){clip=blow;fr=s.at(blow,st.att*s.ends[blow][7]);const M=MOVES[MOUNT.has(look)?blow==='slash'?'slash':'cavalry':look];
      if(M){   // 뒤로 젖혔다가 내딛으며 친다. 멀면 그림만, 가까우면 궤적도
        const e=s.ends.attack,h=e[Math.max(0,s.u.hit-1)]/e[7],a=st.att,out=ease(h-.22,h,a)*(1-ease(h+.16,1,a)),back=ease(0,h-.2,a)*(1-ease(h-.2,h,a)),sn=Math.sin(rot),cs=Math.cos(rot),go=(out*M.step-back*M.step*.25)*scale;
        x+=sn*go;z+=cs*go;tilt=(back*M.rear-out*M.lean)*Math.abs(Math.sin(k*Math.PI/4));
        const dx=x-cam.x,dz=z-cam.z,t=(a-h+.1)/.34;if(t>0&&t<1&&dx*dx+dz*dz<8100)this.trails.put(x,y+M.y*scale,z,rot,M.thrust,t,M.size*scale,M.fat);
      }}
    else if(st.hit>=0){clip='hit';fr=s.at('hit',st.hit);}
    else if(st.amp>.45){clip=st.charge&&s.ends.charge?'charge':'run';fr=Math.floor(((st.ph/TAU)%1+1)%1*8);}
    else fr=s.at('idle',(time*1000+seed*1200)%s.ends.idle[7]);
    const near=clip==='idle'&&this.sheets[look+HD],dist=near?(x-cam.x)**2+(z-cam.z)**2:0;   // 고화질은 가까이 서 있을 때만
    (near&&dist<HDRANGE?near:s).put(x,y,z,scale,Math.abs(k),k<0?-1:1,clip,fr,side,.92+seed*.14,tilt,st.fade??1);
    const dx=x-cam.x,dz=z-cam.z;if(dx*dx+dz*dz<11000&&this.sn<1400&&st.down<=.5){const i=this.sn++*4,A=this.sa.array;A[i]=x;A[i+1]=y+.05;A[i+2]=z;A[i+3]=(MOUNT.has(look)?3.1:1.45)*scale;}
  }
  flush(){this.trails.flush();for(const k in this.sheets)this.sheets[k].flush();this.sg.instanceCount=this.sn;this.sa.clearUpdateRanges();this.sa.addUpdateRange(0,this.sn*4);this.sa.needsUpdate=true;this.sn=0;}
}
