/* =====================================================================
   2027-01-01 부족의 전쟁 (사장님: "부족들이 병력을 갖고 다른 성을 점거하기도 하고, 합심해서 대군을 일으키기도")
   - 봉기: 독립한 부족이 정사의 우두머리를 중심으로 일어나 진짜 세력(tb_부족)이 된다. 그때부터 군대를 보내고 성을 차지하고 다스린다.
   - 손 닿는 땅(reach)과 성 수(max)에 한계가 있다. 본거지만 남으면 깃발을 내리고 다시 독립한 부족으로 돌아간다.
   - 대연합: 북방(오환·남흉노·강)·남방(남만·산월·무릉만)이 함께 한 나라를 친다. 그대가 표적이면 석 달 전에 첩보가 온다.
   - 정사에서 실제로 일어난 때(era)에 훨씬 잦고, 현실 모드에서는 2년 반 뒤 차지한 땅을 놓고 돌아간다.
   병력은 게임 추정(정사에는 오환 기병 "수만" 처럼 대략만 전한다).
   chiefs: [id, 이름, 출생, 사망, 무, 지, 통, 매] (출생은 추정) 또는 이미 있는 인물의 id
   ===================================================================== */
const TRIBE_WAR = {
  wuhuan:{ men:30000, color:'#6d5a8f', max:4, reach:['yp','bp','ji','np','jny','ye'], era:[[187,189],[205,207]], chiefs:[['tb_qiuliju','구력거',140,193,80,55,78,66], ['tb_tadun','답돈',165,207,88,50,82,64], ['tb_louban','누반',186,238,70,46,62,55]] },
  xiongnu:{ men:20000, color:'#8a6a3c', max:3, reach:['jny','sd','hn','ly'], era:[[190,196],[202,203]], chiefs:[['tb_yufuluo','어부라',150,195,80,50,74,58], ['tb_huchuquan','호주천',158,216,72,52,68,55], ['tb_qubei','거비',170,240,70,55,66,58]] },
  qiang:{ men:28000, color:'#a0522d', max:4, reach:['ww','ts','ad','ca','hz'], era:[[184,187],[211,214],[240,249]], chiefs:[['tb_beigong','북궁백옥',145,187,78,50,72,60], ['tb_agui','아귀',165,213,74,45,68,55], ['tb_midang','미당',195,255,76,50,70,58]] },
  nanman:{ men:32000, color:'#4f7a3a', max:4, reach:['jg','jzh','jz','cd'], era:[[223,226]], chiefs:['menghuo', ['tb_gaoding','고정',180,225,74,48,68,52]] },
  shanyue:{ men:24000, color:'#3f7f7a', max:3, reach:['kj','yz','wx','cs','lu'], era:[[195,206],[215,218],[234,237]], chiefs:[['tb_zulang','조랑',165,225,76,45,66,54], ['tb_panlin','반림',170,222,70,42,62,48], ['tb_feizhan','비잔',180,230,68,46,64,50]] },
  wuling:{ men:18000, color:'#7f4a5e', max:3, reach:['wl','ll','jl','chs'], era:[[219,222]], chiefs:['shamoke'] }
};
const TRIBE_LEAGUE = { n:['북방 세 부족', ['wuhuan','xiongnu','qiang']], s:['남방 세 부족', ['nanman','shanyue','wuling']] };
class TribeWar {
  static fid(k){ return 'tb_' + k; }
  static live(k){ const F = G.facs[TribeWar.fid(k)]; return F && F.alive ? F : null; }
  static kind(fid){ const F = fid && G.facs[fid]; return F && F.tribe || null; }
  static inEra(k){ return TRIBE_WAR[k].era.some(([a, b]) => G.year >= a && G.year <= b); }
  /** 지금 무리를 이끌 우두머리. 정사의 인물이 없으면 봉기하지 않는다 */
  static chief(k){
    for (const r of TRIBE_WAR[k].chiefs){ const id = Array.isArray(r) ? r[0] : r, p = person(id);
      if (p){ if (p.alive && active(p) && p.fac==='free' && !p.army && p.id!==G.pid && !(G.retinue||[]).includes(p.id)) return p; continue; }
      if (!Array.isArray(r) || G.year < r[2] + 20 || G.year > r[3]) continue;
      const q = G.people[id] = { ...PeopleFill.make([...r, 'a', '', r[2] + 16], 'free', TRIBE_CITY[k][0], G.year), active:true, tb:1, look:{ img:'face' + String(1 + hashStr(id)%12).padStart(2, '0'), skin:'a', hat:'none', hc:'', beard:'none', bc:'', eye:'calm', extra:'' } }; if (G.bond) G.bond[id] = 0; return q; }
    return null; }
  static can(k){ const c = TribeCity.of(k), S = tribeSt(k); return !!c && !c.owner && S.vas <= 0 && !besieged(c.id) && c.troops >= TribeCity.cap(k)*.5; }
  /** 칠 만한 성: 손 닿는 땅 가운데 벗이 아닌 나라의, 지키는 힘이 약한 곳 */
  static target(k, only){ const f = TribeWar.fid(k), home = TribeCity.of(k);
    return TRIBE_WAR[k].reach.map(city).filter(t => t.owner && t.owner!==f && (!only || t.owner===only) && !allied(f, t.owner) && !tribeFriendOf(t.owner, k) && t.adj.some(a => city(a).owner===f || a===home.id) && !TribeWar.truce(t.owner)).sort((a, b) => a.troops*(1 + a.wall/300) - b.troops*(1 + b.wall/300))[0] || null; }
  /** 막 일어선 작은 나라의 플레이어는 첫해에 치지 않는다 */
  static truce(fid){ return fid===G.pfac && G.role==='ruler' && citiesOf(fid).length <= 2 && mi() - ((G.flags||{}).rStart ?? -99) < 24; }
  static rise(k, ff, only, big){
    if (!TribeWar.can(k)) return null; const t = TribeWar.target(k, only), p = t && TribeWar.chief(k); if (!p) return null;
    const T = TRIBES[k], W = TRIBE_WAR[k], id = TribeWar.fid(k), c = TribeCity.of(k);
    G.facs[id] = { id, seal:T.gl, color:W.color, ruler:p.id, alive:true, gold:800, ally:{}, tribe:k, nm:T.n, since:mi() };
    c.owner = id; c.gov = p.id; c.troops = Math.round(Math.max(c.troops, W.men)*(big ? 1.5 : 1)); HistoryDirector.join(p, id, null);
    if (G.pfac && tribeAlly(k)) TribeWar.pact(id, G.pfac, 24);
    TribeWar.march(k, t, ff, big);
    if (!ff && !big) news(`${T.n}의 ${J(p.n,'이')} 무리를 모아 일어났다! ${fmt(c.troops)} 남짓한 군사가 ${facName(t.owner)}의 ${J(t.n,'을')} 노린다.`, true, t.owner===G.pfac);
    return t; }
  static pact(a, b, m){ G.facs[a].ally[b] = Math.max(G.facs[a].ally[b]||0, m); G.facs[b].ally[a] = Math.max(G.facs[b].ally[a]||0, m); }
  static march(k, t, ff, big){ const c = TribeCity.of(k), F = TribeWar.live(k); if (!F || c.owner!==F.id || besieged(c.id)) return; const n = Math.round(c.troops*(big ? .75 : .65)), r = person(F.ruler); if (n < 3000) return;
    c.troops -= n; createArmy({ fac:F.id, gens: r && !r.army && r.city===c.id ? [r.id] : [], troops:n, from:c.id, to:t.id, kind:'attack', food:9, train:62, morale:100 }); }
  /** AI 공격 점수: 부족은 손 닿는 땅만, 정한 수까지만 */
  static pull(fid, t){ const k = TribeWar.kind(fid); if (!k) return TribeWar.kind(t.owner) && !t.tribe ? 1.4 : 1; if (t.tribe) return t.tribe===k ? 3 : 0; return TRIBE_WAR[k].reach.includes(t.id) && citiesOf(fid).length <= TRIBE_WAR[k].max && !tribeFriendOf(t.owner, k) ? 1.3 : 0; }
  /** 부족 밑으로는 이름난 장수가 스스로 들어가지 않고, 부족의 우두머리는 떠돌다 남에게 출사하지 않는다 */
  static shy(p, fid){ return !!(p.tb || TribeWar.kind(fid)); }
  static month(ff){
    for (const k of Object.keys(TRIBE_WAR)){ const F = TribeWar.live(k);
      if (!F){ if (Math.random() < TribeWar.rate(k)) TribeWar.rise(k, ff); continue; }
      const cs = citiesOf(F.id), home = TribeCity.of(k), out = armiesOf(F.id).length; if (!cs.length) continue;
      if (home.owner===F.id && !out && cs.length===1 && mi() - F.since > 8) TribeWar.settle(k, ff, `${TRIBES[k].n}이(가) 싸움을 멈추고 제 땅으로 돌아갔다.`);
      else if (HistoryDirector.on() && mi() - F.since > 30 && !out && !cs.some(c => besieged(c.id))) TribeWar.settle(k, ff, `${TRIBES[k].n}이(가) 차지했던 땅을 버리고 본거지로 물러갔다.`); }
    TribeWar.league(ff); }
  static rate(k){ const real = HistoryDirector.on(), e = TribeWar.inEra(k), S = G.pfac ? tribeSt(k).rel : 0; return (e ? .022 : real ? .0008 : .0022)*(S <= -30 && TRIBE_WAR[k].reach.some(c => city(c).owner===G.pfac) ? 1.8 : 1); }
  static settle(k, ff, msg){ const F = TribeWar.live(k), home = TribeCity.of(k), r = person(F.ruler), n = armiesOf(F.id).reduce((a, x) => a + x.troops, 0), own = home.owner===F.id;
    for (const c of citiesOf(F.id)) transferCity(c, null, c.id===home.id ? Math.min(TribeCity.cap(k), c.troops + n) : Math.min(c.troops, 3500), true, true);
    destroyFaction(F.id, true); if (r && own && active(r) && r.fac==='free') r.city = home.id;
    if (!ff) news(msg, true, false); }
  /* ---- 대연합 ---- */
  static league(ff){
    const L = G.trWar || (G.trWar = { plan:null, last:-999 });
    if (L.plan){ if (mi() >= L.plan.at){ const P = L.plan; L.plan = null; TribeWar.burst(P, ff); } return; }
    if (mi() - L.last < 120 || Math.random() > (HistoryDirector.on() ? .002 : .0035)) return;
    for (const g of shuffle(Object.keys(TRIBE_LEAGUE))){ const ks = TRIBE_LEAGUE[g][1].filter(k => TribeWar.can(k)), cnt = {};
      for (const k of ks) for (const c of TRIBE_WAR[k].reach){ const o = city(c).owner; if (o && !tribeFriendOf(o, k) && !TribeWar.truce(o)) (cnt[o] = cnt[o] || new Set()).add(k); }
      const tg = Object.entries(cnt).filter(([, s]) => s.size >= 2).sort((a, b) => b[1].size - a[1].size || totalTroops(b[0]) - totalTroops(a[0]))[0]; if (!tg) continue;
      const at = mi() + (ff ? 0 : 3), who = [...tg[1]]; L.plan = { g, tgt:tg[0], ks:who, at }; L.last = mi(); if (!ff) TribeWar.warn(L.plan); return; } }
  static warn(P){ const nm = P.ks.map(k => TRIBES[k].n).join('·'), mine = P.tgt===G.pfac;
    news(`첩보: ${nm}이(가) 흰 말을 잡아 맹세하고 ${J(facName(P.tgt),'을')} 칠 대군을 모으고 있다.`, true, mine);
    if (mine && G.role==='ruler' && !SIM) talkQ({ title:'부족의 대연합', bg:'bg_camp', lines:[[null, `변방에서 급한 전령이 달려왔다. ${nm}이(가) 손을 잡았다. 석 달 뒤면 대군이 국경을 넘는다.`]], choices:[
      { t:'국경을 굳게 지킨다', sub:`표적: ${[...new Set(P.ks.flatMap(k => TRIBE_WAR[k].reach))].map(city).filter(c => c.owner===G.pfac).map(c => c.n).join('·')}`, cn:'tribeLeague', arg:'hold' },
      { t:'한 부족을 금으로 떼어 낸다', sub:`금 1,000 · ${TRIBES[P.ks[0]].n}이(가) 빠진다`, cn:'tribeLeague', arg:'buy' } ] }); }
  static answer(how){ const P = G.trWar && G.trWar.plan; if (!P || how!=='buy') return '봉화대마다 불을 살피고 성벽을 손보라 일렀다.'; if (G.gold < 1000) return '금이 모자라 사신을 보내지 못했다.';
    G.gold -= 1000; const k = P.ks.shift(), S = tribeSt(k); S.rel = Math.max(S.rel, 25); if (P.ks.length < 2) P.ks = P.ks.slice(0, 1); return `${TRIBES[k].n}의 대인이 금을 받고 맹세를 깼다.`; }
  static burst(P, ff){
    const up = []; for (const k of P.ks){ if (TribeWar.live(k)) continue; const t = TribeWar.rise(k, ff, P.tgt, P.ks.length > 1); if (t) up.push([k, t]); }
    for (const [a] of up) for (const [b] of up) if (a < b) TribeWar.pact(TribeWar.fid(a), TribeWar.fid(b), 48);
    if (up.length && !ff && P.ks.length > 1){ const n = up.reduce((s, [k]) => s + totalTroops(TribeWar.fid(k)), 0); news(`${up.map(([k]) => TRIBES[k].n).join('·')}의 연합 대군 ${fmt(n)}이 ${facName(P.tgt)}의 국경을 넘었다! 노리는 곳: ${up.map(([, t]) => t.n).join('·')}`, true, P.tgt===G.pfac); } }
}
