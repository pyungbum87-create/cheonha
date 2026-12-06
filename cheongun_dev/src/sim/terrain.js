// =====================================================================
// 천군 · 지형 구역 (2026-12-06 사장님 "지형을 활용한 방식을 천군에")
// 판 데이터 zones = [{ k, x, y, w, h }]
//   숲(forest): 기병은 느리고(65%) 보병도 조금(88%), 화살은 덜 맞음(0.55배).
//               숲 속 적 부대는 우리 병사가 가까이(170) 오거나 싸우기 전엔 안 보임 → 매복.
//   여울(ford): 얕은 물 — 느리고(55%) 맞으면 더 아픔(1.25배).
//   다리(bridge): 속도·피해는 그대로, 강을 건널 길로만 씀.
// 강(river = { y0, y1 })이 있으면 강가에서 건너편으로 가려는 병사를 가까운 여울·다리로 돌려 보낸다(길찾기 없이 가볍게).
// =====================================================================
class TerrainZones {
  static SPD = { ford: () => 0.55, forest: t => TerrainZones.FOREST_SPD[t] || 0.88 };
  static FOREST_SPD = { cavalry: 0.65 };
  static DMG = { ford: () => 1.25, forest: k => TerrainZones.FOREST_DMG[k] || 1 };
  static FOREST_DMG = { arrow: 0.55 };
  static CROSS = { ford: 1, bridge: 1 };
  constructor(def) {
    this.list = (def.zones || []).map(z => Object.assign({}, z)); this.by = {};
    for (const z of this.list) (this.by[z.k] = this.by[z.k] || []).push(z);
    this.cross = this.list.filter(z => TerrainZones.CROSS[z.k]); this.river = def.river || null; this.hideT = 0;
  }
  at(x, y) { for (const z of this.list) if (x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h) return z; return null; }
  speed(x, y, type) { const z = this.at(x, y), f = z && TerrainZones.SPD[z.k]; return f ? f(type) : 1; }
  dmg(x, y, kind) { const z = this.at(x, y), f = z && TerrainZones.DMG[z.k]; return f ? f(kind) : 1; }
  /** 건널 곳이 무너졌는지(벽이 덮었는지) — 3-4 가운데 다리처럼 */
  open(W, z) { const cx = z.x + z.w / 2, cy = z.y + z.h / 2; for (const w of W.walls) if (cx > w[0] && cx < w[0] + w[2] && cy > w[1] && cy < w[1] + w[3]) return false; return true; }
  steer(W, x, y, vx, vy) {
    const R = this.river; if (!R || !this.cross.length || !vy) return null;
    const up = vy < 0, near = up ? y > R.y1 - 4 && y < R.y1 + 70 : y < R.y0 + 4 && y > R.y0 - 70; if (!near) return null;
    let best = null, bd = 1e9;
    for (const f of this.cross) { if (!this.open(W, f)) continue; if (x > f.x + 8 && x < f.x + f.w - 8) return null; const cx = f.x + f.w / 2, d = Math.abs(cx - x); if (d < bd) { bd = d; best = cx; } }
    if (best === null) return null;
    const sp = Math.hypot(vx, vy), tx = best - x, ty = (up ? R.y1 + 18 : R.y0 - 18) - y, d = Math.hypot(tx, ty) || 1; return [tx / d * sp, ty / d * sp];
  }
  /** 숲 매복: 0.5초마다 숲 속 적 부대가 보이는지 정함 */
  tick(W) {
    if ((this.hideT -= W.dt) > 0) return; this.hideT = 0.5; const F = this.by.forest || []; if (!F.length) return;
    for (const S of W.squads) {
      if (S.side !== 1 || !S.alive) { S.hidden = false; continue; }
      const inF = F.some(z => S.cx > z.x && S.cx < z.x + z.w && S.cy > z.y && S.cy < z.y + z.h);
      if (!inF || S.engaged || S.engPrev || S.boss) { if (S.hidden) TerrainZones.reveal(W, S, true); continue; } /* 숨어 있던 부대가 뛰쳐나오면 알림 */
      if (S.seen) continue;
      let close = false; for (let i = 0; i < W.hi && !close; i++) if (W.alive[i] && W.side[i] === 0 && W.die[i] <= 0 && Math.abs(W.x[i] - S.cx) < 170 && Math.abs(W.y[i] - S.cy) < 170) close = true;
      if (close) TerrainZones.reveal(W, S, true); else S.hidden = true;
    }
  }
  static reveal(W, S, say) { S.hidden = false; S.seen = true; if (S.ai && S.ai.start > W.t) S.ai.start = W.t; if (say && typeof showBanner === "function") showBanner(S.ambushSay || "숲에서 복병이 뛰쳐나왔다!", false); }
}
