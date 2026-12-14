# 구주대첩 코드를 바탕으로 3장 「무로대·석령, 포로를 구하라」를 만든다
import re
p = '/home/claude/ch3/src.html'; s = open(p).read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    """start 문자열부터 end 문자열 직전까지를 new로 바꿈"""
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

# ---------- 기본 ----------
rep('<title>구주대첩 평야 시험</title>', '<title>무로대·석령 포로 구출</title>')
rep('const WW = 3000, WH = 3400, SCALE = 100;', 'const WW = 2000, WH = 3600, SCALE = 10;\nconst roadX = y => 1000 + 170 * Math.sin(y / 650); // 산길 가운데 줄\nconst EXIT = [70, 1650]; // 서쪽 샛길(백성이 빠져나가는 곳)')
rep("const STREAM_Y = 520; // 석천(거란 퇴로를 가로지르는 개울)", "let STREAM_Y = -9999; // 개울(‘개울 건너는 곳’ 매복일 때만 생김)")
civ = lambda k, p: "  { key: '%s', team: 2, civ: true, hp: 6, speed: 34, reach: 0, dmg: 0, cd: 9, mass: .7, r: 12, face: 1, fr: { idle: ['%s_w2'], walk: ['%s_w1', '%s_w2', '%s_w3', '%s_w4'], front: ['%s_f1', '%s_f2', '%s_f3', '%s_f4'], back: ['%s_b1', '%s_b2', '%s_b3', '%s_b4'], atk: ['%s_w2'], hit: ['%s_w2'] } }" % ((k,) + (p,) * 15)
rep("atk: ['kc_a1', 'kc_a2'], hit: ['kc_hit'] }, corpse: 'kc_dead' }\n];", "atk: ['kc_a1', 'kc_a2'], hit: ['kc_hit'] }, corpse: 'kc_dead' },\n" + civ('civm', 'cm') + ",\n" + civ('civf', 'cf') + "\n];")
rep("const T_INF = 0, T_ARC = 1, T_GCAV = 2, T_KCAV = 3, T_KINF = 4, T_KARC = 5, T_KGEN = 6;", "const T_INF = 0, T_ARC = 1, T_GCAV = 2, T_KCAV = 3, T_KINF = 4, T_KARC = 5, T_KGEN = 6, T_CIVM = 7, T_CIVF = 8;")
rep('쐐기진<small id="skTxt">', '결사<br>함성<small id="skTxt">')

# 백성(team 2)은 누구의 표적도 아님
rep("TYPES[A.type[j]].team !== T.team && !(A.flee[j]", "TYPES[A.type[j]].team !== T.team && !TYPES[A.type[j]].civ && !(A.flee[j]")
rep("if (A.alive[j] && !A.gone[j] && TYPES[A.type[j]].team !== T.team) { const d", "if (A.alive[j] && !A.gone[j] && TYPES[A.type[j]].team !== T.team && !TYPES[A.type[j]].civ) { const d")
rep("TYPES[A.type[j]].team !== a.team && Math.hypot", "TYPES[A.type[j]].team !== a.team && !TYPES[A.type[j]].civ && Math.hypot")
rep("      else if (A.flee[i]) { const dir = T.team === 1 ? -1 : 1;", "      else if (T.civ) { const c = this.#civ(i, g); mx = c[0]; my = c[1]; sp *= c[2]; if (c[3]) { A.mv[i] = 0; continue; } }\n      else if (A.flee[i]) { const dir = T.team === 1 ? -1 : 1;")
rep("if (g.guard && this.hero && this.hero.skT > 0) sp *= 1.45;", "if (T.team === 1 && this.st.surpriseT > this.t) sp *= .6;")
rep("if (h.skT > 0 && this.groups[A.grp[i]].guard) dmg *= 1.6;", "if (h.skT > 0 && Math.hypot(h.x - A.x[i], h.y - A.y[i]) < 340) dmg *= 1.4; if (S.surpriseT > this.t) dmg *= 1.25;")
rep("else dmg *= (2 - this.hidden.luck) * this.hidden.kResolve;", "else { dmg *= (2 - this.hidden.luck) * this.hidden.kResolve; if (S.surpriseT > this.t) dmg *= .55; }")
# 장수 스킬: 양규 결사 함성
i = s.index("  // 장수 스킬(김종현 쐐기진)"); j = s.index("\n", s.index("heroSkill() {", i)) + 1
s = s[:i] + """  // 장수 스킬(양규 결사 함성): 8초 동안 주변 아군이 세게 싸우고, 가까운 거란군은 밀려나며 다친 적은 달아남(한 번에 최대 12명)
  heroSkill() { const h = this.hero, A = this.army; if (!h || !h.alive) return; h.skDur = 8; h.skCool = 30; if (!h.skill()) return; let fled = 0;
    A.grid.each(h.x, h.y, 260, j => { if (!A.alive[j] || TYPES[A.type[j]].team !== 1) return; const dx = A.x[j] - h.x, dy = A.y[j] - h.y, d = Math.hypot(dx, dy) || 1; if (d > 250) return; const T = TYPES[A.type[j]]; A.px[j] += dx / d * 300 / T.mass; A.py[j] += dy / d * 300 / T.mass; A.fl[j] = .5; A.st[j] = 3; A.stT[j] = .3; if (fled < 12 && A.hp[j] < T.hp * .5 && Math.random() < .35) { this.#flee(j, 'wound'); fled++; } });
    this.ping(h.x, h.y, '결사 함성!', 't', false); this.ev('양규가 크게 외치자 군사들이 죽기를 각오하고 덤볐다', 2); this.sfx('start', h.x, h.y); this.shake = 7; }
""" + s[j:]

# ---------- 배치·결정 ----------
cut("  // 거란 10만:", "  step(dt) {", r"""  // 거란 행렬: 선두 호위 → 백성 무리 1 → 중간 호위 → 백성 무리 2 → 후미 기병·장수 (병사 1명 = 10명)
  #placeColumn(d1) {
    const head = d1 === 'camp' ? 1500 : 1650, cols = d1 === 'pass' ? 4 : 6, rx = y => roadX(y);
    const at = (gid, t, n, off, c = cols, gap = 30) => this.block(t, gid, n, rx(head + off), head + off, c, gap);
    const mk = (opt, off) => { const g = this.group(1, Object.assign({ march: true, off, name: '' }, opt)); return g; };
    this.kH = mk({ name: '거란 선두' }, 60); at(this.kH, T_KINF, 60, 60); at(this.kH, T_KCAV, 24, -40, cols, 40);
    this.cA = this.group(2, { convoy: true, march: true, off: 330, name: '끌려가는 백성 1' }); this.#civs(this.cA, 150, head + 330, cols + 2);
    this.kM = mk({ name: '거란 중간 호위', escort: this.cA }, 600); at(this.kM, T_KINF, 50, 600); at(this.kM, T_KARC, 30, 680, cols + 2, 26);
    this.cB = this.group(2, { convoy: true, march: true, off: 900, name: '끌려가는 백성 2' }); this.#civs(this.cB, 150, head + 900, cols + 2);
    this.kR = mk({ name: '거란 후미 기병', escort: this.cB, cav: true }, 1180); at(this.kR, T_KCAV, 60, 1180, cols, 40);
    this.kG = mk({ name: '거란 장수' }, 1290); this.cmd = this.army.add(T_KGEN, rx(head + 1290), head + 1290, this.kG); this.groups[this.kG].members.push(this.cmd); at(this.kG, T_KCAV, 16, 1320, 4, 40);
    this.colY = head; this.civTotal = 300;
  }
  #civs(gid, n, cy, cols) { const g = this.groups[gid]; for (let k = 0; k < n; k++) { const row = k / cols | 0, ox = (k % cols - (cols - 1) / 2) * 24 + (Math.random() - .5) * 10, oy = (row - n / cols / 2) * 22; const i = this.army.add(k % 3 ? T_CIVM : T_CIVF, roadX(cy + oy) + ox, cy + oy, gid, ox, oy); if (i >= 0) g.members.push(i); } g.gx = roadX(cy); g.gy = cy; }
  // 결정 1(매복 장소)·결정 2(먼저 칠 곳)
  applyPre(d1, d2) {
    this.dec.d1 = d1; this.dec.d2 = d2; this.army = new Army(); this.groups = []; STREAM_Y = d1 === 'ford' ? 1450 : -9999; this.night = d1 === 'camp';
    this.#placeColumn(d1); this.#placeGoryeo(d1, d2); this.phase = 'battle';
    this.ev({ pass: '좁은 고개 양쪽 비탈에 숨었다', ford: '개울을 건너는 곳 둑 뒤에 숨었다', camp: '밤에 멈춰 선 거란 야영지를 노렸다' }[d1], 1);
    this.ev({ head: '선두를 막아 행렬을 세우기로 했다', mid: '행렬 한가운데를 끊기로 했다', rear: '후미 기병부터 치기로 했다' }[d2], 1);
  }
  #placeGoryeo(d1, d2) {
    const ty = this.colY + ({ head: -40, mid: 600, rear: 1180 }[d2]), wx = roadX(ty) - 430, ex = roadX(ty) + 430;
    this.gL = this.group(0, { name: '서쪽 매복병', mode: 'hidden' }); this.block(T_INF, this.gL, 70, wx, ty, 7, 30); this.block(T_ARC, this.gL, 20, wx - 120, ty, 5, 28);
    this.gR = this.group(0, { name: '동쪽 매복병', mode: 'hidden' }); this.block(T_INF, this.gR, 70, ex, ty + 60, 7, 30); this.block(T_ARC, this.gR, 20, ex + 120, ty + 60, 5, 28);
    for (const g of [this.gL, this.gR]) { const G = this.groups[g]; G.hx = G.gx; G.hy = G.gy; }
    this.hero = new Hero(wx + 60, ty - 140); this.hero.hp = this.hero.maxHp = 200; this.hero.dir = 0; this.hero.name = '양규';
    this.guardGroup = this.group(0, { guard: true, name: '양규 친위대' }); this.block(T_INF, this.guardGroup, 30, wx + 60, ty - 90, 6, 30);
    this.n0 = [0, 0]; for (const g of this.groups) if (g.team < 2) this.n0[g.team] += g.members.length; this.n0[0] += 1;
    this.saved = 0; this.lost = 0; this.freedN = 0;
  }
  // 중간 결정: 백성 먼저 서쪽으로 / 끝까지 추격
  applyMid(c) {
    this.dec.mid = c; const S = this.st;
    if (c === 'escort') { S.escort = true; const g = this.groups[this.gL]; g.mode = 'move'; g.tx = EXIT[0] + 260; g.ty = EXIT[1]; this.ev('백성부터 서쪽 샛길로 빼내라 했다', 2); this.ping(EXIT[0] + 200, EXIT[1], '백성 먼저!', 't', true); }
    if (c === 'pursue') { S.pursue = true; for (const g of [this.gL, this.gR]) this.groups[g].mode = 'charge'; this.ev('거란 호위병을 끝까지 쫓아 베라 했다', 2); this.ping(this.hero.x, this.hero.y, '끝까지 쳐라', 't'); }
  }
  // 후반 결정: 거란 본대 기병이 닥쳤을 때
  applyLate(c) { this.dec.late = c; this.lateT = this.t; if (c === 'withdraw') { this.st.withdraw = true; for (const g of this.groups) if (g.team === 0) { g.mode = 'move'; g.tx = EXIT[0] + 120; g.ty = EXIT[1]; } this.ev('남은 백성을 데리고 서쪽 샛길로 물러났다', 2); } else { this.ev('본대 기병을 맞아 버티기로 했다', 2); } }

""")

# ---------- 사건: 매복 발동, 거란 본대 기병 ----------
cut("  // 전투 중 사건:", "  // 무리 단위 판단:", r"""  // 전투 중 사건: 매복이 터지는 순간, 거란 본대 기병 도착
  #events() {
    const E = this.evs || (this.evs = {}), A = this.army, S = this.st, h = this.hero;
    if (!S.alarm) {
      let near = false; const probe = (x, y) => A.grid.each(x, y, 230, j => { if (!near && A.alive[j] && TYPES[A.type[j]].team === 1) near = true; });
      if (h && h.alive) probe(h.x, h.y); for (const gid of [this.gL, this.gR]) { const g = this.groups[gid]; if (g.cx != null) probe(g.cx, g.cy); }
      if (near || this.t > 40) { S.alarm = true; S.alarmT = this.t; S.surpriseT = this.t + (this.night ? 20 : 12); for (const gid of [this.gL, this.gR]) this.groups[gid].mode = 'charge'; for (const g of this.groups) if (g.team === 1) g.march = false;
        this.ev(near ? '매복이 터졌다. 거란 행렬이 크게 흔들렸다' : '거란 척후가 매복을 눈치챘다', 3); this.ping(h.x, h.y, near ? '매복 공격!' : '들켰다', near ? 't' : 'r', true); this.sfx('alarm'); }
    }
    if (S.alarm && !E.main && this.t - S.alarmT > 75) { E.main = 1; const g = this.group(1, { name: '거란 본대 기병', cav: true, hunt: true }); this.block(T_KCAV, g, 90, roadX(3450), 3450, 10, 40); this.n0[1] += 90; this.ev('남쪽에서 거란 본대 기병이 달려왔다', 3); this.ping(roadX(3300), 3300, '거란 본대 기병!', 'r', true); this.sfx('alarm'); S.mainT = this.t; }
  }
  // 백성: 끌려감(0) → 풀려남(1). 고려군이 곁에 있고 거란이 없으면 풀리고, 거란이 가까우면 다시 붙잡힘
  #civ(i, g) {
    const A = this.army, S = this.st;
    if ((A.think[i] -= 1 / 30) <= 0) { A.think[i] = .3 + Math.random() * .2; let ko = 0, kc = 0;
      A.grid.each(A.x[i], A.y[i], 110, j => { if (!A.alive[j] || A.flee[j]) return; const t = TYPES[A.type[j]]; if (t.civ) return; const d = Math.hypot(A.x[j] - A.x[i], A.y[j] - A.y[i]); if (t.team === 0 && d < 80) ko++; if (t.team === 1 && d < (A.wp[i] ? 45 : 95)) kc++; });
      if (!A.wp[i] && ko && !kc) { A.wp[i] = 1; this.freedN++; if (this.freedN % 30 === 0) this.ping(A.x[i], A.y[i], `백성 ${(this.freedN * SCALE).toLocaleString()}명 풀려남`, 't'); }
      else if (A.wp[i] && kc && !ko) { A.wp[i] = 0; this.freedN--; }
    }
    if (A.wp[i]) { const dx = EXIT[0] - A.x[i], dy = EXIT[1] - A.y[i], d = Math.hypot(dx, dy); if (d < 40) { A.alive[i] = 0; A.gone[i] = 1; this.saved++; return [0, 0, 0, true]; } return [dx / d, dy / d, S.escort ? 1.6 : 1.25, false]; }
    const gx = g.gx + A.sx[i] * .8, gy = g.gy + A.sy[i] * .8, dx = gx - A.x[i], dy = gy - A.y[i], d = Math.hypot(dx, dy);
    return d > 6 ? [dx / d * Math.min(1, d / 40), dy / d * Math.min(1, d / 40), 1.1, false] : [0, 0, 1, false];
  }
""")

# ---------- 무리 판단 ----------
cut("  // 무리 단위 판단:", "  #nearestFoe(", r"""  // 무리 단위 판단: 행군 → (매복 발동 뒤) 싸움. 호위대는 맡은 백성 무리 곁을 지키다 적이 오면 맞섬
  #groups(dt) {
    const A = this.army, S = this.st, speed = this.night && !S.alarm ? 0 : S.alarm ? 0 : STREAM_Y > 0 ? 22 : 30;
    this.colY -= speed * dt;
    for (const g of this.groups) {
      let cx = 0, cy = 0, c = 0; for (const i of g.members) if (A.alive[i] && !A.gone[i] && !A.flee[i] && !(g.convoy && A.wp[i])) { cx += A.x[i]; cy += A.y[i]; c++; }
      g.alive = c; if (!c) continue; g.cx = cx / c; g.cy = cy / c;
      if (g.convoy) { // 거란이 살아 있는 동안 끌려감: 매복 뒤에도 느리게 북쪽으로
        const pull = !S.alarm ? speed : (this.alive && this.alive[1] > 10 ? 14 : 0); g.gy = (g.gy ?? g.cy) - pull * dt; g.gx = roadX(g.gy);
        if (g.gy < 130) { for (const i of g.members) if (A.alive[i] && !A.wp[i]) { A.alive[i] = 0; A.gone[i] = 1; this.lost++; } if (!g.lostLog) { g.lostLog = 1; this.ev(`${g.name}이 북쪽 고개를 넘어 끌려갔다`, 3); } }
        continue; }
      if (g.team === 1) {
        if (g.march) { const y = this.colY + g.off; g.gx = roadX(y); g.gy = y; continue; }
        const tgt = this.#nearestFoe(g.cx, g.cy, 1);
        if (g.escort != null && !g.hunt) { const cv = this.groups[g.escort]; if (tgt && Math.hypot(tgt[0] - g.cx, tgt[1] - g.cy) < 320 || !cv.alive) { if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; } } else { g.gx = cv.cx ?? g.gx; g.gy = (cv.cy ?? g.gy) + 60; } }
        else if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; }
        g.mode = 'charge';
        continue;
      }
      if (g.guard) continue;
      if (g.mode === 'move') { g.gx = g.tx; g.gy = g.ty; if (Math.hypot(g.cx - g.tx, g.cy - g.ty) < 60) { g.mode = S.withdraw ? 'move' : 'hold'; g.hx = g.tx; g.hy = g.ty; } }
      else if (g.mode === 'charge') { const tgt = this.#nearestFoe(g.cx, g.cy, 0); if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; } }
      else { g.gx = g.hx; g.gy = g.hy; }
    }
    if (S.withdraw) { let left = 0; for (let i = 0; i < A.n; i++) if (A.alive[i] && TYPES[A.type[i]].team === 0) { if (Math.hypot(A.x[i] - EXIT[0], A.y[i] - EXIT[1]) < 90 && i !== -1) { A.alive[i] = 0; A.gone[i] = 1; this.home = (this.home || 0) + 1; } else left++; } }
  }
""")
rep("for (const g of this.groups) if (g.team !== team && g.alive && g.cx != null && !g.guard)", "for (const g of this.groups) if (g.team !== team && g.team !== 2 && g.alive && g.cx != null && !g.guard)")

# ---------- 사기 ----------
rep("const alive = [0, 0]; for (let i = 0; i < A.n; i++)", "const alive = [0, 0, 0]; for (let i = 0; i < A.n; i++)")
rep("const mk = 92 * this.hidden.kResolve - 95 * lk - 30 * fk - (S.cmdDead ? 25 : 0) - (S.flank ? 15 : 0) - (S.wind ? 10 : 0) - Math.min(15, hk * .1);", "const mk = 88 * this.hidden.kResolve - 90 * lk - 30 * fk - (S.cmdDead ? 25 : 0) - (S.surpriseT > this.t ? 10 : 0) - Math.min(15, hk * .1);")
rep("const mg = 100 - 80 * lg - 20 * fg + (S.flank ? 6 : 0) - (S.heroDown ? 15 : 0);", "const mg = 100 - 80 * lg - 20 * fg - (S.heroDown ? 15 : 0);")
s = s.replace("this.ev('거란군이 무너져 북쪽 석천으로 달아났다', 3); this.flashMsg('거란군이 무너진다'); this.ping(1500, 700, '거란 총붕괴', 't', true);", "this.ev('거란 호위병이 무너져 북쪽으로 달아났다', 3); this.flashMsg('거란군이 무너진다'); this.ping(this.hero ? this.hero.x : 1000, this.hero ? this.hero.y - 200 : 1500, '거란 총붕괴', 't', true);")

# ---------- 끝·결과 ----------
cut("  wantsMid() {", "/* ---------- 화면 ---------- */", r"""  wantsMid() { return !this.dec.mid && this.st.alarm && this.t - this.st.alarmT > 25; }
  wantsLate() { return this.dec.mid && !this.dec.late && this.st.mainT && this.t - this.st.mainT > 3; }
  civLeft() { const A = this.army; let held = 0, free = 0; for (let i = 0; i < A.n; i++) if (A.alive[i] && TYPES[A.type[i]].civ) { if (A.wp[i]) free++; else held++; } return [held, free]; }
  done() {
    if (this.t > 330) return true; if (this.st.gRouted && this.t > 20) return this.t - (this.gRT ??= this.t) > 12;
    if (this.st.withdraw && this.t - this.lateT > 30) return true;
    if (!this.st.alarm) return false; const [held, free] = this.civLeft();
    return held + free === 0 && (this.t - (this.allT ??= this.t) > 4);
  }
  result() {
    const A = this.army, S = this.st, [held, free] = this.civLeft(), saved = this.saved, lost = this.lost + held + free;
    const sf = saved / this.civTotal, gLoss = A.lost[0] / this.n0[0];
    let g = 'D'; if (!S.gRouted) g = sf >= .8 && gLoss <= .35 ? 'S' : sf >= .6 ? 'A' : sf >= .4 ? 'B' : sf >= .2 ? 'C' : 'D';
    return { g, saved: saved * SCALE, lost: lost * SCALE, kKill: A.lost[1] * SCALE, gLoss: A.lost[0] * SCALE, g0: this.n0[0] * SCALE, t: this.t, sf };
  }
}

""")

# ---------- 화면: 산길 ----------
rep("const day = stage.st.wind ? [.72, .76, .86] : [.9, .9, .96],", "const day = stage.night ? [.46, .52, .72] : [.9, .9, .96],")
rep("stage.st.wind ? [.66, .7, .8] : [.84, .86, .92", "stage.night ? [.42, .48, .66] : [.84, .86, .92")
cut("    // 석천: 북쪽을 가로지르는 개울", "  }\n}\n\n/* ---------- 결정 카드 지도 ---------- */", r"""    // 산길(가운데 줄을 따라 바퀴 자국 길), 서쪽 샛길, (개울 매복이면) 개울
    for (let y = 40; y < WH + 400; y += 470) D.push(['e_road', roadX(y), y, 1, 0]);
    for (let x = EXIT[0]; x < roadX(EXIT[1]) - 120; x += 300) D.push(['e_road', x + 150, EXIT[1] + 160, .55, Math.PI / 2]);
    if (STREAM_Y > 0) for (let x = -60; x < WW + 100; x += 200) D.push(['stream', x, STREAM_Y + Math.sin(x / 300) * 25, 1.1, Math.PI / 2]);
    // 양쪽 비탈: 절벽·바위·나무(길에서 멀수록 빽빽하게)
    const pick = a => a[R() * a.length | 0];
    for (let y = 80; y < WH; y += 150) for (const side of [-1, 1]) {
      const rx = roadX(y); if (side < 0 && Math.abs(y - EXIT[1]) < 180) continue;
      const x0 = rx + side * (560 + R() * 120); P.push({ n: pick(['e_cliff', 'e_cliff', 'e_ledge', 'e_rock3']), x: x0, y, s: .8 + R() * .3, flip: side < 0 ? 1 : -1 });
      if (R() < .7) P.push({ n: pick(['e_pine0', 'e_pine1', 'e_tree2', 'e_bare']), x: rx + side * (720 + R() * 200), y: y + 60, s: .7 + R() * .3, flip: R() < .5 ? -1 : 1 });
      if (R() < .35) P.push({ n: pick(['e_rock2', 'e_log', 'e_rock2']), x: rx + side * (300 + R() * 120), y: y + 40, s: .6 + R() * .2, flip: R() < .5 ? -1 : 1 });
    }
    // 거란 행렬의 수레
    if (stage.colY) [[stage.colY + 250, 'e_kcart'], [stage.colY + 820, 'e_cage'], [stage.colY + 470, 'e_cage']].forEach(([y, n]) => P.push({ n, x: roadX(y) + 120, y, s: .55 }));
""")

# ---------- 결정 카드 지도 ----------
cut("const MAP = (() => {", "/* ---------- 진행 ---------- */", r"""const MAP = (() => {
  const base = '<rect x="4" y="4" width="50" height="50" rx="4" fill="#0f1c22"/><path d="M29 4 Q22 20 31 34 T29 54" stroke="#8a8170" stroke-width="7" fill="none"/><rect x="25" y="16" width="8" height="26" fill="#d9604f"/>';
  const svg = s => `<svg viewBox="0 0 58 58" aria-hidden="true">${base}${s}</svg>`;
  const am = (y) => `<circle cx="12" cy="${y}" r="4" fill="#5fb3a6"/><circle cx="46" cy="${y}" r="4" fill="#5fb3a6"/>`;
  return {
    pass: svg('<path d="M4 20 L18 26 L18 34 L4 40 M54 20 L40 26 L40 34 L54 40" stroke="#c9c2b0" stroke-width="2" fill="none"/>' + am(30)),
    ford: svg('<path d="M4 30 Q29 24 54 31" stroke="#6fa7c4" stroke-width="3" fill="none"/>' + am(24)),
    camp: svg('<rect x="4" y="4" width="50" height="50" rx="4" fill="#0a1020" opacity=".55"/><circle cx="29" cy="30" r="3" fill="#f0a040"/>' + am(30)),
    head: svg(am(14)), mid: svg(am(30)), rear: svg(am(46))
  };
})();

""")

# ---------- 진행: 시작 연출·결정·보고 ----------
cut("  intro() {", "  endIntro()", r"""  intro() {
    const s = this.stage, hy = 1650;
    this.cine = { t: 0, keys: [
      { t: 0, x: roadX(hy + 300), y: hy + 300, w: 1500, cap: ['북쪽으로 돌아가는 거란군', '개경까지 내려왔던 거란군이 붙잡은 고려 백성을 끌고 간다', '기록'] },
      { t: 3.2, x: roadX(hy + 600), y: hy + 600, w: 800, cap: ['끌려가는 백성들', '양규는 무로대에서 2,000명, 석령에서 1,000명을 되찾았다', '기록'] },
      { t: 6.4, x: roadX(hy) - 420, y: hy, w: 1100, cap: ['산 위에 숨은 양규', '흥화진에서 나온 군사들이 길목을 노린다', '연출'] },
      { t: 9.2 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1; $('skip').onclick = () => this.endIntro();
  }
""")
rep("$('skip').style.display = 'none'; this.brief0(); }", "$('skip').style.display = 'none'; this.role = 'kim'; this.brief1(); }")
rep("if (c.t >= K[K.length - 1].t) { this.endIntro(); return [1500, 1600, 3000]; }", "if (c.t >= K[K.length - 1].t) { this.endIntro(); return [1000, 1900, 2200]; }")
rep("if (s.phase !== 'battle') return [1500, 1600, 3000];", "if (s.phase !== 'battle') return [1000, 1900, 2200];")
rep("const g = s.groups[s.gC]; return g && g.alive ? [g.cx, g.cy - 400, 1800] : [1500, 1600];", "const g = s.groups[s.gL]; return g && g.alive ? [g.cx, g.cy - 200, 1400] : [1000, 1800];")
cut("  brief0() {", "  startBattleUI() {", r"""  brief1() {
    const list = [
      { v: 'pass', m: 'pass', t: '좁은 고개 · 양쪽 비탈에 숨는다', p: ['행렬이 가늘어져 끊기 쉬움'], c: ['빠져나갈 곳도 좁음'] },
      { v: 'ford', m: 'ford', t: '개울 건너는 곳 · 둑 뒤에 숨는다', p: ['물을 건널 때 느려짐'], c: ['아군도 물에서 느림'] },
      { v: 'camp', m: 'camp', t: '밤 야영지 · 멈춰 선 행렬을 친다', p: ['기습 효과가 김', '어두움'], c: ['백성이 한데 모여 있음'] }
    ];
    this.sheet(`<h2>무로대·석령 · 1011년 초</h2><div class="sub">개경까지 내려왔던 거란군이 붙잡은 백성을 끌고 북쪽으로 돌아간다. 양규는 길목을 막고 백성을 되찾으려 한다.</div>
      <div class="rep">무로대에서 거란군 2,000여 명을 베고 남녀 2,000여 명을, 석령에서 2,500여 명을 베고 1,000여 명을 되찾았다 <i class="hi">기록</i></div>
      <div class="rep">길목의 모양·매복 위치·병력 배치는 게임 연출이다 <i class="lo">연출</i></div>
      <div class="rep"><b>양규</b>로 싸운다. 화면을 끌면 이동, 적에 닿으면 자동으로 벤다. 고려군이 곁에 있고 거란군이 없으면 백성이 풀려나 <b>서쪽 샛길</b>로 달아난다.</div>
      <h3>결정 1 · 어디서 기다릴까</h3>${this.opts(list)}<div class="tag">병사·백성 1명 = 10명</div>`, true);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'head', m: 'head', t: '선두를 막는다', p: ['행렬 전체가 멈춤'], c: ['뒤쪽 백성은 멀리 있음'] },
      { v: 'mid', m: 'mid', t: '한가운데를 끊는다', p: ['백성 무리 바로 곁'], c: ['앞뒤에서 협공당함'] },
      { v: 'rear', m: 'rear', t: '후미 기병부터 친다', p: ['가장 센 적을 먼저'], c: ['앞쪽 백성은 계속 끌려감'] }
    ];
    this.sheet(`<h2>결정 2 · 어디를 먼저 칠까</h2><div class="sub">거란 행렬은 선두 호위 → 백성 → 중간 호위 → 백성 → 후미 기병 순으로 걷는다(연출).</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.setRole('kim'); this.stage.applyPre(this.d1, v); this.view.buildScene(this.stage); this.startBattleUI(); });
  }
""")
rep("} else this.msg('화면을 끌어 김종현을 움직이세요');", "} else this.msg('거란 행렬이 다가온다 · 화면을 끌어 양규를 움직이세요');")
cut("  mid() {", "  tick(dt) {", r"""  mid() {
    const s = this.stage, [held, free] = s.civLeft(), list = [
      { v: 'escort', t: '백성 먼저 서쪽 샛길로', p: ['풀려난 백성이 빨리 빠짐', '서쪽 매복병이 길을 지킴'], c: ['거란 호위병이 많이 남음'] },
      { v: 'pursue', t: '호위병을 끝까지 친다', p: ['다시 붙잡히는 백성이 줄어듦'], c: ['백성이 늦게 빠짐'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 행렬이 끊겼습니다</h2><div class="sub">풀려난 백성 ${(free * SCALE).toLocaleString()} · 끌려가는 백성 ${(held * SCALE).toLocaleString()} · 빠져나간 백성 ${(s.saved * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
  late() {
    const s = this.stage, [held, free] = s.civLeft(), list = [
      { v: 'withdraw', t: '남은 백성을 데리고 물러난다', p: ['아군 보존'], c: ['아직 끌려가는 백성은 못 구함'] },
      { v: 'stand', t: '버티며 끝까지 구한다', p: ['더 많은 백성'], c: ['본대 기병과 정면으로 부딪힘'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 거란 본대 기병이 남쪽에서 달려옵니다</h2><div class="sub">고려 ${(s.alive[0] * SCALE).toLocaleString()} · 거란 ${(s.alive[1] * SCALE).toLocaleString()} · 아직 끌려가는 백성 ${(held * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyLate(v); this.paused = false; });
  }
  report() {
    const s = this.stage, r = s.result();
    SND.bgm('story'); SND.fx(/[SAB]/.test(r.g) ? 'win' : 'lose');
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    ['hud', 'tools', 'log', 'pad', 'cmd', 'heroHp'].forEach(id => $(id).style.display = 'none'); this.view.full = true;
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">끌려가던 백성 3,000명 중 ${Math.round(r.sf * 100)}%를 서쪽 샛길로 빼냈다.</div>
      <div class="big3"><div><b>${r.saved.toLocaleString()}</b><small>구한 백성</small></div><div><b>${r.lost.toLocaleString()}</b><small>못 구한 백성</small></div><div><b>${r.gLoss.toLocaleString()}</b><small>고려 손실</small></div></div>
      <div class="rep">${s.hero ? (s.hero.alive ? `양규가 직접 ${(s.hero.kills * SCALE).toLocaleString()}명을 쓰러뜨렸다.` : '양규가 앞장서다 크게 다쳤다.') : ''} 거란군 ${r.kKill.toLocaleString()}명을 베었다.</div>
      <details><summary>판정 기준</summary><p>구한 백성 비율: S 80% 이상(고려 손실 35% 이하) · A 60% · B 40% · C 20% · D 그 아래 또는 고려군 붕괴. 고려군이 곁에 있고 거란군이 없으면 백성이 풀리고, 거란군이 가까이 오면 다시 붙잡힌다.</p></details>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>실제 기록 보기</summary><p>1011년 거란군이 물러갈 때 양규는 무로대에서 2,000여 명을 베고 포로가 된 남녀 2,000여 명을, 석령에서 2,500여 명을 베고 1,000여 명을 되찾았다(한국민족문화대백과사전 「양규」). 길목의 모양·매복 위치·병력 배치는 게임 연출이다.</p></details>
      ${StoryScreen.nextHtml("murodae")}<button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
""")
rep("StoryScreen.show('guju', SND", "StoryScreen.show('murodae', SND")
# 처음 화면도 산길로: 시작할 때 결정 1 기본값으로 미리 세워 둠(연출에서 행렬이 보이게)
rep("    this.compose('deep', 'rear'); this.phase = 'brief';", "    this.applyPre('pass', 'mid'); this.phase = 'brief';")
rep("  compose(d1, d2) { this.army = new Army(); this.groups = []; this.#placeKhitan(); this.#placeGoryeo(d1, d2); }\n", "")
# 처음 화면 장면 다시 짓기(결정 뒤 buildScene 호출)
open(p, 'w').write(s); print('ok', len(s))
