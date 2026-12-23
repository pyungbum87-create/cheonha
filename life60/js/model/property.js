// 집과 임대 부동산, 대출
import { HOMES, RE_RULES, RENTALS } from '../data.js?v=12';

// 원리금 균등 상환 월 납입액
export function payment(principal, yearRate, years) {
  if (principal <= 0) return 0;
  const r = yearRate / 12, n = years * 12;
  return r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
}

export class Loan {
  #bal; #spread; #years; #left;
  constructor(bal = 0, spread = 0.012, years = RE_RULES.loanYears, left = years * 12) { this.#bal = bal; this.#spread = spread; this.#years = years; this.#left = left; }
  get balance() { return this.#bal; }
  get monthsLeft() { return this.#bal > 0 ? Math.max(1, this.#left) : 0; }
  rate(econ) { return econ.rate + this.#spread; }
  // 이번 달 낼 돈(원리금 균등, 남은 기간 기준)
  monthly(econ) { return this.#bal > 0 ? payment(this.#bal, this.rate(econ), this.monthsLeft / 12) : 0; }
  // 한 달치 납입: 이자 + 원금. 돌려줌 {interest, principal}
  pay(econ) {
    if (this.#bal <= 0) return { interest: 0, principal: 0 };
    const r = this.rate(econ);
    const pm = this.monthly(econ);
    const interest = (this.#bal * r) / 12;
    const principal = this.#left <= 1 ? this.#bal : Math.min(this.#bal, pm - interest);
    this.#bal -= principal; this.#left = Math.max(0, this.#left - 1);
    return { interest, principal };
  }
  repay(amount) { const a = Math.min(amount, this.#bal); this.#bal -= a; return a; }
  toJSON() { return { b: this.#bal, s: this.#spread, y: this.#years, m: this.#left }; }
  static from(o) { return new Loan(o.b, o.s, o.y, o.m ?? o.y * 12); }
}

export class Housing {
  #homeId; #value = 0; #deposit; #loan = new Loan(); #jeonseStuck = 0;
  constructor(homeId = 'oneroom') { this.#homeId = homeId; this.#deposit = HOMES.find((h) => h.id === homeId).deposit; }
  loanMonthly(econ) { return Math.round(this.#loan.monthly(econ)); }
  get home() { return HOMES.find((h) => h.id === this.#homeId); }
  get owned() { return this.home.price > 0; }
  get value() { return this.#value; }
  get deposit() { return this.#deposit; }
  get loan() { return this.#loan; }
  get equity() { return this.#value + this.#deposit - this.#loan.balance; }
  // 월세는 물가를 따라 오른다
  monthlyRent(infl = 1) { return Math.round(this.home.rent * infl); }
  grow(econ, rng) { if (this.owned) this.#value *= 1 + econ.reMonthly + rng.normal(0, 0.006); }
  // 다른 집으로 옮길 때 필요한 현금 계산(미리보기)
  quote(target, econ) {
    const price = target.price ? Math.round(target.price * econ.reIndex) : 0;
    const release = this.#value * (1 - RE_RULES.sellCost) + this.#deposit - this.#loan.balance - this.#jeonseStuck;
    if (price) {
      const loan = Math.round(price * RE_RULES.ltv);
      const need = price + price * RE_RULES.buyTax - loan;
      return { price, loan, cashNeed: Math.round(need - release), monthly: Math.round(payment(loan, econ.rate + 0.012, RE_RULES.loanYears)) };
    }
    const dep = Math.round(target.deposit * econ.reIndex);
    const loan = dep > 2000 ? Math.round(dep * RE_RULES.jeonseLoanRatio) : 0;
    return { price: 0, deposit: dep, loan, cashNeed: Math.round(dep - loan - release), monthly: Math.round(payment(loan, econ.rate + 0.01, 10)) };
  }
  move(target, econ) {
    const q = this.quote(target, econ);
    this.#homeId = target.id; this.#value = q.price; this.#deposit = q.price ? 0 : q.deposit; this.#jeonseStuck = 0;
    this.#loan = q.price ? new Loan(q.loan, 0.012) : new Loan(q.loan, 0.01, 10);
    return q;
  }
  // 전세 사고: 보증금 일부가 묶임
  jeonseTrouble(part) { this.#jeonseStuck = Math.round(this.#deposit * part); this.#deposit -= this.#jeonseStuck; return this.#jeonseStuck; }
  recoverStuck() { const r = this.#jeonseStuck; this.#deposit += r; this.#jeonseStuck = 0; return r; }
  holdTax() { return this.owned ? (this.#value * RE_RULES.holdTaxYear) / 12 : 0; }
  toJSON() { return { h: this.#homeId, v: this.#value, d: this.#deposit, l: this.#loan.toJSON(), j: this.#jeonseStuck }; }
  load(o) { this.#homeId = o.h; this.#value = o.v; this.#deposit = o.d; this.#loan = Loan.from(o.l); this.#jeonseStuck = o.j || 0; }
}

export class Rental {
  constructor(spec, value, loan) { this.spec = spec; this.value = value; this.loan = loan; }
  income(rng) { return this.spec.vacancy && rng.chance(this.spec.vacancy) ? 0 : this.value * this.spec.yieldM; }
  grow(econ, rng) { this.value *= 1 + econ.reMonthly * 0.8 + rng.normal(0, 0.005); }
  get equity() { return this.value - this.loan.balance; }
  toJSON() { return { id: this.spec.id, v: this.value, l: this.loan.toJSON() }; }
  static from(o) { return new Rental(RENTALS.find((r) => r.id === o.id), o.v, Loan.from(o.l)); }
}

export class RentalSet {
  #list = [];
  get list() { return [...this.#list]; }
  buy(spec, econ) {
    const price = Math.round(spec.price * econ.reIndex);
    const loan = Math.round(price * 0.5);
    this.#list.push(new Rental(spec, price, new Loan(loan, 0.015, 20)));
    return { price, loan, cash: Math.round(price * (1 + RE_RULES.buyTax) - loan) };
  }
  sell(i) { const r = this.#list.splice(i, 1)[0]; return r ? Math.round(r.value * (1 - RE_RULES.sellCost) - r.loan.balance) : 0; }
  get equity() { return this.#list.reduce((s, r) => s + r.equity, 0); }
  get value() { return this.#list.reduce((s, r) => s + r.value, 0); }
  get debt() { return this.#list.reduce((s, r) => s + r.loan.balance, 0); }
  toJSON() { return this.#list.map((r) => r.toJSON()); }
  load(a) { this.#list = (a || []).map(Rental.from); }
}
