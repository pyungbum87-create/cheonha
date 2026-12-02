# 마흔, 부자되기 (게임2 · 40대 부자되기 타이쿤) — 이어받기 파일

테스트 주소: https://pyungbum87-create.github.io/cheonha/rich40/
그림 원본: 사장님 PC `다운로드\게임2_40대부자되기\` (인계 파일 `게임2_40대부자되기_인계.md` 10~12절)

## 현재 상태 (2026-12-02, v1 모바일 테스트판)
- 흐름: 타이틀 → 남/여 선택 → 인트로 4컷 → 집 화면(한 달 시간 3칸) → 다음 달 정산(뉴스·수입/지출·사건·선택지) → 120개월 뒤 엔딩 14종.
- 9개 루트: 직장(야근·공부·협상·이직), 절약(가계부), 적립 투자(7개 상품), 부동산(월세→전세→매매, 임대 3종, 대출 심사 40%), 전문 기술(기술 수치·강의 부업), 부업 4종, 창업 4종(자기 자금 30%+창업 대출, 3곳 이상 프랜차이즈), 맞벌이, 노후(연금 납입·환급).
- 위기: 실직, 투자 사기(선택), 전세 사고(선택), 질병, 부모님 병환, 번아웃, 가족 갈등, 경쟁점 등. 현금이 모자라면 안전한 상품부터 자동 매도 → 그래도 모자라면 카드론 이자.
- 저장: localStorage `rich40_save` (자동 저장, 이어하기).
- 동작: 주인공은 자산 단계별 전신 그림 + 미세한 숨쉬기(CSS). 관절(파츠) 애니메이션은 아직 안 씀(아래 다음 작업).

## 구조 (객체지향, 훅 검사 통과: 클래스 41, 위반 0)
```
js/data.js            밸런스 표(숫자는 여기만)
js/core/core.js       EventBus, Rng(씨앗 난수), won() 표기
js/model/Game.js      한 달 진행·정산·사건·엔딩(화면 모름)
js/model/life.js      Stats, Career, Family
js/model/property.js  Loan, Housing, Rental, RentalSet
js/model/holdings.js  Holding(추상) → Fixed/Market/Bond/Random (다형성), Portfolio
js/model/income.js    SideJobs, Shop/Businesses, Pension
js/model/world.js     Economy(경기 국면), EventDeck, EndingJudge(규칙 표)
js/platform/WebPlatform.js  저장·진동(플랫폼 차이는 여기만)
js/ui/kit.js          그림 목록·요소·Sheet(패널 공통 틀)
js/ui/panels.js       ActionSheet·SideSheet·BizSheet·InvestSheet·EstateSheet·AssetSheet
js/ui/screens.js      Title·Select·Intro·Home·ReportPopup·Ending
art/                  그림 조각 webp 552개 + manifest.json (이름 → 파일)
```

## 밸런스 1차 (자동 시뮬레이션 80회씩, 10년 뒤 순자산 중앙값)
| 전략 | 중앙값 | 주된 엔딩 |
|---|---|---|
| 아무것도 안 함 | 파산 | 파산 |
| 성실 저축+지수 적립 | 8.7억 | 안정적인 직장인 |
| 맞벌이+내 집+대출 상환 | 11억 | 소소한 가족 행복 |
| 투자(지수·배당·연금) | 14억 | 직장인/전업 투자자 |
| 투자+임대 오피스텔 | 13.6억 | 경제적 자유/건물주 |
| 창업(편의점) | 11.8억 | 경제적 자유/프랜차이즈 |
| 부업 | 3.6억 | 직장인 |
| 코인·사기 권유 수락 | 3.2억 | 직장인/재기 |
- 모든 금리·세율·제도 수치는 **가상(미확인)**. 출시 전 공식 출처 2곳 이상으로 확인.
- 확인 필요: 창업이 다소 안전하게 나옴(파산 3%), 부업 수입이 약함.

## 다음 작업
1. 사장님 폰 확인(글자 크기·터치·속도) 후 고칠 점 반영.
2. 주인공 파츠 리그(눈 깜빡임·입·대기) — ChatGPT 의견: 자산 단계별 의상 파츠(P01)가 없으면 단계별 관절 애니메이션 불가. 첫 버전은 전신 그림+미세 동작 유지.
3. 소리(배경음·효과음), 튜토리얼 강조 표시, 업적.
4. 위챗/더우인 어댑터(platform 폴더에 같은 모양으로).
