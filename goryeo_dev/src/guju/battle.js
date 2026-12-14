/* ---------- 병종 표 (구주대첩: 병사 1명 = 100명) ---------- */
const TYPES = [
  { key: 'inf', team: 0, hp: 14, speed: 60, reach: 34, dmg: 1.3, cd: 1, mass: 1.2, r: 15, face: 1, brace: true, fr: { idle: ['gs_w2'], walk: ['gs_w1', 'gs_w2', 'gs_w3', 'gs_w4'], atk: ['gs_a1', 'gs_a2'], hit: ['gs_hit'] }, corpse: 'gs_dead' },
  { key: 'arc', team: 0, hp: 7, speed: 62, reach: 28, dmg: .8, cd: 1.2, mass: .9, r: 14, face: 1, ranged: 560, fr: { idle: ['ga_nock'], walk: ['ga_w1', 'ga_w2', 'ga_w3', 'ga_w4'], atk: ['ga_rel'], draw: ['ga_draw'], hit: ['ga_rel'] }, corpse: 'ga_dead' },
  { key: 'gcav', team: 0, hp: 24, speed: 150, reach: 44, dmg: 2.2, cd: 1, mass: 3, r: 21, face: 1, cav: true, fr: { idle: ['gc_w1'], walk: ['gc_w1', 'gc_w2', 'gc_w3', 'gc_w4'], atk: ['gc_a1', 'gc_a2'], hit: ['gc_hit'] }, corpse: 'gc_dead' },
  { key: 'kcav', team: 1, hp: 22, speed: 150, reach: 44, dmg: 2.4, cd: 1, mass: 3, r: 21, face: 1, cav: true, fr: { idle: ['kv_w1'], walk: ['kv_w1', 'kv_w2', 'kv_w3', 'kv_w4'], atk: ['kv_a1', 'kv_a2'], hit: ['kv_hit'] }, corpse: 'kv_dead' },
  { key: 'kinf', team: 1, hp: 11, speed: 58, reach: 34, dmg: 1.2, cd: 1.1, mass: 1.1, r: 15, face: 1, fr: { idle: ['ks_w2'], walk: ['ks_w1', 'ks_w2', 'ks_w3', 'ks_w4'], atk: ['ks_a1', 'ks_a2'], hit: ['ks_hit'] }, corpse: 'ks_dead' },
  { key: 'karc', team: 1, hp: 6, speed: 60, reach: 28, dmg: .8, cd: 1.2, mass: .9, r: 14, face: 1, ranged: 520, fr: { idle: ['ka_w2'], walk: ['ka_w1', 'ka_w2', 'ka_w3', 'ka_w4'], atk: ['ka_rel'], draw: ['ka_draw'], hit: ['ka_hit'] }, corpse: 'ka_dead' },
  { key: 'kgen', team: 1, hp: 90, speed: 70, reach: 50, dmg: 3, cd: .9, mass: 5, r: 24, face: 1, fr: { idle: ['kc_w2'], walk: ['kc_w1', 'kc_w2', 'kc_w3', 'kc_w4'], atk: ['kc_a1', 'kc_a2'], hit: ['kc_hit'] }, corpse: 'kc_dead' }
];
const T_INF = 0, T_ARC = 1, T_GCAV = 2, T_KCAV = 3, T_KINF = 4, T_KARC = 5, T_KGEN = 6;
const STREAM_Y = 520; // 석천(거란 퇴로를 가로지르는 개울)

/* ---------- 판 하나 ---------- */
class Stage {
  constructor(seed) {
    const R = this.R = new Rng(seed);
    this.hidden = { wind: R.next() < .6, windT: 45 + R.next() * 30, kResolve: .9 + R.next() * .2, luck: .92 + R.next() * .16, cavWaves: R.next() < .5 ? 2 : 3 };
    this.st = { flank: false, wind: false, gRouted: false, kRouted: false, pursue: false, hold: false, volley: 0, advance: false, kimIn: false };
    this.army = new Army(); this.groups = []; this.log = []; this.t = 0; this.arrows = []; this.dec = {}; this.phase = 'brief'; this.pings = []; this.fleeWhy = [{ wound: 0, surround: 0, cmd: 0, rout: 0 }, { wound: 0, surround: 0, cmd: 0, rout: 0 }]; this.fleeN = [0, 0]; this.fled = [0, 0];
    this.compose('deep', 'rear'); this.phase = 'brief';
  }
  // 양군 배치(결정 1·2가 바뀌면 처음부터 다시 세움)
  compose(d1, d2) { this.army = new Army(); this.groups = []; this.#placeKhitan(); this.#placeGoryeo(d1, d2); }
  ev(s, w = 1) { this.log.push({ t: this.t, s, w }); }
  ping(x, y, s, cls = '', cam = false) { this.pings.push({ x, y, s, cls, t: this.t }); if (cam) this.camEv = { x, y, until: this.t + 3 }; }
  group(team, opt = {}) { const g = Object.assign({ team, members: [], mode: 'hold', gx: 0, gy: 0 }, opt); this.groups.push(g); return this.groups.length - 1; }
  block(t, g, n, cx, cy, cols, gap) { for (let k = 0; k < n; k++) { const row = k / cols | 0, ox = (k % cols - (cols - 1) / 2 + (row % 2 ? .5 : 0)) * gap + (Math.random() - .5) * 12, oy = (row - (n / cols) / 2) * gap * .75 + (Math.random() - .5) * 10; const i = this.army.add(t, cx + ox, cy + oy, g, ox, oy); if (i >= 0) this.groups[g].members.push(i); } const G = this.groups[g]; G.gx = cx; G.gy = cy; G.hx = cx; G.hy = cy; }
  // 거란 10만: 기병 양 날개 + 중앙 기병 + 보병 + 궁수
  #placeKhitan() {
    this.kL = this.group(1, { cav: true, name: '거란 좌익 기병' }); this.block(T_KCAV, this.kL, 230, 900, 1050, 23, 40);
    this.kR = this.group(1, { cav: true, name: '거란 우익 기병' }); this.block(T_KCAV, this.kR, 230, 2100, 1050, 23, 40);
    this.kC = this.group(1, { cav: true, name: '거란 중앙 기병' }); this.block(T_KCAV, this.kC, 190, 1500, 980, 19, 40);
    this.kI = this.group(1, { name: '거란 보병' }); this.block(T_KINF, this.kI, 300, 1500, 820, 30, 30);
    this.kA = this.group(1, { arch: true, name: '거란 궁수' }); this.block(T_KARC, this.kA, 50, 1500, 700, 25, 30);
    this.kG = this.group(1, { name: '소배압 본진' }); this.cmd = this.army.add(T_KGEN, 1500, 640, this.kG); this.groups[this.kG].members.push(this.cmd); this.block(T_KCAV, this.kG, 30, 1500, 600, 10, 40);
  }
  // 결정 1(진형)·결정 2(김종현 기병 위치)
  applyPre(d1, d2) { this.dec.d1 = d1; this.dec.d2 = d2; this.compose(d1, d2); this.phase = 'battle';
    if (d1 === 'archers') this.ev('궁수를 앞세워 화살로 먼저 맞기로 했다', 1); if (d1 === 'wide') this.ev('진을 넓게 펼쳐 거란 기병의 우회를 막았다', 1); if (d1 === 'deep') this.ev('진을 두텁게 세워 기병 돌격을 받기로 했다', 1);
    this.ev(`김종현 기병이 ${{ left: '서쪽 숲 뒤', right: '동쪽 숲 뒤', rear: '본진 뒤' }[d2]}에 숨었다`, 1);
  }
  #placeGoryeo(d1, d2) {
    const wide = d1 === 'wide', front = d1 === 'archers';
    // 고려 20만 8천: 보병 세 덩어리 + 궁수
    const iy = 2250, cols = wide ? 30 : 22;
    this.gC = this.group(0, { name: '고려 중군' }); this.block(T_INF, this.gC, 600, 1500, iy, cols + 6, 30);
    this.gL = this.group(0, { name: '고려 좌군' }); this.block(T_INF, this.gL, 440, wide ? 620 : 860, iy + (wide ? 60 : 20), cols, 30);
    this.gR = this.group(0, { name: '고려 우군' }); this.block(T_INF, this.gR, 440, wide ? 2380 : 2140, iy + (wide ? 60 : 20), cols, 30);
    this.gA = this.group(0, { arch: true, name: '고려 궁수' }); this.block(T_ARC, this.gA, 380, 1500, front ? iy - 260 : iy + 330, front ? 38 : 34, 28);
    // 김종현 기병: 플레이어(장수) + 기병 100(=1만)
    const pos = { left: [260, 1500], right: [2740, 1500], rear: [1500, 2900] }[d2];
    this.hero = new Hero(pos[0], pos[1]); this.hero.dir = d2 === 'left' ? 0 : d2 === 'right' ? 4 : 6;
    this.guardGroup = this.group(0, { guard: true, cav: true, name: '김종현 기병' }); this.block(T_GCAV, this.guardGroup, 99, pos[0], pos[1] + 60, 11, 44);
    this.n0 = [0, 0]; for (const g of this.groups) this.n0[g.team] += g.members.length; this.n0[0] += 1;
  }
  applyMid(c) {
    this.dec.mid = c; const S = this.st;
    if (c === 'advance') { S.advance = true; for (const g of [this.gC, this.gL, this.gR]) { const G = this.groups[g]; G.mode = 'advance'; } this.ev('본진에 전진을 명했다', 1); this.ping(1500, 2100, '본진 전진', 't'); }
    if (c === 'hold') { S.hold = true; this.ev('본진에 그 자리를 지키며 버티라 했다', 1); this.ping(1500, 2200, '버텨라', 't'); }
    if (c === 'volley') { S.volley = this.t + 8; this.ev('궁수에게 일제히 쏘게 했다', 1); this.ping(1500, 2300, '일제 사격', 't'); }
  }
  applyLate(c) { this.dec.late = c; this.lateT = this.t; if (c === 'pursue') { this.st.pursue = true; for (const g of this.groups) if (g.team === 0 && !g.guard) g.mode = 'pursue'; this.ev('석천 너머까지 쫓으라 명했다', 1); } else { this.ev('진영을 지키며 거둬들였다', 1); } }

  step(dt) {
    if (this.phase !== 'battle') return;
    this.t += dt; const A = this.army, G = A.grid, n = A.n, S = this.st;
    for (let i = 0; i < n; i++) { A.ox[i] = A.x[i]; A.oy[i] = A.y[i]; }
    this.#groups(dt);
    G.build(n, A.x, A.y, A.alive);
    this.#hero(dt);
    if (!S.wind && this.hidden.wind && this.t > this.hidden.windT) { S.wind = true; this.ev('남쪽에서 비바람이 몰아쳐 거란군 쪽으로 불었다', 3); this.flashMsg('비바람이 북쪽으로 몰아친다'); this.ping(1500, 1400, '남풍·비바람', 't', false); }
    for (let i = 0; i < n; i++) {
      if (!A.alive[i] || A.gone[i]) continue; const T = TYPES[A.type[i]], g = this.groups[A.grp[i]];
      A.fl[i] = Math.max(0, A.fl[i] - dt * 6); A.lean[i] *= Math.max(0, 1 - dt * 6); A.cd[i] -= dt; A.anim[i] += dt;
      let mx = 0, my = 0, sp = T.speed * (.92 + ((i * 2654435761) >>> 0) % 100 / 600);
      if (A.y[i] > STREAM_Y - 40 && A.y[i] < STREAM_Y + 40) sp *= .45; // 개울을 건널 때 느려짐
      if (A.st[i] === 3 || A.st[i] === 4 || A.st[i] === 6) { if ((A.stT[i] -= dt) <= 0) { if (A.st[i] === 6) this.#shoot(i); A.st[i] = 0; } }
      else if (A.flee[i]) { const dir = T.team === 1 ? -1 : 1; mx = (A.sx[i] % 200) / 900; my = dir; sp *= 1.25; if (T.team === 1 ? A.y[i] < 60 : A.y[i] > WH - 40) { A.alive[i] = 0; A.gone[i] = 1; this.fled[T.team]++; } }
      else { const [ux, uy, act] = this.#think(i, T, g, dt); mx = ux; my = uy; if (act) { A.mv[i] = 0; continue; } }
      if (T.cav && g.mode === 'charge' && !A.flee[i]) sp *= 1.25;
      const vx = mx * sp + A.px[i], vy = my * sp + A.py[i]; A.x[i] += vx * dt; A.y[i] += vy * dt; A.spd[i] = Math.hypot(mx * sp, my * sp);
      if (Math.abs(mx) > .15) A.face[i] = mx > 0 ? 1 : -1;
      const dm = Math.max(0, 1 - dt * 7); A.px[i] *= dm; A.py[i] *= dm; A.mv[i] = mx || my ? 1 : 0;
    }
    G.build(n, A.x, A.y, A.alive);
    for (let i = 0; i < n; i++) {
      if (!A.alive[i]) continue; const Ti = TYPES[A.type[i]], xi = A.x[i], yi = A.y[i];
      G.each(xi, yi, 44, j => { if (j <= i || !A.alive[j]) return; const Tj = TYPES[A.type[j]], dx = A.x[j] - xi, dy = (A.y[j] - yi) * 1.5, d2 = dx * dx + dy * dy, m = Ti.r + Tj.r; if (d2 >= m * m || d2 === 0) return; const d = Math.sqrt(d2), o = (m - d) * .5, nx = dx / d, ny = dy / d / 1.5, wi = Tj.mass / (Tj.mass + Ti.mass), wj = 1 - wi; A.x[i] -= nx * o * wi; A.y[i] -= ny * o * wi; A.x[j] += nx * o * wj; A.y[j] += ny * o * wj; });
    }
    for (let i = 0; i < n; i++) if (A.alive[i]) { A.x[i] = clamp(A.x[i], 20, WW - 20); A.y[i] = clamp(A.y[i], 30, WH - 20); }
    this.#arrows(dt); this.#morale(dt);
    this.pings = this.pings.filter(p => this.t - p.t < 3);
  }
  // 무리 단위 판단: 거란 기병은 파도처럼 돌격했다 물러나 다시 돌격
  #groups(dt) {
    const A = this.army;
    for (const g of this.groups) {
      let cx = 0, cy = 0, c = 0; for (const i of g.members) if (A.alive[i] && !A.gone[i] && !A.flee[i]) { cx += A.x[i]; cy += A.y[i]; c++; }
      const prev = g.alive ?? c; g.alive = c; if (!c) continue; g.cx = cx / c; g.cy = cy / c; g.c0 = g.c0 || c;
      if (g.team !== 1) continue;
      g.timer = (g.timer || 0) + dt;
      if (g.cav && g !== this.groups[this.kG]) {
        const tgt = this.#nearestFoe(g.cx, g.cy, 0);
        if (g.mode === 'hold' && this.t > (g === this.groups[this.kC] ? 6 : 9)) { g.mode = 'charge'; g.timer = 0; g.wave = (g.wave || 0) + 1; g.lossAtCharge = c; this.ping(g.cx, g.cy, `${g.name} 돌격`, 'r', g.wave === 1 && g === this.groups[this.kC]); }
        if (g.mode === 'charge') { if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; } if (g.timer > 14 || c < g.lossAtCharge * .7) { if ((g.wave || 0) < this.hidden.cavWaves) { g.mode = 'regroup'; g.timer = 0; g.gx = g.hx; g.gy = g.hy - 120; } else { g.mode = 'melee'; } } }
        if (g.mode === 'regroup' && g.timer > 7) { g.mode = 'hold'; g.timer = -1e9; this.t > 0 && (g.mode = 'charge', g.timer = 0, g.wave++, g.lossAtCharge = c, this.ping(g.cx, g.cy, `${g.name} 재돌격`, 'r')); }
        if (g.mode === 'melee' && tgt) { g.gx = tgt[0]; g.gy = tgt[1]; }
      } else if (g === this.groups[this.kI]) { if (this.t > 14) { g.mode = 'advance'; const tgt = this.#nearestFoe(g.cx, g.cy, 0); if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; } } }
      else if (g.arch) { g.gx = 1500; g.gy = Math.max(700, (this.groups[this.kI].cy || 820) - 160); }
    }
    for (const id of [this.gC, this.gL, this.gR]) { const g = this.groups[id]; if (!g.alive) continue; if (g.mode === 'advance') { const tgt = this.#nearestFoe(g.cx, g.cy, 1); if (tgt) { g.gx = g.cx + (tgt[0] - g.cx) * .3; g.gy = Math.min(g.hy, tgt[1] + 60); } } else if (g.mode === 'pursue') { g.gx = g.cx; g.gy = 120; } else { g.gx = g.hx; g.gy = g.hy; } }
  }
  #nearestFoe(x, y, team) { let best = null, bd = 1e9; for (const g of this.groups) if (g.team !== team && g.alive && g.cx != null && !g.guard) { const d = Math.hypot(g.cx - x, g.cy - y); if (d < bd) { bd = d; best = [g.cx, g.cy]; } } const h = this.hero; if (team === 1 && h && h.alive) { const d = Math.hypot(h.x - x, h.y - y); if (d < bd) best = [h.x, h.y]; } return best; }
  // 장수(김종현): 돌격으로 밟고 지나가며 밀쳐냄, 베기
  #hero(dt) {
    const h = this.hero; if (!h || !h.alive) return; const A = this.army, G = A.grid;
    h.update(dt, this.st); h.x = clamp(h.x, 30, WW - 30); h.y = clamp(h.y, 40, WH - 20);
    const v = Math.hypot(h.vx, h.vy);
    if (v > 150) G.each(h.x, h.y, 64, j => {
      if (!A.alive[j] || A.inv[j] > this.t) return; const dx = A.x[j] - h.x, dy = A.y[j] - h.y, d = Math.hypot(dx, dy); if (d > 52 || d === 0) return; const T = TYPES[A.type[j]]; A.inv[j] = this.t + .4;
      if (T.team === 1) { if (h.chargeT > 0) { this.#damage(j, 3, h.x - h.vx * .2, h.y - h.vy * .2, 560, -3); if (!A.alive[j]) this.#heroKill(); } else { A.px[j] += dx / d * 220 / T.mass; A.py[j] += dy / d * 220 / T.mass; } }
      else { A.px[j] += dx / d * 140 / T.mass; A.py[j] += dy / d * 140 / T.mass; }
    });
    if (h.atkT >= 0 && !h.hitDone && h.atkT > .17) { h.hitDone = true; const [fx, fy] = h.facing, cx = h.x + fx * 60, cy = h.y + fy * 48; let n = 0; G.each(cx, cy, 100, j => { if (n >= 4 || !A.alive[j] || TYPES[A.type[j]].team !== 1) return; if (Math.hypot(A.x[j] - cx, A.y[j] - cy) < 90) { this.#damage(j, 5, h.x, h.y, 400, -3); n++; if (!A.alive[j]) this.#heroKill(); } }); if (n) this.shake = Math.min(9, 3 + n); }
    // 적진 옆구리·등 뒤에 닿으면 사기 타격(한 번)
    if (!this.st.kimIn) { let foes = 0; G.each(h.x, h.y, 120, j => { if (A.alive[j] && TYPES[A.type[j]].team === 1) foes++; }); if (foes > 6) { this.st.kimIn = true; this.st.flank = this.t; this.ev('김종현 기병이 거란군의 옆구리를 들이쳤다', 3); this.ping(h.x, h.y, '옆구리 돌입!', 't', false); } }
  }
  #heroKill() { const h = this.hero; h.kills++; if (h.kills % 10 === 0) this.ping(h.x, h.y, `김종현 ${(h.kills * SCALE).toLocaleString()}명 격파`, 't'); }
  heroHurt(d) { const h = this.hero; if (!h || !h.alive) return; if (h.hurt(d)) { this.ev('김종현이 크게 다쳐 물러났다', 3); this.flashMsg('김종현 부상 · 후퇴'); this.st.heroDown = true; } }
  #think(i, T, g, dt) {
    const A = this.army, S = this.st, G = A.grid, h = this.hero;
    if ((A.think[i] -= dt) <= 0) {
      A.think[i] = .24 + Math.random() * .12; let best = -1, bd = T.ranged ? 0 : T.cav ? 170 : 130;
      if (bd) G.each(A.x[i], A.y[i], bd, j => { if (A.alive[j] && !A.gone[j] && TYPES[A.type[j]].team !== T.team && !(A.flee[j] && T.team === 0 && !S.pursue && !g.guard)) { const d = Math.hypot(A.x[j] - A.x[i], A.y[j] - A.y[i]); if (d < bd) { bd = d; best = j; } } });
      A.tgt[i] = best;
      if (T.team === 1 && !T.ranged && h && h.alive) { const d = Math.hypot(h.x - A.x[i], h.y - A.y[i]); if (d < Math.min(bd, 110)) A.tgt[i] = -2; }
    }
    if (A.tgt[i] === -2) { if (!h || !h.alive) A.tgt[i] = -1; else { const dx = h.x - A.x[i], dy = h.y - A.y[i], d = Math.hypot(dx, dy); if (d < T.reach + 24) { if (A.cd[i] <= 0) { A.cd[i] = T.cd; A.st[i] = 4; A.stT[i] = .25; this.heroHurt(T.dmg * (T.cav ? 1.4 : 1)); } return [0, 0, false]; } return [dx / d, dy / d, false]; } }
    let tj = A.tgt[i]; if (tj >= 0 && (!A.alive[tj] || A.gone[tj])) tj = A.tgt[i] = -1;
    if (T.ranged && A.cd[i] <= 0) { const vol = T.team === 0 && S.volley > this.t; A.cd[i] = (vol ? .9 : 2.4) + Math.random() * 1.6; A.st[i] = 6; A.stT[i] = .45; return [0, 0, true]; }
    if (tj >= 0) {
      const dx = A.x[tj] - A.x[i], dy = A.y[tj] - A.y[i], d = Math.hypot(dx, dy);
      if (d < T.reach + 8) { if (A.cd[i] <= 0) { A.cd[i] = T.cd * (.8 + Math.random() * .4); A.st[i] = 4; A.stT[i] = .25; this.#hit(i, tj, T); } return [0, 0, false]; }
      return [dx / d, dy / d, false];
    }
    let gx = g.gx + A.sx[i] * (g.mode === 'charge' ? .6 : 1), gy = g.gy + A.sy[i] * (g.mode === 'charge' ? .4 : 1);
    if (g.guard && h && h.alive) { if (h.order === 'charge') { const [fx, fy] = h.facing; gx = h.x + fx * 180 + A.sx[i] * .5; gy = h.y + fy * 180 + A.sy[i] * .5; } else if (h.order === 'hold') { gx = A.x[i]; gy = A.y[i]; } else { gx = h.x + A.sx[i] * .7; gy = h.y + 60 + Math.abs(A.sy[i]) * .7; } }
    const dx = gx - A.x[i], dy = gy - A.y[i], d = Math.hypot(dx, dy); if (d > 8) { const f = Math.min(1, d / 60); return [dx / d * f, dy / d * f, false]; }
    return [0, 0, false];
  }
  #hit(i, j, T) {
    const A = this.army, S = this.st, Tj = TYPES[A.type[j]]; let dmg = T.dmg, knock = 120;
    // 기병 돌격: 달려든 힘만큼 세게, 그러나 멈춰 선 창병 숲에 박으면 기병도 다침
    if (T.cav && A.spd[i] > 90) { dmg *= 2; knock = 520; if (Tj.brace && !A.mv[j]) { dmg *= .55; knock = 200; this.#damage(i, 1.6, A.x[j], A.y[j], 160, j); } }
    if (Tj.brace && T.cav && !A.mv[j] && S.hold) dmg *= .8;
    if (T.team === 0) { dmg *= this.hidden.luck; if (S.flank && this.t - S.flank < 15) dmg *= 1.25; if (S.wind) dmg *= 1.1; const h = this.hero; if (h && h.alive && Math.abs(h.x - A.x[i]) < 240 && Math.abs(h.y - A.y[i]) < 240) dmg *= 1.2; }
    else dmg *= (2 - this.hidden.luck) * this.hidden.kResolve;
    this.#damage(j, dmg, A.x[i], A.y[i], knock, i);
  }
  #damage(j, dmg, fx, fy, knock, by) {
    const A = this.army, T = TYPES[A.type[j]]; if (!A.alive[j]) return;
    const dx = A.x[j] - fx, dy = A.y[j] - fy, d = Math.hypot(dx, dy) || 1, k = knock / T.mass; A.px[j] += dx / d * k; A.py[j] += dy / d * k; A.fl[j] = .55; A.lean[j] = Math.min(.45, .12 + k / 900) * (dx > 0 ? 1 : -1);
    if (A.st[j] !== 6) { A.st[j] = 3; A.stT[j] = .22; }
    A.hp[j] -= dmg;
    if (A.hp[j] <= 0) { A.alive[j] = 0; A.lost[T.team]++; if (A.flee[j]) this.caught = (this.caught || [0, 0]), this.caught[T.team]++; if (T.corpse) A.corpses.push([A.x[j], A.y[j], T.corpse, dx > 0 ? 1 : -1]); if (j === this.cmd) { this.st.cmdDead = true; this.ev('거란 장수기가 꺾였다', 3); this.flashMsg('거란 본진 장수 쓰러짐'); this.ping(A.x[j], A.y[j], '거란 장수 쓰러짐', 't', true); } }
  }
  #shoot(i) {
    const A = this.army, T = TYPES[A.type[i]], S = this.st; let R = T.ranged * (S.wind ? (T.team === 0 ? 1.15 : .75) : 1), best = -1, bd = 1e9;
    for (let k = 0; k < 12; k++) { const j = Math.random() * A.n | 0; if (A.alive[j] && !A.gone[j] && TYPES[A.type[j]].team !== T.team) { const d = Math.hypot(A.x[j] - A.x[i], A.y[j] - A.y[i]); if (d < bd) { bd = d; best = j; } } }
    if (best < 0 || bd > R) return; A.face[i] = A.x[best] > A.x[i] ? 1 : -1;
    const vol = T.team === 0 && S.volley > this.t;
    for (let v = 0; v < (vol ? 2 : 1); v++) this.arrows.push({ team: T.team, sx: A.x[i], sy: A.y[i] - 50, tx: A.x[best] + (Math.random() - .5) * 60, ty: A.y[best] + (Math.random() - .5) * 40, th: 0, t: 0, T: .7 + bd / 1300 + Math.random() * .2, from: i });
  }
  #arrows(dt) {
    const A = this.army, G = A.grid, S = this.st;
    for (const a of this.arrows) { a.t += dt; if (a.done || a.t < a.T) continue; a.done = true; let hit = -1; G.each(a.tx, a.ty, 22, j => { if (hit < 0 && A.alive[j] && TYPES[A.type[j]].team !== a.team && Math.hypot(A.x[j] - a.tx, A.y[j] - a.ty) < 18) hit = j; }); const p = .38 * (S.wind ? (a.team === 1 ? .45 : 1.2) : 1); if (hit >= 0 && Math.random() < p) this.#damage(hit, 3, a.sx, a.sy, 40, -1); }
    this.arrows = this.arrows.filter(a => a.t < a.T + 2.5);
  }
  // 사기와 도주 판정(양쪽 같은 규칙)
  mor(team) { return this.mors ? this.mors[team] : 100; }
  stg(team) { const m = this.mor(team); return m >= 55 ? 0 : m >= 40 ? 1 : m >= 28 ? 2 : 3; }
  #flee(i, why) { const A = this.army, T = TYPES[A.type[i]]; if (A.flee[i] || !A.alive[i]) return; A.flee[i] = 1; this.fleeN[T.team]++; this.fleeWhy[T.team][why]++; }
  #morale(dt) {
    const A = this.army, S = this.st; this.mt = (this.mt || 0) + dt; if (this.mt < .4) return; this.mt = 0;
    const alive = [0, 0]; for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.gone[i] && !A.flee[i]) alive[TYPES[A.type[i]].team]++; this.alive = alive;
    const lk = A.lost[1] / this.n0[1], lg = A.lost[0] / this.n0[0], fk = this.fleeN[1] / this.n0[1], fg = this.fleeN[0] / this.n0[0];
    const hk = this.hero ? this.hero.kills : 0;
    const mk = 92 * this.hidden.kResolve - 95 * lk - 30 * fk - (S.cmdDead ? 25 : 0) - (S.flank ? 15 : 0) - (S.wind ? 10 : 0) - Math.min(15, hk * .1);
    const mg = 100 - 110 * lg - 30 * fg + (S.flank ? 6 : 0) - (S.heroDown ? 15 : 0);
    this.mors = [mg, mk];
    for (const team of [0, 1]) {
      const st = this.stg(team), routed = team ? S.kRouted : S.gRouted;
      if (st === 3 && !routed) { if (team) { S.kRouted = true; this.ev('거란군이 무너져 북쪽 석천으로 달아났다', 3); this.flashMsg('거란군이 무너진다'); this.ping(1500, 700, '거란 총붕괴', 't', true); } else { S.gRouted = true; this.ev('고려군 대열이 무너졌다', 3); this.flashMsg('고려군이 무너진다'); } for (let i = 0; i < A.n; i++) if (A.alive[i] && TYPES[A.type[i]].team === team && !A.flee[i] && i !== this.cmd) this.#flee(i, 'rout'); }
      if (st === 0 || routed) continue;
      this.fk = ((this.fk || 0) + 1) % 3;
      for (let i = this.fk; i < A.n; i += 3) {
        if (!A.alive[i] || A.flee[i] || A.gone[i] || i === this.cmd) continue; const T = TYPES[A.type[i]]; if (T.team !== team) continue; const g = this.groups[A.grp[i]]; if (g.guard) continue;
        if (A.hp[i] < T.hp * .25 && Math.random() < .5) { this.#flee(i, 'wound'); continue; }
        if (st >= 2) { let a = 0, e = 0; A.grid.each(A.x[i], A.y[i], 140, j => { if (!A.alive[j] || A.flee[j]) return; if (TYPES[A.type[j]].team === team) a++; else e++; }); if (e >= 4 && e >= a * 3) this.#flee(i, 'surround'); }
      }
    }
    if (S.cmdDead && !this.cmdPanic) { this.cmdPanic = true; const cx = A.x[this.cmd], cy = A.y[this.cmd]; for (let i = 0; i < A.n; i++) if (A.alive[i] && TYPES[A.type[i]].team === 1 && Math.hypot(A.x[i] - cx, A.y[i] - cy) < 400 && Math.random() < .6) this.#flee(i, 'cmd'); }
    const ep = alive[1] * Math.max(1, mk), ap = alive[0] * Math.max(1, mg) * .9; this.balance = ap / (ap + ep + 1e-6);
  }
  flashMsg(s) { this.onMsg && this.onMsg(s); }
  wantsMid() { return !this.dec.mid && this.t > 28; }
  wantsLate() { return this.dec.mid && !this.dec.late && (this.st.kRouted || this.t > 110); }
  done() {
    if (this.t > 240) return true; if (this.st.gRouted && this.t > 20) return this.t - (this.gRT ??= this.t) > 12;
    if (this.dec.late && this.t - this.lateT > (this.st.pursue ? 45 : 18)) return true;
    return this.alive && this.alive[1] === 0 && this.dec.late && !this.army.alive.some((v, i) => v && this.army.flee[i] && TYPES[this.army.type[i]].team === 1);
  }
  result() {
    const A = this.army, S = this.st, kLost = A.lost[1], kFled = this.fled[1], kLeft = this.alive ? this.alive[1] : 0;
    const kDone = (kLost) / this.n0[1], gLoss = A.lost[0] / this.n0[0], escaped = kFled + kLeft;
    let g = 'D'; if (!S.gRouted) { g = kDone >= .85 && gLoss <= .15 ? 'S' : kDone >= .7 ? 'A' : kDone >= .5 ? 'B' : 'C'; }
    return { g, kKill: kLost * SCALE, kEsc: escaped * SCALE, gLoss: A.lost[0] * SCALE, g0: this.n0[0] * SCALE, k0: this.n0[1] * SCALE, t: this.t, kDone };
  }
}

/* ---------- 화면 ---------- */
class View {
  constructor(cv, r, at, field) { this.cv = cv; this.r = r; this.at = at; this.field = field; this.cam = { x: 600, y: 1600, z: 1 }; this.full = false; this.ww = 1300; this.resize(); addEventListener('resize', () => this.resize()); this.pingEls = new Map(); }
  resize() { const d = this.dpr = Math.min(devicePixelRatio || 1, 2); this.cv.width = innerWidth * d | 0; this.cv.height = innerHeight * d | 0; this.r.gl.viewport(0, 0, this.cv.width, this.cv.height); }
  draw(stage, focus) {
    const r = this.r, at = this.at, A = stage.army, cv = this.cv;
    const want = this.full ? WW : focus[2] || 1300;
    this.ww += (want - this.ww) * (this.snap ? 1 : this.fast ? .12 : .06);
    const z = cv.width / this.ww, vw = cv.width / z, vh = cv.height / z;
    let cx = focus[0] - vw / 2, cy = focus[1] - vh * .5; cx = clamp(cx, 0, Math.max(0, WW - vw)); cy = clamp(cy, -40, WH - vh); if (vh > WH) cy = (WH - vh) / 2;
    const k = this.snap ? 1 : this.fast ? .14 : .07; this.cam.x += (cx - this.cam.x) * k; this.cam.y += (cy - this.cam.y) * k; this.snap = false;
    if (stage.shake > .3) { this.cam.x += (Math.random() - .5) * stage.shake * 2; this.cam.y += (Math.random() - .5) * stage.shake * 2; stage.shake *= .86; }
    const cam = { x: this.cam.x, y: this.cam.y, z }, x0 = cam.x - 160, x1 = cam.x + vw + 160, y0 = cam.y - 80, y1 = cam.y + vh + 260, vis = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
    this.cz = z; const day = stage.st.wind ? [.72, .76, .86] : [.9, .9, .96], gl = r.gl; gl.clearColor(.03, .04, .06, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    r.push(-200, -200, WW + 400, WH + 400, 0, 0, 1, 0, 0, 0, (WW + 400) / 760, (WH + 400) / 760, 0, 1); r.flush(this.field, cam, cv.width, cv.height, stage.st.wind ? [.66, .7, .8] : [.84, .86, .92]);
    for (const [n, x, y, s, rot] of this.decor) if (vis(x, y)) at.draw(r, n, x, y, s, 1, rot || 0, 0, .85);
    for (const [x, y, n, f] of A.corpses) if (vis(x, y)) at.draw(r, n, x, y, 1, f, 0, 0, .9);
    for (const a of stage.arrows) if (a.done) { if (vis(a.tx, a.ty)) at.draw(r, 'arrow', a.tx, a.ty, .7, 1, -1.25, 0, Math.max(0, 1 - (a.t - a.T) / 2.5)); }
    for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.gone[i] && vis(A.x[i], A.y[i])) at.draw(r, 'shadow', A.x[i], A.y[i], TYPES[A.type[i]].r / 16, 1, 0, 0, .45);
    const list = [];
    for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.gone[i] && vis(A.x[i], A.y[i])) list.push([A.y[i], i]);
    const H = stage.hero; if (H && H.alive && vis(H.x, H.y)) list.push([H.y, 300000]);
    for (let k = 0; k < this.props.length; k++) { const p = this.props[k]; if (vis(p.x, p.y)) list.push([p.y, -1 - k]); }
    list.sort((a, b) => a[0] - b[0]);
    for (const [, i] of list) {
      if (i === 300000) { const [nm, fx] = H.frame(at); at.draw(r, 'shadow', H.x, H.y, 2.4, 1, 0, 0, .6); if (H.chargeT > 0) at.draw(r, 'dust', H.x - H.vx * .08, H.y + 4, 1.8, 1, 0, 0, .5); at.draw(r, nm, H.x, H.y, .78, fx, H.atkT >= 0 ? (H.atkT < .2 ? -.12 : .1) * fx : 0, H.fl); continue; }
      if (i < 0) { const p = this.props[-1 - i]; at.draw(r, p.n, p.x, p.y, p.s || 1, p.flip || 1); continue; }
      const T = TYPES[A.type[i]], fr = T.fr; let nm;
      if (A.st[i] === 3) nm = fr.hit[0]; else if (A.st[i] === 4) nm = fr.atk[fr.atk.length > 1 && A.stT[i] < .13 ? 1 : 0]; else if (A.st[i] === 6) nm = fr.draw[0];
      else nm = A.mv[i] ? fr.walk[(A.anim[i] * (T.cav ? 9 : 7) | 0) % fr.walk.length] : fr.idle[0];
      const walk = A.mv[i] && A.st[i] === 0, bob = walk ? -Math.abs(Math.sin(A.anim[i] * 7)) * 2 : 0;
      at.draw(r, nm, A.x[i], A.y[i] + bob, i === stage.cmd ? 1.15 : 1, A.face[i] === T.face ? 1 : -1, A.lean[i], A.fl[i]);
    }
    for (const a of stage.arrows) if (!a.done) { const u = a.t / a.T, x = a.sx + (a.tx - a.sx) * u, arc = Math.min(170, Math.hypot(a.tx - a.sx, a.ty - a.sy) * .35), y = a.sy + (a.ty - a.sy) * u - Math.sin(u * Math.PI) * arc; if (vis(x, y)) { const u2 = u + .02, x2 = a.sx + (a.tx - a.sx) * u2, y2 = a.sy + (a.ty - a.sy) * u2 - Math.sin(u2 * Math.PI) * arc; at.draw(r, 'arrow', x, y, 1, 1, Math.atan2(y2 - y, x2 - x)); } }
    if (A.alive[stage.cmd] && vis(A.x[stage.cmd], A.y[stage.cmd])) at.draw(r, 'ring', A.x[stage.cmd], A.y[stage.cmd], .7, 1, 0, 0, .35);
    if (H && H.alive) at.draw(r, 'ring', H.x, H.y, .6, 1, 0, -.9, .5);
    r.flush(at.tex, cam, cv.width, cv.height, day);
    this.#pings(stage, cam);
  }
  #pings(stage, cam) {
    const box = $('pings'), z = cam.z / this.dpr, alive = new Set();
    for (const p of stage.pings) { const id = p.t + p.s; alive.add(id); let el = this.pingEls.get(id); if (!el) { el = document.createElement('div'); el.className = 'ping ' + p.cls; el.textContent = p.s; box.appendChild(el); this.pingEls.set(id, el); } el.style.left = clamp((p.x - cam.x) * z, 60, innerWidth - 60) + 'px'; el.style.top = clamp((p.y - 70 - cam.y) * z, 90, innerHeight - 90) + 'px'; }
    for (const [id, el] of this.pingEls) if (!alive.has(id)) { el.remove(); this.pingEls.delete(id); }
  }
  clearPings() { for (const [, el] of this.pingEls) el.remove(); this.pingEls.clear(); }
  buildScene(stage) {
    const P = this.props = [], D = this.decor = [], R = Math.random;
    // 석천: 북쪽을 가로지르는 개울(조각을 눕혀 이어 붙임)
    for (let x = -60; x < WW + 100; x += 200) D.push(['stream', x, STREAM_Y + Math.sin(x / 300) * 25, 1.1, Math.PI / 2]);
    // 양쪽 숲(김종현이 숨는 곳)과 흩어진 나무
    const tree = (x, y) => { const r = R(), n = r < .45 ? 'e_pine0' : r < .85 ? 'e_pine1' : 'e_bare'; P.push({ n, x, y, s: .75 + R() * .35, flip: R() < .5 ? -1 : 1 }); };
    for (let k = 0; k < 34; k++) tree(60 + R() * 380, 1100 + R() * 900);
    for (let k = 0; k < 34; k++) tree(WW - 60 - R() * 380, 1100 + R() * 900);
    for (let k = 0; k < 16; k++) tree(R() * WW, 60 + R() * 380);
    for (let k = 0; k < 12; k++) tree(R() * WW, WH - 60 - R() * 300);
    // 거란 진영(북쪽 뒤), 고려 진영(남쪽 뒤)
    [[1250, 380], [1700, 400], [1500, 300]].forEach(([x, y], k) => P.push({ n: k % 2 ? 'e_tent' : 'e_yurt', x, y, s: .8 }));
    [[1380, 470], [1620, 470]].forEach(([x, y], k) => P.push({ n: 'e_rack', x, y, s: .6, flip: k ? -1 : 1 }));
    [[1300, 3150], [1700, 3150]].forEach(([x, y]) => P.push({ n: 'e_cart', x, y, s: .8 }));
  }
}

/* ---------- 결정 카드 지도 ---------- */
const MAP = (() => {
  const base = '<rect x="4" y="4" width="50" height="50" rx="4" fill="#0f1c22"/><path d="M4 14 Q29 10 54 15" stroke="#6fa7c4" stroke-width="2" fill="none"/><rect x="16" y="20" width="26" height="6" fill="#d9604f"/>';
  const svg = s => `<svg viewBox="0 0 58 58" aria-hidden="true">${base}${s}</svg>`;
  const g = (x, w, y = 40) => `<rect x="${x}" y="${y}" width="${w}" height="6" fill="#5fb3a6"/>`;
  return {
    deep: svg(g(18, 22, 38) + g(18, 22, 45)), wide: svg(g(6, 14) + g(22, 14) + g(38, 14)), archers: svg(g(14, 30, 42) + '<rect x="14" y="34" width="30" height="3" fill="#d9b25a"/>'),
    left: svg(g(16, 26, 44) + '<circle cx="8" cy="30" r="4" fill="#d9b25a"/>'), right: svg(g(16, 26, 44) + '<circle cx="50" cy="30" r="4" fill="#d9b25a"/>'), rear: svg(g(16, 26, 40) + '<circle cx="29" cy="51" r="4" fill="#d9b25a"/>')
  };
})();

/* ---------- 진행 ---------- */
class Game {
  constructor(view) { this.view = view; this.speed = 1; this.attempt = 0; this.newStage(); }
  newStage() {
    this.attempt++; this.stage = new Stage((Date.now() ^ (this.attempt * 2654435761)) >>> 0); this.view.buildScene(this.stage); this.view.snap = true; this.view.full = false; this.view.clearPings();
    this.stage.onMsg = s => this.msg(s); ['pad', 'hud', 'tools', 'log'].forEach(id => $(id).style.display = 'none'); this.lastLog = 0; this.intro();
  }
  msg(s) { const m = $('msg'); m.textContent = s; m.style.opacity = 1; clearTimeout(this.mt); this.mt = setTimeout(() => m.style.opacity = 0, 1500); }
  sheet(html, tall = false) { const s = $('sheet'); s.innerHTML = html; s.className = 'sheet' + (tall ? ' tall' : ''); s.style.display = 'block'; s.scrollTop = 0; }
  hide() { $('sheet').style.display = 'none'; }
  opts(list) { return list.map((o, k) => `<button class="opt" data-k="${k}">${o.m ? MAP[o.m] : ''}<div class="tx"><b>${o.t}</b><div class="pc">${(o.p || []).map(s => `<span class="p">${s}</span>`).join('')}${(o.c || []).map(s => `<span class="c">${s}</span>`).join('')}</div></div></button>`).join(''); }
  bind(list, cb) { document.querySelectorAll('#sheet .opt').forEach(b => b.onclick = () => cb(list[+b.dataset.k].v)); }
  intro() {
    this.cine = { t: 0, keys: [
      { t: 0, x: 1500, y: 900, w: 2200, cap: ['거란군 약 10만', '소배압이 이끌고 돌아가던 거란 대군 · 기병이 주력', '기록'] },
      { t: 3, x: 1500, y: 560, w: 1400, cap: ['구주 앞 석천', '거란이 북쪽으로 돌아가려면 건너야 하는 개울', '기록'] },
      { t: 5.8, x: 1500, y: 2350, w: 2400, cap: ['고려군 약 20만 8천', '상원수 강감찬이 구주 벌판에서 막아섰다', '기록'] },
      { t: 8.6, x: 1500, y: 1600, w: 3000, cap: ['당신은 김종현', '기병을 이끌고 거란군의 옆구리를 친다 (병력 규모는 연출)', '연출'] },
      { t: 11.4 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1; $('skip').onclick = () => this.endIntro();
  }
  endIntro() { if (!this.cine) return; this.cine = null; $('cine').style.display = 'none'; $('skip').style.display = 'none'; this.brief1(); }
  cineFocus(dt) {
    const c = this.cine; c.t += dt; const K = c.keys; let k = 0; while (k < K.length - 2 && c.t >= K[k + 1].t) k++;
    if (c.t >= K[K.length - 1].t) { this.endIntro(); return [1500, 1600, 3000]; }
    const a = K[k], b = K[k + 1].x != null ? K[k + 1] : a, u0 = clamp((c.t - a.t) / (K[k + 1].t - a.t), 0, 1), u = u0 < .55 ? 0 : (u0 - .55) / .45, s = u * u * (3 - 2 * u);
    if (k !== this.capK && a.cap) { this.capK = k; const [big, sub, tag] = a.cap; $('cap').innerHTML = `<b>${big}</b><span>${sub}${tag ? `<em>${tag}</em>` : ''}</span>`; }
    return [lerp(a.x, b.x, s), lerp(a.y, b.y, s), lerp(a.w, b.w, s)];
  }
  focus(dt) {
    const s = this.stage; this.view.fast = !!this.cine; if (this.cine) return this.cineFocus(dt);
    if (s.phase !== 'battle') return [1500, 1600, 3000];
    const H = s.hero; if (H && H.alive) return [H.x + H.vx * .25, H.y - 120 + H.vy * .25];
    const g = s.groups[s.gC]; return g && g.alive ? [g.cx, g.cy - 400, 1800] : [1500, 1600];
  }
  brief1() {
    const list = [
      { v: 'deep', m: 'deep', t: '두텁게 · 중군을 겹겹이 세운다', p: ['기병 돌격을 버팀'], c: ['양 끝이 얇음'] },
      { v: 'wide', m: 'wide', t: '넓게 · 세 군을 옆으로 펼친다', p: ['우회를 막음'], c: ['한 곳이 뚫리기 쉬움'] },
      { v: 'archers', m: 'archers', t: '궁수를 앞세운다', p: ['접근 전에 화살 피해'], c: ['궁수가 먼저 다침'] }
    ];
    this.sheet(`<h2>구주 벌판 · 1019년 2월</h2><div class="sub">거란군 약 10만이 북쪽으로 돌아가려 한다. 강감찬의 고려군 약 20만 8천이 막아섰다. 당신은 기병을 이끄는 김종현이다.</div>
      <div class="rep">거란군은 기병이 주력이다 <i class="lo">추정</i></div><div class="rep">거란은 크게 져서 겨우 수천 명만 살아 돌아갔다 <i class="hi">기록</i></div>
      <div class="rep">이번 싸움은 <b>김종현을 직접 이끈다</b>. 화면을 끌면 이동, 돌격·베기 버튼.</div>
      <h3>결정 1 · 강감찬에게 올릴 진형</h3>${this.opts(list)}<div class="tag">시험판 · 병사 1명 = 100명</div>`, true);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'left', m: 'left', t: '서쪽 숲 뒤에 숨는다', p: ['거란 우익 옆구리'], c: ['돌아오는 길이 멂'] },
      { v: 'right', m: 'right', t: '동쪽 숲 뒤에 숨는다', p: ['거란 좌익 옆구리'], c: ['돌아오는 길이 멂'] },
      { v: 'rear', m: 'rear', t: '본진 뒤에 둔다', p: ['위급한 곳에 바로'], c: ['옆구리 기습이 어려움'] }
    ];
    this.sheet(`<h2>결정 2 · 기병을 어디에 숨길까</h2><div class="sub">김종현이 거란군을 쳤다는 기록은 있지만, 어느 쪽에서 쳤는지는 확인하지 못했다(연출).</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.applyPre(this.d1, v); ['hud', 'log'].forEach(id => $(id).style.display = 'block'); $('log').style.display = 'flex'; $('tools').style.display = 'flex'; $('pad').style.display = 'flex'; this.msg('김종현을 끌어 움직이세요'); });
  }
  mid() {
    const s = this.stage, list = [
      { v: 'advance', t: '본진 전진', p: ['적을 밀어붙임'], c: ['대열이 흐트러짐'] },
      { v: 'hold', t: '버텨라', p: ['기병 돌격에 강함'], c: ['적이 덜 죽음'] },
      { v: 'volley', t: '궁수 일제 사격', p: ['8초간 화살 두 배'], c: ['한 번뿐'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 거란 기병이 부딪혀 왔습니다</h2><div class="sub">고려 ${(s.alive[0] * SCALE).toLocaleString()} · 거란 ${(s.alive[1] * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
  late() {
    const s = this.stage, S = s.st, list = [
      { v: 'pursue', t: '석천 너머까지 추격', p: ['살아 돌아가는 적을 줄임'], c: ['대열이 길게 늘어짐'] },
      { v: 'keep', t: '진영을 지킨다', p: ['아군 보존'], c: ['적 일부가 살아 돌아감'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — ${S.kRouted ? '거란군이 무너져 북쪽으로 달아납니다' : '싸움이 길어지고 있습니다'}</h2><div class="sub">고려 ${(s.alive[0] * SCALE).toLocaleString()} · 거란 ${(s.alive[1] * SCALE).toLocaleString()} · 달아나는 거란 ${((s.fleeN[1] - s.fled[1]) * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyLate(v); this.paused = false; });
  }
  report() {
    const s = this.stage, r = s.result(), W = s.fleeWhy[1], f = n => (n * SCALE).toLocaleString();
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    ['hud', 'tools', 'log', 'pad'].forEach(id => $(id).style.display = 'none'); this.view.full = true;
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">${s.st.gRouted ? '고려군이 무너졌다.' : '거란군을 구주 벌판에서 꺾었다.'} 거란 10만 중 ${Math.round(r.kDone * 100)}%를 쓰러뜨렸다.</div>
      <div class="big3"><div><b>${r.kKill.toLocaleString()}</b><small>거란 전사</small></div><div><b>${r.kEsc.toLocaleString()}</b><small>살아 돌아간 거란</small></div><div><b>${r.gLoss.toLocaleString()}</b><small>고려 손실</small></div></div>
      <div class="rep">${s.hero ? (s.hero.alive ? `김종현이 직접 ${f(s.hero.kills)}명을 쓰러뜨렸다.` : '김종현이 앞장서다 크게 다쳤다.') : ''} ${s.st.kimIn ? '기병이 거란군의 옆구리를 들이쳤다.' : '기병이 거란 옆구리에 닿지 못했다.'}</div>
      <h3>도주 판정</h3><div class="rep">부상 도주 ${f(W.wound)} · 포위 도주 ${f(W.surround)} · 장수 쓰러짐 ${f(W.cmd)} · 총붕괴 ${f(W.rout)}<br>그중 석천 너머로 빠져나감 ${f(s.fled[1])}명, 쫓겨 베임 ${f((s.caught || [0, 0])[1])}명</div>
      <details><summary>판정 기준</summary><p>사기(0~100): 거란 = 92×결의 − 전사 비율×95 − 도주 비율×30 − 장수 25 − 옆구리 15 − 비바람 10 − 김종현 활약(최대 15) / 고려 = 100 − 전사 비율×110 − 도주 비율×30.<br>버팀 55 이상 · 흔들림 40~55(체력 25% 아래 절반 도주) · 동요 28~40(주변 적이 3배 이상이면 도주) · 붕괴 28 미만(전원 도주).</p></details>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>실제 기록 보기</summary><p>1019년 거란군 10만이 고려를 침입했고, 고려는 20만 8천으로 맞았다. 강감찬이 구주에서 크게 이겨 거란군은 겨우 수천 명만 살아 돌아갔고, 병마판관 김종현도 달아나는 거란군을 쳤다(한국민족문화대백과사전 「구주대첩」). 남쪽에서 몰아친 비바람 이야기는 널리 전해지지만 이 게임에서는 원문을 확인하지 못해 '전승'으로 다룬다. 진형·숲 매복·기병 규모는 연출이다.</p></details>
      <button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
  tick(dt) {
    const s = this.stage;
    if (!this.paused && s.phase === 'battle') {
      const H = s.hero; if (H && H.alive && this.ctl) { const [mx, my] = this.ctl.move(); H.mx = mx; H.my = my; let c; while ((c = this.ctl.take())) { if (c === 'atk') H.attack(); else if (c === 'charge') { if (H.charge()) this.msg('돌격!'); } else if (c === 'order') { H.order = H.order === 'follow' ? 'hold' : 'follow'; this.msg(H.order === 'follow' ? '기병: 나를 따르라' : '기병: 자리를 지켜라'); } } } else if (this.ctl) while (this.ctl.take());
      for (let k = 0; k < this.speed; k++) s.step(Math.min(dt, .05));
      if (s.wantsMid()) this.mid(); else if (s.wantsLate()) this.late(); else if (s.done()) { s.phase = 'end'; this.report(); }
      this.hud();
    }
    this.view.draw(s, this.focus(dt));
  }
  hud() {
    const s = this.stage; if (!s.alive) return; this.hT = (this.hT || 0) + 1; if (this.hT % 6) return;
    $('balk').style.left = (s.balance * 100).toFixed(1) + '%'; const t = Math.floor(s.t); $('clock').textContent = `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`;
    const N = ['버팀', '흔들림', '동요', '붕괴'], h = s.hero;
    $('chips').innerHTML = `<span class="chip ${s.stg(1) >= 2 ? 'good' : ''}">거란 사기 ${Math.max(0, Math.round(s.mor(1)))} · ${N[s.stg(1)]}</span><span class="chip ${s.stg(0) >= 2 ? 'warn' : ''}">고려 사기 ${Math.max(0, Math.round(s.mor(0)))} · ${N[s.stg(0)]}</span><span class="chip">고려 ${(s.alive[0] * SCALE).toLocaleString()}</span><span class="chip">거란 ${(s.alive[1] * SCALE).toLocaleString()}</span><span class="chip">달아나는 거란 ${((s.fleeN[1] - s.fled[1]) * SCALE).toLocaleString()}</span>${h ? `<span class="chip ${h.alive ? (h.hp < 40 ? 'warn' : 'good') : 'warn'}">김종현 ${h.alive ? Math.ceil(h.hp / h.maxHp * 100) + '%' : '부상'} · ${(h.kills * SCALE).toLocaleString()}명</span>` : ''}`;
    if (s.log.length !== this.lastLog) { this.lastLog = s.log.length; const L = s.log.slice(-3); $('log').innerHTML = L.map((e, k) => `<div class="w${e.w}${k < L.length - 1 ? ' old' : ''}">${e.s}</div>`).join(''); }
  }
}
