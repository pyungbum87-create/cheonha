/* ===== 1. 게임 규칙 v2 (화면 없이 돌아가는 순수 계산) =====
   판 6x6, 젤리 6맛. 같은 맛은 가로줄·세로줄·2x3 상자 어디에도 겹치면 안 됨(= 6x6 스도쿠 규칙).
   조각은 1~3칸 묶음. 가로줄·세로줄·상자가 꽉 차면 터짐. */
const Core=(()=>{
  const N=6,K=6;
  const box=i=>Math.floor(Math.floor(i/N)/2)*2+Math.floor((i%N)/3);
  const UNITS=[];for(let r=0;r<N;r++){const a=[];for(let c=0;c<N;c++)a.push(r*N+c);UNITS.push({t:'r',n:r,cells:a})}
  for(let c=0;c<N;c++){const a=[];for(let r=0;r<N;r++)a.push(r*N+c);UNITS.push({t:'c',n:c,cells:a})}
  for(let b=0;b<6;b++){const a=[];for(let i=0;i<N*N;i++)if(box(i)===b)a.push(i);UNITS.push({t:'b',n:b,cells:a})}
  const CFG={boxRule:true,refillEach:true,rotate:true,smart:-1};let PEERS=[];function buildPeers(){PEERS=[];for(let i=0;i<N*N;i++){const s=new Set();UNITS.forEach(u=>{if((u.t!=='b'||CFG.boxRule)&&u.cells.indexOf(i)>=0)u.cells.forEach(j=>{if(j!==i)s.add(j)})});PEERS.push([...s])}}buildPeers();
  // 조각 모양 [행,열] (회전 없음)
  const SHAPES=[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[1,1]],[[0,0],[0,1],[1,0]],[[0,0],[0,1],[1,1]],[[0,1],[1,0],[1,1]]];
  function rng(st){let t=st.rs+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
  const ri=(st,n)=>Math.floor(rng(st)*n);
  function okAt(g,i,k){if(g[i]!==-1)return false;const p=PEERS[i];for(let j=0;j<p.length;j++)if(g[p[j]]===k)return false;return true}
  function conflicts(g,i,k){return PEERS[i].filter(j=>g[j]===k)}
  function cellsOf(pc,a){const r0=Math.floor(a/N),c0=a%N,o=[];for(const q of pc.cells){const r=r0+q.r,c=c0+q.c;if(r<0||c<0||r>=N||c>=N)return null;o.push(r*N+c)}return o}
  function canPlace(g,pc,a){const cs=cellsOf(pc,a);if(!cs)return false;for(let j=0;j<cs.length;j++)if(!okAt(g,cs[j],pc.cells[j].k))return false;return true}
  function anchors(g,pc){const o=[];for(let a=0;a<N*N;a++)if(canPlace(g,pc,a))o.push(a);return o}
  function deadCells(g){const o=[];for(let i=0;i<N*N;i++){if(g[i]!==-1)continue;let any=false;for(let k=0;k<K;k++)if(okAt(g,i,k)){any=true;break}if(!any)o.push(i)}return o}
  function fullUnits(g){return UNITS.filter(u=>u.cells.every(i=>g[i]!==-1))}
  function level(st){return st.stage?st.stage:1+Math.floor(st.units/5)}
  // 조각 크기 비율 [1칸,2칸,3칸]
  function sizeW(st){if(st.stage){const s=st.stage;return s<=2?[1,0,0]:s<=5?[0.55,0.45,0]:s<=12?[0.45,0.4,0.15]:[0.38,0.4,0.22]}
    const lv=level(st);return lv<=1?[0.6,0.4,0]:lv<=3?[0.45,0.4,0.15]:[0.38,0.4,0.22]}
  function randPiece(st){const w=sizeW(st);let r=rng(st),sz=r<w[0]?1:r<w[0]+w[1]?2:3;
    const pool=SHAPES.filter(s=>s.length===sz),sh=pool[ri(st,pool.length)];const fl=[0,1,2,3,4,5];for(let i=5;i>0;i--){const j=ri(st,i+1);[fl[i],fl[j]]=[fl[j],fl[i]]}
    return{cells:sh.map((q,i)=>({r:q[0],c:q[1],k:fl[i]})),id:st.pid++}}
  // 공정한 조각: 대부분은 놓을 자리가 있는 조각이 나오게(그러나 항상은 아님 → 판단이 필요)
  function scorePiece(st,p){let best=-1,n=0;for(const q of allRots(p))for(const a of anchors(st.g,q)){n++;const cs=cellsOf(q,a),g=st.g.slice();cs.forEach((i,j)=>g[i]=q.cells[j].k);const u=fullUnits(g).length;if(u>best)best=u}return{n,u:best}}
  function helpRate(st){if(CFG.smart>=0)return CFG.smart;return st.stage?Math.max(0.86,0.97-st.stage*0.002):Math.max(0.72,0.93-0.03*(level(st)-1))}
  function genPiece(st){if(rng(st)<helpRate(st)){let b=null;for(let t=0;t<10;t++){const p=randPiece(st),sc=scorePiece(st,p);const v=sc.n?sc.u*10+Math.min(sc.n,12):-1;if(!b||v>b.v)b={p,v}}return b.p}const fair=st.stage?0.9:Math.max(0.7,0.92-0.03*(level(st)-1));let best=null;
    for(let t=0;t<24;t++){const p=randPiece(st);const n=anchors(st.g,p).length;if(n>0&&rng(st)<fair)return p;if(!best||n>best.n)best={p,n}}return best.p}
  function makeTray(st){const tr=[genPiece(st),genPiece(st),genPiece(st)];
    if(!tr.some(p=>anchors(st.g,p).length)){for(let k=0;k<K;k++){const p={cells:[{r:0,c:0,k}],id:st.pid++};if(anchors(st.g,p).length){tr[ri(st,3)]=p;break}}}return tr}
  function refill(st){st.tray=st.next||makeTray(st);st.next=makeTray(st);if(CFG.refillEach&&st.tray.some(p=>!p))st.tray=st.tray.map(p=>p||genPiece(st));
    if(!st.tray.some(p=>p&&anchors(st.g,p).length)){for(let k=0;k<K;k++){const p={cells:[{r:0,c:0,k}],id:st.pid++};if(anchors(st.g,p).length){st.tray[ri(st,3)]=p;break}}}}
  function rotated(pc){const c=pc.cells.map(q=>({r:q.c,c:-q.r,k:q.k}));const mr=Math.min(...c.map(q=>q.r)),mc=Math.min(...c.map(q=>q.c));return{cells:c.map(q=>({r:q.r-mr,c:q.c-mc,k:q.k})),id:pc.id}}
  function allRots(pc){if(!CFG.rotate)return[pc];const o=[pc];let p=pc;for(let i=0;i<3;i++){p=rotated(p);o.push(p)}return o}
  function fits(g,pc){return allRots(pc).some(p=>anchors(g,p).length>0)}
  function isStuck(st){return!st.tray.some(p=>p&&fits(st.g,p))}
  function seedBoard(st,n){let guard=400;while(n>0&&guard-->0){const i=ri(st,N*N),k=ri(st,K);if(okAt(st.g,i,k)){st.g[i]=k;if(fullUnits(st.g).length){st.g[i]=-1}else n--}}}
  // ----- 스테이지 설계 (번호로 자동 생성, 같은 번호는 항상 같은 판) -----
  function stageDef(s){const o={stage:s,moves:0,goals:[],givens:0,crow:false,glow:s<=5,hard:s>=9&&s%10===9};const rs={rs:(s*2654435761)>>>0};
    const tier=s<=3?0:s<=10?1:s<=25?2:s<=45?3:4;
    o.givens=[6,7,8,9,10][tier]+(s%3);
    o.crow=s>=8&&s%2===0;
    const nG=s<=2?1:s<=10?2:(s%5===0?3:2);
    const pool=s<7?['f','u']:['f','u','b','m'];
    if(s<=2){o.goals=[{ty:'u',n:2,have:0}];o.moves=MOVES(o);return o}
    if(s===3){o.goals=[{ty:'u',n:1,have:0},{ty:'f',f:4,n:3,have:0}];o.moves=MOVES(o);return o}
    const used={};for(let g=0;g<nG;g++){let ty=pool[Math.floor(rng(rs)*pool.length)];if(g===0&&s<=1)ty='u';if(ty==='b'&&!o.crow)ty='f';if(used[ty]&&ty!=='f')ty='f';used[ty]=1;
      if(ty==='u')o.goals.push({ty:'u',n:Math.min(6,1+Math.floor(s/8)),have:0});
      else if(ty==='m')o.goals.push({ty:'m',n:Math.min(5,2+Math.floor(s/15)),have:0});
      else if(ty==='b')o.goals.push({ty:'b',n:Math.min(3,1+Math.floor(s/20)),have:0});
      else{let f=Math.floor(rng(rs)*K);while(o.goals.some(q=>q.ty==='f'&&q.f===f))f=(f+1)%K;o.goals.push({ty:'f',f,n:Math.min(9,3+Math.floor(s/6)),have:0})}}
    o.moves=MOVES(o);return o}
  const RATE={u:0.2,b:0.075,f:0.2,m:0.14};
  let SLACK=s=>s<=3?1.35:s<=10?1.1:s<=25?0.98:s<=45?0.9:0.86;
  let MOVES=o=>{let m=0;o.goals.forEach(g=>{m=Math.max(m,g.n/RATE[g.ty])});const multi=o.goals.length>1?1.12:1;return Math.max(12,Math.round(m*multi*SLACK(o.stage)*(o.hard?0.85:1))+2)};
  function newState(seed,opt){opt=opt||{};
    const st={N,K,g:new Array(N*N).fill(-1),tray:[null,null,null],next:null,score:0,units:0,combo:0,dry:0,turn:0,pid:1,intr:null,nextIntr:9,
      rs:seed>>>0,seed,over:false,revived:false,stat:{maxCombo:0,multi:0,block:0,placed:0},stage:0,moves:0,goals:null,crow:true,glow:true};
    if(opt.stage){const d=stageDef(opt.stage);st.stage=d.stage;st.moves=d.moves;st.goals=d.goals;st.crow=d.crow;st.glow=d.glow;st.nextIntr=d.crow?5:9999;st.rs=(opt.stage*7919+13)>>>0;if(opt.tries)st.rs=(st.rs+opt.tries*101)>>>0}
    const TUT={1:{g:[[2,0,0],[2,1,1],[2,2,2],[2,3,3],[2,4,4],[0,5,1],[4,5,3],[5,1,2],[0,2,4]],tray:[[[0,0,5]],[[0,0,2]],[[0,0,0]]]},
      2:{g:[[0,0,0],[0,1,1],[0,2,2],[1,0,3],[1,1,4],[3,4,1],[4,1,0],[5,5,2],[2,3,5],[4,2,3]],tray:[[[0,0,5]],[[0,0,1]],[[0,0,4]]]},
      3:{g:[[0,4,0],[1,4,1],[4,4,2],[5,4,3],[2,0,1],[3,1,2],[5,0,4],[0,1,5]],tray:[[[0,0,4],[0,1,5]],[[0,0,3]],[[0,0,0]]]}}[opt.tutorial];
    st.marks={};
    if(TUT){TUT.g.forEach(a=>st.g[a[0]*N+a[1]]=a[2]);st.tray=TUT.tray.map(c=>({cells:c.map(q=>({r:q[0],c:q[1],k:q[2]})),id:st.pid++}));st.next=makeTray(st)}
    else{seedBoard(st,opt.stage?stageDef(opt.stage).givens:7);
      const mg=st.goals&&st.goals.find(g=>g.ty==='m');if(mg){const f=[];for(let i=0;i<N*N;i++)if(st.g[i]!==-1)f.push(i);for(let n=0;n<mg.n&&f.length;n++){const j=ri(st,f.length);st.marks[f[j]]=1;f.splice(j,1)}}
      refill(st)}
    return st}
  function collect(st,cells,units){const got=[];if(!st.goals)return got;cells.forEach(o=>{if(st.marks&&st.marks[o.i]){delete st.marks[o.i];got.push(o.i)}});
    st.goals.forEach(g=>{if(g.ty==='u')g.have+=units||0;else if(g.ty==='f')g.have+=cells.filter(o=>o.k===g.f).length;else if(g.ty==='m')g.have+=got.length});return got}
  const goalsDone=st=>!!st.goals&&st.goals.every(g=>g.have>=g.n);
  function place(st,slot,a){
    const pc=st.tray[slot];if(!pc||!canPlace(st.g,pc,a))return null;const cs=cellsOf(pc,a);const lv0=level(st);
    const ev={cells:cs,pc,gain:cs.length,units:0,cleared:[],which:[],intr:null,levelUp:false,refilled:false,combo:0,win:false,out:false};
    cs.forEach((i,j)=>st.g[i]=pc.cells[j].k);st.tray[slot]=null;st.turn++;st.stat.placed++;if(st.stage)st.moves--;
    const fu=fullUnits(st.g);
    if(fu.length){const set=new Set();fu.forEach(u=>{u.cells.forEach(i=>set.add(i));ev.which.push({t:u.t,n:u.n})});
      ev.cleared=[...set].map(i=>({i,k:st.g[i]}));ev.cleared.forEach(o=>st.g[o.i]=-1);
      st.combo++;st.dry=0;ev.units=fu.length;st.units+=fu.length;ev.gain+=10*fu.length*fu.length*Math.min(st.combo,8);if(fu.length>1)st.stat.multi++;st.stat.maxCombo=Math.max(st.stat.maxCombo,st.combo);
      ev.marks=collect(st,ev.cleared,fu.length)}
    else{st.dry++;if(st.dry>=3)st.combo=0}
    ev.combo=st.combo;
    if(st.crow){
      if(st.intr){const it=st.intr;it.t--;
        if(st.g[it.cell]!==-1||!okAt(st.g,it.cell,it.k)){st.intr=null;st.stat.block++;ev.gain+=15;ev.intr={type:'block',cell:it.cell,k:it.k};if(st.goals)st.goals.forEach(g=>{if(g.ty==='b')g.have++})}
        else if(it.t<=0){st.g[it.cell]=it.k;st.intr=null;const f2=fullUnits(st.g);const cl=[];f2.forEach(u=>u.cells.forEach(i=>{if(st.g[i]!==-1){cl.push({i,k:st.g[i]});st.g[i]=-1}}));collect(st,cl,0);ev.intr={type:'land',cell:it.cell,k:it.k,cells:cl,which:f2.map(u=>({t:u.t,n:u.n}))}}}
      else if(st.turn>=st.nextIntr){const em=[];for(let x=0;x<N*N;x++)if(st.g[x]===-1&&cs.indexOf(x)<0)em.push(x);
        for(let tries=0;tries<20&&em.length;tries++){const cell=em[ri(st,em.length)],kk=ri(st,K);if(okAt(st.g,cell,kk)){st.intr={cell,k:kk,t:3};ev.intr={type:'spawn',cell,k:kk};break}}
        st.nextIntr=st.turn+3+(st.stage?5:Math.max(2,7-(level(st)-1)))}}
    st.score+=ev.gain;ev.levelUp=!st.stage&&level(st)>lv0;
    if(CFG.refillEach){st.tray[slot]=st.next[0];st.next=st.next.slice(1).concat([genPiece(st)]);ev.refilled=true}
    else if(st.tray.every(x=>x===null)){refill(st);ev.refilled=true}
    if(st.goals&&st.goals.every(g=>g.have>=g.n)){ev.win=true;st.over=true}
    else if(st.stage&&st.moves<=0)ev.out=true;
    return ev}
  function hammer(st,i){if(st.g[i]===-1)return false;collect(st,[{i,k:-9}],0);st.g[i]=-1;return true}
  function reroll(st){st.tray=makeTray(st)}
  function revive(st){const rows=[];for(let r=0;r<N;r++){let n=0;for(let c=0;c<N;c++)if(st.g[r*N+c]!==-1)n++;rows.push({r,n})}
    rows.sort((a,b)=>b.n-a.n);const cells=[];rows.slice(0,3).forEach(o=>{for(let c=0;c<N;c++){const i=o.r*N+c;if(st.g[i]!==-1){cells.push({i,k:st.g[i]});st.g[i]=-1}}});collect(st,cells.map(o=>({i:o.i,k:-9})),0);st.intr=null;st.revived=true;st.tray=makeTray(st);return cells}
  // 자동 플레이(밸런스·힌트용): 한 수 앞을 보고 점수 매기기
  function evalMove(st,s,a){const pc=st.tray[s],cs=cellsOf(pc,a),g=st.g.slice();cs.forEach((i,j)=>g[i]=pc.cells[j].k);
    const fu=fullUnits(g);let v=fu.length*120;const cl=new Set();fu.forEach(u=>u.cells.forEach(i=>cl.add(i)));
    if(st.goals)st.goals.forEach(q=>{if(q.have>=q.n)return;if(q.ty==='f')v+=[...cl].filter(i=>g[i]===q.f).length*25});
    if(st.marks){cl.forEach(i=>{if(st.marks[i])v+=70});UNITS.forEach(u=>{let f=0,mk=0;for(const i of u.cells){if(g[i]!==-1)f++;if(st.marks[i])mk++}if(mk&&f<6)v+=mk*f*3})}
    cl.forEach(i=>g[i]=-1);if(st.intr&&cs.indexOf(st.intr.cell)>=0)v+=40;
    v-=deadCells(g).length*18;
    UNITS.forEach(u=>{let f=0;for(const i of u.cells)if(g[i]!==-1)f++;if(f>=4)v+=f*f*0.6});
    return v}
  function botMove(st,smart,noise){let best=null;const R=()=>rng({rs:(st.rs^st.turn*977^(best?best.v*31:7))>>>0});
    for(let s=0;s<3;s++){const pc0=st.tray[s];if(!pc0)continue;allRots(pc0).forEach((pc,ro)=>{const keep=st.tray[s];st.tray[s]=pc;for(const a of anchors(st.g,pc)){let v=smart?evalMove(st,s,a)+(noise||0)*Math.random():Math.random();if(!best||v>best.v)best={s,a,v,ro}}st.tray[s]=keep})}
    return best}
  return{collect,goalsDone,rotated,allRots,fits,CFG,buildPeers,N,K,box,UNITS,PEERS,okAt,conflicts,cellsOf,canPlace,anchors,deadCells,fullUnits,level,newState,place,isStuck,hammer,reroll,revive,botMove,evalMove,stageDef,setMoves:f=>{MOVES=f},refill}
})();
