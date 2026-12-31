// 전장의 건물과 소품. 병사 그림과 같은 재질감(기와·붉은 기둥·낡은 나무·바위)을 쓴다.
import {waves} from './surfaces.js';
import {ACTION,RAIDGOAL,FRONT as F} from './data.js';
import {Keep} from './front.js';
import * as T from 'three';
const lam=(map,o={})=>new T.MeshLambertMaterial({map,...o});
// 상자에 재질을 실제 크기에 맞춰 두른다
function boxGeo(w,h,d,tw,th=tw){const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<uv.count;i++){const a=Math.abs(n.getX(i))>.5?d:w,k=Math.abs(n.getY(i))>.5?d:h;uv.setXY(i,uv.getX(i)*a/tw,uv.getY(i)*k/th);}return g;}
// 처마가 들리고 물매가 휜 기와지붕
function roofGeo(w,d,h,ridge,lift){
  const P=[],U=[],I=[],nu=18,nv=9,rw=ridge/2;
  const face=(ax,az,bx,bz,rx0,rz0,rx1,rz1)=>{const base=P.length/3,len=Math.hypot(bx-ax,bz-az),run=Math.hypot((ax+bx-rx0-rx1)/2,(az+bz-rz0-rz1)/2);
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,e=1-v,x=(ax+(bx-ax)*u)*e+(rx0+(rx1-rx0)*u)*v,z=(az+(bz-az)*u)*e+(rz0+(rz1-rz0)*u)*v,c=Math.abs(u*2-1);
        P.push(x*(1+.03*c**6*e*e),h*Math.pow(v,1.45)+lift*Math.pow(c,5)*e*e*e,z*(1+.03*c**6*e*e));U.push((u-.5)*(len*e+Math.hypot(rx1-rx0,rz1-rz0)*v)/9,v*Math.hypot(run,h)/11);}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=base+j*(nu+1)+i;I.push(a,a+1,a+nu+2,a,a+nu+2,a+nu+1);}};
  const x=w/2,z=d/2;face(-x,z,x,z,-rw,0,rw,0);face(x,-z,-x,-z,rw,0,-rw,0);face(x,z,x,-z,rw,0,rw,0);face(-x,-z,-x,z,-rw,0,-rw,0);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}
function hullGeo(w,h,l){const g=new T.BoxGeometry(1,1,1,4,3,16),p=g.attributes.position,uv=g.attributes.uv;
  for(let k=0;k<p.count;k++){const t=p.getZ(k)*2,y=p.getY(k)+.5,flare=.58+.42*Math.pow(y,.7),nose=1-.80*Math.pow(Math.abs(t),3.4);p.setXYZ(k,p.getX(k)*w*flare*nose,(y-.5)*h+h*.55*Math.pow(Math.abs(t),4)*(t>0?1.15:.85),p.getZ(k)*l*(1+.06*y));uv.setXY(k,(p.getZ(k)/l+.5)*l/10,y*h/7);}
  g.computeVertexNormals();return g;}
export function skiff(props,x,y,z){ // 소하의 빈 배
  const G=new T.Group(),w=lam(props.plank),add=(g,px,py,pz,rx=0,ry=0,rz=0)=>{const m=new T.Mesh(g,w);m.position.set(px,py,pz);m.rotation.set(rx,ry,rz);G.add(m);};
  add(hullGeo(3,1.5,10),0,.75,0);add(boxGeo(1.9,.14,.6,4),0,1.62,1.2);add(boxGeo(1.9,.14,.6,4),0,1.62,-1.5);add(new T.CylinderGeometry(.06,.09,7,6),.7,1.75,0,Math.PI/2,.0,.25);G.position.set(x,y,z);G.rotation.y=.8;return G;}

export function scenery(R,b){
 const sc=R.scene,id=b.def.id,P=R.props,gate=new T.Group();sc.add(gate);
 const M={stone:lam(R.surfaces[3]),timber:lam(R.surfaces[2]),plank:lam(P.plank,{color:0xd2c6b4}),roof:lam(P.roof,{side:T.DoubleSide}),wall:lam(P.wall),gate:lam(P.gate),pave:lam(P.pave),cloth:lam(P.cloth,{side:T.DoubleSide}),dark:new T.MeshLambertMaterial({color:0x2a211b}),gold:new T.MeshLambertMaterial({color:0xb08a45})};
 const add=(g,m,x,y,z,ry=0,parent=sc)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;parent.add(o);return o;};
 const box=(m,x,y,z,w,h,d,tw=15,th=tw,parent=sc)=>add(boxGeo(w,h,d,tw,th),m,x,y,z,0,parent);
 const ring=(z,r)=>{const o=new T.Mesh(new T.RingGeometry(r-1.1,r,72),new T.MeshBasicMaterial({color:0xe9c56a,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.set(0,b.terrain.height(0,z)+.7,z);o.renderOrder=1;sc.add(o);};
 sc.add(new T.HemisphereLight(0xe9eee8,0x7d7a62,1.75));const sun=new T.DirectionalLight(0xffe7c0,2.5);sun.position.set(-120,180,75);sc.add(sun);
 const roof=(x,y,z,w,d,h,ridge,lift=2.2)=>{add(roofGeo(w,d,h,ridge,lift),M.roof,x,y,z);box(M.dark,x,y+h+.35,z,ridge+1.4,1.5,1.3);for(const s of[-1,1])box(M.dark,x+s*(ridge/2+.5),y+h+1.3,z,1,2,1);
   box(M.dark,x,y+.1,z,w*.86,.7,d*.84);};
 // 누각 한 층: 붉은 기둥과 격자창
 const storey=(x,y,z,w,h,d)=>box(M.wall,x,y+h/2,z,w,h,d,22,h);
 const rail=(x,y,z,w,d)=>{for(const s of[-1,1]){box(M.plank,x,y+1.5,z+s*d/2,w,.35,.35,6);box(M.plank,x,y+.75,z+s*d/2,w,.25,.25,6);box(M.plank,x+s*w/2,y+1.5,z,.35,.35,d,6);}};
 const banner=(x,y,z,side,k=1.5)=>R.banners.push([x,y,z,side,k]);
 function tower(x,y,z,big=1){
  box(M.stone,x,y+9.5,z,25*big,21,25,17,15);box(M.pave,x,y+20.4,z,26.5*big,1.2,26.5);
  storey(x,y+21,z,18*big,8,18);rail(x,y+21,z,24*big,24);roof(x,y+29,z,31*big,31,6.5,9*big,2.4);
  storey(x,y+33.5,z,12*big,5.5,11);roof(x,y+39,z,22*big,21,6,6*big,2);banner(x+14*big,y+20,z+11,1,1.9);
 }
 if(id==='raid'){ring(RAIDGOAL.z,RAIDGOAL.r);for(const [x,dz,r] of[[-15,1,.2],[0,-3,-.15],[14,2,.4]])cart(x,RAIDGOAL.z+dz,r);}
 function cart(x,z,r=0){ // 군량 수레: 살이 있는 바퀴, 휜 덮개, 끌채
  const g=new T.Group();g.position.set(x,b.terrain.height(x,z),z);g.rotation.y=r;sc.add(g);
  box(M.plank,0,2.35,0,5,.35,8.4,5,5,g);for(const s of[-1,1]){box(M.plank,s*2.45,3,0,.25,1.2,8.4,5,5,g);box(M.plank,s*1.5,1.95,5.8,.28,.28,5,4,4,g);}
  const c=new T.CylinderGeometry(2.55,2.55,7.6,16,1,true,-Math.PI/2,Math.PI);const cv=add(c,M.cloth,0,3.4,0,0,g);cv.rotation.set(-Math.PI/2,0,0);cv.scale.set(1,1,.98);
  for(const s of[-1,1]){const e=new T.Mesh(new T.CircleGeometry(2.5,16,0,Math.PI),M.cloth);e.position.set(0,3.4,s*3.75);g.add(e);}
  for(const s of[-1,1])for(const k of[-2.4,2.4]){const w=new T.Group();w.position.set(s*3,1.65,k);w.rotation.y=Math.PI/2;g.add(w);w.add(new T.Mesh(new T.TorusGeometry(1.45,.17,6,22),M.plank));for(let i=0;i<5;i++){const p=new T.Mesh(boxGeo(2.8,.17,.14,3),M.plank);p.rotation.z=i*Math.PI/5;w.add(p);}const h=new T.Mesh(new T.CylinderGeometry(.34,.34,.6,10),M.dark);h.rotation.x=Math.PI/2;w.add(h);}
 }
 const before=sc.children.length,flags=R.banners.length;
 if(id==='siege'){
  const z=F.gateZ;
  for(const s of[-1,1]){
   box(M.stone,s*180,10,z,322,20,20,17,15);box(M.pave,s*180,20.3,z,323,.9,22,14);
   box(M.stone,s*180,21.6,z+10,323,2.2,1.6,17,15);
   const n=62,cren=new T.InstancedMesh(boxGeo(3.4,3.4,1.7,9,8),M.stone,n),d=new T.Object3D();for(let i=0;i<n;i++){d.position.set(s*(22+i*5.2),23.6,z+10);d.updateMatrix();cren.setMatrixAt(i,d.matrix);}cren.frustumCulled=false;sc.add(cren);
   for(const x of[94,196,298])tower(s*x,0,z);
   for(const x of Keep.att?[215,290]:[60,135,215])for(const k of[-222,-172]){const y=b.terrain.height(s*x,k);box(M.pave,s*x,y+.8,k,30,1.8,22,12);storey(s*x,y+1.6,k,24,8,16);roof(s*x,y+9.6,k,33,25,7.5,14,1.8);}
  }
  // 성문과 2층 문루
  for(const s of[-1,1]){box(M.stone,s*26,12,z,15,24,25,17,15);box(M.plank,s*18.9,11,z+4,1.4,22,3,6);}
  box(M.plank,0,22.6,z+4,40,2,3,8);box(M.gate,0,11,z+3,37,22,2,18.5,22,gate);box(M.stone,0,24.3,z,67,2.6,27,17,15);box(M.pave,0,25.8,z,68,.7,28,14);
  storey(0,26,z,50,9,19);rail(0,26,z,63,25);roof(0,35,z,67,33,8,40,3);storey(0,40.5,z,38,6.5,12);roof(0,47,z,52,25,8,28,2.8);
  box(M.gold,0,37.6,z+14.2,13,3.4,.6);box(M.dark,0,37.6,z+14.4,12,2.6,.6);for(const s of[-1,1])banner(s*28,26,z+11,1,2.1);
 }
 if(id==='siege'){
  // 수성은 같은 성을 앞뒤로 뒤집어 남쪽에 세운다
  if(Keep.att){const G=new T.Group();for(const o of sc.children.slice(before))G.add(o);G.add(gate);G.scale.z=-1;G.position.z=Keep.z+F.gateZ;sc.add(G);for(const q of R.banners.slice(flags))q[2]=G.position.z-q[2];}
  ring(Keep.yard,35);
 }
 if(id==='gorge')for(let i=-3;i<=3;i++)cart(i*31,F.exit+(i%2?3:-2),i*.13);
 let water;
 if(id==='river'||id==='fleet'){
  const sea=id==='fleet';water=waves(sea?0:F.river+3.5);
  const plane=new T.Mesh(new T.PlaneGeometry(sea?730:1120,sea?570:(F.river+5)*2,180,sea?128:28),water);plane.rotation.x=-Math.PI/2;plane.position.set(0,sea?.25:.32,sea?-57:0);sc.add(plane);
  if(!sea){
   const posts=[];for(const x of[-F.bridge,F.bridge]){
    box(M.timber,x,.75,0,F.span*2,.8,93,17,15);for(const s of[-1,1]){const e=x+s*F.span;box(M.plank,e,3.3,0,.5,.45,93,5);box(M.plank,e,2.1,0,.35,.3,93,5);for(let k=-45;k<=45;k+=6)posts.push([e,k]);}
    for(let k=-36;k<=36;k+=12)for(const s of[-1,-.33,.33,1])posts.push([x+s*F.span*.97,k,1]);
   }
   const g=new T.CylinderGeometry(.42,.5,1,9),o=new T.InstancedMesh(g,M.plank,posts.length),d=new T.Object3D();posts.forEach(([x,z,low],i)=>{d.position.set(x,low?-.6:2.1,z);d.scale.set(low?1.7:1,low?3:4.2,low?1.7:1);d.updateMatrix();o.setMatrixAt(i,d.matrix);});o.frustumCulled=false;sc.add(o);
  }
 }
 if(id!=='fleet')return t=>{if(id==='siege'){gate.position.y=22*b.mission.lift;gate.scale.y=Math.max(.001,1-b.mission.lift);gate.visible=!b.mission.open;}if(water)water.uniforms.time.value=t;};

 /* ── 함대: 휜 선체, 대나무 살을 넣은 돛, 그림 병사 ── */
 const n=b.units.length*3,dummy=new T.Object3D(),inst=(g,m,k)=>{const o=new T.InstancedMesh(g,m,k);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(o);return o;};
 const sailGeo=new T.PlaneGeometry(1,1,10,10);{const p=sailGeo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x*(1-.16*(y+.5))+.05*(y+.5),y+.05*x,.17*Math.cos(x*Math.PI)*Math.cos(y*2.2));}sailGeo.computeVertexNormals();}
 const sailMap=side=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),t=new T.CanvasTexture(c),src=P.sail.image,paint=()=>{g.drawImage(src,0,0);g.globalCompositeOperation='multiply';g.fillStyle=side?'#b5402f':'#3d6296';g.fillRect(0,0,512,150);g.fillRect(0,438,512,74);g.font='900 250px "Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR",Batang,serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=side?'#8e2418':'#234778';g.fillText(side?(b.def.eflag||'敵'):(b.def.own?.flag||'漢'),256,296);g.globalCompositeOperation='source-over';t.needsUpdate=true;};paint();return t;};
 // 돛 뒷면에서도 글자가 뒤집히지 않게
 const sailMat=s=>{const m=lam(sailMap(s),{side:T.DoubleSide});m.onBeforeCompile=k=>{k.fragmentShader=k.fragmentShader.replace('#include <map_fragment>','vec4 sampledDiffuseColor=texture2D(map,gl_FrontFacing?vMapUv:vec2(1.-vMapUv.x,vMapUv.y));diffuseColor*=sampledDiffuseColor;');};return m;};
 const hulls=inst(hullGeo(1,1,1),M.plank,n),decks=inst(boxGeo(1,1,1,1),M.timber,n),sails=[0,1].map(s=>inst(sailGeo,sailMat(s),n)),wood=inst(new T.CylinderGeometry(.5,.5,1,8),M.plank,n*18),bars=inst(new T.BoxGeometry(),M.plank,n*26),shields=[0,1].map(s=>inst(new T.CylinderGeometry(.5,.42,.16,14),new T.MeshLambertMaterial({color:s?0x8c2f22:0x2f5687}),n*14)),boss=inst(new T.SphereGeometry(.5,8,6),M.gold,n*14);
 // 선체는 실제 크기 모양으로 다시 만든다
 hulls.geometry=hullGeo(11.6,4.6,34);decks.geometry=boxGeo(9.4,.3,25,9,8);
 const all=[hulls,decks,...sails,wood,bars,...shields,boss];
 return t=>{
  water.uniforms.time.value=t;R.banners.length=0;for(const o of all)o.count=0;if(R.bare)return;
  const put=(o,x,y,z,w,h,d,ry,rx=0,rz=0)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();o.setMatrixAt(o.count++,dummy.matrix);};
  for(const u of b.units){if(u.gone)continue;const s=Math.sin(u.h),c=Math.cos(u.h),si=u.side.i;
   for(const lane of[0,-1,1]){if(lane===1&&u.n<u.start*.66||lane===-1&&u.n<u.start*.33)continue;
    const a=lane*19,m=lane?-6:2,fast=u.horse,k=fast?.84:1,y=.9+.32*Math.sin(t*1.9+u.x*.05+a),roll=.025*Math.sin(t*1.3+a+u.x);
    const at=(x,z)=>[u.x+c*(x+a)+s*(z+m),u.z-s*(x+a)+c*(z+m)],q=(o,x,h,z,w,hh,d,ry=0,rx=0,rz=0)=>{const p=at(x,z);put(o,p[0],y+h,p[1],w,hh,d,u.h+ry,rx,rz);};
    q(hulls,0,.4,0,k,1,k,0,0,roll);q(decks,0,2.0,0,k,1,k);
    for(const e of[-1,1]){q(bars,e*5.05*k,3.5,0,.3,.28,24*k);for(let j=-3;j<=3;j++){q(bars,e*5.05*k,2.8,j*3.7*k,.22,1.5,.22);if(j<3){q(shields[si],e*5.32*k,2.85,(j+.5)*3.7*k,1.75,1,1.75,0,0,Math.PI/2);q(boss,e*5.46*k,2.85,(j+.5)*3.7*k,.42,.42,.42);}}}
    q(wood,0,11,-1.5*k,.62,18,.62);q(sails[si],0,11.4,-.6*k,13*k,13.2,9);q(wood,0,18,-1.3*k,.3,12*k,.3,0,0,Math.PI/2);q(wood,0,4.8,-1.1*k,.34,13.4*k,.34,0,0,Math.PI/2);
    if(!lane&&!fast){q(bars,0,2.6,-9,6,1.1,5);for(const e of[-1,1])for(const f of[-1,1])q(wood,e*2.6,4.6,-9+f*2.1,.3,4,.3);q(bars,0,6.7,-9,7.6,.35,6.4);}   // 뒤쪽 지휘대
    {const p=at(0,-1.5*k);R.banners.push([p[0],y+19.2,p[1],si,lane?.55:u===b.boss||u.id==='c'?1.25:.8]);}
    for(const e of[-1,1])for(let j=-3;j<=2;j++){const ph=u.oarPhase+j*.16;q(wood,e*(7.6*k),1.35,j*3.5*k+Math.cos(ph)*1.1,.2,7.6,.2,0,0,e*(1.2+.17*Math.sin(ph)));}
    for(const e of[-1,1])for(let j=-2;j<=2;j++){if(u.contacts.length&&!lane&&j>=0)continue;const p=at(e*3.1*k,j*4.2*k),ph=u.oarPhase+j*.16,bow=u.bow;R.crew(p[0],y+2.15,p[1],u.h+(bow?0:e*.5),{att:bow&&u.reload<.6?.755*(1-u.reload/.6):1,amp:0,ph},si,1.35,bow?2:1);}
   }
   if(b.hero.active&&u===b.hero.unit){const p=[u.x+s*4,u.z+c*4];R.crew(p[0],3.2,p[1],u.h,{att:1},si,1.8,1);}
  }
  for(const u of b.units){const e=u.boardTarget;if(!e?.fighting||!u.fighting||!u.contacts.includes(e)||u.tactic.leaving)continue;
   const bow=v=>({x:v.x+Math.sin(v.h)*6,z:v.z+Math.cos(v.h)*6}),A=bow(u),B=bow(e),dx=B.x-A.x,dz=B.z-A.z,an=Math.atan2(dx,dz),d=Math.hypot(dx,dz),ax=Math.cos(an),az=-Math.sin(an),off=1.65;
   put(bars,A.x+dx*.5+off*ax,3.3,A.z+dz*.5+off*az,2.8,.3,d*.98,an);
   for(let j=0;j<8;j++){const g=Math.min(1,Math.max(0,(u.boardTime-j*.23)/ACTION.boardDelay)),f=.1+g*(.88-.05*j),sh=off+Math.sin(j*3.7)*1.1,mv=g<1;R.crew(A.x+dx*f+ax*sh,3.4,A.z+dz*f+az*sh,an+(mv?0:Math.sin(j*2.3)*.6),{ph:t*11+j,amp:mv?1:0,att:mv?1:(t*.9+.31*j)%1.5},u.side.i,1.45,1);}
  }
  for(const o of all){o.instanceMatrix.needsUpdate=true;}
 };
}
