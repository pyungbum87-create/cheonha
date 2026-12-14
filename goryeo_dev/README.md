# 고려의 방패 — 인수인계 메모 (2026-12-14)

고려–거란 전쟁(993~1019)을 15장으로 이은 웹 전투 게임. 첫 화면(전체 지도)에서 장을 고르고, 장마다 이야기 한 장 → 전투 → 결과·전공 → 다음 장으로 이어진다.

## 1. 지금 상태

- 최신 플레이 판: claude.ai 아티팩트 「고려의 방패」 https://claude.ai/artifact/89LY6Qfu7nExQeUJmFgjCE
  (slug 39d9f5d7-c139-4d00-8cee-4f58f32989ab, 버전 1797212579-7752)
- 2026-12-14 최종 검수: 15장 모두 오류 0건, 깨진 글자 0건. 앞·뒤 모습 곧바로 뒤집힘 0.03~0.4%.
- 원본 전체 압축본: goryeo_shield_source_20261214.zip (사장님께 파일로 전달, 약 42MB).

### 깃허브 상태

- `tools/games.json`에 `goryeo` 등록(폴더 goryeo/, goryeo_dev/, 저장 앞말 `kr_war_`). 게임 분리 검사 통과.
- 저장소에 붙이기 전에 만든 게임이라 객체지향 검사는 기존 게임처럼 `tools/oop_baseline.json`에 2026-12-14 숫자를 기준으로 등록했다(빚 늘리지 않기): 종류별 분기 336, 남의 체력 직접 수정 49, 덮어쓰기 0, wx/tt 직접 호출 0.
- 줄이는 순서: ① `A.hp[j] -=` 를 Army.hurt(j, d) 메서드로 모으기(49 → 0) ② 부대 종류 분기(`T.kind === …`)를 TYPES 표의 행동 함수로 옮기기. 줄 때마다 `python3 tools/oop_check.py --lower goryeo`.
- goryeo/ = 플레이 판(full/ 복사본), goryeo_dev/ = 원본.
- 올리면 테스트 주소: https://pyungbum87-create.github.io/cheonha/goryeo/

## 2. 장 목록

| 순서 | 장 | 키 | 폴더 | 엔진 |
| --- | --- | --- | --- | --- |
| 1 | 안융진의 화살 | anyung | ch0 | 수성전 |
| 2 | 서희의 담판 | seohui | seohui | 대화 |
| 3 | 흥화진을 지켜라 | hh1 | ch1 | 수성전 |
| 4 | 삼수채의 강조 | samsu | samsu | 벌판 |
| 5 | 통주성의 문 | tongju | tongju | 수성전 |
| 6 | 곽주성 탈환 | gwakju | gwakju | 밤 기습 |
| 7 | 외전 · 보급대를 끊어라 | bogeup | bogeup | 산길 |
| 8 | 서경을 지켜라 | seogyeong | seogyeong | 벌판 |
| 9 | 왕의 피난길 | namhaeng | namhaeng | 산길 |
| 10 | 무로대·석령, 포로를 구하라 | murodae | ch3 | 산길 |
| 11 | 애전의 마지막 싸움 | aejeon | ch4 | 산길 |
| 12 | 삼교천의 물 | hh2 | ch5 | 산길 |
| 13 | 자주 내구산 | jaju | jaju | 산길 |
| 14 | 외전 · 척후를 잡아라 | cheokhu | cheokhu | 벌판 |
| 15 | 구주대첩 | guju | guju | 벌판 |

공통 기능: 전공 점수와 강화(체력·사기·지원군·화살), 보상형 광고(원군 부르기, 전공 2배, 하루 5번, 실패 시에도 보상), 「따르라/제자리로」(장수 곁 최대 60명), 전투 중에만 전투 음악, 적을 다 잡으면 4:45 전에는 6배로 빨리 넘김·그 뒤면 바로 끝.

## 3. 폴더와 복원

- `goryeo_dev/src/` 코드·스크립트, `assets/` 그림·소리(같은 파일은 하나만), `manifest.json`(원래 경로 ↔ 파일), `restore.py`.
- 복원: `python3 goryeo_dev/restore.py /home/claude` → 스크립트 안 경로가 /home/claude로 박혀 있어서 꼭 그 자리에 복원한다.

## 4. 만들기·검사·올리기

각 장은 `src.html`(원본) → `build.py` → `index.html`(완성본). 완성본은 직접 고치지 않는다.

1. 장 하나: `cd /home/claude/<폴더> && python3 build.py`
2. 전부: `for g in guju gwakju ch3 ch1 ch5 ch4 ch0 samsu tongju jaju namhaeng seogyeong bogeup cheokhu seohui; do (cd $g && python3 build.py); done`
3. 묶음: `cd tools && python3 make_bundle.py` → `/home/claude/full` (첫 화면 + ch/<키>/ + img/ + snd/)
4. 시험 서버: `cd full && python3 -m http.server 8790` (make_bundle이 폴더를 지우므로 매번 다시 켠다)
5. 검사: `tools/qa_opp.py <키…>`(끝까지 자동 진행·오류·방향), `tools/shots.py <키…>`(시간대별 화면 /tmp/sheet_<키>.png — 숫자만 보지 말고 화면을 직접 본다)
6. 아티팩트 올리기: publish_files로 full/ 24개 파일, mode replace. 깃허브는 full/ 내용을 goryeo/에 복사.

### 엔진과 파생

- 수성전: ch1이 원본 → ch0·tongju. y를 뒤집어 성이 아래(`FY(y)`), 고려 = 1팀.
- 벌판: guju 원본 → samsu·seogyeong·cheokhu. 산길: ch3 → ch4·namhaeng, ch5 → jaju·bogeup. 밤 기습: gwakju. 대화: seohui.
- 파생 장은 `tools/mk_<이름>.py`가 원본 글자를 바꿔 만든다. 원본을 고치면 mk_ 스크립트가 멈출 수 있으니 같이 고친다.
- ch5(삼교천)는 손으로 고친 곳이 많아 mk_ch5.py로 다시 만들지 않는다.
- 모든 장 공통 끼움: `tools/add_ads.py`의 patch_text (광고·전공 shared/ads.js·meta.js, 이/가 `JS()`, 원군, 따르라, 앞·뒤 모습 흔들림 방지, 전멸 종료, 빨리 넘김, 시작 화면 음악 끄기, 결과 문구).
- 그림 묶음: A(수성·산길·밤·대화)와 B(벌판). 강물·안쪽 성벽·성문·창 받치기 그림은 붙여 넣은 것이라 `tools/atlas_gk.py`를 다시 돌리면 사라진다. 서희 그림은 seohui/src.html 안(TalkView.SEO).

## 5. 남은 일

- [ ] 객체지향 빚 줄이기(위 「깃허브 상태」 순서)
- [ ] 폰 확인: 전투 음악, 따르라, 빨리 넘김, 앞·뒤 모습
- [ ] 구주대첩: 명령 없이 두면 1:40쯤 고려군이 무너짐. 직접 지휘해 보고 조정
- [ ] 통주성: 거란 사기가 먼저 무너지면 3분쯤 끝남(5분 미만)
- [ ] 곽주성: 적을 다 잡았을 때 빨리 넘기는 기능 없음(엔진이 다름)
- [ ] 실제 광고 연결(지금은 3초 가짜 광고), 장별 옛 아티팩트 15개 정리

## 6. 요청 장부 (최근이 위, 원인 미확인 1건 외 모두 반영)

| 날짜 | 요청 | 상태 |
| --- | --- | --- |
| 12-14 | 깃허브 연결·인수인계 메모 | 반영(기존 게임 기준으로 등록해 올림) |
| 12-14 | 서희 그림 프롬프트 → 받은 그림으로 교체 | 반영 |
| 12-14 | 마지막 전체 검수 | 반영(0명 문구·이/가·결과 문구) |
| 12-14 | 적을 다 잡았는데 안 끝남 | 반영 |
| 12-14 | 음악 반대로 끔 | 반영 |
| 12-13 | 앞·뒤 모습, 서희 포로 같음, 병사 따르게, 시작 음악 빼기 | 반영 |
| 12-13 | 흥화진 끝날 무렵 메뉴로 나감 | 원인 미확인(새 판 올릴 때 다시 불러온 것으로 추정) |
| 12-13 | 전체 검수, 파란 막대기(강물) | 반영 |
| 12-13 | 출시 완성(진행·광고·허브), 본전투 5분, 보상형 광고, 외전 | 반영 |
| 12-13 | 애전 멍한 부대, 안융진 도주, 성문 앞 집, 북쪽 성벽, undefined, 성 아래로, 15장 이야기 연결 | 반영 |

## 7. 일하는 방식

- 사장님 = "사장님", 나 = "베파". 묻지 말고 바로 작업, 답은 짧고 쉽게(한국어).
- 화면 검수는 숫자만 세지 말고 캡처를 직접 본다.
- 새 판을 올리면 하던 판이 첫 화면으로 돌아갈 수 있으니 알린다.
- 비밀번호 입력·결제·GPT 크레딧 구매 금지. 크롬 ChatGPT는 「Create Sprite Sheets」 대화만, 남의 초안은 지우지 않는다.
