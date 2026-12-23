/* 자리 소동 규칙 (화면과 풀이 검사가 같이 쓰는 파일)
   자리: 0..n-1 뒷줄, n..2n-1 앞줄. 한 수 = 바로 옆이나 앞뒤 친구와 자리 바꾸기. 그 뒤 버릇이 한 번씩 이어진다.
   T 탄탄 / C 고양이 / D 둥둥 / L 리리 / K 콕콕이 / Z 쫑쫑 / W 방울이 / S 반짝 / P 펑펑
   소문자 = 잠든 친구. 손으로 못 밀고, 소동에 휘말려 자리가 바뀌면 깬다. */
const Rules=(()=>{
 const swap=(s,a,b)=>{s=s.slice();[s[a],s[b]]=[s[b],s[a]];return s;};
 const beside=(n,a,b)=>a>=0&&b>=0&&(a/n|0)===(b/n|0)&&Math.abs(a-b)===1;
 const asleep=c=>c>'Z';
 function pairs(n){const r=[];for(let i=0;i<n;i++){r.push([i,i+n]);if(i<n-1){r.push([i,i+1]);r.push([i+n,i+n+1]);}}return r;}
 /* 손으로 바꿀 수 있는 자리들 (잠든 친구는 빠진다) */
 const legal=(s,n)=>pairs(n).filter(([a,b])=>!asleep(s[a])&&!asleep(s[b]));
 /* 한 수를 두고, 일어난 일을 순서대로 돌려준다 */
 function run(s,a,b,n){if(a>b)[a,b]=[b,a];
  /* 위 줄: 누구를 잡고 밀어도 결과가 같다 */
  const steps=[],used={},q=[s[a],s[b]];s=swap(s,a,b);steps.push({k:'move',s});
  /* 소동으로 두 자리를 바꾼다. 자던 친구는 깬다 */
  const jolt=(x,y,st)=>{s=swap(s,x,y);for(const p of[x,y])if(asleep(s[p])){s[p]=s[p].toUpperCase();(st.woke=st.woke||[]).push(s[p]);}q.push(s[x],s[y]);};
  while(q.length){const c=q.shift(),p=s.indexOf(c),col=p%n;
   if(c==='D'&&!used.D){used.D=1;const st={k:'thud',who:'D'};for(const t of[col-1,col+1])if(t>=0&&t<n)jolt(t,t+n,st);st.s=s;steps.push(st);}
   if(c==='T'&&!used.C&&s.includes('C')){const k=s.indexOf('C');if(!beside(n,k,p)){used.C=1;const st={k:'run',who:'C'},side=[p-1,p+1].filter(x=>beside(n,x,p)).sort((x,y)=>Math.abs(x%n-k%n)-Math.abs(y%n-k%n)||x-y)[0];jolt(k,side,st);st.s=s;steps.push(st);}}
   const z=s.indexOf('Z');
   if(z>=0&&c!=='Z'&&!used.Z&&beside(n,s.indexOf(c),z)){used.Z=1;const st={k:'fly',who:'Z'};jolt(z,(z+n)%(2*n),st);st.s=s;steps.push(st);}
  }
  return{s,steps};}
 const at=(s,c)=>{const p=s.indexOf(c);return p<0?s.indexOf(c.toLowerCase()):p;};
 /* 못 웃는 친구와 이유 */
 function trouble(s,n,order){const m={},t=at(s,'T'),k=at(s,'K');s.forEach((c,p)=>{const id=c.toUpperCase();
   if(asleep(c))m[id]='sleep';
   else if(p<n&&(s[p+n]==='D'||s[p+n]==='d'))m[id]='big';
   else if(c==='L'&&p<n)m[id]='small';
   else if(c==='C'&&t>=0&&!beside(n,p,t))m[id]='food';
   else if(c!=='D'&&c!=='K'&&beside(n,p,k))m[id]='prick';});
  if(order&&!orderOk(s,n,order)&&!m[order.who])m[order.who]='order';return m;}
 function orderOk(s,n,o){const p=at(s,o.who);if(o.seat!==undefined)return p===o.seat;if(o.row!==undefined&&(p/n|0)!==o.row)return false;if(o.edge)return p%n===0||p%n===n-1;if(o.near)return beside(n,p,at(s,o.near));return true;}
 const good=(s,n,o)=>!Object.keys(trouble(s,n,o)).length;
 /* 남은 최소 수와 그다음 수 */
 function solve(s,n,o,max=12){if(good(s,n,o))return{d:0};const seen=new Set([s.join('')]);let layer=[{s,first:null}],d=0;while(layer.length&&d<max){d++;const nx=[];for(const v of layer)for(const[a,b]of legal(v.s,n)){const r=run(v.s,a,b,n).s,k=r.join('');if(seen.has(k))continue;seen.add(k);const f=v.first||[a,b];if(good(r,n,o))return{d,first:f};nx.push({s:r,first:f});}layer=nx;}return null;}
 return{swap,beside,pairs,legal,asleep,run,trouble,good,solve,orderOk};})();
if(typeof module!=='undefined')module.exports=Rules;
