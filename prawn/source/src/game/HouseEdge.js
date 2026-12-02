import { POINTS } from '../config/balance.js';

// 낚시터 사장의 조절 장치. 판마다 목표 손익(1시간 기준)이 정해지면, 손잡이 u 하나로
//  - 크기 치우침 b (u<0: 작은 새우가 잦음, u>0: 큰 것이 잦음)
//  - 입질 빈도 rate (u<0: 입질이 뜸함, u>0: 조금 잦음)
// 를 함께 움직여 그 목표 쪽으로 천천히 당김. 가족 대결 중(fair)에는 당김 없이 모두 같은 목표 → 실력대로.
export class HouseEdge {
  constructor() { this.target = 0; this.u = 0; this.fair = false; }
  get C() { return POINTS.control; }
  get b() { const C = this.C; return this.u < 0 ? -this.u * C.bMin : this.u * C.bMax; }
  get rate() { const C = this.C; return this.u < 0 ? 1 + this.u * (1 - C.rateMin) : 1 + this.u * (C.rateMax - 1); }

  // 목표(1시간 기준 P)로 손잡이 첫 위치를 잡음
  begin(target = 0, fair = false) {
    const C = this.C; this.target = target; this.fair = fair;
    const d = target - C.at0; this.u0 = this.u = Math.max(-1, Math.min(1, d < 0 ? d / C.slopeDown : d / C.slopeUp));
  }

  // 진행 중 조절: "지금쯤 이만큼 벌었어야 한다"는 목표 곡선과 실제 번 가치(P)의 차이만큼 손잡이를 돌림(천천히)
  update(dt, value, elapsed, total) {
    if (this.fair || elapsed < total * this.C.warmup) return;
    const C = this.C, want = ((POINTS.feePerHour + this.target) * elapsed) / 3600;
    const goal = Math.max(-1, Math.min(1, this.u0 + (want - value) / C.errScale));
    const step = C.slew * dt; this.u += Math.max(-step, Math.min(step, goal - this.u));
  }

  classes(list) { const b = this.b; return list.map((c, i) => ({ ...c, w: c.w * Math.exp(b * i) })); }
  speciesW(id, w) { return w * Math.exp(this.b * ((POINTS.catchPer500[id] || 0) > POINTS.catchPer500.prawn ? 0.5 : 0)); }
}
