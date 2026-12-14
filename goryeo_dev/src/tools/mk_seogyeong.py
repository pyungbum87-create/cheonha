# 삼수채 코드로 7장 「서경을 지켜라」(1010.12, 지채문·탁사정): 작은 병력으로 서경 앞 거란 진을 치는 소규모 전투
import shutil, os, re
src = '/home/claude/samsu'; dst = '/home/claude/seogyeong'
if not os.path.exists(dst):
    os.makedirs(dst); [shutil.copytree(f'{src}/{d}', f'{dst}/{d}') for d in ('img', 'snd')]; shutil.copy(f'{src}/build.py', dst); shutil.copy(f'{src}/atlas.json', dst)
s = open(src + '/src.html').read()

def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)

def cut(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

s = re.sub(r'<title>[^<]*</title>', '<title>서경을 지켜라</title>', s, count=1)
s = re.sub(r'<meta name="claude:search" content="[^"]*"', '<meta name="claude:search" content="1010년 지채문과 탁사정이 항복하려던 서경에 들어가 거란군을 물리친 이야기를 바탕으로 한 소규모 전투"', s, count=1)
s = re.sub(r"const WW = (\d+), WH = (\d+), SCALE = 100;", r"const WW = \1, WH = \2, SCALE = 10;", s, count=1)
assert 'SCALE = 10;' in s
cut('  #placeKhitan() {', '  // 결정 1', r"""  #placeKhitan() {
    this.kL = this.group(1, { cav: true, name: '거란 기병' }); this.block(T_KCAV, this.kL, 40, 1100, 1050, 10, 40);
    this.kR = this.group(1, { cav: true, name: '거란 기병 2' }); this.block(T_KCAV, this.kR, 35, 1900, 1050, 10, 40);
    this.kC = this.group(1, { cav: true, name: '거란 중앙 기병' }); this.block(T_KCAV, this.kC, 20, 1500, 980, 10, 40);
    this.kI = this.group(1, { name: '거란 보병' }); this.block(T_KINF, this.kI, 140, 1500, 820, 16, 30);
    this.kA = this.group(1, { arch: true, name: '거란 궁수' }); this.block(T_KARC, this.kA, 30, 1500, 700, 20, 30);
    this.kG = this.group(1, { name: '거란 장수' }); this.cmd = this.army.add(T_KGEN, 1500, 640, this.kG); this.groups[this.kG].members.push(this.cmd); this.block(T_KCAV, this.kG, 12, 1500, 600, 6, 40);
  }
""")
cut('  #placeGoryeo(d1, d2) {', '  // 총사령관 명령', r"""  #placeGoryeo(d1, d2) {
    const iy = 2250;
    this.gC = this.group(0, { name: '서경 수비군' }); this.block(T_INF, this.gC, 150, 1500, iy, 15, 30);
    this.gL = this.group(0, { name: '서경 좌군' }); this.block(T_INF, this.gL, 60, 1000, iy + 30, 8, 30);
    this.gR = this.group(0, { name: '서경 우군' }); this.block(T_INF, this.gR, 60, 2000, iy + 30, 8, 30);
    this.gA = this.group(0, { arch: true, name: '서경 궁수' }); this.block(T_ARC, this.gA, 50, 1500, d1 === 'archers' ? iy - 200 : iy + 260, 17, 28);
    const pos = { left: [400, 1700], right: [2600, 1700], rear: [1500, 2700] }[d2];
    this.hero = new Hero(pos[0], pos[1]); this.hero.hp = this.hero.maxHp = 220; this.hero.dir = 6; this.hero.name = '지채문';
    this.guardGroup = this.group(0, { guard: true, cav: true, name: '지채문 기병' }); this.block(T_GCAV, this.guardGroup, 30, pos[0], pos[1] + 60, 6, 44);
    this.n0 = [0, 0]; for (const g of this.groups) this.n0[g.team] += g.members.length; this.n0[0] += 1;
  }
""")
rep("    if (d1 === 'archers') this.ev('궁수를 앞세워 화살로 먼저 맞기로 했다', 1); if (d1 === 'wide') this.ev('세 진을 넓게 펼쳐 세웠다', 1); if (d1 === 'deep') this.ev('검차를 앞세우고 진을 두텁게 세웠다', 1);\n    this.ev(`강조가 ${{ left: '서쪽', right: '동쪽', rear: '본진 뒤' }[d2]}에 섰다`, 1);",
    "    this.ev({ deep: '성문 앞에 진을 두텁게 세웠다', wide: '성 앞에 넓게 펼쳐 섰다', archers: '성벽 아래에 궁수를 앞세웠다' }[d1], 1);\n    this.ev(`지채문 기병이 ${{ left: '서쪽', right: '동쪽', rear: '성문 뒤' }[d2]}에서 기다렸다`, 1);")
rep("if (Tj.brace && T.cav && this.dec.d1 === 'deep' && !(S.surpriseG > this.t)) dmg *= .7;", "if (Tj.brace && T.cav && this.dec.d1 === 'deep') dmg *= .8; if (T.team === 0 && S.burned) dmg *= 1.15;")
cut('  #events() {', '  // 적장 돌진', r"""  #events() {
    const E = this.evs || (this.evs = {}), A = this.army, S = this.st;
    const spawn = (t, gid, n, x, y, cols, gap) => { this.block(t, gid, n, x, y, cols, gap); this.n0[this.groups[gid].team] += n; };
    // 탁사정의 군사가 들어옴(시간 벌기를 골랐으면 더 일찍)
    if (this.dec.mid && !E.tak && this.t - this.midT > (S.delay ? 12 : 30)) { E.tak = 1; const g = this.group(0, { name: '탁사정의 군사', mode: 'charge', hx: 2700, hy: 2300 }); spawn(T_INF, g, 70, 2750, 2500, 10, 30); spawn(T_GCAV, g, 24, 2750, 2300, 8, 44); this.ev('동북면에서 탁사정의 군사가 서경에 들어왔다', 3); this.ping(2700, 2300, '탁사정 합류', 't', true); this.sfx('start'); }
    if (this.dec.mid && !E.kr && this.t - this.midT > 45 && !S.kRouted) { E.kr = 1; const g = this.group(1, { name: '거란 증원 기병', cav: true, hx: 1500, hy: 420, gx: 1500, gy: 420, wave: 0 }); spawn(T_KCAV, g, 60, 1500, 60, 10, 40); this.groups[g].mode = 'hold'; this.ev('거란 증원 기병이 북쪽에서 몰려왔다', 3); this.ping(1500, 300, '거란 증원', 'r', true); this.sfx('alarm'); }
  }
""")
rep("- (S.surpriseG > this.t ? 18 : S.surpriseHit ? 6 : 0) + (S.guard ? 4 : 0);", "+ (S.burned ? 8 : 0) - (S.delay && !(this.evs && this.evs.tak) ? 6 : 0);")
cut('  applyMid(c) {', '  applyLate(c)', r"""  applyMid(c) {
    this.dec.mid = c; this.midT = this.t; const S = this.st;
    if (c === 'burn') { S.burned = true; this.ev('지채문이 항복 문서를 빼앗아 불태우자 군사들이 끝까지 싸우기로 했다', 3); this.ping(this.hero.x, this.hero.y, '항복은 없다!', 't', true); }
    else { S.delay = true; this.ev('항복을 의논하는 척 시간을 벌며 탁사정을 기다렸다', 2); this.ping(this.hero.x, this.hero.y, '시간을 벌어라', 't'); }
  }
""")
rep("wantsMid() { return !this.dec.mid && this.t > 36; }", "wantsMid() { return !this.dec.mid && this.t > 12; }")
rep("StoryScreen.show('samsu', SND, () => this.intro())", "StoryScreen.show('seogyeong', SND, () => this.intro())")
rep('${StoryScreen.nextHtml("samsu")}', '${StoryScreen.nextHtml("seogyeong")}')
cut('  intro() {', '  endIntro()', r"""  intro() {
    this.cine = { t: 0, keys: [
      { t: 0, x: 1500, y: 900, w: 2000, cap: ['서경 앞의 거란군', '강조를 이긴 거란군이 서경에 항복을 권했다', '기록'] },
      { t: 3, x: 1500, y: 2350, w: 2000, cap: ['흔들리는 서경', '부유수 원종석 등이 항복하려 했다', '기록'] },
      { t: 6, x: 2600, y: 1900, w: 1400, cap: ['중랑장 지채문', '항복 문서를 빼앗아 불태웠다', '기록'] },
      { t: 9 } ] };
    $('cine').style.display = 'block'; $('skip').style.display = 'block'; this.capK = -1; $('skip').onclick = () => this.endIntro();
  }
""")
cut('  brief1() {', '  startBattleUI() {', r"""  brief1() {
    const list = [
      { v: 'deep', m: 'deep', t: '성문 앞에 두텁게 선다', p: ['기병을 버팀'], c: ['양 옆이 얇음'] },
      { v: 'wide', m: 'wide', t: '성 앞에 넓게 펼친다', p: ['옆을 덜 내줌'], c: ['한 곳이 뚫리기 쉬움'] },
      { v: 'archers', m: 'archers', t: '궁수를 앞세운다', p: ['접근 전에 화살 피해'], c: ['궁수가 먼저 다침'] }
    ];
    this.sheet(`<h2>서경 · 1010년 12월</h2><div class="sub">강조를 꺾은 거란이 서경에 항복을 권하자 부유수 원종석 등이 따르려 했다. 지채문이 이를 막고 탁사정과 함께 거란군에 맞선다.</div>
      <div class="rep">지채문은 항복 문서를 빼앗아 불태우고, 탁사정과 함께 서경에 들어가 거란군을 물리쳤다 <i class="hi">기록</i></div>
      <div class="rep">싸움터 모양·병력은 게임 연출 · 작은 싸움 <i class="lo">연출</i></div>
      <div class="rep"><b>지채문</b>으로 싸운다. 병력이 적다. 기병으로 옆구리를 찌르고 장수를 노려라.</div>
      <h3>결정 1 · 수비군을 어떻게 세울까</h3>${this.opts(list)}<div class="tag">병사 1명 = 10명</div>`, true);
    this.bind(list, v => { this.d1 = v; this.brief2(); });
  }
  brief2() {
    const list = [
      { v: 'left', m: 'left', t: '서쪽에서 기다린다', p: ['거란 옆구리'], c: ['성문이 멂'] },
      { v: 'right', m: 'right', t: '동쪽에서 기다린다', p: ['거란 옆구리'], c: ['성문이 멂'] },
      { v: 'rear', m: 'rear', t: '성문 뒤에서 기다린다', p: ['어디든 감'], c: ['옆구리 기습이 어려움'] }
    ];
    this.sheet(`<h2>결정 2 · 지채문 기병은 어디서 기다릴까</h2><div class="sub">기병 300(연출)이 지채문을 따른다.</div>${this.opts(list)}`, true);
    this.bind(list, v => { this.hide(); this.stage.setRole(this.role); this.stage.applyPre(this.d1, v); this.startBattleUI(); });
  }
""")
rep("    } else this.msg('화면을 끌어 강조를 움직이세요');", "    } else this.msg('화면을 끌어 지채문을 움직이세요');")
cut('  mid() {', '  bossSheet() {', r"""  mid() {
    const s = this.stage, list = [
      { v: 'burn', t: '항복 문서를 불태우고 싸운다', p: ['수비군 사기↑ · 더 세게 싸움'], c: ['탁사정이 늦게 옴'] },
      { v: 'delay', t: '의논하는 척 시간을 번다', p: ['탁사정이 일찍 옴'], c: ['그동안 수비군이 흔들림'] }];
    this.paused = true; this.sheet(`<h2>거란 사신 — 항복하라는 문서가 왔습니다</h2><div class="sub">부유수 원종석은 문서를 받아들이려 한다. 지채문은 어떻게 할까.</div>${this.opts(list)}`);
    this.bind(list, v => { this.hide(); s.applyMid(v); this.paused = false; });
  }
""")
cut('  report() {', '  tick(dt) {', r"""  report() {
    const s = this.stage, r = s.result(), f = n => (n * SCALE).toLocaleString();
    SND.bgm(/[SAB]/.test(r.g) ? 'win' : 'story'); if (!/[SAB]/.test(r.g)) SND.fx('lose');
    const key = s.log.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 3).sort((a, b) => a.t - b.t);
    ['hud', 'tools', 'log', 'pad', 'cmd', 'heroHp'].forEach(id => $(id).style.display = 'none'); this.view.full = true;
    this.sheet(`<div class="grade">${r.g}</div><h2>전과 보고</h2><div class="sub">${s.st.gRouted ? '서경 수비군이 무너졌다.' : s.st.kRouted ? '서경 앞의 거란군을 물리쳤다.' : '서경을 지켰다.'}</div>
      <div class="big3"><div><b>${r.kKill.toLocaleString()}</b><small>쓰러뜨린 거란</small></div><div><b>${r.gLoss.toLocaleString()}</b><small>고려 손실</small></div><div><b>${s.st.burned ? '불태움' : '시간 벌기'}</b><small>항복 문서</small></div></div>
      <div class="rep">${s.hero ? (s.hero.alive ? `지채문이 직접 ${f(s.hero.kills)}명을 쓰러뜨렸다.` : '지채문이 앞장서다 크게 다쳤다.') : ''}</div>
      <h3>결정적이었던 순간</h3>${key.map(e => `<div class="rep">${e.s}</div>`).join('')}
      <details><summary>실제 기록 보기</summary><p>1010년 강조가 진 뒤 거란이 서경에 항복을 권하자 부유수 원종석 등이 따르려 했다. 중랑장 지채문은 항복 문서를 빼앗아 불태우고, 동북면도순검사 탁사정과 함께 서경에 들어가 거란군을 물리쳤다(한국민족문화대백과사전 「지채문」). 싸움터 모양과 병력은 연출이다.</p></details>
      ${StoryScreen.nextHtml("seogyeong")}<button class="go" id="again">다시 하기</button>`, true);
    $('again').onclick = () => { this.hide(); this.newStage(); };
  }
""")
rep("    if (this.t < 300) return false;\n", "")
rep("wantsLate() { return this.dec.mid && !this.dec.late && ((this.st.kRouted && this.evs && this.evs.k3) || this.t > 275); }", "wantsLate() { return this.dec.mid && !this.dec.late && (this.st.kRouted || this.t > 150); }")
open(dst + '/src.html', 'w').write(s); print('ok')
