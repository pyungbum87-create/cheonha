# 3장 코드를 바탕으로 5장 「삼교천의 물」을 만든다: 둑 터뜨리기(수공) + 기병 1만 2천 매복
import shutil, os
src = '/home/claude/ch3'; dst = '/home/claude/ch5'
if not os.path.exists(dst): shutil.copytree(src, dst)
shutil.copy(src + '/src.html', dst + '/src.html')
p = dst + '/src.html'; s = open(p).read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

rep('<title>무로대·석령 포로 구출</title>', '<title>삼교천의 물</title>')
rep('const WW = 2000, WH = 3600, SCALE = 10;', 'const WW = 2000, WH = 3600, SCALE = 50;')
rep("let STREAM_Y = -9999; // 개울(‘개울 건너는 곳’ 매복일 때만 생김)", "let STREAM_Y = 1500; // 삼교천(둑을 터뜨리면 물이 넘침)\nconst DAM_X = 1930; // 위쪽 둑(동쪽)")
rep('결사<br>함성<small id="skTxt">', '돌격<br>함성<small id="skTxt">')
rep('<div id="pad">', '<button id="bDam" class="dam">둑 터뜨리기</button><div id="pad">')
rep('#skip{', '#bDam{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom));z-index:12;display:none;height:52px;padding:0 26px;border-radius:26px;border:2px solid #9fd3ea;background:#14506acc;color:#eaf7ff;font-weight:800;font-size:17px;letter-spacing:.02em;box-shadow:0 0 18px #6fc3e888}#bDam.wait{background:#0d2a38cc;border-color:#5a8aa0;color:#9fc0cf}\n#skip{')

# ---------- 배치 ----------
cut('  #placeColumn(d1) {', '  #civs(gid', r"""  // 거란 행렬(북쪽으로 올라가며 삼교천을 건넘): 선두 → 본대 1 → 본대 2 → 후미 기병 → 장수 (병사 1명 = 50명)
  #placeColumn() {
    const head = 2350, cols = 6, rx = y => roadX(y);
    const at = (gid, t, n, off, c = cols, gap = 30) => this.block(t, gid, n, rx(head + off), head + off, c, gap);
    const mk = (opt, off) => this.group(1, Object.assign({ march: true, off, name: '' }, opt));
    this.kH = mk({ name: '거란 선두' }, 60); at(this.kH, T_KINF, 80, 60); at(this.kH, T_KCAV, 30, -60, cols, 40);
    this.kM = mk({ name: '거란 본대 1' }, 430); at(this.kM, T_KINF, 96, 430); at(this.kM, T_KARC, 36, 560, cols + 2, 26);
    this.kB = mk({ name: '거란 본대 2' }, 820); at(this.kB, T_KINF, 96, 820); at(this.kB, T_KARC, 36, 950, cols + 2, 26);
    this.kR = mk({ name: '거란 후미 기병', cav: true }, 1180); at(this.kR, T_KCAV, 70, 1180, cols, 40);
    this.kG = mk({ name: '거란 장수' }, 1330); this.cmd = this.army.add(T_KGEN, rx(head + 1330), head + 1330, this.kG); this.groups[this.kG].members.push(this.cmd); at(this.kG, T_KCAV, 16, 1360, 4, 40);
    this.colY = head; this.civTotal = 0;
  }
""")
cut('  applyPre(d1, d2) {', '  #placeGoryeo(d1, d2) {', r"""  applyPre(d1, d2) {
    this.dec.d1 = d1; this.dec.d2 = d2; this.log = []; this.army = new Army(); this.groups = []; this.night = false;
    this.#placeColumn(); this.#placeGoryeo(d1, d2); this.phase = 'battle';
    this.dam = { power: d2 === 'big' ? 1 : .7, delay: d2 === 'big' ? 3 : .6, dur: d2 === 'big' ? 8 : 6 };
    this.ev({ bank: '기병을 냇가 양쪽 둑 뒤에 숨겼다', hill: '기병을 멀리 산 뒤에 숨겼다', north: '기병을 내 북쪽에 모아 건너오는 적을 막게 했다' }[d1], 1);
    this.ev({ big: '둑에 물을 가득 채워 두었다', quick: '둑을 조금만 채워 언제든 바로 터뜨릴 수 있게 했다' }[d2], 1);
  }
""")
cut('  #placeGoryeo(d1, d2) {', '  // 중간 결정', r"""  #placeGoryeo(d1, d2) {
    const Y = STREAM_Y, P = { bank: [[-380, -230], [380, 230]], hill: [[-650, -520], [650, 420]], north: [[-320, -470], [320, -470]] }[d1];
    const mkAmb = (name, [dx, dy], ax) => { const g = this.group(0, { name, mode: 'hidden' }); const x = roadX(Y + dy) + dx; this.block(T_GCAV, g, 120, x, Y + dy, 10, 40); this.block(T_ARC, g, 26, x + ax * 150, Y + dy, 5, 28); const G = this.groups[g]; G.hx = G.gx; G.hy = G.gy; return g; };
    this.gL = mkAmb('서쪽 매복 기병', P[0], -1); this.gR = mkAmb('동쪽 매복 기병', P[1], 1);
    const hx = roadX(Y - 300) - 430, hy = Y - 300;
    this.hero = new Hero(hx, hy); this.hero.hp = this.hero.maxHp = 260; this.hero.dir = 0; this.hero.name = '강민첨';
    this.guardGroup = this.group(0, { guard: true, name: '강민첨 친위대' }); this.block(T_GCAV, this.guardGroup, 24, hx, hy + 60, 6, 40);
    this.n0 = [0, 0]; for (const g of this.groups) if (g.team < 2) this.n0[g.team] += g.members.length; this.n0[0] += 1;
    this.saved = 0; this.lost = 0; this.freedN = 0; this.drowned = 0;
  }
  // 둑 터뜨리기: (가득 채웠으면) 잠시 뒤 물이 들이닥쳐 냇물 띠 안의 병사를 쓸어 감
  breakDam(auto = false) {
    const S = this.st; if (S.damT != null || this.phase !== 'battle') return false; const D = this.dam;
    S.damT = this.t + D.delay * (auto ? 1 : 1); if (auto) D.power *= .75;
    this.ev(auto ? '막아 둔 둑이 버티지 못하고 저절로 터졌다' : '둑을 터뜨렸다. 쇠가죽 둑이 무너지며 물이 쏟아졌다', 3);
    this.ping(DAM_X - 120, STREAM_Y, auto ? '둑이 터졌다' : '둑을 터뜨려라!', 't', true); this.sfx('gate'); return true;
  }
  flood() { const S = this.st; if (S.damT == null || this.t < S.damT) return 0; const u = this.t - S.damT, D = this.dam; if (u > D.dur) return 0; return Math.min(1, u / 1.2) * Math.min(1, (D.dur - u) / 2); }
  floodW() { return 30 + 110 * this.flood(); }
""")
cut('  // 중간 결정', '  step(dt) {', r"""  // 중간 결정: 물이 빠진 뒤
  applyMid(c) {
    this.dec.mid = c; const S = this.st;
    if (c === 'charge') { for (const g of [this.gL, this.gR]) this.groups[g].mode = 'charge'; this.ev('물이 빠지자 기병을 모두 내달리게 했다', 2); this.ping(this.hero.x, this.hero.y, '전군 돌격!', 't'); }
    if (c === 'volley') { S.volley = this.t + 12; S.hold = true; for (const g of [this.gL, this.gR]) { const G = this.groups[g]; G.mode = 'hold'; G.hx = G.cx; G.hy = G.cy; } this.volleyEnd = this.t + 12; this.ev('먼저 둑 위에서 화살을 퍼붓게 했다', 2); this.ping(this.hero.x, this.hero.y, '화살부터!', 't'); }
  }
  // 후반 결정: 거란 후군 기병이 다시 몰려올 때
  applyLate(c) { this.dec.late = c; this.lateT = this.t; if (c === 'pursue') { this.st.pursue = true; for (const g of this.groups) if (g.team === 0 && !g.guard) g.mode = 'charge'; this.ev('달아나는 적까지 끝까지 쫓게 했다', 2); } else { this.st.hold = true; this.ev('냇가에 진을 치고 몰려오는 기병을 맞았다', 2); } }

""")
# 둑이 터지지 않으면 115초에 저절로
rep("    this.#events(); this.#arrows(dt); this.#morale(dt);", "    this.#water(dt); this.#events(); this.#arrows(dt); this.#morale(dt);")
rep("  // 백성: 끌려감(0)", r"""  // 물: 띠 안에서 느려지고 하류(서쪽)로 밀리며 다침. 아군도 예외 아님
  #water(dt) {
    const A = this.army, S = this.st, f = this.flood(); if (S.damT == null && this.t > 115) this.breakDam(true);
    if (f > .6 && !S.flooded) { S.flooded = true; this.shake = 8; this.flashMsg('물이 덮친다'); this.sfx('alarm'); }
    if (!f) { if (S.flooded && !S.dry) { S.dry = true; S.dryT = this.t; this.ev('물이 빠졌다. 냇가에 거란군이 흩어져 있다', 2); } return; }
    const w = this.floodW(), P = this.dam.power; this.wt = (this.wt || 0) + dt; const tick = this.wt > .5; if (tick) this.wt = 0;
    for (let i = 0; i < A.n; i++) { if (!A.alive[i] || A.gone[i]) continue; const dy = Math.abs(A.y[i] - STREAM_Y); if (dy > w) continue; const T = TYPES[A.type[i]];
      A.px[i] -= 520 * P * dt / T.mass; A.py[i] += (Math.random() - .5) * 40 * dt; A.fl[i] = Math.max(A.fl[i], .25);
      if (tick) { const d = (T.cav ? 2.2 : 3.2) * P * f; A.hp[i] -= d; if (A.hp[i] <= 0 || Math.random() < .05 * P * f) { A.hp[i] = 0; A.alive[i] = 0; A.lost[T.team]++; if (T.team === 1) this.drowned++; } }
    }
    const h = this.hero; if (h && h.alive && Math.abs(h.y - STREAM_Y) < w && tick) this.heroHurt(6 * P * f);
    if (tick && this.drowned && this.drowned % 20 < 2 && this.drowned !== this.dLog) { this.dLog = this.drowned; this.ping(roadX(STREAM_Y) - 200, STREAM_Y, `물에 휩쓸린 거란 ${(this.drowned * SCALE).toLocaleString()}`, 't'); }
  }
  // 백성: 끌려감(0)""")
# 매복 발동: 둑이 터지거나, 들키거나, 130초
cut('    if (!S.alarm) {', "    if (S.alarm && !E.main", r"""    if (!S.alarm) {
      let near = false; const probe = (x, y) => A.grid.each(x, y, 200, j => { if (!near && A.alive[j] && TYPES[A.type[j]].team === 1) near = true; });
      if (h && h.alive) probe(h.x, h.y); for (const gid of [this.gL, this.gR]) { const g = this.groups[gid]; if (g.cx != null) probe(g.cx, g.cy); }
      const wet = this.flood() > .3;
      if (wet || near || this.t > 130) { S.alarm = true; S.alarmT = this.t; S.surpriseT = this.t + (wet ? 18 : 10); for (const gid of [this.gL, this.gR]) this.groups[gid].mode = 'charge'; for (const g of this.groups) if (g.team === 1) g.march = false;
        this.ev(wet ? '물이 덮친 순간 숨어 있던 기병이 뛰쳐나왔다' : near ? '매복 기병이 거란 행렬과 부딪혔다' : '거란 척후가 매복을 눈치챘다', 3); this.ping(h.x, h.y, wet ? '매복 기병 돌격!' : near ? '매복 공격!' : '들켰다', near || wet ? 't' : 'r', true); this.sfx('alarm'); }
    }
""")
rep("if (S.alarm && !E.main && this.t - S.alarmT > 50) { E.main = 1; const g = this.group(1, { name: '거란 본대 기병', cav: true, hunt: true }); this.block(T_KCAV, g, 80, roadX(3450), 3450, 10, 40); this.n0[1] += 80; this.ev('남쪽에서 거란 본대 기병이 달려왔다', 3); this.ping(roadX(3300), 3300, '거란 본대 기병!', 'r', true);",
    "if (S.alarm && !E.main && this.t - S.alarmT > 55) { E.main = 1; const g = this.group(1, { name: '거란 후군 기병', cav: true }); this.block(T_KCAV, g, 90, roadX(3450), 3450, 10, 40); this.n0[1] += 90; this.ev('뒤따르던 거란 후군 기병이 몰려왔다', 3); this.ping(roadX(3300), 3300, '거란 후군 기병!', 'r', true);")
# 행군 속도(삼교천은 늘 있음), 물이 찬 동안 아군은 물에 들어가지 않음
rep("speed = this.night && !S.alarm ? 0 : S.alarm ? 0 : STREAM_Y > 0 ? 22 : 30;", "speed = S.alarm ? 0 : 24;")
rep("      if (T.cav && g.mode === 'charge' && !A.flee[i]) sp *= 1.25;", "      if (T.team === 0 && this.flood() > 0) { const w = this.floodW() + 30, ny = A.y[i] + my * 60; if (Math.abs(ny - STREAM_Y) < w && Math.abs(A.y[i] - STREAM_Y) >= w - 10) my = 0; else if (Math.abs(A.y[i] - STREAM_Y) < w) my = A.y[i] < STREAM_Y ? -1 : 1; }\n      if (T.cav && g.mode === 'charge' && !A.flee[i]) sp *= 1.25;")
rep("- (S.surpriseT > this.t ? 10 : 0)", "- (S.surpriseT > this.t ? 10 : 0) - (S.flooded ? 12 : 0) - Math.min(14, this.drowned * .12)")
rep("if (team) { S.kRouted = true; this.ev('거란 호위병이 무너져 북쪽으로 달아났다', 3);", "if (team) { S.kRouted = true; this.ev('거란군이 무너져 흩어져 달아났다', 3);")
cut('  wantsMid() {', '  result() {', r"""  wantsMid() { return !this.dec.mid && this.st.dry && this.t - this.st.dryT > 3; }
  wantsLate() { return this.dec.mid && !this.dec.late && this.st.mainT && this.t - this.st.mainT > 3; }
  civLeft() { return [0, 0]; }
  done() {
    if (this.t > 300) return true; if (this.st.gRouted && this.t > 20) return this.t - (this.gRT ??= this.t) > 12;
    if (!this.st.alarm) return false; const a = this.alive || [1, 1];
    if (a[1] < 8 || this.st.kRouted) return this.t - (this.endT ??= this.t) > 10;
    return false;
  }
""")
cut('  result() {', '/* ---------- 화면', r"""  result() {
    const A = this.army, S = this.st, kk = (A.lost[1] + (this.caught ? 0 : 0)) * SCALE, gLoss = A.lost[0] / this.n0[0];
    let g = 'D'; if (!S.gRouted) g = kk >= 12000 && gLoss <= .3 ? 'S' : kk >= 9000 ? 'A' : kk >= 6000 ? 'B' : kk >= 3000 ? 'C' : 'D';
    return { g, kKill: kk, drown: this.drowned * SCALE, gLoss: A.lost[0] * SCALE, g0: this.n0[0] * SCALE, t: this.t };
  }
}

""")
# ---------- 그리기: 불어난 물, 둑 ----------
rep("    for (const [x, y, n, f] of A.corpses) if (vis(x, y)) at.draw(r, n, x, y, 1, f, 0, 0, .9);",
    r"""    { const f = stage.flood(); if (f > 0) { const w = stage.floodW(), sh = (stage.t * 260) % 200; for (let dy = -w; dy <= w; dy += 34) for (let x = -200 + (WW - sh) % 200 - 200; x < WW + 200; x += 200) { const yy = STREAM_Y + dy + Math.sin((x + stage.t * 90) / 240) * 10; if (vis(x, yy)) at.draw(r, 'stream', x, yy, 1.15, 1, Math.PI / 2, .25 + .2 * Math.sin(x * .03 + dy), .85 * f); }
        for (let k = 0; k < 40; k++) { const x = ((k * 397 + stage.t * 420) % (WW + 300)) - 150, yy = STREAM_Y + ((k * 71) % (w * 2)) - w; if (vis(x, yy)) at.draw(r, 'dust', WW - x, yy - 6, 1.1 + (k % 3) * .4, 1, 0, .9, .45 * f); } } }
    for (const [x, y, n, f] of A.corpses) if (vis(x, y)) at.draw(r, n, x, y, 1, f, 0, 0, .9);""")
rep("    [[900, 'e_kcart'], [2300, 'e_cage'], [3100, 'e_kcart']].forEach(([y, n], k) => P.push({ n, x: roadX(y) + (k % 2 ? -260 : 260), y, s: .55, flip: k % 2 ? -1 : 1 }));",
    "    // 위쪽 둑(쇠가죽·통나무로 막은 곳)\n    for (let k = 0; k < 6; k++) P.push({ n: k % 2 ? 'e_log' : 'e_rock2', x: DAM_X - 40 + (k % 2) * 30, y: STREAM_Y - 70 + k * 28, s: .75, flip: 1 });")
rep("for (let y = 80; y < WH; y += 150) for (const side of [-1, 1]) {\n      const rx = roadX(y); if (side < 0 && Math.abs(y - EXIT[1]) < 180) continue;",
    "for (let y = 80; y < WH; y += 150) for (const side of [-1, 1]) {\n      const rx = roadX(y); if (Math.abs(y - STREAM_Y) < 120) continue;")
rep("    for (let x = EXIT[0]; x < roadX(EXIT[1]) - 120; x += 300) D.push(['e_road', x + 150, EXIT[1] + 160, .55, Math.PI / 2]);\n", "")

# ---------- 진행 ----------
rep("StoryScreen.show('murodae', SND, () => this.intro())", "StoryScreen.show('hh2', SND, () => this.intro())")
cut('  intro() {', '  endIntro()', r"""  intro() {
    this.cine = { t: 0, keys: [
      { t: 0, x: roadX(2700), y: 2700, w: 1500, cap: ['다시 쳐들어온 거란군', '1018년 겨울, 소배압이 10만 대군을 이끌고 압록강을 건넜다', '기록'] },
      { t: 3.2, x: DAM_X - 300, y: STREAM_Y, w: 900, cap: ['삼교천 위쪽 둑', '굵은 새끼줄에 쇠가죽을 꿰어 냇물을 막아 두었다', '기록'] },
      { t: 6.4, x: roadX(STREAM_Y) - 420, y: STREAM_Y - 260, w: 1100, cap: ['숨어 기다리는 기병 1만 2천', '거란군이 냇물을 건너는 순간을 노린다', '기록'] },
      { t: 9.2 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1; $('skip').onclick = () => this.endIntro();
  }
""")
rep("    if (s.phase !== 'battle') return [1000, 1900, 2200];\n    if (this.role === 'cmd')", "    if (s.phase !== 'battle') return [1000, 1900, 2200];\n    if (s.flood() > .2 && s.st.damT > s.t - 4) return [roadX(STREAM_Y), STREAM_Y, 1500];\n    if (this.role === 'cmd')")
cut('  brief1() {', '  startBattleUI() {', r"""  brief1() {
    const list = [
      { v: 'bank', m: 'b_bank', t: '냇가 양쪽 둑 뒤', p: ['물이 빠지자마자 닿음'], c: ['적 척후에 들키기 쉬움'] },
      { v: 'hill', m: 'b_hill', t: '멀리 산 뒤', p: ['들킬 걱정이 적음'], c: ['달려가는 데 오래 걸림'] },
      { v: 'north', m: 'b_north', t: '내 북쪽에 모아 막기', p: ['건너온 적을 정면으로 받음'], c: ['남쪽 적은 놓침'] }
    ];
    this.sheet(`<h2>삼교천 · 1018년 12월</h2><div class="sub">소배압의 10만 대군이 흥화진을 비켜 남쪽으로 내려가려 한다. 길은 삼교천을 건너야 한다.</div>
      <div class="rep">강감찬은 굵은 새끼줄에 쇠가죽을 꿰어 냇물을 막고, 정예 기병 1만 2천을 산골짜기에 숨겼다가 적이 건널 때 둑을 터뜨렸다 <i class="hi">기록</i></div>
      <div class="rep">냇물·둑의 위치와 병력 배치는 게임 연출이다 <i class="lo">연출</i></div>
      <div class="rep"><b>강민첨</b>으로 싸운다. 거란 행렬이 냇물을 건널 때 <b>둑 터뜨리기</b>를 누르면 물이 덮친다. 너무 이르면 몇 명 못 쓸고, 아군이 물가에 있으면 아군도 휩쓸린다.</div>
      <h3>결정 1 · 기병을 어디에 숨길까</h3>${this.opts(list)}<div class="tag">병사 1명 = 50명</div>`, true);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'big', m: 'b_big', t: '물을 가득 채운다', p: ['물이 세고 오래감'], c: ['누르고 3초 뒤에 터짐'] },
      { v: 'quick', m: 'b_quick', t: '조금만 채워 바로 터뜨린다', p: ['누르자마자 터짐'], c: ['물이 약하고 짧음'] }
    ];
    this.sheet(`<h2>결정 2 · 둑을 어떻게 쓸까</h2><div class="sub">물이 덮치는 동안 냇물 띠 안의 병사는 하류로 휩쓸린다. 115초가 지나면 둑이 저절로 터진다(약하게).</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.setRole('kim'); this.stage.applyPre(this.d1, v); this.view.buildScene(this.stage); this.startBattleUI(); });
  }
""")
rep("    } else this.msg('거란 행렬이 다가온다 · 화면을 끌어 양규를 움직이세요');",
    "    } else this.msg('거란 행렬이 냇물로 다가온다 · 건널 때 둑을 터뜨리세요');\n    const bd = $('bDam'); bd.style.display = 'block'; bd.className = 'dam'; bd.textContent = '둑 터뜨리기'; bd.onclick = () => { if (s.breakDam()) { bd.className = 'dam wait'; bd.textContent = s.dam.delay > 1 ? '물이 내려온다…' : '물이 쏟아진다'; setTimeout(() => bd.style.display = 'none', 3000); } };")
cut('  mid() {', '  report() {', r"""  mid() {
    const s = this.stage, list = [
      { v: 'charge', t: '물이 빠졌다 · 기병 모두 돌격', p: ['흩어진 적을 바로 침'], c: ['적 궁병에 노출'] },
      { v: 'volley', t: '둑 위에서 12초 화살 먼저', p: ['아군 손실이 적음'], c: ['적이 다시 모일 시간'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 물이 빠졌습니다</h2><div class="sub">물에 휩쓸린 거란 ${(s.drowned * SCALE).toLocaleString()} · 남은 거란 ${(s.alive[1] * SCALE).toLocaleString()} · 고려 ${(s.alive[0] * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
  late() {
    const s = this.stage, list = [
      { v: 'hold', t: '냇가에 진을 치고 맞는다', p: ['아군 보존'], c: ['달아나는 적은 놓침'] },
      { v: 'pursue', t: '끝까지 쫓아 벤다', p: ['더 많은 전과'], c: ['후군 기병과 정면 충돌'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 거란 후군 기병이 몰려옵니다</h2><div class="sub">고려 ${(s.alive[0] * SCALE).toLocaleString()} · 거란 ${(s.alive[1] * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyLate(v); this.paused = false; });
  }
""")
cut('  report() {', '  tick(dt) {', r"""  report() {
    const s = this.stage, r = s.result();
    SND.bgm(/[SAB]/.test(r.g) ? 'win' : 'story'); if (!/[SAB]/.test(r.g)) SND.fx('lose');
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    ['hud', 'tools', 'log', 'pad', 'cmd', 'heroHp', 'bDam'].forEach(id => $(id).style.display = 'none'); this.view.full = true;
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">삼교천을 건너던 거란군 ${r.kKill.toLocaleString()}명을 무찔렀다.</div>
      <div class="big3"><div><b>${r.kKill.toLocaleString()}</b><small>무찌른 거란</small></div><div><b>${r.drown.toLocaleString()}</b><small>물에 휩쓸림</small></div><div><b>${r.gLoss.toLocaleString()}</b><small>고려 손실</small></div></div>
      <div class="rep">${s.hero ? (s.hero.alive ? `강민첨이 직접 ${(s.hero.kills * SCALE).toLocaleString()}명을 쓰러뜨렸다.` : '강민첨이 앞장서다 크게 다쳤다.') : ''}</div>
      <details><summary>판정 기준</summary><p>무찌른 거란군: S 12,000 이상(고려 손실 30% 이하) · A 9,000 · B 6,000 · C 3,000 · D 그 아래 또는 고려군 붕괴. 둑을 터뜨리는 때가 가장 중요하다.</p></details>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>실제 기록 보기</summary><p>1018년 12월 강감찬은 흥화진에 이르러 기병 1만 2천을 산골짜기에 숨기고, 굵은 새끼줄에 쇠가죽을 꿰어 성 동쪽 큰 냇물을 막았다가 적이 오자 물을 터뜨리고 복병으로 크게 이겼다(『고려사』 강감찬 열전). '삼교천'이라는 이름과 냇물·둑의 모양, 부원수 강민첨의 위치는 게임 연출이다.</p></details>
      ${StoryScreen.nextHtml("hh2")}<button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
""")
# 결정 카드 그림
rep("    head: svg(am(14)), mid: svg(am(30)), rear: svg(am(46))",
    "    head: svg(am(14)), mid: svg(am(30)), rear: svg(am(46)),\n    b_bank: svg('<path d=\"M4 30 Q29 26 54 31\" stroke=\"#6fa7c4\" stroke-width=\"4\" fill=\"none\"/>' + am(22)), b_hill: svg('<path d=\"M4 30 Q29 26 54 31\" stroke=\"#6fa7c4\" stroke-width=\"4\" fill=\"none\"/><circle cx=\"8\" cy=\"12\" r=\"4\" fill=\"#5fb3a6\"/><circle cx=\"50\" cy=\"48\" r=\"4\" fill=\"#5fb3a6\"/>'), b_north: svg('<path d=\"M4 30 Q29 26 54 31\" stroke=\"#6fa7c4\" stroke-width=\"4\" fill=\"none\"/><circle cx=\"20\" cy=\"12\" r=\"4\" fill=\"#5fb3a6\"/><circle cx=\"38\" cy=\"12\" r=\"4\" fill=\"#5fb3a6\"/>'),\n    b_big: svg('<rect x=\"40\" y=\"18\" width=\"10\" height=\"24\" fill=\"#8a6a48\"/><path d=\"M4 30 L40 30\" stroke=\"#6fa7c4\" stroke-width=\"10\"/>'), b_quick: svg('<rect x=\"40\" y=\"24\" width=\"10\" height=\"12\" fill=\"#8a6a48\"/><path d=\"M4 30 L40 30\" stroke=\"#6fa7c4\" stroke-width=\"4\"/>')")
rep("$('hpName').textContent = H.name || '양규';", "$('hpName').textContent = H.name || '강민첨';")
rep("<span class=\"chip\">달아나는 거란 ${((s.fleeN[1] - s.fled[1]) * SCALE).toLocaleString()}</span>", "<span class=\"chip\">물에 휩쓸린 거란 ${(s.drowned * SCALE).toLocaleString()}</span>")
rep("ping(h.x, h.y, '결사 함성!', 't', false); this.ev('양규가 크게 외치자 군사들이 죽기를 각오하고 덤볐다', 2);", "ping(h.x, h.y, '돌격 함성!', 't', false); this.ev('강민첨이 크게 외치자 기병들이 함께 내달렸다', 2);")
rep("this.ev('양규가 거란 행렬 한가운데로 뛰어들었다', 3)", "this.ev('강민첨이 거란 행렬 한가운데로 뛰어들었다', 3)")
open(p, 'w').write(s); print('ok', len(s))
