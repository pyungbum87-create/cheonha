import { STOCK } from '../config/balance.js';

// 수조 속 새우 수(논리 개체군). 화면의 생물과 별개로 숫자만 관리(Population Simulation + Visual Proxy).
// 잡힐 때마다 줄고(나·손님 모두), 방류로 늘어남. 밀도가 입질 빈도에 영향: (수/기준)^0.65, 최대 1.5배
export class TankStock {
  constructor() { this.n = STOCK.start; }
  take(k = 1) { this.n = Math.max(0, this.n - k); }
  add(k) { this.n = Math.min(STOCK.max, this.n + k); }
  get rate() { return Math.min(STOCK.maxRate, Math.pow(this.n / STOCK.base, STOCK.exp)); }
  reset() { this.n = STOCK.start; }
}
