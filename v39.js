/* 천하등용 v39 — 출시 전 설계 보완
   1) 규칙 카드 8종: 수치만 오르는 카드가 아니라 배치·합성·운영 방식이 바뀌는 병법 (대가가 있는 카드 포함)
   2) 불운 보정: 등용이 계속 병졸만 나오면 무장 1회 보장, 명성 2 이상에서 명장이 오래 안 나오면 1회 보장
   3) 통계: 처음 실행, 튜토리얼 단계, 규칙 카드 선택 기록 추가 */
(function(){'use strict';
if(!window.__v32)return;
const ZH=!!window.V30ZH,T=(k,z)=>ZH?z:k;
const R=g=>(g&&g.cd&&g.cd.rule)||{};
const track=(ev,p)=>{try{window.CH_TRACK&&CH_TRACK(ev,p);}catch(e){}};
const n0=()=>{let n=0;for(const u of G.slots)if(u)n++;return n;};

/* ---------------- 1. 규칙 카드 ---------------- */
const RULE=[
  {id:'r_baesu',n:T('배수진','背水一战'),d:()=>T('성 밖 적이 많을수록 공격력 상승 (적 1명당 +1.2%, 최대 +60%) · 적 10명 미만이면 −15%','场上敌人越多攻击越高（每名+1.2%，最多+60%）· 少于10名时 −15%')},
  {id:'r_link',n:T('어린진','鱼鳞阵'),d:()=>T('붙어 있는 장수 1명당 공격 +10% · 혼자 떨어진 장수는 −30%','每有1名相邻武将攻击 +10% · 孤立武将 −30%')},
  {id:'r_empty',n:T('공성계','空城计'),d:()=>T('빈 칸 1칸당 모든 장수 공격 +5% · 소수 정예로 싸워요','每个空格全体攻击 +5% · 以少胜多')},
  {id:'r_chado',n:T('차도살인','借刀杀人'),d:()=>T('합성할 때마다 성 밖 모든 적에게 피해 (높은 등급일수록 강함)','每次合成对所有敌人造成伤害（等级越高越强）')},
  {id:'r_fire',n:T('화공','火攻'),d:()=>T('모든 공격이 불을 붙여요 (방패병도 뚫림, 1.5초간 지속 피해) · 직접 피해 −15%','所有攻击附带燃烧（可破盾兵，持续1.5秒）· 直接伤害 −15%')},
  {id:'r_three',n:T('천하삼분','天下三分'),d:()=>T('위·촉·오 장수 수가 같고 각 2명 이상이면 모든 장수 공격 +40%','魏蜀吴武将数量相同且各≥2名时全体攻击 +40%'),ok:g=>g.onlyF==null},
  {id:'r_duel',n:T('일기토','单挑'),d:()=>T('가장 강한 장수 1명 공격 ×2.2 · 나머지 장수 −15%','最强的1名武将攻击 ×2.2 · 其余 −15%')},
  {id:'r_rumor',n:T('반간계','反间计'),d:()=>T('방패병이 항상 제 피해를 입고 군의관이 회복을 못 해요 · 새로 오는 적 이동 +8%','盾兵始终受到全额伤害，军医无法治疗 · 新来敌军移速 +8%'),f:g=>{g.cd.slow*=1.08;}},
];
for(const r of RULE){r.rule=1;r.v=[0,0,0];const d=r.d;r.d=()=>d();const f=r.f;r.f=(g)=>{if(f)f(g);g.buffDirty=true;track('rule_card',{id:r.id,round:g.round,mode:g.mode});};__v32.CARDS.push(r);}

// 배치·인원에 따라 바뀌는 효과: buffs() 끝에서 계산
EXT.around('buffs',function(o){const A=Array.prototype.slice.call(arguments,1);o.apply(this,A);const g=G;if(!g)return;const r=R(g);if(!Object.keys(r).length)return;
  const sl=g.slots,us=sl.filter(Boolean);
  if(r.r_link)sl.forEach((u,i)=>{if(!u)return;const c=i%COLS,w=(i/COLS)|0;let k=0;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const cc=c+dx,rr=w+dy;if(cc>=0&&cc<COLS&&rr>=0&&rr<ROWS&&sl[rr*COLS+cc])k++;});
    const m=k?1+.10*k:.7;u.atk*=m;u.spow*=m;});
  if(r.r_empty){const m=1+.05*(sl.length-us.length);for(const u of us){u.atk*=m;u.spow*=m;}}
  if(r.r_three){const c=[0,0,0];for(const u of us)if(u.d.f<3)c[u.d.f]++;const on=c[0]>=2&&c[0]===c[1]&&c[1]===c[2];
    if(on&&!g.r3on)g.banner={a:T('천하삼분','天下三分'),b:T('세 나라 균형 · 공격 +40%','三国均衡 · 攻击 +40%'),t:2.2,c:'#c48aff'};g.r3on=on;
    if(on)for(const u of us){u.atk*=1.4;u.spow*=1.4;}}
  if(r.r_duel&&us.length){let best=us[0];for(const u of us)if(u.d.g>best.d.g||(u.d.g===best.d.g&&u.atk>best.atk))best=u;
    for(const u of us){const m=u===best?2.2:.85;u.atk*=m;u.spow*=m;}g.duelU=best;}
});

// 배수진 배율(매 프레임), 화공 지속 피해, 반간계 회복 차단
let burning=false;
// 반간계: 적 종류별 효과(종류가 늘면 표에 한 줄 추가)
const RUMOR={shield:{dmg:(e,v)=>(e.slow>0||e.frz>0||e.burnT>0)?v:v/__v32.B.shieldMul},healer:{tick:e=>{e.healT=99;}}};
EXT.around('dmgEnemy',function(o,e,v){const A=Array.prototype.slice.call(arguments,1);const g=G;if(!g||burning)return o.apply(this,A);const r=R(g);
  if(r.r_baesu)A[1]=A[1]*(g.baesuM||1);
  if(r.r_rumor){const h=RUMOR[e.kind];if(h&&h.dmg)A[1]=h.dmg(e,A[1]);}
  if(r.r_fire&&e.hp>0){A[1]=A[1]*.85;e.fireD=Math.max(e.fireT>0?(e.fireD||0):0,A[1]*.3);e.fireT=1.5;e.burnT=Math.max(e.burnT||0,1.5);}
  return o.apply(this,A);});
EXT.around('update',function(o,dt){const A=Array.prototype.slice.call(arguments,1);const g=G;o.apply(this,A);if(!g||G!==g||g.over||g.hold)return;const r=R(g);if(!Object.keys(r).length)return;
  if(r.r_baesu){const n=g.enemies.length;g.baesuM=n<10?.85:1+Math.min(.6,.012*n);}
  if(r.r_rumor)for(const e of g.enemies){const h=RUMOR[e.kind];if(h&&h.tick)h.tick(e);}
  if(r.r_fire){burning=true;try{for(const e of g.enemies)if(e.fireT>0&&e.hp>0){e.fireT-=dt;e.burnT=Math.max(e.burnT||0,.1);dmgEnemy(e,e.fireD*dt);}}finally{burning=false;}}
});

// 차도살인: 합성 직후 전체 피해
EXT.around('doMerge',function(o,i){const A=Array.prototype.slice.call(arguments,1);const g=G,u0=g&&g.slots[i],gr=u0?u0.d.g:0,m0=g?g.merges|0:0;const res=o.apply(this,A);
  if(g&&G===g&&R(g).r_chado&&(g.merges|0)>m0){const hp=(typeof enemyHP==='function'?enemyHP(Math.max(1,g.round)):100)*(typeof hpMul==='function'?hpMul(g.round):1);
    const d=hp*.07*(gr+1)*(g.chadoMul||1);let k=0;for(const e of g.enemies.slice())if(e.hp>0){dmgEnemy(e,e.boss?d*.5:d);k++;}
    if(k){g.fx.push({k:'flash',t:0,d:.35,c:'#c48aff'});try{sfx('magic');}catch(e){}}}
  return res;});

// 일기토 표시: 가장 강한 장수 발밑에 보라 고리
EXT.around('render',function(o){const A=Array.prototype.slice.call(arguments,1);o.apply(this,A);const g=G;if(!g||!R(g).r_duel||!g.duelU)return;const i=g.slots.indexOf(g.duelU);if(i<0)return;
  try{const [x,y]=slotXY(i),c=ctx;c.save();c.strokeStyle='#c48aff';c.lineWidth=2;c.globalAlpha=.6+.3*Math.sin(g.t*5);c.beginPath();c.ellipse(x,y+14,20,7,0,0,Math.PI*2);c.stroke();c.restore();}catch(e){}});

/* ---------------- 2. 불운 보정 ---------------- */
const PITY1=12,PITY2=35;
EXT.around('rollRecruitGrade',function(o){const A=Array.prototype.slice.call(arguments,1);const g=G;let gr=o.apply(this,A);if(!g)return gr;
  g.dry1=(g.dry1|0)+1;g.dry2=(g.dry2|0)+1;
  if(gr<1&&g.dry1>=PITY1)gr=1;
  if(gr<2&&(g.fame|0)>=2&&g.dry2>=PITY2)gr=2;
  if(gr>=1)g.dry1=0;if(gr>=2)g.dry2=0;return gr;});

/* ---------------- 2-1. 신화 장수 전용 초상화 (art/portraits_m.webp, 192px 5열) ---------------- */
const MK=['gwanu','jegal','jojo','sonchaek','yeopo','joun','jangbi','samaui','juyu','wonso','heojeo','macho','yukson','dongtak','bangtong','seoseo','taesaja','jangryo','hwangchung'],MC=192;
try{if(typeof loadAtlas==='function')loadAtlas('art/portraits_m.webp',im=>{MK.forEach((k,i)=>{const c=document.createElement('canvas');c.width=c.height=MC;
  c.getContext('2d').drawImage(im,(i%5)*MC,((i/5)|0)*MC,MC,MC,0,0,MC,MC);c.complete=true;c.naturalWidth=MC;PIMG['m_'+k]=c;try{delete PURL['m_'+k];}catch(e){}});});}catch(e){}


/* ---------------- 2-2. 병법·전술 카드 아이콘 (art/icons_cards.webp, 96px 6열) ---------------- */
{const ORD=['atk','spd','skill','range','boss','slow','gold','income','wall','r_baesu','r_link','r_empty','r_chado','r_fire','r_three','r_duel','r_rumor'];
 const st=document.createElement('style');let css='.v32card .cic{display:block;width:46px;height:46px;background:url(art/icons_cards.webp) no-repeat;background-size:276px 138px;flex:none}';
 ORD.forEach((id,i)=>{css+=`.v32card .cic[data-c="${id}"]{background-position:${-(i%6)*46}px ${-((i/6)|0)*46}px}`;});
 css+='.v32card small{font-size:10px!important;letter-spacing:0!important;white-space:nowrap}.v32card span{font-size:12.5px!important}.v32card{min-height:196px;border:none!important;box-shadow:none!important;background-color:transparent!important;background-repeat:no-repeat!important;background-position:center!important;background-size:100% 100%!important;padding:24px 12px 30px!important}';
 ['g0','g1','g2','gr'].forEach((g,i)=>{css+=`.v32card.${g}{background-image:url(art/card_f${i}.webp)!important}`;});
 st.textContent=css;document.head.append(st);}

/* ---------------- 3. 통계 보완 ---------------- */
try{if(!localStorage.getItem('cheonha-first')){localStorage.setItem('cheonha-first',String(Date.now()));track('first_open',{lang:ZH?'zh':'ko'});}}catch(e){}
let lastTut=-1;setInterval(()=>{const g=G;if(!g)return;const t=g.tut|0;if(t!==lastTut&&t>0){lastTut=t;track('tutorial_step',{step:t});}},1000);
window.__v39={RULE,PITY1,PITY2};
})();
