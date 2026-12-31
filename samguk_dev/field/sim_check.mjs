// 화면 없이 전투 계산만: 종류·병력비·작전별 승률
globalThis.location={origin:'',search:''};globalThis.window=globalThis;
const S=new URL('./source/js/',import.meta.url).href;
const {Battle}=await import(S+'sim.js');const {Terrain}=await import(S+'terrain.js');const {Bridge}=await import(S+'bridge.js');const {ROSTER,FORMATIONS}=await import(S+'data.js');const {captain}=await import(S+'three.js');
const g=(m,l,i)=>({gid:'x',name:'장',m,l,i});
function run(kind,ps,terrain,my,foe,plan,wall=70){const q={kind,ps,terrain,wall,title:'t',my:{troops:my,name:'갑',morale:80,train:55,general:g(80,80,70),helpers:[g(80,75,60)]},foe:{troops:foe,name:'을',morale:80,train:55,general:g(80,80,70)}};
 const def=Bridge.scene(q),ter=new Terrain(def),team=ROSTER.map(r=>({...r,general:captain(def,r.id),...(def.hold&&r.id==='v'?{type:'bow',duty:'shoot'}:{}),k:def.own.k,heads:def.own.heads,x:FORMATIONS.line.pos[r.id][0],z:FORMATIONS.line.pos[r.id][1]}));
 const b=new Battle(def,team,ter,'even',.5);b.begin(plan);let sent=0;while(!b.result&&b.time<800)b.step(.05);const L=i=>{const u=b.units.filter(u=>u.side.i===i);return 1-u.reduce((s,x)=>s+Math.max(0,x.n),0)/u.reduce((s,x)=>s+x.start,0);};return[b.result?.win?1:0,b.time,L(0),L(1),b.result?.why];}
for(const [k,p,t] of[['field','att','plain'],['field','att','mountain'],['siege','att','plain'],['siege','def','plain'],['naval','att','river']])for(const r of[.6,1,1.6]){let o=[];for(const pl of['center','pincer','counter']){const R=Array.from({length:4},()=>run(k,p,t,8000*r,8000,pl));o.push(pl+' '+R.reduce((s,x)=>s+x[0],0)+'/4 '+Math.round(R.reduce((s,x)=>s+x[1],0)/4)+'초 손실'+(R.reduce((s,x)=>s+x[2],0)/4).toFixed(2)+':'+(R.reduce((s,x)=>s+x[3],0)/4).toFixed(2));}console.log(k,p,'병력비',r,'|',o.join(' | '));}
