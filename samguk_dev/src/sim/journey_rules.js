// ===== M1-c 여정: 동료(이름 있는 1인 부대) 호위·돌격, 기습·방어 목표 =====
function jStep(W) {
  const h = W.heroI; if (h === undefined) return; const mode = W.gmode || "follow"; let k = 0;
  for (const S of W.squads) { if (!S.guard || !S.alive) continue; k++;
    if (W.tick % 6 !== S.id % 6) continue;
    if (S.pOrd) { const o = S.order, T = o.target !== undefined ? W.squads[o.target] : null; // 직접 명령: 공격은 대상이 살아 있는 동안, 이동은 도착할 때까지 유지
      if ((o.kind === "attack" || o.kind === "charge") && T && T.alive && !T.routed) continue;
      if ((ORD.RUSH.has(o.kind)) && !T && Math.hypot(S.cx - o.tx, S.cy - o.ty) > 16) continue;
      S.pOrd = 0; }
    if (mode !== "charge" && !(W.recallT > W.t)) { let b = null, bd = 80; for (const E of W.squads) if (E.side === 1 && E.alive && !E.routed) { const d = Math.hypot(E.cx - W.x[h], E.cy - W.y[h]); if (d < bd) { bd = d; b = E; } } // 호위 중: 주인공 곁 80 안에 온 적만 맞받아 벤다 (멀리 쫓아가지 않음)
      if (b) { if (!(S.order.kind === "attack" && S.order.target === b.id)) S.order = { kind: "attack", target: b.id, tx: b.cx, ty: b.cy }; continue; } }
    if (mode === "charge") { let b = null, bd = 1e9; for (const E of W.squads) if (E.side === 1 && E.alive && !E.routed) { const d = Math.hypot(E.cx - S.cx, E.cy - S.cy); if (d < bd) { bd = d; b = E; } }
      if (b && !(S.order.kind === "attack" && S.order.target === b.id)) S.order = { kind: "attack", target: b.id, tx: b.cx, ty: b.cy }; continue; }
    const a = k * 1.9 + 2.2, ox = W.x[h] + Math.cos(a) * 26, oy = W.y[h] + 20 + Math.sin(a) * 16; let busy = false;
    for (const m of S.members) if (W.alive[m] && W.tgt[m] >= 0) busy = true;
    if ((!busy || W.recallT > W.t) && Math.hypot(S.cx - ox, S.cy - oy) > 18) S.order = { kind: "move", tx: ox, ty: oy }; else if (busy && S.order.kind === "move") S.order = { kind: "hold" }; }
  runObjectives(W, "rules"); // 기습·방어 목표 (sim/objectives.js)
}
function heroAlone(W) { if (W.tick === W.aloneTick) return W.aloneV; W.aloneTick = W.tick; const h = W.heroI; let n = 0;
  const gw = W.gw, gh = W.gh, c0 = ((W.x[h] + 25) / CELL) | 0, r0 = ((W.y[h] + 100) / CELL) | 0;
  for (let yy = r0 - 2; yy <= r0 + 2; yy++) { if (yy < 0 || yy >= gh) continue; for (let xx = c0 - 2; xx <= c0 + 2; xx++) { if (xx < 0 || xx >= gw) continue;
    for (let j = W.grid[yy * gw + xx]; j !== -1; j = W.gnext[j]) if (j !== h && W.side[j] === 0 && W.die[j] <= 0 && Math.hypot(W.x[j] - W.x[h], W.y[j] - W.y[h]) < 70) n++; } }
  return (W.aloneV = n < 4); }
function heroArc(W, i, S, R, arc, mul, kb, maxN = 99) {
  const gw = W.gw, gh = W.gh, x = W.x[i], y = W.y[i], ang = Math.atan2(W.fy[i], W.fx[i]), C = []; let hit = 0;
  const c0 = ((x + 25) / CELL) | 0, r0 = ((y + 100) / CELL) | 0, span = Math.ceil(R / CELL);
  for (let yy = r0 - span; yy <= r0 + span; yy++) { if (yy < 0 || yy >= gh) continue; for (let xx = c0 - span; xx <= c0 + span; xx++) { if (xx < 0 || xx >= gw) continue;
    for (let j = W.grid[yy * gw + xx]; j !== -1; j = W.gnext[j]) { if (W.side[j] === W.side[i] || W.die[j] > 0 || !W.alive[j]) continue; const dx = W.x[j] - x, dy = W.y[j] - y, d = Math.hypot(dx, dy); if (d > R) continue;
      if (arc < 6) { const da = Math.abs(((Math.atan2(dy, dx) - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (da > arc / 2) continue; }
      C.push(d, j); } } }
  const ord = []; for (let k = 0; k < C.length; k += 2) ord.push(k); ord.sort((p, q) => C[p] - C[q] || C[p + 1] - C[q + 1]); // HIT-1: 가까운 적부터 maxN명만
  for (const k of ord) { if (hit >= maxN) break; const d = C[k], j = C[k + 1], dx = W.x[j] - x, dy = W.y[j] - y, h0 = W.hp[j];
    hitUnit(W, i, j, S, mul); W.kx[j] += dx / (d || 1) * kb; W.ky[j] += dy / (d || 1) * kb; W.cd[j] = Math.max(W.cd[j], 0.25); hit++; // 피격 경직 0.25초
    W.fxq.push({ k: "hhit", x: W.x[j], y: W.y[j], v: Math.max(0, Math.round(h0 - Math.max(0, W.hp[j]))), big: kb >= 150 }); }
  return hit;
}
function heroTN(W) { const d = W.def; if (d.heroTN) return d.heroTN; const r = d.rank || ""; // HIT-1 계급별 대상 수 [1·2타, 3타] (지피티 승인 시험값)
  return /만인장|장군/.test(r) ? [3, 4] : /천인장/.test(r) ? [2, 3] : /백인장/.test(r) ? [1, 2] : /말단|십인장/.test(r) ? [1, 1] : [4, 6]; }
function heroStep(W, i, S, U, dt) {
  if (W.hit[i] > 0) W.hit[i] -= dt; W.hpT = (W.hpT === undefined ? 0 : W.hpT); if (W.hp[i] < W.hpPrev) W.hpT = 0; else W.hpT += dt; W.hpPrev = W.hp[i]; if (W.heroCap === undefined) W.heroCap = Math.max(U.hp, W.hp[i]); /* 2026-12-07 무력·말·난전 배수로 늘어난 최대 체력. 예전엔 3초 뒤 회복이 기본 200으로 깎아 '시작하자마자 움찔하며 피가 깎이는' 원인 */ if (W.hpT > 3) W.hp[i] = Math.min(W.heroCap, W.hp[i] + W.heroCap * 0.04 * dt);
  if (W.heroBot) { let tx = W.x[i], ty = W.y[i];
    if (W.pro && W.pro.st >= 6) { W.hin = [0, 1]; } else {
    if (W.heroBot === "rush" || W.heroBot === "nododge") { const p = W.def.raid && W.points.find(q => q.owner !== 0); const t = nearestEnemy(W, i, p ? 60 : 400); if (t >= 0) { tx = W.x[t]; ty = W.y[t]; } else if (p) { tx = p.x; ty = p.y; } }
    else if (W.heroBot === "guard" && W.points.length) { const p = W.points[0]; tx = p.x; ty = p.y; let bd = 120; for (let j = 0; j < W.hi; j++) if (W.alive[j] && W.die[j] <= 0 && W.side[j] === 1) { const d = Math.hypot(W.x[j] - p.x, W.y[j] - p.y); if (d < bd) { bd = d; tx = W.x[j]; ty = W.y[j]; } } } // 시험용: 우물 지키기
    else if (W.heroBot === "support") { let sx = 0, sy = 0, n = 0; for (const Q of W.squads) if (Q.side === 0 && !Q.hero && Q.alive && !RANGED.has(Q.type)) { sx += Q.cx * Q.alive; sy += Q.cy * Q.alive; n += Q.alive; } if (n) { tx = sx / n; ty = sy / n - 10; } const t = nearestEnemy(W, i, 60); if (t >= 0 && Math.hypot(W.x[t] - tx, W.y[t] - ty) < 90) { tx = W.x[t]; ty = W.y[t]; } }
    const dx = tx - W.x[i], dy = ty - W.y[i], d = Math.hypot(dx, dy); W.hin = d > 14 ? [dx / d, dy / d] : [0, 0];
    for (const B of W.squads) if (B.bwT > 0 && B.bwT < 0.28 && Math.hypot(W.x[i] - B.bx, W.y[i] - B.by) < (B.bR || 34) + 2 && W.heroBot !== "nododge") { const ex = W.x[i] - B.bx, ey = W.y[i] - B.by, ed = Math.hypot(ex, ey) || 1; W.hin = [ex / ed, ey / ed]; heroDodge(W); } if (W.musou >= 100 && nearestEnemy(W, i, 40) >= 0) heroMusou(W); } }
  if (W.def.duel) { W.heavyCd = Math.max(0, (W.heavyCd || 0) - dt); W.musou = Math.min(100, (W.musou || 0) + 2.2 * dt); } /* 일기토: 강타 대기, 무쌍이 저절로 조금씩 참(약 45초에 한 번) */
  bossTick(W, dt); cryTick(W, dt); formTick(W, dt); W.dodgeCd = Math.max(0, (W.dodgeCd || 0) - dt); W.perfCd = Math.max(0, (W.perfCd || 0) - dt); if (W.counterT > 0) { W.counterT -= dt; if (W.counterT <= 0) W.counterT = 0; }
  if (W.dodgeT > 0) { const e0 = 0.33 - W.dodgeT, E = e => { const q = Math.min(1, Math.max(0, e / 0.25)); return 1 - (1 - q) * (1 - q); }, dd = (E(e0 + dt) - E(e0)) * 0.33; W.dodgeT -= dt; { const nx = W.x[i] + W.dodgeV[0] * dd, ny = W.y[i] + W.dodgeV[1] * dd; if (ny > 20 && ny < W.FH - 20 && !wallAt(W, i, nx, ny)) { W.x[i] = nx; W.y[i] = ny; } } /* 2026-12-06: 회피로 성벽·성문 속에 박히던 것 → 벽 앞에서 멈춤 */ W.kx[i] = W.ky[i] = 0; S.cx = W.x[i]; S.cy = W.y[i]; return; } // 구르는 동안 공격·이동 입력 없음
  const [mx, my] = W.hin, m = Math.hypot(mx, my); let vx = 0, vy = 0;
  if (m > 0.05) { const HS = W.squads[W.heroS], k = (HS && HS.slowT > W.t ? Math.max(0.5, HS.slowK) : 1) * (W.def.heroSpd || 1) * (W.field && W.field.zones ? W.field.zones.speed(W.x[i], W.y[i], "hero") : 1); vx = mx * U.speed * k; vy = my * U.speed * k; } /* 2026-12-06 말(장비) 속도·여울목 */
  W.hcd -= dt; W.comboW -= dt; if (W.comboW <= 0) W.comboI = 0;
  const t = nearestEnemy(W, i, 26);
  if (t >= 0) { const dx = W.x[t] - W.x[i], dy = W.y[t] - W.y[i], d = Math.hypot(dx, dy) || 1; W.fx[i] = dx / d; W.fy[i] = dy / d;
    if (W.counterT > 0) W.hcd = Math.min(W.hcd, 0); // 반격: 바로 벤다
    if (W.hcd <= 0) { const ctr = W.counterT > 0, third = W.comboI === 2 || ctr, TN = heroTN(W), n = heroArc(W, i, S, third ? 30 : 26, third ? (TN[1] > 3 ? 7 : 2.8) : 2.4, (third ? 1.6 : 1) * (ctr ? 2 : 1) * (W.def.heroMul || 1), ctr ? 200 : third ? 150 : 90, third ? TN[1] : TN[0]); if (ctr && n) { W.counterT = 0; W.fxq.push({ k: "counter", x: W.x[i], y: W.y[i] }); } // HIT-1: 계급별 대상 수, 3타는 앞쪽 강타
      W.musou = Math.min(100, W.musou + n * 0.6); W.hcd = third ? 0.5 : U.cd; W.comboI = (W.comboI + 1) % 3; W.comboW = 0.9;
      W.fxq.push({ k: "hslash", x: W.x[i], y: W.y[i], a: Math.atan2(W.fy[i], W.fx[i]), big: third, n }); } }
  else if (m > 0.05) { W.fx[i] = mx / m; W.fy[i] = my / m; }
  if (W.kx[i] || W.ky[i]) { vx += W.kx[i]; vy += W.ky[i]; W.kx[i] *= 0.82; W.ky[i] *= 0.82; }
  W.x[i] += vx * dt; W.y[i] += vy * dt; S.cx = W.x[i]; S.cy = W.y[i]; S.fx = W.fx[i]; S.fy = W.fy[i];
}
/* 2026-12-04 함성(군령): 사장님 "따르라 자리를 다른 데" + 지피티 상의 1순위. 장수 둘레 170 안 아군 부대: 6초간 공격 1.2배 + 사기 +20, 재사용 25초 */
const CRY = { cd: 25, dur: 6, r: 170, atk: 1.2, morale: 20 };
function heroCry(W) { const i = W.heroI; if (i === undefined || !W.alive[i] || W.die[i] > 0 || (W.cryCd || 0) > 0) return; W.cryCd = CRY.cd;
  for (const S of W.squads) if (S.side === 0 && S.alive && Math.hypot(S.cx - W.x[i], S.cy - W.y[i]) < CRY.r) { if (!(S.cryT > 0)) { S.cryBase = S.dmgMul; S.dmgMul = S.cryBase * CRY.atk; } S.cryT = CRY.dur; addMorale(W, S, CRY.morale, "함성"); }
  W.fxq.push({ k: "cry", x: W.x[i], y: W.y[i], r: CRY.r }); }
function cryTick(W, dt) { W.cryCd = Math.max(0, (W.cryCd || 0) - dt); for (const S of W.squads) if (S.cryT > 0) { S.cryT -= dt; if (S.cryT <= 0) { S.cryT = 0; S.dmgMul = S.cryBase; } } }
const HERO_CMDS = { musou: W => heroMusou(W), dodge: W => heroDodge(W), cry: W => heroCry(W), heavy: W => heroHeavy(W), fleet: (W, c) => { if (W.naval) W.naval.command(W, c.o, c.ids); } };
/* 일기토 강타 (2026-12-06 사장님 "무쌍만 한참 모아 쓰기"): 5초마다 앞쪽 넓게 크게 한 번, 밀쳐냄 + 무쌍 게이지 15 */
function heroHeavy(W) { const i = W.heroI; if (i === undefined || !W.alive[i] || (W.heavyCd || 0) > 0 || W.def.ext) return; W.heavyCd = 5; const S = W.squads[W.heroS];
  const n = heroArc(W, i, S, 40, 3.4, 6 * (W.def.heroMul || 1), 240, 3); W.musou = Math.min(100, (W.musou || 0) + 15); W.hcd = 0.45;
  W.fxq.push({ k: "hslash", x: W.x[i], y: W.y[i], a: Math.atan2(W.fy[i], W.fx[i]), big: true, n }, { k: "skfx", tex: "sk_slash", col: [1, 0.85, 0.45], x: W.x[i] + W.fx[i] * 22, y: W.y[i] + W.fy[i] * 22, ang: Math.atan2(W.fy[i], W.fx[i]), size: 90 }); }
/** 그 자리가 이 병사를 막는 벽 칸 안인가 (벽 충돌과 같은 규칙) */
function wallAt(W, i, x, y) { for (const w of W.walls) { const [wx, wy, ww, hh, , pass, kinds, only] = w; if (only && !(W.side[i] === only.side && only.kinds.has(TYPES[W.type[i]]))) continue; if (pass === W.side[i] && (!kinds || kinds.has(TYPES[W.type[i]]))) continue; if (x > wx - 4 && x < wx + ww + 4 && y > wy - 4 && y < wy + hh + 4) return true; } return false; }
function heroDodge(W) { // P2 회피(시험): 0.25초 빠르게 미끄러짐 + 그동안 무적, 재사용 2초
  const i = W.heroI; if (i === undefined || !W.alive[i] || W.die[i] > 0 || (W.dodgeCd || 0) > 0) return;
  let [dx, dy] = W.hin || [0, 0], m = Math.hypot(dx, dy); if (m < 0.1) { dx = -W.fx[i]; dy = -W.fy[i]; m = Math.hypot(dx, dy) || 1; }
  if ((W.def.dodgeTier || 1) >= 2 && Math.abs(dx / m) < 0.38) { dx = dx / m + (W.fx[i] < 0 ? -0.35 : 0.35); dy = dy / m; m = Math.hypot(dx, dy); } /* 2안 비스듬히 구르기: 위·아래 회피는 바라보던 쪽으로 살짝 비껴 구름 */ { const ux = dx / m, uy = dy / m, B = W.dodgeBox, fits = (vx, vy) => { const ex = W.x[i] + vx * 55, ey = W.y[i] + vy * 55; return ey > 20 && ey < W.FH - 20 && !wallAt(W, i, ex, ey) && (!B || (ex > B.x0 + 12 && ex < B.x1 - 12 && ey > B.y0 + 12 && ey < B.y1 - 12)); };
    if (!fits(ux, uy)) { const alt = [[-uy, ux], [uy, -ux], [-ux, -uy]].find(([vx, vy]) => fits(vx, vy)); if (alt) { dx = alt[0]; dy = alt[1]; m = 1; } } } /* 2026-12-06: 뒤가 벽·일기토 울타리면 제자리 회피가 되던 것 → 옆으로 비킴 */
  W.dodgeT = 0.33; W.dodgeCd = 2; const sp = (W.def.dodgeTier || 1) >= 2 ? 182 : 150; W.dodgeV = [dx / m * sp, dy / m * sp]; /* 2단계 번개 대시(백인장~): 거리 약 50 → 60 */ W.fxq.push({ k: "dodge", x: W.x[i], y: W.y[i] }); /* 0.33초 무적, 약 50 이동 (앞 0.25초에 박차듯 이동, 뒤는 자세 복구). 전엔 이 효과 줄이 주석 뒤에 묻혀 안 나왔음 */
  if (!(W.perfCd > 0)) for (const B of W.squads) if (B.bwT > 0 && B.bwT <= 0.3 && !B.perfUsed && Math.hypot(W.x[i] - B.bx, W.y[i] - B.by) < (B.bR || 34) + 8) { // 정확한 회피: 맞기 0.3초 안
    B.perfUsed = 1; W.perfCd = 3; W.counterT = 1.5; W.musou = Math.min(100, W.musou + 10); W.stats.perfect = (W.stats.perfect || 0) + 1; W.fxq.push({ k: "perfect", x: W.x[i], y: W.y[i] }); break; }
}
function bossTick(W, dt) { // P1 적장 큰 한방: 0.75초 예고(붉은 원) → 그 자리 강타. 피하거나 구르면 안 맞음 (여정 전투만)
  if (!W.def.journey) return; const h = W.heroI;
  for (const S of W.squads) { if (!(S.boss || S.big) || !S.alive || S.side !== 1) continue; const m = S.members.find(j => W.alive[j] && W.die[j] <= 0); if (m === undefined) continue;
    const el = !S.boss; S.bR = el ? 26 : 34; // 덩치·정예: 작은 한방 (예고 0.55초)
    S.bcd = (S.bcd === undefined ? 2.5 : S.bcd) - dt;
    if (S.bwT > 0) { S.bwT -= dt; W.cd[m] = Math.max(W.cd[m], 0.3); if (S.bwT <= 0) { // 내려찍기
        const R = S.bR, hit = W.alive[h] && W.die[h] <= 0 && !(W.dodgeT > 0) && Math.hypot(W.x[h] - S.bx, W.y[h] - S.by) < R;
        if (hit) { const d = (el ? 32 : 50) * (W.def.heroTaken || CFG.heroTaken); applyDmg(W, h, d, S, "melee"); const dx = W.x[h] - W.x[m], dy = W.y[h] - W.y[m], dd = Math.hypot(dx, dy) || 1; W.kx[h] += dx / dd * 170; W.ky[h] += dy / dd * 170; }
        for (const Q of W.squads) if (Q.side === 0 && !Q.hero) for (const j of Q.members) if (W.alive[j] && W.die[j] <= 0 && Math.hypot(W.x[j] - S.bx, W.y[j] - S.by) < R) { const ex = W.x[j] - S.bx, ey = W.y[j] - S.by, ed = Math.hypot(ex, ey) || 1; W.kx[j] += ex / ed * 120; W.ky[j] += ey / ed * 120; } /* 병사는 넘어지기만(밀림) — 큰 한방은 주인공 견제용 */
        W.fxq.push({ k: "bslam", x: S.bx, y: S.by, hit, r: R }); S.bcd = el ? 4 : 4.5; } continue; }
    if (S.bcd <= 0 && h !== undefined && W.alive[h] && W.die[h] <= 0 && Math.hypot(W.x[h] - W.x[m], W.y[h] - W.y[m]) < 48) {
      const dx = W.x[h] - W.x[m], dy = W.y[h] - W.y[m], dd = Math.hypot(dx, dy) || 1, reach = Math.min(dd, 26);
      S.bx = W.x[m] + dx / dd * reach; S.by = W.y[m] + dy / dd * reach; S.bwT = el ? 0.55 : 0.75; S.perfUsed = 0; W.fxq.push({ k: "bwarn", x: S.bx, y: S.by, bi: m, dur: S.bwT, r: S.bR }); } }
}
function heroMusou(W) {
  const i = W.heroI; if (i === undefined || W.def.ext || W.musou < 100 || !W.alive[i] || W.die[i] > 0) return;
  W.musou = 0; const n = heroArc(W, i, W.squads[W.heroS], 70, 7, 3 * (W.def.heroMul || 1), 260, 24); W.fxq.push({ k: "hmusou", x: W.x[i], y: W.y[i], n }); event(W, "hero_musou", { n });
}
function countDying(W, side) { let n = 0; for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.die[i] > 0 && W.side[i] === side) n++; return n; }
function archerTarget(W, S, i) {
  let best = null, bd = CFG.units.archer.range * (S.onWall ? 1.3 : 1); /* 삼국지 천하대결: 성벽 위 궁병은 높은 곳이라 더 멀리 쏜다 (상담: 1.6은 공성 쪽이 너무 불리 → 1.3) */
  if (S.order.kind === "attack") { const E = W.squads[S.order.target]; if (E && E.alive && Math.hypot(E.cx - W.x[i], E.cy - W.y[i]) - 20 < bd) best = E, bd = -1; }
  if (!best) for (const E of W.squads) { if (E.side === S.side || E.alive === 0) continue; const d = Math.hypot(E.cx - W.x[i], E.cy - W.y[i]) - 20; if (d < bd) { bd = d; best = E; } }
  if (!best) return -1;
  const F = CFG.archerFocus || 1;
  if (F <= 1) { for (let k = 0; k < 4; k++) { const j = best.members[(W.R() * best.members.length) | 0]; if (j !== undefined && W.alive[j] && W.die[j] <= 0 && W.sq[j] === best.id) return j; } return -1; }
  let pick = -1, pd = 1e18; const nm = CFG.archerNoMelee && W.melA; // 집중 사격: 여러 명을 보고 가장 가까운(앞줄) 병사. 아군과 칼을 맞댄 적은 오사 위험으로 피함(옵션)
  for (let k = 0; k < F; k++) { const j = best.members[(W.R() * best.members.length) | 0]; if (j === undefined || !W.alive[j] || W.die[j] > 0 || W.sq[j] !== best.id || (nm && W.melA[j])) continue; const d = (W.x[j] - W.x[i]) ** 2 + (W.y[j] - W.y[i]) ** 2; if (d < pd) { pd = d; pick = j; } }
  return pick;
}
function shootArrow(W, i, t, S) {
  const d = Math.hypot(W.x[t] - W.x[i], W.y[t] - W.y[i]);
  W.arrows.push({ x0: W.x[i], y0: W.y[i], x1: W.x[t] + (W.R() - 0.5) * 8, y1: W.y[t] + (W.R() - 0.5) * 8, t: 0, dur: 0.35 + d / 420, tgt: t, gen: W.gen[t], src: S.id, dmg: CFG.units.archer.dmg * eff(S) * (S.offAtk || 1) });
}
function landArrow(W, a) {
  let t = a.tgt;
  if (!(W.alive[t] && W.die[t] <= 0 && W.gen[t] === a.gen && Math.hypot(W.x[t] - a.x1, W.y[t] - a.y1) < 16)) t = -1;
  W.fxq.push({ k: "land", x: a.x1, y: a.y1 });
  if (t < 0) return;
  let dmg = a.dmg * (CFG.matchup.archer[TYPES[W.type[t]]] || 1);
  const T = W.squads[W.sq[t]]; if (T.order.kind === "defend") dmg *= CFG.orders.defendTaken; if (T.hero) dmg *= CFG.heroTaken;
  // 시험 옵션: 방패병은 정면에서 오는 화살도 막음 (1 = 끔)
  if (CFG.orders.shieldArrowFront && CFG.orders.shieldArrowFront !== 1 && TYPES[W.type[t]] === "shield" && !T.routed && ((a.x0 - T.cx) * T.fx + (a.y0 - T.cy) * T.fy) > 0) dmg *= CFG.orders.shieldArrowFront;
  if (T.onWall && !W.squads[a.src].onWall) dmg *= 0.8; /* 성가퀴 뒤에 숨은 성벽 위 병사: 아래에서 쏜 화살은 덜 아프다 */
  if (W.naval) dmg *= 0.3; /* 뱃전 방패에 숨어 쏜다 */
  applyDmg(W, t, dmg, W.squads[a.src], "arrow");
}
function hitUnit(W, i, t, S, mul) {
  const a = TYPES[W.type[i]], b = TYPES[W.type[t]], T = W.squads[W.sq[t]];
  let dmg = CFG.units[a].dmg * mul * eff(S) * ((CFG.matchup[a] && CFG.matchup[a][b]) || 1);
  if (S.offAtk) dmg *= S.offAtk; if (T.offGuard) dmg *= T.offGuard; // 부장 효과 (sim/officers.js)
  if (S.charging && W.first[i]) {
    W.first[i] = 0;
    if (b === "spear" && T.order.kind === "defend") dmg *= CFG.orders.vsDefSpear; else dmg *= CFG.orders.chargeFirst;
    if (W.g2gen && S.side === 0) dmg *= g2ChargeMul(W, S);
    W.fxq.push({ k: "impact", x: W.x[t], y: W.y[t] });
  }
  if (a === "cavalry" && b === "spear" && T.order.kind === "defend") dmg *= CFG.orders.vsDefSpear;
  // 방향: 부대 정면은 방패벽, 측면·후방은 약함 (포위·기병 우회의 이유)
  { const rx = W.x[i] - T.cx, ry = W.y[i] - T.cy, ft = formation(T), fwd = rx * T.fx + ry * T.fy, lat = Math.abs(-rx * T.fy + ry * T.fx);
    const front = !(T.flankUntil > W.t && T.flankBy.includes(S.id)) && fwd > -(ft.rows * ft.sp) * 0.15 && lat < (ft.cols * ft.sp) / 2 + 8; // G2: 포위 중인 부대는 측면 판정 // 진형 기준 정면 판정 (넓은 진형도 정확히)
    if (front) { if (b === "shield" && !T.routed) dmg *= CFG.orders.shieldFront; } else dmg *= CFG.orders.sideRear; }
  if (T.order.kind === "defend") dmg *= CFG.orders.defendTaken;
  if (T.flankUntil > W.t && T.flankBy.includes(S.id)) dmg *= CFG.orders.flankBonus;
  if (S.flankUntil > W.t) dmg *= CFG.orders.flankedAtk || 0.6; // G2: 포위당한 부대는 혼란
  if (W.g2gen) dmg *= g2HitMul(W, S, T);
  if (W.jinUntil > W.t || W.hanZone) dmg *= nskDmgMul(W, S, t); // 고유 기술 (sim/named_skills.js)
  if (S.frenzyT > W.t || T.wallT > W.t) dmg *= eskDmgMul(W, S, T); // 적 부장 기술
  if (S.dazeT > W.t || S.mazeT > W.t || T.smokeT > W.t) dmg *= Schemes.mul(W, S, T); // 책사의 계책
  if (S.boss) dmg *= S.boss.dmg || 3;
  if (T.onWall) dmg *= 0.8; /* 성벽 위 수비군: 사다리로 올라온 적과 싸울 때 유리 */
  dmg *= S.dmgMul || 1; if (S.compRef) dmg *= 1.5 * (1 + 0.1 * (Math.min(S.compRef.lv || 1, 10) - 1)); // 장수: 공격 1.5배
  if (T.hero) dmg *= (W.def.heroTaken || CFG.heroTaken) * (heroAlone(W) ? (W.def.aloneMul || 2) : 1) * (W.dodgeT > 0 ? 0 : 1); // 주인공은 단단하지만, 적진에 혼자 들어가면 위험
  if (W.heroI !== undefined && S.side === 0 && !S.hero && Math.hypot(W.x[t] - W.x[W.heroI], W.y[t] - W.y[W.heroI]) < 40) dmg *= 1.3; // 주인공 곁 협공
  if (W.vb[i] >= 2) dmg *= W.vb[i] >= 5 ? 1.2 : 1.1; // 숙련 공격 +10%, 정예 +20%
  applyDmg(W, t, dmg, S, "melee");
}
function applyDmg(W, t, dmg, S, kind) {
  { const k = kind || "melee", sd = W.side[t]; W.stats.dmg[k][sd] += Math.min(dmg, Math.max(0, W.hp[t])); W.stats.hits[k][sd]++; }
  if (W.form) dmg *= formDmgMul(W, S, W.squads[W.sq[t]]); /* 진형 공격·방어 */
  if (W.field && W.field.zones) dmg *= W.field.zones.dmg(W.x[t], W.y[t], kind || "melee"); /* 2026-12-06 여울목에선 더 아프고, 숲에선 화살이 덜 맞음 */
  W.hp[t] -= dmg; W.hit[t] = 0.12;
  if (W.hp[t] <= 0 && W.die[t] <= 0) unitDown(W, t, S);
}
/** 병사 한 명이 쓰러짐 (S = 벤 쪽 부대, 낙석 등은 null) */
function unitDown(W, t, S) {
    W.die[t] = 0.45; const T = W.squads[W.sq[t]]; T.lossNow = (T.lossNow || 0) + 1;
    W.stats.lost[W.side[t]]++; if (W.side[t] === 1) { W.stats.kills++; if (S && S.hero) W.stats.heroKills = (W.stats.heroKills || 0) + 1; if (S && S.compRef) S.compRef.kk = (S.compRef.kk || 0) + 1; }
    W.fxq.push({ k: "die", x: W.x[t], y: W.y[t], s: W.side[t] });
    if (T.boss && !T.bossDown) { T.bossDown = 1; // 적장 전사: 즉시 승리가 아니라 적 전군 사기 급락
      for (const Q of W.squads) if (Q.alive && Q !== T) addMorale(W, Q, Q.side === T.side ? -(T.boss.shock || 40) : 15, Q.side === T.side ? "적장 전사" : "적장 격파");
      event(W, "captain_slain", { name: T.boss.name }); present(W, "captain_slain", { name: T.boss.name, x: W.x[t], y: W.y[t], escape: !!T.boss.escape }); }
}
function separate(W) {
  buildGrid(W);
  const gw = W.gw, gh = W.gh, calm = CrowdCalm.on(W);
  for (let i = 0; i < W.hi; i++) {
    if (!W.alive[i] || W.die[i] > 0) continue;
    const ri = CFG.units[TYPES[W.type[i]]].r;
    const cx = ((W.x[i] + 25) / CELL) | 0, cy = ((W.y[i] + 100) / CELL) | 0; let n = 0;
    for (let oy = -1; oy <= 1; oy++) { const yy = cy + oy; if (yy < 0 || yy >= gh) continue;
      for (let ox = -1; ox <= 1; ox++) { const xx = cx + ox; if (xx < 0 || xx >= gw) continue;
        for (let j = W.grid[yy * gw + xx]; j !== -1 && n < 14; j = W.gnext[j]) { if (j === i || W.die[j] > 0 || (W.dodgeT > 0 && (i === W.heroI || j === W.heroI))) continue; n++; // 구르는 동안 병사 사이 통과 (벽·건물은 막힘)
          const dx = W.x[i] - W.x[j], dy = W.y[i] - W.y[j], d2 = dx * dx + dy * dy, rr = ri + CFG.units[TYPES[W.type[j]]].r;
          if (d2 < rr * rr * (calm ? 0.86 : 1) && d2 > 0.0001) { /* 후열 대기 판: 살짝 겹친 것까지 밀지 않아 떨림을 줄인다 */ let k = 0.25; if (W.side[i] !== W.side[j]) { const di = W.squads[W.sq[i]].order.kind === "defend", dj = W.squads[W.sq[j]].order.kind === "defend"; k = di && !dj ? 0.12 : dj && !di ? 0.88 : 0.5; } // 방어 진형은 밀리지 않음
            const d = Math.sqrt(d2), p = (rr - d) / d * k; W.x[i] += dx * p; W.y[i] += dy * p; } } } }
    if (W.naval && W.naval.pinned(W, i)) continue; if (W.field && W.field.pinned(W, i)) continue; /* 성벽 위 고정 병사 */
    // 지형 벽 밀어내기
    for (const w of W.walls) { const [x, y, ww, hh, , pass, kinds, only] = w; if (only && !(W.side[i] === only.side && only.kinds.has(TYPES[W.type[i]]))) continue; if (pass === W.side[i] && (!kinds || kinds.has(TYPES[W.type[i]]))) continue; /* only: 이 칸은 그 쪽 그 병종만 막음 */ if (W.x[i] > x - ri && W.x[i] < x + ww + ri && W.y[i] > y - ri && W.y[i] < y + hh + ri) {
      const l = W.x[i] - (x - ri), r = x + ww + ri - W.x[i], t = W.y[i] - (y - ri), b = y + hh + ri - W.y[i], m = Math.min(l, r, t, b);
      if (m === l) W.x[i] = x - ri; else if (m === r) W.x[i] = x + ww + ri; else if (m === t) W.y[i] = y - ri; else W.y[i] = y + hh + ri; } }
    const D = W.def, bx0 = D.bx0 === undefined ? 5 : D.bx0, bx1 = D.bx1 === undefined ? 745 : D.bx1; if (W.x[i] < bx0) W.x[i] = bx0; if (W.x[i] > bx1) W.x[i] = bx1; if (i === W.heroI) W.y[i] = Math.max(15, Math.min(W.FH - 15, W.y[i])); /* 2026-12-06: 장수가 판 위·아래 끝 밖으로 걸어 나가던 것 막음 */
    if (D.by0 !== undefined) { if (W.y[i] < D.by0) W.y[i] = D.by0; if (W.y[i] > D.by1) W.y[i] = D.by1; } /* 0장 좁힌 전장 (journey.js jCompact) */
  }
}
function checkFlank(W, S) {
  const o = S.order, P = W.squads[o.partner], E = W.squads[o.target];
  if (!P || !E || P.order.kind !== "flank" || !P.order.arrived || E.alive === 0) return;
  if (!E.flankedOnce) { E.flankedOnce = true; addMorale(W, E, CFG.morale.flanked, "포위당함"); }
  E.flankBy = W.squads.filter(q => q.side === S.side && q.order.kind === "flank" && q.order.target === E.id).map(q => q.id); E.flankUntil = W.t + CFG.orders.flankTime;
  present(W, "flank_complete", { target: E.name, x: E.cx, y: E.cy }); event(W, "command_resolved", { kind: "flank", ok: true, target: E.name });
}
function stepPoints(W) {
  const C = CFG.capture;
  for (const p of W.points) {
    let a = 0, e = 0; const r2 = C.radius * C.radius;
    for (const S of W.squads) { if (!S.alive) continue; if ((S.cx - p.x) ** 2 + (S.cy - p.y) ** 2 > (C.radius + 120) ** 2) continue;
      for (const i of S.members) { if (!W.alive[i] || W.die[i] > 0) continue; if ((W.x[i] - p.x) ** 2 + (W.y[i] - p.y) ** 2 < r2) { if (W.side[i]) e++; else a++; } } }
    const who = a > 0 && e === 0 ? 0 : e > 0 && a === 0 ? 1 : -1;
    if (who >= 0 && who !== p.owner) { if (p.capBy !== who) { p.capBy = who; p.prog = 0; } p.prog += W.dt; if (p.prog >= (p.hold || W.def.capHold || C.hold)) { p.owner = who; p.prog = 0; onCapture(W, p, who); } }
    else if (who === -1 || who === p.owner) { p.prog = Math.max(0, p.prog - W.dt * 0.5); }
  }
}
function onCapture(W, p, who) {
  for (const S of W.squads) if (S.side === who && S.alive) addMorale(W, S, CFG.morale.capture, p.kind === "hq" ? "본진 점령" : "거점 점령");
  event(W, "capture", { kind: p.kind, side: who, id: p.id });
  if (p.kind === "point") present(W, who === 0 ? "point_capture" : "point_lost", { id: p.id, name: p.name, x: p.x, y: p.y, say: p.say });
  if (p.kind === "point" && who === 0) { const tr = W.reserve.tranches.find(t => t.by === "point" && !t.unlocked && (t.pid === undefined || t.pid === p.id)); if (tr) unlockTranche(W, tr); }
  if (p.kind === "hq" && who === 0) { present(W, "hq_fall", { x: p.x, y: p.y }); endBattle(W, true, "본진 점령"); }
}
function unlockTranche(W, tr) { if (tr.unlocked) { W.stats.dupGrant++; return; } tr.unlocked = true; W.reserve.unlocked += tr.amount; event(W, "reinforcement_unlocked", { amount: tr.amount, by: tr.by }); W.fxq.push({ k: "rein" }); }
function reserveAvailable(W) { return Math.max(0, Math.min(W.reserve.unlocked - W.reserve.deployed, W.limit - W.counts[0])); }
function deployReserve(W) {
  const n = reserveAvailable(W); if (n <= 0) return 0;
  W.reserve.deployed += n; W.stats.deployed[0] += n;
  const R = W.def.reinforce || { mode: "squads", types: ["spear"] };
  if (R.mode === "merge") { const S = W.squads.find(s => s.name === R.into && s.side === 0); if (S) { addMembers(W, S, n, true); rebuildMembers(W, S); } }
  else {
    const type = R.types[W.reserve.rIdx++ % R.types.length], parts = Math.ceil(n / CFG.maxSquad);
    for (let k = 0; k < parts; k++) {
      const m = k === parts - 1 ? n - CFG.maxSquad * (parts - 1) : CFG.maxSquad, t = parts > 1 ? R.types[(W.reserve.rIdx + k) % R.types.length] : type;
      spawnSquad(W, 0, { id: "R" + W.squads.length, type: k === 0 ? type : t, n: m, x: 160 + ((W.reserve.rIdx * 3 + k) % 5) * 107, y: W.FH - 120 }, true);
    }
  }
  for (const S of W.squads) if (S.side === 0 && S.alive) addMorale(W, S, CFG.morale.reinforce, "지원군 합류");
  event(W, "reinforcement_deployed", { amount: n }); present(W, "reinforce_arrive", { amount: n });
  return n;
}
function checkEnd(W) { // 승패 판정은 조건 객체들에게 맡긴다 (sim/objectives.js)
  let a = 0, e = 0; for (const S of W.squads) if (S.alive && !S.routed) { if (S.side) e += S.alive; else a += S.alive; }
  runObjectives(W, "end", { a, e, pending: W.reserve.unlocked - W.reserve.deployed });
}
function endBattle(W, win, why) {
  if (W.over) return; W.over = true;
  const kills = W.stats.lost[1], routedEnemy = W.squads.filter(s => s.side && s.routed).reduce((n, s) => n + s.alive, 0);
  const inj = [0, 0]; for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.die[i] <= 0 && W.hp[i] < CFG.units[TYPES[W.type[i]]].hp * 0.5) inj[W.side[i]]++;
  present(W, win ? "victory" : "defeat", { why });
  W.result = { injured: inj, win, why, t: +W.t.toFixed(1), lost: [...W.stats.lost], left: [...W.counts], merit: kills + (win ? 100 : 0) + (why === "본진 점령" ? 200 : 0), recruit: Math.round(kills * 0.08 + routedEnemy * 0.5), hash: worldHash(W) };
  event(W, "battle_end", { win, why, t: W.result.t, ally: W.counts[0], enemy: W.counts[1] });
}
function worldHash(W) { let h = 2166136261; const mix = v => { h ^= v; h = Math.imul(h, 16777619); }; mix(W.tick); mix(W.counts[0]); mix(W.counts[1]); mix(W.seed); for (let i = 0; i < W.hi; i++) if (W.alive[i]) { mix(i); mix(Math.round(W.x[i] * 10)); mix(Math.round(W.y[i] * 10)); mix(Math.round(W.hp[i] * 100)); } /* G1.2: 모든 병사·체력까지 섞어 충돌 방지 */ return (h >>> 0).toString(16); }
function runScript(W, s) {
  const S = W.squads.find(q => q.name === s.sq && q.side === 0); if (!S) return;
  const o = { kind: s.o, tx: s.tx, ty: s.ty };
  if (s.o === "flank") { o.target = W.squads.find(q => q.name === s.target); o.partner = W.squads.find(q => q.name === s.partner); }
  issue(W, S, o, "script");
}
// 적(및 성능 시험 아군) 판단: 공개된 규칙만 사용, 몰래 증원 없음
function runAI(W, S) {
  if (S.fled) return; /* 구출된 백성은 피신만 */
  const ai = S.ai || {};
  if (W.t < S.aiNext) return; S.aiNext = W.t + 1 + (S.id % 5) * 0.1;
  const foes = W.squads.filter(q => q.side !== S.side && q.alive);
  if (!foes.length) return;
  let near = null, nd = 1e9; for (const q of foes) { const d = Math.hypot(q.cx - S.cx, q.cy - S.cy); if (d < nd) { nd = d; near = q; } }
  // G1.1 적 대응: 근처(420) 아군 부대가 싸우기 시작하면 경보 → 지원하러 감 (멀리 떨어진 적은 경보를 못 들음 = 각개격파는 여전히 유효)
  let hot = null; if (W.support !== false && S.side === 1 && !ai.holdPos) { for (const f of W.squads) if (f.side === S.side && f !== S && f.alive && (f.engPrev || 0) > 3 && Math.hypot(f.cx - S.cx, f.cy - S.cy) < 420) { hot = f; break; } }
  if (!S.active) { if ((ai.start && W.t >= ai.start) || (ai.trigger && nd < ai.trigger) || nd < (W.def.journey && S.side === 1 ? 190 : 140) || hot) { S.active = true; if (hot) event(W, "enemy_alarm", { sq: S.name, by: hot.name }); } else return; }
  if (S.routed) return;
  if (ai.holdPos && W.def.raid && S.side === 1) { /* 2026-12-02 기습 경비: 장수가 다가오거나 불이 붙기 시작하면 달려와 막는다 */ const H = W.squads.find(q => q.hero && q.alive);
    if (H && (Math.hypot(H.cx - S.cx, H.cy - S.cy) < 240 || W.points.some(p => p.prog > 0 && p.capBy === 0 && Math.hypot(p.x - S.cx, p.y - S.cy) < 420))) { const p = W.points.find(q => q.prog > 0 && q.capBy === 0); issue(W, S, { kind: "charge", tx: p && Math.hypot(H.cx - p.x, H.cy - p.y) < 90 ? p.x : H.cx, ty: p && Math.hypot(H.cx - p.x, H.cy - p.y) < 90 ? p.y : H.cy }, "ai"); return; } }
  if (ai.holdPos && ai.guard && (S.side === 0 || ai.lastStand)) { const P = S.post || (S.post = [S.cx, S.cy]); let tg = null, td = 1e9; /* 2026-12-03 아군 수비 장수(한태산): 자리 둘레 190 안의 적은 나가 막고, 없으면 제자리로 (전엔 서 있기만 함) */
    for (const q of foes) { const d = Math.hypot(q.cx - P[0], q.cy - P[1]); if (d < ai.guard && d < td) { td = d; tg = q; } }
    const far = Math.hypot(S.cx - P[0], S.cy - P[1]) > ai.guard * 0.75; /* 자리에서 너무 멀어지면 쫓지 않고 돌아옴 */
    if (tg && !far) { if (S.order.target !== tg.id) issue(W, S, { kind: "attack", target: tg.id }, "ai"); return; }
    if (Math.hypot(S.cx - P[0], S.cy - P[1]) > 30) { if (S.order.tx !== P[0] || S.order.ty !== P[1]) issue(W, S, { kind: "move", tx: P[0], ty: P[1] }, "ai"); return; }
    S.order = { kind: "hold" }; return; } /* 같은 명령을 다시 내리지 않도록 대상·목적지로 비교 */
  if (ai.holdPos) { if (S.order.kind !== "hold") S.order = { kind: "hold" }; return; }
  if (RANGED.has(S.type) || ai.hold) {
    if (RANGED.has(S.type)) { if (nd > CFG.units.archer.range * 0.85) issue(W, S, { kind: "move", tx: S.cx + (near.cx - S.cx) * 0.35, ty: S.cy + (near.cy - S.cy) * 0.35 }, "ai"); else if (S.order.kind !== "hold") S.order = { kind: "hold" }; return; }
    if (nd > 260) return;
  }
  let target = near;
  if (ai.goal && nd > 90) { issue(W, S, { kind: "move", tx: ai.goal[0], ty: ai.goal[1] }, "ai"); return; }
  if (hot && !ai.hunt && (S.engaged || 0) < S.alive * 0.2) { let b = null, bd2 = 1e9; for (const q of foes) { const d2 = Math.hypot(q.cx - hot.cx, q.cy - hot.cy); if (d2 < bd2) { bd2 = d2; b = q; } } if (b) target = b; }
  if (ai.hunt) { const h = foes.filter(q => q.type === ai.hunt); if (h.length) { target = h.reduce((a, b) => Math.hypot(a.cx - S.cx, a.cy - S.cy) < Math.hypot(b.cx - S.cx, b.cy - S.cy) ? a : b); } }
  /* 2026-12-02 적 협공: 적 보병 부대마다 역할(정면·왼쪽 우회·오른쪽 우회·장수 사냥). 정면이 붙잡는 동안 양옆이 돌아 들어와 협공 */
  if (S.side === 1 && W.def.journey && W.def.smart !== false && !(typeof window !== "undefined" && window.__noSmart) && !RANGED.has(S.type) && !S.boss && !ai.hunt) {
    if (S.role === undefined) { W._roleN = (W._roleN || 0) + 1; S.role = ["front", "left", "right", "hero", "front", "left", "right"][(W._roleN - 1) % 7]; }
    const H = W.squads.find(q => q.hero && q.alive);
    if (S.role === "hero" && H && Math.hypot(H.cx - S.cx, H.cy - S.cy) < 520) target = H;
    else if ((S.role === "left" || S.role === "right") && !S.flankDone) { const dx = target.cx - S.cx, dy = target.cy - S.cy, dd = Math.hypot(dx, dy) || 1, sg = S.role === "left" ? 1 : -1;
      const px = Math.max(30, Math.min(720, target.cx - dy / dd * 120 * sg - dx / dd * 10)), py = target.cy + dx / dd * 120 * sg - dy / dd * 10;
      if (dd > 110 && Math.hypot(px - S.cx, py - S.cy) > 55) { issue(W, S, { kind: "move", tx: px, ty: py }, "ai"); return; } S.flankDone = true; issue(W, S, { kind: "charge", tx: target.cx, ty: target.cy }, "ai"); return; }
  }
  const d = Math.hypot(target.cx - S.cx, target.cy - S.cy);
  if (MOUNTED.has(S.type) && d < 220 && !S.charging) issue(W, S, { kind: "charge", tx: target.cx, ty: target.cy }, "ai");
  else if (!S.charging && (S.engaged < S.alive * 0.3)) issue(W, S, { kind: "move", tx: target.cx, ty: target.cy }, "ai");
}
