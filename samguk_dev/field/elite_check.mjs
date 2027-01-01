// 정예 부대·기병 비율이 전투 승률에 주는 영향 (같은 병력 8,000 대 8,000 · 작전 셋 평균): node elite_check.mjs
globalThis.location={origin:'',search:''};globalThis.window=globalThis;
const S=new URL('./source/js/',import.meta.url).href;
const {Battle}=await import(S+'sim.js');const {Terrain}=await import(S+'terrain.js');const {Bridge}=await import(S+'bridge.js');const {ROSTER,FORMATIONS}=await import(S+'data.js');const {captain}=await import(S+'three.js');
const g=(m,l,i)=>({gid:'x',name:'장',m,l,i}),N=+process.argv[2]||5;
const men2=(b,i)=>b.units.filter(u=>u.side.i===i).reduce((s,u)=>s+Math.max(0,u.men),0);
function run(kind,ps,my,foe,plan){const q={kind,ps,terrain:'plain',wall:70,title:'t',my:{troops:8000,name:'갑',morale:80,train:55,general:g(80,80,70),helpers:[g(80,75,60)],...my},foe:{troops:8000,name:'을',morale:80,train:55,general:g(80,80,70),...foe}};
 const def=Bridge.scene(q),team=ROSTER.map(r=>{const t=def.hold&&r.id==='v'?{type:'bow',duty:'shoot'}:{},o=def.own;return{...r,general:captain(def,r.id),...t,k:o.k*(o.size?.(t.type||r.type)??1),heads:o.heads,...(o.elite?.at===r.id?{name:o.elite.name,look:r.name,atk:o.elite.atk}:{}),x:FORMATIONS.line.pos[r.id][0],z:FORMATIONS.line.pos[r.id][1]};});
 const b=new Battle(def,team,new Terrain(def),'even',.5);b.begin(plan);const men=i=>b.units.filter(u=>u.side.i===i).reduce((s,u)=>s+u.startMen,0),m=[men(0),men(1)];while(!b.result&&b.time<800)b.step(.05);const L=i=>1-men2(b,i)/m[i];return{w:b.result?.win?1:0,l:[L(0),L(1)],m,u:b.units.map(u=>`${u.side.i?'적':'아'}${u.name} ${u.startMen}`)};}
const E={n:'호표기',men:2500,v:'cav',k:1.15},H={n:'호사',men:1000,v:'heavy',k:1.12};
for(const [k,p] of[['field','att'],['siege','att'],['siege','def']])for(const [n,a,f] of[['기준',{cav:.1},{cav:.1}],['우리 기병 33%',{cav:.33},{cav:.05}],['우리 기병 3%',{cav:.03},{cav:.33}],['우리 호표기',{cav:.1,elite:E},{cav:.1}],['적 호사',{cav:.1},{cav:.1,elite:H}]]){let w=0,c=0,r,l=[0,0];for(const pl of['center','pincer','counter'])for(let i=0;i<N;i++){r=run(k,p,a,f,pl);w+=r.w;c++;l[0]+=r.l[0];l[1]+=r.l[1];}console.log(k,p,n,'승률',Math.round(w/c*100)+'%','손실 우리/적',l.map(x=>Math.round(x/c*100)+'%').join('/'),n==='기준'?'':r.u.filter(x=>/기병|호/.test(x)).join(' · '));}
