# 삼교천 코드로 12장 「자주 내구산」(1018.12, 강민첨): 개경으로 서두르는 거란 행렬을 뒤쫓아 치는 추격전
import shutil, os, re
src = '/home/claude/ch5'; dst = '/home/claude/jaju'
if not os.path.exists(dst):
    os.makedirs(dst); [shutil.copytree(f'{src}/{d}', f'{dst}/{d}') for d in ('img', 'snd')]; shutil.copy(f'{src}/build.py', dst); shutil.copy(f'{src}/atlas.json', dst)
s = open(src + '/src.html').read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

s = re.sub(r'<title>[^<]*</title>', '<title>자주 내구산</title>', s, count=1)
s = re.sub(r'<meta name="claude:search" content="[^"]*"', '<meta name="claude:search" content="1018년 강민첨이 개경으로 내려가던 거란군을 뒤쫓아 자주 내구산에서 크게 이긴 이야기를 바탕으로 한 추격전"', s, count=1)
rep("let STREAM_Y = 1500; // 삼교천(둑을 터뜨리면 물이 넘침)", "let STREAM_Y = 900; // 산골 개울")
rep('<button id="bDam" class="dam">둑 터뜨리기</button>', '')
rep("  flood() {", "  flood() { return 0; }\n  floodOld() {")
rep("if (S.damT == null && this.t > 115) this.breakDam(true);", "")
rep("    if (T.team === 0 && !S.flooded) dmg *= .7;", "    if (T.team === 0 && this.st.rearHit && this.t - this.st.rearHit < 12) dmg *= 1.3;")
cut('  #placeGoryeo(d1, d2) {', '  // 둑 터뜨리기', r"""  // 강민첨 추격군: 행렬 뒤(남쪽)에서 쫓아옴. 결정에 따라 한 부대는 산을 돌아 앞을 막음
  #placeGoryeo(d1, d2) {
    const ry = 3450, mk = (name, x, y, cav, inf) => { const g = this.group(0, { name, mode: 'hold' }); if (cav) this.block(T_GCAV, g, cav, x, y, 10, 40); if (inf) this.block(T_INF, g, inf, x, y + 120, 10, 30); const G = this.groups[g]; G.hx = G.gx; G.hy = G.gy; return g; };
    if (d1 === 'flank') { this.gL = mk('추격 기병', roadX(ry), ry, 130, 0); this.gR = mk('산길로 돈 별동대', roadX(700) + 620, 700, 70, 90); this.groups[this.gR].mode = 'hidden'; }
    else { this.gL = mk('추격 기병', roadX(ry) - 120, ry, 140, 0); this.gR = mk('추격 보병', roadX(ry) + 160, ry + 40, 0, 150); }
    const hx = roadX(ry - 80) - 60, hy = ry - 80;
    this.hero = new Hero(hx, hy); this.hero.hp = this.hero.maxHp = 260; this.hero.dir = 6; this.hero.name = '강민첨';
    this.guardGroup = this.group(0, { guard: true, name: '강민첨 친위대' }); this.block(T_GCAV, this.guardGroup, 24, hx, hy + 60, 6, 40);
    this.n0 = [0, 0]; for (const g of this.groups) if (g.team < 2) this.n0[g.team] += g.members.length; this.n0[0] += 1;
    this.saved = 0; this.lost = 0; this.freedN = 0; this.drowned = 0;
  }
""")
# 행렬은 처음부터 서둘러 북쪽(개경 쪽)으로, 후미 기병은 뒤돌아 막아섬
rep("this.dam = { power: d2 === 'big' ? 1 : .7, delay: d2 === 'big' ? 3 : .6, dur: d2 === 'big' ? 8 : 6 };", "this.dam = { power: 0, delay: 0, dur: 0 };")
rep("    this.ev({ bank: '기병을 냇가 양쪽 둑 뒤에 숨겼다', hill: '기병을 멀리 산 뒤에 숨겼다', north: '기병을 내 북쪽에 모아 건너오는 적을 막게 했다' }[d1], 1);\n    this.ev({ big: '둑에 물을 가득 채워 두었다', quick: '둑을 조금만 채워 언제든 바로 터뜨릴 수 있게 했다' }[d2], 1);",
    "    this.ev({ rear: '모든 군사로 뒤에서 곧장 쫓기로 했다', flank: '별동대를 산길로 보내 앞을 막게 했다' }[d1], 1);\n    this.ev({ cav: '기병만 먼저 내달리게 했다', all: '보병과 함께 대열을 지키며 쫓게 했다' }[d2], 1); this.chaseFast = d2 === 'cav';")
rep("speed = S.alarm ? 0 : 24;", "speed = S.alarm ? 0 : 30;")
rep("      const wet = this.flood() > .3;\n      if (wet || near || this.t > 130) {", "      const wet = false;\n      if (near || this.t > 60) {")
rep("for (const gid of [this.gL, this.gR]) this.groups[gid].mode = 'charge';", "for (const gid of [this.gL, this.gR]) this.groups[gid].mode = 'charge'; S.rearHit = this.t;")
rep("this.ev(wet ? '물이 덮친 순간 숨어 있던 기병이 뛰쳐나왔다' : near ? '매복 기병이 거란 행렬과 부딪혔다' : '거란 척후가 매복을 눈치챘다', 3); this.ping(h.x, h.y, wet ? '매복 기병 돌격!' : near ? '매복 공격!' : '들켰다', near || wet ? 't' : 'r', true);",
    "this.ev(near ? '거란 행렬 꼬리를 따라잡았다' : '거란 후미가 뒤돌아 막아섰다', 3); this.ping(h.x, h.y, near ? '꼬리를 물었다!' : '적이 뒤돌았다', near ? 't' : 'r', true);")
# 추격: 매복 전에도 쫓아감(별동대만 숨어 기다림)
rep("      else if (g.mode === 'charge') { const tgt = this.#nearestFoe(g.cx, g.cy, 0); if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; } }\n      else { g.gx = g.hx; g.gy = g.hy; }",
    "      else if (g.mode === 'charge' || (g.mode === 'hold' && !S.alarm)) { const tgt = this.#nearestFoe(g.cx, g.cy, 0); if (tgt) { g.gx = tgt[0]; g.gy = tgt[1]; } }\n      else if (g.mode === 'hidden') { g.gx = g.hx; g.gy = g.hy; if (S.alarm && this.t - S.alarmT > 12) { g.mode = 'charge'; this.ev('산길로 돈 별동대가 거란 행렬 앞을 막았다', 3); this.ping(g.cx, g.cy, '앞길을 막았다!', 't', true); S.flank = this.t; } }\n      else { g.gx = g.hx; g.gy = g.hy; }")
rep("if (T.cav && g.mode === 'charge' && !A.flee[i]) sp *= 1.25;", "if (T.cav && g.mode === 'charge' && !A.flee[i]) sp *= 1.25; if (T.team === 0 && !this.chaseFast && !T.cav) sp *= 1.15;")
# 거란이 북쪽 끝(개경 쪽)으로 빠져나가면 '놓침'
rep("    if (S.withdraw) { let left = 0;", "    for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.gone[i] && TYPES[A.type[i]].team === 1 && !A.flee[i] && A.y[i] < 90) { A.gone[i] = 1; A.alive[i] = 0; this.escaped = (this.escaped || 0) + 1; }\n    if (S.withdraw) { let left = 0;")
rep("wantsMid() { return !this.dec.mid && this.st.dry && this.t - this.st.dryT > 3; }", "wantsMid() { return !this.dec.mid && this.st.alarm && this.t - this.st.alarmT > 22; }")
cut('  // 중간 결정: 물이 빠진 뒤', '  step(dt) {', r"""  // 중간 결정: 거란 후미 기병이 뒤돌아 막아설 때
  applyMid(c) {
    this.dec.mid = c; const S = this.st;
    if (c === 'through') { for (const g of [this.gL, this.gR]) this.groups[g].mode = 'charge'; S.flank = this.t; this.ev('막아선 후미를 뚫고 본대를 쫓게 했다', 2); this.ping(this.hero.x, this.hero.y, '뚫고 나가라!', 't'); }
    if (c === 'volley') { S.volley = this.t + 12; S.hold = true; this.ev('멈춰 서서 화살로 후미부터 꺾게 했다', 2); this.ping(this.hero.x, this.hero.y, '화살부터!', 't'); }
  }
  applyLate(c) { this.dec.late = c; this.lateT = this.t; if (c === 'pursue') { this.st.pursue = true; for (const g of this.groups) if (g.team === 0 && !g.guard) g.mode = 'charge'; this.ev('끝까지 쫓아 베게 했다', 2); } else { this.st.hold = true; this.ev('진을 갖추고 몰려오는 기병을 맞았다', 2); } }

""")
rep("{ const f = stage.flood(); if (f > 0) {", "{ const f = 0; if (f > 0) {")
rep("    if (s.flood() > .2 && s.st.damT > s.t - 4) return [roadX(STREAM_Y), STREAM_Y, 1500];\n", "")
rep("    // 위쪽 둑(쇠가죽·통나무로 막은 곳)\n    for (let k = 0; k < 6; k++) P.push({ n: k % 2 ? 'e_log' : 'e_rock2', x: DAM_X - 40 + (k % 2) * 30, y: STREAM_Y - 70 + k * 28, s: .75, flip: 1 });", "")
# 결과: 무찌른 수 + 빠져나간 적
cut('  result() {', '/* ---------- 화면', r"""  result() {
    const A = this.army, S = this.st, kk = A.lost[1] * SCALE, esc = (this.escaped || 0) * SCALE, gLoss = A.lost[0] / this.n0[0];
    let g = 'D'; if (!S.gRouted) g = kk >= 15000 && gLoss <= .3 ? 'S' : kk >= 11000 ? 'A' : kk >= 7000 ? 'B' : kk >= 4000 ? 'C' : 'D';
    return { g, kKill: kk, esc, gLoss: A.lost[0] * SCALE, t: this.t };
  }
}

""")
rep("StoryScreen.show('hh2', SND, () => this.intro())", "StoryScreen.show('jaju', SND, () => this.intro())")
cut('  intro() {', '  endIntro()', r"""  intro() {
    this.cine = { t: 0, keys: [
      { t: 0, x: roadX(1500), y: 1500, w: 1500, cap: ['개경으로 서두르는 거란군', '흥화진에서 크게 지고도 소배압은 곧장 남쪽으로 내려갔다', '기록'] },
      { t: 3.2, x: roadX(3300), y: 3300, w: 1100, cap: ['뒤쫓는 강민첨', '부원수 강민첨이 군사를 이끌고 따라붙었다', '기록'] },
      { t: 6.2, x: roadX(800) + 300, y: 800, w: 1200, cap: ['자주 내구산', '산이 길을 좁히는 곳', '연출'] },
      { t: 9 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1; $('skip').onclick = () => this.endIntro();
  }
""")
cut('  brief1() {', '  startBattleUI() {', r"""  brief1() {
    const list = [
      { v: 'rear', m: 'rear', t: '모두 뒤에서 곧장 쫓는다', p: ['힘을 한데 모음'], c: ['앞쪽 적은 빠져나감'] },
      { v: 'flank', m: 'head', t: '별동대를 산길로 보내 앞을 막는다', p: ['적을 앞뒤로 가둠'], c: ['뒤쫓는 힘이 줄어듦'] }
    ];
    this.sheet(`<h2>자주 · 1018년 12월</h2><div class="sub">흥화진에서 크게 진 소배압이 개경을 향해 서둘러 내려간다. 부원수 강민첨이 그 뒤를 쫓는다.</div>
      <div class="rep">강민첨이 거란군을 뒤쫓아 자주의 내구산에서 다시 크게 이겼다 <i class="hi">기록</i></div>
      <div class="rep">길 모양·병력·별동대는 게임 연출 <i class="lo">연출</i></div>
      <div class="rep"><b>강민첨</b>으로 싸운다. 거란군이 화면 위쪽 끝으로 빠져나가면 놓친다. 많이 무찌를수록 좋다.</div>
      <h3>결정 1 · 어떻게 쫓을까</h3>${this.opts(list)}<div class="tag">병사 1명 = 50명</div>`, true);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'cav', m: 'b_quick', t: '기병만 먼저 내달린다', p: ['빨리 따라잡음'], c: ['보병이 늦게 옴'] },
      { v: 'all', m: 'b_big', t: '보병과 함께 대열을 지킨다', p: ['싸움이 단단함'], c: ['늦게 닿음'] }
    ];
    this.sheet(`<h2>결정 2 · 얼마나 서두를까</h2><div class="sub">거란 행렬은 쉬지 않고 북쪽(개경 쪽)으로 걷는다.</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.setRole('kim'); this.stage.applyPre(this.d1, v); this.view.buildScene(this.stage); this.startBattleUI(); });
  }
""")
rep("    } else this.msg('거란 행렬이 냇물로 다가온다 · 건널 때 둑을 터뜨리세요');\n    const bd = $('bDam'); bd.style.display = 'block'; bd.className = 'dam'; bd.textContent = '둑 터뜨리기'; bd.onclick = () => { if (s.breakDam()) { bd.className = 'dam wait'; bd.textContent = s.dam.delay > 1 ? '물이 내려온다…' : '물이 쏟아진다'; setTimeout(() => bd.style.display = 'none', 3000); } };",
    "    } else this.msg('거란 행렬을 쫓아라 · 위쪽 끝으로 빠져나가면 놓친다');")
cut('  mid() {', '  report() {', r"""  mid() {
    const s = this.stage, list = [
      { v: 'through', t: '막아선 후미를 뚫고 본대를 쫓는다', p: ['놓치는 적이 줄어듦'], c: ['옆구리를 내줌'] },
      { v: 'volley', t: '멈춰 서서 화살로 후미부터 꺾는다', p: ['아군 손실이 적음'], c: ['본대가 멀어짐'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 거란 후미가 뒤돌아 막아섭니다</h2><div class="sub">무찌른 거란 ${(s.army.lost[1] * SCALE).toLocaleString()} · 남은 거란 ${(s.alive[1] * SCALE).toLocaleString()} · 빠져나간 거란 ${((s.escaped || 0) * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
  late() {
    const s = this.stage, list = [
      { v: 'hold', t: '진을 갖추고 맞는다', p: ['아군 보존'], c: ['적이 빠져나감'] },
      { v: 'pursue', t: '끝까지 쫓아 벤다', p: ['더 많은 전과'], c: ['후군 기병과 정면 충돌'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 거란 후군 기병이 몰려옵니다</h2><div class="sub">고려 ${(s.alive[0] * SCALE).toLocaleString()} · 거란 ${(s.alive[1] * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyLate(v); this.paused = false; });
  }
""")
cut('  report() {', '  tick(dt) {', r"""  report() {
    const s = this.stage, r = s.result();
    SND.bgm(/[SAB]/.test(r.g) ? 'win' : 'story'); if (!/[SAB]/.test(r.g)) SND.fx('lose');
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    ['hud', 'tools', 'log', 'pad', 'cmd', 'heroHp'].forEach(id => $(id).style.display = 'none'); this.view.full = true;
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">개경으로 서두르던 거란군 ${r.kKill.toLocaleString()}명을 무찔렀다.</div>
      <div class="big3"><div><b>${r.kKill.toLocaleString()}</b><small>무찌른 거란</small></div><div><b>${r.esc.toLocaleString()}</b><small>빠져나간 거란</small></div><div><b>${r.gLoss.toLocaleString()}</b><small>고려 손실</small></div></div>
      <div class="rep">${s.hero ? (s.hero.alive ? `강민첨이 직접 ${(s.hero.kills * SCALE).toLocaleString()}명을 쓰러뜨렸다.` : '강민첨이 앞장서다 크게 다쳤다.') : ''}</div>
      <details><summary>판정 기준</summary><p>무찌른 거란군: S 15,000 이상(고려 손실 30% 이하) · A 11,000 · B 7,000 · C 4,000 · D 그 아래 또는 고려군 붕괴.</p></details>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>실제 기록 보기</summary><p>1018년 12월 흥화진에서 진 소배압이 곧장 개경으로 향하자, 부원수 강민첨이 뒤쫓아 자주의 내구산에서 다시 크게 이겼다(『고려사』 강민첨 열전). 길 모양·병력·별동대는 게임 연출이다.</p></details>
      ${StoryScreen.nextHtml("jaju")}<button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
""")
s = s.replace("<span class=\"chip\">물에 휩쓸린 거란 ${(s.drowned * SCALE).toLocaleString()}</span>", "<span class=\"chip warn\">빠져나간 거란 ${((s.escaped || 0) * SCALE).toLocaleString()}</span>")
rep("const head = 2350, cols = 6, rx = y => roadX(y);", "const head = 1700, cols = 6, rx = y => roadX(y);")
rep("for (const g of this.groups) if (g.team === 1) g.march = false;", "for (const g of this.groups) if (g.team === 1) { g.march = false; if (g.off < 700) g.run = true; }")
rep("        if (g.march) { const y = this.colY + g.off; g.gx = roadX(y); g.gy = y; continue; }", "        if (g.march) { const y = this.colY + g.off; g.gx = roadX(y); g.gy = y; continue; }\n        if (g.run) { const f = this.#nearestFoe(g.cx, g.cy, 1); if (!f || Math.hypot(f[0] - g.cx, f[1] - g.cy) > 260) { g.gy = g.cy - 160; g.gx = roadX(g.gy); g.mode = 'charge'; continue; } } // 앞쪽 무리는 싸우지 않고 개경 쪽으로 서두름")
rep("const A = this.army, S = this.st, kk = A.lost[1] * SCALE, esc = (this.escaped || 0) * SCALE,", "const A = this.army, S = this.st, kk = A.lost[1] * SCALE, esc = ((this.escaped || 0) + this.fled[1]) * SCALE,")
rep("const probe = (x, y) => A.grid.each(x, y, 130,", "const probe = (x, y) => A.grid.each(x, y, 300,")
rep("S.alarm = true; S.alarmT = this.t; S.surpriseT = this.t + (wet ? 18 : 10);", "S.alarm = true; S.alarmT = this.t; S.surpriseT = 0;")
rep("    if (T.team === 0 && this.st.rearHit && this.t - this.st.rearHit < 12) dmg *= 1.3;", "    if (T.team === 0) dmg *= .8; // 추격전: 한 번에 무너지지 않게")
rep("if (S.alarm && !E.w2 && this.t - S.alarmT > 75) {", "if (false) {")
rep("this.block(T_KCAV, g, 90, roadX(3450), 3450, 10, 40); this.n0[1] += 90; this.ev('뒤따르던 거란 후군 기병이 몰려왔다', 3); this.ping(roadX(3300), 3300, '거란 후군 기병!', 'r', true);", "this.block(T_KCAV, g, 70, roadX(120), 120, 10, 40); this.n0[1] += 70; this.ev('앞서가던 거란 기병이 되돌아와 덤벼들었다', 3); this.ping(roadX(300), 300, '거란 기병이 되돌아왔다!', 'r', true);")
rep("this.block(T_KINF, g, inf, roadX(3350), 3350, 8, 30); if (arc) this.block(T_KARC, g, arc, roadX(3480), 3480, 8, 26); if (cav) { const c = this.group(1, { name: name + ' 기병', cav: true }); this.block(T_KCAV, c, cav, roadX(3250), 3250, 8, 40);", "this.block(T_KINF, g, inf, roadX(150), 150, 8, 30); if (arc) this.block(T_KARC, g, arc, roadX(60), 60, 8, 26); if (cav) { const c = this.group(1, { name: name + ' 기병', cav: true }); this.block(T_KCAV, c, cav, roadX(250), 250, 8, 40);")
rep("this.ev(`${name}이 냇물을 건너려 몰려왔다`, 3); this.ping(roadX(3200), 3200, name + '!', 'r', true);", "this.ev(`${name}이 개경 쪽에서 되돌아왔다`, 3); this.ping(roadX(300), 300, name + '!', 'r', true);")
rep("const g = this.group(0, { name: '강감찬 본대', mode: 'charge' }); this.block(T_INF, g, 150, roadX(200), 200, 12, 30); this.block(T_ARC, g, 40, roadX(120), 120, 10, 28); this.n0[0] += 190; this.ev('상원수 강감찬의 본대가 북쪽에서 내려왔다', 3); this.ping(roadX(300), 300, '강감찬 본대 합류', 't', true);", "const g = this.group(0, { name: '강민첨 보병 본대', mode: 'charge' }); this.block(T_INF, g, 130, roadX(3400), 3400, 12, 30); this.block(T_ARC, g, 30, roadX(3500), 3500, 10, 28); this.n0[0] += 160; this.ev('뒤따르던 강민첨의 보병 본대가 닿았다', 3); this.ping(roadX(3300), 3300, '보병 본대 합류', 't', true);")
open(dst + '/src.html', 'w').write(s); print('ok')
