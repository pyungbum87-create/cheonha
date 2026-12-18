// 튜토리얼: 화면 한 곳을 밝게 비추고 설명. 'tap' 단계는 그 버튼을 직접 눌러야 다음으로
import { el } from './kit.js?v=10';

export class Tutorial {
  #ui; #i = 0; #steps; #layer = null; #done;
  constructor(ui, steps, onDone) { this.#ui = ui; this.#steps = steps; this.#done = onDone; }
  start() { this.#i = 0; this.#show(); }
  get active() { return !!this.#layer; }
  // 바깥에서 "행동을 했다" 등 신호를 주면 기다리던 단계가 넘어간다
  signal(name) { const s = this.#steps[this.#i]; if (s && s.waitFor === name) this.next(); }
  next() { this.#clear(); this.#i++; if (this.#i >= this.#steps.length) return this.finish(); this.#show(); }
  finish() { this.#clear(); this.#done?.(); }
  #clear() { this.#layer?.remove(); this.#layer = null; }
  #show() {
    const s = this.#steps[this.#i]; const root = this.#ui.root;
    if (s.before) s.before();
    const target = s.sel ? root.querySelector(s.sel) : null;
    const layer = el('div', { cls: 'tut' + (s.free ? ' free' : target ? '' : ' center') });
    const bubble = el('div', { cls: 'tut-bubble' }, el('small', {}, `안내 ${this.#i + 1}/${this.#steps.length}`), el('p', { html: s.text }),
      el('div', { cls: 'tut-btns' },
        el('button', { cls: 'btn ghost', on: { click: () => this.finish() } }, '건너뛰기'),
        s.waitFor ? el('span', { cls: 'tut-wait' }, s.waitText || '직접 눌러 보세요 👆') : el('button', { cls: 'btn primary', on: { click: () => this.next() } }, this.#i === this.#steps.length - 1 ? '시작하기' : '다음')));
    if (s.free) { /* 화면을 막지 않고 위쪽에 말풍선만 */ } else if (target) {
      const r = target.getBoundingClientRect(), R = root.getBoundingClientRect(); const pad = 6;
      const hole = el('div', { cls: 'tut-hole', style: `left:${r.left - R.left - pad}px;top:${r.top - R.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px` });
      // 정보 단계는 화면을 막고, 누르기 단계는 비춘 버튼만 눌리게
      const block = el('div', { cls: 'tut-block' });
      if (s.waitFor) {
        const cut = (x, y, w, h) => el('div', { cls: 'tut-block', style: `left:${x}px;top:${y}px;width:${w}px;height:${h}px` });
        const L = r.left - R.left - pad, T = r.top - R.top - pad, W = r.width + pad * 2, H = r.height + pad * 2;
        layer.append(cut(0, 0, R.width, T), cut(0, T + H, R.width, R.height), cut(0, T, L, H), cut(L + W, T, R.width, H));
      } else layer.append(block);
      layer.append(hole);
      const below = r.top - R.top < R.height * 0.5;
      bubble.style.cssText = below ? `top:${Math.min(r.bottom - R.top + 14, R.height - 220)}px` : `bottom:${R.bottom - r.top + 14}px`;
    } else layer.append(el('div', { cls: 'tut-block' }));
    if (s.free) bubble.style.cssText = 'top:8px';
    layer.append(bubble); root.append(layer); this.#layer = layer;
  }
}
