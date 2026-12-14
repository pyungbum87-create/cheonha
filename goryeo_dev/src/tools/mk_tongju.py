# 흥화진 수성전 코드로 5장 「통주성의 문」(1010.12, 최질·홍숙)을 만든다
s=open('/home/claude/ch1/src.html').read()
i=s.index('class StoryScreen'); head,body=s[:i],s[i:]
R=[
("StoryScreen.show('hh1'","StoryScreen.show('tongju'"),("StoryScreen.nextHtml(\"hh1\")","StoryScreen.nextHtml(\"tongju\")"),
("this.hero.name = '양규'","this.hero.name = '최질'"),
("cap: ['거란 성종의 대군', '압록강을 건너 흥화진을 에워쌌다', '기록']","cap: ['삼수채에서 이긴 거란군', '승세를 타고 통주성으로 몰려왔다', '기록']"),
("cap: ['흥화진', '압록강 방면의 요충지 · 강동 6주의 성', '기록']","cap: ['통주성', '강조의 본군이 무너진 뒤 남은 성', '기록']"),
("cap: ['도순검사 양규', '항복하라는 권유를 물리치고 성을 지킨다', '기록']","cap: ['중랑장 최질', '홍숙 등과 함께 성문을 굳게 닫았다', '기록']"),
("<h2>흥화진 · 1010년 11월</h2><div class=\"sub\">거란 성종이 직접 대군을 이끌고 흥화진을 에워쌌다. 도순검사 양규는 진사 정성 등과 함께 성을 지킨다.</div>","<h2>통주성 · 1010년 12월</h2><div class=\"sub\">삼수채에서 강조의 군대가 무너졌다. 승세를 탄 거란군이 통주성으로 몰려온다. 중랑장 최질과 홍숙 등이 성을 지킨다.</div>"),
("<div class=\"rep\">양규가 성을 굳게 지키고 항복 권유를 물리쳤다 <i class=\"hi\">기록</i></div>","<div class=\"rep\">최질·홍숙 등이 성문을 닫고 끝까지 통주성을 지켜 냈다 <i class=\"hi\">기록</i></div>"),
("<div class=\"rep\">거란군 40만은 기록에 적힌 숫자 · 이 판의 병력과 공격 방향은 연출 <i class=\"lo\">연출</i></div>","<div class=\"rep\">이 판의 성 모양·병력·공격 방향은 연출 <i class=\"lo\">연출</i></div>"),
("<b>양규</b>를 직접 움직인다.","<b>최질</b>을 직접 움직인다."),
("결정 2 · 양규는 어디에 설까","결정 2 · 최질은 어디에 설까"),
("'흥화진을 지켜 내고 거란군을 물리쳤다.'","'통주성을 지켜 내고 거란군을 물리쳤다.'"),("'흥화진을 지켰다. 거란군은 아직 성 밖에 있다.'","'통주성을 지켰다. 거란군은 아직 성 밖에 있다.'"),("'흥화진이 무너졌다.'","'통주성이 무너졌다.'"),
("this.msg('거란군이 몰려온다 · 양규를 끌어 움직이세요')","this.msg('거란군이 몰려온다 · 최질을 끌어 움직이세요')"),
("'진사 정성이 쓰러졌다'","'홍숙이 쓰러졌다'"),
]
for a,b in R:
    assert a in body,a; body=body.replace(a,b)
# 실제 기록 보기 문단 교체
a=body.index('<details><summary>실제 기록 보기</summary><p>1010년'); b=body.index('</details>',a)
body=body[:a]+'<details><summary>실제 기록 보기</summary><p>1010년 11~12월 삼수채에서 강조의 군대를 깨뜨린 거란군이 통주성을 쳤으나, 중랑장 최질·홍숙 등이 성을 끝까지 지켜 냈다. 이 승리로 개경까지 내려간 거란군의 뒷길이 막혔다(한국민족문화대백과사전 「통주전투」). 성 모양과 병력은 게임 연출이다.</p>'+body[b:]

X=[("    this.nEnemy0 = this.groups[this.enemyGroup].members.length;\n    // 거란군의 공격", "    if (this.refugee) { const rg = this.group(1, [], { hold: true, name: '삼수채 패잔병' }); this.#formation(T_AXE, rg, 60, 800, 560, 12, 30); for (const i of this.groups[rg].members) this.groups[this.enemyGroup].members.push(i); this.ev('삼수채에서 살아 돌아온 군사들을 성 안에 받아들였다', 2); } else this.ev('성문을 열지 않았다. 성 밖에서 쫓기던 군사들이 베였다', 2);\n    this.nEnemy0 = this.groups[this.enemyGroup].members.length;\n    // 거란군의 공격"),
("+ (S.counterT > this.t ? 6 : 0);", "+ (S.counterT > this.t ? 6 : 0) - (this.t < 70 ? (this.refugee ? 4 : 10) : 0); // 삼수채 패배 소식에 흔들림"),
("this.#formation(T_ALLY, this.mainGroup, 210, 800, 2150, 24, 30)", "this.#formation(T_ALLY, this.mainGroup, 225, 800, 2150, 24, 30)"),
("this.bind(list, v => { this.hide(); this.stage.applyPre(this.d1, v);", "this.bind(list, v => this.brief3(v));\n  }\n  brief3(v0) {\n    const L3 = [{ v: 'take', m: 'reserve', t: '성문을 열어 패잔병을 받아들인다', p: ['군사 600이 늘어남'], c: ['겁먹은 소문이 퍼짐(사기 조금↓)'] }, { v: 'shut', m: 'gate', t: '성문을 닫고 열지 않는다', p: ['성문이 안전함'], c: ['성 밖에서 베이는 것을 봄(사기 크게↓)'] }];\n    this.sheet(`<h2>결정 3 · 삼수채에서 쫓겨 온 군사들</h2><div class=\\\"sub\\\">강조의 군대가 무너졌다. 살아남은 군사들이 성문 앞에서 문을 열어 달라 외친다. 거란 기병이 바로 뒤에 있다(연출).</div>${this.opts(L3)}`, true);\n    this.bind(L3, r => { const v = v0; this.hide(); this.stage.refugee = r === 'take'; this.stage.applyPre(this.d1, v);"),
]
for a,b in X:
    assert a in body,a; body=body.replace(a,b)
import re
body=body.replace("'양규가 서문 안쪽에서 출격을 준비했다'","'홍숙이 서문 안쪽에서 출격을 준비했다'")
body=re.sub(r"양규", "최질", body)
# 숫자 표기: 거란군 40만 → 80만(주장)
body=body.replace('거란군 40만','거란군 40만')
head=re.sub(r'<title>[^<]*</title>','<title>통주성의 문</title>',head); open('/home/claude/tongju/src.html','w').write(head+body); print('ok')
