import {FRONT as F} from './data.js';
import {width,Keep,setKeep} from './front.js';
// 지형: 높이와 숲을 알려 준다. 미리 계산한 격자를 읽어 병사 수천 명도 빠르게 처리한다.
const N=280, HALF=700;
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;};
const fbm=(x,z)=>noise(x,z)*.55+noise(x*2.1,z*2.1)*.28+noise(x*4.3,z*4.3)*.17;
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};

export class Terrain{
  #g=new Float32Array((N+1)*(N+1));
  constructor(def){
    this.id=def.id;setKeep(def);this.woods=def.woods; this.knolls=def.knolls; this.half=HALF; this.n=N;this.wild=def.wild??.28;
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)this.#g[j*(N+1)+i]=this.#raw(i/N*2*HALF-HALF,j/N*2*HALF-HALF);
  }
  #raw(x,z){
    let h=fbm(x*.012+9,z*.012)*5;
    for(const [kx,kz,r,k] of this.knolls){const d=Math.hypot(x-kx,z-kz)/r;h+=k*Math.exp(-d*d*2.2);}
    const m=fbm(x*.009+3,z*.009+7), ridge=1-Math.abs(fbm(x*.016,z*.016+20)*2-1);
    const wild=this.wild;   // 평야는 낮은 언덕, 산지는 높은 산
    h+=sm(325,470,Math.abs(x)+m*50)*(14+ridge*75*wild)*(z>150?.6:1);
    h+=sm(300,480,-z+m*70)*(6+ridge*100*wild);
    const hill=sm(236,255,z+(m-.5)*8-Math.abs(x)*.05);           // 지휘 언덕
    if(this.id==='fleet'&&Math.abs(x)<370&&z<230&&z>-350)return 0;
    if(this.id==='gorge')h+=sm(0,48,Math.abs(x)-width(z))*(41+ridge*42);
    if(this.id==='river'&&Math.abs(z)<F.river+15)h=(Math.abs(Math.abs(x)-F.bridge)<F.span+2&&Math.abs(z)<=F.river+5)?.65:sm(F.river-1,F.river+15,Math.abs(z))*h;
    if(this.id==='siege'&&Math.abs(z-Keep.z)<40)h=1;
    return h*(1-hill)+hill*(82+m*5-Math.min(38,Math.abs(x)*.14));
  }
  height(x,z){
    let u=(x+HALF)/(2*HALF)*N,v=(z+HALF)/(2*HALF)*N;u=Math.min(N-.001,Math.max(0,u));v=Math.min(N-.001,Math.max(0,v));
    const i=u|0,j=v|0,a=u-i,b=v-j,g=this.#g,k=j*(N+1)+i;
    return (g[k]*(1-a)+g[k+1]*a)*(1-b)+(g[k+N+1]*(1-a)+g[k+N+2]*a)*b;
  }
  inForest(x,z){return this.woods.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r);}
}
