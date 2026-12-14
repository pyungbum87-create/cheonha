# 애전 코드로 8장 「왕의 피난길」(1010.12~1011.1, 지채문): 왕의 일행을 남쪽 끝까지 지키는 호위전(작은 싸움 여러 번)
import shutil, os, re
src = '/home/claude/ch4'; dst = '/home/claude/namhaeng'
if not os.path.exists(dst):
    os.makedirs(dst); [shutil.copytree(f'{src}/{d}', f'{dst}/{d}') for d in ('img', 'snd')]; shutil.copy(f'{src}/build.py', dst); shutil.copy(f'{src}/atlas.json', dst)
s = open(src + '/src.html').read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

s = re.sub(r'<title>[^<]*</title>', '<title>왕의 피난길</title>', s, count=1)
s = re.sub(r'<meta name="claude:search" content="[^"]*"', '<meta name="claude:search" content="1010년 거란 침입 때 지채문이 남쪽으로 피난하는 현종의 일행을 지킨 이야기를 바탕으로 한 호위전"', s, count=1)
rep("const EXIT = [70, 2750]; // 서쪽 샛길(백성이 빠져나가는 곳)", "const EXIT = [1000 + 170 * Math.sin(3450 / 650), 3450]; // 남쪽 길 끝(피난처 쪽)")
cut('  #placeColumn(d1) {', '  #civs(gid', r"""  // 적은 길 곳곳에 숨어 있다가 왕의 일행이 지나갈 때 덮침(사건)
  #placeColumn(d1) { this.colY = 0; this.kG = this.group(1, { name: '추격대 장수' }); this.cmd = this.army.add(T_KGEN, roadX(60), 60, this.kG); this.groups[this.kG].members.push(this.cmd); this.army.alive[this.cmd] = 0; this.army.gone[this.cmd] = 1; }
""")
cut('  applyPre(d1, d2) {', '  #placeGoryeo(d1, d2) {', r"""  applyPre(d1, d2) {
    this.dec.d1 = d1; this.dec.d2 = d2; this.log = []; this.army = new Army(); this.groups = []; this.night = d1 === 'night'; this.hidden.wind = false;
    this.#placeColumn(d1); this.#placeGoryeo(d1, d2); this.phase = 'battle'; this.st.alarm = true; this.st.alarmT = 0;
    this.ev({ day: '낮에 큰길로 서둘러 가기로 했다', night: '밤에 몰래 움직이기로 했다' }[d1], 1);
    this.ev({ front: '지채문이 앞장서 길을 열기로 했다', rear: '지채문이 맨 뒤에서 추격을 막기로 했다' }[d2], 1);
  }
""")
cut('  #placeGoryeo(d1, d2) {', '  // 중간 결정', r"""  #placeGoryeo(d1, d2) {
    const y0 = 420, ax = roadX(y0);
    this.cA = this.group(2, { convoy: true, name: '왕의 일행' }); this.#civs(this.cA, 70, y0, 6);
    this.gL = this.group(0, { name: '호위 군사', mode: 'hold', escort: true }); this.block(T_INF, this.gL, 40, ax - 80, y0 + 60, 6, 30); this.block(T_ARC, this.gL, 16, ax + 80, y0 + 40, 4, 28);
    this.gR = this.group(0, { name: '뒤를 막는 군사', mode: 'hold', escort: true, back: true }); this.block(T_INF, this.gR, 30, ax, y0 - 160, 6, 30);
    const hy = d2 === 'front' ? y0 + 220 : y0 - 240;
    this.hero = new Hero(ax, hy); this.hero.hp = this.hero.maxHp = 240; this.hero.dir = 2; this.hero.name = '지채문';
    this.guardGroup = this.group(0, { guard: true, name: '지채문 친위대' }); this.block(T_GCAV, this.guardGroup, 14, ax, hy + 40, 5, 40);
    this.civTotal = 70; this.quiver = 900; this.quiver0 = 900;
    this.n0 = [0, 0]; for (const g of this.groups) if (g.team < 2) this.n0[g.team] += g.members.length; this.n0[0] += 1; this.n0[1] = 1;
    this.saved = 0; this.lost = 0; this.freedN = 70;
  }
""")
cut('  // 중간 결정', '  step(dt) {', r"""  // 중간 결정: 첫 습격을 막은 뒤
  applyMid(c) { this.dec.mid = c; const S = this.st; if (c === 'hurry') { S.escort = true; this.ev('왕의 일행을 서둘러 앞으로 보냈다', 2); this.ping(this.hero.x, this.hero.y, '서둘러라!', 't'); } else { S.tight = true; this.ev('군사들이 일행을 바짝 둘러싸고 함께 걷게 했다', 2); this.ping(this.hero.x, this.hero.y, '대열을 좁혀라', 't'); } }
  applyLate(c) { this.dec.late = c; this.lateT = this.t; if (c === 'charge') { this.st.lastCharge = this.t; this.ev('지채문이 앞장서 덤벼드는 적을 쳤다', 3); } else { this.st.hold = true; this.ev('창을 세우고 일행을 감쌌다', 2); } }

""")
cut('    if (!S.alarm) {', '  // 백성: ', r"""    // 일행 위치(남은 일행의 가운데)
    let px = 0, py = 0, pc = 0; for (let i = 0; i < A.n; i++) if (A.alive[i] && TYPES[A.type[i]].civ && A.wp[i]) { px += A.x[i]; py += A.y[i]; pc++; } if (pc) { this.pX = px / pc; this.pY = py / pc; }
    const amb = (k, atY, name, side, inf, cav, arc, from) => { if (E[k] || !pc || this.pY < atY) return; E[k] = 1; const y = from === 'rear' ? Math.max(60, this.pY - 700) : this.pY + (from === 'front' ? 520 : 140), x = from === 'side' ? roadX(y) + side * 560 : roadX(y);
      const g = this.group(1, { name, hunt: true }); if (inf) this.block(T_KINF, g, inf, x, y, 6, 30); if (cav) this.block(T_KCAV, g, cav, x, y + (from === 'rear' ? -60 : 0), 6, 40); if (arc) this.block(T_KARC, g, arc, x + side * 120, y, 4, 26); this.n0[1] += inf + cav + arc;
      this.ev(`${name}가 ${from === 'rear' ? '뒤에서 쫓아왔다' : from === 'front' ? '앞길을 막았다' : '길옆 숲에서 덮쳤다'}`, 3); this.ping(x, y, name + '!', 'r', true); this.sfx('alarm'); if (!S.mainT) S.mainT = this.t; };
    const n = this.night ? .6 : .85, c = v => Math.round(v * n);
    amb('a1', 700, '숲속의 도적 떼', -1, c(40), 0, 0, 'side');
    amb('a2', 1300, '거란 추격 기병', 1, 0, c(36), 0, 'rear');
    amb('a3', 1900, '반란 무리', 1, c(50), 0, c(14), 'side');
    amb('a4', 2500, '거란 선봉', -1, c(50), c(24), 0, 'front');
    amb('a5', 2900, '거란 추격 기병', -1, 0, c(40), 0, 'rear');
    amb('a0', 450, '길목의 도적', 1, c(24), 0, 0, 'front'); amb('a6', 3150, '마지막 매복', 1, c(36), c(16), c(10), 'side');
    if (!E.help && this.pY > 2000) { E.help = 1; const g = this.group(0, { name: '고을 군사', mode: 'hold', escort: true }); this.block(T_INF, g, 36, roadX(this.pY + 300), this.pY + 300, 6, 30); this.n0[0] += 36; this.ev('지나던 고을의 군사가 호위에 합류했다', 2); this.ping(roadX(this.pY + 300), this.pY + 300, '고을 군사 합류', 't', true); }
  }
""")
# 일행은 길을 따라 남쪽으로. 붙잡히면 북쪽으로 끌려감
rep("return [dx / d, dy / d, S.escort ? .75 : .55, false]; }", "return [dx / d, dy / d, (S.escort ? .44 : .3) * (this.night ? .85 : 1), false]; }")
rep("if (A.wp[i] && kc && !ko) { A.wp[i] = 0; this.freedN--; if (!this.capLog || this.t - this.capLog > 8) { this.capLog = this.t; this.ping(A.x[i], A.y[i], '백성이 붙잡혔다', 'r'); } }", "if (A.wp[i] && kc && !ko) { A.wp[i] = 0; this.freedN--; if (!this.capLog || this.t - this.capLog > 8) { this.capLog = this.t; this.ping(A.x[i], A.y[i], '일행이 붙잡혔다', 'r'); } }")
# 호위 군사는 일행 곁을 따라 걷다가 적이 오면 맞섬
rep("      else { const f = this.#nearestFoe(g.cx, g.cy, 0); if (S.alarm && f && Math.hypot(f[0] - g.cx, f[1] - g.cy) < (g.kim && this.dec.d2 === 'split' && !S.escort ? 380 : 520)) { g.gx = f[0]; g.gy = f[1]; g.engaged = true; } else { g.gx = g.hx; g.gy = g.hy; g.engaged = false; } } // 지키는 부대도 적이 가까우면 맞붙음",
    "      else { const f = this.#nearestFoe(g.cx, g.cy, 0), R = S.tight ? 260 : 420; if (f && Math.hypot(f[0] - g.cx, f[1] - g.cy) < R) { g.gx = f[0]; g.gy = f[1]; } else if (this.pX != null) { g.gx = this.pX; g.gy = this.pY + (g.back ? -150 : 90); } else { g.gx = g.hx; g.gy = g.hy; } } // 일행 곁을 따라 걷다가 적이 가까우면 맞붙음")
cut('  wantsMid() {', '  civLeft()', r"""  wantsMid() { return !this.dec.mid && this.evs && this.evs.a1 && this.st.mainT && this.t - this.st.mainT > 14; }
  wantsLate() { return this.dec.mid && !this.dec.late && this.evs && this.evs.a4 && this.t - (this.a4T ??= this.t) > 3; }
""")
cut('  result() {', '/* ---------- 화면', r"""  result() {
    const A = this.army, [held, free] = this.civLeft(), sf = this.saved / this.civTotal, h = this.hero;
    const g = sf >= .9 ? 'S' : sf >= .75 ? 'A' : sf >= .55 ? 'B' : sf >= .35 ? 'C' : 'D';
    return { g, saved: this.saved * SCALE, lost: (this.lost + held) * SCALE, kKill: A.lost[1] * SCALE, gLoss: A.lost[0] * SCALE, t: this.t, sf, heroAlive: h && h.alive };
  }
}

""")
rep("StoryScreen.show('aejeon', SND, () => this.intro())", "StoryScreen.show('namhaeng', SND, () => this.intro())")
cut('  intro() {', '  endIntro()', r"""  intro() {
    this.cine = { t: 0, keys: [
      { t: 0, x: roadX(420), y: 420, w: 1000, cap: ['남쪽으로 떠나는 왕의 일행', '거란군이 개경으로 다가오자 현종은 남쪽으로 피난했다', '기록'] },
      { t: 3.2, x: roadX(1800), y: 1800, w: 1400, cap: ['험한 피난길', '도적과 반란 무리, 뒤쫓는 거란군', '연출'] },
      { t: 6.2, x: roadX(3300), y: 3300, w: 1000, cap: ['남쪽 끝까지', '지채문은 스스로 따라나서 왕을 지켰다', '기록'] },
      { t: 9 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1; $('skip').onclick = () => this.endIntro();
  }
""")
rep("if (H && H.alive) return [H.x + H.vx * .25, H.y - 40 + H.vy * .25];", "if (H && H.alive) return [H.x + H.vx * .25, H.y + 60 + H.vy * .25];")
cut('  brief1() {', '  startBattleUI() {', r"""  brief1() {
    const list = [
      { v: 'day', m: 'a_open', t: '낮에 큰길로 서두른다', p: ['일행이 빨리 감'], c: ['습격이 더 큼'] },
      { v: 'night', m: 'camp', t: '밤에 몰래 움직인다', p: ['습격이 작음'], c: ['일행이 느리고 어두움'] }
    ];
    this.sheet(`<h2>피난길 · 1010년 12월</h2><div class="sub">거란군이 개경으로 다가오자 현종은 남쪽으로 피난을 떠났다. 중랑장 지채문이 스스로 따라나섰다.</div>
      <div class="rep">지채문 등은 여러 어려움 속에서 나주까지 왕을 지켰다 <i class="hi">기록</i></div>
      <div class="rep">길·습격하는 무리·병력은 게임 연출 <i class="lo">연출</i></div>
      <div class="rep"><b>지채문</b>으로 싸운다. 왕의 일행이 <b>화면 아래 길 끝</b>까지 가야 한다. 적이 일행 곁에 붙으면 붙잡혀 끌려간다. 작은 습격이 여러 번 온다.</div>
      <h3>결정 1 · 언제 움직일까</h3>${this.opts(list)}<div class="tag">사람 1명 = 10명</div>`, true);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'front', m: 'head', t: '지채문이 앞장서 길을 연다', p: ['앞을 막는 적에 강함'], c: ['뒤가 비어 있음'] },
      { v: 'rear', m: 'rear', t: '지채문이 맨 뒤를 막는다', p: ['쫓아오는 적에 강함'], c: ['앞이 약함'] }
    ];
    this.sheet(`<h2>결정 2 · 지채문은 어디에 설까</h2><div class="sub">호위 군사는 일행 곁을 따라 걷는다(연출).</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.setRole('kim'); this.stage.applyPre(this.d1, v); this.view.buildScene(this.stage); this.startBattleUI(); });
  }
""")
rep("    } else this.msg('거란 선봉이 내려온다 · 백성이 빠져나갈 때까지 버티세요');", "    } else this.msg('왕의 일행을 지켜라 · 화면 아래 길 끝까지');")
cut('  mid() {', '  report() {', r"""  mid() {
    const s = this.stage, [held, free] = s.civLeft(), list = [
      { v: 'hurry', t: '일행을 서둘러 앞으로 보낸다', p: ['빨리 빠져나감'], c: ['군사와 떨어지기 쉬움'] },
      { v: 'tight', t: '군사가 일행을 바짝 감싼다', p: ['붙잡히는 사람이 줄어듦'], c: ['적을 덜 쫓음'] }];
    this.paused = true; this.sheet(`<h2>첫 습격을 넘겼습니다</h2><div class="sub">남은 일행 ${(free * SCALE).toLocaleString()} · 붙잡힌 일행 ${(held * SCALE).toLocaleString()} · 아직 길이 멀다</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
  late() {
    const s = this.stage, list = [
      { v: 'charge', t: '지채문이 앞장서 적을 친다', p: ['15초 동안 아주 세게 싸움'], c: ['일행 곁을 잠시 비움'] },
      { v: 'hold', t: '창을 세우고 일행을 감싼다', p: ['기병에 강함'], c: ['적이 줄지 않음'] }];
    this.paused = true; this.sheet(`<h2>전령 보고 — 거란 선봉이 앞길을 막았습니다</h2><div class="sub">고려 ${(s.alive[0] * SCALE).toLocaleString()} · 적 ${(s.alive[1] * SCALE).toLocaleString()}</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyLate(v); this.paused = false; });
  }
""")
cut('  report() {', '  tick(dt) {', r"""  report() {
    const s = this.stage, r = s.result();
    SND.bgm(/[SAB]/.test(r.g) ? 'win' : 'story'); if (!/[SAB]/.test(r.g)) SND.fx('lose');
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    ['hud', 'tools', 'log', 'pad', 'cmd', 'heroHp'].forEach(id => $(id).style.display = 'none'); this.view.full = true;
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">왕의 일행 ${Math.round(r.sf * 100)}%가 무사히 남쪽 길 끝에 닿았다.</div>
      <div class="big3"><div><b>${r.saved.toLocaleString()}</b><small>무사한 일행</small></div><div><b>${r.lost.toLocaleString()}</b><small>잃은 일행</small></div><div><b>${r.kKill.toLocaleString()}</b><small>물리친 적</small></div></div>
      <div class="rep">${r.heroAlive ? '지채문은 끝까지 일행 곁을 지켰다.' : '지채문이 크게 다쳤다.'}</div>
      <details><summary>판정 기준</summary><p>무사히 닿은 일행: S 90% 이상 · A 75% · B 55% · C 35% · D 그 아래.</p></details>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>실제 기록 보기</summary><p>1010년 말 거란군이 개경에 다가오자 현종은 남쪽 나주로 피난했다. 중랑장 지채문은 스스로 따라나서 왕을 호위했고, 일행이 나주까지 갈 수 있었던 데에는 그의 공이 컸다(한국민족문화대백과사전 「지채문」). 길·습격 무리·병력은 게임 연출이다.</p></details>
      ${StoryScreen.nextHtml("namhaeng")}<button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
""")
s = s.replace("<span class=\"chip good\">빠져나간 백성 ${(s.saved * SCALE).toLocaleString()}</span>", "<span class=\"chip good\">무사한 일행 ${(s.saved * SCALE).toLocaleString()}</span>")
rep("    const [held, free] = this.civLeft(); if (held + free === 0 && this.evs && this.evs.w6 && this.t > 280) return this.t - (this.allT ??= this.t) > 4;", "    const [held, free] = this.civLeft(); if (held + free === 0) return this.t - (this.allT ??= this.t) > 4;")
open(dst + '/src.html', 'w').write(s); print('ok')
