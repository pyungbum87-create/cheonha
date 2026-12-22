// =====================================================================
// 수군전 규칙 (2026-12-22 사장님 "수군 전투도 자연스럽게, 한계가 있으면 그 부분을 피해서", 상담 「삼국지 전투 개선」)
//  - 배 한 척이 한 덩어리로 미끄러지고, 병사는 갑판 위 정해진 자리에 붙어 활쏘기·찌르기만 한다(걷지 않으니 어색할 것이 없다).
//  - 배는 뱃길 3개를 따라 앞으로만 나아간다: 제자리 회전·뒤돌기·지나치기 없음. 아군은 위로, 적은 아래로.
//  - 활(저절로) · 불화살(불이 붙으면 배와 병사가 깎임) · 들이받기(정면) · 갈고리로 묶고 갑판 싸움 · 기울며 가라앉기.
//  - 끝: 기함이 가라앉으면 바로 승패, 150초면 기함 60% + 함대 40%로 판정.
//  수치는 상담 권장값에서 시작한 추정값. 배 길이 L, 폭 B.
// =====================================================================
class Ship {
  static L = 180; static B = 82; static CRUISE = 40; static RAM = 118;
  constructor(id, side, lane, x, y, flag) { Object.assign(this, { id, side, lane, x, y, flag, vx: 0, vy: 0, hp: flag ? 190 : 100, hp0: flag ? 190 : 100, mode: "line", fire: 0, tie: null, tieT: 0, sink: 0, goal: null, ph: id * 1.7, fireCd: 8 + id * 1.9, ramCd: 0, seats: [], hitT: -9, heel: 0 }); }
  get up() { return this.side ? 1 : -1; }            /* 나아가는 쪽 (아군 위 = -1) */
  /** 배가 상함. 0이 되면 가라앉기 시작 (sinking이 처리) */
  damage(n) { this.hp = Math.max(0, this.hp - n); }
  scuttle() { this.sink = 0.001; this.hp = 0; }
  get live() { return this.hp > 0 && !this.sink; }
  get bow() { return this.y + this.up * Ship.L * 0.46; }
}
class Fleet {
  static SEC = 150; static LANES = [215, 375, 535]; static GAP = 118; /* 활을 쏘며 버티는 뱃머리 사이 거리 */
  /* 갑판 자리(배 길이·폭 비율, 뱃머리 쪽이 +): 앞 두 줄 = 창병, 뒤 = 궁병 */
  static SEAT = { spear: [[0.215, -0.13], [0.215, 0.13], [0.125, -0.21], [0.125, 0], [0.125, 0.21]], archer: [[0.035, -0.27], [0.035, 0], [0.035, 0.27], [-0.055, -0.29], [-0.055, 0], [-0.055, 0.29], [-0.145, -0.29], [-0.145, 0.29], [-0.145, 0], [0.125, 0]], lead: [[-0.1, 0]] };
  constructor(W, list) {
    this.ships = list.map((q, k) => new Ship(k, q.side, q.lane, q.x, q.y, q.flag)); this.seat = new Map(); this.said = {};
    for (const s of this.ships) { const c = { spear: 0, archer: 0, lead: 0 };
      for (const S of W.squads) { if (S.shipKey !== list[s.id].key) continue; S.ship = s; S.noRout = 1; const kind = S.hero || S.boss ? "lead" : RANGED.has(S.type) ? "archer" : "spear";
        for (const i of S.members) { const P = Fleet.SEAT[kind], p = P[c[kind]++ % P.length]; this.seat.set(i, [s, p[0], p[1]]); this.pinned(W, i); W.px[i] = W.x[i]; W.py[i] = W.y[i]; } } }
  }
  /** 병사를 갑판 자리에 붙인다 (밀려나지 않음). 배에 탄 병사면 true */
  pinned(W, i) { const q = this.seat.get(i); if (!q) return false; const s = q[0]; W.x[i] = s.x + q[2] * Ship.B; W.y[i] = s.y + s.up * q[1] * Ship.L + Fleet.bob(W, s); return true; }
  /** 물결에 따라 아주 조금 오르내림 (배와 병사가 같이) */
  static bob(W, s) { return Math.sin(W.t * 1.9 + s.ph) * 1.3; }
  foes(s) { return this.ships.filter(q => q.side !== s.side && q.live); }
  /** 같은 뱃길 앞쪽에서 가장 가까운 적선 */
  ahead(s) { let b = null, bd = 1e9; for (const q of this.foes(s)) { const dx = Math.abs(q.x - s.x), d = Math.abs(q.y - s.y); if (dx < Ship.B * 0.95 && d < bd) { bd = d; b = q; } } return b; }
  near(s) { let b = null, bd = 1e9; for (const q of this.foes(s)) { const d = Math.abs(q.x - s.x) * 1.3 + Math.abs(q.y - s.y); if (d < bd) { bd = d; b = q; } } return b; }
  crew(W, s) { let n = 0; for (const [i, q] of this.seat) if (q[0] === s && W.alive[i] && W.die[i] <= 0) n++; return n; }
  tick(W) {
    const dt = W.dt; for (const s of this.ships) { s.px = s.x; s.py = s.y; }
    for (const S of W.squads) { if (!S.ship) continue; const s = S.ship, o = S.order; S.morale = Math.max(S.morale, 60); S.routed = false;
      if (S.side === 0 && !S.hero && Fleet.GO.has(o.kind)) { const E = o.target !== undefined ? W.squads[o.target] : null; s.goal = E ? [E.cx, E.cy] : [o.tx, o.ty]; s.mode = Fleet.CALM.has(o.kind) ? "goto" : "ram"; }
      S.order = { kind: "hold" }; S.charging = 0; S.cx = s.x; S.cy = s.y; S.fx = 0; S.fy = s.up; }
    if (W.t > 0.3) for (const s of this.ships) this.sail(W, s, dt);
    this.apart(); this.contact(W);
    for (const s of this.ships) { this.burn(W, s, dt); this.shootFire(W, s, dt); this.sinking(W, s, dt); }
    this.board(W); this.foeMind(W); this.stage(W);
    if (this.salvo) this.salvo = this.salvo.filter(a => { if (W.t < a.t) return true; if (a.to.live) { a.to.fire = Math.max(a.to.fire, a.to.mode === "guard" ? 4 : 8); a.to.damage(4); W.fxq.push({ k: "bslam", x: a.to.x, y: a.to.y, hit: true, r: 30 }); } return false; });
  }
  /* 물 위 움직임: 목표 속도까지 1.5초쯤 걸려 붙고, 옆으로는 나아가는 동안에만 천천히 */
  sail(W, s, dt) {
    if (s.sink || s.tie) { s.vx *= 0.9; s.vy *= 0.92; s.x += s.vx * dt; s.y += s.vy * dt; s.heel += (0 - s.heel) * dt; return; }
    const A = this.ahead(s) || this.near(s), up = s.up; let wy = 0, wx = 0;
    if (s === this.mine && (W.hin[0] || W.hin[1])) { wx = W.hin[0] * 34; wy = W.hin[1] * (W.hin[1] * up > 0 ? 58 : 30); s.mode = "line"; }
    else if (Fleet.MODE[s.mode]) { const v = Fleet.MODE[s.mode](this, W, s, A, up); wx = v[0]; wy = v[1]; }
    const k = Math.min(1, dt / 0.75); s.vx += (wx - s.vx) * k; s.vy += (wy - s.vy) * k * (Math.abs(wy) > 80 ? 1.4 : 1); s.x += s.vx * dt; s.y += s.vy * dt; s.heel += (Math.max(-1, Math.min(1, s.vx / 30)) - s.heel) * Math.min(1, dt * 1.5);
    s.x = Math.max(70, Math.min(680, s.x)); s.y = Math.max(120, Math.min(W.FH - 110, s.y));
  }
  static CALM = new Set(["move"]); static GO = new Set(["move", "charge", "attack", "flank"]);
  static MODE = {
    /* 줄을 지어 나아가다 활 거리에서 버틴다. 뒷줄은 앞줄 뒤에서 기다린다 */
    line: (F, W, s, A, up) => { const wx = Math.max(-14, Math.min(14, (Fleet.LANES[s.lane] - s.x) * 0.5)); if (!A) return [wx, up * 20]; const gap = Math.abs(A.y - s.y) - Ship.L * 0.92, want = Fleet.GAP + (s.flag ? 70 : 0); return [wx, gap > want + 6 ? up * Math.min(Ship.CRUISE, (gap - want) * 0.9) : gap < want - 40 ? -up * 12 : 0]; },
    goto: (F, W, s, A, up) => { const g = s.goal; if (!g) { s.mode = "line"; return [0, 0]; } const dx = g[0] - s.x, dy = g[1] - s.y; if (Math.hypot(dx, dy) < 14) { s.mode = "guard"; s.guardT = W.t + 6; return [0, 0]; } return [Math.max(-24, Math.min(24, dx)), Math.max(-1, Math.min(1, dy / 40)) * (dy * up > 0 ? 52 : 26)]; },
    ram: (F, W, s, A, up) => { const T = F.ahead(s) || F.near(s); if (!T) { s.mode = "line"; return [0, 0]; } const dx = T.x - s.x; return [Math.max(-40, Math.min(40, dx * 0.9)), up * (Math.abs(dx) > Ship.B * 0.6 && Math.abs(T.y - s.y) < Ship.L * 1.25 ? 6 : Ship.RAM)]; },
    guard: (F, W, s) => { if (s.guardT && W.t > s.guardT) { s.guardT = 0; s.mode = "line"; } return [0, 0]; },
    back: (F, W, s, A, up) => { if (W.t > (s.guardT || 0)) { s.guardT = 0; s.mode = "line"; } return [0, -up * 30]; }
  };
  /* 우리 편끼리 겹치지 않게: 옆이면 옆으로, 앞뒤면 뒤 배가 물러섬 */
  apart() { const L = this.ships.filter(s => !s.sink); for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const p = L[a], q = L[b]; if (p.side !== q.side) continue; const dx = q.x - p.x, dy = q.y - p.y, ox = Ship.B + 12 - Math.abs(dx), oy = Ship.L * 0.95 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue;
    if (ox < oy) { const m = ox * 0.12 * (dx >= 0 ? 1 : -1); if (!p.tie) p.x -= m; if (!q.tie) q.x += m; } else { const back = (dy * p.up > 0) ? p : q; if (!back.tie) { back.y -= back.up * oy * 0.12; back.vy *= 0.8; } } } }
  /* 적선과 뱃머리가 닿음: 빠르면 들이받기, 그 뒤 갈고리로 묶어 갑판 싸움 */
  contact(W) {
    for (const s of this.ships) { if (s.side || !s.live) continue; for (const q of this.foes(s)) { const dx = Math.abs(q.x - s.x), d = s.y - q.y; if (dx > Ship.B * 0.85 || d > Ship.L * 0.92) continue;
      const m = (Ship.L * 0.92 - d) / 2; s.y += m; q.y -= m; if (s.tie || q.tie) { s.vy = Math.max(0, s.vy); q.vy = Math.min(0, q.vy); continue; } if (W.t < s.ramCd && W.t < q.ramCd) continue;
      const v = q.vy - s.vy; s.ramCd = q.ramCd = W.t + 17; s.tie = q; q.tie = s; s.tieT = q.tieT = W.t + 12;
      if (v > 62) { const at = Math.abs(s.vy) >= Math.abs(q.vy) ? s : q, df = at === s ? q : s, pw = Math.min(1.25, v / 110) * (df.mode === "guard" ? 0.6 : 1); df.damage(34 * pw); at.damage(9); df.hitT = at.hitT = W.t; W.fxq.push({ k: "ramhit", x: (s.x + q.x) / 2, y: (s.y + q.y) / 2 }, { k: "banner", text: at.side ? "적선이 들이받았다! 갑판 싸움이다" : "적선을 들이받았다! 갑판 싸움이다" }); this.toss(W, df, 2, at); }
      else this.say(W, "tie", "뱃전이 맞닿았다! 갈고리를 걸고 갑판 싸움이다"); s.vy = q.vy = 0; s.mode = s.mode === "ram" ? "line" : s.mode; q.mode = "line"; } }
    for (const s of this.ships) if (s.tie && (W.t > s.tieT || !s.tie.live || !s.live)) { const q = s.tie; s.tie = null; if (q.tie === s) q.tie = null; if (s.live) s.vy = -s.up * 34; if (q.live) q.vy = -q.up * 34; }
  }
  /* 충격에 병사 몇이 물에 떨어짐 */
  toss(W, s, n, by) { let k = 0; for (const [i, q] of this.seat) { if (q[0] !== s || k >= n || !W.alive[i] || W.die[i] > 0) continue; const S = W.squads[W.sq[i]]; if (S.hero || S.boss) continue; W.hp[i] = 0; unitDown(W, i, by ? W.squads.find(T => T.ship === by) || null : null); k++; } }
  /* 묶인 두 배: 앞쪽 창병이 맞은편 앞 병사를 찌른다 */
  board(W) {
    for (const [i, q] of this.seat) { const s = q[0]; if (!s.tie || !W.alive[i] || W.die[i] > 0) continue; const S = W.squads[W.sq[i]], lead = S.hero || S.boss; if (RANGED.has(S.type) && !lead) continue;
      let t = -1, bd = 118; for (const [j, r] of this.seat) { if (r[0] !== s.tie || !W.alive[j] || W.die[j] > 0) continue; const d = Math.hypot(W.x[j] - W.x[i], W.y[j] - W.y[i]); if (d < bd) { bd = d; t = j; } }
      if (t < 0) continue; const dx = W.x[t] - W.x[i], dy = W.y[t] - W.y[i], d = Math.hypot(dx, dy) || 1; W.fx[i] = dx / d; W.fy[i] = dy / d; if (lead) continue; W.tgt[i] = t;
      if (W.cd[i] <= 0) { W.cd[i] = 1.25 + (i % 5) * 0.08; const T = W.squads[W.sq[t]]; if (!T.hero && !T.boss) hitUnit(W, i, t, S, 0.62); } } }
  burn(W, s, dt) { if (s.fire <= 0 || s.sink) return; const g = s.mode === "guard"; s.fire -= dt * (g ? 2.2 : 1); s.damage(dt * (g ? 1.6 : 3.4)); s.burnT = (s.burnT || 0) + dt; if (s.burnT > 2.6) { s.burnT = 0; this.toss(W, s, 1); } }
  /* 불화살: 배마다 재사용 대기, 활 거리 안의 가장 가까운 적선 */
  shootFire(W, s, dt) { s.fireCd -= dt; if (!s.live || s.fireCd > 0 || s.mode === "guard") return; const T = this.near(s); if (!T || Math.abs(T.x - s.x) > 210 || Math.abs(T.y - s.y) > Ship.L * 2.1 || !this.crew(W, s)) { s.fireCd = 1; return; }
    s.fireCd = 17 + (s.id * 5 % 7); this.fireAt(W, s, T); }
  fireAt(W, s, T) { W.fxq.push({ k: "firevolley", x0: s.x, y0: s.y + s.up * 30, x1: T.x, y1: T.y }); (this.salvo || (this.salvo = [])).push({ t: W.t + 0.95, to: T }); if (!s.side) this.say(W, "fire", "불화살을 쏘아라!"); }
  sinking(W, s, dt) {
    if (!s.sink && (s.hp <= 0 || this.crew(W, s) === 0)) { s.scuttle(); W.fxq.push({ k: "shipsink", x: s.x, y: s.y }, { k: "banner", text: s.flag ? (s.side ? "적 기함이 가라앉는다!" : "우리 기함이 가라앉는다!") : s.side ? "적선 한 척을 가라앉혔다!" : "우리 배 한 척이 가라앉는다!" }); }
    if (s.sink) { const a = s.sink; s.sink = Math.min(1, s.sink + dt / 3.4); if (a < 0.35 && s.sink >= 0.35) for (const [i, q] of this.seat) if (q[0] === s && W.alive[i] && W.die[i] <= 0 && i !== W.heroI) { W.hp[i] = 0; unitDown(W, i, null); } } }
  /* 적 함대: 활로 견주다가 차례로 한 척씩 돌격. 뒷줄은 앞이 비면 나온다 */
  foeMind(W) { if (W.t < (this.nextMind || 26)) return; this.nextMind = W.t + 13; const c = this.ships.filter(s => s.side && s.live && !s.tie && s.mode === "line" && !s.flag && this.ahead(s)); if (c.length) { c.sort((a, b) => b.hp - a.hp); c[0].mode = "ram"; this.say(W, "ram", "적선이 들이받으러 온다!"); } else { const f = this.ships.find(s => s.side && s.flag && s.live && !s.tie); if (f && W.t > 70) f.mode = "ram"; } }
  /* 자동 지휘(시험·오래 손을 놓았을 때): 앞줄부터 차례로 돌격 */
  stage(W) { if (W.t < (this.nextAuto || 38)) return; this.nextAuto = W.t + 15; if (this.cmdT && W.t - this.cmdT < 25) return; const c = this.ships.filter(s => !s.side && s.live && !s.tie && s.mode === "line" && !s.flag && this.ahead(s)); if (c.length) c.sort((a, b) => b.hp - a.hp)[0].mode = "ram"; }
  say(W, k, t) { if ((this.said[k] || -99) > W.t - 9) return; this.said[k] = W.t; W.fxq.push({ k: "banner", text: t }); }
  /** 장수 기술이 배에도 닿으면 배가 상한다 */
  skillHit(A) { const cx = A.a === "line" ? A.x + A.ux * A.len * 0.5 : A.x, cy = A.a === "line" ? A.y + A.uy * A.len * 0.5 : A.y; for (const s of this.ships) if (s.live && s.side !== A.S.side && Math.abs(s.x - cx) < Ship.B * 0.5 + 34 && Math.abs(s.y - cy) < Ship.L * 0.5 + 30) { s.damage(Math.min(9, (A.dmg || 4) * 0.45)); s.hitT = -9; } }
  get mine() { return this.ships.find(s => !s.side && s.flag); }
  /** 지휘 단추: ram 돌격 · fire 불화살 · guard 방어(멈춰 불을 끄고 덜 맞음) · back 물러나기. ids = 고른 배(없으면 모두) */
  command(W, k, ids) { this.cmdT = W.t; const all = !ids || !ids.length, L = this.ships.filter(s => !s.side && s.live && (all || ids.includes(s.id))), f = Fleet.ORDER[k]; return f ? f(this, W, L, all) : 0; }
  setMode(L, mode, until) { for (const s of L) { s.mode = mode; s.goal = null; s.guardT = until; } return L.length; }
  static ORDER = {
    ram: (F, W, L, all) => F.setMode(all ? L.filter(s => !s.flag) : L, "ram", 0), /* 모두에게 내리면 기함은 남는다 */
    guard: (F, W, L) => F.setMode(L, "guard", W.t + 12), back: (F, W, L) => F.setMode(L, "back", W.t + 5),
    fire: (F, W, L) => { let n = 0; for (const s of L) { const T = F.near(s); if (T && s.fireCd < 12 && Math.abs(T.y - s.y) < Ship.L * 2.4) { s.fireCd = 17; F.fireAt(W, s, T); n++; } } if (!n) W.fxq.push({ k: "tip", text: "불화살을 다시 메기는 중" }); return n; }
  };
  score(side) { const L = this.ships.filter(s => s.side === side), f = L.find(s => s.flag), r = s => Math.max(0, s.hp) / s.hp0; return 0.6 * (f ? r(f) : 0) + 0.4 * L.reduce((n, s) => n + r(s), 0) / (L.length || 1); }
}
/** 수군전 끝: 기함 침몰 = 바로 승패, 시간이 다 되면 남은 배로 판정 */
class FleetEnd extends Objective {
  constructor(o) { super("end"); this.o = o; }
  check(W) { const F = W.naval; if (!F) return null; const a = F.ships.find(s => !s.side && s.flag), b = F.ships.find(s => s.side && s.flag);
    if (b.sink >= 0.9) return { win: true, why: "적 기함을 가라앉혔다" }; if (a.sink >= 0.9) return { win: false, why: "우리 기함이 가라앉았다" };
    if (W.t < Fleet.SEC) return null; const x = F.score(0), y = F.score(1); return x >= y ? { win: true, why: `해가 저물도록 버텨 강을 지켰다 (함대 ${Math.round(x * 100)} 대 ${Math.round(y * 100)})` } : { win: false, why: `강을 내주었다 (함대 ${Math.round(x * 100)} 대 ${Math.round(y * 100)})` }; }
}
OBJECTIVE_TYPES.fleet = FleetEnd;
