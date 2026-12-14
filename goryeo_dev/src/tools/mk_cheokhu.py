# 외전 「척후를 잡아라」(1018~19, 연출): 서경 코드로, 고려 진영을 살피고 북쪽으로 달아나는 거란 척후 기병을 잡는 짧은 기병전
import shutil, os, re
src = '/home/claude/seogyeong'; dst = '/home/claude/cheokhu'
if not os.path.exists(dst):
    os.makedirs(dst); [shutil.copytree(f'{src}/{d}', f'{dst}/{d}') for d in ('img', 'snd')]; shutil.copy(f'{src}/build.py', dst); shutil.copy(f'{src}/atlas.json', dst)
s = open(src + '/src.html').read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

s = re.sub(r'<title>[^<]*</title>', '<title>외전 · 척후를 잡아라</title>', s, count=1)
s = re.sub(r'<meta name="claude:search" content="[^"]*"', '<meta name="claude:search" content="거란 3차 침입 때를 배경으로 고려 진영을 살피고 달아나는 거란 척후 기병을 잡는 짧은 기병전(외전, 게임 창작)"', s, count=1)
cut('  #placeKhitan() {', '  // 결정 1', r"""  // 처음엔 거란 척후가 없음: 사건으로 남쪽(고려 진영 쪽)에서 무리 지어 나타나 북쪽으로 달아남
  #placeKhitan() { this.kL = this.kR = this.kC = this.kI = this.kA = this.kG = this.group(1, { name: '거란 척후장' }); this.cmd = this.army.add(T_KGEN, 1500, 40, this.kG); this.groups[this.kG].members.push(this.cmd); this.army.alive[this.cmd] = 0; this.army.gone[this.cmd] = 1; }
""")
cut('  #placeGoryeo(d1, d2) {', '  // 총사령관 명령', r"""  #placeGoryeo(d1, d2) {
    const P = { line: [[700, 1700], [2300, 1700]], pocket: [[300, 2400], [2700, 2400]], gate: [[1100, 500], [1900, 500]] }[d1];
    this.gL = this.group(0, { name: '서쪽 기병', cav: true, mode: 'hold' }); this.block(T_GCAV, this.gL, 30, P[0][0], P[0][1], 6, 44);
    this.gR = this.group(0, { name: '동쪽 기병', cav: true, mode: 'hold' }); this.block(T_GCAV, this.gR, 30, P[1][0], P[1][1], 6, 44);
    for (const id of [this.gL, this.gR]) { const G = this.groups[id]; G.hx = G.gx; G.hy = G.gy; }
    this.gC = this.gL; this.gA = null;
    const pos = { left: [900, 1200], right: [2100, 1200], rear: [1500, 900] }[d2];
    this.hero = new Hero(pos[0], pos[1]); this.hero.hp = this.hero.maxHp = 200; this.hero.dir = 2; this.hero.name = '김종현';
    this.guardGroup = this.group(0, { guard: true, cav: true, name: '김종현 기병' }); this.block(T_GCAV, this.guardGroup, 20, pos[0], pos[1] + 60, 5, 44);
    this.n0 = [0, 0]; for (const g of this.groups) this.n0[g.team] += g.members.length; this.n0[0] += 1;
    this.st.pursue = true; this.scouts = 0; this.lane = d1;
  }
""")
rep("    this.ev({ deep: '성문 앞에 진을 두텁게 세웠다', wide: '성 앞에 넓게 펼쳐 섰다', archers: '성벽 아래에 궁수를 앞세웠다' }[d1], 1);\n    this.ev(`지채문 기병이 ${{ left: '서쪽', right: '동쪽', rear: '성문 뒤' }[d2]}에서 기다렸다`, 1);",
    "    this.ev({ line: '기병을 가운데 가로로 펼쳐 기다렸다', pocket: '기병을 고려 진영 양옆에 숨겼다', gate: '기병을 북쪽 길목에 두었다' }[d1], 1);\n    this.ev(`김종현이 ${{ left: '서쪽', right: '동쪽', rear: '북쪽 가운데' }[d2]}에서 기다렸다`, 1);")
rep("if (Tj.brace && T.cav && this.dec.d1 === 'deep') dmg *= .8; if (T.team === 0 && S.burned) dmg *= 1.15;", "if (T.team === 0 && A.flee[j]) dmg *= 1.4;")
# 척후 무리 등장(여섯 번) + 한 번은 싸우는 호위 기병
cut('  #events() {', '  // 적장 돌진', r"""  #events() {
    const E = this.evs || (this.evs = {}), A = this.army, S = this.st;
    const waves = [[3, 14], [16, 14], [30, 16], [44, 16], [58, 18], [72, 18]];
    waves.forEach(([at, n], k) => { if (E['s' + k] || this.t < at) return; E['s' + k] = 1; const x = 400 + ((k * 977 + (this.R.next() * 900 | 0)) % 2200), g = this.group(1, { name: `거란 척후 ${k + 1}조`, scout: true }); this.block(T_KCAV, g, n, x, 3250, 5, 40); this.n0[1] += n; this.scouts += n; for (const i of this.groups[g].members) { A.flee[i] = 1; this.fleeN[1]++; } this.ping(x, 3150, `척후 ${k + 1}조가 달아난다`, 'r', k === 0); this.sfx('alarm'); if (k === 2) S.mainT = this.t; });
    if (!E.esc && this.t > 38) { E.esc = 1; const g = this.group(1, { name: '거란 호위 기병', cav: true, hx: 1500, hy: 1500, gx: 1500, gy: 1500 }); this.block(T_KCAV, g, 30, 1500, 3300, 8, 40); this.n0[1] += 30; this.groups[g].mode = 'charge'; this.ev('척후를 지키려 거란 호위 기병이 덤벼들었다', 3); this.ping(1500, 3150, '거란 호위 기병!', 'r', true); }
  }
""")
# 달아나는 척후는 조금 느리게(따라잡을 수 있게)
rep("      else if (A.flee[i]) { const dir = T.team === 1 ? -1 : 1; mx = (A.sx[i] % 200) / 900; my = dir; sp *= 1.25;", "      else if (A.flee[i]) { const dir = T.team === 1 ? -1 : 1; mx = (A.sx[i] % 200) / 900; my = dir; sp *= g.scout ? .62 : 1.25;")
# 고려 기병: 가장 가까운 척후를 쫓음(길목 지키기를 고르면 자기 자리 600 안에서만)
rep("    for (const g of this.groups) { if (g.team !== 0 || !g.alive || g.guard) continue;", "    for (const g of this.groups) { if (g.team !== 0 || !g.alive || g.guard) continue; { let bx = null, by = 0, bd = this.st.laneHold ? 600 : 1200; for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.gone[i] && TYPES[A.type[i]].team === 1) { const d = Math.hypot(A.x[i] - (this.st.laneHold ? g.hx : g.cx), A.y[i] - (this.st.laneHold ? g.hy : g.cy)); if (d < bd) { bd = d; bx = A.x[i]; by = A.y[i]; } } if (bx != null) { g.gx = bx; g.gy = by - 40; } else { g.gx = g.hx; g.gy = g.hy; } continue; }")
cut('  applyMid(c) {', '  applyLate(c)', r"""  applyMid(c) {
    this.dec.mid = c; this.midT = this.t; const S = this.st;
    if (c === 'lane') { S.laneHold = true; this.ev('기병들에게 제자리 근처만 지키게 했다', 2); this.ping(this.hero.x, this.hero.y, '길목을 지켜라', 't'); }
    else { this.ev('기병들에게 보이는 척후를 모두 쫓게 했다', 2); this.ping(this.hero.x, this.hero.y, '모두 쫓아라', 't'); }
  }
""")
rep("wantsMid() { return !this.dec.mid && this.t > 12; }", "wantsMid() { return !this.dec.mid && this.st.mainT && this.t - this.st.mainT > 2; }")
rep("  wantsLate() {", "  wantsLate() { return false; }\n  wantsLateOld() {")
cut('  done() {', '  result() {', r"""  done() {
    if (this.t > 200) return true; if (this.st.gRouted && this.t > 20) return this.t - (this.gRT ??= this.t) > 8;
    if (!(this.evs && this.evs.s5)) return false; const A = this.army; let left = 0; for (let i = 0; i < A.n; i++) if (A.alive[i] && !A.gone[i] && TYPES[A.type[i]].team === 1) left++;
    return left === 0 && this.t - (this.endT ??= this.t) > 3;
  }
""")
cut('  result() {', '/* ---------- 화면', r"""  result() {
    const A = this.army, S = this.st, esc = this.fled[1], caught = Math.max(0, this.scouts - esc), r = this.scouts ? caught / this.scouts : 0;
    let g = 'D'; if (!S.gRouted) g = r >= .9 ? 'S' : r >= .75 ? 'A' : r >= .55 ? 'B' : r >= .35 ? 'C' : 'D';
    return { g, caught, esc, total: this.scouts, kKill: A.lost[1] * SCALE, gLoss: A.lost[0] * SCALE, t: this.t, kDone: r };
  }
}

""")
rep("StoryScreen.show('seogyeong', SND, () => this.intro())", "StoryScreen.show('cheokhu', SND, () => this.intro())")
cut('  intro() {', '  endIntro()', r"""  intro() {
    this.cine = { t: 0, keys: [
      { t: 0, x: 1500, y: 3000, w: 2200, cap: ['고려 진영을 엿보는 거란 척후', '거란은 고려군의 움직임을 살피려 척후 기병을 보냈다', '연출'] },
      { t: 3, x: 1500, y: 1500, w: 2600, cap: ['척후가 돌아가면 우리 진영이 드러난다', '북쪽 끝으로 빠져나가기 전에 잡아라', '외전'] },
      { t: 6 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1; $('skip').onclick = () => this.endIntro();
  }
""")
cut('  brief1() {', '  startBattleUI() {', r"""  brief1() {
    const list = [
      { v: 'line', m: 'wide', t: '가운데에 가로로 펼친다', p: ['어디로 와도 만남'], c: ['한 곳이 얇음'] },
      { v: 'pocket', m: 'deep', t: '고려 진영 양옆에 숨는다', p: ['나타나자마자 덮침'], c: ['가운데가 빔'] },
      { v: 'gate', m: 'archers', t: '북쪽 길목을 막는다', p: ['마지막에 잡음'], c: ['놓치면 끝'] }
    ];
    this.sheet(`<h2>외전 · 척후를 잡아라</h2><div class="sub">1018~1019년 겨울(연출). 거란 척후 기병들이 고려 진영을 엿보고 북쪽으로 달아난다.</div>
      <div class="rep">이 판은 기록에 없는 <b>외전</b>이다 <i class="lo">창작</i></div>
      <div class="rep"><b>김종현</b>으로 싸운다. 척후는 화면 아래에서 나타나 위쪽 끝으로 달아난다. 빠져나가기 전에 쓰러뜨려라. 척후 여섯 무리가 차례로 온다.</div>
      <h3>결정 1 · 기병을 어디에 둘까</h3>${this.opts(list)}<div class="tag">짧은 기병전</div>`, true);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'left', m: 'left', t: '서쪽에서 기다린다', p: ['서쪽 척후를 먼저'], c: ['동쪽이 멂'] },
      { v: 'right', m: 'right', t: '동쪽에서 기다린다', p: ['동쪽 척후를 먼저'], c: ['서쪽이 멂'] },
      { v: 'rear', m: 'rear', t: '북쪽 가운데에서 기다린다', p: ['마지막 길목'], c: ['처음엔 할 일이 없음'] }
    ];
    this.sheet(`<h2>결정 2 · 김종현은 어디서 기다릴까</h2><div class="sub">김종현은 기병 200(연출)과 함께 움직인다.</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.setRole(this.role); this.stage.applyPre(this.d1, v); this.startBattleUI(); });
  }
""")
rep("    } else this.msg('화면을 끌어 지채문을 움직이세요');", "    } else this.msg('달아나는 척후를 쫓아라');")
cut('  mid() {', '  bossSheet() {', r"""  mid() {
    const s = this.stage, list = [
      { v: 'chase', t: '보이는 척후를 모두 쫓는다', p: ['많이 잡음'], c: ['자리가 비어 다음 무리를 놓칠 수 있음'] },
      { v: 'lane', t: '각자 제자리 근처만 지킨다', p: ['어디로 와도 막음'], c: ['멀리 간 척후는 놓침'] }];
    this.paused = true; this.sheet(`<h2>척후가 계속 나타납니다</h2><div class="sub">잡은 척후 ${Math.max(0, s.scouts - s.fled[1] - (s.alive ? s.alive[1] : 0))} · 빠져나간 척후 ${s.fled[1]}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
""")
cut('  report() {', '  tick(dt) {', r"""  report() {
    const s = this.stage, r = s.result();
    SND.bgm(/[SAB]/.test(r.g) ? 'win' : 'story'); if (!/[SAB]/.test(r.g)) SND.fx('lose');
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    ['hud', 'tools', 'log', 'pad', 'cmd', 'heroHp'].forEach(id => $(id).style.display = 'none'); this.view.full = true;
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">거란 척후 ${r.total}기 중 ${r.caught}기를 잡았다.</div>
      <div class="big3"><div><b>${r.caught}</b><small>잡은 척후</small></div><div><b>${r.esc}</b><small>빠져나간 척후</small></div><div><b>${r.gLoss.toLocaleString()}</b><small>고려 손실</small></div></div>
      <details><summary>판정 기준</summary><p>잡은 척후 비율: S 90% 이상 · A 75% · B 55% · C 35% · D 그 아래.</p></details>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>이 판에 대해</summary><p>기록에 남은 특정 싸움이 아니라, 거란 3차 침입 때 고려군이 거란의 움직임을 막으려 한 싸움들을 바탕으로 지어낸 외전이다.</p></details>
      ${StoryScreen.nextHtml("cheokhu")}<button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
""")
rep("this.compose('deep', 'rear'); this.phase = 'brief';", "this.compose('line', 'rear'); this.phase = 'brief';")
open(dst + '/src.html', 'w').write(s); print('ok')
