// 밸런스 시뮬레이터: 무한 모드 판 길이 + 스테이지별 클리어율
const fs=require('fs');const Core=eval(fs.readFileSync(process.argv[2]||'src/core.js','utf8')+';Core');
const q=(a,p)=>{a=[...a].sort((x,y)=>x-y);return a[Math.floor(a.length*p)]};
function endless(smart,noise,n){const P=[],S=[];for(let s=1;s<=n;s++){const st=Core.newState(s*7919);let k=0;while(!Core.isStuck(st)&&k<3000){const m=Core.botMove(st,smart,noise);for(let r=0;r<(m.ro||0);r++)st.tray[m.s]=Core.rotated(st.tray[m.s]);Core.place(st,m.s,m.a);k++}P.push(k);S.push(st.score)}
  return `moves p10/50/90 ${q(P,.1)}/${q(P,.5)}/${q(P,.9)}  score ${q(S,.1)}/${q(S,.5)}/${q(S,.9)}`}
function stage(s,noise,tries){let win=0,left=[];for(let t=0;t<tries;t++){const st=Core.newState(1,{stage:s,tries:t});let ev=null;
  while(true){if(Core.isStuck(st))break;const m=Core.botMove(st,true,noise);for(let r=0;r<(m.ro||0);r++)st.tray[m.s]=Core.rotated(st.tray[m.s]);ev=Core.place(st,m.s,m.a);if(ev.win){win++;left.push(st.moves);break}if(ev.out)break}}
  return{rate:win/tries,left:left.length?q(left,.5):0}}
const mode=process.argv[3]||'all';(process.argv[4]||'').split(',').forEach(o=>{if(o==='box')Core.CFG.boxRule=true;if(o==='each')Core.CFG.refillEach=true;if(o==='rot')Core.CFG.rotate=true;if(o.startsWith('smart'))Core.CFG.smart=+o.slice(5)});Core.buildPeers();if(process.argv[4]===undefined){}
if(mode==='all'||mode==='e'){console.log('ENDLESS random  ',endless(false,0,150));console.log('ENDLESS casual  ',endless(true,60,150));console.log('ENDLESS good    ',endless(true,8,150))}
if(mode==='all'||mode==='s'){const rows=[];for(const s of [4,5,6,7,8,9,10,11,12,13,14,15,16,18,19,20,22,25,27,30,33,35,39,40,45,50,60,80]){const d=Core.stageDef(s);const c=stage(s,60,40),g=stage(s,8,40);
  rows.push(`L${String(s).padStart(2)} moves ${String(d.moves).padStart(2)} goals ${d.goals.map(x=>x.ty+(x.ty==='f'?x.f:'')+':'+x.n).join(',').padEnd(18)} crow ${d.crow?'Y':'-'}  casual ${(c.rate*100).toFixed(0).padStart(3)}%  good ${(g.rate*100).toFixed(0).padStart(3)}% (left ${g.left})`)}
  console.log(rows.join('\n'))}
