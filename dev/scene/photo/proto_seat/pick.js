/* 판 고르기: 모든 시작 배치를 풀어 보고, 최소 수와 함정이 알맞은 것을 뽑는다. node pick.js */
const R=require('./rules.js');
const perm=a=>a.length<2?[a]:a.flatMap((x,i)=>perm([...a.slice(0,i),...a.slice(i+1)]).map(r=>[x,...r]));
const SETS=[['1',2,'DLTW',null],['2',3,'TCLWSP',null],['3',3,'TCDLWS',null],['4',3,'TCDLZW',{who:'T',row:1}],['5',3,'KDTCLW',{who:'T',seat:4}],['5b',3,'KDTCLW',null],['6',3,'TCDLKZ',{who:'Z',edge:1}],['6b',3,'TCDLKZ',{who:'T',seat:4}]];
for(const[id,n,cast,o]of SETS){const all=perm([...cast]),ps=R.pairs(n),key=s=>s.join('');
 const goals=all.filter(s=>R.good(s,n,o));const pred={};for(const s of all)for(const[a,b]of ps){const t=key(R.run(s,a,b,n).s);(pred[t]=pred[t]||[]).push(key(s));}
 const D={};let l=goals.map(key);l.forEach(k=>D[k]=0);while(l.length){const nx=[];for(const k of l)for(const p of pred[k]||[])if(!(p in D)){D[p]=D[k]+1;nx.push(p);}l=nx;}
 const h={};Object.values(D).forEach(d=>h[d]=(h[d]||0)+1);
 const info=s=>{const d=D[key(s)];let best=0,back=0,ch=0;for(const[a,b]of ps){const r=R.run(s,a,b,n),e=D[key(r.s)];if(e===d-1)best++;if(e===undefined||e>=d)back++;ch+=r.steps.length-1;}
  let win=0;for(let t=0;t<300;t++){let x=s;for(let i=0;i<d+3;i++){const[a,b]=ps[Math.random()*ps.length|0];x=R.run(x,a,b,n).s;if(R.good(x,n,o)){win++;break;}}}
  return{s:key(s),d,best,back,ch:+(ch/ps.length).toFixed(1),bad:Object.keys(R.trouble(s,n,o)).length,rand:Math.round(win/3)};};
 const mx=Math.max(...Object.keys(h));const want=id==='1'?[1,2]:[2,3,4,5,6];
 console.log('\n#',id,cast,JSON.stringify(o),'성공',goals.length,'분포',JSON.stringify(h),'못풂',all.length-Object.keys(D).length);
 for(const d of want){const c=all.filter(s=>D[key(s)]===d).map(info).sort((x,y)=>x.rand-y.rand||x.best-y.best).slice(0,5);c.forEach(x=>console.log(JSON.stringify(x)));}
}
