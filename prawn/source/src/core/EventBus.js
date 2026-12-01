// 객체 사이 알림 전달 (입질, 걸림, 포획, 소리 등)
export class EventBus {
  #map = new Map();
  on(type, fn) {
    if (!this.#map.has(type)) this.#map.set(type, new Set());
    this.#map.get(type).add(fn);
    return () => this.#map.get(type)?.delete(fn);
  }
  emit(type, data) {
    const set = this.#map.get(type);
    if (set) for (const fn of [...set]) fn(data);
  }
}

export const rand = (a, b) => a + Math.random() * (b - a);
export const randR = (r) => rand(r[0], r[1]);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export function pickWeighted(list) {
  const total = list.reduce((s, x) => s + x.w, 0);
  let r = Math.random() * total;
  for (const x of list) { if ((r -= x.w) <= 0) return x; }
  return list[list.length - 1];
}
