import {DRILL,CLOSE as K} from './data.js';
import {RAIDS,RAIDGOAL,ACTION} from './data.js';
import {CAMPAIGN,FRONT as F,FLEET,SHIPS} from './data.js';
import {portrait,faceOf} from './story.js';
import {Banter} from './banter.js';
import {sceneUrl} from './scenes.js';
import {width,Keep} from './front.js';
import {Story} from './story.js';
import {Journey} from './journey.js';
import {loadSprites} from './sprites.js';
import {BATTLES,ROSTER,GENERALS,FORMATIONS,HILL,DUTIES,MENTALITY,SHOUTS,TYPES,J} from './data.js';
import {Terrain} from './terrain.js';
import {Battle,TacticFactory} from './sim.js';
import {Renderer,Views} from './render.js';
import {SoundPlayer} from './sound.js';
import {$,el,num} from './dom.js';
import {Bridge} from './bridge.js';
import {captain,lord,army,face,faceBy} from './three.js';
import {loadGenerals,preload} from './sprites.js';
import {Hud} from './hud.js';
const LIFT=new Set(['pointerup']);
const Save={get(k,d){try{return JSON.parse(localStorage.getItem('sgtd_field_'+k))??d;}catch{return d;}},set(k,v){try{localStorage.setItem('sgtd_field_'+k,JSON.stringify(v));}catch{}}};

/* ───── 전술판(전투 전) ───── */
class PlanScreen{
  constructor(game){this.g=game;$('back').onclick=()=>game.journey.active?game.journey.back():game.story.active?game.story.show():game.toTitle();$('start').onclick=()=>game.begin();
    const B=$('board');let drag=null;
    B.onpointerdown=e=>{const t=e.target.closest('.tok:not(.e)');if(!t)return;drag=this.team.find(u=>u.id===t.dataset.id);this.pick=drag;B.setPointerCapture(e.pointerId);this.draw();};
    B.onpointermove=e=>{if(!drag)return;const r=B.getBoundingClientRect();drag.x=Math.max(-240,Math.min(240,((e.clientX-r.left)/r.width-.5)*600));drag.z=Math.max(65,Math.min(208,(e.clientY-r.top)/r.height*500-270));this.tokens();};
    B.onpointerup=B.onpointercancel=()=>drag=null;}
  open(def){
    this.def=def;this.sea=def.id==="fleet";this.mental='even';this.form='line';this.team=ROSTER.map((r,i)=>({...r,name:def.id==="fleet"?FLEET[i]:r.name,general:captain(def,r.id),...(def.hold&&r.id==='v'?{type:'bow',duty:'shoot',name:'성벽 궁병'}:{}),...(def.hold&&['l','r'].includes(r.id)?{duty:'hold'}:{}),...(def.own?.k?{k:def.own.k*(def.own.size?.(r.type==='foot'&&def.hold&&r.id==='v'?'bow':r.type)??1),heads:def.own.heads}:{}),...(def.own?.elite?.at===r.id?{corp:def.own.elite.name,atk:def.own.elite.atk}:{})}));if(def.detachment)this.team=this.team.filter(u=>def.detachment.includes(u.id));if(def.id==='spar')this.team[0].name='청대';this.pick=this.team[0];this.layout('line');
    $('pName').textContent=def.name;const heads=u=>def.size||Math.round(TYPES[u.type].size*(u.k||1)*(u.heads||10)),n=def.units.reduce((s,u)=>s+heads(u),0),m=this.team.reduce((s,u)=>s+heads(u),0);$('pInfo').textContent=`${army(def)} ${num(m)} 대 ${def.enemy} ${num(n)}`;
    $('scout').innerHTML=`${def.boss==='정류'?'':faceBy(def,def.boss)}<b>적장 ${def.boss}</b><p>${def.scout}</p>`;if(this.g.teller.active)$('scout').append(el('p','','<b>원정 효과</b> · '+this.g.teller.choice.hint));this.#map(new Terrain(def));$('plan').hidden=false;this.draw();$('plan').scrollTop=0;const L=[lord(def),...this.team.map(u=>u.general),...def.units.map(u=>u.gen)].map(g=>g.look);preload([...L,L[0]+'_hd']);}
  layout(f){this.form=f;for(const u of this.team)[u.x,u.z]=this.def.id==='spar'?[0,K.start]:FORMATIONS[f].pos[u.id];}
  #map(T){const c=$('board').querySelector('canvas'),g=c.getContext('2d'),W=c.width,H=c.height;g.fillStyle='#f4f2ee';g.fillRect(0,0,W,H);
    try{g.drawImage(this.g.picture(this.def),0,0,W,H);}catch(e){console.warn(e);}
    g.globalAlpha=1;g.setLineDash([10,8]);g.lineWidth=3;g.strokeStyle='#fff6dcd0';const y=(65+270)/500*H;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();g.setLineDash([]);
    const id=this.def.id;
    g.save();g.scale(W/600,H/500);g.translate(300,270);g.setLineDash([]);
    g.fillStyle='#86bbca';
    
    if(id==='river'){
     g.fillStyle='#ffe08a';g.fillRect(-300,F.fordLine,600,3);
    }
    if(id==='gorge'){
     g.fillStyle='#b4432b';g.fillRect(-300,F.exit,600,4);
    }
    if(id==='siege'){g.strokeStyle='#ffe08a';g.lineWidth=3;g.beginPath();g.arc(0,Keep.yard,35,0,7);g.stroke();}
    g.font='bold 19px sans-serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle='#1c1a12d0';g.fillStyle='#fff3cf';
    g.strokeText(({river:'북안 확보선',siege:'성문',gorge:'수레 방어선',fleet:'물살  →  →  →'})[id]||'',0, id==='siege'?Keep.z+6:id==='river'?F.fordLine+3:id==='gorge'?F.exit+30:8);
    g.fillText(({river:'북안 확보선',siege:'성문',gorge:'수레 방어선',fleet:'물살  →  →  →'})[id]||'',0, id==='siege'?Keep.z+6:id==='river'?F.fordLine+3:id==='gorge'?F.exit+30:8);
    g.restore();
    g.font='26px "Black Han Sans",sans-serif';g.fillStyle='#f4f2ee';g.strokeStyle='#f4f2ee';}
  tokens(){const B=$('board');B.querySelectorAll('.tok').forEach(t=>t.remove());const put=(u,e)=>{const T=TYPES[u.type],t=el('button','tok'+(e?' e':u===this.pick?' on':''),`<i style="width:${T.files*T.sp/600*Math.min(620,B.clientWidth)}px;height:${Math.max(7,T.size/T.files*T.sp/500*B.clientHeight)}px"></i><span>${u.name}</span>`);t.style.left=(u.x/600+.5)*100+'%';t.style.top=(u.z+270)/500*100+'%';t.dataset.id=u.id||'';if(e)t.tabIndex=-1;else t.onclick=()=>{this.pick=this.team.find(v=>v.id===u.id);this.draw();};B.append(t);};this.def.units.forEach(u=>put(u,1));this.team.forEach(u=>put(u,0));}
  draw(){
    this.tokens();const row=(id,o,cur,f)=>{const R=$(id);R.replaceChildren(...Object.entries(o).map(([k,v])=>{const b=el('button',k===cur?'on':'',v.name);b.onclick=()=>{f(k);this.draw();};return b;}));};
    row('forms',FORMATIONS,this.form,k=>this.layout(k));$('formDesc').textContent=FORMATIONS[this.form].desc+'.';row('ment',MENTALITY,this.mental,k=>this.mental=k);
    const u=this.pick,P=$('unitPane');P.replaceChildren();const g=this.g.teller.general(u);
    P.append(el('div','planface',face(g)),el('h3','',`${u.name} <span style="font:600 15px 'IBM Plex Sans KR',sans-serif">${this.sea?SHIPS[u.type]:TYPES[u.type].name} ${num(this.def.size||Math.round(TYPES[u.type].size*(u.k||1)*(u.heads||10)))}, 부장 ${g.name}</span>`),el('p','',`${g.note}. 무력 ${g.might}, 통솔 ${g.lead}, 지략 ${g.wit}`));
    const s=el('div','row');s.style.margin='8px 0';s.classList.add('officers');s.append(...this.team.filter(o=>o!==u).map(o=>{const b=el('button','',`${face(o.general)}${o.general.name}<small>${o.name}</small>`);b.style.padding='2px 8px';b.title=`${o.general.name}과 자리 바꾸기`;b.onclick=()=>{[u.general,o.general]=[o.general,u.general];this.draw();};return b;}));
    const d=el('div','duty');d.append(...Object.entries(DUTIES).filter(([k])=>k!=='shoot'||u.type==='bow').map(([k,v])=>{const b=el('button',u.duty===k?'on':'',`<b>${v.name}</b><small>${this.sea?v.desc.replace('기병','쾌선').replace('궁병','궁선'):v.desc}</small>`);b.onclick=()=>{u.duty=k;this.draw();};return b;}));
    P.append(d,el('p','','<b>부장 교체</b> (누르면 서로 자리를 바꿉니다)'),s);
  }
}

/* ───── 게임 흐름 ───── */
class Game{
  constructor(){
    this.snd=new SoundPlayer();this.density=Save.get('light',matchMedia('(pointer:coarse)').matches)?.5:1;
    this.R=new Renderer($('gl'),this.density);this.R.flat=Save.get('flat',true);this.journey=new Journey(this);this.banter=new Banter(this);this.story=new Story(this);this.plan=new PlanScreen(this);this.hud=new Hud(this);this.speed=1;this.state='title';this.#input();
    this.#titleUi();this.toTitle();$('load').remove();if(Bridge.on){$('title').hidden=true;$('back').hidden=true;this.ext=new Bridge(this);}$('skip').onclick=()=>this.command();
    let last=performance.now();const loop=t=>{requestAnimationFrame(loop);const dt=Math.min(.1,(t-last)/1000);last=t;this.frame(dt);};requestAnimationFrame(loop);
    addEventListener('pointerdown',()=>this.snd.unlock(),true);
    addEventListener('resize',()=>{if(this.state==='battle'&&!this.chosen&&!this.b.drill&&!this.R.view.close){this.R.setView(this.home,.6);this.#btns();}});
  }
  #titleUi(){const pic=sceneUrl('title'),T=$('title');T.classList.toggle('pic',!!pic);if(pic)T.style.setProperty('--pic',`url("${new URL(pic,location.href).href}")`);const best=Save.get('won',{});$('fights').replaceChildren(...[...CAMPAIGN,...RAIDS,...BATTLES].map(d=>{const b=el('button','',`<b>${d.name}</b><i>${d.level}${best[d.id]?' (승리함)':''}</i><span>${d.year}, 적장 ${d.boss}</span>`);b.onclick=()=>{$('title').hidden=true;this.state='plan';this.plan.open(d);};return b;}));
    $('spar').onclick=()=>this.drill();
    if(!this.q){const q=this.q=el('button','');const t=()=>q.textContent=this.density<1?'화면: 가볍게':'화면: 병사 많이';t();q.onclick=()=>{Save.set('light',this.density===1);this.density=this.density<1?1:.5;this.R.density=this.density;t();this.#backdrop();};const s=el('button','','소리 켜짐');s.onclick=()=>s.textContent=this.snd.toggle()?'소리 켜짐':'소리 꺼짐';const f=el('button',''),ft=()=>f.textContent=this.R.flat?'병사: 새 그림':'병사: 3D 모형';ft();f.onclick=()=>{this.setFlat(!this.R.flat);ft();};this.ft=ft;$('opts').append(q,f,s);}this.ft();}
  get teller(){return this.journey.active?this.journey:this.story;}
  setFlat(v){this.R.flat=v;Save.set('flat',v);this.ft?.();}
  // 전장 사진: 그 전장을 잠시 불러와 위에서 찍는다
  load(def){if(this.shot===def.id)return;const team=ROSTER.map((r,i)=>({...r,general:captain(def,r.id),x:FORMATIONS.line.pos[r.id][0],z:FORMATIONS.line.pos[r.id][1]}));this.b=this.#make(def,team,'even');this.R.load(this.b);this.shot=def.id;}
  picture(def){this.load(def);return this.R.mapPicture();}
  // 이야기 장면 그림: 장마다 그 전장을 배경으로 쓴다
  scenePicture(def,done){this.load(def);const T=this.R.terrain,V={river:[[-60,20,118],[60,2,-20]],gorge:[[34,13,176],[-10,9,60]],siege:[[-74,17,46],[14,20,-70]],fleet:[[-74,17,176],[30,7,60]]}[def.id]||[[-40,14,190],[20,4,40]];return this.R.scenePicture(1200,360,V[0],V[1],done?46:40);}
  drill(){
    this.story.active=this.journey.active=false;$('title').hidden=true;this.plan.open(DRILL);this.begin().then(()=>this.command());
  }
  #make(def,team,mental){return new Battle(def,team,new Terrain(def),mental,this.density);}
  #backdrop(){const d=BATTLES[0];const team=ROSTER.map(r=>({...r,general:captain(d,r.id),x:FORMATIONS.line.pos[r.id][0],z:FORMATIONS.line.pos[r.id][1]}));this.shot=null;this.b=this.#make(d,team,'even');this.R.load(this.b);const v=new Views.hill();v.yaw=0;v.update=(R,o)=>{const t=performance.now()/9000;const y=R.terrain.height(0,HILL+4);o.p.set((5+Math.sin(t)*1.5)*(R.camera.aspect<1?.3:1),y+6.4,HILL+17);o.l.set(-1,y-14,HILL-42);o.fov=R.camera.aspect<1?62:46;};Object.defineProperty(v,'first',{value:false});this.R.setView(v,0);}
  toTitle(){this.journey.active=false;this.journey.over();document.body.classList.remove('spar');this.story.menu();this.state='title';this.#titleUi();for(const i of['plan','hud','res','cap','skip'])$(i).hidden=true;$('title').hidden=false;this.#backdrop();}
  async begin(scene=false){if(this.calling)return;this.calling=true;const S=$('start'),t=S.textContent;S.textContent='장수를 부르는 중…';await loadGenerals([lord(this.plan.def),...this.plan.team.map(u=>u.general),...this.plan.def.units.map(u=>u.gen)].map(g=>g.look),lord(this.plan.def).look);S.textContent=t;this.calling=false;$('res').firstElementChild.replaceChildren();const p=this.plan;this.def=p.def;$('plan').hidden=true;$('res').hidden=true;this.follow=null;this.b=this.#make(p.def,p.team.map(u=>({...u,general:this.teller.general(u)})),p.mental);this.shot=null;this.teller.apply(this.b);this.R.load(this.b);this.hud.open(this.b);this.ext?.begun(this.b);this.b.bus.on('end',r=>this.end(r));for(const k of['heroDown','heroBack'])this.b.bus.on(k,()=>{if(!this.b.hero.active)return;this.hud.log({side:this.b.sides[1],text:'총대장이 지쳐 언덕으로 물러납니다. 잠시 치료합니다.',hot:1});this.recallHero();});
    if(scene){this.state='talk';$('cap').hidden=$('skip').hidden=true;$('hud').hidden=true;const u=this.b.units[0],v=new Views.watch(()=>this.b.drill?this.#focus():{x:u.x-8,z:u.z-u.depth/2-2,r:this.b.def.size?20:30});v.yaw=.55;v.high=.2;this.R.setView(v,0);this.snd.unlock();return;}
    if(this.journey.active)this.journey.begun();
    this.state='intro';this.snd.unlock();this.command();}   // 총대장을 비추던 개전 장면은 뺐다: 출진하면 바로 지휘
  command(){if(this.state!=='intro')return;this.state='battle';$('cap').hidden=$('skip').hidden=true;$('hud').hidden=false;this.hill=new Views.hill();if(this.b.mission)this.hill.pitch=-.48;this.map=new Views.map();if(this.b.def.size)this.map.zoom=1.25;if(this.b.drill){
      const v=new Views.watch(()=>this.#focus());v.yaw=1.12;v.high=.31;this.R.setView(v,0);
    }else{this.chosen=false;this.R.setView(this.home,1.2);}this.setSpeed(1);this.#btns();this.snd.drums();this.hud.update(true);
  }
  setSpeed(k){this.speed=k;if(k)this.rate=k;$('pause').textContent=k?'Ⅱ':'▶';$('pause').setAttribute('aria-label',k?'일시정지':'계속');$('rate').textContent=(this.rate===.5?'느림':(this.rate||1)+'배속');$('pause').classList.toggle('on',!k);}
  // 세로 화면은 지도, 가로 화면은 언덕 1인칭이 기본(양 날개가 다 보이도록)
  get home(){return innerWidth<innerHeight?this.map:this.hill;}
  show(n){if(this.state!=='battle'&&this.state!=='end')return;this.chosen=true;if(n==='watch')this.watch(this.hud.heroSel?'hero':this.hud.sel);else this.R.setView(n==='map'?this.map:this.hill,.9);this.#btns();}
  #btns(){const v=this.R.view,n=v.close?'watch':v===this.map?'map':'hill';for(const b of $('views').querySelectorAll('[data-v]')){b.classList.toggle('on',b.dataset.v===n);b.hidden=this.b.drill;}}
  toggleMap(){this.show(this.R.view===this.map?'hill':'map');}
  toggleZoom(){const v=this.R.view,on=v.zoom>1.2;v.zoom=on?1:v===this.map||v.close?1.8:3.2;if(!on&&this.hud.sel&&v===this.hill)this.#lookAt(this.hud.sel);}
  lookTo(x,z){if(this.R.view!==this.hill)return;const a=Math.atan2(-x,HILL-z);this.hill.yaw=a*(innerWidth<innerHeight?.85:.35);}
  #lookAt(u){const y=this.R.terrain.height(0,HILL)+(this.b.mission?44:5)-this.R.terrain.height(u.x,u.z);this.hill.yaw=Math.atan2(-u.x,HILL-u.z);this.hill.pitch=-Math.atan2(y,Math.hypot(u.x,HILL-u.z));}
  tapUnit(u){if(!u)return;if(this.state!=='battle')return;const s=this.hud.sel;if(u.side.i){if(s){if(u.wall&&!s.type.range){this.hud.log({text:'성벽 위는 궁병으로 공격하십시오. 보병은 성내 진입을 지시하세요.'});return;}this.hud.give(()=>s.command(TacticFactory.hunt(u)));this.hud.log({side:this.b.sides[0],text:`${s.name}, ${J(u.name,'을','를')} 쳐라!`});}else this.hud.log({side:u.side,text:`${u.name}: ${u.status}, 부장 ${u.general.name}`});return;}
    if(!u.fighting)return;this.hud.select(s===u?null:u);if(this.R.view.close){if(this.follow!==u)this.watch(u);return;}if(this.hill.zoom>1.2&&this.R.view===this.hill)this.#lookAt(u);}
  // 손가락 아래에 있는 우리 부대(지도에서는 아무 부대, 언덕에서는 고른 부대만)
  grab(x,y){if(this.state!=='battle'||this.R.view.close||this.b.drill)return null;const p=this.R.pick(x,y);if(!p)return null;const u=this.b.units.find(u=>!u.side.i&&u.fighting&&Math.abs(p.x-u.x)<u.width/2+6&&Math.abs(p.z-u.z)<Math.max(u.depth/2+6,12));return u&&u===this.hud.sel?u:null;}
  tap(x,y){if(this.state!=='battle'||this.look)return;const l=this.hud.labelAt(x,y);return l?this.tapUnit(l):this.tapGround(x,y);}
  tapGround(x,y){if(this.state!=='battle'||this.R.view.close)return;const p=this.R.pick(x,y);if(!p)return;const near=this.b.units.filter(u=>u.fighting).map(u=>{const s=Math.sin(u.h),c=Math.cos(u.h),dx=p.x-u.x,dz=p.z-u.z;return[Math.max(Math.abs(-dx*c+dz*s)-u.width/2,Math.abs(dx*s+dz*c)-u.depth/2),u];}).sort((a,b)=>a[0]-b[0])[0];
    if(near&&near[0]<8)return this.tapUnit(near[1]);if(this.hud.sel){const u=this.hud.sel;this.hud.give(()=>u.command(TacticFactory.move(p.x,p.z)));}}
  // 관전: 고른 부대(없으면 가장 치열한 곳)나 총대장을 가까이서 본다
  #focus(){const b=this.b,h=b.hero;
    if(b.drill){
      const [a,e]=b.units,dist=a.distTo(e);
      return {x:(a.x+e.x)*.5,z:(a.z+e.z)*.5,r:Math.max(10.8,dist*.89+4)};
    }
    if(b.def.id==='fleet'&&h.active&&this.follow==='hero')return{x:h.unit.x,z:h.unit.z,r:64};if(this.hud.heroSel&&h.active||this.follow==='hero'&&h.active)return{x:h.x,z:h.z,r:22,hero:1};
    let u=this.follow;if(!u?.px||u.gone)u=this.follow=b.units.filter(u=>!u.side.i&&!u.gone).sort((p,q)=>q.contacts.length-p.contacts.length||p.morale-q.morale)[0];if(!u)return null;
    if(u.ship&&u.boardTarget&&u.contacts.includes(u.boardTarget))return{x:(u.x+u.boardTarget.x)/2,z:(u.z+u.boardTarget.z)/2,r:35};
    if(u.clash&&!u.routed)return{x:u.clash.x,z:u.clash.z,r:26};
    const f=u.depth/2+(u.contacts.length?2:-3);return{x:u.x+Math.sin(u.h)*f,z:u.z+Math.cos(u.h)*f,r:b.def.id==="fleet"?70:34};}
  watch(what){this.follow=what||null;this.R.setView(new Views.watch(()=>this.#focus()),this.b.def.id==='siege'?0:1.3);this.#btns();}
  toggleWatch(){this.show(this.R.view.close?(this.home===this.map?'map':'hill'):'watch');}
  tapHero(){if(this.b.drill)return;if(this.state!=='battle')return;this.hud.select(this.hud.heroSel?null:'hero');if(this.R.view.close&&this.b.hero.active)this.watch('hero');}
  sendHero(u){const b=this.b,h=b.hero;u??=b.units.filter(u=>!u.side.i&&u.fighting&&!u.type.range).sort((p,q)=>(q.contacts.length-p.contacts.length)||p.morale-q.morale)[0];if(!u)return;if(h.active)h.unit=u;else if(!b.heroEnter(u))return;this.hud.select('hero');this.watch('hero');this.snd.drums();this.hud.sfx(b.def.id==='fleet'?'승선!':'두두두두',u.x,u.z,1.2);}
  recallHero(){if(!this.b.hero.active)return;this.b.heroLeave();if(this.follow==='hero'&&this.R.view.close)this.R.setView(this.home,1.4);this.follow=null;this.#btns();this.hud.select(null);}
  end(r){this.state='end';this.journey.over();if(r.win){const w=Save.get('won',{});w[this.def.id]=1;Save.set('won',w);}this.snd.drums();$('tip').hidden=true;
    const b=this.b;
    $('verdict').hidden=false;$('outcome').textContent=(r.win?'승전 · ':'패전 · ')+r.why;
    $('chase').hidden=!!b.secured||!b.power(0)||!b.power(1);
    $('chase').onclick=()=>{
      if(!b.pursue())return;
      this.state='battle';this.setSpeed(1);$('chase').hidden=true;$('outcome').textContent='잔여 전투';this.hud.select(null);
      this.hud.log({text:'승패는 확정됐습니다. 계속 지휘하거나 언제든 결과를 볼 수 있습니다.'});
    };
    $('report').onclick=()=>{this.state='end';b.result=r;$('verdict').hidden=true;this.#result(r);};}
  #result(r){const b=this.b;if(b.hero.active)this.recallHero();$('hud').hidden=true;const us=b.units.filter(u=>!u.side.i).map(u=>({u,s:b.rating(u)})).sort((a,c)=>c.s-a.s),F=$('res').firstElementChild;
    F.innerHTML=`${b.drill||!sceneUrl(r.win?'win':'lose')?'':`<div class="resart" style='background-image:url("${sceneUrl(r.win?'win':'lose')}")'></div>`}<h2>${r.win?'승전':'패전'}</h2><p>${r.why} ${b.drill?'청대':army(b.def)} ${num(b.startMen(0)-b.men(0))}, ${b.def.enemy} ${num(b.startMen(1)-b.men(1))}을 잃었다.${b.hero.kills?` 총대장은 직접 ${b.hero.kills*(b.def.size?1:10)}명을 베었다.`:''}</p>
    <table><thead><tr><th>부대</th><th>부장</th><th class="r">격파</th><th class="r">손실</th><th class="r">평점</th></tr></thead><tbody>${us.map(({u,s},i)=>`<tr class="${i?'':'best'}"><td>${u.name}</td><td>${u.general.name}</td><td class="r">${num(Math.round(u.kills*u.ratio*u.scale))}</td><td class="r">${num(u.startMen-(u.n>0?u.men:0))}</td><td class="r"><b>${s.toFixed(1)}</b></td></tr>`).join('')}</tbody></table>
    <b>전투 기록</b><ul>${b.log.filter(l=>l.hot).map(l=>`<li>${Math.floor(l.t/60)}:${String(Math.floor(l.t%60)).padStart(2,'0')} ${l.text}</li>`).join('')||'<li>큰 사건 없이 끝났다.</li>'}</ul>`;
    const w=el('div','row');const x=(t,f,c)=>{const k=el('button',c||'',t);k.onclick=f;w.append(k);};if(this.ext){x('전략 화면으로',()=>{w.firstChild.disabled=true;this.ext.leave(b,r);},'main');F.append(w);$('res').hidden=false;return;}const tale=this.teller;if(tale.active)x(r.win?'다음 이야기 →':'패전을 받아들이고 계속',()=>tale.advance(r.win),'main');x(b.drill?'다시 훈련':'전술 바꿔 다시',()=>{$('res').hidden=true;const p=this.plan;if(this.journey.active&&!this.journey.now.plan){this.journey.scene();return;}if(this.b.drill){this.drill();return;}this.state='plan';$('plan').hidden=false;p.draw();},tale.active?'':'main');x(tale.active?'첫 화면':'다른 전투',()=>this.toTitle());F.append(w);$('res').hidden=false;}
  /* 손가락 조작 (2027-01-01 「확대하려다 부대가 눌린다」):
     한 손가락 끌기 = 화면 옮기기 · 두 손가락 = 확대(그동안은 아무것도 안 눌림) · 짧게 톡 = 부대 고르기
     고른 부대를 끌 때만 명령을 내린다. 「둘러보기」를 켜면 전장을 눌러도 부대가 안 잡힌다(아래 카드로 고른다). */
  #input(){
    const c=$('gl'),P=new Map();let moved=0,pinch=0,grab=null,many=false,at=0;
    const mid=()=>{const [a,b]=[...P.values()];return[(a[0]+b[0])/2,(a[1]+b[1])/2];};
    c.onpointerdown=e=>{P.set(e.pointerId,[e.clientX,e.clientY]);c.setPointerCapture(e.pointerId);if(P.size===1){moved=0;many=false;at=e.timeStamp;grab=this.look?null:this.grab(e.clientX,e.clientY);}else{many=true;grab=null;pinch=0;if(this.hud.aim)this.hud.cancelAim();}};
    c.onpointermove=e=>{const p=P.get(e.pointerId);if(!p||this.state!=='battle')return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=Math.hypot(dx,dy);
      if(P.size>1){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),[x,y]=mid();if(pinch)this.zoom(d/pinch,x,y);pinch=d;this.R.view.drag(dx/2,dy/2);return;}
      if(many)return;if(grab){if(moved>14){if(!this.hud.aim)this.hud.startAim(grab);this.hud.moveAim(e);}return;}if(moved>9)this.R.view.drag(dx,dy);};
    const up=e=>{if(!P.delete(e.pointerId))return;const lift=LIFT.has(e.type);if(this.hud.aim&&!many){grab=null;lift?this.hud.dropAim():this.hud.cancelAim();return;}grab=null;
      if(lift&&!many&&moved<=9&&e.timeStamp-at<450)this.tap(e.clientX,e.clientY);if(!P.size){pinch=0;many=false;}};c.onpointerup=up;c.onpointercancel=up;
    const B=(id,f)=>{$(id).onclick=f;};B('zin',()=>this.zoom(1.45));B('zout',()=>this.zoom(1/1.45));B('look',()=>{this.look=!this.look;$('look').classList.toggle('on',this.look);$('look').setAttribute('aria-pressed',this.look);this.hud.log({text:this.look?'둘러보기: 전장을 눌러도 부대가 잡히지 않습니다. 아래 카드로 고르세요.':'둘러보기를 껐습니다. 부대를 톡 누르면 고릅니다.'});});
    c.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.exp(-e.deltaY*.0012),e.clientX,e.clientY);},{passive:false});
    addEventListener('keydown',e=>{if(!this.b||this.state!=='battle'||e.repeat)return;const k=e.code;if(this.b.drill&&!['Space','KeyZ'].includes(k))return;const own=/^Digit([1-7])$/.exec(k),KEYS={Space:()=>{e.preventDefault();this.setSpeed(this.speed?0:1);},Digit8:()=>this.tapHero(),KeyM:()=>this.toggleMap(),KeyZ:()=>this.toggleZoom(),KeyF:()=>this.toggleWatch(),Escape:()=>this.hud.select(null)};if(own)this.tapUnit(this.b.units.filter(u=>!u.side.i)[own[1]-1]);else KEYS[k]?.();});}
  // 확대는 손가락(마우스)이 가리키는 곳을 향해
  zoom(k,x,y){const v=this.R.view;if(!v.zoom)return;const was=v.zoom;v.zoom=Math.min(6,Math.max(.8,was*k));const r=was/v.zoom,p=x!=null&&v===this.map&&r!==1?this.R.pick(x,y):null;if(p)v.aim(p,r);this.#btns();}
  close(){this.closed=true;this.R.close();}
  frame(dt){if(this.closed)return;
    this.fps=(this.fps||60)*.95+(1/Math.max(.001,dt))*.05;
    if(this.state==='plan'||this.state==='story')return;const b=this.b,run=this.state==='battle'||this.state==='end'||(this.state==='talk'&&!$('hud').hidden);let sd=0;
    if(this.state==='battle'&&this.speed&&!b.result){sd=dt*this.speed;let left=sd;while(left>0){const s=Math.min(left,.05);b.step(s);this.journey.tick(s,b);this.banter.tick(s,b);if(this.state!=='battle')break;left-=s;if(b.result)break;}}
    this.R.speed=this.speed;
    if(run){this.R.mark(this.hud.sel);const f=b.units.filter(u=>u.contacts.length).length/b.units.length,r=b.units.filter(u=>u.speedNow>u.type.walk*1.1).length/b.units.length;this.snd.crowd(this.speed&&!b.result?.15+f:.05,this.speed&&!b.result&&b.def.id!=='fleet'?r:0);
      if(!b.drill&&sd&&Math.random()<dt*.12){const u=b.units[Math.random()*b.units.length|0];if(u.contacts.length)this.hud.sfx(['와아아','챙!'][Math.random()*2|0],u.x,u.z,.6);else if(u.fighting&&u.speedNow>15)this.hud.sfx(b.def.id==='fleet'?'승선!':'두두두두',u.x,u.z,.9);}}
    else this.snd.crowd(this.state==='intro'?.12:0,0);
    this.R.render(dt,run?sd:dt);if(run&&!$('hud').hidden){this.hud.update();this.hud.place();}
  }
}
const start=()=>{window.game=new Game();};
Promise.race([Promise.all([document.fonts.load('800 90px "Nanum Myeongjo"','海炎'),document.fonts.load('20px "Black Han Sans"','만군')]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(()=>Promise.race([loadSprites(),new Promise(r=>setTimeout(r,15000))])).then(start).catch(e=>{if(new URLSearchParams(location.search).get('ext')==='1')parent.postMessage({type:'sgtd-fallback'},location.origin);const l=$('load');if(l)l.textContent='이 기기에서는 3D 화면을 열 수 없습니다. ('+e.message+')';});

// 사파리에서도 앱처럼: 두 번 누르거나 벌려도 쪽 전체가 커지지 않는다(전장 확대는 포인터로 따로 한다)
for(const t of['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});document.addEventListener('touchmove',e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault();},{passive:false});
