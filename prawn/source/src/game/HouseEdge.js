import { POINTS } from '../config/balance.js';

// 낚시터 사장의 조절 장치: 시간(판)마다 "운"을 하나 뽑고, 그 운에 맞는 목표 손익으로 새우 크기 분포를 살짝 치우침.
// 실력이 좋아 목표보다 많이 벌면 작은 새우 쪽으로, 너무 못 벌면 큰 쪽으로 천천히 당김(평균을 -10~+15P/시간 안에).
// 가족 대결 중에는 공정하게: 모두 같은 운, 조절(당김) 없음 → 실력대로.
export class HouseEdge {
  constructor() { this.luck = 0.5; this.b = 0; this.fair = false; }
  get B() { return POINTS.bias; }
  get target() { const [lo, hi] = POINTS.band; return lo + (hi - lo) * this.luck; }

  // 새 시간 시작: 운 뽑기(대결이면 서버가 준 운)
  begin(luck = Math.random(), fair = false) {
    this.luck = Math.min(1, Math.max(0, luck)); this.fair = fair;
    this.b = this.B.lo + (this.B.hi - this.B.lo) * this.luck;
  }

  // 진행 중 조절. value: 지금까지 번 가치(P), elapsed/total: 초
  update(dt, value, elapsed, total) {
    if (this.fair || elapsed < total * this.B.warmup) return;
    const hours = Math.max(1e-3, elapsed / 3600), projected = value / hours - POINTS.feePerHour; // 1시간 기준 예상 손익
    const err = this.target - projected;
    this.b = Math.min(this.B.max, Math.max(this.B.min, this.b + err * this.B.gain * dt * 60));
  }

  // 크기 등급 가중치 치우침 (등급 순서대로 exp(b·i))
  classes(list) { return list.map((c, i) => ({ ...c, w: c.w * Math.exp(this.b * i) })); }
  // 값비싼 생물(랍스터·게·장어)도 같은 방향으로 조금
  speciesW(id, w) { return w * Math.exp(this.b * ((POINTS.catchPer500[id] || 0) > POINTS.catchPer500.prawn ? 0.5 : 0)); }
}
