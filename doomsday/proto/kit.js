/* 시험판 공통 화면 도구: 도형 그리기, 효과, 소리, 시작·결과 창, 게임 돌리기. 그림 파일은 하나도 쓰지 않는다. */
(function () {
  'use strict';
  const FONT = "'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif", W = 390;
  const Store = {
    key: 'doomsday_proto_v1',
    get() { try { return JSON.parse(localStorage.getItem(this.key)) || {}; } catch (e) { return {}; } },
    add(id, win) { const d = this.get(), r = d[id] = d[id] || { n: 0, w: 0 }; r.n++; if (win) r.w++; try { localStorage.setItem(this.key, JSON.stringify(d)); } catch (e) { /* 저장 못 해도 진행 */ } return r; },
  };
  class Sound {
    #ac = null; #last = {};
    unlock() { try { this.#ac = this.#ac || new (window.AudioContext || window.webkitAudioContext)(); if (this.#ac.state === 'suspended') this.#ac.resume(); } catch (e) { this.#ac = null; } }
    #ok(k, ms) { const n = performance.now(); if (!this.#ac || n - (this.#last[k] || 0) < ms) return false; this.#last[k] = n; return true; }
    tone(f, d, type, v, slide, at) { const c = this.#ac; if (!c) return; const t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d); }
    noise(d, v, f) { const c = this.#ac; if (!c) return; const n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; l.type = 'lowpass'; l.frequency.value = f; g.gain.value = v; s.connect(l).connect(g).connect(c.destination); s.start(); }
    shot() { if (this.#ok('shot', 70)) this.noise(0.05, 0.06, 2600); }
    kill() { if (this.#ok('kill', 45)) this.tone(260 + Math.random() * 120, 0.09, 'square', 0.035, -180); }
    ram() { if (this.#ok('ram', 60)) { this.noise(0.14, 0.25, 900); this.tone(110, 0.14, 'sine', 0.25, -60); } }
    boom() { if (this.#ok('boom', 90)) { this.noise(0.4, 0.24, 1000); this.tone(85, 0.3, 'sine', 0.22, -45); } }
    flame() { if (this.#ok('flame', 240)) this.noise(0.25, 0.045, 700); }
    take() { if (this.#ok('take', 40)) this.tone(520, 0.08, 'triangle', 0.12, 160); }
    merge(lv) { const b = 392 * Math.pow(1.122, lv * 2); [1, 1.26, 1.5, 2].forEach((k, i) => this.tone(b * k, 0.2, 'triangle', 0.13, 0, i * 0.055)); }
    hurt() { if (this.#ok('hurt', 120)) this.tone(170, 0.2, 'sawtooth', 0.11, -90); }
    warn() { [0, 0.16].forEach(t => this.tone(880, 0.1, 'square', 0.05, 0, t)); }
    win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.15, 0, i * 0.12)); }
    lose() { [330, 262, 196].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.14, 0, i * 0.17)); }
  }
  const SHAPE = {                                  // 무기 모양: 종류마다 다른 도형 → 색을 구분 못 해도 알아봄
    gun(c, s) { for (const x of [-0.3, 0, 0.3]) c.fillRect(x * s - s * 0.07, -s * 0.42, s * 0.14, s * 0.84); },
    cannon(c, s) { c.beginPath(); c.arc(0, 0, s * 0.4, 0, 7); c.fill(); },
    flame(c, s) { c.beginPath(); c.moveTo(0, -s * 0.48); c.lineTo(s * 0.44, s * 0.36); c.lineTo(-s * 0.44, s * 0.36); c.closePath(); c.fill(); },
  };
  const HUE = { r: '#ff5a4a', b: '#4f9dff', y: '#ffd23d', g: '#5fd06a', p: '#b57bff' };
  const MARK = {                                   // 색마다 무늬도 다르게 → 색을 구분 못 해도 알아봄
    r(c, s) { c.arc(0, 0, s * 0.8, 0, 7); }, b(c, s) { c.rect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44); }, y(c, s) { c.moveTo(0, -s); c.lineTo(s, s * 0.8); c.lineTo(-s, s * 0.8); c.closePath(); },
    g(c, s) { c.moveTo(0, -s * 1.1); c.lineTo(s * 0.95, 0); c.lineTo(0, s * 1.1); c.lineTo(-s * 0.95, 0); c.closePath(); }, p(c, s) { c.rect(-s, -s * 0.32, s * 2, s * 0.64); c.rect(-s * 0.32, -s, s * 0.64, s * 2); },
  };
  const SKIN = { office: '#8fd15a', box: '#4fb7a8', riot: '#5b78d6' };
  class Stage {
    constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.snd = new Sound(); this.parts = []; this.texts = []; this.beams = []; this.shake = 0; this.stop = 0; this.red = 0; this.H = 700; this.resize(); addEventListener('resize', () => this.resize()); }
    resize() { const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight, d = Math.min(2, devicePixelRatio || 1); this.k = w / W; this.H = h / this.k; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.scale = this.cv.width / W; }
    pt(e) { const r = this.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / this.k, y: (e.clientY - r.top) / this.k }; }
    clearFx() { this.parts = []; this.texts = []; this.beams = []; this.shake = 0; this.red = 0; }
    /* ---- 효과 ---- */
    burst(x, y, col, n, sp) { for (let i = 0; i < n && this.parts.length < 260; i++) { const a = Math.random() * 6.28, v = sp * (0.4 + Math.random() * 0.8); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * 4, col, t: 0, max: 0.3 + Math.random() * 0.3 }); } }
    corpse(x, y, col, r, vx, vy) { this.parts.push({ x, y, vx, vy, r, col, t: 0, max: 0.55, g: 500, body: true }); }
    ring(x, y, r, col) { this.beams.push({ ring: true, x, y, r, col, t: 0, max: 0.28 }); }
    line(x1, y1, x2, y2, col, w) { this.beams.push({ x1, y1, x2, y2, col, w, t: 0, max: 0.07 }); }
    say(txt, x, y, col, size, life) { if (this.texts.length > 14) this.texts.shift(); this.texts.push({ txt, x, y, col, size, t: 0, max: life || 0.8 }); }
    fx(dt) {
      for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; } this.parts = this.parts.filter(p => p.t < p.max);
      for (const b of this.beams) b.t += dt; this.beams = this.beams.filter(b => b.t < b.max);
      for (const t of this.texts) { t.t += dt; t.y -= dt * 34; } this.texts = this.texts.filter(t => t.t < t.max);
      this.shake = Math.max(0, this.shake - dt * 26); this.red = Math.max(0, this.red - dt * 2.4);
    }
    begin(bg) { const c = this.c, s = this.scale; c.setTransform(s, 0, 0, s, 0, 0); c.fillStyle = bg; c.fillRect(0, 0, W, this.H); const q = this.shake; c.translate((Math.random() - 0.5) * q, (Math.random() - 0.5) * q); }
    drawFx() {
      const c = this.c;
      for (const b of this.beams) { const k = 1 - b.t / b.max; c.globalAlpha = k; c.strokeStyle = b.col; if (b.ring) { c.lineWidth = 7 * k + 1; c.beginPath(); c.arc(b.x, b.y, b.r * (1 - k * 0.55), 0, 7); c.stroke(); c.globalAlpha = k * 0.3; c.fillStyle = b.col; c.fill(); } else { c.lineWidth = b.w; c.beginPath(); c.moveTo(b.x1, b.y1); c.lineTo(b.x2, b.y2); c.stroke(); } }
      for (const p of this.parts) { c.globalAlpha = Math.min(1, (1 - p.t / p.max) * 1.6); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.body ? p.r : p.r * (1 - p.t / p.max * 0.6), 0, 7); c.fill(); }
      c.globalAlpha = 1; for (const t of this.texts) { const r = t.t / t.max; c.globalAlpha = Math.min(1, (1 - r) * 2.5); this.text(t.txt, t.x, t.y, t.size * (r < 0.15 ? 0.6 + r * 4 : 1.2 - Math.min(0.2, r - 0.15)), t.col); } c.globalAlpha = 1;
      if (this.red > 0) { const g = c.createRadialGradient(W / 2, this.H / 2, 140, W / 2, this.H / 2, this.H * 0.62); g.addColorStop(0, 'rgba(255,30,30,0)'); g.addColorStop(1, `rgba(255,30,30,${0.55 * this.red})`); c.fillStyle = g; c.fillRect(-10, -10, W + 20, this.H + 20); }
    }
    /* ---- 도형 ---- */
    text(s, x, y, size, col, align) { const c = this.c; c.font = `900 ${size}px ${FONT}`; c.textAlign = align || 'center'; c.textBaseline = 'middle'; const hw = align ? 0 : c.measureText(s).width / 2 + 6; if (!align) x = Math.max(hw, Math.min(W - hw, x)); c.lineWidth = Math.max(3, size / 5); c.lineJoin = 'round'; c.strokeStyle = '#14161f'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
    box(x, y, w, h, r, fill, line, lw) { const c = this.c; c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 3; c.stroke(); } }
    weapon(id, lv, col, x, y, w, h, o) {
      const c = this.c, k = 1 + ((o && o.pop) || 0) * 1.1; c.save(); c.translate(x, y); if (o && o.rot) c.rotate(o.rot); c.scale(k, k); if (o && o.alpha) c.globalAlpha *= o.alpha;
      this.box(-w / 2, -h / 2, w, h, 9, col, lv > 1 ? '#ffffff' : '#14161f', lv > 1 ? 3 : 2.5); c.fillStyle = 'rgba(20,22,31,.88)'; SHAPE[id](c, Math.min(w, h) * 0.56);
      if (lv > 1) { this.box(w / 2 - 15, -h / 2 - 7, 22, 20, 7, '#14161f', '#fff', 2); c.font = `900 14px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(lv, w / 2 - 4, -h / 2 + 3.5); }
      c.restore();
    }
    zombie(z, x, y, r, t) {
      const c = this.c, hop = Math.abs(Math.sin(t * 7 + z.dx)) * 4; y -= hop; c.fillStyle = z.flash > 0 ? '#fff' : SKIN[z.kind]; c.strokeStyle = '#14161f'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#14161f'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.05, r * 0.16, 0, 7); c.arc(x + r * 0.35, y - r * 0.05, r * 0.16, 0, 7); c.fill(); c.fillRect(x - r * 0.35, y + r * 0.35, r * 0.7, r * 0.16);
      if (z.life < 1 && z.maxHp > 20) { c.fillStyle = '#14161f'; c.fillRect(x - r, y - r - 8, r * 2, 5); c.fillStyle = '#ff5a4a'; c.fillRect(x - r, y - r - 8, r * 2 * z.life, 5); }
    }
    mark(id, x, y, s, col) { const c = this.c; c.save(); c.translate(x, y); c.fillStyle = col || 'rgba(20,22,31,.85)'; c.beginPath(); MARK[id](c, s); c.fill(); c.restore(); }
    /* 색깔 좀비: 이마에 무늬 */
    face(id, x, y, r, t, o) {
      const c = this.c; o = o || {}; if (o.hop !== false) y -= Math.abs(Math.sin(t * 5 + x)) * 3; c.fillStyle = o.flash ? '#fff' : HUE[id]; c.strokeStyle = '#14161f'; c.lineWidth = o.hard ? 5 : 2.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
      this.mark(id, x, y - r * 0.42, r * 0.27); c.fillStyle = '#14161f'; c.beginPath(); c.arc(x - r * 0.38, y + r * 0.14, r * 0.15, 0, 7); c.arc(x + r * 0.38, y + r * 0.14, r * 0.15, 0, 7); c.fill(); c.fillRect(x - r * 0.32, y + r * 0.46, r * 0.64, r * 0.15);
    }
    boss(b, x, y, t, angry) {
      const c = this.c, s = b.size * 0.5, wob = Math.sin(t * 5) * 3; c.lineWidth = 4; c.strokeStyle = '#14161f'; c.fillStyle = b.flash > 0 ? '#fff' : angry ? '#e0483c' : '#9a5bd0';
      c.beginPath(); c.roundRect(x - s, y - s * 0.85 + wob, s * 2, s * 1.7, 24); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x - s * 0.4, y - s * 0.22 + wob, 13, 0, 7); c.arc(x + s * 0.4, y - s * 0.22 + wob, 13, 0, 7); c.fill(); c.fillStyle = '#14161f'; c.beginPath(); c.arc(x - s * 0.36, y - s * 0.18 + wob, 6, 0, 7); c.arc(x + s * 0.36, y - s * 0.18 + wob, 6, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x - s * 0.65, y - s * 0.62 + wob); c.lineTo(x - s * 0.12, y - s * 0.4 + wob); c.moveTo(x + s * 0.65, y - s * 0.62 + wob); c.lineTo(x + s * 0.12, y - s * 0.4 + wob); c.lineWidth = 7; c.stroke();
      c.fillStyle = '#ff5a4a'; c.beginPath(); c.moveTo(x, y + s * 0.3 + wob); c.lineTo(x + 9, y + s * 0.75 + wob); c.lineTo(x - 9, y + s * 0.75 + wob); c.fill(); this.text('부장님', x, y - s - 6 + wob, 17, '#fff');
    }
    hud(g, title) {
      const p = g.hp / 100; this.box(12, 12, W - 24, 24, 12, '#14161f'); if (p > 0) this.box(15, 15, Math.max(18, (W - 30) * p), 18, 9, p > 0.35 ? '#5fe08a' : '#ff5a4a'); this.text(`체력 ${Math.ceil(g.hp)}`, W / 2, 25, 14, '#fff');
      if (g.boss && !g.boss.dead) { this.box(12, 42, W - 24, 16, 8, '#14161f'); this.box(15, 45, Math.max(10, (W - 30) * g.boss.life), 10, 5, '#c77bff'); } else { this.box(12, 44, W - 24, 10, 5, '#14161f'); this.box(14, 46, Math.max(6, (W - 28) * g.progress), 6, 3, '#ffd23d'); }
      this.text(title, 14, 70, 13, '#ffffffcc', 'left');
    }
  }
  /* 게임 한 판 돌리기: View 는 { id, title, how, Game, make(stage), rules } */
  class Runner {
    constructor(view, stage) { this.v = view; this.s = stage; this.level = 1; this.state = 'ready'; this.acc = 0; this.last = 0; this.endT = 0; this.seen = 0; const loop = n => { this.frame(n); requestAnimationFrame(loop); }; this.reset(); this.show(`${view.title}`, view.how, '시작'); requestAnimationFrame(loop); document.addEventListener('visibilitychange', () => { this.last = 0; }); }
    reset() { this.g = new this.v.Game({ level: this.level, height: this.s.H }); this.s.clearFx(); this.v.reset(this.g); }
    show(t, lines, btn, second) {
      const o = document.getElementById('ov'); o.innerHTML = ''; const add = (tag, cls, txt) => { const e = document.createElement(tag); e.className = cls; e.textContent = txt; o.appendChild(e); return e; };
      add('h1', '', t); for (const l of lines) add('p', '', l); add('button', 'go', btn).onclick = () => this.play(); if (second) add('a', 'alt', second[0]).href = second[1]; add('a', 'alt', '← 다른 시험판 고르기').href = './'; o.hidden = false;
    }
    play() { this.s.snd.unlock(); document.getElementById('ov').hidden = true; this.reset(); this.state = 'play'; this.last = 0; }
    end() {
      const g = this.g, win = g.over === 'win', r = Store.add(this.v.id, win), other = this.v.other; this.state = 'over'; const why = this.v.why[g.lostBy];
      const lines = win ? [`${Math.round(g.t)}초 만에 막았어요!`, `합체 ${g.merges}번 · 최고 Lv${g.maxLv} · ${g.kills}마리`] : [why || '좀비에게 당했어요', `합체 ${g.merges}번 · 최고 Lv${g.maxLv} · 진행 ${Math.round(g.progress * 100)}%`];
      if (win) this.level++; lines.push(`지금까지 ${r.n}판`); this.show(win ? '정시 퇴근!' : '야근 확정...', lines, win ? `${this.level}단계로` : '한 판 더', other);
    }
    step(dt) { if (this.g.over && !this.endT) this.endT = 1.1; this.g.update(dt); for (const e of this.g.events.splice(0)) { const h = this.v.on[e.type]; if (h) h.call(this.v, e, this.g); } }
    frame(n) {
      let dt = this.last ? Math.min(0.05, (n - this.last) / 1000) : 0; this.last = n; const s = this.s;
      if (this.state === 'play') { if (s.stop > 0) { s.stop -= dt; } else { this.acc += dt * (this.g.over ? 0.4 : 1); while (this.acc >= 1 / 60) { this.step(1 / 60); this.acc -= 1 / 60; } } if (this.endT) { this.endT -= dt; if (this.endT <= 0) { this.endT = 0; this.end(); } } }
      s.fx(dt); this.v.draw(this.g, dt, this.state);
    }
  }
  window.KIT = { Stage, Runner, Store, W, SKIN, HUE };
})();
