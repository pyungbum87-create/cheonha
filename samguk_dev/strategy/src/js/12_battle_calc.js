/* ---------------- 전투 계산 ---------------- */
const TAC = { charge:['돌격','m','무용'], fire:['화공','i','지략'], ambush:['기습','l','용병'], wall:['방진','l','용병'] };
const BEATS = { charge:'fire', fire:'wall', wall:'ambush', ambush:'charge' };
function mkSide(gid, troops, train, fid, isPlayer){
  const p = gid ? person(gid) : null;
  return { gid, name: p ? p.n : '수비대장', st: p ? { m:p.m, i:p.i, l:p.l } : { m:40, i:40, l:45 }, tr: p ? p.tr : '', t2: p ? (p.tr2||[]).slice() : [],
           troops:Math.round(troops), max:Math.max(1,Math.round(troops)), morale:100, train, fid, isPlayer, support:0, helpers:[], duel:false };
}
function supportFor(cid, s){
  const h4 = peopleIn(cid, G.pfac).filter(p => bond(p.id)>=60).sort((a,b)=>bond(b.id)-bond(a.id)).slice(0, LEAD_MAX - 1), h = h4.slice(0,2); /* 전투엔 일곱까지 함께, 계산 보너스는 둘까지(균형 유지) */
  s.helpers = h4.map(p=>p.n); s.support = h.length*.08 + h.filter(p=>isSworn(p.id) || p.inlaw || isInlawId(p.id)).length*.04;
}
function mkArmySide(list, fid){
  const gens = list.flatMap(a => a.gens).map(person).filter(p => p && p.alive);
  const pl = gens.find(p => p.id===G.pid);
  const cmd = pl || gens.slice().sort((a,b)=>(b.m+b.l)-(a.m+a.l))[0];
  const troops = list.reduce((s,a)=>s+a.troops,0);
  const s = mkSide(cmd ? cmd.id : null, troops, wavg(list,'train'), fid, !!pl);
  if (!cmd) s.name = '선봉대장';
  s.morale = wavg(list,'morale');
  const deps = gens.filter(p => p!==cmd);
  if (cmd) for (const k of ['m','i','l']) s.st[k] = Math.max(s.st[k], ...deps.map(d => Math.round(d[k]*.9)));
  s.support = Math.min(.25, deps.length*.05) + (pl ? deps.filter(d => bond(d.id)>=60).length*.04 : 0) + (list.length>1 ? .05 : 0);
  s.helpers = deps.map(d => d.n);
  for (const d of deps) for (const t of (d.tr2||[])) if (!s.t2.includes(t)) s.t2.push(t);
  s.joint = list.length; s.hs = list.reduce((k, a) => k + a.troops*Horse.army(fid, a.from), 0)/Math.max(1, troops);
  return s;
}
function aiTac(s){
  const w = { charge:s.st.m**2, fire:(s.st.i**2)*.85, ambush:(((s.st.l+s.st.i)/2)**2)*.7, wall:(s.st.l**2)*.6 };
  if (s.u && USYN[s.u]) for (const k of Object.keys(USYN[s.u])) w[k] *= 1.3;
  let t = Object.values(w).reduce((a,b)=>a+b,0)*Math.random();
  for (const k in w){ if ((t -= w[k]) <= 0) return k; }
  return 'charge';
}
function sidePow(s, t, isDef, cid, foe){
  let k = .5 + s.st.l/250 + s.st[TAC[t][1]]/200;
  k *= (.65 + s.train/220) * (.35 + s.morale/150) * (1 + s.support);
  if (s.tr==='명장') k *= 1.1;
  const TT = { charge:'yongmaeng', fire:'hwagye', ambush:'sinsok', wall:'susung' };
  if (s.t2 && s.t2.includes(TT[t])) k *= 1.12;
  if (isDef && s.t2 && s.t2.includes('susung')) k *= 1.08;
  if (s.t2 && s.t2.includes('yongmaeng')) k *= 1.04;
  if (isDef) k *= 1 + city(cid).wall/300;
  k *= terrMul(cid, t, isDef, s.fid) * unitMul(s, foe, t, cid) * (cid ? Horse.mul(s, cid) : 1);
  return s.troops*k;
}
function fight(B, tA, tD){
  const A = B.att, D = B.def, lines = [];
  let ka = tA===tD ? 1 : BEATS[tA]===tD ? 1.35 : BEATS[tD]===tA ? .72 : 1;
  let kd = tA===tD ? 1 : BEATS[tD]===tA ? 1.35 : BEATS[tA]===tD ? .72 : 1;
  lines.push(`${A.name} ${TAC[tA][0]} · ${D.name} ${TAC[tD][0]}`);
  if (ka>1) lines.push(`${A.name}의 ${J(TAC[tA][0],'이')} ${J(TAC[tD][0],'을')} 꺾었다!`);
  if (kd>1) lines.push(`${D.name}의 ${J(TAC[tD][0],'이')} ${J(TAC[tA][0],'을')} 꺾었다!`);
  let selfA = 0, selfD = 0;
  let bfA = false, bfD = false;
  const bo = B.boost; B.boost = null;
  const boA = bo && bo.side==='att' && bo.tac===tA, boD = bo && bo.side==='def' && bo.tac===tD;
  if (boA) ka *= bo.k; if (boD) kd *= bo.k;
  if (boA || boD) lines.push('기다리던 때가 왔다! 준비한 계책이 들어맞는다.');
  if (tA==='fire'){ if (!boA && Math.random()<.12){ ka *= .3; selfA = A.troops*.08; bfA = true; lines.push('바람이 바뀌어 불길이 공격군 쪽으로 번졌다!'); } else { ka *= 1 + (A.st.i-D.st.i)/120; if (isSiege(B)) city(B.to).wall = Math.max(0, city(B.to).wall - 6); } }
  if (tD==='fire'){ if (!boD && Math.random()<.12){ kd *= .3; selfD = D.troops*.08; bfD = true; lines.push('바람이 바뀌어 불길이 수비군 쪽으로 번졌다!'); } else kd *= 1 + (D.st.i-A.st.i)/120; }
  let pa = sidePow(A, tA, false, B.to, D), pd = sidePow(D, tD, true, B.to, A);
  if (isSiege(B) && !B.field && (B.wallK != null || (B.lure && B.round===1))){ const w = city(B.to).wall, wk = B.lure && B.round===1 ? 0 : B.wallK; pd = pd/(1 + w/300)*(1 + w*wk/300); }
  if (!B.tale){ const ti = TI[TERRAIN[B.to] || 'plain'] || 0, xA = Elite.of(B, A.fid), xD = Elite.of(B, D.fid), cA = xA && xA.k, cD = xD && xD.k;
    pa *= Elite.mul(xA, ti, A.fid); pd *= Elite.mul(xD, ti, D.fid);
    if (B.to && city(B.to) && hasW(city(B.to), 'gwan') && city(B.to).owner===D.fid) pd *= 1.08;
    if (B.round===1 && (cA || cD)) lines.push(`${cA ? `${A.name}군의 ${CORPS[cA].n}` : ''}${cA && cD ? '과(와) ' : ''}${cD ? `${D.name}군의 ${CORPS[cD].n}` : ''}이(가) 싸움터에 나섰다.`); }
  if (B.per){ if (B.per.def) D.morale = clamp(D.morale + B.per.def, 0, 130); if (B.per.att) A.morale = clamp(A.morale + B.per.att, 0, 130); }
  const K = isSiege(B) && !B.field ? .12 : .17; /* 성 밖 싸움(출성 요격)은 들판 싸움 비율 */
  let toD = Math.round(pa*Math.max(.2,ka)*K*rnd(.85,1.15) + selfD), toA = Math.round(pd*Math.max(.2,kd)*K*rnd(.85,1.15) + selfA);
  if (B.oil && B.round===1 && !B.field){ toA = Math.round(toA*1.35); lines.push('끓는 기름과 바위가 성벽을 오르던 적을 덮쳤다!'); }

  const bD = Math.min(D.troops, toD), bA = Math.min(A.troops, toA);
  D.troops -= bD; A.troops -= bA;
  if (B.backwater && B.ps){ const S0 = B[B.ps]; if (S0.morale < 50){ S0.troops = Math.round(S0.troops*.93); lines.push('물러날 곳이 없는 병사들이 강물에 떠밀린다.'); } }
  D.morale = clamp(D.morale - bD/D.max*110 - (ka>1?10:0) + (kd>1?4:0), 0, 130);
  A.morale = clamp(A.morale - bA/A.max*110 - (kd>1?10:0) + (ka>1?4:0), 0, 130);
  lines.push(`공격군 -${fmt(bA)} · 수비군 -${fmt(bD)}`);
  B.last = { tA, tD, mA:ka, mD:kd, lA:bA, lD:bD, bfA, bfD };
  B.log = lines; B.round++; if (B.field) Sortie.after(B);
  checkEnd(B);
}
function checkEnd(B){
  const A = B.att, D = B.def, out = s => s.troops <= s.max*.12 || s.morale <= 12;
  if (out(D) && !out(A)) return endB(B, 'att');
  if (out(A)) return endB(B, 'def');
  if (B.round > 3) return endB(B, A.troops*A.morale > D.troops*D.morale*1.6 ? 'att' : 'def');
}
const endB = (B, w) => { B.done = true; B.winner = w; };

/* ---------------- 성 밖 싸움 (2026-12-06 사장님: 전쟁이 모두 성 공격이라 들판 싸움이 없다 → 출성 요격 + 원군 요격) ----------------
   출성 요격: 공격군이 성 앞에 닿았을 때 수비군이 병력이 넉넉하거나 장수가 용맹하면 성문을 열고 나와 첫 합을 성 밖 들판에서 싸운다.
     · 기습(원정길 기습 +)으로 닿으면 수비군은 나올 틈이 없다 → 바로 공성전 (기존 기습 사기 감소는 그대로)
     · 적이 진군을 알아챘으면(기습 −) 수비군이 매복까지 깔고 나온다 (수비 쪽 기습 계책 1.3배)
     · 유인 계책이 먹히면 같은 성 밖 싸움이 된다 · 플레이어가 수비면 나갈지 직접 고른다
     · 성 밖 한 합이 끝나면 수비군은 성 안으로 물러나고 다음 합부터 공성전 */
class Sortie {
  static surprise(list){ let v = 0; for (const a of list || []) if (a.bonus && a.bonus.surprise && Math.abs(a.bonus.surprise) > Math.abs(v)) v = a.bonus.surprise; return v; }
  static decide(B, list, interactive){
    const t = city(B.to); if (!SIEGE_K.has(B.kind) || !(t.wall > 0) || B.field) return;
    const sur = Sortie.surprise(list), A = B.att, D = B.def, r = D.troops / Math.max(1, A.troops); B.sortieSur = sur;
    if (interactive && B.ps==='def'){ B.sortie = sur > 0 ? 'no' : 'ask';
      B.log.push(sur > 0 ? '적의 기습이다. 성 밖으로 나가 맞설 틈이 없다.' : sur < 0 ? '적의 진군을 미리 알았다. 성 밖 길목에 매복을 깔고 나가 맞설 수도 있다.' : '성문을 열고 나가 성 밖에서 맞설 수도 있다.'); return; }
    const want = r >= .9 || (r >= .65 && (D.st.m||0) >= 75) || (sur < 0 && r >= .55);
    if (!want) return;
    if (sur > 0){ B.log.push('기습에 놀란 수비군이 성문을 걸어 잠갔다. 성 밖 싸움은 없다.'); return; }
    Sortie.open(B, `${D.name}이(가) 성문을 열고 나와 성 밖 들판에 진을 쳤다! 첫 싸움은 성 밖에서 벌어진다.`);
  }
  static open(B, line){ B.field = 1; B.sortie = 'go';
    if (B.sortieSur < 0 && !B.boost){ B.boost = { side:'def', tac:'ambush', k:1.3 }; line += ' 진군을 미리 알고 길목에 매복까지 깔았다.'; }
    B.log.push(line); }
  static go(B){ if (!B || B.sortie!=='ask' || B.field) return; Sortie.open(B, '성문을 열고 나가 성 밖에 진을 쳤다. 이기면 적의 기세를 꺾고, 지면 성 안으로 물러난다.'); }
  static after(B, winner){ if (!B.field) return; B.field = 0; const out = x => x.troops <= x.max*.12 || x.morale <= 12; if (B.done || out(B.att) || out(B.def)) return; /* 한쪽이 무너졌으면 공성전 없이 끝 */
    const w = winner || (B.last ? (B.last.lD > B.last.lA ? 'att' : 'def') : 'att');
    if (w==='att'){ B.def.morale = clamp(B.def.morale - 5, 0, 130); B.log.push('성 밖 싸움에서 밀린 수비군이 성 안으로 쫓겨 들어가 성문을 닫았다. 이제 공성전이다.'); }
    else { B.att.morale = clamp(B.att.morale - 5, 0, 130); B.log.push('성 밖 싸움에서 공격군을 밀어낸 수비군이 기세 좋게 성 안으로 돌아갔다. 이제 공성전이다.'); } }
  static ui(B){ return SIEGE_K.has(B.kind) && B.ps==='def' && B.sortie==='ask' && !B.field && B.round===1 && !B.done
    ? `<button class="btn tbgo" id="sortieB"><b>성문을 열고 나가 맞선다</b><small>첫 합을 성 밖 들판에서 싸운다${B.sortieSur < 0 ? ' · 매복 준비됨' : ''} · 지면 성 안으로 물러난다</small></button>` : ''; }
}
/* 원군 요격: 포위당한 성으로 원군이 오면, 성에 들어가기 전에 포위군과 성 밖 들판에서 맞붙는다.
   원군이 이기면 포위군의 사기가 꺾이고(무너지면 물러남) 원군은 성에 들어간다. 지면 원군은 돌아간다 */
class Relief {
  static foes(a, t){ return G.armies.filter(x => x.state==='siege' && x.to===t.id && x.fac!==a.fac && !allied(x.fac, a.fac)); }
  static check(a, t, ff){
    if (!(t.owner===a.fac || (REINF_K.has(a.kind) && t.owner && allied(a.fac, t.owner)))) return false;
    const foes = Relief.foes(a, t); if (!foes.length) return false;
    if (!ff && !G.dead && (a.player || foes.some(x => x.player))){ a.state = 'relief'; G.queue.push({ kind:'relief', relief:1, to:t.id, army:a.id }); return true; }
    const B = Relief.build(a, t, foes, false); let n = 0; while (!B.done && n++ < 9) fight(B, aiTac(B.att), aiTac(B.def)); if (!B.done) endB(B, 'def');
    Relief.finish(B, ff); return true;
  }
  static build(a, t, foes, interactive){
    const att = mkArmySide([a], a.fac), def = mkArmySide(foes, foes[0].fac), ps = a.player ? 'att' : foes.some(x => x.player) ? 'def' : null;
    const B = { kind:'relief', relief:1, to:t.id, fid:a.fac, rid:a.id, armies:[a.id], foes:foes.map(x => x.id), att, def, round:1, ps, cmdPlayer:!!ps,
      log:[`${att.name}의 원군이 ${J(t.n,'을')} 에워싼 ${def.name}의 포위군을 성 밖에서 들이친다!`] };
    if (!(interactive && ps==='def')) setUnit(def, aiUnit(def, t.id));
    if (!(interactive && ps==='att')) setUnit(att, aiUnit(att, t.id, def.u));
    if (interactive) B.stage = 'unit';
    return B;
  }
  static finish(B, ff){
    Elite.settle(B); const t = city(B.to), a = armyById(B.rid), foes = B.foes.map(armyById).filter(Boolean), res = { lines:[], chips:[], win:false, captive:null }, won = B.winner==='att';
    const b0 = foes.reduce((s, x) => s + x.troops, 0) || 1; foes.forEach(x => { x.troops = Math.round(B.def.troops * x.troops / b0); x.morale = clamp(Math.round(B.def.morale), 0, 100); });
    if (a){ a.troops = Math.round(B.att.troops); a.morale = clamp(Math.round(B.att.morale), 0, 100); a.state = 'march'; }
    if (won){ foes.forEach(x => { x.morale = Math.max(0, x.morale - 15); if (x.morale <= 15 || x.troops < 300) sendHome(x, '원군에 무너져', ff); });
      if (a){ if (t.owner===a.fac) disband(a, t.id); else { t.troops += a.troops; disband(a, null); } }
      res.lines.push(`원군이 포위군을 무찌르고 ${t.n}에 들어갔다!`); }
    else { if (a) sendHome(a, '포위군에 가로막혀', ff); foes.forEach(x => { x.morale = Math.min(100, x.morale + 5); }); res.lines.push(`원군이 포위군에 막혀 ${t.n}에 닿지 못하고 물러났다.`); }
    if (!ff && (t.owner===G.pfac || B.fid===G.pfac || foes.some(x => x.fac===G.pfac))) news(`${t.n} 원군 요격: ${res.lines[0]}`, true, true);
    res.win = B.ps==='def' ? !won : won; B.res = res;
  }
}
function buildSiege(tid, fid, list, interactive){
  const t = city(tid);
  const att = mkArmySide(list, fid);
  const pDef = t.owner===G.pfac && G.city===tid && !G.inArmy && G.role!=='ronin' && !!G.pfac;
  const dg = pDef ? G.pid : (bestGen(tid, t.owner) || TribeCity.chief(t) || {}).id || null;
  const dTroops = t.troops + (pDef && G.role!=='ruler' ? G.troops : 0);
  const def = mkSide(dg, dTroops, pDef ? G.train : 55, t.owner, pDef);
  def.morale = t.morale ?? 100; def.hs = Horse.army(t.owner, tid);
  if (pDef){ def.name = me().n; supportFor(tid, def); }
  let ps = list.some(a => a.player) ? 'att' : pDef ? 'def' : null, remote = false;
  if (!ps && interactive && G.role==='ruler' && list.some(a => a.frontBreak)){ ps = fid===G.pfac ? 'att' : t.owner===G.pfac ? 'def' : null; remote = !!ps; }
  const B = { kind:'siege', to:tid, fid, armies:list.map(a => a.id), att, def, round:1, log:[], ps, cmdPlayer:!!ps,
    share: pDef && G.role!=='ruler' && dTroops ? G.troops/dTroops : 0, months: Math.max(...list.map(a => a.siege)), remote };
  if (remote){ B[ps].duel = true; B.log.push('전선 결전: 그대는 본영에서 전령을 통해 지휘한다.'); }
  const ls = t.owner!==G.pfac ? lastStand(t.owner) : 1; if (ls > 1){ def.support += (ls-1)*.5; def.morale = Math.min(100, def.morale + 15); }
  if (!(interactive && ps==='def')) setUnit(def, aiUnit(def, tid));
  if (!(interactive && ps==='att')) setUnit(att, aiUnit(att, tid, def.u));
  for (const a of list) if (a.bonus){ if (a.bonus.surprise){ def.morale = clamp(def.morale - a.bonus.surprise, 5, 130); B.log.push(a.bonus.surprise > 0 ? `원정길의 기습: 적이 미처 대비하지 못했다 (적 사기 -${a.bonus.surprise})` : `적이 진군을 알고 기다렸다 (적 사기 +${-a.bonus.surprise})`); } if (a.bonus.intel) B.intel = Math.max(B.intel||0, a.bonus.intel); a.bonus = null; }
  if (G.pfac && fid===G.pfac && G.plots[tid] >= mi()){ def.morale -= 30; delete G.plots[tid]; B.log.push('성 안에서 내응이 일어났다! 적의 사기가 무너진다.'); }
  if (G.pfac && t.owner===G.pfac && G.ambush[tid] >= mi()){ att.morale -= (G.ambushPow||25); delete G.ambush[tid]; B.log.push('숨겨둔 매복병이 적의 옆구리를 찔렀다!'); }
  Sortie.decide(B, list, interactive);
  if (interactive) B.stage = 'unit';
  return B;
}
function resolveSiege(B, ff){
  Elite.settle(B);
  const t = city(B.to), list = B.armies.map(armyById).filter(Boolean);
  const A = B.att, D = B.def, res = { lines:[], chips:[], win:false, captive:null };
  const before = list.reduce((s,a)=>s+a.troops,0) || 1;
  list.forEach(a => { a.troops = Math.round(A.troops * a.troops/before); a.morale = clamp(Math.round(A.morale), 0, 100); });
  const pAtt = B.ps==='att', pDef = B.ps==='def';
  const k = me() && me().tr==='기병' ? 1.3 : 1;
  if (B.winner==='att'){
    const old = t.owner, dg = D.gid;
    transferCity(t, B.fid, 0, ff);
    t.wall = Math.max(15, Math.round(t.wall*.6)); t.morale = 70; t.troops = 0;
    const npcCmd = list.flatMap(a => a.gens).map(person).find(p => p && p.alive && p.id!==G.pid);
    for (const a of list) disband(a, t.id);
    if (!t.gov && npcCmd && (B.fid!==G.pfac || G.role==='ruler')) t.gov = npcCmd.id;
    if (!ff) news(`${facName(B.fid)}이(가) ${old ? facName(old)+'의 ' : ''}${J(t.n,'을')} 함락했다.`, true, old===G.pfac || B.fid===G.pfac);
    if (dg && dg!==G.pid && active(person(dg)) && person(dg).fac===old){
      if (pAtt && Math.random()<.5) res.captive = dg;
      else if (Math.random()<.25){ const p = person(dg); if (!aliveFacs().some(f => f.ruler===p.id) && Math.random()<.5*CoreLoyal.k(p, B.fid)){ p.fac = B.fid; p.city = t.id; if (!ff) news(`${J(p.n,'이')} 포로가 되어 ${facName(B.fid)}에 항복했다.`, false, B.fid===G.pfac); } }
    }
    if (pAtt){ res.win = true; const mer = Math.round((30 + t.dev*5)*k); G.merit += mer; G.wins++; G.flags.sieges = (G.flags.sieges||0)+1; if (list.length>1) G.flags.joint = 1;
      res.chips.push([`공적 +${mer}`, true]); res.lines.push(`${J(t.n,'을')} 함락했다!${old ? ' '+facName(old)+'의 깃발이 내려갔다.' : ''}`);
      if (G.role==='officer'){ trustAdd(5); res.chips.push(['신뢰 +5', true]);
        if (PlayerRank.canGov() && !G.gov && t.owner===G.pfac && Math.random()<.6){ G.gov = t.id; t.gov = G.pid; res.lines.push(`주공께서 그대를 ${t.n} 태수로 임명하셨다.`); res.chips.push(['태수 임명', true]); } } }
    if (pDef){ res.lines.push(`${J(t.n,'을')} 잃었다.`); if (!G.dead && !B.remote){ PlayerHP.add(-10); res.chips.push(['체력 -10', false]);
      if (!SIM && !ff && Math.random() < (G.role==='ruler' ? .15 : .3)){ B.pCap = B.fid; res.lines.push('성문이 열리는 혼란 속에 그대는 사로잡히고 말았다.'); res.chips.push(['포로', false]); } } }
  } else {
    let dt = D.troops;
    if (pDef && G.role!=='ruler'){ const mine = Math.round(dt*B.share); G.troops = mine; dt -= mine; }
    t.troops = Math.max(0, Math.round(dt)); t.morale = clamp(Math.round(D.morale)+10, 0, 100);
    for (const a of list) if (a.troops < a.max*.3 || a.morale < 20) sendHome(a, '크게 꺾여', ff);
    if (pAtt){ G.merit += 4; res.chips.push(['공적 +4', true]);
      const still = list.filter(a => G.armies.includes(a) && a.state==='siege');
      res.lines.push(still.length ? `성벽을 넘지 못했다. 포위는 계속된다. (성벽 ${t.wall}, 수비 ${fmt(t.troops)})` : '공격이 꺾여 군단이 물러난다.'); }
    if (pDef){ res.win = true; const mer = Math.round(20*k); G.merit += mer; G.wins++; res.chips.push([`공적 +${mer}`, true]); res.lines.push(`${J(t.n,'을')} 지켜냈다!`);
      const cap = B.duelCap; if (cap && active(person(cap))) res.captive = cap; }
    if (!ff && !pAtt && !pDef && involves(list[0]||{ fac:B.fid, to:B.to })) news(`${t.n} 공방전: ${facName(B.fid)}의 공격이 막혔다.`, false, true);
  }
  { const ag0 = list.flatMap(a => a.gens), dg0 = [...new Set([B.def && B.def.gid, t.gov].filter(Boolean))], aw0 = B.winner==='att', where = `${t.n} 싸움`;
    for (const id of (aw0 ? dg0 : ag0)) hurtGen(id, rnd(14, 30), where); for (const id of (aw0 ? ag0 : dg0)) hurtGen(id, rnd(2, 8), where);
    if (res.captive && !active(person(res.captive))) res.captive = null; }
  { const ag = list.flatMap(a => a.gens), dg2 = [B.def && B.def.gid, t.gov].filter(Boolean), aw = B.winner==='att';
    xpMany(ag, 'm', aw ? 8 : 3); xpMany(ag, 'l', aw ? 8 : 3); xpMany(dg2, 'm', aw ? 3 : 8); xpMany(dg2, 'l', aw ? 3 : 10); if (ag[0]) xpGain(ag[0], 'l', aw ? 5 : 2); }
  if (!G.dead && G.hp<=0) G.dead = '전사';
  B.res = res;
}
/* 데이터 정리: 성이 바뀌거나 장수가 떠난 뒤 남는 낡은 값(전선 자리·태수·귀환지·공략 허가)을 지운다 */
/* 비어 있는 태수 자리는 그 성에 있는 장수 중 정무·용병이 나은 사람이 맡는다(직접 임명한 태수는 그대로) */
function govFill(){
  if (G.role!=='ruler' || !G.pfac) return;
  for (const c of citiesOf(G.pfac)) if (!c.gov){ const best = npcs().filter(p => p.fac===G.pfac && active(p) && !p.army && p.city===c.id).sort((a,b) => ((b.g||b.i)*1.5+b.l*.5)-((a.g||a.i)*1.5+a.l*.5))[0]; if (best) c.gov = best.id; }
}
/* 작은 세력 보호: 성 2개 이하인 플레이어 세력은 적이 덜 노리고(처음 1년은 더), 성 3개 이하면 최소 세입을 보장한다 */
const smallP = () => !!G.pfac && G.role==='ruler' && citiesOf(G.pfac).length <= 2;
function dataClean(){
  courtClean(); facDistinct();
  if (G.role==='ruler' && G.flags && G.flags.rStart == null) G.flags.rStart = mi();
  // 군주가 죽었거나 다른 세력에 넘어갔는데 세력의 군주로 남아 있으면 후계를 세운다 (예: 원소가 항복했는데 여전히 원소군)
  for (const f of aliveFacs()){ const r = person(f.ruler); if (f.id!==G.pfac && citiesOf(f.id).length && (!r || !r.alive || (r.fac!==f.id && !f.guest))) succeedFaction(f.id); }
  for (const c of allCities()) if (c.gov){ const g = person(c.gov); if (!g || !g.alive || g.fac!==c.owner || g.city!==c.id) c.gov = null; }
  if (G.gov && (city(G.gov).owner!==G.pfac || city(G.gov).gov!==G.pid)) G.gov = null;
  if (G.pfac && G.fronts){
    const cur = Object.fromEntries(frontsOf(G.pfac).map(F => [F.id, F]));
    for (const [fid, S] of Object.entries(G.fronts)){
      const F = cur[fid];
      if (!F){ delete G.fronts[fid]; continue; }
      for (const k of Object.keys(S.r||{})){ const p = person(S.r[k]); if (S.r[k] && (!p || !p.alive || !active(p) || p.fac!==G.pfac || (p.id===G.pid ? !F.my.includes(G.city) : !F.my.includes(p.city)))) S.r[k] = null; }
      S.gens = Object.values(S.r||{}).filter(Boolean);
      if (S.deps) S.deps = S.deps.filter(id => { const p = person(id); return p && p.alive && p.fac===G.pfac; });
    }
  }
  for (const a of G.armies) if (a.state==='return' && city(a.home).owner!==a.fac){
    const h = citiesOf(a.fac).sort((x, y) => travel(a.to, x.id) - travel(a.to, y.id))[0]; if (h){ a.home = h.id; a.eta = Math.max(1, Math.min(a.eta, travel(a.to, h.id))); } }
  if (G.pfac && G.role!=='ronin' && !G.inArmy && !G.jail && city(G.city).owner && city(G.city).owner!==G.pfac){
    const d = citiesOf(G.pfac).sort((x, y) => travel(G.city, x.id) - travel(G.city, y.id))[0]; if (d){ G.city = d.id; me().city = d.id; } }
  if (G.campaign && (city(G.campaign.target).owner===G.pfac || allied(G.pfac, city(G.campaign.target).owner))) G.campaign = null;
}
function transferCity(t, nf, troops, ff, peace){
  const of = t.owner;
  HistoryDirector.touch(t, of, nf);
  // 잃은 성에 있던 우리 장수는 전선 자리에서 내려온다(물러난 뒤 그대로 선봉으로 남지 않게)
  if (of && of===G.pfac && G.fronts) for (const S of Object.values(G.fronts)) for (const k of Object.keys(S.r||{})){ const p = person(S.r[k]); if (p && (p.id===G.pid ? G.city===t.id : p.city===t.id)) S.r[k] = null; }
  t.owner = nf; t.troops = Math.round(troops);
  if (nf && G.facs[nf] && G.facs[nf].guest) delete G.facs[nf].guest;
  if (t.gov===G.pid) G.gov = null;
  t.gov = null;
  let saved = false;
  if (of && G.facs[of] && G.facs[of].alive && citiesOf(of).length===0 && !armiesOf(of).some(a => a.state!=='return')) saved = tryExile(of, t, ff);
  for (const p of npcs()){
    if (p.city!==t.id || p.army || !of || p.fac!==of) continue;
    // 이웃한 우리 성으로 물러난다. 없으면 군주와 충성스러운 장수는 가장 가까운 우리 성까지 돌아간다
    let dest = t.adj.map(city).find(c => c.owner===of);
    if (!dest && (fac(of) && fac(of).ruler===p.id || (p.loy??70) >= 50 || CoreLoyal.is(p))) dest = citiesOf(of).sort((a,b) => dist(a.id, t.id)-dist(b.id, t.id))[0];
    if (dest) p.city = dest.id; else p.fac = 'free';
  }
  if (of && G.pfac && of===G.pfac && G.city===t.id && !G.inArmy){
    const dest = t.adj.map(city).find(c => c.owner===of) || citiesOf(of)[0];
    if (dest){ G.city = dest.id; me().city = dest.id; if (!ff) news(`그대는 ${dest.n}(으)로 물러났다.`, true, true); }
  }
  if (!saved && of && G.facs[of] && G.facs[of].alive && citiesOf(of).length===0 && !armiesOf(of).some(a => a.state!=='return')) destroyFaction(of, ff);
  if (t.tribe) TribeCity.taken(t, of, nf, peace);
  Emperor.moved(t, of, nf, ff);
  dataClean();
}
function destroyFaction(f, ff){
  const F = fac(f); if (!F.alive) return;
  F.alive = false; F.ally = {};
  for (const o of Object.values(G.facs)) delete o.ally[f];
  for (const a of armiesOf(f)) disband(a, null);
  for (const p of npcs()) if (p.fac===f) p.fac = 'free';
  if (!ff) news(`${facName(f)}이(가) 멸망했다.`, true, f===G.pfac);
  if (G.pfac && f===G.pfac){
    G.pfac = null; G.role = 'ronin'; me().fac = 'free'; G.rank = 0; G.gov = null; G.mission = null; G.campaign = null;
    if (!ff) news('나라를 잃었다. 그대는 이제 떠도는 재야의 몸이다.', true, true);
  }
  for (const c of citiesOf(f)) c.owner = null;
}
/* ---------------- 장수 부상과 전사 ----------------
   장수마다 체력(p.hp, 없으면 100). 싸움에서 지면 다치고, 다친 뒤 체력이 25 아래면 낮은 확률로 전사한다
   (체력이 낮을수록·55세 이상이면 높고, '강철'은 절반). 쉬면 달마다 회복. 그대 자신은 따로(G.hp). */
const npcHp = p => p.hp ?? 100;
function hurtGen(id, dmg, where){
  const p = person(id); if (!p || !p.alive || id===G.pid) return false;
  const d = dmg*(p.tr==='강철' ? .6 : 1); p.hp = Math.max(0, Math.round(npcHp(p) - d));
  if (p.hp < 25){ let ch = (25 - p.hp)/25*.22; if (ageOf(p) >= 55) ch *= 1.4; if (p.tr==='강철') ch *= .5; if (Math.random() < ch){ warDeath(p, where); return true; } }
  return false;
}
// 일기토 완패(체력 0으로 쓰러짐)일 때만: 진 쪽 체력이 낮거나 무력 차이가 크면 더 위험, 이름난 맹장은 절반
function duelDeath(loserId, winM){
  const p = person(loserId); if (!p || !p.alive || loserId===G.pid) return false;
  let ch = .06 + (npcHp(p) < 40 ? .10 : 0) + ((winM||0) - (p.m||0) >= 15 ? .06 : 0); if ((p.m||0) >= 95) ch *= .5; if (p.tr==='강철') ch *= .5; ch = Math.min(.25, ch);
  if (Math.random() < ch){ warDeath(p, '일기토'); return true; } p.hp = Math.max(1, npcHp(p) - rnd(20, 35)); return false;
}
function warDeath(p, where){
  if (Destiny.spared(p)) return;   /* 크게 다쳤을 뿐 */
  const mine = p.fac===G.pfac, n = p.n; killNpc(p, '전사:' + where);
  if (SIM) return;
  if ((mine || p.custom || isSworn(p.id)) && G.pid) talkQ({ title:`전사 · ${n}`, bg:'bg_field_dusk', lines:[[null, `${where}에서 ${J(n,'이')} 끝내 쓰러졌다.`], [null, p.custom ? '그대가 길러 온 장수였다. 이 판에서는 다시 볼 수 없지만, 내 장수 기록과 쌓은 성장은 남는다.' : '진중에 곡소리가 퍼진다. 장수들이 말없이 투구를 벗었다.']] });
}
// 달마다 회복: 전선 역할·군단에 없으면 +8, 있으면 +3
function hpMonth(){ const busy = new Set(); for (const F of frontsOf(G.pfac||'')){ const S = frState(F.id); for (const id of [...(S.gens||[]), ...Object.values(S.r||{})]) if (id) busy.add(id); }
  for (const p of Object.values(G.people)) if (p.alive && p.hp!=null && p.hp < 100){ p.hp = Math.min(100, p.hp + (p.army || busy.has(p.id) ? 3 : 8)); if (p.hp >= 100) delete p.hp; } }
function killNpc(p, cause){
  p.alive = false;
  { const kk = G.kids && G.kids.find(x => x.pid===p.id); if (kk) kk.dead = G.year; }
  for (const c of allCities()) if (c.gov===p.id) c.gov = null;
  if (p.army){ const a = armyById(p.army); if (a) a.gens = a.gens.filter(g => g!==p.id); p.army = null; }
  if (G.pid && /^전사:/.test(cause||'') && (notable(p) || p.fac===G.pfac || p.custom)) news(`${J(p.n,'이')} ${cause.slice(3)}에서 전사했다 (${ageOf(p)}세).`, true, p.fac===G.pfac || p.custom || isSworn(p.id));
  else if (G.pid && notable(p)) news(`${J(p.n,'이')} ${ageOf(p)}세로 세상을 떠났다${cause==='처형'?' (처형)':''}.`, true, p.fac===G.pfac || isSworn(p.id));
  if (G.pid && isSworn(p.id)) news(`의형제 ${p.n}의 부고에 그대는 목놓아 울었다.`, true, true);
  if (G.pid && p.wed===G.pid && G.spouses && G.spouses.some(x => x.named===p.id)){ spList(); news(`부인 ${J(p.n,'을')} 잃었다. 슬픔이 가시면 다시 혼인할 수도 있다.`, true, true); }
  for (const f of aliveFacs()) if (f.ruler===p.id) succeedFaction(f.id);
}
function succeedFaction(fid){
  const F = fac(fid), old = F.ruler;
  let h = HEIRS[old];
  if (!(h && active(person(h)) && !aliveFacs().some(f => f.ruler===h))) h = null;
  if (h && person(h).fac!==fid){
    const hp = person(h), of = hp.fac, cap = capitalOf(fid);
    const movers = [hp, ...BONDS.filter(b => b[3] && (b[0]===h || b[1]===h)).map(b => person(b[0]===h ? b[1] : b[0])).filter(q => q && active(q) && q.fac===of && q.id!==G.pid)];
    if (h===G.pid){ G.pfac = fid; if (!G.inArmy) G.city = cap || G.city; G.troops = 0; }
    for (const c of citiesOf(of)) if (movers.some(q => q.id===c.gov)) c.gov = null;   /* 떠난 사람의 태수 자리를 비운다 */
    movers.forEach(q => { q.fac = fid; if (cap && !q.army) q.city = cap; });
    if (G.pid) news(`${J(hp.n,'이')} ${person(old).n}의 유언에 따라 그 땅을 물려받았다.`, true, fid===G.pfac || h===G.pid);
  }
  if (!h){
    const c = npcs().filter(p => p.fac===fid);
    if (G.pid && G.pfac===fid && G.role==='officer') c.push(me());
    c.sort((a,b) => Destiny.elsewhere(a, fid) - Destiny.elsewhere(b, fid) || YellowTurban.refuses(a, fid) - YellowTurban.refuses(b, fid) || (b.m+b.i+b.l+b.c)-(a.m+a.i+a.l+a.c));
    h = c[0] ? c[0].id : null;
  }
  if (!h){ F.alive = false; for (const a of armiesOf(fid)) disband(a, null); for (const c of citiesOf(fid)) c.owner = null; for (const p of npcs()) if (p.fac===fid) p.fac = 'free';
    if (G.pid) news(`${person(old).n}의 세력이 주인 없이 흩어졌다.`, true, fid===G.pfac); if (G.pid && fid===G.pfac) destroyFaction(fid); return; }
  F.ruler = h; F.seal = SEALS[surnameOf(person(h).n)] || F.seal; F.flag = null; /* 지도 깃발 글자도 새 군주 것으로 (전엔 옛 글자가 남아 지도는 '조', 성 정보는 '하'로 달랐음) */
  if (G.pid && h===G.pid){
    G.role = 'ruler'; G.rank = 0; G.gold += 800; G.tutPending = 1; if (G.gov){ city(G.gov).gov = null; G.gov = null; } G.mission = null; G.campaign = null; G.trust = 70;
    news(`주군이 세상을 떠나고, 장수들이 그대를 새 군주로 추대했다!`, true, true); G.flags.king = 1;
  } else if (G.pid){
    news(`${person(h).n}이(가) ${person(old).n}의 뒤를 이었다.`, true, fid===G.pfac);
    if (fid===G.pfac && G.role==='officer') G.flags.lordDied = 1;
  }
}

/* ---------------- 플레이어 전투 (일기토·퇴각·병종) ---------------- */
function chooseUnit(u){
  const B = G.battle; if (!B || B.stage!=='unit' || !UNITS[u]) return;
  const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att;
  mine.u = u; mine.apt = aptOf(me(), u); B.stage = null;
  const rel = UBEATS[u]===foe.u ? ' 상성 우위!' : UBEATS[foe.u]===u ? ' 상성 열세…' : '';
  B.log = [...(B.log||[]), `${me().n}의 ${UNITS[u][0]}(적성 ${mine.apt})이 ${foe.name}의 ${J(UNITS[foe.u][0],'과')} 맞선다.${rel}`];
  scoutRound(B);
}
function playerTactic(t){
  const B = G.battle; if (!B || B.done || B.stage==='unit') return;
  const foe = B.ps==='att' ? B.def : B.att;
  const ft = B.foeNext || aiTac(foe);
  B.foeNext = null; B.scout = null;
  B.moment = null;
  if (B.ps==='att') fight(B, t, ft); else fight(B, ft, t);
  if (B.done) finishBattle();
  else { if (!B.auto) scoutRound(B); if (!B.auto) pickMoment(B); }
}

