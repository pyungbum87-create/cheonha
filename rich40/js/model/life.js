// 사람 쪽: 상태 수치, 직장, 가족
import { clamp } from '../core/core.js?v=4';
import { CAREER, START, LIVING, EDU_BY_AGE, FAMILY_TYPES, NAMES } from '../data.js?v=4';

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
  // 다음 직급(없으면 null): 이름과 그때 월급
  get next() { const n = CAREER[this.#level + 1]; return this.#employed && n ? { title: n.name, salary: Math.round(this.#base * n.mult) } : null; }
  raise(mult) { if (this.#employed) this.#base = Math.round(this.#base * mult); }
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
  #type; #married; #kids; #dual; #frugal = 0; #dates = 0;
  constructor(typeId = 'family') {
    const t = FAMILY_TYPES.find((f) => f.id === typeId);
    this.#type = t.id; this.#married = t.married; this.#dual = t.dual;
    this.#kids = t.kids.map((k) => ({ ...k, name: NAMES[k.id] }));
  }
  get type() { return FAMILY_TYPES.find((f) => f.id === this.#type); }
  get married() { return this.#married; }
  get hasKids() { return this.#kids.length > 0; }
  get kids() { return this.#kids.map((k) => ({ ...k })); }
  get dualIncome() { return this.#married && this.#dual; }
  get dates() { return this.#dates; }
  // 행동 조건 확인(data.js의 need 값)
  allows(need) { return !need || ({ married: this.#married, kids: this.hasKids, single: !this.#married })[need]; }
  toggleDual() { this.#dual = !this.#dual; return this.#dual; }
  date() { this.#dates++; }
  marry() { this.#married = true; this.#dual = true; this.#dates = 0; }
  haveBaby(rng) { const boy = rng.chance(0.5); const k = { id: boy ? 'son' : 'daughter', age: 0, name: rng.pick(NAMES.babies) }; this.#kids.push(k); return k; }
  // 가계부로 고정비를 줄이면 1년 동안 생활비 8% 절감(가상)
  startFrugal() { this.#frugal = 12; }
  get frugal() { return this.#frugal > 0; }
  livingCost(inflIndex) {
    const f = this.#frugal > 0 ? 0.92 : 1;
    return Math.round(((this.#married ? LIVING.married : LIVING.single) + LIVING.perKid * this.#kids.length) * inflIndex * f);
  }
  eduCost(inflIndex) {
    return Math.round(this.#kids.reduce((s, k) => s + (EDU_BY_AGE.find(([a, b]) => k.age >= a && k.age <= b)?.[2] || 0), 0) * inflIndex);
  }
  childcareCost() { return this.dualIncome && this.#kids.some((k) => k.age < 8) ? 60 : 0; }
  spouseIncome(base, inflIndex) { return this.dualIncome ? Math.round(base * inflIndex) : 0; }
  monthTick() { if (this.#frugal > 0) this.#frugal--; }
  birthday() { this.#kids.forEach((k) => k.age++); }
  // 자녀 그림 단계: 3,9,14,17,21,27 (0~2세도 3세 그림)
  kidArt(k) { const s = [3, 9, 14, 17, 21, 27]; let i = 0; s.forEach((a, j) => { if (k.age >= a) i = j; }); return `${k.id}_${s[i]}`; }
  toJSON() { return { t: this.#type, m: this.#married, k: this.#kids, d: this.#dual, f: this.#frugal, n: this.#dates }; }
  load(o) { this.#type = o.t || 'family'; this.#married = o.m ?? true; this.#kids = o.k; this.#dual = o.d; this.#frugal = o.f; this.#dates = o.n || 0; }
}
