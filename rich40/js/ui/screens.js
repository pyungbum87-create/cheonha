// 화면들: 공통 틀(Screen) + 타이틀·선택·인트로·집·월말 보고·엔딩
import { el, img, artUrl, countTo } from './kit.js?v=4';
import { won } from '../core/core.js?v=4';
import { NAMES, FAMILY_TYPES, GOALS } from '../data.js?v=4';
import { ActionSheet, SideSheet, BizSheet, InvestSheet, EstateSheet, AssetSheet, FamilySheet, statName, STAT_ICONS } from './panels.js?v=4';
import { lineChart } from './charts.js?v=4';

class Screen {
  constructor(ui) { this.ui = ui; this.node = el('div', { cls: 'screen' }); }
  show() { this.ui.stage.replaceChildren(this.node); this.render(); requestAnimationFrame(() => this.node.classList.add('on')); }
  render() { /* 하위 클래스 */ }
}

export class TitleScreen extends Screen {
  render() {
    const hasSave = !!this.ui.platform.load('save');
    this.node.className = 'screen title on';
    this.node.replaceChildren(el('img', { src: artUrl('bg_title'), cls: 'full' }),
      el('div', { cls: 'title-box' }, el('small', { cls: 'kicker' }, '나의 10년 인생 시뮬레이션'), el('h1', {}, '마흔, 부자되기'), el('p', {}, '10년 안에, 나답게 부자가 되는 법'),
        hasSave ? el('button', { cls: 'btn primary big', on: { click: () => this.ui.continueGame() } }, '이어하기') : null,
        el('button', { cls: 'btn big' + (hasSave ? '' : ' primary'), on: { click: () => (hasSave ? this.ui.confirm('새로 시작하면 지금까지 하던 게임이 지워져요.<br>정말 새로 시작할까요?', '새로 시작', () => this.ui.go('select')) : this.ui.go('select')) } }, hasSave ? '새로 시작' : '새 인생 시작'),
        el('p', { cls: 'dex' }, `엔딩 도감 ${this.ui.endingsSeen} / ${this.ui.endingsTotal}`),
        el('small', { cls: 'fine' }, '게임 속 금융 수치·상품·회사는 모두 가상입니다. 실제 투자 조언이 아닙니다.')));
  }
}

export class SelectScreen extends Screen {
  #gender = null; #family = null; #goal = null;
  show() { this.#gender = null; this.#family = null; this.#goal = null; super.show(); }
  render() {
    this.node.className = 'screen select on';
    const step = this.#gender ? (this.#family ? 3 : 2) : 1;
    const dots = el('div', { cls: 'steps' }, ...[1, 2, 3].map((i) => el('i', { cls: i <= step ? 'on' : '' })));
    if (step === 1) {
      const pick = (g, art) => el('button', { cls: 'pick', on: { click: () => { this.ui.sound.tap(); this.#gender = g; this.render(); } } }, img(art, 'pick-art'), el('b', {}, `마흔 살 ${NAMES[g]}`));
      this.node.replaceChildren(dots, el('h2', {}, '누구의 10년을 살아볼까요?'), el('div', { cls: 'picks' }, pick('m', 'icon_male'), pick('f', 'icon_female')),
        el('p', { cls: 'note' }, '평범한 회사원 · 월급 470만원(세후) · 지금은 월세 원룸'));
    } else if (step === 2) {
      const g = this.#gender; const spouse = g === 'm' ? 'wife' : 'husband';
      const portraits = { single: [`${g}_neutral`], couple: [`${g}_neutral`, `${spouse}_neutral`], family: [`${g}_neutral`, `${spouse}_neutral`, 'son_9', 'daughter_3'] };
      const card = (t) => el('button', { cls: 'fam-card', on: { click: () => { this.ui.sound.tap(); this.#family = t.id; this.render(); } } },
        el('div', { cls: 'fam-faces' }, ...portraits[t.id].map((p) => img(p, 'mini'))), el('b', {}, t.name), el('small', {}, t.desc), el('em', {}, `시작 현금 ${won(t.cash)}`));
      this.node.replaceChildren(dots, el('h2', {}, `${NAMES[g]}의 가족 상황은?`), ...FAMILY_TYPES.map(card),
        el('button', { cls: 'btn ghost', on: { click: () => { this.#gender = null; this.render(); } } }, '← 다시 고르기'));
    } else {
      const g = this.#gender; const t = FAMILY_TYPES.find((f) => f.id === this.#family);
      const sp = g === 'm' ? `아내 ${NAMES.wife}` : `남편 ${NAMES.husband}`;
      const fam = t.married ? `${sp}${t.dual ? '(맞벌이)' : '(전업)'}${t.kids.length ? ` · 아들 ${NAMES.son}(9) · 딸 ${NAMES.daughter}(4)` : ' · 아이 없음'}` : '미혼(혼자 삶) · 부모님은 고향에';
      const row = (k, v) => el('div', { cls: 'row between' }, el('span', {}, k), el('b', {}, v));
      this.node.replaceChildren(dots, el('h2', {}, '이렇게 시작합니다'),
        el('div', { cls: 'profile' }, img(`${g}_stage1_worker`, 'profile-art'), el('div', { cls: 'profile-info' },
          row('이름', `${NAMES[g]} (40세)`), row('직장', '사원 · 월급 470만원'), row('가족', fam), row('집', '월세 원룸(보증금 1,000만 · 월 70만)'), row('통장', won(t.cash)))),
        el('h3', { cls: 'goal-h' }, '🎯 이번 인생의 목표를 골라 주세요'),
        el('div', { cls: 'goal-grid' }, ...GOALS.map((x) => el('button', { cls: 'goal-card' + (this.#goal === x.id ? ' on' : ''), on: { click: () => { this.ui.sound.tap(); this.#goal = x.id; this.render(); } } }, img(x.icon, 'goal-icon'), el('b', {}, x.name), el('small', {}, x.desc)))),
        el('p', { cls: 'note' }, '목표는 엔딩에 별도로 기록돼요. 50세까지 120개월, 돈은 모두 만원 단위예요.'),
        el('button', { cls: 'btn primary big', disabled: this.#goal ? null : 'true', on: { click: () => this.ui.newGame(g, t.id, this.#goal) } }, this.#goal ? '이 사람으로 시작' : '목표를 골라 주세요'),
        el('button', { cls: 'btn ghost', on: { click: () => { this.#family = null; this.render(); } } }, '← 가족 상황 다시 고르기'));
    }
  }
}

export class IntroScreen extends Screen {
  #i = 0;
  show() { this.#i = 0; super.show(); }
  static TEXT = ['마흔. 오늘도 지옥철 출근.', '월급날. 그런데 통장은 스쳐 지나간다.', '이대로 10년이면… 쉰 살의 나는 어떨까?', '오늘부터 바꿔 보자. 무리하지 않고, 나답게.'];
  // 남자: 로딩 컷(02), 여자: 행동 그림(09)을 배경 위에
  static ART = { m: ['load_morning', 'load_payday', 'load_evening', 'load_night'], f: ['f_commute', 'f_phone', 'f_work', 'f_think'] };
  static TINT = ['#dfe8ef', '#efe6d6', '#f0d6c8', '#3e4560'];
  render() {
    const g = this.ui.game.gender; const art = IntroScreen.ART[g][this.#i]; const text = IntroScreen.TEXT[this.#i];
    this.node.className = 'screen intro on';
    this.node.style.background = IntroScreen.TINT[this.#i];
    const pic = g === 'm' ? el('img', { src: artUrl(art), cls: 'full fade' }) : el('img', { src: artUrl(art), cls: 'intro-fig fade' });
    this.node.replaceChildren(pic, el('div', { cls: 'caption' }, text, el('small', {}, '화면을 누르세요')));
    this.node.onclick = () => { this.#i++; if (this.#i >= IntroScreen.TEXT.length) this.ui.go('home'); else this.render(); };
  }
}

const STAGE = ['stage1_worker', 'stage2_saver', 'stage3_middle', 'stage4_highearner', 'stage5_asset', 'stage6_tycoon'];

export class HomeScreen extends Screen {
  #last = null;
  constructor(ui) {
    super(ui);
    this.sheets = {
      work: () => new ActionSheet(ui, 'work', '직장'), family: () => new ActionSheet(ui, 'family', statName(ui.game, 'family')),
      health: () => new ActionSheet(ui, 'health', '건강'), money: () => new ActionSheet(ui, 'money', '가계'),
      side: () => new SideSheet(ui, '부업', 'side'), biz: () => new BizSheet(ui, '창업', 'biz'), invest: () => new InvestSheet(ui, '투자·연금', 'invest'),
      estate: () => new EstateSheet(ui, '집·부동산', 'estate'), assets: () => new AssetSheet(ui, '내 자산', 'assets'), members: () => new FamilySheet(ui, '우리 가족', 'members'),
    };
  }
  familyStrip(g) {
    const f = g.family; const faces = [];
    if (g.spouse) faces.push(img(`${g.spouse.art}_neutral`, 'mini'));
    f.kids.forEach((k) => faces.push(img(f.kidArt(k), 'mini')));
    const label = f.married ? `${g.spouse.title}${f.dualIncome ? '(맞벌이)' : ''}${f.kids.length ? ` · 아이 ${f.kids.length}` : ' · 아이 없음'}` : '미혼 · 1인 가구';
    return el('button', { cls: 'fam-strip', on: { click: () => this.sheets.members().open() } }, ...faces, el('span', {}, label), el('small', {}, '가족 보기 ›'));
  }
  static POSES = { hard: 'work', study: 'study', network: 'phone', negotiate: 'confident', jobchange: 'confident', exercise: 'exercise', rest: 'sleep', checkup: 'think', budget: 'think', used: 'think', side: 'delivery', biz: 'confident', repeat: 'work' };
  // 인생 목표 진행률 + 바로 다음 목표(승진·1억 …)
  goalRow(g) {
    const info = g.goalInfo; const ms = g.nextMilestone();
    return el('div', { cls: 'goalrow' },
      el('div', { cls: 'gr-top' }, el('span', {}, '🎯 ', el('b', {}, info.name)), el('div', { cls: 'gb' }, el('i', { style: `width:${Math.round(info.ratio * 100)}%` })), el('em', {}, `${Math.round(info.ratio * 100)}%`)),
      ms ? el('small', { cls: 'gr-next' }, '다음: ' + ms.text) : null);
  }
  portrait(g) {
    const p = g.gender; const a = g.age;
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
    const base = `${g.gender}_${STAGE[g.wealthStage - 1]}`; const pose = this.ui.takePose();
    const char = img(pose ? `${g.gender}_${HomeScreen.POSES[pose] || 'joy'}` : base, 'hero ' + (pose ? 'react' : 'breathe'));
    if (pose) setTimeout(() => { char.src = artUrl(base); char.className = 'hero breathe swap'; }, 1700);
    const tab = (key, icon, name) => el('button', { cls: 'tab tab-' + key, on: { click: () => this.sheets[key]().open() } }, img(icon, 'ticon'), el('span', {}, name));
    const ftab = (key, icon, name) => el('button', { cls: 'ftab tab-' + key, on: { click: () => this.sheets[key]().open() } }, img(icon, 'fticon'), el('span', {}, name));
    const dots = [0, 1, 2].map((i) => el('i', { cls: i < g.time ? 'on' : prev && i < prev.time ? 'spent' : '' }));
    const nextM = g.monthOfYear === 12 ? 1 : g.monthOfYear + 1;
    this.node.replaceChildren(
      el('img', { src: artUrl(g.housing.home.bg), cls: 'full bg' }),
      el('div', { cls: 'hud' },
        el('div', { cls: 'who' }, img(this.portrait(g), 'face'),
          el('div', { cls: 'who-text' }, el('b', {}, `${g.name} · ${g.age}세`), el('small', {}, `${g.year}년차 ${g.monthOfYear}월 · ${g.career.title} · ${g.econ.phase.label}`)),
          el('button', { cls: 'icon-btn', title: '소리', on: { click: () => { this.ui.sound.toggle(); this.render(); } } }, this.ui.sound.muted ? '🔇' : '🔊'),
          el('button', { cls: 'icon-btn', title: '도움말', on: { click: () => this.ui.help() } }, img('menu_help', 'ib'))),
        el('div', { cls: 'life' }, el('span', {}, '40세'), el('div', { cls: 'lifebar' }, el('i', { style: `width:${(g.month / 120) * 100}%` })), el('span', {}, '50세'), el('small', {}, `남은 ${120 - g.month}개월`)),
        el('button', { cls: 'money', on: { click: () => this.ui.tip('<b>순자산</b>: 현금·투자·집·가게·연금을 모두 더하고 빚을 뺀 값<br><b>현금</b>: 통장에 바로 쓸 수 있는 돈<br><b>이번 달 예상</b>: 월급 등 들어올 돈 − 생활비·교육비·주거비·대출(사건·투자 변동 제외)<br>단위는 모두 <b>만원</b>이에요.') } },
          el('div', { cls: 'net' }, el('small', {}, '내 순자산 ⓘ'), netNode),
          el('div', { cls: 'sub' }, el('div', {}, el('small', {}, '현금'), cashNode), el('div', {}, el('small', {}, '이번 달 예상'), el('b', { cls: fc >= 0 ? 'pos' : 'neg' }, won(fc, { sign: true }))))),
        el('div', { cls: 'stats' }, bar('health', '건강'), bar('stress', '스트레스', true), bar('family', statName(g, 'family')), bar('skill', '기술')),
        this.goalRow(g),
        this.familyStrip(g)),
      el('div', { cls: 'hero-wrap' }, char),
      el('div', { cls: 'dock' },
        el('div', { cls: 'dock-head time' }, el('span', {}, '이번 달 행동'), el('span', { cls: 'tdots' }, ...dots), el('b', {}, `${g.time}/3`), g.time === 3 && g.lastActions.length && !this.ui.tutorial?.active ? el('button', { cls: 'repeat', on: { click: () => { const r = g.repeatLast(); this.ui.acted(r); this.render(); } } }, '↻ 지난달처럼') : el('small', {}, g.time ? '아래 메뉴에서 1번씩 써요' : '다 썼어요 · 다음 달로!')),
        el('div', { cls: 'tabs' }, tab('work', 'menu_work', '직장'), tab('side', 'menu_sidejob', '부업'), tab('biz', 'menu_startup', '창업'),
          tab('family', 'menu_family', statName(g, 'family')), tab('health', 'menu_health', '건강'), tab('money', 'menu_assets', '가계')),
        el('div', { cls: 'free-row' }, el('small', {}, '행동\n안 씀'), ftab('invest', 'menu_invest', '투자·연금'), ftab('estate', 'menu_realestate', '부동산'), ftab('assets', 'fin_networth', '내 자산')),
        el('button', { cls: 'btn next' + (g.time ? '' : ' ready'), on: { click: () => this.ui.nextMonth() } }, el('span', {}, `다음 달로 ▶ ${nextM}월`), el('small', {}, `이번 달 예상 ${won(fc, { sign: true })}`))));
    if (prev && prev.cash !== now.cash) countTo(cashNode, prev.cash, now.cash, won);
    if (prev && prev.net !== now.net) countTo(netNode, prev.net, now.net, won);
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

export class EndingScreen extends Screen {
  render() {
    const { end, s, score } = this.ui.game.flags.ended; const g = this.ui.game;
    const [title, text] = !g.family.married && end.single ? end.single : [end.title, end.text];
    this.node.className = 'screen ending on';
    this.node.replaceChildren(img(end.art, 'end-art'),
      el('div', { cls: 'end-box' }, el('span', { cls: 'grade g' + end.grade }, end.grade), el('h2', {}, title), el('p', {}, text),
        el('div', { cls: 'row between' }, el('span', {}, '순자산'), el('b', {}, won(s.net))),
        el('div', { cls: 'row between' }, el('span', {}, '월 자동 수입'), el('b', {}, won(s.passive))),
        el('div', { cls: 'row between' }, el('span', {}, '삶의 만족'), el('b', {}, s.satisfaction)),
        el('div', { cls: 'row between' }, el('span', {}, '점수'), el('b', {}, score)),
        (() => { const gi = g.goalInfo; return el('div', { cls: 'goal-result' + (s.goalDone ? ' done' : '') }, el('small', {}, '🎯 이번 인생의 목표'), el('b', {}, gi.name), el('span', {}, s.goalDone ? '달성했어요! 🎉' : gi.ratio < 0.05 ? '다음 인생에서 다시 도전!' : `${Math.round(gi.ratio * 100)}%까지 왔어요`)); })(),
        lineChart(g.netSeries, { startLabel: '40세', endLabel: `${g.age}세` }),
        el('button', { cls: 'btn primary big', on: { click: () => { this.ui.platform.remove('save'); this.ui.go('title'); } } }, '처음으로')));
  }
}
