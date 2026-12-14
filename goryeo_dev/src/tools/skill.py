import sys
g=sys.argv[1]; p=f'/home/claude/{g}/src.html'; s=open(p).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:70],s.count(a)); s=s.replace(a,b)
# Hero: 스킬 상태
rep("order: 'follow', orderT: 0 }); }","order: 'follow', orderT: 0, skT: 0, skCD: 6 }); }")
rep("this.orderT = Math.max(0, this.orderT - dt);","this.orderT = Math.max(0, this.orderT - dt); this.skT = Math.max(0, this.skT - dt); this.skCD = Math.max(0, this.skCD - dt);")
rep("  attack() {","  skill() { if (this.skCD > 0) return false; this.skT = this.skDur || 8; this.skCD = this.skCool || 30; return true; }\n  attack() {")
# 자동 베기: 가까운 적을 향해 돌아서 벰(버튼 없음)
auto="""    if (!h.commander && h.atkT < 0 && h.cd <= 0 && h.chargeT <= 0) { let best = -1, bd = 92; G.each(h.x, h.y, 100, j => { if (A.alive[j] && !A.lv[j] && !A.gone[j] && TYPES[A.type[j]].team === 1) { const d = Math.hypot(A.x[j] - h.x, A.y[j] - h.y); if (d < bd) { bd = d; best = j; } } }); if (best >= 0) { h.dir = (Math.round(Math.atan2(A.y[best] - h.y, A.x[best] - h.x) / (Math.PI / 4)) + 8) % 8; h.attack(); } }
"""
if g=='guju':
    a=s.index("    if (!h.commander && h.atkT < 0 && h.cd <= 0) {"); e=s.index('\n',a)+1; s=s[:a]+auto+s[e:]
    rep('<div id="pad"><button id="bCharge" class="big r">돌격<small id="cdTxt"></small></button></div>','<div id="pad"><button id="bSkill" class="sk">쐐기진<small id="skTxt"></small></button><button id="bCharge" class="big r">돌격<small id="cdTxt"></small></button></div>')
    rep("    bc.addEventListener('pointerup', cend);","    const bs = $('bSkill'); bs.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.q.push({ c: 'skill' }); bs.classList.add('down'); setTimeout(() => bs.classList.remove('down'), 160); });\n    bc.addEventListener('pointerup', cend);")
    rep("if (H.charge()) { this.msg('돌격!'); SND.fx('charge'); } } $('cdTxt')","if (H.charge()) { this.msg('돌격!'); SND.fx('charge'); } } else if (c.c === 'skill') s.heroSkill(); $('skTxt').textContent = H.skCD > 0 ? Math.ceil(H.skCD) + '초' : ''; $('bSkill').classList.toggle('ready', H.skCD <= 0); $('bSkill').classList.toggle('on', H.skT > 0); $('cdTxt')")
    # 쐐기진: 즉시 돌격 + 6초 동안 친위 기병 빠르고 세게
    rep("  #heroKill() {","""  // 장수 스킬(김종현 쐐기진): 바로 돌격, 6초 동안 따르는 기병이 빠르고 세게 들이침
  heroSkill() { const h = this.hero; if (!h || !h.alive || h.commander) return; h.skDur = 6; h.skCool = 28; if (!h.skill()) return; h.cd = 0; h.charge(); this.ping(h.x, h.y, '쐐기진 돌격!', 't', false); this.ev('김종현이 기병을 쐐기 모양으로 모아 들이쳤다', 2); this.sfx('start', h.x, h.y); this.sfx('charge', h.x, h.y); this.shake = 6; }
  #heroKill() {""")
    # 데미지·속도
    rep("const r = h.commander ? 700 : 240;","if (h.skT > 0 && this.groups[A.grp[i]].guard) dmg *= 1.6; const r = h.commander ? 700 : 240;")
    rep("if (T.cav && g.mode === 'charge' && !A.flee[i]) sp *= 1.25;","if (T.cav && g.mode === 'charge' && !A.flee[i]) sp *= 1.25; if (g.guard && this.hero && this.hero.skT > 0) sp *= 1.45;")
else:
    a=s.index("    if (h.atkT >= 0 && !h.hitDone && h.atkT > .17) {"); s=s[:a]+auto+s[a:]
    rep('<button data-c="charge" class="big r">돌격</button><button data-c="atk" class="big">베기</button></div>','<button data-c="skill" id="bSkill" class="sk">결사<br>함성<small id="skTxt"></small></button><button data-c="charge" class="big r">돌격</button></div>')
    rep("if (c === 'atk') H.attack(); else if (c === 'charge')","if (c === 'atk') H.attack(); else if (c === 'skill') s.heroSkill(); else if (c === 'charge')")
    rep("} else if (this.ctl) while (this.ctl.take());","$('skTxt').textContent = H.skCD > 0 ? Math.ceil(H.skCD) + '초' : ''; $('bSkill').classList.toggle('ready', H.skCD <= 0); $('bSkill').classList.toggle('on', H.skT > 0); } else if (this.ctl) while (this.ctl.take());")
    rep("  #heroKill() {","""  // 장수 스킬(양규 결사 함성): 8초 동안 주변 아군이 세게 싸우고, 가까운 적은 밀려나며 다친 적은 달아남
  heroSkill() { const h = this.hero, A = this.army; if (!h || !h.alive) return; h.skDur = 8; h.skCool = 30; if (!h.skill()) return;
    this.army.grid.each(h.x, h.y, 260, j => { if (!A.alive[j] || A.lv[j] || TYPES[A.type[j]].team !== 1) return; const dx = A.x[j] - h.x, dy = A.y[j] - h.y, d = Math.hypot(dx, dy) || 1; if (d > 250) return; const T = TYPES[A.type[j]]; A.px[j] += dx / d * 300 / T.mass; A.py[j] += dy / d * 300 / T.mass; A.fl[j] = .5; A.st[j] = 3; A.stT[j] = .3; if (A.hp[j] < T.hp * .5 && Math.random() < .35) { A.flee[j] = 1; this.fleeN = (this.fleeN || 0) + 1; } });
    this.ping(h.x, h.y, '결사 함성!', 't', false); this.ev('양규가 크게 외치자 친위대가 죽기를 각오하고 덤볐다', 2); this.sfx('start', h.x, h.y); this.shake = 7; }
  #heroKill() {""")
    rep("const h = this.hero; if (h && h.alive && Math.abs(h.x - A.x[i]) < 220","const h = this.hero; if (h && h.alive && h.skT > 0 && Math.abs(h.x - A.x[i]) < 340 && Math.abs(h.y - A.y[i]) < 340) dmg *= 1.4; if (h && h.alive && Math.abs(h.x - A.x[i]) < 220")
# 공통 CSS + 스킬 켜짐 표시(바닥 고리)
rep("#pad button.down{","#pad button.sk{border-color:#7fd0c8;font-size:13px}#pad button.sk.ready{box-shadow:0 0 0 3px #7fd0c866}#pad button.sk.on{background:#1f5f5ae0}#pad small{display:block;font-size:10px;opacity:.85}\n#pad button.down{")
rep("if (H && H.alive) at.draw(r, 'ring', H.x, H.y, .6, 1, 0, -.9, .5);","if (H && H.alive) { at.draw(r, 'ring', H.x, H.y, .6, 1, 0, -.9, .5); if (H.skT > 0) at.draw(r, 'ring', H.x, H.y, 1.6 + Math.sin(stage.t * 6) * .12, 1, 0, -.9, .35); }") if s.count("if (H && H.alive) at.draw(r, 'ring', H.x, H.y, .6, 1, 0, -.9, .5);")==1 else None
open(p,'w').write(s); print('ok',g, s.count("H.skT > 0) at.draw"))
