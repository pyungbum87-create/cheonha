# 외전 「보급대를 끊어라」(1010 겨울, 연출): 삼교천 코드로 밤에 거란 보급 행렬을 매복해 수레를 불태우는 작은 싸움
import shutil, os, re
src = '/home/claude/ch5'; dst = '/home/claude/bogeup'
if not os.path.exists(dst):
    os.makedirs(dst); [shutil.copytree(f'{src}/{d}', f'{dst}/{d}') for d in ('img', 'snd')]; shutil.copy(f'{src}/build.py', dst); shutil.copy(f'{src}/atlas.json', dst)
s = open(src + '/src.html').read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

s = re.sub(r'<title>[^<]*</title>', '<title>외전 · 보급대를 끊어라</title>', s, count=1)
s = re.sub(r'<meta name="claude:search" content="[^"]*"', '<meta name="claude:search" content="거란 2차 침입 때를 배경으로 밤에 거란 보급 행렬을 매복해 수레를 불태우는 작은 싸움(외전, 게임 창작)"', s, count=1)
rep('const WW = 2000, WH = 3600, SCALE = 50;', 'const WW = 2000, WH = 3600, SCALE = 10;')
rep("let STREAM_Y = 1500; // 삼교천(둑을 터뜨리면 물이 넘침)", "let STREAM_Y = -9999;")
rep('<button id="bDam" class="dam">둑 터뜨리기</button>', '')
rep("  flood() {", "  flood() { return 0; }\n  floodOld() {")
rep("if (S.damT == null && this.t > 115) this.breakDam(true);", "")
rep("    if (T.team === 0 && !S.flooded) dmg *= .7;", "")
rep("{ const f = stage.flood(); if (f > 0) {", "{ const f = 0; if (f > 0) {")
rep("    if (s.flood() > .2 && s.st.damT > s.t - 4) return [roadX(STREAM_Y), STREAM_Y, 1500];\n", "")
rep("    // 위쪽 둑(쇠가죽·통나무로 막은 곳)\n    for (let k = 0; k < 6; k++) P.push({ n: k % 2 ? 'e_log' : 'e_rock2', x: DAM_X - 40 + (k % 2) * 30, y: STREAM_Y - 70 + k * 28, s: .75, flip: 1 });", "")
# 거란 보급 행렬: 호위 보병·기병 사이에 수레(수레꾼 = 백성 모습, 붙잡으면 수레가 넘어옴)
cut('  #placeColumn() {', '  #civs(gid', r"""  #placeColumn() {
    const head = 2500, cols = 4, rx = y => roadX(y);
    const at = (gid, t, n, off, c = cols, gap = 30) => this.block(t, gid, n, rx(head + off), head + off, c, gap);
    const mk = (opt, off) => this.group(1, Object.assign({ march: true, off, name: '' }, opt));
    this.kH = mk({ name: '보급대 선두 호위' }, 0); at(this.kH, T_KINF, 40, 0); at(this.kH, T_KCAV, 12, -90, cols, 40);
    this.kM = mk({ name: '보급대 가운데 호위' }, 420); at(this.kM, T_KINF, 30, 420); at(this.kM, T_KARC, 16, 500, cols, 26);
    this.kR = mk({ name: '보급대 후미 기병', cav: true }, 820); at(this.kR, T_KCAV, 24, 820, cols, 40);
    this.kG = mk({ name: '보급대 장수' }, 900); this.cmd = this.army.add(T_KGEN, rx(head + 900), head + 900, this.kG); this.groups[this.kG].members.push(this.cmd);
    this.colY = head; this.civTotal = 0; this.carts = [];
    for (let k = 0; k < 8; k++) { const off = 150 + k * 90 + (k > 3 ? 120 : 0); this.carts.push({ off, x: 0, y: 0, hp: 30, burnt: false, burnT: 0 }); }
  }
""")
rep("this.dam = { power: d2 === 'big' ? 1 : .7, delay: d2 === 'big' ? 3 : .6, dur: d2 === 'big' ? 8 : 6 };", "this.dam = { power: 0, delay: 0, dur: 0 }; this.night = true; this.fire = d2 === 'fire';")
rep("    this.ev({ bank: '기병을 냇가 양쪽 둑 뒤에 숨겼다', hill: '기병을 멀리 산 뒤에 숨겼다', north: '기병을 내 북쪽에 모아 건너오는 적을 막게 했다' }[d1], 1);\n    this.ev({ big: '둑에 물을 가득 채워 두었다', quick: '둑을 조금만 채워 언제든 바로 터뜨릴 수 있게 했다' }[d2], 1);",
    "    this.ev({ bank: '길 양쪽 비탈에 숨었다', hill: '멀리 산 뒤에 숨었다', north: '길 앞을 막고 기다렸다' }[d1], 1);\n    this.ev({ fire: '불화살을 넉넉히 준비했다', blade: '칼과 도끼로 수레를 부수기로 했다' }[d2], 1);")
cut('  #placeGoryeo(d1, d2) {', '  // 둑 터뜨리기', r"""  #placeGoryeo(d1, d2) {
    const Y = 1500, P = { bank: [[-330, -100], [330, 120]], hill: [[-620, -300], [620, 260]], north: [[-200, -450], [200, -450]] }[d1];
    const mkAmb = (name, [dx, dy], ax) => { const g = this.group(0, { name, mode: 'hidden' }); const x = roadX(Y + dy) + dx; this.block(T_INF, g, 36, x, Y + dy, 6, 30); this.block(T_ARC, g, 14, x + ax * 110, Y + dy, 4, 28); const G = this.groups[g]; G.hx = G.gx; G.hy = G.gy; return g; };
    this.gL = mkAmb('서쪽 매복조', P[0], -1); this.gR = mkAmb('동쪽 매복조', P[1], 1);
    const hx = roadX(Y - 200) - 330, hy = Y - 200;
    this.hero = new Hero(hx, hy); this.hero.hp = this.hero.maxHp = 220; this.hero.dir = 0; this.hero.name = '양규';
    this.guardGroup = this.group(0, { guard: true, name: '양규 친위대' }); this.block(T_GCAV, this.guardGroup, 12, hx, hy + 60, 4, 40);
    this.n0 = [0, 0]; for (const g of this.groups) if (g.team < 2) this.n0[g.team] += g.members.length; this.n0[0] += 1;
    this.saved = 0; this.lost = 0; this.freedN = 0; this.drowned = 0;
  }
  // 수레: 행렬과 함께 움직이고, 곁에 고려군이 있고 거란군이 없으면 불타기 시작
  #carts(dt) {
    const A = this.army, S = this.st; let left = 0;
    for (const c of this.carts) { if (c.burnt) continue; left++;
      if (!S.alarm) { c.y = this.colY + c.off; c.x = roadX(c.y) + (c.off % 2 ? 40 : -40); }
      if (c.y < 140) { c.burnt = true; c.lost = true; continue; }
      let g = 0, k = 0; A.grid.each(c.x, c.y, 90, j => { if (!A.alive[j]) return; const t = TYPES[A.type[j]]; if (t.team === 0) g++; else if (t.team === 1) k++; });
      const h = this.hero; if (h && h.alive && Math.hypot(h.x - c.x, h.y - c.y) < 80) g += 3;
      if (g > k) { c.hp -= dt * (this.fire ? 6 : 3.5) * Math.min(3, g - k); if (c.hp <= 0) { c.burnt = true; this.burnt = (this.burnt || 0) + 1; this.ping(c.x, c.y, '수레를 불태웠다', 't'); this.sfx('gate', c.x, c.y); this.ev(`거란 수레 ${this.burnt}대를 불태웠다`, this.burnt % 3 === 0 ? 2 : 1); } }
    }
    this.cartsLeft = left;
    if (S.alarm && !this.runT && this.t - S.alarmT > 20) { this.runT = this.t; this.ev('남은 수레가 북쪽으로 달아나기 시작했다', 2); }
    if (this.runT) for (const c of this.carts) if (!c.burnt) { let near = 0; A.grid.each(c.x, c.y, 90, j => { if (A.alive[j] && TYPES[A.type[j]].team === 0) near++; }); if (!near) { c.y -= 26 * dt; c.x = roadX(c.y) + (c.off % 2 ? 40 : -40); } }
  }
""")
rep("    this.#water(dt); this.#events();", "    this.#carts(dt); this.#events();")
rep("      if (wet || near || this.t > 130) {", "      if (near || this.t > 90) {")
rep("      const wet = this.flood() > .3;", "      const wet = false;")
rep("this.ev(wet ? '물이 덮친 순간 숨어 있던 기병이 뛰쳐나왔다' : near ? '매복 기병이 거란 행렬과 부딪혔다' : '거란 척후가 매복을 눈치챘다', 3); this.ping(h.x, h.y, wet ? '매복 기병 돌격!' : near ? '매복 공격!' : '들켰다', near || wet ? 't' : 'r', true);",
    "this.ev(near ? '어둠 속에서 보급 행렬을 덮쳤다' : '거란 척후가 매복을 눈치챘다', 3); this.ping(h.x, h.y, near ? '수레를 노려라!' : '들켰다', near ? 't' : 'r', true);")
rep("if (S.alarm && !E.w2 && this.t - S.alarmT > 75) {", "if (false) {")
rep("this.block(T_KCAV, g, 90, roadX(3450), 3450, 10, 40); this.n0[1] += 90; this.ev('뒤따르던 거란 후군 기병이 몰려왔다', 3); this.ping(roadX(3300), 3300, '거란 후군 기병!', 'r', true);",
    "this.block(T_KCAV, g, 30, roadX(3450), 3450, 8, 40); this.n0[1] += 30; this.ev('불빛을 보고 거란 기병이 달려왔다', 3); this.ping(roadX(3300), 3300, '거란 기병이 온다!', 'r', true);")
rep("wantsMid() { return !this.dec.mid && this.st.dry && this.t - this.st.dryT > 3; }", "wantsMid() { return !this.dec.mid && this.st.alarm && this.t - this.st.alarmT > 15; }")
cut('  // 중간 결정: 물이 빠진 뒤', '  step(dt) {', r"""  applyMid(c) { this.dec.mid = c; if (c === 'carts') { this.st.cartsFirst = true; for (const g of [this.gL, this.gR]) this.groups[g].mode = 'charge'; this.ev('호위병은 두고 수레부터 노리게 했다', 2); } else { this.st.volley = this.t + 10; this.ev('먼저 호위병을 화살로 흩뜨리게 했다', 2); } }
  applyLate(c) { this.dec.late = c; this.lateT = this.t; if (c === 'pursue') { this.st.pursue = true; for (const g of this.groups) if (g.team === 0 && !g.guard) g.mode = 'charge'; this.ev('달아나는 수레까지 쫓게 했다', 2); } else { this.st.withdraw2 = true; this.ev('불을 질러 놓고 어둠 속으로 물러났다', 2); } }

""")
rep("    if (this.t > 290 && (a[1] < 8 || this.st.kRouted)) return this.t - (this.endT ??= this.t) > 6;\n    if (this.t > 330) return true;", "    if (this.cartsLeft === 0 || (this.st.withdraw2 && this.t - this.lateT > 8)) return this.t - (this.endT ??= this.t) > 4;")
cut('  result() {', '/* ---------- 화면', r"""  result() {
    const A = this.army, S = this.st, b = this.burnt || 0, gLoss = A.lost[0] / this.n0[0];
    let g = 'D'; if (!S.gRouted) g = b >= 8 && gLoss <= .3 ? 'S' : b >= 6 ? 'A' : b >= 4 ? 'B' : b >= 2 ? 'C' : 'D';
    return { g, burnt: b, kKill: A.lost[1] * SCALE, gLoss: A.lost[0] * SCALE, t: this.t };
  }
}

""")
# 수레 그리기(불타면 불빛)
rep("    for (const [x, y, n, f] of A.corpses) if (vis(x, y)) at.draw(r, n, x, y, 1, f, 0, 0, .9);", "    for (const [x, y, n, f] of A.corpses) if (vis(x, y)) at.draw(r, n, x, y, 1, f, 0, 0, .9);\n    if (stage.carts) for (const c of stage.carts) if (!c.lost && vis(c.x, c.y)) { at.draw(r, 'e_kcart', c.x, c.y, .5, c.off % 2 ? -1 : 1, c.burnt ? .25 : 0, c.burnt ? -.6 : c.hp < 30 ? .3 : 0, c.burnt ? .7 : 1); if (c.burnt || c.hp < 30) at.draw(r, 'e_fire', c.x, c.y + 6, .45 + Math.sin(stage.t * 9 + c.off) * .05, 1, 0, 0, c.burnt ? .9 : .6); }")
rep("StoryScreen.show('hh2', SND, () => this.intro())", "StoryScreen.show('bogeup', SND, () => this.intro())")
cut('  intro() {', '  endIntro()', r"""  intro() {
    this.cine = { t: 0, keys: [
      { t: 0, x: roadX(2900), y: 2900, w: 1300, cap: ['어둠 속의 보급 행렬', '거란군은 남쪽으로 내려가며 먹을 것을 수레로 날랐다', '연출'] },
      { t: 3.2, x: roadX(1450) - 330, y: 1450, w: 1100, cap: ['길옆에 숨은 군사', '수레를 불태우면 거란군이 굶주린다', '외전'] },
      { t: 6.2 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1; $('skip').onclick = () => this.endIntro();
  }
""")
cut('  brief1() {', '  startBattleUI() {', r"""  brief1() {
    const list = [
      { v: 'bank', m: 'b_bank', t: '길 양쪽 비탈에 숨는다', p: ['바로 덮침'], c: ['들키기 쉬움'] },
      { v: 'hill', m: 'b_hill', t: '멀리 산 뒤에 숨는다', p: ['들킬 걱정이 적음'], c: ['늦게 닿음'] },
      { v: 'north', m: 'b_north', t: '길 앞을 막고 기다린다', p: ['수레가 못 빠져나감'], c: ['정면 싸움'] }
    ];
    this.sheet(`<h2>외전 · 보급대를 끊어라</h2><div class="sub">1010년 겨울(연출). 남쪽으로 내려간 거란군에게 먹을 것을 나르는 수레 행렬이 밤길을 지난다.</div>
      <div class="rep">이 판은 기록에 없는 <b>외전</b>이다. 거란군 뒤를 끊으려 한 고려 군사들의 싸움을 바탕으로 지어냈다 <i class="lo">창작</i></div>
      <div class="rep"><b>양규</b>로 싸운다. 수레 곁에 고려군이 거란군보다 많으면 수레가 불탄다. 수레 8대를 모두 불태우면 최고 등급.</div>
      <h3>결정 1 · 어디에 숨을까</h3>${this.opts(list)}<div class="tag">병사 1명 = 10명</div>`, true);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'fire', m: 'b_big', t: '불화살을 넉넉히 챙긴다', p: ['수레가 빨리 탐'], c: ['불빛에 적이 빨리 모임'] },
      { v: 'blade', m: 'b_quick', t: '칼과 도끼로 부순다', p: ['조용함'], c: ['수레가 천천히 부서짐'] }
    ];
    this.sheet(`<h2>결정 2 · 수레를 어떻게 없앨까</h2><div class="sub">20초가 지나면 남은 수레가 북쪽으로 달아난다.</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.setRole('kim'); this.stage.applyPre(this.d1, v); this.view.buildScene(this.stage); this.startBattleUI(); });
  }
""")
rep("    } else this.msg('거란 행렬이 냇물로 다가온다 · 건널 때 둑을 터뜨리세요');\n    const bd = $('bDam'); bd.style.display = 'block'; bd.className = 'dam'; bd.textContent = '둑 터뜨리기'; bd.onclick = () => { if (s.breakDam()) { bd.className = 'dam wait'; bd.textContent = s.dam.delay > 1 ? '물이 내려온다…' : '물이 쏟아진다'; setTimeout(() => bd.style.display = 'none', 3000); } };",
    "    } else this.msg('보급 행렬이 다가온다 · 수레를 노려라');")
cut('  mid() {', '  report() {', r"""  mid() {
    const s = this.stage, list = [
      { v: 'carts', t: '호위병은 두고 수레부터 노린다', p: ['수레가 빨리 탐'], c: ['옆구리를 내줌'] },
      { v: 'volley', t: '화살로 호위병부터 흩뜨린다', p: ['아군 손실이 적음'], c: ['수레가 달아날 시간'] }];
    this.paused = true; this.sheet(`<h2>행렬이 멈췄습니다</h2><div class="sub">불탄 수레 ${s.burnt || 0}대 · 남은 수레 ${s.cartsLeft ?? 8}대</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
  late() {
    const s = this.stage, list = [
      { v: 'hold', t: '불을 질러 놓고 물러난다', p: ['아군 보존'], c: ['남은 수레는 놓침'] },
      { v: 'pursue', t: '달아나는 수레까지 쫓는다', p: ['수레를 더 태움'], c: ['기병과 부딪힘'] }];
    this.paused = true; this.sheet(`<h2>거란 기병이 불빛을 보고 달려옵니다</h2><div class="sub">불탄 수레 ${s.burnt || 0}대 · 남은 수레 ${s.cartsLeft ?? 0}대</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyLate(v); this.paused = false; });
  }
""")
cut('  report() {', '  tick(dt) {', r"""  report() {
    const s = this.stage, r = s.result();
    SND.bgm(/[SAB]/.test(r.g) ? 'win' : 'story'); if (!/[SAB]/.test(r.g)) SND.fx('lose');
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    ['hud', 'tools', 'log', 'pad', 'cmd', 'heroHp'].forEach(id => $(id).style.display = 'none'); this.view.full = true;
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">거란 보급 수레 8대 중 ${r.burnt}대를 불태웠다.</div>
      <div class="big3"><div><b>${r.burnt}</b><small>불탄 수레</small></div><div><b>${r.kKill.toLocaleString()}</b><small>쓰러뜨린 거란</small></div><div><b>${r.gLoss.toLocaleString()}</b><small>고려 손실</small></div></div>
      <details><summary>판정 기준</summary><p>불탄 수레: S 8대(고려 손실 30% 이하) · A 6대 · B 4대 · C 2대 · D 그 아래 또는 고려군 붕괴.</p></details>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>이 판에 대해</summary><p>기록에 남은 특정 싸움이 아니라, 거란 2차 침입 때 고려군이 거란군의 뒤를 끊으려 한 싸움들을 바탕으로 지어낸 외전이다.</p></details>
      ${StoryScreen.nextHtml("bogeup")}<button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
""")
s = s.replace("<span class=\"chip\">물에 휩쓸린 거란 ${(s.drowned * SCALE).toLocaleString()}</span>", "<span class=\"chip good\">불탄 수레 ${s.burnt || 0}/8</span>")
s = s.replace("$('hpName').textContent = H.name || '강민첨';", "$('hpName').textContent = H.name || '양규';")
rep("      else if (g.mode === 'charge') { const tgt = this.#nearestFoe(g.cx, g.cy, 0); if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; } }", "      else if (g.mode === 'charge') { const tgt = this.#nearestFoe(g.cx, g.cy, 0), c = this.#nearCart(g.cx, g.cy); if (c && (S.cartsFirst || !tgt || Math.hypot(tgt[0] - g.cx, tgt[1] - g.cy) > 260)) { g.gx = c.x; g.gy = c.y; } else if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; } }")
rep("  // 수레: 행렬과 함께", "  #nearCart(x, y) { let b = null, bd = 1e9; for (const c of this.carts || []) if (!c.burnt) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; b = c; } } return b; }\n  // 수레: 행렬과 함께")

s = '\n'.join(l for l in s.split('\n') if not any(k in l for k in ('!E.k2 &&', '!E.g2 &&', '!E.k3 &&', 'E.fillT || 0) > 25 && this.alive && this.alive[1] < 40')))
open(dst + '/src.html', 'w').write(s); print('ok')
