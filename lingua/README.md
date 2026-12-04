# 링구아 시티 (중국어 HSK 1~9급 생활 대화 학습 게임)

- 주소: https://pyungbum87-create.github.io/cheonha/lingua/
- 성격: 사장님 개인 학습용. **AI 호출 없음**(사용량·비용 0). 내용은 미리 만들어 `data/`에 넣는다. 오프라인 동작(sw.js, 캐시 `lingua-`), 저장 앞말 `lingua_`.
- 원본 기획 초안: 「Lingua_City_게임_기획서.docx」(지피티 초안). 상용 앱 범위(AI 대화·평가 서버)는 보류하고, 개인용 "미리 만든 장면 + 동사 중심 + HSK 전 단어" 방식으로 바꿈(2026-12-05 사장님 확정).

## 요청 장부 (2026-12-05)
1. 언어팩 설치 후 대량 실전 대화가 가능한지 검토 → 답함(언어팩이 아니라 AI 대화가 양을 만든다, 비용·단어 수준 통제·NPC 기억 등 빈 곳 지적).
2. 무료로(구독 안에서) 가능한지 → 답함. 게임 안 AI 호출은 사용량이 들어서, 내용을 미리 만들어 넣는 방식으로 확정.
3. 홈 화면에 추가해서 게임처럼 → PWA(매니페스트·오프라인) 적용.
4. 기준 HSK, 모든 동사를 상황별로 → 신 HSK 1~9급 10,969단어(동사 약 4,600) 전부 수록, 동사 도감·동사 빈칸 대화.
5. 마이크 말하기는 불필요, 병음 같이 표시 → 모든 문장 병음·한국어 표시(켜고 끄기).
6. 듣기 가능하면 → 폰 내장 중국어 음성(무료)으로 🔊.
7. 그림은 화려할 필요 없이 잘만 → 건물·NPC 얼굴 SVG 코드 그림.
8. 1~9급 전부, 다양한 장면으로 지루하지 않게 → 단어는 1~9급 전부. 장면은 1~3급 45개 + 4급 이상 30개(장소 31종)부터, 이후 4급~ 계속 추가.
9. 필요하면 지피티와 상의 → 중국어 문장 교차 검증에 사용.

## 구조 (객체지향)
- `js/core.js`: `Store`(저장), `Speech`(읽어 주기), `WordBank`(단어장·문장 나누기), `Srs`(복습 간격 1·3·7·14·30·60일), `Progress`(학습 기록)
- `js/art.js`: `PLACES`, `DISTRICTS`, `Art`(건물·얼굴 SVG)
- `js/screens.js`: `Screen` → `HomeScreen`, `DistrictScreen`, `ScenePlayer`, `QuizScreen`, `PlacementScreen`, `DexScreen`, `SettingsScreen`
  - 대화 차례: `Turn` → `NpcTurn`, `PlayerTurn` → `VerbTurn`(동사 빈칸), `ChoiceTurn`(문장 고르기), `TurnFactory`
  - 문제: `Question` → `MeaningQ`, `HanziQ`, `ListenQ`, `PinyinQ`, `QuestionFactory`
- `js/main.js`: `App`(화면 이동, 단어 카드)

## 데이터 만들기
- 단어: `src/build_words.py <complete-hsk-vocabulary 폴더>` → `data/words.json` (+ `phrase_py.json`, 저장소에는 안 올림). 한국어 뜻은 `src/ko_l1~3.txt`(직접 작성). 5급 이상은 아직 영어 뜻.
- 장면: `src/scenes_l*.txt` → `src/build_scenes.py` → `data/scenes.json`. 형식은 scenes_l1.txt 머리말 참고. 급수 초과 단어·사전에 없는 선택지를 자동 보고.
- 단어 출처: github.com/drkameleon/complete-hsk-vocabulary (MIT, 신 HSK 3.0 2021 목록). 2025년 수정판 대강(1~6급 300·500·1000·2000·3600·5400)은 미반영 — 공식 PDF 확인 후 결정.

## 버전 기록
- v1 (2026-12-05): 첫 판. 배치 테스트, 오늘의 동사 3개, 도시 지도 7구역, 장면 45개(1~3급), 단어 훈련 4종(뜻·한자·듣기·병음), 복습, 동사 도감, 설정.

- v2 (2026-12-05): 4급 한국어 뜻 972개, 장면 30개 추가(4급 12·5급 8·6급 6·7~9급 4) → 장면 75개. 병음 규칙 보강(得 de/děi, 还 huán, 儿화, 要不要 등). 건물 간판 확대.

## 다음 작업
- 5~6급(→7~9급) 한국어 뜻, 4급 이상 장면 더 추가.
- 지피티 교차 검증: 2026-12-05 크롬 확장 미연결로 못 함 → 다음에.
- 지피티 교차 검증 결과 반영.
- 사장님 폰 확인: 중국어 음성이 나오는지, 홈 화면 추가, 글자 크기.
