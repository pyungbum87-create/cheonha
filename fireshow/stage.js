'use strict';
/* 무대: 공연용 ShowStage(밤 장소) + 설계판 뒤 하늘 BoardSky */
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
    if (!this.crowd) { const [c1, c2, ...sm] = await Promise.all(['crowd1', 'crowd2', 'smoke1', 'smoke2', 'smoke3'].map(n => loadImg(`a/${n}.webp`)));
      this.crowd = new Crowd(c2, c1); this.smokeImgs = sm; }
    this.resize();
  }
  setQuality(q) { this.q = q; const Q = QUALITY[q]; this.fw.setCap(Q.particles); this.fw.glow = q === 'high'; this.swarm.setCount(Q.drones); this.resize(); }
  resize() {
    const r = this.cv.getBoundingClientRect(); if (!r.width || !this.venue) return; const d = Math.min(devicePixelRatio || 1, QUALITY[this.q].dpr);
    for (const c of [this.cv, this.fx.canvas, this.refl.canvas, this.lit.canvas, this.tint.canvas]) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    this.dpr = d; const W = r.width, H = r.height; Object.assign(this.scene, { W, H });
    [this.ctx, this.fx, this.refl, this.lit, this.tint].forEach(c => c.setTransform(d, 0, 0, d, 0, 0));
    const img = this.venue.night, sc = Math.max(W / img.width, H / img.height), w = img.width * sc, h = img.height * sc;
    this.bg = { x: (W - w) / 2, y: (H - h) * 0.35, w, h }; this.scene.horizonY = this.bg.y + h * this.venue.meta.horizon;
    this.scene.droneBox = { cx: W * 0.5, cy: this.scene.horizonY * 0.5, r: Math.min(W * 0.34, this.scene.horizonY * 0.26) };
    this.cityLights = this.venue.meta.lights.map(([x, y], i) => ({ x: this.bg.x + x * w, y: this.bg.y + y * h, th: i / this.venue.meta.lights.length, ph: rand(0, 6) }));
    this.sky.build(this.cv.width, this.cv.height, this.scene.horizonY * d); this.crowd.setup(W);
    this.swarm.placed = false; this.swarm.setFormation(this.swarm.form, 'white', this.scene, 0);
  }
  update(dt) { this.time += dt; this.scene.wind = 6 + Math.sin(this.time * 0.2) * 4; this.fw.update(dt, this.scene); this.swarm.update(dt, this.scene, this.lightsOn);
    this.meter.update(dt); const st = this.meter.stage; this.crowd.update(dt, STAGES[st].bob, st); }
  draw(dt, baseRevival) {
    const ctx = this.ctx, S = this.scene, W = S.W, H = S.H, v = this.venue, bg = this.bg, f = this.fw.flash, fc = this.fw.flashColor, d = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0); this.sky.draw(ctx, this.time); ctx.setTransform(d, 0, 0, d, 0, 0);
    if (f > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${fc[0]},${fc[1]},${fc[2]},${Math.min(0.16, f * 0.11)})`; ctx.fillRect(0, 0, W, S.horizonY); ctx.globalCompositeOperation = 'source-over'; }
    for (const m of this.fw.smokes) { ctx.globalAlpha = m.a * (0.5 + f * 1.5); ctx.drawImage(this.smokeImgs[m.img], m.x - m.r, m.y - m.r, m.r * 2, m.r * 2); } ctx.globalAlpha = 1;
    this.swarm.draw(ctx, 1); this.fw.draw(this.fx, dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(this.fx.canvas, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.drawImage(v.night, bg.x, bg.y, bg.w, bg.h);
    const on = baseRevival + this.meter.revival * 0.85; ctx.globalCompositeOperation = 'lighter';
    for (const L of this.cityLights) { if (L.th > on) continue; const a = 0.55 + 0.25 * Math.sin(this.time * 1.5 + L.ph); ctx.fillStyle = `rgba(255,205,130,${a})`; ctx.fillRect(L.x - 1, L.y - 1, 2.2, 2.2); }
    ctx.globalCompositeOperation = 'source-over';
    if (f > 0.02) { const l = this.lit; l.setTransform(d, 0, 0, d, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H); l.drawImage(v.day, bg.x, bg.y, bg.w, bg.h);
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
