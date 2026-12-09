'use strict';
/* 무대: 공연용 ShowStage(밤 장소) + 살아 있는 관객 LiveCrowd + 설계판 뒤 하늘 BoardSky */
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
    if (!this.crowd) { const [c1, c2, ...sm] = await Promise.all(['crowd1', 'crowd2', 'smoke1', 'smoke2', 'smoke3'].map(n => loadImg(`a/${n}.webp`)));
      this.crowd = new LiveCrowd(c2, c1); this.smokeImgs = sm; }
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

/* 관객 실루엣을 왼쪽·가운데·오른쪽 3구간으로 잘라 따로 흔들고 뛰게 한다(그림 추가 없이 코드로) */
class LiveCrowd extends Crowd {
  constructor(back, front) { super(back, front); this.zones = ZONE_X.map((z, i) => ({ jump: 0, jt: 0, cool: 0, ph: i * 1.7, per: rand(...CROWD_FX.swayPeriod), queue: [] })); this.icons = []; }
  /* kind: 'jump' 환호 점프 · 'heart' 하트 · 'star' 별 · 'phone' 휴대폰 불빛 */
  cheer(zi, kind = 'jump') { const z = this.zones[zi]; if (!z) return; z.queue.push({ at: this.t + rand(...CROWD_FX.delay), kind }); }
  update(dt, bobTarget, stage) {
    super.update(dt, bobTarget, stage);
    this.zones.forEach((z, zi) => { z.cool = Math.max(0, z.cool - dt); z.jt = Math.max(0, z.jt - dt);
      z.queue = z.queue.filter(q => { if (q.at > this.t) return true; this.fire(zi, q.kind); return false; }); });
    for (const ic of this.icons) { ic.t += dt; ic.y -= dt * 38; }
    this.icons = this.icons.filter(ic => ic.t < 0.9);
  }
  fire(zi, kind) { const z = this.zones[zi];
    (this.reactions[kind] || this.reactions.icon)(zi, z, kind); }
  /* 반응 종류별 동작 표 */
  get reactions() { return this._re ||= {
    jump: (zi, z) => { if (z.cool > 0) return; z.jt = CROWD_FX.jumpTime; z.cool = CROWD_FX.cooldown; },
    phone: zi => this.phones.forEach(p => { if (p.x >= ZONE_X[zi][0] && p.x < ZONE_X[zi][1]) p.on = 1; }),
    icon: (zi, z, kind) => { if (this.icons.length >= CROWD_FX.maxIcons || !CROWD_ICONS[kind]) return; const [a, b] = ZONE_X[zi]; this.icons.push({ ...CROWD_ICONS[kind], x: rand(a + 0.05, b - 0.05), y: 0, t: 0 }); }
  }; }
  draw(ctx, W, H, flash, fcol, tint, dpr) {
    const t = tint; t.setTransform(dpr, 0, 0, dpr, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, H);
    const strip = (img, yFrac, amp, ph) => { const w = W * 1.12, h = w * img.height / img.width, x0 = -W * 0.06; let top = H;
      this.zones.forEach((z, zi) => { const [a, b] = ZONE_X[zi], sx = (a * W - x0) / w * img.width, sw = (b - a) * W / w * img.width;
        const jump = z.jt > 0 ? Math.sin((1 - z.jt / CROWD_FX.jumpTime) * Math.PI) * CROWD_FX.jump * H : 0;
        const bob = Math.abs(Math.sin(this.t * 2.6 + ph + zi)) * amp * H * 0.006;
        const y = H * yFrac - h - bob - jump, rot = Math.sin(this.t * 6.283 / z.per + z.ph + ph) * CROWD_FX.sway * Math.PI / 180;
        const cx = a * W + (b - a) * W / 2, cy = H * yFrac;
        t.save(); t.translate(cx, cy); t.rotate(rot); t.translate(-cx, -cy);
        t.drawImage(img, sx, 0, sw, img.height, a * W - 0.5, y, (b - a) * W + 1, h); t.restore(); top = Math.min(top, y); });
      return [x0, top, w, h]; };
    strip(this.back, 0.965, this.bob * 0.7 + 0.3, 0);
    t.globalCompositeOperation = 'source-atop'; t.fillStyle = 'rgba(8,10,22,0.45)'; t.fillRect(0, 0, W, H); t.globalCompositeOperation = 'source-over';
    const fr = strip(this.front, 1.03, this.bob + 0.3, 1.3);
    t.globalCompositeOperation = 'source-atop'; t.fillStyle = 'rgba(5,7,16,0.35)'; t.fillRect(0, fr[1], W, H);
    if (flash > 0.02) { t.globalAlpha = Math.min(0.25, flash * 0.2); t.fillStyle = `rgb(${fcol[0]},${fcol[1]},${fcol[2]})`; t.fillRect(0, 0, W, H); t.globalAlpha = 1; }
    t.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(t.canvas, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.phones) { if (p.on < 0.03) continue; const x = p.x * W, y = fr[1] + fr[3] * 0.12 + Math.sin(this.t * 2 + p.ph) * 2;
      ctx.fillStyle = `rgba(190,215,255,${0.45 * p.on})`; ctx.fillRect(x - 2.5, y - 4, 5, 7); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center';
    for (const ic of this.icons) { ctx.globalAlpha = 1 - ic.t / 0.9; ctx.fillStyle = ic.color; ctx.fillText(ic.glyph, ic.x * W, fr[1] - 6 + ic.y); }
    ctx.globalAlpha = 1;
  }
}
