// 세상 쪽: 경제 국면, 사건 뽑기, 엔딩 판정
import { PHASES, PHASE_NEXT, EVENTS, ENDINGS } from '../data.js?v=3';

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
};

export class EventDeck {
  #cool = {};
  draw(game, rng) {
    if (!rng.chance(0.33)) return null;
    const ok = EVENTS.filter((e) => (!e.cond || CONDS[e.cond](game)) && !(this.#cool[e.id] > game.month));
    if (!ok.length) return null;
    const e = rng.weighted(ok, (x) => x.weight);
    this.#cool[e.id] = game.month + 10;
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
    ['investor', (s) => s.rich && s.top === 'portfolio'],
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
