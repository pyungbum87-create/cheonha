/* 천하등용 v43 — 초반 물량·러시 웨이브 · 타격감
   1) 1~22라운드 일반 라운드: 적 수를 늘리고(최대 1.7배) 한 마리 체력은 낮춤. 총 체력은 4~16라운드에서 1.3배.
      홀수 라운드는 고르게, 짝수 라운드는 세 번 몰려옴(러시). 처치 금은 마리 수만큼 나눠 총량 유지.
   2) 타격감: 피해 숫자 묶어 보여주기(0.25초), 타격 소리(높낮이 섞기·초당 9회 상한), 위험 경고(성 밖 60명↑ 붉은 테두리).
      찌그러짐·밀려남은 index/zh의 drawMob에서 처리. */
(function(){'use strict';
const ZH=document.documentElement.lang.startsWith('zh'),T=(k,z)=>ZH?z:k;
const P={cmax:1.7,cEnd:14,cZero:22,dUp:1.3,dFrom:4,dTo:16,dZero:22,stream:20,rushGap:8,rushSp:.22,numT:.25,numCap:16,hitRate:9,warn:60};
window.V43P=P;
const cm=r=>r<=P.cEnd?P.cmax:r>=P.cZero?1:P.cmax-(P.cmax-1)*(r-P.cEnd)/(P.cZero-P.cEnd);
const dm=r=>r<P.dFrom?1:r<=P.dTo?P.dUp:r>=P.dZero?1:P.dUp-(P.dUp-1)*(r-P.dTo)/(P.dZero-P.dTo);
const KEEP=new Set(['boss']);   // 물량을 늘리지 않는 적 종류
window.V43cm=cm;window.V43dm=dm;

/* 1) 웨이브 재구성 */
EXT.around('startRound',function(o){const A=Array.prototype.slice.call(arguments,1);o.apply(this,A);const g=G;if(!g)return;const r=g.round,c=cm(r);g.cm43=1;
  if(c<=1.001&&dm(r)===1)return;
  const boss=g.spawnQ.filter(q=>KEEP.has(q.type)),base=g.spawnQ.filter(q=>!KEEP.has(q.type));if(!base.length)return;
  if(boss.length){g.cm43=1;return;}           // 보스 라운드는 그대로
  const n=Math.round(base.length*c),hm=dm(r)/c,out=[];
  for(let i=0;i<n;i++){const q=Object.assign({},base[i%base.length]);q.hp*=hm;out.push(q);}
  for(let i=out.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[out[i],out[j]]=[out[j],out[i]];}
  if(r%2===0&&r>=2){const k=Math.ceil(n/3);out.forEach((q,i)=>{q.delay=((i/k)|0)*P.rushGap+(i%k)*P.rushSp;});}
  else{const sp=Math.min(.5,P.stream/n);out.forEach((q,i)=>{q.delay=i*sp;});}
  out.sort((a,b)=>a.delay-b.delay);g.spawnQ=out;g.cm43=n/base.length;
  if(r%2===0&&r>=2&&r<=10&&!g.rushTold){g.rushTold=1;if(!g.banner)g.banner={a:T('적 몰려옴','敌军涌来'),b:T('짝수 라운드는 적이 세 번 한꺼번에 몰려와요','偶数回合敌军分三波涌来'),t:2.6,c:'#ff9a6a'};}});

/* 처치 금 총량 유지 + 피해 숫자 모으기 + 타격 소리 */
let hitN=0,hitW=0;
function hitSound(big){if(typeof AU==='undefined'||!AU.c||!AU.on)return;const now=AU.c.currentTime;if(now-hitW>1){hitW=now;hitN=0;}if(hitN>=P.hitRate)return;hitN++;
  try{const p=.9+Math.random()*.2;noise(.045,big?.11:.07,2200*p);tone((big?150:210)*p,.06,'triangle',big?.09:.05,.6);}catch(_){}}
const fmt=v=>v>=1e6?(v/1e6).toFixed(1)+'M':v>=1e4?Math.round(v/1e3)+'k':v>=1e3?(v/1e3).toFixed(1)+'k':String(Math.max(1,Math.round(v)));
function flushNum(e){const g=G;if(!(e.dA>0))return;if(SAVE.opt.fx>0&&g.txt.length<P.numCap)g.txt.push({x:e.x+(Math.random()*8-4),y:e.y-14,s:fmt(e.dA),t:0,c:'#ffe9c0',sm:1});e.dA=0;e.dT=0;}
EXT.around('dmgEnemy',function(o,e,v,crit){const A=Array.prototype.slice.call(arguments,1);const g=G;if(!g||!e||e.hp<=0)return o.apply(this,A);
  const h0=e.hp,gold0=g.gold,ge0=g.goldEarned,big=!!crit||v>e.max*.25,txt0=g.txt.length;
  const r=o.apply(this,A);const dealt=Math.max(0,h0-Math.max(0,e.hp));
  if(dealt>0&&g.txt.length===txt0&&!big){e.dA=(e.dA||0)+dealt;}
  if(dealt>=e.max*.03||big)hitSound(big);
  if(e.hp<=0){flushNum(e);
    const c=g.cm43||1;if(c>1&&!e.boss){const gain=g.gold-gold0;if(gain>0){g.gAcc=(g.gAcc||0)+gain*(1-1/c);const cut=Math.floor(g.gAcc);if(cut>0){g.gAcc-=cut;g.gold-=cut;g.goldEarned=Math.max(0,(g.goldEarned||0)-cut);}}}}
  return r;});

EXT.around('update',function(o,dt){const A=Array.prototype.slice.call(arguments,1);const r=o.apply(this,A);const g=G;if(!g||G!==g||g.over)return r;
  for(const e of g.enemies)if(e.dA>0){e.dT=(e.dT||0)+dt;if(e.dT>=P.numT)flushNum(e);}
  return r;});

/* 위험 경고: 성 밖 적이 많으면 붉은 테두리 */
EXT.around('render',function(o){const A=Array.prototype.slice.call(arguments,1);const r=o.apply(this,A);const g=G;if(!g||g.over)return r;const n=g.enemies.length;
  if(n>=P.warn){const a=Math.min(.45,(n-P.warn)/40+.12)*(.7+.3*Math.sin(g.t*6));ctx.save();
    const gr=ctx.createRadialGradient(W/2,290,120,W/2,290,330);gr.addColorStop(0,'rgba(200,20,10,0)');gr.addColorStop(1,'rgba(200,20,10,'+a.toFixed(3)+')');
    ctx.fillStyle=gr;ctx.fillRect(0,40,W,526);ctx.restore();}
  return r;});
})();
