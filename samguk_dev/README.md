# 삼국지 천하대결 (samguk) — 이어받기 파일

- 테스트 주소: https://pyungbum87-create.github.io/cheonha/samguk/ (첫 화면에 "빌드 MM-DD HH:MM")
- 요청 규격 BattleRequest v2: 장수(gid·무용·지력·통솔)·도우미·사기·훈련·계책(boost: mine·tac·k)·계절·성 방어도. 계책 성공 여부는 전략에서 정해진 그대로(전투에서 다시 판정하지 않음).
- 정체: **난세2(전략·인생)가 본체**, 싸우는 순간만 천군 방식 실시간 전투로 치르는 통합판. 2026-12-06에 난세2(nanse2)와 천군 전투 엔진(cheongun_dev)을 복사해 갈라져 나옴. 원래 두 게임은 그대로 둔다.
- 구조: `samguk/index.html` = 난세2 본체(원본 `samguk_dev/strategy/`), `samguk/battle/` = 전투 화면(원본 `samguk_dev/src/`). 난세2 전투 화면의 「실시간 전투」 단추 → `battle/?ext=1`을 전체 화면으로 띄우고 postMessage로 상황(BattleRequest)을 보냄 → 전투 끝나면 결과(BattleResult: 승패·손실 비율)를 받아 난세2 전투에 반영(`RT.apply` → `endB` → `finishBattle`).
- 저장 이름 앞말: `sgtd_` (전략: `sgtd_n5-*`, IndexedDB `sgtd_nanse` / 전투: `sgtd_cg_*` 등). 게임 장부: tools/games.json `samguk`.
- 객체지향 기준: 난세2·천군에서 물려받은 코드라 tools/oop_baseline.json에 `samguk` 기준(종류별 분기 917, 외부 수정 106)을 등록함(2026-12-06 사장님 승인). 늘리면 커밋 실패. 새 코드는 처음부터 클래스로, 손대는 곳만 그때그때 정리하고 줄면 `--lower samguk`.

## 빌드·확인
```
cd /home/claude/cheonha && python3 samguk_dev/build.py      # 전투 → samguk/battle/index.html
cd samguk_dev/strategy/src && ESBUILD=/opt/npm-tools/node_modules/@esbuild/linux-x64/bin/esbuild bash rebuild.sh && cp min.html ../../../samguk/index.html && rm -f min.html spliced.html dbg.html   # 전략(난세2). brotli 필요: pip install --break-system-packages brotli
python3 -m http.server 8766 --directory /home/claude/cheonha  # 그다음 /samguk/?dev=1
```
- 문법: index.html의 가장 긴 <script>를 /tmp/chk.js로 빼서 `node --check`. 한 줄 코드 끝에 `//` 주석 금지(`/* */`만).
- 시험 훅: `__j.jJump(n)`, `__j.jStart()`, `__api.W`, `__api.step(W)`, `window.__rg()`(cam 등). 시험 판 2개는 JST 맨 끝(`__j.JST.length-2` 수성, `-1` 언덕).

## 천군에서 바뀐 것 (2026-12-06)
| 파일 | 내용 |
|---|---|
| src/sim/battlefield.js (새 파일) | `HeightMap`(언덕 높이), `CityWall`(성벽·성문, 못 지나가는 구역 = 그림 크기, 성벽 위 통로 높이), `BattleField`(판의 hills·cityWall을 읽어 묶음, 아군 궁병을 성벽 위에 고정, 성문 체력, 내리막 가속·오르막 감속) |
| src/render/render.js | `w2s`가 높이만큼 위로 그림(언덕·성벽 위 병사), `FieldPainter`(언덕·성벽·성문 그림), 바닥 `field2` |
| src/sim/battle.js | 판 시작 시 `W.field`, 매 틱 `field.tick`, 이동 속도에 경사 반영 |
| src/sim/journey_rules.js | 성벽 위 고정 병사는 밀려나지 않음, 성벽 위 궁병 사거리 1.6배 |
| src/ui/game_ui.js | 판마다 최소 확대 `camMin`(병사가 너무 작아지지 않게) |
| src/campaign/nanse_trial.js (새 파일) | 시험 판 2개: 수성·성문을 지켜라 / 야전·언덕 위 매복 |
| src/campaign/journey.js | 첫 화면 = 시험 판 2개 단추(?ext=1이면 메뉴 없이 상황 대기), 판 데이터의 hills·cityWall·camMin·ext 전달 |
| src/campaign/ext_bridge.js (새 파일, v2) | `ExtBattle`: 상황 → 판 데이터(병력 비율 dm, 병종 비율, 지형=언덕, 공성/수성=성벽·attSide), 적장 = 이름 있는 대장(boss), 도우미 = 동료(천군 동료 그림·기술을 빌리고 이름만 난세2 장수, `compRef.disp`), `StatMap`(무용·통솔·훈련 → 배율), `ScenarioBuilder`(계책별 시작 연출: 매복=아군 1/4이 언덕에서 4초 뒤 돌격, 화공=적진 불길 3곳, 돌격=기병 앞줄 2초 뒤, 매복 당함=4초 뒤 적 복병, 방진=사기), 결과 화면 → 「전략 화면으로」 단추로 회신 |
| src/sim/stage_events.js | 사건 `look`(카메라가 잠깐 그 지점을 비춤) 추가 |
| strategy/src/game_src.html | 난세2 원본 + 저장 이름 분리 + 전투 화면에 「실시간 전투」 단추 + `RT`(전투 화면 띄우기·결과 반영, `RT.frame`은 같은 battleId 결과만 한 번 받음) + 일기토 화면 「실시간 일기토」 단추(`RT.duel` → 결과를 `B.ds.mh/fh`·`duelFinish`로 기존 일기토 정산) |

### 2026-12-06 공성·수성·일기토 디테일 (지피티 상담 「통합 게임 설계」 반영)
| 항목 | 내용 (수치는 상담 권장값, 밸런스 시험 전) |
|---|---|
| 성벽 위 병사 공격 | 아래 궁병이 성벽 위를 쏠 수 있음(피해 0.8배, 성가퀴 엄폐). 성벽 위 궁병 사거리 1.6 → **1.3배**, 성벽 위는 한 줄만(약 40명, 나머지는 성 안). 성벽 위 수비군은 근접 피해 0.8배 |
| 사다리 | `cityWall.ladders`(x 목록, 기본 190·560), `ladderAt` 14초. 걸리면 그 자리만 통로가 열림 — **공격하는 쪽만 지나감**(벽 칸 6번째 값 = 지나갈 수 있는 쪽). 통로 안 오르막 높이, 이동 45%. 공격 쪽 창·방패 부대 하나씩 자동으로 사다리로. 주인공도 공격할 때는 사다리로 올라갈 수 있음. 그림 `p_ladder`(공격 쪽이 위면 성벽 뒤에 끝만 보임) |
| 충차 | `Ram`(그림 `p_ram`): 6초에 나와 성문 앞까지 밀고 와 4초마다 성문 −6. 위에서 올 땐 그림 그대로(누각 뒤), 아래에서 칠 땐 머리가 위로 돌려 그림 — 앞·뒤 모습 그림이 생기면 교체 |
| 성문 | `Gate` 클래스. 붙은 병사 피해는 14명분까지(×0.07/초). 성문 체력 수성 220 / 공성 150 |
| 수성 기물 | `CityWall.dropTick`: 20초부터 18초마다 사다리·성문 앞 중 공격군이 가장 붐비는 곳(없으면 충차)에 끓는 기름(타는 웅덩이)·낙석을 번갈아. 한 번에 최대 10명(`hazard.cap`). 충차는 맞을 때마다 −40 |
| 일기토 | `campaign/duel_stage.js` `DuelStage`: 사각 보이지 않는 벽(태그 `ring`) 안에 두 장수, 양쪽 병사 36명씩 둘러서 구경(`watch` = 기술에 안 맞음, 아군은 npc). 적장 = 기존 적장 AI + 무력별 빌린 기술(`eskKey`: 0~49 청각, 50~ 거암, 70~ 혈창, 85~ 묵진산, 95~ 위천극). 체력·공격 = StatMap × `BOSS_HP 60`·`BOSS_DMG 4.2`. 60초 무승부, 무쌍 50에서 시작, 확대 2.9, 군대 지휘 화면 숨김(`body.duel`), 오른쪽 위 적장 체력. 자동 봇 시험: 70 대 70 → 31~36초 승, 70 대 92 → 20초 패, 90 대 60 → 29초 승, 60 대 99 → 13초 패 |
| 판 종류 | `ExtBattle.KINDS`(duel → DuelStage, 그 밖 → FieldKind): 판 만들기·첫 틱·결과·결과 표를 판 종류 클래스가 맡음 |

### 2026-12-06 가볍게 만들기 (지피티 상담 「성능 최적화 전략」)
| 항목 | 전 → 후 |
|---|---|
| battle/index.html | 6.6MB → 3.7MB (안 쓰는 인물 그림: 계급별 주인공 5종·산적·늑대·두목·백서린·윤천익·진무현, 마을 그림 VILA 전부, 숲 띠·바위 소품 뺌). 주인공 차림은 만인장(hero5) 하나로 고정 |
| 음악 | 9곡 18MB → 4곡 2.2MB (전투·두목·승리·패배만, 56kbps 모노, 승리 45초·패배 50초로 자르고 끝을 흐리게) |
| 동작 시트(anim) | 11MB → 3.3MB (안 쓰는 시트 지움, 남은 시트 webp 품질 76) |
| 배경 소품(bg) | 4.9MB → 쓰는 23장만 |
| 미리 불러 두기 | 전략 화면이 뜨고 4초 뒤 전투 화면을 화면 밖에 몰래 띄움(`RT.warm`) → 동작 그림·아틀라스까지 준비(`ExtBattle.WARM`). 「실시간 전투」를 누르면 그 화면을 꺼내 바로 시작, 끝나면 버리고 1.5초 뒤 새로 준비 |
| 소개 화면 | 천군 인물 그림 대신 난세2 초상화(../portraits, `req.*.general.img`), 도우미 얼굴도. 같은 내용 줄 겹침 정리 |
| 글자 | 조사 자동(`jo(이름, "을/를")`), 상단 시간·적군 숫자 겹침 정리, 계급 글자 숨김, 「천군 방식」 문구 뺌 |
| 남은 큰 일 | 중국 접속: GitHub Pages는 해외라 느림(지피티 추정 원인의 약 45%). 홍콩 CDN(ICP 불필요) 또는 중국 본토 CDN(ICP 필요) 이전은 사장님 결정 필요. 코드 쪽 옛 이야기 판(chapter2~4 등 약 50KB)은 다른 코드가 참조해서 남겨 둠 |

## 남은 일
1. (2026-12-06 완료) 새 그림 4장: `samguk/battle/bg/p_n3wall`(좌우로 이어지는 성벽, 안쪽에서 본 모습), `p_n3gate`(성문 누각), `p_n3gate_broken`(부서진 성문), `p_n3hill`(둔덕). 지피티 대화 「Generate Battle Image」, 마젠타 배경 빼기. 크기 맞춤은 render.js `FIELD_ART`(성벽 h 1.0, 성문 h 1.29, 언덕 w 2.6·mid 0.42). 그림이 없으면 천군 그림으로 대신 그림.
2. 성문 누각 근처에서 적 몇 명이 지붕 위로 겹쳐 보임.
3. 언덕에서 내려와 부딪히는 장면 시간 조정·확인.
4. 폰 성능 확인(사장님 폰).
5. (2026-12-06 결전 연결 완료) 장수·계책 연결 v2 완료: 내 장수 능력치, 도우미 이름, 적장(boss), 매복·화공·돌격 시작 연출, 결과에 적장 격파·내 장수 부상. 이야기 모드의 "적 최소 2배" 규칙은 ext에서 끔(병력비 = 전략 그대로).
6. (2026-12-06 완료) 일기토 실시간, 사다리·충차·끓는 기름·낙석.
7. 다음: 일기토 중 책략 1회(도발·거짓 패주), 수성 기물을 플레이어가 고르는 방식(지금은 자동), 충차 앞·뒤 모습 그림, 성벽 바깥 면 그림(공성 때), 야습(어둡게), 거짓퇴각·수공, 열전, 결과의 포로·공적을 난세2 규칙과 맞추기, 밸런스(공성 때 성벽 궁병이 아직 강함 — 자동 봇 공성 70초에 아군 약 30% 손실) 시험, 폰 확인.
