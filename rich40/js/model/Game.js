// 게임 진행 담당: 한 달 행동 → 월말 정산 → 사건 → 엔딩. 화면은 모름(이벤트로만 알림)
import { Rng, clamp } from '../core/core.js?v=5';
import { START, ACTIONS, SIDEJOBS, BUSINESSES, HOMES, RENTALS, PRODUCTS, FAMILY_TYPES, NAMES, heroOf } from '../data.js?v=5';
import { Stats, Career, Family } from './life.js?v=5';
import { Housing, RentalSet } from './property.js?v=5';
import { Portfolio } from './holdings.js?v=5';
import { SideJobs, Businesses, Pension } from './income.js?v=5';
import { Economy, EventDeck, EndingJudge, LifeGoal } from './world.js?v=5';

const WEALTH_STEPS = [5000, 15000, 40000, 100000, 250000];

export class Game {
  constructor(bus, hero = 'm', seed, familyType = 'family', goal = 'freedom') {
    const ft = FAMILY_TYPES.find((f) => f.id === familyType);
    this.bus = bus; this.hero = heroOf(hero).id; this.gender = heroOf(hero).sex; this.rng = new Rng(seed);
    this.month = 0; this.cash = ft.cash; this.time = START.timePerMonth;
    this.stats = new Stats({ ...START.stats, ...ft.stats }); this.career = new Career(); this.family = new Family(ft.id);
    this.housing = new Housing(); this.rentals = new RentalSet(); this.portfolio = new Portfolio();
    this.side = new SideJobs(); this.biz = new Businesses(); this.pension = new Pension();
    this.econ = new Economy(); this.deck = new EventDeck();
    this.flags = { setback: false, broke: 0, ended: null, lastFamilyMonth: 0, queue: [], cur: [], last: [], ms: {} };
    this.pending = null; this.history = []; this.goal = goal;
    this.startNet = this.netWorth;
  }
  get goalInfo() { return { ...LifeGoal.info(this.goal), ratio: LifeGoal.progress(this) }; }
  // 그래프용: 시작점 + 매달 순자산
  get netSeries() { return [this.startNet, ...this.history]; }

  // ---------- 읽기 ----------
  get age() { return START.age + Math.floor(this.month / 12); }
  get name() { return NAMES[this.hero]; }
  get spouse() { return this.family.married ? (this.gender === 'm' ? { art: 'wife', name: NAMES.wife, title: '아내' } : { art: 'husband', name: NAMES.husband, title: '남편' }) : null; }
  get monthOfYear() { return (this.month % 12) + 1; }
  get year() { return Math.floor(this.month / 12) + 1; }
  get debt() { return this.housing.loan.balance + this.rentals.debt + this.biz.debt; }
  get assets() { return Math.max(0, this.cash) + this.portfolio.value + this.pension.balance + this.housing.value + this.housing.deposit + this.rentals.value + this.biz.value; }
  get netWorth() { return Math.round(this.assets - this.debt + Math.min(0, this.cash)); }
  get wealthStage() { return 1 + WEALTH_STEPS.filter((v) => this.netWorth >= v).length; }
  get passiveIncome() {
    const port = this.portfolio.list.reduce((s, h) => s + h.payout() + (h.id === 'deposit' ? h.value * this.econ.rate / 12 : 0), 0);
    const rent = this.rentals.list.reduce((s, r) => s + r.value * r.spec.yieldM, 0);
    const bizAvg = this.biz.shops.reduce((s, b) => s + b.spec.mu * 0.6, 0);
    return Math.round(port + rent + bizAvg + this.pension.annuity);
  }

  // 이번 달 예상 수지(사건·투자 변동 제외)
  forecast() {
    const infl = this.econ.inflIndex; const r = this.econ.rate;
    const inc = this.career.salary + this.career.benefit + this.family.spouseIncome(START.spouseSalary, infl);
    const loan = this.housing.loan.balance ? this.housing.loan.balance * (r + 0.012) / 12 + this.housing.loan.balance / 360 : 0;
    const out = this.family.livingCost(infl) + this.family.eduCost(infl) + this.family.childcareCost() + this.housing.monthlyRent() + loan + this.pension.monthly;
    return Math.round(inc - out);
  }

  // ---------- 지난달 행동 그대로 ----------
  #log(entry) { (this.flags.cur ||= []).push(entry); }
  get lastActions() { return this.flags.last || []; }
  repeatLast() {
    const done = [];
    for (const [k, a, b] of this.lastActions) {
      if (this.time <= 0) break;
      const r = k === 'a' ? this.doAction(a, b) : k === 's' ? this.doSideJob(a) : this.manageShops();
      if (!r.ok) return { ok: done.length > 0, msg: `${done.length}개만 했어요 — ${r.msg}`, pose: 'repeat' };
      done.push(r.msg);
    }
    return { ok: done.length > 0, msg: done.length ? `지난달처럼 ${done.length}개 완료` : '할 수 있는 게 없어요', pose: 'repeat' };
  }
  // 다음 목표(집 화면 안내): 승진 → 첫 1억 → 내 집 순으로 가까운 것
  nextMilestone() {
    const n = this.career.next; const perf = Math.round(this.stats.get('perf'));
    if (n && perf < 65) return { text: `${n.title} 승진 심사까지 성과 ${perf}/65`, ratio: perf / 65 };
    if (n) return { text: `연말 승진 심사 대상! (${n.title}, 월급 ${n.salary}만원)`, ratio: 1 };
    for (const t of [10000, 50000, 100000]) if (this.netWorth < t) return { text: `순자산 ${t / 10000}억까지 ${Math.round((t - this.netWorth)).toLocaleString()}만원`, ratio: Math.max(0, this.netWorth / t) };
    return null;
  }

  // ---------- 이번 달 행동(시간 1칸) ----------
  #spendTime() { if (this.time <= 0) return false; this.time--; return true; }
  #pay(cost) { if (!cost) return true; if (this.cash < cost) return false; this.cash -= cost; return true; }

  doAction(cat, id) {
    const a = ACTIONS[cat].find((x) => x.id === id);
    if (!a) return { ok: false, msg: '없는 행동' };
    if (!this.family.allows(a.need)) return { ok: false, msg: '지금 가족 상황에서는 할 수 없다.' };
    if (this.time <= 0) return { ok: false, msg: '이번 달 시간을 다 썼다. ‘다음 달’을 눌러요.' };
    if (a.cost && this.cash < a.cost) return { ok: false, msg: '돈이 부족하다.' };
    this.#spendTime(); this.#pay(a.cost);
    if (a.effect) this.stats.change(a.effect);
    if (cat === 'family') this.flags.lastFamilyMonth = this.month;
    let msg = `${a.name} 완료`;
    if (a.gain) { const g = this.rng.int(...a.gain); this.cash += g; msg += ` (+${g}만원)`; }
    const sp = a.special && this.#special[a.special];
    if (sp) msg = sp.call(this) || msg;
    this.#log(['a', cat, id]);
    this.bus.emit('changed'); return { ok: true, msg, pose: id };
  }

  #special = {
    negotiate() { return this.career.negotiate(this.stats, this.rng, this.year).msg; },
    jobchange() { const r = this.career.jobChange(this.stats, this.rng); if (r.ok && this.flags.unemployed) this.flags.unemployed = false; return r.msg; },
    dualIncome() { const on = this.family.toggleDual(); return on ? `${this.spouse.title}가 일을 시작했다. 수입↑, 가족 시간↓` : `${this.spouse.title}가 일을 쉬기로 했다. 가족 시간↑`; },
    dating() { this.family.date(); return this.family.dates >= 2 ? '마음이 잘 맞는 사람을 만나고 있다.' : '좋은 만남이었다. 몇 번 더 만나 보자.'; },
    frugal() { this.family.startFrugal(); return '고정비를 정리했다. 1년 동안 생활비 8% 절감'; },
    budget() { this.family.startFrugal(); return '부부가 함께 예산을 세웠다. 1년 동안 생활비 8% 절감'; },
    checkup() { if (this.stats.get('health') < 50) { this.stats.change({ health: 6 }); return '검진에서 일찍 발견해 치료했다. 건강 회복'; } return '검진 결과 이상 없음. 마음이 놓인다'; },
  };

  doSideJob(id) {
    const s = SIDEJOBS.find((x) => x.id === id);
    if (!this.side.canDo(s, this.stats)) return { ok: false, msg: `기술 ${s.needSkill} 이상 필요` };
    if (this.time <= 0) return { ok: false, msg: '이번 달 시간을 다 썼다.' };
    if (this.side.needsSeed(s) && !this.#pay(s.seed)) return { ok: false, msg: `처음 재고 비용 ${s.seed}만원이 필요` };
    this.#spendTime(); this.side.work(s); this.#log(['s', id]); this.bus.emit('changed');
    return { ok: true, msg: `${s.name} — 이번 달 예상 수입 ${this.side.income(s)}만원`, pose: 'side' };
  }

  openShop(id) {
    const b = BUSINESSES.find((x) => x.id === id);
    const own = Math.ceil(b.cost * 0.3);
    if (this.cash < own) return { ok: false, msg: `자기 자금 ${own.toLocaleString()}만원 이상 필요(나머지는 창업 대출)` };
    const pay = Math.min(this.cash, b.cost); const loan = b.cost - pay;
    if (!this.biz.open(b, loan)) return { ok: false, msg: '가게는 4개까지' };
    this.cash -= pay; this.stats.change({ stress: 8 }); this.bus.emit('changed');
    return { ok: true, msg: `${b.name} 개업!${loan ? ` 창업 대출 ${loan.toLocaleString()}만원(5년 상환).` : ''} 매달 직접 관리하면 이익이 커진다.` };
  }
  manageShops() {
    if (!this.biz.count) return { ok: false, msg: '운영 중인 가게가 없다.' };
    if (!this.#spendTime()) return { ok: false, msg: '이번 달 시간을 다 썼다.' };
    this.biz.manage(); this.#log(['b']); this.bus.emit('changed'); return { ok: true, msg: '이번 달 가게를 직접 챙긴다.', pose: 'biz' };
  }
  closeShop(i) { const r = this.biz.close(i); this.cash += r; this.bus.emit('changed'); return { ok: true, msg: `폐업 정리, ${r}만원 회수` }; }

  buy(pid, amt) {
    if (amt > this.cash) return { ok: false, msg: '현금이 부족하다.' };
    this.cash -= amt; this.portfolio.get(pid).buy(amt); this.bus.emit('changed');
    return { ok: true, msg: `${PRODUCTS.find((p) => p.id === pid).name} ${amt}만원 매수` };
  }
  sell(pid, amt) {
    const got = this.portfolio.get(pid).sell(amt); this.cash += got; this.bus.emit('changed');
    return { ok: got > 0, msg: got > 0 ? `${Math.round(got)}만원 매도` : '팔 것이 없다.' };
  }
  setPension(v) { this.pension.setMonthly(v); this.bus.emit('changed'); return { ok: true, msg: v ? `매달 ${v}만원 연금 납입` : '연금 납입 중단' }; }

  homeQuote(id) { return this.housing.quote(HOMES.find((h) => h.id === id), this.econ); }
  // 대출 심사(가상): 원리금이 월 소득의 40%를 넘으면 거절
  monthlyIncomeEst() { return this.career.salary + this.family.spouseIncome(START.spouseSalary, this.econ.inflIndex) + this.passiveIncome; }
  moveHome(id) {
    const target = HOMES.find((h) => h.id === id); const q = this.homeQuote(id);
    if (q.cashNeed > this.cash) return { ok: false, msg: `현금 ${q.cashNeed.toLocaleString()}만원 필요` };
    if (q.monthly > this.monthlyIncomeEst() * 0.4) return { ok: false, msg: '대출 심사 탈락: 소득 대비 상환액이 너무 크다(40% 초과)' };
    this.housing.move(target, this.econ); this.cash -= q.cashNeed; this.stats.change({ stress: 4, family: 5 });
    this.bus.emit('changed');
    const own = !!target.price && !(this.flags.ms ||= {}).home; if (own) this.flags.ms.home = this.month;
    return { ok: true, msg: `${target.name}(으)로 이사!`, celebrate: own ? [{ id: 'home', title: `내 집 마련! ${target.name}`, art: 'ach_home' }] : null };
  }
  buyRental(id) {
    const spec = RENTALS.find((r) => r.id === id); const price = Math.round(spec.price * this.econ.reIndex);
    const cash = Math.round(price * 1.025 - price * 0.5);
    if (cash > this.cash) return { ok: false, msg: `현금 ${cash.toLocaleString()}만원 필요` };
    this.rentals.buy(spec, this.econ); this.cash -= cash; this.bus.emit('changed');
    return { ok: true, msg: `${spec.name} 매입. 매달 임대료가 들어온다.` };
  }
  sellRental(i) { const r = this.rentals.sell(i); this.cash += r; this.bus.emit('changed'); return { ok: true, msg: `매도, ${r.toLocaleString()}만원 회수` }; }
  repayBizLoan(amt) { const a = this.biz.repay(Math.min(amt, Math.max(0, this.cash))); this.cash -= a; this.bus.emit('changed'); return { ok: a > 0, msg: a ? `창업 대출 ${Math.round(a).toLocaleString()}만원 미리 갚음` : '갚을 돈이 없어요.' }; }
  repayLoan(amt) { const a = this.housing.loan.repay(Math.min(amt, this.cash)); this.cash -= a; this.bus.emit('changed'); return { ok: a > 0, msg: a ? `대출 ${a.toLocaleString()}만원 상환` : '갚을 대출이 없다.' }; }

  // ---------- 사건 선택지 ----------
  resolveChoice(choice) {
    const e = this.pending; if (!e) return null; this.pending = null;
    if (e.opts) { let o = e.opts.find((x) => x.k === choice) || e.opts[e.opts.length - 1]; if (!this.canAfford(o)) o = e.opts[e.opts.length - 1]; const r = this.#applyOption(o); this.bus.emit('changed'); return r; }
    const r = (this.#choices[e.choice] || {})[choice]?.call(this) || '';
    this.bus.emit('changed'); return r;
  }
  #choices = {
    proposal: {
      yes() { this.cash -= 1200; this.family.marry(); this.stats.change({ family: 18, stress: -6 }); return `결혼했다! 결혼 비용 1,200만원. 이제 ${this.spouse.title} ${this.spouse.name}와 함께한다(맞벌이).`; },
      no() { this.stats.change({ family: -4 }); return '지금은 아니라고 말했다. 혼자의 삶도 소중하다.'; },
    },
    baby: {
      yes() { const k = this.family.haveBaby(this.rng); this.stats.change({ family: 12, stress: 6 }); return `${k.name}(이)가 태어났다! 생활비·교육비가 늘어난다.`; },
      no() { return '지금은 둘의 삶에 집중하기로 했다.'; },
    },
    scam: {
      yes() { const lost = Math.min(this.cash, 1500); this.cash -= lost; this.stats.change({ stress: 15, family: -6 }); this.flags.setback = true; return `연락이 끊겼다… ${lost}만원을 잃었다. ‘원금 보장 고수익’은 없다.`; },
      no() { this.stats.change({ stress: -2 }); return '거절했다. 나중에 사기로 밝혀졌다는 뉴스를 봤다.'; },
    },
    jeonse: {
      yes() { this.cash -= 150; const stuck = this.housing.jeonseTrouble(0.3); this.flags.jeonseLaw = this.month + 6; return `법적 절차 시작(비용 150만원). ${stuck}만원은 6개월 뒤 돌려받는다.`; },
      no() { const stuck = this.housing.jeonseTrouble(0.3); this.flags.jeonseLaw = this.month + 18; this.stats.change({ stress: 8 }); return `기다리기로 했다. ${stuck}만원이 1년 반 동안 묶인다.`; },
    },
  };

  // ---------- 월말 정산 ----------
  endMonth() {
    if (this.flags.ended) return null;
    const rep = { income: [], expense: [], notes: [], event: null, news: null, netBefore: this.netWorth, month: this.monthOfYear, age: this.age };
    const add = (arr, name, v) => { if (Math.round(v)) arr.push([name, Math.round(v)]); };
    if (this.econ.step(this.rng)) rep.news = this.econ.phase;
    const infl = this.econ.inflIndex;
    // 수입
    add(rep.income, '월급', this.career.salary); add(rep.income, '실업급여', this.career.benefit);
    add(rep.income, '배우자 수입', this.family.spouseIncome(START.spouseSalary, infl));
    const sj = this.side.settle(this.stats); sj.lines.forEach(([n, v]) => add(rep.income, n, v));
    const bz = this.biz.settle(this.econ, this.rng, this.stats); bz.lines.forEach(([n, v]) => add(rep.income, n, v));
    bz.closed.forEach((n) => rep.notes.push(`${n} 폐업… 매출 부진을 견디지 못했다.`));
    this.rentals.list.forEach((r) => { add(rep.income, `${r.spec.name} 임대료`, r.income(this.rng)); r.grow(this.econ, this.rng); });
    add(rep.income, '배당', this.portfolio.monthly(this.econ, this.rng));
    // 지출
    add(rep.expense, '생활비', this.family.livingCost(infl)); add(rep.expense, '교육비', this.family.eduCost(infl));
    add(rep.expense, '돌봄비', this.family.childcareCost()); add(rep.expense, '월세', this.housing.monthlyRent());
    const hp = this.housing.loan.pay(this.econ); add(rep.expense, '주택대출 이자', hp.interest); add(rep.expense, '주택대출 원금', hp.principal);
    this.rentals.list.forEach((r) => { const p = r.loan.pay(this.econ); add(rep.expense, `${r.spec.name} 대출`, p.interest + p.principal); });
    add(rep.expense, '창업 대출 상환', this.biz.payLoans(this.econ));
    add(rep.expense, '보유세', this.housing.holdTax()); add(rep.expense, '연금 납입', this.pension.contribute());
    const net = rep.income.reduce((s, x) => s + x[1], 0) - rep.expense.reduce((s, x) => s + x[1], 0);
    this.cash += net; rep.net = net;
    if (this.cash < 0) this.#coverShortfall(rep);
    if (this.cash < 0) { const it = -this.cash * 0.012; this.cash -= it; rep.notes.push(`현금이 모자라 카드론 이자 ${Math.round(it)}만원이 붙었다.`); this.stats.change({ stress: 3 }); }
    this.housing.grow(this.econ, this.rng);
    // 몸과 마음의 자연 변화
    this.stats.change({ health: -0.25, perf: this.stats.get('perf') > 40 ? -2 : 1, stress: this.career.employed ? 1 : 3 });
    if (this.month - this.flags.lastFamilyMonth > 2) this.stats.change({ family: -2 });
    this.stats.change({ stress: this.cash < 0 ? 4 : -1, family: this.housing.home.happy > 0 ? 0.5 : 0 });
    if (this.flags.jeonseLaw && this.month >= this.flags.jeonseLaw) { const r = this.housing.recoverStuck(); this.flags.jeonseLaw = 0; rep.notes.push(`묶였던 전세금 ${r}만원을 돌려받았다.`); }
    this.career.monthTick(); this.family.monthTick();
    // 연말
    if (this.monthOfYear === 12) {
      rep.year = { n: this.year, start: this.month >= 12 ? this.history[this.month - 12] : this.startNet };
      const promo = this.career.annualReview(this.stats, this.rng); if (promo) rep.notes.push(promo);
      const refund = this.pension.yearEnd(); if (refund) { this.cash += refund; rep.notes.push(`연금 세액공제 환급 ${refund}만원(가상)`); }
      this.family.birthday();
    }
    // 사건
    const ev = this.deck.draw(this, this.rng);
    if (ev) rep.event = this.#applyEvent(ev);
    // 다음 달
    this.month++; this.time = START.timePerMonth;
    this.flags.broke = this.netWorth < -3000 ? this.flags.broke + 1 : 0;
    if (this.flags.broke >= 3 || this.month >= START.months || this.stats.get('health') <= 0) rep.ending = this.finish();
    this.history.push(this.netWorth); rep.netAfter = this.netWorth;
    this.flags.last = this.flags.cur?.length ? this.flags.cur : this.flags.last || []; this.flags.cur = [];
    rep.milestones = this.#milestones(rep);
    if (rep.year) Object.assign(rep.year, { end: this.netWorth, passive: this.passiveIncome, title: this.career.title });
    this.bus.emit('month', rep); this.bus.emit('changed');
    return rep;
  }

  // 현금이 마이너스면 안전한 상품부터 자동 매도
  #coverShortfall(rep) {
    for (const id of ['deposit', 'bond', 'dividend', 'index', 'gold', 'stock', 'coin']) {
      if (this.cash >= 0) break;
      const h = this.portfolio.get(id); if (h.value <= 0) continue;
      const got = h.sell(Math.min(h.value, -this.cash / 0.997 + 1)); this.cash += got;
      rep.notes.push(`현금 부족으로 ${h.spec.name} ${Math.round(got)}만원 자동 매도`);
    }
  }

  // 선택지 하나 적용: 돈·상태·기억(flag)·몇 달 뒤 이어지는 사건·확률 결과
  #applyOption(o) {
    if (o.odds) return this.#applyOption(this.rng.chance(o.odds.p) ? o.odds.win : o.odds.lose);
    let m = Array.isArray(o.cash) ? this.rng.int(...o.cash) : o.cash || 0;
    if (o.salaryMonth) m += o.salaryMonth * this.career.salary;
    this.cash += m;
    if (o.effect) this.stats.change(o.effect);
    if (o.flag) this.flags[o.flag] = true;
    if (o.salary) this.career.raise(o.salary);
    if (o.date) this.family.date();
    if (o.next) {
      const ids = o.next.ids; let r = this.rng.next() * ids.reduce((t, x) => t + x[1], 0); let pick = ids[0][0];
      for (const [id, w] of ids) { r -= w; if (r <= 0) { pick = id; break; } }
      (this.flags.queue ||= []).push({ id: pick, at: this.month + this.rng.int(...o.next.after) });
    }
    return [o.msg, m ? `(${m > 0 ? '+' : ''}${Math.round(m).toLocaleString()}만원)` : ''].filter(Boolean).join(' ');
  }
  canAfford(o) { return !o.minCash || this.cash >= o.minCash; }

  #applyEvent(e) {
    const out = { ...e, msg: '' };
    if (e.money) {
      let m = this.rng.int(...e.money); if (e.halfIf && this.flags[e.halfIf] && m < 0) { m = Math.round(m / 2); out.note = '보험으로 절반만 냈다'; }
      this.cash += m; out.msg = (m >= 0 ? `+${m}만원` : `${m}만원`) + (out.note ? ` · ${out.note}` : '');
    }
    if (e.flag) this.flags[e.flag] = true;
    if (e.opts) this.pending = e;
    if (e.effect) this.stats.change(e.effect);
    if (e.special === 'jobloss') { const sev = this.career.loseJob(); this.cash += sev; this.flags.setback = true; out.msg = `퇴직금·위로금 ${sev}만원. ‘이직 면접’으로 재취업하자.`; }
    if (e.special === 'bizHit') { this.biz.hit(this.rng); out.msg = '가게 단골이 줄었다. 직접 관리가 필요하다.'; }
    if (e.choice) this.pending = e;
    return out;
  }

  // 축하 연출을 띄울 순간(한 번씩만)
  #milestones(rep) {
    const ms = (this.flags.ms ||= {}); const out = [];
    const hit = (id, title, art) => { if (!ms[id]) { ms[id] = this.month; out.push({ id, title, art }); } };
    if (rep.notes.some((n) => n.includes('승진'))) out.push({ id: 'promo', title: `${this.career.title} 승진!`, art: 'job_promotion' });
    if (this.netWorth >= 10000) hit('net1', '순자산 1억 돌파!', 'ach_profit');
    if (this.netWorth >= 50000) hit('net5', '순자산 5억 돌파!', 'fin_cashstack');
    if (this.netWorth >= 100000) hit('net10', '순자산 10억 돌파!', 'ach_expand');
    if (this.passiveIncome >= 100) hit('passive', '일하지 않아도 월 100만원이 들어온다!', 'fin_dividend');
    if (LifeGoal.done(this)) hit('goal', `인생 목표 달성: ${LifeGoal.info(this.goal)?.name}`, 'ach_trip');
    return out;
  }

  summary() {
    const port = this.portfolio.value, rent = this.rentals.equity, bizV = this.biz.value * 3;
    const top = [['portfolio', port], ['rental', rent], ['biz', bizV]].sort((a, b) => b[1] - a[1])[0][0];
    const net = this.netWorth, passive = this.passiveIncome;
    return {
      net, passive, top, franchise: this.biz.isFranchise, rich: net >= 150000 || passive >= 900,
      bankrupt: this.flags.broke >= 3, health: this.stats.get('health'), family: this.stats.get('family'),
      satisfaction: this.stats.satisfaction + this.housing.home.happy, employed: this.career.employed,
      ownHomeNoDebt: this.housing.owned && this.housing.loan.balance < 1, pension: this.pension.balance,
      hadSetback: this.flags.setback || this.biz.failedEver, debt: this.debt, assets: this.assets, goalDone: LifeGoal.done(this), diversified: this.portfolio.list.filter((h) => h.value > 500).length >= 3,
    };
  }
  finish() {
    const s = this.summary(); const end = EndingJudge.judge(s);
    const score = Math.round(clamp(s.net / 1000, -50, 400) + s.passive / 10 + s.satisfaction);
    this.flags.ended = { end, s, score };
    return this.flags.ended;
  }

  // ---------- 저장 ----------
  toJSON() {
    return {
      v: 1, g: this.hero, seed: this.rng.seed, m: this.month, c: this.cash, t: this.time, st: this.stats, ca: this.career, fa: this.family,
      ho: this.housing, re: this.rentals, po: this.portfolio, sj: this.side, bz: this.biz, pe: this.pension, ec: this.econ, dk: this.deck, f: this.flags, h: this.history, sn: this.startNet, gl: this.goal,
    };
  }
  static load(bus, o) {
    const g = new Game(bus, o.g, o.seed);
    g.month = o.m; g.cash = o.c; g.time = o.t; g.stats.load(o.st); g.career.load(o.ca); g.family.load(o.fa); g.housing.load(o.ho);
    g.rentals.load(o.re); g.portfolio.load(o.po); g.side.load(o.sj); g.biz.load(o.bz); g.pension.load(o.pe); g.econ.load(o.ec); g.deck.load(o.dk);
    g.flags = o.f; g.history = o.h || []; g.startNet = o.sn ?? (g.history[0] ?? g.netWorth); g.goal = o.gl || 'freedom'; g.flags.queue ||= []; g.flags.ms ||= {};
    return g;
  }
}
