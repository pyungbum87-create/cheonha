import { BAIT_WEAR, BAIT_SIZE } from '../config/balance.js';

// 미끼 닳음: 물에 담가 둔 시간으로 줄고(미끼별 수명), 헛챔질·뜯어먹힘에 한 번씩 깎임. 바늘마다 따로.
// 남은 양이 적으면 냄새·모양이 약해져 입질이 줄고, 0이면 미끼가 없어짐
export class BaitWear {
  constructor() { this.v = [0, 0]; this.def = BAIT_WEAR.default; }
  refill(id, slots) { this.def = BAIT_WEAR[id] || BAIT_WEAR.default; slots.forEach((on, i) => (this.v[i] = on ? 1 : 0)); }
  // 반환: 다 닳은 바늘 번호들
  tick(dt, slots) { const gone = []; slots.forEach((on, i) => { if (on && this.v[i] > 0) { this.v[i] -= dt / (this.def.life * 60); if (this.v[i] <= 0) { this.v[i] = 0; gone.push(i); } } }); return gone; }
  hit(slot, kind) { this.v[slot] = Math.max(0, this.v[slot] - this.def[kind]); return this.v[slot] <= 0; }
  static factor(v) { return v >= 0.7 ? 1 : v >= 0.4 ? 0.85 : v >= 0.15 ? 0.6 : v > 0 ? 0.3 : 0; }
  rate(slots, size) {
    const on = slots.map((b, i) => (b ? BaitWear.factor(this.v[i]) : -1)).filter((x) => x >= 0);
    return (on.length ? Math.max(...on) : 0) * (BAIT_SIZE[size] || BAIT_SIZE.M).rate;
  }
  left(slots) { const on = slots.map((b, i) => (b ? this.v[i] : -1)).filter((x) => x >= 0); return on.length ? Math.max(...on) : 0; }
}
