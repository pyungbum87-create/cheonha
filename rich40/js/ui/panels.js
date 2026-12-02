// 행동 패널들: 모두 Sheet를 물려받아 render()만 다르게 그린다(다형성)
import { el, img, Sheet } from './kit.js';
import { won } from '../core/core.js';
import { ACTIONS, SIDEJOBS, BUSINESSES, PRODUCTS, HOMES, RENTALS } from '../data.js';

const STAT_NAMES = { health: '건강', stress: '스트레스', family: '가족', skill: '기술', perf: '성과' };
export const statName = (g, k) => (k === 'family' ? (g.family.married ? '가족' : '관계') : STAT_NAMES[k]);
export const familyLabel = (f) => (f.married ? `기혼 · ${f.kids.length ? `아이 ${f.kids.length}` : '아이 없음'}` : '미혼 1인 가구');
const chips = (effect = {}, g = null) => Object.entries(effect).map(([k, v]) => el('span', { cls: 'chip ' + ((k === 'stress' ? -v : v) > 0 ? 'up' : 'down') }, `${g ? statName(g, k) : STAT_NAMES[k]} ${v > 0 ? '+' : ''}${v}`));

// 메뉴를 처음 열 때 한 번 보여 주는 설명
const HINTS = {
  work: '일을 하면 <b>성과</b>가 쌓여 연말에 승진·연봉이 올라요. <b>기술</b>이 높으면 이직·강의 부업·창업이 유리해요. 야근은 돈 대신 건강과 가족을 깎아요.',
  side: '부업은 월급 말고 버는 돈. 같은 부업을 꾸준히 하면 레벨이 올라 수입이 커져요.',
  invest: '<b>행동을 쓰지 않아요.</b> 남는 현금을 넣어 두면 매달 경기에 따라 오르내려요. 안전한 것(예금·채권)과 흔들리는 것(주식·코인)을 섞어 보세요. 모든 수치는 가상이에요.',
  estate: '<b>행동을 쓰지 않아요.</b> 월세 → 전세 → 내 집으로 옮길 수 있어요. 집을 사면 대출을 쓰고, 매달 갚는 돈이 소득의 40%를 넘으면 은행이 거절해요.',
  biz: '창업비의 30%만 있으면 나머지는 창업 대출로 열 수 있어요. 매달 <b>직접 관리</b>(행동 1번)하면 이익이 커지고, 망할 위험도 있어요.',
  family: '가족(관계) 수치는 두 달 넘게 챙기지 않으면 줄어요. 낮아지면 갈등·외로움 사건이 생겨요.',
  health: '건강이 낮으면 병원비 사건, 스트레스가 높으면 번아웃이 와요. 건강이 0이 되면 게임이 끝나요.',
  money: '고정비를 줄이면 1년 동안 생활비가 8% 줄어요. 작은 절약이 10년 동안 크게 쌓여요.',
  assets: '<b>순자산</b> = 가진 것 전부 − 빚. 그래프는 매달 순자산 변화예요.',
  members: '가족 한 사람 한 사람의 나이와 상황이에요. 아이는 해마다 자라요.',
};

class GameSheet extends Sheet {
  constructor(ui, title, key) { super(ui.root, title); this.ui = ui; this.key = key; }
  get game() { return this.ui.game; }
  act(res) { this.refresh(); this.ui.acted(res); }
  open() {
    super.open(); this.ui.sheetOpened(this.key);
    const p = this.ui.platform;
    if (HINTS[this.key] && !p.load('hint_' + this.key)) {
      const h = el('div', { cls: 'hint' }, el('p', { html: HINTS[this.key] }), el('button', { cls: 'btn', on: { click: () => { h.remove(); p.save('hint_' + this.key, 1); } } }, '알겠어요'));
      this.sheet.insertBefore(h, this.body);
    }
  }
  timeNote() { return el('p', { cls: 'note' }, `이번 달 남은 시간 ${'●'.repeat(this.game.time)}${'○'.repeat(3 - this.game.time)} · 현금 ${won(this.game.cash)}`); }
  card(art, title, sub, chipsArr, btnText, onClick, disabled = false) {
    return el('div', { cls: 'card' + (disabled ? ' off' : '') }, img(art, 'card-art'),
      el('div', { cls: 'card-info' }, el('b', {}, title), sub ? el('small', {}, sub) : null, el('div', { cls: 'chips' }, chipsArr || [])),
      el('button', { cls: 'btn primary', disabled: disabled ? 'true' : null, on: { click: onClick } }, btnText));
  }
}

// 직장·가족·건강·돈 관리: 데이터(ACTIONS)만 바꿔 같은 패널을 쓴다
export class ActionSheet extends GameSheet {
  constructor(ui, cat, title) { super(ui, title, cat); this.cat = cat; }
  render() {
    const g = this.game; this.body.replaceChildren(this.timeNote());
    if (this.cat === 'work') this.body.append(el('p', { cls: 'note' }, `${g.career.title} · 월급 ${won(g.career.salary)} · 성과 ${Math.round(g.stats.get('perf'))} · 기술 ${Math.round(g.stats.get('skill'))}`));
    for (const a of ACTIONS[this.cat].filter((x) => g.family.allows(x.need))) {
      const sub = a.cost ? `비용 ${a.cost}만원` : (a.special === 'jobchange' && !g.career.employed ? '재취업 도전' : '');
      this.body.append(this.card(a.card, a.name, sub, chips(a.effect, g), '하기', () => this.act(g.doAction(this.cat, a.id)), g.time <= 0));
    }
  }
}

export class SideSheet extends GameSheet {
  render() {
    const g = this.game; this.body.replaceChildren(this.timeNote(), el('p', { cls: 'note' }, '부업은 한 달에 시간 1칸. 꾸준히 하면 수입이 커지고, 쉬면 조금씩 줄어든다.'));
    for (const s of SIDEJOBS) {
      const lock = !g.side.canDo(s, g.stats);
      const sub = lock ? `기술 ${s.needSkill} 필요` : `레벨 ${Math.floor(g.side.level(s.id))} · 이번 달 ${g.side.income(s)}만원${g.side.needsSeed(s) ? ` · 첫 재고 ${s.seed}만원` : ''}`;
      this.body.append(this.card(s.card, s.name, sub, chips({ health: s.health, stress: s.stress }), '일하기', () => this.act(g.doSideJob(s.id)), lock || g.time <= 0));
    }
  }
}

export class BizSheet extends GameSheet {
  render() {
    const g = this.game; this.body.replaceChildren(this.timeNote());
    if (g.biz.count) {
      this.body.append(el('h4', {}, `운영 중 ${g.biz.count}곳` + (g.biz.debt ? ` · 창업 대출 ${won(g.biz.debt)}` : '')));
      this.body.append(this.card('biz_hq', '이번 달 가게 직접 관리', '시간 1칸 · 관리하면 이익 100%, 안 하면 60%', chips({ stress: 3, health: -1 }), '관리', () => this.act(g.manageShops()), g.time <= 0));
      g.biz.shops.forEach((s, i) => this.body.append(el('div', { cls: 'row' }, img(s.spec.int, 'thumb'), el('span', {}, `${s.spec.name} · ${s.months}개월째`), el('button', { cls: 'btn ghost', on: { click: () => this.act(g.closeShop(i)) } }, '폐업'))));
    }
    this.body.append(el('h4', {}, '새로 창업하기 (자기 자금 30% 이상, 나머지 창업 대출)'));
    for (const b of BUSINESSES) {
      this.body.append(this.card(b.ext, b.name, `창업비 ${won(b.cost)} · 평균 월 이익 ${b.mu}만원 · 실패 위험 있음`, [], '개업', () => this.act(g.openShop(b.id)), g.cash < b.cost * 0.3));
    }
  }
}

export class InvestSheet extends GameSheet {
  render() {
    const g = this.game; const p = g.portfolio;
    this.body.replaceChildren(el('p', { cls: 'free-note' }, '⏱ 행동을 쓰지 않아요'), el('p', { cls: 'note' }, `현금 ${won(g.cash)} · 투자 ${won(p.value)} · 경기: ${g.econ.phase.label} · 기준금리 ${(g.econ.rate * 100).toFixed(1)}%(가상)`));
    for (const pr of PRODUCTS) {
      const h = p.get(pr.id); const pct = h.invested > 0 ? ((h.value / h.invested - 1) * 100).toFixed(1) : '0.0';
      this.body.append(el('div', { cls: 'inv' }, img(pr.icon, 'icon'),
        el('div', { cls: 'card-info' }, el('b', {}, pr.name), el('small', {}, pr.desc), el('small', { cls: Number(pct) >= 0 ? 'pos' : 'neg' }, `평가 ${won(h.value)} (${pct}%)`)),
        el('div', { cls: 'inv-btns' },
          el('button', { cls: 'btn', on: { click: () => this.act(g.buy(pr.id, 100)) } }, '+100만'),
          el('button', { cls: 'btn', on: { click: () => this.act(g.buy(pr.id, 1000)) } }, '+1000만'),
          el('button', { cls: 'btn ghost', on: { click: () => this.act(g.sell(pr.id, h.value)) } }, '전부 팔기'))));
    }
    this.body.append(el('h4', {}, `노후 준비: 연금 납입 (현재 월 ${g.pension.monthly}만원 · 적립 ${won(g.pension.balance)})`),
      el('div', { cls: 'seg' }, ...[0, 30, 50, 100].map((v) => el('button', { cls: 'btn' + (g.pension.monthly === v ? ' primary' : ''), on: { click: () => this.act(g.setPension(v)) } }, v ? `${v}만` : '안 함'))),
      el('p', { cls: 'note' }, '사고팔 때 0.3% 비용. 연금은 연말에 일부 세금 환급(가상 수치).'));
  }
}

export class EstateSheet extends GameSheet {
  render() {
    const g = this.game; const h = g.housing;
    this.body.replaceChildren(el('p', { cls: 'free-note' }, '⏱ 행동을 쓰지 않아요'), el('div', { cls: 'row big' }, img(h.home.bg, 'thumb tall'), el('div', {}, el('b', {}, `지금 집: ${h.home.name}`),
      el('small', {}, h.owned ? `시세 ${won(h.value)} · 대출 ${won(h.loan.balance)}` : `보증금 ${won(h.deposit)}${h.home.rent ? ` · 월세 ${h.home.rent}만원` : ''}${h.loan.balance ? ` · 전세대출 ${won(h.loan.balance)}` : ''}`))));
    if (h.loan.balance > 0) this.body.append(el('button', { cls: 'btn', on: { click: () => this.act(g.repayLoan(1000)) } }, '대출 1000만원 미리 갚기'));
    this.body.append(el('h4', {}, '이사하기 (집을 사면 대출 60%까지, 상환액이 소득 40% 넘으면 거절)'));
    for (const t of HOMES.filter((x) => x.id !== h.home.id)) {
      const q = g.homeQuote(t.id);
      const sub = (t.price ? `집값 ${won(q.price)} · 대출 ${won(q.loan)} · 월 상환 ${q.monthly}만원` : `보증금 ${won(t.deposit)}${t.rent ? ` · 월세 ${t.rent}만원` : q.loan ? ` · 전세대출 ${won(q.loan)}` : ''}`) + ` · 필요 현금 ${won(Math.max(0, q.cashNeed))}`;
      this.body.append(this.card(t.bg, t.name, sub, [], '이사', () => this.act(g.moveHome(t.id)), q.cashNeed > g.cash));
    }
    this.body.append(el('h4', {}, '임대용 부동산 (대출 50%)'));
    g.rentals.list.forEach((r, i) => this.body.append(el('div', { cls: 'row' }, img(r.spec.icon, 'thumb'), el('span', {}, `${r.spec.name} · 시세 ${won(r.value)}`), el('button', { cls: 'btn ghost', on: { click: () => this.act(g.sellRental(i)) } }, '팔기'))));
    for (const r of RENTALS) {
      const price = Math.round(r.price * g.econ.reIndex); const need = Math.round(price * 0.525);
      this.body.append(this.card(r.icon, r.name, `가격 ${won(price)} · 필요 현금 ${won(need)} · 월 임대료 약 ${Math.round(price * r.yieldM)}만원`, [], '사기', () => this.act(g.buyRental(r.id)), need > g.cash));
    }
  }
}

export class AssetSheet extends GameSheet {
  render() {
    const g = this.game; const s = g.summary();
    const rows = [['현금', g.cash], ['투자', g.portfolio.value], ['연금', g.pension.balance], ['집', g.housing.value + g.housing.deposit], ['임대 부동산', g.rentals.value], ['가게(평가)', g.biz.value], ['빚', -g.debt]];
    this.body.replaceChildren(el('h3', {}, `순자산 ${won(s.net)}`), el('p', { cls: 'note' }, `일하지 않아도 들어오는 돈(월) ${won(s.passive)} · 삶의 만족 ${s.satisfaction}`),
      ...rows.map(([n, v]) => el('div', { cls: 'row between' }, el('span', {}, n), el('b', { cls: v < 0 ? 'neg' : '' }, won(v)))),
      this.chart(g.history));
  }
  chart(hist) {
    const c = el('canvas', { width: 640, height: 220, cls: 'chart' });
    const x = c.getContext('2d'); if (hist.length < 2) return c;
    const max = Math.max(...hist, 1), min = Math.min(...hist, 0);
    x.strokeStyle = '#71977C'; x.lineWidth = 4; x.beginPath();
    hist.forEach((v, i) => { const px = (i / (hist.length - 1)) * 620 + 10, py = 210 - ((v - min) / (max - min || 1)) * 190; i ? x.lineTo(px, py) : x.moveTo(px, py); });
    x.stroke(); return c;
  }
}

export class FamilySheet extends GameSheet {
  render() {
    const g = this.game; const f = g.family; const sp = g.spouse;
    const member = (art, name, sub) => el('div', { cls: 'row member' }, img(art, 'thumb face-thumb'), el('div', {}, el('b', {}, name), el('small', {}, sub)));
    this.body.replaceChildren(el('p', { cls: 'note' }, `${familyLabel(f)} · ${statName(g, 'family')} ${Math.round(g.stats.get('family'))}점 — 낮아지면 갈등·외로움 사건이 생겨요.`),
      member(`${g.gender}_neutral`, `${g.name} (나, ${g.age}세)`, `${g.career.title} · 월급 ${won(g.career.salary)}`));
    if (sp) this.body.append(member(`${sp.art}_neutral`, `${sp.title} ${sp.name}`, f.dualIncome ? '직장 다님(맞벌이)' : '집안일·육아 담당'));
    f.kids.forEach((k) => this.body.append(member(f.kidArt(k), `${k.id === 'son' ? '아들' : '딸'} ${k.name} (${k.age}세)`, k.age < 7 ? '어린이집·유치원' : k.age < 13 ? '초등학생' : k.age < 19 ? '중·고등학생' : k.age < 25 ? '대학생' : '사회인')));
    if (!sp) this.body.append(el('p', { cls: 'note' }, f.dates >= 2 ? '요즘 만나는 사람이 있다. 곧 좋은 소식이 있을지도?' : '‘소개팅·새로운 만남’을 하면 결혼할 기회가 생겨요(선택은 자유).'));
    this.body.append(el('p', { cls: 'note' }, `이번 달 생활비 약 ${won(f.livingCost(g.econ.inflIndex))} · 교육비 ${won(f.eduCost(g.econ.inflIndex))}`));
  }
}
