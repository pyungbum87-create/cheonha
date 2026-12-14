import sys
g=sys.argv[1]; p=f'/home/claude/{g}/src.html'; s=open(p).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(g,a[:70],s.count(a)); s=s.replace(a,b)
# --- 장수 체력: 맞은 뒤 4초가 지나야 천천히 회복, 받는 피해 1.4배
rep("this.hp = Math.min(this.maxHp, this.hp + dt * .8);","this.sinceHit = (this.sinceHit || 0) + dt; if (this.sinceHit > 4) this.hp = Math.min(this.maxHp, this.hp + dt * .45);")
rep("this.hurtCD = .35; this.hp -= d;","this.hurtCD = .35; this.sinceHit = 0; this.hp -= d * 1.4;")
# 체력바(화면 위 고정) DOM
rep('<div id="log"></div>','<div id="heroHp"><b id="hpName">장수</b><i><span id="hpFill"></span></i><em id="hpTxt"></em></div>\n<div id="log"></div>')
s=s.replace("</style>","#heroHp{position:fixed;left:12px;top:calc(env(safe-area-inset-top) + 74px);display:none;align-items:center;gap:6px;padding:4px 8px;border-radius:10px;background:#0d171dcc;font:800 11px 'Noto Sans KR';color:#fff;pointer-events:none;z-index:6}#heroHp i{display:block;width:96px;height:8px;border-radius:4px;background:#ffffff22;overflow:hidden}#heroHp span{display:block;height:100%;background:linear-gradient(90deg,#d84a3a,#f0b04a);transition:width .2s}#heroHp em{font-style:normal;opacity:.8}#heroHp.low span{background:#e0402e}#heroHp.low{animation:hpb .6s infinite alternate}@keyframes hpb{to{background:#5a1a14cc}}\n</style>",1); assert '#heroHp{' in s
rep("  hud() {","""  heroBar() { const H = this.stage.hero, el = $('heroHp'); if (!H || H.commander || this.stage.phase !== 'battle') { el.style.display = 'none'; return; } el.style.display = 'flex'; $('hpName').textContent = H.name || '양규'; const r = Math.max(0, H.hp / H.maxHp); $('hpFill').style.width = (r * 100) + '%'; $('hpTxt').textContent = H.alive ? Math.ceil(r * 100) + '%' : '부상'; el.classList.toggle('low', H.alive && r < .3); }
  hud() { this.heroBar();""")
# 배속 1→2→3
rep("game.speed = game.speed === 1 ? 2 : 1;","game.speed = game.speed % 3 + 1; $('bSpd').textContent = game.speed === 1 ? '2배속' : game.speed === 2 ? '3배속' : '1배속';")
rep("$('bSpd').classList.toggle('on', game.speed === 2);","$('bSpd').classList.toggle('on', game.speed > 1);")
if g=='guju':
    rep("    this.#arrows(dt); this.#morale(dt);","    this.#events(); this.#arrows(dt); this.#morale(dt);")
    rep("  // 무리 단위 판단:","""  // 전투 중 사건: 거란 후군 증원, 서쪽 숲 매복, 고려 지원군(시간을 늘리고 판세를 흔듦)
  #events() {
    const E = this.evs || (this.evs = {}), A = this.army, S = this.st;
    const spawn = (t, gid, n, x, y, cols, gap) => { this.block(t, gid, n, x, y, cols, gap); this.n0[this.groups[gid].team] += n; };
    if (!E.kr && this.t > 85 && !S.kRouted) { E.kr = 1; const g = this.group(1, { name: '거란 후군 기병', cav: true, hx: 1500, hy: 420, gx: 1500, gy: 420, wave: 0 }); spawn(T_KCAV, g, 240, 1500, 60, 24, 40); this.groups[g].mode = 'hold'; this.ev('거란 후군 기병이 석천 너머에서 달려왔다', 3); this.ping(1500, 300, '거란 후군 도착', 'r', true); this.sfx('alarm'); }
    if (!E.amb && this.t > 115 && !S.kRouted) { E.amb = 1; const g = this.group(1, { name: '거란 매복대', ambush: true }); spawn(T_KINF, g, 160, 120, 1900, 8, 32); this.ev('서쪽 숲에 숨어 있던 거란군이 고려 좌군 옆구리를 쳤다', 3); this.ping(200, 1900, '적 기습! (서쪽 숲)', 'r', true); this.sfx('alarm'); }
    if (!E.gr && this.t > 150) { E.gr = 1; const g = this.group(0, { name: '고려 지원군', mode: 'charge', hx: 2850, hy: 2000 }); spawn(T_INF, g, 220, 2860, 2100, 11, 32); spawn(T_GCAV, g, 60, 2860, 1880, 10, 44); this.ev('동쪽에서 고려 지원군이 합류했다', 3); this.ping(2800, 2000, '고려 지원군 합류', 't', true); this.sfx('start'); }
  }
  // 무리 단위 판단:""")
    rep("      else if (g.arch) {","      else if (g.ambush) { const tgt = this.#nearestFoe(g.cx, g.cy, 1); if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; } }\n      else if (g.arch) {")
else:
    rep("    this.#arrows(dt);","    this.#events(); this.#arrows(dt);")
    rep("  #wantsLadder(i, g) {","""  // 전투 중 사건: 서쪽 바깥 거란 순찰대의 기습, 통주 지원군 합류(시간을 늘리고 판세를 흔듦)
  #events() {
    const E = this.evs || (this.evs = {}), A = this.army, S = this.st; if (!S.alarm || this.phase !== 'battle') return;
    const since = this.t - S.alarmT;
    if (E.raid && (this.t - (E.rt || 0) > .5)) { E.rt = this.t; let cx = 0, cy = 0, c = 0; for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.lv[i] && !A.gone[i] && TYPES[A.type[i]].team === 0 && !TYPES[A.type[i]].civ && !this.walls.inside(A.x[i], A.y[i])) { cx += A.x[i]; cy += A.y[i]; c++; } this.raidTgt = c ? [cx / c, cy / c] : [800, 1300]; }
    if (!E.raid && since > 40 && !S.withdraw) { E.raid = 1; const eg = this.groups[this.enemyGroup]; const rg = this.group(1, [[80, 1400]], { raid: true }); for (let k = 0; k < 150; k++) { const i = A.add(k % 3 ? T_SHIELD : T_AXE, 30 + Math.random() * 120, 1250 + Math.random() * 300, rg); this.groups[rg].members.push(i); eg.members.push(i); } this.nEnemy0 += 150; this.ev('성 밖을 돌던 거란 순찰대가 서쪽에서 고려군 뒤를 쳤다', 3); this.ping(120, 1380, '적 기습! (서쪽)', 'r', true); this.sfx('alarm', 120, 1380); }
    if (!E.ally && since > 95 && !S.withdraw) { E.ally = 1; const ag = this.group(0, [[800, 2350], [800, 1500]], { charge: true, name: '통주 지원군' }); this.#formation(T_ALLY, ag, 160, 800, 2560, 16, 30); this.nAlly0 += 160; this.ev('통주에서 모은 군사 1,600명이 뒤따라 도착했다', 3); this.ping(800, 2450, '통주 지원군 도착', 't', true); this.sfx('start', 800, 2450); }
  }
  #wantsLadder(i, g) {""")
    rep("      if (A.lv[i]) { gx = A.hx[i]; gy = A.y[i]; }   // 성벽 위 수비는 자리를 지킴","      if (g.raid) { const t = this.raidTgt || [800, 1300]; gx = t[0] + A.sx[i] * .3; gy = t[1] + A.sy[i] * .3; }\n      else if (A.lv[i]) { gx = A.hx[i]; gy = A.y[i]; }   // 성벽 위 수비는 자리를 지킴")
open(p,'w').write(s); print('ok',g)
