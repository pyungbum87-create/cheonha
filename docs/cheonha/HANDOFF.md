# 천하등용 인수인계 (2026-12-14, 빌드 v43.1 · 1214)

> 새 대화는 이 파일부터 읽는다. 같은 폴더의 `00_READ_ME_FIRST.md`(v29)·`README_먼저읽기.md`(v28)는 옛 기록이라 지금 구조와 다르다.
> 바뀐 내용 전체: `V30_CHANGES.md`(최신이 위, v39~v43). 사용자는 "사장님", 나는 "베파". 한국어로만.

## 1. 지금 상태
- 정식 주소: https://pyungbum87-create.github.io/cheonha/ (중국어 zh.html). 저장소 `pyungbum87-create/cheonha` 맨 위 폴더가 천하등용이다.
- **세로 360×750 캔버스**(v33부터). 아래 배치 표 `window.V33L={top:50,panel:566,infoY:572,rowY:642,rowH:48,row2Y:694,botY:742}`.
- 오프라인 캐시: 루트 `sw.js` 이름 `cheonha-main-24`. 파일을 바꾸면 +1, 새 js는 CORE 목록에 추가.
- 빌드 표시: index/zh의 `window.__verTxt='v43.1 · 1214'`.

## 2. 최근 작업 (2026-12-08~09)
| 버전 | 내용 |
| --- | --- |
| v39~v39.2 | 병법 카드 8종·천장(12/35), 신화 초상화, 카드 아이콘·틀, 그림 법적 점검(복제 의심 0, 조조·사마의 교체), 스토어 자료 |
| v40 | 그림체 통일: 타이틀 키아트·로고, 나무/붉은/돌 버튼 틀, HUD 판, 승패 문장(art/ui/) |
| v41 | 안내 띠를 아래 정보 줄로, 보스 고유 기술 5종(크기는 그대로)+위쪽 체력 줄, 병법 연계 4쌍, 카드 고른 뒤 광고로 한 등급 올리기 |
| v42 | 황건: 민심·[구휼]·의병 봉기 / 적벽: [화선]·동남풍 / 도감 히든 신화 재료 힌트 |
| v43 | 1~22라운드 적 수 최대 1.7배(한 마리 체력↓, 4~16라운드 총 체력 1.3배), 짝수 라운드 3회 러시, 처치 금 총량 유지 / 타격감: 찌그러짐·밀려남, 피해 숫자 묶기, 타격 소리, 성 밖 60명↑ 붉은 테두리 |

## 3. 사장님 확인 대기 (다음 대화 첫 질문)
1. v42: 황건·적벽에서 버튼을 "누르고 싶어지는지". 좋으면 나머지 시나리오 4개에도 고유 방식을 넣는다.
2. v43: 짝수 라운드 러시가 쫄깃한지, 손맛이 나아졌는지, 13~14라운드가 너무 빡빡하지 않은지(봇 24판 중 2판이 이 구간에서 무너짐).
3. 보류로 정한 것: 「오늘의 전장」(사장님이 이번엔 제외).

## 4. 🔴 막혀 있는 것 — 먼저 처리
- **객체지향 검사:** 2026-12-14 v43.1에서 기준 안으로 되돌림(덮어쓰기 107→88, 종류별 분기 204→199, 남의 값 직접 수정 18→16). 커밋 전 자동 검사가 켜져 있으니(`git config core.hooksPath .githooks`) **새 기능은 아래 5절 규칙으로만 붙인다.** 검사를 건너뛰고 올리지 않는다.
  - 남은 빚: 본체(index/zh)와 v31~v38의 덮어쓰기 88곳은 그대로다. 본체를 클래스로 나누는 큰 정리는 아직 안 했다.
- **출시 막는 것(이전부터):** 실제 광고 SDK 연결(platform.js `CHEONHA_REWARDED_AD`), 약관 붉은 칸 운영자 정보, 음원 2곡 출처, 통계 외부 전송처. 출시 순서는 **구글 플레이 먼저**(사장님 결정).

## 5. 파일 구조
- `index.html`(한) / `zh.html`(중): 본체. **항상 둘 다 같이 고친다.** 뒤에 `guard.js → v31.js … v38.js → ext.js → v39.js … v43.js` 순서로 덧붙임.
- **새 기능 붙이는 규칙(ext.js):** 본체 함수를 `window.fn=(o=>function(){…})(fn)`로 덮어쓰지 않는다. `EXT.around('fn',function(o,…인자){const A=Array.prototype.slice.call(arguments,1); … o.apply(this,A) …})`로 등록한다(`EXT.list()`로 붙은 곳 확인). 적 체력은 `MOB.heal(e,양)`·`dmgEnemy`로만 바꾼다. 적 종류별 처리는 `if(e.kind==='…')` 대신 종류→효과 표(예: v39 `RUMOR`)로. 시나리오 체력 배수 같은 숫자는 v31 `BAL` 표에.
- 덧붙임 파일 역할: ext 확장 관리자(HookHost·MobActions) · v31 밸런스 표(BAL) · v32 병법 카드·적 종류(방패·치유)·카드 창 · v33 세로 배치 · v39 카드 8종·천장·신화 초상화 · v40 그림 틀 · v41 보스 기술·연계·광고 강화 · v42 시나리오 방식·힌트 · v43 웨이브·타격감.
- 주의: 봇은 `g.paused=true`로 `update(dt)`를 직접 부르므로, 덮어쓰기에서 `g.paused`로 일찍 빠져나가면 봇 결과가 틀어진다(v39에서 겪음).
- 관문 돌파 `legion.html`·`legion_core.js`(전투 계산, 바이트 고정)·`legion_ui.js`, 공통 `platform.js`, 약관 `legal.html`/`legal-zh.html`.
- 그림: `art/`(ui/, portraits_m.webp, icons_cards.webp, card_f0~3.webp, title_key.webp). 아직 안 쓴 그림: `docs/cheonha/assets_pending/`(보상·적 아이콘, UI 틀 시트).
- 스토어 자료: `docs/cheonha/store/`(512 아이콘, 1024×500 대표 그림, 1080×1920 스크린샷 5장, v40 화면).

## 6. 검사·도구
- **푸시 전 필수:** 저장소 상위 폴더에서 `python3 -m http.server 8765` → `python3 docs/cheonha/qa/qa.py 결과폴더` 12/12(WebKit 포함). 이 작업 공간에서는 서버가 명령마다 꺼지므로 `(setsid nohup python3 -m http.server 8765 >/dev/null 2>&1 &); sleep 1`을 매번 앞에 붙인다. qa_out 변경은 커밋 전에 되돌린다.
- **밸런스 봇:** `docs/cheonha/lab/`의 `bot.js`·`bot2.js`·`run_bot.py`. 서버를 띄우고 `python3 run_bot.py jobs.json out.json`. 작업 예: `{"mode":"end"|"scn","si":0~5,"tier":0,"fac":0~3|null,"o":{"lv":0,"trace":1}}`. 결과에 라운드·승패·별·라운드별 [최대 적, 평균 적, 처치], 황건 봉기 수(up)·적벽 화선 수(wf). 기준 작업 목록 `v43j2.json`.
  - 기준값(v43, 군영 0): 끝없는 전장 평균 33.3R(v41 34.8), 시나리오 쉬움 12판 중 10승.
- **그림 자르기:** `docs/cheonha/lab/slice.py`(마젠타 배경 빼기 + 연결 성분으로 낱장 분리).
- 푸시 방법: 한 커밋 = 한 게임(저장소 README 「게임 분리 규칙」). 다른 세션이 다른 게임을 계속 올리므로 `git fetch` 후 `git rebase --onto origin/main`으로 내 커밋만 올린다. 얕은 받기(--depth)에서는 `git log -- index.html`이 틀린 결과를 줄 수 있으니 `git show origin/main:index.html`로 확인.

## 7. 관련 문서·페이지
- 출시 보완 평가(Doc): 「천하등용 출시 보완 평가」 id 6599fbe8-ecfa-4a49-be86-0957d15759dc
- 설계서: https://claude.ai/artifact/RS3tUSVDKMzfzN62VxtHVJ · 관문 돌파 설계서: https://claude.ai/artifact/Af3bNHEcSohDH6dYEb4oAr
- 그림 생성: 사장님 크롬의 ChatGPT(이 세션 창·새 채팅만). 받은 그림은 사장님 PC 다운로드 폴더 → 작업 공간으로 가져와 slice.py.

## 8. 고정 규칙
- 사장님 이메일·개인정보는 밖으로 보내지 않는다. ChatGPT에도 개인정보 금지. 비밀번호는 대신 입력하지 않는다.
- ChatGPT 답은 참고용. 원문·봇 수치로 확인한 것만 쓴다. 상의한 대화 제목은 사장님께 알린다(최근: 「타격감과 웨이브 설계」).
- 사장님께 드리는 최종 문서에는 ChatGPT·베파·Claude·AI 이름을 넣지 않는다(날짜만, 작성자 없음).
- 다른 게임 폴더는 건드리지 않는다. 사장님 피드백 "실수가 너무 많다" → 아이폰(WebKit) 확인과 qa.py 12/12 없이는 올리지 않는다.
