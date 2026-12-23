// 소비로 산 것들: 차(해마다 가치가 줄고 유지비), 되팔 수 있는 물건, 반려동물(매달 비용)
import { LIFE_ITEMS } from '../data.js?v=12';

export class Possessions {
  #list = []; // { id, value, months }
  get list() { return this.#list.map((x) => ({ ...x, item: LIFE_ITEMS.find((i) => i.id === x.id) })); }
  get car() { return this.list.find((x) => x.item.car) || null; }
  get value() { return Math.round(this.#list.reduce((s, x) => s + x.value, 0)); }
  has(id) { return this.#list.some((x) => x.id === id); }
  // 매달 유지비(차·반려동물), 물가 반영
  upkeep(inflIndex) { return Math.round(this.list.reduce((s, x) => s + (x.item.upkeep || 0), 0) * inflIndex); }
  // 남는 물건(차·되팔 수 있는 물건·반려동물)만 목록에 둔다. 차는 한 대: 새 차를 사면 헌 차를 판다
  add(item, price) {
    let traded = 0;
    if (item.car) { const old = this.#list.findIndex((x) => LIFE_ITEMS.find((i) => i.id === x.id).car); if (old >= 0) { traded = Math.round(this.#list[old].value); this.#list.splice(old, 1); } }
    if (item.car || item.keep || item.upkeep) this.#list.push({ id: item.id, value: item.car ? price : item.keep ? price * item.resale : 0, months: 0 });
    return traded;
  }
  sell(id) { const i = this.#list.findIndex((x) => x.id === id); if (i < 0) return 0; const v = Math.round(this.#list[i].value); this.#list.splice(i, 1); return v; }
  // 한 달: 차는 1년에 약 13%씩 가치가 준다
  // 한 달: 차는 차종마다 정해진 연 감가율(dep)만큼 가치가 준다
  monthTick() { for (const x of this.#list) { x.months++; const it = LIFE_ITEMS.find((i) => i.id === x.id); if (it.car) x.value *= Math.pow(1 - (it.dep || 0.12), 1 / 12); } }
  toJSON() { return this.#list; }
  load(a) { this.#list = (a || []).map((x) => ({ ...x })); }
}
