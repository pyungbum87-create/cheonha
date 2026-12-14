# 보상형 광고 '원군 부르기'를 각 전투 게임에 넣음(다시 돌려도 같은 결과)
import sys, re
ADS = open('/home/claude/shared/ads.js').read() + '\n' + open('/home/claude/shared/meta.js').read() + "\nfunction JS(w, a, b) { const c = (w || '').charCodeAt((w || ' ').length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); } // 받침 있으면 a(이/을), 없으면 b(가/를)\n"

def patch_text(s):
    # 글 고치기: 다른 장에서 가져온 장수 이름·지명이 그대로 남지 않게(장수 이름은 판의 장수로, 조사도 맞춤)
    s = re.sub(r"this\.ev\('(양규|강민첨|김종현)(?:가|이) 거란 행렬 한가운데로 뛰어들었다'", "this.ev(`${JS(this.hero.name, '이', '가')} 거란 행렬 한가운데로 뛰어들었다`", s)
    s = re.sub(r"this\.ev\('(양규|강민첨)(?:가|이) 크게 외치자", "this.ev(`${JS(this.hero.name, '이', '가')} 크게 외치자", s)
    s = re.sub(r"(this\.ev\(`\$\{JS\(this\.hero\.name, '이', '가'\)\} 크게 외치자[^']*)'", r"\1`", s)
    s = s.replace("this.ev('김종현이 기병을 쐐기 모양으로 모아 들이쳤다', 2)", "this.ev(`${JS(this.hero.name, '이', '가')} 기병을 쐐기 모양으로 모아 들이쳤다`, 2)")
    if "StoryScreen.show('guju'" not in s:
        s = s.replace("this.ev('김종현 기병이 거란군의 옆구리를 들이쳤다', 3)", "this.ev(`${this.hero ? this.hero.name : '고려'} 기병이 거란군의 옆구리를 들이쳤다`, 3)")
        s = s.replace("'거란군이 무너져 북쪽 석천으로 달아났다'", "'거란군이 무너져 북쪽으로 달아났다'").replace("'석천 너머까지 쫓으라 명했다'", "'달아나는 적을 끝까지 쫓으라 명했다'")
    # 앞·뒷모습: 실제로 움직인 방향이 '가려던 방향'과 같을 때만 바꿈(밀려서 뒤로 밀릴 때 앞뒤가 깜빡이지 않게)
    s = s.replace('#bDam{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom));z-index:12;', '#bDam{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom));z-index:9;')
    # 앞·뒷모습 바꿈은 새 방향이 0.3초(앞↔뒤 곧바로는 0.7초) 이어질 때만: 밀치기·떨림으로 깜빡이지 않게
    s = s.replace("if (ay > ax * 1.25 && ay > .3) A.vd[i] = A.dvy[i] < 0 ? 1 : 2; else if (ax > ay * .9 && ax > .3) A.vd[i] = 0;", "{ const VT = A.vdT && A.vdT.length >= A.x.length ? A.vdT : (A.vdT = new Float32Array(A.x.length)); let nv = A.vd[i]; if (ay > ax * 1.25 && ay > .3 && (Math.abs(A.fvy[i]) < .15 || A.dvy[i] * A.fvy[i] > 0)) nv = A.dvy[i] < 0 ? 1 : 2; else if (ax > ay * .9 && ax > .3) nv = 0; const tj = A.tgt[i]; if (tj >= 0 && A.alive[tj] && Math.abs(A.x[tj] - A.x[i]) + Math.abs(A.y[tj] - A.y[i]) < TYPES[A.type[i]].reach + 70) nv = 0; if (nv !== A.vd[i]) { VT[i] += dt; if (VT[i] > (A.vd[i] && nv ? .35 : .12)) { A.vd[i] = nv; VT[i] = 0; } } else VT[i] = 0; }")
    # 전투 판: 시작(이야기·소개·작전) 화면은 음악 없이, 전투에 들어가면 전투 음악
    if 'class TalkGame' not in s: s = s.replace("  bgm(mood) {\n", "  bgm(mood) {\n    if (mood === 'story') mood = null;\n", 1)
    # 따르라 / 제자리로: 장수 곁의 병사를 데리고 다니다가 원래 자리로 돌려보냄
    s = s.replace("      else if (A.flee[i]) {", "      else if (A.fol && A.fol[i] && !A.flee[i]) { const [ux, uy, act] = this.followThink(i, T, dt, () => this.#think(i, T, g, dt)); mx = ux; my = uy; if (act) { A.mv[i] = 0; continue; } }\n      else if (A.flee[i]) {", 1)
    s = s.replace("    let h = `<h3>다음 이야기</h3>", "    let h = Meta.resultBox(key) + `<h3>다음 이야기</h3>", 1)
    s = s.replace('${N.ready ? `<a href="${N.url}" target="_blank" rel="noopener">열기 ›</a>` : \'준비 중\'}', '${Meta.inBundle() ? `<a href="../${N.k}/index.html">다음 장으로 ›</a>` : N.ready ? `<a href="${N.url}" target="_blank" rel="noopener">열기 ›</a>` : \'준비 중\'}', 1)
    # 1) 광고 모듈(SND 바로 뒤)
    s = re.sub(r'\n/\* ADS-BEGIN \*/.*?/\* ADS-END \*/', '', s, flags=re.S)
    i = s.index('const SND = new Sound();') + len('const SND = new Sound();')
    s = s[:i] + '\n/* ADS-BEGIN */\n' + ADS + '/* ADS-END */' + s[i:]
    if 'class TalkGame' in s: return s
    # 2) 버튼
    if 'id="adHelp"' not in s: s = s.replace('<div id="story"></div>', '<button id="adHelp"></button><div id="story"></div>', 1)
    # 3) 판 쪽: 위기 판정 + 원군
    s = re.sub(r'  nearDefeat\(\) \{.*?\n  callReinforce\(\) \{.*?\n', '', s, flags=re.S)
    if 'this.eMor = 100' in s and 'this.enemyGroup' in s and 'T_AXE' in s and 'this.aMor = 96' in s:   # 수성전(고려 = team 1)
        kind = 'castle'
        meth = """  nearDefeat() { return this.phase === 'battle' && this.t > 30 && !this.st.routed && this.eMor < 45; }
  callReinforce() { const g = this.group(1, [], { hold: true, name: '부름에 달려온 원군' }); this.#formation(T_AXE, g, Math.round(70 * (this.aidMul || 1)), 800, 420, 14, 30); for (const i of this.groups[g].members) this.groups[this.enemyGroup].members.push(i); this.nEnemy0 += 70; this.adBoost = 12; this.ev('원군이 뒷문으로 달려 들어왔다', 3); this.ping(800, 380, '원군 도착!', 't', true); }
"""
        mor = 'this.eMor = '
    elif 'this.aMor = 100 - 80 * aLoss' in s:   # 곽주성(고려 = team 0, 공격)
        kind = 'raid'
        meth = """  nearDefeat() { return this.phase === 'battle' && this.t > 30 && !this.st.withdraw && this.aMor < 45; }
  callReinforce() { const ag = this.group(0, [[800, 2350], [800, 1500]], { charge: true, name: '부름에 달려온 원군' }); this.#formation(T_ALLY, ag, Math.round(120 * (this.aidMul || 1)), 800, 2560, 12, 30); this.nAlly0 += 120; this.adBoost = 12; this.ev('원군이 성 밖에서 달려왔다', 3); this.ping(800, 2450, '원군 도착!', 't', true); }
"""
        mor = 'this.aMor = '
    else:   # 벌판·산길 싸움(고려 = team 0)
        kind = 'field'
        meth = """  nearDefeat() { return this.phase === 'battle' && this.t > 30 && !this.st.gRouted && this.mors && this.mors[0] < 45; }
  callReinforce() { const n = Math.max(20, Math.round(this.n0[0] * .14 * (this.aidMul || 1))), h = this.hero, x = clamp(h && h.alive ? h.x : WW / 2, 200, WW - 200), y = clamp((h && h.alive ? h.y : WH * .7) + 260, 200, WH - 120);
    const g = this.group(0, { name: '부름에 달려온 원군', mode: 'charge', hx: x, hy: y }); this.block(T_INF, g, Math.round(n * .75), x, y, 10, 30); this.block(T_GCAV, g, Math.round(n * .25), x, y + 120, 8, 44); this.n0[0] += n; this.adBoost = 12; this.ev('부름을 받은 원군이 달려왔다', 3); this.ping(x, y, '원군 도착!', 't', true); }
"""
        mor = 'const mg = '

    # 창병 버티기 자세(그림이 있으면): 적 기병이 가까이 있고 멈춰 있을 때. 판정은 0.5초마다만(가볍게)
    s = s.replace("nm = A.wk[i] ? (vf || fr.walk)[(A.anim[i] * (T.cav ? 9 : 7) | 0) % fr.walk.length] : vf ? vf[1] : fr.idle[0]; if (vf) ns = 1; }", "nm = (T.brace && at.f.gs_brace && !A.wk[i] && stage.braceNear && stage.braceNear(i)) ? 'gs_brace' : A.wk[i] ? (vf || fr.walk)[(A.anim[i] * (T.cav ? 9 : 7) | 0) % fr.walk.length] : vf ? vf[1] : fr.idle[0]; if (vf && nm !== 'gs_brace') ns = 1; }")
    s = s.replace("? 'gs_brace' : A.wk[i] ? (vf || fr.walk)[(A.anim[i] * (T.cav ? 9 : 7) | 0) % fr.walk.length] : vf ? vf[1] : fr.idle[0]; if (vf) ns = 1; }", "? 'gs_brace' : A.wk[i] ? (vf || fr.walk)[(A.anim[i] * (T.cav ? 9 : 7) | 0) % fr.walk.length] : vf ? vf[1] : fr.idle[0]; if (vf && nm !== 'gs_brace') ns = 1; }")
    s = re.sub(r"  braceNear\(i\) \{[^\n]*\n", "", s)
    meth += "  braceNear(i) { const c = this.bc || (this.bc = {}), e = c[i]; if (e && this.t - e[0] < .5) return e[1]; const A = this.army, tm = TYPES[A.type[i]].team; let v = false; A.grid.each(A.x[i], A.y[i], 170, j => { if (!v && A.alive[j] && !A.flee[j] && TYPES[A.type[j]].cav && TYPES[A.type[j]].team !== tm && TYPES[A.type[j]].team !== 2) v = true; }); c[i] = [this.t, v]; return v; }\n"
    HT = 1 if kind == 'castle' else 0
    meth += ("  setFollow(m) { const A = this.army, h = this.hero, L = A.x.length; if (!h || !h.alive) return 0; for (const [k, C] of [['fol', Uint8Array], ['fk', Int16Array], ['fhx', Float32Array], ['fhy', Float32Array]]) if (!A[k] || A[k].length < L) { const o = A[k], a = new C(L); if (o) a.set(o); A[k] = a; }\n"
      "    if (m === 1) { const c = []; for (let i = 0; i < A.n; i++) { const T = TYPES[A.type[i]]; if (A.alive[i] && !(A.gone && A.gone[i]) && !A.flee[i] && !(A.lv && A.lv[i]) && !(A.cl && A.cl[i]) && !(A.sleep && A.sleep[i]) && T.team === __HT__ && !T.civ) { const d = Math.hypot(A.x[i] - h.x, A.y[i] - h.y); if (d < 420) c.push([d, i]); } } c.sort((a, b) => a[0] - b[0]); let k = 0; for (const [, i] of c.slice(0, 60)) { if (A.fol[i] !== 1) { A.fhx[i] = A.x[i]; A.fhy[i] = A.y[i]; } A.fol[i] = 1; A.fk[i] = k++; } this.folN = k; return k; }\n"
      "    let k = 0; for (let i = 0; i < A.n; i++) if (A.fol[i] === 1) { A.fol[i] = 2; k++; } this.folN = 0; return k; }\n"
      "  followThink(i, T, dt, th) { const A = this.army, h = this.hero, r = th(); if (r[2] && (A.st[i] === 6 || A.st[i] === 4)) return r; if (A.fol[i] === 1 && (!h || !h.alive)) { A.fol[i] = 2; this.folN = 0; }\n"
      "    const tj = A.tgt[i], hd = A.fol[i] === 1 && h ? Math.hypot(h.x - A.x[i], h.y - A.y[i]) : 0; if (tj >= 0 && A.alive[tj] && Math.hypot(A.x[tj] - A.x[i], A.y[tj] - A.y[i]) < 100 && hd < 240) return r;\n"
      "    let gx, gy; if (A.fol[i] === 1) { const f = this.folDir || [0, -1], k = A.fk[i], b = 70 + (k / 8 | 0) * 36, c = (k % 8 - 3.5) * 36; gx = h.x - f[0] * b - f[1] * c; gy = h.y - f[1] * b + f[0] * c; } else { gx = A.fhx[i]; gy = A.fhy[i]; }\n"
      "    const dx = gx - A.x[i], dy = gy - A.y[i], d = Math.hypot(dx, dy); if (d < 16) { if (A.fol[i] === 2) A.fol[i] = 0; return [0, 0, false]; } const q = Math.min(2.4, Math.max(1, d / 140)); return [dx / d * q, dy / d * q, false]; }\n").replace("__HT__", str(HT))
    # 고려군이 다 쓰러지면 바로 끝(결정 창도 안 띄움)
    meth += "  wiped() { const a = this.alive; return this.phase === 'battle' && this.t > 30 && Array.isArray(a) && a[0] < 4; }\n"
    s = re.sub(r"\n  (wantsMid|wantsLate|wantsBoss)\(\) \{ ", lambda m: f"\n  {m.group(1)}() {{ if (this.wiped && this.wiped()) return false; ", s)
    # 적이 다 쓰러지거나 달아나면 시간을 채우지 않고 8초 뒤 끝냄(배열 alive = 벌판·산길, 수성전은 alive.a = 거란)
    # 적이 다 쓰러지거나 달아나면: 5분 전이면 다음 거란군이 올 때까지 시간을 6배로 빨리 넘기고, 그 뒤면 8초 뒤 끝냄
    FOE = {'field': "Array.isArray(a) && a[1] === 0", 'castle': "a && a.a === 0"}.get(kind)
    if FOE: meth += ("  foeGone() { const a = this.alive; if (this.phase !== 'battle' || this.t < 40 || !(" + FOE + ")) { this.fgT = null; this.lull = false; return false; }\n"
        "    if (this.fgT == null) { this.fgT = this.t; this.ev(this.t < 285 ? '눈앞의 거란군을 모두 물리쳤다 · 다음 거란군이 올 때까지 빨리 넘긴다' : '거란군이 모두 쓰러지거나 달아났다', 3); }\n"
        "    this.lull = this.t < 285 && this.t - this.fgT > 2; return this.t >= 285 && this.t - Math.max(this.fgT, 285) > 6; }\n")
    s = re.sub(r"\n  (wantsMid|wantsLate)\(\) \{ ", lambda m: f"\n  {m.group(1)}() {{ if (this.fgT != null && this.t >= 285) return false; ", s)
    s = s.replace("\n  done() {\n", "\n  done() {\n    if (this.wiped && this.wiped()) return this.t - (this.wipeT ??= this.t) > 4;\n    if (this.foeGone && this.foeGone()) return true;\n", 1)
    i = s.index('\n  done() {') + 1; s = s[:i] + meth + s[i:]
    # 4) 사기에 원군 효과
    if '(this.adBoost || 0)' not in s:
        i = s.index(mor); j = s.index(';', i); s = s[:j] + ' + (this.adBoost || 0) + (this.metaMor || 0)' + s[j:]
    # 5) 진행 쪽: 버튼 보이기·광고 보기
    s = re.sub(r'  adTick\(\) \{.*?\n  callAd\(\) \{.*?\n', '', s, flags=re.S)
    g_meth = """  adTick() { const b = $('adHelp'), s = this.stage; this.folTick(); if (s.phase === 'battle' && !s.metaApplied) Meta.applyTo(s); if (!b) return; const show = s.phase === 'battle' && !this.paused && !s.adUsed && ADS.left() > 0 && !!(s.nearDefeat && s.nearDefeat()); if (show !== this.adShown) { this.adShown = show; b.style.display = show ? 'block' : 'none'; if (show) { b.innerHTML = `원군 부르기<small>광고를 보면 지원군이 옵니다 · 오늘 ${ADS.left()}번 남음</small>`; b.onclick = () => this.callAd(); } } }
  folTick() { const s = this.stage, h = s && s.hero; if (!h || h.commander || !s.setFollow || !$('pad')) return; let b = $('bFol');
    if (!b) { b = document.createElement('button'); b.id = 'bFol'; b.className = 'sk'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (s.phase !== 'battle' || this.paused) return; const n = s.setFollow(s.folN ? 2 : 1); SND.fx('confirm'); s.ev(!n ? (s.folN === 0 && b._t === '따르라' ? `${h.name} 곁에 따를 병사가 없다` : '돌아갈 병사가 없다') : s.folN ? `병사 ${n}명이 ${h.name}의 뒤를 따른다` : `병사 ${n}명이 원래 자리로 돌아간다`, 1); }); $('pad').prepend(b); }
    const v = Math.hypot(h.vx || 0, h.vy || 0); if (v > 25) { const f = this.stage.folDir || [h.vx / v, h.vy / v]; f[0] += (h.vx / v - f[0]) * .08; f[1] += (h.vy / v - f[1]) * .08; const m = Math.hypot(f[0], f[1]) || 1; this.stage.folDir = [f[0] / m, f[1] / m]; }
    const t = s.folN ? `제자리로<small>${s.folN}명</small>` : '따르라'; if (b._t !== t) { b._t = t; b.innerHTML = t; } }
  callAd() { const s = this.stage; if (s.adUsed) return; this.paused = true; $('adHelp').style.display = 'none'; ADS.show('원군 부르기').then(ok => { this.paused = false; this.adShown = null; if (ok) { s.adUsed = true; s.callReinforce(); this.msg('원군이 달려온다!'); SND.fx('start'); } }); }
"""
    i = s.index('\n  tick(dt) {') + 1; s = s[:i] + g_meth + s[i:]
    # 결과 문구: 장수가 쓰러뜨린 수가 0이면 문장 빼기, 이/가는 이름에 맞게
    s = re.sub(r"s\.hero\.alive \? `([가-힣]+)(?:이|가) 직접 \$\{([^`]*?)\}명을 쓰러뜨렸다\.`", lambda m: "s.hero.alive ? (s.hero.kills ? `${JS(s.hero.name || '" + m.group(1) + "', '이', '가')} 직접 ${" + m.group(2) + "}명을 쓰러뜨렸다.` : '')", s)
    s = re.sub(r"'([가-힣]+)(?:이|가) 앞장서다([^']*)'", lambda m: "`${JS(s.hero.name || '" + m.group(1) + "', '이', '가')} 앞장서다" + m.group(2) + "`", s)
    s = re.sub(r"\$\{((?:g\.|h\.)?name)\}(?:이|가) ", lambda m: "${JS(" + m.group(1) + ", '이', '가')} ", s)
    s = s.replace('for (let k = 0; k < this.speed; k++) s.step(Math.min(dt, .05));', 'for (let k = 0; k < this.speed * (s.lull ? 6 : 1); k++) s.step(Math.min(dt, .05));')
    if 'this.adTick();' not in s: s = s.replace('\n  tick(dt) {\n', '\n  tick(dt) {\n    this.adTick();\n', 1)
    assert 'this.adTick();' in s
    return s
