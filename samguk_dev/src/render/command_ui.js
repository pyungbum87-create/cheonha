// =====================================================================
// 4-1. G1.1 지휘 화면: 깃발·미리보기·원형 전술 메뉴 (위층 캔버스)
// =====================================================================
const UI = { sel: [], hintStep: 0, hintT: 0, g: null, radial: null, slow: false, autoCam: true, manualZoom: false, pings: [], fbT: 0, preview: null };
// 조작 옵션 (기기에 저장, 비교 시험용)
const OPT_DEF = { menuMode: "both", longMs: 350, flagR: 28, groupLayout: "keep", slowMode: "button", edgePan: false, showHit: false, match: "C",
  radialLayout: "five", stripMode: "one", flagMode: "auto", stratView: "slow", reserveMode: "manual", focus: false };
let OPT = Object.assign({}, OPT_DEF);
try { const o = Save.get("sgtd_cg12_opt"); if (o) { const j = JSON.parse(o); if (!j.v2) { j.match = "C"; j.v2 = 1; } OPT = Object.assign(OPT, j); } } catch (e) {} // G1.2.1: 지피티 결정으로 상성 C 기본 (예전 저장값도 C로 이전)
/** 불타는 지형 그리기 (불화살 계책·끓는 기름). 시간 순서: 불화살이 날아와 꽂힘(예고 동안) → 1.2초에 걸쳐 번짐 → 타는 동안 깜빡이는 불길·땅을 비추는 불빛·바람 따라 흐르는 연기·불티 → 끝 2.5초 사그라들며 그을린 자국.
 *  불길은 아래쪽(앞)이 나중에 그려지게 줄 세우고, 크기·프레임·좌우를 하나씩 달리해 도장 찍은 느낌을 없앤다 */
class FireFx {
  static WIND = 0.35; /* 연기가 옆으로 흐르는 정도 */
  static DK = new Map();
  /** 연기 그림을 한 번만 어둡게 칠해 둠(전장 연기는 회갈색) — 매 프레임 filter를 쓰지 않으려고 */
  static dark(im) { if (!im) return null; let d = FireFx.DK.get(im); if (d) return d; d = document.createElement("canvas"); d.width = im.width; d.height = im.height; const g = d.getContext("2d"); g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(52,44,38,.5)"; g.fillRect(0, 0, d.width, d.height); FireFx.DK.set(im, d); return d; }
  static seed(z) { if (z.fx) return z.fx; let s = (z.x * 13 + z.y * 7) | 0; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const fl = []; for (let k = 0; k < 9; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.78; fl.push({ ox: Math.cos(a) * d, oy: Math.sin(a) * d * 0.7, s: 0.55 + r() * 0.55, f: (r() * 4) | 0, ph: r() * 6.28, flip: r() < 0.5, dl: r() * 0.8 }); }
    fl.sort((a, b) => a.oy - b.oy); const ar = []; for (let k = 0; k < 10; k++) ar.push({ ox: (r() - 0.5) * 1.4, oy: (r() - 0.5) * 0.9, t: r() * 0.7, sx: (r() - 0.5) * 120 });
    return z.fx = { fl, ar }; }
  static draw(c, W, z, now) {
    const F = FireFx.seed(z), [hx, hy] = w2s(z.x, z.y), Z = cam.z, R = z.r * Z, T = now / 1000;
    if (W.t < z.at) { FireFx.arrows(c, W, z, F, hx, hy, R, Z); return; }
    const age = W.t - z.at, left = z.at + z.burn - W.t, grow = Math.min(1, age / 1.2), I = Math.max(0, Math.min(grow, left / 2.5)), fl = 0.88 + 0.12 * Math.sin(T * 11 + z.x) * Math.sin(T * 7.3);
    c.save();
    { const g = c.createRadialGradient(hx, hy, 0, hx, hy, R); g.addColorStop(0, `rgba(28,16,8,${0.42 * grow})`); g.addColorStop(0.7, `rgba(40,24,12,${0.22 * grow})`); g.addColorStop(1, "rgba(40,24,12,0)"); /* 그을린 땅 (불이 꺼져도 남음) */
      c.fillStyle = g; c.beginPath(); c.ellipse(hx, hy, R, R * 0.7, 0, 0, 6.283); c.fill(); }
    if (I > 0.01) { c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(hx, hy - R * 0.1, 0, hx, hy - R * 0.1, R * 1.25); g.addColorStop(0, `rgba(255,130,40,${0.26 * I * fl})`); g.addColorStop(1, "rgba(255,90,20,0)"); /* 둘레 병사·땅을 비추는 불빛 */
      c.fillStyle = g; c.beginPath(); c.ellipse(hx, hy - R * 0.1, R * 1.25, R * 0.95, 0, 0, 6.283); c.fill(); c.globalCompositeOperation = "source-over"; }
    for (const f of F.fl) { const e = Math.max(0, Math.min(1, (age - f.dl) / 0.6)) * Math.min(1, left / (1.2 + f.dl * 1.5)); if (e <= 0.02) continue; const fi = bioImg("f_fire" + (1 + ((((now / 85) | 0) + f.f) % 4))); if (!fi) continue;
      const fh = 40 * Z * f.s * (0.45 + 0.55 * e) * (1 + 0.1 * Math.sin(T * 9 + f.ph)), fw = fh * fi.width / fi.height, px = hx + f.ox * R, py = hy + f.oy * R;
      c.globalAlpha = 0.92 * e; if (f.flip) { c.save(); c.translate(px, 0); c.scale(-1, 1); c.drawImage(fi, -fw / 2, py - fh * 0.92, fw, fh); c.restore(); } else c.drawImage(fi, px - fw / 2, py - fh * 0.92, fw, fh); }
    const sm = I * 0.9 + (left < 4 && left > 0 ? 0.25 : 0); /* 꺼질 때 연기가 잠깐 더 짙어짐 */
    for (let k = 0; k < 6; k++) { const ph = (T * 0.22 + k / 6 + z.x * 0.01) % 1, im = FireFx.dark(bioImg("f_smoke" + (1 + (k % 3)))); if (!im || sm <= 0.02) continue; const f = F.fl[k % F.fl.length], s = R * (0.45 + ph * 1.2), up = ph * R * 1.8;
      c.globalAlpha = Math.min(1, ph * 4) * (1 - ph) * 0.95 * Math.min(1, sm); c.drawImage(im, hx + f.ox * R * 0.7 + up * FireFx.WIND + Math.sin(ph * 4 + k) * R * 0.08 - s / 2, hy + f.oy * R - R * 0.15 - up - s / 2, s, s); }
    { const em = bioImg("f_embers"); if (em && I > 0.05) for (let k = 0; k < 2; k++) { const ph = (T * 0.55 + k * 0.5) % 1, es = R * 0.7; c.globalAlpha = (1 - ph) * I; c.drawImage(em, hx + (k ? 0.25 : -0.2) * R + ph * R * 0.3 * FireFx.WIND * 2 - es / 2, hy - R * 0.3 - ph * R * 0.9 - es / 2, es, es); } }
    c.restore(); }
  /* 예고 동안: 쏜 쪽(판 아래 = 우리, 위 = 적)에서 불화살이 포물선으로 날아와 꽂힌다 */
  static arrows(c, W, z, F, hx, hy, R, Z) { const w = z.warn || 1.5, p0 = 1 - (z.at - W.t) / w; if (p0 < 0) return; const dir = z.y < W.FH / 2 ? 1 : -1;
    c.save(); c.lineCap = "round";
    for (const a of F.ar) { const p = (p0 - a.t) / 0.45; if (p < 0) continue; const tx = hx + a.ox * R, ty = hy + a.oy * R;
      if (p >= 1) { c.globalAlpha = 0.9; c.fillStyle = "#ffb040"; c.beginPath(); c.arc(tx, ty, 2.6 * Z, 0, 6.283); c.fill(); continue; } /* 꽂힌 불씨 */
      const sx = tx + a.sx * Z, sy = ty + dir * 300 * Z, P = q => [sx + (tx - sx) * q, sy + (ty - sy) * q - Math.sin(q * Math.PI) * 110 * Z], [x1, y1] = P(p), [x0, y0] = P(Math.max(0, p - 0.12));
      c.globalAlpha = 0.5; c.strokeStyle = "#ff7a20"; c.lineWidth = 2.2 * Z; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.globalAlpha = 1; c.fillStyle = "#ffe08a"; c.beginPath(); c.arc(x1, y1, 2.4 * Z, 0, 6.283); c.fill(); }
    c.restore(); }
}
function saveOpt() { OPT.v2 = 1; try { Save.set("sgtd_cg12_opt", JSON.stringify(OPT)); } catch (e) {} }
function applyMatch() { if (MATCH_SETS[OPT.match]) CFG.matchup = JSON.parse(JSON.stringify(MATCH_SETS[OPT.match])); CFG.archerFocus = OPT.focus ? 3 : 1; }
// 처음 쓰는 사람 안내: 끌기·길게 누르기를 몇 번 썼는지 기기에 저장 (익숙해지면 팁이 사라짐)
let LEARN = { drag: 0, radial: 0, multi: 0 };
try { const l = Save.get("sgtd_cg12_learn"); if (l) LEARN = Object.assign(LEARN, JSON.parse(l)); } catch (e) {}
function saveLearn() { try { Save.set("sgtd_cg12_learn", JSON.stringify(LEARN)); } catch (e) {} }
// 조작 기록 (검수 기준: 오입력·취소·화면 이동 충돌·반응 시간)
let CTL;
function resetCtl() { CTL = { cmd: { drag: 0, tap: 0, radialTap: 0, radialDrag: 0, radialAim: 0, strip: 0 }, touches: 0, lastCmdTouch: 0, perCmd: [], lat: [], fixes: 0, emptyTap: 0, menuOpen: 0, menuCancel: 0, pinchCancel: 0, uiDropCancel: 0, panConflict: 0, pans: 0, pinches: 0, slowSec: 0, lastBySq: {}, lockBlocked: 0, ambig: 0, overview: 0, stratSec: 0, tipsShown: 0, ev: {} }; }
resetCtl();
function fbMark(e) { let t = e && e.timeStamp; const now = performance.now(); if (!(t > 0) || t > now + 50 || now - t > 2000) t = now; if (!UI.fbT) UI.fbT = t; }

const RAD5 = [["charge", "돌격", -90], ["flank", "측면", -18], ["retreat", "후퇴", 54], ["rally", "집결", 126], ["defend", "방어", 198]];
const RAD4 = [["charge", "돌격", -90], ["flank", "측면", 0], ["retreat", "후퇴", 90], ["defend", "방어", 180], ["rally", "집결", null]];
function radItems() { return OPT.radialLayout === "four" ? RAD4 : RAD5; }
function corpsCount(list) { return new Set(list.map(q => q.corps)).size; }
// G1.2: 군단 하나 = 「재정비」(제자리 전투 대형), 여러 군단 = 「집결」(지정한 곳에 모임)
function radName(k, name, list) { return k === "rally" ? (corpsCount(list) > 1 ? "집결" : "재정비") : name; }
function radPos(R, ang) { return ang === null ? [R.cx, R.cy] : [R.cx + Math.cos(ang * Math.PI / 180) * RR, R.cy + Math.sin(ang * Math.PI / 180) * RR]; }
const RR = 76, RB = 29; // 전술 메뉴 반지름, 버튼 반지름 (지름 58px ≥ 44px)
const TNAME = { shield: "방", spear: "창", archer: "궁", cavalry: "기" };

function aliveCorps() { return W.corps.filter(c => corpsAlive(W, c) > 0); }
function selSquads() { const out = []; for (const cid of UI.sel) { const C = W.corps[cid]; if (!C) continue; for (const id of C.squads) { const q = W.squads[id]; if (q.alive) out.push(q); } } return out; }
function corpsSquads(cid) { return W.corps[cid].squads.map(i => W.squads[i]).filter(q => q.alive); }
function cleanSel() { UI.sel = UI.sel.filter(c => W.corps[c] && corpsAlive(W, W.corps[c]) > 0); }
function centroid(list) { let x = 0, y = 0, n = 0; for (const q of list) { x += q.cx * q.alive; y += q.cy * q.alive; n += q.alive; } return n ? [x / n, y / n] : [375, 700]; }
function cdRing(b, cd) { if (!b) return; cd = cd || 0; if (cd > (b._last || 0) + 0.01) b._max = cd; b._last = cd; const p = cd > 0 && b._max > 0 ? Math.round((1 - cd / b._max) * 50) * 2 : 100; if (b._p !== p) { b._p = p; b.style.setProperty("--p", p + "%"); } } /* 2026-12-04 A안: 재사용 대기 둥근 고리 */
function fwidth(S) { const f = formation(S); return [f.cols * f.sp, f.rows * f.sp]; }

// 화면 좌표의 부대 찾기: 깃발 반경(옵션) 또는 진형 몸통 안
function hitSquad(x, y, side) {
  if (side === 0) { const p = pickAlly(x, y); return p.best; }
  let best = null, bd = OPT.flagR;
  for (const S of W.squads) { if (!S.alive || S.side !== side || !S._flag) continue; const d = Math.hypot(S._flag[0] - x, S._flag[1] - y); if (d < bd) { bd = d; best = S; } }
  if (best) return best;
  const [wx, wy] = s2w(x, y), m = 8 / cam.z;
  for (const S of W.squads) { if (!S.alive || S.side !== side) continue; const [fw, fh] = fwidth(S), rx = wx - S.cx, ry = wy - S.cy, fwd = rx * S.fx + ry * S.fy, lat = -rx * S.fy + ry * S.fx;
    if (Math.abs(lat) < fw / 2 + m && Math.abs(fwd) < fh / 2 + m) return S; }
  return null;
}
// 아군 군단 고르기: 깃발 거리 + 진형 몸통 + 이미 선택된 군단 우선. 점수가 비슷한 군단이 둘 이상이면 모호함
function pickAlly(x, y) {
  const [wx, wy] = s2w(x, y), m = 8 / cam.z, sc = {};
  for (const S of W.squads) {
    if (!S.alive || S.side !== 0 || S.hero || S.guard) continue; let v = 1e9;
    if (S._flag) { const d = Math.hypot(S._flag[0] - x, S._flag[1] - y); if (d < OPT.flagR) v = d; }
    const [fw, fh] = fwidth(S), rx = wx - S.cx, ry = wy - S.cy, fwd = rx * S.fx + ry * S.fy, lat = -rx * S.fy + ry * S.fx;
    if (Math.abs(lat) < fw / 2 + m && Math.abs(fwd) < fh / 2 + m) v = Math.min(v, OPT.flagR * 0.75 + Math.hypot(lat, fwd) * cam.z * 0.05);
    if (v >= 1e9) continue; if (UI.sel.includes(S.corps)) v -= 12;
    if (!sc[S.corps] || v < sc[S.corps].v) sc[S.corps] = { v, S };
  }
  const c = Object.values(sc).sort((a, b) => a.v - b.v);
  const L = c.length ? corpsLeader(W, W.corps[c[0].S.corps]) : null;
  return { best: c.length ? c[0].S : null, cands: c.map(o => o.S.corps), amb: c.length >= 2 && c[1].v - c[0].v < 8 && !UI.sel.includes(c[0].S.corps), leader: L };
}
function showPick(x, y, cands) {
  const el = $("#pick"); CTL.ambig++;
  el.innerHTML = `<div class="pt">어느 군단?</div>` + cands.slice(0, 4).map(c => `<button data-pc="${c}">${W.corps[c].name} <small>${corpsAlive(W, W.corps[c]).toLocaleString()}</small></button>`).join("");
  el.style.display = "block"; const r = el.getBoundingClientRect();
  el.style.left = Math.max(6, Math.min(SW - r.width - 6, x - r.width / 2)) + "px"; el.style.top = Math.max(topH + 4, Math.min(SH - botH - r.height - 4, y - r.height - 24)) + "px";
}
function hidePick() { $("#pick").style.display = "none"; }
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
// ---- 그리기 ----
const BOSSUI = [], CORPSE = { list: [], last: null, wid: null };
function DN(n, w) { const ww = w || (typeof W !== "undefined" ? W : null); return Math.round(n * ((ww && ww.def && ww.def.dm) || 1)); } /* 화면 1명 = 표시 dm명 (3장부터) */
function memberCenter(W, S) { let x = 0, y = 0, n = 0; for (const m of S.members) { if (!W.alive[m] || W.die[m] > 0) continue; x += W.x[m]; y += W.y[m]; if (++n >= 40) break; } return n ? [x / n, y / n] : [S.cx, S.cy]; }
function drawOverlay(W) {
  const c = ov; c.setTransform(OD, 0, 0, OD, 0, 0); c.clearRect(0, 0, SW, SH);
  const selSet = new Set(UI.sel), now = performance.now();
  drawWeather(c, W, now); // 시간·날씨 (render/weather.js)
  drawPxFx(c, now); // 큰 타격 효과 (render/pixel_fx.js)
  if (W.rescueP) { const R0 = W.rescueP, cw = SW, ch = SH; let [rx, ry] = w2s(R0.x, R0.y); const pul = 0.5 + 0.5 * Math.sin(performance.now() / 180); /* 구출 대상: 초록 고리 + 남은 시간, 화면 밖이면 가장자리 화살표 */
    c.save(); const off = rx < 20 || rx > cw - 20 || ry < topH + 20 || ry > ch - 150; /* 2026-12-04: 위 유리판 아래로 */
    if (!off) { c.strokeStyle = `rgba(110,240,140,${0.55 + 0.4 * pul})`; c.lineWidth = 3; c.beginPath(); c.arc(rx, ry - 6, 16 + 4 * pul, 0, 6.3); c.stroke(); }
    c.font = "bold 13px sans-serif"; const tw0 = c.measureText("구출! " + R0.name + " 00초").width / 2 + 6, ax = Math.max(tw0, Math.min(cw - tw0, rx)), ay = Math.max(topH + 36, Math.min(ch - 170, ry - 40)); c.textAlign = "center"; c.lineWidth = 4; c.strokeStyle = "rgba(0,0,0,.75)"; c.fillStyle = "#8ff0a4";
    const tx = "구출! " + R0.name + " " + Math.ceil(R0.left) + "초"; c.fillText(tx, ax, ay);
    if (off) { const an = Math.atan2(ry - ay, rx - ax); c.translate(ax + Math.cos(an) * 14, ay + 20 + Math.max(0, Math.sin(an)) * 14); c.rotate(an); c.fillStyle = "#8ff0a4"; c.beginPath(); c.moveTo(10, 0); c.lineTo(-6, -7); c.lineTo(-6, 7); c.closePath(); c.fill(); }
    c.restore(); }
  if (W.hazards) for (const z of W.hazards) if (z.burn) FireFx.draw(c, W, z, now); /* 2026-12-06 사장님 "불화살 연기 자연스럽게": 불화살 → 번짐 → 연기·불티 → 사그라듦 */
  if (W.capP) for (const p of W.capP) { const [px, py] = w2s(p.x, p.y), R = p.r * cam.z; /* 점령 거점: 점선 원 + 진행 호 */
    c.save(); c.lineWidth = 3; c.setLineDash([6, 6]); c.strokeStyle = p.f >= 1 ? "rgba(120,220,140,.8)" : "rgba(255,220,120,.6)"; c.beginPath(); c.ellipse(px, py, R, R * 0.7, 0, 0, 6.3); c.stroke(); c.setLineDash([]);
    if (p.f > 0 && p.f < 1) { c.strokeStyle = "#8ff0a4"; c.lineWidth = 5; c.beginPath(); c.ellipse(px, py, R, R * 0.7, 0, -1.57, -1.57 + 6.28 * p.f); c.stroke(); }
    c.font = "bold 13px sans-serif"; c.textAlign = "center"; c.lineWidth = 4; c.strokeStyle = "rgba(0,0,0,.75)"; c.fillStyle = p.f >= 1 ? "#8ff0a4" : "#ffe08a"; const tx = p.name + (p.f >= 1 ? " 봉쇄" : " " + Math.round(p.f * 100) + "%"); c.fillText(tx, px, py - R * 0.7 - 6); c.restore(); }
  if (W.gaugeList) W.gaugeList.forEach((G, k) => { const [gx, gy] = w2s(G.x, G.y), R = G.r * cam.z, g = Math.max(0, G.v) / 100; // 거점 게이지 (2-5, 4장 전선 등)
    c.save(); c.strokeStyle = g > 0.35 ? "rgba(255,210,90,.55)" : "rgba(255,80,60,.75)"; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.ellipse(gx, gy, R, R * 0.6, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    const n = W.gaugeList.length, bw = n > 1 ? 104 : 160, bx = n > 1 ? SW / 2 - (n * (bw + 8)) / 2 + k * (bw + 8) + 4 : SW / 2 - bw / 2, by = topH + (W.heroI !== undefined ? 34 : 6); /* 2026-12-05: 장수 체력 유리판과 겹치지 않게 그 아래로 */ c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(bx - 2, by - 2, bw + 4, 14); c.fillStyle = g > 0.35 ? "#e8b84a" : "#e0503a"; c.fillRect(bx, by, bw * g, 10);
    c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText(`${G.name} ${Math.round(g * 100)}%`, bx + bw / 2, by + 28); c.restore(); });
  if (W.def.journey && !W.def.raid) drawLeaves(c, W, now);
  { const RC = []; /* 동료 이름표가 겹치면 이름 있는 장수·높은 등급부터 보이고 나머지는 숨김 */ const GL = W.squads.filter(S => S.guard && S.alive).sort((a, b) => ((GSK[b.compRef.name] ? 10 : 0) + (b.compRef.lv || 1)) - ((GSK[a.compRef.name] ? 10 : 0) + (a.compRef.lv || 1)));
  const far = cam.z < 1.6, many = GL.length > 4; /* 2026-12-04 병력 많을 때: 멀리 보면 이름 있는 장수·★동료만, 4명 넘으면 Lv 빼고 이름만 */
  for (const S of GL) { if (far && !GSK[S.compRef.name] && compTier(S.compRef.lv || 1) < 2) continue; const m = S.members.find(j => W.alive[j] && W.die[j] <= 0); if (m === undefined) continue; const [gx, gy] = w2s(W.x[m], W.y[m]); c.font = "bold 10px sans-serif"; c.textAlign = "center"; c.lineWidth = 3; c.strokeStyle = "#000"; const tr = compTier(S.compRef.lv || 1), lb = `${tr === 2 ? "★" : ""}${S.compRef.disp || S.compRef.name}${many ? "" : " Lv" + S.compRef.lv}`, lw = c.measureText(lb).width + 4; if (RC.some(r => Math.abs(r[0] - gx) < (r[1] + lw) / 2 && Math.abs(r[2] - gy) < 12)) continue; RC.push([gx, lw, gy]); c.fillStyle = ["#cfe3ff", "#f2c48a", "#ffe066"][tr]; c.fillText(lb, gx, gy + 16); } }
  for (const S of W.squads) if (S.label && S.alive && !S.hidden && (S.officer || !(S.skin && W.def.journey && !W.def.ch))) { /* 새 그림 인물은 깃발 글자로 대신 */ const m = S.members.find(j => W.alive[j] && W.die[j] <= 0); if (m === undefined) continue; const [gx, gy] = w2s(W.x[m], W.y[m]); c.font = "bold 11px sans-serif"; c.textAlign = "center"; c.lineWidth = 3; c.strokeStyle = "#000"; c.fillStyle = "#ffcbbb"; c.fillText(S.label, gx, gy - 30); }
  if (W.def.raid && W.heroI !== undefined) { const [hx, hy] = w2s(W.x[W.heroI], W.y[W.heroI]), g = c.createRadialGradient(hx, hy, 50 * cam.z, hx, hy, 200 * cam.z); g.addColorStop(0, "rgba(4,8,22,0)"); g.addColorStop(1, "rgba(4,8,22,0.85)"); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
    for (const p of W.points) { const [px, py] = w2s(p.x, p.y); if (p.owner === 0) { const g2 = c.createRadialGradient(px, py, 0, px, py, 110 * cam.z); g2.addColorStop(0, "rgba(255,140,50,0.45)"); g2.addColorStop(1, "rgba(255,140,50,0)"); c.fillStyle = g2; c.fillRect(px - 120 * cam.z, py - 120 * cam.z, 240 * cam.z, 240 * cam.z); } else if (!TWR.ok) { c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillStyle = "#ffd27a"; c.fillText(p.name, px, py - 30 * cam.z); } } }
  if (W.pro && W.pro.st >= 6) { const [ex, ey] = w2s(W.x[W.heroI] || 375, W.FH - 60); if (ey < SH - botH) { c.font = "bold 22px sans-serif"; c.textAlign = "center"; c.fillStyle = "#ffe08a"; c.strokeStyle = "#000"; c.lineWidth = 4; c.fillText("▼ 탈출 ▼", ex, ey); } else { c.font = "bold 16px sans-serif"; c.textAlign = "center"; c.fillStyle = "#ffe08a"; c.fillText("▼ 남쪽으로 탈출 ▼", SW / 2, SH - botH - 120); } }
  if (W.heroI !== undefined) { // M1: 베기 궤적·주인공 체력·연타
    for (let k = HSL.length - 1; k >= 0; k--) { const H = HSL[k], p = (now - H.t0) / (H.wave ? 450 : 170); if (p >= 1) { HSL.splice(k, 1); continue; } const [hx, hy] = w2s(H.x, H.y), R = (H.wave ? 70 * (0.3 + p) : H.big ? 30 : 26) * cam.z;
      if (FXI.slash1) { const a = 1 - p * p; if (H.wave) { fxDraw(c, "spin", hx, hy, R * 2.6, p * 2, a); fxDraw(c, "shock", hx, hy, R * 3.2, 0, a * 0.8); } else if (H.big) fxDraw(c, "slash2", hx + Math.cos(H.a) * R * 0.6, hy + Math.sin(H.a) * R * 0.6, R * 2.6, H.a - 0.6, a); else fxDraw(c, "slash1", hx + Math.cos(H.a) * R * 0.7, hy + Math.sin(H.a) * R * 0.7, R * 2.4, H.a - Math.PI / 2 + (H.n % 2 ? 0 : Math.PI), a); continue; }
      c.lineCap = "round"; c.strokeStyle = H.wave ? `rgba(255,215,120,${1 - p})` : H.big ? `rgba(255,220,140,${0.95 - p})` : `rgba(255,255,255,${0.9 - p})`; c.lineWidth = (H.big ? 7 : 5) * (1 - p * 0.5);
      c.beginPath(); if (H.wave || H.big) c.arc(hx, hy, R, 0, 6.283 * Math.min(1, p * 1.8)); else c.arc(hx, hy, R, H.a - 1.2, H.a - 1.2 + 2.4 * Math.min(1, p * 1.8)); c.stroke(); }
    if (W.def.defend) for (const p of W.points) if (p.owner === 0 && p.capBy === 1 && p.prog > 0.4 && now - (UI.wellWarn || 0) > 5000) { UI.wellWarn = now; showBanner(`${p.name}이 넘어간다! 돌아가 막아라`); SFX.play("warn"); buzz(40); } // 방어전 경고
    { const pa = Math.max(0, 1 - (now - PERF.t) / 600) * 0.22; if (pa > 0.01) { c.fillStyle = `rgba(80,150,255,${pa})`; c.fillRect(0, 0, SW, SH); } }
    for (let k = BWARN.length - 1; k >= 0; k--) { const B = BWARN[k], p = (now - B.t0) / B.dur; if (p >= 1) { BWARN.splice(k, 1); continue; } const [bx, by] = w2s(B.x, B.y), R = B.r * cam.z; // 적장 예고: 붉은 원이 안쪽부터 차오름
      if (W.alive[B.bi]) { const [ex, ey] = w2s(W.x[B.bi], W.y[B.bi] - 70); c.font = "bold 26px sans-serif"; c.textAlign = "center"; c.lineWidth = 4; c.strokeStyle = "#000"; c.fillStyle = "#ff5a2a"; c.fillText("!", ex, ey); } }
    { const hp0 = W.alive[W.heroI] ? W.hp[W.heroI] : 0; if (HURT.W !== W) { HURT.W = W; HURT.hp = hp0; } if (hp0 < HURT.hp - 0.5) { const big = HURT.hp - hp0 > 8; HURT.t = now; HURT.big = big; SFX.play("hurt"); if (big) { shake(160, 5); } } HURT.hp = hp0; // 주인공 피격: 화면 가장자리 붉게
      const ha = Math.max(0, 1 - (now - HURT.t) / 380) * (HURT.big ? 0.55 : 0.32) + (hp0 < CFG.units.hero.hp * 0.3 ? 0.12 + 0.06 * Math.sin(now / 160) : 0); if (ha > 0.01) { const vg = c.createRadialGradient(SW / 2, SH / 2, Math.min(SW, SH) * 0.35, SW / 2, SH / 2, Math.max(SW, SH) * 0.7); vg.addColorStop(0, "rgba(200,0,0,0)"); vg.addColorStop(1, `rgba(200,0,0,${ha})`); c.fillStyle = vg; c.fillRect(0, 0, SW, SH); } }
    for (let k = DUST.length - 1; k >= 0; k--) { const F = DUST[k], p = (now - F.t0) / F.dur; if (p >= 1) { DUST.splice(k, 1); continue; } const [fx, fy] = w2s(F.x, F.y); decDraw(c, F.k, fx, fy - p * 10 * cam.z, (F.w0 + (F.w1 - F.w0) * p) * cam.z, 0.9 * (1 - p)); }
    skfxDraw(c, now); /* 장수 기술 효과 그림 */
    if (W.def.duel) { const hb = $("#heavyBtn"); if (hb) hb.style.setProperty("--cd", Math.min(1, (W.heavyCd || 0) / 5).toFixed(2)); } /* 강타 재사용 대기 */
    for (let k = OFX.length - 1; k >= 0; k--) { const F = OFX[k], p = (now - F.t0) / F.dur; if (p >= 1) { OFX.splice(k, 1); continue; } const [fx, fy] = w2s(F.x, F.y); fxDraw(c, F.k, fx, fy, (F.w0 + (F.w1 - F.w0) * p) * cam.z, F.rot, 1 - p * p); }
    for (let k = DNUM.length - 1; k >= 0; k--) { const D = DNUM[k], p = (now - D.t0) / 650; if (p >= 1) { DNUM.splice(k, 1); continue; } if (!D.v) continue; const [nx, ny] = w2s(D.x, D.y); const sz = (D.big ? 20 : 15) * (p < 0.15 ? 1 + (0.15 - p) * 4 : 1);
      c.font = `bold ${sz | 0}px sans-serif`; c.textAlign = "center"; c.lineWidth = 3; c.strokeStyle = `rgba(0,0,0,${1 - p})`; c.fillStyle = D.big ? `rgba(255,190,70,${1 - p})` : `rgba(255,255,255,${1 - p})`; const yy = ny - p * 26; c.fillText(D.v, nx + D.dx, yy); }
    const hi = W.heroI, U = CFG.units.hero, hp = W.alive[hi] ? Math.max(0, W.hp[hi] / U.hp) : 0;
    { const y = topH + 4, rr = (x, yy, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, yy, w, h, r) : c.rect(x, yy, w, h); }; /* 2026-12-04 A안: 유리판 위 장수 체력 */
      rr(10, y, 186, 24, 12); c.fillStyle = "rgba(20,23,28,.8)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 1; c.stroke();
      c.font = "bold 12px sans-serif"; c.textAlign = "left"; c.fillStyle = "#f4f1ea"; c.fillText("나", 20, y + 16.5);
      rr(38, y + 9, 148, 6, 3); c.fillStyle = "rgba(255,255,255,.14)"; c.fill(); if (hp > 0) { rr(38, y + 9, Math.max(6, 148 * hp), 6, 3); c.fillStyle = hp < 0.3 ? "#e0675c" : "#7fd18b"; c.fill(); }
      if (W.def.duel) { const B = W.squads.find(q => q.boss), m = B && B.members[0], f = m !== undefined && W.alive[m] && W.die[m] <= 0 ? Math.max(0, W.hp[m] / ((W.hpStart || [1, 1])[1] || 1)) : 0, x0 = SW - 196; /* 일기토: 오른쪽 위 적장 체력 */
        rr(x0, y, 186, 24, 12); c.fillStyle = "rgba(40,16,14,.85)"; c.fill(); c.strokeStyle = "rgba(255,140,120,.25)"; c.stroke(); c.textAlign = "right"; c.fillStyle = "#ffd2c4"; c.fillText(String(B ? B.label || "적장" : "적장").slice(0, 4), SW - 20, y + 16.5);
        rr(x0 + 10, y + 9, 120, 6, 3); c.fillStyle = "rgba(255,255,255,.14)"; c.fill(); if (f > 0) { rr(x0 + 10 + 120 * (1 - Math.min(1, f)), y + 9, Math.max(6, 120 * Math.min(1, f)), 6, 3); c.fillStyle = "#e0442c"; c.fill(); } } }
    if (now - HUDC.t > 1600) HUDC.combo = 0;
    if (HUDC.combo >= 3) { c.font = `900 ${Math.min(40, 22 + HUDC.combo / 2)}px sans-serif`; c.lineWidth = 5; c.strokeStyle = "#000"; c.fillStyle = HUDC.combo >= 30 ? "#ff9a3a" : "#ffe08a"; c.fillText(`${HUDC.combo}`, 14, topH + 66); c.font = "bold 12px sans-serif"; c.lineWidth = 3; c.fillStyle = "#fff"; c.fillText("연타", 16, topH + 82); }
    { const cb = $("#cryBtn"), cc = W.cryCd > 0, ccs = cc ? String(Math.ceil(W.cryCd)) : ""; if (cb && cb._c !== ccs) { cb._c = ccs; cb.classList.toggle("cool", cc); cb.dataset.cd = ccs; } cdRing(cb, W.cryCd); }
    { const db = $("#dodgeBtn"), cool = W.dodgeCd > 0, cs = cool ? String(Math.ceil(W.dodgeCd)) : ""; if (db && db._c !== cs) { db._c = cs; db.classList.toggle("cool", cool); db.dataset.cd = cs; } cdRing(db, W.dodgeCd); } cdRing($("#formBtn"), W.formCd);
    const mb = $("#musouBtn"); if (mb) { const mv = W.musou | 0; if (mb._v !== mv) { mb._v = mv; mb.classList.toggle("ready", mv >= 100); mb.style.setProperty("--mv", Math.min(100, mv) + "%"); mb.firstChild.textContent = mv >= 100 ? "무쌍!" : "무쌍"; } }
    if (JOY.on) { c.globalAlpha = 0.5; c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.arc(JOY.ox, JOY.oy, 50, 0, 6.283); c.stroke(); const dx = JOY.x - JOY.ox, dy = JOY.y - JOY.oy, d = Math.hypot(dx, dy), k = d > 50 ? 50 / d : 1; c.fillStyle = "#fff"; c.beginPath(); c.arc(JOY.ox + dx * k, JOY.oy + dy * k, 20, 0, 6.283); c.fill(); c.globalAlpha = 1; }
  }
  for (const B of BOSSUI) { c.fillStyle = "#000a"; c.fillRect(B.x - 26, B.y - 3, 52, 6); c.fillStyle = "#e0442c"; c.fillRect(B.x - 25, B.y - 2, 50 * B.f, 4);
    c.font = "bold 11px sans-serif"; c.textAlign = "center"; c.fillStyle = "#ffd2c4"; c.strokeStyle = "#000"; c.lineWidth = 3; c.fillText("적장 " + B.name, B.x, B.y - 7); }
  BOSSUI.length = 0;
  const g = UI.g, pv = UI.preview;
  // G1.2 R01: 축소하면 하위 부대 깃발·경로를 군단 하나로 묶어 표시 (최대 5개)
  const agg = OPT.flagMode === "corps" || (OPT.flagMode === "auto" && cam.zf < 1.25);
  UI.agg = agg;
  const CI = []; // 군단 정보 (화면 좌표)
  for (const C of W.corps) {
    const sq = C.squads.map(i => W.squads[i]).filter(q => q.alive); if (!sq.length) { C._flag = null; continue; }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0, mx = 0, my = 0, tx = 0, ty = 0, tn = 0;
    for (const q of sq) { const h = Math.max(...fwidth(q)) / 2; x0 = Math.min(x0, q.cx - h); x1 = Math.max(x1, q.cx + h); y0 = Math.min(y0, q.cy - h); y1 = Math.max(y1, q.cy + h); mx += q.cx * q.alive; my += q.cy * q.alive; n += q.alive;
      const o = q.order; if (o.tx !== undefined && (o.kind === "move" || o.kind === "charge" || o.kind === "attack" || o.kind === "flank" || o.kind === "retreat")) { tx += o.tx; ty += o.ty; tn++; } }
    const L = corpsLeader(W, C), [ax, ay] = w2s(x0, y0), [bx, by] = w2s(x1, y1);
    CI.push({ C, sq, n, L, box: [ax, ay, bx, by], c: w2s(mx / n, my / n), tgt: tn ? w2s(tx / tn, ty / tn) : null, kind: L.order.kind });
  }
  UI.selN = 0; for (const S of W.squads) if (S.alive && S.side === 0 && selSet.has(S.corps)) UI.selN++;
  // G1.2 R04: 전략 지휘 강조 (전술 모드에서). 병사는 어둡게, 군단 경계·병력·사기·경로·목표를 크게
  const strat = OPT.stratView === "always" || (OPT.stratView === "slow" && (UI.slow || (OPT.slowMode === "radial" && !!UI.radial))); /* 2026-12-02: 무쌍·완벽한 회피·적장 격파 때의 짧은 연출 슬로에는 안 켬 — 적 부대마다 네모칸이 0.5초 번쩍이던 원인 */
  if (strat) {
    c.fillStyle = "rgba(6,10,16,.42)"; c.fillRect(0, topH, SW, SH - topH - botH);
    for (const S of W.squads) { if (!S.alive || S.side !== 1 || S.hidden) continue; const [fw, fh] = fwidth(S), h = Math.max(fw, fh) / 2 * cam.z, [sx, sy] = w2s(S.cx, S.cy); c.strokeStyle = "rgba(230,120,80,.75)"; c.fillStyle = "rgba(200,100,60,.12)"; c.lineWidth = 1.5; c.beginPath(); c.rect(sx - h, sy - h * 0.6, h * 2, h * 1.2); c.fill(); c.stroke(); }
    for (const I of CI) { const [ax, ay, bx, by] = I.box, sel = selSet.has(I.C.id);
      c.fillStyle = sel ? "rgba(227,182,83,.14)" : "rgba(79,134,198,.14)"; c.strokeStyle = sel ? "#e3b653" : "rgba(143,185,234,.9)"; c.lineWidth = 2; c.beginPath(); c.rect(ax - 4, ay - 4, bx - ax + 8, by - ay + 8); c.fill(); c.stroke();
      if (I.tgt) { c.strokeStyle = I.kind === "attack" || I.kind === "charge" ? "#ff9a70" : "#9fd0ff"; c.lineWidth = 3; c.beginPath(); c.moveTo(I.c[0], I.c[1]); c.lineTo(I.tgt[0], I.tgt[1]); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(I.tgt[0] - 7, I.tgt[1] - 7); c.lineTo(I.tgt[0] + 7, I.tgt[1] + 7); c.moveTo(I.tgt[0] + 7, I.tgt[1] - 7); c.lineTo(I.tgt[0] - 7, I.tgt[1] + 7); c.stroke(); }
      const mor = corpsMorale(I.C); c.fillStyle = "rgba(0,0,0,.65)"; c.fillRect(ax - 4, by + 6, 64, 6); c.fillStyle = mor < 15 ? "#ff6b5b" : mor < 30 ? "#ffd36b" : "#7fd38a"; c.fillRect(ax - 4, by + 6, 64 * mor / 100, 6);
      c.fillStyle = "#e9ecef"; c.font = "bold 13px sans-serif"; c.textAlign = "left"; c.fillText(`${I.C.name} ${I.n.toLocaleString()} · ${ORDER_NAME[I.kind] || ""}`, ax - 4, by + 26); }
  }
  // 선택 테두리 + 주문 경로
  if (agg) {
    for (const I of CI) { if (!selSet.has(I.C.id) || strat) continue; const [ax, ay, bx, by] = I.box; c.strokeStyle = "#e3b653"; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.rect(ax - 5, ay - 5, bx - ax + 10, by - ay + 10); c.stroke(); c.setLineDash([]);
      if (I.tgt) { c.strokeStyle = I.kind === "attack" || I.kind === "charge" ? "rgba(255,150,110,.7)" : "rgba(143,185,234,.7)"; c.setLineDash([4, 6]); c.lineWidth = 2.5; c.beginPath(); c.moveTo(I.c[0], I.c[1]); c.lineTo(I.tgt[0], I.tgt[1]); c.stroke(); c.setLineDash([]); } }
  } else for (const S of W.squads) {
    if (!S.alive || S.side !== 0 || !selSet.has(S.corps)) continue;
    const [sx, sy] = w2s(S.cx, S.cy), [fw, fh] = fwidth(S);
    if (UI.selN <= 4) { c.save(); c.translate(sx, sy); c.rotate(Math.atan2(S.fx, -S.fy)); c.strokeStyle = "#e3b653"; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, Math.max(16, fw * cam.z / 2 + 7), Math.max(12, fh * cam.z / 2 + 7), 0, 0, 6.3); c.stroke(); c.restore(); }
    const o = S.order;
    if (o.tx !== undefined && (o.kind === "move" || o.kind === "charge" || o.kind === "attack" || o.kind === "flank" || o.kind === "retreat")) { const [tx, ty] = w2s(o.tx, o.ty); c.strokeStyle = o.kind === "attack" || o.kind === "charge" ? "rgba(255,150,110,.55)" : "rgba(143,185,234,.55)"; c.setLineDash([4, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(tx, ty); c.stroke(); c.setLineDash([]); }
  }
  // 깃발
  const drawFlag = (sx, sy, big, col, label, n, mor, extra, key, side) => {
    const fy = sy, fw = big ? 30 : 18, fhh = big ? 17 : 11, F = [sx + fw / 2 - 2, fy + fhh / 2];
    const pressed = g && g.key === key, sel = side === 0 && extra.sel;
    if (pressed || sel) { c.fillStyle = pressed ? "rgba(227,182,83,.45)" : "rgba(227,182,83,.18)"; c.beginPath(); c.arc(F[0], F[1], pressed ? 24 : 18, 0, 6.3); c.fill(); }
    if (pv && pv.attack && pv.attack.id === key) { c.strokeStyle = "#ff8a6a"; c.lineWidth = 3; c.beginPath(); c.arc(F[0], F[1], 22, 0, 6.3); c.stroke(); }
    c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(sx - 1, fy, 2, fhh + 9);
    const tg = UII.tag[side === 0 ? "a" : "e"][pressed || sel ? 1 : 0];
    if (tg && tg.complete && tg.naturalWidth) { const tw = big ? 44 : 34, th = tw * tg.naturalHeight / tg.naturalWidth; c.drawImage(tg, sx - 3, fy - 2, tw, th); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = big ? "bold 10px sans-serif" : "bold 8px sans-serif"; c.shadowColor = "#000"; c.shadowBlur = 3; c.fillText(label, sx - 3 + tw / 2, fy - 2 + th * (big ? 0.66 : 0.68)); c.shadowBlur = 0; c.textAlign = "left"; }
    else { c.fillStyle = col; c.beginPath(); c.moveTo(sx, fy); c.lineTo(sx + fw, fy + 3); c.lineTo(sx + fw - 2, fy + fhh); c.lineTo(sx, fy + fhh - 2); c.fill();
    c.fillStyle = "#fff"; c.textAlign = "left"; c.font = big ? "bold 11px sans-serif" : "bold 9px sans-serif"; c.fillText(label, sx + 3, fy + (big ? 12 : 9)); }
    if (big) { c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(sx - 14, fy - 9, 44, 5); c.fillStyle = mor < 15 ? "#ff6b5b" : mor < 30 ? "#ffd36b" : "#7fd38a"; c.fillRect(sx - 14, fy - 9, 44 * mor / 100, 5);
      c.fillStyle = "#e9ecef"; c.font = "bold 11px sans-serif"; c.fillText(DN(n).toLocaleString(), sx + fw + 3, fy + 12);
      if (extra.routed) { c.fillStyle = "#ff8a7a"; c.fillText("붕괴", sx + fw + 3, fy + 1); } else if (extra.defend) { c.fillStyle = "#cfe3ff"; c.fillText("방어", sx + fw + 3, fy + 1); } }
    if (OPT.showHit) { c.strokeStyle = side === 0 ? "rgba(120,200,255,.6)" : "rgba(255,160,120,.6)"; c.lineWidth = 1; c.beginPath(); c.arc(F[0], F[1], OPT.flagR, 0, 6.3); c.stroke(); }
    return F;
  };
  for (const S of W.squads) {
    if (S.alive === 0 || S.hidden) { S._flag = null; continue; } /* 숲 속 복병은 깃발도 숨김 */
    if (S.side === 1 && !S.boss) { const mc = memberCenter(W, S), [sx, sy] = w2s(mc[0], mc[1]), /* 적 깃발은 실제 병사들 가운데에 */ fh = fwidth(S)[1] * cam.z, tall = S.skin && W.def.journey && !W.def.ch ? (S.big ? 64 : 46) * cam.z + 8 : 0; S._flag = drawFlag(sx, sy - Math.max(24, fh / 2 + 22, tall), true, S.officer ? "#d89a2a" : "#c8653a", S.officer ? S.officer.name : S.skin === "thug" ? "불" : S.skin === "bandit" ? "도" : S.skin === "brute" ? "덩" : TNAME[S.type], S.alive, S.morale, { routed: S.routed, defend: S.order.kind === "defend" }, S.id, 1); continue; }
    S._flag = null;
  }
  const FP = [], spot = (x, y) => { for (let k = 0; k < 4 && FP.some(p => Math.abs(p[0] - x) < 44 && Math.abs(p[1] - y) < 22); k++) x += (k % 2 ? -1 : 1) * 46 * (k + 1); FP.push([x, y]); return x; }; /* 아군 깃발끼리 겹치면 옆으로 비킴 */
  for (const I of CI) {
    const C = I.C, sel = selSet.has(C.id), mor = corpsMorale(C);
    if (agg) { // 군단 깃발 하나: 군단 중심 위
      const [ax, ay, bx] = I.box; const fy0 = Math.max(topH + 14, ay - 26), F = drawFlag(spot(I.c[0], fy0), fy0, true, "#c8402f", C.name, I.n, mor, { sel, routed: I.L.routed, defend: I.kind === "defend" }, "c" + C.id, 0);
      C._flag = F; I.L._flag = F;
    } else { // 확대: 부대마다 깃발 (군단장 부대는 크게). 지휘는 여전히 군단 단위
      for (const S of I.sq) { const [sx, sy] = w2s(S.cx, S.cy), fh = fwidth(S)[1] * cam.z, big = S === I.L;
        const fy1 = sy - Math.max(24, fh / 2 + (big ? 22 : 14)), F = drawFlag(spot(sx, fy1), fy1, big, "#c8402f", big ? C.name : TNAME[S.type], I.n, mor, { sel, routed: S.routed, defend: S.order.kind === "defend" }, big ? "c" + C.id : "s" + S.id, 0);
        S._flag = F; if (big) C._flag = F; }
    }
  }
  // 끌기 미리보기: 경로 + 도착 진형 유령 (축소 시 군단마다 선 하나·유령 하나)
  if (pv && pv.targets) {
    if (agg) {
      const byC = {}; for (const t of pv.targets) (byC[t[0].corps] = byC[t[0].corps] || []).push(t);
      for (const k in byC) { const ts = byC[k], f = ts[0][3], rx = -f[1], ry = f[0]; let a = 0, b = 0, n = 0, l0 = 1e9, l1 = -1e9, d0 = 1e9, d1 = -1e9, tx = 0, ty = 0;
        for (const [S, x, y] of ts) { a += S.cx * S.alive; b += S.cy * S.alive; n += S.alive; tx += x * S.alive; ty += y * S.alive; const [fw, fh] = fwidth(S), lat = x * rx + y * ry, fwd = x * f[0] + y * f[1]; l0 = Math.min(l0, lat - fw / 2); l1 = Math.max(l1, lat + fw / 2); d0 = Math.min(d0, fwd - fh / 2); d1 = Math.max(d1, fwd + fh / 2); }
        const [sa, sb] = w2s(a / n, b / n), [ea, eb] = w2s(tx / n, ty / n);
        c.strokeStyle = "#9fd0ff"; c.lineWidth = 3; c.beginPath(); c.moveTo(sa, sb); c.lineTo(ea, eb); c.stroke();
        const corner = (l, d) => w2s(rx * l + f[0] * d, ry * l + f[1] * d), P4 = [corner(l0, d0), corner(l1, d0), corner(l1, d1), corner(l0, d1)];
        c.fillStyle = "rgba(159,208,255,.16)"; c.strokeStyle = "rgba(159,208,255,.9)"; c.lineWidth = 2; c.beginPath(); c.moveTo(...P4[0]); for (let q = 1; q < 4; q++) c.lineTo(...P4[q]); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#e9ecef"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillText(W.corps[k].name, ea, eb + 4); }
    } else for (const [S, tx, ty, f] of pv.targets) {
      const [a, b] = w2s(S.cx, S.cy), [d, e] = w2s(tx, ty);
      const many = pv.targets.length > 4;
      c.strokeStyle = many ? "rgba(159,208,255,.5)" : "#9fd0ff"; c.lineWidth = many ? 1.5 : 3; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke();
      const [fw, fh] = fwidth(S), rx = -f[1], ry = f[0], hw = fw * cam.z / 2, hh = fh * cam.z / 2;
      c.fillStyle = many ? "rgba(159,208,255,.07)" : "rgba(159,208,255,.18)"; c.strokeStyle = "rgba(159,208,255,.85)"; c.lineWidth = 1.5; c.beginPath();
      c.moveTo(d + rx * hw + f[0] * hh, e + ry * hw + f[1] * hh); c.lineTo(d - rx * hw + f[0] * hh, e - ry * hw + f[1] * hh); c.lineTo(d - rx * hw - f[0] * hh, e - ry * hw - f[1] * hh); c.lineTo(d + rx * hw - f[0] * hh, e + ry * hw - f[1] * hh); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "#cfe8ff"; c.beginPath(); c.moveTo(d + f[0] * (hh + 10), e + f[1] * (hh + 10)); c.lineTo(d + f[0] * hh + rx * 6, e + f[1] * hh + ry * 6); c.lineTo(d + f[0] * hh - rx * 6, e + f[1] * hh - ry * 6); c.fill();
    }
  }
  if (pv && pv.attack) { const [ex, ey] = w2s(pv.attack.cx, pv.attack.cy); c.strokeStyle = "#ff8a6a"; c.lineWidth = 3; const done = new Set(); for (const S of pv.list) { if (agg) { if (done.has(S.corps)) continue; done.add(S.corps); const I = CI.find(q => q.C.id === S.corps); if (!I) continue; c.beginPath(); c.moveTo(I.c[0], I.c[1]); c.lineTo(ex, ey); c.stroke(); } else { const [a, b] = w2s(S.cx, S.cy); c.beginPath(); c.moveTo(a, b); c.lineTo(ex, ey); c.stroke(); } } }
  if (g && g.type === "flagDrag" && Math.hypot(g.lx - g.x0, g.ly - g.y0) < 24) { c.fillStyle = "rgba(255,200,150,.9)"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillText("제자리에 놓으면 취소", g.x0, g.y0 + 42); }
  if (pv && pv.cancel) { c.fillStyle = "rgba(255,120,100,.9)"; c.font = "bold 13px sans-serif"; c.textAlign = "center"; c.fillText("여기서 놓으면 취소", pv.cancel[0], pv.cancel[1] - 30); }
  if (UI.pick) { c.fillStyle = "rgba(227,182,83,.95)"; c.font = "bold 15px sans-serif"; c.textAlign = "center"; c.fillText("집결할 곳을 누르세요 (깃발을 누르면 취소)", SW / 2, topH + 60 + Math.sin(now / 200) * 3); }
  // 명령 확인 표시 (누른 곳에 퍼지는 원)
  UI.pings = UI.pings.filter(p => now - p.t < 600);
  for (const p of UI.pings) { const k = (now - p.t) / 600, [x, y] = w2s(p.x, p.y); c.strokeStyle = p.c; c.globalAlpha = 1 - k; c.lineWidth = 3; c.beginPath(); c.arc(x, y, (8 + 26 * k) * (p.r || 1), 0, 6.3); c.stroke(); c.globalAlpha = 1; }
  drawRadial(c);
  drawCoach(c);
}
function corpsMorale(C) { let m = 0, n = 0; for (const id of C.squads) { const q = W.squads[id]; if (q.alive) { m += q.morale * q.alive; n += q.alive; } } return n ? m / n : 0; }
function radialPreview(R) { // 겨누는 중인 전술의 예상 목표
  const list = R.list.filter(q => q.alive); if (!R.hi || !list.length) return null;
  if (R.hi === "charge") { if (R.aim) { const E = hitSquad(R.aim.x, R.aim.y, 1); return { kind: "charge", to: E ? [E.cx, E.cy] : s2w(R.aim.x, R.aim.y), E }; } const E = autoTarget(list); return E ? { kind: "charge", to: [E.cx, E.cy], E } : null; }
  if (R.hi === "flank") { const pl = flankPlan(list, R.aim); if (!pl) return null; const sl = flankSlots(pl.E); return { kind: "flank", E: pl.E, A: pl.A, B: pl.B, sl }; }
  if (R.hi === "rally" && R.aim) return { kind: "rally", to: s2w(R.aim.x, R.aim.y) };
  return null;
}
function drawRadial(c) {
  const R = UI.radial; if (!R) return;
  c.fillStyle = "rgba(5,8,12,.38)"; c.fillRect(0, topH, SW, SH - topH - botH);
  const pr = radialPreview(R);
  if (pr) { c.lineWidth = 3; c.setLineDash([6, 5]);
    if (pr.kind === "charge" || pr.kind === "rally") { c.strokeStyle = pr.kind === "rally" ? "#e3b653" : "#ffb35c"; const [ex, ey] = w2s(pr.to[0], pr.to[1]); for (const S of R.list) { if (!S.alive) continue; const [a, b] = w2s(S.cx, S.cy); c.beginPath(); c.moveTo(a, b); c.lineTo(ex, ey); c.stroke(); } }
    else { c.strokeStyle = "#e3b653"; const [la, lb] = [pr.A.reduce((x, y) => x.alive >= y.alive ? x : y), pr.B.reduce((x, y) => x.alive >= y.alive ? x : y)], d = (Q, k) => Math.hypot(Q.cx - pr.sl[k][0], Q.cy - pr.sl[k][1]), sa = d(la, 0) + d(lb, 1) <= d(la, 1) + d(lb, 0) ? 0 : 1;
      for (const [grp, k] of [[pr.A, sa], [pr.B, 1 - sa]]) { const [ex, ey] = w2s(pr.sl[k][0], pr.sl[k][1]); for (const S of grp) { const [a, b] = w2s(S.cx, S.cy); c.beginPath(); c.moveTo(a, b); c.lineTo(ex, ey); c.stroke(); } } }
    c.setLineDash([]); if (pr.E) { const [ex, ey] = w2s(pr.E.cx, pr.E.cy); c.strokeStyle = "#ff8a6a"; c.lineWidth = 3; c.beginPath(); c.arc(ex, ey, 26, 0, 6.3); c.stroke(); }
  }
  if (R.aim) { c.strokeStyle = "rgba(255,220,150,.9)"; c.lineWidth = 2; c.beginPath(); c.moveTo(R.cx, R.cy); c.lineTo(R.aim.x, R.aim.y); c.stroke(); c.beginPath(); c.arc(R.aim.x, R.aim.y, 10, 0, 6.3); c.stroke(); }
  if (Math.hypot(R.cx - R.fx, R.cy - R.fy) > 4) { c.strokeStyle = "rgba(227,182,83,.5)"; c.lineWidth = 2; c.beginPath(); c.moveTo(R.fx, R.fy); c.lineTo(R.cx, R.cy); c.stroke(); }
  const four = OPT.radialLayout === "four";
  c.textAlign = "center";
  if (!four) { c.fillStyle = "rgba(20,27,34,.85)"; c.beginPath(); c.arc(R.cx, R.cy, 22, 0, 6.3); c.fill(); c.fillStyle = "#9fb0bd"; c.font = "bold 11px sans-serif"; c.fillText(R.label, R.cx, R.cy + 4); }
  else { c.fillStyle = "#cfd8df"; c.font = "bold 12px sans-serif"; c.fillText(R.label, R.cx, R.cy - RR - RB - 8); }
  const lockT = tacticLocked(R.list);
  for (const [k, name, ang] of radItems()) {
    const [bx, by] = radPos(R, ang), ok = R.ok[k] && lockT <= 0, hi = R.hi === k, rb = ang === null ? 26 : RB;
    const st = hi ? 1 : ok ? 0 : 2, wi = UII.wedge[st], bi = UII.btn[st];
    if (ang !== null && wi && wi.complete && wi.naturalWidth) { const w = rb * 3.1, h = w * wi.naturalHeight / wi.naturalWidth * (st === 1 ? 1 : 1); c.save(); c.translate(bx, by); c.rotate((ang + 90) * Math.PI / 180); c.drawImage(wi, -w / 2, -h * 0.55, w, h); c.restore(); }
    else if (bi && bi.complete && bi.naturalWidth) { c.drawImage(bi, bx - rb * 1.1, by - rb * 1.1, rb * 2.2, rb * 2.2); }
    else { c.fillStyle = hi ? "#3a3020" : ok ? "#1a232c" : "#14191e"; c.strokeStyle = hi ? "#e3b653" : ok ? "#4a5a68" : "#2a333c"; c.lineWidth = hi ? 3 : 1.5; c.beginPath(); c.arc(bx, by, rb, 0, 6.3); c.fill(); c.stroke(); }
    c.shadowColor = "#000"; c.shadowBlur = 4;
    c.fillStyle = ok ? (hi ? "#f3e3b8" : "#e9ecef") : "#5b6670"; c.font = `bold ${ang === null ? 13 : 15}px sans-serif`; c.fillText(radName(k, name, R.list), bx, by + 5); c.shadowBlur = 0;
  }
  if (lockT > 0) { c.fillStyle = "#ffd36b"; c.font = "bold 12px sans-serif"; c.fillText(`재정비 ${lockT.toFixed(1)}초`, R.cx, R.cy + RR + RB + 16); }
  else if (R.pressing && (R.hi === "charge" || R.hi === "flank" || (R.hi === "rally" && corpsCount(R.list) > 1)) && !R.aim && OPT.menuMode !== "tap") { c.fillStyle = "#cfd8df"; c.font = "12px sans-serif"; c.fillText(R.hi === "rally" ? "더 끌어서 집결할 곳을 고름" : "더 끌면 목표를 직접 고름", R.cx, R.cy + RR + RB + 16); }
}