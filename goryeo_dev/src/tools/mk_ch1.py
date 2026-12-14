# 곽주성(공성) 코드를 뒤집어 1장 「흥화진을 지켜라」(수성)를 만든다
# 팀 0 = 성을 치는 거란군(사다리·성문 부수기 AI 그대로), 팀 1 = 성을 지키는 고려군(성벽·성 안 AI 그대로), 양규는 팀 1 편
import re
p = '/home/claude/ch1/src.html'; s = open(p).read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:90], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

rep('<title>곽주성 야습</title>', '<title>흥화진 수성전</title>')
s = re.sub(r'<meta name="claude:search" content="[^"]*">', '<meta name="claude:search" content="1010년 거란 성종의 대군에 포위된 흥화진을 양규가 지켜 낸 이야기를 바탕으로 한 수성전. 사다리와 성문으로 몰려오는 거란군을 성벽 위 궁수와 양규의 친위대로 막는다.">', s, 1)

# ---------- 병종: 그림을 바꿔 끼움 ----------
fr = lambda p, idle, atk, hit, extra='': "fr: { idle: ['%s'], walk: ['%s_w1', '%s_w2', '%s_w3', '%s_w4'], front: ['%s_f1', '%s_f2', '%s_f3', '%s_f4'], back: ['%s_b1', '%s_b2', '%s_b3', '%s_b4'], atk: %s, hit: ['%s']%s }" % ((idle,) + (p,) * 12 + (atk, hit, extra))
cut("const TYPES = [", "const BATTLE_PACE", """const TYPES = [
  // 팀 0: 성을 치는 거란군
  { key: 'ally', team: 0, hp: 15, speed: 66, reach: 34, dmg: 1.3, cd: .95, mass: 1, r: 15, face: 1, %s, corpse: 'ks_dead' },
  // 팀 1: 성을 지키는 고려군
  { key: 'shield', team: 1, hp: 15, speed: 60, reach: 36, dmg: 1.4, cd: 1.1, mass: 1.2, r: 15, face: 1, %s, corpse: 'gs_dead' },
  { key: 'axe', team: 1, hp: 18, speed: 58, reach: 38, dmg: 1.8, cd: 1.3, mass: 1.4, r: 16, face: 1, %s, corpse: 'gs_dead' },
  { key: 'archer', team: 1, hp: 8, speed: 58, reach: 30, dmg: 1, cd: 1.3, mass: .9, r: 14, face: 1, ranged: 540, %s, corpse: 'ga_dead' },
  { key: 'general', team: 1, hp: 70, speed: 66, reach: 44, dmg: 2.6, cd: .9, mass: 5, r: 22, face: 1, %s, corpse: 'gs_dead' },
  { key: 'civ', team: 0, civ: true, hp: 1, speed: 48, reach: 0, dmg: 0, cd: 9, mass: .6, r: 11, face: 1, alt: ['cm_', 'cf_'], fr: { idle: ['cm_w2'], walk: ['cm_w1', 'cm_w2', 'cm_w3', 'cm_w4'], hit: ['cm_w2'] }, corpse: null },
  // 팀 0: 거란 궁수(성벽 위 고려 궁수를 쏨)
  { key: 'aarch', team: 0, hp: 7, speed: 62, reach: 28, dmg: .8, cd: 1.2, mass: .9, r: 14, face: 1, ranged: 480, %s, corpse: 'ka_dead' }
];
""" % (fr('ks', 'ks_w2', "['ks_a1', 'ks_a2']", 'ks_hit'), fr('gs', 'gs_w2', "['gs_a1', 'gs_a2']", 'gs_hit'), fr('gs', 'gs_w2', "['gs_a1', 'gs_a2']", 'gs_hit'),
       fr('ga', 'ga_nock', "['ga_rel']", 'ga_rel', ", draw: ['ga_draw']"), fr('gs', 'gs_w2', "['gs_a1', 'gs_a2']", 'gs_hit'), fr('ka', 'ka_w2', "['ka_rel']", 'ka_hit', ", draw: ['ka_draw']")))

# ---------- 양규는 지키는 편(팀 1): 거란(팀 0)을 벰 ----------
i0 = s.index("  #hero(dt) {"); i1 = s.index("  #heroKill()", i0); blk = s[i0:i1]
blk = blk.replace("if (T.team === 1) { if (h.chargeT > 0)", "if (T.team === 0 && !T.civ) { if (h.chargeT > 0)")
blk = blk.replace("TYPES[A.type[j]].team === 1) { const d = Math.hypot(A.x[j] - h.x", "TYPES[A.type[j]].team === 0 && !TYPES[A.type[j]].civ) { const d = Math.hypot(A.x[j] - h.x")
blk = blk.replace("TYPES[A.type[j]].team !== 1) return; if (Math.hypot(A.x[j] - cx", "TYPES[A.type[j]].team !== 0) return; if (Math.hypot(A.x[j] - cx")
blk = blk.replace("TYPES[A.type[j]].team !== 1) return; const dx = A.x[j] - h.x", "TYPES[A.type[j]].team !== 0) return; const dx = A.x[j] - h.x")
s = s[:i0] + blk + s[i1:]
rep("const h = this.hero; if (T.team === 1 && !li && h && h.alive && !T.ranged)", "const h = this.hero; if (T.team === 0 && !li && h && h.alive && !T.ranged)")
rep("this.heroHurt(T.dmg * (A.type[i] === T_AXE ? 1.6 : 1.1), A.x[i], A.y[i]);", "this.heroHurt(T.dmg * 1.3, A.x[i], A.y[i]);")
rep("const h = this.hero; if (team === 1 && h && h.alive && Math.random() < .12)", "const h = this.hero; if (team === 0 && h && h.alive && Math.random() < .12)")
# 장수 곁 아군 강화는 지키는 쪽(팀 1)에 적용
rep("dmg *= 2 - this.hidden.battleLuck; if (A.lv[i]) dmg *= 1.25; }", "dmg *= 2 - this.hidden.battleLuck; if (A.lv[i]) dmg *= 1.25; const h = this.hero; if (h && h.alive) { const dd = Math.hypot(h.x - A.x[i], h.y - A.y[i]); if (h.skT > 0 && dd < 340) dmg *= 1.4; else if (dd < 220) dmg *= 1.15; } if (S.counterT > this.t) dmg *= 1.25; }")
# 지키는 쪽 친위대: 양규를 따름 / 출격대: 성 밖 거란 뒤를 침
rep("      if (g.raid) { const t = this.raidTgt || [800, 1300]; gx = t[0] + A.sx[i] * .3; gy = t[1] + A.sy[i] * .3; }",
    "      if (g.guard && this.hero && this.hero.alive) { const h = this.hero; if (h.order === 'hold') { gx = A.hx[i] || A.x[i]; gy = A.y[i]; } else if (h.order === 'charge') { const [fx, fy] = h.facing; gx = h.x + fx * 160 + A.sx[i] * .5; gy = h.y + fy * 160 + A.sy[i] * .5; } else { gx = h.x + A.sx[i] * .8; gy = h.y + 50 + A.sy[i] * .8; } }\n      else if (g.raid) { const t = this.raidTgt || [800, 1300]; gx = t[0] + A.sx[i] * .3; gy = t[1] + A.sy[i] * .3; }")
# 성벽 위 고려 궁수: 일제 사격 명령이면 빨리 쏨
rep("A.cd[i] = (T.team === 0 ? 2 : 2.6) + Math.random() * 2;", "A.cd[i] = (T.team === 0 ? 2.2 : (S.volleyT > this.t ? 1 : 2.2)) + Math.random() * 1.6;")

# ---------- 배치 ----------
cut("  #place() {", "  // ---- 결정 적용 ----", r"""  #place() {
    const A = this.army, R = this.R;
    // 흥화진 수비군: 성 안 진영 + 성벽 위 궁수·창병
    this.enemyGroup = this.group(1, [], { hold: true });
    const eg = this.groups[this.enemyGroup];
    [[560, 760], [800, 800], [1050, 760], [800, 560]].forEach(([cx, cy]) => { for (let k = 0; k < 48; k++) { const t = R.next() < .55 ? T_SHIELD : T_AXE; const a = R.next() * 6.28, d = Math.sqrt(R.next()) * 110; const i = A.add(t, cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d * .6, this.enemyGroup); eg.members.push(i); } });
    const onWall = (wl, n, a, b) => { for (let k = 0; k < n; k++) { const t = R.next() < .68 ? T_ARCH : T_SHIELD; let p = lerp(a, b, (k + .5) / n) + (R.next() - .5) * 20; if (wl === WL.S && this.hidden.breach && p > 385 && p < 485) p += 110; if (wl === WL.S && p > 650 && p < 950) p = p < 800 ? 640 - (800 - p) * .2 : 960 + (p - 800) * .2; const [x, y] = wl === WL.S ? [p, CASTLE.yS] : wl === WL.N ? [p, CASTLE.yN] : wl === WL.W ? [CASTLE.x0, p] : [CASTLE.x1, p]; const i = A.add(t, x, y, this.enemyGroup); A.putOnWall(i, wl); A.hx[i] = x; eg.members.push(i); } };
    this.onWall = onWall;
    onWall(WL.S, 40, CASTLE.x0 + 40, CASTLE.x1 - 40); onWall(WL.N, 10, CASTLE.x0 + 60, CASTLE.x1 - 60); onWall(WL.E, 14, CASTLE.yN + 60, CASTLE.yS - 60); onWall(WL.W, 14, CASTLE.yN + 60, CASTLE.yS - 60);
    this.cmd = A.add(T_GEN, 800, 640, this.enemyGroup); eg.members.push(this.cmd);
    this.civGroup = this.group(0, [[800, 500]], { hold: true, civ: true });
    this.nEnemy0 = eg.members.length; this.nCiv0 = 0;
    // 시작 연출용: 성 밖에 몰려온 거란 대군(전투 전 그림만)
    this.preview = []; for (let k = 0; k < 520; k++) this.preview.push([800 + (k % 40 - 19.5) * 30 + (Math.random() - .5) * 8, 2080 + ((k / 40 | 0) - 6) * 28 + (Math.random() - .5) * 8, k % 6 === 0]);
  }
""")
cut("  // ---- 결정 적용 ----", "  alarm(reason) {", r"""  // ---- 결정 적용 ----
  // 결정 1(준비): walls 궁수 보강 / gate 성문 보강 / reserve 예비대 / 결정 2(양규 자리): gate 남문 안 / west 서문(출격 준비) / center 성 한가운데
  applyPre(d1, d2) {
    const H = this.hidden, S = this.st, A = this.army; this.dec.d1 = d1; this.dec.d2 = d2;
    S.L = 2; S.alarm = true; S.alarmT = 0;
    if (d1 === 'walls') { this.onWall(WL.S, 24, CASTLE.x0 + 60, CASTLE.x1 - 60); this.ev('남벽 위에 궁수를 더 올렸다', 1); }
    if (d1 === 'gate') { S.gateHp = S.gateHp0 = 3200; S.wHp = S.eHp = 1500; this.ev('성문 안쪽에 돌과 통나무를 쌓아 보강했다', 1); }
    if (d1 === 'reserve') { this.reserveGroup = this.group(1, [], { hold: true, name: '예비대' }); this.#formation(T_AXE, this.reserveGroup, 60, 800, 520, 12, 30); for (const i of this.groups[this.reserveGroup].members) this.groups[this.enemyGroup].members.push(i); this.ev('성 안쪽에 예비대 300명을 남겨 두었다', 1); }
    this.nEnemy0 = this.groups[this.enemyGroup].members.length;
    // 거란군의 공격(숨은 사실): 남문+사다리 본대, 서편(무너진 곳 또는 서문) 별동대, 동벽 사다리 별동대, 궁수대
    const viaGate = [[800, 1400], [800, 1080], [800, 880], [800, 640]];
    const viaBreach = [[430, 1500], [435, 1080], [435, 930], [600, 820], [800, 640]];
    const westGate = [[180, 1500], [150, 1000], [200, 680], [340, 680], [560, 760], [800, 760]], eastLad = [[1490, 1900], [1480, 1050], [1410, 720]];
    const sl = this.sLads = [this.ladder(WL.S, 600), this.ladder(WL.S, 1000), this.ladder(WL.S, 1180)];
    this.mainGroup = this.group(0, viaGate, { gateGoal: true, lads: sl, ladWp: 1, inner: [[800, 930]], openGate: true, name: '거란 본대' });
    this.#formation(T_ALLY, this.mainGroup, 240, 800, 2150, 24, 30).forEach((i, k) => { if (k % 10 < 4) A.climber[i] = 1; });
    this.detGroup = this.group(0, H.breach ? viaBreach : westGate, { breachGoal: !!H.breach, wGate: !H.breach, gateWp: 2, det: true, name: '거란 서편 별동대' });
    this.#formation(T_ALLY, this.detGroup, 60, 430, 2050, 10, 30);
    this.det2 = this.group(0, eastLad, { det: true, lads: [this.ladder(WL.E, 580), this.ladder(WL.E, 860)], ladWp: 2, climbAll: true, inner: [[1250, 720], [1050, 700]], sideGoal: true, name: '거란 동편 별동대' });
    this.#formation(T_ALLY, this.det2, 50, 1250, 2050, 8, 30);
    this.archGroup = this.group(0, [[800, 1500], [800, 1300]], { archers: true, lads: sl, name: '거란 궁수대' });
    this.#formation(T_AARCH, this.archGroup, 60, 800, 2320, 24, 26);
    this.nAlly0 = 0; for (const g of this.groups) if (g.team === 0 && !g.civ) this.nAlly0 += g.members.length;
    // 양규와 친위대(성 안)
    const hp = { gate: [800, 880], west: [380, 700], center: [800, 620] }[d2];
    this.hero = new Hero(hp[0], hp[1]); this.hero.hp = this.hero.maxHp = 200; this.hero.dir = 2; this.hero.name = '양규';
    this.guardGroup = this.group(1, [], { hold: true, guard: true, name: '친위대' });
    this.#formation(T_AXE, this.guardGroup, 30, hp[0], hp[1] + 50, 6, 30);
    if (d2 === 'west') { S.sallyReady = true; this.ev('양규가 서문 안쪽에서 출격을 준비했다', 1); } else this.ev(d2 === 'gate' ? '양규가 남문 안쪽을 지켰다' : '양규가 성 한가운데에서 위급한 곳을 살폈다', 1);
    this.phase = 'battle'; this.walls.cache();
  }
""")
cut("  alarm(reason) {", "  applyMid(c) {", "  alarm(reason) { const S = this.st; if (S.alarm) return; S.alarm = true; S.alarmT = this.t; }\n")
cut("  applyMid(c) {", "  startEvac(reason) {", r"""  // 중간 결정: 반격 / 일제 사격 / 서문 출격
  applyMid(c) {
    const S = this.st, A = this.army; this.dec.mid = c;
    if (c === 'counter') { S.counterT = this.t + 18; const g = this.groups[this.reserveGroup ?? this.guardGroup]; this.ev('성 안에서 일제히 반격했다', 2); this.ping(800, 900, '반격!', 't', true); }
    if (c === 'volley') { S.volleyT = this.t + 14; this.ev('성벽 위 궁수에게 쉬지 말고 쏘게 했다', 2); this.ping(800, 1000, '일제 사격', 't', true); }
    if (c === 'sally') { S.westOpen = true; this.walls.cache(); S.sally = this.t; const g = this.groups[this.guardGroup]; g.raid = true; this.raidT = this.t; this.ev('서문을 열고 친위대가 성 밖 거란군의 옆구리를 쳤다', 3); this.ping(CASTLE.x0, 680, '서문 출격!', 't', true); if (this.hero && this.hero.alive) this.hero.order = 'follow'; }
  }
  // 후반 결정: 추격 / 성을 지킴
  applyLate(c) {
    const S = this.st; this.dec.late = c; this.lateT = this.t;
    if (c === 'pursue') { S.chase = true; S.gateOpen = true; this.walls.cache(); for (const i of this.groups[this.enemyGroup].members) if (this.army.alive[i] && !this.army.lv[i]) this.army.inn[i] = 0; this.ev('성문을 열고 물러나는 거란군을 쫓았다', 2); }
    else this.ev('성을 굳게 지키며 적이 물러가기를 기다렸다', 1);
  }
  // 거란군 퇴각(거란 사기 붕괴)
  #kRetreat() { const S = this.st, A = this.army; if (S.withdraw) return; S.withdraw = true; for (const g of this.groups) if (g.team === 0 && !g.civ) { g.hold = false; g.charge = false; g.path = [[800, 1300], [800, 2600]]; g.wp = 0; g.gateGoal = false; g.lads = null; } for (let i = 0; i < A.n; i++) if (TYPES[A.type[i]].team === 0) A.inn[i] = 0; this.ev('거란군이 더 버티지 못하고 물러났다', 3); this.flashMsg('거란군이 물러난다'); this.ping(800, 1500, '거란 퇴각', 't', true); }
""")
rep("  startEvac(reason) {", "  startEvac(reason) { return; }\n  _oldEvac(reason) {")
# 성 밖 추격: 지키는 쪽 지상 병사는 거란 무리를 쫓음
rep("      else { const intr = this.intruder; if (intr) { gx = intr[0] + A.sx[i]; gy = intr[1]; }", "      else if (S.chase && this.raidTgt) { gx = this.raidTgt[0] + A.sx[i] * .3; gy = this.raidTgt[1] + A.sy[i] * .3; }\n      else { const intr = this.intruder; if (intr) { gx = intr[0] + A.sx[i]; gy = intr[1]; }")

# ---------- 사건: 거란 2·3차 공격 ----------
cut("  #events() {", "  #wantsLadder(i, g) {", r"""  // 사건: 성 밖 거란 무리 중심(출격·추격 목표), 거란 2차·3차 공격
  #events() {
    const E = this.evs || (this.evs = {}), A = this.army, S = this.st; if (this.phase !== 'battle') return;
    if (this.t - (E.rt || 0) > .5) { E.rt = this.t; let cx = 0, cy = 0, c = 0; for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.lv[i] && !A.gone[i] && TYPES[A.type[i]].team === 0 && !TYPES[A.type[i]].civ && !this.walls.inside(A.x[i], A.y[i])) { cx += A.x[i]; cy += A.y[i]; c++; } this.raidTgt = c ? [cx / c, cy / c] : null; }
    if (S.withdraw) return;
    if (!E.w2 && this.t > 55) { E.w2 = 1; const g = this.group(0, [[800, 1400], [800, 1080], [800, 880], [800, 640]], { gateGoal: true, lads: this.sLads, ladWp: 1, inner: [[800, 930]], openGate: true, name: '거란 2차 공격대' }); this.#formation(T_ALLY, g, 170, 800, 2500, 20, 30).forEach((i, k) => { if (k % 10 < 4) A.climber[i] = 1; }); this.nAlly0 += 170; this.ev('거란군이 새 부대를 보내 다시 성벽에 붙었다', 3); this.ping(800, 2200, '거란 2차 공격', 'r', true); this.sfx('alarm', 800, 2200); }
    if (!E.w3 && this.t > 110) { E.w3 = 1; const g = this.group(0, [[180, 1500], [150, 1000], [200, 680], [340, 680], [560, 760], [800, 760]], { wGate: true, gateWp: 2, det: true, name: '거란 3차 공격대' }); this.#formation(T_ALLY, g, 130, 300, 2400, 14, 30); this.nAlly0 += 130; this.ev('거란군이 서문 쪽으로 마지막 공격을 걸어왔다', 3); this.ping(240, 1600, '거란 3차 공격(서쪽)', 'r', true); this.sfx('alarm', 240, 1600); }
  }
""")

# ---------- 사기: 지키는 쪽(팀 1) 무너지면 패배, 치는 쪽(팀 0) 무너지면 승리 ----------
rep("if (!S.wallTaken && ew <= 4 && S.alarm) { S.wallTaken = true; this.ev('남벽 위 거란 궁수를 몰아냈다', 2); this.ping(800, 1000, '남벽 장악 · 궁수대 성벽 위로', 't', true); }",
    "if (!S.wallTaken && ew <= 6 && this.t > 10) { S.wallTaken = true; this.ev('거란군이 남벽 위를 차지했다', 3); this.ping(800, 1000, '남벽을 빼앗겼다', 'r', true); }")
i0 = s.index("    this.eMor = [72, 86, 98][S.L]"); i1 = s.index("    const ep = e * (this.eMor / 100)", i0)
s = s[:i0] + r"""    // 고려 수비군 사기
    this.eMor = 100 - 85 * (A.lost[1] / this.nEnemy0) - 30 * ((this.fleeN || 0) / this.nEnemy0) - (S.cmdDead ? 20 : 0) - (S.gateOpen ? 8 : 0) - (S.wallTaken ? 10 : 0) - (S.heroDown ? 15 : 0) + (S.counterT > this.t ? 6 : 0);
    this.#fleeCheck();
    // 거란 공격군 사기
    const aLoss = A.lost[0] / this.nAlly0;
    this.aMor = 96 - 85 * aLoss - Math.min(18, (this.hero ? this.hero.kills : 0) * .1) - (S.sally && this.t - S.sally < 20 ? 15 : 0) - (S.cmdDead ? -5 : 0);
    if (!S.routed && this.eMor < 28) { S.routed = true; this.ev('고려 수비군이 무너져 북문으로 빠져나갔다', 3); this.flashMsg('성이 무너진다'); this.ping(800, 380, '수비군 붕괴', 'r', true); for (const i of this.groups[this.enemyGroup].members) if (A.alive[i] && !A.flee[i]) this.#flee(i, 'rout'); }
    if (!S.allyBroken && this.aMor < 30) { S.allyBroken = true; this.#kRetreat(); }
""" + s[i1:]
rep("const ep = e * (this.eMor / 100), ap = a * (this.aMor / 100) * 1.6; this.balance = ap / (ap + ep + 1e-6);", "const ep = e * (this.eMor / 100) * 1.6, ap = a * (this.aMor / 100); this.balance = ep / (ap + ep + 1e-6);")
rep("if (S.cmdDead && !this.cmdPanic) {", "if (false) {")
rep("this.ev('거란 수비장이 쓰러졌다', 3); this.flashMsg('적 수비장 전사'); this.ping(A.x[j], A.y[j], '적장 전사', 't', true);", "this.ev('진사 정성이 쓰러졌다', 3); this.flashMsg('수비장 전사'); this.ping(A.x[j], A.y[j], '수비장 전사', 'r', true);")

# ---------- 끝·결과 ----------
cut("  wantsMid() {", "\n}\n", r"""  wantsMid() { const S = this.st; return !this.dec.mid && (S.gateOpen && this.t > 12 || S.wallTaken || this.t > 45); }
  wantsLate() { const S = this.st; return this.dec.mid && !this.dec.late && (S.withdraw || this.t > 120 || this.eMor < 45); }
  done() {
    const S = this.st, A = this.army;
    if (this.t > 260) return true; if (this.dec.late && this.t - this.lateT > 60) return true;
    const defLeft = this.alive && this.alive.e > 0, atkLeft = this.alive && this.alive.a > 0;
    if (!defLeft && this.t > 10) return true;
    if (S.withdraw && !atkLeft) return true;
    if (S.routed && this.t - (this.rT ??= this.t) > 8) return true;
    return false;
  }
  result() {
    const A = this.army, S = this.st, held = !S.routed && this.alive && this.alive.e > 0;
    const kLoss = A.lost[0] / this.nAlly0, dLoss = A.lost[1] / this.nEnemy0;
    let g = 'D';
    if (held && S.withdraw && kLoss >= .55 && dLoss <= .4) g = 'S'; else if (held && S.withdraw) g = 'A'; else if (held) g = 'B'; else if (kLoss > .4) g = 'C';
    return { g, held, kKill: A.lost[0] * SCALE, kStart: this.nAlly0 * SCALE, dLoss: A.lost[1] * SCALE, dStart: this.nEnemy0 * SCALE, t: this.t, repelled: !!S.withdraw };
  }""")

# 성문·옆문 소식 문장(거란이 부숨)
s = s.replace("this.ev(inner > 4 ? '성벽을 넘은 아군이 안에서 남문을 열었다' : '남문을 부수고 열었다', 2); this.flashMsg('남문이 열렸다'); this.ping(800, 960, inner > 4 ? '안에서 성문 개방' : '성문 파괴', 't', true);", "this.ev(inner > 4 ? '성벽을 넘은 거란군이 안에서 남문을 열었다' : '거란군이 남문을 부수고 열었다', 3); this.flashMsg('남문이 뚫렸다'); this.ping(800, 960, '남문이 뚫렸다', 'r', true);")
s = s.replace("this.ev(inner > 4 ? `성 안에 들어간 아군이 ${nm}을 열었다` : `${nm}을 부수고 열었다`, 2);", "this.ev(`거란군이 ${nm}을 뚫었다`, 3);")
s = s.replace("this.ping(800, 1040, '남문 부수기 시작', '', true);", "this.ping(800, 1040, '거란군이 남문을 두드린다', 'r', true);")
s = s.replace("this.ev(`${g.name}가 사다리로 성벽 위에 올랐다`, 2); this.ping(A.x[i], A.y[i], '성벽 위 백병전', 't', true);", "this.ev(`${g.name}가 사다리로 성벽 위에 올랐다`, 2); this.ping(A.x[i], A.y[i], '성벽 위 백병전', 'r', true);")
s = s.replace("this.ev(`${g.name}가 무너진 성벽으로 성 안에 들어갔다`, 2); this.ping(435, 930, '무너진 성벽 돌파', 't', true);", "this.ev(`${g.name}가 무너진 성벽으로 들어왔다`, 3); this.ping(435, 930, '무너진 성벽 돌파당함', 'r', true);")
s = s.replace("this.ev(`${g.name}가 동쪽 동문을 안에서 열었다`, 2); this.ping(1340, 720, '동문 확보', 't', true);", "this.ev(`${g.name}가 동문을 안에서 열었다`, 3); this.ping(1340, 720, '동문이 뚫렸다', 'r', true);")
s = s.replace("this.ev('양규가 친위대를 이끌고 직접 돌격했다', 2);", "this.ev('양규가 친위대를 이끌고 성 안의 거란군에게 돌격했다', 2);")
s = s.replace("this.ev('양규가 크게 다쳐 뒤로 물러났다. 고려군이 흔들렸다', 3);", "this.ev('양규가 크게 다쳐 물러났다. 수비군이 흔들렸다', 3);")
s = s.replace("this.ev('양규가 크게 외치자 친위대가 죽기를 각오하고 덤볐다', 2);", "this.ev('양규가 \"성을 지켜라\" 외치자 수비군이 죽기를 각오했다', 2);")

# ---------- 화면: 낮, 성 안은 고려 마을, 거란 진영은 성 밖 남쪽 ----------
rep("const night = [.56, .62, .82], gl = r.gl;", "const night = [.92, .92, .97], gl = r.gl;")
rep("r.flush(this.field, cam, cv.width, cv.height, [.58, .64, .8]);", "r.flush(this.field, cam, cv.width, cv.height, [.86, .88, .93]);")
rep("    [[460, 560], [800, 520], [820, 760], [1080, 690]].forEach(([cx, cy], k) => { add(k % 2 ? 'e_tent' : 'e_yurt',", "    [[300, 2480], [700, 2560], [1100, 2500], [1450, 2420]].forEach(([cx, cy], k) => { add(k % 2 ? 'e_tent' : 'e_yurt',")
# 시작 장면 미리보기: 거란 대군(성을 향한 뒷모습)
rep("p[2] ? 'ga_b2' : 'gs_b2', p[0], p[1], 1, 1, 0, 0)", "p[2] ? 'ka_b2' : 'ks_b2', p[0], p[1], 1, 1, 0, 0)")

# ---------- 진행 ----------
cut("  intro() {", "  endIntro()", r"""  intro() {
    this.cine = { t: 0, keys: [
      { t: 0, x: 800, y: 2080, w: 1400, cap: ['거란 성종의 대군', '압록강을 건너 흥화진을 에워쌌다', '기록'] },
      { t: 3, x: 800, y: 900, w: 900, cap: ['흥화진', '압록강 방면의 요충지 · 강동 6주의 성', '기록'] },
      { t: 5.8, x: 800, y: 700, w: 760, cap: ['도순검사 양규', '항복하라는 권유를 물리치고 성을 지킨다', '기록'] },
      { t: 8.6, x: 800, y: 1300, w: 1600, cap: ['성을 지켜라', '사다리와 성문으로 몰려오는 거란군을 막아라', ''] },
      { t: 11.2 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1;
    $('skip').onclick = () => this.endIntro();
  }
""")
rep("const g = s.groups[s.mainGroup]; return g && g.alive ? [g.cx, g.cy - 300] : [800, 1300];", "return [800, 1000];")
cut("  brief1() {", "  mid() {", r"""  brief1() {
    const list = [
      { v: 'walls', m: 'walls', t: '남벽 위에 궁수를 더 올린다', p: ['사다리 오르는 적을 쏨'], c: ['성 안이 얇아짐'] },
      { v: 'gate', m: 'gate', t: '성문 안쪽을 돌과 통나무로 막는다', p: ['성문이 두 배로 버팀'], c: ['나머지는 그대로'] },
      { v: 'reserve', m: 'reserve', t: '성 안쪽에 예비대를 남긴다', p: ['뚫린 곳을 메움'], c: ['처음 성벽이 얇음'] }
    ];
    this.sheet(`<h2>흥화진 · 1010년 11월</h2><div class="sub">거란 성종이 직접 대군을 이끌고 흥화진을 에워쌌다. 도순검사 양규는 진사 정성 등과 함께 성을 지킨다.</div>
      <div class="rep">양규가 성을 굳게 지키고 항복 권유를 물리쳤다 <i class="hi">기록</i></div>
      <div class="rep">거란군 40만은 기록에 적힌 숫자 · 이 판의 병력과 공격 방향은 연출 <i class="lo">연출</i></div>
      <div class="rep"><b>양규</b>를 직접 움직인다. 화면을 끌면 이동, 적에 닿으면 자동으로 벤다. 거란군이 무너지면 이긴다. 수비군이 무너지면 진다.</div>
      <h3>결정 1 · 무엇부터 준비할까</h3>${this.opts(list)}<div class="tag">병사 1명 = 5명</div>`);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'gate', m: 'front', t: '남문 안쪽을 지킨다', p: ['성문이 뚫리면 바로 막음'], c: ['서쪽·동쪽은 멂'] },
      { v: 'west', m: 'left', t: '서문 안쪽에서 출격을 준비한다', p: ['중간에 서문 출격 가능'], c: ['남문에서 멂'] },
      { v: 'center', m: 'rear', t: '성 한가운데에서 살핀다', p: ['어디든 갈 수 있음'], c: ['처음 충돌이 늦음'] }
    ];
    this.sheet(`<h2>결정 2 · 양규는 어디에 설까</h2><div class="sub">거란군이 어디로 먼저 올지는 아직 모른다(무너진 서편 성벽이 있을 수 있다).</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.applyPre(this.d1, v); SND.bgm('battle'); SND.fx('start'); $('hud').style.display = 'block'; $('tools').style.display = 'flex'; $('log').style.display = 'flex'; $('pad').style.display = 'flex'; this.msg('거란군이 몰려온다 · 양규를 끌어 움직이세요'); });
  }
""")
cut("  mid() {", "  tick(dt) {", r"""  mid() {
    const s = this.stage, S = s.st, head = S.gateOpen ? '남문이 뚫렸습니다' : S.wallTaken ? '남벽 위를 빼앗겼습니다' : '거란군이 성벽에 붙었습니다';
    const list = [
      { v: 'counter', t: '성 안에서 일제히 반격', p: ['18초 동안 수비군이 세짐'], c: ['한 번뿐'] },
      { v: 'volley', t: '성벽 궁수 일제 사격', p: ['14초 동안 화살이 두 배'], c: ['성 안은 그대로'] },
      { v: 'sally', t: '서문을 열고 친위대 출격', p: ['거란 사기 크게 꺾음'], c: ['서문이 열린 채로 남음', '양규가 위험'] }
    ];
    this.paused = true; s.camEv = { x: 800, y: 960, until: s.t + 2 };
    this.sheet(`<h2>전령 보고 — ${head}</h2><div class="sub">수비군 ${(s.alive.e * SCALE).toLocaleString()} · 거란군 ${(s.alive.a * SCALE).toLocaleString()} · 수비군 사기 ${Math.round(s.eMor)}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
  late() {
    const s = this.stage, S = s.st, head = S.withdraw ? '거란군이 물러납니다' : s.eMor < 45 ? '수비군이 밀리고 있습니다' : '싸움이 길어지고 있습니다';
    const list = [
      { v: 'pursue', t: '성문을 열고 쫓는다', p: ['거란군을 더 벰'], c: ['성 밖에서 역습당할 수 있음'] },
      { v: 'hold', t: '성을 굳게 지킨다', p: ['수비군 보존'], c: ['물러나는 적을 놓침'] }
    ];
    this.paused = true;
    this.sheet(`<h2>전령 보고 — ${head}</h2><div class="sub">수비군 ${(s.alive.e * SCALE).toLocaleString()} · 거란군 ${(s.alive.a * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyLate(v); this.paused = false; });
  }
  report() {
    const s = this.stage, r = s.result();
    SND.bgm('story'); SND.fx(/[SAB]/.test(r.g) ? 'win' : 'lose');
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    $('hud').style.display = 'none'; $('tools').style.display = 'none'; $('log').style.display = 'none'; $('pad').style.display = 'none'; $('heroHp').style.display = 'none'; this.view.full = true;
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">${r.held ? (r.repelled ? '흥화진을 지켜 내고 거란군을 물리쳤다.' : '흥화진을 지켰다. 거란군은 아직 성 밖에 있다.') : '흥화진이 무너졌다.'}</div>
      <div class="big3"><div><b>${r.kKill.toLocaleString()}</b><small>쓰러뜨린 거란군 / ${r.kStart.toLocaleString()}</small></div><div><b>${r.dLoss.toLocaleString()}</b><small>수비군 손실 / ${r.dStart.toLocaleString()}</small></div><div><b>${Math.round(r.t)}초</b><small>걸린 시간</small></div></div>
      <div class="rep">${s.hero ? (s.hero.alive ? `양규가 직접 ${(s.hero.kills * SCALE).toLocaleString()}명을 쓰러뜨렸다.` : '양규가 앞장서다 크게 다쳤다.') : ''} 숨은 사실: 서편 성벽 ${s.hidden.breach ? '무너진 곳 있음' : '무너진 곳 없음'}.</div>
      <details><summary>판정 기준</summary><p>S: 성을 지키고 거란군을 물리침(거란 손실 55% 이상, 수비군 손실 40% 이하) · A: 성을 지키고 물리침 · B: 성을 지킴 · C: 성은 무너졌지만 거란군 40% 이상을 쓰러뜨림 · D: 그 밖.<br>수비군 사기 = 100 − 손실 비율×85 − 도주 비율×30 − 수비장 전사 20 − 남문 뚫림 8 − 남벽 상실 10 − 양규 부상 15. 거란군 사기 = 96 − 손실 비율×85 − 양규 활약(최대 18) − 출격 직후 15. 30 아래로 떨어지면 거란군이 물러난다.</p></details>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>실제 기록 보기</summary><p>1010년 거란 성종이 직접 군사를 이끌고 흥화진을 포위하자 도순검사 양규는 진사 정성 등과 함께 성을 굳게 지키며 항복 권유를 물리쳤다(한국민족문화대백과사전 「양규」). 거란군은 흥화진을 포기하고 남쪽으로 내려갔다. 성의 모양·공격 방향·병력은 게임 연출이다.</p></details>
      ${StoryScreen.nextHtml("hh1")}<button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
""")
rep("StoryScreen.show('gwakju', SND", "StoryScreen.show('hh1', SND")
open(p, 'w').write(s); print('ok', len(s))
