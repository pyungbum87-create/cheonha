// 세상 쪽: 경제 국면, 사건 뽑기, 엔딩 판정
import { PHASES, PHASE_NEXT, EVENTS, ENDINGS, CHAPTER_GOALS, PUBLIC_PENSION, BUCKET } from '../data.js?v=10';

export class Economy {
  static RE_DRIFT = 0.0012; // 집값의 장기 상승분(국면 평균에 더해 연 4% 안팎)
  #phaseId = 'normal'; #left = 14; #rate = 0.045; #prevRate = 0.045; #infl = 1; #re = 1; #idx = 1;
  get phaseId() { return this.#phaseId; }
  get phase() { return PHASES[this.#phaseId]; }
  get rate() { return this.#rate; }
  get rateChange() { return this.#rate - this.#prevRate; }
  get inflIndex() { return this.#infl; }
  get reIndex() { return this.#re; }
  get reMonthly() { return this.phase.re + Economy.RE_DRIFT; }
  get stockIndex() { return this.#idx; }
  // 한 달 진행. 국면이 바뀌면 true
  step(rng) {
    let changed = false;
    if (--this.#left <= 0) { this.#phaseId = rng.pick(PHASE_NEXT[this.#phaseId]); this.#left = rng.int(9, 22); changed = true; }
    const p = this.phase;
    this.#prevRate = this.#rate; this.#rate += (p.rate - this.#rate) * 0.15;
    this.#infl *= 1 + p.infl; this.#re *= 1 + this.reMonthly; this.#idx *= 1 + p.idx;
    return changed;
  }
  toJSON() { return { p: this.#phaseId, l: this.#left, r: this.#rate, pr: this.#prevRate, i: this.#infl, re: this.#re, x: this.#idx }; }
  load(o) { this.#phaseId = o.p; this.#left = o.l; this.#rate = o.r; this.#prevRate = o.pr; this.#infl = o.i; this.#re = o.re; this.#idx = o.x; }
}

// 사건이 일어날 조건(이름 → 판정). 조건 추가는 여기에 한 줄
const CONDS = {
  never: () => false,
  perfHigh: (g) => g.stats.get('perf') >= 60 && g.career.employed,
  kidTeen: (g) => g.family.kidsAtHome.some((k) => k.age >= 15 && k.age <= 19),
  marriedLow: (g) => g.family.married && g.stats.get('family') < 45,
  singleLow: (g) => !g.family.married && g.stats.get('family') < 40,
  canMarry: (g) => !g.family.married && g.family.dates >= 2 && g.age <= 45,
  canHaveBaby: (g) => g.family.married && g.family.kids.length < 2 && g.age <= 42 && g.stats.get('family') >= 50,
  employedLowSkill: (g) => g.career.employed && g.stats.get('skill') < 55 && g.age >= 30,
  jeonse: (g) => g.housing.home.id === 'jeonse',
  healthLow: (g) => g.stats.get('health') < 50,
  stressHigh: (g) => g.stats.get('stress') > 70,
  hasBiz: (g) => g.biz.count > 0,
  feb: (g) => g.monthOfYear === 2 && g.career.employed,
  employed: (g) => g.career.employed,
  hasKids: (g) => g.family.kidsAtHome.length > 0,
  healthHigh: (g) => g.stats.get('health') >= 70,
  renting: (g) => g.housing.home.rent > 20,
  employedYoung: (g) => g.career.employed && g.age >= 28 && g.age <= 46,
  skilled: (g) => g.career.employed && g.stats.get('skill') >= 55,
  age44: (g) => g.age >= 38 && g.parents.alive,
  tiredWorker: (g) => g.career.employed && g.stats.get('stress') >= 60,
  kidSchool: (g) => g.family.kidsAtHome.some((k) => k.age >= 8 && k.age <= 18),
  singleOk: (g) => !g.family.married && g.age <= 45,
  parentsAlive: (g) => g.parents.alive,
  firstYear: (g) => g.month === 0,
  parentsWeak: (g) => g.parents.alive && g.parents.health < 60,
  parentsCare: (g) => g.parents.needsCare,
  canInherit: (g) => !g.parents.alive && !g.parents.inherited && g.parents.info.inherit[1] > 0,
  parentsDebt: (g) => g.parents.type === 'debt' && g.parents.alive && g.age <= 50,
  devRestructure: (g) => g.career.employed && g.career.jobId === 'dev' && g.age >= 40 && !g.career.reemployed,
  earlyRetireAge: (g) => g.career.employed && !g.career.reemployed && g.age >= 52 && g.age <= 57,
  kidGrown: (g) => g.family.kidsAtHome.some((k) => k.age >= 25),
  lastYear: (g) => g.age === 59 && g.monthOfYear >= 6,
  hasCar: (g) => !!g.stuff.car,
  oldCar: (g) => (g.stuff.car?.months || 0) >= 96,
  ownHome: (g) => g.housing.owned,
  notMarried: (g) => !g.family.married,
  married: (g) => g.family.married,
  dual: (g) => g.family.dualIncome,
  kidYoung: (g) => g.family.kidsAtHome.some((k) => k.age >= 5 && k.age <= 12),
  kidAdult: (g) => g.family.kids.some((k) => k.age >= 27) && !g.flags.kidWed,
  hasHobby: (g) => (g.flags.hobby || 0) >= 1,
  healthWarn: (g) => g.age >= 40 && g.stats.get('health') < 65,
};
// 나이대별 한 달 사건 확률(사람·기회 사건은 따로)
const DENSITY = [[30, 0.4], [40, 0.38], [50, 0.42], [99, 0.46]];

export class EventDeck {
  #cool = {};
  // 예전 선택의 결과(이어지는 사건)가 때가 되면 먼저 나온다
  draw(game, rng) {
    const q = game.flags.queue || []; const due = q.findIndex((x) => x.at <= game.month);
    if (due >= 0) { const [x] = q.splice(due, 1); const ev = EVENTS.find((e) => e.id === x.id); if (ev) return ev; }
    const must = EVENTS.find((e) => e.weight >= 40 && !(this.#cool[e.id] > game.month) && CONDS[e.cond]?.(game));
    if (must) { this.#cool[must.id] = 9999; return must; }
    if (!rng.chance(DENSITY.find(([a]) => game.age < a)[1])) return null;
    const mo = game.monthOfYear;
    const ok = EVENTS.filter((e) => !e.chain && e.weight > 0 && (!e.cond || CONDS[e.cond](game)) && !(this.#cool[e.id] > game.month)
      && (!e.band || (game.age >= e.band[0] && game.age <= e.band[1])) && (!e.season || e.season.includes(mo)));
    if (!ok.length) return null;
    const e = rng.weighted(ok, (x) => x.weight);
    this.#cool[e.id] = e.once ? 9999 : game.month + (e.cool ?? 18);
    return e;
  }
  byId(id) { return EVENTS.find((e) => e.id === id) || null; }
  toJSON() { return this.#cool; }
  load(o) { this.#cool = o || {}; }
}

// 60세 노후 결산: "60세 이후를 버틸 수 있는가"를 본다(모든 제도·수치는 가상)
export class Retirement {
  static LIFE_AFTER = 30; // 60~90세를 기준으로 계산
  static CARE = 1.15; // 나이 들수록 느는 의료·돌봄비(생활비의 15% 가정)
  // project: 60세 전이면 지금 속도로 60세까지 간다고 보고 계산(연금은 계속 쌓이고 순자산은 최근 추세대로)
  static review(g, project = false) {
    const infl = g.econ.inflIndex; const yearsLeft = project ? Math.max(0, g.monthsLeft / 12) : 0;
    const need = Math.round(g.family.livingCost(infl, g.surplus * 0.6) * (g.flags.retirePlan ? 0.8 : 0.85) * Retirement.CARE + g.stuff.upkeep(infl) + (g.housing.owned ? 0 : g.housing.monthlyRent(infl) + g.housing.loanMonthly(g.econ)));
    // 내 집 대출은 주택연금을 받을 때 집값으로 먼저 갚는다고 본다(아래 homeP가 대출을 뺀 집값으로 계산)
    const publicP = Math.round(g.career.publicPension + (g.career.employed ? Math.min(PUBLIC_PENSION.salaryCap, g.career.salary) * PUBLIC_PENSION.perYear * yearsLeft : 0));
    const privateP = Math.round(g.pension.annuity + (project ? g.pension.monthly * 12 * yearsLeft / 240 : 0));
    const shop = Math.round(g.biz.shops.reduce((s, b) => s + Math.max(0, b.avg) * 0.6, 0)); // 은퇴 뒤엔 사람을 써서 평균 이익의 60%
    const work = g.flags.newChallenge && g.stats.get('skill') >= 50 ? Math.round(80 * infl * (0.5 + g.stats.get('skill') / 100)) : 0;
    // 가상 주택연금: 내 집에 살면서 집값의 일부를 매달 받는다(대출을 뺀 집값 × 0.18%)
    const homeP = g.housing.owned ? Math.round(Math.max(0, g.housing.value - g.housing.loan.balance) * 0.0021) : 0;
    const after65 = publicP + privateP + shop + work + homeP;
    const before65 = privateP + shop + work + homeP; // 60~65세: 공적연금 전
    const otherDebt = g.debt - g.housing.loan.balance;
    const grow = project ? Math.max(0, (g.projectNet() ?? g.netWorth) - g.netWorth) : 0;
    const usable = Math.max(0, g.cash) + g.portfolio.value + g.biz.value - otherDebt + grow;
    const gap = Math.max(0, need - before65) * 60;
    const left = usable - gap;
    const monthlyShort = Math.max(0, need - after65);
    const yearsOk = monthlyShort <= 0 ? 99 : Math.max(0, left) / (monthlyShort * 12);
    const coverage = need > 0 ? after65 / need : 1;
    // 남은 돈을 25년에 나눠 쓴다고 보고 충당률을 보탠다
    const effective = need > 0 ? (after65 + Math.max(0, left) / ((Retirement.LIFE_AFTER - 5) * 12)) / need : 1;
    const bucket = Bucket.check(g, effective);
    const scores = {
      cover: Math.round(30 * Math.min(1, effective)),
      safety: Math.round(7 * (otherDebt <= 0 && g.housing.loan.balance < need * 24 ? 1 : Math.max(0, 1 - g.debt / Math.max(1, g.assets))) + 8 * Math.min(1, Math.max(0, g.cash + g.portfolio.get('deposit').value) / (need * 6))),
      health: Math.round(20 * Math.min(1, g.stats.get('health') / g.healthCap) - (g.flags.bigIllness ? 3 : 0)),
      people: Math.round(20 * g.relationScore / 100),
      life: Math.round(10 * Math.min(1, bucket.done.length / 6) + 5 * ChapterGoals.ratio(g)),
    };
    Object.keys(scores).forEach((k) => { scores[k] = Math.max(0, scores[k]); });
    const raw = Object.values(scores).reduce((a, b) => a + b, 0);
    return { bucket, need, publicP, privateP, shop, work, homeP, after65, before65, usable: Math.round(usable), gap: Math.round(gap), left: Math.round(left), monthlyShort, yearsOk, coverage, effective, scores, raw, score: Math.round(raw * g.origin.diff), startAge: PUBLIC_PENSION.startAge };
  }
}

// 버킷리스트 12개 판정(60세 결산)
export class Bucket {
  static TEST = {
    home: (g) => g.housing.owned, dreamCar: (g) => (g.flags.carTier || 0) >= 2, abroad3: (g) => (g.flags.abroad || 0) >= 3, parentsTrip: (g) => !!g.flags.parentsTrip,
    memories: (g) => (g.flags.mem || 0) >= 15, shop3y: (g) => (g.flags.shopMonths || 0) >= 36, noDebt: (g) => g.debt <= 1, healthy: (g) => g.stats.get('health') >= g.healthCap * 0.85,
    friendship: (g) => g.people.get('friend').close >= 75, hobby: (g) => (g.flags.hobby || 0) >= 3, challenge: (g) => !!g.flags.challenge, fund: (g, eff) => eff >= 1,
  };
  static check(g, eff) { const done = BUCKET.filter((b) => Bucket.TEST[b.id](g, eff)).map((b) => b.id); return { done, all: BUCKET }; }
}

// 장 결산 목표: 고른 목표를 5년 뒤에 판정한다
export class ChapterGoals {
  static TEST = {
    emergency: (g) => g.cash + g.portfolio.get('deposit').value >= g.living * 6,
    nodebt: (g) => g.debt - g.housing.loan.balance <= 1,
    health: (g) => g.stats.get('health') >= 70,
    family: (g) => g.stats.get('family') >= 70,
    grow: (g, goal) => g.netWorth >= goal.target,
    home: (g) => g.housing.owned,
    pension: (g, goal) => g.pension.balance >= goal.target,
  };
  static info(id) { return CHAPTER_GOALS.find((x) => x.id === id); }
  static make(g, id) {
    const target = id === 'grow' ? Math.round(Math.max(g.netWorth * 1.5, g.netWorth + 3000)) : id === 'pension' ? Math.round(g.pension.balance + 2000) : 0;
    return { id, from: g.month, due: g.nextReviewMonth(), target, done: null };
  }
  static check(g, goal) { return !!ChapterGoals.TEST[goal.id]?.(g, goal); }
  // 지금 진행 중인 목표 하나(집 화면 표시용)
  static current(g) { return (g.flags.goals || []).find((x) => x.done === null) || null; }
  static ratio(g) { const list = (g.flags.goals || []).filter((x) => x.done !== null); return list.length ? list.filter((x) => x.done).length / list.length : 0.5; }
}

// 엔딩 판정: 위에서부터 처음 맞는 것
export class EndingJudge {
  static RULES = [
    ['bankrupt', (s) => s.bankrupt],
    ['health', (s) => s.healthEnd],
    ['boss', (s) => s.bossShop && s.r.effective >= 0.8],
    ['ready', (s) => s.r.effective >= 1 && s.raw >= 72],
    ['expert', (s) => s.skill >= 88 && (s.employed || s.newChallenge) && s.r.effective >= 0.6],
    ['comeback', (s) => s.hadSetback && s.r.effective >= 0.7],
    ['challenge', (s) => s.newChallenge && s.r.effective >= 0.5],
    ['happy', (s) => s.healthRatio >= 0.8 && s.family >= 70 && s.r.effective >= 0.5],
    ['short', () => true],
  ];
  static judge(summary) {
    const id = EndingJudge.RULES.find(([, f]) => f(summary))[0];
    return ENDINGS.find((e) => e.id === id);
  }
}
