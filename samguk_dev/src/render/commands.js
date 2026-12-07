// [commands.js] 명령 처리: 군단 이동·공격·전술 명령과 목표 고르기 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
function nearestEnemyTo(x, y, liveOnly = true) { let b = null, bd = 1e9; for (const E of W.squads) { if (E.side !== 1 || !E.alive || E.hidden || (liveOnly && E.routed)) continue; const d = Math.hypot(E.cx - x, E.cy - y); if (d < bd) { bd = d; b = E; } } return b; }
function clampField(x, y) { return [Math.max(25, Math.min(725, x)), Math.max(60, Math.min(W.FH - 60, y))]; }

// 묶음 이동 목표 분산: 한 점에 몰리지 않게 (현재 모양 유지 또는 전투 대형)
function groupTargets(list, tx, ty, anchor, layout) {
  if (!list.length) return [];
  const [gx, gy] = centroid(list), ax = anchor ? anchor[0] : gx, ay = anchor ? anchor[1] : gy;
  let dx = tx - gx, dy = ty - gy, dl = Math.hypot(dx, dy); if (dl < 20) { const E = nearestEnemyTo(tx, ty); if (E) { dx = E.cx - tx; dy = E.cy - ty; dl = Math.hypot(dx, dy) || 1; } else { dx = 0; dy = -1; dl = 1; } }
  const fx = dx / dl, fy = dy / dl;
  if (list.length === 1) { const [x, y] = clampField(tx, ty); return [[list[0], x, y, [fx, fy]]]; }
  let out;
  if (layout === "line") out = battleLine(list, tx, ty, fx, fy);
  else {
    let mx = 1; for (const q of list) mx = Math.max(mx, Math.hypot(q.cx - ax, q.cy - ay));
    const sc = mx > 320 ? 320 / mx : 1;
    out = list.map(q => [q, tx + (q.cx - ax) * sc, ty + (q.cy - ay) * sc, [fx, fy]]);
  }
  // 겹침 풀기 (진형 크기 기준 최소 간격)
  for (let it = 0; it < 8; it++) for (let a = 0; a < out.length; a++) for (let b = a + 1; b < out.length; b++) {
    const A = out[a], B = out[b], ra = Math.max(...fwidth(A[0])) / 2, rb = Math.max(...fwidth(B[0])) / 2, need = Math.min((ra + rb) * 0.6, 70) + 8; // 병사끼리는 서로 밀어내므로 중심만 떨어뜨림
    let vx = B[1] - A[1], vy = B[2] - A[2], d = Math.hypot(vx, vy); if (d >= need) continue;
    if (d < 0.5) { vx = -fy; vy = fx; d = 1; } const p = (need - d) / 2; vx /= d; vy /= d; A[1] -= vx * p; A[2] -= vy * p; B[1] += vx * p; B[2] += vy * p;
  }
  for (const o of out) { const c = clampField(o[1], o[2]); o[1] = c[0]; o[2] = c[1]; }
  return out;
}
// 전투 대형: 방패 앞줄 → 창 → 궁 뒷줄, 기병은 양 날개
function battleLine(list, tx, ty, fx, fy) {
  const rx = -fy, ry = fx, rows = { shield: [], spear: [], archer: [] }, cav = [];
  for (const q of list) (q.type === "cavalry" ? cav : rows[q.type]).push(q);
  const lat = q => (q.cx - tx) * rx + (q.cy - ty) * ry, out = []; let back = 0, frontW = 0;
  for (const t of ["shield", "spear", "archer"]) {
    const r = rows[t].sort((a, b) => lat(a) - lat(b)); if (!r.length) continue;
    const ws = r.map(q => fwidth(q)), total = ws.reduce((s, w) => s + w[0], 0) + 12 * (r.length - 1), depth = Math.max(...ws.map(w => w[1]));
    if (!out.length) frontW = total;
    let x = -total / 2; r.forEach((q, k) => { const c = x + ws[k][0] / 2; out.push([q, tx + rx * c - fx * (back + depth / 2), ty + ry * c - fy * (back + depth / 2), [fx, fy]]); x += ws[k][0] + 12; });
    back += depth + 16;
  }
  cav.forEach((q, k) => { const sd = k % 2 ? 1 : -1, w = fwidth(q)[0], c = sd * (frontW / 2 + 20 + w / 2 + ((k / 2) | 0) * (w + 12)); out.push([q, tx + rx * c, ty + ry * c, [fx, fy]]); });
  return out;
}

// 명령 보내기: 큐에 넣고 다음 틱 경계에서 적용 (같은 부대의 미적용 명령은 마지막 것만 남김)
function enqueue(cmd) {
  const ids = new Set(cmd.k === "orders" ? cmd.list.map(l => l[0]) : cmd.k === "flank" ? [...cmd.a, ...cmd.b] : []);
  if (ids.size) W.cmdQ = W.cmdQ.filter(c => { if (c.k === "orders") { c.list = c.list.filter(l => !ids.has(l[0])); return c.list.length > 0; } if (c.k === "flank") return ![...c.a, ...c.b].some(i => ids.has(i)); return true; });
  W.cmdQ.push(cmd);
}
function noteCmd(method, list, tx, ty) {
  CTL.cmd[method] = (CTL.cmd[method] || 0) + 1;
  if (method === "drag") LEARN.drag++; else if (method && method.startsWith("radial")) LEARN.radial++; if (corpsCount(list) > 1) LEARN.multi++; saveLearn(); CTL.perCmd.push(CTL.touches - CTL.lastCmdTouch); CTL.lastCmdTouch = CTL.touches;
  let fix = false; for (const q of list) { const p = CTL.lastBySq[q.id]; if (p && W.t - p.t < 1.5 && tx !== undefined && Math.hypot(p.x - tx, p.y - ty) > 80) fix = true; CTL.lastBySq[q.id] = { t: W.t, x: tx, y: ty }; }
  if (fix) CTL.fixes++;
}
function cmdMove(list, tx, ty, anchor, method) {
  const tg = groupTargets(list, tx, ty, anchor, OPT.groupLayout);
  enqueue({ k: "orders", list: tg.map(([q, x, y, f]) => [q.id, { kind: "move", tx: x, ty: y, face: f }]) });
  for (const [, x, y] of tg) UI.pings.push({ x, y, t: performance.now(), c: "#9fd0ff" });
  noteCmd(method, list, tx, ty); hintAfter("move", method); if (method === "tap") tipDrag(list, tx, ty);
}
function cmdAttack(list, E, method) {
  enqueue({ k: "orders", list: list.map(q => [q.id, { kind: "attack", target: E.id }]) });
  UI.pings.push({ x: E.cx, y: E.cy, t: performance.now(), c: "#ff8a6a", r: 1.6 });
  noteCmd(method, list, E.cx, E.cy); hintAfter("attack", method);
}
function tacticLocked(list) { let m = 0; for (const q of list) m = Math.max(m, q.lock); return m; }
// 전술 실행. aim = {x,y} 화면 좌표(끌어서 겨눈 경우), 없으면 자동 목표
function autoTarget(list, aim) {
  if (aim) { const h = hitSquad(aim.x, aim.y, 1); if (h) return h; const [wx, wy] = s2w(aim.x, aim.y); return nearestEnemyTo(wx, wy); }
  const [gx, gy] = centroid(list); return nearestEnemyTo(gx, gy);
}
function flankPlan(list, aim) {
  const E = autoTarget(list, aim); if (!E) return null;
  const selCorps = [...new Set(list.map(q => q.corps))];
  let A, B;
  if (selCorps.length >= 2) { A = list.filter(q => q.corps === selCorps[0] && q.type !== "archer"); B = list.filter(q => q.corps !== selCorps[0] && q.type !== "archer"); }
  else {
    A = list.filter(q => q.type !== "archer"); const [gx, gy] = centroid(A.length ? A : list);
    let bc = null, bd = 1e9; for (const C of aliveCorps()) { if (C.id === selCorps[0]) continue; const sq = corpsSquads(C.id).filter(q => q.type !== "archer" && !q.routed); if (!sq.length) continue; const [cx, cy] = centroid(sq), d = Math.hypot(cx - gx, cy - gy); if (d < bd) { bd = d; bc = sq; } }
    B = bc || [];
  }
  if (!A.length || !B.length) return null;
  return { E, A, B };
}
function canTactic(kind, list) {
  if (!list.length || list.every(q => q.routed && kind !== "retreat")) return false;
  if (kind === "flank") return !!flankPlan(list);
  if (kind === "charge") return !!autoTarget(list);
  return true;
}
function cmdTactic(kind, list, method, aim, pt) {
  if (!list.length) return false;
  if (tacticLocked(list) > 0) { CTL.lockBlocked++; showBanner(`전술 재정비 중 ${tacticLocked(list).toFixed(1)}초`); return false; }
  if (kind === "defend") enqueue({ k: "orders", tag: "defend", list: list.map(q => [q.id, { kind: "defend" }]) });
  else if (kind === "retreat") enqueue({ k: "orders", list: list.map(q => [q.id, { kind: "retreat" }]) });
  else if (kind === "rally") {
    const many = corpsCount(list) > 1;
    let gx, gy;
    if (many) { // 집결: 지정한 곳으로 (겨누기·다음 탭)
      if (aim) [gx, gy] = s2w(aim.x, aim.y); else if (pt) [gx, gy] = pt;
      else { UI.pick = { kind: "rally", list, method }; showBanner("집결할 곳을 누르세요"); return true; }
    } else [gx, gy] = centroid(list); // 재정비: 제자리
    const E = nearestEnemyTo(gx, gy);
    let fx = 0, fy = -1; if (E) { const d = Math.hypot(E.cx - gx, E.cy - gy) || 1; fx = (E.cx - gx) / d; fy = (E.cy - gy) / d; }
    const tg = list.length === 1 ? [[list[0], gx, gy, [fx, fy]]] : battleLine(list, gx, gy, fx, fy);
    for (const o of tg) { const c = clampField(o[1], o[2]); o[1] = c[0]; o[2] = c[1]; UI.pings.push({ x: o[1], y: o[2], t: performance.now(), c: "#e3b653" }); }
    enqueue({ k: "orders", tag: many ? "rally" : "regroup", list: tg.map(([q, x, y, f]) => [q.id, { kind: "move", tx: x, ty: y, face: f }]) });
  }
  else if (kind === "charge") {
    let tx, ty, E = null;
    if (aim) { E = hitSquad(aim.x, aim.y, 1); if (!E) [tx, ty] = s2w(aim.x, aim.y); }
    else E = autoTarget(list);
    if (E) { tx = E.cx; ty = E.cy; }
    if (tx === undefined) return false;
    // 궁병은 돌격 대신 사거리까지 가서 사격. 돌격이 끝나면 목표 부대를 계속 공격
    enqueue({ k: "orders", list: list.map(q => [q.id, q.type === "archer" && E ? { kind: "attack", target: E.id } : { kind: "charge", tx, ty, target: E ? E.id : undefined }]) });
    UI.pings.push({ x: tx, y: ty, t: performance.now(), c: "#ffb35c", r: 1.6 });
  }
  else if (kind === "flank") { const pl = flankPlan(list, aim); if (!pl) { showBanner("포위할 짝 군단이 없습니다"); return false; } enqueue({ k: "flank", a: pl.A.map(q => q.id), b: pl.B.map(q => q.id), e: pl.E.id }); UI.pings.push({ x: pl.E.cx, y: pl.E.cy, t: performance.now(), c: "#e3b653", r: 2 }); }
  noteCmd(method, list); hintAfter("tactic", method, kind); return true;
}