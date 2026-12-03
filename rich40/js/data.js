// 마흔, 부자되기 — 밸런스 데이터 (코드와 분리: 숫자는 여기만 고친다)
// 단위: 만원. 모든 금융 수치는 "가상"이며, 실제 제도명·세율·금리는 출시 전 공식 출처 2곳 이상으로 확인한다(미확인).

export const START = {
  age: 40, months: 120,
  cash: 3000, salary: 470, spouseSalary: 300,
  housing: 'rent', rentDeposit: 1000, rent: 70,
  stats: { health: 70, stress: 45, family: 60, skill: 35, perf: 40 },
  timePerMonth: 3,
};

// 생활비(가족 수·물가 반영), 교육비(자녀 나이별)
export const LIVING = { single: 115, married: 170, perKid: 30 };

// 가족 상황: 시작 조건(가상). 이름은 화면 표시용
export const NAMES = { m: '김준호', f: '이수진', wife: '박지은', husband: '정민수', son: '준서', daughter: '하은', babies: ['서윤', '도윤', '하준', '지우'] };
export const FAMILY_TYPES = [
  { id: 'single', name: '미혼 1인 가구', desc: '혼자 사는 마흔. 생활비가 적고 시간이 자유롭다. 인연을 만나 결혼할 수도 있다.',
    cash: 4500, married: false, dual: false, kids: [], stats: { family: 50 }, statName: '관계' },
  { id: 'couple', name: '기혼 · 아이 없음', desc: '맞벌이 부부. 두 사람 수입이 있지만 아이 계획도 고민이다.',
    cash: 3800, married: true, dual: true, kids: [], stats: { family: 60 }, statName: '가족' },
  { id: 'family', name: '기혼 · 아이 둘', desc: '초등학생 아들과 유치원생 딸. 교육비가 들지만 가족이 큰 힘이 된다.',
    cash: 3000, married: true, dual: false, kids: [{ id: 'son', age: 9 }, { id: 'daughter', age: 4 }], stats: { family: 62 }, statName: '가족' },
];
export const EDU_BY_AGE = [[0, 6, 25], [7, 12, 55], [13, 18, 80], [19, 24, 70], [25, 99, 0]];

// 직급: 이름, 월급 배율
export const CAREER = [
  { name: '사원', mult: 1.0 }, { name: '대리', mult: 1.12 }, { name: '과장', mult: 1.28 },
  { name: '차장', mult: 1.45 }, { name: '부장', mult: 1.65 }, { name: '임원', mult: 2.1 },
];

// 경제 국면 (뉴스 그림 키, 지수·부동산·금리 영향)
export const PHASES = {
  normal:    { label: '평범한 경기', hint: '평소와 비슷. 꾸준히 적립하기 좋은 때',  news: 'news_boom',      idx: 0.006, idxVol: 0.04, re: 0.003, rate: 0.045, infl: 0.0022 },
  boom:      { label: '경기 호황', hint: '주식·지수 펀드↑, 가게 매출↑',    news: 'news_boom',      idx: 0.013, idxVol: 0.04, re: 0.006, rate: 0.048, infl: 0.0028 },
  recession: { label: '경기 침체', hint: '주식↓, 실직 위험 조심, 채권·금은 버팀목',    news: 'news_recession', idx: -0.008, idxVol: 0.06, re: -0.003, rate: 0.040, infl: 0.0012 },
  inflation: { label: '물가 급등', hint: '생활비↑, 금리도 오를 수 있음',    news: 'news_inflation', idx: 0.002, idxVol: 0.05, re: 0.004, rate: 0.058, infl: 0.0045 },
  rateCut:   { label: '금리 인하', hint: '대출 이자↓, 채권↑, 집값↑ 경향',    news: 'news_ratedown',  idx: 0.010, idxVol: 0.045, re: 0.007, rate: 0.035, infl: 0.0025 },
  rateHike:  { label: '금리 인상', hint: '대출 이자↑, 채권↓, 집값 주춤',    news: 'news_rateup',    idx: -0.002, idxVol: 0.05, re: -0.002, rate: 0.062, infl: 0.0030 },
  reBoom:    { label: '부동산 과열', hint: '집값↑ 빠르게, 대출 심사·이자 부담 주의',  news: 'news_reboom',    idx: 0.005, idxVol: 0.04, re: 0.011, rate: 0.050, infl: 0.0030 },
  reSlump:   { label: '부동산 침체', hint: '집값↓, 집을 싸게 살 기회일 수도',  news: 'news_reslump',   idx: 0.004, idxVol: 0.045, re: -0.008, rate: 0.050, infl: 0.0020 },
};
export const PHASE_NEXT = {
  normal: ['boom', 'recession', 'rateCut', 'rateHike', 'reBoom', 'inflation'],
  boom: ['normal', 'inflation', 'reBoom', 'rateHike'], recession: ['rateCut', 'normal', 'reSlump'],
  inflation: ['rateHike', 'normal'], rateCut: ['reBoom', 'boom', 'normal'], rateHike: ['recession', 'reSlump', 'normal'],
  reBoom: ['rateHike', 'reSlump', 'normal'], reSlump: ['rateCut', 'normal', 'recession'],
};

// 투자 상품: 월 기대수익(국면 지수 수익에 곱함), 변동성, 아이콘
export const PRODUCTS = [
  { id: 'deposit', risk: '안정', name: '정기예금', icon: 'fin_deposit', model: 'fixed', rateAdd: -0.012, desc: '원금 보장, 금리에 따라 이자' },
  { id: 'index', risk: '중간', name: '지수 펀드', icon: 'fin2_index', model: 'market', beta: 1.0, vol: 1.0, fee: 0.0003, desc: '시장 전체에 장기 적립' },
  { id: 'dividend', risk: '중간', name: '배당주 펀드', icon: 'fin2_dividend', model: 'market', beta: 0.7, vol: 0.8, yield: 0.0028, fee: 0.0004, desc: '덜 흔들리고 매달 배당' },
  { id: 'bond', risk: '안정', name: '채권 펀드', icon: 'inv_bond', model: 'bond', vol: 0.012, desc: '금리가 내리면 오름' },
  { id: 'gold', risk: '중간', name: '금', icon: 'inv_gold', model: 'random', mu: 0.004, vol: 0.035, desc: '위기 때 버팀목' },
  { id: 'stock', risk: '높음', name: '개별 성장주', icon: 'inv_stock', model: 'market', beta: 1.5, vol: 2.3, fee: 0.0002, desc: '크게 오르거나 크게 내림' },
  { id: 'coin', risk: '매우 높음', name: '가상 코인', icon: 'inv_coin', model: 'random', mu: 0.003, vol: 0.20, crash: 0.02, desc: '도박에 가까운 변동성' },
];
export const TRADE_FEE = 0.003; // 사고팔 때 비용(가상)

// 연금(노후 준비): 납입하면 일부 세금 환급(가상), 10년 뒤 평가에 월 연금으로 환산
export const PENSION = { refundRate: 0.13, refundCapYear: 700, growth: 0.004, annuityMonths: 240 };

// 집: 단계, 가격, 배경, 만족
export const HOMES = [
  { id: 'rent', name: '월세 원룸', bg: 'bg_home1', price: 0, deposit: 1000, rent: 70, happy: -6, tier: 1 },
  { id: 'jeonse', name: '전세 빌라', bg: 'bg_home2', price: 0, deposit: 22000, rent: 0, happy: 0, tier: 2 },
  { id: 'apt', name: '내 집 아파트', bg: 'bg_home3', price: 52000, deposit: 0, rent: 0, happy: 6, tier: 3 },
  { id: 'luxApt', name: '고급 아파트', bg: 'bg_home4', price: 130000, deposit: 0, rent: 0, happy: 9, tier: 4 },
  { id: 'penthouse', name: '펜트하우스', bg: 'bg_home5', price: 320000, deposit: 0, rent: 0, happy: 12, tier: 5 },
];
export const RE_RULES = { ltv: 0.6, buyTax: 0.025, sellCost: 0.012, holdTaxYear: 0.002, loanYears: 30, jeonseLoanRatio: 0.8 };

// 수익형 부동산(임대)
export const RENTALS = [
  { id: 'officetel', name: '오피스텔 1채', icon: 'home_officetel', price: 25000, yieldM: 0.0032 },
  { id: 'smallshop', name: '소형 상가', icon: 'rent_smallshop', price: 60000, yieldM: 0.0036, vacancy: 0.05 },
  { id: 'minibldg', name: '꼬마빌딩', icon: 'rent_minibldg', price: 250000, yieldM: 0.0030, vacancy: 0.03 },
];

// 부업: 시간 1 사용, 레벨이 오르면 수입 증가
export const SIDEJOBS = [
  { id: 'delivery', name: '배달 부업', card: 'sj_delivery', base: 70, grow: 2, cap: 120, health: -3, stress: 2, needSkill: 0 },
  { id: 'blog', name: '블로그·영상', card: 'sj_video', base: 5, grow: 9, cap: 260, health: 0, stress: 1, needSkill: 0 },
  { id: 'store', name: '온라인 판매', card: 'sj_onlinesell', base: 15, grow: 8, cap: 320, health: -1, stress: 2, needSkill: 20, seed: 300 },
  { id: 'lecture', name: '강의·과외', card: 'sj_tutor', base: 60, grow: 6, cap: 300, health: -1, stress: 1, needSkill: 55 },
];

// 창업(퇴직금·대출): 월 이익 기대값과 변동, 실패 위험
export const BUSINESSES = [
  { id: 'unmanned', name: '무인 매장', ext: 'shop_unmanned_ext', int: 'shop_unmanned_int', cost: 6000, mu: 190, sd: 110, fail: 0.003 },
  { id: 'conv', name: '편의점', ext: 'shop_conv_ext', int: 'shop_conv_int', cost: 9000, mu: 330, sd: 160, fail: 0.004 },
  { id: 'cafe', name: '카페', ext: 'shop_cafe_ext', int: 'shop_cafe_int', cost: 13000, mu: 450, sd: 330, fail: 0.008 },
  { id: 'chicken', name: '치킨집', ext: 'shop_chicken_ext', int: 'shop_chicken_int', cost: 15000, mu: 560, sd: 380, fail: 0.009 },
];
export const BIZ_RULES = { learnBonus: 0.15, closeRecover: 0.25, expandCost: 1.0, maxShops: 4, franchiseAt: 3 };

// 이번 달 할 일(시간 1칸). effect 숫자는 즉시 변화, 돈은 만원
export const ACTIONS = {
  work: [
    { id: 'hard', name: '야근하며 성과 내기', card: 'career_01', effect: { perf: 12, stress: 6, health: -2, family: -2 } },
    { id: 'study', name: '자격증·전문 기술 공부', card: 'career_06', cost: 30, effect: { skill: 7, stress: 2 } },
    { id: 'network', name: '사내 관계·협업', card: 'career_02', effect: { perf: 5, stress: -1 } },
    { id: 'negotiate', name: '연봉 협상 시도', card: 'career_04', special: 'negotiate', once: 'year' },
    { id: 'jobchange', name: '이직 면접 보기', card: 'career_03', special: 'jobchange' },
  ],
  // need: married(기혼만) / kids(아이 있을 때) / single(미혼만)
  family: [
    { id: 'dinner', name: '가족 외식', need: 'married', card: 'hh_dineout', cost: 25, effect: { family: 7, stress: -4 } },
    { id: 'childcare', name: '아이와 시간 보내기', need: 'kids', card: 'hh_childcare', effect: { family: 6, stress: -2 } },
    { id: 'meeting', name: '부부 재무 회의', need: 'married', card: 'hh_meeting', effect: { family: 3 }, special: 'budget' },
    { id: 'chores', name: '가사 분담', need: 'married', card: 'hh_housework', effect: { family: 4, stress: 1 } },
    { id: 'dualIncome', name: '배우자 일 시작/쉬기', need: 'married', card: 'hh_dualincome', special: 'dualIncome' },
    { id: 'trip', name: '가족 여행', need: 'married', card: 'ach_trip', cost: 250, effect: { family: 16, stress: -12, health: 3 } },
    { id: 'friends', name: '친구들과 모임', need: 'single', card: 'hh_dineout', cost: 15, effect: { family: 6, stress: -6 } },
    { id: 'parents', name: '부모님 찾아뵙기', card: 'ach_parents', cost: 10, effect: { family: 5, stress: -2 } },
    { id: 'dating', name: '소개팅·새로운 만남', need: 'single', card: 'fam_love', cost: 20, effect: { family: 4, stress: -2 }, special: 'dating' },
    { id: 'soloTrip', name: '혼자 여행', need: 'single', card: 'ach_hobby', cost: 120, effect: { stress: -14, health: 3 } },
  ],
  health: [
    { id: 'exercise', name: '운동', card: 'place_gym', cost: 8, effect: { health: 6, stress: -5 } },
    { id: 'rest', name: '푹 쉬기', card: 'f_sleep', effect: { health: 4, stress: -9 } },
    { id: 'checkup', name: '건강검진', card: 'place_clinic', cost: 30, effect: { health: 3 }, special: 'checkup' },
  ],
  money: [
    { id: 'budget', name: '가계부·고정비 줄이기', card: 'hh_budget', effect: { stress: 1 }, special: 'frugal' },
    { id: 'used', name: '안 쓰는 물건 중고 판매', card: 'hh_usedsale', gain: [20, 80], effect: { stress: -1 } },
  ],
};

// 무작위 사건: weight(기본 확률 가중), cond(조건 함수 이름), 그림, 결과
export const EVENTS = [
  { id: 'bonus', title: '성과급을 받았다', art: 'ev_bonus', weight: 6, cond: 'perfHigh', money: [150, 600], effect: { stress: -3 } },
  { id: 'promoEv', title: '팀장님이 칭찬했다', art: 'ev_promotion', weight: 4, cond: 'perfHigh', effect: { perf: 6, stress: -2 } },
  { id: 'kidPass', title: '아이가 원하는 학교에 합격했다', art: 'ev_admission', weight: 2, cond: 'kidTeen', effect: { family: 10, stress: -5 } },
  { id: 'reconcile', title: '가족과 오랜만에 속 깊은 대화를 했다', art: 'ev_reconcile', weight: 3, cond: 'marriedLow', effect: { family: 12 } },
  { id: 'recover', title: '부모님 건강이 좋아지셨다', art: 'ev_recovery', weight: 2, effect: { family: 4, stress: -4 } },
  { id: 'jobloss', title: '회사 구조조정으로 실직했다', art: 'crisis_jobloss', weight: 2, cond: 'employedLowSkill', special: 'jobloss' },
  { id: 'scam', title: '‘원금 보장 고수익’ 투자 권유를 받았다', art: 'crisis_scam', weight: 3, choice: 'scam' },
  { id: 'jeonse', title: '집주인이 전세금을 제때 못 돌려준다', art: 'crisis_jeonse', weight: 3, cond: 'jeonse', choice: 'jeonse' },
  { id: 'illness', title: '건강에 이상 신호가 왔다', art: 'crisis_illness', weight: 3, cond: 'healthLow', money: [-450, -150], effect: { health: -8, stress: 6 } },
  { id: 'parentIll', title: '부모님이 편찮으시다', art: 'bad_parentill', weight: 3, money: [-350, -80], effect: { stress: 8, family: 2 } },
  { id: 'car', title: '차가 고장 나 수리비가 들었다', art: 'crisis_car', weight: 4, money: [-180, -60], effect: { stress: 3 } },
  { id: 'repair', title: '집에 누수가 생겼다', art: 'crisis_repair', weight: 3, money: [-150, -40], effect: { stress: 3 } },
  { id: 'overspend', title: '이번 달 카드값이 예상보다 많이 나왔다', art: 'crisis_overspend', weight: 4, money: [-220, -70], effect: { stress: 4 } },
  { id: 'lonely', title: '주말 내내 아무와도 말하지 않았다', art: 'm_sad', weight: 3, cond: 'singleLow', effect: { stress: 6, family: -3 } },
  { id: 'burnout', title: '번아웃이 왔다', art: 'bad_overwork', weight: 3, cond: 'stressHigh', effect: { health: -10, perf: -8, stress: 5 } },
  { id: 'conflict', title: '부부 사이에 냉기가 흐른다', art: 'bad_family', weight: 3, cond: 'marriedLow', effect: { family: -8, stress: 6 } },
  { id: 'proposal', title: '오래 만난 사람과 결혼 이야기가 나왔다', art: 'fam_love', weight: 8, cond: 'canMarry', choice: 'proposal' },
  { id: 'baby', title: '아이를 가질지 이야기를 나눴다', art: 'fam_kids', weight: 4, cond: 'canHaveBaby', choice: 'baby' },
  { id: 'bizBad', title: '가게 근처에 경쟁점이 생겼다', art: 'crisis_deficit', weight: 3, cond: 'hasBiz', special: 'bizHit' },
];

// 엔딩: 판정 순서대로 확인(EndingJudge에서 조건 계산)
export const ENDINGS = [
  { id: 'bankrupt', art: 'end_bankrupt', grade: 'F', title: '파산', text: '빚이 자산을 넘어섰다. 하지만 인생은 끝나지 않았다.' },
  { id: 'health', art: 'end_health', grade: 'D', title: '건강을 잃은 50대', text: '돈은 모았지만 몸이 먼저 무너졌다.' },
  { id: 'broken', art: 'end_broken', grade: 'D', title: '혼자 남은 거실', text: '통장은 채웠지만 가족과의 대화가 끊겼다.', single: ['고립된 50대', '일과 돈에만 매달리다 사람들과 멀어졌다.'] },
  { id: 'landlord', art: 'end_landlord', grade: 'S', title: '빌딩 건물주', text: '월세가 월급을 넘어섰다. 진짜 자유다.' },
  { id: 'franchise', art: 'end_franchise', grade: 'S', title: '프랜차이즈 사업가', text: '작은 가게가 여러 개의 매장이 되었다.' },
  { id: 'investor', art: 'end_investor', grade: 'S', title: '전업 투자자', text: '꾸준한 투자가 복리로 돌아왔다.' },
  { id: 'freedom', art: 'end_freedom', grade: 'A', title: '경제적 자유', text: '일하지 않아도 생활비가 들어온다.' },
  { id: 'ownhome', art: 'end_ownhome', grade: 'B', title: '빚 없는 내 집', text: '대출 없는 우리 집, 그게 제일 든든하다.' },
  { id: 'retire', art: 'end_retire', grade: 'B', title: '든든한 은퇴 준비', text: '연금과 저축으로 노후가 걱정 없다.' },
  { id: 'family', art: 'end_family', grade: 'B', title: '소소한 가족 행복', text: '부자는 아니어도 웃음이 많은 집.', single: ['곁에 좋은 사람들', '가족은 없어도, 함께 웃을 사람들이 곁에 있다.'] },
  { id: 'worker', art: 'end_worker', grade: 'C', title: '안정적인 직장인', text: '큰 굴곡 없이 성실하게 10년을 버텼다.' },
  { id: 'reemploy', art: 'end_reemploy', grade: 'C', title: '다시 일어선 50대', text: '실패를 딛고 다시 일을 시작했다.' },
  { id: 'debt', art: 'end_debt', grade: 'D', title: '빚에 쫓기는 삶', text: '매달 이자를 막기에 바쁘다.' },
  { id: 'restart', art: 'end_restart', grade: 'C', title: '다시 시작하는 50대', text: '아직 늦지 않았다. 지금부터다.' },
];
