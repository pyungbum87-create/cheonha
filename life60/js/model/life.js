// 사람 쪽: 상태 수치, 직장, 가족, 부모님, 개인 빚
import { clamp } from '../core/core.js?v=12';
import { CAREER, START, LIVING, EDU_BY_AGE, NAMES, JOBS, PARENTS, PUBLIC_PENSION } from '../data.js?v=12';

export class Stats {
  #v;
  constructor(init = START.stats) { this.#v = { ...init }; }
  get(k) { return this.#v[k] ?? 0; }
  change(delta = {}) { for (const [k, d] of Object.entries(delta)) if (k in this.#v) this.#v[k] = clamp(this.#v[k] + d, 0, 100); }
  cap(k, max) { if (this.#v[k] > max) this.#v[k] = max; }
  get satisfaction() { return Math.round((this.get('health') + this.get('family') + (100 - this.get('stress'))) / 3); }
  toJSON() { return { ...this.#v }; }
  load(o) { this.#v = { ...this.#v, ...o }; }
}

// 직장: 직업마다 다른 장점·위험(JOBS 표)을 쓴다
export class Career {
  #job; #level = 0; #base; #employed = true; #negotiatedYear = -1; #unempMonths = 0; #yearsAtLevel = 0; #bonus = 0;
  #pensionMonthly = 0; #yearPay = 0; #yearMonths = 0; #reemployed = false; #lastTry = -99; #start; #capped = false; #months = 0; #self = false;
  // level: 시작 직급, priorMonths: 이 게임 전에 일한 개월(그만큼 가상 공적연금이 쌓여 있다)
  constructor(jobId = 'office', salary = 260, level = 0, priorMonths = 0) {
    this.#job = jobId; this.#base = salary; this.#start = salary; this.#level = level;
    this.#pensionMonthly = salary * 0.85 * (priorMonths / 12) * PUBLIC_PENSION.perYear;
  }
  // 기본급 상한: 출발 월급 × 직업별 배수(물가는 해마다 인상에 포함)
  // 경력이 쌓일수록(그리고 물가만큼) 상한도 오른다. capMult = 35년 뒤 실질 최고 배수
  get #cap() { const y = this.#months / 12; return Math.round(this.#start * Math.pow(1.024, y) * Math.min(this.job.capMult, 1.25 + 0.04 * y)); }
  get job() { return JOBS[this.#job]; }
  get jobId() { return this.#job; }
  get level() { return this.#level; }
  get title() { return this.#employed ? (this.#reemployed ? '재취업' : CAREER[this.#level].name) : this.#self ? '사장님' : '구직 중'; }
  get selfEmployed() { return this.#self; }
  // 회사를 그만두고 내 가게를 한다(퇴직금 없음)
  quit() { this.#employed = false; this.#self = true; this.#unempMonths = 0; }
  // 가게를 다 접으면 다시 구직
  endSelf() { this.#self = false; this.#unempMonths = 99; }
  get employed() { return this.#employed; }
  get reemployed() { return this.#reemployed; }
  get unemployedMonths() { return this.#unempMonths; }
  get baseSalary() { return this.#base; }
  get salary() { return this.#employed ? Math.round(this.#base * CAREER[this.#level].mult) : 0; }
  // 영업 성과급·디자이너 들쭉날쭉: 이번 달 추가분(월말에 정해짐)
  get bonus() { return this.#bonus; }
  get next() {
    const n = CAREER[this.#level + 1];
    if (!this.#employed || this.#reemployed || !n || this.#level >= this.job.maxLevel) return null;
    return { title: n.name, salary: Math.round(this.#base * n.mult), yearsLeft: Math.max(0, CAREER[this.#level].years - this.#yearsAtLevel) };
  }
  // 65세부터 받을 가상 공적연금(월)
  get publicPension() { return Math.round(this.#pensionMonthly); }
  raise(mult) { if (this.#employed) this.#base = Math.round(this.#base * mult); }
  get benefit() { return !this.#employed && !this.#self && this.#unempMonths <= 4 ? Math.round(Math.min(200, this.#base * 0.6)) : 0; }
  // 월말: 성과급·수입 흔들림 계산
  rollBonus(stats, rng) {
    const j = this.job; this.#bonus = 0;
    if (!this.#employed) return 0;
    if (j.bonus) { const p = stats.get('perf'); this.#bonus = Math.max(0, Math.round(rng.normal((p - 35) / 65 * j.bonus * 0.5, j.bonus * 0.18))); }
    if (j.swing) this.#bonus = Math.round(this.salary * rng.range(-j.swing, j.swing * 1.6));
    return this.#bonus;
  }
  annualReview(stats, rng) {
    if (!this.#employed) return null;
    const j = this.job; const p = stats.get('perf') * (j.perfMult || 1);
    this.#base = Math.round(Math.min(this.#cap * 1.0, this.#base * (1 + j.raise + Math.max(0, p - 50) / 1200)));
    this.#yearsAtLevel++;
    const lv = CAREER[this.#level];
    if (!this.#reemployed && this.#level < j.maxLevel && this.#yearsAtLevel >= lv.years && p >= 62 && rng.chance((0.3 + (p - 62) / 70 + stats.get('skill') / 400) * lv.odds)) {
      this.#level++; this.#yearsAtLevel = 0; stats.change({ perf: -20, stress: 4 });
      return `${CAREER[this.#level].name}(으)로 승진!`;
    }
    return null;
  }
  negotiate(stats, rng, year) {
    if (this.#negotiatedYear === year) return { ok: false, msg: '올해는 이미 협상했다.' };
    this.#negotiatedYear = year;
    if (this.#base >= this.#cap) return { ok: false, msg: '이미 이 일에서 받을 수 있는 최고 수준이다.' };
    if (rng.chance(0.15 + stats.get('perf') / 160)) { this.#base = Math.round(Math.min(this.#cap, this.#base * 1.06)); return { ok: true, msg: '연봉 6% 인상 성공!' }; }
    stats.change({ stress: 5 }); return { ok: false, msg: '이번엔 동결. 성과를 더 쌓자.' };
  }
  // 이직·재취업: 50대 재취업은 월급이 줄어든다
  jobChange(stats, rng, age, month = 0) {
    if (this.#employed && month - this.#lastTry < 6) return { ok: false, msg: `이직 면접은 6개월에 한 번(${6 - (month - this.#lastTry)}개월 뒤 가능)`, wait: true };
    this.#lastTry = month;
    const p = 0.08 + stats.get('skill') / 130 + (this.#employed ? 0 : 0.12) + (this.job.jobBonus || 0) - Math.max(0, age - 45) * 0.01;
    if (rng.chance(Math.max(0.04, p))) {
      if (this.#employed) { this.#base = Math.round(Math.min(this.#base * 1.15, this.#cap)); this.#capped = this.#base >= this.#cap; stats.change({ perf: -10, stress: 3 }); return { ok: true, msg: '이직 성공! 연봉 15% 상승' }; }
      const old = age >= 50; this.#base = Math.round(this.#base * (old ? 0.75 : 0.92)); this.#employed = true; this.#self = false; this.#unempMonths = 0;
      if (old) { this.#reemployed = true; this.#level = Math.min(this.#level, 2); }
      stats.change({ perf: -10, stress: 3 }); return { ok: true, msg: old ? '재취업 성공! 월급은 줄었지만 다시 일한다' : '재취업 성공!' };
    }
    stats.change({ stress: 3 }); return { ok: false, msg: '아쉽게 불합격. 기술을 더 쌓으면 확률이 오른다.' };
  }
  loseJob() { if (!this.#employed) return 0; this.#employed = false; this.#unempMonths = 0; return Math.round(this.#base * (1 + this.#level * 0.4) * 3); }
  monthTick(stats, selfIncome = 0) {
    this.#months++;
    if (this.#self) { this.#yearPay += Math.min(PUBLIC_PENSION.salaryCap, Math.max(0, selfIncome)) * 0.7; this.#yearMonths++; return; }
    if (!this.#employed) { this.#unempMonths++; return; }
    const j = this.job;
    if (j.healthDrain) stats.change({ health: -j.healthDrain });
    if (j.stressAdd) stats.change({ stress: j.stressAdd });
    this.#yearPay += Math.min(PUBLIC_PENSION.salaryCap, this.salary); this.#yearMonths++;
  }
  // 연말: 그해 일한 만큼 가상 공적연금이 쌓인다
  yearEnd() { if (this.#yearMonths) this.#pensionMonthly += (this.#yearPay / 12) * PUBLIC_PENSION.perYear; this.#yearPay = 0; this.#yearMonths = 0; }
  toJSON() { return { j: this.#job, l: this.#level, b: this.#base, e: this.#employed, n: this.#negotiatedYear, u: this.#unempMonths, y: this.#yearsAtLevel, p: this.#pensionMonthly, yp: this.#yearPay, ym: this.#yearMonths, r: this.#reemployed, s0: this.#start, lt: this.#lastTry, mo: this.#months, sf: this.#self }; }
  load(o) { this.#self = !!o.sf; this.#months = o.mo || 0; this.#start = o.s0 ?? o.b; this.#lastTry = o.lt ?? -99; this.#job = o.j; this.#level = o.l; this.#base = o.b; this.#employed = o.e; this.#negotiatedYear = o.n; this.#unempMonths = o.u; this.#yearsAtLevel = o.y || 0; this.#pensionMonthly = o.p || 0; this.#yearPay = o.yp || 0; this.#yearMonths = o.ym || 0; this.#reemployed = !!o.r; }
}

export class Family {
  #married = false; #kids = []; #dual = true; #frugal = 0; #dates = 0; #livingMult = 1;
  constructor(livingMult = 1) { this.#livingMult = livingMult; }
  get married() { return this.#married; }
  get hasKids() { return this.#kids.length > 0; }
  get kids() { return this.#kids.map((k) => ({ ...k })); }
  get kidsAtHome() { return this.#kids.filter((k) => !k.out); }
  get dualIncome() { return this.#married && this.#dual; }
  get dates() { return this.#dates; }
  allows(need) { return !need || ({ married: this.#married, kids: this.kidsAtHome.length > 0, single: !this.#married })[need]; }
  toggleDual() { this.#dual = !this.#dual; return this.#dual; }
  date() { this.#dates++; }
  marry() { this.#married = true; this.#dual = true; this.#dates = 0; }
  // 이미 가정을 꾸린 채 시작하는 인생
  setup(f, rng) { if (f.married) { this.marry(); this.#dual = f.dual ?? true; } (f.kids || []).forEach((k) => this.#kids.push({ ...k, name: rng.pick(NAMES.babies) })); }
  haveBaby(rng) { const boy = rng.chance(0.5); const k = { id: boy ? 'son' : 'daughter', age: 0, name: rng.pick(NAMES.babies) }; this.#kids.push(k); return k; }
  kidOut() { const k = this.#kids.find((x) => !x.out && x.age >= 24); if (k) k.out = true; return k; }
  startFrugal() { this.#frugal = 12; }
  get frugal() { return this.#frugal > 0; }
  // 기본 생활비 + 고정비를 내고 남는 돈이 많을수록 함께 오르는 생활 수준(creep). 절약 중에는 덜 오른다
  livingCost(inflIndex, surplus = 0) {
    const f = (this.#frugal > 0 ? 0.92 : 1) * this.#livingMult;
    const base = ((this.#married ? LIVING.married : LIVING.single) + LIVING.perKid * this.kidsAtHome.length) * inflIndex;
    // 기본 생활비까지 내고도 남는 돈이 있어야 생활 수준이 오른다(외벌이 가족이 빚지며 씀씀이가 커지지 않게)
    const creep = Math.max(0, surplus - base - LIVING.creepBase * inflIndex) * LIVING.creep * (this.#frugal > 0 ? 0.5 : 1);
    return Math.round((base + creep) * f);
  }
  eduCost(inflIndex) {
    return Math.round(this.kidsAtHome.reduce((s, k) => s + (EDU_BY_AGE.find(([a, b]) => k.age >= a && k.age <= b)?.[2] || 0), 0) * inflIndex);
  }
  childcareCost() { return this.dualIncome && this.kidsAtHome.some((k) => k.age < 8) ? 60 : 0; }
  spouseIncome(base, inflIndex) { return this.dualIncome ? Math.round(base * inflIndex) : 0; }
  monthTick() { if (this.#frugal > 0) this.#frugal--; }
  birthday() { this.#kids.forEach((k) => k.age++); }
  kidArt(k) { const s = [3, 9, 14, 17, 21, 27]; let i = 0; s.forEach((a, j) => { if (k.age >= a) i = j; }); return `${k.id}_${s[i]}`; }
  toJSON() { return { m: this.#married, k: this.#kids, d: this.#dual, f: this.#frugal, n: this.#dates, lm: this.#livingMult }; }
  load(o) { this.#married = !!o.m; this.#kids = o.k || []; this.#dual = o.d ?? true; this.#frugal = o.f || 0; this.#dates = o.n || 0; this.#livingMult = o.lm || 1; }
}

// 부모님: 주인공이 나이 들수록 건강이 약해지고, 형편에 따라 부양·상속이 달라진다
export class Parents {
  #type; #health = 85; #care = false; #carePaid = false; #inherited = false; #alive = true;
  constructor(type = 'normal', heroAge = 25) { this.#type = type; this.#health = Math.max(55, 85 - Math.max(0, heroAge - 25) * 1.6); }
  get type() { return this.#type; }
  get info() { return PARENTS[this.#type]; }
  get health() { return this.#health; }
  get alive() { return this.#alive; }
  get needsCare() { return this.#alive && this.#health < 35; }
  get inherited() { return this.#inherited; }
  get art() { return !this.#alive ? 'fam_parents' : this.#health >= 70 ? 'mother_healthy' : this.#health >= 45 ? 'mother_aging' : this.#health >= 25 ? 'mother_ill' : 'mother_veryold'; }
  setCare(paid) { this.#care = true; this.#carePaid = paid; }
  // 요양 비용(월): 형편이 넉넉하면 부모님 돈으로 많이 낸다
  careCost(inflIndex) { return this.#alive && this.#care && this.#carePaid ? Math.round(90 * inflIndex * this.info.careShare) : 0; }
  // 연말: 주인공 나이에 따라 건강 감소
  yearEnd(heroAge, rng) {
    if (!this.#alive) return null;
    if (heroAge >= 38) this.#health = clamp(this.#health - rng.range(1.5, 4.5) - Math.max(0, heroAge - 50) * 0.3, 0, 100);
    if (this.#health <= 5 && heroAge >= 52) { this.#alive = false; this.#care = false; return '부모님이 세상을 떠나셨다. 오래도록 그리울 것이다.'; }
    return null;
  }
  inherit(rng, inflIndex) { if (this.#inherited) return 0; this.#inherited = true; const [a, b] = this.info.inherit; return Math.round(rng.range(a, b) * inflIndex); }
  recover(v) { this.#health = clamp(this.#health + v, 0, 100); }
  toJSON() { return { t: this.#type, h: this.#health, c: this.#care, cp: this.#carePaid, i: this.#inherited, a: this.#alive }; }
  load(o) { this.#type = o.t; this.#health = o.h; this.#care = o.c; this.#carePaid = o.cp; this.#inherited = o.i; this.#alive = o.a ?? true; }
}

// 학자금·가족 빚: 매달 정해진 금액을 갚는 개인 빚
export class PersonalDebts {
  #list = [];
  constructor(list = []) { this.#list = list.map((d) => ({ ...d })); }
  get list() { return this.#list.map((d) => ({ ...d })); }
  get balance() { return this.#list.reduce((s, d) => s + d.bal, 0); }
  // 한 달치 상환. 다 갚은 빚 이름을 돌려준다
  pay(lines) {
    const done = [];
    for (const d of this.#list) {
      if (d.bal <= 0) continue;
      const interest = d.bal * (d.rate || 0) / 12; const amt = Math.min(d.bal + interest, d.pay);
      d.bal = Math.max(0, d.bal + interest - amt); lines.push([`${d.name} 상환`, amt]);
      if (d.bal < 1) { d.bal = 0; done.push(d.name); }
    }
    return done;
  }
  repay(amount) { let left = amount; for (const d of this.#list) { const a = Math.min(left, d.bal); d.bal -= a; left -= a; } return amount - left; }
  toJSON() { return this.#list; }
  load(a) { this.#list = (a || []).map((d) => ({ ...d })); }
}
