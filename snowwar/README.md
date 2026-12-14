# Santa Snow War — 인수인계 메모

작성: 2026-12-14 · 최신판 **v9.3** (`game.js?v=1212ui1`) · 새 대화는 이 파일 하나만 읽고 이어가면 됩니다.

---

## 1. 지금 상태 (한 줄 요약)

**Verse8 × VARCO 크리스마스 게임잼 출품 완료 (2026-12-12 17:11).** 공개 발행 + 태그 `2026 x mas` + 잼 참가 스위치 켜짐. 잼 신청·약관 동의·SMS 인증·VARCO Award 참가까지 모두 완료 상태 확인함. 사장님 말씀: "더 이상 작업 안 하련다" → **추가 작업은 사장님이 요청할 때만.**

| 항목 | 값 |
|---|---|
| 잼 출품 주소 (공개) | https://verse8.io/R2C7h9U |
| 잼 페이지 | https://verse8.io/2026-christmas-gamejam |
| 마감 | 2026-12-29 17:00 KST (마감 전까지 같은 주소로 수정판 재발행 가능, 잼에서 빼기는 불가) |
| 모바일 테스트 주소 (깃허브) | https://pyungbum87-create.github.io/cheonha/snowwar/ |
| 저장소 폴더 | `pyungbum87-create/cheonha` → `snowwar/` |
| Claude 미리보기 아티팩트 | slug `35e8e9e5-553c-47d2-aaf5-cd47fef66d71`, 최신 버전 `1797062863-c097` |
| Verse8 프로젝트 | 에디터 주소 `create.verse8.io/creator/editor?chat=pyungbum87%2Fsanta-heist` (프로젝트 이름은 Santa Heist, 발행 제목은 "Santa Snow War - 산타 눈싸움 대전") |
| Verse8 발행 버전 | v3 (= 깃허브 v9.3과 같은 파일) |
| Verse8 크레딧 | 약 $7.8 남음 (무료 지급분, 사장님: "알아서 써도 됨") |

---

## 2. 게임 개요

- three.js r170 1인칭 눈싸움 FPS, 순수 HTML + ES 모듈 (빌드 도구 없음). 폰 가로 화면 + PC 마우스.
- **모드 3종** (`MODES`): 기본 대전(classic, 쓰러뜨린 적이 우리 편으로 전향), 저격전(sniper), 도둑 대침공(thief, 6웨이브 호드 디펜스, 선물 창고 지키기).
- **직업 4종** (`CLS`): 돌격(8발), 저격(한 방·스코프), 눈폭탄(포물선·범위), 루돌프(근접·탑승).
- 아군·적 수 각각 6~40 선택, 시간·난이도 설정. 접속 시 기기 성능 측정(bench) 후 인원 추천.
- 봇 AI: 9가지 작전(`TACTICS`), 난이도가 쓰는 작전 수를 정함. 쉬움/보통/어려움.
- 로비 화면(3D 산타 쇼케이스, 나의 산타 카드, 모드 카드, 전투 시작).

### 파일 구조 (`snowwar/`)
| 파일·폴더 | 내용 |
|---|---|
| `index.html` | 화면 틀·CSS·HUD 버튼. 스크립트 태그의 `?v=` 값을 버전마다 올림 |
| `game.js` | 게임 전부 (약 1,340줄). Fighter 클래스, 봇 AI, 소리, HUD |
| `models.js`, `jsm/`, `three.module.min.js` | three.js와 로더 |
| `chars/*_0.txt, *_1.txt` | 3D 산타 4종·도둑 GLB를 base64로 반씩 나눈 것 (1MiB 넘는 파일이 아티팩트에서 안 열려서) |
| `vsfx/` | **VARCO Sound로 만든 효과음·환경음** (VARCO Award 근거) |
| `sfx/` | 기타 효과음(CC0 Kenney 등)과 배경음 `music_0/1.mp3` |
| `env/`, `models/` | 배경 소품 JSON, 하늘 그림 |

### 디버그 훅 (`window.__sw`)
start, step(dt, n), state, me, counts, setTime, cls, scope, yaw, render, camAt, findCls, clsStats, bench, showcase, card, camY, hitMe, place(x,z,yaw), myPos, solid, freeAhead, abTest(n, 거리), throwNow, onTarget, killUI, hudShot, drawOnly, ammoState(n, 재장전비율), renderLaunch(직업). URL 매개변수: `mode`, `na`, `ne`, `cls`, `ta`/`tb`(봇 작전 강제), `aa=0`(조준 보정 끄기).

---

## 3. 이번 세션 변경 기록 (v9.0 → v9.3)

| 버전 | 날짜 | 내용 |
|---|---|---|
| v9.0 | 12-11 | 폰 이동 스틱 위아래가 끊기던 문제 수정 (브라우저 스크롤·당겨서 새로고침 제스처 차단). 맵 전체 17,220곳 앞으로 걷기 시험 → 구조물 끼임 0건 |
| v9.1 | 12-11 | 손맛 개선 (지피티 상의 + 원문 검증): 던질 때 예측 보정(적 0.4초 평균 속도, 폰 최대 8°/PC 4°), 처치 표시(금색 X + 처치!/더블!/트리플! + 종소리), 폰 조준 감속 55%, 몸통·머리 명중음 구분, 직업별 손 반동 |
| v9.2 | 12-12 | 던지기 소리 강화: 기존 VARCO 휘익 + 코드로 만든 층(딱·쿵·뽀득·바람), 폰 스피커용 배음 |
| v9.3 | 12-12 | 오른쪽 조작 버튼을 요즘 모바일 FPS 형태로: 남은 탄 링(금색→빨강, 재장전 민트), 탄 수 표시, 아이콘 줌·점프, PC에서는 폰 버튼 숨김 |
| — | 12-12 | Verse8로 이전·발행 (Agent8이 깃허브에서 `public/game/`으로 복사, 루트 index.html은 `./game/index.html`로 바로 이동) → 잼 출품 |

자동 시험 결과(참고): 달리는 적 명중률, 폰 12m 약 40%→60%, PC 28m 약 22%→35%. 20m 이상은 봇의 "눈덩이 피하기" 작전 때문에 효과가 작음.

---

## 4. 수정판을 다시 올리는 방법 (마감 전까지 가능)

1. **깃허브:** 작업 폴더에서 `game.js`, `index.html` 수정 → `index.html`의 `game.js?v=` 올리기 → `snowwar/`에 복사 → 커밋·푸시 → Pages 배포 완료 확인 (`gh api repos/pyungbum87-create/cheonha/actions/runs?per_page=3`).
2. **Verse8 동기화:** 사장님 크롬에서 위 Verse8 에디터를 열고 Agent8 채팅에 아래 문장을 보냄 (1회 약 $0.02):
   > SYNC TASK: the game in public/game/ has a newer version on GitHub. Refresh it exactly like last time: fetch only the snowwar/ folder of https://github.com/pyungbum87-create/cheonha (branch main, sparse clone into a fresh temp folder), then replace the contents of public/game/ with it so public/game/ is an exact copy (delete files that no longer exist upstream, copy everything else unchanged, no edits or re-encoding). Do not touch the root index.html or anything outside public/game/. Then verify that public/game/index.html contains the text game.js?v=<새 버전> and report the file count and total size.
3. **재발행:** 오른쪽 위 Launch → 출시 노트(제목·종류·설명) 입력 → 4단계에서 **잼 스위치 켜짐·Public 유지** 확인 → Launch this Game.
   - Cloudflare "사람인지 확인" 상자가 뜨면 **사장님이 직접** 눌러야 함.
   - 잼 출품 상태의 발행 버튼은 자동 안전 점검이 막을 수 있음 → 사장님께 확인받거나 직접 누르시게 함.
4. 아티팩트 미리보기도 같이 갱신 (`publish_files`, base_version은 마지막 버전).

주의: Verse8 미리보기 창은 세로로 좁아서 게임이 "휴대폰을 가로로 돌려 주세요"만 보임 → 확인은 발행된 게임 페이지에서.

---

## 5. 작업 규칙 (사장님 고정 규칙)

- 한국어, 짧게, 결론 먼저, 확인 못 한 것은 확인 못 했다고.
- **크레딧:** 원래 규칙은 "쓰기 전에 금액 말하고 '진행' 기다리기, 한 번에 하나씩". Verse8 크레딧은 12-12에 "무료로 받은 거라 상관없음, 알아서" 허락받음. (이미지 $0.20 · 3D 변환 $0.50 · VARCO 효과음 $0.20 · Agent8 메시지 약 $0.01~0.02)
- Verse8 약관: Verse8로 만든 결과물은 비상업용만 (잼 출품 OK, 따로 팔려면 에셋 교체 필요).
- 지피티 상의는 이 세션 전용 새 채팅(또는 기존 「타격감 개선」 대화)에서, 개인정보 보내지 않기. **ChatGPT 홈 입력창에 남의 초안이 있으면 건드리지 말 것** (12-11에 섞여서 전송된 사고 있었음).
- 결제·비밀번호·약관 동의·사람 확인(Cloudflare)은 사장님이 직접.
- 저장소: `.githooks` 켜기(`git config core.hooksPath .githooks`), `--no-verify` 금지, 한 커밋 = 한 게임, 커밋 끝에 Co-Authored-By / Claude-Session 줄.
- 객체지향 검사(새 게임 엄격 기준): type_branches ≤ 10, outside_writes(남의 `x.hp =`) 0, monkey_patches 0. 현재 6/0/0 통과.

### 시험 방법
`python3 -m http.server 8765`를 같은 명령 안에서 띄우고 Playwright + `/usr/bin/google-chrome --use-gl=swiftshader`. 그리는 반복을 멈추려면 `window.requestAnimationFrame = () => 0`를 따로 실행 후 300ms 대기. 폰 시험은 `has_touch`, `is_mobile`, 844×390.

---

## 6. 남은 일 (사장님이 원할 때만)

| 우선 | 할 일 | 메모 |
|---|---|---|
| 높음 | PC 마우스 시점 고정 실제 확인 | Verse8 게임 창은 pointer-lock 허용 확인됨, 실제로 마우스로 시점이 도는지는 사장님 확인 못 받음 |
| 높음 | 폰 이동 스틱·새 버튼 실사용 확인 | 아이폰에서 위로 끌기 끊김이 정말 사라졌는지 미확인 |
| 중간 | 영어 UI (브라우저 언어 자동) | 지금 한국어만. 해외 심사 고려 |
| 중간 | "바로 시작" 버튼 | 심사자가 설정 없이 바로 전투 |
| 중간 | VARCO 소리 추가 (재장전 눈 뭉치기, 눈밭 발걸음, 웨이브 시작 종) | 개당 $0.20, VARCO Award용 |
| 낮음 | 루돌프 영문명 → Reindeer (발행 설명은 이미 Reindeer) | 게임 안 이름은 아직 루돌프 |
| 낮음 | 썸네일 16:9 실제 전투 장면, 35초 플레이 영상 | 썸네일은 지금 정사각 산타 |
| 낮음 | 봇의 "내 눈덩이 피하기" 확률 조정 | 멀리서 손맛이 약하다고 느끼면 |
| 보류 | 부서지는 눈벽·재건, 새 맵 2개 | 원래 로드맵, 마감 전에는 권장 안 함 |

---

## 7. 요청 장부 (이번 세션)

1. 구조물 걸림·앞으로 못 가는 버그 점검 → v9.0 ✅
2. 요즘 FPS 명중 방식 지피티 상의 + 적용 → v9.1 ✅
3. 게임 파일 전달 (다른 채팅용) → v9.0, v9.1 zip 전달 ✅
4. 던지기 소리 손맛 → v9.2 ✅ (비교 mp3 4개 전달)
5. 업로드 전 점검 지피티 상의 → 보고 ✅
6. Verse8에 올리기 → 시험판 발행 ✅
7. 오른쪽 조작 UI 요즘 형태로 → v9.3 ✅
8. 그대로 출품 → 잼 공개 출품 ✅ (마지막 버튼은 사장님이 직접)
9. 약관 동의 확인 → 신청 완료·SMS 완료·VARCO Award 참가 확인 ✅
10. 인수인계 메모 → 이 파일 ✅
