/* 판 고르기: 시작 배치를 모두(8명은 일부러 뽑아서) 풀어 보고 최소 수와 난이도를 센다. node pick.js */
const R=require('./rules.js');
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const perm=a=>a.length<2?[a]:a.flatMap((x,i)=>perm([...a.slice(0,i),...a.slice(i+1)]).map(r=>[x,...r]));
const O1={who:'T',seat:4},O2={who:'T',row:1};
const SETS=[['6명 지금 규칙',3,'TCDLKZ',null],['6명+주문',3,'TCDLKZ',O1],['6명+잠든 탄탄',3,'tCDLKZ',null],['6명+잠든 탄탄(쉬움)',3,'tCDLWZ',null],['6명+잠든 탄탄+주문',3,'tCDLKZ',O1],['8명',4,'TCDLKZWS',null],['8명+주문',4,'TCDLKZWS',{who:'T',row:1}],['8명+잠든 탄탄',4,'tCDLKZWS',null],['8명+잠든 탄탄+주문',4,'tCDLKZWS',{who:'Z',edge:1}]];
for(const[id,n,cast,o]of SETS){const all=n===3?perm([...cast]):Array.from({length:120},()=>shuf([...cast]));const h={},by={};let none=0,ms=0;
 for(const s of all){const t0=performance.now(),v=R.solve(s,n,o);ms=Math.max(ms,performance.now()-t0);if(!v){none++;continue;}h[v.d]=(h[v.d]||0)+1;(by[v.d]=by[v.d]||[]).push(s);}
 console.log('\n#',id,JSON.stringify(h),'못풂',none,'가장 느린 풀이',ms|0,'ms');
 for(const d of Object.keys(h).filter(d=>d>=3).slice(-3)){const c=by[d].slice(0,150).map(s=>{let w=0;for(let t=0;t<200;t++){let x=s;for(let i=0;i<+d+3;i++){const L=R.legal(x,n),[a,b]=L[Math.random()*L.length|0];x=R.run(x,a,b,n).s;if(R.good(x,n,o)){w++;break;}}}return[s.join(''),w/2];}).sort((a,b)=>a[1]-b[1]);console.log(d+'수',c.slice(0,6).map(x=>x[0]+' '+x[1]+'%').join(' | '));}
}
