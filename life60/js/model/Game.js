// 게임 진행 담당: 한 달 행동 → 월말 정산 → 사건 → 장 결산 → 60세 결산. 화면은 모름(이벤트로만 알림)
import { Rng, clamp } from '../core/core.js?v=10';
import { START, LIVING, LIFE_ITEMS, OPP_KINDS, ACTIONS, SIDEJOBS, BUSINESSES, BIZ_RULES, BIZ_CRISES, HOMES, RENTALS, PRODUCTS, NAMES, ORIGINS, CHAPTERS, FEATURES, heroOf } from '../data.js?v=10';
import { Stats, Career, Family, Parents, PersonalDebts } from './life.js?v=10';
import { Housing, RentalSet } from './property.js?v=10';
import { Portfolio } from './holdings.js?v=10';
import { SideJobs, Businesses, Pension } from './income.js?v=10';
import { People, josa } from './people.js?v=10';
import { Trading } from './trade.js?v=10';
import { Opportunities } from './opps.js?v=10';
import { Possessions } from './stuff.js?v=10';
import { MessageBox } from './messages.js?v=10';
import { Economy, EventDeck, EndingJudge, Retirement, ChapterGoals } from './world.js?v=10';

const WEALTH_STEPS = [3000, 10000, 30000, 70000, 150000];

export class Game {
  constructor(bus, hero = 'm', seed) {
    const h = heroOf(hero); const o = ORIGINS[h.id];
    this.bus = bus; this.hero = h.id; this.gender = h.sex; this.rng = new Rng(seed);
    this.month = 0; this.cash = o.cash; this.time = START.timePerMonth; this.startAge = o.age || START.age;
    this.stats = new Stats({ ...START.stats }); this.career = new Career(o.job, o.salary, o.level || 0, (this.startAge - (o.workFrom || this.startAge)) * 12);
    this.family = new Family(this.career.job.livingMult || 1); this.parents = new Parents(o.parents, this.startAge); this.loans = new PersonalDebts(o.debts);
    if (o.family) { this.family.setup(o.family, this.rng); this.stats.change({ family: 10 }); }
    this.stats.cap('health', this.healthCap);
    this.housing = new Housing(o.home); this.rentals = new RentalSet(); this.portfolio = new Portfolio();
    this.side = new SideJobs(); this.biz = new Businesses(); this.pension = new Pension();
    this.econ = new Economy(); this.deck = new EventDeck(); this.people = new People(); this.trade = new Trading(); this.opps = new Opportunities(); this.stuff = new Possessions(); this.msgs = new MessageBox();
    this.flags = { setback: false, broke: 0, ended: null, lastFamilyMonth: 0, queue: [], cur: [], last: [], ms: {}, goals: [] };
    this.pending = null; this.history = [];
    this.startNet = this.netWorth;
  }
  // ---------- 읽기 ----------
  get origin() { return ORIGINS[this.hero]; }
  get netSeries() { return [this.startNet, ...this.history]; }
  get age() { return this.startAge + Math.floor(this.month / 12); }
  get totalMonths() { return (START.endAge - this.startAge) * 12; }
  // 중간 결산: 5의 배수 나이(30·35·…·55세)의 첫 달. 시작하고 3년이 안 됐으면 건너뛴다
  isReviewMonth(m) { const a = this.startAge + m / 12; return m % 12 === 0 && m >= 36 && a % 5 === 0 && m < this.totalMonths; }
  nextReviewMonth(from = this.month) { let m = Math.ceil((from + 1) / 12) * 12; while (m < this.totalMonths && !this.isReviewMonth(m)) m += 12; return Math.min(m, this.totalMonths); }
  get name() { return NAMES[this.hero]; }
  get chapter() { return [...CHAPTERS].reverse().find((c) => this.age >= c.from) || CHAPTERS[0]; }
  get monthsLeft() { return this.totalMonths - this.month; }
  get spouse() { return this.family.married ? (this.gender === 'm' ? { art: 'wife', name: NAMES.wife, title: '아내' } : { art: 'husband', name: NAMES.husband, title: '남편' }) : null; }
  get monthOfYear() { return (this.month % 12) + 1; }
  get year() { return Math.floor(this.month / 12) + 1; }
  get debt() { return this.housing.loan.balance + this.rentals.debt + this.biz.debt + this.loans.balance; }
  get assets() { return Math.max(0, this.cash) + this.stuff.value + this.portfolio.value + this.pension.balance + this.housing.value + this.housing.deposit + this.rentals.value + this.biz.value; }
  get netWorth() { return Math.round(this.assets - this.debt + Math.min(0, this.cash)); }
  get wealthStage() { return 1 + WEALTH_STEPS.filter((v) => this.netWorth >= v).length; }
  // 관계 점수: 가족·관계 수치(사람 사건이 붙으면 함께 반영)
  get relationScore() { return Math.round(this.stats.get('family') * 0.6 + this.people.avgClose * 0.4); }
  // 생활 수준 기준이 되는 집안 수입(월급·배우자·성과급 평균)
  get householdIncome() { return this.career.salary + Math.max(0, this.career.bonus) + (this.flags.sideLast || 0) + this.family.spouseIncome(START.spouseSalary, this.econ.inflIndex); }
  // 고정비(교육·주거·빚·부양·차)를 내고 남는 돈: 생활 수준이 이만큼을 따라 오른다
  get surplus() {
    const infl = this.econ.inflIndex; const debts = this.loans.list.reduce((s, d) => s + (d.bal > 0 ? Math.min(d.bal, d.pay) : 0), 0);
    const fixed = this.family.eduCost(infl) + this.family.childcareCost() + this.housing.monthlyRent(infl) + this.housing.loanMonthly(this.econ) + debts + this.burden + this.parents.careCost(infl) + this.carCost + this.biz.loanInfo(this.econ).monthly;
    return this.householdIncome - fixed;
  }
  get living() { return this.family.livingCost(this.econ.inflIndex, this.surplus); }
  // 결혼하면 차를 굴린다(유지비)
  // 나이에 따른 건강 한계(30세 100 → 60세 76)
  get healthCap() { return Math.round(100 - Math.max(0, this.age - 30) * 0.8); }
  // 차·반려동물 유지비(산 것에 따라)
  get carCost() { return this.stuff.upkeep(this.econ.inflIndex); }
  get burden() {
    const b = this.origin.burden; if (!b) return 0;
    if (b.name === '집에 생활비' && this.housing.home.id !== 'parents') return 0;
    if (b.name === '부모님 생활비' && !this.parents.alive) return 0;
    return Math.round(b.amt * this.econ.inflIndex);
  }
  get passiveIncome() {
    const port = this.portfolio.list.reduce((s, h) => s + h.payout() + (h.id === 'deposit' ? h.value * this.econ.rate / 12 : 0), 0);
    const rent = this.rentals.list.reduce((s, r) => s + r.value * r.spec.yieldM, 0);
    const bizAvg = this.biz.shops.reduce((s, b) => s + Math.max(0, b.avg) * 0.6, 0);
    return Math.round(port + rent + bizAvg);
  }
  // 이번 달 예상 수지(사건·투자 변동 제외)
  forecast() {
    const infl = this.econ.inflIndex;
    const inc = this.career.salary + this.career.benefit + this.family.spouseIncome(START.spouseSalary, infl);
    const loan = this.housing.loanMonthly(this.econ) + this.loans.list.reduce((s, d) => s + (d.bal > 0 ? Math.min(d.bal, d.pay) : 0), 0);
    const out = this.living + this.carCost + this.family.eduCost(infl) + this.family.childcareCost() + this.housing.monthlyRent(infl) + loan + this.pension.monthly + this.burden + this.parents.careCost(infl);
    return Math.round(inc - out);
  }
  // 60세 노후 준비 미리보기(장 결산·집 화면)
  retirementPreview() { return Retirement.review(this, true); }
  // 지금 속도로 가면 60세 순자산(최근 5년 평균 변화 기준)
  projectNet() {
    const h = this.netSeries; const n = Math.min(60, h.length - 1); if (n < 6) return null;
    const per = (h[h.length - 1] - h[h.length - 1 - n]) / n;
    return Math.round(this.netWorth + per * this.monthsLeft);
  }

  // ---------- 지난달 행동 그대로 ----------
  #log(entry) { (this.flags.cur ||= []).push(entry); }
  get lastActions() { return this.flags.last || []; }
  // 지난달 행동 기록 종류 → 다시 하기
  #replay = { a(cat, id) { return this.doAction(cat, id); }, s(id) { return this.doSideJob(id); }, b() { return this.manageShops(); } };
  repeatLast() {
    const done = [];
    for (const [k, a, b] of this.lastActions) {
      if (this.time <= 0) break;
      const r = this.#replay[k].call(this, a, b);
      if (!r.ok) return { ok: done.length > 0, msg: `${done.length}개만 했어요 — ${r.msg}`, pose: 'repeat' };
      done.push(r.msg);
    }
    return { ok: done.length > 0, msg: done.length ? `지난달처럼 ${done.length}개 완료` : '할 수 있는 게 없어요', pose: 'repeat' };
  }
  // 다음 목표(집 화면 안내)
  nextMilestone() {
    const n = this.career.next; const perf = Math.round(this.stats.get('perf'));
    if (n && n.yearsLeft > 0) return { text: `${n.title} 승진까지 최소 ${n.yearsLeft}년 · 성과 ${perf}/62`, ratio: perf / 62 };
    if (n && perf < 62) return { text: `${n.title} 승진 심사까지 성과 ${perf}/62`, ratio: perf / 62 };
    if (n) return { text: `연말 승진 심사 대상! (${n.title}, 월급 ${n.salary}만원)`, ratio: 1 };
    if (!this.career.employed) return { text: '구직 중: 직장 메뉴의 ‘이직 면접’으로 다시 일자리를 찾자', ratio: 0 };
    for (const t of [10000, 50000, 100000]) if (this.netWorth < t) return { text: `순자산 ${t / 10000}억까지 ${Math.round((t - this.netWorth)).toLocaleString()}만원`, ratio: Math.max(0, this.netWorth / t) };
    return null;
  }
  get goalInfo() {
    const c = ChapterGoals.current(this); if (!c) return null;
    const info = ChapterGoals.info(c.id); const left = Math.max(0, c.due - this.month);
    return { ...info, ok: ChapterGoals.check(this, c), monthsLeft: left };
  }

  // ---------- 이번 달 행동(시간 1칸) ----------
  #spendTime() { if (this.time <= 0) return false; this.time--; return true; }
  #pay(cost) { if (!cost) return true; if (this.cash < cost) return false; this.cash -= cost; return true; }

  doAction(cat, id) {
    const a = ACTIONS[cat].find((x) => x.id === id);
    if (!a) return { ok: false, msg: '없는 행동' };
    if (!this.family.allows(a.need)) return { ok: false, msg: '지금 가족 상황에서는 할 수 없다.' };
    if (a.need === 'parents' && !this.parents.alive) return { ok: false, msg: '지금은 할 수 없다.' };
    if (this.time <= 0) return { ok: false, msg: '이번 달 시간을 다 썼다. ‘다음 달’을 눌러요.' };
    if (a.cost && this.cash < a.cost) return { ok: false, msg: '돈이 부족하다.' };
    this.#spendTime(); this.#pay(a.cost);
    if (a.effect) this.stats.change(this.#jobEffect(cat, a.effect));
    if (cat === 'family') this.flags.lastFamilyMonth = this.month;
    let msg = `${a.name} 완료`;
    if (a.gain) { const g = this.rng.int(...a.gain); this.cash += g; msg += ` (+${g}만원)`; }
    const sp = a.special && this.#special[a.special];
    if (sp) msg = sp.call(this) || msg;
    this.#log(['a', cat, id]);
    this.bus.emit('changed'); return { ok: true, msg, pose: id };
  }
  // 디자이너는 회사 성과가 덜 오른다(성과 −15%)
  // 디자이너는 회사 성과가 덜 오르고(−15%), 기술은 높을수록 더디게 는다
  #jobEffect(cat, eff) {
    const out = { ...eff }; const m = this.career.job.perfMult;
    if (cat === 'work' && m && out.perf > 0) out.perf = Math.round(out.perf * m);
    if (out.skill > 0) out.skill = Math.round(out.skill * Math.max(0.25, 1 - this.stats.get('skill') / 110) * 10) / 10;
    return out;
  }

  #special = {
    negotiate() { return this.career.negotiate(this.stats, this.rng, this.year).msg; },
    jobchange() { if (this.career.selfEmployed) return '가게를 하는 동안에는 회사에 다닐 수 없다. 가게를 정리하면 다시 일자리를 찾을 수 있다.'; return this.career.jobChange(this.stats, this.rng, this.age, this.month).msg; },
    dualIncome() { const on = this.family.toggleDual(); return on ? `${this.spouse.title}가 일을 시작했다. 수입↑, 가족 시간↓` : `${this.spouse.title}가 일을 쉬기로 했다. 가족 시간↑`; },
    dating() { this.family.date(); return this.family.dates >= 2 ? '마음이 잘 맞는 사람을 만나고 있다.' : '좋은 만남이었다. 몇 번 더 만나 보자.'; },
    frugal() { this.family.startFrugal(); return '고정비를 정리했다. 1년 동안 생활비 8% 절감'; },
    budget() { this.family.startFrugal(); return '함께 예산을 세웠다. 1년 동안 생활비 8% 절감'; },
    checkup() { if (this.stats.get('health') < 50) { this.stats.change({ health: 6 }); return '검진에서 일찍 발견해 치료했다. 건강 회복'; } return '검진 결과 이상 없음. 마음이 놓인다'; },
    meetPeople() { const p = this.people.meet(); return `${josa(p.label, '과', '와')} 시간을 보냈다. 한결 가까워졌다.`; },
    visitParents() { if (this.parents.alive) this.parents.recover(1); return this.parents.alive ? '부모님과 저녁을 먹었다. 표정이 밝아지셨다.' : '부모님 산소에 다녀왔다.'; },
  };

  doSideJob(id) {
    const s = SIDEJOBS.find((x) => x.id === id);
    const lock = this.side.lockReason(s, this); if (lock) return { ok: false, msg: lock };
    if (this.side.worked(id)) return { ok: false, msg: '이번 달은 이미 했다.' };
    if (this.time <= 0) return { ok: false, msg: '이번 달 시간을 다 썼다.' };
    const start = this.side.startCost(s);
    if (start && !this.#pay(start)) return { ok: false, msg: `처음 준비 비용 ${start}만원이 필요` };
    this.#spendTime(); this.side.work(s); this.#log(['s', id]); this.bus.emit('changed');
    return { ok: true, msg: `${s.name} — 이번 달 예상 ${this.side.expect(s, this).toLocaleString()}만원${start ? ` (준비 비용 −${start}만원)` : ''}`, pose: 'side' };
  }

  // 창업 비용(물가 반영)과 필요한 내 돈
  shopQuote(id) { const b = BUSINESSES.find((x) => x.id === id); const cost = Math.round(b.cost * this.econ.inflIndex); return { cost, own: Math.ceil(cost * BIZ_RULES.ownShare) }; }
  // fullTime 가게는 회사를 그만둬야 연다
  openShop(id) {
    const b = BUSINESSES.find((x) => x.id === id); const { cost, own } = this.shopQuote(id);
    const quit = b.fullTime && this.career.employed;
    if (this.cash < own) return { ok: false, msg: `자기 자금 ${own.toLocaleString()}만원 이상 필요(나머지는 창업 대출)` };
    const pay = Math.min(this.cash, cost); const loan = cost - pay;
    if (!this.biz.open(b, loan, this.rng)) return { ok: false, msg: `가게는 ${BIZ_RULES.maxShops}개까지` };
    this.cash -= pay; this.stats.change({ stress: 8 }); if (b.fullTime && !this.career.selfEmployed) this.career.quit(); this.bus.emit('changed');
    return { ok: true, msg: `${quit ? '회사를 그만두고 ' : ''}${b.name} 개업!${loan ? ` 창업 대출 ${loan.toLocaleString()}만원(5년 상환).` : ''} 매달 직접 관리하면 이익이 커진다.` };
  }
  // 장사 미니게임: 상품과 수량을 고르면 시즌(3개월) 뒤 정산. 시작할 때 행동 1번
  startTrade(id, qty) {
    if (this.trade.active) return { ok: false, msg: '이번 시즌 장사가 아직 진행 중이다.' };
    const o = this.trade.offer(this).find((x) => x.id === id); if (!o) return { ok: false, msg: '지금 고를 수 없는 상품' };
    const cost = Math.round(o.buy * qty);
    if (this.cash < cost) return { ok: false, msg: `사입 비용 ${cost.toLocaleString()}만원이 필요` };
    if (!this.#spendTime()) return { ok: false, msg: '이번 달 시간을 다 썼다.' };
    this.cash -= this.trade.start(o, qty, this.month); this.stats.change({ stress: 2 }); this.bus.emit('changed');
    return { ok: true, msg: `${o.name} ${qty}개 사입(−${cost.toLocaleString()}만원). 3개월 뒤 정산!`, pose: 'side' };
  }
  manageShops() {
    if (!this.biz.count) return { ok: false, msg: '운영 중인 가게가 없다.' };
    if (this.biz.managed) return { ok: false, msg: '이번 달은 이미 가게를 챙겼다.' };
    if (!this.#spendTime()) return { ok: false, msg: '이번 달 시간을 다 썼다.' };
    this.biz.manage(); this.#log(['b']); this.bus.emit('changed'); return { ok: true, msg: '이번 달 가게를 직접 챙긴다.', pose: 'biz' };
  }
  // 폐업: 정산서를 돌려준다(실패 화면이 아니라 돈 계산)
  closeShop(i) {
    const name = this.biz.shops[i]?.spec.name; const st = this.biz.close(i); if (!st) return { ok: false, msg: '없는 가게' };
    this.cash += st.total; this.stats.change({ stress: -4 });
    if (this.career.selfEmployed && !this.biz.shops.some((s) => s.spec.fullTime)) this.career.endSelf();
    this.bus.emit('changed');
    return { ok: true, msg: `${name} 폐업 정산: ${st.total >= 0 ? '+' : ''}${st.total.toLocaleString()}만원`, settle: st };
  }
  // 가게 위기 카드(선택지 4개)
  #crisisEvent(i) {
    const s = this.biz.shops[i]; const c = BIZ_CRISES[s.crisis.id]; const infl = this.econ.inflIndex;
    const fix = Math.round(c.fix[0] * infl); const loss = Math.round(s.spec.mu * c.loss * infl);
    const back = s.settlement(infl).total;
    return { id: 'bizCrisis', title: `${s.spec.name}: ${c.title}`, art: c.art, msg: `앞으로 약 ${s.crisis.left}개월 동안 매달 이익이 ${loss.toLocaleString()}만원쯤 줄어요. 운영자금 ${s.fund.toLocaleString()}만원.`, opts: [
      { k: 'fix', label: c.fix[1], note: `−${fix}만원 · 위기 기간 단축`, cash: -fix, minCash: fix, special: 'bizFix', shop: i, msg: '발 빠르게 대응했다. 위기가 빨리 지나갈 것 같다.' },
      { k: 'price', label: '가격 올리기', note: '손해 절반 · 손님 줄어듦', special: 'bizPrice', shop: i, msg: '가격을 올렸다. 손님이 조금 줄었다.' },
      { k: 'close', label: '폐업한다', note: `지금 접으면 ${back.toLocaleString()}만원 회수`, special: 'bizClose', shop: i },
      { k: 'wait', label: '버틴다', note: `예상 손해 ${(loss * s.crisis.left).toLocaleString()}만원`, msg: '이를 악물고 버텨 보기로 했다.' }] };
  }

  buy(pid, amt) {
    if (amt > this.cash) return { ok: false, msg: '현금이 부족하다.' };
    this.cash -= amt; this.portfolio.get(pid).buy(amt); this.bus.emit('changed');
    return { ok: true, msg: `${PRODUCTS.find((p) => p.id === pid).name} ${amt}만원 넣음` };
  }
  sell(pid, amt) {
    const got = this.portfolio.get(pid).sell(amt); this.cash += got; this.bus.emit('changed');
    return { ok: got > 0, msg: got > 0 ? `${Math.round(got)}만원 찾음` : '찾을 돈이 없다.' };
  }
  setPension(v) { this.pension.setMonthly(v); this.bus.emit('changed'); return { ok: true, msg: v ? `매달 ${v}만원 연금 납입` : '연금 납입 중단' }; }

  homeQuote(id) { return this.housing.quote(HOMES.find((h) => h.id === id), this.econ); }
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
    if (!FEATURES.rentals) return { ok: false, msg: '지금은 열려 있지 않은 기능이에요.' };
    const spec = RENTALS.find((r) => r.id === id); const price = Math.round(spec.price * this.econ.reIndex);
    const cash = Math.round(price * 1.025 - price * 0.5);
    if (cash > this.cash) return { ok: false, msg: `현금 ${cash.toLocaleString()}만원 필요` };
    this.rentals.buy(spec, this.econ); this.cash -= cash; this.bus.emit('changed');
    return { ok: true, msg: `${spec.name} 매입. 매달 임대료가 들어온다.` };
  }
  sellRental(i) { const r = this.rentals.sell(i); this.cash += r; this.bus.emit('changed'); return { ok: true, msg: `매도, ${r.toLocaleString()}만원 회수` }; }
  repayBizLoan(amt) { const a = this.biz.repay(Math.min(amt, Math.max(0, this.cash))); this.cash -= a; this.bus.emit('changed'); return { ok: a > 0, msg: a ? `창업 대출 ${Math.round(a).toLocaleString()}만원 미리 갚음` : '갚을 돈이 없어요.' }; }
  repayLoan(amt) { const a = this.housing.loan.repay(Math.min(amt, this.cash)); this.cash -= a; this.bus.emit('changed'); return { ok: a > 0, msg: a ? `대출 ${a.toLocaleString()}만원 상환` : '갚을 대출이 없다.' }; }
  repayPersonal(amt) {
    const a = this.loans.repay(Math.min(amt, Math.max(0, this.cash))); this.cash -= a; this.bus.emit('changed');
    const done = a > 0 && this.loans.balance < 1;
    return { ok: a > 0, msg: a ? `${Math.round(a).toLocaleString()}만원 미리 갚음${done ? '. 빚을 다 갚았다!' : ''}` : '갚을 빚이 없어요.', celebrate: done ? [{ id: 'loanDone', title: '마지막 빚을 다 갚았다!', art: 'ach_loanpaid' }] : null };
  }

  // ---------- 장 결산: 다음 5년 목표 고르기 ----------
  chooseGoal(id) {
    const list = (this.flags.goals ||= []);
    if (list.some((x) => x.done === null)) return;
    list.push(ChapterGoals.make(this, id)); this.bus.emit('changed');
  }

  // ---------- 사건 선택지 ----------
  resolveChoice(choice) {
    const e = this.pending; if (!e) return null; this.pending = null;
    if (e.opts) { let o = e.opts.find((x) => x.k === choice) || e.opts[e.opts.length - 1]; if (!this.canAfford(o)) o = e.opts[e.opts.length - 1]; const r = this.#applyOption(o); this.bus.emit('changed'); return r; }
    const r = (this.#choices[e.choice] || {})[choice]?.call(this) || '';
    this.bus.emit('changed'); return r;
  }
  #choices = {
    proposal: {
      yes() { this.cash -= 1500; this.family.marry(); this.stats.change({ family: 18, stress: -6 }); return `결혼했다! 결혼 비용 1,500만원. 이제 ${this.spouse.title} ${this.spouse.name}와 함께한다(맞벌이).`; },
      no() { this.stats.change({ family: -4 }); return '지금은 아니라고 말했다. 혼자의 삶도 소중하다.'; },
    },
    baby: {
      yes() { const k = this.family.haveBaby(this.rng); this.stats.change({ family: 12, stress: 6 }); return `${k.name}(이)가 태어났다! 생활비·교육비가 늘어난다.`; },
      no() { return '지금은 둘의 삶에 집중하기로 했다.'; },
    },
    scam: {
      yes() { const lost = Math.min(Math.max(0, this.cash), 1500); this.cash -= lost; this.stats.change({ stress: 15, family: -6 }); this.flags.setback = true; return `연락이 끊겼다… ${lost}만원을 잃었다. ‘원금 보장 고수익’은 없다.`; },
      no() { this.stats.change({ stress: -2 }); return '거절했다. 나중에 사기로 밝혀졌다는 뉴스를 봤다.'; },
    },
    jeonse: {
      yes() { this.cash -= 150; const stuck = this.housing.jeonseTrouble(0.3); this.flags.jeonseLaw = this.month + 6; return `법적 절차 시작(비용 150만원). ${stuck}만원은 6개월 뒤 돌려받는다.`; },
      no() { const stuck = this.housing.jeonseTrouble(0.3); this.flags.jeonseLaw = this.month + 18; this.stats.change({ stress: 8 }); return `기다리기로 했다. ${stuck}만원이 1년 반 동안 묶인다.`; },
    },
  };

  // 기회 사건 카드: 무료 단서 1개, 조사하면 깊은 단서 2개
  #oppEvent(o, looked = false) {
    const K = OPP_KINDS[o.kind]; const friend = this.people.get('friend');
    const who = K.friend ? friend.label : '지인';
    const title = K.instant ? `중고거래 매물: ${o.name} ${o.amt.toLocaleString()}만원` : `${who}의 제안: ${o.name} (${o.amt.toLocaleString()}만원)`;
    const msg = `단서: ${o.free}${looked ? ` / ${o.deep.join(' / ')}` : ''}${K.friend ? ` · 친구 믿음 ${Math.round(friend.trust)}, 형편 ${friend.fortuneText}` : ''}`;
    const look = looked ? [] : [{ k: 'look', label: K.lookLabel, note: `−${o.look}만원 · 단서 2개`, minCash: o.look, special: 'oppLook', opp: o, look: o.look }];
    const opts = K.instant
      ? [{ k: 'buy', label: '산다', note: `−${o.amt.toLocaleString()}만원`, minCash: o.amt, special: 'oppUsed', opp: o }, ...look, { k: 'no', label: '안 산다', msg: '다음 기회에.' }]
      : [{ k: 'all', label: '투자한다', note: `−${o.amt.toLocaleString()}만원 · 결과는 몇 년 뒤`, cash: -o.amt, minCash: o.amt, special: 'oppCommit', opp: o, amt: o.amt, msg: '계약서에 서명했다.' },
        { k: 'small', label: '조금만 넣어 본다', note: `−${o.small.toLocaleString()}만원`, cash: -o.small, minCash: o.small, special: 'oppCommit', opp: o, amt: o.small, msg: '작게 시작해 보기로 했다.' },
        ...look, { k: 'no', label: '거절한다', msg: '이번엔 지나가기로 했다.', special: K.friend ? 'pClose' : null, npc: 'friend', d: -3 }];
    return { id: 'opp', art: o.art || K.art, title, msg, opts };
  }
  // 값(물가 반영, 전기차는 가상 보조금을 뺀 값)
  itemPrice(it) { return Math.round((it.price - (it.subsidy || 0)) * this.econ.inflIndex); }
  // 소비: 산 것은 상태·추억·버킷리스트에 반영. 여행은 행동 1번
  buyItem(id) {
    const it = LIFE_ITEMS.find((x) => x.id === id); const price = this.itemPrice(it);
    if (it.need === 'parents' && !this.parents.alive) return { ok: false, msg: '지금은 할 수 없다.' };
    if (it.need === 'ownHome' && !this.housing.owned) return { ok: false, msg: '내 집이 있어야 할 수 있다.' };
    if (it.once && this.stuff.has(it.id)) return { ok: false, msg: '이미 함께하고 있다.' };
    if (this.cash < price) return { ok: false, msg: `${price.toLocaleString()}만원이 필요하다.` };
    if (it.trip && !this.#spendTime()) return { ok: false, msg: '여행은 행동 1번이 필요해요. 이번 달 시간을 다 썼다.' };
    this.cash -= price; const traded = this.stuff.add(it, price); this.cash += traded;
    this.stats.change(it.effect || {});
    if (it.mem) this.flags.mem = (this.flags.mem || 0) + it.mem;
    if (it.abroad) this.flags.abroad = (this.flags.abroad || 0) + it.abroad;
    if (it.hobby) this.flags.hobby = (this.flags.hobby || 0) + it.hobby;
    if (it.flag) this.flags[it.flag] = true;
    if (it.tier) this.flags.carTier = Math.max(this.flags.carTier || 0, it.tier);
    if (it.people) this.people.list.forEach((p) => p.change(it.people / 2, 0));
    this.bus.emit('changed');
    return { ok: true, msg: `${it.name}${it.trip ? ' 다녀왔다!' : ' 샀다!'}${traded ? ` 타던 차는 ${traded.toLocaleString()}만원에 팔았다.` : ''}`, pose: it.trip ? 'travel' : null };
  }
  sellItem(id) { const v = this.stuff.sell(id); this.cash += v; this.bus.emit('changed'); return { ok: v > 0, msg: v ? `${v.toLocaleString()}만원에 팔았다.` : '팔 수 없다.' }; }

  // 선택·사건에 붙는 특별 처리(이름 → 동작)
  #specials = {
    jobloss() { const sev = this.career.loseJob(); this.cash += sev; this.flags.setback = true; return sev ? `퇴직금·위로금 ${sev.toLocaleString()}만원. ‘이직 면접’으로 다시 일을 찾자.` : ''; },
    dualOff() { if (this.family.dualIncome) this.family.toggleDual(); return ''; },
    dualOn() { if (!this.family.dualIncome) this.family.toggleDual(); return ''; },
    sellCar() { const c = this.stuff.car; if (!c) return ''; const v = this.stuff.sell(c.id); this.cash += v; return `차를 ${v.toLocaleString()}만원에 팔았다.`; },
    bizBoost(o) { const s = this.biz.shops[0]; if (s) s.demand = Math.min(100, s.demand + (o.boost || 10)); return ''; },
    hobbyUp() { this.flags.hobby = (this.flags.hobby || 0) + 1; return ''; },
    oppLook(o) { this.cash -= o.look; const e = this.#oppEvent(o.opp, true); this.pending = e; return `조사 결과: ${o.opp.deep.join(' ')}`; },
    oppCommit(o) { this.opps.commit(o.opp, o.amt, this, this.rng); if (OPP_KINDS[o.opp.kind].friend) this.people.get('friend').change(5, 0); return ''; },
    oppUsed(o) { const r = this.opps.buyUsed(o.opp, this, this.rng); this.cash += r.cash; this.stats.change(r.effect); if (!r.lost) this.flags.mem = (this.flags.mem || 0) + (o.opp.state === 'good' ? 1 : 0); if (r.lost) this.flags.setback = true; return `${r.text}${r.extra ? ` (수리비 ${r.extra.toLocaleString()}만원)` : ''} (−${(-r.cash).toLocaleString()}만원)`; },
    pLend(o) { this.people.lend(o.npc, o.amt, this.month, this.rng, o.long); return ''; },
    pClose(o) { this.people.get(o.npc).change(o.d || 0, o.t || 0); return ''; },
    pGuar(o) { this.people.guarantee(o.npc, o.amt, this.month, this.rng); return ''; },
    pWait(o) { this.people.wait(o.npc, this.month, this.rng); return ''; },
    pPress(o) { const got = this.people.press(o.npc); this.cash += got; return `(+${got.toLocaleString()}만원)`; },
    pForgive(o) { this.people.forgive(o.npc); return ''; },
    pFrugal() { this.family.startFrugal(); return ''; },
    pSpouseOff() { if (this.family.dualIncome) this.family.toggleDual(); return '외벌이가 됐다.'; },
    pSpouseJob() { if (this.rng.chance(0.6)) return '다행히 새 일자리를 찾았다.'; if (this.family.dualIncome) this.family.toggleDual(); return '쉽지 않았다. 당분간 외벌이다.'; },
    pJob() { const r = this.career.jobChange(this.stats, { chance: () => true, range: () => 0 }, Math.min(this.age, 49), this.month); return r.ok ? '' : r.msg; },
    bizFix(o) { this.biz.fixCrisis(o.shop); return ''; },
    bizPrice(o) { this.biz.priceUp(o.shop); return ''; },
    bizClose(o) { const r = this.closeShop(o.shop); return r.msg; },
    inherit() { const v = this.parents.inherit(this.rng, this.econ.inflIndex); this.cash += v; return v ? `${v.toLocaleString()}만원을 물려받았다.` : '정리할 재산은 많지 않았다.'; },
    kidOut() { const k = this.family.kidOut(); return k ? `${k.name}(이)가 독립했다. 집이 조금 넓어졌다.` : ''; },
  };

  // ---------- 월말 정산 ----------
  endMonth() {
    if (this.flags.ended) return null;
    const rep = { income: [], expense: [], notes: [], event: null, news: null, netBefore: this.netWorth, month: this.monthOfYear, age: this.age };
    const add = (arr, name, v) => { if (Math.round(v)) arr.push([name, Math.round(v)]); };
    if (this.econ.step(this.rng)) rep.news = this.econ.phase;
    const infl = this.econ.inflIndex; const job = this.career.job;
    // 수입
    add(rep.income, '월급', this.career.salary); add(rep.income, '실업급여(가상)', this.career.benefit);
    const bonus = this.career.rollBonus(this.stats, this.rng);
    if (bonus) (bonus > 0 ? add(rep.income, job.bonus ? '영업 성과급' : '추가 수입', bonus) : add(rep.expense, '이번 달 수입 감소', -bonus));
    add(rep.income, '배우자 수입', this.family.spouseIncome(START.spouseSalary, infl));
    const sj = this.side.settle(this, this.rng); sj.lines.forEach(([n, v]) => add(rep.income, n, v)); add(rep.expense, '부업 사고·손실', sj.cost); rep.notes.push(...sj.notes); this.flags.sideLast = Math.round((this.flags.sideLast || 0) * 0.7 + sj.lines.reduce((t, x) => t + x[1], 0) * 0.3);
    // 본업에 부업까지 여러 개면 과로
    const gigs = sj.lines.filter((x) => !x[0].includes('쉬는 달')).length;
    if (gigs >= 2 && (this.career.employed || this.career.selfEmployed)) { this.stats.change({ health: -1.5 * (gigs - 1), stress: 3 * (gigs - 1) }); if (gigs >= 3) rep.notes.push('본업에 부업 3개… 몸이 비명을 지른다.'); }
    const bz = this.biz.settle(this.econ, this.rng, this.stats); bz.lines.forEach(([n, v]) => (v >= 0 ? add(rep.income, n, v * (job.sideMult || 1)) : add(rep.expense, `${n} 손실`, -v)));
    this.biz.shops.forEach((s) => { if (s.lossRun >= 3 && s.fund <= 0) rep.notes.push(`${s.spec.name}: ${s.lossRun}달째 적자. 운영자금이 바닥났다.`); });
    this.rentals.list.forEach((r) => { add(rep.income, `${r.spec.name} 임대료`, r.income(this.rng)); r.grow(this.econ, this.rng); });
    add(rep.income, '배당', this.portfolio.monthly(this.econ, this.rng));
    for (const r of this.opps.settle(this, this.rng)) {
      // 몇 년 전의 선택이 돌아오는 순간은 따로 카드로 보여 준다
      if (r.from != null) { const yrs = Math.max(1, Math.round((this.month - r.from) / 12)); (rep.recalls ||= []).push({ id: 'recall', title: `${yrs}년 전, ${this.startAge + Math.floor(r.from / 12)}세의 선택이 돌아왔다`, sub: `${r.name}: ${r.text}\n${r.amt.toLocaleString()}만원 → ${r.back.toLocaleString()}만원`, art: r.art || 'start_franchise', bad: !r.good }); }
      add(rep.income, `${r.name} 회수`, r.back); rep.notes.push(`${r.good ? '📈' : '📉'} ${r.name}: ${r.text} ${r.amt.toLocaleString()}만원 → ${r.back.toLocaleString()}만원`); if (r.state === 'scam' || r.back < r.amt * 0.3) this.flags.setback = true; }
    this.stuff.monthTick(); this.flags.shopMonths = Math.max(this.flags.shopMonths || 0, ...this.biz.shops.map((s) => s.months));
    const tr = this.trade.settle(this, this.rng);
    if (tr) { add(rep.income, '장사 판매 대금', tr.revenue - tr.fee + tr.clear); rep.trade = tr; rep.notes.push(`📦 ${tr.name} ${tr.qty}개 중 ${tr.sold}개 판매 · 이익 ${tr.net >= 0 ? '+' : ''}${tr.net.toLocaleString()}만원. ${tr.why}`); }
    // 지출
    add(rep.expense, '생활비', this.living); add(rep.expense, '교육비', this.family.eduCost(infl));
    add(rep.expense, '돌봄비', this.family.childcareCost()); add(rep.expense, '월세', this.housing.monthlyRent(infl));
    add(rep.expense, '차·반려동물 유지비', this.carCost);
    if (this.burden) add(rep.expense, this.origin.burden.name, this.burden);
    add(rep.expense, '부모님 요양비', this.parents.careCost(infl));
    const debtLines = []; const paidOff = this.loans.pay(debtLines); debtLines.forEach(([n, v]) => add(rep.expense, n, v));
    paidOff.forEach((n) => rep.notes.push(`🎉 ${n}을 모두 갚았다!`));
    const hp = this.housing.loan.pay(this.econ); add(rep.expense, '주택대출 이자', hp.interest); add(rep.expense, '주택대출 원금', hp.principal);
    this.rentals.list.forEach((r) => { const p = r.loan.pay(this.econ); add(rep.expense, `${r.spec.name} 대출`, p.interest + p.principal); });
    add(rep.expense, '창업 대출 상환', this.biz.payLoans(this.econ));
    add(rep.expense, '보유세', this.housing.holdTax()); add(rep.expense, '연금 납입', this.pension.contribute());
    const net = rep.income.reduce((s, x) => s + x[1], 0) - rep.expense.reduce((s, x) => s + x[1], 0);
    this.cash += net; rep.net = net;
    if (this.cash < 0) this.#coverShortfall(rep);
    if (this.cash < 0) { const it = -this.cash * 0.012; this.cash -= it; rep.notes.push(`현금이 모자라 카드론 이자 ${Math.round(it)}만원이 붙었다.`); this.stats.change({ stress: 3 }); }
    this.housing.grow(this.econ, this.rng);
    // 몸과 마음의 자연 변화(나이가 들수록 건강이 조금 더 빨리 준다)
    const ageDrain = 0.12 + Math.max(0, this.age - 35) * 0.012;
    this.stats.change({ health: -ageDrain, perf: this.stats.get('perf') > 40 ? -2 : 1, stress: this.career.employed ? 1 : 3, skill: this.stats.get('skill') > 40 ? -0.15 : 0 });
    // 관계는 꾸준히 챙겨야 유지된다. 건강은 나이에 따라 오를 수 있는 한계가 낮아진다
    this.stats.change({ family: this.month - this.flags.lastFamilyMonth > 2 ? -2.5 : -1 });
    this.stats.cap('health', this.healthCap);
    this.stats.change({ stress: this.cash < 0 ? 4 : -1, family: this.housing.home.happy > 0 ? 0.5 : 0 });
    if (this.flags.careHome && this.parents.needsCare) this.stats.change({ stress: 1, health: -0.2 });
    if (this.flags.jeonseLaw && this.month >= this.flags.jeonseLaw) { const r = this.housing.recoverStuck(); this.flags.jeonseLaw = 0; rep.notes.push(`묶였던 전세금 ${r}만원을 돌려받았다.`); }
    this.career.monthTick(this.stats, bz.total); this.family.monthTick();
    // 직업 위험: 작은 회사 폐업, 현장 사고
    let forced = null;
    if (this.career.employed && job.closeRisk && this.rng.chance(job.closeRisk)) forced = 'companyClose';
    else if (this.career.employed && job.accident && this.rng.chance(job.accident * (this.stats.get('health') < 50 ? 2 : 1))) forced = 'fieldAccident';
    // 연말
    if (this.monthOfYear === 12) {
      rep.year = { n: this.year, start: this.month >= 12 ? this.history[this.month - 12] : this.startNet };
      const promo = this.career.annualReview(this.stats, this.rng); if (promo) rep.notes.push(promo);
      this.career.yearEnd();
      const refund = this.pension.yearEnd(); if (refund) { this.cash += refund; rep.notes.push(`연금 세액공제 환급 ${refund}만원(가상)`); }
      this.family.birthday();
      const pn = this.parents.yearEnd(this.age + 1, this.rng); if (pn) { rep.notes.push(pn); this.stats.change({ stress: 10, family: 4 }); }
    }
    // 사건
    this.people.monthTick(this.rng, this.econ);
    const opp = !forced && bz.crisis === null && this.rng.chance(0.03) ? this.opps.spawn(this, this.rng) : null;
    const ev = forced ? this.deck.byId(forced) : bz.crisis !== null ? this.#crisisEvent(bz.crisis) : opp ? this.#oppEvent(opp) : this.people.draw(this, this.rng) || this.deck.draw(this, this.rng);
    if (ev) rep.event = this.#applyEvent(ev);
    // 장 목표 판정
    for (const gl of this.flags.goals || []) if (gl.done === null && this.month + 1 >= gl.due) { gl.done = ChapterGoals.check(this, gl); rep.notes.push(`${gl.done ? '🎯 목표 달성' : '목표 미달'}: ${ChapterGoals.info(gl.id).name}`); }
    // 다음 달
    this.month++; this.time = START.timePerMonth;
    this.flags.broke = this.netWorth < -5000 * infl ? this.flags.broke + 1 : 0;
    const early = this.flags.broke >= 6 || this.stats.get('health') <= 0;
    if (early || this.month >= this.totalMonths) rep.ending = this.finish(early);
    else if (this.isReviewMonth(this.month)) rep.chapter = this.#chapterReview();
    this.history.push(this.netWorth); rep.netAfter = this.netWorth;
    this.flags.last = this.flags.cur?.length ? this.flags.cur : this.flags.last || []; this.flags.cur = [];
    rep.milestones = this.#milestones(rep);
    if (!rep.event && !rep.milestones.length && !rep.chapter && !rep.ending) rep.message = this.msgs.pick(this, this.rng);
    if (rep.year) Object.assign(rep.year, { end: this.netWorth, passive: this.passiveIncome, title: this.career.title });
    this.bus.emit('month', rep); this.bus.emit('changed');
    return rep;
  }

  // 5년마다: 순자산 그래프, 60세 예상, 다음 목표 고르기
  #chapterReview() {
    const next = this.chapter; const done = CHAPTERS[CHAPTERS.indexOf(next) - 1] || next;
    const last = (this.flags.goals || []).slice(-1)[0];
    const from = this.netSeries[last ? last.from : 0];
    const r = Retirement.review(this, true);
    return { done, next, age: this.age, from, to: this.netWorth, proj: this.projectNet(), review: r, lastGoal: last && last.due <= this.month + 1 ? last : null };
  }

  #coverShortfall(rep) {
    for (const id of ['deposit', 'bond', 'dividend', 'index', 'growth']) {
      if (this.cash >= 0) break;
      const h = this.portfolio.get(id); if (!h || h.value <= 0) continue;
      const got = h.sell(Math.min(h.value, -this.cash / 0.997 + 1)); this.cash += got;
      rep.notes.push(`현금 부족으로 ${h.spec.name} ${Math.round(got)}만원 자동 인출`);
    }
  }

  #applyOption(o) {
    if (o.odds) {
      // 확률은 내 상태·경기에 따라 달라진다(by: 수치 1당 가감, econ: 경기 영향)
      let p = o.odds.p; for (const [k, v] of Object.entries(o.odds.by || {})) p += (this.stats.get(k) - 50) * v;
      p += (o.odds.econ || 0) * this.econ.phase.idx; p = Math.min(0.95, Math.max(0.05, p));
      return this.#applyOption(this.rng.chance(p) ? o.odds.win : o.odds.lose);
    }
    let m = Array.isArray(o.cash) ? this.rng.int(...o.cash) : o.cash || 0;
    if (o.salaryMonth) m += o.salaryMonth * Math.max(this.career.salary, this.career.baseSalary);
    this.cash += m;
    if (o.effect) this.stats.change(o.effect);
    if (o.flag) this.flags[o.flag] = true;
    if (o.flag === 'careHome' || o.flag === 'carePaid') this.parents.setCare(o.flag === 'carePaid');
    if (o.salary) this.career.raise(o.salary);
    if (o.date) this.family.date();
    if (o.mem) this.flags.mem = (this.flags.mem || 0) + o.mem;
    if (o.abroad) this.flags.abroad = (this.flags.abroad || 0) + o.abroad;
    if (o.people) this.people.get(o.npc || 'friend').change(o.people, 0);
    const extra = o.special ? this.#specials[o.special]?.call(this, o) : '';
    if (o.next) {
      const ids = o.next.ids; let r = this.rng.next() * ids.reduce((t, x) => t + x[1], 0); let pick = ids[0][0];
      for (const [id, w] of ids) { r -= w; if (r <= 0) { pick = id; break; } }
      (this.flags.queue ||= []).push({ id: pick, at: this.month + this.rng.int(...o.next.after) });
    }
    return [o.msg, m ? `(${m > 0 ? '+' : ''}${Math.round(m).toLocaleString()}만원)` : '', extra].filter(Boolean).join(' ');
  }
  canAfford(o) { return !o.minCash || this.cash >= o.minCash; }

  #applyEvent(e) {
    const out = { ...e, msg: e.msg || '' };
    if (e.money) {
      let m = Math.round(this.rng.int(...e.money) * (e.money[0] < 0 ? this.econ.inflIndex : 1));
      if (e.halfIf && this.flags[e.halfIf] && m < 0) { m = Math.round(m / 2); out.note = '보험으로 절반만 냈다'; }
      this.cash += m; out.msg = (m >= 0 ? `+${m.toLocaleString()}만원` : `${m.toLocaleString()}만원`) + (out.note ? ` · ${out.note}` : '');
      if (m < -300 && e.id === 'illness') this.flags.bigIllness = true;
    }
    if (e.flag) this.flags[e.flag] = true;
    if (e.effect) this.stats.change(e.effect);
    if (e.id === 'kidWedding') this.flags.kidWed = true;
    if (e.id === 'parentHospital') this.parents.recover(-6);
    if (e.special) out.msg = [out.msg, this.#specials[e.special]?.call(this)].filter(Boolean).join(' · ');
    if (e.opts || e.choice) this.pending = e;
    return out;
  }

  #milestones(rep) {
    const ms = (this.flags.ms ||= {}); const out = [...(rep.recalls || [])];
    const hit = (id, title, art) => { if (!ms[id]) { ms[id] = this.month; out.push({ id, title, art }); } };
    if (rep.notes.some((n) => n.includes('승진'))) out.push({ id: 'promo', title: `${this.career.title} 승진!`, art: 'job_promotion' });
    if (rep.notes.some((n) => n.includes('모두 갚았다')) && this.loans.balance < 1) hit('loanDone', '빚을 다 갚았다!', 'ach_loanpaid');
    if (this.netWorth >= 10000) hit('net1', '순자산 1억 돌파!', 'ach_profit');
    if (this.netWorth >= 50000) hit('net5', '순자산 5억 돌파!', 'fin_cashstack');
    if (this.netWorth >= 100000) hit('net10', '순자산 10억 돌파!', 'ach_expand');
    if (this.passiveIncome >= 100) hit('passive', '일하지 않아도 월 100만원이 들어온다!', 'fin_dividend');
    if (rep.notes.some((n) => n.startsWith('🎯'))) out.push({ id: 'goal', title: '중간 목표 달성!', art: 'ach_trip' });
    return out;
  }

  summary(early) {
    const r = Retirement.review(this);
    return {
      r, raw: early ? Math.min(r.raw, 30) : r.raw, net: this.netWorth, bankrupt: this.flags.broke >= 6, healthEnd: this.stats.get('health') <= 0,
      health: this.stats.get('health'), healthRatio: this.stats.get('health') / this.healthCap, family: this.stats.get('family'), skill: this.stats.get('skill'), employed: this.career.employed,
      hadSetback: this.flags.setback || this.biz.failedEver, newChallenge: !!this.flags.newChallenge,
      bossShop: this.biz.shops.some((s) => s.months >= 60) && r.shop >= r.need * 0.4, age: this.age,
    };
  }
  finish(early = false) {
    const s = this.summary(early); const end = EndingJudge.judge(s);
    this.flags.ended = { end, s, score: Math.round(s.raw * this.origin.diff) };
    return this.flags.ended;
  }

  // ---------- 저장 ----------
  toJSON() {
    return {
      v: 6, sa: this.startAge, mg: this.msgs, g: this.hero, seed: this.rng.seed, m: this.month, c: this.cash, t: this.time, st: this.stats, ca: this.career, fa: this.family, pa: this.parents, pd: this.loans, pp: this.people, tr: this.trade, op: this.opps, su: this.stuff,
      ho: this.housing, re: this.rentals, po: this.portfolio, sj: this.side, bz: this.biz, pe: this.pension, ec: this.econ, dk: this.deck, f: this.flags, h: this.history, sn: this.startNet, pend: this.pending || null,
    };
  }
  static load(bus, o) {
    if (o.v !== 6) return null;
    const g = new Game(bus, o.g, o.seed);
    g.startAge = o.sa ?? START.age; g.msgs.load(o.mg); g.month = o.m; g.cash = o.c; g.time = o.t; g.stats.load(o.st); g.career.load(o.ca); g.family.load(o.fa); g.parents.load(o.pa); g.loans.load(o.pd); g.people.load(o.pp); g.trade.load(o.tr); g.opps.load(o.op); g.stuff.load(o.su); g.housing.load(o.ho);
    g.rentals.load(o.re); g.portfolio.load(o.po); g.side.load(o.sj); g.biz.load(o.bz); g.pension.load(o.pe); g.econ.load(o.ec); g.deck.load(o.dk);
    g.flags = o.f; g.pending = o.pend || null; g.history = o.h || []; g.startNet = o.sn ?? g.netWorth; g.flags.queue ||= []; g.flags.ms ||= {}; g.flags.goals ||= [];
    return g;
  }
}
