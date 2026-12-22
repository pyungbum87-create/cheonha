/* 열차 시험판 화면 */
(function () {
  'use strict';
  const { RULES } = DXP, { W, SKIN } = KIT, COL = id => RULES.cars[id].color, HOT = { barrier: '#c9862e', boss: '#9a5bd0' };
  class TrainView {
    constructor(s) {
      this.s = s; this.id = 'train'; this.title = '열차: 갈아타고 합치기'; this.Game = DXP.Game; this.other = ['쉘터 시험판도 해 보기', 'shelter.html'];
      this.how = ['손가락을 좌우로 움직여 선로를 갈아타요', '칸을 주우면 꼬리에 붙고, 같은 칸이 이웃하면 합체!', '칸은 5개까지. 넘치면 맨 앞 칸이 날아가 터져요'];
      this.why = { time: '화력이 모자라 부장님께 들이받혔어요', boss: '부장님 서류에 맞았어요. 빨간 선로를 피하세요', barrier: '바리케이드에 부딪혔어요', office: '좀비 떼를 너무 많이 들이받았어요', box: '좀비 떼를 너무 많이 들이받았어요', riot: '방패 좀비를 들이받았어요' };
      this.on = {
        shot(e) { const y = this.y(e.from.a); s.line(e.from.x, y, e.x, this.y(e.a), '#fff2a8', 2 + e.lv); s.snd.shot(); },
        shell(e) { s.line(e.from.x, this.y(e.from.a), e.x, this.y(e.a), '#ffb27a', 4 + e.lv); },
        flame(e) { const x = this.g.train.x; for (let i = 0; i < 3 + e.lv; i++) s.parts.push({ x: x + (Math.random() - 0.5) * 24, y: this.y(6), vx: (Math.random() - 0.5) * 70, vy: -e.range * (1.6 + Math.random()), r: 6 + e.lv * 1.5, col: i % 2 ? '#ff7a2e' : '#ffd23d', t: 0, max: 0.4 }); s.snd.flame(); },
        boom(e) { s.ring(e.x, this.y(e.a), e.r, '#ffb03d'); s.burst(e.x, this.y(e.a), '#ff8a3d', 8, 190); s.shake = Math.max(s.shake, 5); s.snd.boom(); },
        kill(e) { const y = this.y(e.a), col = SKIN[e.z.kind] || HOT[e.z.kind]; s.burst(e.x, y, col, 5, 150); if (e.how === 'ram') { s.corpse(e.x, y, col, e.z.size * 0.3, (Math.random() - 0.5) * 520, -420); s.shake = Math.max(s.shake, 7); s.snd.ram(); } else s.snd.kill(); },
        hurt(e) { s.red = Math.min(1, s.red + 0.25 + e.n / 40); s.say('-' + Math.max(1, Math.round(e.n)), this.g.train.x + 40, this.y(-10), '#ff6b5e', 20); s.snd.hurt(); },
        crash(e) { s.stop = 0.08; s.shake = 16; if (e.lost) s.say('꼬리 칸을 잃었다!', W / 2, this.y(120), '#ff6b5e', 24, 1.1); },
        attach(e) { e.car.pop = 0.2; s.snd.take(); },
        merge(e) { const p = this.g.train.posOf(e.i), y = this.y(p.a); s.ring(p.x, y, 60 + e.car.lv * 12, '#ffffff'); s.burst(p.x, y, COL(e.car.id), 14 + e.car.lv * 4, 260); s.say((e.chain > 1 ? e.chain + '연쇄 ' : '') + '합체! Lv' + e.car.lv, p.x, y - 34, '#fff', 22 + e.car.lv * 3, 1); s.stop = 0.05; s.shake = Math.max(s.shake, 4 + e.car.lv * 2); s.snd.merge(e.car.lv + e.chain); },
        eject(e) { this.fly = { car: e.car, x: this.g.train.x, y: this.y(0), t: 0 }; s.say('사직서 발사!', W / 2, this.y(150), '#ffd23d', 24, 1); },
        boss() { s.say('퇴근 1분 전, 긴급회의!', W / 2, 190, '#ff6b5e', 27, 1.8); s.snd.warn(); },
        warn() { s.snd.warn(); }, slam(e) { for (const l of e.lanes) { s.ring(RULES.laneX[l], this.y(-10), 62, '#ff4a4a'); s.burst(RULES.laneX[l], this.y(-10), '#fff', 12, 260); } s.shake = 12; s.snd.boom(); },
        charge() { s.stop = 0.1; s.shake = 22; s.say('시간 초과! 들이받기!', W / 2, 220, '#ff6b5e', 26, 1.2); },
        bossdead(e) { s.stop = 0.25; s.shake = 24; for (let i = 0; i < 4; i++) s.burst(e.x, this.y(e.a), ['#c77bff', '#fff', '#ffd23d', '#ff5a4a'][i], 22, 380); s.ring(e.x, this.y(e.a), 170, '#fff'); s.snd.boom(); s.kills = 0; },
        win() { s.snd.win(); }, lose() { s.snd.lose(); s.shake = 20; },
      };
      const go = e => { if (!this.g) return; const p = s.pt(e); this.g.steer(p.x < W / 3 ? 0 : p.x < W * 2 / 3 ? 1 : 2); };
      s.cv.addEventListener('pointerdown', e => { s.snd.unlock(); go(e); }); s.cv.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') go(e); });
      addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && this.g) this.g.steer(this.g.train.lane + d); });
    }
    reset(g) { this.g = g; this.fly = null; }
    y(a) { return this.s.H - RULES.carLen * RULES.maxCars - 62 - a; }
    draw(g, dt) {
      const s = this.s, c = s.c, tr = g.train, H = s.H, lit = g.boss && g.boss.warn; s.begin('#59606e');
      c.fillStyle = '#4d5462'; const off = tr.dist % 80; for (let y = -80 + off; y < H + 80; y += 80) c.fillRect(-20, y, W + 40, 40);
      RULES.laneX.forEach((x, l) => { const hot = lit && lit.lanes.includes(l); if (hot) { c.fillStyle = `rgba(255,50,50,${0.25 + 0.35 * Math.abs(Math.sin(lit.t * 16))})`; c.fillRect(x - 54, 0, 108, H); } else if (l === tr.lane) { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x - 54, 0, 108, H); } c.fillStyle = '#383d49'; for (let y = -30 + tr.dist % 30; y < H + 30; y += 30) c.fillRect(x - 25, y, 50, 7); c.fillStyle = '#8d95a5'; c.fillRect(x - 19, 0, 4, H); c.fillRect(x + 15, 0, 4, H); });
      this.pickups(g); this.foes(g); this.train(g, dt);
      if (g.boss && !g.boss.dead) { s.boss(g.boss, g.boss.x, this.y(g.boss.a), g.t, g.boss.left < 4); if (g.boss.a <= RULES.boss.hold) s.text(`${Math.max(0, Math.ceil(g.boss.left))}초 안에!`, W / 2, 172, 20, g.boss.left < 4 ? '#ff6b5e' : '#fff'); }
      s.drawFx(); this.preview(g); s.hud(g, `${g.level}단계`);
    }
    pickups(g) {
      const s = this.s, tail = g.train.tail; for (const p of g.pickups) { const x = RULES.laneX[p.lane], y = this.y(p.a); if (y < -50) continue; const m = tail && tail.id === p.id && tail.lv === p.lv; if (m) { const k = 0.5 + 0.5 * Math.sin(g.t * 9); s.box(x - 31 - k * 3, y - 31 - k * 3, 62 + k * 6, 62 + k * 6, 15, `rgba(255,255,255,${0.2 + 0.2 * k})`, '#fff', 3); } s.weapon(p.id, p.lv, COL(p.id), x, y, 46, 46); if (m) s.text('합체!', x, y + 40, 14, '#fff'); }
    }
    foes(g) {
      const s = this.s, l = g.foes.slice().sort((a, b) => b.a - a.a); for (const z of l) { const y = this.y(z.a); if (y < -40 || y > s.H + 40) continue; if (z.isWall) { s.box(z.x - 44, y - 13, 88, 26, 5, z.flash > 0 ? '#fff' : '#e9a13b', '#14161f', 3); const c = s.c; c.fillStyle = '#14161f'; for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(z.x + i * 28 - 8, y + 11); c.lineTo(z.x + i * 28 + 2, y - 11); c.lineTo(z.x + i * 28 + 12, y - 11); c.lineTo(z.x + i * 28 + 2, y + 11); c.fill(); } } else s.zombie(z, z.x, y, z.size * 0.24, g.t); }
    }
    train(g, dt) {
      const s = this.s, c = s.c, tr = g.train; for (let i = tr.cars.length - 1; i >= 0; i--) { const p = tr.posOf(i), q = tr.xAt(RULES.carLen * (i + 1) - 6), car = tr.cars[i], w = 40 + Math.min(4, car.lv) * 2; s.weapon(car.id, car.lv, COL(car.id), p.x, this.y(p.a), w, 44, { pop: car.pop, rot: (q - p.x) * 0.012 }); }
      c.save(); c.translate(tr.x, this.y(-11)); c.rotate((RULES.laneX[tr.lane] - tr.x) * 0.004); c.fillStyle = '#e8ebf2'; c.strokeStyle = '#14161f'; c.lineWidth = 3; c.beginPath(); c.moveTo(-22, 22); c.lineTo(-22, -12); c.lineTo(0, -32); c.lineTo(22, -12); c.lineTo(22, 22); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ff5a4a'; c.fillRect(-22, 6, 44, 7); c.fillStyle = '#14161f'; c.beginPath(); c.arc(0, -8, 7, 0, 7); c.fill(); c.restore();
      if (this.fly) { const f = this.fly; f.t += dt; f.y -= 620 * dt; s.weapon(f.car.id, f.car.lv, COL(f.car.id), f.x, f.y, 42, 44, { rot: f.t * 12 }); if (f.t > 0.7) this.fly = null; }
    }
    preview(g) {                                   // 화면 밖 다음 줄 미리보기: 무엇이 오고 얼마나 위험한지
      if (g.boss) return; const s = this.s, rows = {}; for (const p of g.pickups) if (this.y(p.a) < 60) (rows[p.row] = rows[p.row] || []).push(p); const r = Object.values(rows)[0]; if (!r) return;
      s.box(8, 90, W - 16, 60, 12, 'rgba(20,22,31,.82)'); s.text('다음', 14, 120, 12, '#ffffffaa', 'left');
      for (const p of r) { const x = RULES.laneX[p.lane]; s.weapon(p.id, p.lv, COL(p.id), x, 112, 28, 28, { alpha: 0.95 }); }
      for (let l = 0; l < 3; l++) { const n = g.foes.filter(z => z.lane === l && Math.abs(z.a - r[0].a) < 130), bar = n.some(z => z.isWall); if (n.length) s.text(bar ? '벽' : '좀비 ' + n.length, RULES.laneX[l], 138, 13, bar || n.length > 6 ? '#ff8a7a' : '#ffe08a'); }
    }
  }
  const stage = new KIT.Stage(document.getElementById('cv')); window.__run = new KIT.Runner(new TrainView(stage), stage);
})();
