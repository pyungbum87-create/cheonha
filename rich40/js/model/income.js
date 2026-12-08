// 월급 밖의 수입원: 부업, 가게(창업), 연금
import { SIDEJOBS, BUSINESSES, BIZ_RULES, PENSION } from '../data.js?v=3';
import { Loan } from './property.js?v=3';

export class SideJobs {
  #lv = {}; #seeded = {}; #worked = new Set();
  level(id) { return this.#lv[id] || 0; }
  canDo(spec, stats) { return stats.get('skill') >= spec.needSkill; }
  needsSeed(spec) { return spec.seed && !this.#seeded[spec.id]; }
  work(spec) { if (spec.seed) this.#seeded[spec.id] = true; this.#worked.add(spec.id); }
  income(spec) { return Math.min(spec.cap, spec.base + spec.grow * this.level(spec.id)); }
  // 달이 끝날 때: 이번 달 한 부업만 수입·레벨업. 안 한 부업은 레벨이 조금 줄어든다
  settle(stats) {
    let total = 0; const lines = [];
    for (const s of SIDEJOBS) {
      if (this.#worked.has(s.id)) {
        const inc = this.income(s); total += inc; lines.push([s.name, inc]);
        this.#lv[s.id] = this.level(s.id) + 1; stats.change({ health: s.health, stress: s.stress });
      } else if (this.level(s.id) > 0 && s.id !== 'delivery') this.#lv[s.id] = Math.max(0, this.level(s.id) - 0.5);
    }
    this.#worked.clear(); return { total, lines };
  }
  toJSON() { return { l: this.#lv, s: this.#seeded }; }
  load(o) { this.#lv = o.l || {}; this.#seeded = o.s || {}; }
}

export class Shop {
  constructor(spec, months = 0) { this.spec = spec; this.months = months; }
  get learn() { return Math.min(BIZ_RULES.learnBonus, this.months * 0.006); }
  // 이번 달 이익: 직접 관리하면 100%, 맡겨 두면 60%
  profit(econ, rng, managed) {
    this.months++;
    const s = this.spec; const econF = 1 + econ.phase.idx * 6;
    return Math.round(rng.normal(s.mu * (1 + this.learn) * econF, s.sd) * (managed ? 1 : 0.6));
  }
  failed(rng, stats) { return rng.chance(this.spec.fail * (stats.get('skill') > 50 ? 0.7 : 1)); }
  toJSON() { return { id: this.spec.id, m: this.months }; }
  static from(o) { return new Shop(BUSINESSES.find((b) => b.id === o.id), o.m); }
}

export class Businesses {
  #shops = []; #managed = false; #failedEver = false; #loans = [];
  get shops() { return [...this.#shops]; }
  get count() { return this.#shops.length; }
  get failedEver() { return this.#failedEver; }
  get value() { return this.#shops.reduce((s, b) => s + b.spec.cost * 0.4, 0); }
  get isFranchise() { return this.#shops.length >= BIZ_RULES.franchiseAt; }
  get debt() { return this.#loans.reduce((s, l) => s + l.balance, 0); }
  open(spec, loanAmt = 0) {
    if (this.#shops.length >= BIZ_RULES.maxShops) return false;
    this.#shops.push(new Shop(spec)); if (loanAmt > 0) this.#loans.push(new Loan(loanAmt, 0.03, 5)); return true;
  }
  // 창업 대출 정보·미리 갚기
  loanInfo(econ) { return { balance: this.debt, monthly: this.#loans.reduce((t, l) => t + l.monthly(econ), 0), monthsLeft: Math.max(0, ...this.#loans.map((l) => l.monthsLeft)) }; }
  repay(amount) { let left = amount; for (const l of this.#loans) { left -= l.repay(left); if (left <= 0) break; } this.#loans = this.#loans.filter((l) => l.balance > 1); return amount - left; }
  payLoans(econ) { let t = 0; this.#loans.forEach((l) => { const p = l.pay(econ); t += p.interest + p.principal; }); this.#loans = this.#loans.filter((l) => l.balance > 1); return t; }
  manage() { this.#managed = true; }
  close(i) { const s = this.#shops.splice(i, 1)[0]; return s ? Math.round(s.spec.cost * BIZ_RULES.closeRecover) : 0; }
  hit(rng) { const s = rng.pick(this.#shops); if (s) s.months = Math.max(0, s.months - 12); }
  settle(econ, rng, stats) {
    let total = 0; const lines = []; const closed = [];
    this.#shops = this.#shops.filter((s) => {
      if (s.failed(rng, stats)) { closed.push(s.spec.name); this.#failedEver = true; return false; }
      const p = s.profit(econ, rng, this.#managed); total += p; lines.push([s.spec.name, p]); return true;
    });
    if (this.#managed) stats.change({ stress: 3, health: -1 });
    this.#managed = false; return { total, lines, closed };
  }
  toJSON() { return { s: this.#shops.map((s) => s.toJSON()), f: this.#failedEver, l: this.#loans.map((l) => l.toJSON()) }; }
  load(o) { this.#shops = (o.s || []).map(Shop.from); this.#failedEver = !!o.f; this.#loans = (o.l || []).map(Loan.from); }
}

export class Pension {
  #bal = 0; #monthly = 0; #yearPaid = 0;
  get balance() { return this.#bal; }
  get monthly() { return this.#monthly; }
  setMonthly(v) { this.#monthly = v; }
  // 50세 이후 받을 월 연금(평가용 환산)
  get annuity() { return Math.round(this.#bal / PENSION.annuityMonths); }
  contribute() { this.#bal += this.#monthly; this.#yearPaid += this.#monthly; this.#bal *= 1 + PENSION.growth; return this.#monthly; }
  // 연말 세금 환급(가상)
  yearEnd() { const r = Math.round(Math.min(this.#yearPaid, PENSION.refundCapYear) * PENSION.refundRate); this.#yearPaid = 0; return r; }
  toJSON() { return { b: this.#bal, m: this.#monthly, y: this.#yearPaid }; }
  load(o) { this.#bal = o.b; this.#monthly = o.m; this.#yearPaid = o.y; }
}
