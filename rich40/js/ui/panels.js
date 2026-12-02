// 행동 패널들: 모두 Sheet를 물려받아 render()만 다르게 그린다(다형성)
import { el, img, Sheet } from './kit.js';
import { won } from '../core/core.js';
import { ACTIONS, SIDEJOBS, BUSINESSES, PRODUCTS, HOMES, RENTALS } from '../data.js';

const STAT_NAMES = { health: '건강', stress: '스트레스', family: '가족', skill: '기술', perf: '성과' };
const chips = (effect = {}) => Object.entries(effect).map(([k, v]) => el('span', { cls: 'chip ' + ((k === 'stress' ? -v : v) > 0 ? 'up' : 'down') }, `${STAT_NAMES[k]} ${v > 0 ? '+' : ''}${v}`));

class GameSheet extends Sheet {
  constructor(ui, title) { super(ui.root, title); this.ui = ui; }
  get game() { return this.ui.game; }
  act(res) { this.ui.toast.show(res.msg, res.ok); this.refresh(); this.ui.refresh(); }
  timeNote() { return el('p', { cls: 'note' }, `이번 달 남은 시간 ${'●'.repeat(this.game.time)}${'○'.repeat(3 - this.game.time)} · 현금 ${won(this.game.cash)}`); }
  card(art, title, sub, chipsArr, btnText, onClick, disabled = false) {
    return el('div', { cls: 'card' + (disabled ? ' off' : '') }, img(art, 'card-art'),
      el('div', { cls: 'card-info' }, el('b', {}, title), sub ? el('small', {}, sub) : null, el('div', { cls: 'chips' }, chipsArr || [])),
      el('button', { cls: 'btn primary', disabled: disabled ? 'true' : null, on: { click: onClick } }, btnText));
  }
}

// 직장·가족·건강·돈 관리: 데이터(ACTIONS)만 바꿔 같은 패널을 쓴다
export class ActionSheet extends GameSheet {
  constructor(ui, cat, title) { super(ui, title); this.cat = cat; }
  render() {
    const g = this.game; this.body.replaceChildren(this.timeNote());
    if (this.cat === 'work') this.body.append(el('p', { cls: 'note' }, `${g.career.title} · 월급 ${won(g.career.salary)} · 성과 ${Math.round(g.stats.get('perf'))} · 기술 ${Math.round(g.stats.get('skill'))}`));
    for (const a of ACTIONS[this.cat]) {
      const sub = a.cost ? `비용 ${a.cost}만원` : (a.special === 'jobchange' && !g.career.employed ? '재취업 도전' : '');
      this.body.append(this.card(a.card, a.name, sub, chips(a.effect), '하기', () => this.act(g.doAction(this.cat, a.id)), g.time <= 0));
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
    this.body.replaceChildren(el('p', { cls: 'note' }, `현금 ${won(g.cash)} · 투자 ${won(p.value)} · 경기: ${g.econ.phase.label} · 기준금리 ${(g.econ.rate * 100).toFixed(1)}%(가상)`));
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
    this.body.replaceChildren(el('div', { cls: 'row big' }, img(h.home.bg, 'thumb tall'), el('div', {}, el('b', {}, `지금 집: ${h.home.name}`),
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
