# 천군 M1 · 새 채팅 이어받기 (2026-12-02 15:40 기준)

사장님 ↔ 베파. 한국어, 초보자 눈높이 + 상용 품질. 상세 결정·요청 장부는 `src/README.md`(맨 아래가 최신).

## 1. 지금 상태
- 테스트 주소(모바일): https://pyungbum87-create.github.io/cheonha/cheongun/ — 처음 화면에 "빌드 MM-DD HH:MM" 표시
- 아티팩트: 게임 slug `512a252f-981e-4d5e-b4af-30882ba09b7c` (최신 version 1796360147-80d7), 그림 요청서 slug `db821c0c-2053-49e8-b803-a492759cc847`, 설계서 Doc id `2a0d0bb2-5365-4345-a342-26d9be09fbed`
- 여정: 프롤로그(위천극 4장면 → 평원의 패전 전투) → 0장(말단 병사) → 1장 십인장 → 2장 백인장 → 3장 천인장 → 4장 만인장 → 대장군 엔딩. 처음 화면·진영에 "처음부터 다시(초기화)".

## 2. 이 폴더로 작업 환경 되살리기
```
git clone --depth 1 https://github.com/pyungbum87-create/cheonha /home/claude/cheonha
mkdir -p /home/claude/m1 && cp -r /home/claude/cheonha/cheongun_dev/{src,tests,design,build.py} /home/claude/m1/
cp -r /home/claude/cheonha/cheongun/{anim,bg,por,music} /home/claude/m1/
cd /home/claude/m1 && python3 build.py      # → /home/claude/m1/index.html (경로가 /home/claude/m1 고정)
```
- 문법 확인: index.html의 가장 긴 <script>를 /tmp/chk.js로 빼서 `node --check`. **한 줄 코드 끝에 `//` 주석 금지(`/* */`만).**
- 테스트(로컬 서버 8765에서): `tests/unit.py`, `tests/regress.py [--save]`, `tests/officers.py`, `tests/ch2.py support`(2~4장 각 4판), `tests/journey_e2e.py <시작판> <횟수>`, `tests/ch3.py`. 서버: `cd /home/claude/m1 && python3 -m http.server 8765` 후 실행.
- 판 번호: 0장 0~5, 1장 6~15, 2장 16~25, 3장 26~38, 4장 39~52. 시험 훅: `__j.jJump(n)`, `__j.jStart()`, `__api.W`, `window.__rg()`(GSK·REG·ANM·cam·BGM·SFX·applyDmg), `window.__noOut/__noSmart/__noEsk/__eskOff`.
- 배포: cheonha/cheongun/ 에 index.html(+바뀐 anim·bg·por·music) 복사 → 커밋 → push. 아티팩트는 publish_files(index.html 등).

## 3. 그림·움직임 파이프라인
- keys/ = 열쇠 그림(spr_*.webp, 원래 /home/claude/art_test/spr_*.png). art2/ = 장수 8명 기준 그림·2×2 시트 자른 것 + stitch2.py·split.py.
- 지피티 2×2 시트 방법: 기준 그림(마젠타 배경) 첨부 → "2x2 grid FOUR poses …" → 생성 이미지를 1084px로 덮어 띄워 위/아래 두 장 캡처(top 0, -369) → stitch2.py → split.py.
- 런팟: rp/ (rp.py bal/stop/term, run.py up/sub/poll, jobs.json, extract.py, pack.py). 키는 사장님이 다운로드 폴더 `runpod_key.txt` → `~/.rp/key`(600)만, 출력 금지, 끝나면 Stop+Terminate+키 삭제. 비용 기록: 12-01 장수 8명 104개 $0.87 (잔액 $8.30).
- 지피티 이미지 한도: 12-02 21:03 이후 다시 가능.

## 4. 오늘(12-02) 반영한 것 — 요약
조작(조이스틱·돌격·따르라 누르면 선택 해제), 상단 아이콘 글자, 팔각 버튼·무쌍 충전 바, 흙길 합성 캐시(버벅임·떨림), 네모칸(효과 그림 가장자리), 신승→간신히 승리, 기습 음악, 적 협공 AI(정면·좌우 우회·장수 사냥), 적 2배(1-1~1-3 1.7배, 2-7·2-10 1.6배)·좌우 증원, 기습 경비 강화, 궁병 이동 중 사격 금지, 무료 병력 없앰(+승급 하사 군량), 승급 사연, 위천극 프롤로그, 진영 화면 새 디자인, 출전 동료 고르기, 확대 단계 상향, 맵 끝 안 보이게, 옆걸음 보폭, 거점 깃발 그림, 바위 새 그림, 동료 5명 고유 기술, 적 부장·적장 13명 고유 기술(예고→발동, 장이 지날수록 영리), 초기화 버튼, 빌드 시각 표시.


### (12-03 오전 처리 — README 맨 아래) 12-02 21:10 사장님 지적 (2-5 '무너지지 않는 방패' 판 휴대폰 캡처 4장) — 내일 오전 컴퓨터 연결 뒤 지피티와 같이 점검하기로 함. 답은 그때.
- 상단 이미지(장수 초상/HUD 윗부분)가 안 바뀌는지
- 비 내리는 모습이 이상함(굵은 흰 빗줄기가 화면 전체에 대각선 묶음으로)
- 한태산(동료 노장)이 거점에서 안 움직임
- '추적'(카메라 자동)을 눌렀는데 장수를 안 따라감 — 장수 체력바가 비어 있었음(쓰러진 상태일 수 있음)
- "이거 모두 체크한 게 맞아?" — 고친 뒤 실제 판을 끝까지 돌려 보는 점검이 부족했다는 지적. 다음엔 휴대폰 크기 화면으로 해당 판을 직접 돌려 캡처까지 확인할 것

## 5. 다음 할 일 (사장님 최신 요청)
0-2. 12-04 저녁: 진형 반영(sim/formations.js, README 맨 아래). 회피 나+라 섞기 시안 3안 https://claude.ai/artifact/EZRTMSSGbs342McG14ozPE (1 박차고→구르며 착지 / 2 비스듬히 구르기+번개 잔상 / 3 평소 나·완벽 회피면 라) — 사장님 선택 대기, 시안 원본 /home/claude/demo/mix_tpl.html(세션 밖에선 없음).
0-1. 12-04 오후: 동료 얼굴(설명 창이 실제 출전 동료를 안 보여 줌) 수정, 전투 화면 A안 적용(사장님 선택). 진형: 지피티 '진형 UI 추천' 상의 → 버튼 하나 누르면 둘레 4개 펼침(0.5배 느려짐)+익숙하면 바로 밀기, 위 어린진·아래 방원진·왼 학익진·오른 장사진, 전환 3초 대기·0.8초 재정렬, 처음 2종→3·5번째 전투에 해금 — 사장님 확인 후 제작. 같은 병종 이름 없는 동료는 얼굴 그림이 2종(창·방패)뿐 → 개별 얼굴은 그림 추가가 필요.
0. 12-04 반영: 확대가 갑자기 작아지던 문제(병력 줄면 다시 확대), 따르라/돌격 → 호위↔돌격 한 버튼 + 새 기술 함성, 난이도 1차(JDIFF). UI 방향 시안 캔버스: https://claude.ai/artifact/MMwmBG7JzAAJxeardkqcch (A 먹색 유리판 추천 / B 동양풍 / C 전술 HUD) — 사장님 선택 대기. 광고: '장수 재기' 보상형(선택형, 판당 1·하루 2) 제안만, 미구현. 지피티 대화 '천군 개선안 논의'.
1. ~~위·아래 구르기~~ → 12-02 21시까지 반영: 회피 2단계·0장 문구·확대 1.5배·0장 전장 0.55배 압축·네모 박스(연출 슬로 때 전략 강조) 수정·전체 버튼·판마다 이야기(0~15판). src/README.md 맨 아래. 남은 것: 2장부터 이야기 2줄로 늘리기, 동료 얼굴(같은 병종은 같은 초상) 질문 대기, 화면 밖 적 경고, 속도선.
2. (선택) 지피티로 앞·뒤구르기 열쇠 그림 → 런팟 약 36개(약 $0.5) — 사장님이 원할 때만.
3. 확인 대기: 성벽 판(1-9 등) "이긴 뒤 멈춤" 재현 안 됨 → 캡처 받기. 난이도 체감(봇은 예고를 안 피해 실제보다 어렵게 나옴).
4. 남은 결정: 0·1장 출전 칸 수(지금 제한 없음, 대신 동료 고르기 가능).
