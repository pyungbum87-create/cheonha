// 전투 화면. 명령은 모두 화면 아래(엄지 자리)에 모으고, 버튼 자리는 바뀌지 않는다: 공격·방어·우회·후퇴.
import {PLANS,MENTALITY,SHOUTS,RAIDGOAL,ACTION,J} from './data.js';
import {TacticFactory as F} from './sim.js';
import {$,el,num} from './dom.js';
const LIFT=new Set(['pointerup']);
const SHORT={중앙군:'중앙',좌군:'좌군',우군:'우군',궁병대:'궁병',좌기병:'좌기',우기병:'우기',예비군:'예비',중앙선단:'중앙',좌익선단:'좌익',우익선단:'우익',좌쾌선:'좌쾌',우쾌선:'우쾌',후위선단:'후위',궁선대:'궁선'};
// 이름표: 「중앙군 관우」. 이름 없는 부장이면 부대 이름만, 정예 부대면 그 이름도
const title=u=>`${u.name}${u.general.known?' '+u.general.name:''}`,plate=u=>title(u)+(u.corp?`<s>${u.corp}</s>`:'');
const foe=u=>u.name,short=u=>SHORT[u.name]||foe(u),arm=u=>u.horse?'말':u.bow?'활':u.spear?'창':'칼';
const WORD={'1':'유리','0':'비슷','-1':'불리'};
export class Hud{
  constructor(game){this.g=game;
    $('pause').onclick=()=>game.setSpeed(game.speed?0:game.rate||1);$('rate').onclick=()=>game.setSpeed({1:2,2:3,3:1,.5:1}[game.rate]||1);
    for(const b of $('views').querySelectorAll('[data-v]'))b.onclick=()=>game.show(b.dataset.v);
    $('menuB').onclick=()=>{$('menu').hidden=!$('menu').hidden;this.menu();};
    $('more').onclick=()=>{this.wide=!this.wide;this.build();};
  }
  menu(){const g=this.g,M=$('menu'),add=(t,f)=>{const b=el('button','',t);b.onclick=()=>{f();this.menu();};M.append(b);};M.replaceChildren();
    add(g.speed===.5?'보통 속도로':'느리게 보기',()=>g.setSpeed(g.speed===.5?1:.5));add('크게 / 원래대로',()=>g.toggleZoom());
    add(g.R.flat?'병사: 새 그림':'병사: 3D 모형',()=>g.setFlat(!g.R.flat));add(g.snd.on?'소리 끄기':'소리 켜기',()=>g.snd.toggle());
    if(document.documentElement.requestFullscreen)add('전체 화면',()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});});
    add('전투 나가기',()=>{M.hidden=true;g.toTitle();});M.append(el('span','',`1초에 ${Math.round(g.fps||0)}장면`));}
  open(b){
    this.b=b;this.sel=null;this.heroSel=false;this.wide=false;this.ordered=false;$('verdict').hidden=$('menu').hidden=$('tip').hidden=true;$('objective').hidden=false;$('feed').replaceChildren();$('sfx').replaceChildren();this.cancelAim();
    this.lb=b.units.map(u=>{const d=el('div','lb'+(u.side.i?' e':''),`<div><b>${plate(u)}</b><q></q><em></em><u><i></i></u></div>`);return{u,d,box:d.firstChild,em:d.querySelector('em'),q:d.querySelector('q'),bar:d.querySelector('u i')};});$('labels').replaceChildren(...this.lb.map(l=>l.d));
    const mine=b.units.filter(u=>!u.side.i),C=$('cards');C.replaceChildren(...mine.map(u=>{const c=el('button','',`<b>${short(u)}</b><i>${u.general.known?u.general.name:arm(u)}</i><small><span></span></small><u><i></i></u>`);c.setAttribute('aria-label',u.name);c.onclick=()=>this.g.tapUnit(u);this.dragFrom(c,u);c.u=u;return c;}));
    if(!b.drill){const c=el('button','hero','<b>총대장</b><small><span></span></small><u><i></i></u>');c.onclick=()=>this.g.tapHero();C.append(c);}
    C.style.setProperty('--n',C.children.length);C.hidden=b.drill;this.select(null);
    b.bus.on('log',l=>this.log(l));b.bus.on('advice',t=>this.tip(t));
    b.bus.on('clash',({a,t})=>{this.sfx(['콰앙!','챙!','우지끈!'][Math.random()*3|0],(a.x+t.x)/2,(a.z+t.z)/2,.7);this.g.snd.clash();});
    b.bus.on('shout',({side})=>{const u=b.units.find(x=>x.side===side&&x.fighting);if(u)this.sfx('와아아!',u.x,u.z,.8);this.g.snd.drums();});b.bus.on('counter',()=>this.g.snd.drums());
    b.bus.on('volley',()=>this.g.snd.arrows());b.bus.on('officer',({u})=>{this.sfx('쿠쾅!',u.officer.x,u.officer.z);this.g.snd.drum(1);});
    b.bus.on('duelHit',()=>{this.g.snd.clash();this.g.R.shakeAmt=.3;});
  }
  log(l){const f=$('feed'),d=el('div',(l.side?.i?'e ':'')+(l.hot?'hot':''));d.textContent=l.text;f.append(d);while(f.children.length>(innerWidth<700||innerHeight<=480?2:4))f.firstChild.remove();setTimeout(()=>d.remove(),6500);}
  tip(t){const d=$('tip');d.replaceChildren(el('div','',`<b>참모</b> ${t.text}`));const y=el('button','main','그리하라'),n=el('button','','아니다');y.onclick=()=>{t.act();d.hidden=true;this.ordered=true;this.g.snd.drum(.7);this.build();};n.onclick=()=>d.hidden=true;d.append(y,n);d.hidden=false;clearTimeout(this.tt);this.tt=setTimeout(()=>d.hidden=true,12000);}
  sfx(t,x,z,s=1){const o=this.g.R.project(x,this.g.R.terrain.height(x,z)+7,z,{});if(!o.on||$('sfx').children.length>2)return;const e=el('span','',t);e.style.cssText=`left:${o.x}px;top:${o.y-24}px;--s:${Math.min(54,Math.max(18,innerWidth*.036))*s}px;--r:${(Math.random()*16-9)|0}deg`;$('sfx').append(e);setTimeout(()=>e.remove(),1200);}
  select(u){this.heroSel=u==='hero';this.sel=!this.heroSel&&u?.fighting?u:null;this.wide=false;this.build();}
  // 한 번 내린 명령: 북소리와 함께 접수 표시
  give(f){f();this.ordered=true;this.g.snd.drum(.6);this.build();$('now').classList.remove('got');void $('now').offsetWidth;$('now').classList.add('got');}
  build(){const A=$('acts'),b=this.b,H=b.hero,side=b.sides[0],u=this.sel;A.replaceChildren();this.live=[];$('dock').classList.toggle('wide',this.wide);
    // live: 매번 글이 바뀌는 버튼
    const B=(n,s,f,o={})=>{const k=el('button',o.cls||'',`<b>${n}</b><small>${s}</small>`);k.onclick=()=>this.give(f);k.disabled=!!o.off;A.append(k);if(o.live){this.live.push([k,o.live]);o.live(k);}return k;},on=(k,v)=>k.classList.toggle('on',v),T=(k,t)=>{if(k.lastChild.textContent!==t)k.lastChild.textContent=t;};
    $('more').hidden=b.drill||this.heroSel;$('more').textContent=this.wide?'접기':'더보기';
    if(b.drill){const t=b.units[0],s=(id,n,h,cls)=>B(n,h,()=>id==='charge'?side.shout('allin',b):t.command(F[id]()),{cls,live:k=>on(k,t.tactic.id===id)});s('charge','돌격','먼저 친다','atk');s('hold','방어','막아 낸다');s('advance','전진','천천히 앞으로');s('wait','대기','제자리');}
    else if(this.heroSel){const w=()=>Math.ceil(H.restUntil-b.time);
      if(!H.active)B(b.mission?.id==='fleet'?'승선':'출전','가장 급한 곳으로',()=>this.g.sendHero(null),{cls:'atk',live:k=>{k.disabled=w()>0;T(k,w()>0?`치료 중 ${w()}초`:'가장 급한 곳으로');}});
      else if(H.ship)B('귀환','언덕으로',()=>this.g.recallHero());
      else{for(const [m,n,s] of[['lead','부대와 함께','곁에서 싸움'],['duel','적장 노리기','일대일 대결'],['smash','적진 돌파','한복판으로']])B(n,s,()=>H.order(m),{live:k=>on(k,H.mode===m)});B('돌아오라','언덕으로',()=>this.g.recallHero());}
    }else if(u&&!this.wide){
      B('공격','',()=>this.strike(u),{cls:'atk',live:k=>{const m=this.aimed(u);if(this.gate(u)){k.firstChild.textContent='성안 진입';T(k,'성문을 지나 안뜰로');on(k,u.tactic.id==='breach');return;}
        k.disabled=!m;k.firstChild.textContent=m?`${short(m.e)} 치기`:'공격';T(k,m?this.reason(m.a):'칠 적이 없음');k.dataset.v=m?m.a.v:'';on(k,u.tactic.id==='hunt');}});
      B('방어',u.spear?'창벽을 세움':'자리를 지킴',()=>u.command(F.hold()),{live:k=>on(k,u.manual&&u.tactic.id==='hold')});
      B('우회','돌아서 옆·뒤로',()=>u.command(F[u.x<0?'flankL':'flankR']()),{live:k=>on(k,u.tactic.id.startsWith('flank')&&u.manual)});
      B('후퇴','빠져나와 정비',()=>u.command(F.retreat()),{live:k=>on(k,u.tactic.id==='retreat')});
    }else if(u){for(const [id,n,s] of[['advance','전진','조금 앞으로'],['flankL','왼쪽 우회','왼쪽으로 돎'],['flankR','오른쪽 우회','오른쪽으로 돎'],['wait','대기','제자리']])B(n,s,()=>u.command(F[id]()),{live:k=>on(k,u.manual&&u.tactic.id===id)});
      B('맡김','부장이 알아서',()=>u.delegate(),{live:k=>on(k,!u.manual)});B('총대장 보냄','함께 싸움',()=>this.g.sendHero(u),{live:k=>k.disabled=H.restUntil>b.time});
    }else if(!this.wide)for(const [id,p] of Object.entries(PLANS))B(p.name,{center:'보병이 한가운데로',pincer:'기병이 뒤를 침',counter:'막다가 되받아침',wait:'그 자리에 멈춤'}[id],()=>b.begin(id),{cls:id==='wait'?'':'plan',live:k=>on(k,id==='wait'?b.units.every(v=>v.side.i||!v.fighting||v.tactic.id==='wait'):b.plan===id)});
    else{for(const [id,m] of Object.entries(MENTALITY))B(m.name,{safe:'덜 잃고 버팀',even:'기본',bold:'더 세게, 더 잃음'}[id],()=>side.setMental(id),{live:k=>on(k,side.mental===id)});
      B('모두 맡김','부장들이 알아서',()=>b.orderAll('delegate'));
      for(const [id,s] of Object.entries(SHOUTS))B(s.name,s.hint,()=>side.shout(id,b),{live:k=>{const w=Math.ceil((side.cool[id]||0)-b.time);k.disabled=w>0;T(k,w>0?`${w}초 뒤`:{cheer:'사기 +9',allin:'진격, 20초 강화',firm:'20초 방어 강화'}[id]);}});}
    this.update(true);
  }
  gate(u){return this.b.def.id==='siege'&&u.foot&&!u.inside&&!this.b.secured;}
  aimed(u){const t=u.tactic.id==='hunt'&&u.target?.fighting?u.target:null;return t?{e:t,a:this.b.assess(u,t)}:this.b.suggest(u);}
  strike(u){if(this.gate(u))u.command(F.breach());else{const m=this.aimed(u);if(m)u.command(F.hunt(m.e));}}
  reason(a){return a.v>0?`유리 · ${a.good}`:a.v<0?`불리 · ${a.bad}`:`비슷 · ${a.bad||a.good||'정면 대결'}`;}
  // 이름표에 붙는 짧은 말
  brief(u){if(u.gone)return'';if(u.routed)return'패주';if(u.contacts.length&&!u.tactic.leaving)return u.flanked?'포위됨':'교전';const i=u.tactic.id;
    if(i==='hunt')return`→${short(u.tactic.t)}`;if(i.startsWith('flank'))return'우회';if(i==='charge'||i==='assault')return u.target?`→${short(u.target)}`:'진격';return{wait:'대기',hold:'방어',shoot:u.moving?'이동':'사격',retreat:'후퇴',move:'이동',advance:'전진',reserve:'대기',breach:'진입'}[i]||'';}
  // 지금 무엇을 하는지 한 문장으로
  tell(u){if(u.routed)return'겁에 질려 달아나는 중. 명령을 듣지 않습니다.';const c=u.contacts[0];
    if(u.tactic.leaving&&c)return'명령 접수. 적을 떨치고 빠져나오는 중';
    if(c){const w=u.morale-c.morale;return`${foe(c)}과(와) 싸우는 중 · `.replace(/(.)과\(와\)/,(m,x)=>J(x,'과','와'))+(u.flanked?'옆을 잡혀 위험':w>12?'우세':w<-12?'밀리는 중':'팽팽');}
    const i=u.tactic.id;if(i==='hunt')return`${J(foe(u.tactic.t),'을','를')} 치러 이동 중 · ${this.reason(this.b.assess(u,u.tactic.t))}`;if(i.startsWith('flank'))return'옆으로 크게 도는 중 · 도착하면 뒤를 칩니다';
    return{wait:'명령을 기다리는 중 · 아래에서 명령을 고르세요',hold:'자리를 지키는 중 · 가까이 온 적만 막습니다',shoot:u.target?`${J(foe(u.target),'을','를')} 향해 사격 중`:'쏠 적을 찾는 중',retreat:'뒤로 물러나는 중',move:'지정한 곳으로 이동 중',advance:'앞으로 전진 중',charge:'적을 향해 돌격 중',assault:'적을 찾아 진격 중',reserve:'뒤에서 대기 중 · 위험한 아군을 돕습니다',breach:'성문을 지나 안뜰로 가는 중'}[i]||u.status;}
  update(force){
    const b=this.b,t=performance.now();if(!force&&t-(this.at||0)<200)return;this.at=t;const p0=b.power(0),p1=b.power(1),u=this.sel;
    if(u&&!u.fighting){this.select(null);return;}
    $('objective').textContent=b.secured?'남은 전투 · 승패는 정해짐':b.mission?b.mission.text:b.drill?`청대 ${b.units[0].men}명 대 홍대 ${b.units[1].men}명`:b.def.id==='raid'?`수레 확보 ${Math.floor(b.raidTime)}/6초 · ${Math.max(0,Math.ceil(RAIDGOAL.limit-b.time))}초 남음`:b.def.id==='patrol'?'적장 두환의 부대를 꺾어라':b.def.id==='flood'?`총대장 ${b.def.boss}의 본대를 꺾어라`:'적의 전열을 무너뜨려라';
    $('tA').innerHTML=`${b.drill?'청대':(b.def.own?.army||'아군')} <small>${num(b.men(0))}</small>`;$('tB').innerHTML=`<small>${num(b.men(1))}</small> ${b.def.enemy}`;$('force').firstElementChild.style.width=100*p0/(p0+p1||1)+'%';
    const now=$('now'),line=b.result||b.secured?'승패가 정해졌습니다.':this.heroSel?`총대장 · ${b.hero.status}`:u?`<b>${title(u)}${u.corp?' · '+u.corp:''}</b> ${this.tell(u)}`:!this.ordered&&!b.drill?'<b>작전을 하나 고르세요.</b> 부대를 누르면 따로 명령합니다.':b.plan?`<b>${PLANS[b.plan].name}</b> ${PLANS[b.plan].hint}`:b.drill?b.units[0].status:'<b>전군</b> 부대를 누르거나, 끌어서 적 위에 놓으세요.';
    if(now.firstElementChild.innerHTML!==line)now.firstElementChild.innerHTML=line;$('dock').classList.toggle('first',!this.ordered&&!b.drill&&!b.result);
    for(const [k,f] of this.live)f(k);
    for(const l of this.lb){const v=l.u;l.d.hidden=v.gone;l.bar.style.width=v.morale+'%';let tag=v.side.i?'':this.brief(v),c='lb'+(v.side.i?' e':'')+(v===u?' on':'')+(v.routed?' run':!v.side.i&&v.contacts.length&&v.morale<40?' bad':'');
      if(v.side.i&&u&&v.fighting){const a=b.assess(u,v);tag=WORD[a.v];c+=a.v>0?' good':a.v<0?' poor':'';}l.em.textContent=tag;const mt=v.gone?'':num(v.men);if(l.q.textContent!==mt)l.q.textContent=mt;l.d.className=c;}
    for(const c of $('cards').children){if(c.u){const v=c.u;c.querySelector('span').textContent=v.gone?'전멸':v.routed?'패주':Math.round(v.n/v.start*100);c.querySelector('u i').style.width=(v.gone?0:v.morale)+'%';c.className=(v===u?'on ':'')+(v.fighting?(v.contacts.length?(v.morale<40?'bad':'busy'):''):'out');}
      else{const h=b.hero,w=h.restUntil-b.time;c.className='hero'+(this.heroSel?' on':'')+(h.active&&h.hp<40?' bad':'');c.querySelector('span').textContent=w>0?`${Math.ceil(w)}초`:h.active?'출전':'언덕';c.querySelector('u i').style.width=h.hp+'%';const r=h.active&&h.rival;$('duel').hidden=!r;if(r){$('duel').firstChild.textContent=`적장 ${r.general.name}`;$('duel').querySelector('i').style.width=100*r.officer.hp/r.officer.max+'%';}}}
  }
  /** 그 자리에 있는 이름표의 부대 (이름표는 손가락을 막지 않는다: 그 위에서도 확대·옮기기가 된다) */
  labelAt(x,y){const l=this.lb.find(l=>{if(l.d.hidden||l.d.style.visibility==='hidden')return false;const r=l.box.getBoundingClientRect();return x>=r.left-3&&x<=r.right+3&&y>=r.top-3&&y<=r.bottom+3;});return l&&l.u;}
  place(){ // 이름표: 겹치면 위로 밀어 올린다
    const R=this.g.R,b=this.b,hh=40,ww=96,put=[],top=96,bottom=innerHeight-(innerHeight<=480?64:$('dock').offsetHeight+4);
    for(const l of this.lb){if(l.d.hidden)continue;const u=l.u,p=R.project(u.x,(u.wall?ACTION.wallY:R.terrain.height(u.x,u.z))+4,u.z,{});l.p=p;const hw=(l.w||=l.box.offsetWidth)/2+3;p.x=Math.max(hw,Math.min(innerWidth-hw,p.x));p.on&&=p.y>top&&p.y<bottom&&!b.drill;l.d.style.visibility=p.on?'':'hidden';if(p.on)put.push(l);}
    const pr=this.g.journey.active&&this.g.journey.now.prop,M=$('mark');M.hidden=!pr;if(pr){const p=R.project(pr.x,R.terrain.height(pr.x,pr.z)+4,pr.z,{});M.textContent=pr.name;M.style.visibility=p.on?'':'hidden';M.style.transform=`translate(${p.x|0}px,${p.y|0}px) translate(-50%,-100%)`;}
    put.sort((a,c)=>c.p.y-a.p.y);const done=[];
    for(const l of put){let y=l.p.y,k=0;while(k++<8){const o=done.find(d=>Math.abs(d.x-l.p.x)<ww&&Math.abs(d.y-y)<hh);if(!o)break;y=o.y-hh-1;}if(y<top+(done.length?20:0)&&y<l.p.y){l.d.style.visibility='hidden';continue;}done.push({x:l.p.x,y});l.d.style.transform=`translate(${l.p.x|0}px,${y|0}px)`;l.box.style.setProperty('--l',Math.max(12,12+l.p.y-y)+'px');}
    if(this.aim)this.drawAim();
  }
  /* 끌어서 명령: 적 위에 놓으면 공격, 땅에 놓으면 이동. 놓기 전에 유불리를 보여 준다 */
  dragFrom(node,u){let s=null;node.addEventListener('pointerdown',e=>{if(u.side.i||!u.fighting||this.g.state!=='battle')return;s=[e.clientX,e.clientY,e.pointerId];});
    node.addEventListener('pointermove',e=>{if(!s||e.pointerId!==s[2])return;if(!this.aim&&Math.hypot(e.clientX-s[0],e.clientY-s[1])>14){node.setPointerCapture(s[2]);this.startAim(u);}if(this.aim)this.moveAim(e);});
    const end=e=>{if(this.aim){if(LIFT.has(e.type))this.dropAim();else this.cancelAim();node.addEventListener('click',c=>c.stopImmediatePropagation(),{capture:true,once:true});setTimeout(()=>{},0);}s=null;};node.addEventListener('pointerup',end);node.addEventListener('pointercancel',end);}
  startAim(u){if(this.g.R.view.close)this.g.show('map');this.sel=u;this.heroSel=false;this.wide=false;this.build();this.aim={u};$('aim').hidden=false;}
  moveAim(e){const a=this.aim,lift=e.pointerType==='touch'?46:0;a.x=e.clientX;a.y=e.clientY-lift;const R=this.g.R,b=this.b;a.t=null;let m=44;for(const l of this.lb)if(l.u.side.i&&l.u.fighting&&l.p?.on){const d=Math.min(Math.hypot(l.p.x-a.x,l.p.y-a.y),Math.hypot(l.p.x-a.x,l.p.y-30-a.y));if(d<m){m=d;a.t=l.u;}}
    a.off=e.clientY>innerHeight-(innerHeight<=480?60:$('dock').offsetHeight);a.g=a.t||a.off?null:R.pick(a.x,a.y);this.drawAim();}
  drawAim(){const a=this.aim,R=this.g.R;if(a.x==null)return;const u=a.u,p=R.project(u.x,R.terrain.height(u.x,u.z)+2,u.z,{}),e=a.t&&this.lb.find(l=>l.u===a.t).p,x=e?e.x:a.x,y=e?e.y:a.y,q=a.t?this.b.assess(u,a.t):null,col=a.off?'#888':a.t?(q.v>0?'#1d7a45':q.v<0?'#b3261e':'#a9761c'):'#165e96';
    $('aim').innerHTML=`<svg width="100%" height="100%"><line x1="${p.x}" y1="${p.y}" x2="${x}" y2="${y}" stroke="#fff" stroke-width="9" stroke-linecap="round"/><line x1="${p.x}" y1="${p.y}" x2="${x}" y2="${y}" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="12 8"/><circle cx="${x}" cy="${y}" r="15" fill="none" stroke="${col}" stroke-width="5"/></svg><div style="left:${Math.max(96,Math.min(innerWidth-96,x))}px;top:${Math.max(70,y-26)}px;border-color:${col}"><b style="color:${col}">${a.off?'취소':a.t?`${foe(a.t)} 공격`:'여기로 이동'}</b>${q?`<span>${this.reason(q)}</span>`:''}${q&&q.v>=0&&q.bad&&q.v>0?`<span>주의 · ${q.bad}</span>`:''}</div>`;}
  dropAim(){const a=this.aim;this.cancelAim();if(a.off)return;const u=a.u;if(a.t){if(a.t.wall&&!u.type.range){this.log({text:'성벽 위는 궁병으로 쏘세요. 보병은 성안 진입을 쓰세요.'});return;}this.give(()=>u.command(F.hunt(a.t)));this.log({side:this.b.sides[0],text:`${u.name}, ${J(foe(a.t),'을','를')} 쳐라!`});}else if(a.g)this.give(()=>u.command(F.move(a.g.x,a.g.z)));}
  cancelAim(){this.aim=null;$('aim').hidden=true;$('aim').replaceChildren();}
}
