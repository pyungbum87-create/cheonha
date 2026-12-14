import sys,re
g,KEY=sys.argv[1],sys.argv[2]; p=f'/home/claude/{g}/src.html'; s=open(p).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:70],s.count(a)); s=s.replace(a,b)
pfx=open('/tmp/pfx/pfx.min.js').read(); snd=open('/home/claude/shared/sound.js').read(); sto=open('/home/claude/shared/story.js').read()
i=s.index('<script>')
s=s[:i]+'<script>/* plinkfx (https://github.com/maximilianfeix/plinkfx) — 코드 MIT, 소리 CC0 */\n'+pfx+'\n</script>\n<script>\n'+snd+'\n'+sto+'\nconst SND = new Sound();\n</script>\n'+s[i:]
rep('<div id="load">','<div id="story"></div>\n<div id="load">')
rep('<button id="bView">전체 보기</button></div>','<button id="bView">전체 보기</button><button id="sndBtn">소리</button></div>')
rep('class Stage {\n  constructor(seed) {','class Stage {\n  constructor(seed) {\n    this.sfx = () => {};')
rep('    A.hp[j] -= dmg;','    A.hp[j] -= dmg; this.sfx(A.hp[j] <= 0 ? \'die\' : T.cav ? \'hitCav\' : \'hit\', A.x[j], A.y[j]);')
# shoot
a=s.index('  #shoot(i) {'); b=s.index('this.arrows.push(',a); e=s.index('\n',b); s=s[:e]+" this.sfx('bow', A.x[i], A.y[i]);"+s[e:]
rep("if (n) this.shake = Math.min(9, 3 + n);","if (n) this.shake = Math.min(9, 3 + n); this.sfx(n ? 'heroHit' : 'swing', h.x, h.y);")
rep("if (H.charge()) this.msg('돌격!');","if (H.charge()) { this.msg('돌격!'); SND.fx('charge'); }")
# newStage → story first
a=s.index('  newStage() {'); b=s.index('this.intro();',a)
s=s[:b]+"this.stage.sfx = (k, x, y) => this.sfx(k, x, y); if (this.attempt === 1) StoryScreen.show('"+KEY+"', SND, () => this.intro()); else { SND.bgm('story'); this.intro(); }"+s[b+len('this.intro();'):]
rep('  msg(s) {',"  sfx(k, x, y) { const f = this.lastF; let v = 1; if (f && x != null) v = Math.max(0, 1 - Math.hypot(x - f[0], y - f[1]) / (f[2] * .8)); if (k === 'alarm') { SND.bgm('battle'); v = 1; } if (k === 'gate') v = Math.max(v, .6); SND.fx(k, v); }\n  msg(s) {")
rep('this.view.draw(s, this.focus(dt));','this.view.draw(s, this.lastF = this.focus(dt));')
rep("  sheet(html, tall = false) { const s = $('sheet');","  sheet(html, tall = false) { SND.fx('page'); const s = $('sheet');")
rep("if (performance.now() < (this.lockUntil || 0)) return; cb(","if (performance.now() < (this.lockUntil || 0)) return; SND.fx('confirm'); cb(")
a=s.index('  report() {'); b=s.index('\n',s.index('r = s.result()',a))
s=s[:b]+"\n    SND.bgm('story'); SND.fx(/[SAB]/.test(r.g) ? 'win' : 'lose');"+s[b:]
s=re.sub(r'(\n\s*)(<button class="go" id="again">)',r'\1${StoryScreen.nextHtml("'+KEY+r'")}\2',s,count=1)
rep("$('bSpd').onclick =","const sb = $('sndBtn'); sb.textContent = SND.on ? '소리 켬' : '소리 끔'; sb.onclick = () => { sb.textContent = SND.toggle() ? '소리 켬' : '소리 끔'; };\n  $('bSpd').onclick =")
if g=='guju':
    rep("  startBattleUI() {","  startBattleUI() {\n    SND.bgm('battle'); SND.fx('start');")
else:
    rep("this.stage.applyPre(this.d1, v);","this.stage.applyPre(this.d1, v); SND.bgm(this.stage.st.alarm ? 'battle' : 'night'); SND.fx('start');")
    rep("if (S.alarm) return; S.alarm = true;","if (S.alarm) return; S.alarm = true; this.sfx('alarm', 800, 1200);")
    rep("if (S.gateHp <= 0) { S.gateOpen = true; this.walls.cache();","if (S.gateHp <= 0) { S.gateOpen = true; this.walls.cache(); this.sfx('gate', 800, 1500);")
    rep("if (key === 'W') S.westOpen = true; else S.sideOpen = true; this.walls.cache();","if (key === 'W') S.westOpen = true; else S.sideOpen = true; this.walls.cache(); this.sfx('gate', key === 'W' ? 260 : 1340, 700);")
open(p,'w').write(s); print('ok',g)
