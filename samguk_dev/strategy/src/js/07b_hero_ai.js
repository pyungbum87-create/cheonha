/* ---------------- 2026-12-17 명군 AI · 후반 견제 ----------------
   HeroAI: 조조·손책·손권이 군주인 세력은 ① 위협받는 성에 이웃 성 여러 곳에서 원군을 모으고 ② 그대가 군대를 내보내 비운 국경 성을 노려 역습하고
   ③ 재야 인재를 더 잘 모으고 ④ 그대가 더 강해지면 그대의 다른 이웃과 손을 잡는다. 세기 = 난이도(ai)에 따라 0.55~1.
   LateCheck: 최고 난이도 둘(난세·천명, dif().late)에서 그대 땅이 넓어질수록 맞닿은 세력이 병력을 더 빨리 모으고, 그대 성을 더 자주 노리며,
   몇 달마다 이웃 세력들이 한꺼번에 약한 국경 성으로 쳐들어온다(연합 공세). 시간이 지나면 저절로 이기는 흐름을 막는다. */
const HERO_RULERS = new Set(['cao', 'sunce', 'sunquan']);
const hostileArmy = (a, fid) => a.fac!==fid && a.state!=='return' && !allied(fid, a.fac);
class HeroAI {
  static is(f){ const r = f && person(f.ruler); return !!(r && r.alive && HERO_RULERS.has(r.id)); }
  static power(){ return .55 + dif().ai*.45; }
  static grow(f){ return HeroAI.is(f) ? 1.25 : 1; }
  static step(f, ff){
    if (!HeroAI.is(f) || !citiesOf(f.id).length) return;
    const k = HeroAI.power();
    HeroAI.defend(f, k, ff); HeroAI.counter(f, k, ff); HeroAI.recruit(f, k, ff); HeroAI.league(f, k, ff);
  }
  /* ① 들어오는 적보다 1.3배가 되도록 이웃 성 최대 3곳에서 원군 */
  static defend(f, k, ff){
    for (const c of citiesOf(f.id)){
      const foe = G.armies.filter(a => a.to===c.id && hostileArmy(a, f.id)).reduce((t, a) => t + a.troops, 0); if (!foe) continue;
      let need = foe*1.3 - c.troops - G.armies.filter(a => a.fac===f.id && a.to===c.id && a.state!=='return').reduce((t, a) => t + a.troops, 0);
      if (need < 1500 || Math.random() > k) continue;
      const srcs = c.adj.map(city).filter(s => s.owner===f.id && !besieged(s.id) && !G.armies.some(a => a.to===s.id && hostileArmy(a, f.id)))
        .sort((a, b) => (b.troops - garrisonNeed(b, f.id)) - (a.troops - garrisonNeed(a, f.id))).slice(0, 3);
      for (const s of srcs){
        const n = Math.round(Math.min(need, s.troops - garrisonNeed(s, f.id)*.6, s.troops*.7)/100)*100; if (n < 1500) continue;
        s.troops -= n; need -= n; const g = bestGen(s.id, f.id);
        createArmy({ fac:f.id, gens:g ? [g.id] : [], troops:n, from:s.id, to:c.id, kind:'reinforce', food:3 });
        if (!ff && G.armies.some(a => a.fac===G.pfac && a.to===c.id)) news(`${facName(f.id)}이(가) ${c.n}에 원군 ${fmt(n)}을 서둘러 보냈다!`, true, true);
        if (need < 1500) break;
      }
    }
  }
  /* ② 그대 국경 성이 비었으면(군대가 나가 있으면) 노려 친다 */
  static counter(f, k, ff){
    if (ff || !G.pfac || G.role!=='ruler' || allied(f.id, G.pfac) || Math.random() > .3*k) return;
    if (smallP() && dif().ai < .8) return;
    if (citiesOf(f.id).some(c => G.armies.some(a => a.to===c.id && hostileArmy(a, f.id)))) return;
    let best = null;
    for (const t of citiesOf(G.pfac)){
      if (G.armies.some(a => a.fac===f.id && a.to===t.id)) continue;
      const srcs = t.adj.map(city).filter(s => s.owner===f.id && !besieged(s.id) && s.troops >= 4000); if (!srcs.length) continue;
      const avail = srcs.reduce((a, s) => a + spare(s, f.id), 0), def = t.troops*(1 + t.wall/400)*1.1 + G.armies.filter(a => a.to===t.id && a.fac===G.pfac && a.state!=='return').reduce((x, a) => x + a.troops, 0);
      const out = G.armies.some(a => a.fac===G.pfac && a.from===t.id && a.state!=='return') ? 1.25 : 1, sc = avail/Math.max(1, def)*out;
      if (sc > 1.35 && (!best || sc > best.sc)) best = { t, srcs, sc };
    }
    if (!best) return;
    let sent = 0;
    for (const s of best.srcs){ const n = Math.round(Math.min(s.troops*.8, spare(s, f.id))/100)*100; if (n < 1500) continue;
      const gs = peopleIn(s.id, f.id).sort((a, b) => (b.m + b.l) - (a.m + a.l)).slice(0, 5).map(p => p.id); s.troops -= n; sent += n;
      createArmy({ fac:f.id, gens:gs, troops:n, from:s.id, to:best.t.id, kind:'attack', food:6, train:70, morale:100 }); }
    if (sent) news(`${facName(f.id)}이(가) 빈틈을 노려 ${fmt(sent)}의 군대로 ${J(best.t.n,'을')} 친다!`, true, true);
  }
  /* ③ 그 세력 성에 있는 재야 인재 */
  static recruit(f, k, ff){
    const cs = new Set(citiesOf(f.id).map(c => c.id));
    for (const p of npcs()){ if (p.fac!=='free' || p.army || !cs.has(p.city) || (G.retinue && G.retinue.includes(p.id)) || Math.random() > .04*k || YellowTurban.refuses(p, f.id)) continue;
      p.fac = f.id; if (!ff && notable(p)) news(`${J(p.n,'이')} ${facName(f.id)}의 부름에 응했다.`, false, false); }
  }
  /* ④ 그대가 더 강해지면 그대의 다른 이웃과 손을 잡는다 (넉 달에 한 번) */
  static league(f, k, ff){
    if (!G.pfac || G.role!=='ruler' || allied(f.id, G.pfac) || mi() % 4 || Math.random() > .5*k) return;
    const pw = id => totalTroops(id) + citiesOf(id).length*3000; if (pw(G.pfac) < pw(f.id)*1.1) return;
    const touch = id => citiesOf(id).some(c => c.adj.some(a => city(a).owner===G.pfac));
    if (!touch(f.id)) return;
    const mate = aliveFacs().filter(o => o.id!==f.id && o.id!==G.pfac && citiesOf(o.id).length && touch(o.id) && !allied(o.id, f.id) && !allied(o.id, G.pfac)).sort((a, b) => pw(b.id) - pw(a.id))[0];
    if (!mate) return;
    f.ally[mate.id] = 18; mate.ally[f.id] = 18;
    if (!ff) news(`${facName(f.id)}이(가) ${facName(mate.id)}과(와) 손을 잡고 그대를 견제한다.`, true, true);
  }
}
class LateCheck {
  /** 0~1.5: 최고 난이도에서 그대 땅이 넓을수록 커진다 */
  static pressure(){
    const late = dif().late || 0; if (!late || !G.pfac || G.role!=='ruler') return 0;
    return late*clamp((TribeCity.held(G.pfac)/CITY_RAW.length - .15)/.35, 0, 1.5);
  }
  static touches(fid){ return !!G.pfac && citiesOf(fid).some(c => c.adj.some(a => city(a).owner===G.pfac)); }
  /** AI 성 병력 회복 배율 (그대와 맞닿은 세력만) */
  static grow(f){ const p = LateCheck.pressure(); return p && f.id!==G.pfac && !allied(f.id, G.pfac) && LateCheck.touches(f.id) ? 1 + p*1.2 : 1; }
  /** AI 공격 판단에서 그대 성의 매력 */
  static vsPlayer(t){ return t.owner && t.owner===G.pfac ? 1 + LateCheck.pressure()*.5 : 1; }
  /** 연합 공세: 몇 달마다 맞닿은 세력들이 그대의 가장 약한 국경 성을 함께 친다 */
  static step(ff){
    const p = LateCheck.pressure(); if (ff || p < .2) return;
    if ((G.lateNext ?? 0) > mi()) return;
    G.lateNext = mi() + Math.round(9 - p*3);
    const foes = aliveFacs().filter(f => f.id!==G.pfac && !allied(f.id, G.pfac) && citiesOf(f.id).length && LateCheck.touches(f.id));
    if (!foes.length) return;
    const fs = new Set(foes.map(f => f.id));
    const t = citiesOf(G.pfac).filter(c => c.adj.some(a => fs.has(city(a).owner)) && !G.armies.some(a => a.to===c.id && a.fac!==G.pfac))
      .sort((a, b) => a.troops*(1 + a.wall/400) - b.troops*(1 + b.wall/400))[0];
    if (!t) return;
    const who = []; let sent = 0;
    for (const f of foes){
      const srcs = t.adj.map(city).filter(s => s.owner===f.id && !besieged(s.id) && s.troops >= 3000); if (!srcs.length) continue;
      let fsent = 0;
      for (const s of srcs){ const n = Math.round(Math.min(s.troops*.7, spare(s, f.id)*(1 + p*.3))/100)*100; if (n < 1500) continue;
        const gs = peopleIn(s.id, f.id).sort((a, b) => (b.m + b.l) - (a.m + a.l)).slice(0, 2).map(q => q.id); s.troops -= n; fsent += n;
        createArmy({ fac:f.id, gens:gs, troops:n, from:s.id, to:t.id, kind:'attack', food:6, train:Math.round(60 + p*15), morale:100 }); }
      if (fsent){ sent += fsent; who.push(facName(f.id)); }
    }
    if (sent) news(`${who.join('·')}의 군대 ${fmt(sent)}이(가) 함께 ${J(t.n,'을')} 노리고 진군한다! 천하가 그대를 경계한다.`, true, true);
  }
}
