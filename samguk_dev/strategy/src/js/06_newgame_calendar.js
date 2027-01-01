/* ---------------- 새 게임 ---------------- */
function baseG(sc, mode, pid){
  return { year:sc, month:1, scen:sc, mode, people:{}, cities:{}, facs:{}, armies:[], bond:{}, sworn:[], chron:[], mnews:[], queue:[], done:{}, recent:[],
        kids:[], spouse:null, spouses:[], heir:null, gen:1, dyn:[], dynScore:0, wins:0, duels:0, flags:{ sieges:0 }, nid:0, firstPid:pid,
        diff:(prefs().diff||'normal'), firstHist:null, toast:null, sel:null, view:'map', phase:'act', maxAge:0, scout:{}, plots:{}, ambush:{}, plotWins:0, inArmy:null, campaign:null, lastEvent:0 };
}
function newGame(pid, sc, mode){
  sc = sc || 196; mode = mode || 'real';
  G = baseG(sc, mode, pid);
  initWorld(sc);
  const p0 = person(pid), start = Math.max(sc, p0.ap);
  G.protect = pid;
  while (G.year < start){ G.mnews = []; monthStep(true); calendar(true); }
  G.mnews = []; G.queue = [];
  if (!p0.alive){ p0.alive = true; p0.active = true; }
  if (p0.army){ const a = armyById(p0.army); if (a) a.gens = a.gens.filter(g => g!==pid); p0.army = null; }
  G.firstHist = mode==='real' ? p0.d : null;
  setupPlayer(pid);
  const k = OFFICER_PICKS.find(o=>o[0]===pid); if (k) META.played[k[1]] = 1;
  if (pid==='liubei' || pid==='liushan') META.played.shu = 1; if (pid==='sunce' || pid==='sunjian' || pid==='sunquan') META.played.wu = 1; if (pid==='cao') META.played.wei = 1;
  saveMeta();
  news(`${dateStr()}, ${p0.n}의 이야기가 시작된다.`, true, true);
  G.mnews = [];
  govFill();
  startMonth(true);
}
function setupPlayer(pid){
  const p = person(pid);
  G.pid = pid; G.surname = surnameOf(p.n); G.startYear = G.year;
  G.pfac = (p.fac==='free' || !G.facs[p.fac] || !G.facs[p.fac].alive) ? null : p.fac;
  if (!G.pfac) p.fac = 'free';
  G.role = !G.pfac ? 'ronin' : fac(G.pfac).ruler===pid ? 'ruler' : 'officer';
  const a = ageOf(p);
  G.rank = G.role==='officer' ? Math.min(3, (Math.max(p.m,p.i,p.l)>=90?1:0) + (a>=35?1:0) + (a>=45?1:0)) : 0;
  PlayerRank.start(); G.merit = 0; G.rkMer = 0; G.trust = 60; G.gold = G.role==='ruler' ? 1200 : G.role==='officer' ? 300 : 200;
  G.troops = G.role==='officer' ? 1500 + p.l*12 : 0;
  G.train = 45; G.hp = clamp(100 - Math.max(0, a-40)*2, 40, 100);
  G.city = p.city; G.gov = null; G.inArmy = null;
  G.bond = {}; G.sworn = [];
  for (const q of Object.values(G.people)) if (q.id!==pid) G.bond[q.id] = (G.pfac && q.fac===G.pfac) ? 20 : 0;
  for (const [a1,b1,v,s] of BONDS){ const o = a1===pid ? b1 : b1===pid ? a1 : null; if (o){ G.bond[o] = v; if (s) G.sworn.push(o); } }
  newMission();
}

/* ---------------- 회귀자: 삼국지를 즐기던 현대인이 난세로 돌아온다 ---------------- */
const FOCUS = { mu:['무예','검도와 격투를 오래 익혔다','m'], yong:['병법','전쟁사와 병법서를 파고들었다','l'], ji:['책략','삼국지를 수십 번 읽었다','i'], jeong:['경영','회사를 꾸려 본 적이 있다','g'], in:['언변','사람을 움직이는 법을 안다','c'] };
const REG_ROLES = { ronin:['무명','이름 없는 재야에서 시작한다. 사관하거나 거병해 스스로 길을 연다.'], officer:['장수','고른 세력의 말단 장수로 시작한다.'], ruler:['군주','주인 없는 성 하나를 쥐고 작은 세력의 군주로 시작한다.'] };
function regCities(sc, role){ const own = {}; for (const [f, cs] of Object.entries(SCEN[sc].own)) cs.forEach(c => own[c] = f); return CITY_RAW.filter(r => role==='ruler' ? !own[r[0]] : true).map(r => r[0]); }
function regFacs(sc){ return Object.entries(SCEN[sc].rulers).filter(([f, r]) => { const row = PEOPLE_DEF.find(x => x[0]===r); return row && row[3] > sc; }); }
function newRegressor(o){
  const sc = o.sc;
  G = baseG(sc, o.mode || 'real', 'reg');
  initWorld(sc);
  const fk = FOCUS[o.focus] ? o.focus : 'ji', st = { m:70, i:70, l:70, c:70, g:70 };
  const id = 'reg', b = sc - 21;
  G.people[id] = { id, n:o.name || '이현', fac:'free', city:o.city || 'ly', b, d:b+72, m:st.m, i:st.i, l:st.l, c:st.c, g:st.g, tr:'지장', tr2:[], ap:sc, alive:true, active:true, loy:100, army:null, reg:1 };
  if (FACES.includes(o.face)){ G.people[id].look = { img:o.face, skin:'a', hat:'none', hc:'', beard:'none', bc:'', eye:'calm', extra:'' }; G.people[id].female = +o.face.slice(4) >= 13; }
  if (o.role==='officer' && G.facs[o.fac] && G.facs[o.fac].alive){ G.people[id].fac = o.fac; G.people[id].city = capitalOf(o.fac); }
  setupPlayer(id);
  G.firstHist = null; G.protect = id;
  if (o.role==='ruler'){ const t = city(o.city); if (!t.owner){ createPlayerFaction(); transferCity(t, G.pfac, t.dev*800 + 2500); G.city = t.id; me().city = t.id; G.gold = 800; } }
  const knows = o.know!=='0';   /* 앞일을 아는 회귀자 / 모르는 보통 사람(정사의 부름이 켜진다) */
  G.reg = knows ? { focus:fk, hist:100, low:100, seen:{} } : null;
  const yName = { 184:'중평 원년', 190:'초평 원년', 196:'건안 원년', 200:'건안 5년', 207:'건안 12년', 219:'건안 24년', 228:'태화 2년' }[sc] || '';
  G.ev = null;
  if (!knows) news(`${sc}년(${yName}) ${G.month}월, ${city(G.city).n}. 이름 없는 젊은이 ${J(me().n,'이')} 난세에 첫발을 내디뎠다.`, true, true);
  else news(`눈을 뜨니 낯선 하늘이었다. ${sc}년(${yName}) ${G.month}월, ${city(G.city).n}. 밤새 펼쳐 두었던 그 이야기 속이다.`, true, true);
  if (knows) news(`그대는 앞일을 안다. 다만 역사를 바꿀수록 그 기억은 흐려질 것이다.`, true, true);
  G.mnews = [];
  startMonth(true);
}
/* 역사 일치도: 지금 천하의 주인들이 원작의 판도와 얼마나 같은가 */
function histOwnAt(y){ const ys = SCEN_YEARS.filter(v => v<=y); const pick1 = ys.length ? Math.max(...ys) : SCEN_YEARS[0]; const own = {}; for (const [f, cs] of Object.entries(SCEN[pick1].own)) cs.forEach(c => own[c] = f); return own; }
function histMatch(){
  const a = histOwnAt(G.year), nx = SCEN_YEARS.filter(v => v>G.year), b = nx.length ? histOwnAt(Math.min(...nx)) : a;
  let n = 0; const cs = allCities().filter(c => !c.tribe); for (const c of cs){ const o = c.owner || null; if (o===(a[c.id]||null) || o===(b[c.id]||null)) n++; }
  return Math.round(n / cs.length * 100);
}
function regYear(){
  if (!G.reg) return;
  const m = histMatch(); G.reg.low = Math.min(G.reg.low, m);
  const before = G.reg.hist; G.reg.hist = Math.round(Math.min(G.reg.hist, (G.reg.hist*2 + m)/3));
  if (before>=70 && G.reg.hist<70) news('기억 속 연도가 흐릿해지기 시작했다. 역사가 조금씩 어긋나고 있다.', true, true);
  if (before>=45 && G.reg.hist<45) news('이제 기억은 반쯤 엉켜 있다. 아는 역사와 눈앞의 천하가 다르다.', true, true);
  if (before>=25 && G.reg.hist<25) news('역사는 완전히 그대가 아는 길을 벗어났다. 이제 앞일은 아무도 모른다.', true, true);
}
function memories(){
  const h = G.reg ? G.reg.hist : 0, now = mi();
  return HIST_EV.filter(e => e[1]*12+e[2] >= now).slice(0, 10).map(([id,y,m,n,at,t,who]) => {
    const gone = who.filter(w => person(w) && !person(w).alive && person(w).d >= y);
    const broken = gone.length > 0;
    let when, text;
    if (h>=70){ when = `${y}년 ${m}월`; text = t; }
    else if (h>=45){ when = `${y}년 무렵`; text = t.split('. ')[0] + '…'; }
    else if (h>=25){ when = '언젠가'; text = '기억이 흐릿하다. 무언가 큰일이 있었던 것 같다.'; }
    else { when = '?'; text = ''; }
    return { id, when, n: h>=25 ? n : '???', where: h>=45 ? city(at).n : '', text, broken: broken && h>=25, gone: gone.map(w => person(w).n) };
  });
}
function openMemory(){
  const h = G.reg.hist, ms = memories();
  const bar = `<div style="height:8px;border-radius:4px;background:#26201c22;overflow:hidden;margin-top:6px"><div style="height:8px;width:${h}%;background:${h>=70?'#3d7a52':h>=45?'#a8822a':'#b3352a'}"></div></div>`;
  const rows = h < 25 ? `<p class="small">앞일이 보이지 않는다. 그대가 바꾼 천하는 이제 그대도 모르는 길을 간다.</p>` :
    ms.map(x => `<div class="card" style="padding:8px 10px;${x.broken?'opacity:.55':''}"><div class="row between"><b>${esc(x.n)}</b><span class="tiny muted">${x.when}${x.where?' · '+esc(x.where):''}</span></div>${SCENES.includes(x.id) && h>=45 ? `<img loading="lazy" decoding="async" class="rscene" src="art/s_${x.id}.webp" alt="" style="margin-top:6px">` : ''}${x.text?`<p class="small" style="margin-top:3px">${esc(x.text)}</p>`:''}${x.broken?`<p class="tiny" style="color:var(--red)">이미 어긋났다: ${x.gone.map(esc).join(', ')}이(가) 세상에 없다.</p>`:''}</div>`).join('') || '<p class="small muted">기억하는 큰일이 더 남아 있지 않다.</p>';
  sheet(`<h3>회귀자의 기억</h3><p class="small muted">${esc(FOCUS[G.reg.focus][0])}에 밝았던 현대인 · 역사 일치도 <b>${h}</b></p>${bar}<p class="tiny muted" style="margin:4px 0 8px">천하의 판도가 원작과 달라질수록 일치도가 떨어지고, 기억도 흐려진다.</p>${rows}<button class="btn2" data-close>닫기</button>`);
}

/* ---------------- 역사의 순간: 원작 사건이 그 달에 흘러가고, 회귀자는 기억으로 운명을 바꿀 수 있다 ---------------- */
const HIST_DEATH = {}; for (const [id, y, m, , , , who] of HIST_EV) for (const w of who){ const r = PEOPLE_DEF.find(x => x[0]===w); if (r && r[3]===y && !HIST_DEATH[w]) HIST_DEATH[w] = [y, m, id]; }
const HIST_STAT = { b191_xianshan:'i', b190_xingyang:'i', b197_wancheng:'m', b194_puyang:'i', b198_xiapi:'i', b200_guandu:'i', e200_sunce_death:'m', b199_yijing:'l', b200_baima:'m', b200_yanjin:'m', b190_sishui:'m', b190_hulao:'m' };
function histTick(){
  G.histDone = G.histDone || {};
  const now = mi(), match = G.reg ? G.reg.hist : histMatch();
  for (const e of HIST_EV){
    const [id, y, m, n, at, t, who] = e;
    if (y*12+m !== now || G.histDone[id]) continue;
    G.histDone[id] = 1;
    if (HIST_IF[id] && !HIST_IF[id]()) continue; /* 천자가 있는 곳이 역사와 다르면 그 일은 없다 */
    const ps = who.map(person).filter(Boolean), cs = (e[8]||[]).map(person).filter(Boolean);
    if ((!ps.length && !cs.length) || ps.some(p => !p.alive) || cs.some(p => !p.alive) || match < 45){ if (G.reg && match>=25) news(`원작에서는 이 무렵 「${n}」이 있었다. 이번 천하에서는 그 일이 일어나지 않았다.`, false, true); continue; }
    news(`「${n}」 ${t.split('. ')[0]}.`, true, false);
    histTalk(e);
    histFlow(id, at); histKill(id);
    if (SCENES.includes(id)) G.scene = id;
    if (!G.hduelOffer && !G.inArmy){
      let hd = null;
      for (const [a, b2, r] of (e[7]||[])){ if (a===G.pid || b2===G.pid){ const foe = a===G.pid ? b2 : a; if (person(foe) && active(person(foe))){ hd = { id, n, foe, at, r }; break; } } }
      if (!hd && (G.reg || me().custom || !PEOPLE_DEF.some(r => r[0]===G.pid)) && G.pfac && (G.city===at || city(G.city).adj.includes(at)))
        for (const [a, b2, r] of (e[7]||[])){ const A = person(a), Bp = person(b2); if (A && Bp && active(Bp) && A.fac===G.pfac && Bp.fac!==G.pfac){ hd = { id, n, foe:b2, at, r, sub:a }; break; } }
      if (hd) G.hduelOffer = hd;
    }
    const victims = ps.filter(p => p.d===y && p.id!==G.pid && p.id!==G.protect && active(p) && G.mode!=='virtual' && !(G.hduelOffer && G.hduelOffer.id===id && G.hduelOffer.foe===p.id));
    const canOffer = (G.reg ? G.reg.hist >= 45 : true) && !G.histOffer && !SIM;
    const near = canOffer ? victims.filter(p => G.reg ? ((G.pfac && p.fac===G.pfac) || bond(p.id)>=50 || isSworn(p.id) || p.city===G.city || city(G.city).adj.includes(at)) : ((G.pfac && p.fac===G.pfac && G.pfac!=='free') || bond(p.id)>=60 || isSworn(p.id))) : [];
    if (near.length) G.histOffer = { id, n, t, v:near.map(p => p.id), st: HIST_STAT[id] || 'i' };
    for (const p of victims) if (!near.includes(p)) killNpc(p, '전사');
  }
}

/* 역사의 흐름: 플레이어가 끼지 않은 원작 전투는 원작대로 끝난다 */
const HIST_FLOW = { b184_yingchuan:['han','hj'], b184_wancheng:['han','hj'], b184_guangzong:['han','hj'], b184_zhangbao_magic:['han','hj'] };
function histFlow(id, at){
  const fl = HIST_FLOW[id]; if (!fl) return;
  const [win, lose] = fl, c = city(at);
  if (c.owner!==lose || G.pfac===lose || !(G.facs[win] && G.facs[win].alive) || G.armies.some(a => a.fac===G.pfac && a.to===at)) return;
  for (const p of peopleIn(at, lose)) if (p.id!==G.pid && p.id!==fac(lose).ruler){ if (Math.random()<.4) killNpc(p, '전사'); else p.fac = 'free'; }
  transferCity(c, win, c.dev*900 + 2000, true);
}
/* 황건의 흐름 (2026-12-28 사장님 "황건적이 시작하자마자 전멸한다, 성이 훨씬 많아야 한다")
   - 시작할 때 여덟 주의 성 18곳을 쥔다(data/scenarios.json).
   - 사실 모드: 장각은 8월에 병으로, 장량은 10월, 장보는 11월에 죽는다(정사의 달). 그 뒤 본대는 무너지지만
     흑산(장연)·청주·여남·서주의 잔당은 성을 쥐고 버틴다. 정사에서도 190년대까지 남아 있었다.
   - 가상 모드: 정해진 멸망이 없다. 어느 쪽이든 그대가 황건을 이끌면 역사는 끼어들지 않는다.
   - 황건 AI에는 황건 사람만 모인다(유비·관우·조운 같은 이가 들어가 두목이 되던 것을 막음) */
class YellowTurban {
  static OWN = new Set(PEOPLE_DEF.filter(r => careerAt(r[0], 184)[1]==='hj').map(r => r[0]));
  static REMAIN = ['bh', 'py', 'sd', 'np', 'rn', 'wn', 'xp', 'sc'];
  static FATE = [['zhangjiao', 8, '장각이 병으로 죽었다. 황건의 무리가 하늘을 보며 통곡했다.'], ['zhangliang_hj', 10, '광종의 밤, 황보숭이 새벽에 들이쳐 장량을 베었다.'], ['zhangbao_hj', 11, '하곡양에서 장보가 무너졌다. 십만의 주검으로 경관을 쌓았다.']];
  static refuses(p, fid){ return fid==='hj' && fid!==G.pfac && !YellowTurban.OWN.has(p.id); }
  static month(){
    const F = G.facs.hj, now = mi(); if (G.scen!==184 || !F || !F.alive || G.pfac==='hj' || G.mode==='virtual' || G.year > 185 || G.flags.hjFall) return;
    for (const [id, m, t] of YellowTurban.FATE){ const p = person(id); if (p && p.alive && p.fac==='hj' && p.id!==G.pid && p.id!==G.protect && now >= 184*12 + m){ news(t, true, false); killNpc(p, '병사'); } }
    if (now >= 184*12 + 12 && F.alive){ G.flags.hjFall = 1; YellowTurban.collapse(); }
  }
  static collapse(){
    const all = citiesOf('hj'); let keep = all.filter(c => YellowTurban.REMAIN.includes(c.id)); if (!keep.length) keep = all.slice(0, 1); if (!keep.length) return;
    const home = keep[0].id, lost = all.filter(c => !keep.includes(c));
    for (const c of lost){ for (const p of npcs()) if (p.city===c.id && p.fac==='hj' && !p.army) p.city = home; transferCity(c, 'han', c.dev*900 + 2000, true); }
    for (const c of keep) c.troops = Math.max(c.troops, c.dev*1300 + 2500);
    if (lost.length) news('장각 형제를 잃은 황건의 본대가 무너졌다. 그러나 흑산과 청주, 여남의 잔당은 성을 쥐고 버틴다.', true, false);
  }
}

/* ---------------- 달력 ---------------- */
function calendar(ff){
  G.month++;
  if (G.month > 12){
    G.month = 1; G.year++;
    activate(ff);
    if (G.scen===184 && G.year>=190 && !G.flags.era190) eraShift190();
    if (!ff) regYear();
    if (!ff){
      const a = ageOf(me());
      G.maxAge = Math.max(G.maxAge, a);
      let d = a<35 ? -6 : a<45 ? 2 : a<55 ? 5 : a<65 ? 8 : 12;
      if (me().tr==='장수' && d>0) d = Math.ceil(d/2);
      if (d>0 && lg('hy')) d = Math.round(d*(lg('hy') >= 5 ? .5 : .75));
      if (d>0) d += ri(0,3);
      PlayerHP.add(-d);
      for (const k of G.kids) if (k.pid && person(k.pid) && person(k.pid).alive){ const q = person(k.pid); for (const st of ['m','i','l','c']) q[st] = Math.max(q[st], kidStat(k, st)); }
      for (const k of G.kids) if (G.year-k.born===15) news(`${J(k.n,'이')} 성인이 되었다. 후계자로 세울 수 있다.`, true, true);
    }
  }
}

/* ---------------- 시대 전환: 184년에 시작한 판은 190년 1월에 군웅할거로 넘어간다 ---------------- */
function eraShift190(){
  G.flags.era190 = 1;
  const S = SCEN[190], ownerOf = {};
  for (const [f, cs] of Object.entries(S.own)) for (const c of cs) ownerOf[c] = f;
  /* 황건이 남아 있어도 군웅이 일어날 성은 비켜 준다 (그대가 황건을 이끌 때는 그대로 둔다) */
  const hjKeep = G.facs.hj && G.facs.hj.alive ? citiesOf('hj').map(c => c.id).filter(id => G.pfac==='hj' || !ownerOf[id]) : [];
  if (!hjKeep.length && G.facs.hj && G.facs.hj.alive && G.pfac!=='hj') destroyFaction('hj', true);
  G.armies = G.armies.filter(a => a.fac==='hj');
  for (const p of Object.values(G.people)) if (p.army && !G.armies.some(a => a.id===p.army)) p.army = null;
  const meP = me(), playerRuled = Object.entries(S.rulers).find(([f, r]) => r===G.pid);
  const pf = G.pfac && G.pfac.startsWith('pf') ? G.pfac : null, pfCities = pf ? citiesOf(pf).map(c => c.id) : [];
  for (const F of Object.values(G.facs)) if (F.id!=='hj' && F.id!==pf){ F.ruler = null; F.alive = false; F.ally = {}; }
  for (const [f, rid] of Object.entries(S.rulers)){
    const r = person(rid); if (!r || !r.alive) continue;
    G.facs[f].ruler = rid; G.facs[f].alive = true; G.facs[f].gold = 600;
    const sr = SEALS[surnameOf(r.n)]; if (sr) G.facs[f].seal = sr;
  }
  for (const c of allCities()){
    if (c.tribe || hjKeep.includes(c.id) || pfCities.includes(c.id)) continue;
    const o = ownerOf[c.id] && G.facs[ownerOf[c.id]].alive ? ownerOf[c.id] : null;
    c.owner = o; c.gov = null; c.morale = 100;
    c.troops = o ? c.dev*1500 + 1500 : c.dev*300 + 700;
  }
  for (const p of Object.values(G.people)){
    if (p.id===G.pid || p.fam || !p.alive || (pf && p.fac===pf)) continue;
    if (p.fac==='hj' && hjKeep.length) continue;
    const row = PEOPLE_DEF.find(r => r[0]===p.id); if (!row) continue;
    const e = careerAt(p.id, 190);
    p.fac = G.facs[e[1]] && G.facs[e[1]].alive ? e[1] : 'free'; p.city = e[2];
    if (p.fac!=='free' && city(p.city).owner!==p.fac){ const c = capitalOf(p.fac); if (c) p.city = c; }
  }
  /* 제 성이 모두 남의 손에 있는 군웅은 가까운 빈 성에서 일어난다 */
  for (const f of Object.keys(S.rulers)) if (G.facs[f].alive && !citiesOf(f).length){ const h = S.own[f][0], c = allCities().filter(x => !x.owner && !x.tribe).sort((a, b) => dist(a.id, h) - dist(b.id, h))[0]; if (c){ c.owner = f; c.troops = c.dev*1500 + 1500; } }
  for (const [f, rid] of Object.entries(S.rulers)){ const r = person(rid); if (r && r.alive && rid!==G.pid){ r.fac = f; if (city(r.city).owner!==f) r.city = capitalOf(f) || S.own[f][0]; city(r.city).troops += 3000; } }
  G.inArmy = null; G.campaign = null; G.gov = null;
  if (playerRuled){
    const [f] = playerRuled; G.facs[f].ruler = G.pid; G.facs[f].alive = true; meP.fac = f; G.pfac = f; G.role = 'ruler';
    if (city(meP.city).owner!==f) meP.city = S.own[f][0]; G.city = meP.city; G.gold = Math.max(G.gold, 1200);
  } else if (!pf && (G.pfac==='han' || (G.pfac && !G.facs[G.pfac].alive))){
    const row = PEOPLE_DEF.find(r => r[0]===G.pid), e = row ? careerAt(G.pid, 190) : null;
    if (e && G.facs[e[1]] && G.facs[e[1]].alive){ G.pfac = e[1]; meP.fac = e[1]; G.role = 'officer'; meP.city = city(e[2]).owner===e[1] ? e[2] : capitalOf(e[1]); }
    else { G.pfac = null; meP.fac = 'free'; G.role = 'ronin'; G.rank = 0; }
    G.city = meP.city;
  }
  news('동탁이 낙양에 들어와 황제를 폐하고 세웠다. 한 조정의 권위는 무너지고, 천하는 군웅의 손으로 갈라졌다.', true, true);
  if (G.role==='ronin') news('섬기던 조정이 무너졌다. 이제 그대는 스스로 길을 찾아야 한다.', true, true);
}

