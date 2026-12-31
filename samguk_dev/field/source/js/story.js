import {CAMPAIGN,ORDERS,GENERALS,FOES,SCENES} from './data.js';
import {sceneUrl} from './scenes.js';
import {chronicle} from './chapters.js';
export const portrait=i=>'<i class="portrait" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%"></i>';
// 이름으로 얼굴을 고른다(적장은 foes.webp)
export const faceOf=who=>{const f=FOES.indexOf(who);if(f>=0)return portrait(f).replace('"portrait"','"portrait foe"');const g=GENERALS.findIndex(g=>g.name===who);return portrait(who==='소하'?7:g<0?8:g);};
import {BATTLES, VOYAGE} from './data.js';
import {landscape} from './shore.js';

const fresh=()=>({page:0,choices:[],wins:[]});
const last=12;
const id='sgtd_field_voyage2';
export function valid(s){
  return s && Number.isInteger(s.page)&&s.page>=0&&s.page<=last&&
    Array.isArray(s.choices)&&s.choices.length===Math.floor((s.page+1)/3)&&s.choices.every(x=>x===0||x===1)&&
    Array.isArray(s.wins)&&s.wins.length===Math.floor(s.page/3)&&s.wins.every(x=>typeof x==='boolean');
}
export const scene=chronicle;
export function legacyScene(s){
  const [people,letter,list]=s.choices.map(x=>x===0),[reed,wood,final]=s.wins;
  const chapter=Math.floor(s.page/3);
  const victory=s.wins.filter(Boolean).length;
  const home=Number(people)+Number(letter)+Number(list);
  const ending=final&&home>=2?'두 기슭의 나루':final?'이름 없는 항로':'등불이 되는 집';
  const pages=[
    ['빈 배 한 척','해국과 염국이 강을 국경으로 삼던 해, 양쪽 나루의 배를 모조리 불태우라는 왕명이 왔다. 그날 밤, 불탄 나루에 빈 배 한 척이 돌아왔다.',
      '배 밑바닥에 작은 글씨가 새겨져 있었다.','“아버지, 배를 세 번 두드리세요. 제가 마중 나갈게요.”','나룻집 딸 소하',
      '배를 태웠다는 보고서 맨 아래에는 우리 중앙군 부장 백도진의 이름이 있었다.'],
    ['마지막 뱃길','새벽이면 곽염의 군대가 갈대벌에 닿는다. 건널 차례를 기다리는 열두 집과 겨울 군량이 강변에 남았다.',
      '백도진이 빈 배의 밧줄을 풀었다.','“제가 한 척을 숨겼습니다. 강 건너에도 돌아올 우리 식구가 있습니다. 벌은 강을 건넌 뒤에 받겠습니다.”','백도진',
      '배는 한 번만 더 뜰 수 있다. 남은 사람은 밤새 고갯길을 걸어야 한다.'],
    ['갈대가 눕는 쪽',people?'아이들이 군량 자루를 내려놓은 자리에 웅크리고 앉았다. 소하는 맨 끝에 올라서도 강 건너만 바라봤다.':'기병이 곡식을 날랐다. 소하는 고갯길로 접어들기 전에 빈 노 하나를 갈대 사이에 꽂았다.',
      '백도진이 중앙군의 방패를 벌판에 세웠다.','“갈대가 우리 쪽으로 눕거든 적이 온 겁니다. 제가 붙들겠습니다. 그때 옆을 쳐 주십시오.”','백도진',
      '강변을 떠나는 마지막 행렬의 뒤를 지켜야 한다.'],
    ['국을 끓이는 날',reed?'갈대벌을 지켜 낸 뒤 두 번째 봄. 나루터 주막이 다시 문을 열었다.':'갈대벌을 내준 뒤 두 번째 봄. 산등성이의 피란촌에도 작은 주막이 생겼다.',
      people?'그날 배에 탔던 열두 집이 솥 하나씩을 내놓았다.':'고개를 넘은 열두 집이 그날 지켜 낸 군량으로 첫 국을 끓였다.',
      '“장군님, 오늘은 몇 분이세요? 병사 말고요. 같이 밥 먹을 사람요.”','소하',
      '백도진은 한참 손가락을 꼽다가 피식 웃었다. 그때 옆방의 염군 포로가 빈 사발을 세 번 두드렸다.'],
    ['사발 밑의 편지','포로는 소하의 아버지와 같은 배를 몰던 사공이었다. 그가 내민 기름종이에는 강을 건너다 헤어진 사람들의 이름이 양쪽 나라 글로 빼곡했다.',
      '맨 아래, 아직 마르지 않은 먹으로 한 줄이 적혀 있었다.','“소하야. 국은 좀 싱겁게 끓여라. 아비가 이제 짠 걸 못 먹는다.”','편지의 끝',
      '포로는 해 지기 전 숲으로 돌아가야 답장을 전할 수 있다고 했다. 한설기는 명단 옆의 작은 숫자가 적의 출발 시각일지도 모른다고 했다.'],
    ['숲에서 온 답',letter?'포로를 놓아준 이튿날, 소하가 빈 사발을 들고 왔다. 바닥에 숯으로 그린 샛길이 세 갈래였다.':'밤새 두 장부를 포개 보니 배가 뜨는 시각과 적 기병이 숲을 지나는 시각이 맞아떨어졌다. 사공은 날이 밝아 풀려났다.',
      '세 길은 모두 우리 궁병대 뒤에서 만났다.','“먼저 지나가는 말은 그냥 보내세요. 뒤따르는 놈들이 활을 꺼내는 순간이 우리 차례입니다.”','윤해솔',
      '사공현의 기병이 양쪽 숲으로 돈다. 궁병을 지킬 부대를 남겨 두자.'],
    ['배 짓는 겨울',wood?'검은숲 길을 지킨 뒤 세 해가 흘렀다. 숲 아래에 조선소가 들어섰다.':'검은숲에서 밀려난 뒤 세 해가 흘렀다. 사람들은 산 너머 폐가의 서까래로 배를 지었다.',
      letter?'답장이 오가며 명단은 책 한 권이 됐다.':'사공은 뒤늦게 답장을 전했다. 장부의 숫자 옆에 가족들이 보낸 안부가 쌓였다.',
      '“그때 배 한 척을 감춘 건 나도 강을 건너 도망칠 생각이었기 때문입니다. 그런데 그 애가 내게 노를 맡기더군요.”','백도진',
      '그가 내민 노에는 소하의 글씨가 남아 있었다. ‘돌아올 사람 몫.’'],
    ['두 나라의 이름','염 연합군 총대장 척발운이 나루를 봉쇄했다. 해국 조정도 강을 오간 자를 잡아들이려 명단을 요구했다.',
      '소하가 책 한 권과 먹을 갈아 놓은 벼루를 내밀었다.','“이름이 보여야 서로 찾을 수 있어요. 하지만 관군도 그 이름을 읽겠지요.”','소하',
      '첫 장에 소하의 아버지와 백도진의 이름이 나란히 적혀 있다.'],
    ['천 리의 깃발',list?'두 나루에 명단이 걸렸다. 자기 이름을 찾은 사람들이 집집마다 등잔을 내걸었다. 관군도 불빛을 따라 움직였다.':'소하가 이름 위에 먹을 칠했다. 종이를 등불에 비추자 두꺼운 먹선 사이로 배가 다닐 물길만 남았다.',
      '강물이 얼기 전에 척발운의 본대를 무너뜨려야 한다.','“오늘은 제가 돌아올 차례입니다. 강가에 국 한 그릇만 남겨 주십시오.”','백도진',
      '적은 아홉 부대다. 앞줄에 전군을 묶어 두지 말고 본대를 노릴 길을 열자.'],
    [ending,final?'척발운의 깃발이 사라지고 얼음이 풀렸다.': '척발운은 나루를 차지했다. 큰 배가 다니던 물길에는 쇠사슬이 걸렸다.',
      !final?'소하는 높은 집부터 차례로 불을 켜 작은 배들이 돌아올 샛길을 냈다.':home>=2?'두 나라의 사공들이 강 한가운데서 노를 맞바꿨다. 이제 누구든 한쪽에서 배를 띄우면 반대쪽에서 마중을 나왔다.':'공식 나루는 군량선만 오갔다. 밤마다 작은 배 한 척이 명부에도 없는 사람들을 건넸다.',
      letter?'“싱겁게 끓였다더니, 이건 그냥 물이잖니.”':'“미안하다. 답장이 늦어서 네가 나를 잊은 줄 알았다.”','똑, 똑, 똑. 문밖에서 들려온 아버지의 목소리',
      (list?'백도진은 명단을 걸었던 일을 증언하러 도성으로 떠났다.':'백도진은 이름을 묻지 않는 뱃사공이 됐다.')+' 그날 주막에서 소하는 처음으로 국을 한 그릇도 남기지 않았다.']
  ];
  return {lines:pages[s.page],chapter,victory};
}

export class Story {
  constructor(game){
    this.game=game;
    this.root=document.getElementById('story');
    try{const v=JSON.parse(localStorage.getItem(id));if(valid(v))this.s=v;}catch{}
    this.menu();
  }
  menu(){
    if(this.legacy)this.s=this.current;this.active=false;this.legacy=false;
    const box=document.getElementById('voyage');
    const s=this.s;
    box.innerHTML='<button class="main" id="continueStory"><small>이야기 원정</small><b>돌아오는 배</b><span></span></button>';
    const j=this.game.journey,old=s?.page>0;box.querySelector('span').textContent=!old?j.label:s.page===last?'결말 다시 보기 →':'이어하기 · '+scene(s).lines[0]+' →';
    try{const old=JSON.parse(localStorage.getItem('sgtd_field_voyage1'));if(valid(old)&&old.page<=9){
      const back=document.createElement('button');back.textContent='이전 원정';back.onclick=()=>{this.current=this.s;this.s=old;this.legacy=true;this.show();};box.append(back);
    }}catch{}
    box.firstChild.onclick=()=>{if(!old){j.play();return;}this.show();};
    if(old||j.s){
      const reset=document.createElement('button');reset.textContent='처음부터';
      reset.onclick=()=>{if(!reset.sure){reset.sure=true;reset.textContent='기록 지우고 처음부터?';setTimeout(()=>{reset.sure=false;reset.textContent='처음부터';},4000);return;}
        this.s=null;try{localStorage.removeItem(id);}catch{}j.reset();j.play();};
      box.append(reset);
    }
  }
  save(){try{localStorage.setItem(this.legacy?'sgtd_field_voyage1':id,JSON.stringify(this.s));return true;}catch{return false;}}
  general(u){
    if(!this.active)return u.general;
    const c=this.choice;
    return c.skill&&u.type===c.type?{...u.general,[c.skill]:u.general[c.skill]+c.bonus}:u.general;
  }
  apply(b){
    if(!this.active)return;
    const c=this.choice;
    if(c.gate)b.mission.gate-=c.gate;
    if(c.morale)for(const u of b.units)if(!u.side.i&&(!c.type||u.kind===c.type))u.cheer(c.morale);
  }
  get choice(){const i=Math.floor(this.s.page/3);return (this.legacy?VOYAGE:ORDERS)[i][this.s.choices[i]];}
  advance(win){this.s.wins.push(win);this.s.page++;this.show();}
  show(){
    this.active=true;
    const g=this.game,s=this.s,R=this.root,{lines:[name,a,b,q,who,end],chapter:i,victory}=(this.legacy?legacyScene:scene)(s);
    g.state='story';g.snd.crowd(0,0);
    for(const k of ['title','res','plan','hud','cap','skip'])document.getElementById(k).hidden=true;
    const battles=this.legacy?BATTLES:CAMPAIGN,done=s.page===battles.length*3,mode=s.page%3,def=battles[i];
    const face=who==='소하'?7:Math.max(0,GENERALS.find(g=>g.name===who)?.id.slice(1)-1||0);
    const portraitId=GENERALS.some(g=>g.name===who)||who==='소하'?face:8;
    R.hidden=false;R.scrollTop=0;
    R.innerHTML=`<article><header><button>‹ 첫 화면</button><strong>돌아오는 배</strong><small>${this.save()?'자동 저장됨':'저장 불가'}</small></header>
    <canvas width="1200" height="360" aria-hidden="true"></canvas>
    <div class="sheet"><div class="stamp">${done?'종장　·　'+victory+'승 '+(battles.length-victory)+'패':'제'+(i+1)+'장　·　'+def.year+'　/　'+def.name}</div>
    <h2>${name}</h2><p>${a}</p><p>${b}</p><blockquote>${portrait(portraitId)}<div>${q}<cite>${who}</cite></div></blockquote><p>${end}</p>
    <div class="answers"></div><details><summary>원정 일지　·　${s.choices.length}개의 결정</summary>
    ${s.choices.map((n,j)=>`<p><b>${battles[j].name} · ${j<s.wins.length?s.wins[j]?'승전':'패전':'출진 전'}</b><br>${(this.legacy?VOYAGE:ORDERS)[j][n].label}</p>`).join('')||'<p>선택과 전투 결과가 이곳에 기록됩니다.</p>'}</details></div></article>`;
    {const c=R.querySelector('canvas'),pic=this.legacy?null:sceneUrl(SCENES.pages[s.page]);if(pic){const m=new Image();m.className=c.className;m.alt='';m.src=pic;c.replaceWith(m);}else try{c.getContext('2d').drawImage(g.scenePicture(battles[Math.min(i,battles.length-1)],done),0,0,c.width,c.height);}catch(e){landscape(c,Math.min(i,3),done);}}
    const home=()=>{R.hidden=true;g.toTitle();};
    R.querySelector('header button').onclick=home;
    const add=(title,hint,action)=>{const btn=document.createElement('button');btn.innerHTML='<b>'+title+'</b>'+(hint?'<small>'+hint+'</small>':'');btn.onclick=action;R.querySelector('.answers').append(btn);};
    if(done)add('첫 화면으로','원정 완료 · 결말은 다시 볼 수 있습니다',home);
    else if(mode===1)(this.legacy?VOYAGE:ORDERS)[i].forEach((c,n)=>add(c.label,c.hint,()=>{s.choices.push(n);s.page++;this.show();}));
    else if(mode===2)add('작전 회의로 →',this.choice.hint,()=>{R.hidden=true;g.state='plan';g.plan.open(def);});
    else add('다음 장면 →','',()=>{s.page++;this.show();});
  }
}
