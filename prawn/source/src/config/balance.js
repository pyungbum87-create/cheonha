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
  airstones: [ { x: -0.95, z: -1.9, rate: 34 }, { x: 1.35, z: -2.9, rate: 28 }, { x: -2.9, z: -3.2, rate: 30 } ],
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
  easy:   { label: '초급', sigma: 0.9, guide: true,  brushRate: 0.6 },
  normal: { label: '중급', sigma: 3.2, guide: false, brushRate: 1.0 },
  hard:   { label: '고급', sigma: 7,  guide: false, brushRate: 1.4 },
};

// 새우 체급: 길이(m, 꼬리~이마), 무게(g), 출현 가중치
export const SHRIMP_CLASSES = [
  { id: 'S',  label: { ko: '소형', zh: '小' },   len: [0.10, 0.13], weight: [18, 32],  w: 40 },
  { id: 'M',  label: { ko: '중형', zh: '中' },   len: [0.13, 0.16], weight: [32, 55],  w: 36 },
  { id: 'L',  label: { ko: '대형', zh: '大' },   len: [0.16, 0.19], weight: [55, 85],  w: 18 },
  { id: 'XL', label: { ko: '초대형', zh: '特大' }, len: [0.19, 0.23], weight: [85, 140], w: 6 },
];

export const TAG_CHANCE = 0.07; // 케이블타이 경품 새우

// 입질 행동 (초). 범위는 [최소, 최대]. 실측이 아닌 게임 초기값 — 플레이 피드백으로 조정.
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

// ───── 어종 (이름은 한국어/중국어). w = 기본 출현 가중치, fight = 걸린 뒤 저항 방식
export const SPECIES = {
  prawn:    { name: { ko: '징거미새우', zh: '罗氏沼虾' }, w: 80, classes: SHRIMP_CLASSES,
              fight: { kick: [1.2, 2.6], every: [0.25, 0.7], side: 0.7, slip: 0.07, air: [0.4, 0.9] } },
  crayfish: { name: { ko: '가재(小龙虾)', zh: '小龙虾' }, w: 9,
              classes: [{ id: 'C', label: { ko: '가재', zh: '小龙虾' }, len: [0.09, 0.12], weight: [25, 60], w: 1 }],
              fight: { kick: [1.0, 2.0], every: [0.3, 0.8], side: 0.5, slip: 0.05, air: [0.5, 1.0], hold: 0.8 } },
  lobster:  { name: { ko: '담수 랍스터', zh: '澳洲淡水龙虾' }, w: 3,
              classes: [{ id: 'B', label: { ko: '랍스터', zh: '澳龙' }, len: [0.15, 0.22], weight: [90, 260], w: 1 }],
              fight: { kick: [1.6, 3.2], every: [0.35, 0.9], side: 0.6, slip: 0.06, air: [0.6, 1.2], hold: 1.2 } },
  crab:     { name: { ko: '참게(大闸蟹)', zh: '大闸蟹' }, w: 4,
              classes: [{ id: 'K', label: { ko: '참게', zh: '大闸蟹' }, len: [0.06, 0.085], weight: [90, 220], w: 1 }],
              fight: { kick: [0.6, 1.3], every: [0.5, 1.2], side: 1.2, slip: 0.04, air: [0.3, 0.6], hold: 2.2 } },
  eel:      { name: { ko: '장어', zh: '鳗鱼' }, w: 1.4,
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
