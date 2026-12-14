/* 천하등용 v42 — 시나리오 고유 방식 · 히든 신화 힌트
   1) 황건적의 난: 민심 게이지. 적을 쓰러뜨리거나 [구휼](금으로 백성 돕기)로 채우고, 가득 차면 의병 봉기(전장의 일반 적 전멸)
   2) 적벽대전: [화선] 버튼(모든 적에 불), 20초마다 동남풍(3초 전 예고, 6초 동안 불 피해 ×3·불이 옮겨붙음)
   3) 도감: 아직 못 만든 히든 신화의 재료 힌트 */
(function(){'use strict';
const ZH=document.documentElement.lang.startsWith('zh'),T=(k,z)=>ZH?z:k;
const FS=ZH?'"PingFang SC","Hiragino Sans GB","Noto Sans SC"':'"Gowun Dodum"';
const P={msKill:.5,msBoss:6,aidBase:30,aidRound:2,aidGain:15,aidCd:6,
  fireCd:30,fireFirst:10,fireT:4,fireDps:.05,fireBoss:.012,windEvery:20,windWarn:3,windDur:6,windMul:3};
window.V42P=P;
const mode=g=>g&&g.scn?(g.scn.id==='hwanggeon'?'hg':g.scn.id==='jeokbyeok'?'jb':null):null;

/* 별 조건·규칙 문구 교체 */
try{for(const s of SCN){
  if(s.id==='hwanggeon')s.s3={d:T('의병 봉기 2번 이상','义兵起义 2次以上'),ok:g=>(g.uprise|0)>=2};
  if(s.id==='jeokbyeok')s.s3={d:T('동남풍이 불 때 화선 5번 이상','东南风时火船 5次以上'),ok:g=>(g.windFire|0)>=5};}
  if(window.V30RULE){
    if(V30RULE.hwanggeon)V30RULE.hwanggeon[ZH?1:0]+=T(' · 민심이 차면 의병 봉기',' · 民心满则义兵起义');
    if(V30RULE.jeokbyeok)V30RULE.jeokbyeok[ZH?1:0]+=T(' · 동남풍에 맞춰 화선',' · 趁东南风放火船');}
}catch(_){}

const aidCost=g=>P.aidBase+P.aidRound*(g.round|0);
function init(g){if(g.v42)return;g.v42={ms:0,cd:0,fcd:P.fireFirst,wt:P.windEvery-P.windWarn,wind:0,warned:0,told:0,spread:0};g.uprise=0;g.windFire=0;}

function uprise(g){const s=g.v42;s.ms=0;g.uprise=(g.uprise|0)+1;s.lock=1;
  try{for(const e of g.enemies.slice()){if(e.hp<=0)continue;if(e.boss)dmgEnemy(e,e.max*.15);else dmgEnemy(e,e.hp+1);}}finally{s.lock=0;}
  g.fx.push({k:'flash',t:0,d:.45,c:'#f2c14e'});
  g.banner={a:T('의병 봉기!','义兵起义!'),b:T('백성이 일어나 황건적을 몰아냈어요','百姓揭竿而起，赶走了黄巾军'),t:2.6,c:'#f2c14e'};
  try{sfx('gong');}catch(_){}}

function doAid(g){const s=g.v42,c=aidCost(g);if(s.cd>0||g.gold<c)return;g.gold-=c;s.cd=P.aidCd;s.ms=Math.min(100,s.ms+P.aidGain);
  g.txt.push({x:W/2,y:520,s:T('민심 +','民心 +')+P.aidGain,t:0,c:'#f2c14e'});try{sfx('recruit');}catch(_){}
  if(s.ms>=100)uprise(g);}

function doFire(g){const s=g.v42;if(s.fcd>0)return;s.fcd=P.fireCd;const w=s.wind>0;if(w)g.windFire=(g.windFire|0)+1;
  for(const e of g.enemies){if(e.hp<=0)continue;e.f42T=P.fireT;e.f42D=e.max*(e.boss?P.fireBoss:P.fireDps);e.burnT=Math.max(e.burnT||0,P.fireT);}
  g.fx.push({k:'flash',t:0,d:.35,c:'#ff7a2a'});
  g.banner={a:T('화선','火船'),b:w?T('동남풍을 타고 불길이 번져요!','借东南风，火势蔓延!'):T('불붙은 배를 띄웠어요 · 동남풍 때 쓰면 더 강해요','放出火船 · 东南风时更强'),t:2,c:'#ff9a4a'};
  try{sfx('gong');}catch(_){}}

window.V42Auto=function(g){const m=mode(g);if(!m||!g.v42)return;
  if(m==='hg'&&g.gold>=aidCost(g)+60)doAid(g);
  if(m==='jb'&&g.v42.wind>0)doFire(g);};

EXT.around('update',function(o,dt){const A=Array.prototype.slice.call(arguments,1);const r=o.apply(this,A);const g=G;
  if(!g||G!==g||g.over||g.hold)return r;const m=mode(g);if(!m)return r;init(g);const s=g.v42;
  if((window.__v32&&__v32.S&&__v32.S.auto))V42Auto(g);
  if(!s.told&&g.t>2.5){s.told=1;g.banner=m==='hg'?{a:T('민심','民心'),b:T('적을 쓰러뜨리거나 [구휼]로 민심을 채우면 의병 봉기','击败敌人或[救济]积累民心，满后义兵起义'),t:4,c:'#f2c14e'}
    :{a:T('적벽','赤壁'),b:T('동남풍이 불 때 [화선]을 띄우면 불길이 번져요','东南风起时放[火船]，火势蔓延'),t:4,c:'#ff9a4a'};}
  if(m==='hg'){s.cd=Math.max(0,s.cd-dt);
    const k=g.kills|0;if(s.k0==null)s.k0=k;if(k>s.k0&&!s.lock){s.ms=Math.min(100,s.ms+(k-s.k0)*P.msKill);}s.k0=k;
    if(s.ms>=100)uprise(g);}
  else{s.fcd=Math.max(0,s.fcd-dt);
    if(s.wind>0){s.wind-=dt;if(s.wind<=0){s.wt=P.windEvery-P.windWarn;s.warned=0;}}
    else{s.wt-=dt;if(s.wt<=0&&!s.warned){s.warned=1;s.warnT=P.windWarn;g.banner={a:T('동남풍','东南风'),b:T('곧 바람이 불어요 · 화선을 준비하세요','风将起 · 准备火船'),t:P.windWarn,c:'#8ad0ff'};}
      if(s.warned){s.warnT-=dt;if(s.warnT<=0){s.wind=P.windDur;s.warned=0;}}}
    const mul=s.wind>0?P.windMul:1;
    for(const e of g.enemies)if(e.f42T>0&&e.hp>0){e.f42T-=dt;e.burnT=Math.max(e.burnT||0,.1);dmgEnemy(e,e.f42D*mul*dt);}
    if(s.wind>0){s.spread-=dt;if(s.spread<=0){s.spread=.5;const b=g.enemies.filter(e=>e.f42T>0&&e.hp>0);
      for(const a of b)for(const e of g.enemies)if(e!==a&&!(e.f42T>0)&&e.hp>0&&Math.abs(e.x-a.x)<36&&Math.abs(e.y-a.y)<36){e.f42T=P.fireT*.6;e.f42D=e.max*(e.boss?P.fireBoss:P.fireDps);e.burnT=Math.max(e.burnT||0,1);}}}}
  return r;});

/* 바람 그리기 */
EXT.around('render',function(o){const A=Array.prototype.slice.call(arguments,1);const r=o.apply(this,A);const g=G;if(!g||mode(g)!=='jb'||!g.v42)return r;const s=g.v42;
  if(s.wind>0||s.warned){ctx.save();ctx.globalAlpha=s.wind>0?.55:.25;ctx.strokeStyle='#cfefff';ctx.lineWidth=1.4;
    for(let i=0;i<14;i++){const y=60+((i*37+g.t*25)%480),x=((i*83+g.t*(s.wind>0?260:90))%420)-40;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+18,y-6,x+40,y-3);ctx.stroke();}
    ctx.restore();}
  return r;});

/* 아래 버튼 (v33 세력 강화 줄 오른쪽) */
window.V42W=function(){const g=G;return mode(g)&&g.sel<0?118:0;};
window.V42Draw=function(x,y,w,h){const g=G,m=mode(g);if(!m)return;init(g);const s=g.v42;
  if(m==='hg'){const c=aidCost(g);button('v42a',x,y,w,h,T('구휼 ','救济 ')+c+T('금','金'),T('민심 ','民心 ')+Math.floor(s.ms)+'%'+(s.cd>0?' · '+Math.ceil(s.cd)+T('초','秒'):''),{dis:s.cd>0||g.gold<c,hot:s.cd<=0&&g.gold>=c,col:'#f2c14e'});
    ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(x+8,y+h-7,w-16,4);ctx.fillStyle='#f2c14e';ctx.fillRect(x+8,y+h-7,(w-16)*s.ms/100,4);}
  else{const rd=s.fcd<=0,sub=s.wind>0?T('동남풍! ','东南风! ')+Math.ceil(s.wind)+T('초','秒'):rd?T('준비됨','就绪'):Math.ceil(s.fcd)+T('초','秒');
    button('v42a',x,y,w,h,T('화선','火船'),sub,{dis:!rd,hot:rd&&s.wind>0,col:s.wind>0?'#ff7a2a':'#ff9a4a'});}};
EXT.around('onButton',function(o,id){const A=Array.prototype.slice.call(arguments,1);if(id==='v42a'){const g=G,m=mode(g);if(m==='hg')doAid(g);else if(m==='jb')doFire(g);return;}return o.apply(this,A);});

/* 3) 도감 히든 신화 힌트 */
window.V42Hint=function(R){try{const seen=(SAVE&&SAVE.seen)||[],ins=R.in||[];if(ins.length<3)return '';
  const FN=ZH?['魏','蜀','吴','群雄']:['위','촉','오','군웅'],nm=id=>UID[id]?UID[id].n:'?',fn=id=>UID[id]&&FN[UID[id].f]!=null?FN[UID[id].f]+T(' 장수 ?','武将 ?'):'?';
  const b=[nm(ins[0]),seen.includes(ins[1])?nm(ins[1]):fn(ins[1]),fn(ins[2])];
  return T('힌트: ','提示: ')+b.join(' + ');}catch(_){return '';}};
})();
