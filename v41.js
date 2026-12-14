/* 천하등용 v41 — 보스 공략 패턴 · 병법 연계 · 광고 카드 강화
   1) 적장 고유 기술 5종(돌진·요술 회복·방패병 소환·장수 묶기·철벽) + 1초 전 예고 + 위쪽 적장 체력줄
      크기는 그대로(맞는 범위·밸런스 유지), 존재감은 기술·예고·체력줄로.
   2) 전술 카드 연계 4쌍: 두 장을 모두 고르면 추가 효과
   3) 병법 카드를 고른 뒤 '광고 보고 한 등급 올리기'(선택, 한 판 2회, 다시 뽑기를 쓴 제안에서는 안 나옴) */
(function(){'use strict';
if(!window.__v32)return;
const ZH=document.documentElement.lang.startsWith('zh'),T=(k,z)=>ZH?z:k;
const FB=ZH?'"Songti SC","STSong","Noto Serif SC"':'"Song Myung"',FS=ZH?'"PingFang SC","Hiragino Sans GB","Noto Sans SC"':'"Gowun Dodum"';
const B41={every:{charge:7,heal:6.5,summon:9,bind:9,guard:10},warn:1.0};

/* ---------------- 1. 적장 기술 ---------------- */
const SK={
  charge:{n:T('돌진','突进'),c:'#ff9a4a'},
  heal:{n:T('요술 회복','妖术回复'),c:'#7ee07a'},
  summon:{n:T('방패병 소환','召唤盾兵'),c:'#8ab4ff'},
  bind:{n:T('장수 묶기','束缚武将'),c:'#c48aff'},
  guard:{n:T('철벽','铁壁'),c:'#e8d8a0'}};
const BYNAME={'장보':'heal','장량':'heal','장각':'heal','张宝':'heal','张梁':'heal','张角':'heal',
  '화웅':'charge','华雄':'charge','여포':'bind','吕布':'bind','안량':'charge','颜良':'charge','문추':'charge','文丑':'charge',
  '장합':'guard','张郃':'guard','원소':'summon','袁绍':'summon','이각':'summon','李傕':'summon','곽사':'guard','郭汜':'guard',
  '사마의':'summon','司马懿':'summon','조인':'guard','曹仁':'guard','육손':'bind','陆逊':'bind','주유':'bind','周瑜':'bind'};
const ROT=['charge','heal','summon','bind','guard'];
function skillOf(e){if(BYNAME[e.name])return BYNAME[e.name];const r=G?G.round:5;return ROT[((Math.round(r/5)-1)%5+5)%5];}

EXT.around('spawnEnemy',function(o,q){const A=Array.prototype.slice.call(arguments,1);const n0=G?G.enemies.length:0;const r=o.apply(this,A);
  if(G&&G.enemies.length>n0){const e=G.enemies[G.enemies.length-1];if(e&&e.boss){e.sk=skillOf(e);e.skT=B41.every[e.sk]*.6;e.warnT=0;G.boss41=e;}}return r;});

function doSkill(e){const g=G,s=e.sk;g.fx.push({k:'flash',t:0,d:.25,c:SK[s].c});
  if(s==='charge'){e.chargeT=1.4;}
  else if(s==='heal'){for(const x of g.enemies)if(x.hp>0&&Math.hypot(x.x-e.x,x.y-e.y)<95){MOB.heal(x,x.max*(x===e?.035:.12));}
    g.fx.push({k:'ring',x:e.x,y:e.y,t:0,d:.6,r:95,c:SK[s].c});}
  else if(s==='summon'){const base=g.enemies.find(x=>!x.boss&&x.hp>0)||e;
    for(let i=0;i<3;i++){const n0=g.enemies.length;spawnEnemy({delay:0,hp:Math.max(base.max*.9,e.max*.04),spd:30,type:'foot',arc:e.arc,spr:base.spr,v32:'shield'});
      const s2=g.enemies[g.enemies.length-1];if(g.enemies.length>n0&&s2){s2.d=Math.max(0,e.d-8-i*10);s2.kind='shield';}}}
  else if(s==='bind'){const us=[];g.slots.forEach((u,i)=>{if(u){const [x,y]=slotXY(i);us.push([Math.hypot(x-e.x,y-e.y),u,x,y]);}});us.sort((a,b)=>a[0]-b[0]);
    us.slice(0,2).forEach(([d,u,x,y])=>{u.cd=Math.max(u.cd,2.2);u.scd=Math.max(u.scd,2.2);u.bindT=2.2;g.fx.push({k:'beam',x:e.x,y:e.y,x2:x,y2:y,t:0,d:.5,c:SK[s].c});});}
  else if(s==='guard'){e.guardT=3;}
  try{sfx(s==='heal'?'magic':'boss');}catch(_){}}

EXT.around('update',function(o,dt){const A=Array.prototype.slice.call(arguments,1);const g=G;o.apply(this,A);if(!g||G!==g||g.over||g.hold)return;
  for(const e of g.enemies){if(!e.boss||e.hp<=0)continue;
    if(e.chargeT>0){e.chargeT-=dt;e.d+=e.spd*1.6*dt;}
    if(e.guardT>0)e.guardT-=dt;
    e.skT-=dt;if(e.skT<=B41.warn&&!e.warnT)e.warnT=B41.warn;
    if(e.warnT>0){e.warnT-=dt;if(e.warnT<=0){e.warnT=0;e.skT=B41.every[e.sk];doSkill(e);}}}
  for(const u of g.slots)if(u&&u.bindT>0)u.bindT-=dt;
  if(g.boss41&&g.boss41.hp<=0)g.boss41=null;
  combosTick(g,dt);});

EXT.around('dmgEnemy',function(o,e,v){const A=Array.prototype.slice.call(arguments,1);if(e&&e.guardT>0)A[1]=v*.4;return o.apply(this,A);});

/* 예고·묶임 표시 */
EXT.around('render',function(o){const A=Array.prototype.slice.call(arguments,1);o.apply(this,A);const g=G;if(!g)return;const c=ctx;c.save();
  for(const e of g.enemies){if(!e.boss||e.hp<=0)continue;const s=SK[e.sk];if(!s)continue;
    if(e.warnT>0){const a=.6+.4*Math.sin(g.t*20);c.globalAlpha=a;txt('⚠ '+s.n,e.x,e.y-34,12,s.c,'center',FS,3);
      c.strokeStyle=s.c;c.lineWidth=2;c.beginPath();c.arc(e.x,e.y-6,22+6*(1-e.warnT),0,TAU);c.stroke();c.globalAlpha=1;}
    if(e.guardT>0){c.globalAlpha=.55;c.strokeStyle='#f6e6a8';c.lineWidth=3;c.beginPath();c.arc(e.x,e.y-6,20,0,TAU);c.stroke();c.globalAlpha=1;}
    // 발밑 붉은 문양(크기는 그대로)
    c.globalAlpha=.35+.15*Math.sin(g.t*4);c.strokeStyle='#ff5a3a';c.lineWidth=1.5;c.beginPath();c.ellipse(e.x,e.y+8,16,6,0,0,TAU);c.stroke();c.globalAlpha=1;}
  g.slots.forEach((u,i)=>{if(u&&u.bindT>0){const [x,y]=slotXY(i);c.globalAlpha=.8;c.strokeStyle='#c48aff';c.lineWidth=2;c.setLineDash([3,3]);c.beginPath();c.arc(x,y-4,17,0,TAU);c.stroke();c.setLineDash([]);c.globalAlpha=1;}});
  c.restore();});

/* 위쪽 적장 체력줄 (상단바 1줄과 적 수 게이지 사이) */
EXT.around('drawHUD',function(o){const A=Array.prototype.slice.call(arguments,1);o.apply(this,A);const g=G,e=g&&g.boss41;if(!e||e.hp<=0)return;
  const x=8,y=23,w=250,h=11,p=Math.max(0,e.hp/e.max),s=SK[e.sk]||{};
  ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(x,y,w,h);ctx.fillStyle=e.guardT>0?'#e8d8a0':'#d8392a';ctx.fillRect(x,y,w*p,h);
  ctx.strokeStyle='#d6a94a';ctx.lineWidth=.8;ctx.strokeRect(x,y,w,h);
  const lab=(e.name||T('적장','敌将'))+' · '+(s.n||'')+(e.warnT>0?' ⚠':'')+' · '+Math.max(0,Math.ceil(e.timer))+T('초','秒');
  txt(lab,x+w/2,y+9,9,e.warnT>0?(s.c||'#fff'):'#fff3d0','center',FS,2.4);});

/* ---------------- 2. 전술 연계 ---------------- */
const COMBO=[
  {a:'r_fire',b:'r_link',n:T('연환화공','连环火攻'),d:T('불이 붙은 적이 옆 적에게 불을 옮겨요','燃烧的敌人会把火传给身边敌人')},
  {a:'r_empty',b:'r_duel',n:T('단기필마','单骑匹马'),d:T('가장 강한 장수 사거리 +30%','最强武将射程 +30%')},
  {a:'r_baesu',b:'r_chado',n:T('파부침주','破釜沉舟'),d:T('성 밖 적 40명 이상이면 합성 피해 ×1.6','城外敌人≥40时合成伤害 ×1.6')},
  {a:'r_three',b:'r_rumor',n:T('이간책','离间策'),d:T('새로 오는 적 이동 −10%','新来敌军移速 −10%')}];
const R=g=>(g&&g.cd&&g.cd.rule)||{};
function combosTick(g,dt){const r=R(g);g.combo=g.combo||{};
  for(const c of COMBO){if(r[c.a]&&r[c.b]&&!g.combo[c.a+c.b]){g.combo[c.a+c.b]=1;g.banner={a:T('병법 연계','兵法连携'),b:c.n+' · '+c.d,t:3,c:'#c48aff'};
      if(c.a==='r_three')g.cd.slow*=.9;g.buffDirty=true;try{sfx('legend');}catch(_){}
      try{window.CH_TRACK&&CH_TRACK('combo',{id:c.a+'+'+c.b,round:g.round});}catch(_){}}}
  if(g.combo.r_firer_link){g.spreadT=(g.spreadT||0)-dt;if(g.spreadT<=0){g.spreadT=.5;const burn=g.enemies.filter(e=>e.fireT>0&&e.hp>0);
    for(const b of burn)for(const e of g.enemies)if(e!==b&&!(e.fireT>0)&&e.hp>0&&Math.abs(e.x-b.x)<34&&Math.abs(e.y-b.y)<34){e.fireT=1.2;e.fireD=b.fireD*.7;e.burnT=Math.max(e.burnT||0,1.2);}}}
  g.chadoMul=g.combo.r_baesur_chado&&g.enemies.length>=40?1.6:1;}
EXT.around('buffs',function(o){const A=Array.prototype.slice.call(arguments,1);o.apply(this,A);const g=G;if(g&&g.combo&&g.combo.r_emptyr_duel&&g.duelU)g.duelU.range*=1.3;});
// 전술 카드 설명에 연계 상대 표시
{const RN={};for(const c of __v32.CARDS)if(c.rule)RN[c.id]=c.n;
 for(const c of __v32.CARDS){if(!c.rule)continue;const m=COMBO.find(x=>x.a===c.id||x.b===c.id);if(!m)continue;const other=RN[m.a===c.id?m.b:m.a];const od=c.d;
   c.d=(v,g)=>od(v,g)+T(` · 연계: ${other}`,` · 连携：${other}`);}}

/* ---------------- 3. 광고로 카드 한 등급 올리기 ---------------- */
const MUL=['atk','spd','skill','range','boss'];
function upDelta(k){const v0=k.v,v1=k.c.v[k.gr+1],id=k.c.id;if(v1==null)return 0;
  if(MUL.includes(id))return (1+v1)/(1+v0)-1;if(id==='slow')return 1-(1-v1)/(1-v0);return v1-v0;}
window.__v41={SK,COMBO,upDelta,B41};
window.V41OfferUpgrade=function(g,k){if(!k||k.c.rule||k.gr>=2||upDelta(k)<=0||(g.adUp|0)>=2||__v32.S.auto)return;
  const GN=[T('보통','普通'),T('희귀','稀有'),T('전설','传说')];const nv=k.c.v[k.gr+1];
  g.hold=true;const o=__v32.ov(`<h3>${T('병법 강화','兵法强化')}</h3>
   <p><b>${k.c.n}</b> ${GN[k.gr]} → <b style="color:#f2c14e">${GN[k.gr+1]}</b></p><p style="font-size:13px">${k.c.d(nv,g)}</p><div class="v32foot"></div>`);const f=o.querySelector('.v32foot');const close=()=>{o.remove();if(G===g)g.hold=false;};
  const mk=(t,cls,fn)=>{const b=document.createElement('button');b.className='btn '+cls;b.textContent=t;b.onclick=fn;f.append(b);return b;};
  mk(T('광고 보고 한 등급 올리기','看广告升一级'),'red',async b=>{b.disabled=true;let ok=false;try{ok=await (window.CH_AD?CH_AD.rewarded('cardup',{group:'cardup',cap:6}):Promise.resolve(false));}catch(_){}
    if(ok&&G===g){k.c.f(g,upDelta(k));g.adUp=(g.adUp|0)+1;g.cd.list.push(k.c.id+'^');g.buffDirty=true;g.banner={a:T('병법 강화','兵法强化'),b:k.c.n+' · '+GN[k.gr+1],t:2,c:'#f2c14e'};}close();});
  mk(T('그냥 진행','直接继续'),'',close);};
})();
