// 화면들: 공통 틀(Screen) + 타이틀·선택·인트로·집·월말 보고·엔딩
import { el, img, artUrl, countTo } from './kit.js?v=10';
import { won } from '../core/core.js?v=10';
import { EventCard } from './flow.js?v=10';
import { NAMES, HEROES, ORIGINS, JOBS, HOMES, CHAPTER_GOALS, CAREER, heroOf } from '../data.js?v=10';
// 시작 월급(직급 배수 반영)과 첫 중간 결산 나이(시작하고 3년 뒤 이후의 5의 배수)
const originPay = (o) => Math.round(o.salary * CAREER[o.level || 0].mult);
const firstReviewAge = (age) => { let a = Math.ceil((age + 3) / 5) * 5; return Math.min(a, 60); };
import { HeroAnimator, StillHero } from './animator.js?v=10';
import { ActionSheet, SideSheet, TradeSheet, LifeSheet, BizSheet, InvestSheet, EstateSheet, AssetSheet, FamilySheet, statName, STAT_ICONS } from './panels.js?v=10';
import { lineChart } from './charts.js?v=10';

class Screen {
  constructor(ui) { this.ui = ui; this.node = el('div', { cls: 'screen' }); }
  show() { this.ui.stage.replaceChildren(this.node); this.render(); requestAnimationFrame(() => this.node.classList.add('on')); }
  render() { /* 하위 클래스 */ }
}

export class TitleScreen extends Screen {
  render() {
    const hasSave = !!this.ui.hasSave;
    this.node.className = 'screen title on';
    // 겹 그림(뒤 배경·구름·앞 인물)이 있으면 서로 다른 속도로 움직여 깊이감을 준다
    const layered = artUrl('title_back') && artUrl('title_front');
    const scene = layered
      ? el('div', { cls: 'tl-scene' }, el('img', { src: artUrl('title_back'), cls: 'full tl-back' }),
        el('div', { cls: 'tl-clouds' }, ...[0, 1, 2, 3].map((i) => el('i', { style: `top:${6 + i * 7}%;animation-delay:-${i * 11}s;--w:${90 + i * 30}px` }))),
        el('img', { src: artUrl('title_front'), cls: 'full tl-front' }))
      : el('img', { src: artUrl('bg_title'), cls: 'full' });
    this.node.replaceChildren(scene,
      el('div', { cls: 'title-box' }, el('small', { cls: 'kicker' }, '26세부터 40세까지, 저마다 다른 나이에서 60세까지'), el('h1', {}, '60세의 나'), el('p', {}, '내 선택이 쌓여 어떤 60세가 될까?'),
        hasSave ? el('button', { cls: 'btn primary big', on: { click: () => this.ui.continueGame() } }, '이어하기') : null,
        el('button', { cls: 'btn big' + (hasSave ? '' : ' primary'), on: { click: () => (hasSave ? this.ui.confirm('새로 시작하면 지금까지 하던 인생이 지워져요.<br>정말 새로 시작할까요?', '새로 시작', () => this.ui.go('select')) : this.ui.go('select')) } }, hasSave ? '새 인생 시작' : '인생 시작하기'),
        el('p', { cls: 'dex' }, `엔딩 도감 ${this.ui.endingsSeen} / ${this.ui.endingsTotal}`)));
  }
}

// 출발 인생 고르기: 얼굴마다 인생이 하나로 정해져 있다 → 확인 + 첫 5년 목표
export class SelectScreen extends Screen {
  #hero = null; #goal = null;
  show() { this.#hero = null; this.#goal = null; super.show(); }
  render() {
    this.node.className = 'screen select on';
    const step = this.#hero ? 2 : 1;
    const dots = el('div', { cls: 'steps' }, ...[1, 2].map((i) => el('i', { cls: i <= step ? 'on' : '' })));
    const debtText = (o) => o.debts.length ? o.debts.map((d) => `${d.name} ${won(d.bal)}`).join(' · ') : '빚 없음';
    if (step === 1) {
      const card = (h) => { const o = ORIGINS[h.id]; return el('button', { cls: 'origin', on: { click: () => { this.ui.sound.tap(); this.#hero = h.id; this.render(); } } },
        img(h.icon, 'origin-face'), el('div', { cls: 'origin-info' }, el('div', { cls: 'origin-top' }, el('b', {}, o.title), el('span', { cls: 'diff d' + o.diffName }, o.diffName)),
          el('small', {}, `${o.age}세 · ${NAMES[h.id]} · ${JOBS[o.job].name}${o.family ? ` · 기혼·아이 ${o.family.kids.length}` : ''}`), el('small', { cls: 'origin-nums' }, `월급 ${originPay(o)}만 · 현금 ${won(o.cash)} · ${debtText(o)}`))); };
      this.node.replaceChildren(dots, el('h2', {}, '누구의 인생으로 시작할까요?'), el('p', { cls: 'note' }, '나이도 출발선도 다 달라요. 일찍 시작하면 시간이 많고, 늦게 시작하면 가진 게 많지만 남은 시간이 짧아요.'),
        el('div', { cls: 'origins' }, ...[...HEROES].sort((a, b) => ORIGINS[a.id].age - ORIGINS[b.id].age).map(card)));
    } else {
      const h = heroOf(this.#hero); const o = ORIGINS[h.id]; const j = JOBS[o.job]; const home = HOMES.find((x) => x.id === o.home);
      const row = (k, v) => el('div', { cls: 'row between' }, el('span', {}, k), el('b', {}, v));
      this.node.replaceChildren(dots, el('h2', {}, `${o.title}, ${NAMES[h.id]} (${o.age}세)`),
        el('div', { cls: 'profile' }, img(h.full, 'profile-art'), el('div', { cls: 'profile-info' },
          el('p', { cls: 'origin-story' }, o.story),
          row('가정환경', o.bgName), row('직장', `${j.name} · ${CAREER[o.level || 0].name}`), row('가족', o.family ? `${o.family.dual ? '맞벌이' : '외벌이'} · 아이 ${o.family.kids.map((k) => k.age + '세').join('·')}` : '미혼'), row('월급(세후)', `${originPay(o)}만원${j.bonus ? ' + 성과급' : ''}`), row('통장', won(o.cash)), row('빚', debtText(o)),
          row('집', home.name), row('가족에게 보내는 돈', o.burden ? `${o.burden.name} 월 ${o.burden.amt}만` : '없음'), row('난이도', `${o.diffName} (점수 ×${o.diff})`))),
        el('div', { cls: 'jobbox' }, el('small', { cls: 'pos' }, '장점 · ' + j.plus), el('small', { cls: 'neg' }, '위험 · ' + j.minus)),
        el('h3', { cls: 'goal-h' }, `🎯 첫 목표(${firstReviewAge(o.age)}세까지)`),
        el('div', { cls: 'goal-grid' }, ...CHAPTER_GOALS.filter((x) => x.id !== 'home').map((x) => el('button', { cls: 'goal-card' + (this.#goal === x.id ? ' on' : ''), on: { click: () => { this.ui.sound.tap(); this.#goal = x.id; this.render(); } } }, img(x.icon, 'goal-icon'), el('b', {}, x.name), el('small', {}, x.desc)))),
        el('p', { cls: 'note' }, '30·35·40…55세에 중간 결산을 하고 다음 목표를 골라요. 60세 결산 점수에 함께 들어가요.'),
        el('button', { cls: 'btn primary big', disabled: this.#goal ? null : 'true', on: { click: () => this.ui.newGame(h.id, this.#goal) } }, this.#goal ? '이 인생으로 시작' : '목표를 골라 주세요'),
        el('button', { cls: 'btn ghost', on: { click: () => { this.#hero = null; this.#goal = null; this.render(); } } }, '← 다른 인생 보기'));
    }
  }
}

export class IntroScreen extends Screen {
  #i = 0;
  show() { this.#i = 0; super.show(); }
  static text(i, age) { return [`${age}세. 오늘도 출근하는 아침.`, '월급날. 생각보다 빨리 사라지는 돈.', `이대로 ${60 - age}년이 지나면… 60세의 나는 어떨까?`, '꿈꾸던 노후를 향해, 오늘부터 한 달씩.'][i]; }
  static COUNT = 4;
  static ART = { m: ['load_morning', 'load_payday', 'load_evening', 'load_night'], f: ['f_commute', 'f_phone', 'f_work', 'f_think'] };
  static TINT = ['#dfe8ef', '#efe6d6', '#f0d6c8', '#3e4560'];
  render() {
    const game = this.ui.game; const g = game.gender; const own = game.hero !== g;
    const art = own ? heroOf(game.hero).full : IntroScreen.ART[g][this.#i]; const text = IntroScreen.text(this.#i, game.startAge);
    this.node.className = 'screen intro on';
    this.node.style.background = IntroScreen.TINT[this.#i];
    const pic = g === 'm' && !own ? el('img', { src: artUrl(art), cls: 'full fade' }) : el('img', { src: artUrl(art), cls: 'intro-fig fade' });
    this.node.replaceChildren(pic, el('div', { cls: 'caption' }, text, el('small', {}, '화면을 누르세요')));
    this.node.onclick = () => { this.#i++; if (this.#i >= IntroScreen.COUNT) this.ui.go('home'); else this.render(); };
  }
}


export class HomeScreen extends Screen {
  #last = null;
  constructor(ui) {
    super(ui);
    this.sheets = {
      work: () => new ActionSheet(ui, 'work', '직장'), family: () => new ActionSheet(ui, 'family', statName(ui.game, 'family')),
      health: () => new ActionSheet(ui, 'health', '건강'), money: () => new ActionSheet(ui, 'money', '가계'),
      side: () => new SideSheet(ui, '부업', 'side'), trade: () => new TradeSheet(ui, '장사 미니게임', 'trade'), life: () => new LifeSheet(ui, '소비·버킷리스트', 'life'), biz: () => new BizSheet(ui, '창업', 'biz'), invest: () => new InvestSheet(ui, '투자·연금', 'invest'),
      estate: () => new EstateSheet(ui, '집·부동산', 'estate'), assets: () => new AssetSheet(ui, '내 자산', 'assets'), members: () => new FamilySheet(ui, '우리 가족', 'members'),
    };
  }
  familyStrip(g) {
    const f = g.family; const faces = [];
    if (g.spouse) faces.push(img(`${g.spouse.art}_neutral`, 'mini'));
    f.kids.forEach((k) => faces.push(img(f.kidArt(k), 'mini')));
    faces.push(img(g.parents.art, 'mini'));
    const label = f.married ? `${g.spouse.title}${f.dualIncome ? '(맞벌이)' : ''}${f.kids.length ? ` · 아이\u00a0${f.kids.length}` : ' · 아이\u00a0없음'}` : '미혼 · 1인 가구';
    return el('button', { cls: 'fam-strip', on: { click: () => this.sheets.members().open() } }, ...faces, el('span', {}, label), el('small', {}, '가족 보기 ›'));
  }
  #anim = null;
  // 주인공 움직임(대기 동작은 계속 이어지고, 행동을 하면 반응 동작)
  heroNode(g) {
    // 45세부터는 나이 든 모습(그림 한 장 + 숨쉬기·흔들기)
    const old = g.age >= 45 && StillHero.has(g.hero, g.age);
    if (old && (!(this.#anim instanceof StillHero) || this.#anim.art !== StillHero.ART(g.hero, g.age))) this.#anim = new StillHero(g.hero, g.age);
    if (!old && (!this.#anim || this.#anim instanceof StillHero || this.#anim.hero !== g.hero)) this.#anim = new HeroAnimator(g.hero, g.wealthStage);
    this.#anim.setStage(g.wealthStage);
    const pose = this.ui.takePose(); if (pose) setTimeout(() => this.#anim.react(pose), 150);
    return this.#anim.node;
  }
  // 인생 목표 진행률 + 바로 다음 목표(승진·1억 …)
  goalRow(g) {
    const info = g.goalInfo; const ms = g.nextMilestone();
    return el('div', { cls: 'goalrow' },
      info ? el('div', { cls: 'gr-top' }, el('span', {}, '🎯 ', el('b', {}, info.name)), el('em', { cls: info.ok ? 'pos' : '' }, info.ok ? '지금 달성 중 ✓' : '진행 중'), el('small', {}, `판정까지 ${info.monthsLeft}개월`)) : null,
      ms ? el('small', { cls: 'gr-next' }, '다음: ' + ms.text) : null);
  }
  portrait(g) {
    const p = g.hero; const a = g.age;
    return a >= 50 ? `${p}_age50` : a >= 45 ? `${p}_age45` : `${p}_${g.stats.get('stress') > 70 ? 'tired' : g.cash < 0 ? 'worried' : 'neutral'}`;
  }
  render() {
    const g = this.ui.game; if (!g) return;
    this.node.className = 'screen home on';
    const prev = this.#last; const now = { cash: g.cash, net: g.netWorth, time: g.time };
    Object.keys(STAT_ICONS).forEach((k) => { now[k] = Math.round(g.stats.get(k)); });
    this.#last = now;
    const bar = (k, name, invert) => {
      const v = now[k]; const old = prev ? prev[k] : v; const d = v - old;
      const fill = el('i', { style: `width:${old}%`, cls: (invert ? v > 70 : v < 30) ? 'warn' : '' });
      if (old !== v) requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = v + '%'; }));
      const fl = d ? el('i', { cls: 'float ' + ((invert ? -d : d) > 0 ? 'up' : 'down') }, `${d > 0 ? '+' : '−'}${Math.abs(d)}`) : null;
      return el('div', { cls: 'stat' + (d ? ' changed' : '') }, img(STAT_ICONS[k], 'sicon'), el('span', { cls: 'sname' }, name), el('div', { cls: 'bar' }, fill), el('em', {}, v), fl);
    };
    const fc = g.forecast();
    const cashNode = el('b', {}, won(g.cash)); const netNode = el('b', { cls: 'net-num' }, won(g.netWorth));
    const char = this.heroNode(g);
    const tab = (key, icon, name) => el('button', { cls: 'tab tab-' + key, on: { click: () => this.sheets[key]().open() } }, img(icon, 'ticon'), el('span', {}, name));
    const ftab = (key, icon, name) => el('button', { cls: 'ftab tab-' + key, on: { click: () => this.sheets[key]().open() } }, img(icon, 'fticon'), el('span', {}, name));
    const dots = [0, 1, 2].map((i) => el('i', { cls: i < g.time ? 'on' : prev && i < prev.time ? 'spent' : '' }));
    const nextM = g.monthOfYear === 12 ? 1 : g.monthOfYear + 1;
    this.node.replaceChildren(
      el('img', { src: artUrl(g.housing.home.bg), cls: 'full bg kb', style: `animation-delay:-${(performance.now() / 1000) % 80}s` }),
      Ambience.node(g.monthOfYear),
      el('div', { cls: 'hud' },
        el('div', { cls: 'who' }, img(this.portrait(g), 'face'),
          el('div', { cls: 'who-text' }, el('b', {}, `${g.name} · ${g.age}세`), el('small', {}, `${g.chapter.n}장 ${g.chapter.name} · ${g.monthOfYear}월 · ${g.career.title} · ${g.econ.phase.label}`)),
          el('button', { cls: 'icon-btn', title: '소리', on: { click: () => this.ui.soundMenu(() => this.render()) } }, this.ui.sound.muted ? '🔇' : '🔊'),
          el('button', { cls: 'icon-btn', title: '도움말', on: { click: () => this.ui.help() } }, img('menu_help', 'ib'))),
        el('div', { cls: 'life' }, el('span', {}, `${g.startAge}세`), el('div', { cls: 'lifebar' }, ...[30, 35, 40, 45, 50, 55].filter((a) => a > g.startAge).map((a) => el('b', { cls: 'tick', style: `left:${(a - g.startAge) / (60 - g.startAge) * 100}%` })), el('i', { style: `width:${(g.month / g.totalMonths) * 100}%` })), el('span', {}, '60세'), el('small', {}, `남은 ${g.monthsLeft}개월`)),
        el('button', { cls: 'money', on: { click: () => this.ui.tip('<b>순자산</b>: 현금·투자·집·가게·연금을 모두 더하고 빚을 뺀 값(학자금·가족 빚 포함)<br><b>현금</b>: 통장에 바로 쓸 수 있는 돈<br><b>이번 달 예상</b>: 월급 등 들어올 돈 − 생활비·교육비·주거비·대출(사건·투자 변동 제외)<br>단위는 모두 <b>만원</b>이에요.') } },
          el('div', { cls: 'net' }, el('small', {}, '내 순자산 ⓘ'), netNode),
          el('div', { cls: 'sub' }, el('div', {}, el('small', {}, '현금'), cashNode), el('div', {}, el('small', {}, '이번 달 예상'), el('b', { cls: fc >= 0 ? 'pos' : 'neg' }, won(fc, { sign: true }))))),
        el('div', { cls: 'stats' }, bar('health', '건강'), bar('stress', '스트레스', true), bar('family', statName(g, 'family')), bar('skill', '기술')),
        this.goalRow(g),
        this.familyStrip(g)),
      el('div', { cls: 'hero-wrap' }, char),
      el('div', { cls: 'dock' },
        el('div', { cls: 'dock-head time' }, el('span', {}, '이번 달 행동'), el('span', { cls: 'tdots' }, ...dots), el('b', {}, `${g.time}/3`), g.time === 3 && g.lastActions.length && !this.ui.tutorial?.active ? el('span', { cls: 'rep-wrap' }, el('button', { cls: 'repeat', on: { click: () => { const r = g.repeatLast(); this.ui.acted(r); this.render(); } } }, '↻ 지난달처럼'), el('button', { cls: 'repeat ff', title: '지난달 행동으로 3개월 넘기기(사건이 생기면 멈춤)', on: { click: () => this.ui.fastForward(3) } }, '⏩ 3개월')) : el('small', {}, g.time ? '아래 메뉴에서 1번씩 써요' : '다 썼어요 · 다음 달로!')),
        el('div', { cls: 'tabs' }, tab('work', 'menu_work', '직장'), tab('side', 'menu_sidejob', '부업'), tab('biz', 'menu_startup', '창업'),
          tab('family', 'menu_family', statName(g, 'family')), tab('health', 'menu_health', '건강'), tab('money', 'menu_assets', '가계')),
        el('div', { cls: 'free-row' }, el('small', {}, '행동\n안 씀'), ftab('invest', 'menu_invest', '투자·연금'), ftab('estate', 'menu_realestate', '부동산'), ftab('assets', 'fin_networth', '내 자산'), ftab('life', 'menu_achieve', '소비·꿈')),
        el('button', { cls: 'btn next' + (g.time ? '' : ' ready'), on: { click: () => this.ui.nextMonth() } }, el('span', {}, `다음 달로 ▶ ${nextM}월`), el('small', {}, `이번 달 예상 ${won(fc, { sign: true })}`))));
    if (prev && prev.cash !== now.cash) countTo(cashNode, prev.cash, now.cash, won);
    if (prev && prev.net !== now.net) countTo(netNode, prev.net, now.net, won);
  }
}

// 집 화면 분위기: 달(계절)에 따라 빛 색과 떠다니는 것(꽃잎·빗방울·낙엽·눈)이 바뀐다. 그림 한 장을 살아 있게 보이게 하는 장치
export class Ambience {
  static SEASON = { 1: 'winter', 2: 'winter', 3: 'spring', 4: 'spring', 5: 'spring', 6: 'summer', 7: 'rain', 8: 'summer', 9: 'autumn', 10: 'autumn', 11: 'autumn', 12: 'winter' };
  static COUNT = { winter: 18, spring: 12, summer: 0, rain: 26, autumn: 10 };
  static node(month) {
    const s = Ambience.SEASON[month]; const n = Ambience.COUNT[s];
    // 위치·속도는 정해진 수열로(다시 그려도 튀지 않게), 시작 시점은 지금 시각으로 이어 붙인다
    const t = performance.now() / 1000;
    const bits = Array.from({ length: n }, (_, i) => {
      const x = (i * 53 + 11) % 100, d = 7 + ((i * 7) % 9), size = 0.7 + ((i * 13) % 7) / 10;
      return el('i', { style: `left:${x}%;--sz:${size};animation-duration:${s === 'rain' ? 0.9 + (i % 5) * 0.12 : d}s;animation-delay:-${(t + i * 1.7) % d}s` });
    });
    return el('div', { cls: 'amb amb-' + s, 'aria-hidden': 'true' }, el('b', { cls: 'amb-light' }), ...bits);
  }
}

export class ReportPopup {
  constructor(ui, rep) { this.ui = ui; this.rep = rep; }
  open() {
    const g = this.ui.game; const r = this.rep;
    const sum = (arr) => arr.reduce((t, x) => t + x[1], 0);
    const line = ([n, v], neg) => el('div', { cls: 'row between' }, el('span', {}, n), el('b', { cls: neg ? 'neg' : 'pos' }, (neg ? '−' : '+') + v.toLocaleString() + '만'));
    const change = (r.netAfter ?? g.netWorth) - (r.netBefore ?? g.netWorth);
    const title = r.net >= 0 ? (r.net >= 300 ? '넉넉한 한 달이었어요' : '흑자로 마무리했어요') : '이번 달은 적자예요';
    const y = r.year;
    const body = el('div', { cls: 'report' },
      el('div', { cls: 'rep-head' }, el('small', {}, `${r.age ?? g.age}세 · ${r.month ?? ''}월 결산`), el('h3', {}, title)),
      el('div', { cls: 'rep-big ' + (r.net >= 0 ? 'pos' : 'neg') }, el('small', {}, '이번 달 남은 돈'), el('b', {}, won(r.net, { sign: true }))),
      r.netBefore != null ? el('div', { cls: 'rep-net' }, el('small', {}, '내 순자산'), el('span', {}, won(r.netBefore)), el('i', {}, '→'), el('b', {}, won(r.netAfter)), el('em', { cls: change >= 0 ? 'pos' : 'neg' }, won(change, { sign: true }))) : null,
      el('div', { cls: 'rep-io' }, el('div', {}, el('small', {}, '들어온 돈'), el('b', { cls: 'pos' }, '+' + won(sum(r.income)))), el('div', {}, el('small', {}, '나간 돈'), el('b', { cls: 'neg' }, '−' + won(sum(r.expense))))),
      (() => { const loans = r.expense.filter(([n]) => n.includes('대출') || n.includes('상환')); return loans.length ? el('div', { cls: 'rep-loans' }, ...loans.map(([n, v]) => el('div', { cls: 'row between' }, el('span', {}, '🏦 ' + n), el('b', { cls: 'neg' }, '−' + won(v))))) : null; })(),
      el('details', { cls: 'rep-detail', open: g.month === 1 ? 'true' : null }, el('summary', {}, '상세 내역 보기'), ...r.income.map((x) => line(x, false)), ...r.expense.map((x) => line(x, true))),
      y ? el('div', { cls: 'yearcard' }, el('b', {}, `🎉 ${y.n}년차 결산`),
        el('div', { cls: 'row between' }, el('span', {}, '순자산'), el('span', {}, `${won(y.start)} → `, el('b', {}, won(y.end)))),
        el('div', { cls: 'row between' }, el('span', {}, '1년 동안'), el('b', { cls: y.end >= y.start ? 'pos' : 'neg' }, won(y.end - y.start, { sign: true }))),
        el('div', { cls: 'row between' }, el('span', {}, '일하지 않아도 들어오는 돈'), el('b', {}, `월 ${won(y.passive)}`)),
        el('div', { cls: 'row between' }, el('span', {}, '직급'), el('b', {}, y.title))) : null,
      r.news ? el('div', { cls: 'news' }, img(r.news.news, 'news-art'), el('div', {}, el('b', {}, `📰 경제 뉴스: ${r.news.label}`), el('small', {}, r.news.hint))) : null,
      ...r.notes.map((n) => el('p', { cls: 'note hl' }, n)),
      g.month === 1 ? el('p', { cls: 'note' }, '💾 매달 자동 저장돼요. 다음에 ‘이어하기’로 계속할 수 있어요.') : null);
    const wrap = el('div', { cls: 'modal on' }, el('div', { cls: 'modal-box' }, body, el('div', { cls: 'modal-foot' })));
    const foot = wrap.querySelector('.modal-foot');
    const close = () => { wrap.remove(); this.ui.afterReport(r); };
    const okText = r.ending ? '결과 보기' : `${g.monthOfYear}월 시작하기`;
    foot.append(el('button', { cls: 'btn primary big', on: { click: close } }, okText));
    this.ui.root.append(wrap);
  }
}

// 60세 결산: "꿈꾸던 노후가 되었나요?"
export class EndingScreen extends Screen {
  render() {
    const g = this.ui.game; const { end, s, score } = g.flags.ended; const r = s.r;
    this.node.className = 'screen ending on';
    const bar = (name, v, max) => el('div', { cls: 'sbar' }, el('span', {}, name), el('div', { cls: 'gb' }, el('i', { style: `width:${Math.round(v / max * 100)}%` })), el('b', {}, `${v}/${max}`));
    const row = (k, v, cls = '') => el('div', { cls: 'row between' }, el('span', {}, k), el('b', { cls }, v));
    const real = Math.round(s.net / g.econ.inflIndex);
    const pct = Math.round(Math.min(1.5, r.effective) * 100);
    this.node.replaceChildren(
      el('small', { cls: 'kicker end-kicker' }, end.early ? `${s.age}세, 인생이 멈췄다` : `${g.name}, 60세`),
      el('h2', { cls: 'end-q' }, '꿈꾸던 노후가 되었나요?'),
      img(EventCard.artFor(g, end.art), 'end-art'),
      el('div', { cls: 'end-box' }, el('span', { cls: 'grade g' + end.grade }, end.grade), el('h2', {}, end.title), el('p', {}, end.text),
        el('div', { cls: 'score-big' }, el('small', {}, `노후 준비 점수 (${g.origin.diffName} ×${g.origin.diff})`), el('b', {}, score)),
        bar('노후 생활비', r.scores.cover, 30), bar('빚·비상금', r.scores.safety, 15), bar('건강', r.scores.health, 20), bar('사람 관계', r.scores.people, 20), bar('꿈·목표', r.scores.life, 15),
        el('h4', {}, `나의 버킷리스트 ${r.bucket.done.length} / ${r.bucket.all.length}`),
        el('div', { cls: 'bucket' }, ...r.bucket.all.map((b) => el('span', { cls: 'bk' + (r.bucket.done.includes(b.id) ? ' on' : '') }, (r.bucket.done.includes(b.id) ? '✓ ' : '') + b.name))),
        el('div', { cls: 'facts life-rec' }, el('div', {}, el('small', {}, '여행'), el('b', {}, `${g.flags.abroad || 0}번 해외`)), el('div', {}, el('small', {}, '소중한 추억'), el('b', {}, `${g.flags.mem || 0}개`)), el('div', {}, el('small', {}, '오랜 친구와'), el('b', {}, `친밀 ${Math.round(g.people.get('friend').close)}`))),
        el('h4', {}, '60세 이후 계산 (가상)'),
        row('필요한 월 생활비(의료비 포함)', won(r.need)),
        row('65세부터 공적연금', `월 ${won(r.publicP)}`), r.privateP ? row('개인연금', `월 ${won(r.privateP)}`) : null, r.homeP ? row('주택연금', `월 ${won(r.homeP)}`) : null,
        r.shop ? row('가게 수입', `월 ${won(r.shop)}`) : null, r.work ? row('60세 이후 일', `월 ${won(r.work)}`) : null,
        row('65세 이후 월 소득', `월 ${won(r.after65)}`, r.after65 >= r.need ? 'pos' : 'neg'),
        row('60~65세 공백 메우는 돈', won(r.gap)), row('쓸 수 있는 노후자금', won(r.usable)),
        row('노후 생활비 충당', `${pct}%`, pct >= 100 ? 'pos' : 'neg'),
        el('p', { cls: 'note' }, r.monthlyShort > 0 ? (r.left > 0 ? `연금만으로는 매달 ${won(r.monthlyShort)}이 부족하지만, 모아 둔 돈으로 약 ${Math.min(40, Math.round(r.yearsOk))}년 버틸 수 있어요.` : `60~65세를 지나면 모아 둔 돈이 바닥나요. 매달 ${won(r.monthlyShort)}이 부족해요.`) : '연금 소득만으로 생활비를 충당할 수 있어요.'),
        row('순자산', won(s.net)), el('small', { cls: 'note' }, `오늘 돈 가치로는 약 ${won(real)} (${60 - g.startAge}년 물가 ${g.econ.inflIndex.toFixed(1)}배)`),
        lineChart(g.netSeries, { startLabel: `${g.startAge}세`, endLabel: `${g.age}세` }),
        el('button', { cls: 'btn primary big', on: { click: () => { this.ui.platform.remove('save'); this.ui.go('title'); } } }, '다른 인생 살아보기')));
  }
}
