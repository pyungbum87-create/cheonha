# 3장 코드를 바탕으로 4장 「애전의 마지막 싸움」: 양규·김숙흥이 거란 본대를 막으며 백성을 서쪽 샛길로 빼냄, 화살은 한정
import shutil, os
src = '/home/claude/ch3'; dst = '/home/claude/ch4'
if not os.path.exists(dst): shutil.copytree(src, dst)
shutil.copy(src + '/src.html', dst + '/src.html')
p = dst + '/src.html'; s = open(p).read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

rep('<title>무로대·석령 포로 구출</title>', '<title>애전의 마지막 싸움</title>')
s = s.replace('content="1011년 양규가 무로대·석령에서 끌려가던 고려 백성을 되찾은 이야기를 바탕으로 한 산길 매', 'content="1011년 양규와 김숙흥이 애전에서 거란 본대를 막으며 백성을 빼낸 마지막 싸움을 바탕으로 한 산길 버티기', 1)
rep("let STREAM_Y = -9999; // 개울(‘개울 건너는 곳’ 매복일 때만 생김)", "let STREAM_Y = -9999;")
# 김숙흥(고려 장수, 말 탄 장수)
rep("  { key: 'civm',", "  { key: 'ggen', team: 0, hp: 110, speed: 120, reach: 48, dmg: 3.2, cd: .85, mass: 5, r: 23, face: 1, cav: true, fr: { idle: ['gc_w1'], walk: ['gc_w1', 'gc_w2', 'gc_w3', 'gc_w4'], front: ['gc_f1', 'gc_f2', 'gc_f3', 'gc_f4'], back: ['gc_b2', 'gc_b3', 'gc_b4', 'gc_b3'], atk: ['gc_a1', 'gc_a2'], hit: ['gc_hit'] }, corpse: 'gc_dead' },\n  { key: 'civm',")
rep("T_CIVM = 7, T_CIVF = 8;", "T_GGEN = 7, T_CIVM = 8, T_CIVF = 9;")

cut('  #placeColumn(d1) {', '  #civs(gid', r"""  // 거란 선봉(북쪽에서 내려옴). 본대는 사건으로 몇 차례 몰려옴
  #placeColumn(d1) {
    const y0 = 380, mk = (name, off) => this.group(1, { name, march: true, off });
    this.kH = mk('거란 선봉', 0); this.block(T_KINF, this.kH, 90, roadX(y0), y0, 6, 30); this.block(T_KCAV, this.kH, 36, roadX(y0 - 130), y0 - 130, 6, 40); this.block(T_KARC, this.kH, 30, roadX(y0 - 230), y0 - 230, 6, 26);
    this.kG = this.group(1, { name: '거란 장수', march: true, off: -300 }); this.cmd = this.army.add(T_KGEN, roadX(y0 - 300), y0 - 300, this.kG); this.groups[this.kG].members.push(this.cmd);
    this.colY = y0;
  }
""")
cut('  #civs(gid', '  // 결정 1', r"""  #civs(gid, n, cy, cols) { const g = this.groups[gid]; for (let k = 0; k < n; k++) { const row = k / cols | 0, ox = (k % cols - (cols - 1) / 2) * 24 + (Math.random() - .5) * 10, oy = (row - n / cols / 2) * 22; const i = this.army.add(k % 3 ? T_CIVM : T_CIVF, roadX(cy + oy) + ox, cy + oy, gid, ox, oy); if (i >= 0) { g.members.push(i); this.army.wp[i] = 1; } } g.gx = roadX(cy); g.gy = cy; }
""")
cut('  applyPre(d1, d2) {', '  #placeGoryeo(d1, d2) {', r"""  applyPre(d1, d2) {
    this.dec.d1 = d1; this.dec.d2 = d2; this.log = []; this.army = new Army(); this.groups = []; this.night = false; this.hidden.wind = false;
    this.#placeColumn(d1); this.#placeGoryeo(d1, d2); this.phase = 'battle';
    this.ev({ pass: '좁은 고갯길에 진을 쳤다', hill: '길옆 언덕 위에 궁수를 올렸다', open: '내려오는 거란 선봉을 먼저 치기로 했다' }[d1], 1);
    this.ev({ together: '양규와 김숙흥이 함께 앞을 막기로 했다', split: '김숙흥은 백성 곁을 지키게 했다' }[d2], 1);
  }
""")
cut('  #placeGoryeo(d1, d2) {', '  // 중간 결정', r"""  #placeGoryeo(d1, d2) {
    const ty = { pass: 950, hill: 1050, open: 820 }[d1], ax = roadX(ty);
    this.gL = this.group(0, { name: '양규 부대', mode: d1 === 'open' ? 'charge' : 'hold' }); this.block(T_INF, this.gL, 90, ax - 90, ty, 9, 30); this.block(T_ARC, this.gL, 40, d1 === 'hill' ? ax - 330 : ax - 90, d1 === 'hill' ? ty + 40 : ty + 120, 8, 28);
    const ky = d2 === 'split' ? 1700 : ty + 30, kx = d2 === 'split' ? roadX(ky) + 140 : ax + 170;
    this.gR = this.group(0, { name: '김숙흥 부대', mode: 'hold', kim: true }); this.block(T_INF, this.gR, 70, kx, ky, 7, 30); this.block(T_ARC, this.gR, 30, kx + 40, ky + 110, 6, 28);
    this.kimU = this.army.add(T_GGEN, kx, ky - 70, this.gR); this.groups[this.gR].members.push(this.kimU);
    for (const g of [this.gL, this.gR]) { const G = this.groups[g]; G.hx = G.gx; G.hy = G.gy; }
    this.hero = new Hero(ax - 40, ty - 90); this.hero.hp = this.hero.maxHp = 260; this.hero.dir = 6; this.hero.name = '양규';
    this.guardGroup = this.group(0, { guard: true, name: '양규 친위대' }); this.block(T_INF, this.guardGroup, 24, ax - 40, ty - 30, 6, 30);
    // 되찾은 백성(이미 풀려남): 서쪽 샛길로 걸어감
    this.cA = this.group(2, { convoy: true, name: '되찾은 백성' }); this.#civs(this.cA, 160, 1450, 8); this.#civs(this.cA, 140, 1800, 8);
    this.civTotal = 300; this.quiver = d1 === 'hill' ? 1800 : 1400; this.quiver0 = this.quiver;
    this.n0 = [0, 0]; for (const g of this.groups) if (g.team < 2) this.n0[g.team] += g.members.length; this.n0[0] += 1;
    this.saved = 0; this.lost = 0; this.freedN = 300;
  }
""")
cut('  // 중간 결정', '  step(dt) {', r"""  // 중간 결정: 거란 본대가 몰려올 때
  applyMid(c) {
    this.dec.mid = c; const S = this.st;
    if (c === 'kimcivs') { S.escort = true; const g = this.groups[this.gR]; g.mode = 'move'; g.tx = roadX(2300) - 260; g.ty = 2450; this.ev('김숙흥에게 백성을 이끌고 샛길로 가게 했다', 2); this.ping(g.cx, g.cy, '백성을 지켜라', 't', true); }
    else { S.hold = true; for (const g of [this.gL, this.gR]) { const G = this.groups[g]; G.mode = 'hold'; G.hx = G.cx; G.hy = G.cy; } this.ev('두 장수가 함께 길목을 막아섰다', 2); this.ping(this.hero.x, this.hero.y, '길목을 막아라', 't'); }
  }
  // 후반 결정: 화살이 떨어졌을 때
  applyLate(c) { this.dec.late = c; this.lateT = this.t; if (c === 'charge') { this.st.lastCharge = this.t; for (const g of this.groups) if (g.team === 0 && !g.guard) g.mode = 'charge'; this.ev('화살이 다하자 칼을 뽑아 적진으로 돌격했다', 3); this.ping(this.hero.x, this.hero.y, '마지막 돌격!', 't', true); } else { this.st.hold = true; this.ev('창을 세우고 끝까지 길목을 지켰다', 2); } }

""")
# 화살 한정: 고려 궁수는 화살통이 비면 칼로 싸움
rep("A.think[i] = .24 + Math.random() * .12; let best = -1, bd = T.ranged ? 0 : T.cav ? 170 : 130;", "A.think[i] = .24 + Math.random() * .12; const shoots = T.ranged && (T.team === 1 || this.quiver > 0); let best = -1, bd = shoots ? 0 : T.cav ? 170 : 130;")
rep("    if (T.ranged && A.cd[i] <= 0) {", "    if (T.ranged && (T.team === 1 || this.quiver > 0) && A.cd[i] <= 0) {")
rep("    for (let v = 0; v < (vol ? 2 : 1); v++) this.arrows.push(", "    if (T.team === 0) { if (this.quiver <= 0) return; this.quiver -= vol ? 2 : 1; if (this.quiver <= 0 && !this.st.noArrow) { this.st.noArrow = true; this.st.noArrowT = this.t; this.ev('화살이 모두 떨어졌다', 3); this.flashMsg('화살이 떨어졌다'); } }\n    for (let v = 0; v < (vol ? 2 : 1); v++) this.arrows.push(")
# 백성: 늘 서쪽 샛길로. 거란이 붙으면 붙잡혀 북쪽으로 끌려감
cut('  #civ(i, g) {', '  // 무리 단위 판단', r"""  #civ(i, g) {
    const A = this.army, S = this.st;
    if ((A.think[i] -= 1 / 30) <= 0) { A.think[i] = .3 + Math.random() * .2; let ko = 0, kc = 0;
      A.grid.each(A.x[i], A.y[i], 90, j => { if (!A.alive[j] || A.flee[j]) return; const t = TYPES[A.type[j]]; if (t.civ) return; const d = Math.hypot(A.x[j] - A.x[i], A.y[j] - A.y[i]); if (t.team === 0 && d < 80) ko++; if (t.team === 1 && d < 40) kc++; });
      if (A.wp[i] && kc && !ko) { A.wp[i] = 0; this.freedN--; if (!this.capLog || this.t - this.capLog > 8) { this.capLog = this.t; this.ping(A.x[i], A.y[i], '백성이 붙잡혔다', 'r'); } }
      else if (!A.wp[i] && ko && !kc) { A.wp[i] = 1; this.freedN++; }
    }
    if (A.wp[i]) { const tx = A.y[i] < EXIT[1] - 200 ? roadX(A.y[i] + 120) - 60 : EXIT[0], ty = A.y[i] < EXIT[1] - 200 ? A.y[i] + 120 : EXIT[1], dx = tx - A.x[i], dy = ty - A.y[i], d = Math.hypot(dx, dy) || 1; if (Math.hypot(A.x[i] - EXIT[0], A.y[i] - EXIT[1]) < 40) { A.alive[i] = 0; A.gone[i] = 1; this.saved++; return [0, 0, 0, true]; } return [dx / d, dy / d, S.escort ? .75 : .55, false]; }
    const dx = roadX(120) - A.x[i], dy = 120 - A.y[i], d = Math.hypot(dx, dy) || 1; if (A.y[i] < 170) { A.alive[i] = 0; A.gone[i] = 1; this.lost++; return [0, 0, 0, true]; }
    return [dx / d, dy / d, 1.2, false];
  }
""")
rep("const pull = !S.alarm ? speed : (this.alive && this.alive[1] > 10 ? 14 : 0); g.gy = (g.gy ?? g.cy) - pull * dt; g.gx = roadX(g.gy);", "const pull = 0;")
rep("speed = this.night && !S.alarm ? 0 : S.alarm ? 0 : STREAM_Y > 0 ? 22 : 30;", "speed = S.alarm ? 0 : -34; // 선봉이 남쪽으로 내려옴")
# 행군 중인 거란은 아래(남)로 내려옴: 행렬 위치 = colY + off (off는 음수 = 뒤)
# 매복·본대 사건
cut('    if (!S.alarm) {', '  // 백성: 끌려감(0)', r"""    if (!S.alarm) {
      let near = false; const probe = (x, y) => A.grid.each(x, y, 260, j => { if (!near && A.alive[j] && TYPES[A.type[j]].team === 1) near = true; });
      if (h && h.alive) probe(h.x, h.y); for (const gid of [this.gL, this.gR]) { const g = this.groups[gid]; if (g.cx != null) probe(g.cx, g.cy); }
      if (near || this.t > 30) { S.alarm = true; S.alarmT = this.t; S.surpriseT = this.t + 8; for (const g of this.groups) if (g.team === 1) g.march = false; if (this.dec.d1 === 'open') this.groups[this.gL].mode = 'charge';
        this.ev('거란 선봉과 맞붙었다', 3); this.ping(h.x, h.y, '선봉과 충돌!', 't', true); this.sfx('alarm'); }
    }
    const wave = (k, at, name, inf, cav, arc) => { if (S.alarm && !E[k] && this.t - S.alarmT > at) { E[k] = 1; const g = this.group(1, { name }); this.block(T_KINF, g, inf, roadX(150), 150, 8, 30); if (cav) { const c = this.group(1, { name: name + ' 기병', cav: true, hunt: true }); this.block(T_KCAV, c, cav, roadX(60) + 120, 60, 8, 40); this.n0[1] += cav; } if (arc) this.block(T_KARC, g, arc, roadX(40), 40, 8, 26); this.n0[1] += inf + arc; this.ev(`${name}가 북쪽에서 몰려왔다`, 3); this.ping(roadX(260), 260, name + '!', 'r', true); this.sfx('alarm'); if (k === 'w1') S.mainT = this.t; } };
    wave('w1', 35, '거란 본대', 80, 30, 15); wave('w2', 85, '거란 본대 2진', 100, 35, 20); wave('w3', 135, '거란 본대 3진', 120, 40, 20);
    wave('w4', 185, '거란 본대 4진', 95, 35, 15); wave('w5', 228, '거란 본대 5진', 105, 40, 15); wave('w6', 262, '거란 황제의 친위대', 115, 50, 15);
    const civs = (k, at, n, name) => { if (S.alarm && !E[k] && this.t - S.alarmT > at) { E[k] = 1; const g = this.group(2, { convoy: true, name }); this.#civs(g, n, 1500, 8); this.civTotal += n; this.ev(`${name}이 길목 뒤로 모여들었다`, 2); this.ping(roadX(1500), 1500, name, 't', true); } };
    civs('cv2', 95, 120, '다른 마을에서 되찾은 백성'); civs('cv3', 165, 100, '산골에서 내려온 백성'); civs('cv4', 225, 90, '마지막으로 모인 백성');
    const help = (k, at, name, inf, arc) => { if (S.alarm && !E[k] && this.t - S.alarmT > at) { E[k] = 1; const g = this.group(0, { name, mode: 'charge' }); this.block(T_INF, g, inf, roadX(1900), 1900, 8, 30); if (arc) this.block(T_ARC, g, arc, roadX(2000), 2000, 6, 28); this.n0[0] += inf + arc; this.quiver += 300; this.ev(`${name}가 화살을 싣고 달려왔다`, 3); this.ping(roadX(1900), 1900, name, 't', true); this.sfx('start'); } };
    help('h1', 70, '구주 군사', 80, 24); help('h2', 150, '흥화진 군사', 90, 24); help('h3', 205, '곽주 군사', 90, 24); help('h4', 250, '통주 군사', 80, 20);
  }
""")
rep("        else if (g.hunt) {", "        else if (g.hunt && this.t > 0) {")
# 후퇴 없음: 사기 붕괴 대신 '끝까지 싸움'(고려군은 사기가 무너져도 덜 달아남)
rep("const mg = 100 - 80 * lg - 20 * fg - (S.heroDown ? 10 : 0);", "const mg = 110 - 70 * lg - 15 * fg - (S.heroDown ? 15 : 0) + (S.lastCharge && this.t - S.lastCharge < 20 ? 15 : 0);")
rep("if (S.flank && this.t - S.flank < 15) dmg *= 1.25;", "if (S.flank && this.t - S.flank < 15) dmg *= 1.25; if (S.lastCharge && this.t - S.lastCharge < 15) dmg *= 1.5; if (S.hold && Tj.cav && T.brace) dmg *= 1.2;")
cut('  wantsMid() {', '  result() {', r"""  wantsMid() { return !this.dec.mid && this.st.mainT && this.t - this.st.mainT > 4; }
  wantsLate() { return this.dec.mid && !this.dec.late && this.st.noArrow && this.t - this.st.noArrowT > 2; }
  civLeft() { const A = this.army; let held = 0, free = 0; for (let i = 0; i < A.n; i++) if (A.alive[i] && TYPES[A.type[i]].civ) { if (A.wp[i]) free++; else held++; } return [held, free]; }
  done() {
    if (this.t > 420) return true; if (this.st.gRouted && this.t > 20) return this.t - (this.gRT ??= this.t) > 12;
    const [held, free] = this.civLeft(); if (held + free === 0 && this.evs && this.evs.w6 && this.t > 280) return this.t - (this.allT ??= this.t) > 4;
    const a = this.alive || [1, 1]; if (a[0] < 6) return this.t - (this.deadT ??= this.t) > 6;
    return false;
  }
""")
cut('  result() {', '/* ---------- 화면', r"""  result() {
    const A = this.army, S = this.st, [held, free] = this.civLeft(), sf = this.saved / this.civTotal, gLoss = A.lost[0] / this.n0[0], h = this.hero;
    const g = sf >= .85 ? 'S' : sf >= .7 ? 'A' : sf >= .5 ? 'B' : sf >= .3 ? 'C' : 'D';
    return { g, saved: this.saved * SCALE, lost: (this.lost + held) * SCALE, kKill: A.lost[1] * SCALE, gLoss: A.lost[0] * SCALE, t: this.t, sf, hold: this.t, heroAlive: h && h.alive, kimAlive: A.alive[this.kimU] };
  }
}

""")
# 장면: 북쪽에서 내려오는 길. 서쪽 샛길(EXIT)은 그대로
rep("    [[900, 'e_kcart'], [2300, 'e_cage'], [3100, 'e_kcart']].forEach(([y, n], k) => P.push({ n, x: roadX(y) + (k % 2 ? -260 : 260), y, s: .55, flip: k % 2 ? -1 : 1 }));",
    "    [[1600, 'e_cart'], [2600, 'e_cart']].forEach(([y, n], k) => P.push({ n, x: roadX(y) + (k % 2 ? -240 : 240), y, s: .55, flip: k % 2 ? -1 : 1 }));")
# 진행
rep("StoryScreen.show('murodae', SND, () => this.intro())", "StoryScreen.show('aejeon', SND, () => this.intro())")
cut('  intro() {', '  endIntro()', r"""  intro() {
    this.cine = { t: 0, keys: [
      { t: 0, x: roadX(500), y: 500, w: 1400, cap: ['북쪽에서 내려오는 거란 선봉', '거란 성종의 군대가 압록강 쪽으로 물러가는 길', '기록'] },
      { t: 3.2, x: roadX(1650), y: 1650, w: 1000, cap: ['되찾은 백성들', '양규는 한 달 동안 일곱 번 싸워 백성 3만여 명을 되찾았다', '기록'] },
      { t: 6.4, x: roadX(950), y: 950, w: 1000, cap: ['양규와 김숙흥', '애전에서 거란 선봉을 막아선다', '기록'] },
      { t: 9.2 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1; $('skip').onclick = () => this.endIntro();
  }
""")
rep("    const H = s.hero; if (H && H.alive) return [H.x + H.vx * .25, H.y - 120 + H.vy * .25];", "    const H = s.hero; if (s.camEv && s.t < s.camEv.until && this.paused) return [s.camEv.x, s.camEv.y]; if (H && H.alive) return [H.x + H.vx * .25, H.y - 40 + H.vy * .25];")
cut('  brief1() {', '  startBattleUI() {', r"""  brief1() {
    const list = [
      { v: 'pass', m: 'pass', t: '좁은 고갯길을 막는다', p: ['적이 한꺼번에 못 덤빔'], c: ['물러설 곳이 없음'] },
      { v: 'hill', m: 'a_hill', t: '언덕 위에 궁수를 올린다', p: ['화살이 더 많고 멀리 감'], c: ['길목이 조금 넓음'] },
      { v: 'open', m: 'a_open', t: '내려오는 선봉을 먼저 친다', p: ['선봉을 빨리 무너뜨림'], c: ['본대가 오면 지침'] }
    ];
    this.sheet(`<h2>애전 · 1011년 1월</h2><div class="sub">물러가던 거란군의 선봉을 양규와 구주별장 김숙흥이 막아선다. 뒤에는 되찾은 백성들이 서쪽 샛길로 빠져나가고 있다.</div>
      <div class="rep">양규와 김숙흥은 애전에서 거란 선봉을 쳤으나, 거란 본대가 갑자기 몰려와 화살이 다할 때까지 싸우다 전사했다 <i class="hi">기록</i></div>
      <div class="rep">길목의 모양·병력·몰려오는 때는 게임 연출이다 <i class="lo">연출</i></div>
      <div class="rep"><b>양규</b>로 싸운다. 거란 본대가 몇 차례 몰려온다. <b>화살은 한정</b>되어 있고, 백성이 많이 빠져나갈수록 좋은 결과다.</div>
      <h3>결정 1 · 어디서 막을까</h3>${this.opts(list)}<div class="tag">병사·백성 1명 = 10명</div>`, true);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'together', m: 'a_tog', t: '두 장수가 함께 앞을 막는다', p: ['앞이 단단함'], c: ['백성 곁이 빔'] },
      { v: 'split', m: 'a_split', t: '김숙흥은 백성 곁을 지킨다', p: ['기병이 백성을 덜 잡아감'], c: ['앞이 얇음'] }
    ];
    this.sheet(`<h2>결정 2 · 김숙흥을 어디에 둘까</h2><div class="sub">거란 기병은 앞을 돌아 백성을 붙잡으러 간다(연출).</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.setRole('kim'); this.stage.applyPre(this.d1, v); this.view.buildScene(this.stage); this.startBattleUI(); });
  }
""")
rep("    } else this.msg('거란 행렬이 다가온다 · 화면을 끌어 양규를 움직이세요');", "    } else this.msg('거란 선봉이 내려온다 · 백성이 빠져나갈 때까지 버티세요');")
cut('  mid() {', '  report() {', r"""  mid() {
    const s = this.stage, [held, free] = s.civLeft(), list = [
      { v: 'hold', t: '두 장수가 함께 길목을 막는다', p: ['앞이 오래 버팀'], c: ['기병이 백성을 노림'] },
      { v: 'kimcivs', t: '김숙흥은 백성을 이끌고 샛길로', p: ['백성이 빨리 빠짐'], c: ['양규가 홀로 막음'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 거란 본대가 몰려옵니다</h2><div class="sub">빠져나간 백성 ${(s.saved * SCALE).toLocaleString()} · 남은 백성 ${(free * SCALE).toLocaleString()} · 남은 화살 ${s.quiver}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
  late() {
    const s = this.stage, [held, free] = s.civLeft(), list = [
      { v: 'charge', t: '칼을 뽑아 마지막 돌격', p: ['15초 동안 아주 세게 싸움'], c: ['그 뒤엔 크게 지침'] },
      { v: 'hold', t: '창을 세우고 끝까지 버틴다', p: ['기병에 강함'], c: ['적이 줄지 않음'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 화살이 모두 떨어졌습니다</h2><div class="sub">고려 ${(s.alive[0] * SCALE).toLocaleString()} · 거란 ${(s.alive[1] * SCALE).toLocaleString()} · 남은 백성 ${(free * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyLate(v); this.paused = false; });
  }
""")
cut('  report() {', '  tick(dt) {', r"""  report() {
    const s = this.stage, r = s.result();
    SND.bgm(/[SAB]/.test(r.g) ? 'win' : 'story'); if (!/[SAB]/.test(r.g)) SND.fx('lose');
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    ['hud', 'tools', 'log', 'pad', 'cmd', 'heroHp'].forEach(id => $(id).style.display = 'none'); this.view.full = true;
    const fate = r.heroAlive ? '양규는 끝까지 길목을 지켜냈다.' : s.st.noArrow ? '양규는 화살이 다한 뒤 길목에서 쓰러졌다.' : '양규는 길목에서 크게 다쳐 쓰러졌다.';
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">되찾은 백성 3,000명 중 ${Math.round(r.sf * 100)}%가 서쪽 샛길로 빠져나갔다. ${Math.floor(r.t / 60)}분 ${Math.floor(r.t % 60)}초를 버텼다.</div>
      <div class="big3"><div><b>${r.saved.toLocaleString()}</b><small>빠져나간 백성</small></div><div><b>${r.kKill.toLocaleString()}</b><small>무찌른 거란</small></div><div><b>${r.gLoss.toLocaleString()}</b><small>고려 손실</small></div></div>
      <div class="rep">${fate} ${r.kimAlive ? '김숙흥은 살아남았다.' : '김숙흥도 그 곁에서 쓰러졌다.'}</div>
      <details><summary>판정 기준</summary><p>빠져나간 백성 비율: S 85% 이상 · A 70% · B 50% · C 30% · D 그 아래. 거란군이 백성 곁에 붙으면 붙잡혀 북쪽으로 끌려간다.</p></details>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>실제 기록 보기</summary><p>1011년 1월 양규는 구주별장 김숙흥과 함께 애전에서 거란 선봉을 쳤으나, 거란 황제가 이끄는 본대가 갑자기 들이닥쳐 하루 종일 싸우다 화살이 다하자 두 사람 모두 전사했다(『고려사』 양규 열전). 그전 한 달 동안 일곱 번 싸워 많은 적을 베고 백성 3만여 명을 되찾았다. 길목의 모양과 병력은 게임 연출이다.</p></details>
      ${StoryScreen.nextHtml("aejeon")}<button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
""")
rep("    head: svg(am(14)), mid: svg(am(30)), rear: svg(am(46))",
    "    head: svg(am(14)), mid: svg(am(30)), rear: svg(am(46)),\n    a_hill: svg('<path d=\"M4 40 Q12 26 22 40\" fill=\"#3a4a40\"/>' + am(30)), a_open: svg('<circle cx=\"29\" cy=\"20\" r=\"4\" fill=\"#5fb3a6\"/><circle cx=\"25\" cy=\"14\" r=\"3\" fill=\"#d9604f\"/>'), a_tog: svg('<circle cx=\"24\" cy=\"26\" r=\"4\" fill=\"#5fb3a6\"/><circle cx=\"34\" cy=\"26\" r=\"4\" fill=\"#d9b25a\"/>'), a_split: svg('<circle cx=\"24\" cy=\"22\" r=\"4\" fill=\"#5fb3a6\"/><circle cx=\"36\" cy=\"44\" r=\"4\" fill=\"#d9b25a\"/>')")
# 화면 칩: 화살·백성
rep("<span class=\"chip\">달아나는 거란 ${((s.fleeN[1] - s.fled[1]) * SCALE).toLocaleString()}</span>", "<span class=\"chip ${s.quiver < 100 ? 'warn' : ''}\">화살 ${s.quiver}</span><span class=\"chip good\">빠져나간 백성 ${(s.saved * SCALE).toLocaleString()}</span>")
# 김숙흥 표시(장수 고리)
rep("    if (A.alive[stage.cmd] && vis(A.x[stage.cmd], A.y[stage.cmd])) at.draw(r, 'ring', A.x[stage.cmd], A.y[stage.cmd], .7, 1, 0, 0, .35);",
    "    if (A.alive[stage.cmd] && vis(A.x[stage.cmd], A.y[stage.cmd])) at.draw(r, 'ring', A.x[stage.cmd], A.y[stage.cmd], .7, 1, 0, 0, .35);\n    if (stage.kimU != null && A.alive[stage.kimU]) at.draw(r, 'ring', A.x[stage.kimU], A.y[stage.kimU], .65, 1, 0, -.9, .45);")
rep("at.draw(r, nm, A.rx[i], A.ry[i] + bob, i === stage.cmd ? 1.15 : 1,", "at.draw(r, nm, A.rx[i], A.ry[i] + bob, i === stage.cmd || i === stage.kimU ? 1.15 : 1,")
rep("      else { g.gx = g.hx; g.gy = g.hy; }", "      else { const f = this.#nearestFoe(g.cx, g.cy, 0); if (S.alarm && f && Math.hypot(f[0] - g.cx, f[1] - g.cy) < (g.kim && this.dec.d2 === 'split' && !S.escort ? 380 : 520)) { g.gx = f[0]; g.gy = f[1]; g.engaged = true; } else { g.gx = g.hx; g.gy = g.hy; g.engaged = false; } } // 지키는 부대도 적이 가까우면 맞붙음")
s = s.replace(' if (this.extraCols) this.#moreColumns();', '')
open(p, 'w').write(s); print('ok')
