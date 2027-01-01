import {GuardLayer} from './guard.js';
import {lord} from './three.js';
import {Keep} from './front.js';
const GUARD=new Set(['foot']),RIDER=new Set(['horse']),BOWMAN=new Set(['bow']);
import {SpriteArmy,lookOf,SOLID,VEIL} from './sprites.js';
import {FALLEN,ARROWS,PLANT,PROPS_AT,CLOSE as K} from './data.js';
import {surfaces,props,treeTexture} from './surfaces.js';
import {ACTION,FRONT} from './data.js';
import {scenery,skiff} from './scenery.js';
// 화면 그리기. 가까운 병사는 자세히, 먼 병사는 단순하게 나눠 그린다.
import * as THREE from 'three';
import {kitGeometry} from './models.js';
import * as S from './shaders.js';
import {HILL} from './data.js';
const MAXN=7600;
const U={uTime:{value:0},uSim:{value:0},uFogK:{value:1},uClear:{value:new THREE.Vector3(0,0,0)},uPaper:{value:new THREE.Color(.955,.95,.935)},uInk:{value:new THREE.Color(.075,.068,.085)},uSideA:{value:new THREE.Color(.09,.27,.78)},uSideB:{value:new THREE.Color(.80,.10,.09)}};
const mat=(v,f,u={},o={})=>new THREE.ShaderMaterial({vertexShader:v,fragmentShader:f,uniforms:{...U,...u},...o});

class Batch{ // 같은 모양을 한 번에 그리는 묶음
  constructor(scene,name,max,{outline=0,sweep=0,hatch=0,cloth=null}={}){
    const g=kitGeometry(name);this.max=max;this.n=0;this.a=['iA','iB','iC'].map(k=>{const b=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,b);return b;});this.g=g;
    g.instanceCount=0;const u={uSweep:{value:sweep},uHatch:{value:hatch}};
    const add=m=>{const x=new THREE.Mesh(g,m);x.frustumCulled=false;scene.add(x);};
    if(cloth)add(mat(S.clothV,S.clothF,{uTex:{value:cloth}},{side:THREE.DoubleSide}));
    else{add(mat(S.soldierV,S.soldierF,u,{side:name==='general'?THREE.DoubleSide:THREE.FrontSide}));if(outline)add(mat(S.outlineV,S.outlineF,{...u,uW:{value:outline}},{side:THREE.BackSide}));}
  }
  put(x,y,z,r,ph,am,at,de,lum,side,sc,kind){if(this.n>=this.max)return;const i=this.n++*4,[a,b,c]=this.a.map(k=>k.array);
    a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=r;b[i]=ph;b[i+1]=am;b[i+2]=at;b[i+3]=de;c[i]=lum;c[i+1]=side;c[i+2]=sc;c[i+3]=kind;}
  flush(){this.g.instanceCount=this.n;for(const b of this.a){b.clearUpdateRanges?.();b.addUpdateRange?.(0,this.n*4);b.needsUpdate=true;}this.n=0;}
}
let puff=null;
function puffTexture(){ // 먼지 무늬를 한 번만 만들어 두고 쓴다(휴대폰 부담 줄이기)
  if(puff)return puff;const N=128,d=new Uint8Array(N*N*4),R=Array.from({length:4096},()=>Math.random()),v=(x,y,n)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const r=(p,q)=>R[(((p%n+n)%n)+((q%n+n)%n)*61+n*7)%4096];return(r(i,j)*(1-a)+r(i+1,j)*a)*(1-b)+(r(i,j+1)*(1-a)+r(i+1,j+1)*a)*b;};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0,w=.55;for(const n of[5,11,23,47]){s+=v(x/N*n,y/N*n,n)*w;w*=.48;}d.fill(Math.min(255,s*255),(y*N+x)*4,(y*N+x)*4+4);}
  puff=new THREE.DataTexture(d,N,N);puff.wrapS=puff.wrapT=THREE.RepeatWrapping;puff.magFilter=puff.minFilter=THREE.LinearFilter;puff.needsUpdate=true;return puff;}
function arrowGeometry(){ // 대·촉·깃 (먼 거리에서도 보이게 굵기는 셰이더가 조절)
  const P=[],K=[],quad=(a,b,c,d,k)=>{P.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<6;i++)K.push(k,0);};
  for(const [x,y] of[[1,0],[0,1]]){quad([-x,-y,-.6],[x,y,-.6],[x,y,.5],[-x,-y,.5],0);quad([-x*2.4,-y*2.4,.5],[x*2.4,y*2.4,.5],[0,0,.72],[0,0,.72],1);quad([-x*4,-y*4,-.62],[x*4,y*4,-.62],[x*2,y*2,-.36],[-x*2,-y*2,-.36],2);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(K,2));return g;}
class Pool{ // 먼지·화살 재사용
  constructor(scene,geo,m,max){this.max=max;this.i=0;this.g=new THREE.InstancedBufferGeometry();if(geo.index)this.g.setIndex(geo.index);this.g.setAttribute('position',geo.attributes.position);this.g.setAttribute('uv',geo.attributes.uv);
    this.A=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);this.B=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);this.g.setAttribute('iA',this.A);this.g.setAttribute('iB',this.B);this.g.instanceCount=max;
    const x=new THREE.Mesh(this.g,m);x.frustumCulled=false;x.renderOrder=2;scene.add(x);}
}

/* ───── 시점(카메라) : 같은 update, 다른 자리 ───── */
class HillView{ // 언덕 위 1인칭 지휘
  constructor(){this.yaw=0;this.pitch=-.33;this.zoom=1;}
  get first(){return true;}
  drag(dx,dy){const k=.0032/this.zoom;this.yaw=THREE.MathUtils.clamp(this.yaw+dx*k,-1.15,1.15);this.pitch=THREE.MathUtils.clamp(this.pitch+dy*k,-.75,.12);}
  update(R,out){const y=R.terrain.height(0,HILL)+(R.battle.mission?44:5);out.p.set(0,y+Math.sin(U.uTime.value*.9)*.05,HILL);out.l.set(-Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch)).add(out.p);
    const a=R.camera.aspect;out.fov=(a<1?64:44)/this.zoom;}
}
class MapView{ // 전황도(위에서 내려다봄)
  constructor(){this.x=0;this.z=0;this.zoom=1;}
  drag(dx,dy){this.x=THREE.MathUtils.clamp(this.x-dx*.7/this.zoom,-220,220);this.z=THREE.MathUtils.clamp(this.z-dy*.7/this.zoom,-190,190);}
  update(R,out){const a=R.camera.aspect,h=(a<1?Math.min(900,310/a+210):Math.max(400,560/a+40))/this.zoom;const shift=a<1?h*.13:h*.05;out.p.set(this.x,h,this.z+h*.3+shift);out.l.set(this.x,0,this.z+shift);out.fov=50;}
}
export class WatchView{ // 가까이서 관전. 끌면 둘러보고, 가만두면 천천히 돈다
  constructor(focus){this.focus=focus;this.yaw=.5;this.high=.34;this.zoom=1;this.p=null;}
  get close(){return true;}
  drag(dx,dy){this.yaw-=dx*.006;this.high=THREE.MathUtils.clamp(this.high+dy*.004,.12,1.1);this.held=2.5;}
  // 성 싸움에서는 카메라가 늘 싸우는 쪽 땅에 머문다(성벽 너머나 성문 안에 서면 벽이 병사를 다 가린다)
  #spotZ(R,reach){const c=Math.cos(this.yaw);if(R.battle.def.id!=='siege')return this.p.z+c*reach;const off=(this.p.z-Keep.z)*Keep.out;this.side=off<-22?-1:off>-12?1:this.side||1;
    return Keep.z+Keep.out*this.side*Math.max(38,off*this.side+Math.max(.25,Math.abs(c))*reach);}
  update(R,out,dt){const f=this.focus();if(!f)return;this.p??={x:f.x,z:f.z};const k=Math.min(1,dt*(f.hero?7:2.5));this.cut=R.battle.drill?1:f.hero?(f.r*.62)**2:55;this.p.x+=(f.x-this.p.x)*k;this.p.z+=(f.z-this.p.z)*k;this.held=(this.held||0)-dt;if(this.held<0)this.yaw+=dt*(R.battle.drill?.035:.07);
    const d=Math.max(R.battle.drill?7.25:0,f.r/this.zoom)*(R.battle.drill?Math.max(1,Math.min(1.7,1.23/R.camera.aspect)):(R.camera.aspect<1?1.25:1)),c=Math.cos(this.high+(f.hero?.22:0)),x=this.p.x+Math.sin(this.yaw)*d*c,z=this.#spotZ(R,d*c),y=R.terrain.height(this.p.x,this.p.z);
    out.p.set(x,Math.max(y+Math.sin(this.high+(f.hero?.22:0))*d,R.terrain.height(x,z)+(R.battle.drill?2.55:3)),z);out.l.set(this.p.x,y+(R.battle.drill?.84:2),this.p.z);out.fov=R.battle.drill?Math.max(33,50*Math.min(1,f.r/this.zoom/7.25)):50;}
}
export class IntroView{ // 개전 연출
  constructor(on){this.t=0;this.on=on;this.k=-1;}
  drag(){}
  update(R,out,dt){this.t+=dt;const t=this.t,H=R.terrain,lp=(a,b,k)=>a+(b-a)*k;let k;
    if(R.battle.mission){
      const sea=R.battle.def.id==='fleet',siege=R.battle.def.id==='siege'&&!R.battle.def.hold;
      if(t<4.2){out.p.set(-120+t*22,sea?33:17,191);out.l.set(0,5,88);this.#cap(0);}
      else if(t<8.4){out.p.set(100-(t-4)*21,sea?38:30,siege?60:-45);out.l.set(0,siege?15:6,siege?-64:-150);this.#cap(1);}
      else{out.p.set(-65+(t-8)*16,148,215);out.l.set(0,0,0);this.#cap(2);}
      out.fov=55;if(t>12.2)this.#cap(3);return;
    }
    if(t<4.2){k=t/4.2;const x=lp(-95,30,k),z=lp(168,150,k);out.p.set(x,H.height(x,z)+lp(5,15,k),z);out.l.set(lp(-30,40,k),4,60);out.fov=50;this.#cap(0);}
    else if(t<8.4){k=(t-4.2)/4.2;const x=lp(70,-18,k),z=lp(-78,-70,k);out.p.set(x,H.height(x,z)+lp(3.2,7,k),z);out.l.set(lp(25,-10,k),6,-125);out.fov=44;this.#cap(1);}
    else{k=Math.min(1,(t-8.4)/3.6);const h=R.battle.hero,y=H.height(h.x,h.z),d=lp(11.5,9.4,k);   // 총대장의 뒷모습 어깨너머로 적진을 본다
      out.p.set(h.x+lp(3.4,1.5,k),y+lp(4.6,3.7,k),h.z+d);out.l.set(h.x+lp(1.6,.55,k),y+lp(2.2,2.5,k),h.z-6);out.fov=46;this.#cap(2);}
    if(t>12.2)this.#cap(3);}
  #cap(i){if(i>this.k){this.k=i;this.on(i);}}
}
export const Views={hill:HillView,map:MapView,watch:WatchView};

export class Renderer{
  constructor(canvas,density){
    this.density=density;this.gl=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});canvas.addEventListener('webglcontextrestored',()=>this.sprites?.restored());this.gl.outputColorSpace=THREE.LinearSRGBColorSpace;THREE.ColorManagement.enabled=false;
    this.surfaces=surfaces();this.props=props();this.treeTex=treeTexture();this.banners=[];this.top=this.pr=Math.min(devicePixelRatio||1,density<1?1.6:1.75); this.camera=new THREE.PerspectiveCamera(45,1,.3,2600);
    this.out={p:new THREE.Vector3(0,90,290),l:new THREE.Vector3(),fov:45};this.from=null;this.shakeAmt=0;this.slow=0;this.tmp=new THREE.Vector3();this.q=new THREE.Quaternion();this.m=new THREE.Matrix4();
    this.resize();addEventListener('resize',()=>this.resize());
  }
  // 전투가 끝나면 그래픽 메모리를 바로 돌려준다(그냥 닫으면 폰이 한참 붙들고 있다)
  close(){this.gl.setAnimationLoop?.(null);this.gl.dispose();this.gl.forceContextLoss();}
  resize(){const w=innerWidth,h=innerHeight;this.w=w;this.h=h;this.gl.setPixelRatio(this.pr);this.gl.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
  load(battle){
    const old=this.scene;
    this.battle=battle;this.terrain=battle.terrain;const sc=this.scene=new THREE.Scene();
    this.guards=new GuardLayer(sc,this.density<1);this.sprites=new SpriteArmy(sc,this.density<1,this.gl);this.after=0;this.banners=[];this.#ground(sc);this.scenery=scenery(this,battle);
    const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),mat(S.skyV,S.skyF,{uMood:{value:.4},uFar:{value:this.#far(battle.def)},uCrop:{value:new THREE.Vector4(0,.08,1,.84)}},{side:THREE.BackSide,depthWrite:false}));sky.frustumCulled=false;sky.renderOrder=-1;sc.add(sky);
    this.b={foot:new Batch(sc,'foot',900,{outline:.009,hatch:0}),horse:new Batch(sc,'horse',600,{outline:.011,hatch:0}),gen:new Batch(sc,'general',24,{outline:.011,hatch:0,sweep:1}),
      footF:new Batch(sc,'footFar',MAXN),horseF:new Batch(sc,'horseFar',3000),pole:new Batch(sc,'flag',260),cloth:new Batch(sc,'cloth',260,{cloth:this.#flagTexture()})};
    this.dust=new Pool(sc,new THREE.PlaneGeometry(1,1),mat(S.dustV,S.dustF,{uPuff:{value:puffTexture()}},{transparent:true,depthWrite:false}),520);this.dustList=Array.from({length:520},()=>({age:9,life:1}));
    this.arrows=new Pool(sc,arrowGeometry(),mat(S.arrowV,S.arrowF,{uStay:{value:new THREE.Vector2(ARROWS.stay,ARROWS.fade)}},{side:THREE.DoubleSide,transparent:true,depthWrite:false,...VEIL}),600);this.arrows.A.array.fill(-99);this.sparks=new Pool(sc,new THREE.PlaneGeometry(1,1),mat(S.sparkV,S.sparkF,{},{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),120);this.sparks.A.array.fill(-99);
    this.sel=this.#strip(sc,120);this.path=this.#strip(sc,70);this.paths=Array.from({length:8},()=>this.#strip(sc,40));
    this.#warm();   // 새 전장의 셰이더를 먼저 준비한 뒤 옛 전장을 비워야 셰이더를 다시 만들지 않는다
    old?.traverse(o=>{const t=o.material?.uniforms?.uTex?.value;if(t&&t!==this.treeTex&&!t.keep)t.dispose();o.dispose?.();o.geometry?.dispose();o.material?.dispose?.();});this.grace=4;this.slow=0;
    battle.bus.on('volley',({u,t})=>this.#volley(u,t));battle.bus.on('cleave',()=>this.shakeAmt=.25);
  }
  // 먼 풍경: 전장마다 다른 그림 한 장
  #far(def){const k=def.sky||'plain';this.fars??={};if(this.fars[k])return this.fars[k];const t=this.fars[k]=new THREE.TextureLoader().load('sky/'+k+'.webp');t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.keep=true;return t;}
  // 처음 보이는 순간 멈칫하지 않도록 모든 그림과 셰이더를 작은 화면에 한 번 그려 둔다
  #warm(){const rt=this.warmTo??=new THREE.WebGLRenderTarget(8,8),back=[],C=new THREE.PerspectiveCamera(50,1,.5,2600);C.position.set(0,120,260);C.lookAt(0,0,0);
    this.scene.traverse(o=>{const g=o.geometry;if(!g)return;back.push([o,o.visible,g,g.instanceCount]);o.visible=true;if(g.isInstancedBufferGeometry)g.instanceCount=Math.max(1,g.instanceCount);});
    try{for(const [o] of back)for(const u of Object.values(o.material?.uniforms||{}))if(u.value?.isTexture)this.gl.initTexture(u.value);this.gl.setRenderTarget(rt);this.gl.render(this.scene,C);}
    finally{this.gl.setRenderTarget(null);for(const [o,v,g,n] of back.reverse()){o.visible=v;if(g.isInstancedBufferGeometry)g.instanceCount=n;}}}
  // 화면 선명도 자동 조절: 전투가 시작되고 4초 뒤부터 재고, 계속 느릴 때만 낮춘다
  #tune(dt){if(this.grace>0){this.grace-=dt;return;}
    this.slow=dt>.03?this.slow+dt:Math.max(0,this.slow-dt*.5);const low=Math.min(1,this.top);
    this.avg=(this.avg||dt)*.97+dt*.03;
    if(this.probe){if((this.probe.t-=dt)<0){const p=this.probe;this.probe=null;if(this.avg>p.was*.93){this.pr=this.top=p.pr;this.held=true;this.resize();}this.slow=0;}return;}   // 낮춰도 빨라지지 않으면(절전 30장 고정 등) 화질을 되돌리고 그만둔다
    if(!this.held&&this.slow>2.5&&this.pr>low){this.probe={t:3,was:this.avg,pr:this.pr};this.pr=Math.max(low,this.pr*.8);this.top=this.pr;this.slow=0;this.resize();}}
  setView(v,blend=1.3){if(blend&&this.view){this.from={p:this.camera.position.clone(),q:this.camera.quaternion.clone(),f:this.camera.fov,t:0,d:blend};}else this.from=null;this.view=v;}
  #flagTexture(){const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,256,128);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='900 98px "Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR","Batang",serif';g.fillText(this.battle.def.own?.flag||'漢',64,68);g.fillText(this.battle.def.eflag||'敵',192,68);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t;}
  #ground(sc){
    const T=this.terrain,N=T.n,g=new THREE.PlaneGeometry(T.half*2,T.half*2,N,N).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,T.height(p.getX(i),p.getZ(i)));g.computeVertexNormals();
    const w=[0,1,2,3].map(i=>new THREE.Vector3(...(T.woods[i]||[0,0,0])));sc.add(new THREE.Mesh(g,mat(S.groundV,S.groundF,{uWood:{value:w},grass:{value:this.surfaces[0]},earth:{value:this.surfaces[1]},rock:{value:this.props.rock},uSnow:{value:this.battle.def.snow||0}})));
    // 나무: 먹 덩어리
    const k=[];const rnd=(a,b)=>a+Math.random()*(b-a);const n=this.battle.def.id==="fleet"?0:this.density<1?800:1700;
    for(const [x,z,r] of T.woods)for(let i=0;i<r*r*.055;i++){const a=rnd(0,6.28),q=Math.sqrt(Math.random())*r*.95;k.push([x+Math.cos(a)*q,z+Math.sin(a)*q,rnd(2.6,4.4)]);}
    let guard=0;while(k.length<n&&guard++<9000){const x=rnd(-640,640),z=rnd(-660,420);if(Math.abs(x)<338&&z>-318&&z<232)continue;if(Math.abs(x)<150&&z>225)continue;if(Math.sin(x*.021)*Math.cos(z*.027)+rnd(-.5,.5)>.15)k.push([x,z,rnd(3,6)]);}
    this.#plants(sc,k.map(([x,z,s])=>{const wild=Math.abs(x)>330||z<-310,r=Math.random();return[x,T.height(x,z)-.3,z,s*(wild?2.5:2.35),wild?(r<.42?PLANT.fir:r<.66?PLANT.pine:r<.78?PLANT.oak:r<.86?PLANT.birch:r<.95?PLANT.bush:PLANT.boulder):(r<.5?PLANT.oak:r<.7?PLANT.birch:r<.84?PLANT.pine:PLANT.fir),.82+Math.random()*.3];}).map(p=>{const F=this.battle.def.trees;if(F&&p[4]<4)p[4]=PLANT[F[p[4]%F.length]];return p;}).map(p=>{if(p[4]===PLANT.bush||p[4]===PLANT.boulder)p[3]*=.42;return p;}).concat(this.#props()));
  }
  // 막사·북·공성 장비와 강가의 갈대, 들판의 바위와 덤불
  #props(){const T=this.terrain,id=this.battle.def.id,L=(PROPS_AT[this.battle.def.hold?'keep':id]||PROPS_AT.field).map(([k,x,z,s])=>[x,T.height(x,z)-.1,z,s,PLANT[k],1]).filter(p=>p[1]<14);if(id==='fleet')return L;
    const h=i=>{const v=Math.sin(i*91.7+17.3)*43758.5453;return v-Math.floor(v);};
    if(id==='river')for(let i=0;i<150;i++){const x=(h(i)-.5)*620,s=i%2?1:-1,z=s*(41+h(i+500)*7);if(Math.abs(Math.abs(x)-FRONT.bridge)<FRONT.span+5)continue;L.push([x,T.height(x,z)-.2,z,3.2+h(i+900)*2.4,PLANT.reed,.85+h(i+70)*.25]);}
    if(!this.battle.def.size)for(let i=0;i<46;i++){const x=(h(i+40)-.5)*600,z=-300+h(i+333)*520;if(Math.abs(x)<120&&Math.abs(z)<130||id==='river'&&Math.abs(z)<54||id==='siege'&&(z-Keep.z)*Keep.out<24||id==='gorge')continue;const b=h(i+77)<.45;L.push([x,T.height(x,z)-.15,z,b?1.5+h(i)*1.6:1.7+h(i)*1.5,b?PLANT.boulder:PLANT.bush,.86+h(i+5)*.2]);}
    return L;}
  #billboards(sc,n,near=0){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);const A=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4),B=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);g.setAttribute('iA',A);g.setAttribute('iB',B);g.instanceCount=n;
    const m=new THREE.Mesh(g,mat(S.treeV,S.treeF,{uTex:{value:this.treeTex},uNear:{value:near}},{side:THREE.DoubleSide,alphaToCoverage:true,...SOLID}));m.frustumCulled=false;sc.add(m);return{g,A,B,m};}
  #plants(sc,list){const L=this.#billboards(sc,list.length);list.forEach(([x,y,z,s,k,l],i)=>{L.A.setXYZW(i,x,y,z,s);L.B.setXYZW(i,k,1,0,l);});}
  // 풀포기: 가까이서 볼 때 병사의 발밑을 덮어 땅과 이어 준다
  #strip(sc,n){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aE',new THREE.BufferAttribute(new Float32Array(n*2),1));const ix=[];for(let i=0;i<n-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);
    const m=new THREE.Mesh(g,mat(S.decalV,S.decalF,{uCol:{value:U.uSideA.value},uDash:{value:0},uAlpha:{value:.92}},{side:THREE.DoubleSide,transparent:true,depthTest:false}));m.frustumCulled=false;m.renderOrder=3;sc.add(m);return{m,g,n};}
  #line(s,pts,w,dash){const P=s.g.attributes.position,E=s.g.attributes.aE;let e=0;for(let i=0;i<s.n;i++){const j=Math.min(i,pts.length-1),a=pts[Math.max(0,j-1)],b=pts[Math.min(pts.length-1,j+1)],p=pts[j];let dx=b[0]-a[0],dz=b[1]-a[1];const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;const ww=p[2]??w;
      if(j)e+=i<pts.length?Math.hypot(p[0]-pts[j-1][0],p[1]-pts[j-1][1]):0;P.setXYZ(i*2,p[0]-dz*ww,this.terrain.height(p[0],p[1])+.7,p[1]+dx*ww);P.setXYZ(i*2+1,p[0]+dz*ww,this.terrain.height(p[0],p[1])+.7,p[1]-dx*ww);E.setX(i*2,e);E.setX(i*2+1,e);}P.needsUpdate=E.needsUpdate=true;s.m.material.uniforms.uDash.value=dash;s.m.visible=true;}
  #arrow(s,u,w,alpha){const t=u.target&&(u.tactic.id==='hunt'||u.tactic.id==='charge'||u.tactic.id==='assault'||u.tactic.id.startsWith('flank'))?u.target:null,g=t||u.goal,d=Math.hypot(g.x-u.x,g.z-u.z);
    if(!u.fighting||u.contacts.length||(!u.moving&&!t)||d<14){s.m.visible=false;return;}
    const flank=u.tactic.step<2,q=[],a=u.goal;for(let i=0;i<s.n;i++){const k=i/(s.n-1);let x=u.x+(g.x-u.x)*k,z=u.z+(g.z-u.z)*k;if(flank&&t){const m=1-k,cx=2*a.x-(u.x+g.x)/2;x=m*m*u.x+2*m*k*Math.max(-290,Math.min(290,cx))+k*k*g.x;z=m*m*u.z+2*m*k*a.z+k*k*g.z;}q.push([x,z,k>.84?w*3.4*(1-k)/.16:w]);}
    this.#line(s,q,w,1);s.m.material.uniforms.uCol.value=t?U.uSideB.value:U.uSideA.value;s.m.material.uniforms.uAlpha.value=alpha;}
  mark(u){if(this.view.close)u=null; // 고른 부대 테두리와 진행 방향, 나머지 아군의 작전
    const own=this.battle.units.filter(v=>!v.side.i&&v!==u),fat=Math.max(.6,this.camera.position.y/260);this.paths.forEach((s,i)=>own[i]&&!this.view.close?this.#arrow(s,own[i],fat,.38):s.m.visible=false);
    if(!u||!u.fighting){this.sel.m.visible=this.path.m.visible=false;return;}
    const s=Math.sin(u.h),c=Math.cos(u.h),W=u.width/2+4,D=u.depth/2+4,pts=[];const cor=[[-W,-D],[W,-D],[W,D],[-W,D],[-W,-D]];
    for(let k=0;k<4;k++)for(let i=0;i<14;i++){const a=cor[k],b=cor[k+1],t=i/14,lx=a[0]+(b[0]-a[0])*t,lz=a[1]+(b[1]-a[1])*t;pts.push([u.x-c*lx+s*lz,u.z+s*lx+c*lz]);}pts.push(pts[0]);
    const wide=Math.max(.7,this.camera.position.y/210)/(this.view.zoom>1.5?1.5:1);this.#line(this.sel,pts,wide,0);
    this.#arrow(this.path,u,wide*1.5,.95);
  }
  #volley(u,t){const A=this.arrows.A.array,B=this.arrows.B.array,n=Math.min(ARROWS.most,Math.ceil(u.n*ARROWS.share));for(let k=0;k<n;k++){const i=(this.arrows.i++%this.arrows.max)*4,a=Math.random()*u.n|0,b=Math.random()*t.n|0;if(t.n<1)return;
      A[i]=u.wall?u.x+(a%30-15)*2:u.px[a];A[i+1]=u.wall?ACTION.wallY+2:this.terrain.height(u.px[a],u.pz[a])+(u.ship?7:2);A[i+2]=u.wall?Keep.z:u.pz[a];A[i+3]=U.uSim.value+Math.random()*.14;B[i]=t.px[b]+Math.random()*4-2;B[i+1]=this.terrain.height(t.px[b],t.pz[b]);B[i+2]=t.pz[b]+Math.random()*4-2;B[i+3]=1.5+Math.random()*.25;}this.arrows.A.needsUpdate=this.arrows.B.needsUpdate=true;}
  puff(x,z,s,life=2.4,vx=0,vz=0){if(this.terrain.id==='river'&&Math.abs(z)<45)return;   // 나무다리 위에는 흙먼지가 없다
    const d=this.dustList[this.dust.i++%this.dust.max];Object.assign(d,{x,z,s,life,vx,vz,age:0,r:Math.random(),y:this.level(x,z)});}
  #dustTick(dt){ // 발밑에서 피어올라 흩어지는 흙먼지 + 창칼이 부딪히는 불꽃
    const A=this.dust.A.array,B=this.dust.B.array,cp=this.camera.position,small=this.battle.drill?.05:this.battle.def.size?.35:1;
    if(dt>0)for(const u of this.battle.units){if(u.gone||u.n<1||u.wall)continue;const fast=u.speedNow>u.type.walk*1.1,horse=u.horse,dx=u.x-cp.x,dz=u.z-cp.z,far=dx*dx+dz*dz>30000?.5:1;
      let k=(u.speedNow>1?(horse?(fast?70:28):(fast?34:14)):0)*small*far+(u.contacts.length?20*small*far:0);
      for(k*=dt;k>Math.random();k--){const i=Math.random()*u.n|0;if(u.amp[i]<.4&&!u.contacts.length)continue;this.puff(u.px[i]-Math.sin(u.rot[i])*.8,u.pz[i]-Math.cos(u.rot[i])*.8,horse?4.2:2.4,horse?2.8:1.9,Math.sin(u.h)*u.speedNow*.12,Math.cos(u.h)*u.speedNow*.12);}
      if(u.contacts.length&&far===1&&Math.random()<dt*7*small)this.#spark(u);}
    const h=this.battle.hero;if(h.active&&Math.abs(h.speed)>5&&Math.random()<dt*22)this.puff(h.x-Math.sin(h.h)*1.6,h.z-Math.cos(h.h)*1.6,2.6,1.9);
    this.dustList.forEach((d,i)=>{d.age+=dt/(d.life||1);const o=i*4,on=d.age<1;if(on){d.x+=(d.vx||0)*dt+.5*dt;d.z+=(d.vz||0)*dt;}A[o]=d.x||0;A[o+1]=on?d.y+.25+d.s*d.age*.42:-999;A[o+2]=d.z||0;A[o+3]=on?d.s*(.55+Math.sqrt(d.age)*1.5):0;B[o]=d.age;B[o+1]=d.r||0;B[o+2]=d.y||0;});this.dust.A.needsUpdate=this.dust.B.needsUpdate=true;
  }
  #spark(u){for(let t=0;t<6;t++){const i=Math.random()*Math.min(u.n,u.files*2)|0;if(u.att[i]>=1)continue;const k=(this.sparks.i++%this.sparks.max)*4,A=this.sparks.A.array,B=this.sparks.B.array,x=u.px[i]+Math.sin(u.rot[i])*1.1,z=u.pz[i]+Math.cos(u.rot[i])*1.1;
      A[k]=x;A[k+1]=this.level(x,z)+1.2+Math.random()*.7;A[k+2]=z;A[k+3]=U.uSim.value;B[k]=Math.random();this.sparks.A.needsUpdate=this.sparks.B.needsUpdate=true;return;}}
  #armies(){
    const {b,battle,terrain:T,camera:C}=this,cp=C.position,f=C.getWorldDirection(this.tmp),fx=f.x,fy=f.y,fz=f.z,near=(this.density<1?40:62)*45/C.fov,n2=near*near,now=battle.time,big=this.view instanceof MapView?1.7:1.18,close=this.view.close;
    const drill=battle.drill;this.guards.begin();if(this.sprites.ready)this.sprites.aim(C);const sp=this.flat&&this.sprites.ready?this.sprites:null,scale=drill?1:big/1.18*1.12;
    const rider=(o,h,side,s,look='officer')=>{const x=o.x,z=o.z,hits=o.swing<1&&Math.abs(o.speed)<7;if((x-cp.x)*fx+(z-cp.z)*fz<-6)return;sp.draw(look,x,this.level(x,z),z,h,cp,now,.5,side,scale*s,{down:0,att:o.swing,amp:Math.abs(o.speed)>1&&!hits?1:0,ph:o.phase,hit:-1,mv:o.mv});};
    const draw=(kind,x,z,r,ph,am,at,de,side,seed,unit=null,i=0,fade=1)=>{const dx=x-cp.x,dz=z-cp.z,y=this.level(x,z),dy=y-cp.y;if(dx*fx+dz*fz+dy*fy<-6)return;const q=dx*dx+dz*dz+dy*dy;if(close&&q<this.view.cut)return;
      if(sp){
        const busy=unit&&unit.contacts.length&&!unit.routed&&i/unit.files<4,cyc=(now*.34+seed*13)%1;
        sp.draw(unit?.look||lookOf(kind),x,y,z,r,cp,now,seed,side,scale*(.97+seed*.06),{down:de,fade,att:at,amp:am,ph,mv:unit&&i>=0?unit.mv[i]:0,charge:unit?.rush,hit:busy&&am<.4&&cyc<.24?cyc/.34*1000:-1},unit?.face||null,i);return;
      }
      if(GUARD.has(kind)&&(drill||(close&&q<K.range*K.range))){
        const file=unit?i%unit.files:0;
        const lane=unit?(side?(drill?Math.min(unit.n,unit.files):unit.files)-1-file:file)*.213:seed;
        const front=unit&&i<unit.files;
        const engage=drill?(front?unit?.exchange||0:0):(unit?.contacts.length?1:0);
        if(this.guards.draw(x,y,z,r,ph,am,seed,side,now,engage,lane,de,drill?null:at))return;
      }
      const lum=.8+seed*.2,hs=RIDER.has(kind),w=q<n2&&(hs?b.horse.n<b.horse.max:b.foot.n<b.foot.max);
      (hs?(w?b.horse:b.horseF):(w?b.foot:b.footF)).put(x,y,z,r,ph,am,at,de,lum,side,big,BOWMAN.has(kind)?2:1);};
    for(const u of battle.units){if(u.gone)continue;const si=u.side.i;u.rush=u.charging;
      if(u.wall){
        const n=Math.ceil(90*u.n/u.start);
        if(sp){for(let i=0;i<n;i++)sp.draw('archer',u.x+(i%30-14.5)*2.1,ACTION.wallY,Keep.z+(5-Math.floor(i/30)*3)*Keep.out,u.h,cp,now,u.seed[i%u.n],si,scale*1.15,{down:0,att:u.att[i%u.n],amp:0,ph:0,hit:-1});continue;}
        for(let i=0;i<n;i++)b.foot.put(u.x+(i%30-14.5)*2.1,ACTION.wallY,Keep.z+(5-Math.floor(i/30)*3)*Keep.out,u.h,0,0,u.att[i%u.n],0,1,1,1.42,2);
        continue;
      }
      for(let i=0;i<u.n;i++)draw(u.kind,u.px[i],u.pz[i],u.rot[i],u.ph[i]+u.seed[i]*6,u.amp[i],u.att[i],0,si,u.seed[i],u,i);
      if(drill)continue;
      if(!u.routed)for(let i=(u.files/8)|0;i<u.n;i+=Math.round(u.files*1.35))this.#flag(u.px[i],u.pz[i],si,1);
      const o=u.officer;if(o.alive&&sp)rider(o,o.h,si,1.24,u.general.look);else if(o.alive)b.gen.put(o.x,T.height(o.x,o.z),o.z,o.h,o.phase,Math.min(1,o.speed/6),o.swing,0,si?1:.8,si,1.5,1);}
    // 쓰러진 병사는 자리가 남을 때만, 잠깐만 그린다(쓰러질 때 정하고 도중에 바꾸지 않는다)
    let around=0,all=0;const stay=K.fall+(battle.drill?FALLEN.drill:FALLEN.stay),late=[],fall=(c,age)=>draw(c.kind,c.x,c.z,c.r,c.ph||0,0,1,sp?Math.max(.001,age):Math.min(1,age/K.fall),c.side,c.seed,c.unit,-1,1-Math.max(0,age-stay)/FALLEN.fade);
    for(const c of battle.corpses){if(c.show===false)continue;const age=now-c.t+this.after;if(age>stay+FALLEN.fade){c.show=false;continue;}const close=Math.hypot(c.x-cp.x,c.z-cp.z)<FALLEN.reach;
      if(!c.show){late.push([c,close,age]);continue;}all++;if(close)around++;fall(c,age);}
    for(const [c,close,age] of late){c.show=age<.3&&all<FALLEN.all&&(!close||around<FALLEN.near);if(c.show){all++;if(close)around++;fall(c,age);}}
    this.guards.end();if(drill){sp?.flush();for(const k in b)b[k].flush();return;}
    const h=battle.hero;if(!this.view.first){if(sp)rider(h,h.h,0,1.36,lord(battle.def).look);else b.gen.put(h.x,T.height(h.x,h.z),h.z,h.h,h.phase,Math.min(1,Math.abs(h.speed)/8),h.swing,0,.75,0,1.62,1);}
    for(const [x,y,z,side,k] of this.banners){const a=[x,y,z,0,0,0,1,0,.9,side,k,0];b.pole.put(...a);b.cloth.put(...a);}
    // 언덕 위 친위대와 깃발
    for(const s of[-1,1])for(let i=0;i<14;i++){const x=s*(13+(i%7)*3.4),z=HILL-2+(i/7|0)*4;draw('foot',x,z,Math.PI,0,0,1,0,0,i/14);if(i%4===1)this.#flag(x+s*2,z+3,0,1.1);}
    for(const k in b)b[k].flush();this.sprites.ready&&this.sprites.flush();
  }
  level(x,z){return this.terrain.id==='river'&&Math.abs(z)<45&&Math.abs(Math.abs(x)-FRONT.bridge)<FRONT.span?1.15:this.terrain.height(x,z);}
  boat(x,z){this.scene.add(skiff(this.props,x,this.terrain.height(x,z)+.25,z));}
  // 배 위 병사도 같은 동작 그림을 쓴다
  crew(x,y,z,h,st,side,scale,kind){if(this.flat&&this.sprites.ready)this.sprites.draw(kind===2?'archer':'infantry',x,y,z,h,this.camera.position,this.battle.time,(Math.abs(x*7.3+z*3.1))%1,side,scale*.92,{down:0,att:st.att??1,amp:st.amp||0,ph:st.ph||0,hit:-1});else this.b.foot.put(x,y,z,h,st.ph||0,st.amp||0,st.att??1,0,.96,side,scale,kind);}
  // 지금 전장을 그림 한 장으로 찍는다(작전 지도와 이야기 장면 배경)
  snapshot(w,h,cam,armies=true){const C=this.camera,rt=new THREE.WebGLRenderTarget(w,h,{samples:4}),hide=[];if(!armies)for(const k of['pole','cloth','foot','footF','horse','horseF','gen'])this.b[k].g.instanceCount=0;
    U.uFogK.value=armies?1:0;const v=this.view;try{this.camera=cam;cam.updateMatrixWorld();this.guards.begin();if(armies){this.view={close:false,first:true};if(this.sprites.ready)this.sprites.aim(cam);this.scenery(this.battle.time);if(this.battle.def.id!=='fleet')this.#armies();else for(const b of Object.values(this.b))b.flush();}else{if(this.sprites.ready)this.sprites.aim(cam);this.bare=true;this.scenery(this.battle.time);this.bare=false;for(const b of Object.values(this.b)){b.n=0;b.flush();}if(this.sprites.ready)this.sprites.flush();}}finally{this.camera=C;this.view=v;}
    this.gl.setRenderTarget(rt);this.gl.render(this.scene,cam);const px=new Uint8Array(w*h*4);this.gl.readRenderTargetPixels(rt,0,0,w,h,px);this.gl.setRenderTarget(null);rt.dispose();
    const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h);for(let y=0;y<h;y++)im.data.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;g.putImageData(im,0,0);return c;}
  mapPicture(){const c=new THREE.OrthographicCamera(-300,300,250,-250,1,900);c.position.set(0,600,-20);c.up.set(0,0,-1);c.lookAt(0,0,-20);return this.snapshot(900,750,c,false);}
  scenePicture(w,h,p,l,fov=40){const c=new THREE.PerspectiveCamera(fov,w/h,.5,2600);c.position.set(...p);c.lookAt(...l);return this.snapshot(w,h,c,true);}
  #flag(x,z,side,s){const c=this.camera.position;if((x-c.x)**2+(z-c.z)**2<420&&this.view.close)return;const y=this.terrain.height(x,z),a=[x,y,z,0,0,0,1,0,.9,side,s,0];this.b.pole.put(...a);this.b.cloth.put(...a);}
  render(dt,simDt){
    U.uTime.value+=dt;U.uSim.value+=simDt;U.uFogK.value=this.view instanceof MapView?0:1;if(this.battle.def.id!=="fleet")this.#dustTick(simDt);const o=this.out,C=this.camera;this.view.update(this,o,dt);U.uClear.value.set(this.view.p?.x||0,this.view.p?.z||0,this.view.close?70:0);   // 관전할 때 숲을 낮춰 시야를 튼다
    this.m.lookAt(o.p,o.l,C.up);this.q.setFromRotationMatrix(this.m);
    if(this.from){const f=this.from;f.t+=dt/f.d;const k=Math.min(1,f.t),e=k*k*(3-2*k);C.position.lerpVectors(f.p,o.p,e);C.quaternion.slerpQuaternions(f.q,this.q,e);C.fov=f.f+(o.fov-f.f)*e;if(k>=1)this.from=null;}
    else{C.position.copy(o.p);C.quaternion.copy(this.q);C.fov+=(o.fov-C.fov)*Math.min(1,dt*7);}
    if(this.shakeAmt>0){this.shakeAmt-=dt;C.position.x+=(Math.random()-.5)*this.shakeAmt;C.position.y+=(Math.random()-.5)*this.shakeAmt;}
    C.updateProjectionMatrix();C.updateMatrixWorld();
    this.after=this.battle.result?Math.min(K.fall,this.after+dt):0;if(this.sprites.ready)this.sprites.aim(C);this.scenery(this.battle.time);if(this.battle.def.id!=="fleet")this.#armies();else{for(const [x,y,z,side,k] of this.banners){const q=[x,y,z,0,0,0,1,0,.9,side,k,0];this.b.pole.put(...q);this.b.cloth.put(...q);}for(const batch of Object.values(this.b))batch.flush();this.sprites.ready&&this.sprites.flush();}this.gl.render(this.scene,C);
    this.#tune(dt);
  }
  project(x,y,z,o){const v=this.tmp.set(x,y,z).project(this.camera);o.x=(v.x*.5+.5)*this.w;o.y=(-v.y*.5+.5)*this.h;o.on=v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05;return o;}
  pick(px,py){const C=this.camera,d=new THREE.Vector3(px/this.w*2-1,1-py/this.h*2,.5).unproject(C).sub(C.position).normalize(),p=C.position.clone();for(let i=0;i<900;i++){p.addScaledVector(d,1.5);if(p.y<=this.terrain.height(p.x,p.z))return{x:p.x,z:p.z};}return null;}
}
