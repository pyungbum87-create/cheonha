/* 좀비 던지기 — 규칙만. 좀비가 곧 퍼즐 조각. 각 줄 맨 앞 좀비를 집어 다른 줄로 던진다.
   세로로 같은 셋이면 터지고, 옆에 붙은 같은 놈까지 번진다. 터진 좀비는 부장님께 날아가 피해를 준다.
   cols[c] = 위(뒤)에서 아래(앞)로 늘어선 조각. 줄이 넘치면 맨 앞 좀비가 쉘터를 문다. */
(function (root) {
  'use strict';
  const { clamp, Damageable, BaseGame } = root.DXB || require('./base.js');
  const RULES = { cols: 6, colW: 65, max: 8, begin: 4, colors: ['r', 'b', 'y', 'g'], hp: 100, bite: 9, slow: 4.7, fast: 2.05, ramp: 60, tick: 0.3, chain: 0.6, chainHeal: 4, boss: { hp: 75, order: 10, bags: 1 } };
  class Piece { constructor(color, bag) { this.color = color; this.bag = !!bag; } sameAs(o) { return !!o && !this.bag && !o.bag && o.color === this.color; } }
  class Boss extends Damageable { constructor(hp) { super(hp); this.isBoss = true; this.size = 84; this.x = 195; this.a = 0; } }
  class Game extends BaseGame {
    constructor(opt) {
      super(opt || {}, RULES.hp); this.power = 1 + (this.level - 1) * 0.15; this.cols = Array.from({ length: RULES.cols }, () => []); this.boss = new Boss(RULES.boss.hp * this.power);
      for (let i = 0; i < RULES.begin; i++) this.addRow(); this.rowT = RULES.slow; this.settle = 0; this.chain = 0; this.orderT = RULES.boss.order; this.events.length = 0;
    }
    get progress() { return 1 - this.boss.life; }
    /* 좀비가 적으면 다음 줄이 빨리 온다 */
    get rush() { const n = this.cols.reduce((s, l) => s + l.length, 0); return n < 10 ? 4 : n < 18 ? 2 : 1; }
    get interval() { const k = clamp(this.t / RULES.ramp, 0, 1); return (RULES.slow + (RULES.fast - RULES.slow) * k) / (0.5 + 0.5 * this.power); }
    addRow(bags) {
      const bag = new Set(); for (let i = 0; i < (bags || 0); i++) bag.add(Math.floor(this.rand() * RULES.cols));
      this.cols.forEach((c, i) => { let col; do { col = RULES.colors[Math.floor(this.rand() * RULES.colors.length)]; } while (c[0] && c[1] && c[0].color === col && c[1].color === col); c.unshift(new Piece(col, bag.has(i))); });
      this.emit('row', {});
      this.cols.forEach((c, i) => { if (c.length > RULES.max) { const p = c.pop(); this.emit('bite', { col: i, p }); this.hurt(RULES.bite, 'line'); } });
    }
    front(c) { const l = this.cols[c]; return l && l[l.length - 1]; }
    canGrab(c) { const p = this.front(c); return !!p && !p.bag; }
    toss(from, to) {
      if (this.over || from === to || !this.canGrab(from) || !this.cols[to] || this.cols[to].length >= RULES.max) return false;
      const hit = this.front(to); if (hit && hit.bag) { hit.bag = false; this.emit('open', { p: hit }); }   // 가방은 좀비를 던져 맞히면 열림
      const p = this.cols[from].pop(); this.cols[to].push(p); this.emit('toss', { p, from, to }); this.settle = Math.max(this.settle, 0.12); return true;
    }
    static runs(cols) { const out = []; cols.forEach((l, c) => { for (let i = 0; i + 2 < l.length; i++) if (l[i].sameAs(l[i + 1]) && l[i].sameAs(l[i + 2])) out.push([c, i]); }); return out; }
    static flood(cols, seeds) {
      const hit = new Set(), q = []; for (const [c, i] of seeds) for (let k = 0; k < 3; k++) q.push([c, i + k]);
      while (q.length) { const [c, i] = q.pop(), key = c * 100 + i; if (hit.has(key)) continue; hit.add(key); const p = cols[c][i]; for (const [x, y] of [[c - 1, i], [c + 1, i], [c, i - 1], [c, i + 1]]) if (cols[x] && cols[x][y] && p.sameAs(cols[x][y])) q.push([x, y]); }
      return hit;
    }
    resolve() {
      const seeds = Game.runs(this.cols); if (!seeds.length) { this.chain = 0; return false; }
      const hit = Game.flood(this.cols, seeds), broke = new Set(); this.chain++;
      for (const k of hit) { const c = Math.floor(k / 100), i = k % 100; for (const [x, y] of [[c - 1, i], [c + 1, i], [c, i - 1], [c, i + 1]]) if (this.cols[x] && this.cols[x][y] && this.cols[x][y].bag) broke.add(this.cols[x][y]); }
      const gone = []; for (const k of hit) gone.push({ p: this.cols[Math.floor(k / 100)][k % 100], col: Math.floor(k / 100), row: k % 100 }); this.cols = this.cols.map((l, c) => l.filter((p, i) => !hit.has(c * 100 + i))); for (const p of broke) p.bag = false;
      this.kills += gone.length; this.merges++; this.maxLv = Math.max(this.maxLv, this.chain); if (this.chain > 1) this.heal(RULES.chainHeal * this.chain);
      this.emit('pop', { gone, chain: this.chain }); const dmg = gone.length * (1 + RULES.chain * (this.chain - 1)); this.later(0.35, () => { this.emit('bosshit', { dmg }); if (this.boss.takeDamage(dmg)) { this.emit('bossdead', {}); this.finish('win'); } }); return true;
    }
    update(dt) {
      this.t += dt; if (this.over) return; this.runJobs(dt); if (this.over) return; this.boss.flash = Math.max(0, this.boss.flash - dt);
      if (this.settle > 0) { this.settle -= dt; if (this.settle <= 0 && this.resolve()) this.settle = RULES.tick; }
      else { this.rowT -= dt * this.rush; if (this.rowT <= 0) { this.orderT <= 0 ? (this.orderT = RULES.boss.order, this.emit('order', {}), this.addRow(RULES.boss.bags + (this.level > 2 ? 1 : 0))) : this.addRow(); this.rowT = this.interval; } }
      this.orderT -= dt;
    }
  }
  root.DXT = { RULES, Game, Piece };
  if (typeof module !== 'undefined') module.exports = root.DXT;
})(typeof window !== 'undefined' ? window : globalThis);
