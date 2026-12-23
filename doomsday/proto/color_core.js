/* 색깔 줄 세우기 — 규칙만. 줄 맨 앞 생존자만 내보낼 수 있고, 같은 색 좀비만 쏜다. 자리는 5개.
   고민거리: 지금 쓸모없는 색을 내보내면 자리가 막힌다 / 같은 색 셋을 모으면 폭탄이 터진다. a = 벽에서 떨어진 거리 */
(function (root) {
  'use strict';
  const { clamp, Damageable, BaseGame } = root.DXB || require('./base.js');
  const RULES = {
    cols: 6, colW: 65, slots: 5, lines: 3, show: 3, colors: ['r', 'b', 'y', 'g', 'p'], hp: 100, gap: 40, start: 400,
    rows: 17, speed: 12.5, speedUp: 6.5, every: 0.17, ammo: [4, 7], bite: 8, stick: 0.5, side: 0.22, tough: 0.22,
    blast: 78, mergeBonus: 3, mergeHeal: 6, bossHit: 7,
    boss: { hp: 42, walk: 15, bite: 34, turn: 4.5 },
  };
  const colX = c => RULES.colW * (c + 0.5);
  class Zombie extends Damageable {
    constructor(color, col, a, hp) { super(hp); this.color = color; this.col = col; this.a = a; this.dx = col * 1.7; }
    get x() { return colX(this.col); }
  }
  class Boss extends Damageable {
    constructor(g) { super(RULES.boss.hp * g.power); this.isBoss = true; this.a = RULES.start; this.x = 195; this.size = 120; this.t = RULES.boss.turn; this.color = g.pick(); this.nextColor = g.pick(this.color); this.cd = 0; }
    update(dt, g) {
      this.flash = Math.max(0, this.flash - dt); this.t -= dt;
      if (this.t <= 0) { this.t = RULES.boss.turn; this.color = this.nextColor; this.nextColor = g.pick(this.color); g.emit('turn', { color: this.color }); }
      if (this.a > 40) this.a -= RULES.boss.walk * dt; else { this.cd -= dt; if (this.cd <= 0) { this.cd = 1; g.hurt(RULES.boss.bite, 'boss'); } }
    }
  }
  class Shooter {
    constructor(color, ammo) { this.color = color; this.ammo = ammo; this.big = false; this.cd = 0.25; this.pop = 0.25; this.idle = 0; }
    update(dt, g, slot) {
      this.pop = Math.max(0, this.pop - dt); this.cd -= dt; if (this.cd > 0) return;
      const t = g.target(this.color); if (!t) { this.idle += dt; return; }
      this.idle = 0; this.cd = this.big ? RULES.every * 0.6 : RULES.every; this.ammo--; g.emit('shot', { slot, x: t.x, a: t.a, lv: this.big ? 3 : 1, color: this.color }); g.damage(t, 1);
    }
  }
  class Game extends BaseGame {
    constructor(opt) {
      super(opt || {}, RULES.hp); this.power = 1 + (this.level - 1) * 0.12; this.foes = []; this.boss = null; this.slots = new Array(RULES.slots).fill(null); this.build();
      this.total = this.foes.length; this.lines = Array.from({ length: RULES.lines }, () => []); for (let i = 0; i < RULES.show; i++) for (const l of this.lines) l.push(this.recruit());
    }
    pick(not) { const l = RULES.colors.filter(c => c !== not); return l[Math.floor(this.rand() * l.length)]; }
    build() {
      const m = []; for (let r = 0; r < RULES.rows; r++) { m.push([]); for (let c = 0; c < RULES.cols; c++) { const q = this.rand(), col = r && q < RULES.stick ? m[r - 1][c] : c && q < RULES.stick + RULES.side ? m[r][c - 1] : this.pick(); m[r].push(col);
        this.foes.push(new Zombie(col, c, 215 + r * RULES.gap, r > 6 && this.rand() < RULES.tough * this.power ? 2 : 1)); } }
    }
    /* 새 생존자: 곧 필요할 색이 더 자주 온다 */
    recruit() {
      const need = {}; for (const c of RULES.colors) need[c] = 2.5; const near = this.foes.slice().sort((a, b) => a.a - b.a).slice(0, 42); for (const z of near) need[z.color] += z.hpLeft; if (this.boss) need[this.boss.nextColor] += 14;
      for (const s of this.slots.concat(...(this.lines || []))) if (s) need[s.color] -= s.ammo; let sum = 0; for (const c of RULES.colors) { need[c] = Math.max(1.5, need[c]); sum += need[c]; }
      let q = this.rand() * sum, col = RULES.colors[0]; for (const c of RULES.colors) { q -= need[c]; if (q <= 0) { col = c; break; } } const [lo, hi] = RULES.ammo; return new Shooter(col, lo + Math.floor(this.rand() * (hi - lo + 1)));
    }
    /* 앞이 텅 비면 좀비가 달려온다 → 잘할수록 심심해지지 않게 */
    get rush() { let m = 999; for (const z of this.foes) if (z.a < m) m = z.a; return clamp(1 + (m - 170) / 35, 1, 5); }
    get progress() { return this.boss ? 1 : 1 - this.foes.length / this.total; }
    exposed() { const f = {}; for (const z of this.foes) if (!z.dead && z.a < RULES.start && (!f[z.col] || z.a < f[z.col].a)) f[z.col] = z; return Object.values(f); }
    target(color) { if (this.boss && !this.boss.dead && this.boss.color === color) return this.boss; let b = null; for (const z of this.exposed()) if (z.color === color && (!b || z.a < b.a)) b = z; return b; }
    /* 줄 맨 앞 사람 내보내기 */
    send(line) {
      const s = this.slots.indexOf(null), l = this.lines[line]; if (this.over || !l || !l.length) return false; if (s < 0) { this.emit('full', {}); return false; }
      const p = l.shift(); p.cd = 0.2; p.pop = 0.25; this.slots[s] = p; l.push(this.recruit()); this.emit('send', { line, slot: s, color: p.color }); this.tryMerge(p.color); return true;
    }
    tryMerge(color) {
      const idx = this.slots.map((s, i) => s && !s.big && s.color === color ? i : -1).filter(i => i >= 0); if (idx.length < 3) return;
      const to = idx[1], m = this.slots[to]; m.ammo = idx.reduce((n, i) => n + this.slots[i].ammo, 0) + RULES.mergeBonus; for (const i of idx) if (i !== to) this.slots[i] = null; m.big = true; m.pop = 0.4; this.merges++; this.heal(RULES.mergeHeal); this.emit('merge', { slot: to, color });
      this.later(0.3, () => this.bomb());
    }
    bomb() {
      if (this.boss && !this.boss.dead) { this.emit('boom', { x: this.boss.x, a: this.boss.a, r: 110 }); this.damage(this.boss, RULES.bossHit); return; }
      let b = null; for (const z of this.foes) if (!z.dead && (!b || z.a < b.a)) b = z; if (!b) return; const y = b.a + 26; this.emit('boom', { x: b.x, a: y, r: RULES.blast }); for (const z of this.foes) if (Math.hypot(z.x - b.x, z.a - y) < RULES.blast) this.damage(z, 2);
    }
    update(dt) {
      this.t += dt; if (this.over) return; this.runJobs(dt); const v = (RULES.speed + RULES.speedUp * this.progress) * (0.92 + 0.08 * this.power) * dt * this.rush;
      for (const z of this.foes) { if (z.dead) continue; z.flash = Math.max(0, z.flash - dt); z.a -= v; if (z.a < 8) { z.dead = true; this.emit('bite', { x: z.x }); this.hurt(RULES.bite, 'line'); } }
      this.foes = this.foes.filter(z => !z.dead); if (!this.foes.length && !this.boss) { this.boss = new Boss(this); this.emit('boss', {}); }
      if (this.boss) { this.boss.update(dt, this); if (this.boss.dead) { this.finish('win'); return; } }
      this.slots.forEach((s, i) => { if (!s) return; s.update(dt, this, i); if (s.ammo <= 0) { this.slots[i] = null; this.emit('leave', { slot: i }); } });
    }
  }
  root.DXC = { RULES, Game, colX };
  if (typeof module !== 'undefined') module.exports = root.DXC;
})(typeof window !== 'undefined' ? window : globalThis);
