# 구주대첩 전투 손맛 보강: 관통 돌격, 적장 돌진 사건, 내려치기 준비 동작, 눈먼지, 꽂힌 화살, 창병 버티기 자리, 저화질 버튼
p = '/home/claude/guju/src.html'; s = open(p).read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:90], s.count(a)); s = s.replace(a, b)

# ---- 병종: 거란 도끼 호위병(내려치기) + 장수·도끼병 내려치기 표시 ----
rep("atk: ['kc_a1', 'kc_a2'], hit: ['kc_hit'] }, corpse: 'kc_dead' }\n];",
    "atk: ['kc_a1', 'kc_a2'], hit: ['kc_hit'] }, corpse: 'kc_dead', smash: true, knock: 560 },\n"
    "  { key: 'kaxe', team: 1, hp: 24, speed: 64, reach: 40, dmg: 2.4, cd: 1.6, mass: 1.8, r: 17, face: 1, smash: true, knock: 220, fr: { idle: ['kx_w2'], walk: ['kx_w1', 'kx_w2', 'kx_w3', 'kx_w4'], front: ['kx_f1', 'kx_f2', 'kx_f3', 'kx_f4'], back: ['kx_b1', 'kx_b2', 'kx_b3', 'kx_b4'], atk: ['kx_a1', 'kx_a2'], hit: ['kx_hit'] }, corpse: 'kx_dead' }\n];")
rep("T_KARC = 5, T_KGEN = 6;", "T_KARC = 5, T_KGEN = 6, T_KAXE = 7;")
# 장수 그림은 기존 행에서 smash 붙이기(위 교체로 kgen에 smash 들어감)
rep("spd: F(), vd: U(),", "spd: F(), vd: U(), chs: F(), cT: F(),")

# ---- 관통 돌격: 돌격 중 기병은 반경 36 안 적을 밀치며 지나가고, 칠 때마다 속도 ×0.9(최저 140) ----
rep("if (T.cav && g.mode === 'charge' && !A.flee[i]) sp *= 1.25;",
    "if (T.cav && (g.mode === 'charge' || (g.guard && this.hero && this.hero.chargeT > 0)) && !A.flee[i]) { if (!(A.chs[i] > 0)) A.chs[i] = 1; A.cT[i] = .6; sp = Math.max(140, sp * 1.25 * A.chs[i]); } else if ((A.cT[i] -= dt) <= 0) A.chs[i] = 0;")
rep("    this.#events(); this.#arrows(dt); this.#morale(dt);",
    "    this.#pierce(); this.#fx(dt); this.#events(); this.#arrows(dt); this.#morale(dt);")
rep("  #heroKill() {", r"""  // 관통 돌격: 달리는 기병 한 기 한 기가 앞을 막는 적을 밀쳐 내며 뚫고 나감
  #pierce() {
    const A = this.army, G = A.grid;
    for (let i = 0; i < A.n; i++) {
      if (!A.alive[i] || !(A.chs[i] > 0) || A.flee[i] || A.spd[i] < 120) continue; const T = TYPES[A.type[i]];
      const vx = A.x[i] - A.ox[i], vy = A.y[i] - A.oy[i], v = Math.hypot(vx, vy) || 1;
      G.each(A.x[i], A.y[i], 40, j => {
        if (j === i || !A.alive[j] || A.inv[j] > this.t || TYPES[A.type[j]].team === T.team) return; const dx = A.x[j] - A.x[i], dy = A.y[j] - A.y[i], d = Math.hypot(dx, dy); if (d > 36 || d === 0) return;
        if (dx * vx + dy * vy < 0) return; // 뒤쪽은 치지 않음
        A.inv[j] = this.t + .4; const Tj = TYPES[A.type[j]], side = (dx * vy - dy * vx) > 0 ? 1 : -1; // 진행 방향 옆으로 밀어 길을 냄
        const px = (-vy / v) * side * .7 + (vx / v) * .3, py = (vx / v) * side * .7 + (vy / v) * .3;
        this.#damage(j, T.dmg * 1.1 * BATTLE_PACE, A.x[i] - px * 50, A.y[i] - py * 50, 320, i);
        A.chs[i] = Math.max(.75, A.chs[i] * .9); this.dust(A.x[j], A.y[j], 1);
      });
    }
  }
  // 먼지·꽂힌 화살(바닥에 남는 흔적)
  dust(x, y, n = 1, big = false) { if (this.lowFx) return; const D = this.dusts || (this.dusts = []); for (let k = 0; k < n; k++) { if (D.length > 500) D.shift(); D.push({ x: x + (Math.random() - .5) * 20, y: y + (Math.random() - .5) * 10, t: 0, T: big ? 1.1 : .8 + Math.random() * .4, s: big ? 1.6 + Math.random() : .6 + Math.random() * .5, vx: (Math.random() - .5) * (big ? 80 : 30), vy: -10 - Math.random() * 20 }); } }
  #fx(dt) {
    const A = this.army; if (this.dusts) { for (const d of this.dusts) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; } this.dusts = this.dusts.filter(d => d.t < d.T); }
    if (this.lowFx) return; this.dt0 = (this.dt0 || 0) + dt; if (this.dt0 < .1) return; this.dt0 = 0;
    for (let i = 0; i < A.n; i++) if (A.alive[i] && TYPES[A.type[i]].cav && A.spd[i] > 110 && Math.random() < A.spd[i] / 600) this.dust(A.ox[i], A.oy[i] + 4, 1);
  }
  #heroKill() {""")

# ---- 내려치기: 준비(도끼를 들어 올림) → 0.25초 내려침, 앞쪽 반경 안 적 전부 + 흔들림·먼지 ----
rep("      if (A.st[i] === 3 || A.st[i] === 4 || A.st[i] === 6) { if ((A.stT[i] -= dt) <= 0) { if (A.st[i] === 6) this.#shoot(i); A.st[i] = 0; } }",
    "      if (A.st[i] === 7) { if ((A.stT[i] -= dt) <= 0) { this.#smash(i, T); A.st[i] = 4; A.stT[i] = .25; } }\n"
    "      else if (A.st[i] === 3 || A.st[i] === 4 || A.st[i] === 6) { if ((A.stT[i] -= dt) <= 0) { if (A.st[i] === 6) this.#shoot(i); A.st[i] = 0; } }")
rep("if (A.cd[i] <= 0) { A.cd[i] = T.cd * (.8 + Math.random() * .4); A.st[i] = 4; A.stT[i] = .25; this.#hit(i, tj, T); } return [0, 0, false]; }",
    "if (A.cd[i] <= 0) { A.cd[i] = T.cd * (.8 + Math.random() * .4); if (T.smash) { A.st[i] = 7; A.stT[i] = i === this.cmd ? .55 : .45; A.sdx[i] = dx / (d || 1); A.sdy[i] = dy / (d || 1); } else { A.st[i] = 4; A.stT[i] = .25; this.#hit(i, tj, T); } } return [0, 0, false]; }")
rep("chs: F(), cT: F(),", "chs: F(), cT: F(), sdx: F(), sdy: F(),")
rep("  #hit(i, j, T) {", r"""  #smash(i, T) {
    const A = this.army, R = T.reach + 16, fx = A.sdx[i], fy = A.sdy[i], cx = A.x[i] + fx * R * .5, cy = A.y[i] + fy * R * .5; let n = 0;
    A.grid.each(cx, cy, R, j => { if (!A.alive[j] || TYPES[A.type[j]].team === T.team || TYPES[A.type[j]].civ) return; const dx = A.x[j] - A.x[i], dy = A.y[j] - A.y[i], d = Math.hypot(dx, dy); if (d > R || dx * fx + dy * fy < -4) return; n++; this.#damage(j, T.dmg * (this.st.surpriseT > this.t ? .55 : 1) * BATTLE_PACE * 1.3, A.x[i], A.y[i], T.knock || 220, i); });
    const h = this.hero; if (h && h.alive && Math.hypot(h.x - cx, h.y - cy) < R + 10) this.heroHurt(T.dmg * 1.6);
    this.dust(cx, cy, 6, true); this.shake = Math.max(this.shake || 0, i === this.cmd ? 6 : 4); this.sfx(n ? 'hitCav' : 'swing', A.x[i], A.y[i]);
  }
  #hit(i, j, T) {""")

# ---- 꽂힌 화살 ----
rep("if (hit >= 0 && Math.random() < p) this.#damage(hit, 4, a.sx, a.sy, 40, -1); }",
    "if (hit >= 0 && Math.random() < p) this.#damage(hit, 4, a.sx, a.sy, 40, -1); else if (!this.lowFx) { const K = this.stuck || (this.stuck = []); if (K.length > 1400) K.shift(); K.push([a.tx, a.ty, -1.3 + (Math.random() - .5) * .5]); } }")

# ---- 적장 돌진 사건 ----
rep("  // 무리 단위 판단:", r"""  // 적장 돌진: 거란 장수 1 + 도끼 호위 20이 고려 진형을 가르며 곧장 내려옴
  #bossCharge() {
    const g = this.group(1, { name: '거란 맹장 돌진대', boss: true }); this.bossG = g; const x = 1500, y = 700;
    this.boss = this.army.add(T_KGEN, x, y, g); this.groups[g].members.push(this.boss); this.army.hp[this.boss] = 150;
    for (let k = 0; k < 20; k++) { const ox = ((k % 5) - 2) * 34, oy = -60 - (k / 5 | 0) * 30; const i = this.army.add(T_KAXE, x + ox, y + oy, g, ox, oy); if (i >= 0) this.groups[g].members.push(i); }
    this.n0[1] += 21; this.st.bossT = this.t; this.ev('거란 맹장이 도끼 호위병을 이끌고 고려 진형 한가운데로 달려들었다', 3); this.ping(x, y, '적장 돌진!', 'r', true); this.sfx('alarm'); this.sfx('ram'); this.sfx('charge');
  }
  wantsBoss() { return this.st.bossT && !this.dec.boss && this.t - this.st.bossT > 1.5; }
  applyBoss(c) { this.dec.boss = c; const S = this.st; if (c === 'block') { S.bossBlock = true; if (this.gK != null) this.order(this.gK, 'charge'); const h = this.hero; if (h && !h.commander) this.ping(h.x, h.y, '적장을 막아라', 't'); this.ev('김종현 기병에게 적장을 막게 했다', 2); } else { S.hold = true; S.bossHold = this.t; this.ev('본진에 창을 세우고 버티게 했다', 2); this.ping(1500, 2200, '창을 세워라', 't'); } }
  // 무리 단위 판단:""")
rep("    if (!E.gr && this.t > 70) {", "    if (!E.boss && this.t > 95 && !S.kRouted) { E.boss = 1; this.#bossCharge(); }\n    if (!E.gr && this.t > 70) {")
rep("      } else if (g === this.groups[this.kG]) {", "      } else if (g.boss) { const tgt = this.groups[this.gC]; if (tgt && tgt.alive) { g.gx = tgt.cx; g.gy = tgt.cy; } else { const f = this.#nearestFoe(g.cx, g.cy, 1); if (f) { g.gx = f[0]; g.gy = f[1]; } }\n        if (!this.st.bossIn && tgt && Math.hypot(g.cx - tgt.cx, g.cy - tgt.cy) < 120) { this.st.bossIn = true; this.ev('적장이 고려 중군 한가운데를 갈랐다', 3); this.ping(g.cx, g.cy, '중군이 갈라졌다', 'r', true); }\n      } else if (g === this.groups[this.kG]) {")
# 적장 쓰러짐/돌파 → 사기
rep("if (j === this.cmd) { this.st.cmdDead = true;", "if (j === this.boss && !this.st.bossDead) { this.st.bossDead = true; this.ev('돌진해 온 거란 맹장을 쓰러뜨렸다', 3); this.ping(A.x[j], A.y[j], '적장 쓰러짐', 't', true); }\n      if (j === this.cmd) { this.st.cmdDead = true;")
rep("- (S.wind ? 10 : 0) - Math.min(15, hk * .1);", "- (S.wind ? 10 : 0) - Math.min(15, hk * .1) - (S.bossDead ? 12 : 0) + (S.bossIn && !S.bossDead ? 6 : 0);")
rep("const mg = 100 - 80 * lg - 20 * fg + (S.flank ? 6 : 0) - (S.heroDown ? 15 : 0);", "const mg = 100 - 80 * lg - 20 * fg + (S.flank ? 6 : 0) - (S.heroDown ? 15 : 0) - (S.bossIn && !S.bossDead ? 10 : 0) + (S.bossDead ? 6 : 0);")
# 장수 곁 버티기: 버텨라 명령 동안 창병은 맹장 내려치기에 덜 밀림
rep("if (Tj.brace && T.cav && !A.mv[j] && S.hold) dmg *= .8;", "if (Tj.brace && T.cav && !A.mv[j] && S.hold) dmg *= .8; if (Tj.brace && S.bossHold && this.t - S.bossHold < 20) dmg *= .75;")

# ---- 그리기: 준비 동작, 창병 버티기(그림 있으면), 적장 붉은 고리, 먼지, 꽂힌 화살, 그림자(저화질 끔) ----
rep("      if (A.st[i] === 3) nm = fr.hit[0]; else if (A.st[i] === 4) nm = fr.atk[fr.atk.length > 1 && A.stT[i] < .13 ? 1 : 0];",
    "      if (A.st[i] === 7) nm = fr.atk[0]; else if (A.st[i] === 3) nm = fr.hit[0]; else if (A.st[i] === 4) nm = fr.atk[T.smash ? fr.atk.length - 1 : fr.atk.length > 1 && A.stT[i] < .13 ? 1 : 0];")
rep("    for (const [x, y, n, f] of A.corpses) if (vis(x, y)) at.draw(r, n, x, y, 1, f, 0, 0, .9);",
    "    for (const [x, y, n, f] of A.corpses) if (vis(x, y)) at.draw(r, n, x, y, 1, f, 0, 0, .9);\n"
    "    if (stage.stuck && !stage.lowFx) for (const [x, y, rt] of stage.stuck) if (vis(x, y)) at.draw(r, 'arrow', x, y, .7, 1, rt, 0, .85);\n"
    "    if (stage.boss != null && A.alive[stage.boss]) { const bx = A.rx[stage.boss], by = A.ry[stage.boss]; if (vis(bx, by)) at.draw(r, 'ring', bx, by, 1.1, 1, 0, 0, .55 + Math.sin(stage.t * 5) * .15); }")
rep("    for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.gone[i] && vis(A.x[i], A.y[i])) at.draw(r, 'shadow',", "    if (!stage.lowFx) for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.gone[i] && vis(A.x[i], A.y[i])) at.draw(r, 'shadow',")
rep("    for (const a of stage.arrows) if (!a.done) {", "    if (stage.dusts) for (const d of stage.dusts) if (vis(d.x, d.y)) at.draw(r, 'dust', d.x, d.y - 8, d.s * (1 + d.t), 1, 0, .7, Math.max(0, .55 * (1 - d.t / d.T)));\n    for (const a of stage.arrows) if (!a.done) {")
# 창병 버티기 자세: 그림이 있으면(gs_brace) 기병이 가까울 때 사용
rep("nm = A.wk[i] ? (vf || fr.walk)", "nm = (T.brace && at.f.gs_brace && !A.wk[i] && stage.braceNear(i)) ? 'gs_brace' : A.wk[i] ? (vf || fr.walk)")
rep("  wantsMid() {", "  braceNear(i) { const A = this.army; let c = false; A.grid.each(A.x[i], A.y[i], 160, j => { if (!c && A.alive[j] && TYPES[A.type[j]].cav && TYPES[A.type[j]].team === 1) c = true; }); return c; }\n  wantsMid() {")

# ---- 결정: 적장 돌진 ----
rep("      if (s.wantsMid()) this.mid(); else if (s.wantsLate()) this.late();", "      if (s.wantsBoss()) this.bossSheet(); else if (s.wantsMid()) this.mid(); else if (s.wantsLate()) this.late();")
rep("  late() {", r"""  bossSheet() {
    const s = this.stage, list = [
      { v: 'block', t: this.role === 'cmd' ? '김종현 기병으로 막는다' : '김종현이 직접 막으러 간다', p: ['적장을 쓰러뜨리면 거란 사기↓↓'], c: ['기병이 다른 곳을 비움'] },
      { v: 'hold', t: '본진이 창을 세우고 버틴다', p: ['20초 동안 창병이 덜 밀림'], c: ['적장이 중군까지 닿을 수 있음'] }];
    this.paused = true; s.camEv = { x: s.army.x[s.boss], y: s.army.y[s.boss], until: s.t + 2 };
    this.sheet(`<h2>전령 보고 — 거란 맹장이 돌진해 옵니다</h2><div class="sub">도끼 호위병 2,000을 이끌고 고려 중군으로 곧장 내려온다. 발밑의 붉은 고리가 적장이다.</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyBoss(v); this.paused = false; });
  }
  late() {""")
rep("const T_INF = 0,", "const T_INF = 0,")
# ---- 저화질 버튼 ----
rep('<button id="sndBtn">소리</button></div>', '<button id="sndBtn">소리</button><button id="lowBtn">고화질</button></div>')
rep("  $('bSpd').onclick =", "  const lb = $('lowBtn'); lb.onclick = () => { game.lowFx = !game.lowFx; game.stage.lowFx = game.lowFx; lb.textContent = game.lowFx ? '저화질' : '고화질'; };\n  $('bSpd').onclick =")
rep("this.stage.sfx = (k, x, y) => this.sfx(k, x, y);", "this.stage.sfx = (k, x, y) => this.sfx(k, x, y); this.stage.lowFx = !!this.lowFx;")
open(p, 'w').write(s); print('ok')
