// 공통 도구: 이벤트 버스, 난수, 숫자 포맷

export class EventBus {
  #map = new Map();
  on(name, fn) { (this.#map.get(name) || this.#map.set(name, []).get(name)).push(fn); return () => this.off(name, fn); }
  off(name, fn) { const a = this.#map.get(name); if (a) this.#map.set(name, a.filter((f) => f !== fn)); }
  emit(name, data) { (this.#map.get(name) || []).forEach((f) => f(data)); }
}

// 저장·불러오기에서도 같은 결과가 나오도록 씨앗이 있는 난수
export class Rng {
  #s;
  constructor(seed = Date.now() % 2147483647) { this.#s = seed >>> 0 || 1; }
  get seed() { return this.#s; }
  next() { let t = (this.#s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  chance(p) { return this.next() < p; }
  normal(mu = 0, sd = 1) { const u = Math.max(1e-9, this.next()), v = this.next(); return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  weighted(items, w) { const tot = items.reduce((s, it) => s + w(it), 0); let r = this.next() * tot; for (const it of items) { r -= w(it); if (r <= 0) return it; } return items[items.length - 1]; }
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 만원 → "3억 2,500만" 식으로 읽기 쉽게
export function won(manwon, { sign = false } = {}) {
  const n = Math.round(manwon);
  const neg = n < 0; const a = Math.abs(n);
  const eok = Math.floor(a / 10000), man = a % 10000;
  let s = eok ? `${eok.toLocaleString()}억${man ? ' ' + man.toLocaleString() + '만' : ''}` : `${man.toLocaleString()}만`;
  if (a === 0) s = '0';
  return (neg ? '-' : sign ? '+' : '') + s + (a === 0 ? '원' : '원');
}
