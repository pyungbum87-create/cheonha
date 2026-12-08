// 꿈의 드레스룸 (My Dream Closet) — 정리 퍼즐 + 드레스룸 꾸미기
// 구조: Platform(어댑터) · I18n · Store · Economy · Daily · Sfx · Music · Assets · Ads
//       퍼즐(Item/Cubby/Board) · UI(Button) · 장면(Scene 상속: Loading/Title/Play/Result/Closet/Daily/Parcel/Settings/Privacy/Magazine) · Game(루프)
'use strict';
const BUILD = '1208-1400';
const W = 750, H = 1334;
const AD_UNIT = ''; // 보상형 광고 ID (출시 때 입력)
const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
window.__bepaLog = [];

// ───────── 데이터 표 (밸런스 값은 코드 밖 표로) ─────────
const ITEMS = ['tote', 'purplebag', 'quiltedbag', 'bucketbag', 'clutch', 'backpack', 'heels', 'sneakers', 'boots', 'flats', 'sandals', 'loafers',
  'sweater', 'blouse', 'denim', 'dress', 'perfume_r', 'perfume_t', 'lipstick', 'compact', 'sunglasses', 'scarf', 'hat', 'jewelbox',
  'pearls', 'ringbox', 'watch', 'earrings', 'shopbag', 'giftbox'];
// 단계 표: 칸 수 · 물건 종류 · 층 수 · 제한 시간(0=없음) · 잠긴 진열장 수 · 미개봉 상자 수
// 1~5단계는 시간 제한 없음(첫 드레스룸 보상 전에 압박 금지), 8단계 잠긴 진열장, 15단계 미개봉 상자
const LEVELS = [
  { cub: 4, kinds: 3, layers: 1, time: 0 },
  { cub: 6, kinds: 5, layers: 1, time: 0 },
  { cub: 6, kinds: 8, layers: 2, time: 0 },
  { cub: 9, kinds: 11, layers: 2, time: 0 },
  { cub: 9, kinds: 14, layers: 2, time: 0 },
  { cub: 12, kinds: 16, layers: 2, time: 200 },
  { cub: 12, kinds: 18, layers: 2, time: 220 },
  { cub: 12, kinds: 18, layers: 2, time: 230, lock: 1 },
  { cub: 12, kinds: 20, layers: 3, time: 240, lock: 1 },
  { cub: 12, kinds: 22, layers: 3, time: 250, lock: 1 },
];
const levelCfg = n => {
  if (n < LEVELS.length) return Object.assign({ lock: 0, box: 0 }, LEVELS[n]);
  const k = Math.min(ITEMS.length, 22 + Math.floor((n - LEVELS.length) / 2));
  return { cub: 12, kinds: k, layers: 3, time: 240 + k * 2, lock: 1, box: n >= 14 ? (n >= 24 ? 2 : 1) : 0 };
};
const GIMMICK_INTRO = { 7: 'introLock', 14: 'introBox' };
const REWARD = { clear: 100, first: 30, daily: 150, login: [50, 60, 70, 80, 100, 120, 300] };
const PREMIUM = [ // 드레스룸 소장품: 가격
  { id: 'p_crystalbag', price: 900 }, { id: 'p_clutch', price: 700 }, { id: 'p_slipper', price: 800 }, { id: 'p_perfume', price: 600 },
  { id: 'p_tiara', price: 900 }, { id: 'p_watch', price: 750 }, { id: 'p_gloves', price: 600 }, { id: 'p_hat', price: 650 },
];
// 인테리어 소품: 가격 · 필요한 옷장 단계 · 놓이는 자리(가운데 x, 바닥 y, 최대 폭·높이) · 그리는 순서
const DECOR = [
  { id: 'd_chandelier', price: 600, tier: 2, at: [375, 215, 160, 125], z: 0, skipTier: 3 }, // 3단계 옷장은 샹들리에가 이미 있음
  { id: 'd_art', price: 300, tier: 1, at: [300, 185, 110, 130], atTier: { 2: [375, 340, 95, 100], 3: [375, 315, 100, 110] }, z: 0 },
  { id: 'd_mirror', price: 400, tier: 1, at: [80, 880, 130, 330], z: 1 },
  { id: 'd_rack', price: 450, tier: 1, at: [215, 880, 190, 220], z: 1 },
  { id: 'd_vanity', price: 600, tier: 2, at: [555, 880, 220, 230], z: 1 },
  { id: 'd_lamp', price: 350, tier: 1, at: [690, 880, 100, 290], z: 1 },
  { id: 'd_rug', price: 300, tier: 1, at: [390, 990, 440, 130], z: 2 },
  { id: 'd_plant', price: 300, tier: 1, at: [70, 985, 150, 210], z: 3 },
  { id: 'd_sofa', price: 550, tier: 2, at: [250, 985, 250, 170], z: 3 },
  { id: 'd_vase', price: 300, tier: 1, at: [430, 985, 100, 140], z: 3 },
  { id: 'd_pouf', price: 350, tier: 1, at: [555, 990, 140, 110], z: 3 },
  { id: 'd_jewel', price: 500, tier: 3, at: [685, 985, 120, 160], z: 3 },
];
const TIERS = [{ img: 'closet1.jpg', price: 0 }, { img: 'closet2.jpg', price: 1500 }, { img: 'closet3.jpg', price: 4000 }];
// 옷장 단계별 소장품 진열 자리 (가운데 x, 선반 y, 최대 폭·높이) — 1단계는 6자리라 넓힐수록 더 진열됨
const SHELF = {
  1: { at: [[530, 290], [635, 290], [530, 488], [635, 488], [530, 686], [635, 686]], size: [90, 120] },
  2: { at: [[150, 475], [375, 475], [600, 475], [150, 600], [375, 600], [600, 600], [150, 345], [600, 345]], size: [110, 115] },
  3: { at: [[125, 410], [625, 410], [125, 490], [625, 490], [310, 410], [440, 410], [310, 495], [440, 495]], size: [85, 78] },
};
const SETS = [ // 스타일 컬렉션: 완성하면 화보 + 코인
  { key: 'setGala', items: ['p_crystalbag', 'p_tiara', 'p_gloves'], bonus: 500, bgTint: '#F3D9E4' },
  { key: 'setBrunch', items: ['p_hat', 'p_slipper', 'p_perfume'], bonus: 400, bgTint: '#FBEBD5' },
  { key: 'setWeek', items: ['p_clutch', 'p_watch', 'p_crystalbag'], bonus: 450, bgTint: '#E6DDF5' },
];
const MISSIONS = [ // 일일 미션 후보 (날짜 씨앗으로 3개 고정 추첨), 광고 시청은 조건에 넣지 않음
  { key: 'mClear', stat: 'clears', need: 3 }, { key: 'mTriple', stat: 'triples', need: 20 },
  { key: 'mBag', stat: 'bags', need: 9 }, { key: 'mBuy', stat: 'buys', need: 1 },
  { key: 'mClear2', stat: 'clears', need: 2 }, { key: 'mTriple2', stat: 'triples', need: 12 },
];
const BAGS = new Set(['tote', 'purplebag', 'quiltedbag', 'bucketbag', 'clutch', 'backpack', 'shopbag']);

// ───────── 언어 ─────────
const TXT = {
  title: ['꿈의 드레스룸', '梦想衣帽间'], sub: ['정리하고, 모으고, 나만의 드레스룸을 꾸미세요', '整理、收藏，布置属于你的衣帽间'],
  play: ['정리 시작', '开始整理'], level: ['단계', '关卡'], closet: ['내 드레스룸', '我的衣帽间'],
  hint: ['힌트', '提示'], shuffle: ['다시 놓기', '重新摆放'], ad: ['광고', '广告'],
  win: ['정리 완료!', '整理完成！'], lose: ['시간이 다 됐어요', '时间到了'], next: ['다음 단계', '下一关'],
  retry: ['다시 하기', '再来一次'], more: ['+30초 (광고)', '+30秒（广告）'], double: ['2배 받기 (광고)', '双倍领取（广告）'],
  share: ['자랑하기', '分享'], back: ['돌아가기', '返回'], coins: ['코인', '金币'],
  tut: ['같은 물건 3개를 한 칸에 모으면 정리돼요', '把3个相同物品放进同一格就会整理好'],
  drag: ['물건을 누르고 옮길 칸을 누르세요 (끌어도 돼요)', '点物品，再点要放的格子（也可拖动）'],
  stuck: ['자리가 없어요! 다시 놓기를 써 보세요', '没有空位了！试试重新摆放'],
  adTest: ['광고 테스트 중…', '广告测试中…'], adFail: ['광고를 불러오지 못했어요', '广告加载失败'],
  loading: ['드레스룸 준비 중', '衣帽间准备中'], slow: ['인터넷이 느려 시간이 걸리고 있어요', '网络较慢，请稍候'],
  failLoad: ['그림을 못 불러왔어요. 새로고침 해 주세요', '图片加载失败，请刷新'], lang: ['中文', '한국어'],
  sound: ['효과음', '音效'], music: ['음악', '音乐'], vib: ['진동', '振动'], language: ['언어', '语言'],
  on: ['켜짐', '开'], off: ['꺼짐', '关'], collect: ['정리', '整理'], ver: ['버전', '版本'],
  settings: ['설정', '设置'], privacy: ['개인정보 처리방침', '隐私政策'], reset: ['진행 초기화', '重置进度'],
  resetConfirm: ['한 번 더 누르면 초기화돼요', '再点一次即重置'], resetDone: ['초기화했어요', '已重置'],
  tabDecor: ['인테리어', '家具'], tabPrem: ['소장품', '收藏品'], tabRoom: ['옷장 확장', '扩建衣帽间'],
  buy: ['구매', '购买'], pickThis: ['이걸로', '就要这个'], canBuy: ['지금 살 수 있어요!', '现在可以买了！'], owned: ['보유', '已拥有'], placed: ['놓음', '已摆放'], hidden: ['치움', '已收起'],
  needTier: ['옷장 %단계 필요', '需要%级衣帽间'], noCoin: ['코인이 부족해요', '金币不足'], bought: ['드레스룸에 놓았어요!', '已摆进衣帽间！'],
  tierUp: ['옷장을 넓혔어요!', '衣帽间升级了！'], tierMax: ['최고 단계예요', '已是最高级'], tierName: ['%단계 옷장', '%级衣帽间'],
  daily: ['오늘의 보상', '今日奖励'], login: ['출석 %일째', '签到第%天'], claim: ['받기', '领取'], claimed: ['받음', '已领取'],
  missions: ['오늘의 미션 (3개 중 2개 달성)', '今日任务（完成3个中的2个）'],
  mClear: ['퍼즐 3번 클리어', '通关3次'], mClear2: ['퍼즐 2번 클리어', '通关2次'], mTriple: ['물건 20번 정리', '整理物品20次'],
  mTriple2: ['물건 12번 정리', '整理物品12次'], mBag: ['가방 9개 정리', '整理9个包'], mBuy: ['드레스룸 물건 1개 사기', '购买1件衣帽间物品'],
  parcelPick: ['갖고 싶은 소장품을 하나 고르세요', '选一件想要的收藏品'], parcelSub: ['내일 택배로 도착해요 🎁', '明天快递送达 🎁'],
  parcelWait: ['택배 배송 중 · 내일 개봉', '快递配送中 · 明天开箱'], parcelReady: ['택배가 도착했어요! 눌러서 열기', '快递到了！点击开箱'],
  parcelOpen: ['새 소장품이 드레스룸에 진열됐어요', '新收藏已摆进衣帽间'], open: ['열기', '开箱'],
  setGala: ['럭셔리 갈라', '奢华晚宴'], setBrunch: ['주말 브런치', '周末早午餐'], setWeek: ['패션위크', '时装周'],
  setDone: ['컬렉션 완성! 화보 촬영', '系列集齐！拍摄画报'], magazine: ['DREAM CLOSET', 'DREAM CLOSET'],
  coverLine: ['이달의 스타일 아이콘', '本月时尚偶像'], view: ['화보 보기', '查看画报'],
  introLock: ['새 장치: 잠긴 진열장 — 정리를 하면 열려요', '新玩法：上锁展柜——整理物品即可解锁'],
  introBox: ['새 장치: 미개봉 상자 — 정리할 때마다 하나씩 열려요', '新玩法：未拆箱——每整理一次拆开一个'],
  paused: ['일시정지', '已暂停'], resume: ['계속하기', '继续'], home: ['처음으로', '主页'],
  age: ['', '适龄提示：8+'],
  privacyBody: [
    ['이 게임은 이름·연락처·위치를 수집하지 않습니다.', '진행 기록(단계, 코인, 설정)은 이 기기 안에만 저장됩니다.',
      '광고와 이용 통계는 플랫폼(위챗·더우인)이 제공하는 기능으로', '처리되며, 각 플랫폼의 개인정보 방침을 따릅니다.',
      '설정의 "진행 초기화"로 저장된 기록을 지울 수 있습니다.', '문의: 출시 때 연락처 기재'],
    ['本游戏不收集姓名、联系方式或位置信息。', '游戏进度（关卡、金币、设置）仅保存在本设备上。',
      '广告与统计功能由平台（微信、抖音）提供，', '并遵循各平台的隐私政策。', '可在设置中通过“重置进度”删除已保存的记录。', '联系方式：上线时填写'],
  ],
  health: ['抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。', '适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。'],
};

class I18n {
  constructor(lang) { this.lang = lang; }
  t(key, n) { const v = TXT[key]; const s = v ? v[this.lang === 'zh' ? 1 : 0] : key; return n === undefined ? s : String(s).replace('%', n); }
  toggle() { this.lang = this.lang === 'zh' ? 'ko' : 'zh'; }
}

const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

// ───────── 저장 ─────────
class Store {
  constructor(platform) {
    this.p = platform;
    const def = { lv: 0, coins: 0, coll: [], decor: [], hide: [], tier: 1, lang: null, sfx: true, music: true, vib: true, tut: false,
      first: {}, parcel: null, sets: [], day: null, login: { last: 0, count: 0 }, seen: {} };
    const saved = platform.load() || {};
    if (saved.coll && saved.coll.length && !saved.decor) saved.coins = (saved.coins || 0) + 200; // 이전 판: 자동 지급 소장품은 그대로 두고 보너스
    this.data = Object.assign(def, saved);
  }
  get(k) { return this.data[k]; }
  set(k, v) { this.data[k] = v; this.flush(); }
  add(k, n) { this.set(k, (this.data[k] || 0) + n); }
  push(k, v) { if (!this.data[k].includes(v)) this.set(k, this.data[k].concat(v)); }
  flush() { this.p.save(this.data); }
  reset() { const keep = { lang: this.data.lang }; this.data = Object.assign(new Store({ load: () => keep, save: () => {} }).data); this.flush(); }
}

// ───────── 경제 (코인을 버는 곳·쓰는 곳 한곳에) ─────────
class Economy {
  constructor(game) { this.g = game; this.s = game.store; }
  get coins() { return this.s.get('coins'); }
  earn(n, why) { this.s.add('coins', n); this.g.platform.track('coin_earn', { n, why }); }
  spend(n, why) {
    if (this.coins < n) { this.g.toast(this.g.i18n.t('noCoin')); this.g.sfx.bad(); return false; }
    this.s.add('coins', -n); this.g.platform.track('coin_spend', { n, why }); return true;
  }
  clearReward(lv) { const first = !this.s.get('first')[lv]; return REWARD.clear + (first ? REWARD.first : 0) + Math.min(60, lv * 4); }
  buyDecor(d) {
    if (this.s.get('tier') < d.tier) { this.g.toast(this.g.i18n.t('needTier', d.tier)); return false; }
    if (!this.spend(d.price, d.id)) return false;
    this.s.push('decor', d.id); this.g.daily.bump('buys'); this.g.platform.track('shop_buy', { id: d.id }); return true;
  }
  buyPrem(p) { if (!this.spend(p.price, p.id)) return false; this.s.push('coll', p.id); this.g.daily.bump('buys'); this.g.platform.track('shop_buy', { id: p.id }); return true; }
  upgradeTier() {
    const t = this.s.get('tier'); if (t >= TIERS.length) { this.g.toast(this.g.i18n.t('tierMax')); return false; }
    if (!this.spend(TIERS[t].price, 'tier')) return false;
    this.s.set('tier', t + 1); this.g.platform.track('tier_up', { tier: t + 1 }); return true;
  }
  // 새로 완성된 스타일 컬렉션 (완성 보너스는 한 번만)
  newSets() {
    const coll = this.s.get('coll'), done = this.s.get('sets');
    return SETS.filter(st => !done.includes(st.key) && st.items.every(i => coll.includes(i)));
  }
  completeSet(st) { this.s.push('sets', st.key); this.earn(st.bonus, 'set'); this.g.platform.track('set_complete', { set: st.key }); }
}

// ───────── 매일 보상: 출석 · 일일 미션 · 택배 ─────────
class Daily {
  constructor(game) { this.g = game; this.s = game.store; this.ensure(); }
  ensure() {
    const d = today(), cur = this.s.get('day');
    if (cur && cur.date === d) return;
    let seed = d; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const pool = MISSIONS.slice(), pick = [];
    while (pick.length < 3) { const m = pool.splice(Math.floor(rng() * pool.length), 1)[0]; if (!pick.some(p => p.stat === m.stat)) pick.push(m); }
    this.s.set('day', { date: d, m: pick.map(m => m.key), st: {}, claimed: false, login: false });
  }
  bump(stat, n = 1) { this.ensure(); const day = this.s.get('day'); day.st[stat] = (day.st[stat] || 0) + n; this.s.flush(); }
  missions() { const day = this.s.get('day'); return day.m.map(k => { const m = MISSIONS.find(v => v.key === k); return { m, have: Math.min(m.need, day.st[m.stat] || 0) }; }); }
  doneCount() { return this.missions().filter(v => v.have >= v.m.need).length; }
  canClaim() { const day = this.s.get('day'); return !day.claimed && this.doneCount() >= 2; }
  claim() { if (!this.canClaim()) return false; this.s.get('day').claimed = true; this.g.econ.earn(REWARD.daily, 'daily'); this.g.platform.track('daily_claim', {}); return true; }
  loginReady() { this.ensure(); return !this.s.get('day').login; }
  loginIndex() { return this.s.get('login').count % 7; }
  claimLogin() {
    if (!this.loginReady()) return 0;
    const n = REWARD.login[this.loginIndex()], lg = this.s.get('login');
    this.s.set('login', { last: today(), count: lg.count + 1 }); this.s.get('day').login = true; this.s.flush();
    this.g.econ.earn(n, 'login'); this.g.platform.track('login_claim', { day: lg.count + 1 }); return n;
  }
  badge() { this.ensure(); return this.loginReady() || this.canClaim(); }
  // 택배: 첫날 고른 소장품이 다음 날 도착 (첫날 보상은 따로 충분히 지급)
  parcelState() { const p = this.s.get('parcel'); if (!p || p.opened) return null; return today() > p.day ? 'ready' : 'wait'; }
  orderParcel(id) { this.s.set('parcel', { id, day: today(), opened: false }); this.g.platform.track('parcel_order', { id }); }
  openParcel() {
    const p = this.s.get('parcel'); if (this.parcelState() !== 'ready') return null;
    p.opened = true; this.s.push('coll', p.id); this.s.flush(); this.g.platform.track('parcel_open', { id: p.id }); return p.id;
  }
}

// ───────── 효과음 (파일 없이 합성) ─────────
class Sfx {
  constructor(store) { this.store = store; this.ctx = null; }
  kick() { if (this.ctx) return this.ctx; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } return this.ctx; }
  tone(freq, dur, vol = 0.12, type = 'sine', slide = 0) {
    if (!this.ctx || !this.store.get('sfx')) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur);
  }
  pick() { this.tone(660, 0.08, 0.08, 'triangle', 1.3); }
  drop() { this.tone(420, 0.1, 0.1, 'triangle', 0.8); }
  bad() { this.tone(180, 0.15, 0.08, 'square', 0.7); }
  clear() { [880, 1108, 1320].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 0.1, 'sine'), i * 60)); }
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 0.12, 'triangle'), i * 120)); }
  coin() { [1320, 1760].forEach((f, i) => setTimeout(() => this.tone(f, 0.12, 0.07, 'sine'), i * 70)); }
}

// ───────── 배경 음악 (합성 · 잔잔한 오르골풍 반복) ─────────
class Music {
  constructor(store, sfx) { this.store = store; this.sfx = sfx; this.timer = null; this.step = 0; }
  start() {
    if (this.timer || !this.store.get('music')) return;
    const ctx = this.sfx.kick(); if (!ctx) return;
    this.bus = ctx.createGain(); this.bus.gain.value = 0.05; this.bus.connect(ctx.destination);
    const seq = [72, 76, 79, 76, 74, 77, 81, 77, 71, 74, 79, 74, 72, 76, 79, 84];
    this.timer = setInterval(() => {
      if (!this.store.get('music') || this.paused) return;
      const n = seq[this.step++ % seq.length], t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 440 * Math.pow(2, (n - 69) / 12);
      g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      o.connect(g).connect(this.bus); o.start(t); o.stop(t + 0.95);
    }, 360);
  }
  stop() { clearInterval(this.timer); this.timer = null; }
  toggle() { this.store.set('music', !this.store.get('music')); if (this.store.get('music')) this.start(); else this.stop(); }
}

// ───────── 그림 불러오기 (재시도 · 느림 안내 · 안전 탈출) ─────────
class Assets {
  constructor(names) { this.names = names; this.img = {}; this.done = 0; this.failed = []; this.start = Date.now(); }
  load(onAll) {
    this.names.forEach(n => this._one(n, 0, onAll));
    setTimeout(() => { if (!this.finished) { this.finished = true; onAll(); } }, 25000);
  }
  _one(n, tries, onAll) {
    const im = new Image();
    im.onload = () => { this.img[n] = im; this._tick(onAll); };
    im.onerror = () => {
      if (tries < 8) setTimeout(() => this._one(n, tries + 1, onAll), 400 * (tries + 1));
      else { this.failed.push(n); this._tick(onAll); }
    };
    im.src = 'res/' + n + '?v=' + BUILD;
  }
  _tick(onAll) { this.done++; if (this.done >= this.names.length && !this.finished) { this.finished = true; onAll(); } }
  get progress() { return this.done / this.names.length; }
  get(n) { return this.img[n] || this.img[n + '.png']; }
}

// ───────── 보상형 광고 ─────────
class Ads {
  constructor(platform, game) { this.p = platform; this.game = game; this.showing = 0; }
  show(reason, onReward) {
    this.p.track('ad_open', { reason });
    this.showing = performance.now();
    this.p.rewardedAd(AD_UNIT, r => {
      const finish = ok => { this.showing = 0; if (ok) { this.p.track('ad_reward', { reason }); onReward(); } else this.game.toast(this.game.i18n.t('adFail')); };
      if (r === 'test') setTimeout(() => finish(true), DEBUG ? 50 : 2000);
      else finish(r === 'ok');
    });
  }
}

// ───────── 퍼즐 모델 ─────────
class Item {
  constructor(id) { this.id = id; this.uid = Item.seq = (Item.seq || 0) + 1; }
  same(other) { return !!other && other.id === this.id; }
}

class Cubby {
  constructor(i, x, y, w, h) { Object.assign(this, { i, x, y, w, h }); this.layers = [[null, null, null]]; this.pop = 0; this.lock = 0; this.wrap = false; }
  get front() { return this.layers[0]; }
  get usable() { return !this.lock && !this.wrap; }
  slotPos(s) { return { x: this.x + this.w * (0.2 + s * 0.3), y: this.y + this.h * 0.84 }; }
  hit(px, py, pad = 0) { return px >= this.x - pad && px <= this.x + this.w + pad && py >= this.y - 20 - pad && py <= this.y + this.h + pad; }
  slotAt(px) { return Math.max(0, Math.min(2, Math.floor((px - this.x) / (this.w / 3)))); }
  freeSlot() { return this.usable ? this.front.indexOf(null) : -1; }
  take(s) { const it = this.front[s]; this.front[s] = null; this.advance(); return it; }
  put(item, s = this.freeSlot()) { if (s < 0 || this.front[s]) s = this.freeSlot(); if (s < 0) return false; this.front[s] = item; return true; }
  tripleId() { const f = this.front; return f[0] && f[0].same(f[1]) && f[0].same(f[2]) ? f[0].id : null; }
  clearFront() { this.front.fill(null); this.pop = 1; this.advance(); }
  advance() { if (this.front.every(v => !v) && this.layers.length > 1) this.layers.shift(); }
  count() { return this.layers.reduce((a, l) => a + l.filter(Boolean).length, 0); }
  unlockStep() { if (this.lock > 0) { this.lock--; if (!this.lock) this.pop = 1; } }
  unwrap() { this.wrap = false; this.pop = 1; }
}

class Board {
  constructor(cfg, rng) {
    this.cfg = cfg; this.rng = rng; this.cubbies = [];
    const cols = cfg.cub <= 4 ? 2 : 3, rows = Math.ceil(cfg.cub / cols), cw = 228, ch = 146, gx = 14, gy = 40;
    const top = 225 + (4 - rows) * (ch + gy) / 2, left = (W - (cols * cw + (cols - 1) * gx)) / 2;
    for (let i = 0; i < cfg.cub; i++) this.cubbies.push(new Cubby(i, left + (i % cols) * (cw + gx), top + Math.floor(i / cols) * (ch + gy), cw, ch));
    this.fill();
    this.setGimmicks();
  }
  shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  fill() {
    const ids = this.shuffleArr(ITEMS.slice()).slice(0, this.cfg.kinds);
    this.place(ids.flatMap(id => [new Item(id), new Item(id), new Item(id)]));
  }
  // 잠긴 진열장·미개봉 상자는 앞줄이 가득 찬 칸에 둔다(빈자리는 쓸 수 있는 칸에 남게)
  setGimmicks() {
    const full = this.shuffleArr(this.cubbies.filter(c => c.front.every(Boolean)));
    const take = () => full.shift() || null;
    for (let k = 0; k < (this.cfg.lock || 0); k++) { const c = take(); if (c) c.lock = 2; }
    for (let k = 0; k < (this.cfg.box || 0); k++) { const c = take(); if (c) c.wrap = true; }
  }
  place(list, tries = 0) {
    const items = this.shuffleArr(list.slice()), layers = this.cfg.layers;
    const open = this.cubbies.filter(c => c.usable), C = open.length, reserve = Math.max(3, Math.ceil(C / 2));
    let slots = [];
    for (let L = 0; L < layers; L++) for (const c of this.cubbies) for (let s = 0; s < 3; s++) slots.push({ c, L, s });
    // 앞줄 빈자리는 쓸 수 있는 칸에서만 남김, 잠긴 칸의 앞줄은 꽉 채움
    const keepEmpty = new Set(this.shuffleArr(slots.filter(v => v.L === 0 && v.c.usable)).slice(0, reserve));
    slots = slots.filter(v => !keepEmpty.has(v));
    for (let L = layers - 1; L > 0 && slots.length > items.length; L--) {
      const extra = slots.length - items.length;
      const drop = new Set(this.shuffleArr(slots.filter(v => v.L === L)).slice(0, extra));
      slots = slots.filter(v => !drop.has(v));
    }
    if (slots.length > items.length) slots = this.shuffleArr(slots.filter(v => v.L > 0 || !v.c.usable)).concat(this.shuffleArr(slots.filter(v => v.L === 0 && v.c.usable))).slice(0, items.length);
    for (const c of this.cubbies) c.layers = Array.from({ length: layers }, () => [null, null, null]);
    slots.forEach((v, k) => { v.c.layers[v.L][v.s] = items[k]; });
    for (const c of this.cubbies) { c.layers = c.layers.filter((l, i) => i === 0 || l.some(Boolean)); c.advance(); }
    if (tries < 20 && this.cubbies.some(c => c.tripleId())) this.place(list, tries + 1); // 시작부터 3개가 모인 칸이 없게
  }
  remaining() { return this.cubbies.reduce((a, c) => a + c.count(), 0); }
  frontItems() { const r = []; this.cubbies.forEach(c => c.usable && c.front.forEach((it, s) => it && r.push({ c, s, it }))); return r; }
  // 정리 1번 → 잠긴 진열장 1칸 진행, 미개봉 상자 1개 개봉
  onTriple() { this.cubbies.forEach(c => c.unlockStep()); const w = this.cubbies.find(c => c.wrap); if (w) w.unwrap(); }
  // 쓸 수 있는 이동이 하나도 없으면 장치 하나를 풀어 막힘을 없앤다(불공정 방지)
  relieve() {
    if (this.findMove()) return false;
    const c = this.cubbies.find(v => v.wrap) || this.cubbies.find(v => v.lock);
    if (!c) return false; c.lock = 0; c.wrap = false; c.pop = 1; return true;
  }
  // 힌트·자동 플레이: 3개를 완성하는 이동 → 2개를 만드는 이동 순
  findMove() {
    const fronts = this.frontItems();
    let best = null, bestScore = -Infinity;
    for (const src of fronts) for (const dst of this.cubbies) {
      if (dst === src.c || dst.freeSlot() < 0) continue;
      const same = dst.front.filter(v => v && v.same(src.it)).length;
      const others = dst.front.filter(v => v && !v.same(src.it)).length;
      const leaveSame = src.c.front.filter(v => v && v !== src.it && v.same(src.it)).length;
      let score = same * 10 - others * 3 - leaveSame * 6 + (src.c.front.filter(Boolean).length === 1 ? 2 : 0);
      if (same === 2) score += 50;
      if (this.lastMove && this.lastMove.item === src.it && this.lastMove.from === dst) score -= 20;
      score += this.rng() * 0.5;
      if (score > bestScore) { bestScore = score; best = { from: src.c, s: src.s, to: dst, item: src.it }; }
    }
    return best;
  }
  stuck() { return this.cubbies.every(c => c.freeSlot() < 0) && !this.cubbies.some(c => c.tripleId()); }
  reshuffle() { // 남은 물건을 다시 섞어 앞줄에 빈자리를 만든다 (광고 보상)
    const all = []; this.cubbies.forEach(c => c.layers.forEach(l => l.forEach(it => it && all.push(it))));
    this.place(all);
  }
}

// ───────── 반짝이 효과 (재사용 풀) ─────────
class FxPool {
  constructor(n) { this.p = Array.from({ length: n }, () => ({ life: 0 })); }
  burst(x, y, n = 14, color = '#E3C58E') {
    for (let k = 0; k < n; k++) {
      const q = this.p.find(v => v.life <= 0); if (!q) return;
      const a = Math.random() * Math.PI * 2, s = 120 + Math.random() * 220;
      Object.assign(q, { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: 0.7 + Math.random() * 0.3, color, r: 4 + Math.random() * 6 });
    }
  }
  update(dt) { this.p.forEach(q => { if (q.life > 0) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 500 * dt; } }); }
  draw(g) {
    this.p.forEach(q => { if (q.life <= 0) return; g.globalAlpha = Math.max(0, Math.min(1, q.life)); g.fillStyle = q.color; star(g, q.x, q.y, Math.max(1, q.r)); });
    g.globalAlpha = 1;
  }
}
function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.4 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }

// ───────── 그리기 도우미 ─────────
function roundRect(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function text(g, s, x, y, size, color, align = 'left', bold = false, maxW = 0) {
  g.font = `${bold ? '700 ' : ''}${size}px -apple-system, "Apple SD Gothic Neo", "PingFang SC", "Microsoft YaHei", "Noto Sans KR", sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color;
  if (maxW) g.fillText(s, x, y, maxW); else g.fillText(s, x, y);
}
function fitImg(g, img, cx, bottom, maxW, maxH, alpha = 1) {
  if (!img) return; const s = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * s, h = img.height * s; g.globalAlpha = alpha; g.drawImage(img, cx - w / 2, bottom - h, w, h); g.globalAlpha = 1;
}
function coverImg(g, img, x, y, w, h, biasY = 0.5) {
  if (!img) return; const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) * biasY, sw, sh, x, y, w, h);
}
function padlock(g, x, y, n) {
  g.fillStyle = '#C9A15E'; g.strokeStyle = '#C9A15E'; g.lineWidth = 8;
  g.beginPath(); g.arc(x, y - 18, 18, Math.PI, 0); g.stroke();
  roundRect(g, x - 30, y - 18, 60, 48, 10); g.fill();
  text(g, String(n), x, y + 6, 28, '#fff', 'center', true);
}
function dot(g, x, y) { g.fillStyle = '#FF4F6D'; g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill(); }

// ───────── UI 부품 ─────────
class Button {
  constructor(x, y, w, h, label, onTap, opt = {}) { Object.assign(this, { x, y, w, h, label, onTap }, opt); this.press = 0; }
  hit(px, py) { return !this.hidden && px >= this.x - 10 && px <= this.x + this.w + 10 && py >= this.y - 10 && py <= this.y + this.h + 10; }
  draw(g, game) {
    if (this.hidden) return;
    const img = game.assets.get(this.skin || 'ui_btn_gold.png'), s = this.press > 0 ? 0.95 : 1;
    const cx = this.x + this.w / 2, cy = this.y + this.h / 2, w = this.w * s, h = this.h * s;
    if (img) g.drawImage(img, cx - w / 2, cy - h / 2, w, h); else { g.fillStyle = '#E3C58E'; roundRect(g, cx - w / 2, cy - h / 2, w, h, h / 2); g.fill(); }
    const lab = typeof this.label === 'function' ? this.label() : this.label;
    text(g, lab, cx, cy + 2, this.size || 34, this.color || '#6B4E45', 'center', true, this.w - 30);
    if (this.ad) { g.fillStyle = '#FF6F91'; roundRect(g, this.x + this.w - 64, this.y - 14, 66, 30, 15); g.fill(); text(g, game.i18n.t('ad'), this.x + this.w - 31, this.y + 2, 18, '#fff', 'center', true); }
    if (this.badge && this.badge()) dot(g, this.x + this.w - 8, this.y + 8);
  }
}

// ───────── 장면 (공통 틀 + 장면별 클래스) ─────────
class Scene {
  constructor(game) { this.game = game; this.buttons = []; }
  enter() {}
  update(dt) { this.tickButtons(dt); }
  draw() {}
  onDown(x, y) { const b = this.buttons.find(v => v.hit(x, y)); if (b) { b.press = 0.12; this.game.sfx.pick(); b.onTap(); return true; } return false; }
  onMove() {}
  onUp() {}
  drawButtons(g) { this.buttons.forEach(b => b.draw(g, this.game)); }
  tickButtons(dt) { this.buttons.forEach(b => { b.press = Math.max(0, b.press - dt); }); }
  coinBar(g, x = 470, y = 40) {
    const game = this.game, ci = game.assets.get('ui_coin.png');
    g.fillStyle = 'rgba(255,255,255,.8)'; roundRect(g, x, y, 220, 60, 30); g.fill();
    if (ci) g.drawImage(ci, x + 6, y + 6, 48, 48); text(g, String(game.econ.coins), x + 120, y + 31, 30, '#6B4E45', 'center', true);
  }
  backBtn() { const g = this.game; return new Button(30, 40, 150, 64, () => g.i18n.t('back'), () => g.go(new TitleScene(g)), { skin: 'ui_btn_lilac.png', size: 26, color: '#fff' }); }
}

class LoadingScene extends Scene {
  draw(g) {
    const a = this.game.assets, t = (Date.now() - a.start) / 1000;
    g.fillStyle = '#FFF4E8'; g.fillRect(0, 0, W, H);
    text(g, this.game.i18n.t('title'), W / 2, 520, 60, '#6B4E45', 'center', true);
    text(g, this.game.i18n.t('loading'), W / 2, 640, 30, '#B08A80', 'center');
    g.fillStyle = '#F6C9D0'; roundRect(g, 150, 690, 450, 26, 13); g.fill();
    g.fillStyle = '#E3C58E'; roundRect(g, 150, 690, Math.max(26, 450 * a.progress), 26, 13); g.fill();
    if (t > 6) text(g, this.game.i18n.t('slow'), W / 2, 760, 26, '#B08A80', 'center');
  }
}

class TitleScene extends Scene {
  enter() {
    const g = this.game;
    this.buttons = [
      new Button(175, 880, 400, 120, () => `${g.i18n.t('play')}  ·  ${g.i18n.t('level')} ${g.store.get('lv') + 1}`, () => g.go(new PlayScene(g, g.store.get('lv'))), { size: 38 }),
      new Button(100, 1030, 270, 92, () => g.i18n.t('closet'), () => g.go(new ClosetScene(g)), { skin: 'ui_btn_lilac.png', size: 30, color: '#fff', badge: () => g.econ.newSets().length > 0 }),
      new Button(380, 1030, 270, 92, () => g.i18n.t('daily'), () => g.go(new DailyScene(g)), { skin: 'ui_btn_lilac.png', size: 30, color: '#fff', badge: () => g.daily.badge() }),
      new Button(30, 40, 150, 64, () => g.i18n.t('settings'), () => g.go(new SettingsScene(g)), { skin: 'ui_btn_lilac.png', size: 26, color: '#fff' }),
    ];
    this.t = 0;
  }
  onDown(x, y) {
    if (super.onDown(x, y)) return;
    if (this.game.daily.parcelState() === 'ready' && y > 770 && y < 850) this.game.go(new ParcelScene(this.game, 'open'));
  }
  update(dt) { this.t += dt; this.tickButtons(dt); }
  draw(g) {
    const game = this.game;
    game.drawBg(g, 0.25);
    const icon = game.assets.get('icon.png'), bob = Math.sin(this.t * 2) * 8;
    if (icon) { g.save(); roundRect(g, 225, 200 + bob, 300, 300, 60); g.clip(); g.drawImage(icon, 225, 200 + bob, 300, 300); g.restore(); }
    text(g, game.i18n.t('title'), W / 2, 590, 72, '#6B4E45', 'center', true);
    text(g, game.i18n.t('sub'), W / 2, 670, 26, '#8A6A60', 'center', false, 680);
    this.coinBar(g);
    const ps = game.daily.parcelState();
    if (ps) {
      const ready = ps === 'ready', pulse = ready ? 1 + Math.sin(this.t * 5) * 0.03 : 1;
      g.save(); g.translate(W / 2, 810); g.scale(pulse, pulse);
      g.fillStyle = ready ? '#FFE3EA' : 'rgba(255,255,255,.85)'; roundRect(g, -300, -40, 600, 80, 40); g.fill();
      fitImg(g, game.assets.get('delivery.png'), -250, 36, 70, 70);
      text(g, game.i18n.t(ready ? 'parcelReady' : 'parcelWait'), 20, 2, 26, ready ? '#C0566B' : '#8A6A60', 'center', true, 480);
      g.restore();
    }
    this.drawButtons(g);
    if (game.i18n.lang === 'zh') {
      TXT.health.forEach((s, i) => text(g, s, W / 2, 1200 + i * 30, 19, '#8A6A60', 'center'));
      text(g, game.i18n.t('age'), W - 30, 1160, 20, '#8A6A60', 'right', true);
    }
    text(g, `${game.i18n.t('ver')} ${BUILD}${game.assets.failed.length ? ' · ' + game.i18n.t('failLoad') : ''}`, W / 2, 1300, 18, '#B08A80', 'center');
  }
}

class PlayScene extends Scene {
  constructor(game, lv) { super(game); this.lv = lv; }
  enter() {
    const g = this.game; this.cfg = levelCfg(this.lv);
    let seed = (this.lv + 1) * 9973 + (g.retry || 0) * 131;
    this.rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    this.board = new Board(this.cfg, this.rng);
    this.timeLeft = this.cfg.time; this.drag = null; this.sel = null; this.hint = null;
    this.finger = !g.store.get('tut') && this.lv === 0 ? 0 : -1;
    this.over = false; this.cleared = 0; this.msg = null;
    const intro = GIMMICK_INTRO[this.lv]; this.intro = intro && !g.store.get('seen')[intro] ? intro : null;
    if (this.intro) { g.store.get('seen')[this.intro] = 1; g.store.flush(); this.introT = 4; }
    this.buttons = [
      new Button(40, 1150, 300, 100, () => g.i18n.t('hint'), () => this.useHint(), { skin: 'ui_btn_lilac.png', color: '#fff', ad: this.lv > 0 }),
      new Button(410, 1150, 300, 100, () => g.i18n.t('shuffle'), () => this.useShuffle(), { skin: 'ui_btn_lilac.png', color: '#fff', ad: true }),
      new Button(650, 50, 70, 70, '', () => g.go(new TitleScene(g)), { skin: 'ui_close.png' }),
    ];
    this.hintsFree = this.lv === 0 ? 99 : 1;
    g.platform.track('level_start', { lv: this.lv + 1 });
  }
  useHint() {
    const run = () => { this.hint = this.board.findMove(); this.hintT = 2.5; };
    if (this.hintsFree > 0) { this.hintsFree--; run(); } else this.game.ads.show('hint', run);
  }
  useShuffle() { this.game.ads.show('shuffle', () => { this.board.reshuffle(); this.msg = null; this.sel = null; this.game.sfx.clear(); }); }
  update(dt) {
    const g = this.game; this.tickButtons(dt); g.fx.update(dt);
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.hint = null; }
    if (this.introT > 0) this.introT -= dt;
    this.board.cubbies.forEach(c => { c.pop = Math.max(0, c.pop - dt * 2.5); });
    if (this.over || g.paused || g.ads.showing) return;
    if (this.cfg.time) { this.timeLeft -= dt; if (this.timeLeft <= 0) { this.timeLeft = 0; this.end(false); } }
    this.board.relieve();
    if (this.board.stuck() && !this.msg) this.msg = g.i18n.t('stuck');
  }
  itemAt(x, y) {
    for (const c of this.board.cubbies) if (c.usable && c.hit(x, y)) { const s = c.slotAt(x); if (c.front[s]) return { c, s }; }
    return null;
  }
  // 손가락이 칸 밖에 조금 벗어나도 가장 가까운 칸으로 붙인다
  cubbyNear(x, y) {
    const inside = this.board.cubbies.find(c => c.hit(x, y)); if (inside) return inside;
    let best = null, bd = 90;
    for (const c of this.board.cubbies) { const d = Math.hypot(x - (c.x + c.w / 2), y - (c.y + c.h / 2)) - Math.min(c.w, c.h) / 2; if (d < bd) { bd = d; best = c; } }
    return best;
  }
  onDown(x, y) {
    if (super.onDown(x, y) || this.over) return;
    const hit = this.itemAt(x, y);
    if (this.sel && (!hit || hit.c !== this.sel.from)) { // 선택한 물건을 누른 칸으로 옮기기
      const to = this.cubbyNear(x, y); const sel = this.sel; this.sel = null;
      if (to && to !== sel.from) { this.moveTo(sel, to, x); return; }
    }
    if (hit) {
      const it = hit.c.front[hit.s];
      if (this.sel && this.sel.item === it) { this.sel = null; return; }
      this.drag = { from: hit.c, s: hit.s, item: it, x, y, ox: x, oy: y, moved: false };
      this.game.sfx.pick(); this.finger = this.finger === 0 ? 1 : this.finger;
    }
  }
  onMove(x, y) { const d = this.drag; if (d) { d.x = x; d.y = y; if (Math.hypot(x - d.ox, y - d.oy) > 22) d.moved = true; } }
  onUp(x, y) {
    const d = this.drag; if (!d) return; this.drag = null;
    if (!d.moved) { this.sel = { from: d.from, s: d.s, item: d.item }; return; } // 누르기만 했으면 선택 상태
    const to = this.cubbyNear(x, y);
    if (!to || to === d.from) return;
    this.moveTo(d, to, x);
  }
  moveTo(src, to, x) {
    if (src.from.front[src.s] !== src.item) return;
    const slot = to.usable && !to.front[to.slotAt(x)] ? to.slotAt(x) : to.freeSlot();
    if (slot < 0) { this.game.sfx.bad(); this.game.vibrate(20); return; }
    src.from.take(src.s); to.put(src.item, slot); this.game.sfx.drop(); this.hint = null; this.msg = null;
    this.afterMove(to);
  }
  afterMove(to) {
    const g = this.game, id = to.tripleId();
    if (id) {
      to.clearFront(); this.cleared++; g.sfx.clear(); g.vibrate(35);
      g.fx.burst(to.x + to.w / 2, to.y + to.h * 0.6, 18);
      this.board.onTriple(); g.daily.bump('triples'); if (BAGS.has(id)) g.daily.bump('bags', 3);
      if (this.finger >= 0) { this.finger = -1; g.store.set('tut', true); g.platform.track('tutorial_done', {}); }
    }
    if (this.board.remaining() === 0) this.end(true);
  }
  end(win) {
    if (this.over) return; this.over = true;
    const g = this.game;
    g.platform.track(win ? 'level_clear' : 'level_fail', { lv: this.lv + 1, time: Math.round(this.timeLeft) });
    if (win) { g.sfx.win(); g.daily.bump('clears'); }
    setTimeout(() => g.go(new ResultScene(g, this, win)), win ? 700 : 300);
  }
  draw(g) {
    const game = this.game; game.drawBg(g, 0.45);
    text(g, `${game.i18n.t('level')} ${this.lv + 1}`, 40, 80, 40, '#6B4E45', 'left', true);
    if (this.cfg.time) {
      const r = this.timeLeft / this.cfg.time, bar = game.assets.get('ui_bar.png');
      g.fillStyle = 'rgba(255,255,255,.7)'; roundRect(g, 230, 62, 330, 36, 18); g.fill();
      g.fillStyle = r < 0.2 ? '#FF8FA3' : '#CDB7E9'; roundRect(g, 234, 66, Math.max(28, 322 * r), 28, 14); g.fill();
      if (bar) g.drawImage(bar, 196, 58, 48, 44);
      text(g, `${Math.ceil(this.timeLeft)}`, 395, 81, 24, '#6B4E45', 'center', true);
    }
    const total = this.cfg.kinds * 3, done = total - this.board.remaining();
    text(g, `${game.i18n.t('collect')} ${Math.floor(done / 3)}/${this.cfg.kinds}`, 40, 150, 28, '#8A6A60', 'left', true);
    const cub = game.assets.get('cubby.png'), canDrop = this.sel || (this.drag && this.drag.moved);
    for (const c of this.board.cubbies) {
      const s = 1 + c.pop * 0.08, cx = c.x + c.w / 2, cy = c.y + c.h / 2;
      g.save(); g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy);
      if (cub) g.drawImage(cub, c.x - 10, c.y - 10, c.w + 20, c.h + 24);
      else { g.fillStyle = '#F6C9D0'; roundRect(g, c.x, c.y, c.w, c.h, 30); g.fill(); }
      if (canDrop && c.freeSlot() >= 0) { g.fillStyle = 'rgba(205,183,233,.35)'; roundRect(g, c.x + 4, c.y + 4, c.w - 8, c.h - 8, 22); g.fill(); }
      this.drawCubbyItems(g, c);
      g.restore();
      if (this.hint && this.hint.to === c) { g.strokeStyle = '#E3C58E'; g.lineWidth = 6; roundRect(g, c.x - 6, c.y - 6, c.w + 12, c.h + 16, 24); g.stroke(); }
    }
    if (this.drag && this.drag.moved) fitImg(g, game.assets.get(this.drag.item.id + '.png'), this.drag.x, this.drag.y + 40, 96, 110);
    game.fx.draw(g);
    if (this.finger >= 0) this.drawFinger(g);
    if (this.intro && this.introT > 0) this.banner(g, game.i18n.t(this.intro), '#6B4E45');
    else if (this.msg) this.banner(g, this.msg, '#C0566B');
    this.drawButtons(g);
  }
  banner(g, s, color) { g.fillStyle = 'rgba(255,255,255,.93)'; roundRect(g, 40, 1060, 670, 70, 35); g.fill(); text(g, s, W / 2, 1096, 24, color, 'center', true, 640); }
  drawCubbyItems(g, c) {
    const game = this.game;
    const back = c.layers[1];
    if (back && c.usable) back.forEach((it, k) => { if (!it) return; const p = c.slotPos(k); fitImg(g, game.assets.get(it.id + '.png'), p.x, p.y - 30, 58, 66, 0.5); });
    if (c.wrap) { // 미개봉 상자: 내용물 실루엣만 보임
      c.front.forEach((it, k) => { if (!it) return; const p = c.slotPos(k); g.save(); g.filter = 'brightness(0) opacity(0.25)'; fitImg(g, game.assets.get(it.id + '.png'), p.x, p.y, 70, 90); g.restore(); });
      fitImg(g, game.assets.get('giftbox.png'), c.x + c.w / 2, c.y + c.h - 4, 130, 120);
      return;
    }
    c.front.forEach((it, k) => {
      if (!it || (this.drag && this.drag.moved && this.drag.item === it)) return;
      const p = c.slotPos(k), hl = this.hint && this.hint.item === it, sel = this.sel && this.sel.item === it;
      if (hl || sel) { g.fillStyle = sel ? 'rgba(205,183,233,.75)' : 'rgba(227,197,142,.55)'; g.beginPath(); g.ellipse(p.x, p.y - 44, 46, 56, 0, 0, Math.PI * 2); g.fill(); }
      const lift = sel ? -14 : hl ? -6 * Math.abs(Math.sin(Date.now() / 150)) : 0;
      fitImg(g, game.assets.get(it.id + '.png'), p.x, p.y + lift, 78, 100, c.lock ? 0.45 : 1);
    });
    if (c.lock) { g.fillStyle = 'rgba(107,78,69,.18)'; roundRect(g, c.x, c.y, c.w, c.h, 26); g.fill(); padlock(g, c.x + c.w / 2, c.y + c.h / 2, c.lock); }
    if (c.layers.length > 1) { g.fillStyle = 'rgba(107,78,69,.75)'; roundRect(g, c.x + c.w - 46, c.y + 4, 40, 28, 14); g.fill(); text(g, `+${c.layers.length - 1}`, c.x + c.w - 26, c.y + 19, 18, '#fff', 'center', true); }
  }
  drawFinger(g) {
    const mv = this.board.findMove(); if (!mv) return;
    const a = mv.from.slotPos(mv.s), b = mv.to.slotPos(mv.to.freeSlot() < 0 ? 0 : mv.to.freeSlot());
    const t = (Date.now() / 1400) % 1, k = t < 0.15 ? 0 : t > 0.85 ? 1 : (t - 0.15) / 0.7;
    const x = a.x + (b.x - a.x) * k, y = a.y - 40 + (b.y - a.y) * k;
    g.fillStyle = 'rgba(255,255,255,.92)'; roundRect(g, 40, 960, 670, 80, 40); g.fill();
    text(g, this.game.i18n.t(this.finger === 0 ? 'drag' : 'tut'), W / 2, 1000, 24, '#6B4E45', 'center', true, 640);
    g.font = '64px serif'; g.textAlign = 'center'; g.fillText('👆', x + 10, y + 40);
  }
}

class ResultScene extends Scene {
  constructor(game, play, win) { super(game); this.play = play; this.win = win; }
  enter() {
    const g = this.game, lv = this.play.lv;
    this.gain = 0; this.doubled = false;
    if (this.win) {
      this.gain = g.econ.clearReward(lv);
      g.econ.earn(this.gain, 'clear'); g.sfx.coin();
      g.store.get('first')[lv] = 1;
      if (g.store.get('lv') === lv) g.store.set('lv', lv + 1); else g.store.flush();
      g.retry = 0;
      // 3단계 첫 클리어: 갖고 싶은 소장품 고르기 → 내일 택배
      this.parcelTime = lv === 2 && !g.store.get('parcel');
      const nextScene = () => this.parcelTime ? new ParcelScene(g, 'pick') : new PlayScene(g, lv + 1);
      this.buttons = [
        new Button(150, 940, 450, 110, () => g.i18n.t('double'), () => g.ads.show('double', () => { g.econ.earn(this.gain, 'double'); this.doubled = true; this.buttons[0].hidden = true; g.sfx.coin(); g.fx.burst(W / 2, 400, 30); }), { size: 34 }),
        new Button(175, 1070, 400, 100, () => g.i18n.t('next'), () => g.go(nextScene()), { skin: 'ui_btn_lilac.png', color: '#fff', size: 34 }),
        new Button(225, 1190, 300, 80, () => g.i18n.t('share'), () => { g.platform.share(g.i18n.t('title')); g.platform.track('share', { lv: lv + 1 }); }, { skin: 'ui_btn_lilac.png', color: '#fff', size: 26 }),
      ];
    } else {
      this.buttons = [
        new Button(175, 900, 400, 110, () => g.i18n.t('more'), () => g.ads.show('revive', () => { this.play.over = false; this.play.timeLeft += 30; g.scene = this.play; }), { size: 32 }),
        new Button(225, 1040, 300, 92, () => g.i18n.t('retry'), () => { g.retry = (g.retry || 0) + 1; g.go(new PlayScene(g, lv)); }, { skin: 'ui_btn_lilac.png', color: '#fff', size: 30 }),
        new Button(225, 1150, 300, 80, () => g.i18n.t('home'), () => g.go(new TitleScene(g)), { skin: 'ui_btn_lilac.png', color: '#fff', size: 26 }),
      ];
    }
    this.t = 0; if (this.win) g.fx.burst(W / 2, 420, 40);
  }
  update(dt) { this.t += dt; this.tickButtons(dt); this.game.fx.update(dt); }
  draw(g) {
    const game = this.game; game.drawBg(g, 0.55);
    const panel = game.assets.get('ui_panel.png');
    if (panel) g.drawImage(panel, 75, 180, 600, 720); else { g.fillStyle = '#FFF4E8'; roundRect(g, 75, 180, 600, 720, 50); g.fill(); }
    text(g, game.i18n.t(this.win ? 'win' : 'lose'), W / 2, 290, 56, this.win ? '#6B4E45' : '#C0566B', 'center', true);
    if (this.win) {
      const ci = game.assets.get('ui_coin.png'); if (ci) g.drawImage(ci, 260, 360, 60, 60);
      text(g, `+${this.gain * (this.doubled ? 2 : 1)}`, 335, 392, 48, '#6B4E45', 'left', true);
      // 지금 코인으로 살 수 있는 다음 목표를 보여 줌 (코인의 쓸모를 매 판 상기)
      const goal = this.nextGoal();
      if (goal) {
        fitImg(g, game.assets.get(goal.id + '.png'), W / 2, 740, 220, 230);
        const ok = game.econ.coins >= goal.price;
        text(g, ok ? game.i18n.t('canBuy') : `${game.econ.coins} / ${goal.price}`, W / 2, 790, 30, ok ? '#C08A50' : '#8A6A60', 'center', true);
        g.fillStyle = '#F6C9D0'; roundRect(g, 200, 820, 350, 20, 10); g.fill();
        g.fillStyle = '#E3C58E'; roundRect(g, 200, 820, Math.max(20, 350 * Math.min(1, game.econ.coins / goal.price)), 20, 10); g.fill();
      }
    } else {
      fitImg(g, game.assets.get('shopbag_open.png'), W / 2, 760, 300, 300, 0.9);
    }
    game.fx.draw(g);
    this.drawButtons(g);
  }
  nextGoal() {
    const s = this.game.store, tier = s.get('tier');
    const d = DECOR.find(v => !s.get('decor').includes(v.id) && v.tier <= tier);
    const p = PREMIUM.find(v => !s.get('coll').includes(v.id));
    return [d, p].filter(Boolean).sort((a, b) => a.price - b.price)[0] || null;
  }
}

// 드레스룸: 위는 방(옷장 단계 그림 + 놓은 소품 + 진열한 소장품), 아래는 상점
class ClosetScene extends Scene {
  enter() {
    const g = this.game; this.tab = 'tabDecor'; this.page = 0; this.t = 0;
    const tabs = ['tabDecor', 'tabPrem', 'tabRoom'];
    this.buttons = [this.backBtn()].concat(tabs.map((k, i) => new Button(20 + i * 240, 1010, 230, 70, () => g.i18n.t(k), () => { this.tab = k; this.page = 0; },
      { skin: 'ui_btn_lilac.png', size: 26, color: '#fff' })));
    this.buttons.push(new Button(20, 1280, 90, 50, '‹', () => { this.page = Math.max(0, this.page - 1); }, { skin: 'ui_btn_lilac.png', size: 30, color: '#fff' }));
    this.buttons.push(new Button(640, 1280, 90, 50, '›', () => { this.page = Math.min(this.pages() - 1, this.page + 1); }, { skin: 'ui_btn_lilac.png', size: 30, color: '#fff' }));
    this.checkSets();
  }
  checkSets() { const st = this.game.econ.newSets()[0]; if (st) { this.game.econ.completeSet(st); this.game.go(new MagazineScene(this.game, st)); } }
  list() {
    if (this.tab === 'tabDecor') return DECOR.map(d => ({ d, kind: 'decor' }));
    if (this.tab === 'tabPrem') return PREMIUM.map(d => ({ d, kind: 'prem' }));
    return TIERS.map((d, i) => ({ d, kind: 'tier', i }));
  }
  pages() { return Math.max(1, Math.ceil(this.list().length / 4)); }
  cards() { return this.list().slice(this.page * 4, this.page * 4 + 4).map((v, k) => Object.assign(v, { x: 20 + k * 180, y: 1095, w: 170, h: 175 })); }
  onDown(x, y) {
    if (super.onDown(x, y)) return;
    const c = this.cards().find(v => x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h);
    if (c) this.tapCard(c);
  }
  tapCard(c) {
    const g = this.game, s = g.store;
    if (c.kind === 'tier') {
      if (c.i + 1 !== s.get('tier') + 1) return;
      if (g.econ.upgradeTier()) { g.toast(g.i18n.t('tierUp')); g.sfx.win(); g.fx.burst(W / 2, 500, 40); }
      return;
    }
    const list = c.kind === 'decor' ? 'decor' : 'coll';
    if (s.get(list).includes(c.d.id)) { // 가진 것은 눌러서 놓기/치우기
      const hide = s.get('hide'); s.set('hide', hide.includes(c.d.id) ? hide.filter(v => v !== c.d.id) : hide.concat(c.d.id)); return;
    }
    const ok = c.kind === 'decor' ? g.econ.buyDecor(c.d) : g.econ.buyPrem(c.d);
    if (ok) { g.toast(g.i18n.t('bought')); g.sfx.coin(); const a = c.d.at || [W / 2, 700]; g.fx.burst(a[0], a[1] - 60, 30); this.checkSets(); }
  }
  update(dt) { this.t += dt; this.tickButtons(dt); this.game.fx.update(dt); }
  draw(g) {
    const game = this.game;
    g.fillStyle = '#FBE9EE'; g.fillRect(0, 0, W, H);
    ClosetScene.drawRoom(g, game, 0, 0, W, 1000);
    this.coinBar(g);
    g.fillStyle = 'rgba(255,255,255,.8)'; roundRect(g, 30, 120, 170, 44, 22); g.fill(); text(g, game.i18n.t('tierName', game.store.get('tier')), 115, 143, 22, '#6B4E45', 'center', true, 160);
    this.drawShop(g);
    game.fx.draw(g);
    this.drawButtons(g);
    const tabs = ['tabDecor', 'tabPrem', 'tabRoom'], i = tabs.indexOf(this.tab);
    g.strokeStyle = '#E3C58E'; g.lineWidth = 5; roundRect(g, 20 + i * 240, 1010, 230, 70, 35); g.stroke();
    text(g, `${this.page + 1}/${this.pages()}`, W / 2, 1305, 22, '#8A6A60', 'center', true);
  }
  // 방 그리기(화보에서도 재사용)
  static drawRoom(g, game, x, y, w, h) {
    const s = game.store, hide = s.get('hide'), tier = s.get('tier');
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    coverImg(g, game.assets.get(TIERS[tier - 1].img), x, y, w, h, 0.55);
    g.translate(x, y); g.scale(w / W, h / 1000);
    const own = DECOR.filter(d => s.get('decor').includes(d.id) && !hide.includes(d.id) && d.skipTier !== tier).sort((a, b) => a.z - b.z);
    const draw = d => { const a = (d.atTier && d.atTier[tier]) || d.at; fitImg(g, game.assets.get(d.id + '.png'), a[0], a[1], a[2], a[3]); };
    own.filter(d => d.z < 2).forEach(draw);
    const shelf = SHELF[tier];
    PREMIUM.filter(p => s.get('coll').includes(p.id) && !hide.includes(p.id)).slice(0, shelf.at.length).forEach((p, k) => {
      const at = shelf.at[k]; fitImg(g, game.assets.get(p.id + '.png'), at[0], at[1], shelf.size[0], shelf.size[1]);
    });
    own.filter(d => d.z >= 2).forEach(draw);
    g.restore();
  }
  drawShop(g) {
    const game = this.game, s = game.store;
    g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, 1000, W, 334);
    for (const c of this.cards()) {
      g.fillStyle = '#FFF4E8'; roundRect(g, c.x, c.y, c.w, c.h, 22); g.fill();
      if (c.kind === 'tier') {
        const img = game.assets.get(c.d.img), cur = s.get('tier');
        if (img) { g.save(); roundRect(g, c.x + 10, c.y + 8, c.w - 20, 110, 16); g.clip(); coverImg(g, img, c.x + 10, c.y + 8, c.w - 20, 110); g.restore(); }
        const label = c.i + 1 <= cur ? game.i18n.t('owned') : c.i + 1 === cur + 1 ? `${c.d.price}` : game.i18n.t('tierName', c.i + 1);
        this.priceTag(g, c, label, c.i + 1 === cur + 1);
        continue;
      }
      const list = c.kind === 'decor' ? 'decor' : 'coll', has = s.get(list).includes(c.d.id), locked = c.kind === 'decor' && c.d.tier > s.get('tier');
      g.save(); if (locked) g.filter = 'grayscale(1) opacity(.5)';
      fitImg(g, game.assets.get(c.d.id + '.png'), c.x + c.w / 2, c.y + 120, 130, 108);
      g.restore();
      const label = has ? game.i18n.t(s.get('hide').includes(c.d.id) ? 'hidden' : 'placed') : locked ? game.i18n.t('needTier', c.d.tier) : `${c.d.price}`;
      this.priceTag(g, c, label, !has && !locked);
    }
  }
  priceTag(g, c, label, coin) {
    const game = this.game;
    if (coin) { const ci = game.assets.get('ui_coin.png'); if (ci) g.drawImage(ci, c.x + 22, c.y + 132, 32, 32); }
    text(g, label, c.x + c.w / 2 + (coin ? 16 : 0), c.y + 149, coin ? 24 : 20, '#6B4E45', 'center', true, c.w - 50);
  }
}

// 스타일 컬렉션 완성 화보 (글자는 코드로 합성 → 언어별로 자동)
class MagazineScene extends Scene {
  constructor(game, st) { super(game); this.st = st; }
  enter() {
    const g = this.game; this.t = 0; g.sfx.win(); g.fx.burst(W / 2, 500, 50);
    this.buttons = [
      new Button(80, 1180, 280, 90, () => g.i18n.t('share'), () => { g.platform.share(`${g.i18n.t('title')} · ${g.i18n.t(this.st.key)}`); g.platform.track('share', { set: this.st.key }); }, { size: 30 }),
      new Button(390, 1180, 280, 90, () => g.i18n.t('closet'), () => g.go(new ClosetScene(g)), { skin: 'ui_btn_lilac.png', color: '#fff', size: 28 }),
    ];
  }
  update(dt) { this.t += dt; this.tickButtons(dt); this.game.fx.update(dt); }
  draw(g) {
    const game = this.game;
    g.fillStyle = this.st.bgTint; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; roundRect(g, 60, 60, 630, 1080, 20); g.fill();
    ClosetScene.drawRoom(g, game, 80, 180, 590, 700);
    text(g, game.i18n.t('magazine'), W / 2, 125, 64, '#6B4E45', 'center', true);
    text(g, game.i18n.t('coverLine'), W / 2, 920, 30, '#C08A50', 'center', true);
    text(g, game.i18n.t(this.st.key), W / 2, 975, 46, '#6B4E45', 'center', true);
    this.st.items.forEach((id, k) => fitImg(g, game.assets.get(id + '.png'), 200 + k * 175, 1130, 140, 95));
    text(g, `+${this.st.bonus}`, W / 2, 1030, 30, '#C08A50', 'center', true);
    game.fx.draw(g);
    this.drawButtons(g);
  }
}

class DailyScene extends Scene {
  enter() {
    const g = this.game;
    this.buttons = [
      this.backBtn(),
      new Button(225, 470, 300, 90, () => g.i18n.t(g.daily.loginReady() ? 'claim' : 'claimed'), () => { const n = g.daily.claimLogin(); if (n) { g.toast(`+${n}`); g.sfx.coin(); g.fx.burst(W / 2, 400, 30); } }),
      new Button(225, 1080, 300, 90, () => g.i18n.t(g.store.get('day').claimed ? 'claimed' : 'claim'), () => { if (g.daily.claim()) { g.toast(`+${REWARD.daily}`); g.sfx.coin(); g.fx.burst(W / 2, 1000, 30); } }),
    ];
  }
  update(dt) { this.tickButtons(dt); this.game.fx.update(dt); }
  draw(g) {
    const game = this.game, d = game.daily; game.drawBg(g, 0.6);
    this.coinBar(g);
    text(g, game.i18n.t('daily'), W / 2, 170, 50, '#6B4E45', 'center', true);
    const idx = d.loginIndex();
    REWARD.login.forEach((n, k) => {
      const x = 40 + k * 97, got = k < idx || (k === idx && !d.loginReady());
      g.fillStyle = got ? '#E3C58E' : k === idx ? '#FFE3EA' : 'rgba(255,255,255,.85)'; roundRect(g, x, 250, 86, 170, 18); g.fill();
      text(g, game.i18n.t('login', k + 1), x + 43, 280, 17, '#6B4E45', 'center', true, 80);
      const ci = game.assets.get('ui_coin.png'); if (ci) g.drawImage(ci, x + 21, 305, 44, 44);
      text(g, String(n), x + 43, 385, 24, '#6B4E45', 'center', true);
    });
    text(g, game.i18n.t('missions'), W / 2, 640, 28, '#6B4E45', 'center', true, 680);
    d.missions().forEach((v, k) => {
      const y = 690 + k * 120, ok = v.have >= v.m.need;
      g.fillStyle = ok ? '#FFE3EA' : 'rgba(255,255,255,.88)'; roundRect(g, 60, y, 630, 100, 24); g.fill();
      text(g, game.i18n.t(v.m.key), 90, y + 34, 26, '#6B4E45', 'left', true, 440);
      g.fillStyle = '#F6C9D0'; roundRect(g, 90, y + 62, 420, 18, 9); g.fill();
      g.fillStyle = '#E3C58E'; roundRect(g, 90, y + 62, Math.max(18, 420 * v.have / v.m.need), 18, 9); g.fill();
      text(g, ok ? '✓' : `${v.have}/${v.m.need}`, 640, y + 50, 30, ok ? '#C08A50' : '#8A6A60', 'right', true);
    });
    game.fx.draw(g);
    this.drawButtons(g);
  }
}

class ParcelScene extends Scene {
  constructor(game, mode) { super(game); this.mode = mode; }
  enter() {
    const g = this.game; this.t = 0;
    if (this.mode === 'pick') {
      this.choices = PREMIUM.filter(p => !g.store.get('coll').includes(p.id)).slice(0, 3);
      this.buttons = this.choices.map((p, k) => new Button(40 + k * 230, 900, 210, 90, () => g.i18n.t('pickThis'), () => {
        g.daily.orderParcel(p.id); g.toast(g.i18n.t('parcelSub')); g.go(new TitleScene(g));
      }, { size: 30 }));
    } else {
      this.got = null;
      this.buttons = [new Button(175, 1000, 400, 110, () => g.i18n.t(this.got ? 'closet' : 'open'), () => {
        if (!this.got) { this.got = g.daily.openParcel(); g.sfx.win(); g.fx.burst(W / 2, 560, 60); } else g.go(new ClosetScene(g));
      })];
    }
  }
  update(dt) { this.t += dt; this.tickButtons(dt); this.game.fx.update(dt); }
  draw(g) {
    const game = this.game; game.drawBg(g, 0.6);
    if (this.mode === 'pick') {
      text(g, game.i18n.t('parcelPick'), W / 2, 300, 34, '#6B4E45', 'center', true, 680);
      text(g, game.i18n.t('parcelSub'), W / 2, 360, 28, '#C08A50', 'center', true);
      this.choices.forEach((p, k) => {
        const x = 40 + k * 230; g.fillStyle = 'rgba(255,255,255,.9)'; roundRect(g, x, 480, 210, 390, 30); g.fill();
        fitImg(g, game.assets.get(p.id + '.png'), x + 105, 820, 180, 300);
      });
    } else if (!this.got) {
      const s = 1 + Math.sin(this.t * 6) * 0.04;
      fitImg(g, game.assets.get('delivery.png'), W / 2, 760, 380 * s, 380 * s);
      text(g, game.i18n.t('parcelReady'), W / 2, 300, 34, '#6B4E45', 'center', true, 680);
    } else {
      const badge = game.assets.get('ui_badge.png'); if (badge) g.drawImage(badge, W / 2 - 170, 380, 340, 380);
      fitImg(g, game.assets.get(this.got + '.png'), W / 2, 720, 240, 270);
      text(g, game.i18n.t('parcelOpen'), W / 2, 300, 30, '#6B4E45', 'center', true, 680);
    }
    game.fx.draw(g);
    this.drawButtons(g);
  }
}

class SettingsScene extends Scene {
  enter() {
    const g = this.game, s = g.store, label = { music: 'music', sfx: 'sound', vib: 'vib' }, onOff = k => `${g.i18n.t(label[k])} · ${g.i18n.t(s.get(k) ? 'on' : 'off')}`;
    const row = (i, label, tap) => new Button(125, 220 + i * 125, 500, 100, label, tap, { skin: 'ui_btn_lilac.png', size: 30, color: '#fff' });
    this.armed = 0;
    this.buttons = [
      this.backBtn(),
      row(0, () => onOff('music'), () => g.music.toggle()),
      row(1, () => onOff('sfx'), () => s.set('sfx', !s.get('sfx'))),
      row(2, () => onOff('vib'), () => s.set('vib', !s.get('vib'))),
      row(3, () => `${g.i18n.t('language')} · ${g.i18n.t('lang')}`, () => { g.i18n.toggle(); s.set('lang', g.i18n.lang); }),
      row(4, () => g.i18n.t('privacy'), () => g.go(new PrivacyScene(g))),
      row(5, () => g.i18n.t(this.armed > 0 ? 'resetConfirm' : 'reset'), () => {
        if (this.armed > 0) { s.reset(); g.daily.ensure(); this.armed = 0; g.toast(g.i18n.t('resetDone')); } else this.armed = 3;
      }),
    ];
  }
  update(dt) { this.tickButtons(dt); this.armed = Math.max(0, this.armed - dt); }
  draw(g) {
    const game = this.game; game.drawBg(g, 0.65);
    text(g, game.i18n.t('settings'), W / 2, 150, 50, '#6B4E45', 'center', true);
    this.drawButtons(g);
    text(g, `${game.i18n.t('ver')} ${BUILD}`, W / 2, 1300, 20, '#B08A80', 'center');
  }
}

class PrivacyScene extends Scene {
  enter() { const g = this.game; this.buttons = [new Button(225, 1150, 300, 92, () => g.i18n.t('back'), () => g.go(new SettingsScene(g)), { skin: 'ui_btn_lilac.png', color: '#fff', size: 30 })]; }
  draw(g) {
    const game = this.game; game.drawBg(g, 0.8);
    text(g, game.i18n.t('privacy'), W / 2, 150, 44, '#6B4E45', 'center', true);
    TXT.privacyBody[game.i18n.lang === 'zh' ? 1 : 0].forEach((s, i) => text(g, s, 70, 280 + i * 70, 25, '#6B4E45', 'left', false, 620));
    this.drawButtons(g);
  }
}

// ───────── 게임 (루프 · 화면 맞춤 · 입력) ─────────
class Game {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.platform = new window.Platform();
    this.store = new Store(this.platform);
    this.i18n = new I18n(this.store.get('lang') || this.platform.lang());
    this.sfx = new Sfx(this.store);
    this.music = new Music(this.store, this.sfx);
    this.ads = new Ads(this.platform, this);
    this.econ = new Economy(this);
    this.daily = new Daily(this);
    this.fx = new FxPool(160);
    this.assets = new Assets(['bg.jpg', 'icon.png', 'cubby.png', 'ui_panel.png', 'ui_btn_gold.png', 'ui_btn_lilac.png', 'ui_close.png', 'ui_coin.png', 'ui_bar.png', 'ui_badge.png', 'ui_camera.png', 'shopbag_open.png', 'delivery.png']
      .concat(ITEMS.map(i => i + '.png'), PREMIUM.map(p => p.id + '.png'), DECOR.map(d => d.id + '.png'), TIERS.map(t => t.img)));
    this.paused = false; this.toastMsg = null; this.drawErrors = 0;
    this.scene = new LoadingScene(this);
    this.fit(); window.addEventListener('resize', () => this.fit());
    this.bindInput();
    this.platform.onHide(() => { this.paused = true; this.music.paused = true; this.store.flush(); this.platform.track('app_hide', {}); });
    this.platform.onShow(() => { this.paused = false; this.music.paused = false; this.daily.ensure(); });
    this.assets.load(() => this.go(new TitleScene(this)));
    this.last = performance.now(); requestAnimationFrame(t => this.loop(t));
    if (DEBUG) this.exposeDebug();
  }
  vibrate(ms) { if (this.store.get('vib')) this.platform.vibrate(ms); }
  fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), vw = window.innerWidth, vh = window.innerHeight;
    const s = Math.min(vw / W, vh / H); this.scale = s;
    this.c.style.width = W * s + 'px'; this.c.style.height = H * s + 'px';
    this.c.width = Math.round(W * s * dpr); this.c.height = Math.round(H * s * dpr); this.ratio = s * dpr;
  }
  toLogical(e) { const r = this.c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  bindInput() {
    const c = this.c;
    c.addEventListener('pointerdown', e => { this.sfx.kick(); this.music.start(); const p = this.toLogical(e); c.setPointerCapture && c.setPointerCapture(e.pointerId); if (!this.ads.showing) this.scene.onDown(p.x, p.y); });
    c.addEventListener('pointermove', e => { const p = this.toLogical(e); this.scene.onMove(p.x, p.y); });
    c.addEventListener('pointerup', e => { const p = this.toLogical(e); this.scene.onUp(p.x, p.y); });
    c.addEventListener('pointercancel', () => this.scene.onUp(-999, -999));
  }
  go(scene) { this.scene = scene; scene.enter(); }
  toast(msg) { this.toastMsg = msg; this.toastT = 2; }
  drawBg(g, veil) {
    const bg = this.assets.get('bg.jpg');
    if (bg) g.drawImage(bg, 0, 0, W, H); else { g.fillStyle = '#F6C9D0'; g.fillRect(0, 0, W, H); }
    g.fillStyle = `rgba(255,244,232,${veil})`; g.fillRect(0, 0, W, H);
  }
  loop(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    try { this.scene.update(dt); } catch (e) { this.reportErr(e); }
    const g = this.g; g.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    try {
      this.scene.draw(g);
      if (this.ads.showing) { g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, 0, W, H); text(g, this.i18n.t('adTest'), W / 2, H / 2, 36, '#fff', 'center', true); }
      if (this.toastT > 0) { this.toastT -= dt; g.fillStyle = 'rgba(0,0,0,.7)'; roundRect(g, 100, 600, 550, 80, 40); g.fill(); text(g, this.toastMsg, W / 2, 640, 28, '#fff', 'center', true, 520); }
    } catch (e) { this.reportErr(e); }
    requestAnimationFrame(n => this.loop(n));
  }
  reportErr(e) { this.drawErrors++; if (this.drawErrors < 5) { console.error(e); this.platform.track('draw_error', { msg: String(e && e.message) }); } }
  exposeDebug() {
    window.__bepaDebug = {
      game: this,
      level: n => this.go(new PlayScene(this, n)),
      scene: name => this.go(new ({ Title: TitleScene, Closet: ClosetScene, Daily: DailyScene, Settings: SettingsScene, Privacy: PrivacyScene })[name](this)),
      parcel: mode => this.go(new ParcelScene(this, mode)),
      magazine: k => this.go(new MagazineScene(this, SETS[k || 0])),
      coins: n => this.store.set('coins', n),
      win: () => this.scene.end && this.scene.end(true),
      step: () => { const s = this.scene, m = s.board && s.board.findMove(); if (!m) return false; m.from.take(m.s); m.to.put(m.item); s.board.lastMove = m; s.afterMove(m.to); return true; },
      solve: (max = 3000) => {
        const s = this.scene; let k = 0, sh = 0, best = 1e9, still = 0;
        while (s.board && s.board.remaining() > 0 && k++ < max) {
          s.board.relieve();
          const r = s.board.remaining(); if (r < best) { best = r; still = 0; } else still++;
          if (s.board.stuck() || still > 40) { s.board.reshuffle(); sh++; still = 0; }
          if (!window.__bepaDebug.step()) { if (!s.board.relieve()) { s.board.reshuffle(); sh++; } }
        }
        return { moves: k, shuffles: sh, left: s.board ? s.board.remaining() : -1 };
      },
    };
  }
}

window.addEventListener('load', () => { window.__game = new Game(document.getElementById('c')); });
