// =====================================================================
// 삼국지 천하대결 · 전장 지형 (2026-12-06)
// 천군 전투 위에 "높이"와 "성벽"을 더한다.
//  - HeightMap: 언덕 높이. 화면 좌표(w2s)가 높이만큼 위로 올려 그려서 언덕 위·성벽 위에 서 있는 것처럼 보인다.
//  - CityWall : 성벽(못 지나가는 구역 = 그림 크기), 성벽 위 통로(높은 자리), 성문(체력이 다하면 열림).
//  - BattleField: 판(def)의 hills·cityWall을 읽어 위 둘을 묶고, 수비 궁병을 성벽 위에 세운다.
// 판 데이터 예: hills: [{ x, y, rx, ry, h }], cityWall: { y, depth, top, gate: { x, w, hp } }
// =====================================================================
class HeightMap {
  constructor(hills) { this.hills = (hills || []).map(k => Object.assign({ h: 34 }, k)); }
  /* 언덕 하나 = 타원 모양의 부드러운 둔덕(가운데가 가장 높음) */
  at(x, y) {
    let h = 0;
    for (const k of this.hills) {
      const dx = (x - k.x) / k.rx, dy = (y - k.y) / k.ry, d = dx * dx + dy * dy;
      if (d < 1) h = Math.max(h, k.h * (Math.cos(Math.sqrt(d) * Math.PI) + 1) / 2);
    }
    return h;
  }
}

/* 성문: 체력이 다하면 열린다 */
class Gate {
  constructor(g) { this.x = g.x; this.w = g.w || 80; this.hp = g.hp || 100; this.hp0 = this.hp; this.open = false; }
  damage(d) { this.hp = Math.max(0, this.hp - d); }
}
/* 충차: 성 밖에서 밀고 와 성문을 친다. 기름·낙석에 맞으면 부서진다 */
class Ram {
  constructor(x, at) { this.x = x; this.y = 0; this.hp = 100; this.at = at; this.on = false; this.hitT = -9; this.next = 0; }
  get alive() { return this.on && this.hp > 0; }
  damage(d) { this.hp = Math.max(0, this.hp - d); return this.hp <= 0; }
}
class CityWall {
  constructor(spec) {
    this.y = spec.y; this.depth = spec.depth || 130; this.top = spec.top || 62;
    this.gate = new Gate(spec.gate || { x: 375, w: 80, hp: 100 });
    this.attSide = spec.attSide === 0 ? 0 : 1; /* 성을 치는 쪽 (1 = 적이 위에서 온다, 0 = 우리가 아래에서 친다) */
    /* 사다리: ladderAt초에 걸리면 그 자리만 좁은 통로가 열리고, 통로는 바깥 → 성벽 위로 오르막, 안쪽으로 내리막 */
    this.ladders = (spec.ladders || []).map(x => ({ x, open: false })); this.ladderAt = spec.ladderAt ?? 14; this.LW = 15;
    this.dropAt = spec.dropAt ?? 20; this.dropK = 0;
    /* 충차: 공격하는 쪽이 성 밖에서 밀고 와 4초마다 성문을 친다. 기름·낙석에 맞으면 부서짐 */
    this.ram = spec.ram === false ? null : new Ram(this.gate.x, spec.ramAt ?? 6); /* 수성 기물(끓는 기름·낙석): dropAt초부터 18초마다 성벽 밑 붐비는 곳에 */
  }
  get y0() { return this.y - this.depth; }
  get walkY() { return this.y - this.depth * 0.5; }
  get front() { return this.y0 - this.top; } /* 바깥 적이 설 수 있는 가장 가까운 줄 (그림 속 성가퀴 높이만큼 더 바깥) */
  get defSide() { return 1 - this.attSide; }
  get openLadders() { return this.ladders.filter(l => l.open); }
  ladderNear(x) { return this.openLadders.find(l => Math.abs(x - l.x) < this.LW); }
  /* 못 지나가는 구역: 성벽(성문·열린 사다리 자리 빼고), 닫힌 성문 */
  rects() {
    const g = this.gate, gx0 = g.x - g.w / 2, gx1 = g.x + g.w / 2, gaps = [[gx0, gx1], ...this.openLadders.map(l => [l.x - this.LW, l.x + this.LW])].sort((p, q) => p[0] - q[0]), r = [];
    /* 성벽 한 토막 = 바깥 띠 + 성벽 위 통로(공격하는 쪽은 지나감: 사다리로 올라온 뒤 성벽 위를 따라 걸으며 수비병과 싸움) + 안쪽 띠 */
    const seg = (x0, w) => { const a = this.walkY - 14, b = this.walkY + 14; r.push([x0, this.front, w, a - this.front, "city"], [x0, a, w, b - a, "city", this.attSide], [x0, b, w, this.y - b, "city"]); };
    let x = -60; for (const [a, b] of gaps) { if (a > x) seg(x, a - x); x = Math.max(x, b); } seg(x, 870 - x);
    for (const l of this.openLadders) r.push([l.x - this.LW, this.front, this.LW * 2, this.y - this.front, "city", this.attSide]); /* 사다리 통로: 공격하는 쪽만 지나감 (6번째 = 지나갈 수 있는 쪽) */
    if (!g.open) { const f = this.y0 - this.top * 1.9; r.push([gx0 - 40, f, g.w + 80, this.front - f, "gate"], [gx0, this.front, g.w, this.y - this.front, "gate"]); } /* 성문 누각이 높아서 그 앞은 더 바깥에서 막힌다 */
    return r;
  }
  /* 높이: 성벽 위 통로는 높고(성문 구간 제외), 사다리 통로는 바깥에서 오르막 → 통로 → 안쪽 내리막 */
  elevAt(x, y) {
    if (this.ladderNear(x)) { const f = this.front, w = this.walkY, b = this.y; if (y <= f || y >= b) return 0; return y < w ? this.top * (y - f) / (w - f) : this.top * (b - y) / (b - w); }
    if (y < this.y0 + 12 || y > this.y - 12) return 0;
    if (Math.abs(x - this.gate.x) < this.gate.w / 2) return 0;
    return this.top;
  }
  /* 사다리 통로 안이면 기어오르는 중(느림) */
  climbing(x, y) { return !!this.ladderNear(x) && y > this.front && y < this.y; }
  /* 성벽 바깥 밑(공격군이 붙는 곳)의 y */
  get baseY() { return this.attSide ? this.front - 28 : this.y + 28; }
  /* 수성 기물: 사다리·성문 앞 중 공격군이 가장 많이 붙은 곳에 끓는 기름(타는 웅덩이)·낙석(한 방)을 번갈아 */
  dropTick(W) {
    if (W.t < this.dropAt) return; this.dropAt = W.t + 24;
    const by = this.baseY, spots = [this.gate.x, ...this.openLadders.map(l => l.x)]; let best = null, bn = 5;
    for (const x of spots) { let n = 0; for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.die[i] <= 0 && W.side[i] === this.attSide && Math.abs(W.x[i] - x) < 60 && Math.abs(W.y[i] - by) < 60) n++; if (n > bn) { bn = n; best = x; } }
    const R = this.ram && this.ram.alive ? this.ram : null;
    if (best === null && R) best = this.gate.x; /* 붐비는 곳이 없으면 충차를 노린다 */
    if (best === null) return; if (best === this.gate.x && R) { if (R.damage(40)) W.fxq.push({ k: "banner", text: this.attSide ? "충차를 부쉈다!" : "충차가 부서졌다! 사다리로 올라가라" }); }
    const hy = best === this.gate.x ? (this.attSide ? this.y0 - this.top * 1.9 - 20 : this.y + 26) : by, oil = (this.dropK++ & 1) === 0, z = oil ? { r: 48, dmg: 3, burn: 3, dps: 3, cap: 6 } : { r: 42, dmg: 12, burn: 0, dps: 0, cap: 6 }; /* 뭉친 공격군을 흩는 정도(한 번에 전멸시키지 않게) */
    (W.hazards || (W.hazards = [])).push(Object.assign({ x: best, y: hy, at: W.t + 1.1 }, z)); W.fxq.push({ k: "bwarn", x: best, y: hy, bi: -1, dur: 1.1, r: z.r });
    W.fxq.push({ k: "banner", text: (oil ? "성벽 위에서 끓는 기름!" : "성벽 위에서 바위가 떨어진다!") + (this.attSide ? "" : " 성벽 밑에서 물러나라") });
  }
  /* 충차가 멈출 자리(성문 바로 바깥) */
  get ramStop() { return this.attSide ? this.y0 - this.top * 1.9 - 6 : this.y + 30; }
  ramTick(W) {
    const R = this.ram; if (!R || (R.on && !R.alive) || this.gate.open) return;
    if (!R.on) { if (W.t < R.at) return; R.on = true; R.y = this.ramStop + (this.attSide ? -260 : 260); W.fxq.push({ k: "banner", text: this.attSide ? "적이 충차를 밀고 온다! 성문을 지켜라" : "충차를 앞세웠다! 성문을 부숴라" }); }
    const d = this.ramStop - R.y; if (Math.abs(d) > 2) { R.y += Math.sign(d) * Math.min(Math.abs(d), 22 * W.dt); return; }
    if (W.t < R.next) return; R.next = W.t + 3; R.hitT = W.t; this.gate.damage(8); /* 상담 권장: 3초마다 8 */
    W.fxq.push({ k: "impact", x: this.gate.x, y: this.attSide ? this.ramStop + 18 : this.ramStop - 18 }, { k: "sfx", s: "slam" });
  }
  /* 사다리를 건다: 통로를 열고, 공격하는 쪽 근접 부대 하나씩을 사다리로 보낸다 */
  raiseLadders(W) {
    for (const l of this.ladders) l.open = true;
    W.walls = W.walls.filter(w => w[4] !== "city" && w[4] !== "gate").concat(this.rects());
    const a = this.attSide, used = new Set();
    for (const l of this.ladders) { let best = null, bd = 1e9;
      for (const S of W.squads) { if (S.side !== a || !S.alive || S.hero || S.guard || S.boss || S.onWall || used.has(S) || !CityWall.CLIMB.has(S.type)) continue; const d = Math.abs(S.cx - l.x) + Math.abs(S.cy - this.walkY) * 0.5; if (d < bd) { bd = d; best = S; } }
      if (best) { used.add(best); l.sq = best.id; best.active = true; if (best.ai) { best.ai.hold = false; best.ai.holdPos = false; } issue(W, best, { kind: "move", tx: l.x, ty: this.walkY }, "ai"); } }
    W.fxq.push({ k: "banner", text: a ? "적이 성벽에 사다리를 걸었다! 성벽 위를 지켜라" : "사다리를 걸었다! 성벽 위로 올라가 궁병을 쳐라" });
    if (this.ladders[0]) W.fxq.push({ k: "look", x: this.ladders[0].x, y: this.walkY, hold: 1800 });
  }
}
CityWall.CLIMB = new Set(["spear", "shield"]); /* 사다리를 오르는 병종 */

/* 공성 도우미: 우리가 성을 칠 때 플레이어가 아무 명령을 안 해도 전투가 앞으로 가게 한다 (2026-12-06 사장님 "멍때리고 어떻게 이어가냐").
   - 시작 2초: 아직 명령을 안 받은 보병은 성문 앞으로, 궁병은 성벽 위를 쏠 수 있는 거리로, 기병은 뒤에서 대기
   - 사다리마다 맡은 부대가 쓰러지면 12초마다 다음 부대를 보낸다 (공격하는 쪽 누구든)
   - 충차가 부서지면 20초 뒤 새로 (최대 2번)
   - 성문이 열리면 성벽 위 궁병이 흔들린다(사기 -25) */
class SiegeAssist {
  static IDLE = new Set(["hold"]);
  static RANGED = new Set(["archer"]);
  constructor(L) { this.L = L; this.opened = false; this.nextLad = 0; this.rams = 0; this.ramDeadT = -1; this.started = false; }
  tick(W) {
    const L = this.L;
    if (!this.started && W.t >= 2 && !L.attSide) { this.started = true; this.rally(W); }
    if (L.openLadders.length && W.t >= this.nextLad) { this.nextLad = W.t + 12; this.feedLadders(W); }
    const R = L.ram; if (R && R.on && !R.alive && !L.gate.open && this.rams < 2) { if (this.ramDeadT < 0) this.ramDeadT = W.t; else if (W.t - this.ramDeadT > 15) { this.rams++; this.ramDeadT = -1; L.ram = new Ram(L.gate.x, W.t); W.fxq.push({ k: "banner", text: L.attSide ? "적이 충차를 다시 끌고 온다!" : "새 충차를 끌고 왔다! 다시 성문을 쳐라" }); } }
    if (L.gate.open && !this.opened) { this.opened = true; this.nextIn = 0; for (const S of W.squads) if (S.alive && S.side === L.defSide) addMorale(W, S, S.onWall ? -25 : -20, "성문 함락"); }
    if (this.opened && !L.attSide && W.t >= this.nextIn) { this.nextIn = W.t + 8; this.pushIn(W); }
  }
  /* 시작 돌격: 명령을 기다리는 우리 부대만 (플레이어가 이미 움직인 부대는 건드리지 않음) */
  rally(W) {
    const L = this.L, g = L.gate; let k = 0;
    for (const S of W.squads) { if (S.side || !S.alive || S.hero || S.guard || S.npc || !SiegeAssist.IDLE.has(S.order.kind)) continue;
      const x = g.x + ((k++ % 3) - 1) * 70;
      if (SiegeAssist.RANGED.has(S.type)) issue(W, S, { kind: "move", tx: x, ty: L.y + 105 }, "ai");
      else if (CityWall.CLIMB.has(S.type)) issue(W, S, { kind: "move", tx: x, ty: L.y + 30 }, "ai");
    }
    W.fxq.push({ k: "banner", text: "성문을 부숴라! 보병은 성문으로, 궁병은 성벽 위를 쏜다 · 깃발을 끌어 사다리로도 보낼 수 있다" });
  }
  /* 성문이 열린 뒤: 멈춰 있는 우리 부대는 성 안 목표(관아)로 쏟아져 들어간다 */
  pushIn(W) {
    const o = (W.def.objectives || []).find(q => q.points), p = o ? o.points[0] : { x: this.L.gate.x, y: this.L.y0 - 200 }; let first = !this.pushed;
    for (const S of W.squads) { if (S.side || !S.alive || S.hero || S.guard || S.npc || S.routed || !SiegeAssist.IDLE.has(S.order.kind) || S.engaged > S.alive * 0.3) continue; issue(W, S, { kind: "charge", tx: p.x + (W.R() - 0.5) * 80, ty: p.y + (W.R() - 0.5) * 60 }, "ai"); }
    if (first) { this.pushed = true; W.fxq.push({ k: "banner", text: "성문이 열렸다! 성 안 관아를 점령하라" }, { k: "look", x: p.x, y: p.y, hold: 1200 }); }
  }
  /* 사다리 재보급: 맡은 부대가 없거나 쓰러졌으면 가장 가까운 창·방패 부대를 보낸다 */
  feedLadders(W) {
    const L = this.L, a = L.attSide;
    for (const l of L.openLadders) { const cur = l.sq !== undefined ? W.squads[l.sq] : null; if (cur && cur.alive && !cur.routed) continue;
      let best = null, bd = 1e9; for (const S of W.squads) { if (S.side !== a || !S.alive || S.routed || S.hero || S.guard || S.boss || S.onWall || S.npc || !CityWall.CLIMB.has(S.type) || L.openLadders.some(o => o.sq === S.id)) continue; const d = Math.abs(S.cx - l.x) + Math.abs(S.cy - L.walkY) * 0.5; if (d < bd) { bd = d; best = S; } }
      if (best) { l.sq = best.id; best.active = true; if (best.ai) { best.ai.hold = false; best.ai.holdPos = false; } issue(W, best, { kind: "move", tx: l.x, ty: L.walkY }, "ai"); }
    }
  }
}

class BattleField {
  constructor(def) {
    this.height = new HeightMap(def.hills);
    this.wall = def.cityWall ? new CityWall(def.cityWall) : null;
    this.assist = this.wall && this.wall.ladders.length ? new SiegeAssist(this.wall) : null;
    this.ready = false;
    this.pin = new Map(); // 성벽 위에 고정된 병사 번호 → [x, y]
  }
  elev(x, y) { const h = this.height.at(x, y); return this.wall ? Math.max(h, this.wall.elevAt(x, y)) : h; }
  /* 내리막은 빨라지고 오르막은 느려진다 (언덕에서 쏟아져 내려오는 돌격) */
  speedMul(x, y, vx, vy) {
    const n = Math.hypot(vx, vy); if (n < 1) return 1;
    const e = 10, s = (this.height.at(x + vx / n * e, y + vy / n * e) - this.height.at(x, y)) / e;
    if (this.wall && this.wall.climbing(x, y)) return 0.45; /* 사다리: 보통 걸음의 45% */
    return Math.max(0.75, Math.min(1.4, 1 - s * 1.6));
  }
  setup(W) {
    this.ready = true;
    if (!this.wall) return;
    W.walls = W.walls.filter(w => w[4] !== "city" && w[4] !== "gate").concat(this.wall.rects());
    /* 성을 지키는 쪽 궁병 부대를 성벽 위 통로에 한 줄로 세운다 */
    const defSide = 1 - this.wall.attSide, archers = W.squads.filter(S => S.side === defSide && S.type === "archer" && S.alive && !S.guard && !S.boss);
    const spots = []; for (let x = 40; x < 730; x += 16) if (Math.abs(x - this.wall.gate.x) > this.wall.gate.w / 2 + 14) spots.push(x);
    let k = 0;
    for (const S of archers) for (const i of S.members) {
      if (!W.alive[i] || k >= spots.length) continue; /* 성벽 위는 한 줄만 (두 줄이면 무적 포대가 됨) — 나머지는 성 안쪽에 */
      const row = (k / spots.length) | 0, x = spots[k % spots.length] + row * 8, y = this.wall.walkY + (row ? 16 : -6);
      this.pin.set(i, [x, y]); W.x[i] = W.px[i] = x; W.y[i] = W.py[i] = y; W.fx[i] = 0; W.fy[i] = -1; k++;
    }
    for (const S of archers) { S.onWall = true; S.order = { kind: "hold", tx: S.cx, ty: this.wall.walkY }; if (S.ai) S.ai.hold = true; }
  }
  /* 성벽 위 병사는 자리를 지킨다 (밀려나지 않음) */
  pinned(W, i) { const p = this.pin.get(i); if (!p) return false; W.x[i] = p[0]; W.y[i] = p[1]; return true; }
  tick(W) {
    if (!this.ready) this.setup(W);
    const L0 = this.wall; if (L0 && L0.ladders.length && !L0.ladders[0].open && W.t >= L0.ladderAt) L0.raiseLadders(W);
    if (L0 && L0.ladders.length) L0.dropTick(W);
    if (L0) L0.ramTick(W);
    if (this.assist) this.assist.tick(W);
    const g = this.wall && this.wall.gate; if (!g || g.open) return;
    /* 성문 앞에 붙은 적 병사 수만큼 성문 체력이 깎인다 */
    let n = 0; const L = this.wall, a = L.attSide, gy0 = a ? L.y0 - L.top * 1.9 - 46 : L.y - 4, gy1 = a ? L.y0 - L.top * 1.9 + 4 : L.y + 46;
    for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.side[i] === a && W.die[i] <= 0 && Math.abs(W.x[i] - g.x) < g.w * 0.9 && W.y[i] > gy0 && W.y[i] < gy1) n++;
    g.damage(Math.min(n, 20) * W.dt * 0.08); /* 성문에 동시에 붙을 수 있는 건 14명분까지 (상담: 성문만 치는 게 늘 유리하지 않게) */
    if (g.hp <= 0) { g.open = true; W.walls = W.walls.filter(w => w[4] !== "gate"); if (typeof showBanner === "function") showBanner("성문이 부서졌다! 안으로 쏟아져 들어온다", false); }
  }
}
function fieldElev(x, y) { return typeof W !== "undefined" && W && W.field ? W.field.elev(x, y) : 0; }
