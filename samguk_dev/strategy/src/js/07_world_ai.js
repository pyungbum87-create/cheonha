/* ---------------- 한 달의 세계 ---------------- */
const REBEL_TH = p => hasT(p,'yamang') ? 60 : 50; /* 반란 위험이 쌓이기 시작하는 충성 */
function monthStep(ff){
  const pr = !ff && G.role==='ruler' ? G.pfac : null;
  for (const f of shuffle(aliveFacs())){
    if (!f.alive) continue;
    const cs = citiesOf(f.id);
    if (!cs.length){
      if (f.guest && f.guest.until >= mi() && person(f.ruler) && person(f.ruler).alive){ guestStep(f, ff); continue; }
      if (!armiesOf(f.id).length) destroyFaction(f.id); continue; }
    for (const c of cs){
      { const tk = c.bld && c.bld.tun ? 1.3 : 1; c.pool = Math.min(Math.round(c.dev*600*tk), (c.pool||0) + Math.round(c.dev*45*tk)); }
      workStep(c, f, pr);
      if (!besieged(c.id)){ c.wall = Math.min(maxWall(c), c.wall + 3); c.morale = Math.min(100, (c.morale??100) + 5); }
      const cap = cityCap(c);
      if (f.id===pr){
        const g = c.gov && person(c.gov);
        if (c.troops < cap) c.troops = Math.min(cap, c.troops + Math.round(c.dev*15*(hasW(c, 'ying') ? 1.5 : 1)));
        if (g && active(g) && g.fac===f.id && g.city===c.id && !g.army){
          if (c.troops < cap) c.troops += Math.round(g.l*1.2);
          if (c.dev<10 && Math.random() < ((g.g||g.i)-30)/1800*(hasT(g,'chise')?1.4:1)){ c.dev++; news(`${c.n} 태수 ${g.n}의 다스림으로 개발도가 ${c.dev}(으)로 올랐다.`, false, true); }
        } else if (c.gov && c.gov!==G.pid && (!g || !active(g) || g.fac!==f.id || g.city!==c.id)) c.gov = null;
      } else if (c.troops < cap) c.troops = Math.min(cap, c.troops + Math.round(c.dev*30*dif().grow*HeroAI.grow(f)*LateCheck.grow(f)*HistoryDirector.grow(f)*Emperor.grow(f)));
    }
    if (f.id===pr) continue;
    aiRally(f);
    f.gold = (f.gold||0) + cs.reduce((a,c)=>a+c.dev*8, 0);
    if (f.gold >= 700 && Math.random()<.25){ const c = pick(cs); if (c.dev<10){ c.dev++; f.gold -= 700; } }
    if (f.id!==pr && f.gold >= 5000 && Math.random() < .1){ const c = pick(cs), k = pick(['tun','si','ying','gwan']); if (!workWhyNot(c, k) && f.gold >= WORKS[k].cost(c) + 1500){ f.gold -= WORKS[k].cost(c); c.work = { k, f:f.id, at:mi() + WORKS[k].mo }; } }
    aiWar(f, ff);
    if (!f.tribe){ aiPlot(f, ff); HeroAI.step(f, ff); }
  }
  aiDiplomacy(ff);
  LateCheck.step(ff);
  HistoryDirector.step(ff); Destiny.step(ff);
  allyAutoAid(ff);
  dataClean();
  frontStep(ff);
  tribeStep(ff);
  vassalStep(ff);
  armiesStep(ff);
  for (const p of Object.values(G.people)){
    if (!active(p) || p.id===G.pid || p.id===G.protect) continue;
    const a = ageOf(p);
    let q = 0;
    if (G.mode!=='virtual' && p.d){ q = G.year>=p.d ? .07 : 0; const hd = HIST_DEATH[p.id]; if (hd && G.year===hd[0] && G.month<=hd[1] && !(G.histDone||{})[hd[2]]) q = 0; }
    else q = a>=68 ? Math.min(.05, (a-67)*.004) * (hasT(p,'jangsu') ? .5 : 1) : 0;
    if (q && Math.random() < q) killNpc(p, '병사');
  }
  for (const p of npcs()){
    if (p.fac!=='free' || p.army || (G.retinue && G.retinue.includes(p.id))) continue;
    const c = city(p.city);
    const canAI = c.owner && !(!ff && G.role==='ruler' && c.owner===G.pfac);
    if (HistoryDirector.homeward(p, ff)) continue;
    if (canAI && !HistoryDirector.reserved(p, c.owner) && Math.random()<.025){ p.fac = c.owner; if (!ff && notable(p)) news(`${J(p.n,'이')} ${facName(c.owner)}에 출사했다.`, false, c.owner===G.pfac); }
    else if (Math.random()<.02) p.city = pick(c.adj);
  }
  if (!ff && G.role==='ruler'){
    for (const p of npcs().filter(q => q.fac===G.pfac)){
      p.loy = clamp(p.loy + (55 + bond(p.id)/2 - p.loy)*.02);
      if (p.inlaw || isInlawId(p.id)){ p.loy = Math.max(p.loy, 70); G.bond[p.id] = Math.max(G.bond[p.id]||0, 60); }
      if (p.cell) continue;
      // 2026-12-09 불만: 충성 50 미만(야망가는 60)이 이어지면 달수가 쌓인다(충성이 30 아래면 두 배로).
      // 3달째 경고, 6달부터 달마다 반란 판정 — 충성이 낮을수록·야망가일수록 잘 일어난다(25~80%). 태수면 성을 들고, 아니면 병사를 끌고 떠난다
      const th = REBEL_TH(p);
      if (p.loy < th && !hasT(p,'chungjeol') && !isSworn(p.id) && !p.fam){ const d0 = p.dis||0; p.dis = d0 + (p.loy < 30 ? 2 : 1);
        if (d0 < 3 && p.dis >= 3) news(`${J(p.n,'이')} 불만을 숨기지 않는다. 이대로 두면 일을 낼 것이다. (충성 ${Math.round(p.loy)})`, true, true);
        if (p.dis >= 6 && !p.army && Math.random() < clamp(.25 + (th - p.loy)/80 + (hasT(p,'yamang') ? .1 : 0), .25, .8)*CoreLoyal.k(p)) rebel(p); }
      else p.dis = Math.max(0, (p.dis||0) - 1);
    }
  }
  if (!ff && G.pfac){
    for (const f of aliveFacs()){
      if (f.id===G.pfac || allied(f.id, G.pfac) || Math.random() > .025) continue;
      const tg = citiesOf(G.pfac).filter(c => c.adj.some(a => city(a).owner===f.id));
      if (!tg.length) continue;
      const c = pick(tg);
      if (G.ambush[c.id] >= mi()){ news(`${facName(f.id)}의 첩자가 ${c.n}에서 붙잡혔다.`, false, true); continue; }
      const n = Math.round(c.troops*.06); c.troops -= n;
      news(`${facName(f.id)}의 유언비어가 ${c.n}에 퍼져 병사 ${fmt(n)}이 달아났다.`, false, true);
    }
  }
  if (!ff && G.role==='ruler') for (const _sp2 of spList()){ if (!_sp2.from) continue;
    const rp = person(_sp2.from), f2 = rp && Object.values(G.facs).find(f => f.alive && f.ruler===rp.id);
    if (f2 && allied(G.pfac, f2.id)){
      if (G.month===1){ G.gold += 150; news(`처가 ${facName(f2.id)}에서 축하 선물로 금 150을 보내왔다.`, false, true); }
      for (const c of citiesOf(G.pfac)){
        if (!besieged(c.id) || Math.random() > .18 || G.armies.some(a => a.fac===f2.id && a.to===c.id)) continue;
        const src = c.adj.map(city).find(x => x.owner===f2.id && x.troops>=3000); if (!src) continue;
        const n = Math.round(src.troops*.25), g = bestGen(src.id, f2.id); src.troops -= n;
        createArmy({ fac:f2.id, gens:g?[g.id]:[], troops:n, from:src.id, to:c.id, kind:'reinforce', food:3 });
        news(`처가 ${facName(f2.id)}이(가) ${c.n}에 원군 ${fmt(n)}을 보냈다!`, true, true);
      }
    }
  }
  for (const f of Object.values(G.facs)) for (const k of Object.keys(f.ally)){ f.ally[k]--; if (f.ally[k]<=0) delete f.ally[k]; }
  if (!ff && G.pfac && G.role==='ruler' && TribeCity.held(G.pfac)>=Math.round(CITY_RAW.length*(.4 - dif().ai*.1)) && !(G.coalition > mi())){
    const rest = aliveFacs().filter(f => f.id!==G.pfac && citiesOf(f.id).length);
    if (rest.length>=2){ for (const a of rest) for (const b of rest) if (a!==b){ a.ally[b.id] = 24; } G.coalition = mi()+30;
      news(`그대의 세력이 커지자 ${rest.map(f=>facName(f.id)).join(', ')}이(가) 손을 잡고 연합을 맺었다!`, true, true); }
  }
}

/* ---------------- AI 책략: 책사가 있는 세력은 이웃에 계략을 쓰고, 큰 세력이 나타나면 서로 손을 잡는다 ---------------- */
function aiPlot(f, ff){
  const ai = dif().ai; if (Math.random() > .03 + ai*.16) return;
  const sage = npcs().concat(person(f.ruler) ? [person(f.ruler)] : []).filter(p => p && p.fac===f.id && active(p) && !p.army).sort((a,b) => b.i-a.i)[0];
  if (!sage || sage.i < 60) return;
  const ts = []; for (const c of citiesOf(f.id)) for (const a of c.adj){ const t = city(a); if (t.owner && t.owner!==f.id && !allied(f.id, t.owner)) ts.push(t); }
  if (!ts.length) return;
  const t = ts.sort((a,b) => (b.owner===G.pfac?1:0)*ai - (a.owner===G.pfac?1:0)*ai + (b.troops-a.troops)/20000)[0];
  const dg = bestGen(t.id, t.owner), di = dg ? dg.i : 40, guard = dg && dg.tr2 && dg.tr2.includes('ganpa') ? .2 : 0;
  const ok = Math.random() < clamp(.3 + (sage.i - di)/150 + ai*.15 - guard, .08, .85);
  const kind = pick(['rumor','fire','sow']);
  const mineT = !ff && t.owner===G.pfac, nm = `${facName(f.id)}의 ${sage.n}`;
  if (!ok){ if (mineT) news(`${nm}이(가) ${t.n}에 계략을 꾸몄으나 간파당했다.`, false, true); return; }
  if (kind==='rumor'){ const n = Math.round(t.troops*rnd(.03,.07)); t.troops -= n; t.morale = Math.max(40, (t.morale??100) - ri(10,20)); if (mineT) news(`적의 유언비어! ${nm}이(가) ${t.n}에 소문을 퍼뜨려 병사 ${fmt(n)}이 달아났다.`, true, true); }
  else if (kind==='fire'){ const n = Math.round(t.troops*rnd(.05,.1)*(TERRAIN[t.id]==='river'?1.2:1)); t.troops -= n; t.wall = Math.max(0, t.wall - ri(8,18)); if (mineT) news(`적의 화계! ${nm}의 계책으로 ${t.n}이(가) 불타 병력 ${fmt(n)}을 잃었다.`, true, true); }
  else { const v = peopleIn(t.id, t.owner).filter(p => p.id!==fac(t.owner).ruler && !isSworn(p.id) && (p.loy??70) < 75 + ai*10 && !(p.tr2||[]).includes('chungjeol')).sort((a,b) => (a.loy??70)-(b.loy??70))[0];
    if (!v){ return; }
    if (Math.random() < (.35 + ai*.25)*CoreLoyal.k(v, f.id)){ v.fac = f.id; v.city = capitalOf(f.id) || v.city; if (t.gov===v.id) t.gov = null; if (!ff && (mineT || notable(v))) news(`이간계! ${J(v.n,'이')} ${facName(t.owner)}을(를) 버리고 ${facName(f.id)}(으)로 넘어갔다.`, true, mineT); }
    else { v.loy = Math.max(10, (v.loy??70) - ri(10,20)); if (mineT) news(`${nm}이(가) ${v.n}을(를) 흔들고 있다. 충성이 떨어졌다.`, false, true); } }
}
function aiDiplomacy(ff){
  const ai = dif().ai; if (ai < .3 || G.month!==1) return;
  const fs = aliveFacs().filter(f => citiesOf(f.id).length);
  const power = f => totalTroops(f.id) + citiesOf(f.id).length*3000;
  const top = fs.slice().sort((a,b) => power(b)-power(a))[0]; if (!top) return;
  const fear = fs.filter(f => f!==top && f.id!==G.pfac && citiesOf(f.id).some(c => c.adj.some(a => city(a).owner===top.id)));
  for (const a of fear) for (const b of fear) if (a!==b && !allied(a.id, b.id) && Math.random() < ai*.35 && power(top) > (power(a)+power(b))*.8){
    a.ally[b.id] = 24; b.ally[a.id] = 24;
    if (!ff && (top.id===G.pfac || a.id===G.pfac || b.id===G.pfac || Math.random()<.3)) news(`${facName(a.id)}과 ${facName(b.id)}이(가) ${facName(top.id)}에 맞서 손을 잡았다.`, true, top.id===G.pfac);
  }
}

/* ---------------- 전략 AI: 군주와 책사의 지혜로 판단한다 ----------------
   skill 0~1 = 군주의 지략·용병(60%) + 가장 뛰어난 책사의 지략(40%). 조조·손권·유비(제갈량 이후)처럼 사람을 얻은 세력일수록 똑똑해진다.
   똑똑한 세력은 ① 국경 성의 수비병을 남기고 남는 병력만 보내고 ② 확실히 이길 때만 치고 ③ 적이 다가오면 미리 원군을 보내고 ④ 후방 병력을 국경으로 옮긴다. */
function brain(fid){
  const F = fac(fid); if (!F) return { s:0, a:1 };
  if (F._bm === mi() && F._b) return F._b;
  const r = person(F.ruler);
  const rs = r ? clamp(((r.i + r.l)/2 - 45)/50, 0, 1) : .2;
  const adv = npcs().filter(p => p.fac===fid && active(p) && p.id!==F.ruler).sort((a,b) => b.i-a.i)[0];
  const as = adv ? clamp((adv.i - 60)/38, 0, 1) : 0;
  const listen = r && persOf(r)==='yasim' ? .6 : 1;            // 야심 많은 군주는 간언을 덜 듣는다
  const s = Math.max(clamp(rs*.6 + as*.4*listen, 0, 1), r && HERO_RULERS.has(r.id) ? .85 : 0);   /* 2026-12-17 조조·손책·손권은 늘 지혜롭게 */
  const a = r ? ({ yongjang:1.25, yasim:1.2, gyohwal:1.05, uiri:1, sinjung:.85, onhwa:.8 })[persOf(r)] || 1 : 1;
  F._bm = mi(); F._b = { s, a, adv: adv && adv.id };
  return F._b;
}
// 영웅 군주: 인망이 높거나 지혜로운 군주는 궁지에 몰려도 백성과 장수가 성을 지킨다. 사실 모드에서는 위·촉·오도 버틴다.
function heroFac(fid){
  const F = fac(fid); if (!F || !F.alive) return 0;
  const r = person(F.ruler); let h = 0;
  if (r && r.c >= 85) h += .5; if (brain(fid).s >= .6) h += .3;
  if (G.mode!=='virtual' && ['wei','shu','wu'].includes(fid)) h += .5;
  return Math.min(1, h);
}
function lastStand(fid){
  if (!fid) return 1; const n = citiesOf(fid).length; if (n > 3) return 1;
  return 1 + heroFac(fid) * (n<=1 ? .55 : n===2 ? .35 : .15);
}
// 국경 위협: 이웃 적성의 병력과 이쪽으로 오는 적 군단
/* ---------- 원군: 동맹이 보내는 구원병, 도착 시점 비교 ---------- */
function mostThreatened(){
  const cs = citiesOf(G.pfac).map(c => [c, threatOf(c, G.pfac) - c.troops - G.armies.filter(a => a.to===c.id && a.state!=='return' && (a.fac===G.pfac || allied(G.pfac, a.fac))).reduce((t, a) => t + a.troops, 0)]);
  const hit = cs.filter(([c]) => besieged(c.id) || G.armies.some(a => a.to===c.id && a.fac!==G.pfac && !allied(G.pfac, a.fac) && a.state!=='return'));
  const pool = (hit.length ? hit : cs.filter(x => x[1] > 0)).sort((a, b) => b[1] - a[1]);
  return pool.length ? pool[0][0] : null;
}
function allyAidSrc(fid, tg){
  return citiesOf(fid).filter(x => !besieged(x.id) && x.troops >= 3000).sort((a, b) => travel(a.id, tg.id) - travel(b.id, tg.id) || b.troops - a.troops)[0] || null;
}
function sendAllyAid(fid, src, tg, k){
  const n = Math.round(Math.min(src.troops*k, Math.max(1500, src.troops - garrisonNeed(src, fid)*.8))/100)*100, g = bestGen(src.id, fid);
  src.troops -= n; return createArmy({ fac:fid, gens:g ? [g.id] : [], troops:n, from:src.id, to:tg.id, kind:'reinforce', food:3 });
}
/* 그 성으로 오는 적·아군(원군) 도착 시점 */
function etaLine(c){
  const foe = G.armies.filter(a => a.to===c.id && a.state==='march' && a.fac!==G.pfac && !allied(G.pfac, a.fac));
  const ours = G.armies.filter(a => a.to===c.id && a.state==='march' && a.fac!==undefined && (a.fac===G.pfac || allied(G.pfac, a.fac)) && a.kind==='reinforce');
  if (!ours.length) return foe.length ? '원군 없음' : '';
  const fe = foe.length ? Math.min(...foe.map(a => a.eta)) : 99, oe = Math.min(...ours.map(a => a.eta)), n = ours.reduce((t, a) => t + a.troops, 0);
  return `원군 ${fmt(n)} ${oe}개월 뒤${foe.length ? (oe <= fe ? ' · 제때 닿는다' : ' · 늦는다') : ''}`;
}
function threatOf(c, fid){
  let t = 0;
  for (const a of c.adj){ const n = city(a); if (n.owner && n.owner!==fid && !allied(fid, n.owner)) t += n.troops*.55; }
  for (const a of G.armies) if (a.to===c.id && a.fac!==fid && a.state!=='return' && !allied(fid, a.fac)) t += a.troops;
  return t;
}
function garrisonNeed(c, fid){
  const th = threatOf(c, fid), s = brain(fid).s;
  if (!th) return 600;
  return Math.max(2000, th * (.22 + s*.28));
}
function spare(c, fid){
  const s = brain(fid).s, old = c.troops*AI_SEND;                     // 예전 방식: 일단 65%를 보낸다
  const smart = Math.max(0, c.troops - garrisonNeed(c, fid));
  return Math.round(old*(1-s) + smart*s);
}
// 후방 병력을 가장 위험한 국경으로 옮긴다
function aiShift(f, ff){
  const s = brain(f.id).s; if (s < .3 || Math.random() > s*.45) return;
  const cs = citiesOf(f.id); if (cs.length < 2) return;
  const need = cs.map(c => [c, garrisonNeed(c, f.id) - c.troops]).filter(x => x[1] > 1500 && !besieged(x[0].id)).sort((a,b) => b[1]-a[1])[0];
  if (!need) return;
  const [to] = need;
  const src = to.adj.map(city).filter(x => x.owner===f.id && !besieged(x.id) && x.troops - garrisonNeed(x, f.id) > 2500).sort((a,b) => (b.troops-garrisonNeed(b,f.id))-(a.troops-garrisonNeed(a,f.id)))[0];
  if (!src || G.armies.some(a => a.fac===f.id && a.to===to.id)) return;
  const n = Math.round(Math.min(need[1], (src.troops - garrisonNeed(src, f.id))*.8)); if (n < 1500) return;
  src.troops -= n;
  createArmy({ fac:f.id, gens:[], troops:n, from:src.id, to:to.id, kind:'reinforce', food:3 });
}
// 궁지에 몰린 영웅 세력: 의병이 모여든다
function aiRally(f){
  const ls = lastStand(f.id); if (ls <= 1) return;
  for (const c of citiesOf(f.id)) c.troops = Math.min(cityCap(c)*1.2, c.troops + Math.round(c.dev*40*(ls-1)*2));
}
// 재기: 영웅 군주가 마지막 성을 잃으면 가까운 빈 땅으로 물러나 다시 일어선다 (두 번까지)
function tryExile(of, lost, ff){
  const F = fac(of); if (!F || !F.alive || heroFac(of) < .5 || of===G.pfac) return false;
  if ((F.exiles||0) >= Exile.limit(of, lost)) return Exile.end(F, lost, ff);
  const r = person(F.ruler); if (!r || !r.alive) return false;
  const seen = new Set([lost.id]); let q = [lost.id], dest = null;
  const hh = HistoryDirector.host(of, lost);
  if (hh){ F.exiles = (F.exiles||0) + 1; F.guest = { host:hh[0], city:hh[1], until:201*12 + 10 }; r.fac = of; for (const p of npcs()) if (p.fac===of && !p.army) p.city = hh[1];
    if (!ff) news(`${J(r.n,'이')} ${J(lost.n,'을')} 잃고 ${facName(hh[0])}에게 몸을 의탁했다. 다시 일어설 때를 기다린다.`, true, false); return true; }
  for (let d = 0; d < 3 && !dest; d++){ const nq = []; for (const id of q) for (const a of city(id).adj){ if (seen.has(a)) continue; seen.add(a); const c = city(a); if (!c.owner && !c.tribe && !G.armies.some(x => x.to===a && x.state==='siege')){ dest = c; break; } nq.push(a); } q = nq; }
  if (!dest){
    // 빈 땅이 없으면 다른 세력에 몸을 의탁해 때를 기다린다 (최대 4년)
    if (F.guest && !HistoryDirector.keep(of)) return false;
    const host = aliveFacs().filter(h => h.id!==of && h.id!==lost.owner && citiesOf(h.id).length).map(h => [h, citiesOf(h.id).sort((a,b) => dist(a.id, lost.id)-dist(b.id, lost.id))[0]]).sort((a,b) => (of==='shu' ? (a[0].id==='wei') - (b[0].id==='wei') : 0) || dist(a[1].id, lost.id)-dist(b[1].id, lost.id))[0];   /* 유비는 되도록 조조에게 가지 않는다 */
    if (!host) return false;
    F.exiles = (F.exiles||0) + 1;
    F.guest = { host:host[0].id, city:host[1].id, until:Math.max(mi()+48, HistoryDirector.keep(of) && G.year < 201 ? 201*12 + 10 : 0) }; r.fac = of;
    for (const p of npcs()) if (p.fac===of && !p.army) p.city = host[1].id;
    if (!ff) news(`${J(r.n,'이')} ${J(lost.n,'을')} 잃고 ${facName(host[0].id)}의 ${host[1].n}에 몸을 의탁했다. 다시 일어설 때를 기다린다.`, true, false);
    return true;
  }
  F.exiles = (F.exiles||0) + 1;
  F.rise = mi(); dest.owner = of; dest.troops = 6000 + dest.dev*500; dest.morale = 80; dest.gov = null;
  r.fac = of; for (const p of npcs()) if (p.fac===of){ if (!p.army) p.city = dest.id; }
  if (!ff) news(`${facName(of)}의 ${r.n}이(가) ${J(lost.n,'을')} 잃었으나 무리를 이끌고 ${dest.n}(으)로 물러나 다시 일어섰다.`, true, false);
  return true;
}

/* 2026-12-27 떠돌이 세력의 흐름 (사장님 "유비·관우·장비가 계속 의탁한다 하고 성을 왔다 갔다 한다")
   - 성을 잃고 물러나거나 의탁하는 것은 모두 합쳐 정해진 횟수(보통 2번, 사실 모드 유비 3번, 그대가 마지막 성을 빼앗으면 그중 1번)까지만.
   - 의탁한 세력은 한자리에 머문다: 처음 2년은 움직이지 않고, 사실 모드의 유비는 역사의 때(201년 신야 · 208년 적벽 · 입촉)를 기다린다.
   - 다시 일어선 뒤 2년은 다른 AI 세력이 덜 노린다(F.rise). 횟수를 다 쓰면 무리가 흩어져 재야가 되고, 다시 세력을 세우지 않는다(F.wEnd). */
class Exile {
  static limit(fid, lost){ return lost && lost.owner && lost.owner===G.pfac ? 1 : HistoryDirector.keep(fid) ? 3 : 2; }
  static end(F, lost, ff){
    const r = person(F.ruler), n = r && r.alive ? r.n : null; F.wEnd = mi(); delete F.guest; if (F.id==='shu') HistoryDirector.st().did.lbEnd = 1;
    if (n && !ff) news(F.id==='shu' && r.id==='liubei' ? '유비가 마지막 땅을 잃었다. 유비·관우·장비는 깃발을 내리고 재야로 숨어들었다.' : `${J(n,'이')} 마지막 땅을 잃고 깃발을 내렸다. 무리는 흩어져 재야로 숨어들었다.`, true, false);
    return false;
  }
  /** 다시 일어선 지 2년이 안 된 세력은 AI가 덜 노린다 */
  static shield(t){ const F = t.owner && t.owner!==G.pfac && G.facs[t.owner]; return F && F.rise!=null && mi() - F.rise < 24 ? .35 : 1; }
  /** 몸을 맡긴 곳이 사라지면 주인을 따라 옮기고(소식 없이), 주인 세력이 망하면 무리가 흩어진다 */
  static hold(f, ff){
    const g = f.guest; g.at = g.at ?? mi(); if (city(g.city) && city(g.city).owner===g.host) return true;
    const to = G.facs[g.host] && G.facs[g.host].alive ? capitalOf(g.host) : null;
    if (to){ g.city = to; for (const p of npcs()) if (p.fac===f.id && !p.army) p.city = to; return true; }
    Exile.end(f, null, ff); destroyFaction(f.id, true); return false;
  }
}
function guestStep(f, ff){
  if (!Exile.hold(f, ff) || mi() - f.guest.at < 24 || HistoryDirector.keep(f.id) || Math.random() > .08) return;
  const seen = new Set([f.guest.city]); let q = [f.guest.city], dest = null;
  for (let d = 0; d < 4 && !dest; d++){ const nq = []; for (const id of q) for (const a of city(id).adj){ if (seen.has(a)) continue; seen.add(a); const c = city(a); if (!c.owner && !c.tribe || c.owner && c.owner!==G.pfac && c.troops < 2500 && c.owner!==f.guest.host && !allied(f.id, c.owner)){ dest = c; break; } nq.push(a); } q = nq; }
  if (!dest) return;
  const r = person(f.ruler); delete f.guest;
  f.rise = mi(); transferCity(dest, f.id, 7000 + dest.dev*500, true); dest.morale = 85;
  for (const p of npcs()) if (p.fac===f.id && !p.army) p.city = dest.id;
  if (!ff) news(`의탁해 있던 ${J(r.n,'이')} 무리를 모아 ${J(dest.n,'을')} 차지하고 다시 일어섰다!`, true, false);
}
/* 사실 모드: 연의의 큰 흐름(영토). 해당 세력이 살아 있고 플레이어가 끼어들지 않았으면 그때 그 성이 넘어간다. */
const HIST_TERR = [
  [191, 7, 'wei', ['pu'], '조조가 동군 태수가 되어 복양을 얻었다.'],
  [192, 6, 'wei', ['xc'], '조조가 청주 황건 30만을 거두어 연주를 차지했다.', 20000],
  [196, 6, 'wu', ['jy','wx','kj','cs'], '손책이 장강을 건너 강동을 평정했다.', 0, { any:1, str:.5 }],
  [196, 8, 'wei', ['xc','qi','ly'], '조조가 황제를 허도로 맞아들였다.'],
  [197, 9, 'wei', ['sc'], '조조가 수춘에서 원술을 쳤다.'],
  [198, 12, 'wei', ['xp','xb','hn','ca'], '하비가 떨어지고 관중도 조조에게 귀순했다.'],
  [199, 3, 'yuan', ['bp','ji'], '역경이 무너지고 공손찬이 스스로 불에 뛰어들었다.'],
  [200, 1, 'wei', ['xp','xb','bh','lu','sc'], '조조가 몸소 서주를 쳤다. 유비는 서주를 잃고 몸을 피했다.', 0, { only:'shu' }],
  [199, 11, 'wei', ['wn'], '장수가 가후의 권유로 조조에게 귀순했다.'],
  [199, 12, 'wu', ['lu'], '손책이 여강을 빼앗았다.'],
  [201, 9, 'shu', ['xn'], '유비가 유표에게 의탁해 신야에 머물렀다.', 0, { any:1 }],
  [204, 8, 'wei', ['ye','sd','jny'], '조조가 업을 함락했다.'],
  [205, 1, 'wei', ['np','py','bh'], '남피에서 원담이 죽고 청주·기주가 평정되었다.'],
  [207, 9, 'wei', ['bp','ji'], '백랑산에서 오환이 무너지고 하북 통일이 끝났다.'],
  [208, 9, 'wei', ['xy','jl'], '유표가 죽고 유종이 형주를 바쳤다.'],
  [208, 10, 'shu', ['jx'], '장판을 빠져나온 유비가 강하의 유기에게 몸을 의탁했다.', 0, { any:1, cede:['wei', ['xn']] }],
  [209, 3, 'shu', ['chs','wl','ll','gy'], '유비가 형주 남쪽 네 군을 평정했다.', 0, { str:.3 }],
  [209, 12, 'wu', ['jl'], '주유가 남군을 빼앗았다.'],
  [210, 6, 'shu', ['jl'], '손권이 남군을 유비에게 빌려주었다.'],
  [211, 9, 'wei', ['ca','ad','ts'], '동관에서 마초와 한수가 무너졌다.'],
  [214, 5, 'shu', ['ya','jz','cd','zt','jg'], '유장이 항복하고 유비가 익주를 차지했다.', 0, { any:1, betray:1 }],
  [215, 7, 'wei', ['hz','sy'], '장로가 항복하고 한중이 조조의 손에 들어갔다.'],
  [219, 5, 'shu', ['hz'], '정군산 이후 유비가 한중을 얻었다.'],
  [219, 8, 'shu', ['sy'], '맹달이 상용을 쳐서 얻었다.'],
  [220, 1, 'wu', ['jl','wl','chs','ll','gy'], '여몽이 형주를 빼앗았다.'],
];
// 역사 사건에서 죽는 인물 (사건 대사가 있는 장면)
const HIST_KILL = { e192_lianhuan:['dongzhuo'], e200_sunce_death:['sunce'], e221_zhangfei:['zhangfei'], e223_baidi:['liubei'], e234_wuzhang:['zhugeliang'], e234_weiyan:['weiyan'], b197_wancheng:['dianwei'], b198_xiapi:['lvbu','chengong'] };
for (const [eid, ids] of Object.entries(HIST_KILL)){ const e = HIST_EV.find(x => x[0]===eid); if (e) for (const w of ids) if (!HIST_DEATH[w]) HIST_DEATH[w] = [e[1], e[2], eid]; }
function histKill(eid, ff){
  if (G.mode==='virtual') return;
  if (eid==='e192_lianhuan' && G.facs.dz && G.facs.dz.alive && G.pfac!=='dz'){
    // 동탁이 죽자 서량 세력은 갈라진다: 낙양은 버려지고 서쪽은 마등에게, 남은 무리는 이각이 이끈다
    if (city('ly').owner==='dz' && !G.armies.some(a => a.fac===G.pfac && a.to==='ly')){ city('ly').owner = null; city('ly').troops = 1500; }
    if (G.facs.md && G.facs.md.alive) for (const id of ['ad','ts']) if (city(id).owner==='dz') transferCity(city(id), 'md', city(id).troops*.7, true);
    for (const c of citiesOf('dz')) c.troops = Math.round(c.troops*.6);
  }
  for (const w of HIST_KILL[eid] || []){ const p = person(w); if (p && p.alive && p.id!==G.pid && p.id!==G.protect && !p.army) killNpc(p, '역사'); }
}
function histTerr(ff){
  if (G.mode==='virtual') return;
  const now = G.year*12 + G.month; if (!HIST_TERR.some(x => x[0]*12+x[1]===now)) return; G.terrDone = G.terrDone || {};   /* 2026-12-17 일치율 25% 차단 없앰 → 사건마다 가능성 검사 */
  for (const [y, m, win, cids, txt, bonus, opt = {}] of HIST_TERR){
    const k = `${y}.${m}.${win}`; if (y*12+m !== now || G.terrDone[k]) continue;
    G.terrDone[k] = 1;
    const W = G.facs[win]; if (!W || !W.alive || win===G.pfac && G.role==='ruler' || HistoryDirector.terrSkip(y, m, win)) continue;
    let got = 0;
    // 이어진 성부터 차례로: 더 이상 이어지는 성이 없을 때까지 돈다
    for (let more = true, guard = 0; more && guard < cids.length; guard++){ more = false;
      for (const cid of cids){
        const c = city(cid); if (c.owner===win) continue;
        if (c.owner && (c.owner===G.pfac || allied(win, c.owner) && !['xn','jx','jl'].includes(cid) && !opt.betray)) continue;
        if (opt.only && c.owner!==opt.only) continue;
        if (G.armies.some(a => a.fac===G.pfac && a.to===cid)) continue;
        if (HistoryDirector.touched(cid)) continue;
        if ((!opt.any || opt.str) && c.owner && totalTroops(win) < totalTroops(c.owner)*(opt.str || .7)*(Destiny.on() ? .35 : 1)) continue;   /* 이길 힘이 없으면 일어나지 않는다 */
        if (!opt.any && !c.adj.some(a => city(a).owner===win) && citiesOf(win).length) continue;
        transferCity(c, win, Math.max(c.troops*.6, 4000 + c.dev*600), true); got++; more = true;
      }
    }
    if (got && opt.cede && G.facs[opt.cede[0]] && G.facs[opt.cede[0]].alive && opt.cede[0]!==G.pfac)
      for (const cid of opt.cede[1]){ const c = city(cid); if (c.owner===win && citiesOf(win).length > 1 && !G.armies.some(a => a.fac===G.pfac && a.to===cid)) transferCity(c, opt.cede[0], c.troops*.5 + 3000, true); }
    if (bonus && got) for (const c of citiesOf(win).slice(0, 2)) c.troops += bonus/2;
    if (got && !ff) news(txt, true, false);
  }
}

/* ---------------- AI 전쟁 ---------------- */
let AI_SEND = .65, AI_THRESH = 1.0, AI_RATE = .10;
const DIFF = { easy:['쉬움','적이 느긋하고 계략이 잘 통한다', { rate:.55, thr:1.05, grow:.8, inc:1.3, plot:.10, ai:.1, adMul:1.2, adCap:40, pg:1 }],
  normal:['보통','기본 균형. 적도 가끔 계략을 쓴다', { rate:1, thr:1, grow:1, inc:1, plot:0, ai:.35, adMul:1, adCap:35, pg:.8 }],
  hard:['어려움','적이 약한 곳을 노리고 동맹을 맺는다', { rate:1.5, thr:.85, grow:1.2, inc:.85, plot:-.05, ai:.6, adMul:.85, adCap:35, pg:.6 }],
  nanse:['난세','모두가 그대를 노린다. 땅이 넓어질수록 이웃이 힘을 모아 함께 쳐들어온다', { rate:2.2, thr:.7, grow:1.5, inc:.7, plot:-.10, ai:.8, adMul:.7, adCap:30, pg:.45, late:.6 }],
  tianming:['천명','천하의 영웅들이 명장처럼 싸운다. 그대가 커질수록 천하가 한꺼번에 덤빈다', { rate:2.6, thr:.62, grow:1.7, inc:.6, plot:-.15, ai:1, adMul:.6, adCap:30, pg:.35, late:1 }] };
const dif = () => (DIFF[(G && G.diff) || 'normal'] || DIFF.normal)[2];
/* 동맹은 내 성이 포위되면 가끔 스스로 원군을 보낸다 */
function allyAutoAid(ff){
  if (ff || G.role!=='ruler' || !G.pfac) return;
  for (const f of aliveFacs()) if (f.id!==G.pfac && allied(G.pfac, f.id)) for (const c of citiesOf(G.pfac)){
    if (!besieged(c.id) || Math.random() > .12 || G.armies.some(a => a.fac===f.id && a.to===c.id)) continue;
    const src = allyAidSrc(f.id, c); if (!src || travel(src.id, c.id) > 3) continue;
    const a = sendAllyAid(f.id, src, c, .22); news(`동맹 ${facName(f.id)}이(가) ${c.n}에 원군 ${fmt(a.troops)}을 보냈다! (${a.eta}개월 뒤)`, true, true); break;
  }
}
function aiWar(f, ff){
  const cs = citiesOf(f.id);
  const B = brain(f.id);
  for (const c of cs){
    const inc = G.armies.some(a => a.to===c.id && a.fac!==f.id && a.state==='march' && !allied(f.id, a.fac) && a.troops > c.troops*.8);
    if (!(besieged(c.id) || inc && B.s >= .4) || Math.random() > .35 + B.s*.5) continue;
    if (G.armies.some(a => a.fac===f.id && a.to===c.id)) continue;
    const src = c.adj.map(city).filter(s => s.owner===f.id && !besieged(s.id) && s.troops>=4000).sort((a,b)=>(b.troops-garrisonNeed(b,f.id))-(a.troops-garrisonNeed(a,f.id)))[0];
    if (!src) continue;
    const n = Math.round(Math.max(src.troops*.3, Math.min(src.troops*.6, src.troops - garrisonNeed(src, f.id)*.7))), g = bestGen(src.id, f.id);
    if (n < 1500) continue;
    src.troops -= n;
    createArmy({ fac:f.id, gens:g?[g.id]:[], troops:n, from:src.id, to:c.id, kind:'reinforce', food:3 });
    if (!ff && G.armies.some(a => a.fac===G.pfac && a.to===c.id)) news(`${facName(f.id)}이(가) ${c.n}에 원군 ${fmt(n)}을 보냈다!`, true, true);
  }
  aiShift(f, ff);
  const busy = G.armies.some(a => a.fac===f.id && a.kind==='attack');
  if (Math.random() > (busy ? AI_RATE*.35 : AI_RATE)*dif().rate*B.a*(1 + B.s*.6)) return;
  // 똑똑한 세력은 국경이 위태로우면 원정을 미룬다
  if (B.s >= .5 && cs.some(c => c.troops < garrisonNeed(c, f.id)*.5 && threatOf(c, f.id) > 8000) && Math.random() < B.s*.5) return;
  const targets = new Set();
  for (const c of cs) for (const t of c.adj) targets.add(t);
  let best = null;
  for (const tid of targets){
    const t = city(tid);
    if (t.owner===f.id || (t.owner && allied(f.id, t.owner))) continue;
    if (G.armies.some(a => a.fac===f.id && a.to===tid)) continue;
    const srcs = t.adj.map(city).filter(s => s.owner===f.id && !besieged(s.id) && s.troops>=3000).sort((a,b)=>b.troops-a.troops).slice(0, 3 + Math.round(B.s*2));
    if (!srcs.length) continue;
    const avail = srcs.reduce((a,s)=>a+spare(s, f.id), 0);
    const def = t.troops * (1 + t.wall/400) * 1.1 * (t.owner ? lastStand(t.owner) : 1) + (t.owner ? t.adj.map(city).filter(x => x.owner===t.owner).reduce((a,x)=>a+x.troops*.25, 0)*B.s : 0);
    const big = !ff && G.pfac && TribeCity.held(G.pfac)>=Math.round(CITY_RAW.length*.35);
    const ai = dif().ai, mine = totalTroops(f.id), theirs = t.owner ? totalTroops(t.owner) : 0;
    const weak = t.owner ? clamp(mine/Math.max(1, theirs) - 1, 0, 1.5) : .5;   // 약한 세력일수록
    const cut = t.adj.filter(a => city(a).owner===t.owner).length <= 1 ? 1 : 0; // 고립된 성일수록 (원군이 못 온다)
    const val = 1 + B.s*((t.dev-5)/20 + (t.owner && citiesOf(t.owner).length===1 ? .2 : 0));
    const score = avail/def * val * (t.owner ? 1 : t.tribe ? .7 : 1.4) * (!ff && t.owner===G.pfac ? (big ? 1.3 : smallP() ? .55*(mi() - (G.flags.rStart ?? -99) < 12 ? .5 : 1) : .9) : 1) * LateCheck.vsPlayer(t) * Exile.shield(t) * HistoryDirector.pull(f.id, t) * TribeWar.pull(f.id, t) * (1 + ai*(.25*weak + .25*cut)) * rnd(1 - .15*(1-ai*.6), 1 + .15*(1-ai*.6));
    if (score > AI_THRESH*dif().thr*(1 + B.s*.08) && (!best || score > best.score)) best = { t, srcs, score };
  }
  if (!best) return;
  const used = best.srcs;
  let sent = 0;
  for (const s of used){
    const n = Math.round(Math.min(s.troops*.85, spare(s, f.id)*(1 + dif().ai*.15))); if (n<1500) continue;
    const gs = peopleIn(s.id, f.id).sort((a,b)=>(b.m+b.l)-(a.m+a.l)).slice(0, !ff && best.t.owner===G.pfac ? 5 : used.length>1 ? 1 : 2).map(p=>p.id);
    s.troops -= n; sent += n;
    createArmy({ fac:f.id, gens:gs, troops:n, from:s.id, to:best.t.id, kind:'attack', food:6 });
  }
  if (!ff && sent && (best.t.owner===G.pfac || visible(best.t.id))) news(`${facName(f.id)}의 군대 ${fmt(sent)}이(가) ${J(best.t.n,'을')} 향해 진군한다!`, best.t.owner===G.pfac, best.t.owner===G.pfac);
}

/* ---------------- 군단 ---------------- */
function createArmy(o){
  const id = 'a' + (++G.nid);
  const eta = travel(o.from, o.to);
  const a = { id, fac:o.fac, gens:(o.gens||[]).filter(Boolean), troops:Math.round(o.troops), max:Math.round(o.troops), morale:o.morale ?? 95, train:o.train ?? 55,
    food:o.food ?? 6, from:o.from, to:o.to, home:o.from, kind:o.kind||'attack', state:'march', eta, total:eta, siege:0, player:!!o.player, share:o.share ?? 0 };
  for (const g of a.gens){ const p = person(g); if (p) p.army = id; }
  if (a.fac===G.pfac && lg('mu') >= 2) a.morale = Math.min(100, a.morale + 8);
  if (a.fac===G.pfac && G.npair && a.gens.some((x, i) => a.gens.slice(i + 1).some(y => npairOf(x, y)==='sworn'))) a.morale = Math.min(100, a.morale + 5);
  if (a.fac===G.pfac && a.gens.some(isElite)){ a.train = Math.min(100, a.train + 10); a.morale = Math.min(100, a.morale + 5); a.elite = 1; }
  if (a.player) G.inArmy = id;
  G.armies.push(a);
  return a;
}


