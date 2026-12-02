// 화면들: 공통 틀(Screen) + 타이틀·선택·인트로·집·월말 보고·엔딩
import { el, img, artUrl, countTo } from './kit.js';
import { won } from '../core/core.js';
import { NAMES, FAMILY_TYPES } from '../data.js';
import { ActionSheet, SideSheet, BizSheet, InvestSheet, EstateSheet, AssetSheet, FamilySheet, statName } from './panels.js';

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
        el('button', { cls: 'btn primary big', on: { click: () => (hasSave ? this.ui.confirm('새로 시작하면 지금까지 하던 게임이 지워져요.<br>정말 새로 시작할까요?', '새로 시작', () => this.ui.go('select')) : this.ui.go('select')) } }, '새로 시작'),
        hasSave ? el('button', { cls: 'btn big', on: { click: () => this.ui.continueGame() } }, '이어하기') : null,
        el('p', { cls: 'dex' }, `엔딩 도감 ${this.ui.endingsSeen} / ${this.ui.endingsTotal}`),
        el('small', { cls: 'fine' }, '게임 속 금융 수치·상품·회사는 모두 가상입니다. 실제 투자 조언이 아닙니다.')));
  }
}

export class SelectScreen extends Screen {
  #gender = null; #family = null;
  show() { this.#gender = null; this.#family = null; super.show(); }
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
        el('div', { cls: 'goal' }, el('b', {}, '목표'), el('p', {}, '50세 생일까지 120개월. 순자산 · 일하지 않아도 들어오는 돈 · 삶의 만족, 세 가지로 엔딩이 정해져요. 돈은 모두 만원 단위예요.')),
        el('button', { cls: 'btn primary big', on: { click: () => this.ui.newGame(g, t.id) } }, '이 사람으로 시작'),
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
  #lastCash = null;
  constructor(ui) {
    super(ui);
    this.sheets = {
      work: () => new ActionSheet(ui, 'work', '직장'), family: () => new ActionSheet(ui, 'family', '가족'),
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
    const tab = (key, icon, name) => el('button', { cls: 'tab tab-' + key, on: { click: () => this.sheets[key]().open() } }, img(icon, 'ticon'), el('span', {}, name));
    this.node.replaceChildren(
      el('img', { src: artUrl(g.housing.home.bg), cls: 'full bg' }),
      el('div', { cls: 'hud' },
        el('div', { cls: 'who' }, img(this.portrait(g), 'face'), el('div', { cls: 'who-text' }, el('b', {}, `${g.name} ${g.age}세 · ${g.year}년차 ${g.monthOfYear}월`), el('small', {}, `${g.career.title} · ${g.housing.home.name} · ${g.econ.phase.label} · 남은 ${120 - g.month}개월`)),
          el('button', { cls: 'icon-btn', title: '소리', on: { click: () => { this.ui.sound.toggle(); this.render(); } } }, this.ui.sound.muted ? '🔇' : '🔊'),
          el('button', { cls: 'icon-btn', title: '도움말', on: { click: () => this.ui.help() } }, img('menu_help', 'ib'))),
        this.familyStrip(g),
        el('button', { cls: 'money', on: { click: () => this.ui.tip('<b>현금</b>: 통장에 바로 쓸 수 있는 돈<br><b>순자산</b>: 현금·투자·집·가게·연금을 모두 더하고 빚을 뺀 값<br><b>이번 달 예상</b>: 월급 등 들어올 돈 − 생활비·교육비·주거비·대출(사건·투자 변동 제외)<br>단위는 모두 <b>만원</b>이에요.') } },
          el('div', {}, el('small', {}, '현금 ⓘ'), cashNode), el('div', {}, el('small', {}, '순자산'), el('b', {}, won(g.netWorth))),
          el('div', {}, el('small', {}, '이번 달 예상'), el('b', { cls: g.forecast() >= 0 ? 'pos' : 'neg' }, won(g.forecast(), { sign: true })))),
        el('div', { cls: 'stats' }, bar('health', 'hl_stamina', '건강'), bar('stress', 'hl_stress', '스트레스', true), bar('family', 'fam_happy', statName(g, 'family')), bar('skill', 'job_skill', '기술'))),
      el('div', { cls: 'hero-wrap' }, char, el('div', { cls: 'time' }, `이번 달 행동 ${g.time}/3 `, ...[0, 1, 2].map((i) => el('i', { cls: i < g.time ? 'on' : '' })))),
      el('div', { cls: 'dock' },
        el('div', { cls: 'tabs' }, tab('work', 'menu_work', '직장'), tab('side', 'menu_sidejob', '부업'), tab('invest', 'menu_invest', '투자'), tab('estate', 'menu_realestate', '부동산'),
          tab('biz', 'menu_startup', '창업'), tab('family', 'menu_family', statName(g, 'family')), tab('health', 'menu_health', '건강'), tab('money', 'menu_assets', '가계'), tab('assets', 'fin_networth', '내 자산')),
        el('button', { cls: 'btn next', on: { click: () => this.ui.nextMonth() } }, `다음 달 ▶  (${g.monthOfYear === 12 ? 1 : g.monthOfYear + 1}월)`)));
    if (this.#lastCash !== null && this.#lastCash !== g.cash) countTo(cashNode, this.#lastCash, g.cash, won);
    this.#lastCash = g.cash;
  }
}

export class ReportPopup {
  static SAFE_NO = ['scam'];
  static CHOICES = {
    scam: [['yes', '투자한다'], ['no', '거절한다']], jeonse: [['yes', '법적 절차(150만원)'], ['no', '기다린다']],
    proposal: [['yes', '결혼한다(1,200만원)'], ['no', '지금은 아니다']], baby: [['yes', '아이를 갖는다'], ['no', '아직은 둘이서']],
  };
  constructor(ui, rep) { this.ui = ui; this.rep = rep; }
  open() {
    const g = this.ui.game; const r = this.rep;
    const line = ([n, v], neg) => el('div', { cls: 'row between' }, el('span', {}, n), el('b', { cls: neg ? 'neg' : 'pos' }, (neg ? '-' : '+') + v.toLocaleString() + '만'));
    const body = el('div', { cls: 'report' },
      r.news ? el('div', { cls: 'news' }, img(r.news.news, 'news-art'), el('b', {}, `경제 뉴스: ${r.news.label}`), el('small', {}, r.news.hint)) : null,
      el('h3', {}, `${g.age}세 ${g.monthOfYear === 1 ? 12 : g.monthOfYear - 1}월 정산`),
      ...r.income.map((x) => line(x, false)), ...r.expense.map((x) => line(x, true)),
      el('div', { cls: 'row between total' }, el('span', {}, '이번 달 남은 돈'), el('b', { cls: r.net >= 0 ? 'pos' : 'neg' }, won(r.net, { sign: true }))),
      ...r.notes.map((n) => el('p', { cls: 'note hl' }, n)),
      g.month === 1 ? el('p', { cls: 'note' }, '💾 매달 자동 저장돼요. 다음에 ‘이어하기’로 계속할 수 있어요.') : null);
    const wrap = el('div', { cls: 'modal on' }, el('div', { cls: 'modal-box' }, body, el('div', { cls: 'modal-foot' })));
    const foot = wrap.querySelector('.modal-foot');
    const close = () => { wrap.remove(); this.ui.afterReport(r); };
    if (r.event) {
      body.append(el('div', { cls: 'event' }, img(r.event.art.startsWith('m_') ? g.gender + r.event.art.slice(1) : r.event.art, 'event-art'), el('b', {}, r.event.title), r.event.msg ? el('p', {}, r.event.msg) : null));
      if (g.pending) {
        const opts = ReportPopup.CHOICES[g.pending.choice];
        opts.forEach(([k, t]) => foot.append(el('button', { cls: 'btn' + (k === 'no' && ReportPopup.SAFE_NO.includes(g.pending.choice) ? ' primary' : ''), on: { click: () => { const m = g.resolveChoice(k); foot.replaceChildren(el('p', { cls: 'note hl' }, m), el('button', { cls: 'btn primary', on: { click: close } }, '확인')); } } }, t)));
      } else foot.append(el('button', { cls: 'btn primary', on: { click: close } }, '확인'));
    } else foot.append(el('button', { cls: 'btn primary', on: { click: close } }, '확인'));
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
        new AssetSheet(this.ui, '').chart(g.history),
        el('button', { cls: 'btn primary big', on: { click: () => { this.ui.platform.remove('save'); this.ui.go('title'); } } }, '처음으로')));
  }
}
