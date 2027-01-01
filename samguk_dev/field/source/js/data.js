// 밸런스·장수·전투 데이터 표. 숫자만 바꿔도 게임이 달라진다. (이름은 모두 새로 지은 가상 인물·나라)
export const MEN_PER_FIGURE = 10;            // 화면의 병사 1명 = 실제 10명
export const HILL = 262;                      // 지휘 언덕의 위치
// 받침에 맞는 조사 붙이기
export const J=(w,a,b)=>w+((w.charCodeAt(w.length-1)-44032)%28?a:b);
export const FIELD = { x: 300, zMin: -270, zMax: 215 };

export const TYPES = {
  foot:  { name:'보병', size:416, files:32, sp:2.0, walk:3.8,run:6.6,turn:.7, atk:1.0, def:1.0,  melt:4,  charge:1.5, range:0 },
  horse: { name:'기병', size:240, files:24, sp:3.2, walk:6.4,run:11.8,turn:1.1,atk:1.25,def:.95, melt:10, charge:2.6, range:0 },
  bow:   { name:'궁병', size:320, files:40, sp:2.2, walk:3.8,run:6.2,  turn:.8, atk:.45, def:.75, melt:3,  charge:1,   range:165 },
};

export const COMBAT = {
  killRate:1.15, side:1.5, rear:2.1, sideAngle:1.05, rearAngle:2.2, chargeTime:5, chargeShock:9,
  braceVsHorse:.55, horseVsBow:1.9, volleyEvery:3, volleyKills:2.6, flight:1.7,
  moralePerLoss:52, fightDrain:.06, sideDrain:.38, rest:.9, routAt:16, allyRoutHit:5, officerHit:26,
  forestDef:1.2, forestHorse:.6, highGround:.012, dusk:1200, breakRatio:.3,
};

export const MENTALITY = {
  safe: { name:'신중', atk:.9,  def:1.14, run:.92 },
  even: { name:'균형', atk:1,   def:1,    run:1 },
  bold: { name:'공세', atk:1.15,def:.9,   run:1.1 },
};
export const SHOUTS = {
  cheer:{ name:'독려하라', hint:'전군 사기 상승',     morale:9, atk:1,   def:1,    time:0,  cd:35, say:'물러서지 마라! 우리가 이긴다!' },
  allin:{ name:'총공격',   hint:'전군 진격 · 20초 강화',   morale:3, atk:1.28,def:.92,  time:20, cd:50, say:'지금이다! 전군, 밀어붙여라!' },
  firm: { name:'버텨라',   hint:'20초간 방어 강화',   morale:3, atk:.92, def:1.32, time:20, cd:50, say:'방패를 붙여라! 한 걸음도 내주지 마라!' },
};

// 부대 지시(위임 시 부장이 스스로 따르는 방침)
export const DUTIES = {
  assault:{ name:'정면 돌파', desc:'앞의 적을 찾아 스스로 밀고 나간다.' },
  hold:   { name:'전선 유지', desc:'자리를 지키며 다가오는 적만 막는다. 기병 돌격에 강하다.' },
  flank:  { name:'측면 우회', desc:'바깥으로 돌아 적의 옆과 뒤를 친다.' },
  reserve:{ name:'예비 대기', desc:'뒤에서 기다리다 무너지는 아군을 구하러 간다.' },
  shoot:  { bow:true, name:'원거리 사격', desc:'사거리 안에서 쏘고, 적이 붙으면 물러난다. (궁병 전용)' },
};

export const GENERALS = [
  { id:'g1', name:'서강율', might:91, lead:78, wit:52, note:'앞장서는 맹장' },
  { id:'g2', name:'백도진', might:70, lead:90, wit:76, note:'흔들리지 않는 방패' },
  { id:'g3', name:'한설기', might:76, lead:74, wit:85, note:'기습의 명수' },
  { id:'g4', name:'마태룡', might:86, lead:70, wit:58, note:'질주하는 기병장' },
  { id:'g5', name:'윤해솔', might:55, lead:80, wit:92, note:'바람을 읽는 궁장' },
  { id:'g6', name:'진무헌', might:80, lead:83, wit:64, note:'노련한 백전노장' },
  { id:'g7', name:'오경담', might:72, lead:71, wit:71, note:'성실한 신예' },
];

export const ROSTER = [
  { id:'c',  name:'중앙군', type:'foot',  gen:'g2', duty:'hold' },
  { id:'l',  name:'좌군',   type:'foot',  gen:'g6', duty:'assault' },
  { id:'r',  name:'우군',   type:'foot',  gen:'g1', duty:'assault' },
  { id:'b',  name:'궁병대', type:'bow',   gen:'g5', duty:'shoot' },
  { id:'lh', name:'좌기병', type:'horse', gen:'g3', duty:'flank' },
  { id:'rh', name:'우기병', type:'horse', gen:'g4', duty:'flank' },
  { id:'v',  name:'예비군', type:'foot',  gen:'g7', duty:'reserve' },
];

export const FORMATIONS = {
  wing: { name:'학익진', desc:'양 날개를 앞으로 벌려 감싼다', pos:{ c:[0,122], l:[-80,112], r:[80,112], b:[0,158], lh:[-185,100], rh:[185,100], v:[0,192] } },
  wedge:{ name:'어린진', desc:'중앙을 뾰족하게 모아 뚫는다', pos:{ c:[0,88], l:[-62,122], r:[62,122], b:[0,162], lh:[-150,150], rh:[150,150], v:[0,196] } },
  line: { name:'횡진',   desc:'나란히 서서 전선을 넓게 막는다', pos:{ c:[0,112], l:[-78,112], r:[78,112], b:[0,150], lh:[-168,130], rh:[168,130], v:[0,188] } },
  wall: { name:'방원진', desc:'서로 붙어 적의 우회를 막는다', pos:{ c:[0,120], l:[-72,140], r:[72,140], b:[0,160], lh:[-130,178], rh:[130,178], v:[0,198] } },
};

const E = (name,type,gen,might,lead,duty,x,z)=>({name,type,gen:{name:gen,might,lead,wit:70},duty,x,z});
import {dress} from './three.js';
const BASE = [
  { id:'reed', name:'갈대벌 회전', level:'쉬움', year:'천무 3년 가을', enemy:'염군', mental:'bold', power:.74,
    boss:'곽염', scout:'성급한 장수입니다. 전군이 정면으로만 밀고 들어옵니다. 중앙이 버티는 동안 기병으로 옆을 치십시오.',
    knolls:[[-190,-10,55,10],[200,40,60,9]], woods:[[-250,-120,45],[255,-70,50],[-255,120,40]],
    units:[ E('염 중앙군','foot','곽염',84,80,'assault',0,-110), E('염 좌익','foot','도청해',74,70,'assault',84,-112), E('염 우익','foot','석반',70,72,'assault',-84,-112),
      E('염 궁병','bow','노휘',52,70,'shoot',0,-150), E('염 기병','horse','장백호',85,72,'assault',175,-120), E('염 후군','foot','여단',68,66,'assault',0,-195) ] },
  { id:'pass', name:'검은숲 대치', level:'보통', year:'천무 5년 봄', enemy:'염군', mental:'even', power:.84,
    boss:'사공현', scout:'기병이 셋이나 됩니다. 숲 뒤로 크게 돌아 우리 궁병을 노릴 것입니다. 양 날개에 막을 부대를 두십시오.',
    knolls:[[0,-120,80,14],[-150,60,50,8]], woods:[[-215,-30,55],[215,-20,55],[120,20,30],[-120,-40,28]],
    units:[ E('염 중앙군','foot','사공현',82,90,'hold',0,-120), E('염 좌익','foot','도청해',76,76,'assault',84,-112), E('염 우익','foot','석반',74,76,'assault',-84,-112),
      E('염 궁병','bow','노휘',56,78,'shoot',0,-160), E('염 좌기병','horse','장백호',88,80,'flank',190,-130), E('염 우기병','horse','우문척',84,78,'flank',-190,-130),
      E('염 친위기','horse','감소룡',90,80,'reserve',0,-205) ] },
  { id:'flood', name:'천 리의 깃발', level:'어려움', year:'천무 8년 겨울', enemy:'염 연합군', mental:'even', power:.6,
    boss:'척발운', scout:'적은 아홉 부대, 우리보다 훨씬 많습니다. 정면 승부는 피하고, 총대장 척발운의 본대를 직접 무너뜨려야 합니다.',
    knolls:[[-90,30,60,12],[110,30,60,12]], woods:[[-265,-20,40],[265,-20,40],[0,-60,30]],
    units:[ E('염 제1군','foot','도청해',78,78,'assault',0,-105), E('염 제2군','foot','석반',76,78,'assault',84,-108), E('염 제3군','foot','여단',74,76,'assault',-84,-108),
      E('염 제4군','foot','북리강',80,76,'assault',168,-125), E('염 궁병 갑','bow','노휘',58,78,'shoot',-55,-150), E('염 궁병 을','bow','신해',55,74,'shoot',55,-150),
      E('염 좌기병','horse','장백호',88,80,'flank',225,-150), E('염 우기병','horse','우문척',86,78,'flank',-190,-130), E('염 본대','foot','척발운',94,92,'hold',0,-215) ] },
];

// 원정 전용. skill은 이번 전투의 부대에 배속된 부장에게 적용한다.
export const VOYAGE = [
  [
    {label:'피란민을 먼저 건너게 하라', hint:'가족을 보낸 보병의 사기 +6',type:'foot',morale:6},
    {label:'군량을 싣고 기병을 호위로 붙여라', hint:'기병장 무력 +8 · 피란민은 산길로 이동',type:'horse',skill:'might',bonus:8}
  ],
  [
    {label:'포로를 풀어 답장을 전하게 하라',hint:'나루의 뱃사공들이 숲길을 알려 줌 · 궁병장 지략 +10',type:'bow',skill:'wit',bonus:10},
    {label:'포로를 보호하고 장부를 대조하라',hint:'적 기병의 이동 경로 확인 · 보병장 통솔 +6',type:'foot',skill:'lead',bonus:6}
  ],
  [
    {label:'양쪽 나루에 명단을 걸어라',hint:'강 건너 가족의 생사를 확인함 · 전군 사기 +5',morale:5},
    {label:'이름을 지우고 뱃길만 남겨라',hint:'길잡이의 신분을 숨겨 야습 준비 · 기병장 무력 +10',type:'horse',skill:'might',bonus:10}
  ]
];

// 제2판 원정. 기존 단판의 부대 자료는 복사한 뒤 전장에 맞게 재배치한다.
export const FRONT={bridge:138,span:44,river:40,fordTime:12,fordLine:-53,
  throat:86,lip:27,hold:150,exit:125,gateZ:-64,gateHP:78,reach:67,limit:430,
  withdraw:.4,current:1.1,navalLimit:380,lead:1.16};
export const FLEET=['중앙선단','좌익선단','우익선단','궁선대','좌쾌선','우쾌선','후위선단'];
export const SHIPS={foot:'전선',horse:'쾌선',bow:'궁선'};
const copy=(i,map)=>BASE[i].units.map((u,j)=>({...u,...map(j,u)}));
const CAMPAIGN0=[
 {...BASE[0],id:'river',power:.59,name:'두 다리의 새벽',level:'도하전',woods:[[-230,130,35],[228,-175,37]],knolls:[],
 scout:'강을 건널 곳은 두 다리뿐입니다. 좌우로 나누어 돌격하거나 한쪽에 힘을 모으십시오. 북안에 두 부대를 12초 유지하거나 적 전열을 무너뜨리면 승리합니다.',
 units:copy(0,(j,u)=>({x:[-135,135,55,-112,198,-200][j],duty:j===3?'shoot':j<2?'hold':'assault'}))},
 {...BASE[1],id:'gorge',name:'바늘목의 수레',level:'협곡 방어',knolls:[],woods:[[-230,-170,31],[238,150,38]],
 scout:'절벽 사이의 좁은 통로를 지키십시오. 적 한 부대라도 남쪽 수레 선에 닿으면 패합니다. 150초를 버티거나 적 전열을 무너뜨리십시오.',
 units:copy(1,(j,u)=>({duty:j===3?'shoot':'assault',x:[0,85,-85,0,158,-158,0][j]}))},
 {...BASE[1],id:'siege',name:'수문성의 종',year:'천무 7년 늦여름',level:'공성전',boss:'도청해',power:.48,woods:[[-245,80,36],[230,95,35]],knolls:[],
 scout:'성벽의 궁병은 아군 궁병으로 견제하십시오. 개전 9초 뒤 출격문이 잠시 열립니다. 보병의 성내 진입으로 돌파하거나 빗장을 부수고 7분 내 안뜰을 8초간 점령하십시오.',
 units:[...copy(1,(j,u)=>({x:[-70,0,70,-95,185,-185,95][j],z:[-12,-40,-12,-64,-25,-25,-64][j],type:j===6?'bow':u.type,duty:j===3||j===6?'shoot':j===1?'hold':'assault'})),E('성내 친위대','foot','윤경',78,72,'hold',0,-154),E('출격대','foot','나운',66,60,'assault',0,-98)]},
 {...BASE[2],id:'fleet',name:'등불의 해협',level:'함대전',woods:[],knolls:[],power:.36,
 scout:'380초 안에 척발운의 기함을 패주시키거나 병력을 40% 이하로 줄이십시오. 중앙선단을 잃으면 패합니다. 물살이 동쪽으로 흐릅니다. 쾌선을 서쪽으로 돌려 적의 뒤를 치십시오.',
 units:copy(2,(j,u)=>({name:['염 1선단','염 2선단','염 3선단','염 4선단','염 궁선 갑','염 궁선 을','염 좌쾌선','염 우쾌선','염 기함'][j],z:j===8?-175:u.z}))}
];
export const ORDERS=[...VOYAGE.slice(0,2),[
 {label:'옥문 열쇠를 가진 문지기와 거래한다',hint:'성문 빗장 일부 해체 · 내구도 25 감소',gate:25},
 {label:'종을 쳐 성 안의 가족부터 대피시킨다',hint:'탈출한 이들이 방패를 보탬 · 보병장 통솔 +9',type:'foot',skill:'lead',bonus:9}
],VOYAGE[2].map((o,i)=>i?{...o,hint:'물길을 따라 기습 · 쾌선장 무력 +10'}:o)];

export const ACTION={boardDelay:2.6,boardingPower:1.26,shipGap:31,gateSpeed:.65,sortie:9,close:19,
 gateLane:16,yard:-147,occupy:8,wallY:21,reinforce:42};
const RAIDS0=[
 {id:'patrol',name:'나루의 척후대',year:'천무 2년 초여름',level:'척후전 · 80명',enemy:'염군',mental:'even',power:.73,boss:'두환',detachment:['l','b'],size:40,
 scout:'보병 40명과 궁병 40명입니다. 적 척후대가 숲을 넘기 전에 적장 두환의 부대를 격파하십시오.',
 woods:[[-82,-5,39],[78,25,42]],knolls:[[0,20,48,9]],
 units:[E('염 척후','foot','두환',73,68,'assault',-22,-99),E('염 궁수','bow','성진',62,68,'shoot',31,-130)]},
 {id:'raid',name:'밤길의 군량 수레',year:'천무 4년 초가을',level:'습격전 · 360명',enemy:'염군',mental:'safe',power:.75,boss:'이겸',detachment:['c','lh','rh'],size:120,
 scout:'적 호위대가 지키는 군량 수레까지 한 부대를 보내 6초간 확보하십시오. 230초 뒤 적 지원군이 도착합니다.',
 woods:[[-151,10,45],[165,-26,55]],knolls:[[-67,-50,48,11]],
 units:[E('염 호위','foot','이겸',76,71,'hold',0,-125),E('염 창병','foot','민유',75,62,'assault',-65,-81),E('염 궁수','bow','성진',62,68,'shoot',66,-95)]}
];
// 원정 1~3막 전용 조정(단판 수치는 그대로)
export const ACT={drill:{power:.8},patrol:{power:.66},river:{power:.78,ford:{units:3,time:25},
 scout:'강을 건널 곳은 두 다리뿐입니다. 북쪽 강가에 세 부대를 25초 유지하거나 적 전열을 무너뜨리면 승리합니다. 한쪽 다리로만 몰리면 뒤엉킵니다.'}};
export const RAIDGOAL={z:-165,r:33,hold:6,limit:230};

// v6 근접 관전. 전투 결과는 계속 부대 단위에서 산출한다.
export const DRILL={
 id:'spar',name:'솔바람 훈련장',year:'천무 2년 봄',level:'검방 훈련 · 10 대 10',enemy:'홍대',boss:'정류',mental:'even',power:.94,
 detachment:['c'],size:10,woods:[[-16,76,8],[18,62,10],[8,43,7],[-10,96,8]],knolls:[],
 scout:'지휘관은 훈련장 밖에서 지시합니다. 제자리에서 받아내거나 총공격으로 선수를 치세요.',
 units:[E('홍대','foot','정류',81,83,'assault',0,61)]
};
export const CLOSE={start:85,walk:2.05,run:4.45,reach:1.66,cycle:2.34,loss:.155,
 fall:1.05,range:38,mobile:32,desktop:64,files:5};

// 걸음: 그림의 보폭(한 바퀴에 나아가는 거리)과 실제 이동을 맞춘다
// 백병전 동작: 앞 두 줄/뒷줄/훈련장의 1초당 공격 시작 빈도, 이 속도보다 느리면 공격, 공격 중 발걸음 비율
export const STRIKE={front:3.4,back:1.7,drill:2,speed:{foot:1.6,horse:5},root:.15,slash:.55,charge:75,
  reach:{foot:1.5,spear:2.1,horse:2.7,bow:1.5},seek:{foot:13,horse:22,bow:7},leash:{foot:9,horse:15,bow:5},near:1.3,gap:{foot:1.15,horse:2.5,bow:1.15},run:{foot:4.2,horse:8,bow:4.2},ranks:5};   // 무기 거리, 적을 찾는 거리, 제자리에서 벗어나는 한도, 공격 여유, 달려드는 속도, 나서는 줄 수
export const GAIT={foot:v=>Math.min(3.4,Math.max(2.4,1.6+.45*v)),horse:v=>Math.min(5.4,Math.max(3.4,2.6+.2*v)),moving:.85};
// 병종 상성(창은 기병에 강하다)
export const EDGE={spearVsHorse:1.35,horseVsSpear:.7};
// 전군 작전 카드
export const PLANS={
  center:{name:'중앙 돌파',hint:'보병이 한가운데로 밀고, 기병은 적 기병을 막음',say:'중앙을 뚫는다! 보병은 나를 따르라!'},
  pincer:{name:'양익 포위',hint:'보병이 붙잡는 동안 기병이 양옆을 돌아 뒤를 침',say:'날개를 펼쳐라! 적의 뒤를 친다!'},
  counter:{name:'버티고 역습',hint:'막아서 지치게 한 뒤 때가 되면 스스로 총공격',say:'버텨라! 신호가 오면 한꺼번에 몰아친다!'},
  wait:{name:'전군 대기',hint:'그 자리에 멈춤. 덤비는 적만 상대',say:'멈춰라! 명령을 기다려라!'},
};

// 얼굴 그림 자리(foes.webp 3×3)와 적장의 말
export const FOES=['곽염','도청해','장백호','사공현','척발운','두환','이겸','노휘','석반'];
export const TAUNTS={
  안량:{open:'하북의 안량이다! 나와 겨룰 자가 있느냐!',duel:'네가 대장이냐. 단칼에 끝내 주마!',low:'물러서지 마라! 물러서는 놈부터 벤다!'},
  하후연:{open:'늙은 장수를 앞세웠군. 단숨에 밀어 주마!',duel:'좋다, 직접 상대하지!',low:'목책을 다시 세워라! 버텨야 한다!'},
  사마의:{open:'서두를 것 없다. 저들은 군량이 먼저 떨어진다.',duel:'여기까지 들어오다니, 대담하군.',low:'…이 또한 계책이었나. 진을 물려라!'},
  마초:{open:'서량의 창맛을 보여 주마!',duel:'오늘 이 원수를 갚겠다!',low:'말머리를 돌리지 마라! 끝까지 간다!'},
  조조:{open:'천하의 영웅이 누구인지 오늘 가려 보자.',duel:'그대의 담력은 인정하지.',low:'이 조조가 이런 곳에서 막히다니…!'},
  여포:{open:'하비성은 떨어지지 않는다. 누구든 오너라!',duel:'나 여포와 겨루겠다고? 하하하!',low:'적토마를 가져와라! 내가 직접 나간다!'},
  순우경:{open:'누, 누구냐! 군량을 지켜라!',duel:'이, 이놈이 감히!',low:'원군은 아직이냐! 버텨라!'}
};
// 이야기 그림(scenes/): 원정 1~3막과 그 뒤 쪽마다 쓰는 장면
export const SCENES={acts:['drill','boat','bridge'],pages:['boat','bridge','bridge','letter','letter','gorge','boat','siege','siege','sea','sea','sea','home']};

// 나무·소품 그림 자리(trees.webp 8칸×2줄, art.py)
export const PLANT={oak:0,birch:1,pine:2,fir:3,grass:4,bush:5,reed:6,boulder:7,tent:8,drum:9,rack:10,fence:11,crates:12,ram:13,catapult:14,tower:15,bamboo:16,deadtree:17,jungle:18,snowpine:19,ladder:20,cauldron:21,cart:22,watchtower:23,hut:24,logs:25};
// 진영과 공성 장비 배치: [종류, x, z, 크기]. 부대가 지나는 길은 비워 둔다
const camp=(z,s)=>[['watchtower',-172,z-14*s,20],['watchtower',172,z-14*s,20],...[-200,-186,186,200].map(x=>['fence',x,z-16*s,7])].concat([-150,-118,-84,84,118,150].map((x,i)=>['tent',x,z-(i%2)*8*s,15]).concat([['drum',-60,z-4*s,6],['drum',60,z-4*s,6],['crates',-102,z-9*s,4.2],['crates',134,z-8*s,4.2],['rack',-134,z-9*s,6],['rack',102,z-8*s,6]]));
export const PROPS_AT={
  field:[...camp(236,1),...camp(-262,-1)],
  siege:[...camp(236,1),['catapult',-120,64,21],['catapult',128,70,21],['tower',74,52,30],['tower',-190,40,30],['ladder',-62,-44,24],['ladder',-104,-44,24],['ladder',58,-44,24],['ladder',112,-44,24],['logs',-90,58,4.5],['cart',96,96,5]],
  keep:[...camp(-262,-1),['catapult',-120,-78,21],['catapult',124,-86,21],['tower',70,22,30],['tower',-150,16,30],['ladder',-62,33,24],['ladder',-104,33,24],['ladder',112,33,24],['cauldron',-40,74,4.5],['logs',44,76,4.5],['cauldron',120,74,4.5],['logs',-130,76,4.5]],
  gorge:[],raid:[['tent',-46,-196,14],['tent',44,-200,14],['crates',-28,-182,4.2],['drum',26,-184,6],['rack',34,-150,5],['cart',-52,-176,5],['cart',58,-182,5]],
  patrol:[['tent',-30,-150,12],['crates',-14,-140,3.6]],
  spar:[['rack',-13,96,3.2],['rack',-9,98,3.2],['drum',12,97,3.4],['crates',16,93,2.4],['tent',-24,108,8],['tent',24,110,8]],fleet:[]
};

// 쓰러진 병사: 잠깐 누웠다가 사라진다. 한 번에 보이는 수(가까이/전체)와 남는 시간. 훈련장은 사람이 적어 조금 더 둔다
export const FALLEN={near:8,all:24,stay:2.6,fade:.8,drill:6,reach:45};
// 화살: 한 번 쏠 때 그리는 비율과 최대 수, 꽂힌 뒤 남는 시간(초)
export const ARROWS={share:.5,most:55,stay:2.2,fade:.8};

export const BATTLES=BASE.map(dress),CAMPAIGN=CAMPAIGN0.map(dress),RAIDS=RAIDS0.map(dress);
