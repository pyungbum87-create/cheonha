// =====================================================================
// 후열 대기 (2026-12-22 사장님 "자연스러운 동작으로", 상담 「삼국지 전투 개선」)
//  - 앞이 막혀 밀리기만 하는 병사는 잠깐 서서 기다렸다가 자리가 나면 나아간다(예전엔 수성에서 70~80%가 제자리 헛걸음).
//  - 0.4초마다 "가려던 거리"와 "실제로 나아간 거리"를 견줘 35%도 못 갔으면 0.6~1.4초 쉰다. 무작위(W.R)는 쓰지 않아 재현이 같다.
//  - 전략 화면이 띄운 전투(ext)에만 적용. 장수·적장은 제외.
// =====================================================================
class CrowdCalm {
  static STEP = 8; static MOVE = new Set(["move", "charge", "retreat", "flank"]);
  static of(W) { return W.calm || (W.calm = new CrowdCalm()); }
  static on(W) { return !!W.def.ext && !W.def.duel && !(W.def.cityWall && !W.def.cityWall.attSide); } /* 우리가 성을 칠 때는 성문으로 몰려드는 힘이 승패라 예전 규칙 그대로 */
  constructor() { this.x = new Float32Array(MAXU); this.y = new Float32Array(MAXU); this.want = new Float32Array(MAXU); this.until = new Float32Array(MAXU); this.gen = new Uint16Array(MAXU); this.n = new Uint8Array(MAXU); }
  /** 부대 중심과 병사들이 45 넘게 벌어졌으면 중심을 병사들 쪽으로 (중심만 앞서 가 서로 못 찾고 멈추던 것) */
  static regroup(W, S) { if ((S.lagAvg || 0) < 45 || CrowdCalm.MOVE.has(S.order.kind) || S.hero || S.ship || S.onWall || !S.alive) return; let x = 0, y = 0, n = 0; for (const i of S.members) if (W.alive[i] && W.die[i] <= 0) { x += W.x[i]; y += W.y[i]; n++; } if (!n) return; S.cx += (x / n - S.cx) * 0.08; S.cy += (y / n - S.cy) * 0.08; }
  /** 이번 틱에 걸을 비율(1 = 그대로, 0 = 서서 기다림) */
  walk(W, i, vx, vy) {
    if (this.gen[i] !== W.gen[i]) { this.gen[i] = W.gen[i]; this.x[i] = W.x[i]; this.y[i] = W.y[i]; this.want[i] = 0; this.until[i] = 0; this.n[i] = 0; }
    this.want[i] += Math.hypot(vx, vy) * W.dt;
    if ((W.tick + i) % CrowdCalm.STEP === 0) {
      const net = Math.hypot(W.x[i] - this.x[i], W.y[i] - this.y[i]);
      if (W.t >= this.until[i] && this.want[i] > 2) {
        if (net < this.want[i] * 0.35) { this.n[i] = Math.min(CrowdCalm.MOVE.has(W.squads[W.sq[i]].order.kind) ? 1 : 3, this.n[i] + 1); this.until[i] = W.t + (0.5 + (i * 37 % 9) * 0.08) * this.n[i]; } /* 계속 막히면 점점 오래(최대 약 3초), 가는 길이면 짧게 기다린다 */
        else this.n[i] = 0; }
      this.x[i] = W.x[i]; this.y[i] = W.y[i]; this.want[i] = 0;
    }
    return W.t < this.until[i] ? 0 : 1;
  }
}
