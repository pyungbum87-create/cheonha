// 원정 1~3막: 훈련장 10명 → 척후전 80명 → 두 다리 2만. 짧은 대화, 전투 중 선택, 결과 이어짐.
import {ACT,SCENES,FOES,DRILL,RAIDS,CAMPAIGN,ORDERS,GENERALS,J} from './data.js';
import {TacticFactory as F} from './sim.js';
import {faceOf} from './story.js';
import {faceBy} from './three.js';
import {sceneUrl} from './scenes.js';
const $=id=>document.getElementById(id),KEY='sgtd_field_journey1';
const S=(who,text)=>({who,text}),pick=(...choices)=>({choices});
const unit=(b,id)=>b.units.find(u=>!u.side.i&&u.id===id);
const say=(b,text)=>b.bus.emit('log',{side:b.sides[0],text,hot:1});
// 부대 하나를 어딘가로 보내 머물게 한 뒤 다시 대기시킨다
class Errand{
  constructor(u,x,z,stay,done,lost){Object.assign(this,{u,x,z,stay,done,lost,t:0});u.command(F.move(x,z));}
  tick(dt,b){
    if(this.over)return;if(!this.u.fighting){this.over=true;this.lost?.(b);return;}
    if(this.u.distTo(this)<16){this.t+=dt;if(this.t>=this.stay){this.over=true;this.done(b);this.u.command(F.wait());}}
    else if(!this.u.contacts.length&&this.u.tactic.id!=='move')this.u.command(F.move(this.x,this.z));
  }
}
const STAGES=[
 { def:{...DRILL,...ACT.drill},title:'제1막 · 열 명',
   before:()=>[S('백도진','새로 온 지휘관이시군요. 부장 백도진입니다. 오늘은 열 명만 맡아 보시지요.'),
     S('백도진','저희는 명령이 있어야 움직입니다. 칼은 저희가 듭니다. 때를 정해 주십시오.'),
     {...S('백도진','홍대가 다가옵니다. 어떻게 할까요?'),...pick({label:'먼저 친다',hint:'돌격',act:g=>g.first='charge'},{label:'방패를 세우고 기다린다',hint:'방어',act:g=>g.first='hold'})}],
   start:(b,m)=>b.units[0].command(F[m.first||'hold']()),
   events:[{id:'three',when:b=>b.units[0].n<=7,voice:S('백도진','세 명이 쓰러졌습니다. 괜찮습니다, 날을 죽인 칼입니다. 끝까지 지휘하십시오!')},
     {id:'edge',when:b=>b.units[1].n<=5&&b.units[0].n>5,voice:S('백도진','홍대가 흔들립니다. 지금 밀어붙이면 끝납니다!')}],
   after:(w)=>[S('백도진',w?'첫 지휘에 이기셨습니다. 사람을 아끼는 눈이 있으시군요.':'지셨지만 쓰러진 사람은 모두 일어났습니다. 그게 훈련입니다. 다음은 다릅니다.'),
     S('백도진','마침 나루에서 급보가 왔습니다. 여든 명으로 막아야 합니다.')] },
 { def:{...RAIDS[0],...ACT.patrol},title:'제2막 · 빈 배',prop:{x:112,z:74,name:'소하와 빈 배'},
   before:(m)=>[S('윤해솔','안개 속에 염군 척후대가 있습니다. 적장은 두환. 놓치면 우리 나루 위치가 알려집니다.'),
     S('진무헌','보병 마흔, 궁병 마흔입니다. 두환만 꺾으면 나머지는 흩어질 겁니다.')],
   start:()=>{},
   events:[{id:'boat',look:[112,74],when:b=>b.time>7,ask:{...S('윤해솔','잠깐, 오른쪽 숲길에 빈 배를 끌고 가는 아이가 있습니다! 적 궁수도 봤을 겁니다.'),choices:[
       {label:'궁병대를 보내 구한다',hint:'궁병이 한동안 싸움에서 빠짐',act:(m,b)=>{say(b,'궁병대가 아이를 구하러 달립니다.');m.errand=new Errand(unit(b,'b'),104,82,3,b=>{m.s.flags.soha=true;b.units.forEach(u=>!u.side.i&&u.cheer(6));m.speak(S('소하','고맙습니다! 이 배만은 꼭 가져가야 해요. 아버지 신호가 있거든요.'));say(b,'소하를 구했습니다. 아군 사기가 오릅니다.');});}},
       {label:'적장을 먼저 잡는다',hint:'보병 사기 +8, 아이는 위험해짐',act:(m,b)=>{unit(b,'l').cheer(8);b.orderAll();}}]}},
     {id:'boss',when:b=>b.boss.contacts.length>0,voice:S('진무헌','두환과 맞붙었습니다! 여기서 끝내겠습니다.')}],
   after:(w,m)=>[S('진무헌',w?'두환의 척후대를 꺾었습니다.':'두환을 놓쳤습니다. 곧 본대가 옵니다. 제 탓입니다.'),
     S('소하',m.s.flags.soha?'뱃전에 홈이 세 개 있어요. 안개가 끼면 아버지가 이렇게 두드려 집을 찾았어요.':'팔은 괜찮아요, 스친 것뿐이에요. 그보다 이 홈 세 개 보세요. 아버지 신호예요.'),
     S('소하','그런데 군에서는 아버지가 두 해 전에 죽었다고 했어요. 그럼 이 배는 누가 보낸 거죠?'),
     S('백도진','…그 전사자 명부에 도장을 찍은 사람이 접니다.')] },
 { def:{...CAMPAIGN[0],...ACT.river},title:'제3막 · 두 다리의 새벽',plan:true,
   before:(m)=>[S('오경담','염군이 다리 두 곳에 기름 항아리를 쌓고 있습니다. 해가 뜨면 다 탑니다. 이번엔 2만이 넘는 대군입니다.'),
     {...S('소하','배는 한 번만 더 다녀올 수 있어요. 피란민과 군량, 둘 다는 못 실어요.'),...pick(...ORDERS[0].map((c,i)=>({label:i?'군량을 먼저 싣는다':'피란민을 먼저 태운다',hint:c.hint,act:m=>m.s.flags.ferry=i})))},
     S('백도진','다리를 건너 북쪽 강가를 세 부대로 25초 지키면 이깁니다. 작전을 정해 주십시오.')],
   start:()=>{},
   events:[{id:'truth',when:b=>b.time>6,voice:S('백도진','사공들을 죽은 사람으로 올린 건 가족까지 잡혀가지 않게 하려던 겁니다. 이 싸움이 끝나면 벌을 받겠습니다.')},
     {id:'fire',look:[200,70],when:b=>b.time>18&&unit(b,'v')?.fighting,ask:m=>({...S('소하',m.s.flags.ferry?'군량 배가 여울에 걸렸어요! 오른쪽 강가예요. 도와줄 사람이 필요해요!':'피란민 배에 불화살이 날아와요! 오른쪽 강가예요. 도와주세요!'),choices:[
       {label:'예비군을 보낸다',hint:'예비군이 전선에서 빠짐. 성공하면 전군 사기 +8',act:(m,b)=>{say(b,'예비군이 오른쪽 강가로 달립니다.');m.errand=new Errand(unit(b,'v'),226,86,8,b=>{m.s.flags.help=true;b.units.forEach(u=>!u.side.i&&u.cheer(8));m.speak(S('소하','모두 무사해요! 배가 다시 떴어요!'));say(b,'배를 지켜 냈습니다. 전군의 사기가 오릅니다.');});}},
       {label:'전선을 지킨다',hint:'부대는 그대로, 보병 사기 -6',act:(m,b)=>{b.units.forEach(u=>!u.side.i&&u.foot&&u.shake(6));m.s.flags.help=false;}}]})},
     {id:'bank',when:b=>b.mission.timer>1,voice:S('서강율','북쪽 강가를 밟았습니다! 조금만 버티면 됩니다!')}],
   after:(w,m)=>[S('오경담',w?'다리를 지켰습니다. 강 건너에서 등불이 세 번 깜박입니다.':'다리는 탔지만 사람들은 고개를 넘었습니다. 강 건너에서 등불이 세 번 깜박입니다.'),
     S('소하',m.s.flags.help?'저 불빛 보이죠? 다들 살아서 건넜다고 답하는 거예요. 아버지도 저기 어딘가 계세요.':'배는 많이 상했어요. 그래도 저 불빛, 분명 아버지예요. 꼭 찾을 거예요.'),
     S('백도진','저도 함께 찾겠습니다. 지워 버린 이름들을 제 손으로 되돌려 놓겠습니다.')] },
];
export class Journey{
  constructor(game){this.g=game;this.active=false;try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&v.stage>=0&&v.stage<3&&v.flags&&Array.isArray(v.wins))this.s=v;}catch{}$('talk').onclick=e=>{if(!e.target.closest('button')&&this.next&&!this.wait)this.next();};}
  save(){try{localStorage.setItem(KEY,JSON.stringify(this.s));}catch{}}
  reset(){this.s=null;try{localStorage.removeItem(KEY);}catch{}}
  get now(){return STAGES[this.s.stage];}
  get label(){return this.s?`이어하기 · ${this.now.title} →`:'원정 시작 →';}
  // 앞 전투가 남긴 것
  get carry(){const s=this.s,o=[];if(s.stage===1&&s.wins[0])o.push({text:'훈련 승리: 전군 사기 +4',cheer:4});
    if(s.stage===2){if(s.wins[1])o.push({text:'척후대 격퇴: 적이 우리 진형을 모름, 전군 사기 +4',cheer:4});if(s.flags.soha)o.push({text:'소하의 물길 안내: 궁병장 지략 +8',type:'bow',skill:'wit',bonus:8});
      const c=ORDERS[0][s.flags.ferry||0];o.push({text:c.hint,type:c.type,skill:c.skill,bonus:c.bonus,cheer:c.morale});
      if(s.hurt)o.push({text:'진무헌 부상: 무력 -12 (예비군과 자리를 바꾸는 것도 방법)',gen:'진무헌',skill:'might',bonus:-12});}
    return o;}
  get choice(){return{hint:this.carry.map(c=>c.text).join(' / ')||'없음'};}
  general(u){let g=u.general;for(const c of this.carry)if(c.skill&&(c.gen?c.gen===g.name:c.type===u.type))g={...g,[c.skill]:g[c.skill]+c.bonus};return g;}
  apply(b){for(const c of this.carry)if(c.cheer)for(const u of b.units)if(!u.side.i&&(!c.type||c.type===u.kind))u.cheer(c.cheer);}
  play(){this.s??={stage:0,flags:{},wins:[]};this.active=true;this.save();this.scene();}
  // 대화 장면: 실제 전장을 배경으로 보여 준다
  scene(){const g=this.g,st=this.now;for(const i of['title','res','story','hud'])$(i).hidden=true;
    g.plan.open(st.def);g.begin(true);this.prop(g);this.picture(SCENES.acts[this.s.stage]);this.lines(st.before(this),()=>{this.picture();
      if(st.plan){g.state='plan';g.plan.open(st.def);}else this.fight();});}
  fight(){const g=this.g;g.state='intro';g.command();this.arm();this.now.start(g.b,this);g.hud.select(null);}
  arm(){this.done=new Set();this.errand=null;}
  prop(g){const p=this.now.prop;if(p)g.R.boat(p.x,p.z);}
  begun(){this.arm();this.prop(this.g);}                 // 작전 회의를 거쳐 출진했을 때
  back(){this.active=false;this.g.toTitle();}
  tick(dt,b){if(!this.active||b.result||b.secured)return;this.errand?.tick(dt,b);
    for(const e of this.now.events){if(this.done.has(e.id)||!e.when(b,this))continue;this.done.add(e.id);
      if(e.voice)this.speak(e.voice);else{if(e.look)this.g.lookTo(...e.look);this.ask(typeof e.ask==='function'?e.ask(this):e.ask);}break;}}
  #box({who,text,choices},onPick){    $('talk').innerHTML=`${this.g.plan.def?.own?faceBy(this.g.plan.def,who):faceOf(who)}<div><b class="${FOES.includes(who)?'foe':''}">${who}</b><p>${text}</p><div class="picks"></div></div>`;$('talk').hidden=false;this.wait=!!choices;
    const P=$('talk').querySelector('.picks');for(const c of choices||[]){const k=document.createElement('button');k.innerHTML=`<b>${c.label}</b><small>${c.hint}</small>`;k.onclick=()=>onPick(c);P.append(k);}return P;}
  lines(list,end){let i=0;const step=()=>{if(i>=list.length){$('talk').hidden=true;$('talk').className='';this.next=null;end();return;}const l=list[i++];$('talk').className='scene';
      const P=this.#box(l,c=>{c.act(this,this.g.b);this.save();step();});if(!l.choices){const k=document.createElement('button');k.className='go';k.textContent=i===list.length?'계속 →':'다음 →';k.onclick=step;P.append(k);}};this.next=step;step();}
  speak(l){clearTimeout(this.vt);this.next=null;$('talk').className='voice';this.#box(l);this.g.snd.drum(.4);this.vt=setTimeout(()=>{if($('talk').className==='voice')$('talk').hidden=true;},7500);}
  ask(l){clearTimeout(this.vt);const g=this.g,sp=g.speed||1;g.setSpeed(0);g.state='talk';this.next=null;$('talk').className='ask';this.#box(l,c=>{$('talk').hidden=true;g.state='battle';g.setSpeed(sp);c.act(this,g.b);g.hud.select(null);});g.snd.drums();}
  // 대화 뒤에 까는 이야기 그림
  picture(name){const u=name&&sceneUrl(name),p=$('pict');p.hidden=!u;if(u)p.style.backgroundImage=`url("${u}")`;}
  over(){this.picture();clearTimeout(this.vt);$('talk').hidden=true;}
  advance(win){const g=this.g,s=this.s,st=this.now;$('res').hidden=true;$('hud').hidden=true;g.state='talk';
    if(s.stage===1){const l=unit(g.b,'l');s.hurt=l.gone||l.routed||l.n<l.start*.4;}
    this.picture(win?'win':'lose');this.lines(st.after(win,this),()=>{this.picture();s.wins[s.stage]=win;
      if(s.stage<2){s.stage++;this.save();this.scene();return;}
      this.active=false;const t=g.story;t.s={page:3,choices:[s.flags.ferry||0],wins:[win]};this.reset();t.show();});}
}
