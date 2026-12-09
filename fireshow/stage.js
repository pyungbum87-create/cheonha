'use strict';
/* 무대: 공연용 ShowStage(밤 장소) + 사람 단위 관객 FigureCrowd + 설계판 뒤 하늘 BoardSky */
const SHOW_LAYOUT = { bgTop: 0.46, bgMinH: 0.62, launchFrac: 0.12, burstScale: 1.0, burstTop: 0.16, burstLow: 0.40 };
const CROWD_FX = { sway: 1.5, swayPeriod: [1.6, 2.4], jump: 0.009, jumpTime: 0.4, delay: [0.2, 0.4], cooldown: 1.5, maxIcons: 3 };
const ZONE_X = [[0, 0.405], [0.405, 0.595], [0.595, 1]];
const CROWD_ICONS = { heart: { glyph: '♥', color: '#ff6f9a' }, star: { glyph: '★', color: '#ffd36e' } };   // 관객 무리 왼쪽·가운데·오른쪽 화면 구간
class ShowStage {
  constructor(cv, audio) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.audio = audio; this.bus = new EventBus();
    [this.fx, this.refl, this.lit, this.tint] = [0, 0, 0, 0].map(() => document.createElement('canvas').getContext('2d'));
    this.fw = new FireworkSystem(this.bus, audio); this.sky = new NightSky(); this.meter = new ReactionMeter(this.bus);
    this.q = 'high'; this.swarm = new DroneSwarm(QUALITY.high.drones); this.lightsOn = 0; this.time = 0;
    this.scene = { W: 0, H: 0, horizonY: 0, wind: 6, droneBox: { cx: 0, cy: 0, r: 0 } };
  }
  async load(venueKey, meta) {
    this.venue = new Venue({ key: venueKey }, meta); await this.venue.load();
    if (!this.crowd) { const [figs, ...sm] = await Promise.all([FigureCrowd.loadFigures(), ...['smoke1', 'smoke2', 'smoke3'].map(n => loadImg(`a/${n}.webp`))]);
      this.crowd = new FigureCrowd(figs); this.smokeImgs = sm; }
    this.resize();
  }
  setQuality(q) { this.q = q; const Q = QUALITY[q]; this.fw.setCap(Q.particles); this.fw.glow = q === 'high'; this.swarm.setCount(Q.drones); this.resize(); }
  resize() {
    const r = this.cv.getBoundingClientRect(); if (!r.width || !this.venue) return; const d = Math.min(devicePixelRatio || 1, QUALITY[this.q].dpr);
    for (const c of [this.cv, this.fx.canvas, this.refl.canvas, this.lit.canvas, this.tint.canvas]) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    this.dpr = d; const W = r.width, H = r.height; Object.assign(this.scene, { W, H });
    [this.ctx, this.fx, this.refl, this.lit, this.tint].forEach(c => c.setTransform(d, 0, 0, d, 0, 0));
    /* 배경 배치는 그림 종류별 배치 규칙(BgLayout)에 맡긴다: 공연용 배경(하늘 66%)과 예전 배경 */
    const L = BgLayout.for(this.venue.meta).place(this.venue.night, this.venue.meta, W, H), h = L.bg.h;
    this.bg = L.bg; this.bgTiles = L.tiles;
    this.scene.horizonY = L.launchY;
    this.scene.H = Math.min(H, W * SHOW_LAYOUT.burstScale);       // 터짐 반지름 계산 기준(세로 화면에서 너무 커지지 않게)
    this.scene.skyTop = H * SHOW_LAYOUT.burstTop; this.scene.skyLow = Math.max(this.scene.skyTop + H * 0.08, Math.min(H * L.lowCap, L.skylineY - this.scene.H * 0.3)); this.scene.viewH = H;
    this.scene.droneBox = { cx: W * 0.5, cy: this.bg.y * 0.45, r: Math.min(W * 0.34, this.bg.y * 0.26) };
    this.cityLights = this.venue.meta.lights.map(([x, y], i) => ({ x: this.bg.x + x * this.bg.w, y: this.bg.y + y * h, th: i / this.venue.meta.lights.length, ph: rand(0, 6) }));
    this.sky.build(this.cv.width, this.cv.height, L.skylineY * d); this.crowd.setup(W);
    this.swarm.placed = false; this.swarm.setFormation(this.swarm.form, 'white', this.scene, 0);
  }
  /* 배경 그리기: 화면이 그림보다 넓으면 좌우를 뒤집어 이어 붙인다. 맨 윗줄 1.5%는 그림 테두리라 잘라 낸다 */
  drawBg(c, img) { const b = this.bg, cut = 0.015;
    for (const t of this.bgTiles) { c.save(); c.translate(b.x + t.dx + (t.flip ? b.w : 0), 0); c.scale(t.flip ? -1 : 1, 1);
      c.drawImage(img, 0, img.height * cut, img.width, img.height * (1 - cut), 0, b.y + b.h * cut, b.w, b.h * (1 - cut)); c.restore(); } }
  update(dt) { this.time += dt; this.scene.wind = 6 + Math.sin(this.time * 0.2) * 4; this.fw.update(dt, this.scene); this.swarm.update(dt, this.scene, this.lightsOn);
    this.meter.update(dt); const st = this.meter.stage; this.crowd.update(dt, STAGES[st].bob, st); }
  draw(dt, baseRevival) {
    const ctx = this.ctx, S = this.scene, W = S.W, H = S.viewH || S.H, v = this.venue, bg = this.bg, f = this.fw.flash, fc = this.fw.flashColor, d = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0); this.sky.draw(ctx, this.time); ctx.setTransform(d, 0, 0, d, 0, 0);
    if (f > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${fc[0]},${fc[1]},${fc[2]},${Math.min(0.16, f * 0.11)})`; ctx.fillRect(0, 0, W, S.horizonY); ctx.globalCompositeOperation = 'source-over'; }
    for (const m of this.fw.smokes) { ctx.globalAlpha = m.a * (0.5 + f * 1.5); ctx.drawImage(this.smokeImgs[m.img], m.x - m.r, m.y - m.r, m.r * 2, m.r * 2); } ctx.globalAlpha = 1;
    this.swarm.draw(ctx, 1); this.fw.draw(this.fx, dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(this.fx.canvas, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(d, 0, 0, d, 0, 0);
    this.drawBg(ctx, v.night);
    const on = baseRevival + this.meter.revival * 0.85; ctx.globalCompositeOperation = 'lighter';
    for (const L of this.cityLights) { if (L.th > on) continue; const a = 0.55 + 0.25 * Math.sin(this.time * 1.5 + L.ph); ctx.fillStyle = `rgba(255,205,130,${a})`; ctx.fillRect(L.x - 1, L.y - 1, 2.2, 2.2); }
    ctx.globalCompositeOperation = 'source-over';
    if (f > 0.02) { const l = this.lit; l.setTransform(d, 0, 0, d, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H); this.drawBg(l, v.day);
      l.globalCompositeOperation = 'source-atop'; l.fillStyle = `rgba(${fc[0]},${fc[1]},${fc[2]},0.45)`; l.fillRect(0, 0, W, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(0.42, f * 0.3); ctx.drawImage(l.canvas, 0, 0); ctx.globalAlpha = 1; ctx.setTransform(d, 0, 0, d, 0, 0); }
    this.crowd.draw(ctx, W, H, f, fc, this.tint, d);
  }
}

/* 설계판 뒤에 깔리는 작은 밤하늘: 칸에 놓을 때·줄 미리보기 때 그 자리에서 터진다 */
class BoardSky {
  constructor(cv, audio) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.fx = document.createElement('canvas').getContext('2d');
    this.fw = new FireworkSystem(new EventBus(), audio); this.fw.setCap(1800); this.fw.glow = true;
    this.scene = { W: 0, H: 0, horizonY: 0, wind: 3 }; this.stars = []; this.t = 0;
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return;
    for (const c of [this.cv, this.fx.canvas]) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    this.ctx.setTransform(d, 0, 0, d, 0, 0); this.fx.setTransform(d, 0, 0, d, 0, 0); this.d = d; this.w = r.width; this.h = r.height;
    Object.assign(this.scene, { W: r.width, H: r.height * 0.55, horizonY: r.height + 20 });
    this.stars = Array.from({ length: 60 }, () => ({ x: Math.random() * r.width, y: Math.random() * r.height, s: rand(0.4, 1.2), p: rand(0, 6) }));
  }
  /* x,y: 캔버스 안 좌표(px). small이면 칸 크기에 맞춘 작은 불꽃 */
  burstAt(x, y, shell, color, small = true) {
    if (!this.w) this.resize();
    const m = small ? { nMul: 0.45, speedMul: 0.42, lifeMul: 0.55, sizeMul: 0.8 } : { nMul: 0.8, speedMul: 0.7, lifeMul: 0.8 };
    this.fw.launch(x / this.w, 0.3, SHELLS[shell].pattern, COLOR_KEYS[color], this.scene, { ...m, ty: y, rise: small ? 0.28 : 0.55, glitter: shell === 'willow' });
  }
  update(dt) {
    if (!this.w) return; this.t += dt; this.fw.update(dt, this.scene);
    const c = this.ctx; c.fillStyle = '#0c1226'; c.fillRect(0, 0, this.w, this.h);
    c.fillStyle = '#fff'; for (const s of this.stars) { c.globalAlpha = 0.25 + 0.25 * Math.sin(this.t * s.s + s.p); c.fillRect(s.x, s.y, s.s, s.s); } c.globalAlpha = 1;
    this.fw.draw(this.fx, dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.drawImage(this.fx.canvas, 0, 0); c.globalCompositeOperation = 'source-over'; c.setTransform(this.d, 0, 0, this.d, 0, 0);
  }
}

/* 배경 배치 규칙(다형성: 그림 종류마다 place만 다르게) */
class BgLayout {
  static for(meta) { return meta.show ? new ShowBgLayout() : new LegacyBgLayout(); }
  tiles(w, W) { const t = [{ dx: 0, flip: false }]; for (let k = 1; w * k < W; k++) t.push({ dx: -w * k, flip: k % 2 === 1 }, { dx: w * k, flip: k % 2 === 1 }); return t; }
}
/* 예전 배경(하늘이 좁음): 그림을 화면 아래로 내려 하늘을 만든다 */
class LegacyBgLayout extends BgLayout {
  place(img, meta, W, H) { const sc = Math.max(W / img.width, (H * SHOW_LAYOUT.bgMinH) / img.height), w = img.width * sc, h = img.height * sc;
    const y = Math.max(H * SHOW_LAYOUT.bgTop, H - h);
    return { bg: { x: (W - w) / 2, y, w, h }, tiles: this.tiles(w, W), launchY: y + h * SHOW_LAYOUT.launchFrac, skylineY: y + h * 0.2, lowCap: SHOW_LAYOUT.burstLow }; }
}
/* 공연용 배경(위 66%가 하늘): 아래에 붙이고, 땅·건물 부분이 화면 42%를 넘지 않게 */
class ShowBgLayout extends BgLayout {
  place(img, meta, W, H) { let sc = Math.max(W / img.width, H / img.height); const ground = 1 - meta.skyline;
    if (img.height * sc * ground > H * 0.45) sc = H * 0.45 / (img.height * ground);
    const w = img.width * sc, h = img.height * sc, y = H - h;
    return { bg: { x: (W - w) / 2, y, w, h }, tiles: this.tiles(w, W), launchY: y + h * (meta.skyline + 0.03), skylineY: y + h * meta.skyline, lowCap: 0.5 }; }
}

/* 관객: 한 사람씩 통째로 세우고, 반응할 때는 동작 그림(서기·휴대폰·환호·박수)을 바꿔 끼운다.
   그림을 잘라 붙이지 않으므로 손·머리가 잘리거나 이음매가 생기지 않는다. */
const FIG_POSES = { adult: { idle: 'aud0', phone: 'aud1', cheer: 'aud2', clap: 'aud3' }, kid: { idle: 'kid0', phone: 'kid1', cheer: 'kid2', clap: 'kid3' } };
const CROWD_ROWS = [   // 뒤 줄 → 앞 줄. hFrac: 사람 키(화면 높이 비율), feet: 발 위치(1=화면 맨 아래), shade: 밤 어둡기
  { n: 9, hFrac: 0.19, feet: 1.03, shade: 0.66, kid: 0.2 },
  { n: 6, hFrac: 0.27, feet: 1.13, shade: 0.56, kid: 0.34 }
];
const CHEER_POSE = { jump: 'cheer', star: 'cheer', heart: 'clap', phone: 'phone' };
const CROWD_REACT = { share: [0.5, 0.85], hold: [0.9, 1.4], stagger: 0.25, blend: 0.12, hop: 0.006, idleEvery: [1.6, 3.2] };
class FigureCrowd {
  static loadFigures() { return FigureCrowd._load ||= FigureCrowd.fetchFigures(); }
  static async fetchFigures() {
    const meta = await fetch('a/figs.json').then(r => r.json());
    const imgs = await Promise.all(Object.keys(meta).map(k => loadImg(`a/fig_${k}.webp`).then(im => [k, { im, ...meta[k] }])));
    return Object.fromEntries(imgs);
  }
  constructor(figs) { this.figs = figs; this.t = 0; this.bob = 0; this.icons = []; this.people = []; this.idleIn = 2; this.rows = CROWD_ROWS.map(() => document.createElement('canvas').getContext('2d')); }
  setup(W) {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // 매번 같은 배치
    this.people = [];
    CROWD_ROWS.forEach((R, ri) => { for (let i = 0; i < R.n; i++) {
      const x = (i + 0.5 + (rnd() - 0.5) * 0.6) / R.n;
      this.people.push({ row: ri, x, kind: rnd() < R.kid ? 'kid' : 'adult', v: Math.floor(rnd() * 4), s: 0.9 + rnd() * 0.2, flip: rnd() < 0.5, ph: rnd() * 6.28, per: 1.6 + rnd() * 0.9,
        pose: 'idle', prev: 'idle', blend: 1, hold: 0, hop: 0, zone: ZONE_X.findIndex(([a, b]) => x >= a && x < b) });
    } });
  }
  cheer(zi, kind = 'jump') {
    const pose = CHEER_POSE[kind];
    if (pose) this.people.filter(p => p.zone === zi && Math.random() < rand(...CROWD_REACT.share)).forEach(p => this.queue(p, pose, rand(...CROWD_FX.delay) + Math.random() * CROWD_REACT.stagger));
    if (CROWD_ICONS[kind] && this.icons.length < CROWD_FX.maxIcons) { const [a, b] = ZONE_X[zi]; this.icons.push({ ...CROWD_ICONS[kind], x: rand(a + 0.05, b - 0.05), y: 0, t: 0 }); }
  }
  queue(p, pose, delay) { p.next = { pose, at: this.t + delay }; }
  setPose(p, pose, hold) { if (p.pose !== pose) { p.prev = p.pose; p.pose = pose; p.blend = 0; } p.hold = hold; if (pose === 'cheer') p.hop = 1; }
  update(dt, bobTarget, stage) {
    this.t += dt; this.bob = lerp(this.bob, bobTarget, 1 - Math.exp(-dt * 1.5));
    for (const p of this.people) {
      if (p.next && p.next.at <= this.t) { this.setPose(p, p.next.pose, rand(...CROWD_REACT.hold)); p.next = null; }
      p.blend = Math.min(1, p.blend + dt / CROWD_REACT.blend); p.hop = Math.max(0, p.hop - dt / 0.45);
      if (p.pose !== 'idle') { p.hold -= dt; if (p.hold <= 0) this.setPose(p, 'idle', 0); }
    }
    /* 분위기가 오르면 가끔 아무나 박수·휴대폰 */
    this.idleIn -= dt * (1 + stage);
    if (this.idleIn <= 0 && stage >= 1) { this.idleIn = rand(...CROWD_REACT.idleEvery); const p = this.people[Math.floor(Math.random() * this.people.length)]; if (p.pose === 'idle' && !p.next) this.queue(p, Math.random() < 0.6 ? 'clap' : 'phone', 0); }
    for (const ic of this.icons) { ic.t += dt; ic.y -= dt * 38; }
    this.icons = this.icons.filter(ic => ic.t < 0.9);
  }
  drawPerson(c, p, W, H) {
    const R = CROWD_ROWS[p.row], set = FIG_POSES[p.kind], ref = this.figs[set.idle], k = H * R.hFrac / ref.h * p.s;
    const sway = Math.sin(this.t * 6.283 / p.per + p.ph) * (CROWD_FX.sway + this.bob * 1.2) * Math.PI / 180;
    const fx = p.x * W, fy = H * R.feet - Math.sin(p.hop * Math.PI) * CROWD_REACT.hop * H * 2;
    c.save(); c.translate(fx, fy); c.rotate(sway); c.scale(p.flip ? -k : k, k);
    const one = (key, a) => { if (a <= 0.01) return; const f = this.figs[p.v ? `${key}_${p.v}` : key] || this.figs[key]; c.globalAlpha = a; c.drawImage(f.im, -f.ax, -f.ay, f.w, f.h); };
    one(set[p.prev], 1 - p.blend); one(set[p.pose], p.blend); c.restore(); c.globalAlpha = 1;
  }
  draw(ctx, W, H, flash, fcol, tint, dpr) {
    const t = tint; t.setTransform(dpr, 0, 0, dpr, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, H);
    CROWD_ROWS.forEach((R, ri) => { const c = this.rows[ri];
      if (c.canvas.width !== t.canvas.width || c.canvas.height !== t.canvas.height) { c.canvas.width = t.canvas.width; c.canvas.height = t.canvas.height; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
      for (const p of this.people) if (p.row === ri) this.drawPerson(c, p, W, H);
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(10,13,30,${R.shade})`; c.fillRect(0, 0, W, H);
      if (flash > 0.02) { c.globalAlpha = Math.min(0.28, flash * 0.22); c.fillStyle = `rgb(${fcol[0]},${fcol[1]},${fcol[2]})`; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
      t.setTransform(1, 0, 0, 1, 0, 0); t.drawImage(c.canvas, 0, 0); t.setTransform(dpr, 0, 0, dpr, 0, 0); });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(t.canvas, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* 휴대폰 든 사람의 화면 불빛 */
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.people) { if (p.pose !== 'phone' || p.blend < 0.5) continue; const R = CROWD_ROWS[p.row], hh = H * R.hFrac * p.s;
      const x = p.x * W + (p.flip ? -1 : 1) * hh * 0.07, y = H * R.feet - hh * 0.93; ctx.fillStyle = 'rgba(200,225,255,0.75)'; ctx.fillRect(x - 3, y - 5, 6, 9); }
    ctx.globalCompositeOperation = 'source-over';
    const top = H * (CROWD_ROWS[0].feet - CROWD_ROWS[0].hFrac);
    ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center';
    for (const ic of this.icons) { ctx.globalAlpha = 1 - ic.t / 0.9; ctx.fillStyle = ic.color; ctx.fillText(ic.glyph, ic.x * W, top + ic.y); }
    ctx.globalAlpha = 1;
  }
}
