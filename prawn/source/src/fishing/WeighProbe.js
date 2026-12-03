import { WEIGH } from '../config/balance.js';

// 秤虾(무게 확인): 입질 중 대를 아주 천천히(3~8cm/s) 0.3초 이상 들어 줄을 팽팽히 하면 '묵직함'을 확인 →
// 그 입질에 챔질하면 성공률 +10%p, 걸린 뒤 빠질 확률 0.8배. 너무 세게(12cm/s~챔질 속도 미만) 0.25초 넘게 당기면 새우가 미끼를 놓음
export class WeighProbe {
  constructor() { this.reset(); }
  reset() { this.t = 0; this.rough = 0; this.ok = false; }
  // vy: 초릿대 상승 속도(m/s), active: 입질이 '잡은' 단계인지, held: 화면을 누르고 있는지. 반환: 'weighed' | 'scared' | null
  update(dt, vy, active, held) {
    if (!active || !held) { this.t = Math.max(0, this.t - dt * 2); this.rough = 0; return null; }
    if (vy >= WEIGH.slow[0] && vy <= WEIGH.slow[1]) { this.t += dt; if (!this.ok && this.t >= WEIGH.hold) { this.ok = true; return 'weighed'; } }
    else if (vy > WEIGH.rough && vy < WEIGH.strike) { this.rough += dt; if (this.rough > WEIGH.roughTime) { this.rough = 0; return Math.random() < WEIGH.scareChance ? 'scared' : null; } }
    else this.rough = 0;
    return null;
  }
}
