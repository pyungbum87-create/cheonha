// 마우스·터치 입력 → 낚싯대 자세 의도(피치·요)와 화면 확대
// 드래그 시작점 기준 상대 이동만 쓰고, 화면 크기로 정규화해서 해상도·기기와 무관하게 같은 손맛이 나게 한다.
export class RodInput {
  constructor(el, { onZoom } = {}) {
    this.el = el; this.dPitch = 0; this.dYaw = 0; this.active = false;
    this.ptrs = new Map(); this.start = null; this.pinch0 = 0; this.onZoom = onZoom;
    this.keyLift = 0;
    el.addEventListener('pointerdown', (e) => this.#down(e));
    window.addEventListener('pointermove', (e) => this.#move(e));
    window.addEventListener('pointerup', (e) => this.#up(e));
    window.addEventListener('pointercancel', (e) => this.#up(e));
    el.addEventListener('wheel', (e) => { e.preventDefault(); onZoom?.(e.deltaY > 0 ? 1.06 : 0.94); }, { passive: false });
    window.addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp') { this.keyLift = 1; e.preventDefault(); } });
    window.addEventListener('keydown', (e) => { if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.onAim?.(-0.09); if (e.code === 'KeyD' || e.code === 'ArrowRight') this.onAim?.(0.09); });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp') this.keyLift = 0; });
  }
  #down(e) {
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; this.pinch0 = Math.hypot(a.x - b.x, a.y - b.y); this.active = false; return; }
    try { this.el.setPointerCapture?.(e.pointerId); } catch { /* 이미 끝난 포인터 */ }
    this.active = true; this.start = { x: e.clientX, y: e.clientY, p: this.dPitch, yw: this.dYaw };
  }
  #move(e) {
    if (!this.ptrs.has(e.pointerId)) return;
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.ptrs.size === 2) {
      const [a, b] = [...this.ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinch0 > 0) { this.onZoom?.(this.pinch0 / d); this.pinch0 = d; }
      return;
    }
    if (!this.active) return;
    const h = this.el.clientHeight, w = this.el.clientWidth;
    const s = Math.min(h, w * 0.75);
    this.dPitch = this.start.p + (-(e.clientY - this.start.y) / s) * 1.35;
    this.dYaw = this.start.yw + ((e.clientX - this.start.x) / s) * 0.9;
  }
  #up(e) {
    this.ptrs.delete(e.pointerId);
    if (this.ptrs.size === 0) { this.active = false; this.pinch0 = 0; }
  }
  // 손을 떼면 대를 천천히 원래 자리로 내려놓음
  update(dt) {
    if (this.keyLift) { this.dPitch += dt * 4.5; }
    if (!this.active && !this.keyLift) { const k = 1 - Math.exp(-dt * 2.2); this.dPitch -= this.dPitch * k; this.dYaw -= this.dYaw * k; }
  }
}
