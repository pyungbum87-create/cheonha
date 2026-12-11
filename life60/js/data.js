// 60세의 나 — 밸런스 데이터 (코드와 분리: 숫자는 여기만 고친다)
// 단위: 만원. 모든 금융 수치·제도는 "가상"이며 실제 투자 조언이 아니다.

export const START = {
  age: 25, endAge: 60, timePerMonth: 3, // age: 예전 저장 파일용 기본 시작 나이. 실제 시작 나이는 ORIGINS[].age
  stats: { health: 80, stress: 30, family: 55, skill: 20, perf: 35 },
  spouseSalary: 250,
};
// 기능 스위치: 토스 답변에 따라 켜고 끈다
export const FEATURES = { stocks: false, rentals: false };

// 생활비(가족 수·물가 반영), 교육비(자녀 나이별)
// creep: 고정비를 내고 남는 돈이 기준(물가 반영 120)을 넘으면 넘는 돈의 60%만큼 생활 수준도 오른다
export const LIVING = { single: 115, married: 180, perKid: 40, creep: 0.7, creepBase: 20, car: 35 };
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
  // age: 시작 나이(60세까지), level: 시작 직급(0 사원·1 대리·2 과장), workFrom: 일을 시작한 나이(그동안 쌓인 가상 공적연금)
  // family: 시작 때 가족(결혼·아이). salary는 직급 배수를 곱하기 전 기본급
  n2: { age: 26, title: '꿈꾸는 디자이너', home: 'parents', bgName: '부모님과 동거', job: 'designer', level: 0, workFrom: 25, salary: 220, cash: 500,
    debts: [], burden: { name: '집에 생활비', amt: 30 }, parents: 'normal', diff: 1.2, diffName: '보통',
    story: '스물여섯, 부모님 집에서 지내며 에이전시에 다닌다. 시간은 가장 많다. 언젠가 내 작업실을 갖는 게 꿈이다.' },
  m: { age: 29, title: '꾸준한 직장인', home: 'oneroom', bgName: '평범한 가정', job: 'office', level: 1, workFrom: 26, salary: 255, cash: 2500,
    debts: [{ id: 'student', name: '학자금', bal: 500, pay: 20, rate: 0.017 }], burden: null, parents: 'normal', diff: 1.2, diffName: '보통',
    story: '스물아홉, 중견기업 4년 차 대리. 학자금이 조금 남았고 슬슬 결혼과 집 이야기가 나온다.' },
  n3: { age: 31, title: '잘나가는 개발자', home: 'officetel', bgName: '경제적 지원 가정', job: 'dev', level: 1, workFrom: 27, salary: 350, cash: 4000,
    debts: [], burden: null, parents: 'rich', diff: 1.0, diffName: '쉬움',
    story: '서른하나, IT 대기업 5년 차. 넉넉한 집에서 자랐고 월급도 많지만 일이 끝이 없다.' },
  f: { age: 33, title: '집안의 기둥', home: 'oneroom', bgName: '가족 부양형', job: 'accounting', level: 1, workFrom: 25, salary: 235, cash: 1500,
    debts: [], burden: { name: '부모님 생활비', amt: 40 }, parents: 'poor', diff: 1.5, diffName: '어려움',
    story: '서른셋, 작은 회사 경리 8년 차. 매달 부모님께 생활비를 보내느라 모은 돈이 적다. 지출 관리만큼은 자신 있다.' },
  n1: { age: 37, title: '현장의 에이스', home: 'jeonse', bgName: '외벌이 가장', job: 'field', level: 2, workFrom: 20, salary: 300, cash: 1200,
    family: { married: true, dual: false, kids: [{ id: 'son', age: 7 }] },
    debts: [{ id: 'jeonseLoan', name: '전세대출', bal: 7000, pay: 45, rate: 0.04 }], burden: null, parents: 'normal', diff: 1.5, diffName: '어려움',
    story: '서른일곱, 고등학교를 마치고 바로 일을 시작해 물류 현장 과장이 됐다. 아내와 일곱 살 아들이 있고, 교대 근무라 몸이 고되다.' },
  n4: { age: 40, title: '승부사 영업왕', home: 'jeonse', bgName: '빚 있는 맞벌이', job: 'sales', level: 2, workFrom: 26, salary: 250, cash: 2500,
    family: { married: true, dual: true, kids: [{ id: 'daughter', age: 12 }, { id: 'son', age: 8 }] },
    debts: [{ id: 'family', name: '가족 빚', bal: 1500, pay: 40, rate: 0.03 }, { id: 'jeonseLoan', name: '전세대출', bal: 8000, pay: 50, rate: 0.04 }], burden: null, parents: 'debt', diff: 1.2, diffName: '보통',
    story: '마흔, 맞벌이에 아이 둘. 집안 빚과 전세대출을 함께 갚고 있다. 기본급은 적지만 실적만 내면 크게 번다. 노후까지 20년이 남았다.' },
};

// 직업: 장점과 붙어 있는 위험(고소득 = 고위험)
// raise: 해마다 기본 인상, maxLevel: 오를 수 있는 마지막 직급 번호
export const JOBS = {
  office: { gigBonus: { paper: 1.1, ebook: 1.1 }, capMult: 1.35, name: '중견기업 사무직', raise: 0.03, maxLevel: 5, plus: '안정적인 승진', minus: '승진 정체, 월급 상승이 느림' },
  accounting: { gigBonus: { paper: 1.15, store: 1.15 }, capMult: 1.17, name: '중소기업 경리', raise: 0.025, maxLevel: 3, livingMult: 0.9, closeRisk: 0.0015, plus: '지출 관리에 강함(생활비 −10%)', minus: '작은 회사라 승진·월급 한계, 회사 폐업 위험' },
  field: { gigBonus: { delivery: 1.15, logistics: 1.2, cargo: 1.15, consign: 1.15, fixit: 1.2 }, capMult: 1.22, name: '물류 현장 관리', raise: 0.03, maxLevel: 4, healthDrain: 0.25, accident: 0.004, plus: '야근·교대 수당이 큼', minus: '건강이 빨리 줄고 사고 위험' },
  designer: { capMult: 1.35, name: '디자인 에이전시', raise: 0.03, maxLevel: 4, perfMult: 0.85, sideMult: 1.1, gigBonus: { design: 1.2, photo: 1.2, video: 1.2 }, swing: 0.15, plus: '디자인·촬영·영상 부업 +20%, 창업 효율 +10%', minus: '회사 성과 −15%, 수입이 들쭉날쭉' },
  dev: { gigBonus: { devout: 1.2, store: 1.15, blog: 1.1 }, capMult: 1.2, name: 'IT 대기업 개발자', raise: 0.03, maxLevel: 4, stressAdd: 0.6, restructureAge: 40, jobBonus: 0.08, plus: '기술 성장·이직으로 월급이 크게 오름', minus: '스트레스↑, 40대 구조조정' },
  sales: { gigBonus: { resell: 1.15, flea: 1.2, store: 1.15 }, capMult: 1.3, name: '영업직', raise: 0.025, maxLevel: 5, stressAdd: 0.6, bonus: 600, plus: '성과가 좋으면 억대 연봉', minus: '실적이 나쁜 달은 기본급만' },
};
// 직급: 이름, 월급 배율, 그 직급에서 최소 몇 년
export const CAREER = [
  { name: '사원', mult: 1.0, years: 3, odds: 1 }, { name: '대리', mult: 1.14, years: 4, odds: 0.8 }, { name: '과장', mult: 1.3, years: 5, odds: 0.6 },
  { name: '차장', mult: 1.42, years: 5, odds: 0.4 }, { name: '부장', mult: 1.56, years: 6, odds: 0.12 }, { name: '임원', mult: 1.9, years: 99, odds: 0 },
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
  friend: { name: '오태준', title: '오랜 친구', art: 'npc_10' },
  coworker: { name: '한별', title: '직장 동료', art: 'npc_07' },
  sibling: { name: '정우', title: '동생', art: 'npc_03' },
};
// 가족·친구가 보내는 한 줄 메시지(js/model/messages.js). from: 보내는 사람, cond: 조건(없으면 언제나)
export const MESSAGES = [
  { from: 'spouse', text: '오늘 저녁은 내가 할게. 일찍 와.' },
  { from: 'spouse', cond: 'overtime', text: '요즘 매일 늦네… 이번 주말엔 같이 있자.' },
  { from: 'spouse', cond: 'stressHigh', text: '얼굴이 많이 안 좋아. 하루쯤 쉬어도 돼.' },
  { from: 'spouse', cond: 'familyHigh', text: '요즘 우리 참 좋다. 고마워.' },
  { from: 'spouse', cond: 'poor', text: '이번 달 카드값이 많이 나왔어. 같이 가계부 보자.' },
  { from: 'spouse', cond: 'noHome', text: '우리도 언젠가 우리 집에서 살 수 있겠지?' },
  { from: 'spouse', cond: 'ownHome', text: '베란다에 화분 하나 더 놓을까?' },
  { from: 'spouse', cond: 'fifties', text: '우리 은퇴하면 어디서 살고 싶어?' },
  { from: 'kid', text: '이번 주말에 놀이공원 가면 안 돼요?' },
  { from: 'kid', cond: 'overtime', text: '오늘도 늦게 와요? 그림 그려 놨는데…' },
  { from: 'kid', cond: 'familyHigh', text: '우리 가족 그림 그렸어요! 보여 줄게요.' },
  { from: 'kid', cond: 'summer', text: '방학인데 바다 가요, 바다!' },
  { from: 'teen', text: '용돈 조금만 올려 주시면 안 돼요?' },
  { from: 'teen', cond: 'familyLow', text: '…아무것도 아니에요. 그냥 피곤해요.' },
  { from: 'teen', text: '학원 하나 더 다니고 싶어요. 친구들 다 다녀요.' },
  { from: 'adultKid', text: '첫 월급 받았어요! 이번 저녁은 제가 살게요.' },
  { from: 'adultKid', cond: 'fifties', text: '요즘 무릎은 괜찮으세요? 운동 꼭 하세요.' },
  { from: 'parent', text: '밥은 잘 챙겨 먹니? 김치 보냈다.' },
  { from: 'parent', cond: 'singleOld', text: '좋은 사람은 아직이니? 엄마는 그냥 궁금해서.' },
  { from: 'parent', cond: 'newYear', text: '새해 복 많이 받아라. 올해도 건강이 최고다.' },
  { from: 'parent', cond: 'chuseok', text: '추석에 올 수 있니? 송편 잔뜩 빚어 놨다.' },
  { from: 'parent', cond: 'healthLow', text: '목소리가 안 좋다. 병원 꼭 가 봐라.' },
  { from: 'parent', cond: 'winter', text: '날 추운데 보일러 아끼지 말고 틀어라.' },
  { from: 'friend', text: '야, 이번 주 한잔 어때? 얼굴 본 지 오래됐다.' },
  { from: 'friend', cond: 'stressHigh', text: '요즘 힘들지? 언제든 연락해. 내가 들어 줄게.' },
  { from: 'friend', cond: 'single', text: '소개팅 한번 해 볼래? 괜찮은 사람 있어.' },
  { from: 'friend', cond: 'boom', text: '요즘 다들 투자 얘기뿐이더라. 너도 하냐?' },
  { from: 'friend', cond: 'slump', text: '경기 진짜 안 좋다… 우리 회사도 분위기 별로야.' },
  { from: 'friend', cond: 'fifties', text: '벌써 우리가 오십이라니. 20대 때 생각난다.' },
  { from: 'friend', cond: 'hasBiz', text: '가게는 잘돼? 다음 주에 한번 들를게.' },
  { from: 'coworker', text: '내일 회의 자료 같이 볼래요? 커피는 제가 살게요.' },
  { from: 'coworker', cond: 'overtime', text: '오늘도 야근이에요? 저도요… 힘내요.' },
  { from: 'coworker', cond: 'stressHigh', text: '팀장님 오늘 기분 별로래요. 조심해요.' },
  { from: 'coworker', text: '점심 새로 생긴 국밥집 가 볼래요?' },
  { from: 'sibling', text: '형편 괜찮아? 나 요즘 자격증 공부 시작했어.' },
  { from: 'sibling', cond: 'chuseok', text: '이번 명절엔 내가 장 볼게. 너는 몸만 와.' },
  { from: 'news', cond: 'winter', text: '올겨울 난방비 부담이 커졌다는 소식이에요.' },
  { from: 'news', cond: 'summer', text: '폭염 특보. 에어컨 전기요금 걱정이 커졌어요.' },
  { from: 'news', cond: 'boom', text: '경기가 살아난다는 뉴스가 연일 나와요.' },
  { from: 'news', cond: 'slump', text: '경기 침체 우려. 지갑을 닫는 사람이 늘었대요.' },
  { from: 'news', cond: 'hasCar', text: '기름값이 또 올랐다는 소식이에요.' },
  { from: 'news', text: '평균 수명이 또 늘었대요. 노후는 생각보다 길어요.' },
];
// 그림 속 주인공 성별(성별이 다르면 사건 카드에 내 얼굴 표정을 대신 쓴다) — m 남자, f 여자, 값 뒤는 대신 쓸 표정
export const ART_SEX = {
  ev_promotion: ['m', 'joy'], crisis_jobloss: ['m', 'worried'], crisis_scam: ['f', 'worried'], crisis_jeonse: ['m', 'worried'], crisis_illness: ['m', 'tired'],
  crisis_car: ['m', 'worried'], crisis_repair: ['m', 'worried'], crisis_overspend: ['f', 'worried'], bad_overwork: ['m', 'tired'], ach_profit: ['m', 'joy'],
  ach_loanpaid: ['f', 'joy'], crisis_closure: ['m', 'worried'], job_leave: ['m', 'neutral'], job_commute: ['m', 'neutral'], hl_burnout: ['f', 'tired'],
  hl_stress: ['m', 'tired'], hh_budget: ['m', 'neutral'], hh_emergency: ['f', 'smile'], bad_jobloss: ['m', 'worried'], end_freedom: ['f', 'smile'],
  crisis_debt: ['m', 'worried'], crisis_rateup: ['f', 'worried'], crisis_stockdrop: ['m', 'worried'], crisis_deficit: ['m', 'worried'], ev_sidejob: ['f', 'smile'], biz_hiring: ['f', 'neutral'],
  end_bankrupt: ['m', 'worried'], end_health: ['m', 'tired'], end_franchise: ['f', 'joy'], end_worker: ['m', 'smile'], end_reemploy: ['m', 'smile'], end_restart: ['m', 'smile'], end_debt: ['m', 'worried'],
};

// 기회 사건: 속사정 확률(좋음·보통·위험·사기, 게임용 추정값), 단서, 결과
export const OPP_KINDS = {
  partner: { friend: true, lookLabel: '꼼꼼히 조사', age: [28, 52], cool: 60, odds: [0.3, 0.35, 0.25, 0.1], smallShare: 0.15, look: 20, after: [18, 36], art: 'start_franchise',
    items: [{ name: '카페 동업', amt: 2000, art: 'start_cafe' }, { name: '온라인 쇼핑몰 동업', amt: 1500, art: 'biz_onlineshop' }, { name: '보습 학원 동업', amt: 2500, art: 'place_academy' }],
    clues: {
      good: { free: ['친구가 사업계획서와 그동안 모은 돈을 먼저 보여 줬다.', '친구가 열정적으로 설명한다.'], deep: ['같은 업종에서 5년 넘게 일한 경험이 있다.', '상권 유동인구가 꾸준히 늘고 있다.', '계약서에 지분과 손실 분담이 분명하다.'] },
      normal: { free: ['친구가 열정적으로 설명한다.', '계획은 평범해 보인다.'], deep: ['근처에 비슷한 가게가 두세 곳 있다.', '예상 매출이 업계 평균 수준이다.', '경험은 있지만 길지 않다.'] },
      risky: { free: ['“이번엔 진짜 된다”며 서두르는 눈치다.', '친구가 열정적으로 설명한다.'], deep: ['매출에 비해 임대료가 높다.', '친구에게 다른 빚이 조금 있다.', '계약서에 손실 분담 내용이 없다.'] },
      scam: { free: ['자세한 건 돈을 보내면 알려 준다고 한다.', '“이번엔 진짜 된다”며 서두르는 눈치다.'], deep: ['사업자 등록 주소에 가게가 없다.', '여러 사람에게 같은 돈을 받았다는 말이 돈다.', '계약서를 끝내 보여 주지 않는다.'] } },
    result: { good: { mult: [1.6, 3.0], text: '함께 차린 가게가 자리를 잡았다! 지분을 좋은 값에 정리했다.' }, normal: { mult: [0.8, 1.3], text: '가게는 그럭저럭 굴러갔다. 지분을 정리했다.' },
      risky: { mult: [0.1, 1.8], text: '경쟁이 심해 고전한 끝에 정리했다.' }, scam: { mult: [0, 0.08], text: '친구가 연락을 끊었다. 돈은 거의 돌아오지 않았다.' } } },
  invest: { lookLabel: '꼼꼼히 조사', age: [27, 58], cool: 40, odds: [0.25, 0.3, 0.25, 0.2], smallShare: 0.2, look: 30, after: [12, 36], art: 'ev_invest',
    items: [{ name: '지인 회사 초기 투자', amt: 1000 }, { name: '소형 상가 공동 투자', amt: 3000 }, { name: '비상장 기술 기업 지분', amt: 1500 }],
    clues: {
      good: { free: ['권한 사람이 회사 자료를 먼저 보내 줬다.', '“천천히 생각해 보라”고 한다.'], deep: ['실제 매출과 회계 감사를 받은 재무제표가 있다.', '투자 계약서에 손실 위험이 분명히 적혀 있다.', '다른 투자자 명단이 공개돼 있다.'] },
      normal: { free: ['수익은 몇 년 뒤라고 한다.', '“천천히 생각해 보라”고 한다.'], deep: ['사업은 진짜지만 아직 적자다.', '기대 수익률이 현실적이다.', '중간에 돈을 빼기 어렵다는 조건이 있다.'] },
      risky: { free: ['곧 크게 오른다며 빨리 정하라고 한다.', '수익은 몇 년 뒤라고 한다.'], deep: ['매출이 거래처 한 곳에 몰려 있다.', '빚이 많다.', '경쟁이 아주 치열한 분야다.'] },
      scam: { free: ['이번 주 안에 넣어야 한다고 재촉한다.', '곧 크게 오른다며 빨리 정하라고 한다.'], deep: ['“원금은 걱정 말라”는 말을 거듭한다.', '투자금을 개인 계좌로 보내라고 한다.', '회사 등기와 사무실을 확인할 수 없다.'] } },
    result: { good: { mult: [1.5, 3.5], text: '투자한 곳이 크게 성장했다! 지분을 팔았다.' }, normal: { mult: [0.9, 1.4], text: '무난한 수익을 내고 정리했다.' },
      risky: { mult: [0, 2.2], text: '롤러코스터 같았다. 결국 정리했다.' }, scam: { mult: [0, 0.05], text: '사기였다. 투자금이 사라졌다.' } } },
  used: { instant: true, lookLabel: '직거래로 확인', age: [25, 59], cool: 20, odds: [0.4, 0.35, 0.15, 0.1], look: 5, art: 'hh_usedsale',
    items: [{ name: '중고 노트북', amt: 80 }, { name: '중고 안마의자', amt: 150 }, { name: '캠핑 장비 세트', amt: 120 }, { name: '중고 자전거', amt: 60 }],
    clues: {
      good: { free: ['시세보다 30% 싸다.', '판매자가 사진을 여러 장 올렸다.'], deep: ['직거래로 실물을 확인했고 영수증도 있다.', '판매자 거래 후기가 수십 개다.'] },
      normal: { free: ['시세와 비슷한 가격이다.', '판매자가 사진을 여러 장 올렸다.'], deep: ['사용 흔적이 조금 있다.', '작동은 문제없다.'] },
      risky: { free: ['시세보다 30% 싸다.', '“급처분”이라고 적혀 있다.'], deep: ['배터리·부품 상태를 확인하지 못했다.', '환불은 안 된다는 조건이다.'] },
      scam: { free: ['시세의 절반 가격이다.', '“급처분”이라고 적혀 있다.'], deep: ['선입금만 받는다고 한다.', '판매자 계정이 만든 지 이틀 됐다.'] } },
    result: { good: { extra: [0, 0], effect: { stress: -4 }, text: '상태가 정말 좋았다. 싸게 잘 샀다!' }, normal: { extra: [0, 0.05], effect: { stress: -1 }, text: '평범한 중고였다. 쓸 만하다.' },
      risky: { extra: [0.3, 0.6], effect: { stress: 4 }, text: '얼마 안 가 고장 나 수리비가 들었다.' }, scam: { extra: [0, 0], lost: true, effect: { stress: 8 }, text: '판매자가 사라졌다. 사기였다.' } } },
};

// 소비: 돈을 벌어 사는 재미. car(가치 감가 dep·유지비=보험·정비·연료), trip(행동 1번), keep(되팔 수 있음). subsidy: 가상 구매 보조금
export const LIFE_ITEMS = [
  { id: 'carUsed', cat: '차', name: '중고 경차', art: 'car_city', price: 700, upkeep: 24, car: true, tier: 1, dep: 0.08, effect: { stress: -3 } },
  { id: 'car1', cat: '차', name: '경차', art: 'car_compact', price: 1600, upkeep: 26, car: true, tier: 1, dep: 0.12, effect: { stress: -4 } },
  { id: 'car2', cat: '차', name: '중형 세단', art: 'car_midsize', price: 3500, upkeep: 38, car: true, tier: 2, dep: 0.12, effect: { stress: -6, family: 3 } },
  { id: 'carHybrid', cat: '차', name: '하이브리드', art: 'car_hybrid', price: 3800, upkeep: 28, car: true, tier: 2, dep: 0.11, effect: { stress: -6, family: 3 } },
  { id: 'carEvS', cat: '차', name: '소형 전기차', art: 'car_ev', price: 3500, subsidy: 400, upkeep: 21, car: true, ev: true, tier: 2, dep: 0.15, effect: { stress: -5 }, flag: 'ecoCar' },
  { id: 'carEvM', cat: '차', name: '중형 전기차', art: 'car_evsuv', price: 5200, subsidy: 400, upkeep: 26, car: true, ev: true, tier: 3, dep: 0.15, effect: { stress: -7, family: 4 }, flag: 'ecoCar' },
  { id: 'car3', cat: '차', name: 'SUV', art: 'car_suv', price: 4200, upkeep: 45, car: true, suv: true, tier: 3, dep: 0.12, effect: { stress: -7, family: 5 } },
  { id: 'truck', cat: '차', name: '1톤 트럭', art: 'side_truck', price: 2800, upkeep: 43, car: true, truck: true, tier: 1, dep: 0.12, effect: { stress: -2, family: -2 } },
  { id: 'car4', cat: '차', name: '수입 고급차', art: 'car_luxury', price: 9000, upkeep: 70, car: true, tier: 4, dep: 0.16, effect: { stress: -9 } },
  { id: 'tripLocal', cat: '여행', name: '국내 여행', art: 'fam_travel', price: 120, trip: true, effect: { stress: -8, family: 6 }, mem: 1 },
  { id: 'tripAbroad', cat: '여행', name: '해외여행', art: 'ach_trip', price: 400, trip: true, effect: { stress: -14, family: 6 }, mem: 1, abroad: 1 },
  { id: 'tripParents', cat: '여행', name: '부모님 효도 여행', art: 'ach_parents', price: 300, trip: true, need: 'parents', effect: { family: 12, stress: -6 }, mem: 2, flag: 'parentsTrip' },
  { id: 'tripWorld', cat: '여행', name: '한 달 세계여행', art: 'end_freedom', price: 2500, trip: true, effect: { stress: -30, family: 4, health: 3 }, mem: 3, abroad: 2 },
  { id: 'hobbyGear', cat: '취미', name: '취미 장비(사진·캠핑)', art: 'ach_hobby', price: 150, effect: { stress: -6 }, hobby: 1, mem: 1 },
  { id: 'instrument', cat: '취미', name: '악기 레슨', art: 'item_guitar', price: 300, effect: { stress: -8, skill: 2 }, hobby: 1 },
  { id: 'golf', cat: '취미', name: '골프 입문', art: 'item_golf', price: 600, effect: { stress: -6, perf: 3 }, hobby: 1, people: 5 },
  { id: 'course', cat: '취미', name: '평생교육 과정', art: 'job_cert', price: 200, effect: { skill: 8, stress: 2 }, flag: 'challenge' },
  { id: 'appliance', cat: '집', name: '가전 바꾸기', art: 'fur_washer', price: 300, effect: { stress: -6, family: 2 } },
  { id: 'interior', cat: '집', name: '집 인테리어', art: 'fur_luxsofa', price: 1500, need: 'ownHome', effect: { stress: -10, family: 8 }, mem: 1 },
  { id: 'massage', cat: '집', name: '안마의자', art: 'fur_massage', price: 400, keep: true, resale: 0.3, effect: { health: 4, stress: -4 } },
  { id: 'watch', cat: '나', name: '명품 시계', art: 'item_watch', price: 800, keep: true, resale: 0.6, effect: { stress: -6 } },
  { id: 'bag', cat: '나', name: '명품 가방', art: 'item_luxbag', price: 500, keep: true, resale: 0.5, effect: { stress: -5 } },
  { id: 'pet', cat: '나', name: '반려동물 입양', art: 'pet_dog', price: 100, upkeep: 15, once: true, effect: { stress: -10, family: 8 }, mem: 1, flag: 'pet' },
  { id: 'gift', cat: '나', name: '가족·친구에게 선물', art: 'ach_gift', price: 100, effect: { family: 6 }, people: 4 },
];
// 버킷리스트 12개: 60세 결산에서 몇 개를 이뤘는지 본다(world.js Bucket)
export const BUCKET = [
  { id: 'home', name: '나만의 집' }, { id: 'dreamCar', name: '꿈꾸던 자동차' }, { id: 'abroad3', name: '해외여행 3번' }, { id: 'parentsTrip', name: '부모님과 여행' },
  { id: 'memories', name: '추억 15개' }, { id: 'shop3y', name: '내 가게 3년' }, { id: 'noDebt', name: '빚 없는 60세' }, { id: 'healthy', name: '건강한 60세' },
  { id: 'friendship', name: '오래된 우정' }, { id: 'hobby', name: '평생 즐길 취미' }, { id: 'challenge', name: '새로운 도전' }, { id: 'fund', name: '든든한 노후자금' },
];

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
// 부업 22종(5갈래). 월수입 lo~hi(만원, 게임용 추정): 숙련(lv)이 오를수록 hi에 가까워짐
// pay: fixed 고정형, per 건당형(수요·경기 영향), contract 계약형(평판·큰 의뢰), grow 누적형(구독자·자료가 쌓임), biz 사업형(재고·마진)
// need: skill·health·age·car(차 종류)·gear(장비 구입), season: {달: 배수}, risk: 일할 때 위험, big: 큰 의뢰 확률
export const GIG_CATS = [
  { id: 'body', name: '몸으로', icon: 'side_delivery' }, { id: 'drive', name: '운전·자격', icon: 'car_midsize' }, { id: 'skill', name: '기술·재능', icon: 'item_laptop' },
  { id: 'online', name: '콘텐츠·온라인', icon: 'side_content' }, { id: 'small', name: '소자본', icon: 'side_store' },
];
export const SIDEJOBS = [
  { id: 'delivery', cat: 'body', name: '음식 배달', card: 'side_delivery', pay: 'per', lo: 20, hi: 65, health: -2, stress: 2, season: { 12: 1.3, 1: 1.3, 7: 1.15 }, risk: { p: 0.02, cost: 80, health: -6, text: '배달 중 미끄러져 다쳤다' }, tip: '비·추위가 심할수록 주문이 많다' },
  { id: 'logistics', cat: 'body', name: '물류센터 야간', card: 'side_pack', pay: 'fixed', lo: 25, hi: 60, need: { health: 55 }, health: -4, stress: 2, season: { 1: 1.4, 2: 1.3, 9: 1.4, 12: 1.3 }, tip: '명절·연말 성수기에 일이 몰린다' },
  { id: 'shop', cat: 'body', name: '편의점·매장 알바', card: 'side_store', pay: 'fixed', lo: 20, hi: 45, health: -1, stress: 1, tip: '적지만 확실한 고정 수입' },
  { id: 'event', cat: 'body', name: '행사·축제 스태프', card: 'side_event', pay: 'per', lo: 15, hi: 70, need: { health: 50 }, health: -2, stress: 1, season: { 5: 1.6, 10: 1.6, 7: 1.3, 8: 1.3, 12: 1.3 }, tip: '봄·가을 축제철에 일당이 높다' },
  { id: 'moving', cat: 'body', name: '이사·청소 알바', card: 'side_moving', pay: 'per', lo: 30, hi: 80, need: { health: 65 }, health: -4, stress: 2, season: { 2: 1.5, 3: 1.4, 9: 1.3 }, risk: { p: 0.03, cost: 60, health: -5, text: '무거운 짐에 허리를 삐끗했다' }, tip: '이사철(2~3월) 성수기' },
  { id: 'daeri', cat: 'drive', name: '대리운전', card: 'side_daeri', pay: 'per', lo: 25, hi: 90, need: { age: 25 }, health: -2, stress: 3, season: { 12: 1.7, 11: 1.2, 3: 1.1 }, risk: { p: 0.015, cost: 150, text: '취객과 실랑이가 붙어 경찰서까지 갔다' }, tip: '연말 회식철이 대목' },
  { id: 'consign', cat: 'drive', name: '차량 탁송', card: 'side_consign', pay: 'contract', lo: 30, hi: 100, need: { drive: 3 }, health: -2, stress: 2, big: 0.06, bigText: '장거리 고급차 탁송 의뢰', risk: { p: 0.01, cost: 200, text: '탁송 중 가벼운 접촉사고' }, tip: '대리운전 경력이 쌓이면 열린다. 무사고 평판이 곧 돈' },
  { id: 'cargo', cat: 'drive', name: '소형 화물 운송', card: 'side_truck', pay: 'contract', lo: 40, hi: 130, need: { car: 'truck' }, health: -3, stress: 2, big: 0.05, bigText: '고정 거래처 대량 운송', tip: '1톤 트럭이 있어야 한다' },
  { id: 'carwash', cat: 'drive', name: '출장 세차', card: 'side_carwash', pay: 'per', lo: 20, hi: 100, need: { car: 'any', gear: 60 }, health: -2, stress: 1, season: { 4: 1.3, 5: 1.3, 10: 1.2 }, tip: '차와 장비(60만원)가 필요. SUV·트럭이면 더 많이 실어 간다' },
  { id: 'fixit', cat: 'drive', name: '시설관리·수리', card: 'item_toolbox', pay: 'contract', lo: 35, hi: 110, need: { skill: 40 }, health: -2, stress: 2, big: 0.04, bigText: '건물 긴급 수리 의뢰', tip: '현장 경험이 있으면 유리' },
  { id: 'tutor', cat: 'skill', name: '강의·과외', card: 'place_academy', pay: 'contract', lo: 30, hi: 120, need: { skill: 50 }, health: -1, stress: 2, season: { 5: 1.3, 6: 1.3, 10: 1.3, 11: 1.3 }, big: 0.03, bigText: '기업 특강 제안', tip: '시험 기간에 수요가 몰린다' },
  { id: 'design', cat: 'skill', name: '디자인 외주', card: 'side_blog', pay: 'contract', lo: 20, hi: 150, need: { skill: 45 }, health: -1, stress: 4, big: 0.05, bigText: '기업 브랜드 리뉴얼 계약', risk: { p: 0.04, cost: 0, stress: 8, text: '수정 요청이 끝없이 이어졌다' }, tip: '포트폴리오가 쌓일수록 단가가 오른다' },
  { id: 'devout', cat: 'skill', name: '개발·자동화 외주', card: 'item_laptop', pay: 'contract', lo: 50, hi: 220, need: { skill: 65 }, health: -1, stress: 5, big: 0.05, bigText: '기업 홈페이지 2개월 프로젝트', risk: { p: 0.04, cost: 0, stress: 10, text: '납기에 쫓겨 밤을 새웠다' }, tip: '돈은 크지만 번아웃 위험' },
  { id: 'paper', cat: 'skill', name: '문서·자료 정리', card: 'item_binder', pay: 'fixed', lo: 20, hi: 90, need: { skill: 40 }, health: 0, stress: 2, season: { 1: 1.4, 2: 1.3, 12: 1.3 }, tip: '연초·결산철에 일이 많다' },
  { id: 'photo', cat: 'skill', name: '사진·영상 촬영', card: 'side_photo', pay: 'contract', lo: 25, hi: 140, need: { skill: 45, gear: 150 }, health: -1, stress: 2, season: { 4: 1.4, 5: 1.5, 9: 1.3, 10: 1.5 }, big: 0.05, bigText: '주말 웨딩 촬영 계약', tip: '카메라(150만원) 필요. 결혼식 시즌이 대목' },
  { id: 'blog', cat: 'online', name: '블로그 운영', card: 'side_views', pay: 'grow', lo: 5, hi: 130, health: 0, stress: 1, big: 0.03, bigText: '블로그 협찬 문의', tip: '처음엔 거의 못 벌지만 꾸준히 쌓이면 커진다' },
  { id: 'video', cat: 'online', name: '영상 크리에이터', card: 'side_content', pay: 'grow', lo: 5, hi: 260, health: -1, stress: 2, big: 0.04, bigText: '영상 하나가 크게 퍼졌다', risk: { p: 0.03, cost: 0, stress: 10, text: '악성 댓글에 시달렸다' }, tip: '가장 오래 걸리지만 가장 크게 자랄 수 있다' },
  { id: 'ebook', cat: 'online', name: '전자책·디지털 자료', card: 'item_ereader', pay: 'grow', lo: 5, hi: 120, need: { skill: 35 }, health: 0, stress: 1, residual: 0.35, tip: '한 번 만든 자료는 쉬는 달에도 조금씩 팔린다' },
  { id: 'store', cat: 'online', name: '온라인 판매', card: 'side_order', pay: 'biz', lo: 15, hi: 320, need: { skill: 20 }, seed: 300, health: -1, stress: 3, risk: { p: 0.04, cost: 120, text: '재고가 안 팔려 떨이로 넘겼다' }, tip: '첫 재고 300만원. 경기와 마진에 따라 크게 흔들린다' },
  { id: 'resell', cat: 'small', name: '중고 리셀', card: 'side_resell', pay: 'biz', lo: 10, hi: 150, seed: 200, health: -1, stress: 2, risk: { p: 0.05, cost: 100, text: '가품을 사들여 손해를 봤다' }, tip: '첫 매입 200만원. 감별 실력이 곧 마진' },
  { id: 'flea', cat: 'small', name: '주말 플리마켓', card: 'side_store', pay: 'per', lo: 10, hi: 90, seed: 100, health: -1, stress: 0, season: { 4: 1.4, 5: 1.5, 9: 1.3, 10: 1.5, 12: 1.2 }, tip: '첫 물건 100만원. 날 좋은 계절에 잘 팔린다. SUV·트럭이면 더 많이 싣는다' },
  { id: 'rentgear', cat: 'small', name: '캠핑 장비 대여', card: 'side_tent', pay: 'per', lo: 10, hi: 70, seed: 300, health: 0, stress: 1, season: { 5: 1.5, 6: 1.4, 7: 1.6, 8: 1.6, 9: 1.3 }, residual: 0.3, tip: '장비 300만원. 여름 캠핑철엔 손이 덜 가도 돌아간다' },
];
// 부업 시너지: from(숙련 3 이상인 부업 또는 차 종류) → to 부업 수입 배수. 가장 큰 것 1개 + 보조 1개만 적용
export const GIG_SYNERGY = [
  { from: 'blog', to: 'store', mult: 1.15, text: '블로그 손님 유입' }, { from: 'video', to: 'store', mult: 1.15, text: '영상으로 판매 전환' },
  { from: 'design', to: 'ebook', mult: 1.2, text: '디자인 실력으로 자료 제작' }, { from: 'devout', to: 'store', mult: 1.15, text: '자동화로 운영 효율' },
  { from: 'photo', to: 'video', mult: 1.15, text: '촬영 장비 활용' }, { from: 'photo', to: 'blog', mult: 1.15, text: '사진이 좋은 블로그' },
  { from: 'tutor', to: 'ebook', mult: 1.2, text: '강의 자료 활용' }, { from: 'resell', to: 'store', mult: 1.1, text: '상품 보는 눈' },
  { from: 'car:ev', to: 'delivery', mult: 1.15, text: '전기차라 연료비↓' }, { from: 'car:truck', to: 'flea', mult: 1.3, text: '트럭에 가득 싣고' },
  { from: 'car:suv', to: 'flea', mult: 1.2, text: 'SUV에 넉넉히' }, { from: 'car:truck', to: 'carwash', mult: 1.2, text: '장비를 넉넉히 싣고' },
  { from: 'car:suv', to: 'rentgear', mult: 1.15, text: '배송까지 직접' }, { from: 'daeri', to: 'consign', mult: 1.1, text: '운전 경력' },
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
  { id: 'fan', name: '휴대용 미니 선풍기', icon: 'trade_fan', buy: 1.2, sell: 2.4, peak: [5, 6, 7, 8], base: 420 },
  { id: 'tumbler', name: '보온 텀블러', icon: 'trade_tumbler', buy: 0.8, sell: 1.8, peak: [], base: 260 },
  { id: 'chair', name: '캠핑 의자', icon: 'trade_chair', buy: 2.5, sell: 4.8, peak: [4, 5, 9, 10], base: 220 },
  { id: 'umbrella', name: '접이식 우산', icon: 'trade_umbrella', buy: 0.6, sell: 1.4, peak: [6, 7], base: 520 },
  { id: 'hotpack', name: '핫팩 묶음', icon: 'trade_hotpack', buy: 0.6, sell: 1.5, peak: [11, 12, 1, 2], base: 480 },
  { id: 'stationery', name: '새 학기 문구 세트', icon: 'trade_stationery', buy: 0.5, sell: 1.2, peak: [2, 3], base: 500 },
  { id: 'backpack', name: '가벼운 백팩', icon: 'trade_backpack', buy: 1.8, sell: 3.6, peak: [2, 3, 8], base: 240 },
  { id: 'case', name: '휴대폰 케이스', icon: 'trade_case', buy: 0.3, sell: 1.0, peak: [], base: 600, crowded: 0.25 },
  { id: 'yoga', name: '요가 매트', icon: 'trade_yoga', buy: 1.0, sell: 2.3, peak: [1, 3, 4, 5], base: 260 },
  { id: 'pet', name: '반려동물 장난감', icon: 'trade_pettoy', buy: 0.4, sell: 1.1, peak: [], base: 380 },
  { id: 'lunch', name: '보온 도시락', icon: 'trade_lunch', buy: 0.9, sell: 2.0, peak: [3, 9], base: 260 },
  { id: 'lights', name: '트리 전구 장식', icon: 'trade_lights', buy: 0.7, sell: 2.0, peak: [11, 12], base: 380 },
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
  { id: 'scam', title: '‘원금 보장 고수익’ 투자 권유를 받았다', art: 'crisis_scam', weight: 1, cool: 60, choice: 'scam' },
  { id: 'jeonse', title: '집주인이 전세금을 제때 못 돌려준다', art: 'crisis_jeonse', weight: 3, cond: 'jeonse', choice: 'jeonse' },
  { id: 'illness', title: '건강에 이상 신호가 왔다', art: 'crisis_illness', weight: 3, cond: 'healthLow', money: [-450, -150], halfIf: 'insured', effect: { health: -8, stress: 6 } },
  { id: 'parentIll', title: '부모님이 편찮으시다', art: 'bad_parentill', weight: 3, money: [-350, -80], halfIf: 'insured', effect: { stress: 8, family: 2 } },
  { id: 'car', title: '차가 고장 나 수리비가 들었다', art: 'crisis_car', weight: 4, cond: 'hasCar', money: [-180, -60], effect: { stress: 3 } },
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
  { id: 'headhunt', title: '헤드헌터에게 연봉 12% 높은 이직 제안이 왔다', art: 'job_interview', weight: 3, cond: 'skilled', once: true, opts: [
    { k: 'move', label: '옮긴다', note: '연봉 +12%', salary: 1.12, effect: { perf: -15, stress: 6 }, msg: '새 회사에서 다시 시작한다.' },
    { k: 'stay', label: '남는다', note: '회사가 기억할지도', effect: { perf: 5 }, msg: '팀장님이 남아 줘서 고맙다고 했다.', next: { ids: [['loyalty', 0.7], ['loyaltyNo', 0.3]], after: [8, 16] } }] },
  { id: 'loyalty', chain: true, title: '회사가 남아 준 걸 기억하고 특별 보너스를 줬다', art: 'ev_bonus', money: [300, 500], effect: { stress: -4 } },
  { id: 'loyaltyNo', chain: true, title: '그때 이직한 동료가 훨씬 잘 나간다는 소식이 들렸다', art: 'npc_07', effect: { stress: 5 } },
  { id: 'insurance', title: '보험 설계사가 실손보험을 권한다(120만원)', art: 'fin_insurance', weight: 3, once: true, opts: [
    { k: 'yes', label: '가입한다', note: '−120만원', cash: -120, minCash: 120, flag: 'insured', msg: '앞으로 병원비 걱정이 줄었다(병원비 사건 절반).' },
    { k: 'no', label: '괜찮다', msg: '건강에 자신 있다…아마도.' }] },
  { id: 'parentsNear', title: '부모님이 가까이 이사 오고 싶어 하신다(1,000만원 보탬)', art: 'fam_parents', weight: 2, cond: 'age44', once: true, opts: [
    { k: 'yes', label: '돕는다', note: '−1,000만원', cash: -1000, minCash: 1000, effect: { family: 10 }, msg: '부모님이 가까이 오셨다.', next: { ids: [['parentsHelp', 1]], after: [6, 14] } },
    { k: 'no', label: '지금은 어렵다', effect: { family: -5, stress: 3 }, msg: '죄송한 마음이 남았다.' }] },
  { id: 'parentsHelp', chain: true, title: '가까이 사시는 부모님이 큰 힘이 되어 주신다', art: 'mother_healthy', money: [250, 400], effect: { stress: -6, family: 5 } },
  { id: 'sabbatical', title: '회사가 한 달 무급 휴직을 허락해 줬다', art: 'job_vacation', weight: 3, cond: 'tiredWorker', once: true, opts: [
    { k: 'rest', label: '한 달 쉰다', note: '월급 1달 없음', salaryMonth: -1, effect: { stress: -25, health: 8, family: 5 }, msg: '오랜만에 제대로 쉬었다.' },
    { k: 'work', label: '계속 일한다', effect: { perf: 4, stress: 5 }, msg: '조금만 더 버티자.' }] },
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
  // ── v6-5: 해마다 돌아오는 사건(season: 일어나는 달, cool: 다시 나오기까지 개월) ──
  { id: 'chuseok', title: '추석 연휴가 다가온다', art: 'fam_events', weight: 6, season: [9], cool: 11, opts: [
    { k: 'home', label: '고향에 간다', note: '−50만원', cash: -50, minCash: 50, effect: { family: 6, stress: 3 }, mem: 1, msg: '오랜만에 온 가족이 모였다.' },
    { k: 'trip', label: '연휴에 여행', note: '−150만원', cash: -150, minCash: 150, effect: { stress: -8, family: -2 }, mem: 1, msg: '붐비지만 즐거웠다.' },
    { k: 'rest', label: '집에서 푹 쉰다', effect: { stress: -5, family: -3 }, msg: '밀린 잠을 잤다.' }] },
  { id: 'seollal', title: '설날, 부모님과 조카들 용돈을 챙길 때다', art: 'fam_allowance', weight: 6, season: [1, 2], cool: 11, cond: 'parentsAlive', opts: [
    { k: 'big', label: '넉넉히', note: '−100만원', cash: -100, minCash: 100, effect: { family: 7 }, msg: '“우리 ○○ 다 컸네” 소리를 들었다.' },
    { k: 'some', label: '적당히', note: '−40만원', cash: -40, effect: { family: 3 }, msg: '마음만큼은 넉넉했다.' }] },
  { id: 'summerVac', title: '여름휴가를 어떻게 보낼까?', art: 'job_vacation', weight: 6, season: [7, 8], cool: 11, cond: 'employed', opts: [
    { k: 'abroad', label: '해외여행', note: '−400만원', cash: -400, minCash: 400, effect: { stress: -14, family: 5 }, mem: 1, abroad: 1, msg: '낯선 거리에서 한참을 걸었다.' },
    { k: 'local', label: '국내 여행', note: '−120만원', cash: -120, minCash: 120, effect: { stress: -8, family: 4 }, mem: 1, msg: '바다를 보고 왔다.' },
    { k: 'work', label: '휴가 반납', effect: { perf: 6, stress: 6 }, msg: '팀장님이 고마워했다. 몸은 무겁다.' }] },
  { id: 'yearEnd', title: '연말 모임이 줄줄이 잡혔다', art: 'fam_dineout', weight: 5, season: [12], cool: 11, opts: [
    { k: 'all', label: '다 간다', note: '−60만원', cash: -60, effect: { stress: 3, family: -2 }, people: 4, msg: '사람 사는 맛이 났다. 간은 힘들다.' },
    { k: 'family', label: '가족과 보낸다', effect: { family: 7, stress: -3 }, msg: '조용하고 따뜻한 연말이었다.' }] },
  { id: 'checkupYear', title: '올해 건강검진 결과가 나왔다', art: 'hl_checkup', weight: 6, season: [10, 11], cool: 11, band: [35, 59], opts: [
    { k: 'deep', label: '정밀검사 받기', note: '−60만원', cash: -60, odds: { p: 0.5, by: { health: -0.008 }, win: { effect: { health: 6 }, msg: '작은 이상을 일찍 찾아 치료했다. 다행이다.' }, lose: { effect: { stress: -3 }, msg: '아무 이상 없었다. 마음이 놓인다.' } } },
    { k: 'life', label: '생활 습관 고치기', effect: { health: 4, stress: 2 }, msg: '술을 줄이고 걷기 시작했다.' },
    { k: 'skip', label: '괜찮겠지, 미룬다', odds: { p: 0.65, by: { health: 0.01 }, win: { msg: '별일 없이 지나갔다.' }, lose: { msg: '…몇 달 뒤 탈이 났다.', next: { ids: [['checkupLate', 1]], after: [3, 8] } } } }] },
  { id: 'checkupLate', chain: true, title: '미뤄 둔 검진이 결국 큰 병원비로 돌아왔다', art: 'crisis_illness', money: [-600, -250], halfIf: 'insured', effect: { health: -10, stress: 8 } },
  { id: 'windfall', title: '응모해 둔 경품에 당첨됐다!', art: 'ach_gift', weight: 2, cool: 36, money: [50, 200], effect: { stress: -4 } },
  { id: 'volunteer', title: '동네 봉사활동에 같이 가자는 연락이 왔다', art: 'fam_reconcile', weight: 2, cool: 24, opts: [
    { k: 'yes', label: '참여한다', effect: { stress: -5, family: 3 }, mem: 1, msg: '오히려 내가 위로를 받았다.' },
    { k: 'no', label: '다음에', msg: '요즘은 여유가 없다.' }] },
  { id: 'noise', title: '층간소음 때문에 밤잠을 설친다', art: 'hl_sleep', weight: 3, cool: 30, cond: 'renting', opts: [
    { k: 'talk', label: '정중히 이야기한다', odds: { p: 0.6, by: { family: 0.005 }, win: { effect: { stress: -4 }, msg: '이웃이 사과하고 조심해 줬다.' }, lose: { effect: { stress: 8 }, msg: '오히려 얼굴을 붉혔다.' } } },
    { k: 'bear', label: '참는다', effect: { stress: 6, health: -2 }, msg: '귀마개를 샀다.' }] },
  // ── 25~29세: 도전과 독립 ──
  { id: 'certChallenge', title: '업무에 필요한 자격증에 도전해 볼까?', art: 'job_cert', weight: 4, band: [25, 34], cool: 36, cond: 'employed', opts: [
    { k: 'academy', label: '학원 등록', note: '−150만원', cash: -150, minCash: 150, odds: { p: 0.55, by: { skill: 0.008 }, win: { effect: { skill: 10, perf: 6 }, flag: 'challenge', msg: '합격! 이력서에 한 줄이 늘었다.' }, lose: { effect: { stress: 6, skill: 3 }, msg: '아깝게 떨어졌다. 공부는 남았다.' } } },
    { k: 'self', label: '독학', note: '시간↓', odds: { p: 0.35, by: { skill: 0.01 }, win: { effect: { skill: 10, perf: 6, stress: 4 }, flag: 'challenge', msg: '혼자 힘으로 합격했다!' }, lose: { effect: { stress: 8, skill: 2 }, msg: '야근과 병행하기엔 벅찼다.' } } },
    { k: 'no', label: '나중에', msg: '지금은 일에 집중하자.' }] },
  { id: 'newTeam', title: '회사가 신사업팀 지원자를 받는다', art: 'room_meeting', weight: 3, band: [27, 45], cool: 48, cond: 'employed', opts: [
    { k: 'go', label: '지원한다', odds: { p: 0.5, by: { skill: 0.006, perf: 0.006 }, win: { effect: { perf: 15, skill: 6, stress: 6 }, msg: '신사업이 성과를 냈다. 이름이 알려졌다.' }, lose: { effect: { stress: 12, perf: -6 }, msg: '사업이 접히고 원래 부서로 돌아왔다.' } } },
    { k: 'stay', label: '지금 자리 지키기', effect: { stress: -2 }, msg: '익숙한 일이 편하다.' }] },
  { id: 'coworkerSide', title: '동료가 같이 온라인 부업을 해 보자고 한다', art: 'side_store', weight: 3, band: [26, 45], cool: 48, opts: [
    { k: 'join', label: '같이 한다', note: '−100만원', cash: -100, minCash: 100, odds: { p: 0.5, by: { skill: 0.006 }, econ: 6, win: { cash: [250, 600], effect: { stress: 4 }, people: 6, msg: '생각보다 잘 팔렸다!' }, lose: { effect: { stress: 6 }, msg: '재고만 쌓였다. 경험은 남았다.' } } },
    { k: 'no', label: '본업에 집중', msg: '정중히 거절했다.' }] },
  { id: 'blindDate', title: '친구가 소개팅을 주선해 줬다', art: 'fam_love', weight: 4, band: [25, 40], cool: 12, cond: 'notMarried', opts: [
    { k: 'go', label: '나가 본다', note: '−10만원', cash: -10, date: true, effect: { stress: -2 }, msg: '이야기가 잘 통했다.' },
    { k: 'no', label: '이번엔 패스', msg: '혼자도 괜찮다.' }] },
  { id: 'leaseRenew', title: '집주인이 월세를 올리겠다고 한다', art: 're_contract', weight: 4, band: [25, 50], cool: 24, cond: 'renting', opts: [
    { k: 'deal', label: '협상한다', odds: { p: 0.5, econ: -8, win: { effect: { stress: -2 }, msg: '조금만 올리기로 합의했다.' }, lose: { cash: -150, effect: { stress: 5 }, msg: '협상이 틀어져 이사 비용이 들었다.' } } },
    { k: 'ok', label: '그냥 받아들인다', cash: -120, effect: { stress: 2 }, msg: '1년 치 인상분을 미리 계산했다.' }] },
  // ── 30대: 기반과 책임 ──
  { id: 'relocation', title: '회사에서 지방 지사로 발령을 냈다', art: 'job_change', weight: 3, band: [30, 48], cool: 60, cond: 'employed', opts: [
    { k: 'go', label: '받아들인다', salary: 1.06, effect: { family: -8, stress: 5, perf: 6 }, msg: '주말마다 올라오는 생활이 시작됐다.' },
    { k: 'deal', label: '협상한다', odds: { p: 0.45, by: { perf: 0.008 }, win: { effect: { perf: -2 }, msg: '다른 사람이 가기로 했다.' }, lose: { salary: 1.06, effect: { family: -8, stress: 8 }, msg: '협상 실패. 결국 내려가게 됐다.' } } }] },
  { id: 'kidTalent', title: '아이에게 남다른 재능이 보인다', art: 'hh_childcare', weight: 4, cond: 'kidYoung', cool: 48, opts: [
    { k: 'all', label: '제대로 지원', note: '−300만원', cash: -300, minCash: 300, effect: { family: 7 }, mem: 1, msg: '아이가 대회에서 상을 받아 왔다.' },
    { k: 'try', label: '체험부터', note: '−50만원', cash: -50, effect: { family: 4 }, msg: '좋아하는 게 뭔지 함께 찾는 중이다.' },
    { k: 'watch', label: '지켜본다', msg: '조금 더 커서 정해도 늦지 않다.' }] },
  { id: 'spouseStudy', title: '배우자가 다시 공부를 해 보고 싶다고 한다', art: 'fam_spouse', weight: 3, band: [30, 48], cool: 999, cond: 'dual', opts: [
    { k: 'yes', label: '응원한다', note: '2년간 외벌이', special: 'dualOff', effect: { family: 10 }, msg: '배우자가 눈시울을 붉혔다.', next: { ids: [['spouseBack', 1]], after: [22, 28] } },
    { k: 'later', label: '조금만 미루자', effect: { family: -6 }, msg: '아쉬운 표정이었다.' }] },
  { id: 'spouseBack', chain: true, title: '공부를 마친 배우자가 더 좋은 조건으로 다시 일을 시작했다', art: 'hh_dualincome', special: 'dualOn', effect: { family: 6, stress: -4 } },
  { id: 'promoRace', title: '동기와 승진 자리를 두고 경쟁하게 됐다', art: 'job_promotion', weight: 4, band: [31, 50], cool: 48, cond: 'employed', opts: [
    { k: 'team', label: '협력한다', effect: { perf: 4 }, people: 8, npc: 'coworker', msg: '함께 성과를 냈다. 한별과 더 가까워졌다.' },
    { k: 'win', label: '정면 승부', effect: { perf: 10, stress: 8 }, people: -10, npc: 'coworker', msg: '성과는 냈지만 사이가 서먹해졌다.' }] },
  { id: 'hobbyMoney', title: '취미로 만든 것을 사고 싶다는 사람이 생겼다', art: 'ev_sidejob', weight: 4, cond: 'hasHobby', cool: 36, opts: [
    { k: 'sell', label: '팔아 본다', odds: { p: 0.6, by: { skill: 0.005 }, win: { cash: [150, 500], effect: { stress: -3 }, msg: '취미가 용돈이 됐다!' }, lose: { effect: { stress: 4 }, msg: '팔려고 하니 재미가 덜했다.' } } },
    { k: 'keep', label: '취미로만', effect: { stress: -6 }, msg: '좋아하는 건 좋아하는 대로.' }] },
  { id: 'fenderBender', title: '주차하다 접촉사고가 났다', art: 'bad_car', weight: 3, cond: 'hasCar', cool: 24, opts: [
    { k: 'ins', label: '보험 처리', note: '−30만원', cash: -30, effect: { stress: 3 }, msg: '보험료가 조금 오를 것이다.' },
    { k: 'cash', label: '현금 합의', note: '−120만원', cash: -120, effect: { stress: 2 }, msg: '깔끔하게 끝냈다.' }] },
  // ── 40대: 인생의 중간 결산 ──
  { id: 'kidCareer', title: '아이가 원하는 진로와 내 생각이 다르다', art: 'fam_conflict', weight: 4, cond: 'kidTeen', cool: 60, opts: [
    { k: 'support', label: '원하는 길 응원', note: '−300만원', cash: -300, effect: { family: 8 }, msg: '아이가 “고마워”라고 했다.' },
    { k: 'talk', label: '충분히 대화', effect: { family: 4, stress: 2 }, msg: '서로 조금씩 양보했다.' },
    { k: 'force', label: '내 뜻대로', effect: { family: -10 }, msg: '방문이 쾅 닫혔다.' }] },
  { id: 'oldCar', title: '차가 오래돼 자꾸 고장이 난다', art: 'crisis_car', weight: 4, cond: 'oldCar', cool: 24, opts: [
    { k: 'fix', label: '고쳐 탄다', note: '−200만원', cash: -200, effect: { stress: 2 }, msg: '아직 몇 년은 더 탈 수 있다.' },
    { k: 'sell', label: '팔아 버린다', special: 'sellCar', effect: { stress: 3 }, msg: '대중교통으로 버텨 보기로 했다.' }] },
  { id: 'rivalGone', title: '근처 경쟁 가게가 문을 닫았다', art: 'ev_expand', weight: 4, cond: 'hasBiz', cool: 36, opts: [
    { k: 'take', label: '단골을 끌어온다', note: '−300만원(홍보)', cash: -300, minCash: 300, special: 'bizBoost', boost: 15, msg: '손님이 눈에 띄게 늘었다.' },
    { k: 'look', label: '상권부터 조사', note: '−30만원', cash: -30, special: 'bizBoost', boost: 6, msg: '조금씩 손님이 넘어온다.' }] },
  { id: 'remodel', title: '집이 낡아 손볼 때가 됐다', art: 're_repair', weight: 3, cond: 'ownHome', cool: 60, opts: [
    { k: 'full', label: '리모델링', note: '−1,500만원', cash: -1500, minCash: 1500, effect: { family: 8, stress: -6 }, mem: 1, msg: '새집 같다!' },
    { k: 'part', label: '부분 수리', note: '−300만원', cash: -300, effect: { stress: -2 }, msg: '급한 곳만 고쳤다.' },
    { k: 'later', label: '미룬다', next: { ids: [['leakLater', 1]], after: [6, 18] }, msg: '아직은 살 만하다.' }] },
  { id: 'leakLater', chain: true, title: '미뤄 둔 수리가 누수로 번졌다', art: 'crisis_repair', money: [-500, -250], effect: { stress: 6 } },
  { id: 'midlife', title: '문득, 내가 뭘 위해 사는지 공허하다', art: 'hl_stress', weight: 4, band: [38, 52], cool: 60, opts: [
    { k: 'hobby', label: '새 취미 시작', note: '−150만원', cash: -150, special: 'hobbyUp', effect: { stress: -8 }, mem: 1, msg: '오랜만에 설렌다.' },
    { k: 'gym', label: '운동 시작', effect: { health: 7, stress: -4 }, msg: '몸이 가벼워지니 마음도 가볍다.' },
    { k: 'none', label: '그냥 산다', effect: { stress: 5 }, msg: '다들 이렇게 사는 거겠지.' }] },
  { id: 'classReunion', title: '20년 만에 동창회 연락이 왔다', art: 'npc_03', weight: 3, band: [40, 55], cool: 120, opts: [
    { k: 'go', label: '간다', note: '−30만원', cash: -30, effect: { stress: -5 }, mem: 1, people: 5, msg: '다들 그대로였다. 웃다 보니 밤이 깊었다.' },
    { k: 'no', label: '안 간다', msg: '왠지 가기가 망설여졌다.' }] },
  { id: 'healthWarn', title: '혈압과 혈당 수치가 경고 수준이다', art: 'hl_medbill', weight: 4, cond: 'healthWarn', cool: 36, opts: [
    { k: 'fix', label: '생활을 바꾼다', effect: { health: 6, stress: 3 }, msg: '야식을 끊고 매일 걷는다.' },
    { k: 'ignore', label: '아직 괜찮다', odds: { p: 0.5, win: { msg: '다행히 큰일은 없었다.' }, lose: { msg: '불안한 예감이 맞았다.', next: { ids: [['checkupLate', 1]], after: [4, 10] } } } }] },
  { id: 'parentsWish', title: '부모님이 함께 여행 가고 싶다고 하신다', art: 'ach_parents', weight: 4, band: [33, 58], cool: 48, cond: 'parentsAlive', opts: [
    { k: 'go', label: '모시고 간다', note: '−300만원', cash: -300, minCash: 300, effect: { family: 12, stress: -4 }, mem: 2, flag: 'parentsTrip', msg: '부모님이 사진을 몇 장이나 찍으셨다.' },
    { k: 'money', label: '용돈만 드린다', note: '−100만원', cash: -100, effect: { family: 3 }, msg: '“바쁜데 괜찮다” 하셨다.' },
    { k: 'later', label: '다음에', effect: { family: -3 }, msg: '다음이 언제일까.' }] },
  // ── 50대: 은퇴 준비와 인생의 의미 ──
  { id: 'wagePeak', title: '회사가 임금을 줄이는 대신 정년까지 일하자고 한다', art: 'job_negotiate', weight: 5, band: [55, 58], cool: 999, cond: 'employed', opts: [
    { k: 'yes', label: '받아들인다', salary: 0.8, effect: { stress: -3 }, msg: '월급은 줄었지만 정년까지 일한다.' },
    { k: 'short', label: '단축 근무', salary: 0.6, effect: { health: 5, stress: -6 }, msg: '여유가 생겼다. 은퇴 연습이다.' },
    { k: 'no', label: '거절하고 버틴다', effect: { stress: 6 }, msg: '눈치가 보인다.' }] },
  { id: 'friendTrip', title: '오랜 친구가 둘이 여행 가자고 한다', art: 'ach_trip', weight: 4, band: [45, 59], cool: 60, opts: [
    { k: 'go', label: '함께 간다', note: '−200만원', cash: -200, minCash: 200, effect: { stress: -10 }, people: 12, npc: 'friend', mem: 1, msg: '20대 때처럼 웃었다.' },
    { k: 'meal', label: '밥 한 끼로', note: '−10만원', cash: -10, people: 4, npc: 'friend', msg: '다음엔 꼭 가자고 했다.' }] },
  { id: 'kidWedding', title: '아이가 결혼한다! 결혼 자금은?', art: 'fam_events', weight: 5, cond: 'kidAdult', cool: 999, opts: [
    { k: 'big', label: '넉넉히 보탠다', note: '−3,000만원', cash: -3000, minCash: 3000, effect: { family: 10 }, mem: 1, msg: '아이가 품에 안겼다.' },
    { k: 'some', label: '조금 보탠다', note: '−1,000만원', cash: -1000, minCash: 1000, effect: { family: 5 }, mem: 1, msg: '나머지는 둘이 꾸려 가기로 했다.' },
    { k: 'self', label: '스스로 하렴', effect: { family: -4 }, mem: 1, msg: '식장에서 한참 울었다.' }] },
  { id: 'secondCareer', title: '퇴직 후를 위한 직업 교육 과정이 열렸다', art: 'place_academy', weight: 4, band: [48, 59], cool: 60, opts: [
    { k: 'join', label: '등록한다', note: '−300만원', cash: -300, minCash: 300, effect: { skill: 12, stress: 3 }, flag: 'challenge', msg: '60세 이후 할 일이 그려지기 시작했다.' },
    { k: 'no', label: '지금은 됐다', msg: '아직 시간이 있다.' }] },
  { id: 'retirePlan', title: '배우자와 은퇴 후 계획을 이야기했다', art: 'hh_retire', weight: 4, band: [52, 59], cool: 999, cond: 'married', opts: [
    { k: 'together', label: '함께 계획을 세운다', effect: { family: 8, stress: -4 }, flag: 'retirePlan', msg: '노후 생활비를 함께 정리했다(노후 필요 생활비 −5%).' },
    { k: 'work', label: '나는 계속 일하겠다', flag: 'newChallenge', effect: { family: -2 }, msg: '배우자는 걱정하면서도 응원했다.' }] },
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
