/* =====================================================================
   조정(朝廷): 관직과 계급. 군주만 임명한다.
   대군사 1(전체 전선 지휘) · 군사중랑장 2(맡긴 전선 지휘) · 승상 1 · 상서 2(내정) · 직속 친위군(이름은 군주가 정함, 최대 5)
   계급(NRANKS): 말단 백인장 → 대장군(한 명뿐). 플레이어 장수 계급은 RANKS
   ===================================================================== */
const OFFICES = { gun:['대군사','전 전선을 총지휘한다. 맡김을 켜면 지략에 따라 공세·수비·배치를 정하고, 군사가 없는 전선에 지략을 보탠다.','i'],
  gunS:['군사중랑장','맡긴 전선 하나를 직접 지휘한다. 대군사 맡김이 꺼져 있어도 그 전선은 알아서 움직인다.','i'],
  sang:['승상','나라 살림을 맡는다. 정무가 높을수록 세금이 는다(정무 60 기준 ±).','g'],
  sangS:['상서','승상을 돕는다. 한 명마다 세금과 징병 인구 회복이 조금 는다.','g'],
  elite:['친위','군주 직속 최정예. 출진하면 훈련·사기가 오르고, 선봉에 서면 전선을 더 세게 민다.','m'] };
const NRANKS = ['백인장','둔장','군사마','교위','도위','중랑장','편장군','잡호장군','정장군','사정장군','사진장군','표기장군','대장군'];
function court(){ const C = G.court || (G.court = { gun:null, gunS:[null, null], sang:null, sangS:[null, null], elite:[], eName:'호위 친군', fr:{}, }); C.fr = C.fr || {}; return C; }
/* 승진: 한 사람은 1년에 한 번. 계급이 오를 때마다 용병 +1, 6·9·12계급에선 가장 높은 능력 +2 */
const promoWait = p => p.rkAt == null ? 0 : Math.max(0, 12 - (mi() - p.rkAt));
function rankUp(p){ const out = []; if (p.l < 100){ p.l = Math.min(100, p.l + 1); out.push(['용병 +1', true]); }
  if ([6, 9, 12].includes(p.rk)){ const k = ['m','l','i'].sort((a, b) => p[b] - p[a])[0]; if (p[k] < 100){ p[k] = Math.min(100, p[k] + 2); out.push([`${ST[k]} +2`, true]); } } return out; }
function promoTalkN(p){ const r = p.rk, hi = r >= 9, ps = persOf(p);
  const L = hi ? { uiri:'이 몸, 이 자리의 무게를 압니다. 주공의 대의를 끝까지 받들겠습니다.', sinjung:'과분한 자리입니다. 한 치의 허술함도 없게 하겠습니다.', yongjang:'하하! 이제 더 큰 군사를 몰 수 있겠군요! 맡겨 주십시오!', gyohwal:'이 자리에 맞는 공을 곧 보여 드리지요.', onhwa:'부족한 몸을 믿어 주셨으니, 사람들을 아끼며 다스리겠습니다.', yasim:'주공의 눈이 틀리지 않았음을 증명하겠습니다.' }
    : { uiri:'황공하옵니다! 이 은혜, 목숨으로 갚겠습니다.', sinjung:'감사합니다. 맡은 일부터 차근차근 하겠습니다.', yongjang:'오오! 다음 싸움에서 선봉은 제 몫입니다!', gyohwal:'헤헤, 주공께서 알아주시니 힘이 납니다.', onhwa:'과분합니다… 더 열심히 하겠습니다.', yasim:'이 정도로 만족하진 않겠습니다. 더 올라가겠습니다.' };
  talkQ({ title:`${NRANKS[r]} 임명 · ${p.n}`, bg:'bg_palace', lines:[['me', `${p.n}, 그대를 ${NRANKS[r]}(으)로 삼는다.`], [p.id, L[ps] || L.uiri]] }); }
// 계급은 모두 백인장에서 시작한다. 예전 저장에서 능력치로 자동 매겨진 계급(승진 기록 없음)은 한 번 백인장으로 되돌린다
const rkOf = p => { if (!p.rkM){ p.rkM = 1; if (p.rkAt == null) p.rk = 0; } return p.rk ?? (p.rk = 0); };
function officeOf(pid){ const C = G.court; if (!C) return null; if (C.gun===pid) return OFFICES.gun[0]; if (C.gunS.includes(pid)) return OFFICES.gunS[0]; if (C.sang===pid) return OFFICES.sang[0]; if (C.sangS.includes(pid)) return OFFICES.sangS[0]; if (C.elite.includes(pid)) return C.eName; return null; }
const courtP = id => { const p = id && person(id); return p && p.alive && active(p) && p.fac===G.pfac ? p : null; };
function courtClean(){ if (!G.court || G.role!=='ruler') return; const C = G.court; ['gun','sang'].forEach(k => { if (!courtP(C[k])) C[k] = null; }); ['gunS','sangS'].forEach(k => { C[k] = C[k].map(id => courtP(id) ? id : null); }); C.elite = C.elite.filter(courtP);
  const fs = new Set(frontsOf(G.pfac).map(F => F.id)); for (const [pid, fid] of Object.entries(C.fr)) if (!C.gunS.includes(pid) || !fs.has(fid)) delete C.fr[pid]; }
function courtSet(slot, i, pid){
  const C = court(); if (G.role!=='ruler') return;
  for (const k of ['gun','sang']) if (C[k]===pid) C[k] = null;
  for (const k of ['gunS','sangS']) C[k] = C[k].map(x => x===pid ? null : x);
  if (slot!=='elite') C.elite = C.elite.filter(x => x!==pid);
  if (slot==='gun' || slot==='sang') C[slot] = pid; else if (slot==='gunS' || slot==='sangS') C[slot][i] = pid;
  else if (slot==='elite'){ if (!C.elite.includes(pid) && C.elite.length < 5) C.elite.push(pid); }
  const p = person(pid); if (p){ p.loy = clamp((p.loy??70) + 8); addBond(pid, 3); }
}
/* 전선을 지휘하는 사람: 그 전선을 맡은 군사중랑장 → 대군사(맡김 켰을 때) */
function frStrat(F){
  if (G.role!=='ruler' || !G.court) return null; const C = G.court;
  for (const [pid, fid] of Object.entries(C.fr)) if (fid===F.id && courtP(pid) && C.gunS.includes(pid)) return person(pid);
  return G.frAuto && courtP(C.gun) ? person(C.gun) : null;
}
/* 군사 자리가 빈 전선에는 대군사·군사중랑장의 지략이 70%로 보탠다 */
function frAdv(F, S){ const a = frRoleP(F, S, 'adv'); if (a) return a; const st = frStrat(F) || (G.court && courtP(G.court.gun) ? person(G.court.gun) : null); return st ? { id:st.id, n:st.n, i:Math.round(st.i*.7), virt:1 } : null; }
/* 지략이 높을수록 적의 낌새·병력비·군량을 정확히 따져 명령한다 */
function frSmart(F, S, st, PB, weak){
  const q = clamp((SV(st.i) - 40)/55, 0, 1), e = frEval(F), r = e.ratio, knows = S.fKnown || Math.random() < q*.7, fi = knows ? S.fNext : null;
  let push;
  // 약한 세력(성 둘 이하, 또는 다른 전선이 무너지는 중)은 지키며 버틴다: 공세는 병사를 두 배로 잃고 수비의 이점을 버린다
  if (S.sup < 1) push = false;
  else if (fi==='mass') push = false;
  else if (fi==='hold') push = r > (weak ? .5 : .4);
  else if (r > (weak ? .62 : .6)) push = true;
  else if (r < (weak ? .52 : .4)) push = false;
  else push = Math.random() < (weak ? .15 + q*.25 : .3 + q*.4);
  if (S.p <= -60 && r < .5) push = false;
  S.st = push ? 'push' : 'hold'; if (push) S.bonus = Math.round(rnd(2, 8) + q*5);
  // 계책: 아는 적의 낌새에 맞는 것만, 성공률이 60% 넘을 때
  const capP = G.court && G.court.gun===st.id ? 2 : 1; PB = PB || {};
  if (!S.plan && (PB[st.id]||0) < capP){ const c = frCtx(F, S), best = Object.keys(FR_PLANS).filter(k => FR_PLANS[k].can(c) && !((k==='ambush' || k==='lure') && fi!=='push' && fi!=='mass') && !(k==='night' && fi!=='hold') && !(k==='lure' && push)).map(k => [k, frPlanCh(c, k)]).sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] >= .65 - q*.05){ S.plan = best[0]; PB[st.id] = (PB[st.id]||0) + 1; } }
  return `${F.sec}: ${push ? '공세' : '수비'}${knows && fi ? `(적 ${FR_INT[fi][0]})` : ''}`;
}
function courtIncMul(){ if (G.role!=='ruler' || !G.court) return 1; const C = G.court, s = courtP(C.sang); let k = 1 + (s ? clamp((SV(s.g||s.i) - 60)/200, -.05, .2) : 0); for (const id of C.sangS){ const p = courtP(id); if (p) k += SV(p.g||p.i)/100*.04; } return k; }
function courtLoyal(pid, v){ const p = person(pid); if (p) p.loy = clamp((p.loy??70) + v); }
const isElite = id => !!(G.court && G.court.elite.includes(id) && G.role==='ruler');
function frontStep(ff){
  if (ff || !G.pfac || !(G.role==='ruler' || G.role==='officer')) return;
  const aiRun = G.role!=='ruler' || !!G.frAuto; // 군주가 '군사에게 맡김'을 켜면 장수 배치와 명령을 군사가 알아서 한다
  const FS = frontsOf(G.pfac), live = new Set(FS.map(F => F.id));
  for (const k of Object.keys(G.fronts||{})) if (!live.has(k)) delete G.fronts[k];
  const rep = [];
  G.thKey = (G.thKey||0) + 1;
  // 양동과 협공: 같은 적을 상대로 한 전선끼리 서로 돕는다
  const nPush = {}, lure = {};
  for (const F of FS){ const S = frState(F.id); S.pp = S.p; if (S.fNext==null){ S.fNext = Math.random() < .4 ? 'push' : 'hold'; S.fKnown = false; }
    if (S.st==='push') nPush[F.ef] = (nPush[F.ef]||0) + 1;
    if (S.st==='feint'){ const e = frEval(F), adv = frAdv(F, S), ok = Math.random() < clamp(.55 + ((adv ? adv.i : 45) - (e.en.best ? e.en.best.i : 50))/90, .2, .92); S.feintOk = ok; if (ok) lure[F.ef] = F.id; rep.push(`${F.sec} 양동 ${ok ? '성공' : '간파당함'}`); } }
  const stratLog = [], subLog = [], nFr = {}, nFrE = {}, planB = {};
  for (const F of FS){ for (const id of F.my) nFr[id] = (nFr[id]||0) + 1; for (const id of F.foe) nFrE[id] = (nFrE[id]||0) + 1; }
  for (const F of FS){
    const stp = G.role==='ruler' ? frStrat(F) : null;
    if (aiRun || stp){ // 장수로 있을 때는 주공이, 군주일 때는 맡긴 군사가 전선을 지휘한다
      const pool = npcs().filter(p => p.fac===G.pfac && active(p) && !p.army && F.my.includes(p.city));
      for (const [k, f] of [['van', p => p.m*1.2 + p.l*.8], ['adv', p => p.i], ['rear', p => p.g||p.i]]) if (!frRoleP(F, S0(F), k)){ const c = pool.filter(p => !Object.values(S0(F).r).includes(p.id)).sort((a, b) => f(b) - f(a))[0]; if (c) frSetRole(F.id, k, c.id); }
      if (stp && !frRoleP(F, S0(F), 'van')){ const used = new Set(Object.values(G.fronts||{}).flatMap(o => Object.values(o.r||{}))), C = G.court || {};
        const mv = npcs().filter(p => p.fac===G.pfac && active(p) && !p.army && !used.has(p.id) && p.id!==C.gun && p.id!==C.sang && !(C.gunS||[]).includes(p.id) && !(C.sangS||[]).includes(p.id) && city(p.city).gov!==p.id && !frontsOf(G.pfac).some(o => o.my.includes(p.city))).sort((a, b) => (b.m*1.2 + b.l*.8) - (a.m*1.2 + a.l*.8))[0];
        if (mv){ mv.city = F.my[0]; frSetRole(F.id, 'van', mv.id); } }
      if (stp){ // 군사가 빈 부장 자리(넷)를 채운다: 먼저 전선 성에 노는 장수, 모자라면 후방에서 불러온다
        const S = S0(F); S.deps = frDeps(F, S).map(p => p.id); let need = 4 - S.deps.length;
        if (need > 0){ const busy = new Set(Object.values(G.fronts||{}).flatMap(o => Object.values(o.r||{}).concat(o.deps||[]))), frontC = new Set(FS.flatMap(o => o.my));
          const ok = p => p.fac===G.pfac && active(p) && !p.army && !busy.has(p.id) && (!courtRole(p.id) || isElite(p.id)) /* 친위는 무관이라 부장으로 나간다 */ && city(p.city).gov!==p.id, sc = p => p.m + p.l;
          const here = npcs().filter(p => ok(p) && F.my.includes(p.city)).sort((a, b) => sc(b) - sc(a)), rear = npcs().filter(p => ok(p) && !frontC.has(p.city)).sort((a, b) => sc(b) - sc(a));
          for (const p of here.concat(rear)){ if (need <= 0) break; if (!F.my.includes(p.city)){ if (S.deps.length >= 2) break; /* 후방에서는 전선마다 둘까지만 */ p.city = F.my[0]; subLog.push(`${p.n}→${F.sec}`); } S.deps.push(p.id); busy.add(p.id); need--; } } }
      if (!frCorps(F, S0(F))){ const usedC = new Set(Object.values(G.fronts).map(o => o.corps).filter(Boolean)), ck = Elite.ready(F).filter(x => !usedC.has(x) && !(Elite.own() && Elite.st().u[x].to.length)).sort((a, b) => CORPS[b].p[frIdx(F)] - CORPS[a].p[frIdx(F)])[0]; if (ck) S0(F).corps = ck; }
      const S1 = S0(F); if (stp){ frSmart(F, S1, stp, planB, frWeak(F, FS)); const L = stratLog.find(x => x.n===stp.n) || (stratLog.push({ n:stp.n, p:0, h:0 }), stratLog[stratLog.length-1]); L[S1.st==='push' ? 'p' : 'h']++; }
      else if (!S1.sug){ const r0 = frEval(F).ratio, wk = frWeak(F, FS); S1.st = (r0 > (wk ? .6 : .55) || (!wk && r0 > .45 && Math.random() < .2)) && S1.sup >= 1 ? 'push' : 'hold'; if (S1.st==='push') S1.bonus = Math.round(rnd(0, 10)); } S1.sug = false;
    }
    const { S, me_, en, ratio } = frEval(F), adv = frAdv(F, S), rear = frRoleP(F, S, 'rear'), ph0 = frPhase(S.p)[0];
    const cp = frCorps(F, S), ce = frFoeCorps(F), advI = adv ? adv.i : 40, foeI = en.best ? en.best.i : 50;
    const terr = frTerr(F), lured = lure[F.ef] && lure[F.ef]!==F.id, bait = lure[F.ef]===F.id;
    let fi = S.fNext; if (lured && fi!=='hold') fi = fi==='mass' ? 'push' : 'hold'; if (bait && fi==='hold') fi = 'push';
    const foePush = fi!=='hold'; S.fDid = fi;
    const cons = S.st==='push' ? Math.max(.3, (rear ? clamp(1.3 - (rear.g||rear.i)/110, .4, 1) : 1) + (cp && cp.sup || 0)) : 0, starve = S.st==='push' && S.sup < cons;
    if (S.st==='push') S.sup = Math.max(0, S.sup - cons); else S.sup = Math.min(6, S.sup + .5);
    const mk = (S.st==='push' ? (starve ? 1 : 1.25)*corpsPush(cp, terr, foeI)*drillK(((G.corpsLv||{})[S.corps])||0) : .8), fk = ({ hold:.8, push:1.15, mass:1.45 })[fi]*(foePush ? corpsPush(ce, terr, advI) : 1)*(adv ? 1 - clamp((adv.i - 50)/250, 0, .2) : 1);
    const pincer = S.st==='push' && nPush[F.ef] >= 2 ? 5 : 0, lureB = S.st==='push' && lured ? 7 : 0;
    let d = ((ratio*mk) - ((1 - ratio)*fk))*34 + (S.st==='push' ? S.bonus*(starve ? .5 : 1) + pincer + lureB : 0) + rnd(-6, 6);
    const dLv = cp ? (((G.corpsLv||{})[S.corps])||0) : 0;
    if (S.st!=='push' && d < 0) d *= (terr==='mountain' ? .4 : .6)*corpsHold(cp, terr, foeI)*(1 - .12*(S.fort||0))*(dLv >= 5 ? .9 : 1);
    { const vv = frRoleP(F, S, 'van'); if (S.st==='push' && vv && isElite(vv.id)) d += 4; }
    if (d > 0 && !foePush) d *= corpsHold(ce, terr, advI);
    d *= FR_TERR[terr][2];
    const sea = frSeason(); if (S.st==='push' && sea.k==='winter') S.sup = Math.max(0, S.sup - .3);
    let pr = null; if (S.plan){ pr = frPlanResolve(F, S, { F, S, terr, sea, ce, known:null, advI, foeI }, fi); S.plan = null; }
    if (pr){ d += pr.d; rep.push(`${F.sec} ${pr.msg}`); S.planLast = pr.msg; if (pr.ok) Snd.sfx('special'); } else S.planLast = null;
    // 적 군사가 뛰어나면 우리 공세가 매복에 걸리기도 한다. 군사 자리를 비워 두면 위험하다
    if (S.st==='push' && fi==='hold' && foeI >= 80 && Math.random() < clamp((foeI - advI)/100, 0, .3)){ d -= 12; pr = pr || { le:0, lm:0 }; pr.lm = (pr.lm||0) + .03; rep.push(`${F.sec} 적의 매복에 걸렸다`); S.planLast = (S.planLast ? S.planLast + ' · ' : '') + '적의 매복에 걸렸다'; }
    if (S.rift > 0) S.rift--;
    if (S.mole > 0){ S.fKnown = true; if (--S.mole===0){ d += 20; rep.push(`${F.sec} 내응! 거짓 귀순한 장수가 안에서 성문을 열었다`); S.planLast = (S.planLast ? S.planLast + ' · ' : '') + '내응 성공'; } }
    // 기세: 공세가 달마다 이어져 먹히면 병사들이 신이 난다 (+2씩, 최대 +6). 멈추거나 밀리면 사라진다
    if (S.st==='push'){ d += (S.mom||0)*2; S.mom = d > 0 ? Math.min(3, (S.mom||0) + 1) : 0; } else S.mom = 0;
    S.starve = starve; S.pincer = pincer > 0; S.lureB = lureB > 0;
    S.p = clamp(Math.round(S.p + d), -100, 100);
    // 소모: 미는 쪽이 더 잃는다. 집결한 적을 버텨 내면 적이 크게 다친다
    const lossMy = ((S.st==='push' ? .03 : .015) + (foePush ? .01 : 0))*(terr==='river' && S.st!=='push' ? .6 : 1), lossEn = (foePush ? .03 : .015) + (S.st==='push' ? .015 : 0) + (fi==='mass' && S.st!=='push' ? .03 : 0) + (cp && cp.bleed || 0) + (pr && pr.le || 0), lossMyX = (pr && pr.lm || 0);
    // 한 성이 여러 전선에 걸쳐 있으면 소모를 전선 수로 나눈다(전에는 전선마다 따로 깎여 성 하나짜리 세력이 녹아내렸다)
    for (const id of F.my) city(id).troops = Math.round(city(id).troops*(1 - (lossMy*(dLv >= 8 ? .85 : 1) + lossMyX)/(nFr[id]||1)));
    for (const id of F.foe) city(id).troops = Math.round(city(id).troops*(1 - lossEn/(nFrE[id]||1)));
    if (cp && Elite.own()) Elite.wear(S.corps, lossMy + lossMyX);
    S.last = Math.round(d); S.foePush = foePush; S.bonus = 0;
    const ph1 = frPhase(S.p)[0]; if (Math.abs(S.last) >= 8 || ph1!==ph0) rep.push(`${F.name.replace(' 전선', '')} ${S.last >= 0 ? '+' : ''}${S.last}${ph1!==ph0 ? `(${ph1})` : ''}${starve ? ' 군량 부족' : ''}`);
    if (S.p >= 100){ if (G.role==='ruler' && !G.frBreakOffer && !SIM){ G.frBreakOffer = { front:F.id }; S.p = 100; } else frBreak(F, S, true); }
    else if (S.p <= -100) frBreak(F, S, false);
    S.st = S.auto && S.st!=='feint' ? S.st : 'hold';
  }
  frPlanFoe(frontsOf(G.pfac));
  if (rep.length) news(`전선 보고: ${rep.join(', ')}`, false, true);
  if (subLog.length) news(`군사가 노는 장수를 전선 부장으로 보냈다: ${subLog.join(', ')}`, false, true);
  if (stratLog.length) news(`군사의 지휘: ${stratLog.map(L => `${L.n} 공세 ${L.p} · 수비 ${L.h}`).join(' / ')}`, false, true);
  // 적장의 도전: 대치 중인 전선에서 가끔 적 선봉이 진 앞으로 나온다
  if (!G.frDuelOffer && !SIM && Math.random() < .22){
    const cand = FS.filter(F => Math.abs(frState(F.id).p) < 70).map(F => [F, frEval(F)]).filter(([F, e]) => e.en.best && e.en.best.m >= 60 && active(e.en.best));
    if (cand.length){ const [F, e] = pick(cand); G.frDuelOffer = { front:F.id, foe:e.en.best.id, at:F.foe[0], name:F.name }; }
  }
}
const S0 = F => frState(F.id);
// 세력이 약한가: 성 둘 이하, 다른 전선이 크게 밀리는 중(양면 전쟁은 피한다), 또는 맞붙은 가장 큰 적보다 병력이 적다
const frWeak = (F, FS) => citiesOf(G.pfac).length <= 2 || FS.some(o => o!==F && frState(o.id).p <= -40)
  || totalTroops(G.pfac) < Math.max(0, ...[...new Set(FS.map(o => o.ef))].map(f => totalTroops(f)))*.9; // 맞붙은 적 중 가장 큰 세력보다 병력이 적어도 약하다
function courtRole(id){ const C = G.court; if (!C || G.role!=='ruler') return ''; if (C.gun===id) return '대군사'; if ((C.gunS||[]).includes(id)) return '군사중랑장'; if (C.sang===id) return '승상'; if ((C.sangS||[]).includes(id)) return '상서'; if ((C.elite||[]).includes(id)) return '친위'; return ''; }
const frVan = F => frRoleP(F, frState(F.id), 'van') || npcs().filter(p => p.fac===G.pfac && active(p) && !p.army && F.my.includes(p.city)).sort((a, b) => b.m - a.m)[0] || null;
// 전선이 무너지면 결전이 벌어진다
/* 전선 돌파·붕괴 대사: 공격하는 장수와 막는 장수의 성격 · 지형 · 계절 · 병력 차이에 따라 달라진다 ({t}=목표 성, {e}=상대 장수/세력) */
const BRK_ATK = {
  uiri:['{t}의 백성은 해치지 마라. 성문만 열면 된다!', '의로운 군대다. 깃발을 높이 들고 {t}(으)로 간다!', '{e}, 그대와는 오늘 끝을 보아야겠다.', '먼저 간 형제들의 몫까지 싸운다. 앞으로!'],
  sinjung:['서두르지 마라. 보급로를 지키며 {t}을(를) 조여 간다.', '적이 흩어졌다고 방심 마라. 대열을 갖춰 전진!', '{t}의 성벽 높이부터 재라. 무턱대고 붙지 않는다.', '척후를 앞세워라. 매복이 없는지 살피고 간다.'],
  yongjang:['하하! 길이 열렸다! 나를 따르는 자는 공을 세운다!', '{e} 따위가 내 창을 막을 수 있겠느냐!', '쉬지 마라! 숨 돌릴 틈을 주면 놈들이 다시 뭉친다!', '내가 맨 먼저 {t} 성벽에 오른다!'],
  gyohwal:['도망치는 놈들 사이에 우리 군사를 섞어 성문까지 들여보내라.', '{t} 안에 소문을 퍼뜨려라. 성주가 이미 달아났다고.', '정면은 소란만 피워라. 진짜 길은 따로 있다.', '{e}이(가) 허둥대는 지금이 값이 가장 싸다.'],
  onhwa:['항복하는 자는 받아 주어라. 피는 적게 흘릴수록 좋다.', '{t} 사람들에게 우리 군은 약탈하지 않는다고 알려라.', '다친 병사부터 뒤로 물려라. 성은 그다음이다.', '이 싸움으로 난세가 하루라도 빨리 끝나기를.'],
  yasim:['{t}을(를) 얻으면 천하가 한 걸음 가까워진다.', '공은 먼저 오른 자의 것이다. 누가 내 앞을 가겠느냐!', '{e}의 목을 가져오는 자에게 큰 상을 내린다!', '이 기회를 놓치면 다시는 오지 않는다. 몰아쳐라!'] };
const BRK_DEF = {
  uiri:['성 위의 깃발이 내려가는 날은 내가 죽는 날이다.', '{e}! 의리를 아는 자라면 정정당당히 오너라!', '{t}은(는) 내 목숨으로 지킨다. 한 발도 물러서지 마라!', '주공께 받은 성이다. 성과 함께 죽을 각오로!'],
  sinjung:['성벽이 약한 곳에 모래주머니를 쌓아라. 밤에도 교대로 지킨다.', '적이 지치기를 기다린다. 먼저 나서는 쪽이 진다.', '성문을 굳게 닫고 화살과 돌을 아껴라. 원군이 올 때까지 버틴다.', '우물과 군량부터 살펴라. 길게 버티는 쪽이 이긴다.'],
  yongjang:['성벽에만 숨어 있으면 사기가 꺾인다. 기병 오백을 내게 다오!', '오라! 이 성벽이 네놈들의 무덤이 될 것이다!', '기다릴 것 없다! 성문을 열고 나가 단번에 쳐부순다!', '{e}, 성 아래서 나와 겨루자!'],
  gyohwal:['거짓 항복 사신을 보내 시간을 번다. 그사이 원군을 부른다.', '성 안 우물에 독을 풀었다고 소문을 내라. {e}의 군사가 물을 겁낼 것이다.', '성벽 위 허수아비를 늘려 세워라. 군사가 많아 보이게.', '밤에 몰래 나가 놈들 군량에 불을 지른다.'],
  onhwa:['부상병은 성 안 절로 옮겨라. 살아야 다시 싸운다.', '이 성 사람들이 우리를 믿고 있다. 저버릴 수 없다.', '백성들은 안쪽으로 피하게 하라. 싸움은 우리가 맡는다.', '겁먹지 마라. 서로 등을 맡기면 버틸 수 있다.'],
  yasim:['버티기만 하면 된다. 주공께서 내 공을 잊지 못하시게!', '이 고비를 넘기면 다음 성주 자리는 내 것이다.', '이 성을 지켜 내면 내 이름이 천하에 울린다.', '{e}이(가) 여기서 꺾이면 그 공은 모두 내 것이다.'] };
const BRK_SCENE = { plain:['먼지 구름이 들판을 덮고 말발굽 소리가 땅을 울린다.', '넓은 들판 위로 흩어진 적의 깃발이 짓밟힌다.'], mountain:['좁은 산길을 따라 군사들이 개미처럼 기어오른다.', '골짜기마다 함성이 메아리친다.'], river:['강가의 배들이 불타고, 물살 위로 부서진 노가 떠내려간다.', '나루를 빼앗긴 군사들이 물가에서 우왕좌왕한다.'], pass:['관문 위 봉화가 연달아 타오른다.', '험한 관도 위로 깃발이 밀려든다.'] };
const BRK_SEA = { spring:'봄바람에', summer:'장맛비 속에', autumn:'가을 서리 위로', winter:'눈보라를 뚫고' };
function brkFill(x, t, e){ return JF(x.replace(/\{t\}/g, t).replace(/\{e\}/g, e)); }
function brkTalk(F, tgt, atk, def, oursAtk){
  const terr = TERRAIN[tgt.id]==='pass' ? 'pass' : frTerr(F), sea = frSeason().k, ef = facName(F.ef), my = facName(G.pfac);
  const scene = `${BRK_SEA[sea] || ''} ${pick(BRK_SCENE[terr] || BRK_SCENE.plain)}`.trim();
  const lines = [[null, oursAtk ? `${F.name}이 무너졌다. ${scene} ${tgt.n}의 성문이 눈앞에 보인다.` : `${F.name}이 뚫렸다. ${scene} ${ef}의 깃발이 ${tgt.n} 성벽 아래를 뒤덮는다.`]];
  const aN = oursAtk ? (def ? def.n : ef) : (def ? def.n : my), dN = oursAtk ? (atk ? atk.n : my) : (atk ? atk.n : ef);
  lines.push([atk ? atk.id : (oursAtk ? 'me' : null), brkFill(pick(BRK_ATK[persOf(atk)] || BRK_ATK.uiri), tgt.n, aN)]);
  if (def && active(def)) lines.push([def.id, brkFill(pick(BRK_DEF[persOf(def)] || BRK_DEF.uiri), tgt.n, dN)]);
  return lines;
}
function frBreak(F, S, ours){
  if (ours && G.role==='ruler'){ const ids = [...new Set([...(S.gens||[]), ...Object.values(S.r||{})].filter(Boolean))]; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) nrelAdd(ids[i], ids[j], 6); }
  { const tg0 = F.foe.map(city).sort((a, b) => a.troops - b.troops)[0]; if (ours){ const eg = tg0 && bestGen(tg0.id, tg0.owner); if (eg) hurtGen(eg.id, rnd(8, 20), `${F.name}`); } else for (const id of [...new Set([...(S.gens||[]), ...Object.values(S.r||{})].filter(Boolean))]) hurtGen(id, rnd(6, 18), `${F.name}`); }
  if (ours){ const ids = [...new Set([...(S.gens||[]), ...Object.values(S.r||{})].filter(Boolean))]; xpMany(ids, 'm', 6); xpMany(ids, 'l', 6); if ((S.r||{}).adv) xpGain(S.r.adv, 'i', 8); }
  if (G.frBreakOffer && G.frBreakOffer.front===F.id) G.frBreakOffer = null;
  if (ours){
    const tgt = F.foe.map(city).sort((a, b) => a.troops - b.troops)[0], src = F.my.map(city).filter(c => c.adj.includes(tgt.id)).sort((a, b) => b.troops - a.troops)[0];
    if (!tgt || !src) return;
    // 본성 수비병을 남긴다: 이웃 적 성 중 가장 큰 병력의 절반(최소 1,500). 남길 수 없으면 공성 대신 보급로를 끊는다
    const keep = Math.max(1500, Math.round(Math.max(0, ...src.adj.map(city).filter(c => c.owner && c.owner!==G.pfac).map(c => c.troops))*.5)), n = Math.min(Math.round(src.troops*.6), src.troops - keep);
    if (n < 800){ for (const id of F.foe){ const c = city(id); c.troops = Math.round(c.troops*.8); c.grain = Math.max(0, grainOf(c) - 2); } S.p = 72; news(`${F.name}이 무너졌지만 ${src.n}을 비울 수 없어, 성을 치는 대신 적의 보급로를 끊었다.`, true, true); return; }
    src.troops -= n;
    const gens = S.gens.filter(id => { const p = person(id); return p && active(p) && p.fac===G.pfac && !p.army; }).slice(0, 3).concat(frDeps(F, S).map(p => p.id)).slice(0, LEAD_MAX);
    if (!gens.length){ const g = bestGen(src.id, G.pfac); if (g && g.id!==G.pid) gens.push(g.id); }
    const pl = gens.includes(G.pid);
    const a = createArmy({ fac:G.pfac, gens, troops:n, from:src.id, to:tgt.id, kind:'attack', food:4, train:G.train, player:pl });
    a.state = 'siege'; a.eta = 0; a.bonus = { surprise:15, intel:.1 }; a.frontBreak = 1;
    G.queue.push({ kind:'siege', to:tgt.id, fac:G.pfac, front:1 });
    news(`${F.name}이 무너졌다! 아군이 ${J(tgt.n,'을')} 향해 결전에 나선다.`, true, true);
    { const v = person(gens[0]); talkQ({ title:`${F.sec} 전선 돌파 · ${tgt.n}`, bg:'bg_siege', lines:brkTalk(F, tgt, v, bestGen(tgt.id, tgt.owner), true) }); }
    S.p = 35;
    for (const o of frontsOf(G.pfac)) if (o.ef===F.ef && o.id!==F.id){ const So = frState(o.id); So.p = clamp(So.p + 12, -100, 100); }
  } else {
    const tgt = F.my.map(city).sort((a, b) => a.troops - b.troops)[0], src = F.foe.map(city).filter(c => c.adj.includes(tgt.id)).sort((a, b) => b.troops - a.troops)[0];
    if (!tgt || !src) return;
    const n = Math.round(src.troops*.6); if (n < 800) return;
    src.troops -= n;
    const g = bestGen(src.id, F.ef);
    const a = createArmy({ fac:F.ef, gens: g ? [g.id] : [], troops:n, from:src.id, to:tgt.id, kind:'attack', food:4 });
    a.state = 'siege'; a.eta = 0; a.frontBreak = 1;
    news(`${F.name}이 밀렸다! ${facName(F.ef)}의 대군이 ${J(tgt.n,'을')} 에워쌌다.`, true, true);
    talkQ({ title:`${F.sec} 전선 붕괴 · ${tgt.n}`, bg:'bg_wallnight', lines:brkTalk(F, tgt, g, (tgt.gov && person(tgt.gov)) || bestGen(tgt.id, G.pfac), false) });
    S.p = -35; S.fort = Math.max(0, (S.fort||0) - 1);
  }
}
// 밀어붙이기: 원정길을 거쳐 이번 달 전선에 더할 힘을 얻는다
function frPush(id){
  const F = frontsOf(G.pfac).find(f => f.id===id); if (!F || G.role!=='ruler') return;
  const S = frState(id); if (S.st==='push') return;
  if (!spend(0)) return toast('이번 달 행동력이 없다.', [], true);
  S.st = 'push';
  const from = F.my.map(city).sort((a, b) => b.troops - a.troops)[0], to = F.foe.map(city).sort((a, b) => a.troops - b.troops)[0];
  G.trek = { front:id, ids:[], to:to.id, from:from.id, road:null, nodes:[], i:0, log:[], riv: TERRAIN[to.id]==='river' || TERRAIN[from.id]==='river' || frTerr(F)==='river', acc:{} };
}
// 양동: 치는 척해서 적의 눈을 끈다. 통하면 같은 적의 다른 전선에서 적 공세가 한 단계 약해지고 우리 공세에 +7
function frFeint(id){
  const F = frontsOf(G.pfac).find(f => f.id===id); if (!F || G.role!=='ruler') return;
  if (frontsOf(G.pfac).filter(f => f.ef===F.ef).length < 2) return toast('같은 적과 맞닿은 다른 전선이 있어야 양동을 쓸 수 있다.', [], true);
  const S = frState(id); if (S.st==='feint') return;
  if (!spend(0)) return toast('이번 달 행동력이 없다.', [], true);
  S.st = 'feint'; S.bonus = 0; Snd.sfx('drum');
}
function frHold(id){ const S = frState(id); S.st = 'hold'; S.bonus = 0; }
function frBonusFromTrek(T){
  const A = T.acc, F = frontsOf(G.pfac).find(f => f.id===T.front); if (!F) return;
  const S = frState(T.front);
  let b = (A.surprise||0)*.6 + (A.intel||0)*60 + (A.morale||0)*.5 - (A.eta||0)*8 + (A.recruit||0)/150 + (A.food||0)*2;
  if (A.troops){ for (const id of F.my) city(id).troops = Math.max(500, Math.round(city(id).troops*(1 + A.troops))); b += A.troops*80; }
  if (A.recruit){ const c = F.my.map(city).sort((a, b) => b.troops - a.troops)[0]; if (c) c.troops += A.recruit; }
  const tr = frTerr(F);
  S.bonus = Math.round(clamp(b, -12, 25)) + (({ main:0, hill:4, water:3 })[T.road]||0) + (tr==='mountain' && T.road==='hill' ? 4 : tr==='river' && T.road==='water' ? 5 : 0);
  S.sup = clamp(S.sup + (A.food||0) + (({ main:1, hill:-1, water:0 })[T.road]||0), 0, 6);
  S.road = T.road;
}
function frGens(id, gid){
  const S = frState(id), k = S.gens.indexOf(gid);
  if (k >= 0) S.gens.splice(k, 1); else { for (const o of Object.values(G.fronts)) { const j = o.gens.indexOf(gid); if (j >= 0) o.gens.splice(j, 1); } if (S.gens.length < 3) S.gens.push(gid); }
}
function frBar(p){ const me_ = clamp(50 + p/2, 0, 100); return `<div class="frbar"><i class="m" style="width:${me_}%"></i><i class="f" style="width:${100 - me_}%"></i><b style="left:${me_}%"></b></div>`; }
function viewFronts(){
  const FS = frontsOf(G.pfac);
  if (!FS.length) return '';
  const sorted = FS.map(F => [F, frState(F.id)]).sort((a, b) => Math.abs(b[1].p) - Math.abs(a[1].p));
  return `<div class="frstrip">${sorted.map(([F, S]) => `<button class="frmini" data-front="${F.id}" style="--fc:${facColor(F.ef)}"><span class="frn"><b>${esc(facName(F.ef).replace(/군$/, ''))}${FR_DIR[F.dk] ? ' ' + FR_DIR[F.dk] : ''}</b>${S.st==='push' ? '<i class="push">공세</i>' : S.p >= 70 ? '<i class="hot">결전</i>' : S.p <= -70 ? '<i class="bad">위기</i>' : ''}</span>${frBar(S.p)}</button>`).join('')}</div>`;
}
function frSummary(){ const FS = frontsOf(G.pfac).map(F => frState(F.id)); const hot = FS.filter(S => S.p >= 70).length, bad = FS.filter(S => S.p <= -70).length, push = FS.filter(S => S.st==='push').length;
  return `<span class="seal sm">전</span>전선 ${FS.length}${push ? ` · <i class="g">공세 ${push}</i>` : ''}${hot ? ` · <i class="y">결전 ${hot}</i>` : ''}${bad ? ` · <i class="r">위기 ${bad}</i>` : ''} ›`; }
function openFrontList(){ if (G.role==='ruler'){ G.mapMode = 'front'; G.view = 'map'; render(); return; }
  const FS = frontsOf(G.pfac).map(F => [F, frState(F.id)]).sort((a, b) => Math.abs(b[1].p) - Math.abs(a[1].p));
  const bg = sheet(`<div class="cu-head"><h3>전선</h3><button class="icon" data-close aria-label="닫기">✕</button></div><p class="small muted">지도 위 붉은 점선이 전선이다. 이름표를 눌러도 열린다.</p>
    ${FS.map(([F, S]) => `<button class="frmini wide" data-fl="${F.id}" style="--fc:${facColor(F.ef)}"><span class="frn"><b>${esc(F.name)}</b>${S.st==='push' ? '<i class="push">공세</i>' : S.p >= 70 ? '<i class="hot">결전 임박</i>' : S.p <= -70 ? '<i class="bad">위기</i>' : ''}</span>${frBar(S.p)}</button>`).join('')}`);
  bg.querySelectorAll('[data-fl]').forEach(b => b.onclick = () => { bg.remove(); openFront(b.dataset.fl); });
}
function openFront(id){
  if (G.role==='ruler'){ G.mapMode = 'front'; G.thSel = id; G.thEf = id.split('|')[0]; G.view = 'map'; G.panel = false; render(); return; }
  const F = frontsOf(G.pfac).find(f => f.id===id); if (!F) return;
  const { S, me_, en, ratio } = frEval(F), ef = fac(F.ef);
  const pool = npcs().filter(p => p.fac===G.pfac && active(p) && !p.army && F.my.includes(p.city)).concat(G.city && F.my.includes(G.city) && !G.inArmy ? [me()] : []);
  const gchips = pool.map(p => `<button class="chip ${S.gens.includes(p.id) ? 'gold' : ''}" data-fg="${p.id}" style="border:0">${esc(p.n)} <small>무${SV(p.m)}·통${SV(p.l)}</small></button>`).join('');
  const lastTxt = S.last != null ? `<p class="tiny muted">지난달 ${S.last >= 0 ? '+' : ''}${S.last}${S.foePush ? ' · 적이 공세를 폈다' : ''}${S.road ? ` · ${ROADS[S.road].n}으로 밀었다` : ''}</p>` : '';
  const bg = sheet(`<div class="frhead"><h3>${esc(F.name)}</h3><span class="chip" style="background:${facColor(F.ef)}26">${esc(facName(F.ef))}</span></div>
    ${frBar(S.p)}<div class="row between tiny"><span>아군 ${S.p >= 0 ? '우세' : ''}</span><span>${S.p >= 100 ? '' : S.p >= 0 ? `결전까지 ${100 - S.p}` : `위기까지 ${100 + S.p}`}</span><span>${S.p < 0 ? '적 우세' : ''}</span></div>${lastTxt}
    <div class="intel"><span>아군 성 <b>${F.my.map(i => city(i).n).join('·')}</b></span><span>병력 <b>${fmt(me_.t)}</b></span><span>적 성 <b>${F.foe.map(i => city(i).n).join('·')}</b></span><span>적 병력 <b>${fmt(en.t)}</b></span><span>힘의 비 <b class="${ratio >= .5 ? 'good' : 'bad'}">${Math.round(ratio*100)} : ${100 - Math.round(ratio*100)}</b></span></div>
    <span class="lbl">맡은 장수 (최대 3명 · 이 전선의 성에 있는 장수)</span><div class="chips">${gchips || '<span class="small muted">이 전선의 성에 장수가 없다.</span>'}</div>
    <span class="lbl">이번 달 명령</span>
    <div class="tacs jail">
      <button class="tac ${S.st==='push' ? 'on' : ''}" data-fo="push"><b><span class="gl">공</span>밀어붙인다</b><small>원정길(큰길·산길·물길)을 골라 고비를 넘고 전선을 민다. 행동력 1. 양쪽 모두 병력을 더 잃는다.</small></button>
      <button class="tac ${S.st==='hold' ? 'on' : ''}" data-fo="hold"><b><span class="gl">수</span>버틴다</b><small>적이 밀어도 덜 밀린다. 병력 소모가 적다.</small></button>
    </div>
    <button class="mrow" id="frAuto" role="switch" aria-checked="${!!S.auto}"><span class="grow"><b>다음 달에도 이 명령 유지</b><small>매달 다시 고르지 않아도 된다</small></span><span class="tgl ${S.auto?'on':''}"><i></i></span></button>
    <p class="tiny muted">막대가 끝까지 밀리면 결전이 벌어진다: 우리가 밀면 적의 가장 약한 성을 치고, 밀리면 우리의 가장 약한 성이 에워싸인다.</p>
    <button class="btn2" data-close>닫기</button>`);
  bg.querySelectorAll('[data-fg]').forEach(b => b.onclick = () => { frGens(id, b.dataset.fg); bg.remove(); openFront(id); });
  bg.querySelectorAll('[data-fo]').forEach(b => b.onclick = () => { bg.remove(); if (b.dataset.fo==='push') frPush(id); else frHold(id); save(); render(); });
  bg.querySelector('#frAuto').onclick = e => { S.auto = !S.auto; save(); const t = e.currentTarget.querySelector('.tgl'); t.classList.toggle('on', !!S.auto); e.currentTarget.setAttribute('aria-checked', !!S.auto); };
}



/* ---------------- 계절과 전선 계책: 병력이 적어도 때·땅·꾀가 맞으면 판을 뒤집는다 ---------------- */
function frSeason(){ const m = G.month; return m >= 3 && m <= 5 ? { k:'spring', n:'봄', gl:'봄', d:'싸우기 좋은 철' } : m >= 6 && m <= 8 ? { k:'summer', n:'여름 · 장마', gl:'여', d:'강물이 분다. 수공을 쓸 수 있다' } : m >= 9 && m <= 11 ? { k:'autumn', n:'가을 · 건조', gl:'가', d:'바람이 마르다. 화공이 잘 붙는다' } : { k:'winter', n:'겨울', gl:'겨', d:'공세에 군량이 더 든다. 야습하기 좋다' }; }
const FR_PLANS = {
  fire:{ n:'화공', gl:'불', d:'마른 바람에 불을 놓는다. 평야에서, 가을·겨울에, 등갑·코끼리를 상대로 특히 잘 통한다.', can:c => c.terr!=='river' || (c.ce && c.ce.fire), bon:c => (c.sea.k==='autumn' ? .15 : c.sea.k==='winter' ? .08 : c.sea.k==='summer' ? -.2 : 0) + (c.terr==='plain' ? .05 : 0) + (c.ce && c.ce.fire ? .2 : 0) },
  ambush:{ n:'매복', gl:'매', d:'길목에 병사를 숨긴다. 적이 밀고 나올 때만 걸린다. 산악에서 가장 좋고, 대군 집결을 잡으면 판이 뒤집힌다.', can:() => true, bon:c => (c.terr==='mountain' ? .18 : c.terr==='river' ? .05 : 0) + (c.known==='hold' ? -.3 : c.known ? .1 : 0) },
  flood:{ n:'수공', gl:'물', d:'둑을 터 적진을 쓸어버린다. 강 전선에서 여름 장마철에만.', can:c => c.terr==='river' && c.sea.k==='summer', bon:() => .12 },
  lure:{ n:'거짓 퇴각', gl:'퇴', d:'일부러 물러나(-10) 적을 끌어들인 뒤 되친다. 적이 쫓아오면 크게 이기고(+30), 안 오면 땅만 내준다.', can:() => true, bon:c => (c.known==='mass' ? .2 : c.known==='push' ? .1 : c.known==='hold' ? -.3 : 0) },
  night:{ n:'야습', gl:'밤', d:'지키고 있는 적의 진영을 밤에 친다. 적이 수비 중일 때만 통한다. 겨울밤이 길다.', can:() => true, bon:c => (c.sea.k==='winter' ? .1 : 0) + (c.known==='hold' ? .12 : c.known ? -.25 : 0) },
  fake:{ n:'거짓 항복', gl:'항', d:'장수 하나가 매를 맞고 적에게 항복하는 척한다(고육계). 적이 믿으면 배를 몰고 들어가 적진 한가운데서 불을 지른다. 적 군사가 영리할수록 간파당한다.', can:c => !c.S.fakeUsed || c.S.fakeUsed < mi(), bon:c => (c.foeI >= 80 ? -.12 : 0) - .03 },
  mole:{ n:'거짓 귀순', gl:'귀', d:'우리 장수를 적에게 거짓으로 투항시켜 등용되게 한다. 들키지 않으면 석 달 동안 적의 움직임을 다 알고 적의 지휘가 흐려지며, 마지막 달에 안에서 들고일어나 성문을 연다(내응). 들키면 그 장수는 돌아오지 못할 수도 있다.', can:c => !c.S.mole, bon:() => -.08 },
  rift:{ n:'이간', gl:'이', d:'적장과 그 주군 사이에 의심을 심는다. 통하면 석 달 동안 적장의 지휘가 무뎌진다.', can:c => !c.S.rift, bon:() => -.05 }
};
function frCtx(F, S){ const e = frEval(F), adv = frRoleP(F, S, 'adv'), R = person(fac(G.pfac).ruler); return { F, S, terr: frTerr(F), sea: frSeason(), ce: frFoeCorps(F), known: S.fKnown ? S.fNext : null, advI: adv ? adv.i : Math.max(40, Math.round((R ? R.i : 50)*.7)), foeI: e.en.best ? e.en.best.i : 50 }; }
const frPlanCh = (c, k) => clamp(.45 + (c.advI - c.foeI)/70 + FR_PLANS[k].bon(c), .08, .92);
// 계책의 결과: { d 전선 변화, le 적 손실, lm 아군 손실, msg }
function frPlanResolve(F, S, c, fi){
  const k = S.plan, P = FR_PLANS[k]; if (!P || !P.can(c)) return null;
  const foePush = fi!=='hold', ok = Math.random() < frPlanCh(Object.assign({}, c, { known:null }), k) + (k==='ambush' || k==='lure' ? (foePush ? .1 : 0) : 0), o = { d:0, le:0, lm:0, msg:'' };
  if (k==='fire'){ if (ok){ o.d = 14 + (c.ce && c.ce.fire ? 12 : 0); o.le = .1 + (c.ce && c.ce.fire ? .06 : 0); o.msg = `화공 성공! 적진이 불바다가 되었다${c.ce && c.ce.fire ? ` (${c.ce.n}이 불에 무너졌다)` : ''}`; } else { o.d = -4; o.msg = '화공 실패. 바람이 돌았다'; } }
  else if (k==='ambush'){ if (!foePush) o.msg = '매복했지만 적이 나오지 않았다'; else if (ok){ o.d = fi==='mass' ? 28 : 18; o.le = fi==='mass' ? .16 : .1; o.msg = fi==='mass' ? '매복 대성공! 몰려오던 대군이 골짜기에서 무너졌다' : '매복 성공! 밀고 나오던 적을 덮쳤다'; } else { o.d = -3; o.msg = '매복이 들켰다'; } }
  else if (k==='flood'){ if (ok){ o.d = 20; o.le = .15; for (const id of F.foe){ const t = city(id); t.grain = Math.max(0, grainOf(t) - 1); } o.msg = '수공 성공! 강물이 적진을 쓸었다'; } else { o.lm = .04; o.msg = '수공 실패. 물길이 아군 쪽으로 넘쳤다'; } }
  else if (k==='lure'){ o.d = -10; if (!foePush) o.msg = '거짓으로 물러났지만 적은 쫓아오지 않았다'; else if (ok){ o.d += fi==='mass' ? 40 : 30; o.le = fi==='mass' ? .18 : .12; o.msg = '거짓 퇴각 성공! 쫓아온 적을 삼면에서 되쳤다'; } else { o.d -= 8; o.lm = .04; o.msg = '거짓 퇴각이 진짜 패주가 되었다'; } }
  else if (k==='night'){ if (foePush) { o.lm = .03; o.msg = '야습대가 밀고 나오던 적과 마주쳤다'; } else if (ok){ o.d = 14; o.le = .07; o.msg = '야습 성공! 적 진영이 혼란에 빠졌다'; } else { o.lm = .04; o.msg = '야습 실패. 적이 기다리고 있었다'; } }
  else if (k==='fake'){ S.fakeUsed = mi() + 6; if (ok){ o.d = 26; o.le = .14; o.msg = '거짓 항복 성공! 항복하러 온 배에서 불길이 치솟았다'; } else { o.d = -6; o.lm = .03; o.msg = '거짓 항복이 간파당했다. 항복하러 간 병사들이 몰살당했다'; } }
  else if (k==='mole'){ if (ok){ S.mole = 3; S.fKnown = true; o.d = 2; o.msg = '거짓 귀순 성공! 우리 장수가 적에게 등용되었다(석 달 뒤 내응)'; } else { o.lm = .01; o.msg = '거짓 귀순이 들통났다. 보낸 장수가 옥에 갇혔다 돌아왔다'; const a = frAdv(F, S); if (a && a.id!==G.pid) a.hp = Math.max(10, (a.hp??100) - 30); } }
  else if (k==='rift'){ if (ok){ S.rift = 3; o.d = 4; o.msg = '이간 성공! 적장이 주군의 의심을 사 몸을 사린다'; } else o.msg = '이간 실패. 적장은 흔들리지 않았다'; }
  o.ok = ok && o.d > 0; return o;
}
function openPlanPick(fid){
  const F = frontsOf(G.pfac).find(f => f.id===fid); if (!F) return; if (G.role!=='ruler') return toast('계책은 주공이 정한다.', [], true), render();
  const S = frState(fid), c = frCtx(F, S);
  const rows = Object.keys(FR_PLANS).map(k => { const P = FR_PLANS[k], can = P.can(c), ch = frPlanCh(c, k); return `<button class="mrow" data-pl="${k}" ${can ? '' : 'disabled'}><span class="mg" style="--c:${can ? '#7a2a22' : '#b7a789'}">${P.gl}</span><span class="grow"><b>${P.n}${S.plan===k ? ' ✓' : ''}</b><small>${P.d}</small></span><b class="pv">${can ? Math.round(ch*100) + '%' : '불가'}</b></button>`; }).join('');
  const bg = sheet(`<div class="cu-head"><h3>${esc(F.sec)} 전선 · 이번 달 계책</h3><button class="icon" data-close aria-label="닫기">✕</button></div><p class="small muted">${FR_TERR[c.terr][0]} · ${c.sea.n} · 우리 군사 지략 ${SV(c.advI)} 대 적장 지략 ${SV(c.foeI)} · 적의 낌새: ${c.known ? FR_INT[c.known][0] : '모름'}. 계책 하나에 행동력 1. 병력이 적어도 계책이 맞으면 전선이 크게 움직인다.</p><div class="mlist">${rows}</div>${S.plan ? '<button class="btn2" data-pl="" style="margin-top:8px">계책 거두기</button>' : ''}`);
  bg.querySelectorAll('[data-pl]').forEach(b => b.onclick = () => { const k = b.dataset.pl; if (k && !S.plan && !spend(0)){ toast('이번 달 행동력이 없다.', [], true); bg.remove(); render(); return; } if (!k && S.plan) G.ap++; S.plan = k || null; bg.remove(); save(); render(); });
}
/* ---------------- 속국: 약해진 세력은 싸우지 않고도 무릎 꿇릴 수 있다. 조공을 바치고, 우리가 약해지면 등을 돌린다 ---------------- */
const PROUD = ['cao','caopi','liubei','sunquan','sunce','sunjian','yuanshao','dongzhuo','lvbu','simayi','zhugeliang'];
function vasChance(ef){ const ours = totalTroops(G.pfac), theirs = Math.max(1, totalTroops(ef)), n = citiesOf(ef).length, mp = Math.max(0, ...frontsOf(G.pfac).filter(F => F.ef===ef).map(F => frState(F.id).p));
  return clamp(-.25 + (ours/theirs - 1.5)*.12 + mp/250 + (n <= 2 ? .2 : n <= 4 ? .08 : 0) + me().c/500 - (PROUD.includes(fac(ef).ruler) ? .25 : 0), 0, .85); }
function vasDemand(ef){
  if (G.role!=='ruler' || !fac(ef) || !fac(ef).alive) return; G.vasCd = G.vasCd || {}; G.vassals = G.vassals || {};
  if ((G.vasCd[ef]||0) > mi()) return toast('얼마 전에 사신을 돌려보냈다. 반년은 기다려야 한다.', [], true);
  if (!spend(0)) return toast('이번 달 행동력이 없다.', [], true);
  const R = person(fac(ef).ruler);
  if (Math.random() < vasChance(ef)){ G.vassals[ef] = { m:0 }; fac(G.pfac).ally[ef] = 12; fac(ef).ally[G.pfac] = 12;
    for (const a of armiesOf(ef)) if (city(a.to).owner===G.pfac) sendHome(a); for (const a of armiesOf(G.pfac)) if (city(a.to).owner===ef) sendHome(a);
    Snd.sfx('gong'); talkQ({ title:`${facName(ef)}의 복속`, bg:'bg_palace', lines:[[R ? R.id : null, pick(['…천하의 대세가 이미 기울었소. 귀공을 섬기며 조공을 바치겠소.', '백성을 위해 창을 내려놓겠소. 다만 내 땅은 내가 다스리게 해 주시오.'])], ['me', '현명한 판단이오. 그대의 땅은 그대로 두겠소.']] });
    news(`${facName(ef)}이(가) 우리에게 복속했다. 달마다 조공을 바친다.`, true, true); toast(`${facName(ef)}이(가) 속국이 되었다.`, [['속국', true]]); }
  else { G.vasCd[ef] = mi() + 6; for (const F of frontsOf(G.pfac)) if (F.ef===ef){ const S = frState(F.id); S.p = clamp(S.p - 5, -100, 100); } Snd.sfx('bad'); toast(`${R ? R.n : '적'}이(가) 사신을 꾸짖어 돌려보냈다. 적의 사기가 올랐다.`, [['전선 -5', false]], true); }
}
function vasAnnex(ef){
  const V = (G.vassals||{})[ef]; if (!V || G.role!=='ruler') return; if (V.m < 12) return toast('속국이 된 지 한 해는 지나야 한다.', [], true);
  if (!spend(0)) return toast('이번 달 행동력이 없다.', [], true);
  const ch = clamp(.2 + (totalTroops(G.pfac)/Math.max(1, totalTroops(ef)) - 2)*.1 + V.m/120 + me().c/400, .05, .85);
  if (Math.random() < ch){ const nm = facName(ef); annexOfficers(ef, nm); for (const c of citiesOf(ef)) transferCity(c, G.pfac, c.troops); delete G.vassals[ef]; destroyFaction(ef); news(`${nm}의 땅이 싸움 없이 우리 것이 되었다.`, true, true); toast(`${nm}을(를) 병합했다.`, [['병합', true]]); Snd.sfx('win'); }
  else { V.m = Math.max(0, V.m - 6); toast('속국의 군주가 정중히 사양했다. 때가 더 필요하다.', [], true); }
}
/* 2026-12-09 병합 때 장수마다 남을지(우리 휘하) 재야로 갈지 스스로 정한다.
   옛 군주와의 정(BONDS)·의리·야망, 우리 군주의 인망, 충절 특성으로 판단. 결과는 이야기 한 장면으로 보여 준다 */
const ANNEX_PERS = { uiri:-.1, yasim:.08 }; /* 의리파는 옛 주인 곁을, 야심가는 새 주인을 택하기 쉽다 */
function annexStay(p, oldRuler){ if (p.id===oldRuler) return .45 + me().c/400;
  const b = BONDS.find(x => (x[0]===p.id && x[1]===oldRuler) || (x[1]===p.id && x[0]===oldRuler)), tie = b ? b[2] : 0;
  return clamp(.62 + (me().c - 60)/200 - Math.max(0, tie)/220 - (hasT(p,'chungjeol') ? .3 : 0) + (ANNEX_PERS[persOf(p)] || 0) + (bond(p.id) > 0 ? bond(p.id)/300 : 0), .1, .92); }
function annexOfficers(ef, nm){
  const R = fac(ef).ruler, ps = npcs().filter(p => p.fac===ef && p.alive), stay = [], go = [];
  for (const p of ps){ if (Math.random() < annexStay(p, R)){ p.fac = G.pfac; p.loy = Math.round(rnd(52, 68)); p.dis = 0; stay.push(p); } else { p.fac = 'free'; go.push(p); } }
  if (!ps.length) return;
  const L = [[null, JF(`${nm}의 장수들이 모였다. 새 주인을 섬길지, 칼을 풀고 떠날지 저마다 정해야 한다.`)]];
  const st = stay.slice().sort((a, b) => (b.m + b.i) - (a.m + a.i))[0], gq = go.slice().sort((a, b) => (b.m + b.i) - (a.m + a.i))[0];
  if (st) L.push([st.id, '시세를 따르는 것도 백성을 위한 길이오. 이 몸을 받아 주시오.']);
  if (gq) L.push([gq.id, '두 주인을 섬길 수는 없소. 나는 들판으로 돌아가겠소.']);
  L.push([null, `남은 장수 ${stay.length}명${stay.length ? ' (' + stay.slice(0, 5).map(p => p.n).join('·') + (stay.length > 5 ? ' 외' : '') + ')' : ''} · 떠난 장수 ${go.length}명${go.length ? ' (' + go.slice(0, 5).map(p => p.n).join('·') + (go.length > 5 ? ' 외' : '') + ')' : ''}. 떠난 이들은 재야에서 다시 찾아 등용할 수 있다.`]);
  talkQ({ title:`${nm} 병합 · 장수들의 선택`, bg:'bg_palace', lines:L });
}
function vassalStep(ff){
  if (ff || !G.vassals || !G.pfac) return;
  for (const ef of Object.keys(G.vassals)){ const F = fac(ef), V = G.vassals[ef];
    if (!F || !F.alive || !citiesOf(ef).length || G.role!=='ruler'){ delete G.vassals[ef]; continue; }
    V.m++; VassalAdvice.notice(ef, V); const ours = totalTroops(G.pfac), theirs = Math.max(1, totalTroops(ef));
    if (Math.random() < (ours/theirs < 1.3 ? .1 : .008)){ delete G.vassals[ef]; delete fac(G.pfac).ally[ef]; delete F.ally[G.pfac]; news(`${facName(ef)}이(가) 우리가 약해진 틈에 조공을 끊고 등을 돌렸다!`, true, true); continue; }
    fac(G.pfac).ally[ef] = Math.max(fac(G.pfac).ally[ef]||0, 3); F.ally[G.pfac] = Math.max(F.ally[G.pfac]||0, 3);
    const t = citiesOf(ef).length*35; G.gold += t; V.sum = (V.sum||0) + t;
    if (G.month===1) news(`속국 ${facName(ef)}이(가) 새해 조공을 바쳤다. (달마다 금 ${t})`, false, true);
  }
}
