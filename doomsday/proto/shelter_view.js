/* 쉘터 시험판 화면 */
(function () {
  'use strict';
  const { RULES, colX } = DXS, { W, SKIN } = KIT, COL = id => RULES.guns[id].color, N = RULES.cols;
  class ShelterView {
    constructor(s) {
      this.s = s; this.id = 'shelter'; this.title = '쉘터: 끌어서 막기'; this.Game = DXS.Game; this.drag = null; this.other = ['열차 시험판도 해 보기', 'train.html'];
      this.how = ['앞줄에 놓은 무기만 쏴요. 끌어서 옮기세요', '같은 무기끼리 겹치면 합체!', '합치면 세지만 지키는 줄이 비어요'];
      this.why = { boss: '부장님이 쉘터에 들어왔어요', office: '빈 줄로 좀비가 들어왔어요', box: '택배 좀비를 못 막았어요', riot: '방패 좀비를 못 막았어요. 센 무기가 필요해요' };
      this.on = {
        shot(e) { s.line(colX(e.c), this.sy(0) - 20, e.x, this.y(e.a), '#fff2a8', 2 + e.lv); s.snd.shot(); }, shell(e) { s.line(colX(e.c), this.sy(0) - 20, e.x, this.y(e.a), '#ffb27a', 4 + e.lv); },
        flame(e) { for (let i = 0; i < 3 + e.lv; i++) s.parts.push({ x: colX(e.c), y: this.sy(0) - 24, vx: (Math.random() - 0.5) * 420, vy: -e.range * (1.4 + Math.random()), r: 6 + e.lv * 1.5, col: i % 2 ? '#ff7a2e' : '#ffd23d', t: 0, max: 0.42 }); s.snd.flame(); },
        boom(e) { s.ring(e.x, this.y(e.a), e.r, '#ffb03d'); s.burst(e.x, this.y(e.a), '#ff8a3d', 7, 190); s.shake = Math.max(s.shake, 3); s.snd.boom(); },
        kill(e) { s.burst(e.x, this.y(e.a), SKIN[e.z.kind], 6, 170); s.snd.kill(); }, bite(e) { s.burst(e.x, this.y(4), '#ff5a4a', 6, 160); s.shake = Math.max(s.shake, 8); },
        hurt(e) { s.red = Math.min(1, s.red + 0.35); s.say('-' + Math.round(e.n), W / 2, this.y(0) - 20, '#ff6b5e', 20); s.snd.hurt(); }, supply(e) { e.car.pop = 0.25; s.snd.take(); },
        merge(e) { const x = colX(e.slot % N), y = this.sy(e.slot); s.ring(x, y, 60 + e.car.lv * 12, '#fff'); s.burst(x, y, COL(e.car.id), 14 + e.car.lv * 4, 260); s.say('합체! Lv' + e.car.lv, x, y - 40, '#fff', 22 + e.car.lv * 3, 1); s.stop = 0.05; s.shake = Math.max(s.shake, 4 + e.car.lv * 2); s.snd.merge(e.car.lv); },
        move() { s.snd.take(); }, boss() { s.say('퇴근 1분 전, 긴급회의!', W / 2, 190, '#ff6b5e', 27, 1.8); s.snd.warn(); }, warn() { s.snd.warn(); },
        slam(e) { const x = colX(e.slot % N), y = this.sy(e.slot); s.ring(x, y, 56, '#ff4a4a'); s.burst(x, y, '#fff', 14, 260); s.shake = 12; s.say(e.hit ? '서류에 깔렸다!' : '피했다!', x, y - 44, e.hit ? '#ff6b5e' : '#7dffb0', 20, 1); s.snd.boom(); },
        bossdead(e) { s.stop = 0.25; s.shake = 24; for (let i = 0; i < 4; i++) s.burst(e.x, this.y(e.a), ['#c77bff', '#fff', '#ffd23d', '#ff5a4a'][i], 22, 380); s.ring(e.x, this.y(e.a), 170, '#fff'); s.snd.boom(); },
        win() { s.snd.win(); }, lose() { s.snd.lose(); s.shake = 20; },
      };
      const cv = s.cv; cv.addEventListener('pointerdown', e => { s.snd.unlock(); const p = s.pt(e), i = this.at(p); if (i >= 0 && this.g.slots[i]) { this.drag = { i, x: p.x, y: p.y, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 됨 */ } } });
      cv.addEventListener('pointermove', e => { if (this.drag && e.pointerId === this.drag.id) Object.assign(this.drag, s.pt(e)); });
      const up = e => { const d = this.drag; if (!d || e.pointerId !== d.id) return; this.drag = null; const i = this.at(s.pt(e)); if (i >= 0) this.g.move(d.i, i); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { this.drag = null; });
    }
    reset(g) { this.g = g; this.drag = null; }
    sy(slot) { return this.s.H - (slot < N ? 158 : 62); }
    y(a) { const wall = this.s.H - 224; return wall - a * Math.min(1, (wall - 60) / RULES.start); }
    at(p) { const c = Math.floor(p.x / RULES.colW); if (c < 0 || c >= N) return -1; if (Math.abs(p.y - this.sy(0)) < 48) return c; return Math.abs(p.y - this.sy(N)) < 48 ? c + N : -1; }
    draw(g) {
      const s = this.s, c = s.c, H = s.H, wall = this.y(0); s.begin('#59606e'); const over = this.drag ? this.at(this.drag) : -1, held = this.drag ? g.slots[this.drag.i] : null;
      for (let i = 0; i < N; i++) { c.fillStyle = i % 2 ? '#4d5462' : '#565d6b'; c.fillRect(i * RULES.colW, 0, RULES.colW, wall); const open = !g.slots[i], near = g.foes.some(z => z.col === i && z.a < 260); if (open && near) { c.fillStyle = `rgba(255,60,60,${0.18 + 0.14 * Math.sin(g.t * 10)})`; c.fillRect(i * RULES.colW, 0, RULES.colW, wall); } if (held && over === i) { c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(i * RULES.colW, 0, RULES.colW, wall); } }
      c.fillStyle = '#2b2f3a'; c.fillRect(-20, wall, W + 40, H - wall + 20); c.fillStyle = '#e8ebf2'; c.fillRect(-20, wall - 4, W + 40, 9); s.text('쏘는 줄', 6, wall + 16, 12, '#ffffff99', 'left'); s.text('대기 줄', 6, H - 110, 12, '#ffffff99', 'left');
      for (const z of g.foes.slice().sort((a, b) => b.a - a.a)) { const y = this.y(z.a); if (y > -30) s.zombie(z, z.x, y - 14, z.size * 0.38, g.t); }
      if (g.boss && !g.boss.dead) s.boss(g.boss, g.boss.x, this.y(g.boss.a) - 30, g.t, g.boss.a < 170);
      for (let i = 0; i < N * 2; i++) this.slot(g, i, held, over);
      s.drawFx(); if (held) s.weapon(held.id, held.lv, COL(held.id), this.drag.x, this.drag.y - 26, 64, 64, {}); s.hud(g, `${g.level}단계`);
      if (!g.slots.includes(null)) s.text('자리가 꽉 찼어요! 합치세요', W / 2, wall - 22, 17, '#ffd23d');
    }
    slot(g, i, held, over) {
      const s = this.s, x = colX(i % N), y = this.sy(i), w = g.slots[i], drag = this.drag && this.drag.i === i, warn = g.boss && g.boss.warn && g.boss.warn.slot === i, match = held && !drag && held.sameAs(w);
      s.box(x - 35, y - 37, 70, 74, 12, warn ? `rgba(255,50,50,${0.4 + 0.4 * Math.abs(Math.sin(g.t * 16))})` : i < N ? '#3b4150' : '#343945', over === i && held ? '#fff' : i < N ? '#7b8395' : '#4a5060', 3);
      if (!w || drag) return; if (match) s.box(x - 36, y - 38, 72, 76, 13, 'rgba(255,255,255,.28)', '#fff', 4); s.weapon(w.id, w.lv, COL(w.id), x, y, 54, 54, { pop: w.pop, alpha: i < N ? 1 : 0.8 });
      if (w.jam > 0) { s.box(x - 28, y - 22, 56, 40, 4, '#fff', '#14161f', 2); s.text('서류', x, y - 2, 16, '#ff6b5e'); } if (warn) s.text('옮겨!', x, y - 46, 17, '#ff8a7a');
    }
  }
  const stage = new KIT.Stage(document.getElementById('cv')); window.__run = new KIT.Runner(new ShelterView(stage), stage);
})();
