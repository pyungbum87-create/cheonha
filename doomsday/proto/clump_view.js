/* 좀비 뭉치기 화면 */
(function () {
  'use strict';
  const { RULES } = DXL, { W, HUE } = KIT;
  class ClumpView {
    constructor(s) {
      this.s = s; this.id = 'clump'; this.title = '좀비 뭉치기'; this.Game = DXL.Game; this.aim = null; this.fly = []; this.hint = 0;
      this.how = ['좀비를 끌어서 같은 놈에게 튕기면 엉겨 붙어요', '셋 이상 뭉치면 톡 눌러 펑! 클수록 훨씬 세요', '너무 오래 두면 화나서 쉘터로 돌진해요'];
      this.why = { line: '좀비가 쉘터에 들어왔어요', clump: '화난 뭉치가 쉘터를 들이받았어요. 더 일찍 터뜨리세요' };
      this.on = {
        fling() { s.snd.take(); }, bump(e) { s.burst(e.b.x, e.b.y, '#fff', 5, 130); s.snd.kill(); s.shake = Math.max(s.shake, 2); },
        stick(e) { const b = e.b; s.ring(b.x, b.y, b.r + 18, '#fff'); s.burst(b.x, b.y, HUE[b.color], 8, 190); if (b.n >= 3) s.say(b.n + '마리!', b.x, b.y - b.r - 14, '#fff', 17 + b.n * 2, 0.7); s.stop = 0.03; s.shake = Math.max(s.shake, 2 + b.n); s.snd.merge(b.n - 1); },
        burst(e) { const b = e.b; for (let i = 0; i < e.n; i++) this.fly.push({ id: b.color, x0: b.x + (Math.random() - 0.5) * b.r, y0: b.y + (Math.random() - 0.5) * b.r, t: -i * 0.025 }); s.ring(b.x, b.y, e.r, '#ffb03d'); s.burst(b.x, b.y, HUE[b.color], 12 + e.n * 5, 200 + e.n * 45); s.burst(b.x, b.y, '#fff', 6, 260); const big = e.n >= 6 ? '초대형 펑!!' : e.n === 5 ? '대형 펑!' : '펑!'; s.say(e.chain > 1 ? e.chain + '연쇄!' : big, b.x, b.y - 12, e.chain > 1 || e.n > 4 ? '#ffd23d' : '#fff', 20 + e.n * 3 + e.chain * 3, 0.9); s.stop = 0.02 + e.n * 0.012; s.shake = Math.max(s.shake, e.n * 3.2); s.snd.boom(); s.snd.merge(e.n + e.chain); this.hint = 9; },
        splash(e) { s.burst(e.b.x, e.b.y, HUE[e.b.color], 6, 200); }, order() { s.say('추가 업무 투입!', W / 2, 184, '#ffd23d', 21, 1); s.snd.warn(); }, rage(e) { s.say('화났다!', e.b.x, e.b.y - e.b.r - 12, '#ff6b5e', 22, 0.8); s.snd.warn(); },
        bosshit(e) { s.burst(195, 116, '#fff', 10, 240); s.say('-' + Math.round(e.dmg), 268, 112, '#ffd23d', 18 + Math.min(20, e.dmg * 0.7), 0.9); s.shake = Math.max(s.shake, 6); s.snd.ram(); this.g.boss.flash = 0.12; },
        bite(e) { s.burst(e.b.x, this.g.wall, '#ff5a4a', 10 + e.b.n * 5, 260); s.shake = 9 + e.b.n * 2; }, hurt(e) { s.red = Math.min(1, s.red + 0.3 + e.n / 80); s.say('-' + Math.round(e.n), W / 2, this.g.wall - 24, '#ff6b5e', 22); s.snd.hurt(); },
        bossdead() { s.stop = 0.25; s.shake = 24; for (const k of Object.values(HUE)) s.burst(195, 116, k, 20, 380); s.ring(195, 116, 170, '#fff'); s.snd.boom(); }, win() { s.snd.win(); }, lose() { s.snd.lose(); s.shake = 20; },
      };
      const cv = s.cv; cv.addEventListener('pointerdown', e => { s.snd.unlock(); if (!this.g || this.g.over || this.aim) return; const p = s.pt(e), b = this.pick(p); if (!b) return; if (b.ready) { this.g.burst(b); return; } if (!b.canFling()) return; this.aim = { b, x: p.x, y: p.y, x0: p.x, y0: p.y, id: e.pointerId }; this.g.aiming = b; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 됨 */ } });
      cv.addEventListener('pointermove', e => { if (this.aim && e.pointerId === this.aim.id) Object.assign(this.aim, s.pt(e)); });
      const end = (e, ok) => { const a = this.aim; if (!a || e.pointerId !== a.id) return; Object.assign(a, ok ? s.pt(e) : {}); this.aim = null; this.g.aiming = null; const d = this.dir(a); if (ok && d) this.g.fling(a.b, d.x, d.y); }; cv.addEventListener('pointerup', e => end(e, true)); cv.addEventListener('pointercancel', e => end(e, false));
    }
    /* 손가락 근처에서 고르기: 터질 수 있는 뭉치를 조금 더 잘 잡아 줌 */
    pick(p) { let b = null, m = 1e9; for (const o of this.g.live) { if (o.fly) continue; const d = Math.hypot(o.x - p.x, o.y - p.y) - o.r - (o.ready ? 6 : 0); if (d < 20 && d < m) { m = d; b = o; } } return b; }
    dir(a) { const x = a.x - a.x0, y = a.y - a.y0; return Math.hypot(x, y) > 14 ? { x, y } : null; }
    reset(g) { this.g = g; this.aim = null; this.fly = []; this.hint = 0; }
    draw(g, dt) {
      const s = this.s, c = s.c, H = s.H, wall = g.wall, a = this.aim; if (a && (a.b.dead || g.over)) { this.aim = null; g.aiming = null; } s.begin('#59606e'); c.fillStyle = '#525967'; for (let y = RULES.top - 8; y < wall; y += 76) c.fillRect(-10, y, W + 20, 38);
      s.boss(g.boss, 195, 118, g.t, g.boss.life < 0.35); const d = this.aim && this.dir(this.aim), ray = d && g.predict(this.aim.b, d.x, d.y), hit = ray && ray.hit, good = hit && hit.likes(this.aim.b);
      if (this.aim) for (const o of g.live) if (o !== this.aim.b && o.likes(this.aim.b)) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(o.x, o.y, o.r + 6, 0, 7); c.stroke(); }
      if (ray) { c.setLineDash([9, 9]); c.lineWidth = 5; c.strokeStyle = good ? '#fff' : 'rgba(255,255,255,.4)'; c.beginPath(); ray.path.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); c.setLineDash([]); }
      for (const b of g.live.sort((p, q) => p.y - q.y)) this.body(b, g, hit === b, good);
      if (this.hint < 9 && g.t > 2) { const r = g.live.find(b => b.ready); if (r) s.text('톡!', r.x, r.y + r.r + 18, 20 + Math.sin(g.t * 8) * 2, '#ffd23d'); }
      c.fillStyle = '#2b2f3a'; c.fillRect(-20, wall, W + 40, H - wall + 20); c.fillStyle = '#e8ebf2'; c.fillRect(-20, wall - 4, W + 40, 8); s.text('쉘터', W / 2, wall + 26, 17, '#ffffffcc'); s.text(this.aim ? '놓으면 날아가요' : '같은 놈끼리 튕겨 붙이기 · 뭉치는 톡', W / 2, wall + 54, 14, '#ffffffaa');
      this.fly = this.fly.filter(f => { f.t += dt; const k = Math.max(0, Math.min(1, f.t / 0.33)); if (k >= 1) return false; s.face(f.id, f.x0 + (195 - f.x0) * k, f.y0 + (116 - f.y0) * k - Math.sin(k * 3.14) * 40, 17 * (1 - k * 0.4), g.t, { hop: false }); return true; });
      s.drawFx(); s.hud(g, `${g.level}단계`);
    }
    body(b, g, aimed, good) {
      const s = this.s, c = s.c, pop = 1 + b.pop * 0.9, sh = b.raging ? 3 : b.anger > 0.6 ? 1.4 : 0, x = b.x + (Math.random() - 0.5) * sh * 2, y = b.y + (Math.random() - 0.5) * sh * 2;
      if (b.n > 1) {
        const r = b.r * pop; c.globalAlpha = 0.5; c.fillStyle = HUE[b.color]; c.beginPath(); c.arc(x, y, r + 5, 0, 7); c.fill(); c.globalAlpha = 1; const f = Math.min(16, r * 0.62), ring = b.n > 4 ? b.n - 1 : b.n; for (let i = 0; i < ring; i++) { const q = i / ring * 6.283 + g.t * 0.5; s.face(b.color, x + Math.cos(q) * (r - f * 0.8), y + Math.sin(q) * (r - f * 0.8), f, g.t, { hop: false }); } if (b.n > 4) s.face(b.color, x, y, f, g.t, { hop: false });
        if (b.ready) { c.lineWidth = 6; c.strokeStyle = 'rgba(20,22,31,.55)'; c.beginPath(); c.arc(x, y, r + 11, 0, 7); c.stroke(); c.strokeStyle = b.anger > 0.6 ? '#ff4a4a' : '#fff'; c.beginPath(); c.arc(x, y, r + 11, -1.571, -1.571 + 6.283 * Math.max(0, 1 - b.anger)); c.stroke(); }
        s.text(String(b.n), x, y, 18 + b.n * 2, b.raging ? '#ff6b5e' : '#fff');
      } else if (b.armor) { s.zombie({ kind: 'riot', dx: b.id, flash: 0, life: 1, maxHp: 1 }, x, y, b.r, g.t); s.box(x - 15, y - b.r - 7, 30, 11, 4, '#8b6a4a', '#14161f', 2); s.text('업무', x, y + b.r * 0.12, 12, '#fff'); }
      else s.face(b.color, x, y, b.r * (g.aiming === b ? 1.2 : 1), g.t, { hop: !b.fly });
      if (aimed) { c.lineWidth = 5; c.strokeStyle = good ? '#7dffb0' : '#ff8a7a'; c.beginPath(); c.arc(x, y, b.r + 9, 0, 7); c.stroke(); }
    }
  }
  const stage = new KIT.Stage(document.getElementById('cv')); window.__run = new KIT.Runner(new ClumpView(stage), stage);
})();
