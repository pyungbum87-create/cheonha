/* 좀비 뭉치기 — 규칙만. 줄도 칸도 없다. 자유롭게 걸어오는 좀비를 튕겨 같은 놈끼리 뭉치고, 셋 이상이면 언제든 터뜨린다.
   고민거리: 크게 키울수록 폭발이 훨씬 세지만, 뭉치는 점점 화가 나서 결국 쉘터로 돌진한다.
   좌표는 화면 그대로 (x 0~390, y 아래로). 쉘터 벽 = wall */
(function (root) {
  'use strict';
  const { clamp, Damageable, BaseGame } = root.DXB || require('./base.js');
  const RULES = {
    W: 390, top: 172, base: 78, hp: 100, r: 19, colors: ['r', 'b', 'y'], walk: 23, slow: 0.3, fly: 860, burstMin: 3, maxN: 7,
    fuse: 7, add: 1.6, rush: 150, bite: 7, clumpBite: 7, spawn: [1.35, 0.75], ramp: 60, first: 9, knock: 46, crowd: 34,
    blast: 36, blastPer: 18, power: 1.9, chainHeal: 3, boss: { hp: 120, order: 8 },
  };
  let uid = 0;
  /* 걸어오는 몸: n 마리가 뭉친 것. armor 는 폭발로만 죽는다 */
  class Body {
    constructor(color, x, y, armor) { this.id = ++uid; this.color = color; this.x = x; this.y = y; this.n = 1; this.armor = !!armor; this.dead = false; this.fly = null; this.fuse = 0; this.push = 0; this.pop = 0; this.sway = (x * 7) % 6.28; }
    get r() { return RULES.r * Math.pow(this.n, 0.5) * (this.armor ? 1.12 : 1); }
    get ready() { return this.n >= RULES.burstMin; }
    get raging() { return this.ready && this.fuse <= 0; }
    get anger() { return this.ready ? clamp(1 - this.fuse / RULES.fuse, 0, 1) : 0; }
    canFling() { return !this.dead && !this.fly && !this.armor && this.n === 1; }
    likes(o) { return !this.armor && !o.armor && this.color === o.color && this.n + o.n <= RULES.maxN; }
    absorb(o) { const was = this.ready; this.x = (this.x * this.n + o.x * o.n) / (this.n + o.n); this.y = (this.y * this.n + o.y * o.n) / (this.n + o.n); this.n += o.n; o.dead = true; this.pop = 0.25; if (this.ready) this.fuse = was ? Math.min(RULES.fuse, Math.max(0, this.fuse) + RULES.add) : RULES.fuse; }
    step(dt, g) {
      this.pop = Math.max(0, this.pop - dt); if (this.ready) this.fuse -= dt;
      if (this.push > 0) { const m = Math.min(this.push, 260 * dt); this.push -= m; this.y = Math.max(RULES.top, this.y - m); return; }
      const v = this.raging ? RULES.rush : RULES.walk * g.pace * (this.armor ? 1.25 : 1) / (1 + RULES.slow * (this.n - 1)); this.y += v * dt * g.scale; this.sway += dt * 1.6; if (!this.raging) this.x = clamp(this.x + Math.sin(this.sway) * 7 * dt, this.r, RULES.W - this.r);
    }
  }
  class Boss extends Damageable { constructor(hp) { super(hp); this.isBoss = true; this.size = 84; this.x = 195; this.a = 0; } }
  class Game extends BaseGame {
    constructor(opt) {
      opt = opt || {}; super(opt, RULES.hp); this.wall = (opt.height || 700) - RULES.base; this.scale = (this.wall - RULES.top) / 450; this.power = 1 + (this.level - 1) * 0.05;
      this.colors = this.level >= 6 ? RULES.colors.concat('g') : RULES.colors; this.bodies = []; this.boss = new Boss(RULES.boss.hp * this.power); this.spawnT = 0.9; this.orderT = RULES.boss.order + 4; this.aiming = null; this.bursts = 0;
      for (let i = 0; i < RULES.first; i++) this.spawn(RULES.top + 20 + (i % 3) * 62 * this.scale);
    }
    get progress() { return 1 - this.boss.life; }
    get pace() { return (0.9 + 0.1 * this.power) * (1 + 0.35 * clamp(this.t / RULES.ramp, 0, 1)); }
    get live() { return this.bodies.filter(b => !b.dead); }
    spawn(y, armor) {
      let x = 0; for (let k = 0; k < 8; k++) { x = 26 + this.rand() * (RULES.W - 52); if (!this.bodies.some(b => Math.hypot(b.x - x, b.y - (y || RULES.top)) < 46)) break; }
      const b = new Body(this.colors[Math.floor(this.rand() * this.colors.length)], x, y || RULES.top, armor); this.bodies.push(b); this.emit('spawn', { b }); return b;
    }
    /* 튕기기: 방향(dx,dy). 옆 벽과 위 벽에는 튕긴다 */
    fling(b, dx, dy) { const l = Math.hypot(dx, dy); if (this.over || !b || !b.canFling() || l < 1) return false; b.fly = { vx: dx / l, vy: dy / l, left: 900 }; this.emit('fling', { b }); return true; }
    static move(p, f, d) { p.x += f.vx * d; p.y += f.vy * d; if (p.x < RULES.r) { p.x = RULES.r; f.vx = Math.abs(f.vx); } if (p.x > RULES.W - RULES.r) { p.x = RULES.W - RULES.r; f.vx = -Math.abs(f.vx); } if (p.y < RULES.top - 6) { p.y = RULES.top - 6; f.vy = Math.abs(f.vy); } }
    hitAt(p, self) { let b = null, m = 1e9; for (const o of this.bodies) { if (o === self || o.dead || o.fly) continue; const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < (o.r + RULES.r) * 0.94 && d < m) { m = d; b = o; } } return b; }
    /* 조준선: 어디를 지나 누구와 먼저 부딪히는지 */
    predict(b, dx, dy) { const l = Math.hypot(dx, dy) || 1, p = { x: b.x, y: b.y }, f = { vx: dx / l, vy: dy / l }, path = [{ x: p.x, y: p.y }]; for (let d = 0; d < 900; d += 7) { Game.move(p, f, 7); if (d % 21 === 0) path.push({ x: p.x, y: p.y }); if (p.y > this.wall - RULES.r) break; if (d < 14) continue; const h = this.hitAt(p, b); if (h) { path.push({ x: p.x, y: p.y }); return { path, hit: h }; } } return { path, hit: null }; }
    land(b, o) {
      b.fly = null; if (!o) return;
      if (o.likes(b)) { o.absorb(b); this.merges++; this.maxLv = Math.max(this.maxLv, o.n); this.emit('stick', { b: o }); return; }
      o.push = Math.max(o.push, RULES.knock / Math.sqrt(o.n)); b.push = 0; const d = Math.hypot(b.x - o.x, b.y - o.y) || 1, k = o.r + b.r + 2; b.x = clamp(o.x + (b.x - o.x) / d * k, b.r, RULES.W - b.r); b.y = Math.min(this.wall - 30, o.y + (b.y - o.y) / d * k); this.emit('bump', { b: o });
    }
    /* 터뜨리기: 셋 이상. 크기가 커질수록 훨씬 세다. 폭발에 닿은 다른 뭉치도 연쇄로 터진다 */
    burst(b, chain) {
      if (this.over || !b || b.dead || !b.ready) return false; b.dead = true; chain = chain || 1; const n = b.n, R = (RULES.blast + RULES.blastPer * n) * Math.min(1, this.scale * 1.05); this.kills += n; this.bursts++; let extra = 0;
      for (const o of this.bodies) { if (o.dead || Math.hypot(o.x - b.x, o.y - b.y) > R + o.r * 0.5) continue; if (o.ready) { this.later(0.16, () => this.burst(o, chain + 1)); continue; } o.dead = true; extra += o.n; this.kills += o.n; this.emit('splash', { b: o }); }
      const dmg = (Math.pow(n - 1, RULES.power) + extra * 0.7) * (1 + 0.35 * (chain - 1)); if (chain > 1) this.heal(RULES.chainHeal * chain); this.emit('burst', { b, n, r: R, chain, extra });
      this.later(0.34, () => { this.emit('bosshit', { dmg }); if (this.boss.takeDamage(dmg)) { this.emit('bossdead', {}); this.finish('win'); } }); return true;
    }
    update(dt) {
      this.t += dt; if (this.over) return; this.runJobs(dt); if (this.over) return; this.boss.flash = Math.max(0, this.boss.flash - dt); if (this.aiming) dt *= 0.45;   // 조준하는 동안 느려짐
      const k = clamp(this.t / RULES.ramp, 0, 1), few = this.live.length < 7; this.spawnT -= dt * (few ? 2.2 : 1); if (this.spawnT <= 0 && this.live.length < RULES.crowd) { this.spawn(); this.spawnT = (RULES.spawn[0] + (RULES.spawn[1] - RULES.spawn[0]) * k) / (0.7 + 0.3 * this.power); }
      this.orderT -= dt; if (this.orderT <= 0) { this.orderT = RULES.boss.order; this.emit('order', {}); this.spawn(0, true); if (this.level > 4) this.spawn(0, true); }
      for (const b of this.bodies) { if (b.dead) continue; if (b.fly) { let d = RULES.fly * dt; while (d > 0 && b.fly) { const s = Math.min(7, d); d -= s; b.fly.left -= s; Game.move(b, b.fly, s); const far = b.fly.left < 886, h = far && this.hitAt(b, b); if (h) this.land(b, h); else if (b.fly.left <= 0 || b.y > this.wall - RULES.r - 6) { b.y = Math.min(b.y, this.wall - RULES.r - 26); this.land(b, null); } } continue; }
        const calm = !b.raging; b.step(dt, this); if (calm && b.raging) this.emit('rage', { b });
        if (b.y > this.wall - b.r * 0.6) { b.dead = true; this.emit('bite', { b }); this.hurt(b.n > 1 ? RULES.clumpBite * b.n : RULES.bite, b.ready ? 'clump' : 'line'); if (this.over) return; } }
      const l = this.live; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j]; if (a.fly || b.fly) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = (a.r + b.r) * 0.92 - d; if (o > 0) { const m = Math.min(o, 90 * dt), s = dx === 0 ? 1 : Math.sign(dx); a.x = clamp(a.x - s * m * 0.5, a.r, RULES.W - a.r); b.x = clamp(b.x + s * m * 0.5, b.r, RULES.W - b.r); } }
      this.bodies = l.filter(b => !b.dead);
    }
  }
  root.DXL = { RULES, Game, Body };
  if (typeof module !== 'undefined') module.exports = root.DXL;
})(typeof window !== 'undefined' ? window : globalThis);
