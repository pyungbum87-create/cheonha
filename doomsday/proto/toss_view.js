/* 좀비 던지기 화면 */
(function () {
  'use strict';
  const { RULES } = DXT, { W, HUE } = KIT, colX = c => RULES.colW * (c + 0.5), TOP = 172;
  class TossView {
    constructor(s) {
      this.s = s; this.id = 'toss'; this.title = '좀비 던지기'; this.Game = DXT.Game; this.pos = new WeakMap(); this.fly = []; this.held = null;
      this.how = ['맨 앞 좀비를 집어서 다른 줄로 던져요', '같은 놈이 세로로 셋이면 펑! 옆에 붙은 놈까지 터져요', '터진 좀비는 부장님께 날아가요'];
      this.why = { line: '줄이 넘쳐서 좀비가 들어왔어요' };
      this.on = {
        row() { s.shake = Math.max(s.shake, 3); }, toss() { s.snd.take(); }, open(e) { const q = this.pos.get(e.p); if (q) { s.burst(q.x, q.y, '#8b6a4a', 12, 220); s.say('업무 처리!', q.x, q.y - 26, '#fff', 18, 0.7); } s.snd.ram(); }, order() { s.say('추가 업무 지시!', W / 2, 176, '#ffd23d', 22, 1); s.snd.warn(); },
        pop(e) { let x = 0, y = 0; e.gone.forEach((d, i) => { const q = this.pos.get(d.p) || { x: colX(d.col), y: this.y(d.row) }; x += q.x / e.gone.length; y += q.y / e.gone.length; s.burst(q.x, q.y, HUE[d.p.color], 7, 210); this.fly.push({ id: d.p.color, x0: q.x, y0: q.y, t: -i * 0.02 }); }); s.ring(x, y, 50 + e.gone.length * 9, '#fff'); s.say(e.chain > 1 ? e.chain + '연쇄!' : e.gone.length > 4 ? e.gone.length + '마리 펑!' : '펑!', x, y - 20, e.chain > 1 ? '#ffd23d' : '#fff', 22 + Math.min(18, e.gone.length * 1.5 + e.chain * 4), 0.9); s.stop = 0.04; s.shake = Math.max(s.shake, 4 + e.gone.length + e.chain * 3); s.snd.merge(e.chain * 2); s.snd.kill(); },
        bosshit(e) { s.burst(195, 116, '#fff', 10, 240); s.say('-' + Math.round(e.dmg), 262, 112, '#ffd23d', 20 + Math.min(14, e.dmg), 0.8); s.shake = Math.max(s.shake, 7); s.snd.ram(); this.g.boss.flash = 0.12; },
        bite(e) { const x = colX(e.col), y = this.wall(); s.burst(x, y, '#ff5a4a', 16, 240); s.shake = 14; }, hurt(e) { s.red = Math.min(1, s.red + 0.35); s.say('-' + Math.round(e.n), W / 2, this.wall() - 24, '#ff6b5e', 22); s.snd.hurt(); },
        bossdead() { s.stop = 0.25; s.shake = 24; for (const k of Object.values(HUE)) s.burst(195, 116, k, 20, 380); s.ring(195, 116, 170, '#fff'); s.snd.boom(); }, win() { s.snd.win(); }, lose() { s.snd.lose(); s.shake = 20; },
      };
      const cv = s.cv, col = p => Math.max(0, Math.min(RULES.cols - 1, Math.floor(p.x / RULES.colW)));
      cv.addEventListener('pointerdown', e => { s.snd.unlock(); if (!this.g) return; const p = s.pt(e), c = col(p); if (this.held && this.held.wait && c !== this.held.from) { this.drop(c); return; } if (this.g.canGrab(c)) { this.held = { from: c, x: p.x, y: p.y, wait: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 됨 */ } } else this.held = null; });
      cv.addEventListener('pointermove', e => { if (this.held && !this.held.wait) Object.assign(this.held, s.pt(e)); });
      cv.addEventListener('pointerup', e => { if (!this.held || this.held.wait) return; const c = col(s.pt(e)); if (c === this.held.from) this.held.wait = true; else this.drop(c); }); cv.addEventListener('pointercancel', () => { this.held = null; });
    }
    drop(c) { const h = this.held; this.held = null; if (!h) return; const p = this.g.front(h.from); if (p && !h.wait) this.pos.set(p, { x: h.x, y: h.y - 30 }); if (!this.g.toss(h.from, c)) this.s.say('거긴 꽉 찼어요', colX(c), this.wall() - 30, '#ff8a7a', 17, 0.7); }
    reset(g) { this.g = g; this.held = null; this.fly = []; }
    wall() { return this.s.H - 78; }
    get rowH() { return Math.min(56, (this.wall() - TOP) / RULES.max); }
    y(row) { return TOP + this.rowH * (row + 0.5); }
    draw(g, dt) {
      const s = this.s, c = s.c, H = s.H, wall = this.wall(), r = Math.min(25, this.rowH * 0.45), h = this.held, over = h && !h.wait ? Math.max(0, Math.min(5, Math.floor(h.x / RULES.colW))) : -1, hp = h ? g.front(h.from) : null; s.begin('#59606e');
      for (let i = 0; i < RULES.cols; i++) { const l = g.cols[i]; c.fillStyle = i % 2 ? '#59606e' : '#525967'; c.fillRect(i * RULES.colW, 0, RULES.colW, wall); if (l.length >= RULES.max - 1) { c.fillStyle = `rgba(255,50,50,${0.2 + 0.16 * Math.sin(g.t * 9)})`; c.fillRect(i * RULES.colW, TOP - 8, RULES.colW, wall - TOP + 8); } if (h && i !== h.from) { const a = l[l.length - 1], b = l[l.length - 2], boom = hp && hp.sameAs(a) && hp.sameAs(b); if (boom || over === i) { c.fillStyle = boom ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,.12)'; c.fillRect(i * RULES.colW, TOP - 8, RULES.colW, wall - TOP + 8); } if (boom) s.text('펑!', colX(i), Math.min(wall - 14, this.y(l.length)), 20, '#fff'); } }
      s.boss(g.boss, 195, 118, g.t, g.boss.life < 0.35);
      g.cols.forEach((l, i) => l.forEach((p, k) => { const tx = colX(i), ty = this.y(k); let q = this.pos.get(p); if (!q) { q = { x: tx, y: ty - this.rowH }; this.pos.set(p, q); } const f = Math.min(1, dt * 16); q.x += (tx - q.x) * f; q.y += (ty - q.y) * f; if (h && p === hp) return; const front = k === l.length - 1; c.globalAlpha = front ? 1 : 0.8; if (p.bag) this.bag(q.x, q.y, r); else s.face(p.color, q.x, q.y, r, g.t, { hop: front }); c.globalAlpha = 1; }));
      c.fillStyle = '#2b2f3a'; c.fillRect(-20, wall, W + 40, H - wall + 20); c.fillStyle = '#e8ebf2'; c.fillRect(-20, wall - 4, W + 40, 8); s.text('쉘터', W / 2, wall + 24, 17, '#ffffffcc'); s.box(60, wall + 42, 270, 10, 5, '#14161f'); s.box(62, wall + 44, Math.max(6, 266 * Math.max(0, 1 - g.rowT / g.interval)), 6, 3, '#ff8a3d'); s.text('다음 좀비 줄', W / 2, wall + 64, 12, '#ffffff99');
      this.fly = this.fly.filter(f => { f.t += dt; const k = Math.max(0, Math.min(1, f.t / 0.34)); if (k >= 1) return false; s.face(f.id, f.x0 + (195 - f.x0) * k, f.y0 + (116 - f.y0) * k - Math.sin(k * 3.14) * 40, r * (1 - k * 0.45), g.t, { hop: false }); return true; });
      if (hp) { const x = h.wait ? colX(h.from) : h.x, y = h.wait ? this.y(g.cols[h.from].length - 1) + 10 : h.y - 30; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r * 1.38, 0, 7); c.stroke(); s.face(hp.color, x, y, r * 1.2, g.t, { hop: false }); }
      s.drawFx(); s.hud(g, `${g.level}단계`);
    }
    bag(x, y, r) { const s = this.s; s.box(x - r * 0.4, y - r * 1.02, r * 0.8, r * 0.5, 4, null, '#14161f', 4); s.box(x - r, y - r * 0.7, r * 2, r * 1.55, 6, '#8b6a4a', '#14161f', 3); s.text('업무', x, y + r * 0.08, r * 0.72, '#fff'); }
  }
  const stage = new KIT.Stage(document.getElementById('cv')); window.__run = new KIT.Runner(new TossView(stage), stage);
})();
