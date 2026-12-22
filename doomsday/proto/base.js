/* 시험판 공통 규칙 틀: 체력(Damageable) · 진행(BaseGame: 체력, 예약 작업, 화면에 알릴 일) */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  class Damageable {
    #hp;
    constructor(hp) { this.#hp = hp; this.maxHp = hp; this.dead = false; this.flash = 0; }
    get life() { return Math.max(0, this.#hp / this.maxHp); }
    get hpLeft() { return this.#hp; }
    takeDamage(n) { if (this.dead) return false; this.#hp -= n; this.flash = 0.08; if (this.#hp <= 0) this.dead = true; return this.dead; }
  }
  class BaseGame {
    #hp; #max; #jobs = [];
    constructor(opt, hp) { this.rand = opt.rand || Math.random; this.level = opt.level || 1; this.#hp = this.#max = hp; this.t = 0; this.events = []; this.over = null; this.lostBy = ''; this.kills = 0; this.merges = 0; this.maxLv = 1; }
    get hp() { return Math.max(0, this.#hp); }
    emit(type, data) { this.events.push(Object.assign({ type }, data)); }
    later(s, fn) { this.#jobs.push({ t: s, fn }); }
    runJobs(dt) { for (const j of this.#jobs) j.t -= dt; const due = this.#jobs.filter(j => j.t <= 0); this.#jobs = this.#jobs.filter(j => j.t > 0); for (const j of due) j.fn(); }
    heal(n) { this.#hp = Math.min(this.#max, this.#hp + n); }
    hurt(n, by) { if (this.over) return; this.#hp -= n; this.emit('hurt', { n, by }); if (this.#hp <= 0) { this.lostBy = by; this.finish('lose'); } }
    finish(r) { if (this.over) return; this.over = r; this.emit(r, {}); }
    merged(car) { this.merges++; this.maxLv = Math.max(this.maxLv, car.lv); }
    damage(z, n) { if (!z || z.dead) return; if (z.takeDamage(n)) { this.kills++; this.emit(z.isBoss ? 'bossdead' : 'kill', { z, x: z.x, a: z.a, how: 'shot' }); } }
  }
  root.DXB = { clamp, Damageable, BaseGame };
  if (typeof module !== 'undefined') module.exports = root.DXB;
})(typeof window !== 'undefined' ? window : globalThis);
