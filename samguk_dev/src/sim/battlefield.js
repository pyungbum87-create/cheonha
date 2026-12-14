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
  constructor(g) { this.x = g.x; this.w = g.w || 80; this.hp = g.hp || 100; this.hp0 = this.hp; this.open = false; this.breached = false; this.sally = false; }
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
    this.ladders = (spec.ladders || []).map(x => ({ x, open: false })); this.ladderAt = spec.ladderAt ?? 14; this.LW = 15; this.climbSpd = spec.climb || 0.45; this.rows = spec.rows || 1;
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
    const g = this.gate, gx0 = g.x - g.w / 2, gx1 = g.x + g.w / 2, r = [], P = CityWall.PASS, only = { side: this.attSide, kinds: P }, a = this.walkY - 14, b = this.walkY + 14, H = this.y - this.front;
    /* 막는 칸 설계 (2026-12-06 검수: 칸끼리 맞붙으면 한 칸에서 밀려난 병사가 옆 칸 속으로 들어가 갇히고 반대편으로 새어 나갔다)
       ① 수비 쪽·기병 등 못 오르는 병사: 성문 길만 빼고 성벽 전체를 큰 덩어리 둘로 (맞붙은 칸 없음)
       ② 사다리로 오르는 공격 쪽 보병·장수(only): 바깥 띠·안쪽 띠만 막고(사다리 자리는 비움) 가운데 통로는 걸어 다님, 성문 길과 통로 사이는 누각 옆벽으로 막음 */
    if (g.open) r.push([-60, this.front, gx0 + 60, H, "city", this.attSide, P], [gx1, this.front, 870 - gx1, H, "city", this.attSide, P]);
    else r.push([-60, this.front, 930, H, "city", this.attSide, P], [gx0, this.front, g.w, H, "gate", -1, null, only]); /* 닫힌 성문: 성문까지 한 덩어리(맞붙은 칸 없음), 오르는 병사도 성문 칸은 못 지나감 */
    const holes = [[gx0, gx1], ...this.openLadders.map(l => [l.x - this.LW, l.x + this.LW])].sort((p, q) => p[0] - q[0]);
    let x = -60; const strip = (x0, w) => r.push([x0, this.front, w, a - this.front, "city", -1, null, only], [x0, b, w, this.y - b, "city", -1, null, only]);
    for (const [h0, h1] of holes) { if (h0 > x) strip(x, h0 - x); x = Math.max(x, h1); } strip(x, 870 - x);
    r.push([gx0, a, 9, b - a, "city", -1, null, only], [gx1 - 9, a, 9, b - a, "city", -1, null, only]); /* 누각 옆벽: 열린 성문 길 ↔ 성벽 위 통로 옆걸음 막기 */
    if (!g.open) { if (this.attSide) { const f = this.y0 - this.top * 1.9; r.push([gx0 - 40, f, g.w + 80, this.front - f, "gate"]); } } /* 성문 누각이 높아서 위(바깥)에서 올 땐 더 바깥에서 막힌다. 우리가 아래에서 칠 땐 그 자리가 성 안이라 막지 않음 */
    return r;
  }
  /* 높이: 성벽 위 통로는 높고(성문 구간 제외), 사다리 통로는 바깥에서 오르막 → 통로 → 안쪽 내리막 */
  elevAt(x, y) {
    if (this.ladderNear(x)) { const f = this.front, w = this.walkY, b = this.y; if (y <= f || y >= b) return 0; return y < w ? this.top * (y - f) / (w - f) : this.top * (b - y) / (b - w); }
    if (y < this.y0 + 12 || y > this.y - 12) return 0;
    if (Math.abs(x - this.gate.x) < this.gate.w / 2) return 0;
    return this.top;
  }
  get upLadders() { return this.ladders.filter(l => l.up); }
  /* 사다리 싸움: 사다리 밑에 공격군이 붙어 있으면 근처 성벽 위 수비병이 쓰러진다(3초마다 하나). 사다리 밑이 비면 멈춤 */
  ladderTick(W) {
    for (const l of this.upLadders) { if (W.t < l.next) continue; l.next = W.t + 3; const by = this.baseY, a = this.attSide;
      let near = 0, src = null; for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.die[i] <= 0 && W.side[i] === a && Math.abs(W.x[i] - l.x) < 50 && Math.abs(W.y[i] - by) < 70) { near++; src = W.squads[W.sq[i]]; if (near >= 3) break; }
      if (near < 3) continue; let best = -1, bd = 1e9;
      for (const S of W.squads) { if (!S.onWall || S.side === a || !S.alive) continue; for (const i of S.members) { if (!W.alive[i] || W.die[i] > 0) continue; const d = Math.abs(W.x[i] - l.x); if (d < 110 && d < bd) { bd = d; best = i; } } }
      if (best >= 0) { applyDmg(W, best, W.hp[best] + 1, src, "melee"); W.fxq.push({ k: "impact", x: W.x[best], y: W.y[best] }); } }
  }
  /* 성문 열고 닫기 (출격). 부서진 성문은 다시 닫을 수 없다 */
  setGate(W, open) { const g = this.gate; if (g.breached || g.open === open) return false; g.open = open; g.sally = open; W.walls = W.walls.filter(w => w[4] !== "city" && w[4] !== "gate").concat(this.rects()); return true; }
  /* 성문 길목에 공격하는 쪽 병사가 있나 (있으면 못 닫음) */
  gateBlocked(W) { const g = this.gate; for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.die[i] <= 0 && W.side[i] === this.attSide && Math.abs(W.x[i] - g.x) < g.w / 2 + 12 && W.y[i] > this.front - 10 && W.y[i] < this.y + 12) return true; return false; }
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
  /* 2026-12-09 사다리는 '성벽 위 수비대와 싸우는 연출'만 한다(지피티 상의: 병사가 성벽 그림 위를 걸어 넘는 어색함·끼임 제거). 병력은 넓힌 성문으로만 지나간다.
     사다리가 걸린 동안 그 근처 성벽 위 수비병이 3초마다 하나씩 쓰러진다(사다리로 오른 병사와의 싸움) */
  raiseLadders(W) {
    for (const l of this.ladders) { l.up = true; l.next = W.t + 3; }
    const a = this.attSide, used = new Set();
    for (const l of this.ladders) { let best = null, bd = 1e9;
      for (const S of W.squads) { if (S.side !== a || !S.alive || S.hero || S.guard || S.boss || S.onWall || used.has(S) || !CityWall.CLIMB.has(S.type)) continue; const d = Math.abs(S.cx - l.x) + Math.abs(S.cy - this.walkY) * 0.5; if (d < bd) { bd = d; best = S; } }
      if (best) { used.add(best); l.sq = best.id; best.active = true; if (best.ai) { best.ai.hold = false; best.ai.holdPos = false; } issue(W, best, { kind: "move", tx: l.x, ty: this.baseY }, "ai"); } } /* 사다리 밑으로 */
    W.fxq.push({ k: "banner", text: a ? "적이 성벽에 사다리를 걸었다! 성벽 위 궁병이 위험하다" : "사다리를 걸었다! 성벽 위 궁병을 끌어내려라" });
    if (this.ladders[0]) W.fxq.push({ k: "look", x: this.ladders[0].x, y: this.walkY, hold: 1800 });
  }
}
CityWall.CLIMB = new Set(["spear", "shield"]); /* 사다리를 오르는 병종 */
CityWall.PASS = new Set(["spear", "shield", "hero"]); /* 사다리·성벽 위 통로를 지나갈 수 있는 병종 (기병·궁병은 못 오름) */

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
    if (L.gate.breached && !this.opened) { this.opened = true; this.nextIn = 0; for (const S of W.squads) if (S.alive && S.side === L.defSide) addMorale(W, S, S.onWall ? -12 : -6, "성문 함락"); /* 2026-12-06 사장님 "성문 뚫었다고 바로 끝나면 안 된다": 사기 -25/-20 → -12/-6, 성 안 마지막 방어선 */ if (L.defSide === 1) this.lastStand(W); }
    if ((this.opened || L.gate.open) && !L.attSide && W.t >= (this.nextIn || 0)) { this.nextIn = W.t + 8; this.pushIn(W); }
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
  /* 성문이 뚫리면 적 수비군(성벽 위 제외)은 관아 둘레에 모여 마지막 방어선을 친다: 둘레 150 안의 적만 나가 막고 다시 제자리로 → 관아 점령 전에 성 안 싸움 */
  lastStand(W) {
    const o = (W.def.objectives || []).find(q => q.points), p = o ? o.points[0] : { x: this.L.gate.x, y: 430 }; let k = 0;
    for (const S of W.squads) { if (S.side !== 1 || !S.alive || S.routed || S.onWall || S.hero || S.npc) continue;
      const a = (k++ * 2.4) % 6.28, r = 40 + (k % 3) * 28, fwd = this.L.defSide === 1 ? 40 : 0; S.post = [p.x + Math.cos(a) * r, p.y + fwd + Math.abs(Math.sin(a)) * r * 0.6]; S.ai = Object.assign({}, S.ai, { holdPos: true, guard: S.boss ? 300 : 240, lastStand: true }); /* 2026-12-07 관아 앞(성문 쪽)에 진을 치고, 들어오는 적을 넓게 맞받아 싸움 */ S.active = true; issue(W, S, { kind: "move", tx: S.post[0], ty: S.post[1] }, "ai"); }
    W.fxq.push({ k: "banner", text: "성문이 뚫렸다! 적이 관아 앞에 마지막 방어선을 친다" });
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

/* 출격: 수비하는 쪽이 성문을 열고 나가 싸운다 (2026-12-06 사장님 "성문 열고 공격하는 형태도 있어야").
   - 적이 지킬 때(우리가 공격): 30초 뒤부터, 충차가 성문에 붙었거나 성문 앞에 우리 병사 12명 이상이면 기병·창병 부대 최대 2개가 성문을 열고 16초 출격 → 성 안으로 돌아가고 성문을 닫는다.
     충차 곁에 붙은 수비병은 충차를 부순다. 닫을 때 성문 길목에 우리 병사가 있으면 못 닫고, 30초 넘게 버티면 성문을 빼앗는다. 최대 2번.
   - 우리가 지킬 때: 「출격」 단추로 직접 열고 닫는다 (적이 길목에 있으면 못 닫음). */
class Sally {
  static OUT = new Set(["cavalry", "spear"]);
  constructor(L) { this.L = L; this.n = 0; this.state = "shut"; this.t = 0; this.squads = []; }
  get ai() { return this.L.defSide === 1; }
  /* 성문 앞 r 안의 공격하는 쪽 병사 수 */
  near(W, L, g, r) { const by = L.attSide ? L.front - 30 : L.y + 30; let n = 0; for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.die[i] <= 0 && W.side[i] === L.attSide && Math.abs(W.x[i] - g.x) < r && Math.abs(W.y[i] - by) < r * 0.8) n++; return n; }
  tick(W) { const L = this.L, g = L.gate; if (g.breached) return; const ph = Sally.PHASE[this.state]; if (ph) ph(this, W, L, g); }
  start(W) { const L = this.L, g = L.gate, d = L.defSide, out = L.attSide ? L.front - 70 : L.y + 70;
    const list = W.squads.filter(S => S.side === d && S.alive && !S.onWall && !S.boss && !S.routed && Sally.OUT.has(S.type)).sort((a, b) => (a.type > b.type) - (b.type > a.type)) /* 기병 먼저 */.slice(0, 2);
    if (!list.length) return; L.setGate(W, true); this.state = "out"; this.t = W.t; this.n++; this.n0 = 0; this.squads = list.map(S => S.id);
    for (const S of list) { S.active = true; if (S.ai) { S.ai.hold = false; S.ai.holdPos = false; } issue(W, S, { kind: "charge", tx: g.x, ty: out }, "ai"); }
    W.fxq.push({ k: "banner", text: "적이 성문을 열고 출격했다! 열린 성문으로 밀고 들어가라" }, { k: "look", x: g.x, y: out, hold: 1400 }); }
  /* 플레이어 단추 */
  toggle(W) { const L = this.L, g = L.gate; if (g.breached) return "성문이 이미 부서졌다";
    if (!g.open) { L.setGate(W, true); return "성문을 열었다! 부대를 내보내 싸워라 · 다시 누르면 닫는다"; }
    if (L.gateBlocked(W)) return "적이 성문 길목에 있어 닫을 수 없다!"; L.setGate(W, false); return "성문을 닫았다"; }
}
Sally.PHASE = {
  /* 상담 규칙: 성문 앞 적이 출격 병력의 절반 이하일 때만 연다(대군이 몰려 있으면 닫아 둔다). 충차가 다가오거나, 성문 앞이 비었을 때 기병으로 견제 */
  shut: (s, W, L, g) => { if (!s.ai || s.n >= 2 || W.t < 30 || W.t - s.t < 40 || g.hp < g.hp0 * 0.3) return; const R = L.ram, ramNear = R && R.alive && Math.abs(R.y - L.ramStop) < 200;
    const near = s.near(W, L, g, 130), force = W.squads.filter(S => S.side === L.defSide && S.alive && !S.onWall && !S.boss && !S.routed && Sally.OUT.has(S.type)).slice(0, 2).reduce((k, S) => k + S.alive, 0);
    if (force >= 8 && near <= force * 0.5 && (ramNear || W.t > 60)) s.start(W); },
  out: (s, W, L, g) => { const R = L.ram; if (R && R.alive) { let n = 0; for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.die[i] <= 0 && W.side[i] === L.defSide && Math.abs(W.x[i] - R.x) < 40 && Math.abs(W.y[i] - R.y) < 40) n++; if (n && R.damage(n * W.dt * 1.2)) W.fxq.push({ k: "banner", text: "수비군이 충차를 불태웠다!" }); }
    const alive = s.squads.reduce((k, id) => k + ((W.squads[id] || {}).alive || 0), 0); s.n0 = s.n0 || alive;
    if (W.t - s.t < 16 && alive > s.n0 * 0.7 && s.near(W, L, g, 70) < alive * 0.6) return; s.state = "back"; /* 16초 또는 30% 잃거나 성문 길목에 적이 몰리면 돌아감 */ s.t = W.t; const inY = L.attSide ? L.y + 80 : L.y0 - 90;
    for (const id of s.squads) { const S = W.squads[id]; if (S && S.alive) issue(W, S, { kind: "move", tx: g.x, ty: inY }, "ai"); } },
  back: (s, W, L, g) => { if (W.t - s.t < 6) return; if (!L.gateBlocked(W)) { L.setGate(W, false); s.state = "shut"; s.t = W.t; W.fxq.push({ k: "banner", text: "적이 성문을 다시 닫았다" }); return; }
    if (W.t - s.t > 30) { g.breached = true; g.sally = false; s.state = "taken"; W.fxq.push({ k: "banner", text: "성문을 빼앗았다! 성 안으로 들어가라" }); } }
};

/** 2026-12-06 지형 구역 (사장님 "지형을 활용한 방식"): 숲·여울목. 판 데이터 zones = [{ k, x, y, w, h }]
 *  여울목(ford): 강을 건너는 얕은 물 — 느리고(55%) 맞으면 더 아픔(1.25배). 강 본류는 벽("water")이라 여울목으로만 건넌다.
 *  숲(forest): 기병은 느리고(65%) 보병도 조금(88%), 화살은 덜 맞음(0.55배). 숲 속 적 부대는 우리 병사가 170 안에 오거나 싸우기 전엔 안 보임(매복) */
class TerrainZones {
  static SPD = { ford: () => 0.55, forest: t => t === "cavalry" ? 0.65 : 0.88 };
  static FOREST_DMG = { arrow: 0.55 };
  static DMG = { ford: () => 1.25, forest: k => TerrainZones.FOREST_DMG[k] || 1 };
  constructor(list) { this.list = (list || []).map(z => Object.assign({}, z)); this.by = {}; for (const z of this.list) (this.by[z.k] = this.by[z.k] || []).push(z); this.fords = this.by.ford || []; this.river = null; this.hideT = 0; }
  at(x, y) { for (const z of this.list) if (x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h) return z; return null; }
  speed(x, y, type) { const z = this.at(x, y), f = z && TerrainZones.SPD[z.k]; return f ? f(type) : 1; }
  dmg(x, y, kind) { const z = this.at(x, y), f = z && TerrainZones.DMG[z.k]; return f ? f(kind) : 1; }
  /** 강 건너편으로 가려는 병사는 가까운 여울목으로 돌아가게 (길찾기 대신 가볍게: 강가 띠 안에서만 방향을 바꿈) */
  steer(x, y, vx, vy) { const R = this.river; if (!R || !this.fords.length || !vy) return null; const up = vy < 0, near = up ? y > R.y1 - 4 && y < R.y1 + 70 : y < R.y0 + 4 && y > R.y0 - 70; if (!near) return null;
    let best = null, bd = 1e9; for (const f of this.fords) { if (x > f.x + 10 && x < f.x + f.w - 10) return null; const cx = f.x + f.w / 2, d = Math.abs(cx - x); if (d < bd) { bd = d; best = cx; } }
    const sp = Math.hypot(vx, vy), tx = best - x, ty = (up ? R.y1 + 18 : R.y0 - 18) - y, d = Math.hypot(tx, ty) || 1; return [tx / d * sp, ty / d * sp]; }
  /** 숲 매복: 0.5초마다 숲 속 적 부대가 보이는지 정함 */
  hideTick(W) { if ((this.hideT -= W.dt) > 0) return; this.hideT = 0.5; const F = this.by.forest || []; if (!F.length) return;
    for (const S of W.squads) { if (S.side !== 1 || !S.alive) { S.hidden = false; continue; } const inF = F.some(z => S.cx > z.x && S.cx < z.x + z.w && S.cy > z.y && S.cy < z.y + z.h);
      if (!inF || S.engaged || S.engPrev || S.boss) { if (S.hidden) TerrainZones.reveal(W, S, false); continue; } if (S.seen) continue;
      let close = false; for (let i = 0; i < W.hi && !close; i++) if (W.alive[i] && W.side[i] === 0 && W.die[i] <= 0 && Math.abs(W.x[i] - S.cx) < 170 && Math.abs(W.y[i] - S.cy) < 170) close = true;
      if (close || (S.ai && S.ai.start >= 9999 && W.t > 40)) TerrainZones.reveal(W, S, true); else S.hidden = true; } } /* 아무도 안 오면 40초 뒤 복병이 스스로 덮침 */
  static reveal(W, S, say) { S.hidden = false; S.seen = true; if (S.ai && S.ai.start > W.t) S.ai.start = W.t; if (say && typeof showBanner === "function") showBanner("숲에서 복병이 뛰쳐나왔다!", false); }
}
class BattleField {
  constructor(def) {
    this.height = new HeightMap(def.hills);
    this.wall = def.cityWall ? new CityWall(def.cityWall) : null;
    this.assist = this.wall ? new SiegeAssist(this.wall) : null; /* 사다리가 없는 관문도 돌격·충차 재보급 */
    this.sally = this.wall ? new Sally(this.wall) : null;
    this.ready = false;
    this.pin = new Map(); // 성벽 위에 고정된 병사 번호 → [x, y]
    this.zones = def.zones && def.zones.length ? new TerrainZones(def.zones) : null; if (this.zones && def.river) this.zones.river = def.river;
  }
  elev(x, y) { const h = this.height.at(x, y); return this.wall ? Math.max(h, this.wall.elevAt(x, y)) : h; }
  /* 내리막은 빨라지고 오르막은 느려진다 (언덕에서 쏟아져 내려오는 돌격) */
  speedMul(x, y, vx, vy) {
    const n = Math.hypot(vx, vy); if (n < 1) return 1;
    const e = 10, s = (this.height.at(x + vx / n * e, y + vy / n * e) - this.height.at(x, y)) / e;
    if (this.wall && this.wall.climbing(x, y)) return this.wall.climbSpd; /* 사다리: 보통 걸음의 45% (토성은 더 빨리) */
    return Math.max(0.75, Math.min(1.4, 1 - s * 1.6));
  }
  setup(W) {
    this.ready = true;
    if (!this.wall) return;
    W.walls = W.walls.filter(w => w[4] !== "city" && w[4] !== "gate").concat(this.wall.rects());
    /* 성을 지키는 쪽 궁병 부대를 성벽 위 통로에 한 줄로 세운다 */
    const defSide = 1 - this.wall.attSide, archers = W.squads.filter(S => S.side === defSide && RANGED.has(S.type) && S.alive && !S.guard && !S.boss);
    const spots = []; for (let x = 40; x < 730; x += 16) if (Math.abs(x - this.wall.gate.x) > this.wall.gate.w / 2 + 14) spots.push(x);
    let k = 0;
    for (const S of archers) for (const i of S.members) {
      if (!W.alive[i] || k >= spots.length * this.wall.rows) continue; /* 성벽 위는 한 줄만(대도시는 두 줄) — 두 줄이면 무적 포대가 되기 쉬움, 나머지는 성 안쪽에 */
      const row = (k / spots.length) | 0, x = spots[k % spots.length] + row * 8, y = this.wall.walkY + (row ? 16 : -6);
      this.pin.set(i, [x, y]); W.x[i] = W.px[i] = x; W.y[i] = W.py[i] = y; W.fx[i] = 0; W.fy[i] = -1; k++;
    }
    const inY = this.wall.attSide ? this.wall.y + 40 : this.wall.front - 40; /* 성벽 위에 못 선 나머지는 성 안쪽에서 대기 (예전엔 성벽 위 자리로 가려다 성문 길 옆 벽에 붙어 있었다) */
    for (const S of archers) { S.onWall = true; S.cy = inY; S.order = { kind: "hold", tx: S.cx, ty: inY }; if (S.ai) S.ai.hold = true; }
  }
  /* 성벽 위 병사는 자리를 지킨다 (밀려나지 않음) */
  pinned(W, i) { const p = this.pin.get(i); if (!p) return false; W.x[i] = p[0]; W.y[i] = p[1]; return true; }
  tick(W) {
    if (!this.ready) this.setup(W);
    if (this.zones) this.zones.hideTick(W);
    const L0 = this.wall; if (L0 && L0.ladders.length && !L0.ladders[0].up && W.t >= L0.ladderAt) L0.raiseLadders(W); if (L0) L0.ladderTick(W);
    if (L0) L0.dropTick(W);
    if (L0) L0.ramTick(W);
    if (L0) (this.stages || (this.stages = new SiegeStages())).tick(W, L0);
    if (this.assist) this.assist.tick(W);
    if (this.sally) this.sally.tick(W);
    const g = this.wall && this.wall.gate; if (!g || g.open) return;
    /* 성문 앞에 붙은 적 병사 수만큼 성문 체력이 깎인다 */
    let n = 0; const L = this.wall, a = L.attSide, gy0 = a ? L.y0 - L.top * 1.9 - 46 : L.y - 4, gy1 = a ? L.y0 - L.top * 1.9 + 4 : L.y + 46;
    for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.side[i] === a && W.die[i] <= 0 && Math.abs(W.x[i] - g.x) < g.w * 0.9 && W.y[i] > gy0 && W.y[i] < gy1) n++;
    g.damage(Math.min(n, 20) * W.dt * 0.08); /* 성문에 동시에 붙을 수 있는 건 14명분까지 (상담: 성문만 치는 게 늘 유리하지 않게) */
    if (g.hp <= 0) { g.open = true; g.breached = true; g.sally = false; W.walls = W.walls.filter(w => w[4] !== "city" && w[4] !== "gate").concat(L.rects()); if (typeof showBanner === "function") showBanner("성문이 부서졌다! 안으로 쏟아져 들어온다", false); }
  }
}
/* 2026-12-14 공성·수성 흐름 알림: 접근 → 성문 공격 → 성문 위태 → (함락) → 성 안 백병전 → 관아. 단계마다 한 번만 */
class SiegeStages {
  static LIST = [
    { k: "near", when: (W, L, g) => W.t > 1.5, def: "적군이 성으로 다가온다!", att: "성을 친다! 성문을 노려라" },
    { k: "hit", when: (W, L, g) => g.hp < g.hp0 * .85, def: "성문이 공격받고 있다!", att: "성문이 흔들린다!" },
    { k: "low", when: (W, L, g) => g.hp < g.hp0 * .35 && !g.breached, def: "성문이 위태롭다! 성문 뒤를 막아라", att: "조금만 더! 성문이 무너진다" },
    { k: "melee", when: (W, L, g) => g.breached && W.t > g.brT + 3, def: "성 안 백병전이다!", att: "성 안으로! 백병전이다" },
    { k: "hq", when: (W, L, g) => g.breached && W.t > g.brT + 10, def: "관아를 사수하라!", att: "관아를 점령하라!" }
  ];
  constructor() { this.done = new Set(); }
  tick(W, L) { const g = L.gate; if (!g || W.over) return; if (g.hp0 === undefined) g.hp0 = Math.max(1, g.hp); if (g.breached && g.brT === undefined) g.brT = W.t;
    for (const st of SiegeStages.LIST) if (!this.done.has(st.k) && st.when(W, L, g)) { this.done.add(st.k); if (typeof showBanner === "function") showBanner(L.attSide ? st.def : st.att, false); break; } }
}
function fieldElev(x, y) { return typeof W !== "undefined" && W && W.field ? W.field.elev(x, y) : 0; }
