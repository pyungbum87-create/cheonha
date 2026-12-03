// 꿈의 드레스룸 (My Dream Closet) — 정리 퍼즐 시험판
// 구조: Platform(어댑터) · I18n · Store · Sfx · Assets · Ads · Board/Cubby/Item · Scene(장면별 클래스) · Game(루프)
'use strict';
const BUILD = '1203-1015';
const W = 750, H = 1334;
const AD_UNIT = ''; // 보상형 광고 ID (출시 때 입력)
const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
window.__bepaLog = [];

// ───────── 데이터 표 (밸런스 값은 코드 밖 표로) ─────────
const ITEMS = ['tote', 'purplebag', 'quiltedbag', 'bucketbag', 'clutch', 'backpack', 'heels', 'sneakers', 'boots', 'flats', 'sandals', 'loafers',
  'sweater', 'blouse', 'denim', 'dress', 'perfume_r', 'perfume_t', 'lipstick', 'compact', 'sunglasses', 'scarf', 'hat', 'jewelbox',
  'pearls', 'ringbox', 'watch', 'earrings', 'shopbag', 'giftbox'];
const PREMIUM = ['p_crystalbag', 'p_clutch', 'p_slipper', 'p_perfume', 'p_tiara', 'p_watch', 'p_gloves', 'p_hat'];
const LEVELS = [ // 칸 수, 물건 종류 수, 층 수, 제한 시간(초, 0=없음)
  { cub: 4, kinds: 3, layers: 1, time: 0 },
  { cub: 6, kinds: 5, layers: 1, time: 90 },
  { cub: 6, kinds: 8, layers: 2, time: 120 },
  { cub: 9, kinds: 11, layers: 2, time: 150 },
  { cub: 9, kinds: 14, layers: 2, time: 170 },
  { cub: 12, kinds: 18, layers: 2, time: 200 },
  { cub: 12, kinds: 22, layers: 3, time: 230 },
  { cub: 12, kinds: 26, layers: 3, time: 260 },
];
const levelCfg = n => {
  if (n < LEVELS.length) return LEVELS[n];
  const k = Math.min(ITEMS.length, 26 + Math.floor((n - LEVELS.length) / 2));
  return { cub: 12, kinds: k, layers: 3, time: 250 + k * 2 };
};

// ───────── 언어 ─────────
const TXT = {
  title: ['꿈의 드레스룸', '梦想衣帽间'], sub: ['쇼핑백을 열고, 나만의 드레스룸을 채우세요', '拆开购物袋，填满属于你的衣帽间'],
  play: ['정리 시작', '开始整理'], level: ['단계', '关卡'], closet: ['내 드레스룸', '我的衣帽间'],
  hint: ['힌트', '提示'], shuffle: ['다시 놓기', '重新摆放'], ad: ['광고', '广告'],
  win: ['정리 완료!', '整理完成！'], lose: ['시간이 다 됐어요', '时间到了'], next: ['다음 단계', '下一关'],
  retry: ['다시 하기', '再来一次'], more: ['+30초 (광고)', '+30秒（广告）'], newItem: ['새 컬렉션 도착!', '新收藏到货！'],
  share: ['자랑하기', '分享'], back: ['돌아가기', '返回'], coins: ['코인', '金币'],
  tut: ['같은 물건 3개를 한 칸에 모으면 정리돼요', '把3个相同物品放进同一格就会整理好'],
  drag: ['물건을 끌어서 빈 자리로 옮기세요', '拖动物品放到空位上'], stuck: ['자리가 없어요! 다시 놓기를 써 보세요', '没有空位了！试试重新摆放'],
  locked: ['?', '?'], adTest: ['광고 테스트 중…', '广告测试中…'], adFail: ['광고를 불러오지 못했어요', '广告加载失败'],
  loading: ['드레스룸 준비 중', '衣帽间准备中'], slow: ['인터넷이 느려 시간이 걸리고 있어요', '网络较慢，请稍候'],
  failLoad: ['그림을 못 불러왔어요. 새로고침 해 주세요', '图片加载失败，请刷新'], lang: ['中文', '한국어'],
  sound: ['효과음', '音效'], on: ['켜짐', '开'], off: ['꺼짐', '关'], paused: ['일시정지', '已暂停'], resume: ['계속하기', '继续'],
  collect: ['수집', '收藏'], ver: ['버전', '版本'],
  health: ['抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。', '适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。'],
};

class I18n {
  constructor(lang) { this.lang = lang; }
  t(key) { const v = TXT[key]; return v ? v[this.lang === 'zh' ? 1 : 0] : key; }
  toggle() { this.lang = this.lang === 'zh' ? 'ko' : 'zh'; }
}

// ───────── 저장 ─────────
class Store {
  constructor(platform) {
    this.p = platform;
    const def = { lv: 0, coins: 0, coll: [], lang: null, sfx: true, tut: false, best: {} };
    this.data = Object.assign(def, platform.load() || {});
  }
  get(k) { return this.data[k]; }
  set(k, v) { this.data[k] = v; this.flush(); }
  flush() { this.p.save(this.data); }
}

// ───────── 효과음 (파일 없이 합성) ─────────
class Sfx {
  constructor(store) { this.store = store; this.ctx = null; }
  kick() { if (this.ctx) return; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } }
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
  constructor(i, x, y, w, h) { this.i = i; this.x = x; this.y = y; this.w = w; this.h = h; this.layers = [[null, null, null]]; this.pop = 0; }
  get front() { return this.layers[0]; }
  slotPos(s) { return { x: this.x + this.w * (0.2 + s * 0.3), y: this.y + this.h * 0.84 }; }
  hit(px, py) { return px >= this.x && px <= this.x + this.w && py >= this.y - 20 && py <= this.y + this.h; }
  slotAt(px) { return Math.max(0, Math.min(2, Math.floor((px - this.x) / (this.w / 3)))); }
  freeSlot() { return this.front.indexOf(null); }
  take(s) { const it = this.front[s]; this.front[s] = null; this.advance(); return it; }
  put(item, s = this.freeSlot()) { if (s < 0 || this.front[s]) s = this.freeSlot(); if (s < 0) return false; this.front[s] = item; return true; }
  tripleId() { const f = this.front; return f[0] && f[0].same(f[1]) && f[0].same(f[2]) ? f[0].id : null; }
  clearFront() { this.front.fill(null); this.pop = 1; this.advance(); }
  advance() { if (this.front.every(v => !v) && this.layers.length > 1) this.layers.shift(); }
  count() { return this.layers.reduce((a, l) => a + l.filter(Boolean).length, 0); }
}

class Board {
  constructor(cfg, rng) {
    this.cfg = cfg; this.rng = rng; this.cubbies = [];
    const cols = cfg.cub <= 4 ? 2 : 3, rows = Math.ceil(cfg.cub / cols), cw = 228, ch = 146, gx = 14, gy = 40;
    const top = 225 + (4 - rows) * (ch + gy) / 2, left = (W - (cols * cw + (cols - 1) * gx)) / 2;
    for (let i = 0; i < cfg.cub; i++) this.cubbies.push(new Cubby(i, left + (i % cols) * (cw + gx), top + Math.floor(i / cols) * (ch + gy), cw, ch));
    this.fill();
  }
  shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  fill() {
    const ids = this.shuffleArr(ITEMS.slice()).slice(0, this.cfg.kinds);
    this.place(ids.flatMap(id => [new Item(id), new Item(id), new Item(id)]));
  }
  place(list, tries = 0) {
    const items = this.shuffleArr(list.slice()), layers = this.cfg.layers;
    const C = this.cubbies.length, reserve = Math.max(3, Math.ceil(C / 2));
    // 자리 목록: 앞층 일부를 비워 두고, 남는 자리는 맨 뒤층부터 무작위로 비움
    let slots = [];
    for (let L = 0; L < layers; L++) for (const c of this.cubbies) for (let s = 0; s < 3; s++) slots.push({ c, L, s });
    const keepEmpty = new Set(this.shuffleArr(slots.filter(v => v.L === 0)).slice(0, reserve));
    slots = slots.filter(v => !keepEmpty.has(v));
    for (let L = layers - 1; L > 0 && slots.length > items.length; L--) {
      const extra = slots.length - items.length;
      const drop = new Set(this.shuffleArr(slots.filter(v => v.L === L)).slice(0, extra));
      slots = slots.filter(v => !drop.has(v));
    }
    if (slots.length > items.length) slots = this.shuffleArr(slots).slice(0, items.length);
    for (const c of this.cubbies) c.layers = Array.from({ length: layers }, () => [null, null, null]);
    slots.forEach((v, k) => { v.c.layers[v.L][v.s] = items[k]; });
    for (const c of this.cubbies) { c.layers = c.layers.filter((l, i) => i === 0 || l.some(Boolean)); c.advance(); }
    if (tries < 20 && this.cubbies.some(c => c.tripleId())) this.place(list, tries + 1); // 시작부터 3개가 모인 칸이 없게
  }
  remaining() { return this.cubbies.reduce((a, c) => a + c.count(), 0); }
  frontItems() { const r = []; this.cubbies.forEach(c => c.front.forEach((it, s) => it && r.push({ c, s, it }))); return r; }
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
  reshuffle() { // 남은 물건을 다시 섞어 앞층에 빈자리를 만든다 (광고 보상)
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
      Object.assign(q, { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: 0.7 + Math.random() * 0.3, max: 1, color, r: 4 + Math.random() * 6 });
    }
  }
  update(dt) { this.p.forEach(q => { if (q.life > 0) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 500 * dt; } }); }
  draw(g) {
    this.p.forEach(q => {
      if (q.life <= 0) return;
      g.globalAlpha = Math.max(0, Math.min(1, q.life)); g.fillStyle = q.color;
      star(g, q.x, q.y, Math.max(1, q.r));
    });
    g.globalAlpha = 1;
  }
}
function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.4 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }

// ───────── UI 부품 ─────────
class Button {
  constructor(x, y, w, h, label, onTap, opt = {}) { Object.assign(this, { x, y, w, h, label, onTap }, opt); this.press = 0; }
  hit(px, py) { return px >= this.x - 10 && px <= this.x + this.w + 10 && py >= this.y - 10 && py <= this.y + this.h + 10; }
  draw(g, game) {
    const img = game.assets.get(this.skin || 'ui_btn_gold.png'), s = this.press > 0 ? 0.95 : 1;
    const cx = this.x + this.w / 2, cy = this.y + this.h / 2, w = this.w * s, h = this.h * s;
    if (img) g.drawImage(img, cx - w / 2, cy - h / 2, w, h); else { g.fillStyle = '#E3C58E'; roundRect(g, cx - w / 2, cy - h / 2, w, h, h / 2); g.fill(); }
    const lab = typeof this.label === 'function' ? this.label() : this.label;
    text(g, lab, cx, cy + 2, this.size || 34, this.color || '#6B4E45', 'center', true);
    if (this.ad) { g.fillStyle = '#FF6F91'; roundRect(g, this.x + this.w - 64, this.y - 14, 66, 30, 15); g.fill(); text(g, game.i18n.t('ad'), this.x + this.w - 31, this.y + 2, 18, '#fff', 'center', true); }
  }
}
function roundRect(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function text(g, s, x, y, size, color, align = 'left', bold = false) {
  g.font = `${bold ? '700 ' : ''}${size}px -apple-system, "Apple SD Gothic Neo", "PingFang SC", "Microsoft YaHei", "Noto Sans KR", sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y);
}
function fitImg(g, img, cx, bottom, maxW, maxH, alpha = 1) {
  if (!img) return; const s = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * s, h = img.height * s; g.globalAlpha = alpha; g.drawImage(img, cx - w / 2, bottom - h, w, h); g.globalAlpha = 1;
}

// ───────── 장면 (공통 틀 + 장면별 클래스) ─────────
class Scene {
  constructor(game) { this.game = game; this.buttons = []; }
  enter() {}
  update() {}
  draw() {}
  onDown(x, y) { const b = this.buttons.find(v => v.hit(x, y)); if (b) { b.press = 0.12; this.game.sfx.pick(); b.onTap(); return true; } return false; }
  onMove() {}
  onUp() {}
  drawButtons(g) { this.buttons.forEach(b => b.draw(g, this.game)); }
  tickButtons(dt) { this.buttons.forEach(b => { b.press = Math.max(0, b.press - dt); }); }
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
      new Button(175, 900, 400, 120, () => `${g.i18n.t('play')}  ·  ${g.i18n.t('level')} ${g.store.get('lv') + 1}`, () => g.go(new PlayScene(g, g.store.get('lv'))), { size: 38 }),
      new Button(225, 1050, 300, 92, () => g.i18n.t('closet'), () => g.go(new ClosetScene(g)), { skin: 'ui_btn_lilac.png', size: 32, color: '#fff' }),
      new Button(40, 40, 140, 64, () => g.i18n.t('lang'), () => { g.i18n.toggle(); g.store.set('lang', g.i18n.lang); }, { skin: 'ui_btn_lilac.png', size: 26, color: '#fff' }),
      new Button(570, 40, 140, 64, () => `${g.store.get('sfx') ? '♪' : '×'} ${g.i18n.t('sound')}`, () => g.store.set('sfx', !g.store.get('sfx')), { skin: 'ui_btn_lilac.png', size: 22, color: '#fff' }),
    ];
    this.t = 0;
  }
  update(dt) { this.t += dt; this.tickButtons(dt); }
  draw(g) {
    const game = this.game;
    game.drawBg(g, 0.25);
    const icon = game.assets.get('icon.png');
    const bob = Math.sin(this.t * 2) * 8;
    if (icon) { g.save(); roundRect(g, 225, 230 + bob, 300, 300, 60); g.clip(); g.drawImage(icon, 225, 230 + bob, 300, 300); g.restore(); }
    text(g, game.i18n.t('title'), W / 2, 620, 72, '#6B4E45', 'center', true);
    text(g, game.i18n.t('sub'), W / 2, 700, 28, '#8A6A60', 'center');
    const coins = game.store.get('coins'); const ci = game.assets.get('ui_coin.png');
    if (ci) g.drawImage(ci, 280, 770, 44, 44); text(g, String(coins), 334, 794, 34, '#6B4E45', 'left', true);
    this.drawButtons(g);
    if (game.i18n.lang === 'zh') TXT.health.forEach((s, i) => text(g, s, W / 2, 1210 + i * 30, 19, '#8A6A60', 'center'));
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
    this.timeLeft = this.cfg.time; this.drag = null; this.hint = null; this.finger = !g.store.get('tut') && this.lv === 0 ? 0 : -1;
    this.over = false; this.combo = 0; this.cleared = 0; this.msg = null;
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
  useShuffle() { this.game.ads.show('shuffle', () => { this.board.reshuffle(); this.msg = null; this.game.sfx.clear(); }); }
  update(dt) {
    const g = this.game; this.tickButtons(dt); g.fx.update(dt);
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.hint = null; }
    this.board.cubbies.forEach(c => { c.pop = Math.max(0, c.pop - dt * 2.5); });
    if (this.over || g.paused || g.ads.showing) return;
    if (this.cfg.time) { this.timeLeft -= dt; if (this.timeLeft <= 0) { this.timeLeft = 0; this.end(false); } }
    if (this.board.stuck() && !this.msg) this.msg = g.i18n.t('stuck');
  }
  itemAt(x, y) {
    for (const c of this.board.cubbies) if (c.hit(x, y)) { const s = c.slotAt(x); if (c.front[s]) return { c, s }; }
    return null;
  }
  onDown(x, y) {
    if (super.onDown(x, y) || this.over) return;
    const hit = this.itemAt(x, y);
    if (hit) { this.drag = { from: hit.c, s: hit.s, item: hit.c.front[hit.s], x, y, ox: x, oy: y }; this.game.sfx.pick(); this.finger = this.finger === 0 ? 1 : this.finger; }
  }
  onMove(x, y) { if (this.drag) { this.drag.x = x; this.drag.y = y; } }
  onUp(x, y) {
    const d = this.drag; if (!d) return; this.drag = null;
    const to = this.board.cubbies.find(c => c.hit(x, y));
    if (!to || to === d.from) return;
    const slot = to.front[to.slotAt(x)] ? to.freeSlot() : to.slotAt(x);
    if (slot < 0) { this.game.sfx.bad(); this.game.platform.vibrate(20); return; }
    d.from.take(d.s); to.put(d.item, slot); this.game.sfx.drop(); this.hint = null; this.msg = null;
    this.afterMove(to);
  }
  afterMove(to) {
    const g = this.game, id = to.tripleId();
    if (id) {
      to.clearFront(); this.cleared++; g.sfx.clear(); g.platform.vibrate(35);
      g.fx.burst(to.x + to.w / 2, to.y + to.h * 0.6, 18);
      if (this.finger >= 0) { this.finger = -1; g.store.set('tut', true); g.platform.track('tutorial_done', {}); }
    }
    if (this.board.remaining() === 0) this.end(true);
  }
  end(win) {
    if (this.over) return; this.over = true;
    const g = this.game;
    g.platform.track(win ? 'level_clear' : 'level_fail', { lv: this.lv + 1, time: Math.round(this.timeLeft) });
    if (win) g.sfx.win();
    setTimeout(() => g.go(new ResultScene(g, this, win)), win ? 700 : 300);
  }
  draw(g) {
    const game = this.game; game.drawBg(g, 0.45);
    // 상단: 단계 · 남은 시간 · 코인
    text(g, `${game.i18n.t('level')} ${this.lv + 1}`, 40, 80, 40, '#6B4E45', 'left', true);
    if (this.cfg.time) {
      const r = this.timeLeft / this.cfg.time, bar = game.assets.get('ui_bar.png');
      g.fillStyle = 'rgba(255,255,255,.7)'; roundRect(g, 230, 62, 330, 36, 18); g.fill();
      g.fillStyle = r < 0.2 ? '#FF8FA3' : '#CDB7E9'; roundRect(g, 234, 66, Math.max(28, 322 * r), 28, 14); g.fill();
      if (bar) g.drawImage(bar, 196, 58, 48, 44);
      text(g, `${Math.ceil(this.timeLeft)}`, 395, 81, 24, '#6B4E45', 'center', true);
    }
    // 진행도
    const total = this.cfg.kinds * 3, done = total - this.board.remaining();
    text(g, `${game.i18n.t('collect')} ${Math.floor(done / 3)}/${this.cfg.kinds}`, 40, 150, 28, '#8A6A60', 'left', true);
    // 칸
    const cub = game.assets.get('cubby.png');
    for (const c of this.board.cubbies) {
      const s = 1 + c.pop * 0.08, cx = c.x + c.w / 2, cy = c.y + c.h / 2;
      g.save(); g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy);
      if (cub) g.drawImage(cub, c.x - 10, c.y - 10, c.w + 20, c.h + 24);
      else { g.fillStyle = '#F6C9D0'; roundRect(g, c.x, c.y, c.w, c.h, 30); g.fill(); }
      // 뒤층 (어둡게 살짝)
      const back = c.layers[1];
      if (back) back.forEach((it, k) => { if (!it) return; const p = c.slotPos(k); fitImg(g, game.assets.get(it.id + '.png'), p.x, p.y - 30, 58, 66, 0.35); });
      c.front.forEach((it, k) => {
        if (!it || (this.drag && this.drag.item === it)) return;
        const p = c.slotPos(k), hl = this.hint && this.hint.item === it;
        if (hl) { g.fillStyle = 'rgba(227,197,142,.55)'; g.beginPath(); g.ellipse(p.x, p.y - 44, 46, 54, 0, 0, Math.PI * 2); g.fill(); }
        fitImg(g, game.assets.get(it.id + '.png'), p.x, p.y + (hl ? -6 * Math.abs(Math.sin(Date.now() / 150)) : 0), 78, 100);
      });
      if (c.layers.length > 1) { g.fillStyle = 'rgba(107,78,69,.75)'; roundRect(g, c.x + c.w - 46, c.y + 4, 40, 28, 14); g.fill(); text(g, `+${c.layers.length - 1}`, c.x + c.w - 26, c.y + 19, 18, '#fff', 'center', true); }
      g.restore();
      if (this.hint && this.hint.to === c) { g.strokeStyle = '#E3C58E'; g.lineWidth = 6; roundRect(g, c.x - 6, c.y - 6, c.w + 12, c.h + 16, 24); g.stroke(); }
    }
    // 끄는 중인 물건
    if (this.drag) fitImg(g, game.assets.get(this.drag.item.id + '.png'), this.drag.x, this.drag.y + 40, 96, 110);
    game.fx.draw(g);
    // 첫 판 손가락 안내
    if (this.finger >= 0) this.drawFinger(g);
    if (this.msg) { g.fillStyle = 'rgba(255,255,255,.9)'; roundRect(g, 75, 1060, 600, 64, 32); g.fill(); text(g, this.msg, W / 2, 1093, 26, '#C0566B', 'center', true); }
    this.drawButtons(g);
  }
  drawFinger(g) {
    const mv = this.board.findMove(); if (!mv) return;
    const a = mv.from.slotPos(mv.s), b = mv.to.slotPos(mv.to.freeSlot() < 0 ? 0 : mv.to.freeSlot());
    const t = (Date.now() / 1400) % 1, k = t < 0.15 ? 0 : t > 0.85 ? 1 : (t - 0.15) / 0.7;
    const x = a.x + (b.x - a.x) * k, y = a.y - 40 + (b.y - a.y) * k;
    g.fillStyle = 'rgba(255,255,255,.92)'; roundRect(g, 60, 960, 630, 80, 40); g.fill();
    text(g, this.game.i18n.t(this.finger === 0 ? 'drag' : 'tut'), W / 2, 1000, 26, '#6B4E45', 'center', true);
    g.font = '64px serif'; g.textAlign = 'center'; g.fillText('👆', x + 10, y + 40);
  }
}

class ResultScene extends Scene {
  constructor(game, play, win) { super(game); this.play = play; this.win = win; }
  enter() {
    const g = this.game, lv = this.play.lv;
    this.gain = 0; this.newPrem = null;
    if (this.win) {
      this.gain = 20 + this.play.cfg.kinds * 3 + Math.floor(this.play.timeLeft / 5);
      g.store.set('coins', g.store.get('coins') + this.gain);
      if (g.store.get('lv') === lv) g.store.set('lv', lv + 1);
      const coll = g.store.get('coll');
      if ((lv + 1) % 2 === 0 && coll.length < PREMIUM.length) { this.newPrem = PREMIUM.find(p => !coll.includes(p)); g.store.set('coll', coll.concat(this.newPrem)); }
      g.retry = 0;
      this.buttons = [
        new Button(175, 980, 400, 110, () => g.i18n.t('next'), () => g.go(new PlayScene(g, lv + 1)), { size: 38 }),
        new Button(225, 1110, 300, 84, () => g.i18n.t('share'), () => { g.platform.share(g.i18n.t('title')); g.platform.track('share', { lv: lv + 1 }); }, { skin: 'ui_btn_lilac.png', color: '#fff', size: 28 }),
      ];
    } else {
      this.buttons = [
        new Button(175, 900, 400, 110, () => g.i18n.t('more'), () => g.ads.show('revive', () => { this.play.over = false; this.play.timeLeft += 30; g.scene = this.play; }), { size: 32, ad: false }),
        new Button(225, 1040, 300, 92, () => g.i18n.t('retry'), () => { g.retry = (g.retry || 0) + 1; g.go(new PlayScene(g, lv)); }, { skin: 'ui_btn_lilac.png', color: '#fff', size: 30 }),
      ];
    }
    this.t = 0; if (this.win) g.fx.burst(W / 2, 420, 40);
  }
  update(dt) { this.t += dt; this.tickButtons(dt); this.game.fx.update(dt); }
  draw(g) {
    const game = this.game; game.drawBg(g, 0.55);
    const panel = game.assets.get('ui_panel.png');
    if (panel) g.drawImage(panel, 75, 200, 600, 720); else { g.fillStyle = '#FFF4E8'; roundRect(g, 75, 200, 600, 720, 50); g.fill(); }
    text(g, game.i18n.t(this.win ? 'win' : 'lose'), W / 2, 300, 56, this.win ? '#6B4E45' : '#C0566B', 'center', true);
    if (this.win) {
      const ci = game.assets.get('ui_coin.png'); if (ci) g.drawImage(ci, 280, 370, 56, 56);
      text(g, `+${this.gain}`, 350, 400, 44, '#6B4E45', 'left', true);
      if (this.newPrem) {
        const s = 1 + Math.sin(this.t * 3) * 0.04;
        text(g, game.i18n.t('newItem'), W / 2, 500, 34, '#C08A50', 'center', true);
        const badge = game.assets.get('ui_badge.png'); if (badge) g.drawImage(badge, W / 2 - 150, 540, 300, 330);
        fitImg(g, game.assets.get(this.newPrem + '.png'), W / 2, 820, 220 * s, 240 * s);
      } else {
        const cam = game.assets.get('ui_camera.png'); if (cam) g.drawImage(cam, W / 2 - 110, 530, 220, 220);
      }
    } else {
      fitImg(g, game.assets.get('shopbag_open.png'), W / 2, 760, 300, 300, 0.9);
    }
    game.fx.draw(g);
    this.drawButtons(g);
  }
}

class ClosetScene extends Scene {
  enter() { const g = this.game; this.buttons = [new Button(225, 1150, 300, 92, () => g.i18n.t('back'), () => g.go(new TitleScene(g)), { skin: 'ui_btn_lilac.png', color: '#fff', size: 30 })]; }
  update(dt) { this.tickButtons(dt); }
  draw(g) {
    const game = this.game; game.drawBg(g, 0.2);
    text(g, game.i18n.t('closet'), W / 2, 110, 54, '#6B4E45', 'center', true);
    const coll = game.store.get('coll');
    text(g, `${coll.length} / ${PREMIUM.length}`, W / 2, 175, 30, '#8A6A60', 'center', true);
    PREMIUM.forEach((p, i) => {
      const x = 105 + (i % 3) * 270 - (i % 3) * 0 , y = 250 + Math.floor(i / 3) * 290;
      const cx = 140 + (i % 3) * 235, has = coll.includes(p);
      g.fillStyle = 'rgba(255,255,255,.75)'; roundRect(g, cx - 100, y, 200, 250, 30); g.fill();
      const img = game.assets.get(p + '.png');
      if (has) fitImg(g, img, cx, y + 230, 170, 200);
      else { g.save(); g.filter = 'brightness(0) opacity(0.18)'; fitImg(g, img, cx, y + 230, 170, 200); g.restore(); text(g, '?', cx, y + 125, 60, '#B08A80', 'center', true); }
      void x;
    });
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
    this.ads = new Ads(this.platform, this);
    this.fx = new FxPool(160);
    this.assets = new Assets(['bg.jpg', 'icon.png', 'cubby.png', 'ui_panel.png', 'ui_btn_gold.png', 'ui_btn_lilac.png', 'ui_close.png', 'ui_coin.png', 'ui_bar.png', 'ui_badge.png', 'ui_camera.png', 'shopbag_open.png']
      .concat(ITEMS.map(i => i + '.png'), PREMIUM.map(i => i + '.png')));
    this.paused = false; this.toastMsg = null; this.drawErrors = 0;
    this.scene = new LoadingScene(this);
    this.fit(); window.addEventListener('resize', () => this.fit());
    this.bindInput();
    this.platform.onHide(() => { this.paused = true; this.store.flush(); this.platform.track('app_hide', {}); });
    this.platform.onShow(() => { this.paused = false; });
    this.assets.load(() => this.go(new TitleScene(this)));
    this.last = performance.now(); requestAnimationFrame(t => this.loop(t));
    if (DEBUG) this.exposeDebug();
  }
  fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), vw = window.innerWidth, vh = window.innerHeight;
    const s = Math.min(vw / W, vh / H); this.scale = s;
    this.c.style.width = W * s + 'px'; this.c.style.height = H * s + 'px';
    this.c.width = Math.round(W * s * dpr); this.c.height = Math.round(H * s * dpr); this.ratio = s * dpr;
  }
  toLogical(e) { const r = this.c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  bindInput() {
    const c = this.c;
    c.addEventListener('pointerdown', e => { this.sfx.kick(); const p = this.toLogical(e); c.setPointerCapture && c.setPointerCapture(e.pointerId); if (!this.ads.showing) this.scene.onDown(p.x, p.y); });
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
      if (this.toastT > 0) { this.toastT -= dt; g.fillStyle = 'rgba(0,0,0,.7)'; roundRect(g, 125, 600, 500, 80, 40); g.fill(); text(g, this.toastMsg, W / 2, 640, 28, '#fff', 'center', true); }
    } catch (e) { this.reportErr(e); }
    requestAnimationFrame(n => this.loop(n));
  }
  reportErr(e) { this.drawErrors++; if (this.drawErrors < 5) { console.error(e); this.platform.track('draw_error', { msg: String(e && e.message) }); } }
  exposeDebug() {
    window.__bepaDebug = {
      game: this,
      level: n => this.go(new PlayScene(this, n)),
      win: () => this.scene.end && this.scene.end(true),
      step: () => { const s = this.scene, m = s.board && s.board.findMove(); if (!m) return false; m.from.take(m.s); m.to.put(m.item); s.board.lastMove = m; s.afterMove(m.to); return true; },
      solve: (max = 2000) => { const s = this.scene; let k = 0, sh = 0, best = 1e9, still = 0; while (s.board && s.board.remaining() > 0 && k++ < max) { const r = s.board.remaining(); if (r < best) { best = r; still = 0; } else still++; if (s.board.stuck() || still > 40) { s.board.reshuffle(); sh++; still = 0; } if (!window.__bepaDebug.step()) break; } return { moves: k, shuffles: sh, left: s.board ? s.board.remaining() : -1 }; },
    };
  }
}

window.addEventListener('load', () => { window.__game = new Game(document.getElementById('c')); });
