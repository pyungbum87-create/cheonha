/* ---------------- 2026-12-26 천자(헌제): 신하가 아니라 옹립하는 황제 ----------------
   사장님 "헌제는 옹립하는 형태로, 헌제가 있으면 성도(도성)를 만든다든지".
   헌제와 황후·귀인은 장수 목록에서 빠지고(p.court), 천자가 머무는 성이 '도성'이 된다. 그 성을 가진 세력이 천자를 받든다.
   G.emp = { at 도성, h 지금 받드는 세력, how 받드는 방식(bong 받든다 · hyup 끼고 호령한다), lv 궁궐 등급, dec 다음 조서를 낼 수 있는 달, end 한이 끝났는가 } */
const COURT_IDS = ['xiandi', 'fushou', 'dongguiren'];
const EMP_HOW = { bong:['천자를 받든다', '민심과 충성이 오른다. 조서는 여덟 달에 한 번.'], hyup:['천자를 끼고 호령한다', '조서를 넉 달마다 내고 공물을 많이 거둔다. 민심이 깎이고 밀조의 위험이 있다.'] };
const EMP_LV = [['임시 거처', 0], ['궁궐', 1500], ['종묘와 사직', 3000], ['태학과 황성', 5000]];
class Emperor {
  static p(){ return person('xiandi'); }
  static on(){ return !!(G && G.emp && !G.emp.end); }
  static holder(){ const c = Emperor.on() && city(G.emp.at); return c && c.owner && fac(c.owner) && fac(c.owner).alive ? c.owner : null; }
  static mine(){ return !!G.pfac && Emperor.holder()===G.pfac; }
  static ruling(){ return Emperor.mine() && G.role==='ruler'; }
  /** 도성 세금: 궁궐 등급마다 +10%. 끼고 호령하면 공물이 더 모인다 */
  static tax(c){ return Dynasty.tax(c)*Emperor.taxOwn(c); }
  static taxOwn(c){ return Emperor.on() && c.id===G.emp.at ? 1 + G.emp.lv*.1 + (G.emp.how==='hyup' ? .1 : 0) : 1; }
  /** 천자를 받드는 다른 세력은 명분이 있어 병사가 조금 더 모인다 */
  static grow(f){ return Emperor.on() && f.id!==G.pfac && Emperor.holder()===f.id ? 1.1 : 1; }
  /** 190년(헌제 즉위 뒤)~220년(선양) 사이의 판이면 천자 자리를 만든다. 옛 저장에서 부하로 있던 헌제도 여기서 황제로 옮긴다 */
  static ensure(){
    if (!G || G.emp || G.pid==='xiandi' || G.taleBack) return;
    const p = Emperor.p(), now = mi(); if (!p || !p.alive || now < 190*12 + 1 || now >= 220*12 + 11) return;
    const own = p.fac!=='free' && fac(p.fac) && fac(p.fac).alive ? p.fac : null, c = city(p.city);
    const at = own && c.owner!==own ? capitalOf(own) || c.id : c.tribe ? 'ly' : c.id;
    G.emp = { at, h:null, how:null, lv:0, dec:now + 3 }; G.emp.h = Emperor.holder();
    const wives = new Set(spList().map(s => s.named));
    for (const id of COURT_IDS){ const q = person(id); if (!q || q.id===G.pid || wives.has(id)) continue; q.court = 1; q.active = false; q.army = null; if (city(q.city) && city(q.city).gov===id) city(q.city).gov = null; }
    if (Emperor.ruling()) Emperor.ask();
  }
  /** 천자를 처음 얻은 달: 어떻게 모실지 정한다 */
  static ask(){
    if (Dynasty.on()){ G.emp.end = 'me'; G.renBonus = (G.renBonus||0) + 80; news(`헌제 유협이 ${facName(G.pfac)}에 항복했다. 황제는 그를 산양공으로 봉했다. (명망 +80)`, true, true); return; }   /* 이미 황제면 옹립하지 않는다 */
    const c = city(G.emp.at);
    talkQ({ title:'천자를 맞이하다', bg:'bg_palace', lines:[[null, `${c.n}에 천자의 수레가 머물러 있다. 열두 줄 면류관 아래 지친 얼굴이 그대를 본다.`], ['xiandi', '짐이 의지할 곳은 이제 그대뿐이오. 한실을 어찌할 생각이오?']], choices:[
      { t:EMP_HOW.bong[0], sub:'민심 +10 · 장수 충성 +5 · 조서 여덟 달에 한 번', cn:'emp', arg:'how', arg2:'bong' },
      { t:EMP_HOW.hyup[0], sub:'금 600 · 조서 넉 달에 한 번 · 민심 -8 · 밀조의 위험', cn:'emp', arg:'how', arg2:'hyup' } ] });
  }
  /** 성의 주인이 바뀌었을 때(transferCity 끝) */
  static moved(t, of, nf, ff){
    if (!Emperor.on() || t.id!==G.emp.at || of===nf) return; const E = G.emp; E.h = nf; E.how = null; E.dec = mi() + 3;
    if (!nf) return;
    if (nf===G.pfac && G.role==='ruler'){ news(`천자가 우리 손에 들어왔다. ${J(t.n,'이')} 도성이 된다.`, true, true); Emperor.ask(); }
    else if (!ff || of===G.pfac) news(`천자가 ${facName(nf)}의 손에 들어갔다.${of===G.pfac ? ' 우리는 천자를 빼앗겼다.' : ''}`, true, of===G.pfac);
    if (of===G.pfac && G.role==='ruler') G.trust = clamp(G.trust - 8);
  }
  static go(cid, msg){ const E = G.emp, c = city(cid); if (!c || cid===E.at) return; const old = E.h; E.at = cid; E.mv = mi(); if (E.lv > 1) E.lv--; E.h = Emperor.holder(); if (E.h!==old){ E.how = null; E.dec = mi() + 3; if (Emperor.ruling()) Emperor.ask(); } const p = Emperor.p(); p.city = cid; if (msg) news(msg, true, Emperor.mine()); }
  static month(){
    Emperor.ensure(); if (!Emperor.on()) return;
    const E = G.emp, now = mi(), h = Emperor.holder(), ai = h && h!==G.pfac, me_ = h===G.pfac && G.role==='ruler';
    /* 역사의 길: 그때 천자를 쥔 쪽이 AI일 때만 역사대로 흐른다 */
    if (ai && h==='dz' && E.at==='ly' && !E.burn && city('ca').owner==='dz' && now >= 190*12 + 3){ E.burn = 1; city('ly').dev = Math.max(2, city('ly').dev - 3); Emperor.go('ca', '동탁이 천자를 끌고 장안으로 옮겨 갔다. 낙양의 궁궐과 민가가 이백 리에 걸쳐 불탔다.'); return; }
    if (ai && E.at==='ca' && ['dz', 'lj'].includes(h) && now >= 195*12 + 7 && now < 197*12) return Emperor.go('ly', '이각과 곽사가 서로 싸우는 틈에 천자가 장안을 빠져나왔다. 양봉과 동승이 황하를 건너 폐허가 된 낙양으로 모셨다.');
    { const wc = city('xc'); if (E.at==='ly' && h!==G.pfac && now >= 196*12 + 8 && now < 198*12 && wc.owner==='wei' && !(G.pfac==='wei' && G.role==='ruler')) return Emperor.go('xc', '조조가 천자를 허도로 모셨다. 이제 조조의 말은 곧 조서가 된다.'); }
    if (ai && h==='wei' && G.year===220 && G.month>=11){ E.end = 'wei'; news('천자가 조비에게 옥새를 넘겼다. 사백 년을 이어 온 한나라가 끝나고 위나라가 섰다. 헌제는 산양공이 되어 조용히 물러났다.', true, true);
      talkQ({ title:'선양', bg:'bg_palace', lines:[[null, '220년 겨울 번양의 수선대. 옥새가 유협의 손을 떠났다.'], ['xiandi', '한의 운수가 다하였으니, 덕 있는 이에게 자리를 넘기노라.']] }); return; }
    if (now >= 234*12 + 3){ E.end = 'gone'; news('천자 유협이 세상을 떠났다. 한실의 마지막 불씨가 꺼졌다.', true, Emperor.mine()); return; }
    if (!h){ /* 주인 없는 성에 남은 천자는 가까운 큰 세력에게 간다 */
      const near = aliveFacs().filter(f => f.id!==G.pfac && citiesOf(f.id).length).map(f => capitalOf(f.id)).filter(Boolean).sort((a, b) => dist(a, E.at) - dist(b, E.at))[0];
      if (near && now % 6===0) Emperor.go(near, `떠돌던 천자를 ${facName(city(near).owner)}이(가) ${J(city(near).n,'으로')} 모셨다.`); return; }
    if (ai){ const cap = capitalOf(h); const edge = city(E.at).adj.some(a => hostile(h, city(a).owner)) && cap && !city(cap).adj.some(a => hostile(h, city(a).owner)); if (cap && cap!==E.at && !city(cap).tribe && city(cap).dev >= 5 && !besieged(E.at) && now - (E.mv||0) > 36 && (now >= 197*12 || E.at!=='ca') && Math.random() < (edge ? .1 : .02)) Emperor.go(cap, visible(cap) ? `${facName(h)}이(가) 천자를 ${J(city(cap).n,'으로')} 옮겼다.` : null);
      if (G.role==='ruler' && G.pfac && hostile(G.pfac, h) && citiesOf(G.pfac).some(c => c.adj.some(a => city(a).owner===h)) && Math.random() < .025){ G.trust = clamp(G.trust - 4); news(`${facName(h)}이(가) 천자의 조서를 내세워 그대를 역적이라 불렀다. 민심이 흔들린다.`, true, true); }
      return; }
    if (!me_) return;
    if (!E.how) { if (!(G.talks||[]).some(t => t.title==='천자를 맞이하다')) Emperor.ask(); return; }
    if (E.how==='bong'){ if (now % 3===0) G.trust = clamp(G.trust + 1 + (E.lv > 1 ? 1 : 0)); }
    else { G.gold += citiesOf(G.pfac).length*6 + 40; if (now % 4===0) G.trust = clamp(G.trust - 1);
      if (Math.random() < .015 && now - (E.plot||0) > 24){ E.plot = now; talkQ({ title:'옷띠 속의 밀조', bg:'bg_wallnight', lines:[[null, '천자가 가까운 신하에게 내린 옷띠에서 피로 쓴 글이 나왔다. 그대를 없애라는 밀조였다.'], ['xiandi', '…그 글은 짐이 쓴 것이오. 짐은 허수아비로 늙고 싶지 않았소.']], choices:[
        { t:'글을 불태우고 천자를 제대로 받든다', sub:'민심 +8 · 받드는 쪽으로 바뀜', cn:'emp', arg:'plot', arg2:'yield' }, { t:'가담한 신하를 엄히 벌한다', sub:'민심 -10 · 충의 장수 충성 -8 · 금 500 몰수', cn:'emp', arg:'plot', arg2:'purge' } ] }); } }
  }
  /** 대화 창의 선택 */
  static choose(k, a){ return Emperor.CH[k] ? Emperor.CH[k](a) : null; }
  static CH = {
    how(a){ if (!Emperor.ruling()) return null; G.emp.how = a; const mineP = npcs().filter(p => p.fac===G.pfac);
      if (a==='bong'){ G.trust = clamp(G.trust + 10); for (const p of mineP) p.loy = clamp((p.loy??70) + 5); return '그대는 무릎을 꿇고 천자를 받들겠다고 맹세했다. 이제 한실을 돕는 군대다.'; }
      G.gold += 600; G.trust = clamp(G.trust - 8); return '천자는 말없이 고개를 숙였다. 이제 그대의 말이 곧 조서다.'; },
    plot(a){ if (a==='yield'){ G.emp.how = 'bong'; G.trust = clamp(G.trust + 8); return '글을 불태웠다. 천자의 눈빛이 처음으로 누그러졌다.'; }
      G.trust = clamp(G.trust - 10); G.gold += 500; for (const p of npcs()) if (p.fac===G.pfac && hasT(p, 'chungjeol')) p.loy = clamp((p.loy??70) - 8); return '도성에 피바람이 불었다. 아무도 천자 곁에서 입을 열지 않는다.'; }
  };
  /* ---- 조서: 천자의 이름으로 천하에 내리는 글 ---- */
  static nb(){ return [...new Set(citiesOf(G.pfac).flatMap(c => c.adj.map(a => city(a).owner)))].filter(f => f && f!==G.pfac && fac(f).alive); }
  static peaceP(f){ return clamp(.35 + me().c/250 + (G.emp.how==='bong' ? .15 : 0) + G.emp.lv*.05 - (totalTroops(f) > totalTroops(G.pfac)*1.5 ? .2 : 0), .1, .9); }
  static EDICT = {
    foe:{ n:'토벌의 조서', gl:'討', sub:'이웃 적 하나를 역적으로 · 동맹이 끊기고 장수 충성 -8, 병력 -6%', pick:() => Emperor.nb().filter(f => hostile(G.pfac, f)), run(f){ const F = fac(f); for (const o of Object.values(G.facs)) if (o.ally) delete o.ally[f]; F.ally = {}; for (const p of npcs()) if (p.fac===f && p.id!==F.ruler) p.loy = clamp((p.loy??70) - 8); for (const c of citiesOf(f)) c.troops = Math.round(c.troops*.94); return `「역적 ${person(F.ruler).n}을(를) 쳐라」 조서가 천하에 돌았다. ${facName(f)}의 동맹이 모두 등을 돌렸다.`; } },
    peace:{ n:'화친의 조서', gl:'和', sub:'이웃 적 하나와 1년 동안 싸움을 멈춘다', pick:() => Emperor.nb().filter(f => hostile(G.pfac, f)), pct:f => Emperor.peaceP(f), run(f){ if (Math.random() > Emperor.peaceP(f)) return `${facName(f)}이(가) 조서를 받고도 군사를 물리지 않았다.`; fac(G.pfac).ally[f] = 12; fac(f).ally[G.pfac] = 12; return `${facName(f)}이(가) 천자의 뜻을 받들어 1년 동안 군사를 멈추기로 했다.`; } },
    rank:{ n:'벼슬을 내리는 조서', gl:'爵', sub:'금 300 · 모든 장수 충성 +7, 명망 +20', gold:300, run(){ for (const p of npcs()) if (p.fac===G.pfac) p.loy = clamp((p.loy??70) + 7); G.renBonus = (G.renBonus||0) + 20; return '장수들이 천자 앞에 엎드려 인수를 받았다. 이제 모두 한나라의 장군이다.'; } },
    call:{ n:'공물의 조서', gl:'貢', sub:'제후들에게 공물을 바치라 명한다 · 끼고 호령할 때 두 배', run(){ let g = 0; const L = []; for (const f of aliveFacs()){ if (f.id===G.pfac || !citiesOf(f.id).length) continue; if (Math.random() < (hostile(G.pfac, f.id) ? .3 : .8)){ g += 40 + citiesOf(f.id).length*25; L.push(facName(f.id)); } } g = Math.round(g*(G.emp.how==='hyup' ? 2 : 1)); G.gold += g; return g ? `${L.slice(0, 3).join('·')}${L.length > 3 ? ` 등 ${L.length}곳` : ''}에서 공물 ${fmt(g)}금을 보내왔다.` : '아무도 공물을 보내지 않았다. 한실의 위엄이 땅에 떨어졌다.'; } }
  };
  static edict(k, f){ const D = Emperor.EDICT[k], E = G.emp; if (!Emperor.ruling() || !E.how || mi() < E.dec) return; if (D.gold && G.gold < D.gold) return toast(`금 ${D.gold}이 필요하다.`, [], true); if (!spend(D.gold||0)) return toast('이번 달 행동력이 없다.', [], true);
    E.dec = mi() + (E.how==='hyup' ? 4 : 8); const t = D.run(f); Snd.sfx('gong'); news(t, true, true); toast(t); }
  static move(cid){ const c = city(cid); if (!Emperor.ruling() || !c || c.owner!==G.pfac) return; if (G.gold < 800 || !spend(800)) return toast('금 800과 행동력이 필요하다.', [], true); Emperor.go(cid, `천자를 ${J(c.n,'으로')} 모시고 도읍을 옮겼다. ${J(c.n,'이')} 새 도성이 되었다.`); Snd.sfx('gong'); toast(`${J(c.n,'을')} 도성으로 삼았다.`, [['도성 세금 +', true]]); }
  static build(){ const E = G.emp, n = E.lv + 1, L = EMP_LV[n]; if (!Emperor.ruling() || !L) return; if (G.gold < L[1] || !spend(L[1])) return toast(`금 ${fmt(L[1])}과 행동력이 필요하다.`, [], true);
    const c = city(E.at); E.lv = n; if (c.dev < 10) c.dev++; G.trust = clamp(G.trust + 4); G.renBonus = (G.renBonus||0) + 30; Snd.sfx('gong'); news(`도성 ${c.n}에 ${J(L[0],'을')} 세웠다. 피란 갔던 백성과 선비가 돌아온다.`, true, true); toast(`${L[0]} 완성`, [['도성 세금 +10%', true], ['개발 +1', true], ['민심 +4', true], ['명망 +30', true]]); }
  /** 선양: 한나라를 끝내고 새 나라를 연다 */
  static canThrone(){ return Emperor.ruling() && TribeCity.held(G.pfac) >= Math.round(CITY_RAW.length*.4); }
  static throne(){ if (!Emperor.canThrone()) return; const bong = G.emp.how==='bong'; G.emp.end = 'me'; G.flags.throne = mi(); G.trust = clamp(G.trust - (bong ? 6 : 15)); G.renBonus = (G.renBonus||0) + 150;
    for (const p of npcs()) if (p.fac===G.pfac) p.loy = clamp((p.loy??70) + (hasT(p, 'chungjeol') ? -10 : 6));
    const L = aliveFacs().filter(f => f.id!==G.pfac && citiesOf(f.id).length && hostile(G.pfac, f.id)); for (const a of L) for (const b of L) if (a!==b) a.ally[b.id] = 18;
    talkQ({ title:'선양', bg:'bg_palace', lines:[[null, '높은 단 위에서 천자가 옥새를 두 손으로 내밀었다.'], ['xiandi', '한의 운수가 다하였소. 백성을 부탁하오.'], ['me', '그대를 산양공으로 모시고, 한의 종묘를 끊지 않겠소.'], [null, L.length > 1 ? '새 나라가 열렸다. 그러나 천하의 제후들이 역적을 치겠다며 손을 잡았다.' : '새 나라가 열렸다.']] });
    news(`${me().n}이(가) 천자의 자리를 물려받아 새 나라를 열었다.`, true, true); Dynasty.found(G.emp.at, G.emp.lv); }
  /* ---- 화면 ---- */
  static mapSvg(){ if (!Emperor.on()) return Dynasty.mapSvg(); const c = city(G.emp.at), y = c.y + 8.2; return `<g class="citybtn" data-sheet="emperor" role="button" tabindex="0" aria-label="천자가 있는 도성">${icoS(c.x, c.y, `<rect x="${f1(c.x-5)}" y="${f1(y-2.4)}" width="10" height="4.2" rx="2.1" fill="#c9a227" stroke="#6b4a12" stroke-width=".3"/><text x="${f1(c.x)}" y="${f1(y+.8)}" text-anchor="middle" font-size="2.9" font-weight="800" fill="#3a2606" font-family="Pretendard, sans-serif">천자</text>`)}</g>` + Dynasty.mapSvg(); }
  static cityLine(c){ return Dynasty.cityLine(c) + Emperor.cityLineOwn(c); }
  static cityLineOwn(c){ return Emperor.on() && c.id===G.emp.at ? `<button class="empline" data-sheet="emperor">${pp(Emperor.p(), 40)}<span class="grow"><b>도성 · 천자가 머무는 성</b><small>${EMP_LV[G.emp.lv][0]} · ${Emperor.ruling() ? (G.emp.how ? EMP_HOW[G.emp.how][0] : '아직 모실 방법을 정하지 않았다') : '세금 +' + Math.round((Emperor.tax(c) - 1)*100) + '%'}</small></span><span>▸</span></button>` : ''; }
  static open(){
    if (!Emperor.on()) return toast('지금 천하에는 받들 천자가 없다.', [], true);
    const E = G.emp, c = city(E.at), h = Emperor.holder(), rul = Emperor.ruling(), wait = Math.max(0, E.dec - mi()), nx = EMP_LV[E.lv + 1];
    const btn = (id, gl, t, s, off) => `<button class="mrow" data-em="${id}" ${off ? 'disabled' : ''}><span class="mg" style="--c:#a8822a">${gl}</span><span class="grow"><b>${t}</b><small>${s}</small></span></button>`;
    const head = `<div class="cu-head"><h3>천자</h3><button class="icon" data-close aria-label="닫기">✕</button></div><div class="row" style="gap:12px">${pp(Emperor.p(), 84, 'sq')}<div><b style="font-size:20px">헌제 유협</b><div class="small muted">${ageOf(Emperor.p())}세 · 도성 ${esc(c.n)} (${EMP_LV[E.lv][0]})<br>${h ? (h===G.pfac ? '우리가 모시고 있다' : `${esc(facName(h))}의 손에 있다`) : '의지할 곳을 찾고 있다'}</div></div></div>`;
    const body = !rul ? `<p class="small">${Emperor.mine() ? '주공이 천자를 모시고 있다.' : `천자가 머무는 <b>${esc(c.n)}</b>을(를) 얻으면 천자를 옹립할 수 있다. 천자를 모신 세력은 조서를 내려 천하를 움직인다.`}</p>` : !E.how ? '<p class="small">먼저 천자를 어떻게 모실지 정해야 한다.</p>' + btn('ask', '拜', '천자를 뵙는다', '받들 것인가, 끼고 호령할 것인가') :
      `<p class="small"><b>${EMP_HOW[E.how][0]}</b> — ${EMP_HOW[E.how][1]}</p><span class="lbl">조서 ${wait ? `· ${wait}개월 뒤에 낼 수 있다` : '· 지금 낼 수 있다'} (행동력 1)</span><div class="mlist">${Object.entries(Emperor.EDICT).map(([k, D]) => btn('ed:' + k, D.gl, D.n, D.sub, wait || G.ap <= 0 || (D.pick && !D.pick().length))).join('')}</div>
      <span class="lbl">도성</span><div class="mlist">${nx ? btn('build', '宮', `${nx[0]}을(를) 세운다`.replace('사직을(를)', '사직을').replace('궁궐을(를)', '궁궐을').replace('황성을(를)', '황성을'), `금 ${fmt(nx[1])} · 도성 세금 +10%, 개발 +1, 민심 +4, 명망 +30`, G.gold < nx[1] || G.ap <= 0) : ''}${btn('move', '遷', '도읍을 옮긴다', '금 800 · 다른 성을 도성으로 삼는다 (궁궐은 한 등급 낮아진다)', G.gold < 800 || G.ap <= 0 || citiesOf(G.pfac).length < 2)}${btn('throne', '禪', '자리를 물려받는다 (선양)', Emperor.canThrone() ? '한나라가 끝나고 새 나라가 선다 · 명망 +150 · 제후들이 손을 잡고 일어난다' : `성 ${Math.round(CITY_RAW.length*.4)}곳을 다스려야 한다 (지금 ${TribeCity.held(G.pfac)}곳)`, !Emperor.canThrone())}</div>`;
    const bg = sheet(head + body);
    const pickF = (k, D) => { const b2 = sheet(`<h3>${D.n}</h3><div class="mlist">${D.pick().map(f => `<button class="mrow" data-ef="${f}"><span class="mg" style="--c:${facColor(f)}">${esc(facFlag(f))}</span><span class="grow"><b>${esc(facName(f))}</b><small>성 ${citiesOf(f).length} · 병력 ${fmt(totalTroops(f))}${D.pct ? ` · 받아들일 가능성 ${Math.round(D.pct(f)*100)}%` : ''}</small></span></button>`).join('')}</div><button class="btn2" data-close>그만둔다</button>`); b2.querySelectorAll('[data-ef]').forEach(b => b.onclick = () => { b2.remove(); Emperor.edict(k, b.dataset.ef); save(); render(); }); };
    const DO = { ask(){ Emperor.ask(); }, build(){ Emperor.build(); }, throne(){ const b2 = sheet('<h3>한나라를 끝낼 것인가</h3><p class="small">되돌릴 수 없다. 적대하는 제후들이 모두 손을 잡고, 한실에 충성하는 장수들의 마음이 떠난다.</p><button class="btn fac" id="thY">자리를 물려받는다</button><button class="btn2" data-close>아직 때가 아니다</button>'); b2.querySelector('#thY').onclick = () => { b2.remove(); Emperor.throne(); save(); render(); }; },
      move(){ const b2 = sheet(`<h3>새 도성</h3><div class="chips">${citiesOf(G.pfac).filter(x => x.id!==E.at).sort((a, b) => b.dev - a.dev).map(x => `<button class="ghost" data-mv="${x.id}">${x.n} · 개발 ${x.dev}</button>`).join('')}</div><button class="btn2" data-close>그만둔다</button>`); b2.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { b2.remove(); Emperor.move(b.dataset.mv); save(); render(); }); } };
    bg.querySelectorAll('[data-em]').forEach(b => b.onclick = () => { const [a, k] = b.dataset.em.split(':'); bg.remove(); if (k){ const D = Emperor.EDICT[k]; if (D.pick) return pickF(k, D); Emperor.edict(k); } else DO[a](); save(); render(); });
  }
}
/* 천자에 얽힌 역사 사건은 천자가 역사와 같은 곳에 있을 때만 */
const HIST_IF = { e195_xiandi_east:() => !Emperor.on() || Emperor.holder()!==G.pfac, e196_xudu:() => !Emperor.on() || Emperor.holder()==='wei', e199_yidai:() => !Emperor.on() || Emperor.holder()==='wei' };
