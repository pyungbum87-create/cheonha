// 사람 쪽: 상태 수치, 직장, 가족
import { clamp } from '../core/core.js';
import { CAREER, START, LIVING, EDU_BY_AGE } from '../data.js';

export class Stats {
  #v;
  constructor(init = START.stats) { this.#v = { ...init }; }
  get(k) { return this.#v[k] ?? 0; }
  change(delta = {}) { for (const [k, d] of Object.entries(delta)) if (k in this.#v) this.#v[k] = clamp(this.#v[k] + d, 0, 100); }
  get satisfaction() { return Math.round((this.get('health') + this.get('family') + (100 - this.get('stress'))) / 3); }
  toJSON() { return { ...this.#v }; }
  load(o) { this.#v = { ...this.#v, ...o }; }
}

export class Career {
  #level = 0; #base = START.salary; #employed = true; #negotiatedYear = -1; #unempMonths = 0;
  get level() { return this.#level; }
  get title() { return this.#employed ? CAREER[this.#level].name : '구직 중'; }
  get employed() { return this.#employed; }
  get salary() { return this.#employed ? Math.round(this.#base * CAREER[this.#level].mult) : 0; }
  // 실업 첫 3개월은 실업급여(가상)
  get benefit() { return !this.#employed && this.#unempMonths <= 3 ? 180 : 0; }
  annualReview(stats, rng) {
    if (!this.#employed) return null;
    this.#base = Math.round(this.#base * (1.025 + Math.max(0, stats.get('perf') - 50) / 1000));
    const p = stats.get('perf');
    if (this.#level < CAREER.length - 1 && p >= 65 && rng.chance(0.25 + (p - 65) / 70 + stats.get('skill') / 400)) {
      this.#level++; stats.change({ perf: -20, stress: 4 });
      return `${CAREER[this.#level].name}(으)로 승진!`;
    }
    return null;
  }
  negotiate(stats, rng, year) {
    if (this.#negotiatedYear === year) return { ok: false, msg: '올해는 이미 협상했다.' };
    this.#negotiatedYear = year;
    if (rng.chance(0.15 + stats.get('perf') / 160)) { this.#base = Math.round(this.#base * 1.06); return { ok: true, msg: '연봉 6% 인상 성공!' }; }
    stats.change({ stress: 5 }); return { ok: false, msg: '이번엔 동결. 성과를 더 쌓자.' };
  }
  jobChange(stats, rng) {
    const p = 0.08 + stats.get('skill') / 130 + (this.#employed ? 0 : 0.1);
    if (rng.chance(p)) {
      const mult = this.#employed ? 1.15 : 0.9;
      this.#base = Math.round(this.#base * mult); this.#employed = true; this.#unempMonths = 0;
      stats.change({ perf: -10, stress: 3 }); return { ok: true, msg: this.#employed && mult > 1 ? '이직 성공! 연봉 15% 상승' : '재취업 성공!' };
    }
    stats.change({ stress: 3 }); return { ok: false, msg: '아쉽게 불합격. 기술을 더 쌓으면 확률이 오른다.' };
  }
  loseJob() { if (!this.#employed) return 0; this.#employed = false; this.#unempMonths = 0; return Math.round(this.#base * (1 + this.#level * 0.4) * 3); }
  monthTick() { if (!this.#employed) this.#unempMonths++; }
  toJSON() { return { l: this.#level, b: this.#base, e: this.#employed, n: this.#negotiatedYear, u: this.#unempMonths }; }
  load(o) { this.#level = o.l; this.#base = o.b; this.#employed = o.e; this.#negotiatedYear = o.n; this.#unempMonths = o.u; }
}

export class Family {
  #kids; #dual = false; #frugal = 0;
  constructor() { this.#kids = START.kids.map((k) => ({ ...k })); }
  get kids() { return this.#kids.map((k) => ({ ...k })); }
  get dualIncome() { return this.#dual; }
  toggleDual() { this.#dual = !this.#dual; return this.#dual; }
  // 가계부로 고정비를 줄이면 1년 동안 생활비 8% 절감(가상)
  startFrugal() { this.#frugal = 12; }
  get frugal() { return this.#frugal > 0; }
  livingCost(inflIndex) { const f = this.#frugal > 0 ? 0.92 : 1; return Math.round((LIVING.base + LIVING.perKid * this.#kids.length) * inflIndex * f); }
  eduCost(inflIndex) {
    return Math.round(this.#kids.reduce((s, k) => s + (EDU_BY_AGE.find(([a, b]) => k.age >= a && k.age <= b)?.[2] || 0), 0) * inflIndex);
  }
  childcareCost() { return this.#dual && this.#kids.some((k) => k.age < 8) ? 60 : 0; }
  spouseIncome(base, inflIndex) { return this.#dual ? Math.round(base * inflIndex) : 0; }
  monthTick() { if (this.#frugal > 0) this.#frugal--; }
  birthday() { this.#kids.forEach((k) => k.age++); }
  // 자녀 그림 단계: 3,9,14,17,21,27
  kidStage(k) { const s = [3, 9, 14, 17, 21, 27]; let i = 0; s.forEach((a, j) => { if (k.age >= a) i = j; }); return s[i]; }
  toJSON() { return { k: this.#kids, d: this.#dual, f: this.#frugal }; }
  load(o) { this.#kids = o.k; this.#dual = o.d; this.#frugal = o.f; }
}
