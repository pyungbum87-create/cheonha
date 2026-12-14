# 구주대첩 코드로 4장 「삼수채의 강조」(1010.11): 처음엔 이기다가 방심한 틈에 거란 기병의 기습. 기록과 다른 결말을 만들 수 있는 장
import shutil, os, re
src = '/home/claude/guju'; dst = '/home/claude/samsu'
if not os.path.exists(dst):
    os.makedirs(dst); [shutil.copytree(f'{src}/{d}', f'{dst}/{d}') for d in ('img', 'snd')]; shutil.copy(f'{src}/build.py', dst); shutil.copy(f'{src}/atlas.json', dst)
s = open(src + '/src.html').read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

s = re.sub(r'<title>[^<]*</title>', '<title>삼수채의 강조</title>', s, count=1)
s = re.sub(r'<meta name="claude:search" content="[^"]*"', '<meta name="claude:search" content="1010년 강조가 통주 앞 삼수채에서 거란군과 싸운 이야기를 바탕으로 한 벌판 전투. 처음엔 이기다 방심한 틈에 기습을 받는다"', s, count=1)
rep("this.hidden = { wind: R.next() < .6,", "this.hidden = { wind: false,")
# 거란: 처음엔 선봉만(고려가 이김). 기습 기병은 사건으로
cut('  #placeKhitan() {', '  // 결정 1', r"""  #placeKhitan() {
    this.kL = this.group(1, { cav: true, name: '거란 좌익 기병' }); this.block(T_KCAV, this.kL, 130, 900, 1050, 13, 40);
    this.kR = this.group(1, { cav: true, name: '거란 우익 기병' }); this.block(T_KCAV, this.kR, 130, 2100, 1050, 13, 40);
    this.kC = this.group(1, { cav: true, name: '거란 중앙 기병' }); this.block(T_KCAV, this.kC, 110, 1500, 980, 11, 40);
    this.kI = this.group(1, { name: '거란 보병' }); this.block(T_KINF, this.kI, 180, 1500, 820, 20, 30);
    this.kA = this.group(1, { arch: true, name: '거란 궁수' }); this.block(T_KARC, this.kA, 40, 1500, 700, 20, 30);
    this.kG = this.group(1, { name: '거란 장수' }); this.cmd = this.army.add(T_KGEN, 1500, 640, this.kG); this.groups[this.kG].members.push(this.cmd); this.block(T_KCAV, this.kG, 24, 1500, 600, 8, 40);
  }
""")
rep("    if (d1 === 'archers') this.ev('궁수를 앞세워 화살로 먼저 맞기로 했다', 1); if (d1 === 'wide') this.ev('진을 넓게 펼쳐 거란 기병의 우회를 막았다', 1); if (d1 === 'deep') this.ev('진을 두텁게 세워 기병 돌격을 받기로 했다', 1);\n    this.ev(`김종현 기병이 ${{ left: '서쪽 숲 뒤', right: '동쪽 숲 뒤', rear: '본진 뒤' }[d2]}에 숨었다`, 1);",
    "    if (d1 === 'archers') this.ev('궁수를 앞세워 화살로 먼저 맞기로 했다', 1); if (d1 === 'wide') this.ev('세 진을 넓게 펼쳐 세웠다', 1); if (d1 === 'deep') this.ev('검차를 앞세우고 진을 두텁게 세웠다', 1);\n    this.ev(`강조가 ${{ left: '서쪽', right: '동쪽', rear: '본진 뒤' }[d2]}에 섰다`, 1);")
rep("this.hero.name = '김종현';", "this.hero.name = '강조';")
rep("name: '김종현 기병' }); this.block(T_GCAV, this.guardGroup, 99,", "name: '강조 친위 기병' }); this.block(T_GCAV, this.guardGroup, 99,")
# 검차(수레에 창칼을 꽂은 것): 앞줄 보병이 기병에 강함
rep("    if (Tj.brace && T.cav && !A.mv[j] && S.hold) dmg *= .8;", "    if (Tj.brace && T.cav && !A.mv[j] && S.hold) dmg *= .8; if (Tj.brace && T.cav && this.dec.d1 === 'deep' && !(S.surpriseG > this.t)) dmg *= .7;\n    if (S.surpriseG > this.t) dmg *= T.team === 0 ? .55 : 1.3;")
# 사건: 거란 후군 기병 + 방심한 틈의 기습
cut('  #events() {', '  // 적장 돌진', r"""  #events() {
    const E = this.evs || (this.evs = {}), A = this.army, S = this.st;
    const spawn = (t, gid, n, x, y, cols, gap) => { this.block(t, gid, n, x, y, cols, gap); this.n0[this.groups[gid].team] += n; };
    if (!E.win1 && this.t > 30 && this.mor(1) < 70) { E.win1 = 1; this.ev('검차 앞에서 거란 기병이 잇달아 꺾였다', 2); this.ping(1500, 1700, '고려가 이기고 있다', 't', true); }
    // 기습: 결정(방심/경계) 뒤 15초에 양 옆 뒤쪽에서 거란 기병
    if (this.dec.mid && !E.sur && this.t - this.midT > (S.guard ? 7 : 15)) { E.sur = 1;
      for (const [x, nm] of [[160, '거란 기습 기병(서)'], [2840, '거란 기습 기병(동)']]) { const g = this.group(1, { name: nm, ambush: true, cav: true }); spawn(T_KCAV, g, S.guard ? 150 : 250, x, 2950, 11, 40); }
      if (S.guard) { this.ev('척후가 뒤로 도는 거란 기병을 먼저 찾아냈다', 3); this.ping(1500, 2800, '기습을 막아라!', 't', true); for (const id of [this.gC, this.gL, this.gR]) { const G = this.groups[id]; G.mode = 'hold'; G.hx = G.cx; G.hy = G.cy; } S.hold = true; }
      else { S.surpriseG = this.t + 16; S.surpriseHit = true; this.ev('방심한 틈에 거란 기병이 진영 뒤를 덮쳤다', 3); this.ping(1500, 2800, '적 기습! (뒤쪽)', 'r', true); this.shake = 9; }
      this.sfx('alarm'); this.sfx('charge'); }
    if (!E.k2 && this.t > 170) { E.k2 = 1; const g = this.group(1, { name: '거란 2진 기병', cav: true, hx: 1500, hy: 420, gx: 1500, gy: 420, wave: 0 }); spawn(T_KCAV, g, 150, 1500, 60, 15, 40); this.groups[g].mode = 'hold'; const gi = this.group(1, { name: '거란 2진 보병', ambush: true }); spawn(T_KINF, gi, 100, 1500, 160, 20, 30); S.kRouted = false; this.ev('거란 2진이 몰려왔다', 3); this.ping(1500, 300, '거란 2진', 'r', true); this.sfx('alarm'); }
    if (!E.g2 && this.t > 200) { E.g2 = 1; const g = this.group(0, { name: '통주성의 군사', mode: 'charge', hx: 2800, hy: 2300 }); spawn(T_INF, g, 150, 2850, 2400, 10, 32); spawn(T_GCAV, g, 40, 2850, 2200, 10, 44); this.ev('통주성에서 군사가 나와 힘을 보탰다', 3); this.ping(2750, 2300, '통주성 군사 합류', 't', true); this.sfx('start'); }
    if (!E.k3 && this.t > 240) { E.k3 = 1; for (const x of [700, 2300]) { const g = this.group(1, { name: '거란 마지막 돌격대', cav: true, hx: x, hy: 420, gx: x, gy: 420, wave: 0 }); spawn(T_KCAV, g, 80, x, 60, 10, 40); this.groups[g].mode = 'hold'; } S.kRouted = false; this.ev('거란군이 마지막으로 돌격했다', 3); this.ping(1500, 300, '거란 마지막 돌격!', 'r', true); this.sfx('alarm'); }
    if (E.k2 && this.t < 280 && this.t - (E.fillT || 0) > 25 && this.alive && this.alive[1] < 100) { E.fillT = this.t; const g = this.group(1, { name: '거란 후속 기병', cav: true, hx: 1500, hy: 420, gx: 1500, gy: 420, wave: 0 }); spawn(T_KCAV, g, 90, 1500, 60, 12, 40); this.groups[g].mode = 'hold'; this.ev('거란 후속 기병이 또 달려왔다', 2); }
    if (!E.kr && this.dec.mid && this.t - this.midT > 35 && !S.kRouted) { E.kr = 1; const g = this.group(1, { name: '거란 본대 기병', cav: true, hx: 1500, hy: 420, gx: 1500, gy: 420, wave: 0 }); spawn(T_KCAV, g, 200, 1500, 60, 20, 40); this.groups[g].mode = 'hold'; this.ev('거란 본대 기병이 북쪽에서 몰려왔다', 3); this.ping(1500, 300, '거란 본대 도착', 'r', true); this.sfx('alarm'); }
  }
""")
rep("- (S.bossIn && !S.bossDead ? 10 : 0) + (S.bossDead ? 6 : 0);", "- (S.bossIn && !S.bossDead ? 10 : 0) + (S.bossDead ? 6 : 0) - (S.surpriseG > this.t ? 18 : S.surpriseHit ? 6 : 0) + (S.guard ? 4 : 0);")
cut('  applyMid(c) {', '  applyLate(c)', r"""  applyMid(c) {
    this.dec.mid = c; this.midT = this.t; const S = this.st;
    if (c === 'guard') { S.guard = true; this.ev('이겼다고 방심하지 말라며 척후를 사방에 보냈다', 2); this.ping(this.hero.x, this.hero.y, '경계를 늦추지 마라', 't'); }
    else { S.relax = true; this.ev('강조가 거란군을 얕보고 군사들을 쉬게 했다', 2); this.ping(this.hero.x, this.hero.y, '잠시 쉬어라', 'r'); }
  }
""")
rep("wantsMid() { return !this.dec.mid && this.t > 28; }", "wantsMid() { return !this.dec.mid && this.t > 36; }")
# 진행·글
rep("StoryScreen.show('guju', SND, () => this.intro())", "StoryScreen.show('samsu', SND, () => this.intro())")
rep('${StoryScreen.nextHtml("guju")}', '${StoryScreen.nextHtml("samsu")}')
cut('  intro() {', '  endIntro()', r"""  intro() {
    this.cine = { t: 0, keys: [
      { t: 0, x: 1500, y: 900, w: 2200, cap: ['거란 성종의 대군', '흥화진을 넘지 못하고 통주로 내려왔다', '기록'] },
      { t: 3, x: 1500, y: 2350, w: 2400, cap: ['강조의 고려군', '통주 앞 삼수채에 진을 쳤다 · 검차로 기병을 막는다', '기록'] },
      { t: 6, x: 1500, y: 1600, w: 3000, cap: ['처음엔 고려가 이겼다', '그러나 기록에서는 방심한 틈에 크게 졌다 · 이번에는?', '기록'] },
      { t: 9 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1; $('skip').onclick = () => this.endIntro();
  }
""")
cut('  brief0() {', '  brief1() {', "  brief0() { this.role = 'kim'; this.brief1(); }\n")
cut('  brief1() {', '  startBattleUI() {', r"""  brief1() {
    const list = [
      { v: 'deep', m: 'deep', t: '검차를 앞세우고 두텁게', p: ['기병 돌격에 아주 강함'], c: ['양 끝이 얇음'] },
      { v: 'wide', m: 'wide', t: '세 진을 넓게 펼친다', p: ['옆을 덜 내줌'], c: ['한 곳이 뚫리기 쉬움'] },
      { v: 'archers', m: 'archers', t: '궁수를 앞세운다', p: ['접근 전에 화살 피해'], c: ['궁수가 먼저 다침'] }
    ];
    this.sheet(`<h2>삼수채 · 1010년 11월</h2><div class="sub">거란군이 통주로 몰려왔다. 행영도통사 강조는 성 앞 삼수채에 진을 치고 맞섰다.</div>
      <div class="rep">강조는 처음엔 잇달아 이겼으나, 적을 얕보다 기습을 받아 크게 졌다 <i class="hi">기록</i></div>
      <div class="rep">검차 모양·진형·병력·기습 방향은 게임 연출 <i class="lo">연출</i></div>
      <div class="rep"><b>강조</b>로 싸운다. 화면을 끌면 이동, 적에 닿으면 자동으로 벤다. <b>이기고 있을 때 어떻게 하느냐</b>가 이 장의 열쇠다.</div>
      <h3>결정 1 · 진을 어떻게 칠까</h3>${this.opts(list)}<div class="tag">병사 1명 = 100명</div>`, true);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'left', m: 'left', t: '서쪽에 선다', p: ['서쪽 기병을 먼저 맞음'], c: ['가운데가 멂'] },
      { v: 'right', m: 'right', t: '동쪽에 선다', p: ['동쪽 기병을 먼저 맞음'], c: ['가운데가 멂'] },
      { v: 'rear', m: 'rear', t: '본진 뒤에 선다', p: ['어디든 갈 수 있음'], c: ['처음 싸움에 늦음'] }
    ];
    this.sheet(`<h2>결정 2 · 강조는 어디에 설까</h2><div class="sub">강조와 친위 기병 1만이 함께 움직인다(연출).</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.setRole(this.role); this.stage.applyPre(this.d1, v); this.startBattleUI(); });
  }
""")
rep("    } else this.msg('화면을 끌어 김종현을 움직이세요');", "    } else this.msg('화면을 끌어 강조를 움직이세요');")
cut('  mid() {', '  bossSheet() {', r"""  mid() {
    const s = this.stage, list = [
      { v: 'relax', t: '이겼다 · 군사들을 쉬게 한다', p: ['기록대로'], c: ['무슨 일이 생길지 모름'] },
      { v: 'guard', t: '방심하지 않는다 · 척후를 사방에', p: ['기습을 먼저 알아챔'], c: ['군사들이 지침'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 거란 선봉이 물러갑니다</h2><div class="sub">고려 ${(s.alive[0] * SCALE).toLocaleString()} · 거란 ${(s.alive[1] * SCALE).toLocaleString()} · 장수들이 승리를 축하하고 있다.</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
""")
rep("{ v: 'pursue', t: '석천 너머까지 추격', p: ['살아 돌아가는 적을 줄임'], c: ['대열이 길게 늘어짐'] },", "{ v: 'pursue', t: '물러가는 적을 쫓는다', p: ['살아 돌아가는 적을 줄임'], c: ['대열이 길게 늘어짐'] },")
cut('  report() {', '  tick(dt) {', r"""  report() {
    const s = this.stage, r = s.result(), f = n => (n * SCALE).toLocaleString();
    SND.bgm(/[SAB]/.test(r.g) ? 'win' : 'story'); if (!/[SAB]/.test(r.g)) SND.fx('lose');
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    ['hud', 'tools', 'log', 'pad', 'cmd', 'heroHp'].forEach(id => $(id).style.display = 'none'); this.view.full = true;
    const won = !s.st.gRouted && r.kDone > .45;
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">${s.st.gRouted ? '고려군이 무너졌다. 기록과 같은 결말이다.' : won ? '삼수채를 지켜 냈다. 기록과 다른 결말이다.' : '고려군이 버텼지만 거란군도 물러서지 않았다.'}</div>
      <div class="big3"><div><b>${r.kKill.toLocaleString()}</b><small>거란 전사</small></div><div><b>${r.gLoss.toLocaleString()}</b><small>고려 손실</small></div><div><b>${s.st.guard ? '경계' : '방심'}</b><small>승리 뒤 선택</small></div></div>
      <div class="rep">${s.hero ? (s.hero.alive ? `강조가 직접 ${f(s.hero.kills)}명을 쓰러뜨렸다.` : '강조가 앞장서다 크게 다쳤다.') : ''}</div>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>실제 기록 보기</summary><p>1010년 11월 거란군이 흥화진을 넘지 못하고 통주로 오자, 강조는 성 앞 삼수채에 진을 치고 맞섰다. 처음엔 잇달아 이겼으나 적을 얕보다가 거란의 기습을 받아 크게 졌고, 강조는 사로잡혀 죽었다. 이때 고려군 3만여 명이 전사했다고 전한다(한국민족문화대백과사전 「통주전투」). 검차·진형·기습 방향은 연출이다.</p></details>
      ${StoryScreen.nextHtml("samsu")}<button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
""")
rep("$('hpName').textContent = H.name || '양규';", "$('hpName').textContent = H.name || '강조';") if "$('hpName').textContent = H.name || '양규';" in s else None
rep("let g = 'D'; if (!S.gRouted) { g = kDone >= .85 && gLoss <= .15 ? 'S' : kDone >= .7 ? 'A' : kDone >= .5 ? 'B' : 'C'; }", "let g = 'D'; if (!S.gRouted) { g = gLoss <= .3 && S.kRouted ? 'S' : gLoss <= .42 ? 'A' : gLoss <= .55 ? 'B' : 'C'; }")
s = re.sub(r"re.sub", "re.sub", s)
open(dst + '/src.html', 'w').write(s); print('ok')
