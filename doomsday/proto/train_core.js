/* 둠스데이 익스프레스 시험판 — 규칙만 (화면 코드 없음 → node 로 자동 플레이 가능)
   구조: Game(진행) ─ Train(편성·합체) ─ Car(무기 칸: Gun/Cannon/Flame) / Zombie / Pickup / Barrier / Boss
   좌표: lane 0~2, a = 기관차 앞머리에서 앞쪽으로 떨어진 거리(px). 화면은 events 를 읽어 연출만 한다. */
(function (root) {
  'use strict';
  const { clamp, Damageable, BaseGame } = root.DXB || require('./base.js');
  const RULES = {
    laneX: [82, 195, 308], carLen: 50, maxCars: 5, hp: 100,
    speed: 150, steer: 620, rowGap: 330, firstRow: 380, rows: 10, view: 470,
    grow: 2.6,                       // 합체 한 단계마다 화력 배율 (칸 2개를 합치면 2개보다 세다)
    cars: {
      gun: { name: '기관총', color: '#ffd23d', dmg: 6, every: 0.36, range: 430 },
      cannon: { name: '대포', color: '#ff8a3d', dmg: 17, every: 1.35, range: 440, radius: 62 },
      flame: { name: '화염', color: '#ff5a4a', dmg: 4.2, every: 0.2, range: 215 },
    },
    zombies: {
      office: { hp: 13, bite: 5, walk: 16, size: 58 },
      box: { hp: 26, bite: 8, walk: 12, size: 62 },
      riot: { hp: 62, bite: 14, walk: 8, size: 70 },
    },
    barrierBite: 26, barrierHp: 95,
    eject: { dmg: 60, range: 420 },  // 자리가 꽉 차면 맨 앞 칸이 앞으로 날아가 터짐
    boss: { hp: 1750, hold: 285, hit: 20, warn: 0.95, every: 1.9, minEvery: 0.95, limit: 12.5, charge: 45 },   // limit 초 안에 못 잡으면 들이받음
    mergeHeal: 5,
  };

  class Zombie extends Damageable {
    constructor(kind, lane, a, dx, power) {
      const d = RULES.zombies[kind]; super(d.hp * power);
      this.kind = kind; this.lane = lane; this.a = a; this.dx = dx; this.bite = d.bite; this.walk = d.walk; this.size = d.size; this.danger = 0;
    }
    onRam() {}                       // 들이받혔을 때 추가로 생기는 일 (종류마다 다름)
    get x() { return RULES.laneX[this.lane] + this.dx; }
    update(dt) { this.a -= this.walk * dt; this.flash = Math.max(0, this.flash - dt); }
  }
  class Barrier extends Damageable {
    constructor(lane, a, power) { super(RULES.barrierHp * power); this.kind = 'barrier'; this.lane = lane; this.a = a; this.dx = 0; this.bite = RULES.barrierBite; this.size = 60; this.isWall = true; this.danger = 8; }
    onRam(g) { const c = g.train.cars.length > 1 ? g.train.loseTail() : null; g.emit('crash', { lost: c, x: this.x }); }   // 벽: 꼬리 칸을 잃음
    get x() { return RULES.laneX[this.lane]; }
    update(dt) { this.flash = Math.max(0, this.flash - dt); }
  }

  /* 무기 칸: 같은 명령 fire(), 종류마다 다른 동작 */
  class Car {
    constructor(id, lv) { this.id = id; this.lv = lv || 1; this.def = RULES.cars[id]; this.cd = 0.2; this.pop = 0; }
    get dmg() { return this.def.dmg * Math.pow(RULES.grow, this.lv - 1); }
    get dps() { return this.dmg / this.def.every; }
    update(dt, game, pos) { this.pop = Math.max(0, this.pop - dt); this.cd -= dt; if (this.cd <= 0 && this.fire(game, pos)) this.cd += this.def.every; if (this.cd < 0) this.cd = 0; }
    fire() { return false; }
    sameAs(o) { return !!o && o.id === this.id && o.lv === this.lv; }
  }
  class GunCar extends Car {        // 어느 선로든 제일 가까운 하나
    fire(g, pos) { const t = g.nearest(this.def.range); if (!t) return false; g.emit('shot', { from: pos, x: t.x, a: t.a, lv: this.lv }); g.damage(t, this.dmg); return true; }
  }
  class CannonCar extends Car {     // 가장 뭉친 곳에 포탄 (넓게)
    fire(g, pos) { const t = g.densest(this.def.range, this.def.radius); if (!t) return false; const r = this.def.radius * (1 + 0.12 * (this.lv - 1)); g.emit('shell', { from: pos, x: t.x, a: t.a, r, lv: this.lv }); g.later(0.22, () => g.blast(t.x, t.a - 20, r, this.dmg)); return true; }
  }
  class FlameCar extends Car {      // 지금 내가 선 선로 앞을 태움
    fire(g, pos) { const l = g.inLane(g.train.lane, this.def.range); if (!l.length) return false; g.emit('flame', { from: pos, x: RULES.laneX[g.train.lane], range: this.def.range, lv: this.lv }); for (const t of l) g.damage(t, this.dmg); return true; }
  }
  const CarFactory = { map: { gun: GunCar, cannon: CannonCar, flame: FlameCar }, create(id, lv) { return new this.map[id](id, lv); } };

  class Train {
    #hist = [];
    constructor() { this.cars = []; this.lane = 1; this.x = RULES.laneX[1]; this.dist = 0; this.#hist = [{ d: -1e4, x: this.x }]; }
    get tail() { return this.cars[this.cars.length - 1] || null; }
    steer(lane) { this.lane = clamp(lane, 0, 2); }
    update(dt, speed) {
      const tx = RULES.laneX[this.lane], m = RULES.steer * dt; this.x += clamp(tx - this.x, -m, m); this.dist += speed * dt;
      this.#hist.push({ d: this.dist, x: this.x }); if (this.#hist.length > 900) this.#hist.splice(1, 300);
    }
    /* 뒤 칸은 기관차가 지나간 길을 그대로 따라온다 */
    xAt(back) { const d = this.dist - back, h = this.#hist; for (let i = h.length - 1; i > 0; i--) if (h[i - 1].d <= d) { const p = h[i - 1], q = h[i], k = q.d === p.d ? 1 : clamp((d - p.d) / (q.d - p.d), 0, 1); return p.x + (q.x - p.x) * k; } return this.x; }
    posOf(i) { const back = RULES.carLen * (i + 1) + 14; return { x: this.xAt(back), a: -back }; }
    /* 꼬리에 붙이기 → 이웃이 같으면 연쇄 합체 → 넘치면 맨 앞 칸 발사 */
    attach(car, emit) {
      this.cars.push(car); emit('attach', { car, i: this.cars.length - 1 });
      let chain = 0;
      while (this.cars.length > 1 && this.tail.sameAs(this.cars[this.cars.length - 2])) { this.cars.pop(); this.tail.lv++; this.tail.pop = 0.35; chain++; emit('merge', { car: this.tail, i: this.cars.length - 1, chain }); }
      return this.cars.length > RULES.maxCars ? this.cars.shift() : null;
    }
    loseTail() { return this.cars.pop() || null; }
    get power() { return this.cars.reduce((s, c) => s + c.dps, 0); }
  }

  class Boss extends Damageable {
    constructor(power) { super(RULES.boss.hp * power); this.isBoss = true; this.a = 640; this.lane = 1; this.sx = RULES.laneX[1]; this.t = 0; this.warn = null; this.next = 1.6; this.n = 0; this.pose = 0; this.size = 150; this.left = RULES.boss.limit; }
    get x() { return this.sx; }
    update(dt, g) {
      this.flash = Math.max(0, this.flash - dt); this.t += dt;
      if (this.a > RULES.boss.hold) { this.a -= 190 * dt; return; }
      this.sx += clamp(RULES.laneX[this.lane] - this.sx, -240 * dt, 240 * dt);
      this.left -= dt; if (this.left <= 0) { this.left = 3; g.emit('charge', {}); g.hurt(RULES.boss.charge, 'time'); }
      if (this.warn) {
        this.warn.t -= dt; this.pose = 1;
        if (this.warn.t <= 0) { g.emit('slam', { lanes: this.warn.lanes }); if (this.warn.lanes.includes(g.train.lane)) g.hurt(RULES.boss.hit, 'boss'); this.warn = null; this.pose = 2; this.next = Math.max(RULES.boss.minEvery, RULES.boss.every - this.n * 0.13); }
        return;
      }
      this.next -= dt; if (this.next < 0.6) this.pose = 0;
      if (this.next <= 0) {
        this.n++; const lanes = [g.train.lane];                       // 내가 선 선로를 노림
        if (this.n % 3 === 0) lanes.push((g.train.lane + (g.rand() < 0.5 ? 1 : 2)) % 3);
        this.warn = { lanes, t: RULES.boss.warn, max: RULES.boss.warn }; this.lane = lanes[0]; g.emit('warn', { lanes });
      }
    }
  }

  class Game extends BaseGame {
    constructor(opt) {
      super(opt || {}, RULES.hp); this.power = 0.9 + (this.level - 1) * 0.13;
      this.train = new Train(); this.foes = []; this.pickups = []; this.boss = null; this.speed = RULES.speed;
      this.rowN = 0; this.nextRow = RULES.firstRow; this.rowId = 0;
      this.train.attach(CarFactory.create('gun', 1), () => {});
    }
    get progress() { return this.boss ? 1 : clamp(this.train.dist / (RULES.firstRow + RULES.rowGap * RULES.rows), 0, 1); }
    steer(lane) { this.train.steer(lane); }

    /* ---------- 표적 ---------- */
    targets(range) { const l = this.foes.filter(z => !z.dead && z.a > -10 && z.a < range); if (this.boss && !this.boss.dead && this.boss.a < range + 60) l.push(this.boss); return l; }
    nearest(range) { let b = null; for (const z of this.targets(range)) if (!b || z.a < b.a) b = z; return b; }
    inLane(lane, range) { const x = RULES.laneX[lane]; return this.targets(range).filter(z => z.isBoss || Math.abs(z.x - x) < 52); }
    densest(range, r) { const l = this.targets(range); let b = null, s = 0; for (const z of l) { let k = z === this.boss ? 4 : 0; for (const o of l) if (Math.hypot(o.x - z.x, o.a - z.a) < r) k++; if (k > s) { s = k; b = z; } } return b; }
    blast(x, a, r, dmg) { this.emit('boom', { x, a, r }); for (const z of this.targets(700)) if (Math.hypot(z.x - x, z.a - a) < r + (z.isBoss ? 60 : 12)) this.damage(z, dmg); }

    /* ---------- 앞길 만들기: 갖고 싶은 칸일수록 좀비가 지킨다 ---------- */
    spawnRow(a) {
      const ids = Object.keys(RULES.cars), n = this.rowN, tail = this.train.tail, id = ++this.rowId;
      const types = [0, 1, 2].map(() => ids[Math.floor(this.rand() * ids.length)]);
      if (new Set(types).size === 1) types[Math.floor(this.rand() * 3)] = ids[(ids.indexOf(types[0]) + 1) % 3];
      const skip = n > 1 && this.rand() < 0.45 ? Math.floor(this.rand() * 3) : -1;   // 가끔 빈 선로
      const k = this.boss ? 0 : Math.min(1, n / RULES.rows);
      let hard = Math.floor(this.rand() * 3);
      const want = [0, 1, 2].filter(l => tail && types[l] === tail.id && l !== skip);
      if (want.length && this.rand() < 0.62) hard = want[Math.floor(this.rand() * want.length)];
      for (let l = 0; l < 3; l++) {
        const lv = n >= 4 && this.rand() < 0.22 ? 2 : 1;
        if (l !== skip) this.pickups.push({ id: types[l], lv, lane: l, a: a + 40, row: id, taken: false });
        if (this.boss || n === 0) continue;
        if (l === hard) this.horde(l, a - 30, 6 + Math.round(8 * k), k);
        else if (n > 1 && this.rand() < 0.28 + 0.2 * k) this.foes.push(new Barrier(l, a - 40, this.power * (1 + k)));
        else if (this.rand() < 0.5) this.horde(l, a - 20, 2 + Math.round(3 * k), k * 0.6);
      }
      this.rowN++;
    }
    horde(lane, a, n, k) {
      for (let i = 0; i < n; i++) {
        const r = this.rand(), kind = r < k * 0.24 ? 'riot' : r < 0.2 + k * 0.3 ? 'box' : 'office';
        this.foes.push(new Zombie(kind, lane, a - 60 + Math.floor(i / 3) * 34 + this.rand() * 12, (i % 3 - 1) * 27 + (this.rand() - 0.5) * 10, this.power * (1 + 0.9 * k)));
      }
    }

    /* ---------- 한 걸음 ---------- */
    update(dt) {
      if (this.over) { this.t += dt; return; }
      this.t += dt; const mv = this.speed * dt, tr = this.train;
      tr.update(dt, this.speed);
      this.runJobs(dt);
      for (const z of this.foes) { z.a -= mv; z.update(dt); }
      for (const p of this.pickups) p.a -= mv;
      this.nextRow -= mv;
      if (this.nextRow <= RULES.firstRow && (this.rowN < RULES.rows || this.boss)) { const at = this.nextRow + 280; this.spawnRow(at); this.nextRow += this.boss ? RULES.rowGap * 1.25 : RULES.rowGap; }
      if (!this.boss && this.rowN >= RULES.rows && this.nextRow < 60) { this.boss = new Boss(this.power); this.emit('boss', {}); }
      if (this.boss) { this.boss.update(dt, this); if (this.boss.dead) { this.finish('win'); return; } }
      this.collide();
      tr.cars.forEach((c, i) => c.update(dt, this, tr.posOf(i)));
      this.foes = this.foes.filter(z => !z.dead && z.a > -480); this.pickups = this.pickups.filter(p => !p.taken && p.a > -480);
    }
    collide() {
      const tr = this.train;
      for (const z of this.foes) {
        if (z.dead) continue;
        if (z.a < 12 && z.a > -40 && Math.abs(z.x - tr.x) < 44) {        // 기관차로 들이받음: 부수지만 아프다
          const bite = z.bite * (0.35 + 0.65 * z.life); z.takeDamage(1e9); this.kills++; this.emit('kill', { z, x: z.x, a: z.a, how: 'ram' }); this.hurt(bite, z.kind);
          z.onRam(this);
        }
      }
      for (const p of this.pickups) if (!p.taken && p.a < 16 && p.a > -30 && Math.abs(RULES.laneX[p.lane] - tr.x) < 40) this.take(p);
    }
    take(p) {
      for (const q of this.pickups) if (q.row === p.row) q.taken = true;      // 한 줄에서 하나만
      const out = this.train.attach(CarFactory.create(p.id, p.lv), (t, d) => { if (t === 'merge') { this.merged(d.car); this.heal(RULES.mergeHeal * d.car.lv); } this.emit(t, d); });
      if (out) { const lane = this.train.lane, dmg = RULES.eject.dmg * Math.pow(2, out.lv - 1); this.emit('eject', { car: out, lane }); this.later(0.45, () => { for (let i = 0; i < 4; i++) this.blast(RULES.laneX[lane], 70 + i * 90, 60, dmg / 2); }); }
    }
  }
  root.DXP = { RULES, Game, Train, CarFactory };
  if (typeof module !== 'undefined') module.exports = root.DXP;
})(typeof window !== 'undefined' ? window : globalThis);
