// 화면 공용 도구: 그림 목록, 요소 만들기, 숫자 굴리기, 알림
let MANIFEST = {};
export async function loadManifest() { MANIFEST = await (await fetch('art/manifest.json')).json(); }
export const artUrl = (name) => (MANIFEST[name] ? 'art/' + MANIFEST[name] : '');

export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'on') Object.entries(v).forEach(([ev, fn]) => e.addEventListener(ev, fn));
    else if (k === 'cls') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v);
  }
  kids.flat().forEach((c) => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
  return e;
}
export const img = (name, cls = '') => el('img', { src: artUrl(name), cls, alt: '', draggable: 'false', loading: 'lazy' });

// 숫자가 부드럽게 바뀌는 효과
export function countTo(node, from, to, fmt, ms = 600) {
  const t0 = performance.now();
  const step = (t) => { const p = Math.min(1, (t - t0) / ms); const e = 1 - Math.pow(1 - p, 3); node.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

export class Toast {
  #box;
  constructor(root) { this.#box = el('div', { cls: 'toast' }); root.append(this.#box); }
  show(msg, good = true) {
    const t = el('div', { cls: 'toast-item ' + (good ? 'good' : 'bad') }, msg);
    this.#box.append(t); setTimeout(() => t.classList.add('out'), 2200); setTimeout(() => t.remove(), 2600);
  }
}

// 바닥에서 올라오는 패널(모든 패널의 공통 틀)
export class Sheet {
  constructor(root, title) {
    this.root = root;
    this.wrap = el('div', { cls: 'sheet-wrap', on: { click: (e) => { if (e.target === this.wrap) this.close(); } } });
    this.body = el('div', { cls: 'sheet-body' });
    this.head = el('div', { cls: 'sheet-head' }, el('i', { cls: 'grab' }), el('b', {}, title), el('span', { cls: 'head-btns' }, el('button', { cls: 'x', title: '닫기', on: { click: () => this.close() } }, '✕')));
    this.sheet = el('div', { cls: 'sheet' }, this.head, this.body);
    this.wrap.append(this.sheet);
  }
  addHeadButton(btn) { this.head.querySelector('.head-btns').prepend(btn); }
  open() { this.render(); this.root.append(this.wrap); requestAnimationFrame(() => this.wrap.classList.add('on')); }
  close() { this.wrap.classList.remove('on'); setTimeout(() => this.wrap.remove(), 220); }
  refresh() { if (this.wrap.isConnected) this.render(); }
  render() { /* 하위 클래스가 그린다 */ }
}
