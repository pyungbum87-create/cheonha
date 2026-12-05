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

class CityWall {
  constructor(spec) {
    this.y = spec.y; this.depth = spec.depth || 130; this.top = spec.top || 62;
    const g = spec.gate || { x: 375, w: 80, hp: 100 };
    this.gate = { x: g.x, w: g.w || 80, hp: g.hp || 100, hp0: g.hp || 100, open: false };
    this.attSide = spec.attSide === 0 ? 0 : 1; /* 성을 치는 쪽 (1 = 적이 위에서 온다, 0 = 우리가 아래에서 친다) */
  }
  get y0() { return this.y - this.depth; }
  get walkY() { return this.y - this.depth * 0.5; }
  get front() { return this.y0 - this.top; } /* 바깥 적이 설 수 있는 가장 가까운 줄 (그림 속 성가퀴 높이만큼 더 바깥) */
  /* 못 지나가는 구역: 성문 왼쪽·오른쪽 성벽, 그리고 닫힌 성문 */
  rects() {
    const g = this.gate, gx0 = g.x - g.w / 2, gx1 = g.x + g.w / 2, r = [[-60, this.front, gx0 + 60, this.y - this.front, "city"], [gx1, this.front, 870 - gx1, this.y - this.front, "city"]];
    if (!g.open) { const f = this.y0 - this.top * 1.9; r.push([gx0 - 40, f, g.w + 80, this.front - f, "gate"], [gx0, this.front, g.w, this.y - this.front, "gate"]); } /* 성문 누각이 높아서 그 앞은 더 바깥에서 막힌다 */
    return r;
  }
  /* 성벽 위 통로는 높다(성문 구간 제외) */
  elevAt(x, y) {
    if (y < this.y0 + 12 || y > this.y - 12) return 0;
    if (Math.abs(x - this.gate.x) < this.gate.w / 2) return 0;
    return this.top;
  }
}

class BattleField {
  constructor(def) {
    this.height = new HeightMap(def.hills);
    this.wall = def.cityWall ? new CityWall(def.cityWall) : null;
    this.ready = false;
    this.pin = new Map(); // 성벽 위에 고정된 병사 번호 → [x, y]
  }
  elev(x, y) { const h = this.height.at(x, y); return this.wall ? Math.max(h, this.wall.elevAt(x, y)) : h; }
  /* 내리막은 빨라지고 오르막은 느려진다 (언덕에서 쏟아져 내려오는 돌격) */
  speedMul(x, y, vx, vy) {
    const n = Math.hypot(vx, vy); if (n < 1) return 1;
    const e = 10, s = (this.height.at(x + vx / n * e, y + vy / n * e) - this.height.at(x, y)) / e;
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
      if (!W.alive[i] || k >= spots.length * 2) continue;
      const row = (k / spots.length) | 0, x = spots[k % spots.length] + row * 8, y = this.wall.walkY + (row ? 16 : -6);
      this.pin.set(i, [x, y]); W.x[i] = W.px[i] = x; W.y[i] = W.py[i] = y; W.fx[i] = 0; W.fy[i] = -1; k++;
    }
    for (const S of archers) { S.onWall = true; S.order = { kind: "hold", tx: S.cx, ty: this.wall.walkY }; if (S.ai) S.ai.hold = true; }
  }
  /* 성벽 위 병사는 자리를 지킨다 (밀려나지 않음) */
  pinned(W, i) { const p = this.pin.get(i); if (!p) return false; W.x[i] = p[0]; W.y[i] = p[1]; return true; }
  tick(W) {
    if (!this.ready) this.setup(W);
    const g = this.wall && this.wall.gate; if (!g || g.open) return;
    /* 성문 앞에 붙은 적 병사 수만큼 성문 체력이 깎인다 */
    let n = 0; const L = this.wall, a = L.attSide, gy0 = a ? L.y0 - L.top * 1.9 - 46 : L.y - 4, gy1 = a ? L.y0 - L.top * 1.9 + 4 : L.y + 46;
    for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.side[i] === a && W.die[i] <= 0 && Math.abs(W.x[i] - g.x) < g.w * 0.9 && W.y[i] > gy0 && W.y[i] < gy1) n++;
    g.hp = Math.max(0, g.hp - Math.min(n, 30) * W.dt * 0.05); /* 붙은 적이 많아도 30명분까지만 */
    if (g.hp <= 0) { g.open = true; W.walls = W.walls.filter(w => w[4] !== "gate"); if (typeof showBanner === "function") showBanner("성문이 부서졌다! 안으로 쏟아져 들어온다", false); }
  }
}
function fieldElev(x, y) { return typeof W !== "undefined" && W && W.field ? W.field.elev(x, y) : 0; }
