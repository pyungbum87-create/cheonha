/* ---------------- 저장 ---------------- */
const SAVE_KEY = 'sgtd_n5-save', SLOTS = 5;
const slotKey = i => `sgtd_n5-slot${i}`;
function loadSlot(i){ if (SIM) return null; try { return JSON.parse(localStorage.getItem(slotKey(i))); } catch(e) { return null; } }
function freeSlot(){ for (let i=0;i<SLOTS;i++) if (!loadSlot(i)) return i; return -1; }
function slotLabel(sv){ const q = sv && sv.people && sv.people[sv.pid]; return q ? `${q.n} · ${sv.surname}씨 ${sv.gen}대 · ${sv.year}년 ${sv.month}월` : '(손상된 기록)'; }
if (!SIM) try { const old = localStorage.getItem(SAVE_KEY); if (old){ if (!localStorage.getItem(slotKey(0))) localStorage.setItem(slotKey(0), old); localStorage.removeItem(SAVE_KEY); } } catch(e) {}
function save(){
  watch();
  if (SIM || !G || G.phase==='over' || G.taleBack) return;
  cuKeepGrowth();
  if (G.rank>4.9) G.flags.grand = 1;
  if (G.slot==null) return;
  try { const t = G.toast; G.toast = null; const j = JSON.stringify(G); G.toast = t; try { localStorage.setItem(slotKey(G.slot), j); } catch(e) {} if (IDB.ready) IDB.put(slotKey(G.slot), j); } catch(e) {}
}
function loadSave(){ return null; }

/* EVENTS */
const N = () => G.ev && G.ev.npc ? person(G.ev.npc).n : '';
const C = () => G.ev && G.ev.city ? city(G.ev.city).n : '';
const selMate = () => { const m = mates().filter(p => p.id!==G.pid); return m.length ? pick(m).id : null; };
const selFriend = () => { const m = mates().filter(p => bond(p.id)>=80 && !isSworn(p.id) && !isMyWife(p.id) && p.momOf!==G.pid); return m.length ? pick(m).id : null; };
const selRival = () => { const m = mates().filter(p => bond(p.id)<10).sort((a,b)=>bond(a.id)-bond(b.id)); return m.length ? m[0].id : null; };
const selFreeOwned = () => { const m = npcs().filter(p => p.fac==='free' && !p.army && city(p.city).owner===G.pfac); return m.length ? pick(m).id : null; };
const selAdjEnemy = () => { const m = city(G.city).adj.map(city).filter(c => !c.owner || hostile(G.pfac, c.owner)); return m.length ? m.sort((a,b)=>a.troops-b.troops)[0].id : null; };
const selFac = () => { const m = aliveFacs().filter(f => f.id!==G.pfac && !allied(G.pfac,f.id)); return m.length ? pick(m).id : null; };
const selMarryOff = () => { const m = mates().filter(p => !p.fam && !isInlawId(p.id) && bond(p.id)>=35 && ageOf(p)>=30 && !p.female); return m.length ? pick(m).id : null; };
const selKid = () => { const m = G.kids.filter(k => { const a = G.year-k.born; return a>=6 && a<=14; }); return m.length ? pick(m).id : null; };
const kidById = id => G.kids.find(k => k.id===id);
const RIVER_CITIES = ['xy','jl','jx','cs','lu','jy','chs','yz','ya','sc'];

const EVENTS = [
  { id:'hduel', s:'투', t:'원작의 일기토', rep:true, forced:()=>!!G.hduelOffer,
    x:()=>{ const o = G.hduelOffer, f = person(o.foe); return `「${o.n}」 ${J(f.n,'이')} 홀로 진 앞으로 나와 외친다. ${o.sub ? `원작에서는 ${J(person(o.sub).n,'이')} 맞섰던 자리다.` : `원작에서 이 싸움은 이렇게 끝났다: ${o.r}.`}`; },
    c:()=>[ { t:'말을 달려 맞붙는다', ok:{ hduel:1, msg:'병기를 꼬나쥐고 진 앞으로 나섰다.' } }, { t:'물러선다', ok:{ hduel:0, msg:'그대는 나서지 않았다. 병사들 사이에 수군거림이 돈다.' } } ] },
  { id:'frbreak', s:'파', t:'전선 돌파', rep:true, forced:()=>{ const o = G.frBreakOffer, F = o && frontsOf(G.pfac).find(x => x.id===o.front); if (o && !F) G.frBreakOffer = null; return !!F; },
    x:()=>{ const F = frontsOf(G.pfac).find(x => x.id===G.frBreakOffer.front), t = F.foe.map(city).sort((a, b) => a.troops - b.troops)[0]; return `${F.name}이 무너졌다! 적의 대열이 흩어져 달아난다. 이 기세를 어디에 쓸 것인가. 눈앞에는 ${t.n}(병력 ${fmt(t.troops)}, 성 안 군량 ${grainOf(t)}개월)이 있다.`; },
    c:()=>{ const F = frontsOf(G.pfac).find(x => x.id===G.frBreakOffer.front), t = F.foe.map(city).sort((a, b) => a.troops - b.troops)[0], others = frontsOf(G.pfac).filter(x => x.ef===F.ef && x.id!==F.id), out = [
        { t:`성을 친다 — 곧바로 결전(공성)${(() => { const src = F.my.map(city).filter(c => c.adj.includes(t.id)).sort((a, b) => b.troops - a.troops)[0]; if (!src) return ''; const keep = Math.max(1500, Math.round(Math.max(0, ...src.adj.map(city).filter(c => c.owner && c.owner!==G.pfac).map(c => c.troops))*.5)), n = Math.min(Math.round(src.troops*.6), src.troops - keep); return n < 800 ? ' · 성을 비울 수 없어 보급로 끊기로 바뀜' : ` · ${fmt(n)}명 출진, ${src.n}에 ${fmt(src.troops - n)} 남김`; })()}`, ok:{ frb:0, msg:'북소리와 함께 전군이 성벽으로 밀려간다.' } },
        { t:'보급로를 끊는다 — 적 성의 병력 -20%·군량 -2개월, 전선은 우세로 유지', ok:{ frb:1, msg:'기병이 적의 군량 수레를 불태웠다. 성 안이 술렁인다.' } } ];
      if (others.length) out.push({ t:`옆 전선의 뒤를 친다 — ${others.map(o => o.sec).join('·')} 전선 +35`, ok:{ frb:2, msg:'돌파한 군이 방향을 틀어 옆 전선의 적 뒤를 덮쳤다!' } });
      return out; } },
  { id:'frduel', s:'전', t:'적장의 도전', rep:true, forced:()=>!!G.frDuelOffer && !!frontsOf(G.pfac).find(F => F.id===G.frDuelOffer.front),
    x:()=>{ const o = G.frDuelOffer, f = person(o.foe), F = frontsOf(G.pfac).find(x => x.id===o.front), v = F && frVan(F); return `${o.name}. ${J(f.n,'이')} 홀로 진 앞으로 말을 몰고 나와 외친다. "${pick(['나와 겨룰 자 없느냐!', '쥐새끼처럼 숨어 있을 테냐!', '이 창을 받아 낼 자가 있다면 나와라!'])}" 이기면 전선이 크게 밀리고, 지면 우리 기세가 꺾인다.${v ? ` 우리 선봉은 ${v.n}(무 ${SV(v.m)})이다.` : ''}`; },
    c:()=>{ const o = G.frDuelOffer, F = frontsOf(G.pfac).find(x => x.id===o.front), v = F && frVan(F), here = F && F.my.includes(G.city) && !G.inArmy, out = [];
      if (here) out.push({ t:'직접 말을 달려 맞선다 (일기토)', ok:{ frd:2, msg:'병기를 꼬나쥐고 진 앞으로 나섰다.' } });
      if (v && v.id!==G.pid) out.push({ t:`${frRoleP(F, frState(F.id), 'van') ? '선봉' : '장수'} ${v.n}에게 맡긴다 (무 ${SV(v.m)} 대 ${SV(person(o.foe).m)})`, ok:{ frd:1, msg:'' } });
      out.push({ t:'화살 세례로 답한다', ok:{ frd:0, msg:'적장은 화살을 피해 돌아갔다. 병사들은 조금 실망한 눈치다.' } });
      return out; } },
  { id:'histfate', s:'운명', t:'운명의 갈림길', rep:true, forced:()=>!!G.histOffer,
    x:()=>{ const o = G.histOffer; return G.reg ? `기억이 또렷하게 떠오른다. 「${o.n}」. ${o.t} ${o.v.map(i=>person(i).n).join('·')}의 운명이 바로 이 달에 갈린다.` : `역사의 갈림길. 「${o.n}」. ${o.t} 이대로라면 ${o.v.map(i=>person(i).n).join('·')}의 명이 이번 달에 다한다. 막아설 것인가?`; },
    c:()=>{ const o = G.histOffer, names = o.v.map(i=>person(i).n).join('·');
      if (!G.reg) return [ { t:`직접 달려가 막아선다 (무력)`, chk:['m', 72], ok:{ fate:1, mer:25, msg:'창끝 하나 차이로 운명이 비껴갔다.' }, no:{ fate:0, hp:-12, msg:'달려갔지만 한발 늦었다.' } },
        { t:`계책으로 화를 피하게 한다 (지략)`, chk:['i', 72], ok:{ fate:1, mer:20, msg:'미리 보낸 서신 한 통이 운명을 바꾸었다.' }, no:{ fate:0, msg:'서신은 끝내 닿지 않았다.' } },
        { t:'역사대로 흘러가게 둔다', ok:{ fate:-1, msg:'하늘의 뜻이라 여기고 눈을 감았다.' } } ];
      return [ { t:`역사를 바꾼다: ${names}을(를) 구한다`, chk:[o.st, 65], ok:{ fate:1, mer:20, msg:'그대가 아는 그날과 다른 하루가 지나갔다.' }, no:{ fate:0, hp:-8, msg:'손을 썼지만 역사의 물살은 거셌다.' } },
        { t:'역사대로 흘러가게 둔다', ok:{ fate:-1, msg:'그대는 알면서도 지켜보았다. 기억은 아직 선명하다.' } } ]; } },
  { id:'quiet', s:'련', t:'고요한 달', x:()=>'모처럼 전선이 조용하다. 이번 달을 어떻게 보낼까.', c:()=>[
    { t:'무예를 닦는다', ok:{ m:1, hp:-3, msg:'손바닥이 터졌지만 창끝이 매서워졌다.' } },
    { t:'병법을 연구한다', ok:{ l:1, train:4, msg:'진법의 이치가 조금 더 보인다.' } },
    { t:'가족과 시간을 보낸다', ok:{ hp:10, fam:2, msg:'오랜만에 집안에 웃음소리가 가득했다.' } }] },
  { id:'book', s:'서', t:'병법서', x:()=>'낡은 병법서 한 권이 손에 들어왔다. 해진 죽간에 손때가 묻어 있다.', c:()=>[
    { t:'밤새워 읽는다', ok:{ i:2, hp:-3, msg:'새로운 계책이 머릿속에 그려진다.' } },
    { t:'진법 부분을 익힌다', ok:{ l:2, msg:'병사들의 움직임이 한결 날렵해졌다.' } },
    G.kids.length ? { t:'아이들에게 물려준다', ok:{ fam:4, msg:'아이들이 눈을 반짝이며 죽간을 펼쳤다.' } } : null] },
  { id:'plague', s:'역', t:'역병', x:()=>'진중에 역병이 돌기 시작했다. 병사들이 하나둘 쓰러진다.', cond:()=>G.role!=='ronin' && (G.inArmy || G.role==='officer'), c:()=>[
    { t:'환자를 격리한다', chk:['i',60], ok:{ tp:-300, mer:6, msg:'빠른 조치로 큰 피해를 막았다.' }, no:{ tp:-1500, msg:'이미 늦었다. 역병이 진영 전체로 번졌다.' } },
    { t:'직접 병사들을 돌본다', chk:['c',50], ok:{ tp:-500, tr:4, c:1, msg:'병사들이 그대를 아버지처럼 따르게 되었다.' }, no:{ hp:-25, tp:-800, msg:'그대마저 병에 걸려 몸져누웠다.' } }] },
  { id:'hermit', s:'은', t:'산속의 은자', x:()=>'깊은 산속에 천하의 형세를 꿰뚫는 은자가 산다는 소문이다.', c:()=>[
    { t:'세 번이라도 찾아간다', chk:['c',60], ok:{ i:3, mer:8, msg:'은자가 천하삼분의 형세를 일러주었다.' }, no:{ i:1, msg:'은자는 끝내 만나주지 않았다. 산길에서 배운 것은 있다.' } },
    { t:'한가한 소리다', ok:{ msg:'그대는 발길을 돌렸다.' } }] },
  { id:'horse', s:'마', t:'사나운 명마', x:()=>'시장에 아무도 길들이지 못한 사나운 명마가 나왔다.', c:()=>[
    { t:'직접 올라타 길들인다', chk:['m',70], ok:{ m:2, train:5, msg:'날뛰던 말이 그대 앞에 고개를 숙였다.' }, no:{ hp:-12, msg:'말에서 떨어져 갈비뼈가 부러졌다.' } },
    { t:'값을 치르고 사들인다', ok:{ gold:-150, l:1, msg:'좋은 말은 장수의 두 번째 목숨이다.' } }] },
  { id:'drink', s:'주', t:'술자리', npc:selMate, x:()=>`${J(N(),'이')} 그대를 술자리에 불렀다.`, c:()=>[
    { t:'흉금을 털어놓는다', chk:['c',55], ok:{ bondN:15, msg:`${N()}과(와) 밤새 술잔을 기울였다. 형님 아우 하는 사이가 되었다.` }, no:{ bondN:3, hp:-5, msg:'술이 과해 무슨 말을 했는지 기억이 안 난다.' } },
    { t:'무예 이야기로 꽃을 피운다', chk:['m',60], ok:{ bondN:12, msg:'서로의 무용담에 밤이 짧았다.' }, no:{ bondN:2, msg:'이야기가 영 겉돌았다.' } },
    { t:'정중히 사양한다', ok:{ bondN:-5, hp:5, msg:`${J(N(),'이')} 서운해했다.` } }] },
  { id:'sworn', s:'의', t:'의형제', npc:selFriend, x:()=>`${J(N(),'이')} 그대의 손을 맞잡았다. "태어난 날은 달라도 같은 날 죽기를 바라오."`, c:()=>[
    { t:'의형제를 맺는다', ok:{ sworn:1, msg:`복숭아꽃 아래에서 ${N()}과(와) 의형제를 맺었다. 함께 싸우면 더 강해진다.` } },
    { t:'마음만 받는다', ok:{ bondN:-8, msg:`${J(N(),'이')} 쓸쓸히 웃었다.` } }] },
  { id:'rival', s:'쟁', t:'동료와의 다툼', npc:selRival, x:()=>`공을 두고 ${J(N(),'과')} 언성이 높아졌다.`, c:()=>[
    { t:'공을 양보한다', ok:{ bondN:15, mer:-5, msg:`${J(N(),'이')} 머쓱해하며 고마워했다.` } },
    { t:'무예로 결판을 낸다', chk:['m',70], ok:{ mer:8, bondN:-5, msg:'단칼에 승부가 났다. 아무도 이의를 달지 못했다.' }, no:{ hp:-15, bondN:-5, msg:'망신만 당했다.' } },
    { t:'술 한 잔으로 푼다', chk:['c',60], ok:{ bondN:12, msg:'술잔이 몇 번 돌자 언제 다퉜냐는 듯 웃었다.' }, no:{ bondN:-8, msg:'술자리에서 오히려 싸움이 커졌다.' } }] },
  { id:'marry', s:'혼', t:'명문가의 혼담', rep:1, forced:()=>Clan.due(), cond:()=>Clan.eligible(), x:()=>{ const c = G.ev.clan || CLANS[0], k = Clan.kin(c); return `${c.at}의 ${c.d} 가문에서 딸을 시집보내겠다는 혼담이 들어왔다.${k.length ? ` ${k.map(p=>p.n).join('·')}의 집안이다.` : ''}`; }, c:()=>[
    { t:'받아들인다', ok:{ marry:1, gold:200, c:1, msg:'성대한 혼례가 열렸다. 이제 가문을 이을 수 있다.' } },
    { t:'아직은 때가 아니다', ok:{ mer:2, msg:'그대의 눈은 오직 전장을 향한다.' } }] },
  { id:'marryOff', s:'혼', t:'장수의 혼담', w:.6, npc:selMarryOff, cond:()=>spList().length<MAXSP() && ageOf(me())>=17 && ageOf(me())<=55, x:()=>`${J(N(),'이')} 조심스레 청한다. "${KNOWN_DAUGHTER.has(G.ev.npc) ? '제 딸을' : '저희 집안 누이를'} 곁에 두어 주십시오. 한 집안이 되고 싶습니다."`, c:()=>[
    { t:'혼인을 받아들인다', ok:{ marryP:1, mer:2, msg:'혼례가 치러졌다. 두 사람은 이제 한 집안이다.' } },
    { t:'정중히 사양한다', ok:{ bondN:-3, msg:'서운한 기색이었으나 예를 갖춰 물러났다.' } }] },
  { id:'kid', s:'자', t:'아이의 재능', npc:null, cond:()=>!!selKid(), kid:selKid, x:()=>`${kidById(G.ev.kid).n}이(가) 남다른 재능을 보인다.`, c:()=>[
    { t:'무예를 가르친다', ok:{ kidSt:['m',7], msg:'목검을 휘두르는 손끝이 예사롭지 않다.' } },
    { t:'글을 가르친다', ok:{ kidSt:['i',7], msg:'천자문을 하루 만에 외웠다.' } },
    { t:'사람을 대하는 법을 가르친다', ok:{ kidSt:['c',7], msg:'아이 주변에 늘 친구들이 모인다.' } }] },
  { id:'sick', s:'병', t:'병상', cond:()=>ageOf(me())>=52, x:()=>'몸이 예전 같지 않다. 의원은 쉬라고 한다.', c:()=>[
    { t:'모든 일을 내려놓고 요양한다', ok:{ hp:22, tr:-4, msg:'몸은 나아졌지만 자리를 비운 사이 일이 밀렸다.' } },
    { t:'명의를 수소문한다', ok:{ hp:30, gold:-200, msg:'먼 곳의 명의가 침을 놓아주었다.' } },
    { t:'버틴다', chk:['m',65], ok:{ hp:5, msg:'아직 쓰러질 때가 아니다.' }, no:{ hp:-15, msg:'병이 깊어졌다.' } }] },
  { id:'teach', s:'사', t:'후진 양성', cond:()=>ageOf(me())>=45 && G.role!=='ronin', x:()=>'젊은 장수들이 그대의 가르침을 청한다.', c:()=>[
    { t:'아는 것을 모두 가르친다', ok:{ mer:10, bondAll:5, msg:'젊은 장수들이 그대를 스승으로 모신다.' } },
    { t:'아직 현역이다', ok:{ m:1, hp:-4, msg:'그대는 여전히 창을 놓지 않았다.' } }] },
  { id:'feast', s:'연', t:'주공의 연회', r:'o', x:()=>`주공 ${J(lordName(),'이')} 장수들을 불러 큰 연회를 열었다.`, c:()=>[
    { t:'술잔을 들고 충성을 맹세한다', chk:['c',55], ok:{ tr:10, msg:'주공께서 손수 그대의 잔을 채워주셨다.' }, no:{ tr:-5, hp:-5, msg:'취해서 실언을 하고 말았다.' } },
    { t:'즉석에서 시를 지어 바친다', chk:['i',65], ok:{ tr:8, c:1, msg:'좌중이 감탄했다.' }, no:{ tr:-2, msg:'어색한 침묵이 흘렀다.' } },
    { t:'일찍 자리를 뜬다', ok:{ hp:6, tr:-3, msg:'푹 쉬었지만 주공의 눈치가 보인다.' } }] },
  { id:'slander', s:'참', t:'모함', r:'o', npc:selRival, x:()=>`${J(N(),'이')} 그대가 적과 내통한다는 소문을 퍼뜨리고 있다.`, c:()=>[
    { t:'주공께 직접 해명한다', chk:['c',60], ok:{ tr:6, msg:'주공께서 의심을 거두셨다.' }, no:{ tr:-12, msg:'해명할수록 의심만 커졌다.' } },
    { t:'증거를 모아 역으로 고발한다', chk:['i',65], ok:{ tr:10, mer:10, bondN:-20, msg:`${J(N(),'이')} 오히려 벌을 받았다.` }, no:{ tr:-15, msg:'증거가 부족했다.' } },
    { t:`${N()}을(를) 찾아가 오해를 푼다`, chk:['c',65], ok:{ bondN:20, msg:'둘은 웃으며 화해했다.' }, no:{ tr:-6, bondN:-5, msg:'문전박대를 당했다.' } }] },
  { id:'bribe', s:'유', t:'적국의 밀사', r:'o', fac:selFac, x:()=>`${facName(G.ev.fac)}에서 보낸 밀사가 금은보화를 들고 찾아왔다.`, c:()=>[
    { t:'밀사를 베어 충성을 보인다', ok:{ tr:12, msg:'주공께서 그대의 충심을 칭찬하셨다.' } },
    { t:'받고 모른 척한다', ok:{ gold:400, tr:-10, msg:'재물은 챙겼지만 소문이 새어 나갔다.' } },
    { t:'속는 척 역이용한다', chk:['i',72], ok:{ mer:20, tr:6, msg:'적의 내부 사정을 낱낱이 알아냈다.' }, no:{ tr:-15, msg:'오히려 내통을 의심받게 되었다.' } }] },
  { id:'campaign', s:'정', t:'출정 명령', r:'o', city:selAdjEnemy, cond:()=>G.troops>=600 && !G.inArmy && city(G.city).owner===G.pfac, w:1.4, x:()=>`주공 ${J(lordName(),'이')} ${J(C(),'을')} 치라 명했다. 지원병 ${fmt(supportAmt())}과 부장 둘을 붙이고 군량도 대 주신다.`, c:()=>[
    { t:'출진한다', ok:{ war:1, msg:'북소리가 울린다. 군단이 성문을 나선다!' } },
    { t:'병력이 부족하다고 아뢴다', chk:['c',60], ok:{ tr:-2, msg:'주공께서 명을 거두셨다.' }, no:{ tr:-10, msg:'"겁쟁이 장수는 필요 없다!"' } }] },
  { id:'gift', s:'사', t:'하사품', r:'o', cond:()=>G.merit>=60, x:()=>`주공 ${J(lordName(),'이')} 그간의 공을 치하하며 상을 내리신다.`, c:()=>[
    { t:'천리마를 청한다', ok:{ m:2, train:5, msg:'바람처럼 달리는 명마를 얻었다.' } },
    { t:'보검을 청한다', ok:{ m:1, l:1, msg:'칼날에 그대의 얼굴이 비친다.' } },
    { t:'금을 청한다', ok:{ gold:400, msg:'곳간이 넉넉해졌다.' } }] },
  { id:'famine', s:'기', t:'흉년', r:'r', cond:()=>!G.inArmy, x:()=>'가뭄으로 곡식이 말라 죽었다. 백성들이 굶주린다.', c:()=>[
    { t:'곳간을 열어 백성을 구한다', ok:{ gold:-300, tr:10, msg:'백성들이 그대의 이름을 부르며 절했다.' } },
    { t:'군량은 손대지 않는다', ok:{ tr:-10, dev:-1, msg:'굶주린 백성들이 고향을 떠났다.' } }] },
  { id:'envoy', s:'사', t:'동맹 제의', r:'r', fac:selFac, x:()=>`${facName(G.ev.fac)}에서 동맹을 청하는 사신이 왔다.`, c:()=>[
    { t:'동맹을 맺는다', ok:{ ally:3, msg:'3년 동안 서로 칼을 겨누지 않기로 했다.' } },
    { t:'사신을 돌려보낸다', ok:{ mer:3, msg:'사신은 빈손으로 돌아갔다.' } }] },
  { id:'talent', s:'현', t:'인재 천거', r:'r', npc:selFreeOwned, x:()=>`${city(person(G.ev.npc).city).n}에 ${J(N(),'이')} 머물고 있다는 소식이 들어왔다.`, c:()=>[
    { t:'직접 찾아가 모신다', chk:['c',60], ok:{ join:1, msg:`${J(N(),'이')} 그대의 정성에 감복했다.` }, no:{ bondN:10, msg:`${J(N(),'은')} 아직 때가 아니라며 사양했다.` } },
    { t:'나중에 생각한다', ok:{ msg:'인재는 기다려주지 않는다.' } }] },
  { id:'revolt', s:'난', t:'민란', r:'r', cond:()=>G.trust<40 && !G.inArmy, x:()=>`${city(G.city).n} 일대에서 민란이 일어났다.`, c:()=>[
    { t:'군대로 진압한다', chk:['l',60], ok:{ tr:5, tp:-800, msg:'민란을 진압했다.' }, no:{ tp:-2500, tr:-5, msg:'진압군이 오히려 크게 당했다.' } },
    { t:'세금을 깎아준다', ok:{ gold:-300, tr:15, msg:'백성들이 농기구를 다시 들었다.' } }] },
  { id:'bigfeast', s:'연', t:'대연회', r:'r', x:()=>'장수들의 공을 치하할 때가 되었다.', c:()=>[
    { t:'성대하게 연다', ok:{ gold:-200, loyAll:8, bondAll:4, msg:'장수들이 잔을 들어 그대의 만수무강을 빌었다.' } },
    { t:'검소하게 넘어간다', ok:{ tr:4, msg:'백성들은 그대의 검소함을 칭송했다.' } }] },
  { id:'emperor', s:'제', t:'칭제', r:'r', cond:()=>TribeCity.held(G.pfac)>=Math.round(CITY_RAW.length*.4) && !Emperor.mine() && !G.flags.throne && (G.flags.thAsk||0) <= mi(), x:()=>'천하의 절반이 그대의 손에 있다. 신하들이 황제의 자리에 오르라 청한다.', c:()=>[
    { t:'황제를 칭한다', ok:{ mer:80, loyAll:5, tr:-5, throne:1, msg:'새 왕조가 열렸다.' } },
    { t:'아직 이르다', ok:{ tr:5, throne:0, msg:'그대의 겸손함이 천하에 알려졌다.' } }] },
  { id:'rwork', s:'도', t:'떠도는 나날', r:'n', x:()=>'봇짐 하나 메고 떠도는 신세다.', c:()=>[
    { t:'품을 팔아 노자를 번다', ok:{ gold:150, msg:'손에 굳은살이 박였다.' } },
    { t:'협객들과 어울린다', ok:{ m:1, tp:400, msg:'협객 몇이 그대를 따르기로 했다.' } },
    { t:'학문에 매진한다', ok:{ i:2, msg:'떠도는 중에도 책을 놓지 않았다.' } }] },
  { id:'rinvite', s:'빙', t:'초빙', r:'n', cond:()=>!!city(G.city).owner, x:()=>`${person(fac(city(G.city).owner).ruler).n}의 사자가 찾아와 출사를 권한다.`, c:()=>[
    { t:'받아들인다', ok:{ joinCity:1, msg:'새로운 주군을 섬기게 되었다.' } },
    { t:'거절한다', ok:{ c:1, msg:'그대는 아직 섬길 주군을 찾는 중이다.' } }] },
  { id:'desert', s:'도', t:'탈영 조짐', cond:()=>!!G.inArmy && armyById(G.inArmy), w:1.2, x:()=>'긴 원정에 지친 병사들 사이에서 고향 이야기가 오간다. 밤마다 몇 명씩 사라진다.', c:()=>[
    { t:'군율을 엄히 세운다', chk:['l',60], ok:{ moraleA:10, msg:'본보기를 보이자 진영이 조용해졌다.' }, no:{ tpA:-.08, moraleA:-5, msg:'엄벌이 오히려 반발을 샀다. 한밤에 수백 명이 달아났다.' } },
    { t:'군량을 풀어 위로한다', ok:{ foodA:-1, moraleA:15, msg:'배불리 먹은 병사들이 다시 창을 잡았다.' } },
    { t:'직접 막사를 돌며 다독인다', chk:['c',55], ok:{ moraleA:12, bondAll:2, msg:'장수가 직접 손을 잡아주자 병사들이 눈물을 흘렸다.' }, no:{ tpA:-.05, msg:'마음을 돌리지 못했다.' } }] },
  { id:'engine', s:'차', t:'공성 병기', cond:()=>!!G.inArmy && armyById(G.inArmy) && armyById(G.inArmy).state==='siege', w:1.5, x:()=>`${city(armyById(G.inArmy).to).n}의 성벽이 높다. 기술자들이 공성 병기를 만들 수 있다고 한다.`, c:()=>[
    { t:'충차를 만든다 (금 150)', cost:150, ok:{ gold:-150, wallT:-25, msg:'충차가 성문을 두드린다. 성벽이 크게 흔들렸다.' } },
    { t:'밤에 땅굴을 판다', chk:['i',65], ok:{ wallT:-40, msg:'땅굴이 성벽 밑까지 닿았다. 성벽 한쪽이 무너져 내렸다.' }, no:{ tpA:-.06, msg:'땅굴이 무너져 병사들이 묻혔다.' } },
    { t:'포위만 계속한다', ok:{ moraleA:5, msg:'서두르지 않는다. 적이 지칠 때까지.' } }] },
  { id:'nightraid', s:'야', t:'야습의 기회', cond:()=>!G.inArmy && G.pfac && G.role!=='ronin' && besieged(G.city) && city(G.city).owner===G.pfac, w:3, x:()=>`${city(G.city).n}을(를) 에워싼 적 진영의 횃불이 드문드문하다. 경비가 느슨해 보인다.`, c:()=>[
    { t:'정예를 이끌고 야습한다', chk:['m',60], ok:{ raid:1, mer:12, msg:'잠든 적 진영을 휘젓고 돌아왔다! 적이 크게 동요한다.' }, no:{ hp:-10, tpC:-.08, msg:'함정이었다. 간신히 성으로 돌아왔다.' } },
    { t:'성문을 굳게 닫는다', ok:{ wallC:8, msg:'성벽을 보수하며 때를 기다린다.' } }] },
  { id:'rescue', s:'원', t:'구원 요청', r:'o', city:()=>{ const m = city(G.city).adj.map(city).filter(c => c.owner===G.pfac && besieged(c.id)); return m.length ? m[0].id : null; }, cond:()=>!G.inArmy && G.troops>=600, w:3,
    x:()=>`${J(C(),'이')} 적에게 포위되었다. 주공께서 그대에게 구원을 명하셨다.`, c:()=>[
    { t:'즉시 구원하러 간다', ok:{ rescue:1, mer:5, msg:'그대의 부대가 밤길을 달려 구원에 나섰다.' } },
    { t:'이 성을 비울 수 없다고 아뢴다', chk:['c',60], ok:{ tr:-2, msg:'주공께서 마지못해 수긍하셨다.' }, no:{ tr:-10, msg:'"동료가 죽어가는데 보고만 있겠다는 것인가!"' } }] },
  { id:'spy', s:'첩', t:'적정 보고', city:()=>{ const m = allCities().filter(c => c.owner && hostile(G.pfac, c.owner) && c.adj.some(a => city(a).owner===G.pfac)); return m.length ? pick(m).id : null; }, cond:()=>!!G.pfac && G.role!=='ronin',
    x:()=>`첩자가 돌아와 ${C()}의 수비에 틈이 있다고 알려왔다.`, c:()=>[
    { t:'더 깊이 염탐하게 한다', ok:{ scoutC:1, msg:`${C()}의 병력과 장수가 낱낱이 드러났다. 반년 동안 지켜볼 수 있다.` } },
    { t:'성 안에 내응할 자를 심는다', chk:['i',60], ok:{ insideC:1, scoutC:1, msg:'성 안에 우리 사람이 생겼다. 석 달 안에 치면 내응이 일어난다.' }, no:{ msg:'첩자가 붙잡혔다.' } },
    { t:'지금은 때가 아니다', ok:{ msg:'보고를 접어두었다.' } }] },
  { id:'peace', s:'화', t:'화친 제의', r:'r', fac:()=>{ const m = aliveFacs().filter(f => f.id!==G.pfac && !allied(G.pfac,f.id) && armiesOf(f.id).some(a => city(a.to).owner===G.pfac)); return m.length ? m[0].id : null; },
    x:()=>`우리 땅을 노리던 ${facName(G.ev.fac)}에서 화친을 청하는 사신이 왔다. 금 300을 바치면 군대를 물리겠다고 한다.`, c:()=>[
    { t:'금 300을 주고 화친한다', cost:300, ok:{ gold:-300, ally:2, msg:'적 군대가 물러갔다. 2년 동안 싸우지 않기로 했다.' } },
    { t:'사신의 목을 벤다', ok:{ tr:5, mer:5, msg:'백성들은 그대의 기개에 환호했다. 전쟁은 계속된다.' } }] },
  { id:'purge', s:'위', t:'모반의 의심', r:'o', rep:true, forced:()=>G.role==='officer' && G.trust<=8, x:()=>`주공 ${J(lordName(),'이')} 그대를 의심한다. 칼끝이 그대를 향하고 있다.`, c:()=>[
    { t:'입궐하여 무릎 꿇고 해명한다', chk:['c',55], ok:{ trSet:40, msg:'주공께서 오해였다며 그대를 일으켜 세우셨다.' }, no:{ die:'숙청', msg:'주공께서는 끝내 그대를 믿지 않으셨다.' } },
    { t:'몸을 피해 달아난다', ok:{ ronin:1, msg:'그대는 한밤중에 성을 빠져나왔다.' } },
    G.gov ? { t:'태수의 성에서 독립한다', ok:{ indep:1, msg:'더는 참지 않는다!' } } : null] },
  { id:'newlord', s:'군', t:'새 주군', r:'o', rep:true, forced:()=>G.role==='officer' && G.flags.lordDied, x:()=>`옛 주군이 세상을 떠나고 ${J(lordName(),'이')} 뒤를 이었다. 장수들이 저마다 셈을 하고 있다.`, c:()=>[
    { t:'새 주군에게 충성을 맹세한다', ok:{ trSet:60, mer:10, msg:'새 주군이 그대의 손을 잡았다.' } },
    G.gov ? { t:'이 틈에 독립한다', ok:{ indep:1, msg:'난세에 주인은 따로 없다.' } } : null,
    { t:'떠난다', ok:{ ronin:1, msg:'그대는 관인을 걸어두고 떠났다.' } }] },
  { id:'guandu', s:'사', t:'관도의 결전', forced:()=>G.year>=199 && G.year<=202 && ['wei','yuan'].includes(G.pfac) && fac('wei').alive && fac('yuan').alive,
    x:()=>'원소군과 조조군이 관도에서 맞섰다. 승부를 가를 한 수가 필요하다.', c:()=>[
    { t:'적의 군량고를 기습한다', chk:['i',68], ok:{ mer:40, tr:8, guandu:1, msg:'군량고가 불타올랐다! 적군이 크게 동요한다.' }, no:{ tp:-1500, msg:'기습이 들통났다. 간신히 빠져나왔다.' } },
    { t:'진지를 굳게 지킨다', chk:['l',65], ok:{ mer:15, msg:'반년을 버텼다.' }, no:{ tr:-5, msg:'방어선 일부가 뚫렸다.' } }] },
  { id:'chibi', s:'사', t:'장강의 불길', forced:()=>G.year>=205 && G.year<=210 && fac('wei').alive && citiesOf('wei').length>=15 && G.pfac && G.pfac!=='wei' && citiesOf(G.pfac).some(c=>RIVER_CITIES.includes(c.id)),
    x:()=>'조조의 대군이 장강을 덮었다. 남방의 세력들은 손을 잡을 수밖에 없다.', c:()=>[
    { t:'동남풍을 기다려 화공을 건다', chk:['i',70], ok:{ mer:50, chibi:1, msg:'불붙은 배들이 조조의 함대로 돌진했다. 장강이 붉게 타올랐다!' }, no:{ tp:-1200, msg:'바람이 불지 않았다.' } },
    { t:'굳게 지키며 지켜본다', ok:{ tr:3, msg:'폭풍 같은 한 해가 지나갔다.' } }] },
  { id:'samgo', s:'용', t:'와룡', once:true, forced:()=>G.pid!=='zhugeliang' && active(person('zhugeliang')) && person('zhugeliang').fac==='free' && G.pfac && (G.role==='ruler' || G.rank>=2) && [person('zhugeliang').city, ...city(person('zhugeliang').city).adj].includes(G.city),
    x:()=>'와룡이라 불리는 은자가 초야에 묻혀 있다고 한다.', c:()=>[
    { t:'세 번이라도 찾아간다', chk:['c',65], ok:{ kongming:1, msg:'세 번째 방문에서 와룡이 마침내 몸을 일으켰다. "천하를 셋으로 나누소서."' }, no:{ msg:'초가집은 비어 있었다.' } },
    { t:'한낱 서생일 뿐이다', ok:{ msg:'그대는 발길을 돌렸다.' } }] }
];
const EV_LB = { hduel:'결투', frbreak:'돌파', frduel:'도전', histfate:'운명', quiet:'휴식', book:'병법', plague:'역병', hermit:'은자', horse:'명마', drink:'술', sworn:'결의', rival:'다툼', marry:'혼담', kid:'자식', sick:'병상', teach:'제자', feast:'연회', slander:'모함', bribe:'밀사', campaign:'출정', gift:'하사', famine:'흉년', envoy:'사신', talent:'인재', revolt:'민란', bigfeast:'연회', emperor:'칭제', rwork:'유랑', rinvite:'초빙', desert:'탈영', engine:'병기', nightraid:'야습', rescue:'구원', spy:'첩보', peace:'화친', purge:'숙청', newlord:'주군', guandu:'관도', chibi:'적벽', samgo:'와룡' };
const EVM = {};   /* 사건 표는 20b_month_events.js 끝에서 채운다 */
const roleOk = e => !e.r || (e.r==='o' && G.role==='officer') || (e.r==='r' && G.role==='ruler') || (e.r==='n' && G.role==='ronin');

function pickEvent(){
  const late = EvMemo.take();
  let ev = late ? late[0] : EVENTS.find(e => e.forced && !(G.done[e.id] && !e.rep) && roleOk(e) && e.forced());
  const ctx = late ? late[1] : {};
  if (!ev){
    const pool = [];
    for (const e of EVENTS){
      if (e.forced || e.sequel || G.recent.includes(e.id) || (e.once && G.done[e.id]) || !roleOk(e)) continue;
      if (e.cond && !e.cond()) continue;
      const c = {};
      if (e.npc){ c.npc = e.npc(); if (!c.npc) continue; }
      if (e.city){ c.city = e.city(); if (!c.city) continue; }
      if (e.fac){ c.fac = e.fac(); if (!c.fac) continue; }
      if (e.kid){ c.kid = e.kid(); if (!c.kid) continue; }
      pool.push([e, c]);
    }
    if (!pool.length) return false;
    let tot = pool.reduce((a,[e])=>a+EvMemo.weight(e),0)*Math.random();
    let pr = pool[pool.length-1];
    for (const p of pool){ if ((tot -= EvMemo.weight(p[0])) <= 0){ pr = p; break; } }
    ev = pr[0]; Object.assign(ctx, pr[1]);
  }
  if (ev.once || (ev.forced && !ev.rep)) G.done[ev.id] = 1;
  if (ev.id==='newlord') G.flags.lordDied = 0;
  G.recent.push(ev.id); if (G.recent.length>12) G.recent.shift(); EvMemo.saw(ev);
  G.ev = { id:ev.id, ...ctx };
  if (ev.id==='marry'){ G.ev.clan = Clan.pick(); G.nobleNext = mi() + ri(4, 8); } /* 다음 혼담은 4~8달 뒤 */
  G.ev.text = ev.x();
  G.ev.res = null;
  G.phase = 'event';
  return true;
}
const evChoices = () => EVM[G.ev.id].c().filter(Boolean);

function applyEff(e){
  const chips = [];
  const add = (label, v, f) => { if (v) chips.push([`${label} ${v>0?'+':''}${f?f(v):v}`, v>0]); };
  const A = G.inArmy ? armyById(G.inArmy) : null;
  let extra = '';
  for (const k of Object.keys(e)){
    let v = e[k];
    if (EV_FX[k]){ chips.push(...EV_FX[k](v)); continue; }
    switch (k){
      case 'mer': G.merit = Math.max(0, G.merit+v); add('공적', v); break;
      case 'frb': { const o = G.frBreakOffer; G.frBreakOffer = null; const F = o && frontsOf(G.pfac).find(x => x.id===o.front); if (!F) break; const S = frState(F.id);
        if (v===0) frBreak(F, S, true);
        else if (v===1){ for (const id of F.foe){ const c = city(id); c.troops = Math.round(c.troops*.8); c.grain = Math.max(0, grainOf(c) - 2); } S.p = 72; S.sup = Math.min(6, S.sup + 1); chips.push(['적 병력 -20%', true], ['적 군량 -2개월', true]); }
        else { for (const x of frontsOf(G.pfac)) if (x.ef===F.ef && x.id!==F.id){ const So = frState(x.id); So.p = clamp(So.p + 35, -100, 100); chips.push([`${x.sec} 전선 +35`, true]); } S.p = 55; }
        break; }
      case 'frd': { const o = G.frDuelOffer; G.frDuelOffer = null; if (!o) break; const S = frState(o.front), F = frontsOf(G.pfac).find(x => x.id===o.front), f = person(o.foe);
        if (v===2){ G.hduelGo = { id:'fr', n:o.name + ' 일기토', foe:o.foe, at:o.at, r:'', front:o.front }; }
        else if (v===1 && F && frVan(F)){ const van = frVan(F), ch = clamp(.5 + (van.m - f.m)/50, .1, .9), win = Math.random() < ch;
          S.p = clamp(S.p + (win ? 15 : -10), -100, 100); rivalNote(o.foe, null); cineDuel(van, f, win, `${F.sec} 전선 · 적장의 도전`);
          extra += win ? ` ${van.n}의 창이 ${J(f.n,'을')} 말에서 떨어뜨렸다! 아군의 함성이 전선을 흔든다.` : ` ${van.n}이(가) ${f.n}에게 밀려 돌아왔다. 기세가 꺾였다.`;
          chips.push([`${F.sec} 전선 ${win ? '+15' : '-10'}`, win]); }
        else if (F){ S.p = clamp(S.p + 2, -100, 100); }
        break; }
      case 'hduel': { const o = G.hduelOffer; G.hduelOffer = null; if (!o) break; if (v===1) G.hduelGo = o; else { if (G.pfac) trustAdd(-3); const f = person(o.foe); if (f && f.d===G.year && f.alive && G.mode!=='virtual') killNpc(f, '전사'); } break; }
      case 'fate': { const o = G.histOffer; G.histOffer = null; if (!o) break;
        if (v===1){ const saved = []; for (const id of o.v){ const p = person(id); if (p && p.alive){ p.d = Math.max(p.d, G.year + ri(8,20)); addBond(id, 25); saved.push(p.n); } }
          if (G.reg){ G.reg.hist = Math.max(0, G.reg.hist - 8); G.reg.changed = (G.reg.changed||0) + 1; chips.push(['역사 일치도 -8', false]); } G.flags.fate = (G.flags.fate||0) + 1;
          extra += ` ${saved.join('·')}의 운명이 바뀌었다.`; news(`${saved.join('·')}이(가) 원작과 달리 살아남았다.`, true, true); }
        else { if (v===0 && G.reg) G.reg.hist = Math.max(0, G.reg.hist - 3); for (const id of o.v){ const p = person(id); if (p && p.alive) killNpc(p, '전사'); } }
        break; }
      case 'tr': add(G.role==='ruler'?'민심':'신뢰', trustAdd(v)); break;
      case 'trSet': G.trust = v; chips.push([`신뢰 ${v}`, true]); break;
      case 'gold': G.gold = Math.max(0, G.gold+v); add('금', v); break;
      case 'tp': if (G.role==='ruler'){ const c = city(G.city); if (c.owner===G.pfac){ c.troops = Math.max(0, c.troops+v); add('병력', v, fmt); } } else if (A){ A.troops = Math.max(100, A.troops+v); add('군단 병력', v, fmt); } else { G.troops = clamp(G.troops+v, 0, 99999); add('병력', v, fmt); } break;
      case 'tpA': if (A){ const n = Math.round(A.troops*v); A.troops = Math.max(100, A.troops+n); add('군단 병력', n, fmt); } break;
      case 'tpC': { const c = city(G.city); const n = Math.round(c.troops*v); c.troops = Math.max(0, c.troops+n); add('성 병력', n, fmt); break; }
      case 'moraleA': if (A){ A.morale = clamp(A.morale+v); add('군단 사기', v); } break;
      case 'foodA': if (A){ A.food = Math.max(0, A.food+v); add('군량(개월)', v); } break;
      case 'wallT': if (A){ const t = city(A.to); t.wall = Math.max(0, t.wall+v); add(`${t.n} 성벽`, v); } break;
      case 'wallC': { const c = city(G.city); c.wall = Math.min(maxWall(c), c.wall+v); add('성벽', v); break; }
      case 'raid': { const list = G.armies.filter(a => a.state==='siege' && a.to===G.city); for (const a of list){ a.troops = Math.round(a.troops*.88); a.morale = Math.max(5, a.morale-15); } chips.push(['적 병력 -12%', true], ['적 사기 -15', true]); break; }
      case 'rescue': { const c = city(G.city), share = 1; const ds = peopleIn(G.city, G.pfac).filter(p => bond(p.id)>=40).slice(0,1).map(p=>p.id);
        createArmy({ fac:G.pfac, gens:[G.pid, ...ds], troops:G.troops, from:G.city, to:G.ev.city, kind:'reinforce', food:3, train:G.train, player:true, share }); G.troops = 0; chips.push(['구원 출진', true]); break; }
      case 'scoutC': G.scout[G.ev.city] = mi()+6; chips.push(['정찰 6개월', true]); break;
      case 'insideC': G.plots[G.ev.city] = mi()+3; chips.push(['내응 준비', true]); break;
      case 'hp': if (v<0 && me().tr==='강철') v = Math.round(v*.6); PlayerHP.add(v); add('체력', v); break;
      case 'train': G.train = clamp(G.train+v); add('훈련', v); break;
      case 'm': case 'i': case 'l': case 'c': { const vv = v > 0 && Math.random() > (dif().pg ?? 1) ? 0 : v; if (vv){ me()[k] = clamp(me()[k]+vv); add(ST[k], vv); } break; }
      case 'dev': { const c = city(G.city); if (c.owner===G.pfac){ c.dev = clamp(c.dev+v, 1, 10); add('개발', v); } break; }
      case 'bondN': if (G.ev.npc){ addBond(G.ev.npc, v); add(`${N()} 인연`, v); } break;
      case 'bondAll': mates().forEach(p => addBond(p.id, v)); add('동료 인연', v); break;
      case 'loyAll': npcs().filter(p => p.fac===G.pfac).forEach(p => p.loy = clamp(p.loy+v)); add('충성', v); break;
      case 'fam': G.kids.forEach(k => { const s = pick(['m','i','l','c']); k.st[s] = clamp(k.st[s]+v, 1, 100); }); if (G.kids.length) add('자녀 잠재력', v); break;
      case 'kidSt': { const kd = kidById(G.ev.kid); kd.st[v[0]] = clamp(kd.st[v[0]]+v[1], 1, 100); chips.push([`${kd.n} ${ST[v[0]]} +${v[1]}`, true]); break; }
      case 'sworn': if (!isSworn(G.ev.npc) && !isMyWife(G.ev.npc)){ G.sworn.push(G.ev.npc); addBond(G.ev.npc, 100); G.flags.swornNew = 1; chips.push(['의형제',true]); news(`${J(me().n,'이')} ${J(N(),'과')} 의형제를 맺었다.`, true, false); } break;
      case 'marryP': { const p = person(G.ev.npc); if (!p || spList().length>=MAXSP()) break; const sn = surnameOf(p.n); addSpouse({ n:`${sn}씨`, st:{ m:Math.round(p.m*.7), i:Math.round(p.i*.8), l:Math.round(p.l*.7), c:Math.round(p.c*.85) }, from:p.id, y:G.year, look:spouseLook() }); if (p.fac===G.pfac){ p.inlaw = 1; p.loy = 100; } addBond(p.id, 25); chips.push(['혼인',true],[`${p.n} 인연 +25`,true]); news(`${J(me().n,'이')} ${p.n}의 딸과 혼인했다.`, true, false); break; }
      case 'marry': { if (spList().length>=MAXSP()) break; const cl = G.ev.clan, s = cl ? cl.s : pick(NOBLE); if (cl) for (const p of Clan.kin(cl)){ addBond(p.id, 20); chips.push([`${p.n} 인연 +20`, true]); } addSpouse({ n:`${s}씨`, st:{ m:ri(30,60), i:ri(cl?55:45,cl?88:80), l:ri(30,60), c:ri(cl?60:55,cl?90:85) }, from:null, y:G.year, look:spouseLook() }); chips.push(['혼인',true]); news(`${J(me().n,'이')} ${s}씨와 혼인했다.`, true, false); break; }
      case 'ally': { const f = G.ev.fac; fac(G.pfac).ally[f] = v*12; fac(f).ally[G.pfac] = v*12; for (const a of armiesOf(f)) if (city(a.to).owner===G.pfac) sendHome(a); chips.push([`${facName(f)}과 동맹`, true]); break; }
      case 'join': { const p = person(G.ev.npc); p.fac = G.pfac; p.loy = 60; addBond(p.id, 15); chips.push([`${p.n} 합류`, true]); news(`${J(p.n,'이')} ${facName(G.pfac)}에 합류했다.`, true, false); break; }
      case 'joinCity': joinFaction(city(G.city).owner, ''); G.toast = null; chips.push(['출사',true]); break;
      case 'war': { G.campaign = { target:G.ev.city, until:mi()+2, support:supportAmt(), deps:3 };
        const ds = peopleIn(G.city, G.pfac).sort((a,b)=>(b.m+b.l)-(a.m+a.l)).slice(0,2).map(p=>p.id);
        const ap = G.ap; G.ap = Math.max(1, G.ap); ACT.campaign(G.ev.city, ds, 6); G.ap = ap; G.toast = null; chips.push(['출진', true]); break; }
      case 'ronin': { const old = G.pfac; G.pfac = null; G.role = 'ronin'; me().fac = 'free'; G.rank = 0; if (G.gov){ city(G.gov).gov = null; G.gov = null; } G.mission = null; G.campaign = null;
        if (G.inArmy){ const a = armyById(G.inArmy); if (a){ a.gens = a.gens.filter(g => g!==G.pid); a.player = false; } G.inArmy = null; me().army = null; }
        const dest = city(G.city).adj.map(city).find(c => c.owner!==old); if (dest){ G.city = dest.id; me().city = dest.id; } chips.push(['재야',false]); news(`${J(me().n,'이')} ${facName(old)}을(를) 떠났다.`, true, false); break; }
      case 'indep': ACT.independence(true); G.toast = null; chips.push(['독립',true]); break;
      case 'throne': if (v){ Dynasty.found(); chips.push(['황제 즉위', true]); } else G.flags.thAsk = mi() + 12; break;
      case 'die': G.dead = v; break;
      case 'guandu': { const foe = G.pfac==='wei' ? 'yuan' : 'wei'; const c = citiesOf(foe).sort((a,b)=>b.troops-a.troops)[0]; if (c){ c.troops = Math.round(c.troops*.55); extra = ` ${c.n}의 적 병력이 크게 줄었다.`; } for (const a of armiesOf(foe)) a.food = Math.max(0, a.food-3); break; }
      case 'chibi': { citiesOf('wei').forEach(c => { if (RIVER_CITIES.includes(c.id) || c.adj.some(a => RIVER_CITIES.includes(a))) c.troops = Math.round(c.troops*.5); });
        for (const a of armiesOf('wei')) if (RIVER_CITIES.includes(a.to)) a.troops = Math.round(a.troops*.4);
        if (G.role==='ruler') for (const f of ['wu','shu']) if (f!==G.pfac && fac(f).alive){ fac(G.pfac).ally[f] = 36; fac(f).ally[G.pfac] = 36; }
        extra = ' 조조군 남방 병력이 절반으로 줄었다.'; news('장강에서 조조의 대군이 불타 무너졌다.', true, false); break; }
      case 'kongming': { const p = person('zhugeliang'); p.fac = G.pfac; p.city = G.inArmy ? (capitalOf(G.pfac)||G.city) : G.city; p.loy = 80; addBond('zhugeliang', 60); chips.push(['제갈량 합류',true]); news(`제갈량이 ${facName(G.pfac)}에 출사했다.`, true, false); break; }
    }
  }
  return { chips, extra };
}
function chooseEvent(i){
  if (G.phase!=='event' || G.ev.res) return;
  const c = evChoices()[i]; if (!c) return;
  if (c.cost && G.gold < c.cost) return;
  let ok = true, eff = c.ok;
  if (c.chk){ ok = roll(c.chk[0], c.chk[1]); eff = ok ? c.ok : c.no; }
  const msg = eff.msg;
  const { chips, extra } = applyEff(eff);
  G.ev.res = { t:c.t, ok, msg:(msg||'') + extra, chips };
  if (G.hp<=0 && !G.dead) G.dead = '병사';
  if (G.pfac) dataClean();
  save();
}
function afterEvent(){
  if (G.dead){ G.phase = 'succession'; save(); return; }
  G.ev = null; G.phase = 'act'; if (G.pfac) dataClean();
  if (G.hduelGo){ const o = G.hduelGo; G.hduelGo = null; beginHDuel(o); save(); return; }
  save();
}

