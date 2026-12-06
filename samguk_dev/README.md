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
| strategy/src/game_src.html | 난세2 원본 + 저장 이름 분리 + 전투 화면에 「실시간 전투」 단추 + `RT`(전투 화면 띄우기·결과 반영) |

## 남은 일
1. (2026-12-06 완료) 새 그림 4장: `samguk/battle/bg/p_n3wall`(좌우로 이어지는 성벽, 안쪽에서 본 모습), `p_n3gate`(성문 누각), `p_n3gate_broken`(부서진 성문), `p_n3hill`(둔덕). 지피티 대화 「Generate Battle Image」, 마젠타 배경 빼기. 크기 맞춤은 render.js `FIELD_ART`(성벽 h 1.0, 성문 h 1.29, 언덕 w 2.6·mid 0.42). 그림이 없으면 천군 그림으로 대신 그림.
2. 성문 누각 근처에서 적 몇 명이 지붕 위로 겹쳐 보임.
3. 언덕에서 내려와 부딪히는 장면 시간 조정·확인.
4. 폰 성능 확인(사장님 폰).
5. (2026-12-06 결전 연결 완료) 장수·계책 연결 v2 완료: 내 장수 능력치, 도우미 이름, 적장(boss), 매복·화공·돌격 시작 연출, 결과에 적장 격파·내 장수 부상. 이야기 모드의 "적 최소 2배" 규칙은 ext에서 끔(병력비 = 전략 그대로).
6. 다음: 일기토를 천군 방식으로(같은 엔진·카메라 확대·장수 둘), 야습(어둡게), 거짓퇴각·수공, 열전, 결과의 포로·공적을 난세2 규칙과 맞추기, 밸런스(능력치 배율) 시험.
