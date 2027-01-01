/* =====================================================================
   2027-01-01 정예군과 친위군 (사장님: "병종을 업그레이드하면 쓸 수 있게, 너무 많이는 못 만들게, 군주가 정예군까지는 장수에게 힘이 되도록")
   - 병영 단계: 0 일반병 → 1 정예군 → 2 이름난 정예(사서의 부대) → 3 친위군. 장수가 데리고 다닌 부대(함진영·선등사)는 그 장수만 있으면 된다.
   - 정원: 부대마다 사서의 수를 바탕으로 한 상한 + 나라 전체로 병력의 12%(친위군은 3%). 일반병에서 가려 뽑으므로 총병력은 늘지 않는다.
   - 맡기기: 정예군은 장수 셋까지 나눠 맡긴다(그 장수가 나가는 싸움에 함께). 친위군은 군주 곁과 도읍에서만 싸운다.
   - AI 세력은 병력에 비례해 자동으로 거느린다.
   ELITE[k] = [정원, 기록(1=사서에 수가 있음 · 0=수는 게임 추정), 출처, 친위면 1]
   ===================================================================== */
Object.assign(CORPS, {
  hosa:{ n:'호사', gl:'호', p:[1.25,1.25,1.1], h:.65, rulers:['cao','caopi','caorui'], d:'허저가 거느린 조조의 근위대. 범 같은 장사들이 주군 곁을 떠나지 않는다.' },
  danyang:{ n:'단양병', gl:'단', p:[1.1,1.25,1.15], h:.8, rulers:['sunquan','sunce','sunjian','taoqian'], d:'강남 단양의 산골 장정들. 용맹해서 누구나 데려가고 싶어 했다.' },
  chinwi:{ n:'친위군', gl:'친', p:[1.15,1.12,1.1], h:.75, any:1, d:'군주의 막사를 지키는 근위병. 이름난 친위대가 없는 나라도 길러 낼 수 있다.' }
});
CORPS.hubao.d = '조조의 정예 기병. 백 명의 장수감에서 뽑았다. 평야 공세에 가장 강하다.';
CORPS.zhishu.last = 1; CORPS.zhishu.n = '정예군'; CORPS.zhishu.d = '각 군에서 가려 뽑아 따로 조련한 상비군. 어느 나라나 기를 수 있다.';
for (const k of ['hosa', 'danyang', 'chinwi', 'zhishu']) CORPS[k].k = k;
Object.assign(CORPS_V, { hosa:'heavy', danyang:'heavy', chinwi:'heavy' });
const ELITE = {
  hosa:[1000, 0, '정사 허저전', 1], baier:[2000, 0, '제갈량의 편지', 1], jiefan:[6000, 1, '정사 호종전 · 6,000', 1], daji:[1000, 0, '영웅기 · 원소를 지킨 백여 명', 1], feixiong:[3000, 0, '이름만 전함', 1], chinwi:[1000, 0, '게임 병종', 1],
  hubao:[5000, 0, '정사 선주전 · 장판의 추격 기병 5,000', 0], qingzhou:[10000, 0, '정사 무제기 · 항복한 30만에서 가려 뽑음', 0], danyang:[4000, 1, '정사 선주전 · 도겸이 준 4,000', 0], wudang:[5000, 0, '화양국지 · 다섯 부대', 0],
  xianzhen:[700, 1, '영웅기 · 칠백여 명', 0], xiandeng:[1800, 1, '영웅기 · 정예 800과 쇠뇌 1,000', 0], baima:[3000, 0, '후한서 공손찬전', 0], xiliang:[5000, 0, '게임 추정', 0], huangjin:[5000, 0, '게임 추정', 0], zhishu:[5000, 0, '게임 병종', 0],
  wuhuan:[5000, 0, '정사 오환전', 0], xiongnu:[4000, 0, '게임 추정', 0], qiang:[4000, 0, '게임 추정', 0], xiang:[1000, 0, '게임 추정', 0], tengjia:[3000, 0, '연의', 0], shanyue:[4000, 0, '게임 추정', 0], wuling:[3000, 0, '게임 추정', 0] };
/** 말을 타는 부대: 값 배율·유지비 */
const MOUNT = new Set(Object.keys(CORPS_V).filter(k => ['cav'].includes(CORPS_V[k]))), COSTLY = new Set([...MOUNT, 'xiang']);
const ELITE_TIER = [['일반병', 0, 0], ['정예군', 600, 1], ['이름난 정예', 1500, 3], ['친위군', 3000, 6]];   /* 이름, 금, 필요한 성 */
/** 병종 그림이 따로 없는 부대는 비슷한 그림을 쓴다 */
const CORPS_PIC = { hosa:'daji', danyang:'shanyue', chinwi:'baier', zhishu:'spear' };
const corpsPic = k => `art/u_${CORPS_PIC[k] || k}.webp`;

/* ---------------- 기병 ----------------
   말은 북쪽에서 난다. 성마다 그 땅의 기병 비율을 정하고, 군대의 기병 비율 = 출발한 성 절반 + 나라 평균 절반.
   근거: 공손찬 3만 중 기병 1만(후한서 원소전, 약 1/3) · 원소 정병 10만에 기병 1만(정사 원소전, 1/10) · 관도의 조조 기병 600 미만(정사 무제기) → 강남·촉은 그보다 적게. */
const HORSE_AT = { ww:.4, ts:.33, ad:.33, yp:.32, bp:.34, ji:.3, jny:.25, sd:.17, np:.13, py:.12, ye:.12, bh:.1, ca:.16, hn:.1, ly:.1, pu:.08, cl:.07, xc:.07, qi:.07, xb:.07, xp:.07, rn:.06, wn:.07, xn:.06, sc:.05, hz:.06, xy:.05, sy:.04,
  zt:.04, cd:.04, jz:.02, ya:.02, jg:.05, jl:.04, jx:.03, lu:.03, jy:.03, t_wuhuan:.75, t_xiongnu:.8, t_qiang:.6, t_nanman:.03 };
class Horse {
  static at(cid){ return HORSE_AT[cid] ?? .02; }
  /** 나라의 기병 비율 (말을 사들였거나 기마 부족과 손잡으면 오른다) */
  static fac(fid){
    if (!fid) return .08; const cs = citiesOf(fid); if (!cs.length) return .08;
    const t = cs.reduce((a, c) => a + c.troops + 1, 0), base = cs.reduce((a, c) => a + (c.troops + 1)*Horse.at(c.id), 0)/t;
    return Math.min(.8, base + (fid===G.pfac && (G.horseBuy||0) > mi() ? .05 : 0) + ['wuhuan', 'xiongnu', 'qiang'].filter(k => tribeFriendOf(fid, k)).length*.02);
  }
  static army(fid, cid){ return cid && city(cid) ? (Horse.at(cid) + Horse.fac(fid))/2 : Horse.fac(fid); }
  static of(s){ return s.hs ?? Horse.fac(s.fid); }
  /** 힘 배율: 기병으로 나서면 말이 넉넉할수록 강하고, 다른 병종도 거느린 기병만큼 덕을 본다(산·강에서는 거의 없음) */
  static mul(s, cid){ const h = Horse.of(s); return s.u==='cav' ? clamp(.86 + h*1.1, .86, 1.28) : 1 + clamp((h - .08)*.4, -.03, .12)*(TERRAIN[cid]==='plain' ? 1 : .25); }
  static buy(id){ const T = TRIBES[id], S = tribeSt(id); if (!['wuhuan', 'xiongnu', 'qiang'].includes(id)) return toast('말을 기르는 부족이 아니다.', [], true); if (S.rel < 20) return toast('관계가 20은 되어야 말을 판다.', [], true); if ((G.horseBuy||0) > mi() + 12) return toast('이미 사들인 말이 넉넉하다.', [], true);
    if (!spend(500)) return toast('금 500과 행동력이 필요하다.', [], true); G.horseBuy = mi() + 24; Snd.sfx('hooves'); return toast(`${T.n}에게서 좋은 말을 사들였다.`, [['2년 동안 기병 비율 +5%', true]]); }
}

class Elite {
  static guard(k){ return !!(ELITE[k] && ELITE[k][3]); }
  static own(){ return G.role==='ruler' && !!G.pfac; }
  static need(k, fid){ const c = CORPS[k]; if ((c.gens||[]).some(g => { const p = G.people[g]; return p && p.alive!==false && p.fac===fid; })) return 0; return Elite.guard(k) ? 3 : c.any || c.tribe ? 1 : 2; }
  /** 내 나라의 병영. 나라를 새로 맡으면 그 나라 규모에 맞게 시작한다 */
  static st(){ if (G.el && G.el.f===G.pfac) return G.el;
    const n = TribeCity.held(G.pfac), f = G.pfac, named = corpsAvail(f).some(k => !CORPS[k].any && !CORPS[k].tribe && !Elite.guard(k)), S = G.el = { f, tier: n >= 10 ? 3 : n >= 4 || (named && n) ? 2 : n && !/^pf/.test(f) ? 1 : 0, u:{} };
    for (const k of corpsAvail(f)) if (Elite.need(k, f) <= S.tier && (!CORPS[k].last || !Object.keys(S.u).length)) S.u[k] = { n: Math.round(Math.max(0, Math.min(ELITE[k][0]*.5, Elite.room(k)*.5))/50)*50, to:[] };
    Elite.auto(); return S; }
  static total(g){ return Object.entries(G.el && G.el.u || {}).filter(([k]) => Elite.guard(k)===g).reduce((a, [, x]) => a + x.n, 0); }
  /** 앞으로 더 둘 수 있는 수 (부대 정원과 나라 정원 중 작은 쪽) */
  static room(k){ const g = Elite.guard(k), T = totalTroops(G.pfac), lim = Math.round(g ? 300 + T*.03 : 500 + T*.12), x = G.el && G.el.u[k]; return Math.max(0, Math.min(ELITE[k][0] - (x ? x.n : 0), lim - Elite.total(g))); }
  static step(k){ return Math.max(100, Math.round(ELITE[k][0]/5/100)*100); }
  static cost(k, n){ return Math.round(n*(Elite.guard(k) ? .7 : .45)*(COSTLY.has(k) ? 1.5 : 1)); }
  /** 그 세력이 지금 거느린 수 */
  static men(fid, k){ if (fid===G.pfac && Elite.own()){ const x = Elite.st().u[k]; return x && corpsAvail(fid).includes(k) ? x.n : 0; } const T = totalTroops(fid); return Math.round(Math.min(ELITE[k][0], T*(Elite.guard(k) ? .03 : .08))); }
  static upkeep(){ return Elite.own() && G.el ? Math.round(Object.entries(G.el.u).reduce((a, [k, x]) => a + x.n*(MOUNT.has(k) ? .012 : .008), 0)) : 0; }
  /** 싸움에 나선 사람들 */
  static gens(B, s){ const att = s===B.att, L = s.gid ? [s.gid] : []; for (const id of (att ? B.armies : B.foes) || []){ const a = armyById(id); if (a) L.push(...a.gens); } if (!att && !B.foes && B.to) L.push(...peopleIn(B.to, s.fid).map(p => p.id)); return new Set(L); }
  static full(k, n, s){ return clamp(n/Math.min(ELITE[k][0], Math.max(300, (s.max||s.troops)*.1)), 0, 1); }
  /** 이 싸움에 함께하는 정예: {k, n, w(얼마나 온전한가)} */
  static of(B, fid){
    const c = city(B.to), s = B.att && B.att.fid===fid ? B.att : B.def; if (B.tale || !s) return null;
    if (!fid) return s===B.def && c && c.tribe && !c.owner ? { k:TRIBES[c.tribe].corps, n:Math.round(s.troops*.3), w:1 } : null;
    if (!fac(fid)) return null;
    const ti = TI[TERRAIN[B.to] || 'plain'] || 0, G0 = Elite.gens(B, s), near = G0.has(fac(fid).ruler) || (s===B.def && capitalOf(fid)===B.to), L = [];
    if (fid===G.pfac && Elite.own()){ const ok = corpsAvail(fid), F = frontsOf(fid).find(f => f.my.includes(B.to) || f.foe.includes(B.to)), fk = F && frState(F.id).corps;
      for (const [k, x] of Object.entries(Elite.st().u)){ if (x.n < 50 || !ok.includes(k)) continue; const h = x.to.filter(id => G0.has(id)).length, n = h ? x.n*h/x.to.length : fk===k || (near && !x.to.length) ? x.n : 0; if (n) L.push({ k, n:Math.round(n) }); } }
    else if (fid===G.pfac && s.isPlayer && Elite.lent()) return { k:G.myEl.k, n:G.myEl.n, w:Elite.full(G.myEl.k, G.myEl.n, s) };
    else for (const k of corpsAvail(fid)) if (!Elite.guard(k) || near) L.push({ k, n:Elite.men(fid, k) });
    for (const x of L) x.w = Elite.full(x.k, x.n, s);
    return L.sort((a, b) => Elite.gain(b, ti) - Elite.gain(a, ti))[0] || null;
  }
  static gain(x, ti){ return (CORPS[x.k].p[ti] - 1)*x.w; }
  static mul(x, ti, fid){ return x ? (1 + Elite.gain(x, ti)*.5)*(fid===G.pfac ? 1 + .02*((G.corpsLv||{})[x.k]||0)*x.w : 1) : 1; }
  /** 전선: 둔 수가 모자라면 효과도 그만큼 */
  static front(k, F){ const w = clamp(Elite.men(G.pfac, k)/Math.min(ELITE[k][0], Math.max(300, F.my.reduce((a, id) => a + city(id).troops, 0)*.1)), 0, 1), c = CORPS[k], r = v => Math.round((1 + (v - 1)*w)*100)/100; return { ...c, p:c.p.map(r), h:r(c.h) }; }
  static ready(F){ const near = F.my.includes(G.city); return corpsAvail(G.pfac).filter(k => (!Elite.guard(k) || near) && Elite.men(G.pfac, k) >= 50); }
  /** 싸움이 끝나면 정예도 잃는다 (앞장서는 만큼 일반병보다 조금 더) */
  static settle(B){ for (const s of [B.att, B.def]) if (s && s.fid && s.fid===G.pfac){ const x = Elite.of(B, s.fid); if (x) Elite.wear(x.k, clamp(1 - s.troops/Math.max(1, s.max), 0, .9)*1.1, x.n); } }
  static wear(k, r, n){ if (!k || !(r > 0)) return; const mine = Elite.own() ? Elite.st().u[k] : G.myEl && G.myEl.k===k ? G.myEl : null; if (mine) mine.n = Math.max(0, Math.round(mine.n - Math.min(.9, r)*(n ?? mine.n))); }
  /* ---- 군주의 일 ---- */
  static up(){ const S = Elite.st(), t = ELITE_TIER[S.tier + 1]; if (!t) return; if (TribeCity.held(G.pfac) < t[2]) return toast(`성이 ${t[2]}개는 있어야 한다.`, [], true); if (!spend(t[1])) return toast(`금 ${fmt(t[1])}과 행동력이 필요하다.`, [], true); S.tier++; Snd.sfx('gong'); toast(`병영을 넓혔다. 이제 「${t[0]}」을(를) 편성할 수 있다.`, [[t[0], true]]); }
  static make(k){
    const S = Elite.st(), n = Math.min(Elite.step(k), Elite.room(k)), cap = city(capitalOf(G.pfac)), c = CORPS[k]; if (!corpsAvail(G.pfac).includes(k) || Elite.need(k, G.pfac) > S.tier) return;
    if (n < 50) return toast('정원이 찼다. 총병력이 늘면 더 둘 수 있다.', [], true); if (cap.troops < n*2) return toast(`${cap.n}에 가려 뽑을 병사가 모자란다(${fmt(n*2)} 이상).`, [], true);
    if (MOUNT.has(k) && Object.entries(S.u).filter(([q]) => MOUNT.has(q)).reduce((a, [, x]) => a + x.n, 0) + n > Horse.men()) return toast(`말이 모자란다. 지금 기병은 ${fmt(Horse.men())}뿐이다.`, [], true);
    if (!spend(Elite.cost(k, n))) return toast(`금 ${fmt(Elite.cost(k, n))}과 행동력이 필요하다.`, [], true);
    const x = S.u[k] || (S.u[k] = { n:0, to:[] }); x.n += n; Snd.sfx('gong'); toast(`병사 ${fmt(n)}을 가려 뽑아 ${J(c.n,'으로')} 길렀다.`, [[`${c.n} ${fmt(x.n)}`, true], [`금 -${fmt(Elite.cost(k, n))}`, false]]);
  }
  static drill(k){ const L = G.corpsLv || (G.corpsLv = {}), v = L[k]||0; if (v >= 10) return; const q = drillCost(v); if (G.gold < q) return toast(`금 ${fmt(q)}이 필요하다.`, [], true); G.gold -= q; L[k] = v + 1; toast(`${CORPS[k].n}의 숙련이 ${v + 1}단계가 되었다.`, [['숙련', true]]); }
  /** 정예군을 장수에게 맡긴다(셋까지). 한 장수는 한 부대만, 전선에 묶어 둔 부대는 전선에서 뺀다 */
  static give(k, pid){
    const S = Elite.st(), x = S.u[k]; if (!x || Elite.guard(k)) return; if (x.to.includes(pid)){ x.to = x.to.filter(i => i!==pid); return; } if (x.to.length >= 3) return toast('한 부대는 장수 셋까지 나눠 맡는다.', [], true);
    for (const o of Object.values(S.u)) o.to = o.to.filter(i => i!==pid); x.to.push(pid); Elite.unfront(k);
    const M = S.thank || (S.thank = {}); if (!(M[pid] > mi())){ M[pid] = mi() + 24; addBond(pid, 4); courtLoyal(pid, 5); } }
  static unfront(k){ for (const o of Object.values(G.fronts||{})) if (o.corps===k) o.corps = null; }
  static clean(){ const S = Elite.st(), ok = id => { const p = person(id); return p && p.alive && active(p) && p.fac===G.pfac; }; for (const x of Object.values(S.u)) x.to = x.to.filter(ok); }
  /** 알아서 맡기기: 국경 성의 무장부터 */
  static auto(){
    const S = G.el, busy = new Set(Object.values(S.u).flatMap(x => x.to)), L = npcs().filter(p => p.fac===S.f && active(p) && !busy.has(p.id)).map(p => [p, p.m + p.l + (city(p.city).adj.some(a => hostile(S.f, city(a).owner)) ? 30 : 0)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    for (const [k, x] of Object.entries(S.u)) if (x.n >= 50 && !Elite.guard(k) && !x.to.length && !Object.values(G.fronts||{}).some(o => o.corps===k)){ const i = Math.max(0, L.findIndex(p => (CORPS[k].gens||[]).includes(p.id))), p = L.splice(i, 1)[0]; if (p) x.to.push(p.id); } }
  /** 싸움으로 줄어든 자리는 달마다 정원의 4%씩 저절로 채워진다(가장 많았던 수까지). 그보다 늘리려면 새로 가려 뽑아야 한다 */
  static refill(){ const ok = corpsAvail(G.pfac); for (const [k, x] of Object.entries(Elite.st().u)){ x.top = Math.max(x.top||0, x.n); if (x.n < x.top && ok.includes(k)) x.n += Math.min(x.top - x.n, Elite.room(k), Math.round(ELITE[k][0]*.04)); } }
  static month(ff){ if (ff || !Elite.own()) return; Elite.st(); Elite.clean(); Elite.refill(); if (G.frAuto) Elite.auto(); }
  /* ---- 장수로 섬길 때: 주공이 정예를 내려 준다 ---- */
  static served(){ return G.role==='officer' && !!G.pfac; }
  static lent(){ const e = G.myEl; if (e && (e.f!==G.pfac || !Elite.served())) return null; return e && e.n >= 50 ? e : null; }
  static askMax(k){ return Math.round(Math.min(ELITE[k][0], Elite.men(G.pfac, k)*.5, 300 + (G.rank||0)*400)/50)*50; }
  static askK(){ const t = TI[TERRAIN[G.city] || 'plain'] || 0; return corpsAvail(G.pfac).filter(k => !Elite.guard(k)).sort((a, b) => CORPS[b].p[t] - CORPS[a].p[t])[0]; }
  static ask(){ const k = Elite.askK(), n = k ? Elite.askMax(k) : 0; if (!k || n < 100) return toast('나라에 내어 줄 정예가 없다.', [], true); if (G.trust < 60) return toast(`신뢰가 60은 되어야 한다. (지금 ${Math.round(G.trust)})`, [], true); if (Elite.lent() && G.myEl.n >= n*.8) return toast('이미 정예를 거느리고 있다.', [], true);
    if (!spend(0)) return; if (Math.random() > clamp(.2 + (G.trust - 50)/70 + (G.rank||0)*.06, .1, .95)){ toast('"정예는 나라의 기둥이다. 공을 더 세우고 오너라."', [], true); return; }
    G.myEl = { k, n, f:G.pfac }; trustAdd(-3); toast(`주공께서 ${CORPS[k].n} ${fmt(n)}을 내려 주셨다. 그대가 나가는 싸움에 함께한다.`, [[CORPS[k].n, true], ['신뢰 -3', false]]); }
}
const AUDIENCE_X = { elite: () => { if (Elite.served()) Elite.ask(); } };   /* 알현에서 따로 처리하는 일 */
Horse.men = () => Math.round(citiesOf(G.pfac).reduce((a, c) => a + c.troops, 0)*Horse.fac(G.pfac));
function openElite(){
  if (!Elite.own()) return toast('병영은 군주가 다스린다.', [], true); const S = Elite.st(); Elite.clean(); const T = totalTroops(G.pfac), nx = ELITE_TIER[S.tier + 1], av = corpsAvail(G.pfac).sort((a, b) => Elite.need(a, G.pfac) - Elite.need(b, G.pfac) || ELITE[b][0] - ELITE[a][0]);
  const row = k => { const c = CORPS[k], E = ELITE[k], x = S.u[k] || { n:0, to:[] }, nd = Elite.need(k, G.pfac), lock = nd > S.tier, n = Math.min(Elite.step(k), Elite.room(k)), F = frontsOf(G.pfac).find(f => frState(f.id).corps===k), lv = (G.corpsLv||{})[k]||0;
    return `<div class="trb ${lock ? 'far' : ''}"><div class="row" style="gap:10px;align-items:center"><img class="cimg" src="${corpsPic(k)}" alt="" loading="lazy"><div class="grow"><b>${c.n}</b> <span class="chip ${Elite.guard(k) ? 'gold' : 'up'}">${Elite.guard(k) ? '친위군' : '정예군'}</span>${lv ? ` <span class="chip">숙련 ${lv}</span>` : ''}<small class="d">${c.d}</small><small class="d">평야 ×${c.p[0]} · 산악 ×${c.p[1]} · 강 ×${c.p[2]} · ${E[2]}${E[1] ? '' : ' (정원은 게임 추정)'}</small></div><b class="pv">${fmt(x.n)}<small>/${fmt(E[0])}</small></b></div>
      ${lock ? `<p class="tiny muted" style="margin:0">병영 「${ELITE_TIER[nd][0]}」 단계부터 편성할 수 있다.</p>` : `<div class="tiny">${Elite.guard(k) ? '군주가 나가는 싸움과 도읍을 지킬 때 싸운다' : F ? `${esc(F.name)}에 배치` : x.to.length ? '맡은 장수: <b>' + x.to.map(i => esc(person(i).n)).join(' · ') + '</b>' : x.n ? '아직 맡은 장수가 없다. 군주와 도읍 곁에 머문다' : '아직 없다'}</div>
      <div class="thbtns q4"><button data-em="${k}" ${n >= 50 ? '' : 'disabled'}><b>가려 뽑기 +${fmt(Math.max(0, n))}</b><small>${n >= 50 ? `금 ${fmt(Elite.cost(k, n))} · 행동력 1` : '정원이 찼다'}</small></button>${Elite.guard(k) ? '' : `<button data-eg="${k}" ${x.n ? '' : 'disabled'}><b>장수에게 맡기기</b><small>셋까지 · 충성이 오른다</small></button>`}<button data-ed="${k}" ${x.n && lv < 10 ? '' : 'disabled'}><b>조련</b><small>${lv < 10 ? `금 ${fmt(drillCost(lv))}` : '최고'}</small></button></div>`}</div>`; };
  const bg = sheet(`<div class="cu-head"><h3>병영 · 정예군과 친위군</h3><button class="icon" data-close aria-label="닫기">✕</button></div>
    <p class="small">단계 <b>${ELITE_TIER[S.tier][0]}</b> · 정예 <b>${fmt(Elite.total(false))}</b>/${fmt(Math.round(500 + T*.12))} · 친위 <b>${fmt(Elite.total(true))}</b>/${fmt(Math.round(300 + T*.03))} · 기병 약 <b>${fmt(Horse.men())}</b> (${Math.round(Horse.fac(G.pfac)*100)}%)</p>
    ${nx ? `<button class="btn" id="elUp" ${G.ap > 0 && G.gold >= nx[1] && TribeCity.held(G.pfac) >= nx[2] ? '' : 'disabled'}>병영 넓히기 → ${nx[0]} <small>금 ${fmt(nx[1])} · 성 ${nx[2]}개 이상</small></button>` : ''}
    <p class="tiny muted">일반병에서 가려 뽑으니 총병력은 그대로다. 싸움으로 줄면 달마다 조금씩 저절로 채워진다. 정예는 병력의 12%, 친위는 3%까지만 둘 수 있다. 기병은 가장 강하지만 말이 나는 북쪽 땅(양주·유주·병주)이나 기마 부족과의 교역이 있어야 늘어난다.</p>
    <button class="btn2" id="elAuto">알아서 맡기기</button>${av.map(row).join('')}`);
  const re = () => { save(); bg.remove(); render(); openElite(); };
  if (nx) bg.querySelector('#elUp').onclick = () => { Elite.up(); re(); }; bg.querySelector('#elAuto').onclick = () => { Elite.auto(); re(); };
  bg.querySelectorAll('[data-em]').forEach(b => b.onclick = () => { Elite.make(b.dataset.em); re(); }); bg.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { Elite.drill(b.dataset.ed); re(); });
  bg.querySelectorAll('[data-eg]').forEach(b => b.onclick = () => { bg.remove(); openEliteGive(b.dataset.eg); });
}
function openEliteGive(k){
  const x = Elite.st().u[k]; if (!x) return openElite(); const at = id => Object.entries(G.el.u).find(([q, o]) => q!==k && o.to.includes(id));
  const L = npcs().filter(p => p.fac===G.pfac && active(p)).sort((a, b) => x.to.includes(b.id) - x.to.includes(a.id) || (b.m + b.l) - (a.m + a.l)).slice(0, 40);
  const bg = sheet(`<div class="cu-head"><h3>${CORPS[k].n} ${fmt(x.n)} · 맡길 장수</h3><button class="icon" data-close aria-label="닫기">✕</button></div><p class="small muted">셋까지 나눠 맡긴다(${x.to.length}/3). 그 장수가 나가는 싸움에 함께한다. 처음 맡기면 충성 +5.</p><div class="mlist">${L.map(p => `<button class="mrow" data-p="${p.id}">${pp(p, 40)}<span class="grow"><b>${esc(p.n)}${x.to.includes(p.id) ? ' ✓' : ''}</b><small>${city(p.city).n} · 무용 ${SV(p.m)} · 용병 ${SV(p.l)}${at(p.id) ? ` · 지금 ${CORPS[at(p.id)[0]].n}` : ''}</small></span></button>`).join('') || '<p class="small" style="padding:12px">맡길 장수가 없다.</p>'}</div><button class="btn2" id="elBack">병영으로</button>`);
  bg.querySelector('#elBack').onclick = () => { bg.remove(); openElite(); };
  bg.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { Elite.give(k, b.dataset.p); save(); bg.remove(); render(); openEliteGive(k); });
}
