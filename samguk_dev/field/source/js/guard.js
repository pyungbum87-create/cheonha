// 근접 관전용 관절 계층. 각 부품의 정점은 공유하고 관절별 변환만 매 프레임 전송한다.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CLOSE as K} from './data.js';
const pi=Math.PI, sin=Math.sin, clamp=x=>Math.max(0,Math.min(1,x));
function ease(v){v=clamp(v);return v*v*(3-2*v);}
function arc(v,a,b,c){return ease((v-a)/(b-a))*(1-ease((v-b)/(c-b)));}
export function motion(time,seed,team,engaged,fall){
 const phase=(time/K.cycle+seed+team*.5)%1;
 const hit=arc(phase,.13,.265,.47)*engaged;
 const prep=arc(phase,0,.13,.27)*engaged;
 const block=arc(phase,.54,.74,.94)*engaged;
 const recoil=arc(phase,.76,.825,.99)*engaged;
 return {hit,prep,block,recoil,down:ease(fall),buck:arc(fall,.02,.36,.86)};
}
const iron=0x333e49,coal=0x171c27,gold=0xc48c43,edge=0x858f94,leather=0x593425,skin=0xbe8052,steel=0xc0d0d1;
const box=(x,y,z)=>new T.BoxGeometry(x,y,z);
const tube=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n);
const oval=(x,y,z)=>new T.SphereGeometry(1,12,8).scale(x,y,z);
function kit(team){
 const blue=team?0xac2a16:0x134992,trim=team?0xe65827:0x347cca;
 const pieces={};
 function part(name,geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   const g=geo.index?geo.toNonIndexed():geo;
   g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
   const count=g.attributes.position.count,arr=new Float32Array(count*3),c=new T.Color(col);
   for(let i=0;i<count;i++)c.toArray(arr,i*3);
   g.setAttribute('color',new T.BufferAttribute(arr,3));g.deleteAttribute('uv');
   (pieces[name]??=[]).push(g);
 }
 // 복부와 겹친 찰갑, 어깨끈, 허리띠, 전포
 part('chest',tube(.264,.192,.51,12).scale(1,1,.73),iron,0,.29);
 part('chest',tube(.226,.298,.285,12).scale(1,1,.75),blue,0,-.07);
 for(let j=0;j<5;j++){
   const r=.215+j*.012;
   part('chest',tube(r-.014,r,.078,12).scale(1,1,.76),j%2?iron:0x495563,0,.15+j*.074);
   part('chest',tube(r,r,.012,12).scale(1,1,.76),j===4?gold:coal,0,.112+j*.074);
 }
 for(const s of [-1,1]){
   part('chest',box(.043,.403,.025),leather,s*.137,.336,.145,0,0,-s*.17);
   part('chest',box(.038,.40,.02),gold,s*.12,.34,-.161,0,0,-s*.58);
   part('chest',box(.19,.24,.055),iron,s*.127,-.048,.168,-.16,s*.18);
   for(let j=0;j<3;j++)part('chest',box(.172,.013,.017),gold,s*.127,.041-.071*j,.20+j*.011,0,s*.18);
 }
 part('chest',tube(.228,.24,.084).scale(1,1,.8),leather,0,.091);
 part('chest',box(.116,.079,.036),gold,0,.092,.183);
 part('chest',tube(.171,.207,.098),blue,0,.537);
 part('tail',tube(.17,.32,.71,10).scale(1,1,.12),blue,0,-.34,-.05);
 part('tail',box(.5,.027,.024),trim,0,-.642,-.08);
 // 얼굴 및 투구
 part('head',oval(.142,.18,.147),skin,0,.101,.018);
 part('head',oval(.165,.14,.167),iron,0,.205,-.016);
 part('head',tube(.165,.192,.047,16),gold,0,.227,-.003);
 part('head',tube(.19,.208,.024,16),coal,0,.204,.017);
 part('head',tube(.036,.078,.083),gold,0,.354,-.019);
 part('head',oval(.039,.056,.147),trim,0,.413,-.112,.31);
 part('head',box(.29,.188,.08),iron,0,.107,-.135);
 part('head',box(.038,.069,.043),skin,0,.106,.16);
 part('head',box(.063,.01,.013),leather,0,.048,.144);
 for(const s of [-1,1]){
   part('head',box(.051,.017,.017),coal,.061*s,.144,.153,0,s*.21,s*.1);
   part('head',box(.042,.165,.138),iron,s*.138,.104,.017,0,0,-s*.12);
   part('head',box(.046,.019,.147),gold,s*.138,.045,.017);
 }
 for(const s of [-1,1]){
   const n=s>0?'R':'L';
   part('upper'+n,tube(.093,.076,.31),blue,0,-.142);
   for(let j=0;j<3;j++)part('upper'+n,tube(.095+j*.01,.117+j*.009,.065),j===2?gold:iron,0,-j*.05,0,0,0,s*.11);
   part('arm'+n,tube(.079,.057,.25),leather,0,-.123);
   part('arm'+n,tube(.081,.083,.056),edge,0,-.035);
   part('arm'+n,tube(.064,.062,.03),gold,0,-.218);
   part('arm'+n,oval(.069,.086,.071),coal,0,-.282);
   part('thigh'+n,tube(.125,.09,.43),coal,0,-.213);
   part('shin'+n,tube(.091,.065,.38),leather,0,-.191);
   part('shin'+n,oval(.105,.103,.1),iron,0,-.02,.023);
   for(const y of [-.134,-.298])part('shin'+n,tube(.09,.086,.035),gold,0,y);
   part('boot'+n,oval(.089,.076,.157),coal,0,.004,.059);
   part('boot'+n,box(.161,.036,.264),leather,0,-.048,.051);
 }
 // 刀와 방패. 칼날의 양면과 등 부분을 다른 금속색으로 나눈다.
 part('sword',tube(.027,.027,.34),leather);
 part('sword',tube(.042,.037,.06),gold,0,-.165);
 part('sword',tube(.102,.102,.036),gold,0,.154);
 part('sword',box(.065,.745,.024),steel,0,.55);
 part('sword',box(.02,.74,.027),edge,-.029,.55);
 part('sword',tube(.001,.044,.174,4),steel,.006,1.006,0,0,0,-.11);
 part('shield',tube(.394,.366,.088,24),coal,0,0,0,pi/2);
 part('shield',tube(.356,.36,.057,24),blue,0,0,.045,pi/2);
 for(const r of [.368,.252])part('shield',new T.TorusGeometry(r,.014,5,32),gold,0,0,.076);
 for(let i=0;i<12;i++)part('shield',oval(.015,.015,.012),gold,.312*sin(i*pi/6),.312*Math.cos(i*pi/6),.08);
 part('shield',box(.258,.258,.022),gold,0,0,.089,0,0,pi/4);
 part('shield',oval(.124,.124,.084),iron,0,0,.105);
 return Object.fromEntries(Object.entries(pieces).map(([key,gs])=>[key,mergeGeometries(gs)]));
}
const temp=new T.Object3D();
function transform(out,parent,x,y,z,rx=0,ry=0,rz=0,scale=1){
 temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.setScalar(scale);temp.updateMatrix();
 if(parent)out.multiplyMatrices(parent,temp.matrix);else out.copy(temp.matrix);return out;
}
export class GuardLayer{
 constructor(scene,light){
  this.limit=light?K.mobile:K.desktop;this.teams=[];this.scene=scene;
  this.root=new T.Matrix4();this.shadowMatrix=new T.Matrix4();
 }
 init(side){
  const parts={},mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.21});
  for(const [key,g] of Object.entries(kit(side))){
   const m=new T.InstancedMesh(g,mat,this.limit);m.frustumCulled=false;m.count=0;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);this.scene.add(m);parts[key]={mesh:m,matrix:new T.Matrix4()};
  }
  const m=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-pi/2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
    vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.06,.035,.018,.54*(1.-smoothstep(.06,.5,length(v))));}'
  }),this.limit);
  m.frustumCulled=false;m.count=0;this.scene.add(m);parts.shadow={mesh:m};
  return this.teams[side]=parts;
 }
 begin(){for(const t of this.teams)if(t)for(const p of Object.values(t))p.mesh.count=0;}
 end(){for(const t of this.teams)if(t)for(const p of Object.values(t))if(p.mesh.count)p.mesh.instanceMatrix.needsUpdate=true;}
 draw(x,y,z,angle,phase,amp,sd,side,time,engage,lane,fall=0,attack=null){
  const group=this.teams[side]||this.init(side);
  if(group.chest.mesh.count>=this.limit)return false;
  const pose=motion(time,lane,side,engage,fall);
  const hit=attack==null?pose.hit:arc(attack,0,.51,1),{prep,block,recoil,down,buck}=pose;
  const pivot=(key,parent,...args)=>{
   const p=group[key],m=transform(p.matrix,parent,...args);
   p.mesh.setMatrixAt(p.mesh.count++,m);return m;
  };
  const breath=sin(time*2.9+sd*17);
  const push=hit*.19-prep*.095-recoil*.1-.16*down;
  const size=1.015+sd*.055;
  const root=transform(this.root,null,x+sin(angle)*push,y+.02,z+Math.cos(angle)*push,0,angle,0,size);
  const shadow=group.shadow.mesh;
  temp.position.set(x-.14,y+.032,z-.07);temp.rotation.set(0,angle,0);temp.scale.set(1.33,1,1.58+down);
  temp.updateMatrix();shadow.setMatrixAt(shadow.count++,temp.matrix);
  const step=phase*2.35, stride=amp*(1-down);
  const hipH=.891-.037*stride*Math.abs(sin(step))-.046*block-.085*hit-.18*buck-.71*down;
  const hip=transform(this.shadowMatrix,root,0,hipH,0,-1.51*down,0,.13*down);
  const chest=pivot('chest',hip,0,.012*breath,0,.1*stride+.28*hit-.21*recoil-.31*buck,.12*stride*sin(step)+.55*hit-.37*prep-.25*block,.04*breath+.08*recoil);
  pivot('tail',chest,0,.53,-.166,.23+.53*stride+.08*sin(time*5+sd*5)+.13*hit);
  pivot('head',chest,0,.523,.008,-.1*hit-.08*block+.22*buck,-.42*hit+.24*prep+.13*block);
  for(const sign of [-1,1]){
   const n=sign>0?'R':'L',a=step+(sign>0?0:pi);
   const bend=.27+.87*stride*Math.max(0,Math.cos(a))+.4*hit+.3*block+.6*buck;
   const swing=-.5*bend+stride*.59*sin(a)+sign*(.115+.15*engage)*(1-stride);
   const thigh=pivot('thigh'+n,hip,sign*.121,0,0,swing,0,sign*(.095+.14*engage+.23*down));
   const shin=pivot('shin'+n,thigh,0,-.415,0,bend);
   pivot('boot'+n,shin,0,-.396,0,-swing-bend,sign*.11);
  }
  const ra=pivot('upperR',chest,.284,.457,0,-.38+.34*stride*sin(step)-1.69*prep-1.0*hit,.19-.35*hit,.19+.37*prep+.59*down);
  const hand=pivot('armR',ra,0,-.294,0,-.81-.56*prep+.62*hit);
  pivot('sword',hand,0,-.283,0,1.68+1.33*hit+.27*prep,0,-.26+.17*block);
  const la=pivot('upperL',chest,-.284,.457,0,-.46-.26*stride*sin(step)-.68*block+.28*hit,0,-.14-.55*down);
  const shield=pivot('armL',la,0,-.294,0,-1.12+.21*block,.28+.52*block);
  pivot('shield',shield,0,-.31,0,1.58+.5*block,-.59-.17*block,.15);
  return true;
 }
}
