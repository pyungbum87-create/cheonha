// =====================================================================
// 2. 전투 계산 (화면과 완전히 분리: 화질을 바꿔도 결과 동일)
// =====================================================================
CFG.heroTaken = 0.12;
const TYPES = ["shield", "spear", "archer", "cavalry", "hero"];
const MAXU = 26000;
function createWorld(def, seed, opts = {}) {
  const W = {
    def, seed, R: rng(seed), t: 0, tick: 0, dt: 1 / CFG.tickHz, FH: def.FH, over: false, result: null,
    x: new Float32Array(MAXU), y: new Float32Array(MAXU), px: new Float32Array(MAXU), py: new Float32Array(MAXU),
    kx: new Float32Array(MAXU), ky: new Float32Array(MAXU), hin: [0, 0], musou: 0, combo: 0, comboI: 0, comboW: 0, hcd: 0, // M1 주인공
    vb: new Int8Array(MAXU).fill(-1), vetQ: def.vetQ ? JSON.parse(JSON.stringify(def.vetQ)) : null, vbSpawn: [0, 0, 0, 0, 0, 0], // G2: 병사별 생존 승리 횟수(숙련도)
    side: new Uint8Array(MAXU), type: new Uint8Array(MAXU), sq: new Int16Array(MAXU), hp: new Float32Array(MAXU), cd: new Float32Array(MAXU),
    tgt: new Int32Array(MAXU).fill(-1), attOn: new Uint8Array(MAXU), alive: new Uint8Array(MAXU), die: new Float32Array(MAXU), hit: new Float32Array(MAXU), first: new Uint8Array(MAXU), gen: new Uint16Array(MAXU),
    fx: new Float32Array(MAXU), fy: new Float32Array(MAXU), slot: new Int32Array(MAXU),
    hi: 0, free: [], squads: [], arrows: [], fxq: [], log: [], stats: { start: [0, 0], deployed: [0, 0], lost: [0, 0], cmds: {}, morale: [], mismatch: 0, dupGrant: 0, maxAlly: 0, kills: 0, dmg: { arrow: [0, 0], melee: [0, 0] }, hits: { arrow: [0, 0], melee: [0, 0] } },
    reserve: { total: 0, unlocked: 0, deployed: 0, tranches: [], mode: def.reinforce ? def.reinforce.mode : "squads", rIdx: 0 },
    points: [], walls: def.walls || [], script: opts.script || null, scriptIdx: 0, allyAI: !!opts.allyAI, heroBot: opts.heroBot || null, enemyAI: opts.enemyAI !== false, autoReserve: !!opts.autoReserve,
    limit: def.limit || 99999, counts: [0, 0], T: def.time || CFG.battleTime,
    corps: [], cmdQ: [], cmdLog: [], replay: opts.replay || null, replayIdx: 0,
  };
  if (def.point) W.points.push({ kind: "point", id: "P", name: def.point.name || "거점", x: def.point.x, y: def.point.y, owner: 1, prog: 0, capBy: -1 });
  for (const q of def.points || []) W.points.push({ kind: "point", id: q.id, name: q.name, x: q.x, y: q.y, owner: q.owner === 0 ? 0 : 1, prog: 0, capBy: -1, img: q.img, imgB: q.imgB, hold: q.hold, say: q.say }); /* img·hold·say: 난전 목표(식량고·성문·충차) 그림과 차지 시간 */
  if (def.hq) W.points.push({ kind: "hq", x: def.hq.x, y: def.hq.y, owner: 1, prog: 0, capBy: -1 });
  for (const s of def.ally || []) spawnSquad(W, 0, s);
  for (const s of def.enemy || []) spawnSquad(W, 1, s);
  if (def.hero) { const H = spawnSquad(W, 0, { id: "HERO", type: "hero", n: 1, x: def.hero.x, y: def.hero.y, hero: true }); H.hero = true; W.heroS = H.id; W.heroI = H.members[0]; }
  W.stats.start = [W.counts[0], W.counts[1]];
  const total = Math.round((def.reserve || 0) * (opts.adReserve ? 1.1 : 1));
  W.reserve.total = total;
  const share = Math.floor(total * CFG.reserve.share);
  if (def.reservePlan) { let used = 0; def.reservePlan.forEach((r, k) => { const a = k === def.reservePlan.length - 1 ? total - used : Math.floor(total * r.frac); used += a; W.reserve.tranches.push({ amount: a, unlocked: false, by: r.point ? "point" : "time", pid: r.point, at: r.at ?? null }); }); }
  else for (let k = 0; k < 4; k++) W.reserve.tranches.push({ amount: k === 3 ? total - share * 3 : share, unlocked: false, by: k < 3 ? "time" : "point", at: k < 3 ? CFG.reserve.unlockAt[k] : null });
  if (!total) W.reserve.tranches = [];
  event(W, "battle_start", { scn: def.id || def.name, seed, ally: W.counts[0], enemy: W.counts[1], reserve: total });
  g2GenInit(W, def);
  W.field = def.hills || def.cityWall || def.zones ? new BattleField(def) : null; /* 삼국지 천하대결: 언덕 높이·성벽 */
  if (def.fleet) { W.squads[W.heroS].shipKey = "a0"; W.naval = new Fleet(W, def.fleet); } /* 수군전: 병사를 갑판에 태운다 */
  return W;
}
function event(W, type, data) { W.log.push({ t: +W.t.toFixed(2), type, ...data }); }
function allocUnit(W) { if (W.free.length) return W.free.pop(); if (W.hi >= MAXU) return -1; return W.hi++; }
function spawnSquad(W, side, s, enterFromEdge) {
  const id = W.squads.length, U = CFG.units[s.type];
  const S = { id, name: s.id || (side ? "E" : "A") + id, side, type: s.type, ti: TYPES.indexOf(s.type), cx: s.x, cy: s.y, fx: 0, fy: side ? 1 : -1, members: [], n0: s.n,
    order: { kind: "hold" }, morale: CFG.morale.start, lock: 0, lossRing: new Float32Array(100), lossIdx: 0, lossSum: 0, loss15cd: 0, routed: false, safeT: 0,
    noVet: !!(s.hero || s.comp), flankedOnce: false, flankBy: [], flankUntil: 0, boss: s.boss || null, skin: s.skin || null, ai: s.ai || null, aiNext: 0, active: !(s.ai && (s.ai.start || s.ai.trigger)), alive: 0, engaged: 0, charging: 0 };
  W.squads.push(S);
  addMembers(W, S, s.n, enterFromEdge);
  if (S.boss) for (const m of S.members) W.hp[m] *= S.boss.hp || 15; // 적장: 체력 크게
  if (s.morale !== undefined) S.morale = s.morale;
  if (s.hpMul) for (const m of S.members) W.hp[m] *= s.hpMul; S.dmgMul = s.dmgMul || 1; S.big = s.big || 0; S.label = s.label || null; if (s.spdMul) S.spdMul = s.spdMul;
  if (s.comp) { S.guard = true; S.compRef = s.comp; S.spdMul = 42 / U.speed; /* 동료: 주인공(42)과 같은 속도로 함께 다님 */ const lv = s.comp.lv || 1; for (const m of S.members) W.hp[m] *= 3 * (1 + 0.1 * (Math.min(lv, 10) - 1)); } // 동료(이름 있는 장수): 체력 3배 + 레벨: 체력 +10%/레벨, 최대 Lv10
  if (s.ship) S.shipKey = s.ship; if (s.npc) S.npc = true; if (s.officer) S.officer = s.officer; if (s.eskKey) S.eskKey = s.eskKey; if (s.bsk) S.bsk = s.bsk; /* 체형 그림과 별개로 두목 기술은 예전 갈래 */ if (s.eskKeys) S.eskKeys = s.eskKeys; if (s.eskCdMul) S.eskCdMul = s.eskCdMul; if (s.watch) S.watch = true; /* 구경꾼(일기토): 기술에 맞지 않음 */ /* 빌려 쓰는 적 기술(일기토 적장) */ if (side === 0 && !s.hero && !s.comp && !s.npc) assignCorps(W, S, s.corps); // npc = 구출 대상·수레 등 명령할 수 없는 아군
  return S;
}
// 군단: 사람이 직접 다루는 단위 (최대 CFG.maxCorps개). 부대(최대 400명)는 군단 아래 하위 단위
function corpsAlive(W, C) { let n = 0; for (const id of C.squads) n += W.squads[id].alive; return n; }
function assignCorps(W, S, want) {
  let C = want ? W.corps.find(c => c.name === want) : null;
  if (!C && W.corps.length < CFG.maxCorps) { C = { id: W.corps.length, name: (W.corps.length + 1) + "군", type: S.type, squads: [] }; W.corps.push(C); }
  if (!C) { const live = W.corps.filter(c => corpsAlive(W, c) > 0), same = live.filter(c => c.type === S.type), pool = same.length ? same : live.length ? live : W.corps; C = pool.reduce((a, b) => corpsAlive(W, a) <= corpsAlive(W, b) ? a : b); }
  C.squads.push(S.id); S.corps = C.id;
}
function corpsLeader(W, C) { let b = null; for (const id of C.squads) { const q = W.squads[id]; if (q.alive && (!b || q.alive > b.alive)) b = q; } return b; }
function edgeDir(W, S, e) { // 지정(top/left/right/bottom/random)이 없으면 목적지에서 가장 가까운 적 쪽 가장자리(위·왼쪽·오른쪽)
  if (typeof e === "string" && e !== "auto") { if (e === "random") e = ["top", "left", "right"][W.R() * 3 | 0]; S.sy0 = Math.min(W.FH - 60, Math.max(60, S.cy || 0)); return e; }
  if (!S.side) return "bottom";
  const x = S.cx || 375, y = S.cy || 0, c = [["top", y], ["left", x], ["right", 750 - x]].sort((a, b) => a[1] - b[1])[0][0]; S.sy0 = Math.min(W.FH - 60, Math.max(60, y)); return c; }
function addMembers(W, S, n, enterFromEdge) {
  // G1.2 수정: 전사자 칸 번호가 재사용될 때 명단에 같은 번호가 두 번 들어가 병력이 부풀던 문제 → 먼저 살아 있는 자기 병사만 남김
  S.members = S.members.filter((i, k, arr) => W.alive[i] && W.sq[i] === S.id && arr.indexOf(i) === k);
  const U = CFG.units[S.type], base = S.members.length;
  S.alive = base + n;
  const ed = enterFromEdge ? edgeDir(W, S, enterFromEdge) : null; /* 증원이 들어오는 방향: top/left/right/bottom */
  if (ed && S.side === 1 && ed !== "top" && W.t > 1) W.fxq.push({ k: "tip", text: "⚠ " + { left: "왼쪽", right: "오른쪽", bottom: "뒤쪽" }[ed] + "에서 적 증원!" }); /* 예고 신호 */
  for (let k = 0; k < n; k++) {
    const i = allocUnit(W); if (i < 0) break;
    W.side[i] = S.side; W.type[i] = S.ti; W.sq[i] = S.id; W.hp[i] = U.hp;
    if (S.side === 0 && W.vetQ && !S.noVet) { let q = W.vetQ[S.type]; if (!q || !q.length) { q = null; for (const k in W.vetQ) if (W.vetQ[k].length) { q = W.vetQ[k]; break; } } // 병종이 어긋나면 남은 병사에서 채움
      const b = q ? q.pop() : -1; W.vb[i] = b; if (b >= 0) W.vbSpawn[b]++; if (b >= 5) { W.hp[i] *= 1.3; S.morale = Math.min(100, S.morale + 5 / Math.max(1, n)); } else if (b >= 2) W.hp[i] *= 1.15; } // 숙련 +15%, 정예 +30%·사기 +5. 남는 칸 없음 = 임시 병력(-1, 귀환 안 함)
    else W.vb[i] = -1;
    W.cd[i] = W.R() * U.cd; W.tgt[i] = -1; W.alive[i] = 1; W.die[i] = 0; W.hit[i] = 0; W.first[i] = 1; W.gen[i]++; W.kx[i] = 0; W.ky[i] = 0;
    S.members.push(i); W.slot[i] = base + k;
    const p = slotPos(W, S, base + k);
    W.x[i] = p[0] + (W.R() - 0.5) * 3; W.y[i] = p[1] + (W.R() - 0.5) * 3;
    if (ed) { const row = (k / 40 | 0) * 6, j = W.R() * 60;
      if (ed === "top") W.y[i] = -30 - j - row; else if (ed === "bottom") W.y[i] = W.FH + 30 + j + row;
      else { W.x[i] = ed === "left" ? 6 + W.R() * 14 : 744 - W.R() * 14; W.y[i] = S.sy0 + (W.R() - 0.5) * 70 + row * 0.5; } } W.px[i] = W.x[i]; W.py[i] = W.y[i];
    W.fx[i] = S.fx; W.fy[i] = S.fy;
    W.counts[S.side]++;
  }
}
function formation(S) {
  const n = Math.max(1, S.alive), sp = CFG.spacing * (S.order.kind === "defend" ? CFG.orders.defendSpacing : 1) * (MOUNTED.has(S.type) ? 1.35 : 1);
  const cols = Math.max(1, Math.round(Math.sqrt(n * (S.fAsp || aspectFor(n))))), rows = Math.ceil(n / cols); /* S.fAsp: 진형(sim/formations.js) */
  return { sp, cols, rows };
}
function aspectFor(n) { const A = CFG.formAspect; if (!A) return CFG.aspect; const k = Math.max(0, Math.min(1, (n - A.from) / (A.to - A.from))); return A.base + (A.min - A.base) * k; }
function slotPos(W, S, k, n) {
  const f = formation(S), cols = n !== undefined ? Math.max(1, Math.round(Math.sqrt(Math.max(1, n) * (S.fAsp || aspectFor(Math.max(1, n)))))) : f.cols, rows = Math.ceil(Math.max(1, n || S.alive) / cols);
  const c = k % cols, r = (k / cols) | 0, lx = (c - (cols - 1) / 2) * f.sp, ly = (r - (rows - 1) / 2) * f.sp + Math.abs(lx) * (S.fBend || 0); /* fBend: 쐐기(양끝 뒤로)·학 날개(양끝 앞으로) */
  const rx = -S.fy, ry = S.fx; // 오른쪽 방향
  return [S.cx + rx * lx - S.fx * ly, S.cy + ry * lx - S.fy * ly];
}
function rebuildMembers(W, S) {
  S.members = S.members.filter(i => W.alive[i] && W.sq[i] === S.id);
  // 앞줄을 채우도록 현재 앞쪽 거리 순으로 다시 배치
  S.members.sort((a, b) => ((W.x[a] - S.cx) * S.fx + (W.y[a] - S.cy) * S.fy < (W.x[b] - S.cx) * S.fx + (W.y[b] - S.cy) * S.fy) ? 1 : -1);
  S.members.forEach((i, k) => W.slot[i] = k);
  S.alive = S.members.length;
}
// 공간 격자
const CELL = 24;
function buildGrid(W) {
  const gw = Math.ceil(800 / CELL) + 2, gh = Math.ceil((W.FH + 200) / CELL) + 2;
  if (!W.grid || W.grid.length < gw * gh) { W.grid = new Int32Array(gw * gh); W.gnext = new Int32Array(MAXU); }
  W.gw = gw; W.gh = gh; W.grid.fill(-1, 0, gw * gh);
  for (let i = 0; i < W.hi; i++) {
    if (!W.alive[i]) continue;
    let cx = ((W.x[i] + 25) / CELL) | 0, cy = ((W.y[i] + 100) / CELL) | 0;
    cx = cx < 0 ? 0 : cx >= gw ? gw - 1 : cx; cy = cy < 0 ? 0 : cy >= gh ? gh - 1 : cy;
    const c = cy * gw + cx; W.gnext[i] = W.grid[c]; W.grid[c] = i;
  }
}
function nearestEnemy(W, i, R) {
  const gw = W.gw, gh = W.gh, x = W.x[i], y = W.y[i], s = W.side[i];
  const cx = ((x + 25) / CELL) | 0, cy = ((y + 100) / CELL) | 0, rc = Math.ceil(R / CELL);
  let best = -1, bd = R * R;
  /* 2026-12-06 사장님 "병력이 몰리면 멈춘다": 전엔 반경 안 칸(최대 9×9)을 전부 뒤져 난전에서 한 틱 수십만 번 비교 → 가운데 칸부터 바깥 고리로 넓혀 가다가,
     찾은 적이 다음 고리보다 가까우면 멈춤(결과는 같은 "가장 가까운 적") */
  for (let k = 0; k <= rc; k++) {
    for (let oy = -k; oy <= k; oy++) { const yy = cy + oy; if (yy < 0 || yy >= gh) continue; const edge = oy === -k || oy === k;
      for (let ox = -k; ox <= k; ox += edge ? 1 : 2 * k || 1) { const xx = cx + ox; if (xx < 0 || xx >= gw) continue;
        for (let j = W.grid[yy * gw + xx]; j !== -1; j = W.gnext[j]) { if (W.side[j] === s || W.die[j] > 0) continue; const dx = W.x[j] - x, dy = W.y[j] - y, d = dx * dx + dy * dy; if (d < bd || (d === bd && j < best)) { bd = d; best = j; } } } }
    if (best >= 0 && bd <= (k * CELL) * (k * CELL)) break; }
  return best;
}
function squadSpeed(S) { const U = CFG.units[S.type]; let v = (S.grpCap && (ORD.RUSH.has(S.order.kind))) ? Math.min(U.speed, S.grpCap) : U.speed; if (S.order.kind === "charge") v *= CFG.orders.chargeSpeed; if (S.morale < CFG.morale.waver) v *= 0.8; if (S.order.kind === "retreat") v *= 1.1; return v * (S.spdMul || 1); }
function eff(S) { return CFG.morale.effBase + CFG.morale.effPer * S.morale; }
function addMorale(W, S, d, why) { const m0 = S.morale; S.morale = Math.max(0, Math.min(100, S.morale + d)); if (Math.abs(d) >= 5) W.stats.morale.push({ t: +W.t.toFixed(1), sq: S.name, d, why }); if (S.side === 0 && d > 0 && m0 < 75 && S.morale >= 75) present(W, "morale_rise", { why }); }
// G1.2 연출 이벤트: 전투 계산과 분리된 이름표. 화면(ON_EVENT)이 그림·소리·카메라를 붙임. 같은 틱 같은 종류는 한 번만
const FX_EVENTS = ["captain_slain", "reinforce_arrive", "corps_grow", "formation_change", "morale_rise", "morale_break", "enemy_retreat", "point_capture", "point_lost", "hq_fall", "flank_complete", "victory", "defeat"];
function present(W, type, data) { const key = type + W.tick; if (W._pk === key && type !== "point_capture") return; W._pk = key; event(W, "fx_" + type, data || {}); W.fxq.push({ k: "ev", type, data: data || {} }); }

// 명령 (플레이어·스크립트·AI 공통)
/* 진형은 명령에 따라 저절로 (2026-12-06 사장님·상담: 진형 단추 없애고 지휘 하나로) — 돌격 어린진, 방어 방원진, 측면 학익진, 이동·후퇴 장사진 */
const FORM_BY_ORDER = { charge: "wedge", defend: "round", flank: "wing", flankSide: "wing", move: "column", retreat: "column" };
function autoForm(W, k) { const f = FORM_BY_ORDER[k]; if (!f || !W.def.autoForm || W.form === f || (W.formCd || 0) > 0) return; W.form = f; W.formCd = 2; W.formRe = W.t + 0.6; formApply(W); W.fxq.push({ k: "form", f }); }
function issue(W, S, o, src = "player") {
  if (!S || S.alive === 0) return false;
  if (src === "player" && S.side === 0) autoForm(W, o.kind);
  if (S.routed && o.kind !== "retreat") { if (src === "player") W.fxq.push({ k: "tip", text: (S.label || "부대") + "는 무너져 명령을 듣지 않는다" }); return false; }
  if (S.guard) S.pOrd = src === "player" ? 1 : S.pOrd; // 동료(장수)에게 직접 내린 명령은 끝날 때까지 호위보다 우선
  const k = o.kind, tactic = k !== "move" && k !== "attack" && k !== "hold";
  // G1.1: 이동·공격은 재입력 제한 없음(마지막 명령 우선). 전술만 재사용 제한
  if (src === "player" && tactic && S.lock > 0) { W.fxq.push({ k: "tip", text: "전술 재정비 중 · " + Math.ceil(S.lock) + "초 뒤 가능" }); return false; }
  if (k === "move" || k === "charge") { S.order = { kind: k, tx: o.tx, ty: o.ty, face: o.face };
    // G1.2: 돌격은 목표 부대를 기억했다가 돌격이 끝나면 그 부대를 계속 공격 (예전엔 제자리 대기 → 화살에 서서 맞음)
    if (k === "charge") { let tg = o.target !== undefined ? W.squads[o.target] : null; if (!tg) { let bd = 90; for (const E of W.squads) { if (E.side === S.side || !E.alive) continue; const d = Math.hypot(E.cx - o.tx, E.cy - o.ty); if (d < bd) { bd = d; tg = E; } } } if (tg) S.order.target = tg.id; } S.charging = k === "charge" ? 1 : 0; S.chargeT = 0; if (k === "charge") S.members.forEach(i => W.first[i] = 1); }
  else if (k === "attack") { const E = W.squads[o.target]; if (!E || !E.alive) return false; S.order = { kind: "attack", target: E.id, tx: E.cx, ty: E.cy }; S.charging = 0; }
  else if (k === "defend") { S.order = { kind: "defend" }; }
  else if (k === "retreat") { S.order = { kind: "retreat", tx: S.cx + (W.R() - 0.5) * 60, ty: S.side ? 120 : W.FH - 110 }; S.safeT = 0; }
  else if (k === "flank") {
    const E = o.target, P = o.partner; if (!E || !P || E.alive === 0 || P.alive === 0) return false;
    const plan = flankSlots(E), d = (Q, k) => Math.hypot(Q.cx - plan[k][0], Q.cy - plan[k][1]);
    const sS = d(S, 0) + d(P, 1) <= d(S, 1) + d(P, 0) ? 0 : 1; // 가까운 쪽 측면으로 (길이 엇갈리지 않게)
    S.order = { kind: "flank", target: E.id, partner: P.id, side: sS, tx: plan[sS][0], ty: plan[sS][1], arrived: false };
    P.order = { kind: "flank", target: E.id, partner: S.id, side: 1 - sS, tx: plan[1 - sS][0], ty: plan[1 - sS][1], arrived: false };
    P.lock = CFG.orders.lock;
  }
  else if (k === "flankSide") { const E = W.squads[o.target]; if (!E || !E.alive) return false; const pl = flankSlots(E); S.order = { kind: "flank", target: E.id, partner: o.partner, side: o.side, tx: pl[o.side][0], ty: pl[o.side][1], arrived: false }; }
  else if (k === "hold") S.order = { kind: "hold" };
  if (tactic || src !== "player") S.lock = CFG.orders.lock;
  if (S.side === 0 && src !== "ai" && k !== "flankSide") { W.stats.cmds[k] = (W.stats.cmds[k] || 0) + 1; event(W, "command_issued", { sq: S.name, kind: k, src }); }
  return true;
}
// 큐에 쌓인 플레이어 명령 실행 (재생 시에도 같은 함수)
function applyCmd(W, c) {
  if (c.k === "orders") { for (const [id, o] of c.list) issue(W, W.squads[id], o, c.src || "player");
    { const L = c.list.map(([id]) => W.squads[id]).filter(q => q && q.alive && (ORD.RUSH.has(q.order.kind))); const cap = L.length > 1 ? Math.min(...L.map(q => CFG.units[q.type].speed)) : 0; for (const q of L) q.grpCap = cap; } /* G2: 함께 움직이는 부대는 대열 유지 */ if (c.tag) present(W, "formation_change", { tag: c.tag, n: c.list.length }); }
  else if (c.k === "reserve") deployReserve(W);
  else if (c.k === "gen") g2Activate(W, c.g);
  else if (c.k === "hmove") W.hin = [c.x, c.y];
  else if (HERO_CMDS[c.k]) HERO_CMDS[c.k](W, c); /* 장수 기술은 명령표로 (무쌍·회피·함성) */
  else if (c.k === "gmode") { W.gmode = c.m; for (const S of W.squads) if (S.guard) { S.pOrd = 0; if (c.m === "follow") S.order = { kind: "hold" }; } W.recallT = c.m === "follow" ? W.t + 4 : 0; } // 돌격/따르라 버튼이 이전 직접 명령보다 우선. 따르라 = 4초 동안 무조건 복귀
  else if (c.k === "flank") {
    const E = W.squads[c.e], A = c.a.map(i => W.squads[i]).filter(q => q.alive), B = c.b.map(i => W.squads[i]).filter(q => q.alive);
    if (!E || !E.alive || !A.length || !B.length) return;
    const la = A.reduce((x, y) => x.alive >= y.alive ? x : y), lb = B.reduce((x, y) => x.alive >= y.alive ? x : y);
    for (const q of A) if (q.lock > 0) return;
    for (const q of B) if (q.lock > 0) return;
    const pl = flankSlots(E), d = (Q, k) => Math.hypot(Q.cx - pl[k][0], Q.cy - pl[k][1]), sa = d(la, 0) + d(lb, 1) <= d(la, 1) + d(lb, 0) ? 0 : 1;
    for (const q of A) issue(W, q, { kind: "flankSide", target: E.id, partner: lb.id, side: sa }, "player");
    for (const q of B) issue(W, q, { kind: "flankSide", target: E.id, partner: la.id, side: 1 - sa }, "player");
    W.stats.cmds.flank = (W.stats.cmds.flank || 0) + 1; event(W, "command_issued", { kind: "flank", a: la.name, b: lb.name, target: E.name });
  }
}
function flankSlots(E) { // 적 부대의 양쪽 뒤 모서리 (측면+후방을 동시에 친다)
  const f = formation(E), half = (f.cols * f.sp) / 2 + 30, back = (f.rows * f.sp) / 2 + 45, rx = -E.fy, ry = E.fx;
  return [[E.cx - rx * half - E.fx * back, E.cy - ry * half - E.fy * back], [E.cx + rx * half - E.fx * back, E.cy + ry * half - E.fy * back]];
}

function step(W) {
  if (W.over && !W.finale) return; // 승리 연출 중에는 결과를 고정한 채 화면만 계속 움직임
  // 플레이어 명령은 틱 경계에서만 적용 (같은 시드 + 같은 틱 명령 = 같은 결과)
  if (W.replay) { while (W.replayIdx < W.replay.length && W.replay[W.replayIdx].tick <= W.tick) applyCmd(W, W.replay[W.replayIdx++]); }
  else if (W.cmdQ.length) { for (const c of W.cmdQ) { c.tick = W.tick; W.cmdLog.push(c); applyCmd(W, c); } W.cmdQ.length = 0; }
  g2SpdTick(W); if (W.def.prologue) proStep(W); if (W.def.journey) jStep(W); runStageEvents(W); if (W.def.journey) { if (W.def.ext) { PassiveSkills.tick(W); Schemes.tick(W); } namedSkillsTick(W); eskTick(W); } else runCompanionSkills(W); officerTick(W); // 판 중간 사건 · 장수 스킬 자동 발동
  for (const S of W.squads) if (S.alive && S.flankUntil > W.t) S.morale = Math.max(0, S.morale - (CFG.orders.flankedDrain || 4) * W.dt); // G2: 포위당하면 사기 지속 하락
  for (const S of W.squads) if (S.boss && S.alive) S.morale = 100; // 적장은 도망치지 않음
  if (W.field) W.field.tick(W);
  if (W.naval) W.naval.tick(W);
  if (W.def.ext && !W.extInit) ExtBattle.init(W); /* 전략 화면 장수 능력치·사기 반영 */
  if (W.def.duel) DuelStage.keep(W); /* 일기토: 밀쳐내기에 결투장 밖으로 튕겨 나가지 않게 */
  const dt = W.dt, C = CFG; W.t += dt; W.tick++;
  // 스크립트 명령 (비교 실험)
  if (W.script) while (W.scriptIdx < W.script.length && W.script[W.scriptIdx].t <= W.t) { runScript(W, W.script[W.scriptIdx]); W.scriptIdx++; }
  // 예비군 해금
  for (const tr of W.reserve.tranches) if (!tr.unlocked && tr.by === "time" && W.t >= tr.at) unlockTranche(W, tr);
  if (W.autoReserve && W.reserve.unlocked - W.reserve.deployed > 0) deployReserve(W);
  // 이전 위치 저장 (화면 보간)
  for (let i = 0; i < W.hi; i++) { W.px[i] = W.x[i]; W.py[i] = W.y[i]; }
  buildGrid(W);
  const calmOn = CrowdCalm.on(W);
  // 부대 단위
  for (const S of W.squads) {
    if (S.alive === 0) continue;
    if (S.lock > 0) S.lock -= dt; if (S.loss15cd > 0) S.loss15cd -= dt;
    if (W.tick % 40 === S.id % 40) rebuildMembers(W, S);
    if (S.side === 1 && W.enemyAI || S.side === 0 && (W.allyAI || (S.npc && S.ai && S.ai.guard))) runAI(W, S); /* 2026-12-03: 수비 NPC(한태산)는 플레이어 판에서도 스스로 움직임 */
    // 사기: 5초 손실 15%
    S.lossSum -= S.lossRing[S.lossIdx]; S.lossRing[S.lossIdx] = S.lossNow || 0; S.lossSum += S.lossNow || 0; S.lossNow = 0; S.lossIdx = (S.lossIdx + 1) % 100;
    if (S.loss15cd <= 0 && S.lossSum >= 0.15 * (S.alive + S.lossSum) && S.lossSum >= 3) { addMorale(W, S, C.morale.loss15, "5초 손실 15%"); S.loss15cd = 5; }
    // 붕괴
    if (!S.routed && S.morale < C.morale.rout) { S.routed = true; issue(W, S, { kind: "retreat" }, "ai"); event(W, "rout", { sq: S.name }); present(W, S.side ? "enemy_retreat" : "morale_break", { sq: S.name, x: S.cx, y: S.cy }); }
    // 부대 이동
    const o = S.order;
    if (o.kind === "attack") { const E = W.squads[o.target]; if (!E || !E.alive) { S.order = { kind: "hold" }; } else { o.tx = E.cx; o.ty = E.cy; } }
    S.inRange = false;
    if (S.order.kind === "attack" && RANGED.has(S.type)) { const E = W.squads[S.order.target]; if (Math.hypot(E.cx - S.cx, E.cy - S.cy) < CFG.units.archer.range * 0.75) S.inRange = true; }
    if (ORD.TRAVEL.has(o.kind) || (S.order.kind === "attack" && !S.inRange)) {
      let tx = o.tx, ty = o.ty;
      if (o.kind === "flank") { const E = W.squads[o.target]; if (E && E.alive) { if (!o.arrived) { const pl = flankSlots(E), f = formation(E), sg = o.side === 0 ? -1 : 1, lx = -E.fy * sg, ly = E.fx * sg, wide = (f.cols * f.sp) / 2 + 85, fr = (f.rows * f.sp) / 2 + 30;
          const wp = [E.cx + lx * wide + E.fx * fr, E.cy + ly * wide + E.fy * fr]; // 먼저 적 옆으로 크게 돌아서
          if (!o.phase && Math.hypot(S.cx - wp[0], S.cy - wp[1]) > 35 && (S.cx - E.cx) * E.fx + (S.cy - E.cy) * E.fy > -10) { tx = o.tx = wp[0]; ty = o.ty = wp[1]; } else { o.phase = 1; tx = o.tx = pl[o.side][0]; ty = o.ty = pl[o.side][1]; } } else { tx = o.tx = E.cx; ty = o.ty = E.cy; } } else { S.order = { kind: "hold" }; continue; } }
      const dx = tx - S.cx, dy = ty - S.cy, d = Math.hypot(dx, dy);
      // 병사들이 너무 뒤처지면 기다림
      const lag = S.lagAvg || 0, contact = (S.engPrev || 0) > Math.max(3, S.alive * 0.12) && o.kind !== "retreat" && !(o.kind === "charge" && S.chargeT < 1.2) && !(o.kind === "flank" && !o.arrived);
      const v = contact ? 0 : squadSpeed(S) * (lag > 45 ? 0.35 : lag > 28 ? 0.7 : 1);
      if (o.kind === "charge") S.chargeT = (S.chargeT || 0) + ((S.engPrev || 0) > 2 ? dt : 0);
      if (o.kind === "flank" && !o.arrived && o.phase && d < 40) { o.arrived = true; checkFlank(W, S); }
      if (d > 4) { const m = Math.min(d, v * dt); S.cx += dx / d * m; S.cy += dy / d * m; const nfx = dx / d, nfy = dy / d; S.fx += (nfx - S.fx) * 0.15; S.fy += (nfy - S.fy) * 0.15; const fl = Math.hypot(S.fx, S.fy) || 1; S.fx /= fl; S.fy /= fl; }
      else {
        if (o.kind === "flank") { }
        else if (o.kind === "retreat") { S.safeT += dt; if (S.safeT > C.morale.recoverDelay && S.morale < C.morale.recoverMax) S.morale = Math.min(C.morale.recoverMax, S.morale + C.morale.recoverRate * dt); if (S.routed && S.morale >= C.morale.waver) { S.routed = false; S.order = { kind: "hold" }; } }
        else if (o.kind === "attack") { }
        else { if (o.face) { S.fx = o.face[0]; S.fy = o.face[1]; } const E = o.kind === "charge" && o.target !== undefined ? W.squads[o.target] : null; S.order = E && E.alive ? { kind: "attack", target: E.id, tx: E.cx, ty: E.cy } : { kind: "hold" }; S.charging = 0; }
      }
      if (o.kind === "charge" && S.chargeT > 2) { const E = o.target !== undefined ? W.squads[o.target] : null; S.order = E && E.alive ? { kind: "attack", target: E.id, tx: E.cx, ty: E.cy } : { kind: "hold" }; S.charging = 0; }
      {
      }
    } else if (o.kind === "hold" && S.side === 0 && S.engaged > S.alive * 0.3) { /* 교전 중에는 자리 유지 */ }
    // 전투 중이면 부대 중심이 병사 무리를 따라가게
    if (S.engaged > S.alive * 0.5 && !ORD.FIRM.has(o.kind)) { S.cx += ((S.mx || S.cx) - S.cx) * 0.05; S.cy += ((S.my || S.cy) - S.cy) * 0.05; }
    if (calmOn) CrowdCalm.regroup(W, S); /* 막혀서 뒤처진 병사들 쪽으로 부대 중심을 되돌림 */
    S.engPrev = S.engaged; S.engaged = 0; S.lagSum = 0; S.lagN = 0; S.sx = 0; S.sy = 0;
  }
  // 병사 단위
  const calm = CrowdCalm.on(W) ? CrowdCalm.of(W) : null, tk = W.tick & 3; W.attOn.fill(0, 0, W.hi);
  if (!W.melA) { W.melA = new Uint8Array(MAXU); W.melB = new Uint8Array(MAXU); } { const t = W.melA; W.melA = W.melB; W.melB = t; W.melB.fill(0, 0, W.hi); } // melA = 지난 틱 근접전 여부
  for (let i = 0; i < W.hi; i++) {
    if (!W.alive[i]) continue;
    if (W.die[i] > 0) { W.die[i] -= dt; if (W.die[i] <= 0) { W.alive[i] = 0; if (i !== W.heroI) W.free.push(i); } continue; } /* 2026-12-03: 쓰러진 장수 자리를 적 증원이 이어받아 카메라·"나" 체력바가 적 병사를 따라가던 문제 */
    if (W.hit[i] > 0) W.hit[i] -= dt;
    const S = W.squads[W.sq[i]], tn = TYPES[W.type[i]], U = CFG.units[tn];
    if (S.hero) { heroStep(W, i, S, U, dt); continue; }
    W.cd[i] -= dt;
    const slotK = W.slot[i], sp = slotPos(W, S, slotK < S.alive ? slotK : S.alive - 1);
    const lagD = Math.hypot(sp[0] - W.x[i], sp[1] - W.y[i]); S.lagSum += Math.min(lagD, 80); S.lagN++;
    const noAttack = S.order.kind === "retreat";
    const isArcher = tn === "archer";
    // 목표 찾기 (4틱마다 나눠서)
    if (((i & 3) === tk) && !noAttack) {
      if (isArcher) {
        const moving = (ORD.RUSH.has(S.order.kind) || (S.order.kind === "attack" && !S.inRange));
        let t = nearestEnemy(W, i, 22);
        if (t < 0 && !moving) t = archerTarget(W, S, i);
        W.tgt[i] = t;
      } else {
        const R = S.order.kind === "defend" ? 34 : (S.order.kind === "move" || S.order.kind === "flank" && !S.order.arrived) ? 26 : S.charging ? 40 : 55 * (W.def.journey && S.side === 1 && !S.order.kind.startsWith("de") ? 1.35 : 1); /* 여정 적은 조금 더 멀리서 덤빔 */
        W.tgt[i] = nearestEnemy(W, i, R);
      }
    }
    let t = W.tgt[i]; if (t >= 0 && (!W.alive[t] || W.die[t] > 0)) { t = -1; W.tgt[i] = -1; }
    let vx = 0, vy = 0, sp2 = ((S.grpCap && (ORD.RUSH.has(S.order.kind))) ? Math.min(U.speed, S.grpCap) : U.speed) * (S.spdMul || 1) * (S.slowT > W.t ? S.slowK : 1) * (S.fSpd || 1) * (S.order.kind === "charge" ? CFG.orders.chargeSpeed : 1) * (S.morale < CFG.morale.waver ? 0.8 : 1);
    if (t >= 0 && !noAttack) {
      const dx = W.x[t] - W.x[i], dy = W.y[t] - W.y[i], d = Math.hypot(dx, dy) || 1;
      // 근접 사거리는 몸이 닿은 뒤부터 잰다 (몸 반지름 합 + 무기 길이)
      const contact = U.r + CFG.units[TYPES[W.type[t]]].r, ranged = isArcher && d >= 22 + contact;
      const reach = ranged ? U.range : contact + (isArcher ? 3 : U.range);
      if (d > reach) {
        const leash = S.order.kind === "defend" ? 20 : 70;
        if (!isArcher && (lagD < leash || d < reach + 10)) { vx = dx / d * sp2; vy = dy / d * sp2; }
        else { vx = (sp[0] - W.x[i]) * 2; vy = (sp[1] - W.y[i]) * 2; }
      } else if (!ranged && W.attOn[t] >= (W.def.journey && t === W.heroI ? 4 : CFG.meleeSlots)) {
        // 한 병사를 동시에 때릴 수 있는 인원은 제한 (전선 폭이 중요해지는 이유)
        if (calm && t !== W.heroI && (W.t * 0.45 + i * 0.37) % 1 > 0.45) { vx = 0; vy = 0; } /* 때릴 자리가 없으면 뒤에서 무기를 들고 기다리다가, 번갈아 옆으로 돌아 빈틈을 찾는다(후열) */
        else if (W.def.journey && (S.side === 1 || calm)) { /* 2026-12-04 여정 적: 자리가 꽉 차도 멍하니 서 있지 않고 둘레를 돌며 빈틈을 노림(포위) — 사장님 "적이 얼탄다" */
          const a = Math.atan2(W.y[i] - W.y[t], W.x[i] - W.x[t]) + ((i & 1) ? 1 : -1) * 0.9 * dt, rr = contact + 15, gx = W.x[t] + Math.cos(a) * rr - W.x[i], gy = W.y[t] + Math.sin(a) * rr - W.y[i], gd = Math.hypot(gx, gy) || 1, v = Math.min(sp2, gd * 4); vx = gx / gd * v; vy = gy / gd * v; }
        else { W.tgt[i] = -1; vx = 0; vy = 0; }
      } else {
        if (!ranged) { W.attOn[t] += tn === "cavalry" ? 2 : 1; W.melB[t] = 1; W.melB[i] = 1; }
        S.engaged++; S.sx += W.x[i]; S.sy += W.y[i];
        if (W.cd[i] <= 0) {
          W.cd[i] = U.cd * (0.9 + W.R() * 0.2);
          if (ranged) { const mv = ORD.RUSH.has(S.order.kind); if (mv) S._mvT = W.t; if (mv || W.t - (S._mvT === undefined ? -9 : S._mvT) < 0.8) W.cd[i] = 0.15; else shootArrow(W, i, t, S); } /* 궁병: 움직이는 중엔 못 쏘고, 멈춘 뒤 0.8초 조준 (도망치며 쏘기 방지) */
          else hitUnit(W, i, t, S, isArcher ? U.melee : 1);
        }
        vx = (W.x[i] - W.x[t]) * 0.1; vy = (W.y[i] - W.y[t]) * 0.1;
      }
      W.fx[i] += (dx / d - W.fx[i]) * 0.3; W.fy[i] += (dy / d - W.fy[i]) * 0.3;
    } else {
      const dx = sp[0] - W.x[i], dy = sp[1] - W.y[i], d = Math.hypot(dx, dy);
      if (d > (calm && !ORD.TRAVEL.has(S.order.kind) ? 7 : 1)) { const v = Math.min(sp2 * 1.25, d * 3); vx = dx / d * v; vy = dy / d * v; }
      const tf = d > 6 ? [dx / d, dy / d] : [S.fx, S.fy]; W.fx[i] += (tf[0] - W.fx[i]) * 0.2; W.fy[i] += (tf[1] - W.fy[i]) * 0.2;
    }
    if (W.kx[i] || W.ky[i]) { vx += W.kx[i]; vy += W.ky[i]; W.kx[i] *= 0.82; W.ky[i] *= 0.82; if (Math.abs(W.kx[i]) + Math.abs(W.ky[i]) < 4) { W.kx[i] = 0; W.ky[i] = 0; } }
    if (W.field) { const Z = W.field.zones; if (Z) { const st = Z.steer(W.x[i], W.y[i], vx, vy); if (st) { vx = st[0]; vy = st[1]; } }
      const k = W.field.speedMul(W.x[i], W.y[i], vx, vy) * (Z ? Z.speed(W.x[i], W.y[i], TYPES[W.type[i]]) : 1); vx *= k; vy *= k; } /* 언덕 내리막 가속·오르막 감속 · 2026-12-06 여울목·숲 (강 건너편이면 여울목으로 돌아감) */
    if (calm && !S.boss && !S.compRef && !W.kx[i] && !W.ky[i]) { const k = calm.walk(W, i, vx, vy); vx *= k; vy *= k; } /* 앞이 막히면 서서 기다림 (sim/crowd_calm.js) */
    W.x[i] += vx * dt; W.y[i] += vy * dt;
  }
  // 서로 밀기 + 지형
  separate(W);
  for (const S of W.squads) { S.lagAvg = S.lagN ? S.lagSum / S.lagN : 0; if (S.engaged) { S.mx = S.sx / S.engaged; S.my = S.sy / S.engaged; } }
  // 화살
  const keep = [];
  for (const a of W.arrows) { a.t += dt; if (a.t >= a.dur) { landArrow(W, a); } else keep.push(a); }
  W.arrows = keep;
  // 거점·본진
  stepPoints(W);
  // 생존 집계·회계 확인
  let c0 = 0, c1 = 0;
  for (const S of W.squads) { let n = 0; for (const i of S.members) if (W.alive[i] && W.die[i] <= 0 && W.sq[i] === S.id) n++; S.alive = n; if (S.side) c1 += n; else c0 += n; }
  W.counts = [c0, c1];
  if (c0 > W.stats.maxAlly) W.stats.maxAlly = c0;
  { const G = [100, 1000, 5000, 10000]; let lv = 0; /* G1.2.1: 실제 병력 기준 성장 단계 (카메라 확대 단계와 별개) */ while (lv < G.length && c0 > G[lv]) lv++; if (W.growLv === undefined) W.growLv = lv; else if (lv > W.growLv) { W.growLv = lv; present(W, "corps_grow", { level: lv, count: c0 }); } }
  if (W.tick % 20 === 0) { const expect = W.stats.start[0] + W.stats.deployed[0] - W.stats.lost[0]; if (expect !== c0) W.stats.mismatch++; }
  // 승패
  checkEnd(W);
}