// 전략 화면과 새 전투를 잇는 다리. 전략 화면이 field/?ext=1 을 띄우고 postMessage로 싸울 상황을 보내면
// 성은 성 전투, 평야는 평야 전투로 바로 열고, 끝나면 예전 전투(battle/)와 똑같은 모양의 결과를 돌려준다.
import {BATTLES,CAMPAIGN,TYPES} from './data.js';
import {look,nameless} from './three.js';
const SIEGE=new Set(['siege']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ALL=()=>Object.fromEntries([...CAMPAIGN,...BATTLES].map(d=>[d.id,d]));
// 전투 종류 → 전장
const GROUND={naval:()=>'fleet',siege:()=>'siege',field:q=>['mountain','pass','forest'].includes(q.terrain)?'pass':q.foe.troops>q.my.troops*1.35?'flood':'reed'};
const SKY={west:{sky:'desert'},southwest:{sky:'jungle',trees:['jungle','bamboo','oak','jungle']},south:{sky:'jungle',trees:['oak','bamboo','birch','jungle']}};
const TREES={'겨울':['snowpine','deadtree','snowpine','deadtree'],'가을':['oak','deadtree','pine','fir']};
const TIP={keep:'성문이 버티는 동안 성벽 위 궁병이 적을 줄입니다. 안쪽 부대는 문이 부서질 때를 대비하십시오. 성 밖을 공격하라고 시키면 성문을 열고 출격합니다. 원군이 올 때까지 버티면 이깁니다.',fleet:'강 위의 싸움입니다. 적 기함을 패주시키거나 적 병력을 크게 줄이십시오. 우리 중앙선단을 잃으면 집니다. 물살은 동쪽으로 흐릅니다.',
  siege:'궁병으로 성벽 위 궁병을 견제하고, 보병으로 성문을 부수거나 성문이 열린 틈에 들어가 안뜰을 8초간 차지하십시오.',
  pass:'숲과 언덕이 있는 산지입니다. 적 기병이 돌아 들어올 길을 막고, 숲을 끼고 싸우십시오.',
  flood:'적이 훨씬 많습니다. 정면 승부를 피하고 적 총대장의 본대를 노리십시오.',
  reed:'탁 트인 평야입니다. 중앙이 버티는 동안 기병으로 적의 옆을 치십시오.'};
// 기병 비율(0~1)에 맞춰 기병 부대는 키우거나 줄이고 나머지가 그만큼 메운다. 총병력은 그대로다
const ratio=(L,cav)=>{const H=L.filter(t=>t==='horse').length*TYPES.horse.size,A=L.reduce((s,t)=>s+TYPES[t].size,0);if(cav==null||!H||H===A)return()=>1;
  const w=clamp((.06+cav*.75)/(H/A),.45,1.7),o=(A-H*w)/(A-H);return t=>t==='horse'?w:o;};
// 성 싸움에서는 말에서 내려 싸우므로 기병 비율을 넣지 않는다(cv)
// 정예 부대가 맡을 자리: 기병은 왼쪽 기병, 쏘는 부대는 궁병대, 중갑 보병은 중앙
const SEAT={cav:['lh','horse'],eleph:['lh','horse'],ranged:['b','bow'],heavy:['c','foot']};
const eliteAt=e=>e?SEAT[e.v]||SEAT.heavy:null;
const might=e=>e?clamp(1+(e.k-1)*2.2,1,1.6):1;   // 그 부대 하나의 힘(나라 전체 배율을 한 부대에 모은 것)
// 군대 색: 세력 색을 그대로 쓴다. 두 색이 비슷하거나 너무 흐리면 적 쪽을 뚜렷한 색으로 바꾼다
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),far=(a,b)=>{const [p,q]=[a,b].map(rgb);return Math.hypot(...p.map((v,i)=>v-q[i]));},SPARE=['#b3261e','#1f5fae','#c98a14','#2f7d4a','#6b3fa0'];
export const teams=(a,b)=>{const ok=h=>/^#[0-9a-f]{6}$/i.test(h||'');a=ok(a)?a:'#1f5fae';b=ok(b)?b:'#b3261e';return[a,far(a,b)>=95?b:SPARE.slice().sort((p,q)=>far(a,q)-far(a,p))[0]];};
/* 병력 차이를 눈으로 보이게: 화면의 병사 총수는 폰이 감당할 만큼 묶어 두고, 실제 병력 비율보다 조금 더 벌려 나눈다(1만 대 2만이면 1 대 2.3). 큰 싸움일수록 총수도 는다 */
const CROWD=4928,crowd=(a,b)=>{const T=CROWD*clamp(((a+b)/22000)**.35,.5,1.12),p=a**1.2,w=b**1.2,s=clamp(p/Math.max(1,p+w),.18,.82);return[T*s,T*(1-s)];};
/* 적이 크게 많으면 부대도 더 나오고(옆과 뒤), 크게 적으면 줄어든다 */
const EXTRA=[['좌별군','foot','assault',-205,-120],['우별군','foot','assault',205,-120],['후군 좌','foot','reserve',-95,-215],['후군 우','foot','reserve',95,-215]];
const muster=(base,r,fixed)=>{let L=base.units;if(fixed)return L;const more=r<.3?4:r<.56?2:0,cut=r>2.6?2:r>1.7?1:0;
  if(more)L=[...L,...EXTRA.slice(0,more).map(([name,type,duty,x,z])=>({name,type,duty,x,z,gen:{name:name+' 부장',might:72,lead:72,wit:60}}))];
  for(let i=0;i<cut;i++){const j=L.map(u=>u.gen.name!==base.boss&&u.type!=='bow'&&u.duty==='reserve'?2:u.gen.name!==base.boss&&u.type==='foot'?1:0),m=Math.max(...j);if(m)L=L.filter((_,q)=>q!==j.lastIndexOf(m));}return L;};
const POST={'좌익':'좌군','우익':'우군','친위기':'친위 기병','제1군':'중앙군','제2군':'좌군','제3군':'우군','제4군':'별군','본대':'본진','궁병 갑':'좌궁병','궁병 을':'우궁병'},post=n=>{n=n.replace(/^염 /,'');return POST[n]||n;};
const SLOTS=['lh','rh','l','r','b','v','c'];
export class Bridge{
  static get on(){return new URLSearchParams(location.search).get('ext')==='1';}
  constructor(game){this.g=game;this.req=null;this.down=false;
    document.body.classList.add('ext');
    addEventListener('message',e=>{if(e.origin===location.origin&&e.data?.type==='sgtd-battle'&&!this.req)this.open(e.data.req);});
    this.say({type:'sgtd-ready'});}
  say(m){try{parent.postMessage(m,location.origin);}catch{}}
  // 상황 → 전장 자료
  static scene(q){
    const id=(GROUND[q.kind]||GROUND.field)(q),hold=SIEGE.has(q.kind)&&q.ps==='def',base0=hold?{...ALL().siege,units:ALL().pass.units,boss:ALL().pass.boss,woods:[]}:ALL()[id],me=q.my,foe=q.foe,ships=id==='fleet',walls=id==='siege'&&!hold,base={...base0,units:muster(base0,me.troops/Math.max(1,foe.troops),ships||walls||hold)};
    const G=(g,name,slot)=>g?{id:g.img||'',look:look(g),known:1,name:g.name,might:clamp((g.m||60)+4*gear(g,'weapon'),20,110),lead:clamp(g.l||60,20,105),wit:clamp((g.i||60)+3*gear(g,'book'),20,105),note:'함께 싸우는 장수'}:nameless(name,slot);
    // 말이 넉넉하면 센 장수가 기병부터, 적으면 보병 본대부터 맡는다. 궁병대는 지략이 높은 이가 맡는다
    const order=(me.cav??.15)>=.1?SLOTS:['c','l','r','lh','rh','b','v'],NAME={lh:'좌기 부장',rh:'우기 부장',l:'좌군 부장',r:'우군 부장',b:'궁병 부장',v:'예비 부장',c:'중군 부장'},helpers=[...(me.helpers||[])],team={};
    if(helpers.length>=4){const a=helpers.slice(3).sort((p,q)=>(q.i-q.m)-(p.i-p.m))[0];helpers.splice(helpers.indexOf(a),1);team.b=G(a);}
    order.forEach((k,i)=>team[k]??=G(helpers.shift(),NAME[k],i));
    const bossAt=base.units.findIndex(u=>u.gen.name===base.boss),boss=G(foe.general,'적 총대장',9);
    // 적의 이름난 부장들은 기병·보병 부대부터 맡는다
    const led={},rest=[...(foe.helpers||[])];for(const t of['horse','foot','bow'])base.units.forEach((u,i)=>{if(i!==bossAt&&u.type===t&&rest.length)led[i]=G(rest.shift());});
    // 병력: 많은 쪽은 부대가 커지고, 화면의 병사 수는 폰이 감당할 만큼만 둔다. 숫자는 실제 병력으로 보인다
    const sum=L=>L.reduce((s,t)=>s+TYPES[t].size,0),mine=sum(['foot','foot','foot','bow','horse','horse',hold?'bow':'foot']),their=sum(base.units.map(u=>u.type));
    const types=['foot','foot','foot','bow','horse','horse',hold?'bow':'foot'],cv=c=>SIEGE.has(q.kind)?null:c,wm=ratio(types,cv(me.cav)),wf=ratio(base.units.map(u=>u.type),cv(foe.cav)),sea=id==='fleet';
    const ea=sea?null:eliteAt(me.elite),eb=sea?-1:foe.elite?base.units.findIndex((u,i)=>u.type===eliteAt(foe.elite)[1]&&i!==bossAt):-1;
    const r=clamp(me.troops/Math.max(1,foe.troops),.2,5),[fa,fb]=crowd(me.troops,foe.troops),k0=fa/mine,k1=fb/their;
    const over=Math.sqrt(r/((k0*mine)/(k1*their)));      // 화면에 다 담지 못한 병력 차이는 힘으로 반영
    const spirit=s=>(.75+(s.morale??80)/320)*(.86+(s.train??50)/360);
    const add={ambush:[0,-14],fire:[0,-10],charge:[10,0],wall:[10,0]}[q.boost?.tac]||[0,0],tide=q.boost&&!q.boost.mine?[add[1],add[0]]:add;
    const winter=q.season==='겨울'&&id!=='fleet'?{snow:.85,sky:'snow'}:q.season==='가을'&&id!=='fleet'?{sky:id==='pass'?'mountain':id==='flood'?'dusk':'plain'}:{};
    return {...base,...(hold?{hold:400}:{}),...(SIEGE.has(q.kind)?{gate:clamp((q.wall||60)/70,.6,1.5)}:{}),...(id==='reed'||id==='flood'||id==='siege'?{sky:'plain',snow:0,trees:null}:{}),...(id==='fleet'?{sky:'river'}:SKY[q.region]||{}),...winter,...(TREES[q.season]?{trees:TREES[q.season]}:{}),
      ext:q,colors:teams(me.color,foe.color),name:q.title,year:'',level:'',enemy:foe.army||(foe.name?.length<=4?foe.name+'군':'적군'),boss:boss.name,scout:TIP[hold?'keep':id],eflag:foe.flag||'敵',
      power:(walls?.74:ships?.79:.84)*spirit(foe)/over,tide,
      own:{army:me.army||(me.name?.length<=4?me.name+'군':'아군'),flag:me.flag||'漢',lord:G(me.general,'총대장',5),team,k:k0,heads:me.troops/(k0*mine),size:sea?null:wm,elite:ea?{at:ea[0],name:me.elite.n,atk:might(me.elite)}:null,power:spirit(me)*over},
      units:base.units.map((u,i)=>({...u,name:post(u.name),k:k1*(sea?1:wf(u.type)),heads:foe.troops/(k1*their),...(i===eb?{corp:foe.elite.n,atk:might(foe.elite)}:{}),gen:i===bossAt?boss:led[i]||nameless(post(u.name)+' 부장',i+3)}))};
  }
  open(q){this.req=q;const g=this.g,def=Bridge.scene(q),R=document.documentElement.style,deep=h=>'#'+rgb(h).map(v=>Math.round(v*Math.min(1,112/Math.max(1,.3*rgb(h)[0]+.59*rgb(h)[1]+.11*rgb(h)[2]))).toString(16).padStart(2,'0')).join('');R.setProperty('--a',deep(def.colors[0]));R.setProperty('--b',deep(def.colors[1]));document.getElementById('title').hidden=true;g.state='plan';g.plan.open(def);}
  begun(b){b.bus.on('heroDown',()=>this.down=true);const [a,e]=b.def.tide||[0,0];for(const u of b.units)u.shake(u.side.i?-e:-a);
    const T={ambush:'매복',fire:'화공',charge:'돌격',wall:'방진'}[this.req.boost?.tac];if(T)b.bus.emit('log',{side:b.sides[this.req.boost.mine?0:1],text:`${T} 계책이 통했다! ${this.req.boost.mine?'아군':'적군'}의 기세가 오른다.`,hot:1});}
  result(b,r){const loss=i=>{const L=b.units.filter(u=>u.side.i===i),s=L.reduce((t,u)=>t+u.start,0),n=L.reduce((t,u)=>t+Math.max(0,u.n),0);return clamp(1-n/Math.max(1,s),0,1);};
    return {win:!!r.win,why:r.why,t:Math.round(b.time),myLossR:loss(0),foeLossR:loss(1),heroDown:this.down,foeGeneralDown:!b.boss?.officer.alive,battleId:this.req.battleId};}
  leave(b,r){const res=this.result(b,r);this.g.close();this.say({type:'sgtd-result',res});}
}
const gear=(g,slot)=>(g.gear||[]).filter(x=>x.slot===slot).reduce((s,x)=>s+(x.p||0),0);
