// 60세의 나 — 밸런스 데이터 (코드와 분리: 숫자는 여기만 고친다)
// 단위: 만원. 모든 금융 수치·제도는 "가상"이며 실제 투자 조언이 아니다.

export const START = {
  age: 25, months: 420, timePerMonth: 3,
  stats: { health: 80, stress: 30, family: 55, skill: 20, perf: 35 },
  spouseSalary: 250,
};
// 기능 스위치: 토스 답변에 따라 켜고 끈다
export const FEATURES = { stocks: false, rentals: false };

// 생활비(가족 수·물가 반영), 교육비(자녀 나이별)
// creep: 고정비를 내고 남는 돈이 기준(물가 반영 120)을 넘으면 넘는 돈의 60%만큼 생활 수준도 오른다
export const LIVING = { single: 100, married: 165, perKid: 35, creep: 0.6, creepBase: 120, car: 35 };
export const EDU_BY_AGE = [[0, 6, 25], [7, 12, 55], [13, 18, 80], [19, 24, 70], [25, 99, 0]];

export const NAMES = { m: '김준호', f: '이수진', n1: '박민석', n2: '정태현', n3: '한지영', n4: '최서윤', wife: '박지은', husband: '정민수', son: '준서', daughter: '하은', babies: ['서윤', '도윤', '하준', '지우'] };
export const HEROES = [
  { id: 'm', sex: 'm', icon: 'icon_male', full: 'm_stage1_worker' },
  { id: 'f', sex: 'f', icon: 'icon_female', full: 'f_stage1_worker' },
  { id: 'n1', sex: 'm', icon: 'n1_icon', full: 'n1_full' },
  { id: 'n2', sex: 'm', icon: 'n2_icon', full: 'n2_full' },
  { id: 'n3', sex: 'f', icon: 'n3_icon', full: 'n3_full' },
  { id: 'n4', sex: 'f', icon: 'n4_icon', full: 'n4_full' },
];
export const heroOf = (id) => HEROES.find((h) => h.id === id) || HEROES[0];

// 출발 인생 6가지: 얼굴(주인공)마다 하나로 고정. 금액은 만원, 월급은 세후
// diff: 결산 점수 배율(쉬움 1.0, 보통 1.2, 어려움 1.5)
export const ORIGINS = {
  m: { title: '꾸준한 직장인', home: 'oneroom', bgName: '평범한 가정', job: 'office', salary: 260, cash: 800,
    debts: [{ id: 'student', name: '학자금', bal: 1200, pay: 20, rate: 0.017 }], burden: null, parents: 'normal', diff: 1.2, diffName: '보통',
    story: '평범한 집에서 자라 중견기업에 들어갔다. 학자금이 조금 남았다.' },
  f: { title: '집안의 기둥', home: 'oneroom', bgName: '가족 부양형', job: 'accounting', salary: 230, cash: 300,
    debts: [{ id: 'student', name: '학자금', bal: 600, pay: 15, rate: 0.017 }], burden: { name: '부모님 생활비', amt: 30 }, parents: 'poor', diff: 1.5, diffName: '어려움',
    story: '매달 부모님께 생활비를 보낸다. 작은 회사 경리라 지출 관리만큼은 자신 있다.' },
  n1: { title: '현장의 에이스', home: 'dorm', bgName: '자수성가형', job: 'field', salary: 300, cash: 1000,
    debts: [], burden: null, parents: 'normal', diff: 1.2, diffName: '보통',
    story: '고등학교를 마치고 일찍 일을 시작했다. 교대 근무라 수당은 많지만 몸이 고되다.' },
  n2: { title: '꿈꾸는 디자이너', home: 'parents', bgName: '부모님과 동거', job: 'designer', salary: 220, cash: 500,
    debts: [], burden: { name: '집에 생활비', amt: 30 }, parents: 'normal', diff: 1.2, diffName: '보통',
    story: '부모님 집에서 지내며 에이전시에 다닌다. 언젠가 내 작업실을 갖는 게 꿈이다.' },
  n3: { title: '잘나가는 개발자', home: 'officetel', bgName: '경제적 지원 가정', job: 'dev', salary: 380, cash: 3000,
    debts: [], burden: null, parents: 'rich', diff: 1.0, diffName: '쉬움',
    story: '넉넉한 집에서 자라 IT 대기업에 들어갔다. 월급은 많지만 일이 끝이 없다.' },
  n4: { title: '승부사 영업왕', home: 'oneroom', bgName: '빚 있는 가정', job: 'sales', salary: 230, cash: 500,
    debts: [{ id: 'family', name: '가족 빚', bal: 2000, pay: 40, rate: 0.03 }], burden: null, parents: 'debt', diff: 1.5, diffName: '어려움',
    story: '집안 빚을 나눠 갚고 있다. 기본급은 적지만 실적만 내면 크게 번다.' },
};

// 직업: 장점과 붙어 있는 위험(고소득 = 고위험)
// raise: 해마다 기본 인상, maxLevel: 오를 수 있는 마지막 직급 번호
export const JOBS = {
  office: { capMult: 1.5, name: '중견기업 사무직', raise: 0.03, maxLevel: 5, plus: '안정적인 승진', minus: '승진 정체, 월급 상승이 느림' },
  accounting: { capMult: 1.3, name: '중소기업 경리', raise: 0.025, maxLevel: 3, livingMult: 0.9, closeRisk: 0.0015, plus: '지출 관리에 강함(생활비 −10%)', minus: '작은 회사라 승진·월급 한계, 회사 폐업 위험' },
  field: { capMult: 1.35, name: '물류 현장 관리', raise: 0.03, maxLevel: 4, healthDrain: 0.25, accident: 0.004, plus: '야근·교대 수당이 큼', minus: '건강이 빨리 줄고 사고 위험' },
  designer: { capMult: 1.5, name: '디자인 에이전시', raise: 0.03, maxLevel: 4, perfMult: 0.85, sideMult: 1.25, swing: 0.15, plus: '부업·외주·창업 효율 +25%', minus: '회사 성과 −15%, 수입이 들쭉날쭉' },
  dev: { capMult: 1.45, name: 'IT 대기업 개발자', raise: 0.04, maxLevel: 4, stressAdd: 0.6, restructureAge: 40, jobBonus: 0.08, plus: '기술 성장·이직으로 월급이 크게 오름', minus: '스트레스↑, 40대 구조조정' },
  sales: { capMult: 1.45, name: '영업직', raise: 0.025, maxLevel: 5, stressAdd: 0.6, bonus: 600, plus: '성과가 좋으면 억대 연봉', minus: '실적이 나쁜 달은 기본급만' },
};
// 직급: 이름, 월급 배율, 그 직급에서 최소 몇 년
export const CAREER = [
  { name: '사원', mult: 1.0, years: 3, odds: 1 }, { name: '대리', mult: 1.14, years: 4, odds: 0.8 }, { name: '과장', mult: 1.3, years: 5, odds: 0.6 },
  { name: '차장', mult: 1.46, years: 5, odds: 0.4 }, { name: '부장', mult: 1.64, years: 6, odds: 0.12 }, { name: '임원', mult: 2.1, years: 99, odds: 0 },
];
// 가상 공적연금: 일한 해마다 그해 평균 월급의 1%가 65세부터 받을 월 연금으로 쌓인다(상한 있음)
export const PUBLIC_PENSION = { perYear: 0.01, salaryCap: 600, startAge: 65 };
// 부모님 형편
export const PARENTS = {
  normal: { name: '평범', inherit: [2000, 6000], careShare: 0.5 },
  poor: { name: '넉넉하지 않음', inherit: [0, 0], careShare: 1 },
  rich: { name: '넉넉함', inherit: [15000, 30000], careShare: 0.2 },
  debt: { name: '빚이 있음', inherit: [0, 0], careShare: 0.8 },
};
// 인생 내내 다시 등장하는 고정 인물 3명
export const PEOPLE = {
  friend: { name: '오태준', title: '오랜 친구', art: 'npc_05' },
  coworker: { name: '한별', title: '직장 동료', art: 'npc_07' },
  sibling: { name: '정우', title: '동생', art: 'npc_03' },
};
// 나이대 장 7개
export const CHAPTERS = [
  { n: 1, from: 25, name: '사회 첫걸음', next: '결혼, 전세, 첫 창업 기회가 찾아오는 나이' },
  { n: 2, from: 30, name: '기반 만들기', next: '승진과 내 집, 부모님 건강 변화' },
  { n: 3, from: 35, name: '성장과 책임', next: '중간관리자·번아웃·구조조정의 갈림길' },
  { n: 4, from: 40, name: '인생 전환기', next: '교육비 정점과 건강검진 경고' },
  { n: 5, from: 45, name: '지키는 시기', next: '재취업·자녀 독립·연금 준비' },
  { n: 6, from: 50, name: '두 번째 인생 준비', next: '퇴직과 노후 생활비 점검' },
  { n: 7, from: 55, name: '은퇴 전환기', next: '60세, 꿈꾸던 노후가 되었을까?' },
];
// 장 결산에서 고르는 다음 5년 목표(판정은 world.js ChapterGoals)
export const CHAPTER_GOALS = [
  { id: 'emergency', icon: 'fin2_emergency', name: '비상금 6개월', desc: '생활비 6개월치 현금 모으기' },
  { id: 'nodebt', icon: 'ach_loanpaid', name: '빚 줄이기', desc: '집 대출 말고 다른 빚 모두 갚기' },
  { id: 'health', icon: 'hl_exercise', name: '건강 지키기', desc: '건강 70 이상' },
  { id: 'family', icon: 'fam_happy', name: '관계 챙기기', desc: '가족·관계 70 이상' },
  { id: 'grow', icon: 'fin_networth', name: '순자산 늘리기', desc: '지금보다 순자산 50% 늘리기(최소 +3,000만)' },
  { id: 'home', icon: 'home_midapt', name: '내 집 마련', desc: '내 집에서 살기' },
  { id: 'pension', icon: 'fin2_pension', name: '노후 연금 쌓기', desc: '개인연금 잔액 +2,000만' },
];

// 경제 국면 (뉴스 그림 키, 지수·부동산·금리 영향)
export const PHASES = {
  normal:    { label: '평범한 경기', hint: '평소와 비슷. 꾸준히 적립하기 좋은 때',  news: 'news_boom',      idx: 0.006, idxVol: 0.04, re: 0.003, rate: 0.045, infl: 0.0018 },
  boom:      { label: '경기 호황', hint: '주식·지수 펀드↑, 가게 매출↑',    news: 'news_boom',      idx: 0.013, idxVol: 0.04, re: 0.006, rate: 0.048, infl: 0.0022 },
  recession: { label: '경기 침체', hint: '주식↓, 실직 위험 조심, 채권·금은 버팀목',    news: 'news_recession', idx: -0.008, idxVol: 0.06, re: -0.003, rate: 0.040, infl: 0.0010 },
  inflation: { label: '물가 급등', hint: '생활비↑, 금리도 오를 수 있음',    news: 'news_inflation', idx: 0.002, idxVol: 0.05, re: 0.004, rate: 0.058, infl: 0.0036 },
  rateCut:   { label: '금리 인하', hint: '대출 이자↓, 채권↑, 집값↑ 경향',    news: 'news_ratedown',  idx: 0.010, idxVol: 0.045, re: 0.007, rate: 0.035, infl: 0.0020 },
  rateHike:  { label: '금리 인상', hint: '대출 이자↑, 채권↓, 집값 주춤',    news: 'news_rateup',    idx: -0.002, idxVol: 0.05, re: -0.002, rate: 0.062, infl: 0.0024 },
  reBoom:    { label: '부동산 과열', hint: '집값↑ 빠르게, 대출 심사·이자 부담 주의',  news: 'news_reboom',    idx: 0.005, idxVol: 0.04, re: 0.011, rate: 0.050, infl: 0.0024 },
  reSlump:   { label: '부동산 침체', hint: '집값↓, 집을 싸게 살 기회일 수도',  news: 'news_reslump',   idx: 0.004, idxVol: 0.045, re: -0.008, rate: 0.050, infl: 0.0016 },
};
export const PHASE_NEXT = {
  normal: ['boom', 'recession', 'rateCut', 'rateHike', 'reBoom', 'inflation'],
  boom: ['normal', 'inflation', 'reBoom', 'rateHike'], recession: ['rateCut', 'normal', 'reSlump'],
  inflation: ['rateHike', 'normal'], rateCut: ['reBoom', 'boom', 'normal'], rateHike: ['recession', 'reSlump', 'normal'],
  reBoom: ['rateHike', 'reSlump', 'normal'], reSlump: ['rateCut', 'normal', 'recession'],
};

// 투자 상품: stocks 스위치가 꺼져 있으면 '개별'은 보이지 않는다
export const PRODUCTS = [
  { id: 'deposit', risk: '안정', name: '정기예금', icon: 'fin_deposit', model: 'fixed', rateAdd: -0.012, desc: '원금 보장, 금리에 따라 이자' },
  { id: 'index', risk: '중간', name: '가상 시장지수 펀드', icon: 'fin2_index', model: 'market', beta: 1.0, vol: 1.0, fee: 0.0003, desc: '시장 전체에 장기 적립' },
  { id: 'dividend', risk: '중간', name: '배당 펀드', icon: 'fin2_dividend', model: 'market', beta: 0.7, vol: 0.8, yield: 0.0028, fee: 0.0004, desc: '덜 흔들리고 매달 배당' },
  { id: 'bond', risk: '안정', name: '채권 펀드', icon: 'inv_bond', model: 'bond', vol: 0.012, desc: '금리가 내리면 오름' },
  { id: 'growth', risk: '높음', name: '성장주 펀드', icon: 'inv_fund', model: 'market', beta: 1.3, vol: 1.45, fee: 0.0005, desc: '크게 오르거나 크게 내림' },
];
export const TRADE_FEE = 0.003; // 사고팔 때 비용(가상)

// 개인연금(가상): 납입하면 일부 세금 환급, 60세에 20년 동안 나눠 받는 월 연금으로 환산
export const PENSION = { refundRate: 0.13, refundCapYear: 700, growth: 0.0035, annuityMonths: 240 };

// 집: 단계, 가격, 배경, 만족. pick: 이사 목록에 보이는지
export const HOMES = [
  { id: 'dorm', name: '회사 기숙사', bg: 'bg_home1', price: 0, deposit: 0, rent: 10, happy: -4, tier: 0, pick: false },
  { id: 'parents', name: '부모님 집', bg: 'bg_home2', price: 0, deposit: 0, rent: 0, happy: -3, tier: 0, pick: false },
  { id: 'oneroom', name: '월세 원룸', bg: 'bg_home1', price: 0, deposit: 500, rent: 45, happy: -5, tier: 1, pick: true },
  { id: 'officetel', name: '월세 오피스텔', bg: 'bg_home1', price: 0, deposit: 1000, rent: 90, happy: -2, tier: 1, pick: true },
  { id: 'jeonse', name: '전세 빌라', bg: 'bg_home2', price: 0, deposit: 15000, rent: 0, happy: 0, tier: 2, pick: true },
  { id: 'apt', name: '내 집 아파트', bg: 'bg_home3', price: 42000, deposit: 0, rent: 0, happy: 6, tier: 3, pick: true },
  { id: 'bigApt', name: '넓은 아파트', bg: 'bg_home4', price: 85000, deposit: 0, rent: 0, happy: 9, tier: 4, pick: true },
  { id: 'luxApt', name: '고급 아파트', bg: 'bg_home5', price: 180000, deposit: 0, rent: 0, happy: 11, tier: 5, pick: true },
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

// 창업 6종(가상). cost 창업비, mu 평소 월 순이익, sd 흔들림, crises 업종별 위기
// fullTime: 회사를 그만두고 해야 하는 가게, solo: 내 몸이 재산(직접 관리 안 하면 30%), light: 손이 덜 감(안 챙겨도 85%)
export const BUSINESSES = [
  { id: 'chicken', fullTime: true, name: '치킨집', ext: 'shop_chicken_ext', int: 'shop_chicken_int', cost: 6500, mu: 330, sd: 110, crises: ['birdflu', 'appFee'], desc: '배달 중심, 원가에 민감' },
  { id: 'cafe', fullTime: true, name: '카페', ext: 'shop_cafe_ext', int: 'shop_cafe_int', cost: 6500, mu: 260, sd: 100, crises: ['bigCafe', 'rentUp'], desc: '입지와 단골이 전부' },
  { id: 'conv', fullTime: true, name: '편의점', ext: 'shop_conv_ext', int: 'shop_conv_int', cost: 6000, mu: 270, sd: 55, crises: ['rival', 'wage'], penalty: 0.1, desc: '본사 계약, 마진 낮지만 안정' },
  { id: 'unmanned', name: '무인 매장', ext: 'shop_unmanned_ext', int: 'shop_unmanned_int', cost: 3500, mu: 140, sd: 45, crises: ['theft', 'fadeOut'], light: true, desc: '손이 덜 감, 부업으로 가능' },
  { id: 'online', name: '온라인 쇼핑몰', ext: 'biz_onlineshop', int: 'room_packing', cost: 1200, mu: 200, sd: 200, crises: ['adCost', 'returns'], desc: '재고·광고비 싸움, 변동 큼' },
  { id: 'service', fullTime: true, name: '1인 서비스(디자인·청소 외주)', ext: 'biz_workshop', int: 'room_office', cost: 800, mu: 270, sd: 80, crises: ['client', 'sick'], solo: true, desc: '내 몸과 실력이 재산' },
];
// 업종별 위기: months 지속, loss 평소 이익 대비 매달 손해, demand 수요 타격, fix 대응 비용(만원)과 이름
export const BIZ_CRISES = {
  birdflu: { title: '조류독감으로 닭값이 크게 올랐다', art: 'news_inflation', months: [4, 7], loss: 0.8, demand: -5, fix: [150, '공급처 바꾸기'] },
  appFee: { title: '배달앱 수수료가 올랐다', art: 'item_phone', months: [6, 10], loss: 0.45, demand: 0, fix: [120, '자체 주문·포장 할인'] },
  bigCafe: { title: '바로 옆에 대형 카페가 들어왔다', art: 'shop_cafe_ext', months: [6, 12], loss: 0.6, demand: -15, fix: [300, '메뉴·공간 새단장'] },
  rentUp: { title: '건물주가 임대료를 30% 올리겠다고 한다', art: 're_contract', months: [12, 24], loss: 0.35, demand: 0, fix: [200, '임대료 협상(변호사 상담)'] },
  rival: { title: '길 건너에 같은 편의점이 생겼다', art: 'crisis_deficit', months: [8, 14], loss: 0.5, demand: -12, fix: [150, '야간·배달 서비스 추가'] },
  wage: { title: '인건비가 크게 올라 남는 게 없다', art: 'crisis_overspend', months: [8, 12], loss: 0.45, demand: 0, fix: [100, '무인 결제기 도입'] },
  theft: { title: '매장에서 도난이 이어진다', art: 'crisis_closure', months: [3, 6], loss: 0.7, demand: -3, fix: [120, 'CCTV·보안 강화'] },
  fadeOut: { title: '유행이 식어 손님이 확 줄었다', art: 'bar_down', months: [8, 14], loss: 0.5, demand: -20, fix: [250, '품목 바꾸기'] },
  adCost: { title: '광고비가 급등해 팔수록 손해다', art: 'side_ad', months: [3, 6], loss: 0.9, demand: -5, fix: [80, '단골 관리로 돌리기'] },
  returns: { title: '반품이 한꺼번에 쏟아졌다', art: 'side_ship', months: [2, 4], loss: 1.0, demand: -5, fix: [60, '검수 과정 손보기'] },
  client: { title: '가장 큰 거래처가 계약을 끊었다', art: 'job_fired', months: [4, 8], loss: 0.7, demand: -15, fix: [50, '포트폴리오 새로 돌리기'] },
  sick: { title: '몸이 아파 한동안 일을 못 한다', art: 'hl_illness', months: [2, 4], loss: 0.9, demand: -5, fix: [80, '치료에 집중'] },
};
export const BIZ_RULES = { maxShops: 3, ownShare: 0.3, fundShare: 0.08, crisisChance: 0.02, deposit: 0.27, goodwill: 0.15, gear: 0.14, stock: 0.015, restore: 0.07, contract: 0.03 };

// 장사 미니게임 상품 12종(상표 없는 일반 물건). 값은 개당 만원, peak: 잘 팔리는 달, base: 성수기 한 시즌 수요(개)
export const TRADE_GOODS = [
  { id: 'fan', name: '휴대용 미니 선풍기', icon: 'fur_aircon', buy: 1.2, sell: 2.4, peak: [5, 6, 7, 8], base: 420 },
  { id: 'tumbler', name: '보온 텀블러', icon: 'item_wallet', buy: 0.8, sell: 1.8, peak: [], base: 260 },
  { id: 'chair', name: '캠핑 의자', icon: 'fur_chair', buy: 2.5, sell: 4.8, peak: [4, 5, 9, 10], base: 220 },
  { id: 'umbrella', name: '접이식 우산', icon: 'item_parcel', buy: 0.6, sell: 1.4, peak: [6, 7], base: 520 },
  { id: 'hotpack', name: '핫팩 묶음', icon: 'hl_stamina', buy: 0.6, sell: 1.5, peak: [11, 12, 1, 2], base: 480 },
  { id: 'stationery', name: '새 학기 문구 세트', icon: 'item_binder', buy: 0.5, sell: 1.2, peak: [2, 3], base: 500 },
  { id: 'backpack', name: '가벼운 백팩', icon: 'item_briefcase', buy: 1.8, sell: 3.6, peak: [2, 3, 8], base: 240 },
  { id: 'case', name: '휴대폰 케이스', icon: 'item_phone', buy: 0.3, sell: 1.0, peak: [], base: 600, crowded: 0.25 },
  { id: 'yoga', name: '요가 매트', icon: 'hl_exercise', buy: 1.0, sell: 2.3, peak: [1, 3, 4, 5], base: 260 },
  { id: 'pet', name: '반려동물 장난감', icon: 'fam_happy', buy: 0.4, sell: 1.1, peak: [], base: 380 },
  { id: 'lunch', name: '보온 도시락', icon: 'hh_grocery', buy: 0.9, sell: 2.0, peak: [3, 9], base: 260 },
  { id: 'lights', name: '트리 전구 장식', icon: 'fur_lamp', buy: 0.7, sell: 2.0, peak: [11, 12], base: 380 },
];
export const TRADE_RULES = { months: 3, fee: 0.14, clear: 0.3, qty: [50, 100, 200, 400], compUp: 0.22, compDecay: 0.08 };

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
    { id: 'friends', name: '친구·동료·동생 챙기기', card: 'hh_dineout', cost: 15, effect: { family: 3, stress: -5 }, special: 'meetPeople' },
    { id: 'parents', name: '부모님 찾아뵙기', card: 'ach_parents', cost: 10, effect: { family: 5, stress: -2 }, special: 'visitParents' },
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
  { id: 'illness', title: '건강에 이상 신호가 왔다', art: 'crisis_illness', weight: 3, cond: 'healthLow', money: [-450, -150], halfIf: 'insured', effect: { health: -8, stress: 6 } },
  { id: 'parentIll', title: '부모님이 편찮으시다', art: 'bad_parentill', weight: 3, money: [-350, -80], halfIf: 'insured', effect: { stress: 8, family: 2 } },
  { id: 'car', title: '차가 고장 나 수리비가 들었다', art: 'crisis_car', weight: 4, money: [-180, -60], effect: { stress: 3 } },
  { id: 'repair', title: '집에 누수가 생겼다', art: 'crisis_repair', weight: 3, money: [-150, -40], effect: { stress: 3 } },
  { id: 'overspend', title: '이번 달 카드값이 예상보다 많이 나왔다', art: 'crisis_overspend', weight: 4, money: [-220, -70], effect: { stress: 4 } },
  { id: 'lonely', title: '주말 내내 아무와도 말하지 않았다', art: 'm_sad', weight: 3, cond: 'singleLow', effect: { stress: 6, family: -3 } },
  { id: 'burnout', title: '번아웃이 왔다', art: 'bad_overwork', weight: 3, cond: 'stressHigh', effect: { health: -10, perf: -8, stress: 5 } },
  { id: 'conflict', title: '부부 사이에 냉기가 흐른다', art: 'bad_family', weight: 3, cond: 'marriedLow', effect: { family: -8, stress: 6 } },
  { id: 'proposal', title: '오래 만난 사람과 결혼 이야기가 나왔다', art: 'fam_love', weight: 8, cond: 'canMarry', choice: 'proposal' },
  { id: 'baby', title: '아이를 가질지 이야기를 나눴다', art: 'fam_kids', weight: 4, cond: 'canHaveBaby', choice: 'baby' },
  // ── v4 추가: 일상 사건 ──
  { id: 'refund', title: '연말정산 환급금이 들어왔다', art: 'fin_tax', weight: 3, cond: 'feb', money: [40, 160], effect: { stress: -2 } },
  { id: 'reunion', title: '동창 모임에서 다들 잘 사는 것 같았다', art: 'npc_03', weight: 3, effect: { stress: 5 } },
  { id: 'prize', title: '회사 행사에서 경품에 당첨됐다', art: 'ach_gift', weight: 2, cond: 'employed', money: [20, 80], effect: { stress: -3 } },
  { id: 'kidSick', title: '아이가 독감에 걸렸다', art: 'hh_hospital', weight: 3, cond: 'hasKids', money: [-60, -20], effect: { stress: 4, family: 2 } },
  { id: 'momFood', title: '어머니가 반찬을 한가득 보내셨다', art: 'mother_everyday', weight: 3, effect: { family: 3, stress: -3 } },
  { id: 'phone', title: '휴대폰 액정이 깨졌다', art: 'item_phone', weight: 3, money: [-45, -15], effect: { stress: 2 } },
  { id: 'checkupOk', title: '건강검진 결과가 좋게 나왔다', art: 'hl_checkup', weight: 3, cond: 'healthHigh', effect: { stress: -5 } },
  { id: 'teamDinner', title: '이번 달 회식이 유난히 잦았다', art: 'job_boss', weight: 3, cond: 'employed', effect: { health: -3, stress: 2, perf: 2 } },
  { id: 'moveOut', title: '집주인이 집을 판다며 이사를 부탁했다', art: 're_contract', weight: 2, cond: 'renting', money: [-180, -90], effect: { stress: 5 } },
  // ── v4 추가: 선택 사건(선택은 기억되고 몇 달·몇 년 뒤 결과가 돌아온다) ──
  { id: 'friendBiz', title: '대학 친구가 같이 가게를 차리자고 한다(2,000만원)', art: 'start_franchise', weight: 2, cond: 'employedYoung', once: true, opts: [
    { k: 'yes', label: '2,000만원 투자', note: '몇 년 뒤 결과', cash: -2000, minCash: 2000, msg: '계약서에 도장을 찍었다. 잘 되겠지?', next: { ids: [['friendBizWin', 0.45], ['friendBizFail', 0.55]], after: [24, 42] } },
    { k: 'no', label: '내 일에 집중한다', msg: '고민 끝에 거절했다.', next: { ids: [['friendBizLater', 1]], after: [30, 54] } }] },
  { id: 'friendBizWin', chain: true, title: '친구와 차린 가게가 대박이 났다! 지분을 정리했다', art: 'ach_profit', money: [4500, 6000], effect: { stress: -6 } },
  { id: 'friendBizFail', chain: true, title: '친구와 차린 가게가 문을 닫았다', art: 'bad_bizfail', money: [200, 400], effect: { stress: 8 }, flag: 'setback' },
  { id: 'friendBizLater', chain: true, title: '그때 그 친구 가게가 체인점이 됐다는 소식을 들었다', art: 'start_franchise', effect: { stress: 3 } },
  { id: 'headhunt', title: '헤드헌터에게 연봉 12% 높은 이직 제안이 왔다', art: 'job_interview', weight: 3, cond: 'skilled', once: true, opts: [
    { k: 'move', label: '옮긴다', note: '연봉 +12%', salary: 1.12, effect: { perf: -15, stress: 6 }, msg: '새 회사에서 다시 시작한다.' },
    { k: 'stay', label: '남는다', note: '회사가 기억할지도', effect: { perf: 5 }, msg: '팀장님이 남아 줘서 고맙다고 했다.', next: { ids: [['loyalty', 0.7], ['loyaltyNo', 0.3]], after: [8, 16] } }] },
  { id: 'loyalty', chain: true, title: '회사가 남아 준 걸 기억하고 특별 보너스를 줬다', art: 'ev_bonus', money: [300, 500], effect: { stress: -4 } },
  { id: 'loyaltyNo', chain: true, title: '그때 이직한 동료가 훨씬 잘 나간다는 소식이 들렸다', art: 'npc_07', effect: { stress: 5 } },
  { id: 'insurance', title: '보험 설계사가 실손보험을 권한다(120만원)', art: 'fin_insurance', weight: 3, once: true, opts: [
    { k: 'yes', label: '가입한다', note: '−120만원', cash: -120, minCash: 120, flag: 'insured', msg: '앞으로 병원비 걱정이 줄었다(병원비 사건 절반).' },
    { k: 'no', label: '괜찮다', msg: '건강에 자신 있다…아마도.' }] },
  { id: 'carChange', title: '차가 낡아 바꿀지 고민이다', art: 'car_midsize', weight: 2, once: true, opts: [
    { k: 'new', label: '새 차', note: '−3,000만원', cash: -3000, minCash: 3000, effect: { stress: -8, family: 4 }, msg: '새 차 냄새가 좋다. 통장은 가벼워졌다.' },
    { k: 'used', label: '중고차', note: '−900만원', cash: -900, minCash: 900, effect: { stress: -3 }, msg: '알뜰하게 바꿨다.' },
    { k: 'keep', label: '그냥 탄다', effect: { stress: 2 }, msg: '아직 굴러간다.' }] },
  { id: 'parentsNear', title: '부모님이 가까이 이사 오고 싶어 하신다(1,000만원 보탬)', art: 'fam_parents', weight: 2, cond: 'age44', once: true, opts: [
    { k: 'yes', label: '돕는다', note: '−1,000만원', cash: -1000, minCash: 1000, effect: { family: 10 }, msg: '부모님이 가까이 오셨다.', next: { ids: [['parentsHelp', 1]], after: [6, 14] } },
    { k: 'no', label: '지금은 어렵다', effect: { family: -5, stress: 3 }, msg: '죄송한 마음이 남았다.' }] },
  { id: 'parentsHelp', chain: true, title: '가까이 사시는 부모님이 큰 힘이 되어 주신다', art: 'mother_healthy', money: [250, 400], effect: { stress: -6, family: 5 } },
  { id: 'sabbatical', title: '회사가 한 달 무급 휴직을 허락해 줬다', art: 'job_vacation', weight: 3, cond: 'tiredWorker', once: true, opts: [
    { k: 'rest', label: '한 달 쉰다', note: '월급 1달 없음', salaryMonth: -1, effect: { stress: -25, health: 8, family: 5 }, msg: '오랜만에 제대로 쉬었다.' },
    { k: 'work', label: '계속 일한다', effect: { perf: 4, stress: 5 }, msg: '조금만 더 버티자.' }] },
  { id: 'stockTip', title: '지인이 ‘확실히 오를’ 종목을 귀띔해 줬다', art: 'inv_stock', weight: 3, safe: 'no', opts: [
    { k: 'yes', label: '1,000만원 넣는다', note: '모 아니면 도', minCash: 1000, odds: { p: 0.3, win: { cash: 800, msg: '운 좋게 올랐다! +800만원. 다음에도 그럴까?' }, lose: { cash: -1000, effect: { stress: 10 }, msg: '폭락했다. 1,000만원이 사라졌다.' } } },
    { k: 'no', label: '흘려듣는다', msg: '내 원칙대로 간다.' }] },
  { id: 'kidAcademy', title: '아이가 비싼 학원에 다니고 싶다고 한다', art: 'fam_academy', weight: 3, cond: 'kidSchool', once: true, opts: [
    { k: 'yes', label: '보내 준다', note: '−300만원', cash: -300, minCash: 300, effect: { family: 5 }, msg: '아이 눈이 반짝였다.', next: { ids: [['kidGrade', 0.75], ['kidQuit', 0.25]], after: [8, 16] } },
    { k: 'no', label: '대화로 설득한다', effect: { family: -2 }, msg: '아이가 시무룩했다.' }] },
  { id: 'kidGrade', chain: true, title: '아이 성적이 쑥 올랐다!', art: 'ev_admission', effect: { family: 8, stress: -5 } },
  { id: 'kidQuit', chain: true, title: '아이가 학원이 맞지 않는다며 그만뒀다', art: 'fam_conflict', effect: { stress: 3 } },
  { id: 'hobby', title: '사진 동호회에서 같이하자고 한다', art: 'hl_leisure', weight: 3, once: true, opts: [
    { k: 'yes', label: '시작한다', note: '−150만원', cash: -150, minCash: 150, effect: { stress: -10, health: 3 }, msg: '주말이 기다려진다.', next: { ids: [['hobbyPay', 0.5], ['hobbyFriends', 0.5]], after: [14, 30] } },
    { k: 'no', label: '다음에', msg: '요즘은 여유가 없다.' }] },
  { id: 'hobbyPay', chain: true, title: '취미로 찍은 사진이 팔렸다', art: 'side_income', money: [150, 300], effect: { stress: -5 } },
  { id: 'hobbyFriends', chain: true, title: '동호회 사람들과 둘도 없는 친구가 됐다', art: 'fam_happy', effect: { family: 8, stress: -6 } },
  { id: 'course', title: '회사가 전문 자격증 과정을 지원해 준다고 한다', art: 'job_cert', weight: 3, cond: 'employed', once: true, opts: [
    { k: 'yes', label: '도전한다', note: '−100만원·힘듦', cash: -100, minCash: 100, effect: { skill: 12, stress: 8, health: -2 }, msg: '퇴근 후 공부가 시작됐다.' },
    { k: 'no', label: '이번엔 패스', msg: '지금은 체력이 먼저다.' }] },
  { id: 'firstLove', title: '예전에 좋아했던 사람에게 연락이 왔다', art: 'fam_love', weight: 3, cond: 'singleOk', once: true, opts: [
    { k: 'yes', label: '만나 본다', date: true, effect: { family: 6, stress: -4 }, msg: '이야기가 끝없이 이어졌다.' },
    { k: 'no', label: '추억으로 둔다', msg: '좋은 기억으로 남기기로 했다.' }] },
  { id: 'donate', title: '고향 후배들 장학금 모금 연락이 왔다', art: 'ach_gift', weight: 2, once: true, opts: [
    { k: 'yes', label: '100만원 보탠다', note: '−100만원', cash: -100, minCash: 100, effect: { stress: -5, family: 3 }, msg: '마음이 따뜻해졌다.' },
    { k: 'no', label: '마음만 전한다', msg: '다음엔 꼭 돕고 싶다.' }] },
  // ── v6: 생애 사건(나이·출발선에 따라) ──
  { id: 'firstPay', title: '첫 월급날. 통장에 이름이 찍힌 돈이 들어왔다', art: 'job_salary', weight: 40, cond: 'firstYear', once: true, opts: [
    { k: 'save', label: '절반은 적금', note: '습관 만들기', effect: { stress: -2 }, flag: 'saverHabit', msg: '작지만 단단한 시작이다.' },
    { k: 'treat', label: '부모님 선물', note: '−50만원', cash: -50, minCash: 50, effect: { family: 8 }, msg: '부모님이 한참 웃으셨다.' },
    { k: 'fun', label: '나를 위한 선물', note: '−80만원', cash: -80, minCash: 80, effect: { stress: -8 }, msg: '수고한 나에게 주는 상.' }] },
  { id: 'loanDone', title: '마지막 빚을 다 갚았다!', art: 'ach_loanpaid', weight: 0, chain: true, effect: { stress: -10 } },
  { id: 'parentHospital', title: '부모님이 입원하셨다', art: 'bad_parentill', weight: 4, cond: 'parentsWeak', money: [-500, -150], halfIf: 'insured', effect: { stress: 8, family: 3 } },
  { id: 'parentCare', title: '부모님께 간병이 필요해졌다', art: 'father_ill', weight: 5, cond: 'parentsCare', once: true, opts: [
    { k: 'home', label: '내가 모신다', note: '시간·건강↓', effect: { family: 10, stress: 12, health: -4 }, flag: 'careHome', msg: '주말마다 부모님 곁을 지킨다.' },
    { k: 'pay', label: '요양 서비스', note: '매달 비용', flag: 'carePaid', effect: { family: 3, stress: 3 }, msg: '전문 요양 서비스를 쓰기로 했다. 매달 비용이 나간다.' }] },
  { id: 'inherit', title: '부모님이 남겨 주신 것을 정리했다', art: 'fam_parents', weight: 6, cond: 'canInherit', once: true, special: 'inherit', effect: { family: 4, stress: 6 } },
  { id: 'parentDebtAsk', title: '부모님이 빚 이자가 밀렸다며 도움을 청하신다', art: 'fin_debt', weight: 3, cond: 'parentsDebt', opts: [
    { k: 'help', label: '300만원 보낸다', note: '−300만원', cash: -300, minCash: 300, effect: { family: 6, stress: 4 }, msg: '급한 불은 껐다.' },
    { k: 'part', label: '100만원만', note: '−100만원', cash: -100, minCash: 100, effect: { family: 2 }, msg: '형편껏 보냈다.' },
    { k: 'no', label: '지금은 어렵다', effect: { family: -6, stress: 4 }, msg: '마음이 무거웠다.' }] },
  { id: 'restructure', title: '회사가 대규모 구조조정을 발표했다', art: 'job_restructure', weight: 5, cond: 'devRestructure', opts: [
    { k: 'stay', label: '버텨 본다', note: '실직 위험', odds: { p: 0.55, win: { effect: { stress: 10 }, msg: '살아남았다. 하지만 동료 절반이 떠났다.' }, lose: { special: 'jobloss', msg: '결국 명단에 이름이 있었다.' } } },
    { k: 'leave', label: '위로금 받고 나간다', note: '월급 10달치', salaryMonth: 10, special: 'jobloss', msg: '위로금을 받고 새 길을 찾기로 했다.' }] },
  { id: 'companyClose', title: '다니던 작은 회사가 문을 닫았다', art: 'crisis_closure', weight: 0, cond: 'never', special: 'jobloss', effect: { stress: 12 } },
  { id: 'fieldAccident', title: '현장에서 허리를 다쳤다', art: 'hl_illness', weight: 0, cond: 'never', money: [-200, -60], halfIf: 'insured', effect: { health: -12, stress: 6 } },
  { id: 'earlyRetire', title: '회사에서 희망퇴직 신청을 받는다', art: 'job_severance', weight: 6, cond: 'earlyRetireAge', once: true, opts: [
    { k: 'take', label: '신청한다', note: '월급 18달치', salaryMonth: 18, special: 'jobloss', msg: '30년 가까운 회사 생활을 정리했다. 이제 두 번째 일을 찾자.' },
    { k: 'stay', label: '정년까지 다닌다', effect: { stress: 6 }, msg: '조금 눈치가 보여도 끝까지 다니기로 했다.' }] },
  { id: 'kidLeave', title: '다 큰 아이가 독립하겠다며 도움을 청한다', art: 'fam_support', weight: 6, cond: 'kidGrown', opts: [
    { k: 'full', label: '전세 보증금 보탬', note: '−3,000만원', cash: -3000, minCash: 3000, effect: { family: 10 }, special: 'kidOut', msg: '든든하게 첫 집을 마련해 줬다.' },
    { k: 'some', label: '조금만 보탠다', note: '−800만원', cash: -800, minCash: 800, effect: { family: 5 }, special: 'kidOut', msg: '나머지는 스스로 해 보라고 했다.' },
    { k: 'self', label: '스스로 해 보렴', special: 'kidOut', effect: { family: -3 }, msg: '서운해했지만, 해낼 것이다.' }] },
  { id: 'afterSixty', title: '곧 60세. 그다음은 어떻게 살까?', art: 'hh_retire', weight: 50, cond: 'lastYear', once: true, opts: [
    { k: 'rest', label: '은퇴하고 쉰다', effect: { stress: -10 }, msg: '이제는 나를 위해 시간을 쓰고 싶다.' },
    { k: 'new', label: '새 일을 시작한다', flag: 'newChallenge', effect: { stress: 4 }, msg: '60세는 끝이 아니라 새 출발이다.' }] },
];

// 엔딩: 60세 결산(노후 준비)으로 정해진다. 판정 순서는 world.js EndingJudge
export const ENDINGS = [
  { id: 'bankrupt', art: 'end_bankrupt', grade: 'F', early: true, title: '빚에 무너진 인생', text: '빚이 자산을 크게 넘어 더는 버틸 수 없었다. 하지만 인생은 다시 시작할 수 있다.' },
  { id: 'health', art: 'end_health', grade: 'F', early: true, title: '멈춰 버린 몸', text: '돈을 좇는 사이 몸이 먼저 무너졌다.' },
  { id: 'boss', art: 'end_franchise', grade: 'S', title: '성공한 사장님', text: '작은 가게가 노후를 받쳐 주는 든든한 사업이 되었다.' },
  { id: 'ready', art: 'end_retire', grade: 'S', title: '준비된 은퇴', text: '연금과 모아 둔 돈으로 60세 이후가 걱정 없다.' },
  { id: 'expert', art: 'end_worker', grade: 'A', title: '평생의 전문가', text: '쌓아 온 기술 덕분에 60세 이후에도 찾는 곳이 있다.' },
  { id: 'comeback', art: 'end_reemploy', grade: 'A', title: '다시 일어선 인생', text: '실직·폐업·빚을 겪고도 끝내 다시 일어섰다.' },
  { id: 'happy', art: 'end_family', grade: 'B', title: '소박하지만 행복한 삶', text: '부자는 아니어도 건강하고, 곁에 좋은 사람들이 있다.' },
  { id: 'challenge', art: 'end_restart', grade: 'B', title: '아직 끝나지 않은 도전', text: '은퇴 대신 새 일을 시작했다. 60세는 끝이 아니다.' },
  { id: 'short', art: 'end_debt', grade: 'C', title: '준비가 부족한 은퇴', text: '60세 이후가 빠듯하다. 다음 인생에서는 무엇을 바꿔 볼까?' },
];
