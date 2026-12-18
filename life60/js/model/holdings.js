// 투자 상품: 같은 명령(monthly), 종류마다 다른 움직임(다형성)
import { PRODUCTS, TRADE_FEE } from '../data.js?v=10';

export class Holding {
  #value = 0; #invested = 0; #price = 100; #hist = [100];
  constructor(spec) { this.spec = spec; }
  // 시장 가격 지수(시작 100). 보유 여부와 상관없이 매달 기록 → 화면 그래프용
  get price() { return this.#price; }
  get priceHistory() { return this.#hist; }
  get lastChange() { const h = this.#hist; return h.length < 2 ? 0 : h[h.length - 1] / h[h.length - 2] - 1; }
  get id() { return this.spec.id; }
  get value() { return this.#value; }
  get invested() { return this.#invested; }
  get profit() { return this.#value - this.#invested; }
  buy(amount) { const net = amount * (1 - TRADE_FEE); this.#value += net; this.#invested += amount; return net; }
  sell(amount) {
    const a = Math.min(amount, this.#value);
    const ratio = this.#value > 0 ? a / this.#value : 0;
    this.#invested -= this.#invested * ratio; this.#value -= a; return a * (1 - TRADE_FEE);
  }
  // 하위 클래스가 한 달 수익률을 정한다
  rate(/* econ, rng */) { throw new Error('rate() 구현 필요'); }
  // 매달 현금으로 나오는 돈(배당·이자). 기본 없음
  payout() { return 0; }
  monthly(econ, rng) {
    const r = this.rate(econ, rng); this.#value = Math.max(0, this.#value * (1 + r));
    this.#price = Math.max(0.1, this.#price * (1 + r)); this.#hist.push(Math.round(this.#price * 100) / 100);
    return r;
  }
  toJSON() { return { id: this.id, v: this.#value, i: this.#invested, p: this.#price, ph: this.#hist }; }
  load(o) { this.#value = o.v; this.#invested = o.i; if (o.p) { this.#price = o.p; this.#hist = o.ph || [o.p]; } }
}

class FixedHolding extends Holding {
  rate(econ) { return (econ.rate + this.spec.rateAdd) / 12; }
}
class MarketHolding extends Holding {
  rate(econ, rng) {
    const s = this.spec;
    return (econ.phase.idx + 0.0028) * s.beta + rng.normal(0, econ.phase.idxVol * s.vol) - (s.fee || 0) - (s.yield || 0);
  }
  payout() { return this.value * (this.spec.yield || 0); }
}
class BondHolding extends Holding {
  rate(econ, rng) { return econ.rate / 12 - econ.rateChange * 4 + rng.normal(0, this.spec.vol); }
}
class RandomHolding extends Holding {
  rate(econ, rng) {
    const s = this.spec;
    if (s.crash && rng.chance(s.crash)) return -rng.range(0.4, 0.7);
    return rng.normal(s.mu, s.vol);
  }
}

const MODEL = { fixed: FixedHolding, market: MarketHolding, bond: BondHolding, random: RandomHolding };

export class Portfolio {
  #items = new Map();
  constructor() { PRODUCTS.forEach((p) => this.#items.set(p.id, new MODEL[p.model](p))); }
  get list() { return [...this.#items.values()]; }
  get(id) { return this.#items.get(id); }
  get value() { return this.list.reduce((s, h) => s + h.value, 0); }
  monthly(econ, rng) {
    let payout = 0;
    for (const h of this.list) { h.monthly(econ, rng); payout += h.payout(); }
    return payout;
  }
  toJSON() { return this.list.map((h) => h.toJSON()); }
  load(arr) { (arr || []).forEach((o) => this.#items.get(o.id)?.load(o)); }
}
