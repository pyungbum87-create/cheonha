// 행동 패널들: 모두 Sheet를 물려받아 render()만 다르게 그린다(다형성)
import { el, img, Sheet } from './kit.js?v=10';
import { sparkline, lineChart } from './charts.js?v=10';
import { won } from '../core/core.js?v=10';
import { LIFE_ITEMS, BUCKET, ACTIONS, SIDEJOBS, GIG_CATS, BUSINESSES, BIZ_CRISES, PRODUCTS, HOMES, RENTALS, FEATURES, PARENTS } from '../data.js?v=10';

const STAT_NAMES = { health: '건강', stress: '스트레스', family: '가족', skill: '기술', perf: '성과' };
export const statName = (g, k) => (k === 'family' ? (g.family.married ? '가족' : '관계') : STAT_NAMES[k]);
export const familyLabel = (f) => (f.married ? `기혼 · ${f.kids.length ? `아이 ${f.kids.length}` : '아이 없음'}` : '미혼 1인 가구');
const good = (k, v) => (k === 'stress' ? -v : v) > 0;
const chips = (effect = {}, g = null) => Object.entries(effect).filter(([, v]) => v).map(([k, v]) => el('span', { cls: 'chip ' + (good(k, v) ? 'up' : 'down') }, `${g ? statName(g, k) : STAT_NAMES[k]} ${v > 0 ? '+' : '−'}${Math.abs(v)}`));
const pctText = (a, b) => (b > 0 ? `${a >= b ? '+' : '−'}${Math.abs((a / b - 1) * 100).toFixed(1)}%` : '');
const arrow = (r) => (r > 0.0005 ? '▲ ' : r < -0.0005 ? '▼ ' : '');
export const STAT_ICONS = { health: 'hl_stamina', stress: 'hl_stress', family: 'fam_happy', skill: 'job_skill' };

// 메뉴를 처음 열 때 한 번 펼쳐 보여 주는 설명(이후에는 제목 옆 ⓘ로 다시 보기)
const HINTS = {
  work: '일을 하면 <b>성과</b>가 쌓여 연말에 승진·연봉이 올라요. <b>기술</b>이 높으면 이직·강의 부업·창업이 유리해요. 야근은 돈 대신 건강과 가족을 깎아요.',
  invest: '<b>행동을 쓰지 않아요.</b> 남는 현금을 넣어 두면 매달 경기에 따라 오르내려요. 상품을 누르면 가격 그래프를 보고 사고팔 수 있어요. 모든 수치는 가상이에요.',
  estate: '<b>행동을 쓰지 않아요.</b> 월세 → 전세 → 내 집으로 옮길 수 있어요. 집을 사면 대출을 쓰고, 매달 갚는 돈이 소득의 40%를 넘으면 은행이 거절해요.',
  biz: '가게는 <b>수요·평판·운영 효율·운영자금·사장 피로</b>로 돌아가요. 매달 <b>직접 관리</b>(행동 1번)하면 평판이 오르지만 피로가 쌓여요. 업종마다 다른 위기가 오고, 대응을 고를 수 있어요. 폐업은 실패가 아니라 정산이에요.',
  family: '가족(관계) 수치는 두 달 넘게 챙기지 않으면 줄어요. 낮아지면 갈등·외로움 사건이 생겨요.',
  health: '건강이 낮으면 병원비 사건, 스트레스가 높으면 번아웃이 와요. 나이가 들수록 건강의 최고치가 낮아지니 꾸준히 챙겨요. 건강이 0이 되면 게임이 끝나요.',
  money: '고정비를 줄이면 1년 동안 생활비가 8% 줄어요. 작은 절약이 60세까지 크게 쌓여요. 생활비는 고정비를 내고 남는 돈이 많을수록 함께 늘어나요.',
  side: '부업은 다섯 갈래예요. 몸으로(바로 시작), 운전·자격(차·경력 필요), 기술·재능(평판이 쌓이면 큰 의뢰), 콘텐츠·온라인(처음엔 적지만 쌓임), 소자본(재고 위험). 숙련은 쉬어도 남지만 손님·구독자는 줄어요. 성수기·내 직업·다른 부업과의 시너지로 수입이 달라져요.',
  trade: '시즌 소식을 보고 상품 하나와 수량을 골라요. 모든 정보는 공개돼요. 많이 사면 잘 팔릴 때 크게 벌지만 남으면 싸게 정리해야 해요. 온라인 쇼핑몰이 있으면 더 잘 팔려요.',
  life: '돈을 벌어 차·여행·취미·집 꾸미기를 즐겨요. 차는 해마다 가치가 줄고 유지비가 들어요. 버킷리스트는 60세 결산에 들어가요.',
  assets: '<b>순자산</b> = 가진 것 전부 − 빚. 그래프는 시작부터 매달의 순자산이에요.',
  members: '가족과 곁에 있는 사람들이에요. 친구·동료·동생은 인생 내내 다시 등장하고, 믿음과 형편에 따라 빌려준 돈의 결과가 달라져요. 아이는 해마다 자라고, 부모님은 내가 나이 들수록 건강이 약해지세요.',
};

class GameSheet extends Sheet {
  #hint = null;
  constructor(ui, title, key) {
    super(ui.root, title); this.ui = ui; this.key = key;
    if (HINTS[key]) this.addHeadButton(el('button', { cls: 'info', title: '설명', on: { click: () => this.toggleHint() } }, 'ⓘ'));
  }
  get game() { return this.ui.game; }
  fill(...kids) { this.body.replaceChildren(...kids.flat().filter((k) => k != null)); }
  act(res) { this.refresh(); this.ui.acted(res); }
  // 패널을 닫으면 집 화면을 다시 그려 막대·숫자 변화를 보여 준다
  close() { super.close(); setTimeout(() => this.ui.refresh(), 120); }
  open() {
    this.snap = null; super.open(); this.ui.sheetOpened(this.key);
    if (HINTS[this.key] && !this.ui.platform.load('hint_' + this.key)) this.toggleHint();
  }
  toggleHint() {
    if (this.#hint) { this.#hint.remove(); this.#hint = null; return; }
    const p = this.ui.platform;
    this.#hint = el('div', { cls: 'hint' }, el('p', { html: HINTS[this.key] }), el('button', { cls: 'btn small', on: { click: () => { this.#hint.remove(); this.#hint = null; p.save('hint_' + this.key, 1); } } }, '알겠어요'));
    this.sheet.insertBefore(this.#hint, this.body);
  }
  // 패널 맨 위: 남은 행동·현금·상태. 직전 값과 다르면 변화량이 떠올랐다 사라진다
  statusStrip() {
    const g = this.game; const prev = this.snap;
    const now = { time: g.time, cash: Math.round(g.cash) };
    Object.keys(STAT_ICONS).forEach((k) => { now[k] = Math.round(g.stats.get(k)); });
    this.snap = now;
    const delta = (k) => {
      if (!prev || prev[k] === now[k]) return null; const d = now[k] - prev[k];
      return el('i', { cls: 'float ' + ((k === 'cash' ? d > 0 : good(k, d)) ? 'up' : 'down') }, k === 'cash' ? won(d, { sign: true }) : `${d > 0 ? '+' : '−'}${Math.abs(d)}`);
    };
    const stat = (k) => el('span', { cls: 'mstat' + (delta(k) ? ' changed' : '') }, img(STAT_ICONS[k], 'micon'), el('small', {}, statName(g, k)), el('b', {}, now[k]), delta(k));
    const dots = [0, 1, 2].map((i) => el('i', { cls: i < g.time ? 'on' : prev && i < prev.time ? 'spent' : '' }));
    return el('div', { cls: 'status' },
      el('div', { cls: 'status-top' }, el('span', { cls: 'tdots' }, '남은 행동 ', ...dots, el('b', {}, ` ${g.time}/3`)), el('span', { cls: 'mcash' }, '현금 ', el('b', {}, won(g.cash)), delta('cash'))),
      el('div', { cls: 'status-stats' }, ...Object.keys(STAT_ICONS).map(stat)));
  }
  freeStrip() { return el('div', { cls: 'status free' }, el('span', { cls: 'free-note' }, '⏱ 행동을 쓰지 않아요'), el('span', { cls: 'mcash' }, '현금 ', el('b', {}, won(this.game.cash)))); }
  card(art, title, sub, chipsArr, btnText, onClick, disabled = false, why = '') {
    return el('div', { cls: 'card' + (disabled ? ' off' : '') }, img(art, 'card-art'),
      el('div', { cls: 'card-info' }, el('b', {}, title), sub ? el('small', {}, sub) : null, chipsArr && chipsArr.length ? el('div', { cls: 'chips' }, chipsArr) : null, why ? el('small', { cls: 'why' }, why) : null),
      el('button', { cls: 'btn primary act', disabled: disabled ? 'true' : null, on: { click: onClick } }, btnText));
  }
  noTime() { return this.game.time <= 0 ? '이번 달 행동을 다 썼어요' : ''; }
}

// 직장·가족·건강·돈 관리: 데이터(ACTIONS)만 바꿔 같은 패널을 쓴다
export class ActionSheet extends GameSheet {
  constructor(ui, cat, title) { super(ui, title, cat); this.cat = cat; }
  render() {
    const g = this.game; this.fill(this.statusStrip());
    if (this.cat === 'family') this.body.append(el('button', { cls: 'link', on: { click: () => this.ui.openSheet('members') } }, '👨‍👩‍👧 우리 가족 보기 ›'));
    if (this.cat === 'work') {
      const n = g.career.next; const j = g.career.job; const perf = Math.round(g.stats.get('perf'));
      this.body.append(el('div', { cls: 'jobbox' }, el('b', {}, j.name), el('small', { cls: 'pos' }, '장점 · ' + j.plus), el('small', { cls: 'neg' }, '위험 · ' + j.minus)),
        el('div', { cls: 'goalrow' }, el('div', { cls: 'gr-top' }, el('span', {}, n ? `${n.title} 승진` : g.career.employed ? '더 오를 직급 없음' : '구직 중'), el('div', { cls: 'gb' }, el('i', { style: `width:${Math.min(100, Math.round(perf / 62 * 100))}%` })), el('em', {}, `성과 ${perf}/62`)),
          n && n.yearsLeft > 0 ? el('small', { cls: 'gr-next' }, `이 직급에서 최소 ${n.yearsLeft}년 더 일해야 심사 대상`) : null),
        el('p', { cls: 'note' }, `${g.career.title} · 월급 ${won(g.career.salary)} · 기술 ${Math.round(g.stats.get('skill'))}`));
    }
    for (const a of ACTIONS[this.cat].filter((x) => g.family.allows(x.need))) {
      const sub = [a.cost ? `비용 ${a.cost}만원` : '비용 없음', a.special === 'jobchange' && !g.career.employed ? '재취업 도전' : ''].filter(Boolean).join(' · ');
      const poor = a.cost && g.cash < a.cost;
      this.body.append(this.card(a.card, a.name, sub, chips(a.effect, g), '하기', () => this.act(g.doAction(this.cat, a.id)), g.time <= 0 || poor, this.noTime() || (poor ? '돈이 모자라요' : '')));
    }
  }
}

export class SideSheet extends GameSheet {
  #cat = 'body';
  constructor(...a) { super(...a); this.sheet.classList.add('tall'); }
  static PAY = { fixed: '고정형', per: '건당형', contract: '계약형', grow: '누적형', biz: '사업형' };
  render() {
    const g = this.game; this.fill(this.statusStrip());
    const a = g.trade.active;
    this.body.append(this.card('side_store', '장사 미니게임: 사입해서 팔기', a ? `${a.good.name} ${a.qty}개 판매 중 · ${Math.max(0, a.start + 3 - g.month)}개월 뒤 정산` : `시즌(3개월)마다 상품을 골라 사입 · 지금까지 ${g.trade.seasons}시즌 ${won(g.trade.total, { sign: true })}`, null, a ? '보기' : '열기', () => this.ui.openSheet('trade')));
    // 다음 달 성수기 예고: 미리 준비하게
    const nextMo = g.monthOfYear % 12 + 1;
    const hot = SIDEJOBS.filter((s) => (s.season?.[nextMo] || 1) >= 1.3).map((s) => s.name);
    const now = SIDEJOBS.filter((s) => (s.season?.[g.monthOfYear] || 1) >= 1.3).map((s) => s.name);
    this.body.append(el('p', { cls: 'news-line' }, `📰 이번 달 성수기: ${now.join(', ') || '없음'}${hot.length ? ` · 다음 달: ${hot.join(', ')}` : ''}`));
    this.body.append(el('div', { cls: 'seg cats' }, ...GIG_CATS.map((c) => el('button', { cls: 'btn' + (c.id === this.#cat ? ' primary' : ''), on: { click: () => { this.#cat = c.id; this.render(); } } }, c.name))));
    for (const s of SIDEJOBS.filter((x) => x.cat === this.#cat)) {
      const lock = g.side.lockReason(s, g); const lv = g.side.level(s.id); const done = g.side.worked(s.id);
      const season = g.side.seasonMult(s, g.monthOfYear); const syn = g.side.synergy(s, g); const bonus = g.career.job.gigBonus?.[s.id];
      const start = g.side.startCost(s);
      const sub = lock ? `🔒 ${lock}` : `${SideSheet.PAY[s.pay]} · 숙련 ${Math.floor(lv)} · 이번 달 예상 ${won(g.side.expect(s, g))}${s.pay === 'grow' ? ` (쌓이면 최대 ${won(Math.round(s.hi * g.econ.inflIndex))})` : ''}${start ? ` · 처음 준비 ${won(start)}` : ''}`;
      const tags = [season >= 1.2 ? el('span', { cls: 'chip up' }, `성수기 ×${season}`) : null, bonus ? el('span', { cls: 'chip up' }, `내 직업 +${Math.round((bonus - 1) * 100)}%`) : null,
        syn.mult > 1 ? el('span', { cls: 'chip up' }, syn.text) : null, s.pay === 'grow' ? el('span', { cls: 'chip' }, `구독·자료 ${Math.round(g.side.aud(s.id))}`) : null,
        s.risk ? el('span', { cls: 'chip down' }, '위험 있음') : null].filter(Boolean);
      const c = this.card(s.card, s.name, sub, [...chips({ health: s.health, stress: s.stress }), ...tags], done ? '완료' : '일하기', () => this.act(g.doSideJob(s.id)), !!lock || done || g.time <= 0, lock ? '' : done ? '' : this.noTime());
      if (!lock) c.querySelector('.card-info').append(el('small', { cls: 'tip' }, s.tip));
      this.body.append(c);
    }
  }
}

export class BizSheet extends GameSheet {
  constructor(...a) { super(...a); this.sheet.classList.add('tall'); }
  // 폐업 정산서를 먼저 보여 주고 확인을 받는다
  askClose(i) {
    const g = this.game; const s = g.biz.shops[i]; const st = s.settlement(g.econ.inflIndex);
    const lines = st.lines.map(([n, v]) => `<div class="row between"><span>${n}</span><b class="${v >= 0 ? 'pos' : 'neg'}">${v >= 0 ? '+' : '−'}${Math.abs(v).toLocaleString()}만</b></div>`).join('');
    this.ui.confirm(`<b>${s.spec.name} 폐업 정산</b><br><small>창업비 ${won(Math.round(s.spec.cost * g.econ.inflIndex))} · ${s.months}개월 운영</small><div class="settle">${lines}<div class="row between total"><span>돌려받는 돈</span><b>${won(st.total)}</b></div></div><small>폐업을 미룰수록 적자가 쌓이고, 너무 빨리 접으면 회복 기회를 놓쳐요.</small>`, '폐업하기', () => this.act(g.closeShop(i)));
  }
  shopCard(s, i) {
    const g = this.game; const c = s.crisisInfo;
    const meter = (name, v, bad) => el('div', { cls: 'smeter' }, el('small', {}, name), el('div', { cls: 'gb' }, el('i', { cls: bad ? 'warn' : '', style: `width:${Math.round(v)}%` })));
    return el('div', { cls: 'shopcard' + (c ? ' crisis' : '') },
      el('div', { cls: 'shop-top' }, img(s.spec.int, 'thumb'), el('div', { cls: 'grow' }, el('b', {}, s.spec.name), el('small', {}, `${s.months}개월째 · 지난달 `, el('b', { cls: s.last >= 0 ? 'pos' : 'neg' }, won(s.last, { sign: true })))),
        el('button', { cls: 'btn ghost', on: { click: () => this.askClose(i) } }, '폐업 정산')),
      c ? el('p', { cls: 'crisis-line' }, `⚠️ ${c.title} · ${c.left}개월 남음`) : null,
      el('div', { cls: 'smeters' }, meter('수요', s.demand, s.demand < 35), meter('평판', s.rep, s.rep < 30), meter('운영 효율', s.eff, s.eff < 35), meter('사장 피로', s.fatigue, s.fatigue > 70)),
      el('small', { cls: 'note' }, `운영자금 ${won(s.fund)}${s.runway != null ? ` · 지금 적자면 약 ${s.runway}개월 버팀` : ''}`));
  }
  render() {
    const g = this.game; this.fill(this.statusStrip());
    if (g.biz.count) {
      this.body.append(el('h4', {}, `운영 중 ${g.biz.count}곳`));
      this.body.append(this.card('biz_hq', '이번 달 가게 직접 관리', g.biz.managed ? '이번 달은 이미 챙겼어요' : '관리하면 이익·평판↑ (안 챙기면 60%, 무인 85%, 1인 서비스 30%)', chips({ stress: 3, health: -1 }), '관리', () => this.act(g.manageShops()), g.time <= 0 || g.biz.managed, this.noTime()));
      g.biz.shops.forEach((s, i) => this.body.append(this.shopCard(s, i)));
    }
    if (g.biz.debt > 0) {
      const li = g.biz.loanInfo(g.econ); const all = Math.ceil(li.balance);
      this.body.append(el('div', { cls: 'loanbox' }, el('b', {}, '창업 대출'),
        el('div', { cls: 'facts' }, el('div', {}, el('small', {}, '남은 대출'), el('b', {}, won(li.balance))), el('div', {}, el('small', {}, '매달 자동 상환'), el('b', {}, won(li.monthly))), el('div', {}, el('small', {}, '남은 기간'), el('b', {}, `${li.monthsLeft}개월`))),
        el('div', { cls: 'seg' }, el('button', { cls: 'btn', disabled: g.cash < 1 ? 'true' : null, on: { click: () => this.act(g.repayBizLoan(1000)) } }, '1,000만원 갚기'),
          el('button', { cls: 'btn', disabled: g.cash < all ? 'true' : null, on: { click: () => this.ui.confirm(`창업 대출 ${won(all)}을 모두 갚을까요?`, '모두 갚기', () => this.act(g.repayBizLoan(all))) } }, '모두 갚기'))));
    }
    this.body.append(el('h4', {}, '새로 창업하기'), el('p', { cls: 'note' }, '창업비의 30% 이상을 내 돈으로, 나머지는 창업 대출(5년). 업종마다 돈 버는 방식과 위기가 달라요. 개업은 행동을 쓰지 않아요.'));
    for (const b of BUSINESSES) {
      const q = g.shopQuote(b.id); const short = g.cash < q.own; const full = g.biz.count >= 3;
      const crises = b.crises.map((id) => BIZ_CRISES[id].title.split(' ').slice(0, 3).join(' ')).join(' · ');
      this.body.append(this.card(b.ext, b.name, `${b.desc}${b.fullTime ? ' · 회사 그만두고' : ' · 회사 다니며 가능'} · 창업비 ${won(q.cost)}`, [el('span', { cls: 'chip up' }, `평소 월 이익 약 ${Math.round(b.mu * g.econ.inflIndex)}만원`), el('span', { cls: 'chip down' }, `위기: ${crises}…`)], '개업',
        () => this.ui.confirm(`<b>${b.name}</b> 개업<br>창업비 ${won(q.cost)} 중 ${won(Math.min(g.cash, q.cost))}은 현금, 나머지는 대출이에요.${b.fullTime && g.career.employed ? '<br><b class="neg">이 가게는 회사를 그만두고 해야 해요. 월급이 끊겨요.</b>' : ''}`, '개업', () => this.act(g.openShop(b.id))), short || full, full ? '가게는 3곳까지' : short ? `내 돈 ${won(q.own - g.cash)} 더 필요해요` : ''));
    }
  }
}

// 장사 미니게임: 시즌 소식 → 상품 3개(정보 공개) → 수량 → 3개월 뒤 정산
export class TradeSheet extends GameSheet {
  #pick = null; #qty = 100;
  constructor(...a) { super(...a); this.sheet.classList.add('tall'); }
  open() { this.#pick = null; this.#qty = 100; super.open(); }
  render() {
    const g = this.game; const a = g.trade.active; this.fill(this.statusStrip());
    if (a) {
      this.body.append(el('div', { cls: 'jobbox' }, el('b', {}, `📦 ${a.good.name} ${a.qty}개 판매 중`), el('small', {}, `사입 ${won(a.cost)} · 판매가 개당 ${a.sell}만원 · ${Math.max(0, a.start + 3 - g.month)}개월 뒤 월말 정산에서 결과가 나와요.`)));
      return;
    }
    const list = g.trade.offer(g);
    this.body.append(el('p', { cls: 'news-line' }, '📰 ' + g.trade.constructor.news(g.monthOfYear, g.econ.phase.label)),
      el('p', { cls: 'note' }, '상품 하나를 골라 수량을 정하면 3개월 동안 팔아요. 남은 재고는 사는 값의 30%에 정리돼요. 같은 상품을 계속 팔면 경쟁자가 늘어요. 시작할 때 행동 1번.'));
    for (const o of list) {
      const on = this.#pick === o.id;
      this.body.append(el('button', { cls: 'tgood' + (on ? ' on' : ''), on: { click: () => { this.#pick = o.id; this.ui.sound.tap(); this.render(); } } }, img(o.icon, 'thumb'),
        el('div', { cls: 'grow' }, el('b', {}, o.name), el('small', {}, `사는 값 ${o.buy}만 → 예상 판매가 ${o.sell}만 · ${o.season}`),
          el('div', { cls: 'chips' }, el('span', { cls: 'chip ' + (o.demand === '낮음' ? 'down' : 'up') }, `수요 ${o.demand}(약 ${o.expect}개)`), el('span', { cls: 'chip ' + (o.risk === '낮음' ? 'up' : 'down') }, `재고 위험 ${o.risk}`)))));
    }
    const o = list.find((x) => x.id === this.#pick);
    if (o) {
      const cost = Math.round(o.buy * this.#qty);
      this.body.append(el('h4', {}, '몇 개 살까요?'),
        el('div', { cls: 'seg' }, ...[50, 100, 200, 400].map((q) => el('button', { cls: 'btn' + (this.#qty === q ? ' primary' : ''), on: { click: () => { this.#qty = q; this.render(); } } }, `${q}개`))),
        el('p', { cls: 'after' }, `사입 비용 ${won(cost)} · 다 팔리면 매출 ${won(Math.round(o.sell * this.#qty))}(수수료 ${Math.round(g.trade.fee * 100)}% 별도)`),
        el('button', { cls: 'btn primary big', disabled: g.cash < cost || g.time <= 0 ? 'true' : null, on: { click: () => this.act(g.startTrade(o.id, this.#qty)) } }, g.time <= 0 ? '이번 달 행동을 다 썼어요' : g.cash < cost ? '돈이 모자라요' : '사입하고 판매 시작'));
    }
  }
}

// 소비·버킷리스트: 돈을 벌어 사는 재미. 여행은 행동 1번, 나머지는 행동을 쓰지 않는다
export class LifeSheet extends GameSheet {
  #cat = '차';
  constructor(...a) { super(...a); this.sheet.classList.add('tall'); }
  render() {
    const g = this.game; this.fill(this.statusStrip()); const infl = g.econ.inflIndex;
    const r = g.retirementPreview();
    this.body.append(el('h4', {}, `버킷리스트 ${r.bucket.done.length} / ${BUCKET.length}`),
      el('div', { cls: 'bucket' }, ...BUCKET.map((b) => el('span', { cls: 'bk' + (r.bucket.done.includes(b.id) ? ' on' : '') }, (r.bucket.done.includes(b.id) ? '✓ ' : '') + b.name))),
      el('p', { cls: 'note' }, `추억 ${g.flags.mem || 0}개 · 해외여행 ${g.flags.abroad || 0}번 · 취미 ${g.flags.hobby || 0}단계. 60세 결산에서 6개 이상 이루면 ‘꿈·목표’ 점수를 가득 받아요.`));
    const owned = g.stuff.list;
    if (owned.length) {
      this.body.append(el('h4', {}, '가진 것'));
      owned.forEach((x) => this.body.append(this.card(x.item.art, x.item.name, `${x.value ? `지금 가치 ${won(Math.round(x.value))}` : '함께하는 중'}${x.item.upkeep ? ` · 매달 ${Math.round(x.item.upkeep * infl)}만원` : ''}`, null, x.value ? '팔기' : '', () => this.act(g.sellItem(x.id)), !x.value)));
    }
    const cats = [...new Set(LIFE_ITEMS.map((x) => x.cat))];
    this.body.append(el('div', { cls: 'seg cats' }, ...cats.map((c) => el('button', { cls: 'btn' + (c === this.#cat ? ' primary' : ''), on: { click: () => { this.#cat = c; this.render(); } } }, c))));
    for (const it of LIFE_ITEMS.filter((x) => x.cat === this.#cat)) {
      const price = g.itemPrice(it); const trip = !!it.trip;
      const blocked = it.need === 'parents' && !g.parents.alive ? '부모님이 계셔야 해요' : it.need === 'ownHome' && !g.housing.owned ? '내 집이 있어야 해요' : it.once && g.stuff.has(it.id) ? '이미 함께해요' : g.cash < price ? `${won(price - g.cash)} 더 필요해요` : trip && g.time <= 0 ? '이번 달 행동을 다 썼어요' : '';
      const sub = `${won(price)}${it.upkeep ? ` · 매달 ${Math.round(it.upkeep * infl)}만원` : ''}${it.subsidy ? ` · 가상 보조금 −${Math.round(it.subsidy * infl)}만 반영` : ''}${it.car ? ` · 해마다 가치 약 ${Math.round((it.dep || 0.12) * 100)}%↓${it.truck ? ' · 화물 부업' : it.ev ? ' · 배달 부업 연료비↓' : it.suv ? ' · 플리마켓·대여 유리' : ''}` : it.keep ? ` · 되팔면 ${Math.round(it.resale * 100)}%` : ''}${trip ? ' · 행동 1번' : ''}`;
      this.body.append(this.card(it.art, it.name, sub, chips(it.effect || {}), trip ? '다녀오기' : '사기', () => this.act(g.buyItem(it.id)), !!blocked, blocked));
    }
    this.body.append(el('p', { cls: 'note' }, '비싼 걸 많이 산다고 점수가 오르지는 않아요. 경험과 관계, 그리고 노후 준비 사이에서 균형을 잡아요.'));
  }
}

// 투자: 목록(상품별 작은 그래프) → 상세(큰 그래프·사기/팔기)
export class InvestSheet extends GameSheet {
  #detail = null; #mode = 'buy'; #amt = 0; #range = 12;
  constructor(...a) { super(...a); this.sheet.classList.add('tall'); }
  open() { this.#detail = null; this.#amt = 0; super.open(); }
  render() { this.body.scrollTop = 0; if (this.#detail) this.renderDetail(this.#detail); else this.renderList(); }
  renderList() {
    const g = this.game; const p = g.portfolio;
    const inv = p.list.reduce((s, h) => s + h.invested, 0); const val = p.value;
    this.fill(this.freeStrip(),
      el('div', { cls: 'sumcard' },
        el('div', {}, el('small', {}, '내 투자'), el('b', { cls: 'big-num' }, won(val)), el('span', { cls: val >= inv ? 'pos' : 'neg' }, inv > 0 ? `${won(val - inv, { sign: true })} (${pctText(val, inv)})` : '아직 투자한 상품이 없어요')),
        el('div', { cls: 'r' }, el('small', {}, '투자 가능 현금'), el('b', {}, won(Math.max(0, g.cash))))),
      el('p', { cls: 'econ' }, `📰 ${g.econ.phase.label} · 기준금리 ${(g.econ.rate * 100).toFixed(1)}% (가상)`),
      el('h4', {}, '상품을 눌러 그래프를 보고 사고팔아요'));
    for (const pr of PRODUCTS) {
      const h = p.get(pr.id); const ch = h.lastChange;
      this.body.append(el('button', { cls: 'pcard', on: { click: () => { this.#detail = pr.id; this.#mode = 'buy'; this.#amt = 0; this.ui.sound.tap(); this.render(); } } },
        img(pr.icon, 'picon'),
        el('div', { cls: 'pinfo' }, el('div', { cls: 'pname' }, el('b', {}, pr.name), el('span', { cls: 'risk r' + ['안정', '중간', '높음', '매우 높음'].indexOf(pr.risk) }, pr.risk)),
          el('small', {}, pr.desc), el('span', { cls: 'hold' + (h.value > 0 ? (h.value >= h.invested ? ' pos' : ' neg') : '') }, h.value > 0 ? `보유 ${won(h.value)} · ${pctText(h.value, h.invested)}` : '보유 없음')),
        el('div', { cls: 'pside' }, sparkline(h.priceHistory), el('span', { cls: ch >= 0 ? 'pos' : 'neg' }, `${arrow(ch)}${Math.abs(ch * 100).toFixed(1)}%`), el('small', {}, '이번 달')),
        el('span', { cls: 'chev' }, '›')));
    }
    this.body.append(el('h4', {}, '노후 준비: 연금'),
      el('p', { cls: 'note' }, `매달 납입 ${g.pension.monthly}만원 · 적립 ${won(g.pension.balance)} · 연말에 일부 세금 환급(가상)`),
      el('div', { cls: 'seg' }, ...[0, 30, 50, 100].map((v) => el('button', { cls: 'btn' + (g.pension.monthly === v ? ' primary' : ''), on: { click: () => this.act(g.setPension(v)) } }, v ? `월 ${v}만` : '안 함'))));
  }
  renderDetail(id) {
    const g = this.game; const pr = PRODUCTS.find((x) => x.id === id); const h = g.portfolio.get(id);
    const hist = h.priceHistory; const pts = this.#range ? hist.slice(-this.#range - 1) : hist; const ch = h.lastChange;
    const buy = this.#mode === 'buy';
    const limit = buy ? Math.max(0, Math.floor(g.cash)) : h.value;
    this.#amt = Math.min(this.#amt, limit);
    const set = (v) => { this.#amt = Math.max(0, Math.min(limit, v)); this.ui.sound.tap(); this.render(); };
    const chip = (t, fn) => el('button', { cls: 'btn amt-chip', disabled: limit <= 0 ? 'true' : null, on: { click: fn } }, t);
    const after = buy ? `거래 후 현금 ${won(g.cash - this.#amt)}` : `받는 돈 약 ${won(this.#amt * 0.997)} · 거래 후 현금 ${won(g.cash + this.#amt * 0.997)}`;
    const doTrade = () => { const res = buy ? g.buy(id, Math.round(this.#amt)) : g.sell(id, this.#amt >= h.value - 0.5 ? h.value : this.#amt); this.#amt = 0; this.act(res); };
    const months = pts.length - 1;
    this.fill(
      el('button', { cls: 'back', on: { click: () => { this.#detail = null; this.#amt = 0; this.render(); } } }, '‹ 상품 목록'),
      el('div', { cls: 'dhead' }, img(pr.icon, 'picon'), el('div', {}, el('div', { cls: 'pname' }, el('b', {}, pr.name), el('span', { cls: 'risk r' + ['안정', '중간', '높음', '매우 높음'].indexOf(pr.risk) }, pr.risk)), el('small', {}, pr.desc))),
      el('div', { cls: 'price' }, el('b', {}, h.price.toFixed(1)), el('span', { cls: ch >= 0 ? 'pos' : 'neg' }, `${arrow(ch)}${Math.abs(ch * 100).toFixed(1)}% 이번 달`), el('small', {}, '가격 지수 · 시작 100 (가상)')),
      hist.length > 1 ? lineChart(pts, { fmt: (v) => v.toFixed(1), startLabel: `${months}개월 전`, endLabel: '이번 달' }) : el('div', { cls: 'chart-empty' }, '다음 달부터 가격이 기록돼요'),
      hist.length > 13 ? el('div', { cls: 'seg range' }, ...[[12, '12개월'], [0, '전체']].map(([v, t]) => el('button', { cls: 'btn' + (this.#range === v ? ' primary' : ''), on: { click: () => { this.#range = v; this.render(); } } }, t))) : null,
      el('div', { cls: 'holdbox' },
        el('div', {}, el('small', {}, '넣은 돈'), el('b', {}, won(h.invested))),
        el('div', {}, el('small', {}, '지금 가치'), el('b', {}, won(h.value))),
        el('div', {}, el('small', {}, '손익'), el('b', { cls: h.value >= h.invested ? 'pos' : 'neg' }, h.invested > 0 ? `${won(h.value - h.invested, { sign: true })}` : '−'))),
      el('div', { cls: 'seg mode' }, el('button', { cls: 'btn' + (buy ? ' buy' : ''), on: { click: () => { this.#mode = 'buy'; this.#amt = 0; this.render(); } } }, '사기'),
        el('button', { cls: 'btn' + (!buy ? ' sell' : ''), on: { click: () => { this.#mode = 'sell'; this.#amt = 0; this.render(); } } }, '팔기')),
      el('div', { cls: 'amt' }, el('small', {}, buy ? `살 금액 (최대 ${won(limit)})` : `팔 금액 (보유 ${won(h.value)})`), el('b', {}, won(this.#amt))),
      el('div', { cls: 'amt-chips' }, chip('+100만', () => set(this.#amt + 100)), chip('+500만', () => set(this.#amt + 500)), chip('+1000만', () => set(this.#amt + 1000)),
        chip('25%', () => set(limit * 0.25)), chip('50%', () => set(limit * 0.5)), chip(buy ? '최대' : '전부', () => set(limit))),
      el('p', { cls: 'after' }, after, el('button', { cls: 'link', on: { click: () => set(0) } }, '지우기')),
      el('button', { cls: 'btn big ' + (buy ? 'buy' : 'sell'), disabled: this.#amt < 1 ? 'true' : null, on: { click: doTrade } }, this.#amt < 1 ? '금액을 골라 주세요' : `${won(this.#amt)} ${buy ? '사기' : '팔기'}`),
      el('p', { cls: 'note center' }, '행동을 쓰지 않아요 · 사고팔 때 0.3% 비용'));
  }
}

// 집·부동산: 지금 집 → 옮길 집(큰 그림·모은 비율) → 임대용
export class EstateSheet extends GameSheet {
  constructor(...a) { super(...a); this.sheet.classList.add('tall'); }
  progress(need, cash) {
    if (need <= cash) return null; const r = Math.max(0, Math.min(1, cash / need));
    return el('div', { cls: 'goalbar' }, el('div', { cls: 'gb' }, el('i', { style: `width:${Math.round(r * 100)}%` })), el('small', {}, `모은 돈 ${Math.round(r * 100)}% · ${won(need - cash)} 더 필요`));
  }
  render() {
    const g = this.game; const h = g.housing; const cash = Math.max(0, g.cash);
    const fact = (k, v) => el('div', {}, el('small', {}, k), el('b', {}, v));
    const infl = g.econ.inflIndex; const nowFacts = h.owned ? [fact('시세', won(h.value)), fact('대출 잔액', won(h.loan.balance))] : [fact('보증금', won(h.deposit)), h.home.rent ? fact('월세', `${h.monthlyRent(infl)}만원`) : fact('전세대출', won(h.loan.balance))];
    this.fill(this.freeStrip(),
      el('div', { cls: 'hcard now' }, el('div', { cls: 'himg' }, img(h.home.bg, ''), el('span', { cls: 'htag' }, '지금 사는 집')),
        el('div', { cls: 'hbody' }, el('b', { cls: 'hname' }, h.home.name), el('div', { cls: 'facts' }, ...nowFacts),
          h.loan.balance > 0 ? el('button', { cls: 'btn', on: { click: () => this.act(g.repayLoan(1000)) } }, '대출 1,000만원 미리 갚기') : null)),
      el('h4', {}, '이사하기'), el('p', { cls: 'note' }, '집을 사면 집값의 60%까지 대출. 매달 갚는 돈이 소득의 40%를 넘으면 은행이 거절해요(가상).'));
    const income = g.monthlyIncomeEst();
    for (const t of HOMES.filter((x) => x.pick && x.id !== h.home.id)) {
      const q = g.homeQuote(t.id); const need = Math.max(0, q.cashNeed);
      const facts = t.price ? [fact('집값', won(q.price)), fact('대출', won(q.loan)), fact('월 상환', `${q.monthly}만원`)] : [fact('보증금', won(q.deposit)), t.rent ? fact('월세', `${Math.round(t.rent * infl)}만원`) : fact('전세대출', won(q.loan))];
      const loanBad = q.monthly > income * 0.4 && q.loan > 0;
      const ok = need <= g.cash && !loanBad;
      this.body.append(el('div', { cls: 'hcard' + (ok ? '' : ' wait') },
        el('div', { cls: 'himg' }, img(t.bg, '')),
        el('div', { cls: 'hbody' }, el('b', { cls: 'hname' }, t.name), el('div', { cls: 'facts' }, ...facts),
          el('div', { cls: 'need' }, q.cashNeed < 0 ? el('span', {}, `이사하면 ${won(-q.cashNeed)}을 돌려받아요`) : el('span', {}, '필요 현금 ', el('b', {}, won(need)))),
          this.progress(need, cash), loanBad ? el('small', { cls: 'why' }, `대출 심사 탈락 예상: 월 상환이 소득(${won(income)})의 40%를 넘어요`) : null,
          el('button', { cls: 'btn primary wide', disabled: ok ? null : 'true', on: { click: () => this.ui.confirm(`<b>${t.name}</b>(으)로 이사할까요?`, '이사', () => this.act(g.moveHome(t.id))) } }, ok ? '이사하기' : '아직 못 가요'))));
    }
    if (!FEATURES.rentals) return;
    this.body.append(el('h4', {}, '임대용 부동산'), el('p', { cls: 'note' }, '대출 50%로 사서 매달 임대료를 받아요.'));
    g.rentals.list.forEach((r, i) => this.body.append(el('div', { cls: 'row line' }, img(r.spec.icon, 'thumb'), el('span', { cls: 'grow' }, `${r.spec.name} · 시세 ${won(r.value)}`), el('button', { cls: 'btn ghost', on: { click: () => this.ui.confirm(`${r.spec.name}을(를) 팔까요?`, '팔기', () => this.act(g.sellRental(i))) } }, '팔기'))));
    for (const r of RENTALS) {
      const price = Math.round(r.price * g.econ.reIndex); const need = Math.round(price * 0.525);
      const c = this.card(r.icon, r.name, `가격 ${won(price)} · 필요 현금 ${won(need)}`, [el('span', { cls: 'chip up' }, `월 임대료 약 ${Math.round(price * r.yieldM)}만원`)], '사기', () => this.act(g.buyRental(r.id)), need > g.cash);
      const pb = this.progress(need, cash); if (pb) c.querySelector('.card-info').append(pb);
      this.body.append(c);
    }
  }
}

// 내 자산: 큰 순자산 + 시작부터 그래프 + 자산 구성 막대
const PARTS = [['현금', '#71977C'], ['투자', '#607D96'], ['연금', '#8B859D'], ['집·보증금', '#D6AF60'], ['임대 부동산', '#967A65'], ['가게', '#BF7068']];
export class AssetSheet extends GameSheet {
  constructor(...a) { super(...a); this.sheet.classList.add('tall'); }
  render() {
    const g = this.game; const s = { net: g.netWorth, passive: g.passiveIncome, satisfaction: g.stats.satisfaction }; const start = g.startNet; const diff = s.net - start;
    const vals = [Math.max(0, g.cash), g.portfolio.value, g.pension.balance, g.housing.value + g.housing.deposit, g.rentals.value, g.biz.value];
    const total = vals.reduce((a, b) => a + b, 0) || 1;
    const series = g.netSeries;
    this.fill(
      el('div', { cls: 'sumcard' }, el('div', {}, el('small', {}, '내 순자산'), el('b', { cls: 'big-num' }, won(s.net)), el('span', { cls: diff >= 0 ? 'pos' : 'neg' }, `시작 대비 ${won(diff, { sign: true })}${start > 0 ? ` (${pctText(s.net, start)})` : ''}`))),
      lineChart(series, { startLabel: `${g.startAge}세 시작`, endLabel: `${g.age}세 ${g.monthOfYear}월` }),
      series.length < 2 ? el('p', { cls: 'note center' }, '오늘이 첫날이에요. 한 달을 보내면 자산 변화가 기록돼요.') : null,
      el('div', { cls: 'tiles' },
        el('div', {}, el('small', {}, '일하지 않아도 들어오는 돈'), el('b', {}, `월 ${won(s.passive)}`)),
        el('div', {}, el('small', {}, '삶의 만족'), el('b', {}, `${Math.round(s.satisfaction)} / 100`))),
      el('h4', {}, '자산 구성'),
      el('div', { cls: 'stack' }, ...vals.map((v, i) => (v > 0 ? el('i', { style: `width:${(v / total) * 100}%;background:${PARTS[i][1]}` }) : null))),
      ...vals.map((v, i) => el('div', { cls: 'row between legend' }, el('span', {}, el('i', { cls: 'ldot', style: `background:${PARTS[i][1]}` }), PARTS[i][0]), el('b', {}, won(v), el('small', {}, ` ${Math.round((v / total) * 100)}%`)))),
      ...[...g.loans.list.map((d) => [d.name, d.bal]), ['집 대출', g.housing.loan.balance], ['임대 부동산 대출', g.rentals.debt], ['창업 대출', g.biz.debt]].filter(([, v]) => v > 0).map(([n, v]) => el('div', { cls: 'row between legend' }, el('span', {}, n), el('b', { cls: 'neg' }, '−' + won(v)))),
      g.debt > 0 ? null : el('div', { cls: 'row between legend' }, el('span', {}, '빚'), el('b', {}, '0원')),
      el('div', { cls: 'row between total' }, el('span', {}, '가진 것 − 빚 = 순자산'), el('b', {}, won(s.net))),
      g.loans.balance > 0 ? el('div', { cls: 'seg' }, el('button', { cls: 'btn', disabled: g.cash < 1 ? 'true' : null, on: { click: () => this.act(g.repayPersonal(500)) } }, '빚 500만원 미리 갚기'),
        el('button', { cls: 'btn', disabled: g.cash < g.loans.balance ? 'true' : null, on: { click: () => this.ui.confirm(`남은 빚 ${won(g.loans.balance)}을 모두 갚을까요?`, '모두 갚기', () => this.act(g.repayPersonal(Math.ceil(g.loans.balance)))) } }, '모두 갚기')) : null,
      this.retireBox(g));
  }
  // 60세 노후 준비 미리보기(가상 계산)
  retireBox(g) {
    const r = g.retirementPreview(); const pct = Math.round(Math.min(1.5, r.effective) * 100);
    return el('div', { cls: 'retire-box' }, el('b', {}, '🧓 지금 그대로 60세가 된다면'),
      el('div', { cls: 'gb' }, el('i', { style: `width:${Math.min(100, pct)}%` })),
      el('small', {}, `노후 생활비 충당 ${pct}% · 65세부터 월 ${won(r.after65)} (필요 ${won(r.need)})`),
      el('small', { cls: 'note' }, '가상 공적연금은 일한 해마다 쌓이고 65세부터 받아요. 개인연금·주택연금·가게 수입도 더해져요.'));
  }
}

export class FamilySheet extends GameSheet {
  render() {
    const g = this.game; const f = g.family; const sp = g.spouse;
    const member = (art, name, sub) => el('div', { cls: 'row member' }, img(art, 'thumb face-thumb'), el('div', {}, el('b', {}, name), el('small', {}, sub)));
    this.fill(el('p', { cls: 'note' }, `${familyLabel(f)} · ${statName(g, 'family')} ${Math.round(g.stats.get('family'))}점 — 낮아지면 갈등·외로움 사건이 생겨요.`),
      member(`${g.hero}_neutral`, `${g.name} (나, ${g.age}세)`, `${g.career.title} · 월급 ${won(g.career.salary)}`));
    if (sp) this.body.append(member(`${sp.art}_neutral`, `${sp.title} ${sp.name}`, f.dualIncome ? '직장 다님(맞벌이)' : '집안일·육아 담당'));
    f.kids.forEach((k) => this.body.append(member(f.kidArt(k), `${k.id === 'son' ? '아들' : '딸'} ${k.name} (${k.age}세)`, k.age < 7 ? '어린이집·유치원' : k.age < 13 ? '초등학생' : k.age < 19 ? '중·고등학생' : k.age < 25 ? '대학생' : k.out ? '독립함' : '사회인(같이 삶)')));
    if (!sp) this.body.append(el('p', { cls: 'note' }, f.dates >= 2 ? '요즘 만나는 사람이 있다. 곧 좋은 소식이 있을지도?' : '‘소개팅·새로운 만남’을 하면 결혼할 기회가 생겨요(선택은 자유).'));
    this.body.append(el('h4', {}, '곁에 있는 사람들'));
    g.people.list.forEach((x) => this.body.append(member(x.info.art + '_face', x.label, `친밀 ${Math.round(x.close)} · 믿음 ${Math.round(x.trust)} · 형편 ${x.fortuneText}${x.loan ? ` · 빌려준 돈 ${won(x.loan.amt)}` : ''}${x.guar ? ' · 보증 서 줌' : ''}`)));
    const pa = g.parents;
    this.body.append(member(pa.art, '부모님', pa.alive ? `형편 ${pa.info.name} · 건강 ${Math.round(pa.health)}${pa.needsCare ? ' · 돌봄 필요' : ''}` : '하늘에서 지켜보고 계신다'));
    this.body.append(el('p', { cls: 'note' }, `이번 달 생활비 약 ${won(g.living)} · 교육비 ${won(f.eduCost(g.econ.inflIndex))}${g.burden ? ` · ${g.origin.burden.name} ${won(g.burden)}` : ''}`));
  }
}
