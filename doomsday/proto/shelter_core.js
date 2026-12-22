/* 쉘터 시험판 — 규칙만. 앞줄 5칸은 쏘고 뒷줄 5칸은 대기. 같은 무기를 겹치면 합체.
   고민거리: 합치면 세지지만 지키는 줄이 줄어든다. 좀비는 줄(col)마다 내려온다. a = 벽에서 떨어진 거리(px) */
(function (root) {
  'use strict';
  const { clamp, Damageable, BaseGame } = root.DXB || require('./base.js');
  const RULES = {
    cols: 5, colW: 78, hp: 100, start: 520, grow: 2.3, time: 40, tough: 3, twin: 0.8, supply: 1.75, mergeHeal: 3,
    guns: {
      gun: { name: '기관총', color: '#ffd23d', dmg: 5, every: 0.3, range: 520 },
      cannon: { name: '대포', color: '#ff8a3d', dmg: 15, every: 1.3, range: 480, radius: 88 },
      flame: { name: '화염', color: '#ff5a4a', dmg: 3.4, every: 0.2, range: 200 },
    },
    zombies: {
      office: { hp: 14, bite: 5, walk: 52, size: 40 },
      box: { hp: 34, bite: 8, walk: 42, size: 46 },
      riot: { hp: 95, bite: 14, walk: 33, size: 54 },
    },
    boss: { hp: 3000, walk: 19, bite: 40, every: 2.6, warn: 1.25, jam: 3.2 },
  };
  const colX = c => RULES.colW * (c + 0.5);

  class Zombie extends Damageable {
    constructor(kind, col, a, dx, power) { const d = RULES.zombies[kind]; super(d.hp * power); this.kind = kind; this.col = col; this.a = a; this.dx = dx; this.bite = d.bite; this.walk = d.walk; this.size = d.size; this.cd = 0; }
    get x() { return colX(this.col) + this.dx; }
    covers(c) { return c === this.col; }
    update(dt, g) {
      this.flash = Math.max(0, this.flash - dt);
      if (this.a > 14) { this.a -= this.walk * dt; return; }
      this.cd -= dt; if (this.cd <= 0) { this.cd = 0.8; g.emit('bite', { x: this.x }); g.hurt(this.bite, this.kind); }
    }
  }
  class Boss extends Damageable {
    constructor(power) { super(RULES.boss.hp * power); this.isBoss = true; this.a = RULES.start + 40; this.col = 2; this.sx = colX(2); this.size = 130; this.next = 2; this.warn = null; this.cd = 0; }
    get x() { return this.sx; }
    covers(c) { return Math.abs(colX(c) - this.sx) < 100; }           // 세 줄을 차지
    update(dt, g) {
      this.flash = Math.max(0, this.flash - dt); this.sx += clamp(colX(this.col) - this.sx, -60 * dt, 60 * dt);
      if (this.a > 40) this.a -= RULES.boss.walk * dt; else { this.cd -= dt; if (this.cd <= 0) { this.cd = 1; g.emit('bite', { x: this.sx }); g.hurt(RULES.boss.bite, 'boss'); } }
      if (this.warn) { this.warn.t -= dt; if (this.warn.t <= 0) { g.jam(this.warn.slot); this.warn = null; this.next = RULES.boss.every; } return; }
      this.next -= dt; if (this.next > 0) return;
      this.col = 1 + Math.floor(g.rand() * 3);                        // 가장 센 무기에 서류 폭탄 → 피하려면 옮겨야 함
      let s = 0; for (let i = 1; i < RULES.cols; i++) if (g.slots[i] && (!g.slots[s] || g.slots[i].lv > g.slots[s].lv)) s = i;
      this.warn = { slot: s, t: RULES.boss.warn, max: RULES.boss.warn }; g.emit('warn', { slot: s });
    }
  }

  class Weapon {
    constructor(id, lv) { this.id = id; this.lv = lv || 1; this.def = RULES.guns[id]; this.cd = 0.15; this.pop = 0.3; this.jam = 0; this.aim = 0; }
    get dmg() { return this.def.dmg * Math.pow(RULES.grow, this.lv - 1); }
    get dps() { return this.dmg / this.def.every; }
    sameAs(o) { return !!o && o !== this && o.id === this.id && o.lv === this.lv; }
    idle(dt) { this.pop = Math.max(0, this.pop - dt); this.jam = Math.max(0, this.jam - dt); }
    update(dt, g, c) { if (this.jam > 0) return; this.cd -= dt; if (this.cd > 0) return; this.cd = this.fire(g, c) ? this.def.every : 0; }
    fire() { return false; }
  }
  class Gun extends Weapon { fire(g, c) { const t = g.first(c, this.def.range); if (!t) return false; g.emit('shot', { c, x: t.x, a: t.a, lv: this.lv }); g.damage(t, this.dmg); return true; } }
  class Cannon extends Weapon { fire(g, c) { const t = g.first(c, this.def.range); if (!t) return false; const r = this.def.radius; g.emit('shell', { c, x: t.x, a: t.a, r, lv: this.lv }); g.later(0.25, () => g.blast(t.x, t.a - 10, r, this.dmg)); return true; } }
  class Flame extends Weapon { fire(g, c) { const l = g.targets(this.def.range).filter(z => z.covers(c) || z.covers(c - 1) || z.covers(c + 1)); if (!l.length) return false; g.emit('flame', { c, range: this.def.range, lv: this.lv }); for (const z of l) g.damage(z, this.dmg); return true; } }
  const WeaponFactory = { map: { gun: Gun, cannon: Cannon, flame: Flame }, create(id, lv) { return new this.map[id](id, lv); } };

  class Game extends BaseGame {
    constructor(opt) {
      super(opt || {}, RULES.hp); this.power = 0.9 + (this.level - 1) * 0.13;
      this.slots = new Array(RULES.cols * 2).fill(null); this.foes = []; this.boss = null; this.supplyT = 1.2; this.supplyN = 0; this.groupT = 0.4; this.groupN = 0; this.lastCol = -1;
      this.slots[2] = WeaponFactory.create('gun', 1);
    }
    get progress() { return this.boss ? 1 : clamp(this.t / RULES.time, 0, 1); }
    get firepower() { return this.slots.slice(0, RULES.cols).reduce((s, w) => s + (w ? w.dps : 0), 0); }
    targets(range) { const l = this.foes.filter(z => !z.dead && z.a < range); if (this.boss && !this.boss.dead && this.boss.a < range + 50) l.push(this.boss); return l; }
    first(c, range) { let b = null; for (const z of this.targets(range)) if (z.covers(c) && (!b || z.a < b.a)) b = z; return b; }
    blast(x, a, r, dmg) { this.emit('boom', { x, a, r }); for (const z of this.targets(700)) if (Math.hypot(z.x - x, z.a - a) < r + (z.isBoss ? 50 : 6)) this.damage(z, dmg); }

    /* 끌어다 놓기: 빈칸 = 옮기기, 같은 무기 = 합체, 다른 무기 = 자리 바꾸기 */
    move(from, to) {
      const a = this.slots[from], b = this.slots[to]; if (!a || from === to || this.over) return 'none';
      if (a.sameAs(b)) { this.slots[from] = null; b.lv++; b.pop = 0.35; b.jam = 0; this.merged(b); this.heal(RULES.mergeHeal * b.lv); this.emit('merge', { car: b, slot: to }); return 'merge'; }
      this.slots[to] = a; this.slots[from] = b; this.emit('move', { slot: to }); return 'move';
    }
    jam(s) { const w = this.slots[s]; this.emit('slam', { slot: s, hit: !!w }); if (w) w.jam = RULES.boss.jam; }
    supply() {
      const s = this.slots.indexOf(null, RULES.cols), at = s >= 0 ? s : this.slots.indexOf(null); if (at < 0) return false;   // 꽉 차면 못 받음 → 빨리 합쳐야 함
      const ids = Object.keys(RULES.guns), n = this.supplyN++, id = n < 2 ? 'gun' : ids[Math.floor(this.rand() * ids.length)];
      const w = WeaponFactory.create(id, n > 8 && this.rand() < 0.2 ? 2 : 1); this.slots[at] = w; this.emit('supply', { slot: at, car: w }); return true;
    }
    group() {
      const k = clamp(this.t / RULES.time, 0, 1), n = 2 + Math.round(4.5 * k) + Math.floor(this.rand() * 2);
      let c = this.groupN < 2 ? 2 : Math.floor(this.rand() * RULES.cols); if (c === this.lastCol && this.groupN > 2) c = (c + 1 + Math.floor(this.rand() * 3)) % RULES.cols; this.lastCol = c; this.groupN++;
      this.pack(c, n, k); if (this.rand() < k * RULES.twin) this.pack((c + 2 + Math.floor(this.rand() * 2)) % RULES.cols, n, k);   // 뒤로 갈수록 두 줄 동시
    }
    pack(c, n, k) {
      for (let i = 0; i < n; i++) { const r = this.rand(), kind = r < k * 0.22 ? 'riot' : r < 0.12 + k * 0.35 ? 'box' : 'office'; this.foes.push(new Zombie(kind, c, RULES.start + Math.floor(i / 2) * 36 + this.rand() * 10, (i % 2 ? 15 : -15) + (this.rand() - 0.5) * 8, this.power * (1 + RULES.tough * k))); }
    }
    update(dt) {
      this.t += dt; if (this.over) return; this.runJobs(dt);
      this.supplyT -= dt; if (this.supplyT <= 0) this.supplyT = this.supply() ? RULES.supply : 0.25;
      if (this.t < RULES.time) { this.groupT -= dt; if (this.groupT <= 0) { this.group(); this.groupT = 2.7 - 1.35 * (this.t / RULES.time); } }
      else if (!this.boss) { this.boss = new Boss(this.power); this.emit('boss', {}); }
      for (const z of this.foes) if (!z.dead) z.update(dt, this);
      if (this.boss) { if (!this.boss.dead) this.boss.update(dt, this); if (this.boss.dead) { this.finish('win'); return; } }
      this.slots.forEach((w, i) => { if (!w) return; w.idle(dt); if (i < RULES.cols) w.update(dt, this, i); });
      this.foes = this.foes.filter(z => !z.dead);
    }
  }
  root.DXS = { RULES, Game, colX };
  if (typeof module !== 'undefined') module.exports = root.DXS;
})(typeof window !== 'undefined' ? window : globalThis);
