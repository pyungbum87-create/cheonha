// 월급 밖의 수입원: 부업, 가게(창업), 연금
import { SIDEJOBS, BUSINESSES, BIZ_RULES, BIZ_CRISES, PENSION } from '../data.js?v=6';
import { Loan } from './property.js?v=6';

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

// 가게: 상태 5개(수요·운영 효율·평판·운영자금·사장 피로) + 업종별 위기
export class Shop {
  constructor(spec, o = {}) {
    this.spec = spec; this.months = o.m || 0; this.demand = o.d ?? 60; this.eff = o.e ?? 50; this.rep = o.r ?? 40;
    this.fund = o.f ?? Math.round(spec.cost * BIZ_RULES.fundShare); this.fatigue = o.t || 0; this.crisis = o.c || null; this.last = o.l || 0; this.lossRun = o.lr || 0; this.avg = o.a ?? spec.mu * 0.6; this.loc = o.lo ?? 0;
  }
  // 입지: 열 때 정해지는 운(상권). 열기 전에는 모른다
  setLocation(rng) { this.loc = Math.max(-28, Math.min(18, rng.normal(-5, 16))); this.demand = 58 + this.loc; }
  get crisisInfo() { return this.crisis ? { ...BIZ_CRISES[this.crisis.id], left: this.crisis.left } : null; }
  // 운영자금으로 몇 달을 버틸 수 있나(손해가 날 때)
  get runway() { return this.last >= 0 ? null : Math.max(0, Math.floor(this.fund / -this.last)); }
  // 이번 달 이익: 상태·경기·관리·위기
  profit(econ, rng, managed) {
    this.months++;
    const s = this.spec; const econF = 1 + econ.phase.idx * 10;
    // 매출 지수 m(평소 1). 고정비가 있어서 매출이 조금만 줄어도 이익은 크게 준다: 이익 = 평소 이익 × (2.5m − 1.5)
    const m = ((this.demand / 60) * 0.7 + (this.rep / 60) * 0.2 + (this.eff / 60) * 0.1) * econF;
    const care = managed ? 1 : s.solo ? 0.3 : s.light ? 0.9 : 0.75;
    let p = (s.mu * (2.5 * m * care - 1.5) + rng.normal(0, s.sd)) * econ.inflIndex;
    if (this.crisis) { p -= s.mu * BIZ_CRISES[this.crisis.id].loss * econ.inflIndex * (this.crisis.priced ? 0.5 : 1); if (--this.crisis.left <= 0) this.crisis = null; }
    // 상태 변화: 관리하면 평판·효율이 오르고 피로가 쌓인다. 수요는 천천히 평균으로
    if (managed) { this.rep = Math.min(90, this.rep + 0.8); this.eff = Math.min(100, this.eff + 0.8); this.fatigue = Math.min(100, this.fatigue + 4); }
    else { this.rep = Math.max(0, this.rep - 0.4); this.fatigue = Math.max(0, this.fatigue - 6); }
    // 상권은 해마다 조금씩 낡는다(목표 수요가 낮아짐). 위기 대응·관리로 버틴다
    const target = Math.max(25, 58 + this.loc - this.months / 12 * 1.3);
    this.demand += (target - this.demand) * 0.04 + rng.normal(0, 1.8);
    this.demand = Math.max(5, Math.min(100, this.demand));
    p = Math.round(p); this.last = p; this.avg = this.avg * 0.92 + p * 0.08;
    // 손해는 운영자금에서 먼저 낸다. 이익의 일부는 운영자금으로 쌓는다
    if (p < 0) { const take = Math.min(this.fund, -p); this.fund -= take; this.lossRun++; return p + take; }
    this.lossRun = 0; const keep = this.fund < this.spec.cost * BIZ_RULES.fundShare ? Math.round(p * 0.1) : 0; this.fund += keep; return p - keep;
  }
  startCrisis(id, rng) { const c = BIZ_CRISES[id]; this.crisis = { id, left: rng.int(...c.months) }; this.demand = Math.max(5, this.demand + c.demand); this.rep = Math.max(0, this.rep - 5); }
  // 폐업 정산: 돌려받는 돈 항목별(만원)
  settlement(inflIndex) {
    const R = BIZ_RULES; const c = this.spec.cost * inflIndex; const age = Math.min(1, this.months / 120);
    const lines = [
      ['보증금 돌려받음', c * R.deposit],
      ['권리금 일부 회수', c * R.goodwill * (this.rep / 60) * (this.crisis ? 0.4 : 1)],
      ['설비 중고 판매', c * R.gear * (1 - age * 0.7)],
      ['남은 재고 처분', c * R.stock],
      ['남은 운영자금', this.fund],
      ['원상복구 비용', -c * R.restore],
      ['계약 정리 비용', -c * R.contract - (this.spec.penalty && this.months < 60 ? c * this.spec.penalty : 0)],
    ].map(([n, v]) => [n, Math.round(v)]).filter(([, v]) => v);
    return { lines, total: lines.reduce((s, [, v]) => s + v, 0) };
  }
  // 가게 가치(순자산 계산용): 정산액 기준
  value(inflIndex) { return Math.max(0, this.settlement(inflIndex).total); }
  toJSON() { return { id: this.spec.id, m: this.months, d: this.demand, e: this.eff, r: this.rep, f: this.fund, t: this.fatigue, c: this.crisis, l: this.last, lr: this.lossRun, a: this.avg, lo: this.loc }; }
  static from(o) { return new Shop(BUSINESSES.find((b) => b.id === o.id), o); }
}

export class Businesses {
  #shops = []; #managed = false; #failedEver = false; #loans = []; #infl = 1;
  get shops() { return [...this.#shops]; }
  get count() { return this.#shops.length; }
  get failedEver() { return this.#failedEver; }
  get value() { return this.#shops.reduce((s, b) => s + b.value(this.#infl), 0); }
  get debt() { return this.#loans.reduce((s, l) => s + l.balance, 0); }
  get managed() { return this.#managed; }
  open(spec, loanAmt = 0, rng = null) {
    if (this.#shops.length >= BIZ_RULES.maxShops) return false;
    const sh = new Shop(spec); if (rng) sh.setLocation(rng); this.#shops.push(sh); if (loanAmt > 0) this.#loans.push(new Loan(loanAmt, 0.03, 5)); return true;
  }
  loanInfo(econ) { return { balance: this.debt, monthly: this.#loans.reduce((t, l) => t + l.monthly(econ), 0), monthsLeft: Math.max(0, ...this.#loans.map((l) => l.monthsLeft)) }; }
  repay(amount) { let left = amount; for (const l of this.#loans) { left -= l.repay(left); if (left <= 0) break; } this.#loans = this.#loans.filter((l) => l.balance > 1); return amount - left; }
  payLoans(econ) { let t = 0; this.#loans.forEach((l) => { const p = l.pay(econ); t += p.interest + p.principal; }); this.#loans = this.#loans.filter((l) => l.balance > 1); return t; }
  manage() { this.#managed = true; }
  // 폐업: 정산액을 돌려준다
  close(i) { const s = this.#shops[i]; if (!s) return null; const st = s.settlement(this.#infl); this.#shops.splice(i, 1); if (s.months < 36 || st.total < s.spec.cost * this.#infl * 0.5) this.#failedEver = true; return st; }
  // 위기 대응
  fixCrisis(i) { const s = this.#shops[i]; if (s?.crisis) { s.crisis.left = Math.max(1, Math.floor(s.crisis.left / 2.5)); s.eff = Math.min(100, s.eff + 5); } }
  priceUp(i) { const s = this.#shops[i]; if (s?.crisis) { s.crisis.priced = true; s.demand = Math.max(5, s.demand - 10); } }
  // 이번 달 정산 + 새 위기 하나(있으면 돌려줌)
  settle(econ, rng, stats) {
    this.#infl = econ.inflIndex;
    let total = 0; const lines = []; let crisis = null;
    this.#shops.forEach((s, i) => {
      const p = s.profit(econ, rng, this.#managed); total += p; lines.push([s.spec.name, p]);
      if (!s.crisis && !crisis && s.months > 3 && rng.chance(BIZ_RULES.crisisChance * (s.eff < 40 ? 1.5 : 1))) { s.startCrisis(rng.pick(s.spec.crises), rng); crisis = i; }
    });
    if (this.#managed && this.count) { const tired = this.#shops.reduce((m, s) => Math.max(m, s.fatigue), 0); stats.change({ stress: 2 + tired / 40, health: -0.5 - tired / 80 }); }
    this.#managed = false; return { total, lines, crisis };
  }
  toJSON() { return { s: this.#shops.map((s) => s.toJSON()), f: this.#failedEver, l: this.#loans.map((l) => l.toJSON()), i: this.#infl }; }
  load(o) { this.#shops = (o.s || []).map(Shop.from); this.#failedEver = !!o.f; this.#loans = (o.l || []).map(Loan.from); this.#infl = o.i || 1; }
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
