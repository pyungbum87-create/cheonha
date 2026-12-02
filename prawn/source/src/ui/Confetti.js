// 종이꽃가루: 캔버스 하나에 사각 종잇조각을 뿌리고 중력·공기저항·회전(앞뒤 뒤집힘)으로 떨어뜨림
export class Confetti {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.p = []; this.run = false; }
  burst(n, colors, { x = 0.5, y = 0.42, power = 1 } = {}) {
    const W = this.c.width = this.c.clientWidth * devicePixelRatio, H = this.c.height = this.c.clientHeight * devicePixelRatio;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = (0.55 + Math.random() * 0.6) * H * 0.9 * power;
      this.p.push({ x: W * x, y: H * y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: (5 + Math.random() * 6) * devicePixelRatio, h: (8 + Math.random() * 8) * devicePixelRatio,
        r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, f: Math.random() * 6, vf: 6 + Math.random() * 10, col: colors[i % colors.length], life: 2.6 + Math.random() });
    }
    if (!this.run) { this.run = true; this.last = performance.now(); requestAnimationFrame((t) => this.#tick(t)); }
  }
  #tick(now) {
    const dt = Math.min(0.033, (now - this.last) / 1000); this.last = now;
    const { g, c } = this; g.clearRect(0, 0, c.width, c.height);
    for (const q of this.p) {
      q.vy += c.height * 1.1 * dt; q.vx *= 1 - 2.2 * dt; q.vy *= 1 - 1.6 * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; q.f += q.vf * dt; q.life -= dt;
      g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.scale(1, Math.cos(q.f)); g.globalAlpha = Math.min(1, q.life);
      g.fillStyle = q.col; g.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); g.restore();
    }
    this.p = this.p.filter((q) => q.life > 0 && q.y < c.height + 40);
    if (this.p.length) requestAnimationFrame((t) => this.#tick(t)); else { this.run = false; g.clearRect(0, 0, c.width, c.height); }
  }
}
