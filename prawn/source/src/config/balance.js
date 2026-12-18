// 밸런스·장면 수치 표. 코드에 숫자를 박지 않고 여기서만 조정한다.
// 단위: 미터, 초, 그램(질량), 뉴턴 근사.

export const SCENE = {
  waterY: 0,
  tank: { minX: -4.2, maxX: 4.2, minZ: -5.0, maxZ: 0.0, depth: 0.8 },
  ledge: { height: 0.12, width: 0.36, outerDrop: 0.58 },   // 수면 위 테두리 높이, 폭, 바닥까지
  eye: { x: 0.0, y: 0.56, z: 0.72 },
  hand: { x: 0.2, y: 0.22, z: 0.42 },
  lookAt: { x: 0.1, y: 0.02, z: -1.35 },
  fovDesktop: 28, fovMobile: 22, fovMin: 14, fovMax: 50,
  airstones: [ { x: -0.95, z: -1.9, rate: 75 }, { x: 1.35, z: -2.9, rate: 60 }, { x: -2.9, z: -3.2, rate: 65 } ],
  rippleRegion: { minX: -1.6, minZ: -3.2, size: 3.2, res: 512 },
  keepnet: { x: -0.6, z: -0.42, r: 0.19, height: 0.55, above: 0.07 },
};

export const ROD = {
  length: 1.8,
  sections: 4,
  buttRadius: 0.0075, tipRadius: 0.0008,
  restPitch: 0.06,     // 라디안, 수평 위로
  restYaw: -0.03,
  stiffness: 9.0,      // 초릿대 스프링(N/m 근사)
  tipMass: 0.004,
  handLag: 18,         // 손 추종 속도
  maxPitch: 1.35, minPitch: -0.12, maxYaw: 0.55,
};

export const RIG = {
  segment: 0.02,          // 줄 마디 길이
  slackAboveWater: 0.16,  // 초릿대~수면 사이 여유 줄
  beadCount: 7,
  beadSpacing: 0.08,      // 제품 상세 이미지 기준 8cm
  beadLen: 0.013, beadDia: 0.0075,
  beadBuoy: 0.0062,       // 구슬당 순부력(뉴턴 근사)
  sinkerMass: 0.0026,     // kg 근사(실제보다 무겁게 안정화)
  lineMassPerSeg: 0.00003,
  leader: 0.06,           // 봉돌~바늘 (윗바늘)
  leader2: 0.1,           // 쌍바늘 아랫바늘 (高低钩)
  exposed: 3,             // 기본 노출 목(露出3目)
  beadColors: [0xff3b1f, 0xc8ff2a, 0xc8ff2a, 0xff6a10, 0xc8ff2a, 0xc8ff2a, 0xff3b1f],
};

export const DIFFICULTY = {
  // drift: 수조 물결·흐름에 찌가 흔들리는 정도
  easy:   { label: '초급', sigma: 0.9, guide: true,  brushRate: 0.6, drift: 0.5 },
  normal: { label: '중급', sigma: 3.2, guide: false, brushRate: 1.0, drift: 1.0 },
  hard:   { label: '고급', sigma: 7,  guide: false, brushRate: 1.4, drift: 1.5 },
};

// 새우 체급: 길이(m, 꼬리~이마), 무게(g), 출현 가중치
export const SHRIMP_CLASSES = [
  { id: 'S',  label: { ko: '소형', zh: '小' },   len: [0.10, 0.13], weight: [18, 32],  w: 40 },
  { id: 'M',  label: { ko: '중형', zh: '中' },   len: [0.13, 0.16], weight: [32, 55],  w: 36 },
  { id: 'L',  label: { ko: '대형', zh: '大' },   len: [0.16, 0.19], weight: [55, 85],  w: 18 },
  { id: 'XL', label: { ko: '초대형', zh: '特大' }, len: [0.19, 0.23], weight: [85, 140], w: 6 },
  // 왕새우(희귀): 실제 수컷은 문헌상 300~400g대까지 자람(지피티 상의). 도감 크기 등급 계산에서는 빠짐(rare)
  { id: 'K', label: { ko: '왕새우', zh: '巨型罗氏虾' }, len: [0.23, 0.27], weight: [150, 299], w: 2.0, rare: true },
  { id: 'G', label: { ko: '초대형 왕새우', zh: '巨无霸罗氏虾' }, len: [0.27, 0.31], weight: [300, 400], w: 0.6, rare: true },
];

export const TAG_CHANCE = 0.03; // 케이블타이 경품 새우 (정산 기준에 맞춰 7%→3%)

// 입질 행동 (초). 범위는 [최소, 최대]. 실측이 아닌 게임 초기값 — 플레이 피드백으로 조정.
// 逗虾(새우 꾀기): 기다리는 동안 미끼를 바닥 가까이에서 살살 끌면 새우가 관심을 보임(입질 간격 단축),
// 크게 휘저으면 오히려 달아남. 속도 단위 m/s(봉돌 수평 속도)
export const TEASE = { slow: [0.006, 0.07], scare: 0.18, gainMax: 1.4, scareMin: 0.6, rise: 0.5, fall: 0.25 };
// 放虾(방류): 일정 시간마다 직원이 양동이로 새우를 풀어 줌 → 잠깐 입질이 잦아짐(손님들도)
// 지피티 2차 상의(2026-12-03): 방류 효과는 30~60초에 걸쳐 오르고(새우 적응) 개체 수 증가와 겹치므로 배율은 1.25, 붓기는 1.5초 불규칙
export const STOCKING = { every: [14 * 60, 19 * 60], first: [4 * 60, 7 * 60], boost: 1.25, ramp: 45, boostTime: 240, pour: 1.6, prawnsShown: 8, add: [35, 45] };
// 수조 개체 수(지피티 2차 상의, 추정값): 시작 180마리, 최대 250, 밀도 배율 (n/180)^0.65(최대 1.5).
// 나+손님 6명이면 시간당 약 120마리가 빠지고, 방류 3~4회(회당 35~45마리)로 채워짐
export const STOCK = { start: 180, base: 180, max: 250, exp: 0.65, maxRate: 1.5 };
// 바늘~바닥 간격(m)별 입질 배율: 바닥에 눕고 줄 많이 늘어짐 0.8 / 닿음 1.0 / 1~2cm 1.15 / 3~4cm 0.9 / 5~9cm 0.55 / 10cm+ 0.2
export const DEPTH = {
  curve: [[0.0, 1.0], [0.012, 1.15], [0.022, 1.15], [0.035, 0.9], [0.05, 0.6], [0.09, 0.5], [0.1, 0.2]],
  slackAdj: 0.03, slackRate: 0.8,   // 줄을 3cm 넘게 늘이면(바닥에 눕힘) 입질 전달이 늦음
  target: 0.015, autoGain: 1.2,     // 자동 맞춤: 바늘을 바닥 위 1.5cm로
  step: 0.01, seatVar: 0.04,        // 1cm 단위 조절, 자리마다 바닥 높이 ±4cm
  envCap: 2.2,                      // 환경 배율(방류·꾀기·수심·미끼·밀도)을 모두 곱한 상한
};
// 미끼 닳음(지피티 2차, 게임용 추정): life=물속 수명(분), miss=헛챔질 때 깎임, eat=뜯어먹힘 때 깎임
export const BAIT_WEAR = {
  shrimpMeat: { life: 6, miss: 0.15, eat: 0.25 }, chickenHeart: { life: 4, miss: 0.25, eat: 0.35 }, bloodworm: { life: 5, miss: 0.2, eat: 0.3 },
  krill: { life: 5, miss: 0.2, eat: 0.3 }, paste: { life: 2, miss: 0.35, eat: 0.45 }, driedShrimp: { life: 9, miss: 0.1, eat: 0.2 },
  default: { life: 5, miss: 0.2, eat: 0.3 },
};
// 미끼 크기: 작게(작은 새우도 잘 묾) / 보통 / 크게(입질은 줄지만 큰 놈 쪽으로 big만큼 치우침)
export const BAIT_SIZE = { S: { rate: 1.15, big: -0.1 }, M: { rate: 1, big: 0 }, L: { rate: 0.8, big: 0.25 } };
// 秤虾(무게 확인): 초릿대 상승 속도(m/s) 기준
export const WEIGH = { slow: [0.025, 0.09], hold: 0.3, rough: 0.12, strike: 0.55, roughTime: 0.25, scareChance: 0.35, bonus: 0.1, slipMul: 0.8 };
// 생물별 찌 움직임(지피티 2차, 합성 패턴·추정): time=입질 시간 배율, take=잠김 깊이 배율, dx=옆 이동 배율,
// zig=옆으로 왔다갔다(게), swerve=방향 자주 바뀜(장어), jerk=짧게 툭 당김(호주가재), vary=개체 편차(±)
export const BITE_PROFILE = {
  prawn:    { time: 1.0, take: 1.0, dx: 1.0, vary: 0.25 },
  crayfish: { time: 1.3, take: 1.1, dx: 0.55, vary: 0.25 },
  lobster:  { time: 0.8, take: 1.35, dx: 1.0, jerk: 0.9, vary: 0.25 },
  crab:     { time: 0.9, take: 1.0, dx: 1.5, zig: true, vary: 0.25 },
  eel:      { time: 0.45, take: 1.6, dx: 2.4, swerve: true, vary: 0.3 },
};
export const BITE = {
  idleGap: [7, 22],          // 입질과 입질 사이
  approachTell: [0.6, 1.6],  // 건드림(輕頓) 지속
  grasp: [0.8, 2.5],         // 집게로 잡고 살짝 당김 (1목 내외)
  feed: [3.0, 8.0],          // 먹기: 1~3목 천천히 잠김
  carry: [1.2, 3.5],         // 끌고 감: 연속 잠김 + 옆 이동
  feedPull: 0.018,           // 먹기 중 미끼를 끌어가는 거리(m)
  carryPull: 0.075,
  carrySpeed: 0.045,         // m/s
  pCarryAfterGrasp: 0.32,
  pWeakOnly: 0.22,           // 약한 입질로 끝날 확률
  pReleaseInFeed: 0.18,
  baitStealChance: 0.45,     // 늦게 들면/놓치면 미끼 털림
  brushInterval: [10, 30],   // 줄 스침 빈도(난이도 배율)
};

// 챔질 판정
export const HOOKSET = {
  minTipSpeed: 0.55,       // 초릿대 상승 속도 m/s
  goodTipSpeed: 1.2,
  tooHardTension: 2.6,     // 이 이상 급격하면 털림 가능성
  slackDropTime: 0.45,     // 걸린 뒤 줄이 이만큼 느슨하면 빠짐
  base: { grasp: 0.18, carry: 0.55, feed: 0.82, tell: 0.04, brush: 0.03, none: 0 },
};

// 주변 손님 낚시 (지피티 상의 시작값: 1명당 분당 0.2~0.35마리, 헛챔질 25~35%, 6명이면 30~50초마다 한 번 보임)
export const PATRON_FISHING = {
  every: [130, 260],    // 손님 1명당 입질 간격(초) — 전체 손님 수로 나눠 다음 입질 예약 → 전체로 약 22~43초마다
  firstAfter: [10, 20], // 게임 시작 후 첫 손님 입질
  maxActive: 2,         // 동시에 동작하는 손님 수
  // 실력 (지피티 상의: 고수 1·보통 3·초보 2 → 전체 평균 약 35초마다 누군가 잡음). every: 입질 간격(초), hit: 챔질 성공률, speed: 바늘 빼기·미끼 등 손 동작 시간 배율
  skills: {
    pro: { every: [85, 130], hit: 0.85, speed: 0.75 },
    normal: { every: [120, 180], hit: 0.75, speed: 1 },
    beginner: { every: [160, 240], hit: 0.6, speed: 1.3 },
  },
  skillSeats: ['normal', 'pro', 'beginner', 'normal', 'normal', 'beginner', 'normal'],
  hitRate: 0.7,         // 챔질 성공률 (헛챔질 30%)
  time: {               // 단계별 시간(초) [최소, 최대] — 한 사이클 약 12~25초
    bite: [1.4, 2.6], strike: [0.2, 0.35], miss: [0.9, 1.3], fight: [1.2, 2.4], lift: [0.8, 1.4],
    swing: [0.6, 1.0], unhook: [2, 4], stow: [0.8, 1.4], rebait: [5, 12], cast: [0.7, 0.9],
  },
};

// 추첨권 받는 조건 (지피티 상의: 첫 추첨 8~12분, 시간당 3~5장 목표)
export const TICKET_RULES = {
  firstTotal: 300,     // 누적 무게 300g이면 첫 추첨권
  everyTotal: 600,     // 그 뒤로 누적 600g마다 1장 (사장 몫 기준에 맞춰 450→600)
  single: [[600, 2], [300, 1]], // 한 마리 무게: 600g 이상 2장, 300g 이상 1장 (실제 낚시터 경품 조건)
  guarantee: 15 * 60,  // 15분 동안 한 장도 못 받았으면 1장 보장
};

// 알림판 강조(금색) 기준 무게(g)
export const FEED_BIG = 100;

// 주변 손님 이름 (알림판에 표시)
export const PATRON_NAMES = [ // 자리 순서대로(사진과 맞춤: 남·여·젊은이 구분)
  { ko: '왕 사장', zh: '老王' }, { ko: '류 언니', zh: '刘姐' }, { ko: '샤오리', zh: '小李' },
  { ko: '아창', zh: '阿强' }, { ko: '천 사부', zh: '陈师傅' }, { ko: '장 아저씨', zh: '张叔' }, { ko: '저우 형', zh: '老周' },
];

// 살림망 속 생물 행동 (지피티 상의 시작값: 평소엔 거의 가만히, 가끔 크게 움직임)
// w: 고를 확률 가중치, dur: 지속(초), speed: m/s. pose: [몸 동작 모드, 세기]
const B = (id, w, dur, speed) => ({ id, w, dur, speed });
export const NET_LIFE = {
  max: 12,
  // 몸이 망 밖으로 나가지 않게: [입에서 꼬리까지(몸길이 배수), 입에서 집게 끝까지(앞)]
  reach: { prawn: [1, 0.75], craw: [1, 0.45], crab: [0.55, 0.55] },
  kind: { prawn: 'prawn', crayfish: 'craw', lobster: 'craw', crab: 'crab', eel: 'eel' },
  water: {
    prawn: [B('rest', 5, [3, 10]), B('walk', 3, [2, 5], [0.02, 0.06]), B('climb', 1.2, [4, 12], [0.01, 0.04]), B('turn', 1, [0.8, 1.6]), B('flip', 0.6, [0.12, 0.3], [0.4, 1.0])],
    craw: [B('rest', 5, [3, 10]), B('walk', 3, [2, 5], [0.02, 0.05]), B('climb', 1, [3, 8], [0.01, 0.04]), B('turn', 1.2, [0.8, 1.6]), B('flip', 0.3, [0.15, 0.4], [0.4, 1.0])],
    crab: [B('rest', 4, [3, 8]), B('side', 5, [2, 5], [0.03, 0.08]), B('turn', 1, [0.6, 1.2])], // 게 카드 모델은 벽 타기 대신 벽 따라 옆걸음
    eel: [B('rest', 3, [4, 15]), B('circle', 3, [3, 8], [0.08, 0.2]), B('walk', 1.2, [2, 6], [0.05, 0.15])],
  },
  out: { // 물 밖으로 들었을 때: 처음 2초는 활동 3배, 6초에 걸쳐 평소로
    prawn: [B('rest', 2, [1, 3]), B('flip', 3, [0.12, 0.3], [0.15, 0.35]), B('walk', 1, [1, 3], [0.02, 0.04])],
    craw: [B('rest', 2, [1, 3]), B('walk', 2, [1, 3], [0.02, 0.05]), B('flip', 1, [0.2, 0.5], [0.1, 0.25])],
    crab: [B('rest', 2, [1, 3]), B('side', 2, [2, 4], [0.02, 0.06])],
    eel: [B('rest', 1, [0.8, 2]), B('circle', 2, [1, 3], [0.05, 0.12])],
  },
  // 'flop' = 망 바닥에 누워 버둥(집게는 앞으로, 더듬이도 망 안). 'hang'(낚싯줄에 매달림)은 망 안에서 쓰지 않음
  pose: {
    water: {
      prawn: { rest: ['walk', 0.12], walk: ['walk', 0.6], climb: ['walk', 0.5], turn: ['walk', 0.4], flip: ['flop', 1.5] },
      craw: { rest: ['walk', 0.12], walk: ['walk', 0.6], climb: ['walk', 0.5], turn: ['walk', 0.5], flip: ['flop', 1.4] },
      crab: { rest: ['walk', 0.2], side: ['water', 0.9], turn: ['walk', 0.5] },
      eel: { rest: ['walk', 0.12], circle: ['water', 0.8], walk: ['water', 0.5] },
    },
    out: {
      prawn: { rest: ['flop', 0.7], flip: ['flop', 1.7], walk: ['walk', 1.0] },
      craw: { rest: ['flop', 0.7], walk: ['walk', 0.9], flip: ['flop', 1.5] },
      crab: { rest: ['water', 0.9], side: ['water', 1.0] },
      eel: { rest: ['water', 1.3], circle: ['water', 1.6] },
    },
  },
  highClimbEvery: [30, 60], // 망 전체에서 한 마리가 수면 가까이 올라오는 간격(초)
};

// 살림망 들어 보기 (지피티 상의 시작값)
export const NET_VIEW = { lift: 0.52, up: 1.0, down: 0.9, drip: 2.5, eye: [0.3, 1.2, 0.62] }; // eye: 망 기준 눈 위치(x, 높이, z)

// 잡은 생물 보여주기: 물에서 꺼내면 눈앞으로 들어 올려 잠깐 보여준 뒤 살림망으로
export const SHOWCASE = {
  dist: [0.44, 0.8],   // 눈에서 떨어진 거리 = dist[0] + 몸길이 × dist[1] (긴 장어는 멀리)
  below: 0.07,         // 눈높이보다 살짝 아래
  left: 0.07,          // 낚싯대(오른쪽)를 피해 살짝 왼쪽
  sideTwist: 0,        // 몸통을 돌려 옆모습이 카메라를 향하게 (라디안)
  rise: 0.85,          // 눈앞까지 올리는 시간(초)
  hold: 3.2,           // 보여주는 시간 (화면을 누르면 바로 넘어감)
  holdPrize: 5.0,      // 경품 새우는 더 길게
  minHold: 0.6,        // 이 시간 전에는 눌러도 안 넘어감(실수 방지)
  bigUnhook: 150,      // 이 무게 이상은 바늘 빼기 두 번(몸통 잡기 → 바늘 빼기)
  toNet: 0.75,         // 살림망까지
  rod: [1.2, 0.4],     // 보여주는 동안 대를 세워 오른쪽으로 비켜 듦 (들기, 좌우)
};

// ───── 어종 (이름은 한국어/중국어). w = 기본 출현 가중치, fight = 걸린 뒤 저항 방식
export const SPECIES = {
  prawn:    { name: { ko: '징거미새우', zh: '罗氏沼虾' }, w: 80, classes: SHRIMP_CLASSES,
              fight: { kick: [1.2, 2.6], every: [0.25, 0.7], side: 0.7, slip: 0.07, air: [0.4, 0.9] } },
  crayfish: { name: { ko: '가재(小龙虾)', zh: '小龙虾' }, w: 6,
              classes: [{ id: 'C', label: { ko: '가재', zh: '小龙虾' }, len: [0.09, 0.12], weight: [25, 60], w: 1 }],
              fight: { kick: [1.0, 2.0], every: [0.3, 0.8], side: 0.5, slip: 0.05, air: [0.5, 1.0], hold: 0.8 } },
  lobster:  { name: { ko: '호주가재(레드클로)', zh: '澳洲淡水龙虾' }, w: 5, // 민물 Cherax quadricarinatus(红螯螯虾, 속칭 澳龙) — 바다 랍스터 아님
              classes: [{ id: 'B', label: { ko: '호주가재', zh: '澳龙' }, len: [0.12, 0.21], weight: [45, 240], w: 1 }],
              fight: { kick: [1.6, 3.2], every: [0.35, 0.9], side: 0.6, slip: 0.06, air: [0.6, 1.2], hold: 1.2 } },
  crab:     { name: { ko: '참게(大闸蟹)', zh: '大闸蟹' }, w: 2.5,
              classes: [{ id: 'K', label: { ko: '참게', zh: '大闸蟹' }, len: [0.06, 0.085], weight: [90, 220], w: 1 }],
              fight: { kick: [0.6, 1.3], every: [0.5, 1.2], side: 1.2, slip: 0.04, air: [0.3, 0.6], hold: 2.2 } },
  eel:      { name: { ko: '장어', zh: '鳗鱼' }, w: 1,
              classes: [{ id: 'E', label: { ko: '장어', zh: '鳗鱼' }, len: [0.45, 0.7], weight: [160, 480], w: 1 }],
              fight: { kick: [2.4, 4.2], every: [0.15, 0.45], side: 1.6, slip: 0.1, air: [1.2, 2.0] } },
};

// ───── 미끼. rate = 입질 빈도 배율, steal = 털릴 확률, like = 어종별 선호 배율 (게임 밸런스값, 실측 아님)
export const BAITS = [
  { id: 'shrimpMeat', name: { ko: '새우살', zh: '虾肉' }, color: 0xd9a08c, shape: 'chunk', rate: 1.0, steal: 0.5, like: { prawn: 1.2, crab: 1.1, lobster: 1.1, eel: 0.6 } },
  { id: 'chickenHeart', name: { ko: '닭 심장', zh: '鸡心' }, color: 0x7a1f22, shape: 'chunk', rate: 0.85, steal: 0.25, like: { prawn: 0.9, crab: 1.6, lobster: 1.4, eel: 2.2 } },
  { id: 'driedShrimp', name: { ko: '마른 작은 새우', zh: '小虾干' }, color: 0xe8b98a, shape: 'curl', rate: 1.15, steal: 0.6, like: { prawn: 1.35, crayfish: 1.2, eel: 0.5 } },
  { id: 'bloodworm', name: { ko: '홍충(붉은 장구벌레)', zh: '红虫' }, color: 0xb0121c, shape: 'worm', rate: 1.2, steal: 0.7, like: { prawn: 1.0, eel: 1.3, crab: 0.6 } },
  { id: 'paste', name: { ko: '튜브 반죽 미끼', zh: '拉饵' }, color: 0x8a4a2a, shape: 'blob', rate: 0.9, steal: 0.75, like: { prawn: 1.1 } },
  { id: 'krill', name: { ko: '크릴', zh: '南极磷虾' }, color: 0xf07b5a, shape: 'curl', rate: 1.05, steal: 0.5, like: { prawn: 1.2, lobster: 1.3 } },
];

// ───── 낚시 자리 (내 쪽 수조 가장자리). rate = 입질 빈도, big = 큰 개체·특수어종 보너스
export const SPOTS = [
  { id: 'center', name: { ko: '가운데', zh: '中间' }, x: 0, rate: 1.0, big: 0, brush: 1.0 },
  { id: 'air', name: { ko: '산소기 옆', zh: '增氧机旁' }, x: -1.25, rate: 1.35, big: 0.05, brush: 1.5 },
  { id: 'right', name: { ko: '오른쪽', zh: '右侧' }, x: 1.7, rate: 1.05, big: 0.05, brush: 1.0 },
  { id: 'leftCorner', name: { ko: '왼쪽 구석', zh: '左角' }, x: -3.45, rate: 0.85, big: 0.3, brush: 0.8, likes: { crab: 2.2, lobster: 1.6 } },
  { id: 'rightCorner', name: { ko: '오른쪽 구석', zh: '右角' }, x: 3.45, rate: 0.8, big: 0.3, brush: 0.8, likes: { eel: 2.5, lobster: 1.4 } },
];

export const DOUBLE_HIT_CHANCE = 0.12; // 쌍바늘 두 바늘 모두 미끼가 있을 때 동시에 걸릴 확률

// ───── 경품 추첨 (게임 내 가상 경품, 현금 가치 없음). 등급 확률 합 100%, 꽝 없음, 확률 공개
export const PRIZE_TIERS = [
  { id: 'S', name: { ko: '특등', zh: '特等奖' }, p: 1, color: '#f2c04c' },
  { id: 'A', name: { ko: '1등', zh: '一等奖' }, p: 4, color: '#e8553a' },
  { id: 'B', name: { ko: '2등', zh: '二等奖' }, p: 15, color: '#3fa0e0' },
  { id: 'C', name: { ko: '3등', zh: '三等奖' }, p: 30, color: '#4fbf6a' },
  { id: 'D', name: { ko: '참가상', zh: '参与奖' }, p: 50, color: '#a9b2ad' },
];
export const PRIZES = [
  { id: 'durian', tier: 'S', name: { ko: '두리안', zh: '榴莲' } },
  { id: 'freeHour', tier: 'S', name: { ko: '무료 낚시 1시간', zh: '免费钓1小时' } },
  { id: 'fruitBox', tier: 'A', name: { ko: '과일 상자', zh: '水果箱' } },
  { id: 'watermelon', tier: 'A', name: { ko: '수박', zh: '西瓜' } },
  { id: 'melon', tier: 'A', name: { ko: '멜론', zh: '哈密瓜' } },
  { id: 'mango', tier: 'B', name: { ko: '망고', zh: '芒果' } },
  { id: 'pineapple', tier: 'B', name: { ko: '파인애플', zh: '菠萝' } },
  { id: 'grapes', tier: 'B', name: { ko: '포도', zh: '葡萄' } },
  { id: 'coconut', tier: 'B', name: { ko: '코코넛', zh: '椰子' } },
  { id: 'dragonfruit', tier: 'B', name: { ko: '용과', zh: '火龙果' } },
  { id: 'sugarcane', tier: 'B', name: { ko: '통 사탕수수', zh: '整根甘蔗' } },
  { id: 'orange', tier: 'C', name: { ko: '오렌지', zh: '橙子' } },
  { id: 'pomelo', tier: 'C', name: { ko: '자몽', zh: '柚子' } },
  { id: 'apple', tier: 'C', name: { ko: '사과', zh: '苹果' } },
  { id: 'pear', tier: 'C', name: { ko: '배', zh: '梨' } },
  { id: 'mandarin', tier: 'C', name: { ko: '귤', zh: '砂糖橘' } },
  { id: 'banana', tier: 'C', name: { ko: '바나나', zh: '香蕉' } },
  { id: 'cola', tier: 'D', name: { ko: '콜라', zh: '可乐' } },
  { id: 'soda', tier: 'D', name: { ko: '사이다', zh: '雪碧汽水' } },
  { id: 'water', tier: 'D', name: { ko: '생수', zh: '矿泉水' } },
  { id: 'greenTea', tier: 'D', name: { ko: '녹차', zh: '绿茶' } },
  { id: 'oolong', tier: 'D', name: { ko: '우롱차', zh: '乌龙茶' } },
  { id: 'juice', tier: 'D', name: { ko: '과일주스', zh: '果汁' } },
  { id: 'yogurt', tier: 'D', name: { ko: '요구르트 음료', zh: '乳酸菌饮料' } },
  { id: 'snack', tier: 'D', name: { ko: '과자', zh: '零食' } },
];
// 포인트 정산 — 새우낚시터 사장 기준 (사장님 결정 2026-12-02)
// 판마다 운이 달라 이겼다 졌다 하지만, 길게 보면 사장님 몫이 남게
// 가상 포인트이며 실제 돈·현물과 교환되지 않음
export const POINTS = {
  start: 0,            // 처음 지갑 (직접 충전해서 씀)
  free: true,         // 무료 플레이(사장님 2026-12-18): 충전·이용료 없이 바로 낚시. false로 바꾸면 예전 유료(시간당 50P) 방식
  feePerHour: 50,      // 이용료 1시간 50P → 15분 13P, 30분 25P (free일 때는 0)
  durations: [15, 30, 60], // 고를 수 있는 시간(분)
  // 사장 몫(사장님 결정 2026-12-02): 길게 보면 사장님이 반드시 가져감. 손님 1명·1시간당 5P(혼자) ~ 10P(8명 가득)
  // 판마다 목표 손익을 뽑음: 보통 판 = 가운데값 ±20P에서 고르게, 2판 연속 손해면 다음 판은 이득(+3~+12P)
  // 시뮬레이션(2만 판): 평균 = -사장 몫, 이긴 판 35~45%, 3판 연속 손해 없음
  house: { takeMin: 5, takeMax: 10, seats: 8, spread: 20, winAfterLosses: 2, winRange: [3, 12],
    carryGain: 0.5, carryStep: 40, carryMax: 80, carryMin: -40, floor: -45, // 판 사이 보정(실력 차이를 길게 보면 흡수, 못 하는 쪽 보정은 작게)
    center: [-9, -10, -11.5, -12.5, -14, -15.4, -16.7, -18] }, // 인원 1~8명일 때 보통 판 가운데값(1시간 기준)
  // 조절 손잡이 u(-1~1): 크기 치우침 b와 입질 빈도. u=0 → 1시간 20마리 기준 약 +5P
  control: { bMin: -2.5, bMax: 1.2, rateMin: 0.3, rateMax: 1.5, errScale: 10, slew: 0.02, warmup: 0.08, at0: 5.6, slopeDown: 40, slopeUp: 10 },
  // 잡은 생물 정산 단가(500g당 P) — 지피티 시세 참고값(징거미새우 시장가 약 35P)은 너무 후해, 위 범위를 맞추도록 시뮬레이션으로 정함
  catchPer500: { prawn: 5, crayfish: 3, lobster: 14, crab: 8, eel: 6 },
  prize: {
    // 무료 1시간권은 시간이 60분 늘어나는 걸로 받으므로 포인트는 0(이중 보상 방지)
    durian: 100, freeHour: 0, fruitBox: 50, watermelon: 20, melon: 18,
    mango: 14, pineapple: 10, grapes: 12, coconut: 12, dragonfruit: 8, sugarcane: 10,
    orange: 7, pomelo: 8, apple: 8, pear: 5, mandarin: 6, banana: 8,
    cola: 3, soda: 3, water: 2, greenTea: 4, oolong: 5, juice: 5, yogurt: 4, snack: 5,
  },
};

// 케이블타이 지정 경품 → 경품 id
export const TAG_PRIZE = { tagRed: 'watermelon', tagBlue: 'cola', tagYellow: 'fruitBox', tagGreen: 'freeHour' };
// 크기 등급 (모든 어종 공통: 그 종의 길이 범위 안에서 4등분) → 도감 5종 × 4 = 20칸
export const SIZE_GRADES = [{ ko: '소', zh: '小' }, { ko: '중', zh: '中' }, { ko: '대', zh: '大' }, { ko: '특대', zh: '特大' }];
