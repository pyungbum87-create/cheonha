# 흥화진 수성전: 화면을 위아래로 뒤집어 성이 아래, 거란군이 위(북쪽)에서 오게 함
# 규칙(시뮬레이션)은 그대로, 그리기·카메라·조작만 FY(y)=WH-y 로 바꿈
p = '/home/claude/ch1/src.html'; s = open(p).read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:90], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

rep("const HW = 160;", "const HW = 160;\nconst FY = y => WH - y; // 화면은 위아래를 뒤집어 그림(성이 아래, 거란군이 위)")
# 시체·화살: 높이를 따로 저장(뒤집어도 높이는 화면 위쪽)
rep("this.army.corpses.push([A.x[j], A.y[j] - A.h[j] * (A.lv[j] ? 1 : 0), T.corpse, dx > 0 ? 1 : -1, T.tint ? -.85 : 0]);",
    "this.army.corpses.push([A.x[j], A.y[j], T.corpse, dx > 0 ? 1 : -1, T.tint ? -.85 : 0, A.lv[j] ? A.h[j] : 0]);")
rep("sy: A.y[i] - A.h[i] - 50,", "sy: A.y[i], sh: A.h[i] + 50,", 2)

cut("  draw(stage, focus) {", "  #prop(p, S, tNow) {", r"""  draw(stage, focus) {
    const r = this.r, at = this.at, A = stage.army, cv = this.cv, S = stage.st;
    focus = [focus[0], FY(focus[1]), focus[2]];
    const want = this.full ? WW : focus[2] || Math.min(WW, 1050 * Math.max(1, innerWidth / innerHeight / .55));
    this.ww += (want - this.ww) * (this.snap ? 1 : this.fast ? .12 : .06);
    const z = cv.width / this.ww, vw = cv.width / z, vh = cv.height / z;
    let cx = focus[0] - vw / 2, cy = focus[1] - vh * .5; cx = clamp(cx, 0, Math.max(0, WW - vw)); cy = clamp(cy, -40, WH - vh); if (vh > WH) cy = (WH - vh) / 2;
    const k = this.snap ? 1 : this.fast ? .14 : .07; this.cam.x += (cx - this.cam.x) * k; this.cam.y += (cy - this.cam.y) * k; this.snap = false;
    if (stage.shake > .3) { this.cam.x += (Math.random() - .5) * stage.shake * 2; this.cam.y += (Math.random() - .5) * stage.shake * 2; stage.shake *= .86; }
    const cam = { x: this.cam.x, y: this.cam.y, z }, x0 = cam.x - 160, x1 = cam.x + vw + 160, y0 = cam.y - 80, y1 = cam.y + vh + 260, vis = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
    // 아래쪽 성벽(바깥 면) 바로 뒤에서 싸우는 병사가 있으면 그 벽 구간만 반투명
    if (stage.phase === 'battle') { const B = this.cutBins || (this.cutBins = new Float32Array(32)); B.fill(0); for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.lv[i] && A.y[i] < CASTLE.yN + 230 && A.y[i] > CASTLE.yN + 15 && A.mv[i] + A.st[i] > 0) B[clamp(A.x[i] / 60 | 0, 0, 31)]++; const H0 = stage.hero; if (H0 && H0.alive && H0.y < CASTLE.yN + 230 && H0.y > CASTLE.yN + 15) B[clamp(H0.x / 60 | 0, 0, 31)] += 20; }
    this.cz = z; const night = [.92, .92, .97], gl = r.gl; gl.clearColor(.03, .04, .06, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    r.push(-200, -200, WW + 400, WH + 400, 0, 0, 1, 0, 0, 0, (WW + 400) / 760, (WH + 400) / 760, 0, 1); r.flush(this.field, cam, cv.width, cv.height, [.86, .88, .93]);
    { const f = at.f.white; r.push(CASTLE.x0, FY(CASTLE.yS), CASTLE.x1 - CASTLE.x0, CASTLE.yS - CASTLE.yN, 0, 0, 1, 0, f.u0 + .001, f.v0 + .001, f.u1 - .001, f.v1 - .001, 0, .0); }
    for (const [n, x, y, s] of this.decor) if (vis(x, y)) at.draw(r, n, x, y, s, 1, 0, 0, .6);
    for (const [x, y, n, f, tn, h] of A.corpses) { const yy = FY(y) - (h || 0); if (vis(x, yy)) at.draw(r, n, x, yy, 1, f, 0, tn, .9); }
    for (const a of stage.arrows) if (a.done) { const x = a.tx, y = FY(a.ty) - (a.th || 0); if (vis(x, y)) at.draw(r, 'arrow', x, y, .7, 1, -1.25, a.team === 0 ? -.8 : 0, Math.max(0, 1 - (a.t - a.T) / 2.5)); }
    for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.gone[i] && !A.lv[i] && !A.cl[i]) { const yy = FY(A.ry[i]); if (vis(A.x[i], yy)) at.draw(r, 'shadow', A.rx[i], yy, TYPES[A.type[i]].r / 16, 1, 0, 0, A.type[i] === T_CIV ? .25 : .55); }
    // 세워진 것: 화면 아래쪽일수록 나중에(앞에) 그림
    const list = [];
    for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.gone[i]) { const y = FY(A.y[i]), h = A.h[i]; if (vis(A.x[i], y - h)) list.push([A.lv[i] || A.cl[i] === 1 || A.cl[i] === 4 ? this.#wallKey(A, i) : y, i]); }
    const H = stage.hero; if (H && H.alive && vis(H.x, FY(H.y))) list.push([FY(H.y), 300000]);
    if (stage.phase !== 'battle') for (let k = 0; k < stage.preview.length; k++) { const p = stage.preview[k]; if (vis(p[0], FY(p[1]))) list.push([FY(p[1]), 100000 + k]); }
    for (let k = 0; k < this.props.length; k++) { const p = this.props[k]; if (p.dyn && !p.dyn(stage)) continue; if (vis(p.x, p.y - (p.lift || 0))) list.push([p.key, -1 - k]); }
    for (let k = 0; k < stage.ladders.length; k++) { const L = stage.ladders[k]; if (L.up) list.push([L.wl === WL.S ? FY(CASTLE.yS) - 4 : FY(L.fy) + 30, -100000 - k]); }
    list.sort((a, b) => a[0] - b[0]);
    const tNow = performance.now() / 1000;
    for (const [, i] of list) {
      if (i <= -100000) { const L = stage.ladders[-100000 - i]; if (L.wl === WL.S) at.draw(r, 'ladder', L.fx, FY(CASTLE.yS) - 8, 1); else at.draw(r, 'ladder', L.fx, FY(L.fy), 1, 1, L.wl === WL.E ? -.36 : .36); continue; }
      if (i < 0) { this.#prop(this.props[-1 - i], S, tNow); continue; }
      if (i === 300000) { const d0 = H.dir; H.dir = (8 - d0) % 8; const [nm, fx] = H.frame(at); H.dir = d0; const hy0 = FY(H.y); at.draw(r, 'shadow', H.x, hy0, 2.2, 1, 0, 0, .7); if (H.chargeT > 0) at.draw(r, 'dust', H.x - H.vx * .08, hy0 + 4, 1.6, 1, 0, 0, .5); const hx = H.facing[0], hy = -H.facing[1], at0 = H.atkT, wind = at0 >= 0 && at0 < .17, strike = at0 >= .17 && at0 < .42, ls = wind ? -6 * Math.sin(at0 / .17 * Math.PI / 2) : strike ? 18 * Math.sin((at0 - .17) / .25 * Math.PI) : 0;
        at.draw(r, nm, H.x + hx * ls, hy0 + hy * ls * .7, .78, fx, 0, H.fl);
        if (strike) { const u = (at0 - .17) / .25, ang = Math.atan2(hy, hx) + (u - .5) * .9 * (hx >= 0 ? 1 : -1); at.draw(r, 'slash', H.x + hx * 24, hy0 - 46 + hy * 16, 1.15 + u * .5, 1, ang, 0, Math.max(0, 1 - u * 1.1)); }
        continue; }
      if (i >= 100000) { const p = stage.preview[i - 100000]; at.draw(r, p[2] ? 'ka_f2' : 'ks_f2', p[0], FY(p[1]), 1, 1, 0, 0); continue; }
      const T = TYPES[A.type[i]], fr = T.fr; let nm, ns = 0;
      if (A.sleep[i]) { if (fr.back) { nm = fr.back[1]; ns = 1; } else nm = fr.sleep ? fr.sleep[0] : fr.idle[0]; } // 경계 전: 적이 오는 위쪽(북)을 보고 서 있음
      else if (A.st[i] === 3) nm = fr.hit[0]; else if (A.st[i] === 4) nm = fr.atk[fr.atk.length > 1 && A.stT[i] < .13 ? 1 : 0]; else if (A.st[i] === 6) nm = fr.draw[0];
      else { const vf = A.vd[i] === 1 ? fr.front : A.vd[i] === 2 ? fr.back : null; nm = A.wk[i] ? (vf || fr.walk)[(A.anim[i] * (fr.walk.length > 2 ? 7 : 3.5) | 0) % fr.walk.length] : vf ? vf[1] : fr.idle[0]; if (vf) ns = 1; }
      if (T.alt && i % 2) nm = nm.replace(T.alt[0], T.alt[1]);
      const walk = A.wk[i] && A.st[i] === 0, bob = walk ? -Math.abs(Math.sin(A.anim[i] * 7)) * 2 : 0;
      const rot = A.sleep[i] && !A.lv[i] ? (i % 2 ? 1.3 : -1.3) * .9 : A.lean[i] + (walk ? Math.sin(A.anim[i] * 7) * .03 : 0) + (A.cl[i] === 4 ? 1.2 : 0);
      const yy = FY(A.ry[i]) - A.h[i];
      if (A.lv[i] && !A.cl[i]) at.draw(r, 'shadow', A.rx[i], yy, TYPES[A.type[i]].r / 16, 1, 0, 0, .45);
      const fl = A.fl[i] > 0 ? A.fl[i] : T.tint ? -.85 : 0;
      at.draw(r, nm, A.rx[i], yy + bob, i === stage.cmd ? 1.15 : 1, ns ? 1 : A.face[i] === T.face ? 1 : -1, rot, fl);
    }
    for (const a of stage.arrows) if (!a.done) { const u = a.t / a.T, sy = FY(a.sy) - (a.sh || 0), ex = a.tx, ey = FY(a.ty) - (a.th || 0), arc = Math.min(160, Math.hypot(ex - a.sx, ey - sy) * .35), pos = v => [a.sx + (ex - a.sx) * v, sy + (ey - sy) * v - Math.sin(v * Math.PI) * arc], [x, y] = pos(u); if (vis(x, y)) { const [x2, y2] = pos(u + .02); at.draw(r, 'arrow', x, y, 1, 1, Math.atan2(y2 - y, x2 - x), a.team === 0 ? -.8 : 0); } }
    if (!S.cmdDead && A.alive[stage.cmd] && vis(A.x[stage.cmd], FY(A.y[stage.cmd]))) at.draw(r, 'ring', A.x[stage.cmd], FY(A.y[stage.cmd]), .7, 1, 0, 0, .35);
    if (H && H.alive) { at.draw(r, 'ring', H.x, FY(H.y), .55, 1, 0, -.9, .5); if (H.skT > 0) at.draw(r, 'ring', H.x, FY(H.y), 1.6 + Math.sin(stage.t * 6) * .12, 1, 0, -.9, .35); }
    r.flush(at.tex, cam, cv.width, cv.height, night);
    for (const [x, y, s] of this.lights) if (vis(x, y)) at.draw(r, 'glow', x, y - 30, s * .8 * (1 + Math.sin(tNow * 9 + x) * .05), 1, 0, 0, .38);
    if (S.decoy) for (let k = 0; k < 8; k++) at.draw(r, 'glow', 640 + k * 45, FY(1180), .6, 1, 0, 0, .5);
    if (S.ram) at.draw(r, 'glow', 800, FY(1040) - HW * .5, .9 + Math.sin(tNow * 14) * .15, 1, 0, 0, .35);
    r.flush(at.tex, cam, cv.width, cv.height, [1, 1, 1], true);
    this.#pings(stage, cam);
  }
  // 성벽 위·사다리 위 병사의 정렬 키: 위쪽 성벽(공격받는 벽, 안쪽 면)은 벽 그림보다 뒤에, 아래쪽 성벽은 벽 그림 앞에
  #wallKey(A, i) { const wl = A.lv[i] ? A.wl[i] : A.clWl[i]; if (A.cl[i] === 4) return FY(A.y[i]) + 60; if (wl === WL.S) return A.lv[i] ? FY(CASTLE.yS) + 40 + (CASTLE.yS - A.y[i]) : FY(A.y[i]) - 10; return wl === WL.N ? FY(CASTLE.yN) + 40 + (CASTLE.yN - A.y[i]) : FY(A.y[i]) + 30; }
""")
rep("const sx = (p.x - cam.x) * z, sy = (p.y - 70 - cam.y) * z;", "const sx = (p.x - cam.x) * z, sy = (FY(p.y) - 70 - cam.y) * z;")

cut("  buildScene(stage) {", "/* ---------- 결정 카드", r"""  buildScene(stage) {
    const P = this.props = [], D = this.decor = [], L = this.lights = [], H = stage.hidden;
    const add = (n, x, y, key, o = {}) => P.push(Object.assign({ n, x, y, key }, o));
    const yT = FY(CASTLE.yS), yB = FY(CASTLE.yN); // 화면 위쪽 성벽(공격받는 벽) / 아래쪽 성벽
    // 위쪽 성벽: 안쪽 면이 보임(무너진 곳은 돌무더기). 성 밖 바로 앞 땅은 벽에 가려짐
    const fT = yT + 20, seg = (a, b, nm, key, extra = {}, fy = fT) => { const len = b - a, n = Math.max(1, Math.round(len / 303)), w = len / n; for (let k = 0; k < n; k++) add(nm, a + w * (k + .5), fy, key, Object.assign({ sx: w / 303 * 1.005 }, extra)); };
    const sx0 = CASTLE.x0 - 20, sx1 = CASTLE.x1 + 20;
    if (H.breach) { seg(sx0, 400, 'wn', fT); seg(470, 655, 'wn', fT); add('rub0', 435, yT + 10, yT + 30, { s: .5 }); add('rub1', 435, yT - 30, yT - 10, { s: .45 }); }
    else seg(sx0, 655, 'wn', fT);
    seg(945, sx1, 'wn', fT);
    add('gs', 800, fT, fT, { sx: 1, lift: 230 });
    add('stair', 560, fT + 2, fT + 4); add('stair', 1060, fT + 2, fT + 4, { flip: -1 });
    // 아래쪽 성벽(바깥 면) + 뒷문
    const fB = yB + 20; seg(sx0, 698, 'fw', fB, { cut: 1 }, fB); seg(902, sx1, 'fw', fB, { cut: 1 }, fB);
    add('fg1', 800, fB, fB, { sx: .7, sy: .8, cut: 1 });
    // 동·서벽: 세로 성벽 + 문루
    const vseg = (x, s0, s1, flip) => { const n = Math.max(1, Math.round((s1 - s0) / 280)), h = (s1 - s0) / n; for (let k = 0; k < n; k++) { const yb = s0 + h * (k + 1); add('vw', x, yb, yb + HW, { sx: 1, sy: h / 280 * 1.02, flip }); } };
    const gTop = c => FY(c) + 20 - 257, gBot = c => FY(c) + 20 + 103, top = yT - HW, bot = yB - HW;
    vseg(CASTLE.x0, top, gTop(680), 1); vseg(CASTLE.x0, gBot(680), bot, 1); vseg(CASTLE.x1, top, gTop(720), -1); vseg(CASTLE.x1, gBot(720), bot, -1);
    add('vgW', CASTLE.x0, FY(680) + 20, FY(680) + 80, { sx: 1, flip: 1 }); add('vgE', CASTLE.x1, FY(720) + 20, FY(720) + 80, { sx: 1, flip: -1 });
    [[CASTLE.x0, yT + 24], [CASTLE.x1, yT + 24], [CASTLE.x0, yB + 24], [CASTLE.x1, yB + 24]].forEach(([x, y]) => add('fct', x, y, y + 2, { s: .9 }));
    // 성 안 마을, 거란 진영(위쪽)
    const S = (x, y, n, o = {}) => add(n, x, FY(y), FY(y), o);
    S(800, 900, 'e_hall', { s: .95 });
    [[420, 920, 0], [600, 935, 1], [1010, 930, 0], [1180, 945, 1], [360, 540, 1], [1250, 860, 0], [560, 685, 0], [1220, 460, 1]].forEach(([x, y, k], n) => S(x, y, 'e_house' + k, { s: .8 + (n % 3) * .06, flip: n % 2 ? -1 : 1 }));
    S(330, 780, 'e_store', { s: .75 }); S(690, 440, 'e_cart', { s: .7 }); S(1090, 820, 'e_cart', { s: .65, flip: -1 });
    [[300, 2480], [700, 2560], [1100, 2500], [1450, 2420]].forEach(([cx, cy], k) => { S(cx + (k % 2 ? 150 : -170), cy + 60, k % 2 ? 'e_tent' : 'e_yurt', { s: .7 }); S(cx, cy - 10, 'e_fire', { s: .55 }); S(cx + (k % 2 ? -150 : 160), cy - 40, 'e_rack', { s: .5, flip: k % 2 ? -1 : 1 }); L.push([cx, FY(cy - 10), 1.3]); });
    const tree = (x, y) => { const r = Math.random(), n = r < .45 ? 'e_pine0' : r < .85 ? 'e_pine1' : 'e_bare'; S(x, y, n, { s: .7 + Math.random() * .35, flip: Math.random() < .5 ? -1 : 1 }); };
    for (let k = 0; k < 22; k++) tree(1380 + Math.random() * 220, 1250 + Math.random() * 600);
    for (let k = 0; k < 9; k++) tree(50 + Math.random() * 150, 1150 + Math.random() * 900);
    for (let k = 0; k < 10; k++) tree(1390 + Math.random() * 190, 60 + Math.random() * 260);
    for (let k = 0; k < 6; k++) tree(40 + Math.random() * 170, 80 + Math.random() * 300);
    D.push(['stream', 210, FY(1500), 1]); D.push(['stream', 260, FY(1960), 1]);
    // 횃불: 성벽 위와 성 안
    [[690, yT - HW + 10], [910, yT - HW + 10], [500, yT - HW + 10], [1150, yT - HW + 10], [800, FY(470)], [470, FY(560)], [1130, FY(560)], [800, yB + 40 - HW - 20], [CASTLE.x0 - 96, FY(600)], [CASTLE.x1 + 96, FY(640)], [CASTLE.x0, yT + 140 - HW], [CASTLE.x1, yT + 120 - HW]].forEach(([x, y]) => { L.push([x, y, 1.1]); add('torch', x, y, y + HW + 60, { s: 1 }); });
  }
}

""")
# 조작: 화면 위 = 북(시뮬레이션 y 감소)
rep("const [mx, my] = this.ctl.move(); H.mx = mx; H.my = my;", "const [mx, my] = this.ctl.move(); H.mx = mx; H.my = -my;")
# 결정 카드 지도: 위아래 뒤집기 + 빠진 그림 추가
rep("  const svg = s => `<svg viewBox=\"0 0 58 58\" aria-hidden=\"true\">${defs('#5fb3a6')}${defs('#d9b25a')}${box}${s}</svg>`;",
    "  const svg = s => `<svg viewBox=\"0 0 58 58\" aria-hidden=\"true\">${defs('#5fb3a6')}${defs('#d9b25a')}<g transform=\"translate(0 58) scale(1 -1)\">${box}${s}</g></svg>`;")
rep("    gather: svg(", "    walls: svg('<rect x=\"13\" y=\"35\" width=\"32\" height=\"3\" fill=\"#5fb3a6\"/>' + ar('M29 54 L29 42', '#d9604f')),\n    gate: svg('<rect x=\"24\" y=\"31\" width=\"10\" height=\"5\" fill=\"#5fb3a6\"/>' + ar('M29 54 L29 42', '#d9604f')),\n    reserve: svg('<circle cx=\"29\" cy=\"22\" r=\"5\" fill=\"#5fb3a6\"/>' + ar('M29 54 L29 42', '#d9604f')),\n    gather: svg(")
# 글: 공격받는 벽이 위쪽(북)으로 보이므로 남↔북을 바꿈(이야기 표 CAMPAIGN 아래 본문만)
i = s.index('class StoryScreen'); head, body = s[:i], s[i:]
for a, b in [('남벽', '\0A'), ('북벽', '남벽'), ('\0A', '북벽'), ('남문', '\0B'), ('북문', '남문'), ('\0B', '북문')]: body = body.replace(a, b)
s = head + body
open(p, 'w').write(s); print('ok')
