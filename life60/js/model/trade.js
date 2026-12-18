// 장사 미니게임: 시즌(3개월) 단위로 상품을 골라 사입하고, 시즌이 끝나면 팔린 만큼 정산한다
// 뽑기 없음: 상품 정보(사는 값·판매가·수요·재고 위험)는 모두 공개하고, 결과에는 이유를 한 줄로 보여 준다
import { TRADE_GOODS, TRADE_RULES } from '../data.js?v=11';

export class Trading {
  #active = null; #comp = {}; #seasons = 0; #total = 0; #offer = null;
  get active() { return this.#active ? { ...this.#active, good: TRADE_GOODS.find((x) => x.id === this.#active.id) } : null; }
  get seasons() { return this.#seasons; }
  get total() { return this.#total; }
  // 경험이 쌓이면 배송·수수료가 줄어든다(최대 −4%p)
  get fee() { return TRADE_RULES.fee - Math.min(0.04, this.#seasons * 0.005); }
  // 한 달 기준 이 상품의 수요 배수(성수기 1, 비수기 0.35, 사계절 상품 0.7)
  static seasonFactor(good, startMonthOfYear) {
    let f = 0; for (let i = 0; i < TRADE_RULES.months; i++) { const mo = ((startMonthOfYear - 1 + i) % 12) + 1; f += !good.peak.length ? 0.7 : good.peak.includes(mo) ? 1 : 0.35; }
    return f / TRADE_RULES.months;
  }
  comp(id) { return Math.min(0.8, (this.#comp[id] || 0) + (TRADE_GOODS.find((x) => x.id === id).crowded || 0)); }
  // 이번 시즌 고를 수 있는 상품 3개(달마다 바뀜) + 정보
  offer(g) {
    if (this.#offer?.month === g.month) return this.#offer.list;
    const moY = g.monthOfYear; const scored = TRADE_GOODS.map((x) => [x, Trading.seasonFactor(x, moY) + g.rng.range(0, 0.5)]).sort((a, b) => b[1] - a[1]);
    const pick = [scored[0][0], scored[1][0], scored[3 + Math.floor(g.rng.range(0, 6))][0]];
    const infl = g.econ.inflIndex;
    const list = pick.map((x) => {
      const sf = Trading.seasonFactor(x, moY); const comp = this.comp(x.id);
      const exp = x.base * sf * (1 - comp);
      return { id: x.id, name: x.name, icon: x.icon, buy: +(x.buy * infl).toFixed(2), sell: +(x.sell * infl).toFixed(2), expect: Math.round(exp),
        demand: exp > 300 ? '높음' : exp > 160 ? '보통' : '낮음', risk: sf < 0.6 ? '높음' : comp > 0.3 ? '중간' : '낮음', season: sf >= 0.9 ? '성수기' : sf >= 0.6 ? '꾸준함' : '비수기', comp };
    });
    this.#offer = { month: g.month, list }; return list;
  }
  // 시즌 뉴스 한 줄(다음 3개월)
  static news(moY, phaseLabel) {
    const m = (k) => [moY, moY % 12 + 1, (moY + 1) % 12 + 1].some((x) => k.includes(x));
    const s = m([6, 7, 8]) ? '여름을 앞두고 휴대용 생활용품 수요가 늘고, 유행 상품은 판매자도 빠르게 늘어난다.' : m([11, 12, 1]) ? '추위가 오면 보온·연말 장식 상품을 찾는 사람이 많아진다.' : m([2, 3]) ? '새 학기 준비로 문구·가방이 잘 나가는 철이다.' : '나들이 철이라 야외 활동 용품이 주목받는다.';
    return `${s} 경기는 ‘${phaseLabel}’.`;
  }
  start(o, qty, month) { const cost = Math.round(o.buy * qty); this.#active = { id: o.id, qty, cost, buy: o.buy, sell: o.sell, start: month }; return cost; }
  // 시즌 정산: 수요 = 기본 × 계절 × 경기 × (1 − 경쟁) × 흔들림
  settle(g, rng) {
    const a = this.#active; if (!a || g.month < a.start + TRADE_RULES.months) return null;
    const good = TRADE_GOODS.find((x) => x.id === a.id); const moY = (a.start % 12) + 1;
    const sf = Trading.seasonFactor(good, moY); const comp = this.comp(a.id); const econ = 1 + g.econ.phase.idx * 12; const swing = rng.range(0.7, 1.3);
    const demand = Math.round(good.base * sf * econ * (1 - comp) * swing * (g.biz.shops.some((s) => s.spec.id === 'online') ? 1.2 : 1));
    const sold = Math.min(a.qty, demand); const left = a.qty - sold;
    const revenue = sold * a.sell; const fee = revenue * this.fee; const clear = left * a.buy * TRADE_RULES.clear;
    const net = Math.round(revenue - fee + clear - a.cost);
    const why = left > a.qty * 0.4 ? (sf < 0.6 ? '비수기라 생각보다 안 팔렸다.' : comp > 0.3 ? '같은 상품을 파는 사람이 너무 많았다.' : swing < 0.85 ? '이번 시즌은 유난히 조용했다.' : '너무 많이 사들였다.') : sold === a.qty ? (demand > a.qty * 1.5 ? '다 팔렸다! 더 사 둘 걸 그랬다.' : '딱 맞게 다 팔렸다.') : '적당히 팔고 남은 건 싸게 정리했다.';
    // 같은 상품을 팔면 경쟁이 늘고, 다른 상품은 경쟁이 조금씩 풀린다
    for (const k of Object.keys(this.#comp)) this.#comp[k] = Math.max(0, this.#comp[k] - TRADE_RULES.compDecay);
    this.#comp[a.id] = (this.#comp[a.id] || 0) + TRADE_RULES.compUp;
    this.#active = null; this.#seasons++; this.#total += net;
    return { name: good.name, qty: a.qty, sold, left, revenue: Math.round(revenue), fee: Math.round(fee), clear: Math.round(clear), cost: a.cost, net, why };
  }
  toJSON() { return { a: this.#active, c: this.#comp, s: this.#seasons, t: this.#total }; }
  load(o) { if (!o) return; this.#active = o.a; this.#comp = o.c || {}; this.#seasons = o.s || 0; this.#total = o.t || 0; }
}
