// 화면 없이 움직임 검사: 순간이동(한 걸음에 3m 넘게), 적 없는 곳에서 휘두르기, 엉뚱한 방향 휘두르기, 장수가 성벽을 뚫는지. 사용(field 폴더에서): node motion_check.mjs [소스 폴더]
globalThis.location={origin:'',search:''};globalThis.window=globalThis;
const S=new URL((process.argv[2]||'./source/js')+'/',`file://${process.cwd()}/`).href;
const {Battle,angDiff}=await import(S+'sim.js');const {Terrain}=await import(S+'terrain.js');const {Bridge}=await import(S+'bridge.js');const {ROSTER,FORMATIONS}=await import(S+'data.js');const {captain}=await import(S+'three.js');
const g=(m,l,i)=>({gid:'x',name:'장',m,l,i});
for(const [kind,ps] of[['field','att'],['siege','att'],['siege','def']]){
 const q={kind,ps,terrain:'plain',wall:70,title:'t',my:{troops:11000,name:'갑',morale:80,train:55,general:g(95,80,70),helpers:[]},foe:{troops:8000,name:'을',morale:80,train:55,general:g(80,80,70)}};
 const def=Bridge.scene(q),b=new Battle(def,ROSTER.map(r=>({...r,general:captain(def,r.id),...(def.hold&&r.id==='v'?{type:'bow',duty:'shoot'}:{}),k:def.own.k,heads:def.own.heads,x:FORMATIONS.line.pos[r.id][0],z:FORMATIONS.line.pos[r.id][1]})),new Terrain(def),'even',.5);
 b.begin('center');let jump=0,air=0,hits=0,wrong=0,ms=0,n=0,oj=0;const how={};let entered=false;
 while(!b.result&&b.time<500){
  if(!entered&&b.time>25){const u=b.units.find(u=>!u.side.i&&u.fighting&&u.horse&&u.contacts.length)||b.units.find(u=>!u.side.i&&u.fighting&&!u.wall);if(u&&b.heroEnter(u)){entered=true;b.hero.order('smash');}}
  const was=b.units.map(u=>({n:u.n,h:u.h,p:u.px.slice(),z:u.pz.slice(),s:u.seed.slice(),o:[u.officer.x,u.officer.z,u.officer.swing]})),hs=b.hero.swing,t=performance.now();b.step(1/30);ms+=performance.now()-t;n++;
  const foes=(x,z,side)=>{let m=1e9,a=0;for(const u of b.units)if(u.side.i!==side&&!u.gone){for(let i=0;i<u.n;i++){const q=(u.px[i]-x)**2+(u.pz[i]-z)**2;if(q<m){m=q;a=Math.atan2(u.px[i]-x,u.pz[i]-z);}}const o=u.officer;if(o.alive){const q=(o.x-x)**2+(o.z-z)**2;if(q<m){m=q;a=Math.atan2(o.x-x,o.z-z);}}}return[Math.sqrt(m),a];};
  const judge=(x,z,h,side)=>{hits++;const [d,a]=foes(x,z,side);if(d>6.5)air++;else if(Math.abs(angDiff(a,h))>1.2&&d>1.5)wrong++;};
  b.units.forEach((u,k)=>{const w=was[k];if(u.gone||w.n!==u.n||u.wall)return;if(Math.hypot(u.officer.x-w.o[0],u.officer.z-w.o[1])>3)oj++;if(u.officer.alive&&u.officer.swing<w.o[2]&&u.officer.swing<.1&&w.o[2]>=1)judge(u.officer.x,u.officer.z,u.officer.h,u.side.i);
   for(let i=0;i<u.n;i++)if(w.s[i]===u.seed[i]&&Math.hypot(u.px[i]-w.p[i],u.pz[i]-w.z[i])>3){jump++;how[u.name]=(how[u.name]||0)+1;}});
  if(b.hero.active&&hs>=1&&b.hero.swing<.2)judge(b.hero.x,b.hero.z,b.hero.h,0);}
 console.log(kind,ps,b.result?.win?'승':'패',Math.round(b.time)+'초','병사 순간이동',jump,JSON.stringify(how),'장수 순간이동',oj,'| 장수 휘두름',hits,'허공',air,'엉뚱한 쪽',wrong,'| 계산',(ms/n).toFixed(2)+'ms');}
