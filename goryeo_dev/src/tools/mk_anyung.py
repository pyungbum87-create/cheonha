# 흥화진 수성전 코드로 1장 「안융진의 화살」(993, 대도수·유방)을 만든다
s=open('/home/claude/ch1/src.html').read()
i=s.index('class StoryScreen'); head,body=s[:i],s[i:]
R=[
("StoryScreen.show('hh1'","StoryScreen.show('anyung'"),("StoryScreen.nextHtml(\"hh1\")","StoryScreen.nextHtml(\"anyung\")"),
("this.hero.name = '양규'","this.hero.name = '대도수'"),
("cap: ['거란 성종의 대군', '압록강을 건너 흥화진을 에워쌌다', '기록']","cap: ['소손녕의 거란군', '80만 대군이라 큰소리치며 청천강까지 내려왔다', '기록']"),
("cap: ['흥화진', '압록강 방면의 요충지 · 강동 6주의 성', '기록']","cap: ['안융진', '청천강 가의 진(鎭) · 이 판의 성 모양은 연출', '기록']"),
("cap: ['도순검사 양규', '항복하라는 권유를 물리치고 성을 지킨다', '기록']","cap: ['중랑장 대도수', '낭장 유방과 함께 진을 지킨다', '기록']"),
("<h2>흥화진 · 1010년 11월</h2><div class=\"sub\">거란 성종이 직접 대군을 이끌고 흥화진을 에워쌌다. 도순검사 양규는 진사 정성 등과 함께 성을 지킨다.</div>","<h2>안융진 · 993년</h2><div class=\"sub\">소손녕의 거란군이 봉산군을 깨뜨리고 청천강 가의 안융진으로 몰려왔다. 중랑장 대도수와 낭장 유방이 진을 지킨다.</div>"),
("<div class=\"rep\">양규가 성을 굳게 지키고 항복 권유를 물리쳤다 <i class=\"hi\">기록</i></div>","<div class=\"rep\">대도수와 유방이 안융진에서 거란군을 막아 더 나아가지 못하게 했다 <i class=\"hi\">기록</i></div>"),
("<div class=\"rep\">거란군 40만은 기록에 적힌 숫자 · 이 판의 병력과 공격 방향은 연출 <i class=\"lo\">연출</i></div>","<div class=\"rep\">80만은 소손녕이 내세운 숫자 · 이 판의 성 모양·병력·공격 방향은 연출(실제 안융진은 흙으로 쌓은 성) <i class=\"lo\">연출</i></div>"),
("<b>양규</b>를 직접 움직인다.","<b>대도수</b>를 직접 움직인다."),
("결정 2 · 양규는 어디에 설까","결정 2 · 대도수는 어디에 설까"),
("'흥화진을 지켜 내고 거란군을 물리쳤다.'","'안융진을 지켜 내고 거란군을 물리쳤다.'"),("'흥화진을 지켰다. 거란군은 아직 성 밖에 있다.'","'안융진을 지켰다. 거란군은 아직 성 밖에 있다.'"),("'흥화진이 무너졌다.'","'안융진이 무너졌다.'"),
("this.msg('거란군이 몰려온다 · 양규를 끌어 움직이세요')","this.msg('거란군이 몰려온다 · 대도수를 끌어 움직이세요')"),
("'진사 정성이 쓰러졌다'","'낭장 유방이 쓰러졌다'"),
]
for a,b in R:
    assert a in body,a; body=body.replace(a,b)
# 실제 기록 보기 문단 교체
a=body.index('<details><summary>실제 기록 보기</summary><p>1010년'); b=body.index('</details>',a)
body=body[:a]+'<details><summary>실제 기록 보기</summary><p>993년(성종 12) 소손녕이 이끈 거란군은 봉산군을 깨뜨린 뒤 청천강 가의 안융진을 쳤으나 중랑장 대도수와 낭장 유방에게 져 더 나아가지 못하고 항복만 재촉했다. 이어 서희가 소손녕과 담판해 거란군을 물러가게 했다(한국민족문화대백과사전 「안융진」). 성 모양과 병력은 게임 연출이다.</p>'+body[b:]

X=[("(g.guard ? (this.hero && this.hero.order === 'charge' ? 2.2 : 1.6) : 1);", "(g.guard ? (this.hero && this.hero.order === 'charge' ? 2.2 : 1.6) : 1); if (T.team === 0 && !A.lv[i] && A.y[i] > 1380 && A.y[i] < 1540) sp *= .4; // 청천강을 건널 때 느려짐"),
("const p = (this.hidden.snow ? .2 : .35) * (a.team === 0 && a.tl ? .8 : 1);", "const p = (this.hidden.snow ? .2 : .35) * (a.team === 0 && a.tl ? .8 : 1) * (hit >= 0 && TYPES[A.type[hit]].team === 0 && A.y[hit] > 1380 && A.y[hit] < 1540 ? 1.8 : 1);"),
("for (const [n, x, y, s] of this.decor) if (vis(x, y)) at.draw(r, n, x, y, s, 1, 0, 0, .6);", "for (const [n, x, y, s, rt] of this.decor) if (vis(x, y)) at.draw(r, n, x, y, s, 1, rt || 0, 0, rt ? .85 : .6);"),
("for (let y = 1150; y < 2500; y += 190) D.push(['stream', 220 + Math.sin(y / 300) * 30, FY(y), 1]); // 성 밖 개울", "for (let x = -60; x < WW + 100; x += 180) D.push(['stream', x, FY(1460) + Math.sin(x / 260) * 16, 1.15, Math.PI / 2]); // 청천강"),
("S.gateHp = S.gateHp0 = 2400;", "S.gateHp = S.gateHp0 = 2000; // 흙으로 쌓은 성: 성문이 조금 약함"),
("this.#formation(T_ALLY, this.mainGroup, 210, 800, 2150, 24, 30)", "this.#formation(T_ALLY, this.mainGroup, 180, 800, 2150, 24, 30)"),
("<b>대도수</b>를 직접 움직인다.", "<b>대도수</b>를 직접 움직인다. 거란군은 <b>청천강</b>을 건너야 성에 닿는다. 강을 건널 때 느려지고 화살에 약하다."),
]
for a,b in X:
    assert a in body,a; body=body.replace(a,b)
import re
body=body.replace("'양규가 서문 안쪽에서 출격을 준비했다'","'유방이 서문 안쪽에서 출격을 준비했다'")
body=re.sub(r"양규", "대도수", body)
# 숫자 표기: 거란군 40만 → 80만(주장)
body=body.replace('거란군 40만','거란군 80만(주장)')
head=re.sub(r'<title>[^<]*</title>','<title>안융진의 화살</title>',head); open('/home/claude/ch0/src.html','w').write(head+body); print('ok')
