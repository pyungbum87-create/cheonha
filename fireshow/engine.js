'use strict';
/* 공연 엔진: 불꽃·드론·밤 장소·관객·소리 (공연 시험판에서 가져옴) */
const COLORS = {           // 화면 표시용(가산 합성이라 원색보다 밝게)
  red:[255,118,104], green:[150,230,140], blue:[120,170,255],
  gold:[255,206,110], purple:[200,160,255], white:[255,244,225]
};
const PATTERNS = {         // speed·drag·grav는 화면 높이 비율 기준
  peony:     {n:120, speed:0.34, drag:1.25, grav:0.05, life:[1.4,2.0], size:2.2, shape:'sphere'},
  chrys:     {n:140, speed:0.38, drag:1.05, grav:0.05, life:[1.8,2.4], size:2.0, shape:'sphere', ember:0.25},
  willow:    {n:90,  speed:0.24, drag:1.7,  grav:0.07, life:[3.0,3.8], size:1.8, shape:'sphere', ember:0.6, color:'gold'},
  palm:      {n:9,   speed:0.36, drag:0.9,  grav:0.08, life:[1.8,2.2], size:4.0, shape:'sphere', ember:1.0, color:'gold'},
  ring:      {n:72,  speed:0.30, drag:1.4,  grav:0.03, life:[1.3,1.7], size:2.2, shape:'ring'},
  heart:     {n:84,  speed:0.26, drag:1.6,  grav:0.02, life:[1.6,2.0], size:2.2, shape:'heart', color:'red'},
  crossette: {n:16,  speed:0.30, drag:1.1,  grav:0.05, life:[0.7,0.8], size:2.6, shape:'sphere', split:4},
  glitter:   {n:110, speed:0.30, drag:1.4,  grav:0.06, life:[1.8,2.4], size:1.8, shape:'sphere', glitter:true, color:'white'}
};
const QUALITY = {
  high:{dpr:2,   particles:4500, drones:150, reflect:true},
  low: {dpr:1,   particles:1600, drones:80,  reflect:true}
};
const STAGES = [
  {name:'무관심', min:0.00, bob:0.0},
  {name:'관심',   min:0.18, bob:0.6},
  {name:'환호',   min:0.45, bob:1.4},
  {name:'기립 환호', min:0.72, bob:2.6}
];
const BPM = 96, BEAT = 60/BPM;

/* ============ 작은 도구 ============ */
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[(Math.random()*a.length)|0];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
function loadImg(src){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(src);i.src=src;});}

/* 이벤트 버스: 객체끼리 직접 값을 고치지 않고 알림만 보낸다 */
class EventBus{constructor(){this.h={};}on(e,f){(this.h[e]||(this.h[e]=[])).push(f);}emit(e,d){(this.h[e]||[]).forEach(f=>f(d));}}

/* ============ 소리 (모두 코드로 합성, 파일 없음) ============ */
class AudioFX{
  #ctx=null; #master=null; #noise=null; enabled=true;
  init(){
    if(this.#ctx) return;
    const C=window.AudioContext||window.webkitAudioContext; if(!C) return;
    this.#ctx=new C(); this.#master=this.#ctx.createGain(); this.#master.gain.value=0.8; this.#master.connect(this.#ctx.destination);
    const len=this.#ctx.sampleRate*2, buf=this.#ctx.createBuffer(1,len,this.#ctx.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=Math.random()*2-1; this.#noise=buf;
  }
  suspend(h){ if(!this.#ctx) return; try{ h?this.#ctx.suspend():this.#ctx.resume(); }catch(e){} }
  setEnabled(v){this.enabled=v; if(this.#master) this.#master.gain.value=v?0.8:0;}
  get now(){return this.#ctx?this.#ctx.currentTime:0;}
  #pan(x){const p=this.#ctx.createStereoPanner?this.#ctx.createStereoPanner():null; if(p){p.pan.value=clamp(x*2-1,-0.8,0.8);p.connect(this.#master);return p;} return this.#master;}
  #noiseSrc(){const s=this.#ctx.createBufferSource(); s.buffer=this.#noise; s.loop=true; return s;}
  launch(x){ if(!this.#ctx) return; const t=this.now, s=this.#noiseSrc(), f=this.#ctx.createBiquadFilter(), g=this.#ctx.createGain();
    f.type='bandpass'; f.frequency.setValueAtTime(900,t); f.frequency.exponentialRampToValueAtTime(2600,t+0.5); f.Q.value=4;
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.05,t+0.05); g.gain.exponentialRampToValueAtTime(0.001,t+0.7);
    s.connect(f).connect(g).connect(this.#pan(x)); s.start(t, Math.random()); s.stop(t+0.75);
    const o=this.#ctx.createOscillator(), og=this.#ctx.createGain(); o.frequency.setValueAtTime(90,t); o.frequency.exponentialRampToValueAtTime(40,t+0.15);
    og.gain.setValueAtTime(0.25,t); og.gain.exponentialRampToValueAtTime(0.001,t+0.18); o.connect(og).connect(this.#pan(x)); o.start(t); o.stop(t+0.2);
  }
  boom(x, size, delay){ if(!this.#ctx) return; const t=this.now+delay, s=this.#noiseSrc(), f=this.#ctx.createBiquadFilter(), g=this.#ctx.createGain();
    f.type='lowpass'; f.frequency.setValueAtTime(1400,t); f.frequency.exponentialRampToValueAtTime(110,t+1.2);
    const v=0.35+0.45*size; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+0.008); g.gain.exponentialRampToValueAtTime(0.001,t+1.6+size);
    s.connect(f).connect(g).connect(this.#pan(x)); s.start(t, Math.random()); s.stop(t+2.8);
    const o=this.#ctx.createOscillator(), og=this.#ctx.createGain(); o.frequency.setValueAtTime(70,t); o.frequency.exponentialRampToValueAtTime(32,t+0.6);
    og.gain.setValueAtTime(0.5*v,t); og.gain.exponentialRampToValueAtTime(0.001,t+0.7); o.connect(og).connect(this.#master); o.start(t); o.stop(t+0.75);
  }
  crackle(x, delay){ if(!this.#ctx) return; const base=this.now+delay; const out=this.#pan(x);
    for(let i=0;i<26;i++){ const t=base+0.25+Math.random()*1.1, s=this.#noiseSrc(), f=this.#ctx.createBiquadFilter(), g=this.#ctx.createGain();
      f.type='highpass'; f.frequency.value=2500; g.gain.setValueAtTime(0.09*Math.random(),t); g.gain.exponentialRampToValueAtTime(0.0005,t+0.03);
      s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t+0.04); }
  }
  kick(vol){ if(!this.#ctx) return; const t=this.now, o=this.#ctx.createOscillator(), g=this.#ctx.createGain();
    o.frequency.setValueAtTime(130,t); o.frequency.exponentialRampToValueAtTime(42,t+0.22);
    g.gain.setValueAtTime(0.22*vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.28); o.connect(g).connect(this.#master); o.start(t); o.stop(t+0.3); }
  clap(vol){ if(!this.#ctx) return; const t=this.now, s=this.#noiseSrc(), f=this.#ctx.createBiquadFilter(), g=this.#ctx.createGain();
    f.type='bandpass'; f.frequency.value=1800; f.Q.value=1.2; g.gain.setValueAtTime(0.18*vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.16);
    s.connect(f).connect(g).connect(this.#master); s.start(t, Math.random()); s.stop(t+0.18); }
  pad(freqs, vol, dur){ if(!this.#ctx) return; const t=this.now; freqs.forEach(fq=>{ const o=this.#ctx.createOscillator(), g=this.#ctx.createGain();
    o.type='triangle'; o.frequency.value=fq; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.035*vol,t+0.4); g.gain.linearRampToValueAtTime(0,t+dur);
    o.connect(g).connect(this.#master); o.start(t); o.stop(t+dur+0.05); }); }
}

/* ============ 불꽃 입자: 오브젝트 풀(배열 재사용) ============ */
class ParticlePool{
  constructor(cap){ this.resize(cap); }
  resize(cap){ this.cap=cap; const F=Float32Array;
    this.x=new F(cap);this.y=new F(cap);this.px=new F(cap);this.py=new F(cap);this.vx=new F(cap);this.vy=new F(cap);
    this.age=new F(cap);this.life=new F(cap);this.size=new F(cap);this.r=new F(cap);this.g=new F(cap);this.b=new F(cap);
    this.drag=new F(cap);this.grav=new F(cap);this.ember=new F(cap);this.flags=new Uint8Array(cap);this.split=new Uint8Array(cap);
    this.alive=new Uint8Array(cap); this.free=[]; for(let i=cap-1;i>=0;i--) this.free.push(i); this.count=0; }
  spawn(){ if(!this.free.length) return -1; const i=this.free.pop(); this.alive[i]=1; this.count++; return i; }
  kill(i){ this.alive[i]=0; this.free.push(i); this.count--; }
}

/* 터지는 방향 모양: 다형성(모양마다 다른 방향 생성) */
const SHAPES = {
  sphere(n){ const out=[]; for(let i=0;i<n;i++){ const u=rand(-1,1), t=rand(0,Math.PI*2), s=Math.sqrt(1-u*u); out.push([s*Math.cos(t)*rand(0.92,1), u*rand(0.92,1)]); } return out; },
  ring(n){ const tilt=rand(0.25,0.9), rot=rand(0,Math.PI); const out=[]; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, x=Math.cos(a), y=Math.sin(a)*tilt;
    out.push([x*Math.cos(rot)-y*Math.sin(rot), x*Math.sin(rot)+y*Math.cos(rot)]); } return out; },
  heart(n){ const out=[]; for(let i=0;i<n;i++){ const t=i/n*Math.PI*2, x=16*Math.pow(Math.sin(t),3), y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);
    out.push([x/17, -y/17]); } return out; }
};

class FireworkSystem{
  constructor(bus, audio){ this.bus=bus; this.audio=audio; this.pool=new ParticlePool(4500); this.shells=[]; this.smokes=[]; this.flash=0; this.flashColor=[255,220,180]; this.glow=true; }
  setCap(c){ this.pool.resize(c); this.shells=[]; }
  /* x: 0~1, h: 화면 높이 기준 터지는 높이, pattern 이름, color 이름 */
  static riseTime(h){ return 0.9+clamp(h,0.1,0.5)*1.2; }
  launch(x, h, pattern, color, scene, mods={}){
    const P=PATTERNS[pattern]; const col=color||P.color||pick(['red','green','blue','gold','purple']);
    const sx=x*scene.W + rand(-6,6), sy=scene.horizonY;
    const ty=mods.ty??scene.horizonY*(1-clamp(h,0.1,0.5)*1.55), dur=mods.rise??FireworkSystem.riseTime(h);
    this.shells.push({x:sx, y:sy, sx, sy, tx:sx+rand(-0.02,0.02)*scene.W, ty, t:0, dur, pattern, color:col, wob:rand(0,6), mods});
    this.audio.launch(x);
  }
  #emit(x,y,vx,vy,life,size,c,drag,grav,ember,flags,split){
    const p=this.pool, i=p.spawn(); if(i<0) return;
    p.x[i]=p.px[i]=x; p.y[i]=p.py[i]=y; p.vx[i]=vx; p.vy[i]=vy; p.age[i]=0; p.life[i]=life; p.size[i]=size;
    p.r[i]=c[0]; p.g[i]=c[1]; p.b[i]=c[2]; p.drag[i]=drag; p.grav[i]=grav; p.ember[i]=ember; p.flags[i]=flags; p.split[i]=split;
  }
  #burst(s, scene){
    const P=PATTERNS[s.pattern], c=COLORS[s.color], H=scene.H, m=s.mods||{};
    if(m.fizzle){ for(let k=0;k<18;k++){ const a=rand(0,6.28), v=rand(0.02,0.06)*H; this.#emit(s.x,s.y,Math.cos(a)*v,Math.sin(a)*v,rand(0.4,0.8),1.4,[150,120,100],2,0.06*H,0,0,0);} this.bus.emit('misfire',{}); return; }
    const n=Math.round(P.n*(m.nMul||1)), glit=P.glitter||m.glitter;
    const dirs=SHAPES[P.shape](n), sp=P.speed*H*rand(0.95,1.05)*(m.speedMul||1);
    for(const d of dirs){
      const v=sp*(P.shape==='sphere'?rand(0.85,1):1);
      this.#emit(s.x,s.y,d[0]*v,d[1]*v,rand(P.life[0],P.life[1])*(m.lifeMul||1),P.size*(m.sizeMul||1),c,P.drag,P.grav*H,Math.max(P.ember||0,glit?0.2:0),glit?1:0,P.split||0);
    }
    // 중심 섬광
    for(let k=0;k<14;k++){ const a=rand(0,6.28), v=rand(0,0.05)*H; this.#emit(s.x,s.y,Math.cos(a)*v,Math.sin(a)*v,0.18,4,[255,250,235],3,0,0,0,0); }
    const energy=clamp(n/120*(m.speedMul||1),0.3,1.3);
    this.flash=Math.min(1.2,this.flash+0.55*energy); this.flashColor=c;
    const dist=0.35+ (1-(s.x/scene.W-0.5)**2)*0.25;  // 빛보다 소리가 늦게 도착
    this.audio.boom(s.x/scene.W, energy*0.8, dist);
    if(P.glitter) this.audio.crackle(s.x/scene.W, dist);
    for(let k=0;k<3;k++) this.smokes.push({x:s.x+rand(-30,30), y:s.y+rand(-20,20), r:rand(0.07,0.12)*H, a:0.0, max:rand(0.10,0.18), t:0, life:rand(5,8), img:(Math.random()*3)|0, vx:rand(4,10)});
    this.bus.emit('burst',{energy, x:s.x/scene.W});
  }
  update(dt, scene){
    const p=this.pool, H=scene.H;
    for(let k=this.shells.length-1;k>=0;k--){
      const s=this.shells[k]; s.t+=dt; const u=Math.min(1,s.t/s.dur), e=1-Math.pow(1-u,2.2);
      const nx=lerp(s.sx,s.tx,u)+Math.sin(s.t*9+s.wob)*1.2, ny=lerp(s.sy,s.ty,e);
      // 올라가는 꼬리 불티
      if(Math.random()<0.9) this.#emit(nx,ny,rand(-6,6),rand(10,30),rand(0.25,0.5),1.4,[255,190,110],2.5,0.05*H,0,0,0);
      s.x=nx; s.y=ny;
      if(u>=1){ this.#burst(s, scene); this.shells.splice(k,1); }
    }
    for(let i=0;i<p.cap;i++){ if(!p.alive[i]) continue;
      p.age[i]+=dt; if(p.age[i]>=p.life[i]){
        if(p.split[i]){ const c=[p.r[i],p.g[i],p.b[i]]; const base=Math.atan2(p.vy[i],p.vx[i]);
          for(let q=0;q<p.split[i];q++){ const a=base+q*Math.PI/2+Math.PI/4, v=0.12*H; this.#emit(p.x[i],p.y[i],Math.cos(a)*v,Math.sin(a)*v,rand(0.7,1.0),1.8,c,1.3,0.05*H,0.2,0,0);} }
        p.kill(i); continue; }
      p.px[i]=p.x[i]; p.py[i]=p.y[i];
      const dk=Math.exp(-p.drag[i]*dt); p.vx[i]*=dk; p.vy[i]=p.vy[i]*dk+p.grav[i]*dt;
      p.x[i]+=p.vx[i]*dt+scene.wind*dt; p.y[i]+=p.vy[i]*dt;
      if(p.ember[i]>0 && Math.random()<p.ember[i]*dt*18) this.#emit(p.x[i],p.y[i],rand(-4,4),rand(0,8),rand(0.4,0.9),1.0,[255,180,90],2.2,0.03*H,0,0,0);
    }
    for(let k=this.smokes.length-1;k>=0;k--){ const m=this.smokes[k]; m.t+=dt; m.x+=(m.vx+scene.wind)*dt; m.y-=3*dt; m.r+=H*0.008*dt;
      const u=m.t/m.life; m.a=u<0.1?m.max*u/0.1:m.max*(1-(u-0.1)/0.9); if(u>=1) this.smokes.splice(k,1); }
    this.flash*=Math.exp(-dt*4.2);
  }
  /* 잔상이 남는 전용 캔버스에 그린다(실제 불꽃의 꼬리처럼 보이게) */
  draw(fx, dt){
    const p=this.pool;
    fx.globalCompositeOperation='destination-out'; fx.fillStyle=`rgba(0,0,0,${1-Math.pow(0.80,dt*60)})`; fx.fillRect(0,0,fx.canvas.width,fx.canvas.height);
    fx.globalCompositeOperation='lighter'; fx.lineCap='round';
    const B=new Map();
    for(let i=0;i<p.cap;i++){ if(!p.alive[i]) continue;
      const u=p.age[i]/p.life[i]; let a=u<0.08?1:Math.pow(1-u,1.3);
      if(p.flags[i]&1) a*= (Math.random()<0.45?1.4:0.12);
      const hot=u<0.3?1:0, al=Math.min(4,Math.round(clamp(a,0,1)*4)); if(al===0) continue;
      const w=Math.max(1,Math.round(p.size[i]*(0.7+0.5*(1-u))));
      const key=((p.r[i]>>3)<<16)|((p.g[i]>>3)<<11)|((p.b[i]>>3)<<6)|(hot<<5)|(al<<3)|Math.min(7,w);
      let arr=B.get(key); if(!arr){arr=[];B.set(key,arr);} arr.push(p.px[i],p.py[i],p.x[i],p.y[i]+0.01);
    }
    for(const [key,arr] of B){ const w=key&7, al=((key>>3)&3)||4, hot=(key>>5)&1;
      let r=((key>>16)&31)<<3, g=((key>>11)&31)<<3, b=((key>>6)&31)<<3;
      if(hot){ r=lerp(r,255,0.55)|0; g=lerp(g,250,0.55)|0; b=lerp(b,235,0.55)|0; }
      const A=al/4;
      fx.beginPath(); for(let j=0;j<arr.length;j+=4){ fx.moveTo(arr[j],arr[j+1]); fx.lineTo(arr[j+2],arr[j+3]); }
      if(this.glow){ fx.strokeStyle=`rgba(${r},${g},${b},${A*0.22})`; fx.lineWidth=w*3.2; fx.stroke(); }
      fx.strokeStyle=`rgba(${r},${g},${b},${A})`; fx.lineWidth=w; fx.stroke();
    }
    for(const s of this.shells){ fx.fillStyle='rgba(255,225,170,0.95)'; fx.beginPath(); fx.arc(s.x,s.y,2.2,0,6.283); fx.fill(); }
  }
}

/* ============ 드론 대형 ============ */
const FORMATIONS = {   // 결과: [-1,1] 범위의 점 n개
  ground(n){ return Array.from({length:n},(_,i)=>[ -1+2*((i%30)+0.5)/30, 1.9+Math.floor(i/30)*0.05 ]); },
  grid(n){ const c=Math.ceil(Math.sqrt(n*1.4)), r=Math.ceil(n/c); return Array.from({length:n},(_,i)=>[ -1+2*((i%c)+0.5)/c, -0.7+1.4*(Math.floor(i/c)+0.5)/r ]); },
  circle(n){ return Array.from({length:n},(_,i)=>{const a=i/n*6.283; return [Math.cos(a)*0.85, Math.sin(a)*0.85];}); },
  ring2(n){ return Array.from({length:n},(_,i)=>{const a=i/n*6.283*2, r=i%2?0.9:0.5; return [Math.cos(a)*r, Math.sin(a)*r];}); },
  heart(n){ return SHAPES.heart(n).map(([x,y])=>[x*0.95,y*0.95+0.05]); },
  star(n){ return Array.from({length:n},(_,i)=>{ const t=i/n, seg=Math.floor(t*10), f=t*10-seg, a0=seg/10*6.283-1.571, a1=(seg+1)/10*6.283-1.571, r0=seg%2?0.4:0.95, r1=seg%2?0.95:0.4;
    return [lerp(Math.cos(a0)*r0,Math.cos(a1)*r1,f), lerp(Math.sin(a0)*r0,Math.sin(a1)*r1,f)]; }); },
  house(n){ const pts=[]; const per=n/5; const push=(x0,y0,x1,y1,k)=>{for(let i=0;i<k;i++){const f=i/k; pts.push([lerp(x0,x1,f),lerp(y0,y1,f)]);}};
    push(-0.8,0.85,0.8,0.85,per); push(0.8,0.85,0.8,-0.1,per*0.8); push(-0.8,-0.1,-0.8,0.85,per*0.8); push(-0.95,-0.05,0,-0.85,per*0.7); push(0,-0.85,0.95,-0.05,per*0.7);
    while(pts.length<n){const a=pts.length; pts.push([ -0.2+0.4*((a%6)/5), 0.3+0.5*((a/6|0)%4)/3 ]);} return pts.slice(0,n); },
  smile(n){ const pts=[]; const c=Math.floor(n*0.55); for(let i=0;i<c;i++){const a=i/c*6.283; pts.push([Math.cos(a)*0.9,Math.sin(a)*0.9]);}
    const m=Math.floor(n*0.25); for(let i=0;i<m;i++){const a=0.35+i/m*2.44; pts.push([Math.cos(a)*0.55,Math.sin(a)*0.5+0.05]);}
    while(pts.length<n){const k=pts.length%2; pts.push([k?0.33:-0.33, -0.3+rand(-0.06,0.06)]);} return pts; },
  burst(n){ const arms=12; return Array.from({length:n},(_,i)=>{const a=(i%arms)/arms*6.283, r=0.15+0.85*Math.floor(i/arms)/Math.ceil(n/arms); return [Math.cos(a)*r,Math.sin(a)*r];}); },
  wave(n){ return Array.from({length:n},(_,i)=>{const x=-1+2*(i%25)/24, row=Math.floor(i/25); return [x, -0.5+row*0.22];}); }
};
class DroneSwarm{
  constructor(n){ this.setCount(n); this.sprites={}; this.wavePhase=0; this.form='ground'; }
  setCount(n){ this.n=n; this.d=Array.from({length:n},()=>({x:0,y:0,vx:0,vy:0,tx:0,ty:0,c:[255,255,255],c0:[255,255,255],c1:[255,255,255],ct:1,delay:0,on:0})); this.placed=false; }
  #sprite(col){ const k=col.join(','); if(this.sprites[k]) return this.sprites[k];
    const s=document.createElement('canvas'); s.width=s.height=48; const g=s.getContext('2d'), gr=g.createRadialGradient(24,24,0,24,24,24);
    gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.18,`rgba(${col[0]},${col[1]},${col[2]},0.95)`); gr.addColorStop(0.45,`rgba(${col[0]},${col[1]},${col[2]},0.22)`); gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gr; g.fillRect(0,0,48,48); return this.sprites[k]=s; }
  /* 같은 각도 순서끼리 짝지어 경로가 덜 엇갈리게 한다 */
  setFormation(name, colorName, scene, stagger=1.2){
    const pts=FORMATIONS[name](this.n), box=scene.droneBox;
    const tgt=pts.map(([x,y])=>[box.cx+x*box.r, box.cy+y*box.r*(name==='ground'?1:0.9)]);
    if(name==='ground') for(const t of tgt) t[1]=scene.horizonY+ (t[1]-box.cy)*0.02 - 2;
    const cen=a=>a.reduce((s,p)=>[s[0]+p[0]/a.length,s[1]+p[1]/a.length],[0,0]);
    const cur=this.d.map((d,i)=>({i,x:d.x,y:d.y})); const cc=cen(cur.map(c=>[c.x,c.y])), tc=cen(tgt);
    cur.sort((a,b)=>Math.atan2(a.y-cc[1],a.x-cc[0])-Math.atan2(b.y-cc[1],b.x-cc[0]));
    const ts=tgt.map((p,i)=>({p,ang:Math.atan2(p[1]-tc[1],p[0]-tc[0])})).sort((a,b)=>a.ang-b.ang);
    const col=COLORS[colorName]||COLORS.white;
    cur.forEach((c,k)=>{ const d=this.d[c.i]; d.tx=ts[k].p[0]; d.ty=ts[k].p[1]; d.delay=(k/this.n)*stagger; d.c0=d.c.slice(); d.c1=col; d.ct=0; });
    if(!this.placed){ this.d.forEach(d=>{d.x=d.tx;d.y=d.ty;}); this.placed=true; }
    this.form=name;
  }
  update(dt, scene, lightsOn){
    this.wavePhase+=dt;
    for(const d of this.d){
      if(d.delay>0){ d.delay-=dt; continue; }
      let tx=d.tx, ty=d.ty; if(this.form==='wave') ty+=Math.sin(this.wavePhase*2.2+tx*0.02)*scene.H*0.025;
      // 임계 감쇠 스프링: 출렁임 없이 부드럽게 멈춘다
      const k=3.2, c=2*Math.sqrt(k)*1.05;
      d.vx+=((tx-d.x)*k - d.vx*c)*dt; d.vy+=((ty-d.y)*k - d.vy*c)*dt;
      const sp=Math.hypot(d.vx,d.vy), max=scene.H*0.32; if(sp>max){d.vx*=max/sp; d.vy*=max/sp;}
      d.x+=d.vx*dt + Math.sin(this.wavePhase*1.3+d.tx)*0.15*dt*scene.H*0.01; d.y+=d.vy*dt;
      d.ct=Math.min(1,d.ct+dt*1.4); d.c=[lerp(d.c0[0],d.c1[0],d.ct)|0,lerp(d.c0[1],d.c1[1],d.ct)|0,lerp(d.c0[2],d.c1[2],d.ct)|0];
      d.on=lerp(d.on, lightsOn, 1-Math.exp(-dt*2));
    }
  }
  draw(ctx, scale){
    ctx.globalCompositeOperation='lighter';
    const s=22*scale;
    for(const d of this.d){ if(d.on<0.02) continue; ctx.globalAlpha=d.on*0.95;
      const key=[(d.c[0]>>4)<<4,(d.c[1]>>4)<<4,(d.c[2]>>4)<<4]; ctx.drawImage(this.#sprite(key), d.x-s/2, d.y-s/2, s, s); }
    ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
  }
}

/* ============ 장소(배경·하늘·물·도시 불빛) ============ */
class Venue{
  constructor(def, meta){ this.def=def; this.meta=meta; }
  async load(){ if(this.night) return; const k=this.def.key;
    [this.night,this.day,this.water]=await Promise.all([loadImg(`a/${k}_night.webp`),loadImg(`a/${k}_day.webp`),loadImg(`a/${k}_water.webp`)]); }
}
class NightSky{
  constructor(){ this.c=document.createElement('canvas'); this.stars=[]; }
  build(W,H,horizonY){ this.c.width=W; this.c.height=H; const g=this.c.getContext('2d');
    const bands=['#0a0f20','#0d132a','#111833','#141c3b','#182043','#1c254a','#212a50','#263050','#2d3556'];   // 손그림 느낌으로 단계 나눔
    const top=0, bot=horizonY; for(let i=0;i<bands.length;i++){ g.fillStyle=bands[i]; const y0=top+(bot-top)*Math.pow(i/bands.length,0.8); g.fillRect(0,y0,W,H); }
    this.stars=Array.from({length:110},()=>({x:Math.random()*W,y:Math.random()*horizonY*0.85,r:rand(0.4,1.3),p:rand(0,6.28),s:rand(0.6,1.6)})); }
  draw(ctx,t){ ctx.drawImage(this.c,0,0); ctx.fillStyle='#fff';
    for(const s of this.stars){ ctx.globalAlpha=0.35+0.35*Math.sin(t*s.s+s.p); ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,6.283); ctx.fill(); } ctx.globalAlpha=1; }
}

/* ============ 관객(전경 실루엣) ============ */
class Crowd{
  constructor(back, front){ this.back=back; this.front=front; this.t=0; this.bob=0; this.phones=[]; }
  setup(W){ this.phones=Array.from({length:14},()=>({x:Math.random(), on:0, ph:rand(0,6)})); }
  update(dt, bobTarget, stage){ this.t+=dt; this.bob=lerp(this.bob,bobTarget,1-Math.exp(-dt*1.5));
    for(const p of this.phones){ const want= stage>=1 && (p.ph%3)<stage+0.5 ? 1:0; p.on=lerp(p.on,want,1-Math.exp(-dt*1.2)); } }
  draw(ctx, W, H, flash, fcol, tint, dpr){
    // 관객은 별도 층(tint)에 그려서 어둡게·빛 받기를 그 층 안에서만 처리한다
    const t=tint; t.setTransform(dpr,0,0,dpr,0,0); t.globalCompositeOperation='source-over'; t.clearRect(0,0,W,H);
    const draw=(img, yFrac, amp, ph)=>{ const w=W*1.12, h=w*img.height/img.width, x=-W*0.06;
      const y=H*yFrac - h - Math.abs(Math.sin(this.t*2.6+ph))*amp*H*0.006; t.drawImage(img,x,y,w,h); return [x,y,w,h]; };
    draw(this.back,0.965,this.bob*0.7,0.0);
    t.globalCompositeOperation='source-atop'; t.fillStyle='rgba(8,10,22,0.45)'; t.fillRect(0,0,W,H); t.globalCompositeOperation='source-over';
    const fr=draw(this.front,1.03,this.bob,1.3);
    t.globalCompositeOperation='source-atop'; t.fillStyle='rgba(5,7,16,0.35)'; t.fillRect(0,fr[1],W,H);
    if(flash>0.02){ t.globalAlpha=Math.min(0.3,flash*0.24); t.fillStyle=`rgb(${fcol[0]},${fcol[1]},${fcol[2]})`; t.fillRect(0,0,W,H); t.globalAlpha=1; }
    t.globalCompositeOperation='source-over';
    ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(t.canvas,0,0); ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalCompositeOperation='lighter';
    for(const p of this.phones){ if(p.on<0.03) continue; const x=p.x*W, y=fr[1]+fr[3]*0.12+Math.sin(this.t*2+p.ph)*2;
      ctx.fillStyle=`rgba(190,215,255,${0.4*p.on})`; ctx.fillRect(x-2.5,y-4,5,7); }
    ctx.globalCompositeOperation='source-over';
  }
}

/* ============ 관객 반응(무관심 → 기립 환호) ============ */
class ReactionMeter{
  constructor(bus){ this.v=0; this.peak=0; this.revival=0; bus.on('burst',e=>{ this.v=Math.min(1,this.v+0.07*e.energy); }); bus.on('formation',()=>{ this.v=Math.min(1,this.v+0.05); }); }
  reset(){ this.v=0; this.peak=0; this.revival=0; }
  update(dt){ this.v=Math.max(0,this.v-dt*0.028); this.peak=Math.max(this.peak,this.v); this.revival=Math.min(1,this.revival+this.v*dt*0.03); }
  get stage(){ let s=0; STAGES.forEach((st,i)=>{ if(this.v>=st.min) s=i; }); return s; }
}

