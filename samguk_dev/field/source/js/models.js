// 병사·말·깃발 모양을 코드로 조립한다. (그림 파일 없음)
import * as THREE from 'three';
export const PART={BODY:0,LEGL:1,LEGR:2,ARM:3,HA:4,HB:5,CAPE:6,HEAD:7};
class Kit{
  constructor(){this.p=[];this.n=[];this.s=[];this.a=[];this.v=[];this.u=[];}
  // tone: 1=흰 종이 0=먹, tint: 나라 색 비율, kind: 0 공통 1 창 2 활
  add(geo,{at=[0,0,0],rot=[0,0,0],part=0,tone=1,tint=0,kind=0,piv=[0,0]}={}){
    const g=geo.index?geo.toNonIndexed():geo;g.computeBoundingBox();const c=new THREE.Vector3(),h=new THREE.Vector3();g.boundingBox.getCenter(c);g.boundingBox.getSize(h).multiplyScalar(.5);
    const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)),P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,a=new THREE.Vector3(),b=new THREE.Vector3(),s=new THREE.Vector3();
    for(let i=0;i<P.count;i++){a.fromBufferAttribute(P,i);s.copy(a).sub(c);s.set(s.x/(h.x||1),s.y/(h.y||1),s.z/(h.z||1)).normalize().applyMatrix4(m);a.applyMatrix4(m);b.fromBufferAttribute(N,i).applyMatrix4(m);
      this.p.push(a.x+at[0],a.y+at[1],a.z+at[2]);this.n.push(b.x,b.y,b.z);this.s.push(s.x,s.y,s.z);this.a.push(part,tone,tint,kind);this.v.push(...piv);this.u.push(U?U.getX(i):0,U?U.getY(i):0);}
    return this;
  }
  build(){const g=new THREE.InstancedBufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));f('position',this.p,3);f('normal',this.n,3);f('aS',this.s,3);f('aP',this.a,4);f('aV',this.v,2);f('uv',this.u,2);return g;}
}
const box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),cyl=(a,b,h,s=6)=>new THREE.CylinderGeometry(a,b,h,s),ico=(r,d=1)=>new THREE.IcosahedronGeometry(r,d),ball=(x,y,z,a=8,b=6)=>new THREE.SphereGeometry(1,a,b).scale(x,y,z);

function rider(k,y,o,big){ // 상체(보병·기병 공용)
  const D=PART.ARM,pv=[y+1.32,0],arm=o.armor;
  k.add(cyl(.25,.3,.62,7),{at:[0,y+1.1,0],tone:arm}).add(cyl(.3,.4,.34,7),{at:[0,y+.72,0],tone:arm*.8}).add(cyl(.31,.31,.09,7),{at:[0,y+.88,0],tone:.9,tint:.85})
   .add(box(.24,.14,.34),{at:[.34,y+1.33,0],tone:arm}).add(box(.24,.14,.34),{at:[-.34,y+1.33,0],tone:arm})
   .add(ball(.157,.20,.162,7,5),{at:[0,y+1.59,.045],tone:1.3,part:0});
  for(const x of [-.067,.067])k.add(box(.057,.019,.018),{at:[x,y+1.61,.195],tone:.1});
  k.add(box(.044,.065,.04),{at:[0,y+1.56,.199],tone:1.3});
  k.add(cyl(.236,.236,.046,9),{at:[0,y+1.718,0],tone:1.5});
  k.add(cyl(.27,.318,.05,8),{at:[0,y+1.16,0],tone:1.5});
  for(const x of [-.335,.335])k.add(cyl(.15,.174,.135,6),{at:[x,y+1.356,0],tone:.63,tint:.32});
  if(big)k.add(ball(.19,.17,.2),{at:[0,y+1.77,-.04],tone:.08}).add(cyl(.05,.07,.18,5),{at:[0,y+1.9,-.05],tone:.08}).add(cyl(.11,.0,.55,5),{at:[0,y+1.86,-.3],rot:[2.3,0,0],tone:.1,part:PART.CAPE,piv:[y+1.8,-.1]});
  else k.add(cyl(.08,.225,.22,7),{at:[0,y+1.81,0],tone:arm*.75}).add(cyl(.02,.05,.16,4),{at:[0,y+1.92,0],tone:.2,tint:.9}).add(box(.34,.2,.06),{at:[0,y+1.58,-.15],tone:arm*.7});
  for(const sign of [-1,1]){
    const part=sign>0?D:8;
    k.add(cyl(.097,.085,.30,7),{at:[sign*.36,y+1.19,.036],rot:[-.28,0,0],tone:arm,part:sign>0?13:14,piv:pv})
     .add(cyl(.085,.069,.31,7),{at:[sign*.36,y+1.015,.218],rot:[-1.19,0,0],tone:.38,part,piv:pv})
     .add(ball(.078,.084,.09,6,4),{at:[sign*.36,y+.965,.36],tone:1.3,part,piv:pv});
  }
  for(let j=0;j<3;j++)k.add(cyl(.31-j*.013,.315-j*.013,.025,9),{at:[0,y+.96+j*.112,0],tone:.29});
  k.add(box(.17,.11,.06),{at:[0,y+.88,.31],tone:1.5});
}
function weapons(k,y,big){
  const D=PART.ARM,pv=[y+1.32,0];
  if(big){k.add(cyl(.035,.035,3.1,5),{at:[.42,y+1.0,.55],rot:[1.05,0,0],tone:.12,part:D,piv:pv});
    const b=new THREE.Shape();b.moveTo(0,0);b.quadraticCurveTo(.34,.45,.1,1.05);b.quadraticCurveTo(.02,.55,-.06,0);const g=new THREE.ExtrudeGeometry(b,{depth:.04,bevelEnabled:false,curveSegments:4});
    k.add(g,{at:[.42,y+1.74,1.86],rot:[1.05,0,0],tone:1,part:D,piv:pv}).add(ico(.09,0),{at:[.42,y+1.74,1.86],tone:.9,tint:1,part:D,piv:pv});}
  else{k.add(cyl(.028,.028,2.7,4),{at:[.4,y+1.15,.3],rot:[.32,0,0],tone:.15,kind:1,part:D,piv:pv}).add(cyl(0,.07,.32,4),{at:[.4,y+2.56,.77],rot:[.32,0,0],tone:1,kind:1,part:D,piv:pv});
    k.add(cyl(.36,.36,.07,9),{at:[-.42,y+1.05,.36],rot:[1.45,0,.25],tone:.55,kind:1,part:8,piv:pv}).add(cyl(.13,.13,.1,7),{at:[-.43,y+1.05,.41],rot:[1.45,0,.25],tone:1,tint:.8,kind:1,part:8,piv:pv});
    k.add(new THREE.TorusGeometry(.72,.03,4,8,2.4),{at:[-.35,y+1.15,-.05],rot:[0,-Math.PI/2,-1.2+Math.PI*0],tone:.16,kind:2,part:8,piv:pv});}
}
function foot(){const k=new Kit();for(const s of[-1,1])k.add(cyl(.105,.094,.34,6),{at:[s*.15,.515,0],tone:.8,part:s<0?1:2,piv:[.68,0]}).add(cyl(.091,.074,.32,6),{at:[s*.15,.21,0],tone:.28,part:s<0?11:12,piv:[.68,0]}).add(box(.15,.13,.3),{at:[s*.15,.07,.05],tone:.12,part:s<0?11:12,piv:[.68,0]});
  rider(k,0,{armor:.95});weapons(k,0);return k;}
function horseBody(k,big,arm=.9){arm=1.7;
  const H=PART.HEAD,pv=[1.45,.7];
  k.add(ball(.36,.42,.95,9,7),{at:[0,1.32,-.05],tone:arm}).add(ball(.38,.42,.42,8,6),{at:[0,1.38,-.72],tone:arm}).add(ball(.34,.42,.38,8,6),{at:[0,1.33,.62],tone:arm});
  k.add(cyl(.15,.29,.95,7),{at:[0,1.85,.98],rot:[.62,0,0],tone:arm,part:H,piv:pv}).add(cyl(.09,.17,.62,6),{at:[0,2.13,1.5],rot:[2.05,0,0],tone:arm,part:H,piv:pv}).add(ico(.19,1),{at:[0,2.24,1.24],tone:arm,part:H,piv:pv});
  for(const s of[-1,1])k.add(cyl(0,.055,.2,4),{at:[s*.09,2.46,1.18],tone:arm,part:H,piv:pv});
  k.add(box(.06,.95,.2),{at:[0,2.04,.86],rot:[.62,0,0],tone:.06,part:H,piv:pv});                          // 갈기
  k.add(cyl(.1,.03,.95,5),{at:[0,1.12,-1.22],rot:[.38,0,0],tone:.05,part:PART.CAPE,piv:[1.5,-1.05]});     // 꼬리
  k.add(cyl(.4,.4,.08,9),{at:[0,1.36,.42],rot:[1.35,0,0],tone:.9,tint:.9}).add(box(.6,.07,.7),{at:[0,1.74,-.1],tone:.5,tint:.9});
  for(const [x,z,a] of[[-.2,.62,4],[.2,.62,5],[-.2,-.72,5],[.2,-.72,4]])k.add(cyl(.13,.075,.62,5),{at:[x,.98,z],tone:arm,part:a,piv:[1.2,z]}).add(cyl(.06,.055,.6,5),{at:[x,.42,z-.03],tone:arm,part:a+5,piv:[1.2,z]}).add(cyl(.07,.1,.13,5),{at:[x,.07,z-.02],tone:.06,part:a+5,piv:[1.2,z]});
  for(const s of[-1,1])k.add(cyl(.12,.09,.75,5),{at:[s*.38,1.42,.12],rot:[-.45,0,s*.12],tone:big?.5:.7}).add(box(.13,.13,.32),{at:[s*.42,1.08,.3],tone:.1});
}
function horse(){const k=new Kit();horseBody(k,false);rider(k,1.05,{armor:.95});weapons(k,1.05);return k;}
function general(){const k=new Kit();horseBody(k,true,.95);rider(k,1.05,{armor:.32},true);weapons(k,1.05,true);
  k.add(new THREE.PlaneGeometry(1.35,1.9,5,6),{at:[0,1.55,-.42],rot:[.22,0,0],tone:.75,tint:.95,part:PART.CAPE,piv:[2.5,-.2]});return k;}
const footFar=()=>{const k=new Kit();k.add(box(.62,.72,.42),{at:[0,1.02,0],tone:.95}).add(box(.3,.36,.3),{at:[0,1.62,0],tone:1.3}).add(box(.6,.12,.44),{at:[0,.82,0],tint:.9});
  for(const s of[-1,1])k.add(box(.2,.68,.22),{at:[s*.15,.34,0],tone:.6,part:s<0?1:2,piv:[.68,0]});k.add(cyl(.0,.055,2.9,3),{at:[.4,1.5,.3],rot:[.25,0,0],tone:.1,kind:1,part:3,piv:[1.3,0]});return k;};
const horseFar=()=>{const k=new Kit();k.add(box(.66,.72,2),{at:[0,1.32,-.05],tone:1.7}).add(box(.32,.95,.4),{at:[0,1.95,1.0],rot:[.6,0,0],tone:1.7}).add(box(.28,.3,.7),{at:[0,2.2,1.45],rot:[.4,0,0],tone:1.7}).add(box(.12,.8,.14),{at:[0,1.1,-1.15],rot:[.3,0,0],tone:.05});
  for(const [x,z,a] of[[-.2,.62,4],[.2,.62,5],[-.2,-.72,5],[.2,-.72,4]])k.add(box(.17,1.1,.2),{at:[x,.55,z],tone:.7,part:a,piv:[1.2,z]});
  k.add(box(.66,.72,.42),{at:[0,2.1,0],tone:.95}).add(box(.3,.36,.3),{at:[0,2.7,0],tone:.6}).add(box(.68,.12,.46),{at:[0,1.9,0],tint:.9}).add(cyl(0,.05,2.9,3),{at:[.4,2.5,.5],rot:[.5,0,0],tone:.1,kind:1,part:3,piv:[2.3,0]});return k;};
const flag=()=>{const k=new Kit();k.add(cyl(.05,.06,7.4,5),{at:[0,3.7,0],tone:.1});return k;};
const cloth=()=>{const k=new Kit();k.add(new THREE.PlaneGeometry(3.6,2.3,10,2),{at:[0,6.1,-1.85],rot:[0,Math.PI/2,0],part:PART.CAPE});return k;};
export const Models={foot,horse,general,footFar,horseFar,flag,cloth};
export const kitGeometry=n=>Models[n]().build();
export function horseHeadGeometry(){const k=new Kit();horseBody(k,true,.95);return k.build();}
