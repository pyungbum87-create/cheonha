# DEAD RUSH: 마지막 신호 · 새 채팅 이어받기 (2026-12-22 기준 · 마지막 작업 11-17 낮)

사장님 ↔ 베파. 한국어만, 개발 용어 없이 쉽게. 상용 출시 기준으로 판단하고, 고칠 건 먼저 찾아서 고친다.

## 0. 꼭 지킬 규칙 (사장님 지시·이전 실수에서 배운 것)
- **데드러시는 데드러시만.** 커밋에는 `deadrush/`, `deadrush_dev/`만. 한 커밋 = 한 게임, `--no-verify` 금지(훅: isolation_check·oop_check). 훅 켜기: `git config core.hooksPath .githooks`.
- **아티팩트(claude.ai 페이지)로 올리기 전에 묻는다.** 모바일 테스트는 GitHub 주소로 한다.
- 압축 파일은 플랫폼별로 나눠 5MB 안팎(큰 파일은 사장님 폰에서 다운로드 실패).
- **확인은 그리기까지 포함해서.** 계산만 돌리는 자동 플레이는 그리기 오류를 못 잡는다(11-12 고가도로 좀비 그림자 음수 → 화면 멈춤 사고).
- **그림·동작을 바꾸면 좀비 12종(변종 포함)을 한 화면에 세워 놓고 전부 눈으로 본다.** (11-17 걷기 동작이 구부정한 좀비에서 찢어져 보인 사고)
- 중국어 누락 검사: fillText를 가로채 `?lang=zh`에서 한글이 그려지는지 전 화면 순회. 언어 버튼 "🌐 한국어" 하나만 나와야 정상.
- 새 그림은 사장님이 챗지피티로 뽑는다. 베파는 **프롬프트를 쉽게** 적어 주고, 받으면 넣는다. 새 그림을 그릴 도구는 없음(기존 그림 색 가공만 가능하고, 그건 임시라고 분명히 말하기).
- 사장님은 "뼈대(전투 구조)를 바꾸는 큰 개편"은 지금 원하지 않음(11-17). 안에서 바꿀 수 있는 방향으로.
- 매 작업 끝에 타이틀 맨 아래 빌드 번호(`v21 · 1117-1247` 형식)를 알려 준다.

## 1. 지금 상태
- **테스트 주소(모바일):** https://pyungbum87-create.github.io/cheonha/deadrush/ (중국어 미리보기 `?lang=zh`, 시험 도구 `?debug=1`)
- **현재 판:** V21 · 빌드 `1117-1247` · 커밋 `4af8284`(11-17)
- 예전 claude.ai 아티팩트 slug `317b1130-156f-4102-8cf0-368403cef88d`는 V12 초기판(오래됨, 갱신 안 함).
- 플랫폼: 웹 + 위챗(wx) + 더우인(tt), 같은 game.js. 세로 750×1334, 위챗·더우인은 레터박스.
- 용량: 웹 약 4.7MB, 위챗·더우인 주 패키지 약 3.1MB(한도 4MB) + 음악 서브패키지 `audio/` 약 1.1MB.
- 수익: 보상형 광고만(내구매 없음 → 판호 불필요가 일반적 안내). 강제 광고 없음.

## 2. ⚠ 읽을 수 있는 원본 코드 위치 (가장 중요)
- 저장소 `deadrush/game.js`는 **압축본(minify)** 이라 사람이 고치기 어렵다.
- **읽을 수 있는 원본 `src/game.js`, `patch12.py`, `build.sh`, `README_KO.md`, `IMAGE_PROMPTS.md`는 사장님께 보낸 `데드러시_V21_문서.zip`에만 있다.** 작업 폴더(/home/claude/v12)는 세션 정리로 사라짐.
- → 새 채팅 시작하면 **사장님께 `데드러시_V21_문서.zip`을 올려 달라고 먼저 요청**하고, 받으면 `deadrush_dev/src/`에 원본을 커밋해 둘 것(다음부턴 저장소만으로 복구되게).
- `patch12.py`는 사라진 V11 원본을 읽어 패치하는 방식이라 **다시 돌릴 수 없다.** 앞으로는 `src/game.js`를 직접 고치고 압축만 한다.

### 작업 환경 되살리기
```
git clone --depth 1 https://github.com/pyungbum87-create/cheonha /home/claude/cheonha
cd /home/claude/cheonha && git config core.hooksPath .githooks
mkdir -p /home/claude/v12/{web,src,wx,tt}
cp -r deadrush/* /home/claude/v12/web/            # index.html, res/, 아이콘, manifest
# 문서.zip의 src/game.js → /home/claude/v12/src/game.js
# 위챗·더우인.zip의 game.json · project.config.json → /home/claude/v12/{wx,tt}/
```
빌드(압축 + 위챗·더우인 동기화):
```
cd /home/claude/v12
npx esbuild src/game.js --minify --target=es2017 --charset=utf8 --legal-comments=none --outfile=web/game.js   # (11월엔 /opt/npm-tools/node_modules/esbuild/bin/esbuild)
node --check web/game.js
for P in wx tt; do rm -rf $P/res $P/audio; mkdir -p $P/res $P/audio; cp web/game.js $P/; cp web/res/* $P/res/; mv $P/res/bgm_*.mp3 $P/audio/; done
```
- 빌드 번호는 `src/game.js`의 `const BUILD='MMDD-HHMM'`와 `index.html`의 `game.js?v=...`를 같이 바꾼다(휴대폰 캐시 방지). 타이틀 `txt('v21 · '+BUILD` 판 번호도.
- 배포: `deadrush/`를 지우고 `web/*` 복사 → `git add -A deadrush` → 커밋 → `git fetch origin main && git rebase origin/main && git push origin HEAD:main` (다른 게임 세션이 자주 푸시하므로 rebase 필수).

## 3. 게임 구조 (원본 코드에서 찾을 이름)
| 영역 | 이름 |
|---|---|
| 스테이지 | `STAGES` 36개(1부 6장 24 + 2부 7~9장 12), `CH` 9장, `BOSSES` 8, `NEW_WAVES`, `STAGE_K`, `LATE_DMG`, 보통 압박 `NPC`/`NPS`, `ENDLESS`, 보스 러시 `RUSH` |
| 난이도 | `TIER_HP/SP/CNT/DMG/SCRAP/NAME`, `curTier`, `save.diffSel`, 악몽 변이 `DMODS`, 변종 좀비 `z.vr`(swift·tough·toxic) |
| 전투 선택 | 보급 카드 `PERKS`/`makePerks`/`applyPerk`(16종, 3장 진화), 무기 특성 `TRAIT`(Lv3·Lv5), 초과 강화 `LV_MAX=10`/`lvEff`, 약점·저항 `RES`/`weakOf`/`pickMain`(2-3부터), 층 연결 `LINKN`/`linkCalc`, 집중 사격 `focusZ`, 지뢰 `mines`/`fieldTap`, 스킬 연계(빙결+폭발=파쇄) |
| 영구 성장 | 탑 층 `FLOORS`, 무기 ★ `save.tier`, 지원 강화 `SUPS`(공습·전력·수리·고철·EMP·빙결), 동료 훈련 `save.crew`(Lv5 피해+15%, Lv10 숙련), 연구소 `LABS`/`lab()` |
| 매일·매주 | 일일 미션 `MISSIONS`, 출석 `ATT`, 챕터 별 상자, 기지 생산 `idleInfo`, 일일 도전 `dailyState`, 주간 임무 `WMISS`/`weekInit`, 시즌 `spts`/`ssReward`, 업적 `ACH` |
| 출시 기능 | 로딩 `loadingScreen`, `BUILD`, 언어 `LANG`(중국 시간대·기기 언어), 음악 `Music`, 효과음 `AudioFx`, 광고 `AD_UNIT`/`showAd`, 공유 `shareGame`, 통계 `track`, 앱 내림 `onAppHide`, 진동 `vib`, 순화 연출 `save.mild`, 개인정보 `privacyScreen`, 건강 안내문(중국어 타이틀) |
| 저장 | 키 `bepa_dr_v9_save`(V9부터 이어짐) |
| 시험 | `?debug=1` → `__bepaDebug`: startStage, skipDialog, step(n,dt), bot, freeze, setLevels, setRes, setHP, spawn, runEvent, touch, drawBattle, tier, startDaily, startRush, weekInit, fieldTap, makePerks, STAGES, STAGE_K, save, state |

### 통계 이벤트 (위챗·더우인 관리자 화면에 같은 이름으로 등록해야 집계)
stage_start, stage_clear, stage_fail, ad_open, ad_reward, share, guide_open, tut_upgrade, tut_skill, app_hide, draw_error, perk_pick, idle_collect, daily_start, daily_clear, crew_up, lab_up, ach, rush_start, rush_clear, season_claim, mine

## 4. 시험 도구 (사라짐 → 필요하면 다시 만들기)
11월엔 /home/claude/tools에 있었음. Playwright + `/usr/bin/google-chrome`(`--allow-file-access-from-files`), `index.html?debug=1`.
- 화면 캡처: 여러 JS 단계를 실행하고 각 화면을 나란히 저장.
- 밸런스 시뮬: 봇으로 1→36 순서대로 진행하며 사이사이 기지 강화, 판마다 시도 횟수·남은 내구도·시간 표. 11-17 기준 보통 1~6장 실패 0~6회 사이(최종 NPC 값으로 전체 재시뮬은 안 함).
- 그리기 포함 전체 시험: 모든 스테이지+무한 습격에서 `step` 뒤 `drawBattle()` 직접 호출, 사건(horde·burrow·drop·supply·barrels·blackout·convoy·rescue·escape) 강제 발생, 예외 0건 확인.
- 위챗 흉내: 가짜 `wx` 객체(createCanvas, onTouchEnd, storage, InnerAudioContext, loadSubpackage, onHide/onShow, reportEvent, vibrateShort)로 실행.
- 다음엔 도구를 `deadrush_dev/tools/`에 커밋해 둘 것.

## 5. 사장님 확인 대기
1. V19 집중 사격(좀비 터치)·지뢰(길 터치)·초과 강화의 손맛.
2. V20 약점·저항 표시가 눈에 잘 들어오는지, 3~6장 체감 난이도(마지막 압박 값은 시뮬 다 안 돌림).
3. V21 2부 이야기·대사 분량. 9-4 한 판 약 13분(길면 줄이기).
4. 변종 좀비·카드 아이콘 크기 체감, 걷기 동작 남은 어색함.

## 6. 그림 요청 대기 (프롬프트는 IMAGE_PROMPTS.md)
- 연구 아이콘 10개(lab_startE … lab_feverLen) — 지금 이모지.
- 2부 새 보스 3마리: 폭군·심연의 군주·감염 황제 — 지금 기존 보스·여왕 그림 재사용.
- 2부 배경: 지하 종점 터널, 연구소 내부 — 지금 2·3·6장 배경 재사용.
- 공통 스타일 문장은 IMAGE_PROMPTS.md "V16 추가" 맨 위.

## 7. 미뤄 둔 일
- 출시(사장님이 요청할 때): 광고 단위 ID → `AD_UNIT`, 통계 이벤트 등록, 「用户隐私保护指引」, 软著, 상표(DEAD RUSH·末日尸潮), 친구 랭킹(개방 데이터 영역), 다음 날 알림 구독(템플릿 ID).
- 구조 개편 후보(사장님이 지금은 보류): 전투 중 층 개조, 동료 층 이동, 신호 게이지, 층을 노리는 좀비.

## 8. 버전 기록 (최신이 위)
- V21 11-17: 2부 「귀환 작전」 7~9장 12스테이지, 새 보스 3, 지도 1부/2부 전환.
- V20: 약점·저항, 웨이브 주력 예고, 층 연결 4조합, 보통 난이도 압박 보정.
- V19: 집중 사격, 지뢰, 초과 강화(Lv10).
- V18(.1): 받은 그림 적용(카드 6·스킬 2·변종 3·연구소 배경), 걷기 동작 종류별 보정, 침 뱉는 좀비 떨어진 조각 제거.
- V17: 변종 좀비 3종(어려움·악몽·무한 8웨이브+).
- V16: 주간 임무·시즌 트랙(4주 10단계)·주간 무한 습격·보스 러시.
- V15: 난이도 3단계, 연구소 10종, 동료 Lv5·Lv10 능력, 업적 12종.
- V14: 무기 특성, EMP·빙결 강화, 스킬 연계, 보스 체력바.
- V13: 매 웨이브 보급·카드 진화, 기지 생산, 일일 도전, 동료 훈련, 광고 자리 추가, 속사 카드 버그 수정.
- V12.x: BGM(메뉴곡 Pixabay "Inhuman" 사용자 제공, 나머지 자체 합성), 보상형 광고·공유, 첫 실행 바로 1-1, 일일 미션·출석·별 상자, 걷기 동작, 안내서, 지진 연출, 중국어 자동, 자동 일시정지·새 버전 알림·건강 안내문·개인정보·순화 연출·통계·손가락 안내·진동, 좀비 크기 층수 비례, 로딩 화면·캐시 방지, 고가도로 좀비 멈춤 버그 수정, 앱 아이콘, 용량 최적화.
- V7~V11: 이전 채팅들(전투·탑 건설·캠페인 24스테이지·한중 번역·스킬 바).
