// 화면들: 공통 틀(Screen) + 타이틀·선택·인트로·집·월말 보고·엔딩
import { el, img, artUrl, countTo } from './kit.js';
import { won } from '../core/core.js';
import { ActionSheet, SideSheet, BizSheet, InvestSheet, EstateSheet, AssetSheet } from './panels.js';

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
      el('div', { cls: 'title-box' }, el('h1', {}, '마흔, 부자되기'), el('p', {}, '10년 안에, 나답게 부자가 되는 법'),
        el('button', { cls: 'btn primary big', on: { click: () => this.ui.go('select') } }, '새로 시작'),
        hasSave ? el('button', { cls: 'btn big', on: { click: () => this.ui.continueGame() } }, '이어하기') : null,
        el('small', { cls: 'fine' }, '게임 속 금융 수치·상품·회사는 모두 가상입니다. 실제 투자 조언이 아닙니다.')));
  }
}

export class SelectScreen extends Screen {
  render() {
    this.node.className = 'screen select on';
    const pick = (g, art, name) => el('button', { cls: 'pick', on: { click: () => this.ui.newGame(g) } }, img(art, 'pick-art'), el('b', {}, name));
    this.node.replaceChildren(el('h2', {}, '누구의 10년을 살아볼까요?'),
      el('div', { cls: 'picks' }, pick('m', 'icon_male', '마흔 살 김준호'), pick('f', 'icon_female', '마흔 살 이수진')),
      el('p', { cls: 'note' }, '월급 470만원, 통장 3,000만원, 월세 원룸, 아이 둘. 50세 생일까지 120개월.'));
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
  #lastCash = null;
  constructor(ui) {
    super(ui);
    this.sheets = {
      work: () => new ActionSheet(ui, 'work', '직장'), family: () => new ActionSheet(ui, 'family', '가족'),
      health: () => new ActionSheet(ui, 'health', '건강'), money: () => new ActionSheet(ui, 'money', '가계'),
      side: () => new SideSheet(ui, '부업'), biz: () => new BizSheet(ui, '창업'), invest: () => new InvestSheet(ui, '투자·연금'),
      estate: () => new EstateSheet(ui, '집·부동산'), assets: () => new AssetSheet(ui, '내 자산'),
    };
  }
  portrait(g) {
    const p = g.gender; const a = g.age;
    return a >= 50 ? `${p}_age50` : a >= 45 ? `${p}_age45` : `${p}_${g.stats.get('stress') > 70 ? 'tired' : g.cash < 0 ? 'worried' : 'neutral'}`;
  }
  render() {
    const g = this.ui.game; if (!g) return;
    this.node.className = 'screen home on';
    const bar = (k, icon, name, invert) => { const v = Math.round(g.stats.get(k)); return el('div', { cls: 'stat' }, img(icon, 'sicon'), el('span', {}, name), el('div', { cls: 'bar' }, el('i', { style: `width:${v}%`, cls: (invert ? v > 70 : v < 30) ? 'warn' : '' })), el('em', {}, v)); };
    const cashNode = el('b', { cls: 'cash' }, won(g.cash));
    const char = img(`${g.gender}_${STAGE[g.wealthStage - 1]}`, 'hero breathe');
    const tab = (key, icon, name) => el('button', { cls: 'tab', on: { click: () => this.sheets[key]().open() } }, img(icon, 'ticon'), el('span', {}, name));
    this.node.replaceChildren(
      el('img', { src: artUrl(g.housing.home.bg), cls: 'full bg' }),
      el('div', { cls: 'hud' },
        el('div', { cls: 'who' }, img(this.portrait(g), 'face'), el('div', {}, el('b', {}, `${g.age}세 · ${g.year}년차 ${g.monthOfYear}월`), el('small', {}, `${g.career.title} · ${g.housing.home.name} · ${g.econ.phase.label}`))),
        el('div', { cls: 'money' }, el('div', {}, el('small', {}, '현금'), cashNode), el('div', {}, el('small', {}, '순자산'), el('b', {}, won(g.netWorth))), el('div', {}, el('small', {}, '남은 달'), el('b', {}, `${120 - g.month}`))),
        el('div', { cls: 'stats' }, bar('health', 'hl_stamina', '건강'), bar('stress', 'hl_stress', '스트레스', true), bar('family', 'fam_happy', '가족'), bar('skill', 'job_skill', '기술'))),
      el('div', { cls: 'hero-wrap' }, char, el('div', { cls: 'time' }, '이번 달 시간 ', ...[0, 1, 2].map((i) => el('i', { cls: i < g.time ? 'on' : '' })))),
      el('div', { cls: 'dock' },
        el('div', { cls: 'tabs' }, tab('work', 'm_work', '직장'), tab('side', 'm_sidejob', '부업'), tab('invest', 'm_invest', '투자'), tab('estate', 'm_realestate', '부동산'),
          tab('biz', 'm_startup', '창업'), tab('family', 'm_family', '가족'), tab('health', 'm_health', '건강'), tab('money', 'm_assets', '가계'), tab('assets', 'fin_networth', '내 자산')),
        el('button', { cls: 'btn next', on: { click: () => this.ui.nextMonth() } }, '다음 달 ▶')));
    if (this.#lastCash !== null && this.#lastCash !== g.cash) countTo(cashNode, this.#lastCash, g.cash, won);
    this.#lastCash = g.cash;
    if (g.month === 0 && !this.ui.platform.load('tip')) this.ui.tip('한 달에 할 수 있는 일은 3번이에요. 아래 메뉴에서 고르고 ‘다음 달’을 누르세요. 투자·이사·연금은 시간을 쓰지 않아요.');
  }
}

export class ReportPopup {
  constructor(ui, rep) { this.ui = ui; this.rep = rep; }
  open() {
    const g = this.ui.game; const r = this.rep;
    const line = ([n, v], neg) => el('div', { cls: 'row between' }, el('span', {}, n), el('b', { cls: neg ? 'neg' : 'pos' }, (neg ? '-' : '+') + v.toLocaleString() + '만'));
    const body = el('div', { cls: 'report' },
      r.news ? el('div', { cls: 'news' }, img(r.news.news, 'news-art'), el('b', {}, `경제 뉴스: ${r.news.label}`)) : null,
      el('h3', {}, `${g.age}세 ${g.monthOfYear === 1 ? 12 : g.monthOfYear - 1}월 정산`),
      ...r.income.map((x) => line(x, false)), ...r.expense.map((x) => line(x, true)),
      el('div', { cls: 'row between total' }, el('span', {}, '이번 달 남은 돈'), el('b', { cls: r.net >= 0 ? 'pos' : 'neg' }, won(r.net, { sign: true }))),
      ...r.notes.map((n) => el('p', { cls: 'note hl' }, n)));
    const wrap = el('div', { cls: 'modal on' }, el('div', { cls: 'modal-box' }, body, el('div', { cls: 'modal-foot' })));
    const foot = wrap.querySelector('.modal-foot');
    const close = () => { wrap.remove(); this.ui.afterReport(r); };
    if (r.event) {
      body.append(el('div', { cls: 'event' }, img(r.event.art, 'event-art'), el('b', {}, r.event.title), r.event.msg ? el('p', {}, r.event.msg) : null));
      if (g.pending) {
        const opts = { scam: [['yes', '투자한다'], ['no', '거절한다']], jeonse: [['yes', '법적 절차(150만원)'], ['no', '기다린다']] }[g.pending.choice];
        opts.forEach(([k, t]) => foot.append(el('button', { cls: 'btn' + (k === 'no' ? ' primary' : ''), on: { click: () => { const m = g.resolveChoice(k); foot.replaceChildren(el('p', { cls: 'note hl' }, m), el('button', { cls: 'btn primary', on: { click: close } }, '확인')); } } }, t)));
      } else foot.append(el('button', { cls: 'btn primary', on: { click: close } }, '확인'));
    } else foot.append(el('button', { cls: 'btn primary', on: { click: close } }, '확인'));
    this.ui.root.append(wrap);
  }
}

export class EndingScreen extends Screen {
  render() {
    const { end, s, score } = this.ui.game.flags.ended; const g = this.ui.game;
    this.node.className = 'screen ending on';
    this.node.replaceChildren(img(end.art, 'end-art'),
      el('div', { cls: 'end-box' }, el('span', { cls: 'grade g' + end.grade }, end.grade), el('h2', {}, end.title), el('p', {}, end.text),
        el('div', { cls: 'row between' }, el('span', {}, '순자산'), el('b', {}, won(s.net))),
        el('div', { cls: 'row between' }, el('span', {}, '월 자동 수입'), el('b', {}, won(s.passive))),
        el('div', { cls: 'row between' }, el('span', {}, '삶의 만족'), el('b', {}, s.satisfaction)),
        el('div', { cls: 'row between' }, el('span', {}, '점수'), el('b', {}, score)),
        new AssetSheet(this.ui, '').chart(g.history),
        el('button', { cls: 'btn primary big', on: { click: () => { this.ui.platform.remove('save'); this.ui.go('title'); } } }, '처음으로')));
  }
}
