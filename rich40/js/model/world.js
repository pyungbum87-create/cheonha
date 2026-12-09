// 세상 쪽: 경제 국면, 사건 뽑기, 엔딩 판정
import { PHASES, PHASE_NEXT, EVENTS, ENDINGS, GOALS } from '../data.js?v=5';

export class Economy {
  #phaseId = 'normal'; #left = 14; #rate = 0.045; #prevRate = 0.045; #infl = 1; #re = 1; #idx = 1;
  get phaseId() { return this.#phaseId; }
  get phase() { return PHASES[this.#phaseId]; }
  get rate() { return this.#rate; }
  get rateChange() { return this.#rate - this.#prevRate; }
  get inflIndex() { return this.#infl; }
  get reIndex() { return this.#re; }
  get stockIndex() { return this.#idx; }
  // 한 달 진행. 국면이 바뀌면 true
  step(rng) {
    let changed = false;
    if (--this.#left <= 0) { this.#phaseId = rng.pick(PHASE_NEXT[this.#phaseId]); this.#left = rng.int(9, 22); changed = true; }
    const p = this.phase;
    this.#prevRate = this.#rate; this.#rate += (p.rate - this.#rate) * 0.15;
    this.#infl *= 1 + p.infl; this.#re *= 1 + p.re; this.#idx *= 1 + p.idx;
    return changed;
  }
  toJSON() { return { p: this.#phaseId, l: this.#left, r: this.#rate, pr: this.#prevRate, i: this.#infl, re: this.#re, x: this.#idx }; }
  load(o) { this.#phaseId = o.p; this.#left = o.l; this.#rate = o.r; this.#prevRate = o.pr; this.#infl = o.i; this.#re = o.re; this.#idx = o.x; }
}

// 사건이 일어날 조건(이름 → 판정). 조건 추가는 여기에 한 줄
const CONDS = {
  perfHigh: (g) => g.stats.get('perf') >= 60 && g.career.employed,
  kidTeen: (g) => g.family.kids.some((k) => k.age >= 15 && k.age <= 19),
  familyLow: (g) => g.stats.get('family') < 45,
  marriedLow: (g) => g.family.married && g.stats.get('family') < 45,
  singleLow: (g) => !g.family.married && g.stats.get('family') < 40,
  canMarry: (g) => !g.family.married && g.family.dates >= 2 && g.age <= 48,
  canHaveBaby: (g) => g.family.married && g.family.kids.length < 2 && g.age <= 44 && g.stats.get('family') >= 55,
  employedLowSkill: (g) => g.career.employed && g.stats.get('skill') < 60,
  jeonse: (g) => g.housing.home.id === 'jeonse',
  healthLow: (g) => g.stats.get('health') < 50,
  stressHigh: (g) => g.stats.get('stress') > 70,
  hasBiz: (g) => g.biz.count > 0,
  feb: (g) => g.monthOfYear === 2,
  employed: (g) => g.career.employed,
  hasKids: (g) => g.family.hasKids,
  healthHigh: (g) => g.stats.get('health') >= 70,
  renting: (g) => g.housing.home.rent > 0,
  employedYoung: (g) => g.career.employed && g.age <= 46,
  skilled: (g) => g.career.employed && g.stats.get('skill') >= 55,
  age44: (g) => g.age >= 44,
  tiredWorker: (g) => g.career.employed && g.stats.get('stress') >= 60,
  kidSchool: (g) => g.family.kids.some((k) => k.age >= 8 && k.age <= 18),
  singleOk: (g) => !g.family.married && g.age <= 47,
};

export class EventDeck {
  #cool = {};
  // 예전 선택의 결과(이어지는 사건)가 때가 되면 먼저 나온다
  draw(game, rng) {
    const q = game.flags.queue || []; const due = q.findIndex((x) => x.at <= game.month);
    if (due >= 0) { const [x] = q.splice(due, 1); const ev = EVENTS.find((e) => e.id === x.id); if (ev) return ev; }
    if (!rng.chance(0.33)) return null;
    const ok = EVENTS.filter((e) => !e.chain && (!e.cond || CONDS[e.cond](game)) && !(this.#cool[e.id] > game.month));
    if (!ok.length) return null;
    const e = rng.weighted(ok, (x) => x.weight);
    this.#cool[e.id] = e.once ? 9999 : game.month + 10;
    return e;
  }
  toJSON() { return this.#cool; }
  load(o) { this.#cool = o || {}; }
}

// 엔딩 판정: 위에서부터 처음 맞는 것
export class EndingJudge {
  static RULES = [
    ['bankrupt', (s) => s.bankrupt],
    ['health', (s) => s.health < 20],
    ['broken', (s) => s.family < 20],
    ['landlord', (s) => s.rich && s.top === 'rental'],
    ['franchise', (s) => s.rich && s.franchise],
    ['investor', (s) => s.rich && s.top === 'portfolio' && s.diversified],
    ['freedom', (s) => s.rich || (s.passive >= 500 && s.net >= 80000)],
    ['ownhome', (s) => s.ownHomeNoDebt && s.net >= 60000],
    ['retire', (s) => s.pension >= 30000 && s.net >= 40000],
    ['family', (s) => s.family >= 75 && s.satisfaction >= 62 && s.net >= 15000],
    ['worker', (s) => s.employed && s.net >= 25000],
    ['reemploy', (s) => s.employed && s.hadSetback],
    ['debt', (s) => s.debt > s.assets * 0.6],
    ['restart', () => true],
  ];
  static judge(summary) {
    const id = EndingJudge.RULES.find(([, f]) => f(summary))[0];
    return ENDINGS.find((e) => e.id === id);
  }
}

// 인생 목표: 달성 판정과 진행률(0~1). 목표 추가는 data.js GOALS + 여기 한 줄
export class LifeGoal {
  static RULES = {
    freedom: (g) => g.passiveIncome / 300,
    healthyRich: (g) => Math.min(g.netWorth / 100000, g.stats.get('health') / 70),
    familyHome: (g) => { const h = g.housing; const home = h.owned ? (h.loan.balance < 1 ? 1 : Math.min(0.95, 1 - h.loan.balance / Math.max(1, h.value))) : Math.min(0.5, Math.max(0, g.cash) / 60000); return Math.min(home, g.stats.get('family') / 75); },
    secondLife: (g) => Math.min(g.biz.count / 2, g.netWorth / 50000),
  };
  static info(id) { return GOALS.find((x) => x.id === id); }
  static progress(g) { const f = LifeGoal.RULES[g.goal]; return f ? Math.max(0, Math.min(1, f(g))) : 0; }
  static done(g) { const f = LifeGoal.RULES[g.goal]; return !!f && f(g) >= 1; }
}
