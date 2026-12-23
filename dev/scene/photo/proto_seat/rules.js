/* 자리 소동 규칙 (화면과 풀이 검사가 같이 쓰는 파일)
   자리: 0..n-1 뒷줄, n..2n-1 앞줄. 한 수 = 바로 옆이나 앞뒤 친구와 자리 바꾸기. 그 뒤 버릇이 한 번씩 이어진다.
   T 탄탄 / C 고양이 / D 둥둥 / L 리리 / K 콕콕이 / Z 쫑쫑 / W 방울이 / S 반짝 / P 펑펑 */
const Rules=(()=>{
 const swap=(s,a,b)=>{s=s.slice();[s[a],s[b]]=[s[b],s[a]];return s;};
 const beside=(n,a,b)=>a>=0&&b>=0&&(a/n|0)===(b/n|0)&&Math.abs(a-b)===1;
 function pairs(n){const r=[];for(let i=0;i<n;i++){r.push([i,i+n]);if(i<n-1){r.push([i,i+1]);r.push([i+n,i+n+1]);}}return r;}
 /* 한 수를 두고, 일어난 일을 순서대로 돌려준다 */
 function run(s,a,b,n){if(a>b)[a,b]=[b,a]; 
  /* 위 줄: 누구를 잡고 밀어도 결과가 같다 */
  const steps=[],used={};const q=[s[a],s[b]];s=swap(s,a,b);steps.push({k:'move',who:q[0],s});
  while(q.length){const c=q.shift(),p=s.indexOf(c),col=p%n,row=p/n|0;
   if(c==='D'&&!used.D){used.D=1;const hit=[];for(const t of[col-1,col+1])if(t>=0&&t<n){hit.push(s[row*n+t]);const x=s[t],y=s[t+n];s=swap(s,t,t+n);q.push(x,y);}if(hit.length)steps.push({k:'thud',who:'D',hit,s});}
   if(c==='T'&&!used.C&&s.includes('C')){const k=s.indexOf('C');if(!beside(n,k,p)){used.C=1;const side=[p-1,p+1].filter(x=>beside(n,x,p)).sort((x,y)=>Math.abs(x%n-k%n)-Math.abs(y%n-k%n)||x-y)[0];q.push('C',s[side]);s=swap(s,k,side);steps.push({k:'run',who:'C',s});}}
   const z=s.indexOf('Z');
   if(z>=0&&c!=='Z'&&!used.Z&&beside(n,s.indexOf(c),z)){used.Z=1;const t=(z+n)%(2*n);q.push('Z',s[t]);s=swap(s,z,t);steps.push({k:'fly',who:'Z',s});}
  }
  return{s,steps};}
 /* 못 웃는 친구와 이유 */
 function trouble(s,n,order){const m={};s.forEach((c,p)=>{
   if(p<n&&s[p+n]==='D')m[c]='big';
   else if(c==='L'&&p<n)m[c]='small';
   else if(c==='C'&&s.includes('T')&&!beside(n,p,s.indexOf('T')))m[c]='food';
   else if(c!=='D'&&c!=='K'&&beside(n,p,s.indexOf('K')))m[c]='prick';});
  if(order&&!orderOk(s,n,order)&&!m[order.who])m[order.who]='order';return m;}
 function orderOk(s,n,o){const p=s.indexOf(o.who);if(o.seat!==undefined)return p===o.seat;if(o.row!==undefined&&(p/n|0)!==o.row)return false;if(o.edge)return p%n===0||p%n===n-1;if(o.near)return beside(n,p,s.indexOf(o.near));return true;}
 const good=(s,n,o)=>!Object.keys(trouble(s,n,o)).length;
 /* 남은 최소 수와 그다음 수 */
 function solve(s,n,o){if(good(s,n,o))return{d:0};const seen=new Set([s.join('')]);let layer=[{s,first:null}],d=0;const ps=pairs(n);while(layer.length){d++;const nx=[];for(const v of layer)for(const[a,b]of ps){const r=run(v.s,a,b,n).s,k=r.join('');if(seen.has(k))continue;seen.add(k);const f=v.first||[a,b];if(good(r,n,o))return{d,first:f};nx.push({s:r,first:f});}layer=nx;}return null;}
 return{swap,beside,pairs,run,trouble,good,solve,orderOk};})();
if(typeof module!=='undefined')module.exports=Rules;
