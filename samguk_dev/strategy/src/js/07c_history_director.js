/* ---------------- 2026-12-17 역사 감독 (사실 모드만) ----------------
   원칙(GPT 상의 반영): 결과를 강제하지 않고 역사가 일어나기 좋은 판을 깐다. 세력 탄생·핵심 인물 합류만 제한적으로 보장.
   ① 유비 길: 유비가 남의 세력을 물려받으면 그 세력이 '유비 세력(shu)'이 된다. 194년 말부터 도겸에게서 서주를 넘겨받고,
      성을 다 잃어도 214년 전엔 무너지지 않고 남에게 의탁(객장)했다가 201년 신야로 다시 선다.
   ② 핵심 인물: 서서(201~208)·제갈량(207.10~209, 삼고초려)·방통(209.6~212)은 그때까지 다른 AI 세력이 데려가지 못하고, 때가 오면 유비에게 간다.
      그 밖의 재야 인물은 역사 속 소속 세력이 살아 있으면 그쪽으로 조금 더 잘 간다(강제 이동 없음).
   ③ 끌어당김: AI는 다음 시나리오 연도에 역사상 자기 땅인 성을 더 노린다(주변 지도가 역사와 다를수록 최대 2배). 역사상 커져야 할 세력은 병력 회복 최대 +20%.
   ④ 큰 전투: 관도(200.10)에서 원소가, 적벽(208.11)에서 조조가 크게 꺾이고 손권·유비가 손잡는다(양쪽 다 AI일 때만).
   플레이어 세력·플레이어가 최근 3년 안에 손댄 성은 끌어당기지 않는다. */
const HD_RESERVE = { xushu:['shu', 201, 1, 208, 6], zhugeliang:['shu', 207, 10, 209, 12], pangtong:['shu', 209, 6, 212, 12] };
const HD_JOIN_TXT = { xushu:'단복이라 이름을 바꾼 서서가 유비를 찾아와 군사가 되었다.', zhugeliang:'「삼고초려」 유비가 세 번 융중의 초려를 찾았다. 와룡 제갈량이 마침내 유비를 따른다.', pangtong:'봉추 방통이 유비 밑으로 들어왔다. 와룡과 봉추가 한 곳에 모였다.' };
const HD_JINGZHOU = new Set(['xn', 'xy', 'jl', 'jx', 'chs', 'wl', 'll', 'gy']);
class HistoryDirector {
  static on(){ return G.mode==='real'; }
  static st(){ return G.hd || (G.hd = { touch:{}, did:{} }); }
  static pShu(){ return HistoryDirector.pRuled('shu'); }
  /** 플레이어가 군주로 다스리는 세력인가 (장수로 몸담은 세력은 AI가 움직인다) */
  static pRuled(fid){ return !!fid && fid===G.pfac && G.role==='ruler'; }
  /* 플레이어가 성을 얻거나 잃으면 그 성은 3년 동안 역사 끌어당김에서 빠진다 */
  static touch(t, of, nf){ if (G.pfac && (of===G.pfac || nf===G.pfac)) HistoryDirector.st().touch[t.id] = mi(); }
  static touched(cid){ const v = HistoryDirector.st().touch[cid]; return v!=null && mi() - v < 36; }
  static snapNext(){ const nx = SCEN_YEARS.filter(v => v > G.year); return histOwnAt(nx.length ? Math.min(...nx) : G.year); }
  /** 주변(그 성+이웃) 지도가 역사와 얼마나 다른가 0~1 */
  static localDev(c){
    const a = histOwnAt(G.year), b = HistoryDirector.snapNext(), ids = [c.id, ...c.adj];
    return 1 - ids.filter(id => { const o = city(id).owner || null; return o===(a[id]||null) || o===(b[id]||null); }).length/ids.length;
  }
  /** AI 공격 점수 배율 */
  static pull(fid, t){
    if (!HistoryDirector.on() || !t.owner || t.owner===G.pfac || fid===G.pfac || HistoryDirector.touched(t.id)) return 1;
    const want = HistoryDirector.snapNext()[t.id] || null, k = clamp(.1 + HistoryDirector.localDev(t), .1, 1);
    const st = Destiny.on();   /* 현실 모드(회귀자 아님)는 정사 쪽으로 훨씬 세게 */
    if (want===fid) return 1 + k*(st ? 2.5 : 1);
    if (st && CORE_FACS.has(t.owner) && citiesOf(t.owner).length <= 2) return .12;   /* 위·촉·오는 정사의 때가 오기 전에 망하지 않는다 */
    if (want) return 1/(1 + k*(want===t.owner ? 1.2 : .8)*(st ? 3 : 1));   /* 역사상 남의 땅은 덜 노린다 */
    return 1;
  }
  /** 역사상 더 커져야 할 AI 세력의 병력 회복 배율 */
  static grow(f){
    if (!HistoryDirector.on() || f.id===G.pfac) return 1;
    const want = Object.values(HistoryDirector.snapNext()).filter(o => o===f.id).length, have = citiesOf(f.id).length;
    return want > have ? 1 + (Destiny.on() ? Math.min(.5, (want - have)*.06) : Math.min(.2, (want - have)*.03)) : 1;
  }
  /** 핵심 인물은 때가 되기 전까지 다른 AI 세력이 데려가지 못한다 */
  static reserved(p, fid){
    if (TribeWar.shy(p, fid) || YellowTurban.refuses(p, fid) || Destiny.blocks(p, fid)) return true;
    const r = HistoryDirector.on() && HD_RESERVE[p.id]; if (!r || fid===r[0] || HistoryDirector.pRuled(fid)) return false;
    const lb = person('liubei'); return !!(lb && lb.alive && mi() <= r[3]*12 + r[4]);
  }
  /** 재야 인물이 역사 속 소속(아직 살아 있는 AI 세력)을 찾아간다 — 달마다 조금씩 */
  static homeward(p, ff){
    if (!HistoryDirector.on() || Destiny.on() || HD_RESERVE[p.id] || Math.random() > .03) return false;   /* 정사의 부름이 켜져 있으면 그쪽이 맡는다 */
    const row = PEOPLE_DEF.find(r => r[0]===p.id); if (!row) return false;
    let e = null; for (const x of careerOf(row)) if (x[0] <= G.year + 1 && x[1]!=='free') e = x;
    if (!e || e[0] < G.year - 6) return false;
    const F = G.facs[e[1]]; if (!F || !F.alive || F.id===G.pfac || !citiesOf(F.id).length) return false;
    HistoryDirector.join(p, F.id, ff ? null : `${J(p.n,'이')} ${facName(F.id)}을(를) 찾아가 몸을 맡겼다.`);
    return true;
  }
  static join(p, fid, msg){
    const cap = capitalOf(fid) || (G.facs[fid].guest && G.facs[fid].guest.city);
    p.fac = fid; if (cap && !p.army) p.city = cap; p.loy = Math.max(p.loy ?? 70, 80);
    if (msg) news(msg, true, false);
  }
  /** 유비 세력은 214년 전엔 성을 다 잃어도 의탁해서 버틴다 */
  static keep(fid){ const lb = person('liubei'); return HistoryDirector.on() && fid==='shu' && G.year < 223 && !!lb && lb.alive && G.facs.shu.ruler==='liubei' && !HistoryDirector.pRuled(fid); }
  /** 208년 전 유비가 성을 다 잃으면 빈 땅 대신 유표(없으면 원소)에게 의탁한다 */
  static host(fid, lost){
    if (!HistoryDirector.keep(fid) || G.year >= 208) return null;
    for (const h of ['lb', 'yuan']){ const H = G.facs[h]; if (!H || !H.alive || HistoryDirector.pRuled(h) || h===lost.owner) continue;
      const c = citiesOf(h).sort((a, b) => (b.id==='xn') - (a.id==='xn') || dist(a.id, lost.id) - dist(b.id, lost.id))[0]; if (c) return [h, c.id]; }
    return null;
  }
  /** 역사 영토 표: 유비가 이미 강하면 신야로 보내지 않는다 */
  static terrSkip(y, m, win){ return win==='shu' && y===201 && citiesOf('shu').length >= 5; }
  static step(ff){
    if (!HistoryDirector.on() || !G.pid) return;
    HistoryDirector.liubei(ff); HistoryDirector.talents(ff); HistoryDirector.battles(ff);
  }
  /* ① 유비 길 */
  static liubei(ff){
    const lb = person('liubei'); if (!lb || !lb.alive || lb.id===G.pid) return;
    const S = G.facs.shu, st = HistoryDirector.st();
    // 남의 세력을 물려받았으면 그 세력을 유비 세력으로
    const own = aliveFacs().find(f => f.ruler==='liubei');
    if (own && own.id!=='shu' && !HistoryDirector.pRuled(own.id) && !S.alive) { HistoryDirector.adopt(own, ff); return; }
    if (S.alive){
      if (S.ruler==='liubei') HistoryDirector.yizhou(ff);
      if (S.guest && G.year < 214){
        S.guest.until = Math.max(S.guest.until, G.year < 201 ? 201*12 + 10 : mi() + 12);
        S.guest.at = S.guest.at ?? mi();
        if (mi() - S.guest.at >= 12 && mi() >= 201*12 + 10) HistoryDirector.lend(S, ff);
      }
      return;
    }
    if (st.did.lbEnd || st.did.lbBorn || HistoryDirector.pRuled(lb.fac) || mi() < 194*12 + 12 || G.year >= 223) return;
    // 194년 말: 도겸이 서주를 넘긴다
    const tq = G.facs.tq, xp = city('xp');
    if (!st.did.lbBorn && tq && tq.alive && !HistoryDirector.pRuled('tq') && xp.owner==='tq'){
      // 서주(하비·소패)만 유비에게. 도겸의 나머지 땅은 도겸 세력에 남는다
      HistoryDirector.follow(['tq', lb.fac]); st.did.lbBorn = 1;
      S.alive = true; S.ruler = 'liubei'; S.ally = {}; S.gold = 600; delete S.guest;
      const gift = ['xp', 'xb'].map(city).filter(c => c.owner==='tq' && !G.armies.some(a => a.to===c.id && a.fac===G.pfac));
      for (const c of gift){ c.owner = 'shu'; c.gov = null; }
      for (const p of npcs()) if (p.fac==='__lb') p.fac = 'shu';
      lb.fac = 'shu'; lb.city = 'xp'; for (const p of npcs()) if (p.fac==='shu' && !p.army) p.city = 'xp';
      if (!citiesOf('tq').length){ tq.alive = false; tq.ruler = null; for (const p of npcs()) if (p.fac==='tq') p.fac = 'shu'; }
      if (!ff) news(`도겸이 서주를 유비에게 맡겼다. 유비가 처음으로 자기 땅을 얻었다.`, true, false);
      return;
    }
    // 서주를 받을 수 없으면 지금 몸담은 곳(없으면 가까운 세력)에 의탁한 객장으로 세력을 세운다 → 빈 땅이나 201년 신야
    if (mi() < 195*12 + 6) return;
    const hostF = lb.fac!=='free' && G.facs[lb.fac] && G.facs[lb.fac].alive ? G.facs[lb.fac] : null;
    const hc = hostF ? (capitalOf(hostF.id) || lb.city) : lb.city, host = hostF ? hostF.id : city(lb.city).owner;
    if (!host || HistoryDirector.pRuled(host)) return;
    S.alive = true; S.ruler = 'liubei'; S.ally = {}; S.gold = 600; S.guest = { host, city:hc, until:201*12 + 10 };
    HistoryDirector.follow([lb.fac]); lb.fac = 'shu'; lb.city = hc; st.did.lbBorn = 1;
    for (const p of npcs()) if (p.fac==='__lb') p.fac = 'shu';
    for (const p of npcs()) if (p.fac==='shu' && !p.army) p.city = hc;
    if (!ff) news(`유비가 관우·장비와 함께 독립해 ${facName(host)}의 ${city(hc).n}에 몸을 의탁했다. 때를 기다린다.`, true, false);
  }
  /** 의탁한 지 오래면 주인 세력이 작은 성을 빌려준다: 신야가 먼저, 없으면 주인의 가장 작은 성(수도 제외) */
  static lend(S, ff){
    const h = S.guest.host, H = G.facs[h]; if (!H || !H.alive || HistoryDirector.pRuled(h)) return;
    const xn = city('xn'), ok = c => c && (c.owner===h || !c.owner) && !G.armies.some(a => a.to===c.id && a.state!=='return') && !HistoryDirector.touched(c.id);
    const c = ok(xn) ? xn : citiesOf(h).filter(x => x.id!==capitalOf(h) && ok(x)).sort((a, b) => a.dev - b.dev)[0];
    if (!c) return;
    transferCity(c, 'shu', Math.max(8000, c.troops*.5), true); c.morale = 85; S.rise = mi(); S.ally[h] = Math.max(S.ally[h]||0, 48); H.ally.shu = Math.max(H.ally.shu||0, 48);
    for (const p of npcs()) if (p.fac==='shu' && !p.army) p.city = c.id;
    if (!ff) news(`${facName(h)}이(가) 의탁해 온 유비에게 ${J(c.n,'을')} 내주었다. 유비가 다시 일어섰다.`, true, false);
  }
  /** 214년: 유장의 초청으로 들어간 유비가 익주를 얻는다 (유장 세력이 AI로 살아 있을 때, 유비 땅이 작을 때) */
  static yizhou(ff){
    const st = HistoryDirector.st(), now = mi(); if (st.did.yizhou || now < 214*12 + 5 || now > 216*12) return;
    const lz = G.facs.lz; if (!lz || !lz.alive || HistoryDirector.pRuled('lz') || citiesOf('shu').length > 5) return;
    const take = citiesOf('lz').filter(c => ['ya', 'jz', 'cd', 'zt', 'jg', 'hz'].includes(c.id) && !HistoryDirector.touched(c.id) && !G.armies.some(a => a.to===c.id && a.fac===G.pfac));
    if (!take.length) return;
    st.did.yizhou = 1;
    for (const c of take) transferCity(c, 'shu', Math.max(6000, c.troops*.7), true);
    const cap = take.find(c => c.id==='cd') || take[0]; const lb = person('liubei'); if (lb && !lb.army) lb.city = cap.id;
    if (!ff) news(`「입촉」 유장이 성문을 열고 항복했다. 유비가 익주의 주인이 되었다.`, true, false);
  }
  /** 유비를 따르는 무리(의형제·역사 속 촉 장수)를 데려온다 */
  static follow(froms){
    const ok = q => q && active(q) && q.id!==G.pid && q.id!=='liubei' && (q.fac==='free' || froms.includes(q.fac)) && !HistoryDirector.pRuled(q.fac) && !aliveFacs().some(f => f.ruler===q.id);
    const ids = new Set(BONDS.filter(b => b[3] && (b[0]==='liubei' || b[1]==='liubei')).map(b => b[0]==='liubei' ? b[1] : b[0]));
    for (const r of PEOPLE_DEF) if (careerOf(r).some(x => x[1]==='shu' && x[0] <= G.year + 2)) ids.add(r[0]);
    for (const id of ids){ const q = person(id); if (ok(q)) q.fac = '__lb'; }
  }
  /** fid 세력(유비가 군주)을 shu로 바꾼다: 성·장수·군대를 넘기고 옛 세력은 닫는다 */
  static adopt(F, ff){
    const S = G.facs.shu, old = F.id;
    HistoryDirector.st().did.lbBorn = 1;
    // 도겸의 유언: 서주(하비·소패)만 유비에게, 나머지 땅은 도겸의 장수가 잇는다
    if (old==='tq'){
      const rest = citiesOf('tq').filter(c => !['xp', 'xb'].includes(c.id));
      HistoryDirector.follow(['tq']);
      const heir = npcs().filter(p => p.fac==='tq' && active(p) && p.id!=='liubei' && p.id!==G.pid).sort((a, b) => (b.l + b.c + b.i) - (a.l + a.c + a.i))[0];
      if (rest.length && heir && citiesOf('tq').length > rest.length){
        S.alive = true; S.ruler = 'liubei'; S.ally = {}; S.gold = 600; delete S.guest;
        for (const c of citiesOf('tq')) if (!rest.includes(c)){ c.owner = 'shu'; c.gov = null; }
        for (const p of npcs()) if (p.fac==='__lb') p.fac = 'shu';
        const lb = person('liubei'); lb.fac = 'shu'; const cap = capitalOf('shu') || citiesOf('shu')[0].id; lb.city = cap;
        for (const p of npcs()){ if (p.fac==='shu' && !p.army) p.city = cap; else if (p.fac==='tq' && city(p.city).owner!=='tq' && !p.army) p.city = rest[0].id; }
        F.ruler = heir.id; heir.city = rest[0].id;
        if (!ff) news(`도겸의 유언에 따라 유비가 서주를 이었다. 남은 땅은 ${J(heir.n,'이')} 지킨다.`, true, false);
        return;
      }
      for (const p of npcs()) if (p.fac==='__lb') p.fac = 'tq';
    }
    S.alive = true; S.ruler = 'liubei'; S.ally = Object.assign({}, F.ally || {}); S.gold = F.gold || 600; if (F.guest) S.guest = F.guest;
    for (const o of Object.values(G.facs)) if (o.ally && o.ally[old]){ o.ally.shu = o.ally[old]; delete o.ally[old]; }
    for (const c of allCities()) if (c.owner===old) c.owner = 'shu';
    for (const a of G.armies) if (a.fac===old) a.fac = 'shu';
    if (G.pfac===old) G.pfac = 'shu';
    for (const p of Object.values(G.people)) if (p.fac===old || p.fac==='__lb') p.fac = 'shu';
    F.alive = false; F.ruler = null; F.ally = {}; delete F.guest;
    const cap = capitalOf('shu'); for (const p of npcs()) if (p.fac==='shu' && !p.army && cap && city(p.city).owner!=='shu') p.city = cap;
    if (!ff && old!=='tq') news(`유비가 ${facName('shu')}의 깃발을 새로 세웠다.`, false, false);
  }
  /* ② 서서·제갈량·방통 */
  static talents(ff){
    const S = G.facs.shu, lb = person('liubei');
    // 때가 오기 전에 다른 AI 세력에 들어간 핵심 인물(출사·포로·등장)은 재야로 되돌린다 (군주가 된 경우는 그대로)
    for (const id of Object.keys(HD_RESERVE)){ const p = person(id); if (p && active(p) && p.fac!=='free' && p.id!==G.pid && HistoryDirector.reserved(p, p.fac) && !aliveFacs().some(f => f.ruler===id)){ p.fac = 'free'; if (p.army) p.army = null; } }
    if (!S.alive || S.ruler!=='liubei' || !lb || !lb.alive || HistoryDirector.pShu()) return;
    for (const [id, [fid, y0, m0, y1, m1]] of Object.entries(HD_RESERVE)){
      const p = person(id); if (!p || !active(p) || p.fac==='shu' || HistoryDirector.pRuled(p.fac) || p.id===G.pid || aliveFacs().some(f => f.ruler===id)) continue;
      const now = mi(); if (now < y0*12 + m0 || now > y1*12 + m1 + 24) continue;
      if (!citiesOf('shu').length && now < y1*12 + m1) continue;   /* 의탁 중이면 자리를 잡은 뒤 */
      if (Math.random() > (now >= y1*12 + m1 ? 1 : .25)) continue;
      HistoryDirector.join(p, 'shu', ff ? null : HD_JOIN_TXT[id]);
    }
  }
  /* ④ 관도·적벽: 양쪽 다 AI일 때 역사의 승패 쪽으로 크게 기운다 */
  static battles(ff){
    const st = HistoryDirector.st(), now = mi(), ai = id => G.facs[id] && G.facs[id].alive && citiesOf(id).length && id!==G.pfac;
    if (!st.did.guandu && now >= 200*12 + 10 && now <= 201*12 + 6 && ai('wei') && ai('yuan')){
      st.did.guandu = 1;
      for (const c of citiesOf('yuan')) if (c.adj.some(a => city(a).owner==='wei')) c.troops = Math.round(c.troops*.55);
      for (const c of citiesOf('wei')) c.morale = 100;
      if (!ff) news('「관도대전」 오소의 군량이 불타고 원소의 대군이 무너졌다. 하북의 주인이 바뀌기 시작한다.', true, false);
    }
    const side = id => G.facs[id] && G.facs[id].alive && !HistoryDirector.pRuled(id) && (citiesOf(id).length || G.facs[id].guest);
    if (!st.did.chibi && now >= 208*12 + 11 && now <= 209*12 + 6 && ai('wei') && (side('wu') || side('shu'))){
      const south = ['wu', 'shu'].filter(side);
      const front = citiesOf('wei').filter(c => HD_JINGZHOU.has(c.id) || c.adj.some(a => south.includes(city(a).owner)));
      if (!front.length) return;
      st.did.chibi = 1;
      for (const c of front) c.troops = Math.round(c.troops*.6);
      if (south.length===2 && !allied('wu', 'shu')){ G.facs.wu.ally.shu = 36; G.facs.shu.ally.wu = 36; }
      // 적벽 뒤 유비는 형주 남쪽에 발판을 얻는다: 땅이 한 곳 이하면 조조가 버린 형주 성 하나
      if (south.includes('shu') && citiesOf('shu').length <= 1){
        const t = front.filter(c => HD_JINGZHOU.has(c.id) && !HistoryDirector.touched(c.id)).sort((a, b) => a.troops - b.troops)[0];
        if (t){ transferCity(t, 'shu', Math.max(5000, t.troops*.5), true); for (const p of npcs()) if (p.fac==='shu' && !p.army && city(p.city).owner!=='shu') p.city = t.id;
          if (!ff) news(`조조가 물러난 틈에 유비가 ${J(t.n,'을')} 얻었다.`, true, false); }
      }
      if (!ff) news(`「적벽대전」 동남풍에 조조의 배가 불탔다. ${south.map(facName).join('·')}이(가) 조조의 남하를 막았다.`, true, false);
    }
  }
}
/* 2026-12-17 위·촉·오 장수의 의리: 역사 속 그 세력 사람이 지금 그 세력에 있으면 웬만해선 떠나지 않는다.
   이간계·포로 회유·초빙·불만 반란·성을 잃었을 때 흩어짐이 모두 1/4로 줄어든다 (모든 모드). */
const CORE_FACS = new Set(['wei', 'shu', 'wu']);
const CORE_OF = new Map(PEOPLE_DEF.map(r => [r[0], new Set(careerOf(r).map(x => x[1]).filter(f => CORE_FACS.has(f)))]));
class CoreLoyal {
  static is(p){ return !!(p && CORE_FACS.has(p.fac) && CORE_OF.has(p.id) && CORE_OF.get(p.id).has(p.fac)); }
  /** 넘어갈 확률에 곱하는 값 */
  static k(p, to){ if (TribeWar.kind(to)) return .05; return Destiny.sway(p, to) ?? (CoreLoyal.is(p) ? .25 : 1); }
}
