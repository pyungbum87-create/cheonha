/* 색깔 줄 세우기 화면 */
(function () {
  'use strict';
  const { RULES, colX } = DXC, { W, HUE } = KIT, slotX = i => 39 + i * 78, lineX = i => 65 + i * 130, NAME = { r: '빨강', b: '파랑', y: '노랑', g: '초록', p: '보라' };
  class ColorView {
    constructor(s) {
      this.s = s; this.id = 'color'; this.title = '색깔 줄: 골라 내보내기'; this.Game = DXC.Game;
      this.how = ['맨 앞 생존자를 톡 누르면 나가서 싸워요', '자기와 같은 색 좀비만 쏴요. 자리는 5개뿐!', '같은 색 셋이 모이면 합체 폭탄!'];
      this.why = { line: '좀비가 쉘터에 들어왔어요', boss: '부장님이 쉘터에 들어왔어요' };
      this.on = {
        shot(e) { s.line(slotX(e.slot), this.sy() - 24, e.x, this.y(e.a), HUE[e.color], 2 + e.lv * 1.4); s.snd.shot(); },
        kill(e) { s.burst(e.x, this.y(e.a), HUE[e.z.color], 7, 180); s.snd.kill(); }, send() { s.snd.take(); }, leave(e) { s.burst(slotX(e.slot), this.sy(), '#fff', 5, 110); },
        full() { s.say('자리가 꽉 찼어요!', W / 2, this.sy() - 44, '#ff8a7a', 20, 0.7); s.shake = Math.max(s.shake, 5); s.snd.hurt(); },
        merge(e) { const x = slotX(e.slot), y = this.sy(); s.ring(x, y, 90, '#fff'); s.burst(x, y, HUE[e.color], 24, 300); s.say('셋 합체! 폭탄!', x, y - 46, '#fff', 27, 1); s.stop = 0.06; s.shake = Math.max(s.shake, 8); s.snd.merge(3); },
        boom(e) { s.ring(e.x, this.y(e.a), e.r, '#ffb03d'); s.burst(e.x, this.y(e.a), '#ff8a3d', 26, 330); s.shake = 16; s.stop = 0.06; s.snd.boom(); },
        bite(e) { s.burst(e.x, this.y(4), '#ff5a4a', 12, 220); s.shake = Math.max(s.shake, 11); }, hurt(e) { s.red = Math.min(1, s.red + 0.4); s.say('-' + Math.round(e.n), W / 2, this.y(0) - 20, '#ff6b5e', 22); s.snd.hurt(); },
        boss() { s.say('퇴근 1분 전, 긴급회의!', W / 2, 200, '#ff6b5e', 27, 1.8); s.snd.warn(); }, turn(e) { s.say(NAME[e.color] + '으로 변신!', W / 2, 215, HUE[e.color], 24, 0.9); s.snd.warn(); },
        bossdead(e) { s.stop = 0.25; s.shake = 24; for (const k of Object.values(HUE)) s.burst(195, this.y(e.a), k, 20, 380); s.ring(195, this.y(e.a), 170, '#fff'); s.snd.boom(); }, win() { s.snd.win(); }, lose() { s.snd.lose(); s.shake = 20; },
      };
      s.cv.addEventListener('pointerdown', e => { s.snd.unlock(); const p = s.pt(e); if (this.g && p.y > s.H - 184) this.g.send(Math.max(0, Math.min(2, Math.floor(p.x / 130)))); });
    }
    reset(g) { this.g = g; }
    sy() { return this.s.H - 224; }
    y(a) { const w = this.s.H - 268; return w - a * (w - 62) / RULES.start; }
    man(p, x, y, w, front) { const s = this.s, k = 1 + (p.pop || 0) * 0.8, z = w * k * (p.big ? 1.14 : 1); s.box(x - z / 2, y - z / 2, z, z, 13, HUE[p.color], p.big ? '#fff' : '#14161f', p.big ? 5 : 3); s.mark(p.color, x, y - z * 0.17, z * 0.17); s.text(String(p.ammo), x, y + z * 0.26, z * (front ? 0.36 : 0.38), '#fff'); }
    draw(g) {
      const s = this.s, c = s.c, H = s.H, wall = this.y(0); s.begin('#59606e'); for (let i = 0; i < RULES.cols; i += 2) { c.fillStyle = '#525967'; c.fillRect(i * RULES.colW, 0, RULES.colW, wall); }
      const lead = new Set(g.exposed()); for (const z of g.foes.slice().sort((a, b) => b.a - a.a)) { const y = this.y(z.a) - 14; if (y < 40) continue; c.globalAlpha = lead.has(z) ? 1 : 0.62; s.face(z.color, z.x, y, 17, g.t, { flash: z.flash > 0, hard: z.hpLeft > 1, hop: lead.has(z) }); } c.globalAlpha = 1;
      const b = g.boss; if (b && !b.dead) { const y = this.y(b.a) + 14; s.box(b.x - 74, y - 66, 148, 132, 34, HUE[b.color], '#fff', 3); s.boss(b, b.x, y, g.t, false); s.mark(b.color, b.x, y + 6, 13, HUE[b.color]); s.text('다음', 338, y - 22, 13, '#fff'); s.box(320, y - 10, 36, 36, 9, HUE[b.nextColor], '#14161f', 3); s.mark(b.nextColor, 338, y + 8, 9); }
      c.fillStyle = '#2b2f3a'; c.fillRect(-20, wall, W + 40, H - wall + 20); c.fillStyle = '#e8ebf2'; c.fillRect(-20, wall - 4, W + 40, 8);
      g.slots.forEach((p, i) => { const x = slotX(i), y = this.sy(); s.box(x - 34, y - 34, 68, 68, 13, '#3b4150', '#7b8395', 3); if (p) { if (p.idle > 0.6) c.globalAlpha = 0.6; this.man(p, x, y, 54, true); c.globalAlpha = 1; } });
      const cnt = {}; for (const p of g.slots) if (p && !p.big) cnt[p.color] = (cnt[p.color] || 0) + 1;
      g.lines.forEach((l, i) => { const x = lineX(i); s.box(x - 60, H - 180, 120, 176, 16, '#343945'); if (l[2]) { c.globalAlpha = 0.55; this.man(l[2], x, H - 24, 32); } if (l[1]) { c.globalAlpha = 0.8; this.man(l[1], x, H - 66, 44); } c.globalAlpha = 1; if (cnt[l[0].color] === 2) { const k = 0.5 + 0.5 * Math.sin(g.t * 9); s.box(x - 40 - k * 3, H - 175 - k * 3, 80 + k * 6, 80 + k * 6, 18, 'rgba(255,255,255,.25)', '#fff', 4); } this.man(l[0], x, H - 135, 66, true); });
      s.drawFx(); s.hud(g, `${g.level}단계`);
    }
  }
  const stage = new KIT.Stage(document.getElementById('cv')); window.__run = new KIT.Runner(new ColorView(stage), stage);
})();
