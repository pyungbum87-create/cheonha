# 골목 지분 (가칭) — 이어받기 파일

- 엔진: Godot 4.4.1 (GL Compatibility), 가로 고정(sensor_landscape)
- 테스트 주소: https://pyungbum87-create.github.io/cheonha/golmokjibun/
- 설계서: [가칭] 골목 지분 게임 설계서 (Claude Doc)
- 현재 게이트: G1 시험판 (회색 박스 골목 + 임시 3D 인물)

## 구조
| 폴더 | 맡는 일 |
| --- | --- |
| core/ | EventBus(알림), GameState(진행 상태·데이터 표) |
| battle/ | Unit(전투원), CharModel(모양·동작), Brain/Brains(판단, 다형성), Combat(진행), skills/(돌격·회복·필살) |
| street/ | Alley(무대), CameraRig, EncounterDirector(사건) |
| ui/ | HUD, TouchButton(멀티터치), Joystick, Overhead(체력 바·피해 숫자) |
| data/ | balance.json, crew.json, encounters.json — 수치는 전부 여기서 바꾼다 |

## 검증
- `godot --headless --path . -- --sim` : 골목 끝까지 자동 진행, 전투 시간·보스 체력 출력
- `godot --path . -- --shots` : 화면 캡처(/home/claude/shots_g1)
- 2026-12-22 시뮬레이션 5회: 첫 시비 7~9초, 매복 1대10 16~20초, 보스 남은 체력 96~159/300

## 캐릭터 크기
- data/balance.json `char_scale`(인물 크기), `camera_height`·`camera_back`·`camera_fov`(카메라 거리)

## 요청 장부 (2026-12-22)
1. 모바일로 즐길 수 있게 — 반영(가로 고정, 멀티터치 조이스틱·버튼)
2. 코드 나누기 — 반영(위 구조)
3. 양산형에 근접 — 설계서 반영, G2에서 방치 수입·임무·시즌 구현 예정
4. 느와르 그림체 유지 — 설계서·목표 이미지 반영, G1은 회색 박스
5. 혼자 많은 수 상대 — 반영(매복 1대10, 공격권 3명 제한)
6. 캐릭터 크기 나중에 조절 — 반영(char_scale)

## 미확인·다음 작업
- 휴대폰 실제 성능(인물 14명 동시) — 사장님 폰 확인 필요
- 3D 인물 1명 시험 제작(목표 이미지 품질 비교)
- 원래 Seoul.otf는 일부 글자만 있어 Noto Sans CJK KR 부분집합으로 교체(OFL)
