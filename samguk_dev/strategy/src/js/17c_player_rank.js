/* ---------------- 2027-01-01 그대의 벼슬 (장수) ----------------
   사장님: "직급도 너무 빠르게 오른다, 실제 기반으로 직급을 많이". 예전 여섯 단계 → 부하 장수와 같은 열세 단계(NRANKS: 백인장 … 대장군).
   G.rank 는 예전처럼 0~5 의 '무게'로 남겨 두고(병력 한도·녹봉 등 계산식 그대로), 한 계급이 5/12 씩이다 → 예전 저장도 그대로 이어진다.
   승진은 임무 한 번이 아니라 ① 지난 승진 뒤 1년 ② 그 뒤로 쌓은 공적 ③ 주공의 신뢰가 모두 차야 한다. */
class PlayerRank {
  static TOP = 12;
  static idx(r){ return clamp(Math.round((r ?? G.rank ?? 0)*PlayerRank.TOP/5), 0, PlayerRank.TOP); }
  static name(r){ return NRANKS[PlayerRank.idx(r)]; }
  static val(i){ return i >= PlayerRank.TOP ? 5 : Math.max(0, i*5/PlayerRank.TOP); }
  static need(){ return 40 + PlayerRank.idx()*15; }
  static got(){ return Math.max(0, Math.round(G.merit - Math.min(G.rkMer || 0, G.merit))); }
  static wait(){ return Math.max(0, 12 - (mi() - (G.rkAt ?? mi() - 12))); }
  static trust(){ return PlayerRank.idx() >= 8 ? 70 : 50; }
  static ready(){ return G.role==='officer' && PlayerRank.idx() < PlayerRank.TOP && !PlayerRank.wait() && PlayerRank.got() >= PlayerRank.need() && G.trust >= PlayerRank.trust(); }
  /** 새 주군을 섬기기 시작: 공적과 달수를 여기서부터 센다 */
  static start(){ G.rkAt = mi(); G.rkMer = G.merit || 0; }
  static month(){
    if (!PlayerRank.ready()) return;
    G.rank = PlayerRank.val(PlayerRank.idx() + 1); PlayerRank.start();
    news(`공을 인정받아 ${PlayerRank.name()} 자리에 올랐다. (병력 한도 ${fmt(troopCap())})`, true, true); promoTalk(); PlayerRank.govern();
  }
  static down(){ G.rank = PlayerRank.val(PlayerRank.idx() - 1); PlayerRank.start(); }
  /** 교위(넷째 계급)부터 빈 성의 태수가 될 수 있다 */
  static canGov(){ return PlayerRank.idx() >= 3; }
  static govern(){
    if (!PlayerRank.canGov() || G.gov) return;
    const capC = capitalOf(G.pfac), c = [city(G.city), ...citiesOf(G.pfac)].find(c => c.owner===G.pfac && !c.gov && c.id!==capC);
    if (c){ G.gov = c.id; c.gov = G.pid; news(`${c.n} 태수로 임명되었다. 그 성에서 내정을 펼칠 수 있다.`, true, true); }
  }
  static html(){
    const i = PlayerRank.idx(); if (i >= PlayerRank.TOP) return `<p class="small">벼슬 <b>${PlayerRank.name()}</b> · 더 오를 자리가 없다.</p>`;
    const n = PlayerRank.need(), g = PlayerRank.got(), w = PlayerRank.wait(), t = PlayerRank.trust(), mark = ok => ok ? '✓' : '·';
    return `<div class="card" style="gap:4px"><div class="row between"><span class="small">벼슬 <b>${PlayerRank.name()}</b> → <b>${NRANKS[i+1]}</b></span><span class="tiny muted">${i+1}/${PlayerRank.TOP+1}단계</span></div><div class="track"><i style="width:${Math.min(100, Math.round(g/n*100))}%"></i></div>
      <span class="tiny muted">${mark(g >= n)} 공적 ${Math.min(g, n)}/${n} ${mark(!w)} ${w ? `승진 뒤 ${w}개월 더` : '1년 지남'} ${mark(G.trust >= t)} 신뢰 ${Math.round(G.trust)}/${t}</span></div>`;
  }
}
/* ---------------- 반란: 벼슬·태수가 아니어도 지금 있는 주공의 성을 빼앗아 일어선다 ---------------- */
class Revolt {
  static MIN = 1000;
  static can(){ return G.role==='officer' && !G.inArmy && city(G.city).owner===G.pfac && G.troops >= Revolt.MIN; }
  static friends(){ const r = fac(G.pfac).ruler; return npcs().filter(p => p.fac===G.pfac && p.id!==r && !p.army && p.city===G.city && (isSworn(p.id) || bond(p.id) >= 60)); }
  static chance(){
    const c = city(G.city), g = bestGen(c.id, G.pfac), my = G.troops*(.7 + G.train/200)*(.6 + me().l/120), foe = c.troops*.55*(.6 + (g ? g.l : 30)/150);
    return clamp(my/(my + foe + 1) + Revolt.friends().length*.06 + (me().c - 60)/300, .05, .92);
  }
  static go(){
    if (!Revolt.can()) return;
    const c = city(G.city), old = G.pfac, lord = person(fac(old).ruler), ok = Math.random() < Revolt.chance(), mates = Revolt.friends();
    if (!ok) return Revolt.fail(c, old, lord);
    for (const p of mates) p.fac = 'tmp';
    if (G.gov){ city(G.gov).gov = null; G.gov = null; }
    const troops = Math.round(c.troops*.6 + G.troops*.85); createPlayerFaction();
    c.owner = G.pfac; c.gov = null; c.troops = troops; c.morale = 70; G.troops = 0; G.gold += 300; G.trust = 55;
    for (const p of mates){ p.fac = G.pfac; p.city = c.id; p.loy = 75; }
    const to = citiesOf(old).sort((a, b) => dist(a.id, c.id) - dist(b.id, c.id))[0];
    if (to) for (const p of npcs()) if (p.fac===old && p.city===c.id && !p.army) p.city = to.id;
    if (lord) addBond(lord.id, -80);
    news(`${J(me().n,'이')} ${c.n}에서 ${lord ? lord.n + '에게' : ''} 반기를 들고 성을 빼앗았다!`, true, true);
    toast(`${c.n}의 깃발이 바뀌었다. 이제 그대가 주인이다.${mates.length ? ' ' + mates.map(p => p.n).join(', ') + '이(가) 그대의 편에 섰다.' : ''}`, [['군주 즉위', true], [`병력 ${fmt(troops)}`, true]]);
    if (!to) destroyFaction(old);
  }
  static fail(c, old, lord){
    if (G.gov){ city(G.gov).gov = null; G.gov = null; }
    const out = c.adj.map(city).filter(x => x.owner!==old), t = out.length ? pick(out) : city(pick(c.adj));
    G.pfac = null; G.role = 'ronin'; me().fac = 'free'; G.rank = 0; G.mission = null; G.campaign = null; G.retinue = [];
    G.troops = Math.round(G.troops*.3); PlayerHP.add(-Math.min(20, Math.max(0, G.hp - 10))); G.exFac = old; G.exUntil = mi() + 48; if (lord) addBond(lord.id, -80);
    G.city = t.id; me().city = t.id; G.sel = t.id;
    news(`${J(me().n,'이')} ${c.n}에서 반란을 꾀하다 실패하고 ${J(t.n,'으로')} 달아났다.`, true, true);
    toast(`거사가 새어 나갔다. 남은 병사 ${fmt(G.troops)}을 이끌고 ${J(t.n,'으로')} 달아났다.`, [['재야', false], ['체력 -20', false]], true);
  }
}
/* ---------------- 의병 군영: 재야의 병력 한도 5,000 → 군영을 넓힐 때마다 +2,500 (최고 30,000) ---------------- */
class Militia {
  static BASE = 5000; static STEP = 2500; static MAX = 10;
  static lv(){ return Math.min(Militia.MAX, G.militia || 0); }
  static cap(){ return Militia.BASE + Militia.lv()*Militia.STEP; }
  static cost(){ return 120 + Militia.lv()*80; }
  static can(){ return G.role==='ronin' && Militia.lv() < Militia.MAX && G.gold >= Militia.cost(); }
}
