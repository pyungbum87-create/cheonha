# 大头虾 – 징거미새우 낚시 시뮬레이터 (1단계 핵심 손맛판)

## 실행
- 플레이: claude.ai 아티팩트 「大头虾 징거미새우 낚시」
- 개발: `npm i && npx vite` / 빌드: `npx vite build` → dist/

## 구조 (책임 분리)
- config/balance.js — 모든 수치(수조·대·채비·입질·챔질·체급)
- render/RippleSim.js — GPU 높이장 파동 시뮬레이션
- render/WaterRenderer.js — 평면 반사 + 굴절 + Beer–Lambert 탁도 합성
- fishing/Line.js — XPBD 줄 + 칠성찌 부력 + LRA (찌 잠김은 계산 결과)
- fishing/Rod.js — 테이퍼드 민장대 휨 / RigView.js — 줄·찌·봉돌·바늘 그리기
- fishing/BiteAI.js — 새우 행동 기반 입질 4종(일반·끌고감·약한·줄 스침)
- creatures/Shrimp.js — 절차적 罗氏沼虾 3D 모델 + 꼬리 접기·수염 물리
- audio/AudioEngine.js — 절차적 환경음·효과음 / ui/HUD.js / game/Game.js, Store.js

## 그림 자산 (ChatGPT 생성, 2026-12-01)
- tex/marble.jpg(녹색 대리석), concrete.jpg(바닥), wall.jpg(벽 배경)
- tex/prawn·crayfish·lobster·crab·eel.jpg (측면/윗면 사진 → 3D 모델에 투영)

## 요청 장부
1. ChatGPT와 상의해 기술·입질 자료 확인 — 완료 (대화 「웹 3D 낚시 시뮬레이터 설계 검토」)
2. 필요한 이미지 ChatGPT로 생성 — 완료 3장 (대화 「Generate Marble Texture」)
3. 업계 방식으로 1단계 제작 — 완료 (Three.js, 평면 반사, XPBD, GPU 파동)
4. 게·장어·랍스터(가재) 추가 — 완료 (사진 투영 3D: 참게·장어·가재·호주가재)
5. 무거울수록 묵직한 손맛 — 완료 (허리 힘 있는 대 휨, 손 늦게 따라감, 흔들림, 삐걱 소리, 진동 세기)
6. 미끼 6종(새우살·닭 심장·마른 작은 새우·홍충·튜브 반죽·크릴) — 완료, 어종별 선호
7. 초급에서 바닥 새우가 돌아다님 + 입질 개체가 미끼로 다가옴 — 완료
8. 수면 근처 떠다니는 새우 — 완료
9. 낚시 자리 5곳(가운데·산소기 옆·오른쪽·양쪽 구석) — 완료, 자리별 입질·어종 차이
10. 쌍바늘(高低钩) + 더블히트 추첨권 — 완료
11. 중국어 — 완료 (한국어/中文 전환)
12. 경품 추첨·도감 화면 — 미착수

## 2026-12-01 밤 수정 (3차)
13. setPointerCapture 오류 — 수정
14. 수면에서 놓친 새우가 잠깐 수면 아래로 헤엄쳐 달아나는 모습 — 완료
15. 찌 던질 방향 좌우 설정(◀ ▶ 버튼, A/D·방향키) — 완료
16. 줄 스침: 빠른 형/느린 형 2종 + 진짜 입질도 가끔 '톡' 시작 → 쉽게 구분 안 되게 — 완료
17. 수면 떠다니는 새우 — 어색해서 제거 (사진급 유영 모델 생기면 재도입)
18. 산소기 옆 수면 거품·난류 약하게 — 완료
19. 맨 위 깜빡임: 수조 안쪽 벽과 대리석 면이 겹쳐 생긴 깜빡임(z-fighting) 수정 + 깊이 정밀도 개선 — 확인 필요
20. 두 바늘 동시 포획(더블히트) — 쌍바늘에서 12% (기존 구현 유지)

## 2026-12-02 (4차) — 지피티 상의 후 진행
21. 미끼 6종 실사 사진(지피티 생성) → 미끼 버튼·선택창에 표시 — 완료
22. 경품 추첨: 빨간 抽奖箱 흔들기 → 번호표 펼치기, 5등급(특등1·1등4·2등15·3등30·참가상50%), 꽝 없음, 확률 공개, 담배 제외 — 완료
23. 경품 25종 실사 사진(지피티 생성, 상표·글자 없음) — 완료. 무료 이용권은 당첨 시 낚시 60분 추가
24. 도감: 생물 5종 × 크기 4등급 = 20칸(포획수·최대어·첫 포획일·경품 새우 수·잘 먹힌 미끼) + 경품 컬렉션 25칸 — 완료
참고: 2026-11 순더 钓虾场 '标虾' 고가 경품이 도박 논란으로 공안 조사(新京报 2026-11-04/05) → 현금 가치 없는 가상 경품 원칙 유지

## 2026-12-02 (5차) — 품질 한 단계 (지피티 시니어 TA 리뷰 반영)
25. 수면: 형광등 선광원 스펙큘러(물결 따라 반짝임), 반사 거칠기 블러, 어두운 벽 반사 눌러 대비 강화 — 완료
26. 후처리: ¼ 해상도 블룸 + 톤매핑 최종 합성 + 약한 필름 그레인, 비네트 약화 — 완료
27. 공간: 실내 공기층(포그), 대리석 모서리 둥글게·광택, 접지 그림자 데칼, 벽-바닥 어두운 띠 — 완료
28. 생활감: 맞은편·옆 손님 6명(의자·양동이·대·찌·가끔 챔질) — 완료
29. 챔질 순간 시선 반동 — 완료
보류: 실제 현장 녹음(사장님 녹음 필요), 사진 벽 분리 투영, 손님 모델 고급화

## 사용한 외부 소리 (CC0, 표기 의무 없음 — 감사 표기)
- chainmail1/2.wav — "RPG Sound Pack" by artisticdude, OpenGameArt (CC0)
- swish_2/3.wav — "Battle Sound Effects" by Ogrebane, OpenGameArt (CC0)
- bubble.wav — "RPG Sound Pack" by artisticdude, OpenGameArt (CC0)
- 경로: GitHub Mcamento8/open-game-sfx-index (CC0 모음)

## 2026-12-02 (6차)
30. 손님 6명 → 실사 사진 카드(지피티 생성, 상표 지움) + 3D 대·찌 — 완료
31. 참게 → 윗면·아랫면 실사 사진 카드 + 다리 흔들림 셰이더 — 완료
32. 징거미·가재·랍스터 집게 → 실사 사진 질감 — 완료 (몸통은 이전부터 사진)
33. 쌍바늘: 미끼 끼울 때 두 바늘이 화면에 보이고 하나씩 끼움, 버튼에 바늘 그림 — 완료
34. 현장 녹음: 지피티와 Freesound CC0 목록 확보(아래). 작업 공간에서 Freesound 다운로드가 막혀 실제 적용은 GitHub CC0 팩의 철망·휙 소리만. 나머지는 사장님 PC로 받아야 함
   - 산소기 Aquarium Pump and Bubbles (CHallSmith, CC0) https://freesound.org/people/CHallSmith/sounds/870769/
   - 중국어 식당 웅성거림 (kyles, CC0) https://freesound.org/people/kyles/sounds/452408/
   - 실내 수영장 (rthijs, CC0) https://freesound.org/people/rthijs/sounds/679146/
   - 에어컨 루프 (loganzsound, CC0) https://freesound.org/people/loganzsound/sounds/873136/
   - 물에서 꺼내는 소리 (morganveilleux, CC0) https://freesound.org/people/morganveilleux/sounds/389987/
   - 대나무 낚싯대 휙 (Mrthenoronha, CC0) — 지피티 제시, 페이지 미검증
