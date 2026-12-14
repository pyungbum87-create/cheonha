const fs=require('fs');const Core=eval(fs.readFileSync(process.argv[2],'utf8')+';Core');
for(const smart of [0,1]){let P=[],S=[],L=[];for(let s=1;s<=400;s++){const st=Core.newState(s*7919);let n=0;while(!Core.isStuck(st)&&n<5000){const m=Core.botMove(st,smart);Core.place(st,m.s,m.i);n++}P.push(n);S.push(st.score);L.push(st.lines)}
const q=a=>{a=[...a].sort((x,y)=>x-y);return[a[40],a[200],a[360]].join('/')};console.log(smart?'smart':'random','placed p10/50/90',q(P),'score',q(S),'lines',q(L))}
