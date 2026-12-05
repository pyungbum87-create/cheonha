# 삼국지 천하대결 (samguk) — 이어받기 파일

- 테스트 주소: https://pyungbum87-create.github.io/cheonha/samguk/ (첫 화면에 "빌드 MM-DD HH:MM")
- 정체: 난세2(전략·인생)를 기준으로, 싸우는 순간만 천군 방식 실시간 전투로 바꾸는 통합판. **전투 엔진은 천군(cheongun_dev)에서 2026-12-06에 복사해 갈라져 나옴.** 천군 게임은 그대로 둔다.
- 저장 이름 앞말: `sgtd_` (천군 `cg_`·`m1_` 등과 분리). 게임 장부: tools/games.json `samguk`.
- 객체지향 기준: 천군에서 물려받은 코드라 tools/oop_baseline.json에 `samguk` 기준(종류별 분기 456, 외부 수정 6)을 등록함(2026-12-06 사장님 승인). 늘리면 커밋 실패, 줄이면 `--lower samguk`.

## 빌드·확인
```
cd /home/claude/cheonha && python3 samguk_dev/build.py      # → samguk/index.html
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
| src/campaign/journey.js | 첫 화면 = 시험 판 2개 단추, 판 데이터의 hills·cityWall·camMin 전달 |

## 남은 일
1. 새 그림 4장(전투 카메라 각도 규격, 아트 브리프): `bg/p_n3wall`(가로로 이어지는 성벽), `p_n3gate`(성문 누각), `p_n3gate_broken`, `p_n3hill`(둔덕). 없으면 천군 그림(`p_citywall`·`p_citygate`·`p_fortwall_ruin`·`p_ridge`)으로 대신 그림.
2. 성문 누각 근처에서 적 몇 명이 지붕 위로 겹쳐 보임.
3. 언덕에서 내려와 부딪히는 장면 시간 조정·확인.
4. 폰 성능 확인(사장님 폰).
5. 난세2 전략 화면과 연결(BattleRequest → 전투 → BattleResult).
