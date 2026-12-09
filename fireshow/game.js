'use strict';
/* =========================================================
   게임1 「불꽃 상권」 v0.3 — 하늘 설계판 시험판
   불꽃을 하늘 설계판에 놓아 콤보를 엮고, 공연으로 감상한다.
   밸런스 값은 전부 아래 데이터 표에 있다(시험 전 추정값).
   ========================================================= */

/* ---------- 데이터 표 ---------- */
const COLS = 5;
const SHOW_T = { pre: 1.2, row: 2.0, tail: 2.6 };            // 공연: 줄마다 2초(지피티 권장 11~19초)
const SHELLS = {
  chrys:  { name: '국화', pattern: 'chrys',  pts: 10, h: 0.30 },
  willow: { name: '버들', pattern: 'willow', pts: 8,  h: 0.25 },
  ring:   { name: '링',   pattern: 'ring',   pts: 6,  h: 0.32 },
  heart:  { name: '하트', pattern: 'heart',  pts: 8,  h: 0.28 },
  palm:   { name: '야자', pattern: 'palm',   pts: 14, h: 0.36 }
};
const COLOR_KEYS = { red: 'red', yellow: 'gold', green: 'green', blue: 'blue', purple: 'purple' };
const CROWDS = {
  family: { name: '가족',   shapes: ['heart'],          colors: ['red', 'yellow'],  combos: ['bloom', 'heartrain'] },
  elder:  { name: '어르신', shapes: ['willow'],         colors: ['yellow'],         combos: ['curtain', 'breath'] },
  photo:  { name: '사진족', shapes: ['ring', 'chrys'],  colors: ['purple', 'blue'], combos: ['symmetry', 'wave', 'rainbow'] },
  couple: { name: '연인',   shapes: ['heart', 'chrys'], colors: ['red', 'purple'],  combos: ['bloom', 'heartrain'] }
};
const CROWD_PTS = { shape: 3, color: 2, combo: 10 };
const CROWD_CHEER = { family: 'jump', elder: 'jump', photo: 'phone', couple: 'heart' };   // 무리마다 반응 모양
/* 의뢰인이 공연을 같이 보며 반응: 얼굴 번호 0 보통 1 기쁨 2 걱정 3 화남 4 놀람 5 환호 (공연 중 화남은 쓰지 않음) */
const CLIENT_LINES = {
  start:  { face: 0, say: '어디 한번 볼까요?' },
  liked:  { face: 1, say: '그래, 바로 이런 거지!' },
  combo:  { face: 4, say: '이런 연출도 되네요!' },
  hidden: { face: 4, say: '세상에, 처음 보는 불꽃이에요!' },
  worry:  { face: 2, say: '사람들 좋아할 불꽃도 있겠죠?' },
  finale: { face: 5, say: '우리 시장이 이렇게 예뻤다니!' }
};
const CLIENT_POP = { show: 1.8, gap: 2.4, max: 3 };
const ZONES = [[0, 1], [2], [3, 4]];          // 관객 무리 왼쪽·가운데·오른쪽이 바라보는 칸
const PUZZLES = [
  { id: 'p1', venue: 'M1', title: '첫 불꽃', rows: 4, face: 'kim1', who: '김만복 회장', line: '처음이니 소박하게, 대신 예쁘게 부탁해요. 왼쪽엔 어르신들이 앉으실 거요.',
    inv: { 'chrys-red': 3, 'ring-blue': 2, 'willow-yellow': 3 }, crowd: ['elder', 'family', null], teach: ['bloom', 'symmetry'], stars: [80, 140, 175] },
  { id: 'p2', venue: 'M1', title: '장날의 추억', rows: 5, face: 'kim5', who: '김만복 회장', line: '옛날 장날엔 금빛 불꽃이 비처럼 내렸지… 어르신들이 많이 오실 거예요.',
    inv: { 'willow-yellow': 5, 'chrys-red': 2, 'ring-blue': 2, 'heart-red': 1 }, crowd: ['elder', 'elder', 'family'], teach: ['curtain'], stars: [110, 220, 280] },
  { id: 'p3', venue: 'A1', title: '사진 맛집', rows: 6, face: 'park1', who: '박순자 회장', line: '요즘 젊은 사람들은 사진 찍으러 와요. 양쪽 끝이 사진 명당이고요.',
    inv: { 'chrys-purple': 3, 'chrys-blue': 3, 'ring-purple': 2, 'heart-red': 2, 'willow-yellow': 2 }, crowd: ['photo', 'couple', 'photo'], teach: ['wave', 'breath'], stars: [150, 260, 330] },
  { id: 'p4', venue: 'A1', title: '피날레', rows: 8, face: 'park5', who: '박순자 회장', line: '마지막은 하늘을 꽉 채워 주세요! 같은 것만 계속 나오면 사람들이 지루해해요.',
    inv: { 'chrys-red': 3, 'chrys-yellow': 2, 'willow-yellow': 3, 'ring-blue': 3, 'heart-red': 2, 'palm-green': 2 }, crowd: ['family', 'photo', 'elder'], teach: ['finale', 'boredom'], stars: [175, 310, 390] },
  { id: 'p5', venue: 'M1', title: '바람 부는 밤', rows: 8, wind: 1, face: 'kim2', who: '김만복 회장', line: '오늘 바람이 오른쪽으로 분다네요. 공연 땐 불꽃이 다 한 칸씩 밀릴 거요.',
    inv: { 'chrys-red': 2, 'chrys-purple': 2, 'chrys-green': 1, 'chrys-blue': 1, 'willow-yellow': 3, 'ring-blue': 3, 'heart-red': 2, 'palm-green': 1 }, crowd: ['couple', 'photo', 'family'], teach: ['wind'], stars: [140, 280, 355] }
];

/* 첫 판 손가락 안내: 어떤 불꽃을 어느 칸에 놓는지 하나씩 */
const GUIDES = {
  p1: [
    { k: 'ring-blue', r: 0, c: 2, say: '① 아래 파란 링이 골라져 있어요. 반짝이는 칸(맨 아래 가운데)을 누르세요.' },
    { k: 'chrys-red', r: 1, c: 2, say: '② 이번엔 국화! 링 바로 위 칸에 놓으면 "꽃 피우기" 콤보예요.' },
    { k: 'chrys-red', r: 1, c: 0, say: '③ 같은 줄 왼쪽 끝에도 국화를 놓으세요.' },
    { k: 'chrys-red', r: 1, c: 4, say: '④ 오른쪽 끝에도 국화 → 좌우가 같으면 "대칭" 콤보!' }
  ]
};
const GUIDE_DONE = '잘했어요! 남은 불꽃도 자유롭게 놓아 보세요. 버들 3개를 한 줄에 나란히 놓으면 "황금 커튼". 다 놓았으면 [공연 보기]!';

/* ---------- 설계판(격자) ---------- */
class Board {
  constructor(rows, cells = null) { this.rows = rows; this.cells = cells || Array.from({ length: rows }, () => Array(COLS).fill(null)); }
  get(r, c) { return r >= 0 && r < this.rows && c >= 0 && c < COLS ? this.cells[r][c] : null; }
  set(r, c, v) { this.cells[r][c] = v; }
  *each() { for (let r = 0; r < this.rows; r++) for (let c = 0; c < COLS; c++) { const v = this.cells[r][c]; if (v) yield { r, c, ...v }; } }
  rowCount(r) { return this.cells[r].filter(Boolean).length; }
  shifted(dx) { const b = new Board(this.rows); for (const s of this.each()) { const c = s.c + dx; if (c >= 0 && c < COLS) b.set(s.r, c, { shape: s.shape, color: s.color }); } return b; }
  clone() { return new Board(this.rows, this.cells.map(r => r.slice())); }
}
const keyOf = (shape, color) => `${shape}-${color}`;
const parseKey = k => { const [shape, color] = k.split('-'); return { shape, color }; };
const allCols = () => [...Array(COLS).keys()];

/* ---------- 콤보(다형성: 종류마다 find만 다르게) ---------- */
class Combo {
  constructor(id, name, desc, { hidden = false, color = '#ffd36e', bad = false } = {}) { Object.assign(this, { id, name, desc, hidden, color, bad }); }
  /* 결과: [{cells:[[r,c]...], flat?, shellMul?:{'r,c':배수}, rowMul?:{r:배수}, totalMul?}] */
  find(board) { return []; }
}
class BloomCombo extends Combo {
  find(b) { const out = []; for (const s of b.each()) if (s.shape === 'ring') { const up = b.get(s.r + 1, s.c); if (up && up.shape === 'chrys') out.push({ cells: [[s.r, s.c], [s.r + 1, s.c]], shellMul: { [`${s.r + 1},${s.c}`]: 1.5 } }); } return out; }
}
class CurtainCombo extends Combo {
  find(b) { const out = []; for (let r = 0; r < b.rows; r++) { let run = []; const flush = () => { if (run.length >= 3) out.push({ cells: run.map(c => [r, c]), flat: 30 + 10 * (run.length - 3) }); run = []; };
    for (let c = 0; c < COLS; c++) { const v = b.get(r, c); if (v && v.shape === 'willow') run.push(c); else flush(); } flush(); } return out; }
}
class SymmetryCombo extends Combo {
  find(b) { const out = []; for (let r = 0; r < b.rows; r++) { if (b.rowCount(r) < 2) continue; let ok = true;
    for (let c = 0; c < 2; c++) { const a = b.get(r, c), z = b.get(r, COLS - 1 - c); if (!!a !== !!z || (a && a.shape !== z.shape)) { ok = false; break; } }
    if (ok) out.push({ cells: allCols().filter(c => b.get(r, c)).map(c => [r, c]), rowMul: { [r]: 1.2 } }); } return out; }
}
class WaveCombo extends Combo {
  find(b) { const out = []; for (const dir of [1, -1]) for (const s of b.each()) { const prev = b.get(s.r - 1, s.c - dir); if (prev && prev.color === s.color) continue;
    const run = [[s.r, s.c]]; let r = s.r + 1, c = s.c + dir; for (let v = b.get(r, c); v && v.color === s.color; r++, c += dir, v = b.get(r, c)) run.push([r, c]);
    if (run.length >= 3) out.push({ cells: run, flat: 20 + 10 * (run.length - 3) }); } return out; }
}
class BreathCombo extends Combo {
  find(b) { const out = []; let seen = false; for (let r = 0; r < b.rows - 1; r++) { const n = b.rowCount(r);
    if (n === 0 && seen && b.rowCount(r + 1) >= 3) out.push({ cells: allCols().filter(c => b.get(r + 1, c)).map(c => [r + 1, c]), flat: 25 }); if (n) seen = true; } return out; }
}
class FinaleCombo extends Combo {
  find(b) { const r = b.rows - 1; return b.rowCount(r) === COLS ? [{ cells: allCols().map(c => [r, c]), totalMul: 1.2 }] : []; }
}
class BoredomRule extends Combo {
  find(b) { const out = []; for (const s of b.each()) { const d1 = b.get(s.r - 1, s.c); if (d1 && d1.shape === s.shape) continue;
    const run = [[s.r, s.c]]; for (let r = s.r + 1, v = b.get(r, s.c); v && v.shape === s.shape; r++, v = b.get(r, s.c)) run.push([r, s.c]);
    if (run.length >= 3) out.push({ cells: run, shellMul: Object.fromEntries(run.map(([r, c]) => [`${r},${c}`, 0.5])) }); } return out; }
}
class HeartRainCombo extends Combo {
  find(b) { const out = []; for (let r = 0; r < b.rows; r++) { const cs = allCols().filter(c => b.get(r, c)?.shape === 'heart'); if (cs.length >= 3) out.push({ cells: cs.map(c => [r, c]), flat: 30 }); } return out; }
}
class RainbowCombo extends Combo {
  find(b) { const out = []; for (let r = 0; r < b.rows; r++) { const cols = new Set(allCols().map(c => b.get(r, c)?.color).filter(Boolean)); if (cols.size === COLS) out.push({ cells: allCols().map(c => [r, c]), flat: 40 }); } return out; }
}
const COMBOS = [
  new BloomCombo('bloom', '꽃 피우기', '링 바로 위 칸에 국화 → 그 국화 ×1.5', { color: '#ff9bd0' }),
  new CurtainCombo('curtain', '황금 커튼', '한 줄에 버들 3개 이상 나란히 → +30', { color: '#ffd36e' }),
  new SymmetryCombo('symmetry', '대칭', '한 줄의 모양이 좌우 대칭(2개 이상) → 그 줄 ×1.2', { color: '#9fd8ff' }),
  new WaveCombo('wave', '색 물결', '같은 색이 대각선으로 3칸 이상 → +20', { color: '#b8a2ff' }),
  new BreathCombo('breath', '숨 고르기', '빈 줄 바로 다음 줄에 불꽃 3개 이상 → +25', { color: '#9ff0c0' }),
  new FinaleCombo('finale', '피날레', '맨 위 줄 5칸을 모두 채움 → 전체 ×1.2', { color: '#ffb36e' }),
  new BoredomRule('boredom', '지루함', '같은 칸에 같은 모양 3줄 연속 → 그 불꽃 점수 절반', { color: '#ff6b6b', bad: true }),
  new HeartRainCombo('heartrain', '하트 비', '한 줄에 하트 3개 이상 → +30', { hidden: true, color: '#ff7aa8' }),
  new RainbowCombo('rainbow', '무지개', '한 줄에 다섯 색이 모두 → +40', { hidden: true, color: '#ffffff' })
];
const COMBO_BY_ID = Object.fromEntries(COMBOS.map(c => [c.id, c]));

/* ---------- 점수 계산 ---------- */
class Scorer {
  /* opts.hidden: 숨은 콤보 포함, opts.crowd: 관객 보너스 포함. 바람 판은 밀린 자리로 계산 */
  static evaluate(board, puzzle, opts = {}) {
    const b = puzzle.wind ? board.shifted(puzzle.wind) : board;
    const hits = []; for (const cb of COMBOS) { if (cb.hidden && !opts.hidden) continue; for (const h of cb.find(b)) hits.push({ ...h, combo: cb }); }
    const shellMul = {}, rowMul = {}; let flat = 0, totalMul = 1;
    for (const h of hits) { for (const [k, m] of Object.entries(h.shellMul || {})) shellMul[k] = (shellMul[k] || 1) * m;
      for (const [r, m] of Object.entries(h.rowMul || {})) rowMul[r] = (rowMul[r] || 1) * m; flat += h.flat || 0; if (h.totalMul) totalMul *= h.totalMul; }
    const rowsPts = Array(b.rows).fill(0);
    for (const s of b.each()) rowsPts[s.r] += SHELLS[s.shape].pts * (shellMul[`${s.r},${s.c}`] || 1);
    const base = rowsPts.reduce((a, p, r) => a + p * (rowMul[r] || 1), 0);
    const design = Math.round((base + flat) * totalMul);
    const crowd = opts.crowd ? Scorer.crowd(b, puzzle, hits) : [];
    const crowdSum = crowd.reduce((a, g) => a + g.pts, 0);
    return { board: b, hits, design, crowd, crowdSum, total: design + crowdSum };
  }
  static crowd(b, puzzle, hits) {
    return puzzle.crowd.map((type, zi) => { if (!type) return null; const T = CROWDS[type], zone = ZONES[zi]; let pts = 0;
      for (const s of b.each()) if (zone.includes(s.c)) { if (T.shapes.includes(s.shape)) pts += CROWD_PTS.shape; if (T.colors.includes(s.color)) pts += CROWD_PTS.color; }
      for (const h of hits) if (T.combos.includes(h.combo.id) && h.cells.some(([, c]) => zone.includes(c))) pts += CROWD_PTS.combo;
      return { type, zi, pts }; }).filter(Boolean);
  }
  static stars(total, puzzle) { return puzzle.stars.filter(t => total >= t).length; }
}

/* ---------- 저장(이 게임 앞말만) ---------- */
class Store {
  static KEY = 'fireshow_save_v3';
  static load() { try { return JSON.parse(localStorage.getItem(Store.KEY) || 'null') || {}; } catch (e) { return {}; } }
  static save(d) { try { localStorage.setItem(Store.KEY, JSON.stringify(d)); } catch (e) {} }
  static clear() { try { localStorage.removeItem(Store.KEY); } catch (e) {} }
}
class Progress {
  constructor() { this.load(); }
  load() { const d = Store.load(); this.stars = d.stars || {}; this.found = d.found || {}; this.boards = d.boards || {}; this.tips = d.tips || {}; }
  save() { Store.save({ stars: this.stars, found: this.found, boards: this.boards, tips: this.tips }); }
  unlocked(i) { return i === 0 || (this.stars[PUZZLES[i - 1].id] || 0) >= 1; }
  record(pid, stars) { this.stars[pid] = Math.max(this.stars[pid] || 0, stars); this.save(); }
  reset() { Store.clear(); this.load(); }
}

/* ---------- 작은 도구 ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const shellIcon = (shape, color, cls = '') => `<span class="ic ${cls}"><img src="a/s_${shape}.webp" alt="" draggable="false"><i class="dot c-${color}"></i></span>`;
const comboChips = hits => { const counts = {}; hits.forEach(h => { counts[h.combo.id] = (counts[h.combo.id] || 0) + 1; });
  return Object.entries(counts).map(([id, n]) => `<span class="chip ${COMBO_BY_ID[id].bad ? 'bad' : ''}" style="--cc:${COMBO_BY_ID[id].color}">${COMBO_BY_ID[id].name}${n > 1 ? ' ×' + n : ''}</span>`).join(''); };

/* ---------- 화면 기본 틀 ---------- */
class Screen {
  constructor(app, id) { this.app = app; this.el = document.getElementById(id); }
  get p() { return this.app.progress; }
  enter() {} leave() {} update(dt) {}
}

/* 1. 판 고르기 */
class MenuScreen extends Screen {
  enter() {
    const total = PUZZLES.reduce((a, q) => a + (this.p.stars[q.id] || 0), 0), found = COMBOS.filter(c => c.hidden && this.p.found[c.id]).length;
    this.el.innerHTML = `<div class="pane card"><img class="ceo" src="a/ceo_bust.webp" alt=""><h1>불꽃 상권</h1><p>하늘 설계판 시험판</p><p class="muted">별 ${total}/${PUZZLES.length * 3} · 숨은 콤보 ${found}/2</p></div>
      <div class="list">${PUZZLES.map((q, i) => { const open = this.p.unlocked(i);
        return `<button class="pz card ${open ? '' : 'off'}" data-i="${i}" ${open ? '' : 'disabled'}><b>${i + 1}. ${esc(q.title)}</b><small>${q.rows}줄${q.wind ? ' · 바람' : ''}</small><em>${open ? starStr(this.p.stars[q.id] || 0) : '잠김'}</em></button>`; }).join('')}</div>
      <div class="row"><button class="ghost" id="bBook">콤보 책</button><button class="ghost" id="bReset">기록 지우기</button></div>`;
    this.el.querySelectorAll('.pz').forEach(b => b.onclick = () => this.app.openPuzzle(+b.dataset.i));
    $('#bBook', this.el).onclick = () => this.app.showBook();
    $('#bReset', this.el).onclick = e => { if (e.target.dataset.c) { this.p.reset(); this.enter(); } else { e.target.dataset.c = 1; e.target.textContent = '한 번 더 누르면 지움'; } };
  }
}

/* 2. 하늘 설계판 (핵심) */
class BoardScreen extends Screen {
  open(i) {
    this.idx = i; this.pz = PUZZLES[i];
    const saved = this.p.boards[this.pz.id];
    this.board = new Board(this.pz.rows, saved && saved.length === this.pz.rows ? saved.map(r => r.slice()) : null);
    this.history = []; this.sel = Object.keys(this.pz.inv)[0]; this.prevTotal = null; this.lastIds = null; this.doneMsg = false;
    const g = GUIDES[this.pz.id]; this.guide = g && !this.p.tips['guide_' + this.pz.id] && !this.board.each().next().value ? g.slice() : null;
    if (this.guide) this.sel = this.guide[0].k;
  }
  get inv() { const left = { ...this.pz.inv }; for (const s of this.board.each()) left[keyOf(s.shape, s.color)]--; return left; }
  enter() {
    const pz = this.pz;
    this.el.innerHTML = `<div class="top"><button class="ghost sm" id="bMenu" aria-label="판 고르기">◀</button><div class="ttl"><b>${this.idx + 1}. ${esc(pz.title)}</b><small id="goal"></small></div><button class="ghost sm" id="bBook2">콤보 책</button></div>
      <div class="client card"><img src="a/${pz.face}.webp" alt=""><p><b>${esc(pz.who)}</b> “${esc(pz.line)}”</p></div>
      <div class="scorebar card"><div class="num"><small>설계 점수</small><b id="score">0</b></div><div class="bar"><i id="fill"></i>${pz.stars.map((t, k) => `<span style="left:${t / pz.stars[2] * 92}%">★${k + 1}<br>${t}</span>`).join('')}</div></div>
      <div class="chips" id="chips"></div>
      <div class="guide" id="guide"></div>
      <div class="boardwrap"><div class="rowlabels" id="rl"></div><div class="skybox"><canvas id="bsky"></canvas><div class="grid" id="grid"></div><svg class="links" id="links"></svg>${pz.wind ? '<div class="wind">바람 → 공연 때 오른쪽으로 한 칸씩 밀림</div>' : ''}</div></div>
      <div class="crowds">${pz.crowd.map((t, zi) => t ? `<div class="crowd card z${zi}"><b>${CROWDS[t].name}</b><small>${CROWDS[t].shapes.map(s => SHELLS[s].name).join('·')} ${CROWDS[t].colors.map(c => `<i class="dot c-${c}"></i>`).join('')}</small></div>` : `<div class="crowd empty z${zi}">빈자리</div>`).join('')}</div>
      <div class="traylab">아래 불꽃을 고른 뒤 ↑ 반짝이는 빈칸을 누르거나, 끌어다 놓으세요</div>
      <div class="tray" id="tray"></div>
      <div class="row"><button class="ghost" id="bUndo">되돌리기</button><button class="ghost" id="bClear">비우기</button><button class="big" id="bShow">공연 보기</button></div>`;
    this.sky = new BoardSky($('#bsky', this.el), this.app.audio);
    this.buildGrid(); this.render(false);
    requestAnimationFrame(() => { this.sky.resize(); this.drawLinks(); });
    $('#bMenu', this.el).onclick = () => this.app.go('menu');
    $('#bBook2', this.el).onclick = () => this.app.showBook();
    $('#bUndo', this.el).onclick = () => this.undo();
    $('#bClear', this.el).onclick = () => { this.push(); this.board = new Board(pz.rows); this.render(); };
    $('#bShow', this.el).onclick = () => { if (!this.board.each().next().value) { this.app.toast('불꽃을 하나 이상 놓아 주세요'); return; }
      this.app.audio.init(); this.p.boards[pz.id] = this.board.cells; this.p.save(); this.app.startShow(this.pz, this.board.clone()); };
    this.tip();
  }
  tip() {
    const pz = this.pz, k = 'tip_' + pz.id; if (this.p.tips[k] || this.guide) return; this.p.tips[k] = 1; this.p.save();
    const lines = pz.teach.map(id => id === 'wind' ? '바람: 공연 때 모든 불꽃이 오른쪽으로 한 칸 밀린다. 점수도 밀린 자리로 계산되고, 맨 오른쪽 칸 불꽃은 꺼진다.' : `${COMBO_BY_ID[id].name}: ${COMBO_BY_ID[id].desc}`);
    this.app.modal(`<h3>이번 판에서 배울 것</h3>${lines.map(l => `<p>• ${esc(l)}</p>`).join('')}`);
  }
  buildGrid() {
    const g = $('#grid', this.el), rl = $('#rl', this.el); g.style.gridTemplateRows = `repeat(${this.pz.rows}, 1fr)`; g.style.setProperty('--rh', (this.pz.rows >= 8 ? 38 : this.pz.rows >= 6 ? 46 : 56) + 'px'); rl.style.gridTemplateRows = g.style.gridTemplateRows;
    let html = '', lab = '';
    for (let r = this.pz.rows - 1; r >= 0; r--) { lab += `<button class="rl" data-r="${r}" aria-label="${r + 1}줄 미리보기">${r + 1}</button>`;
      for (let c = 0; c < COLS; c++) html += `<button class="cell" data-r="${r}" data-c="${c}" aria-label="${r + 1}줄 ${c + 1}칸"></button>`; }
    g.innerHTML = html; rl.innerHTML = lab;
    g.querySelectorAll('.cell').forEach(b => b.onclick = () => this.tapCell(+b.dataset.r, +b.dataset.c));
    rl.querySelectorAll('.rl').forEach(b => b.onclick = () => this.previewRow(+b.dataset.r));
  }
  cellCenter(r, c) { const cell = $(`.cell[data-r="${r}"][data-c="${c}"]`, this.el), box = $('#bsky', this.el).getBoundingClientRect(), cb = cell.getBoundingClientRect();
    return [cb.left - box.left + cb.width / 2, cb.top - box.top + cb.height / 2]; }
  push() { this.history.push(this.board.clone()); if (this.history.length > 60) this.history.shift(); }
  undo() { const b = this.history.pop(); if (b) { this.board = b; this.render(); } else this.app.toast('되돌릴 것이 없어요'); }
  tapCell(r, c) {
    const step = this.guide?.[0];
    if (step) { if (r !== step.r || c !== step.c) { this.app.toast('반짝이는 칸을 눌러 주세요'); this.flashTarget(); return; } this.sel = step.k; }
    const cur = this.board.get(r, c);
    if (cur && (!this.sel || keyOf(cur.shape, cur.color) === this.sel)) { this.push(); this.board.set(r, c, null); this.render(); return; }
    if (!this.sel) { this.app.toast('아래에서 불꽃을 먼저 고르세요'); return; }
    if (this.inv[this.sel] <= 0) { this.app.toast('그 불꽃은 다 썼어요'); return; }
    this.push(); const v = parseKey(this.sel); this.board.set(r, c, v); this.app.audio.init();
    const [x, y] = this.cellCenter(r, c); this.sky.burstAt(x, y, v.shape, v.color);
    if (this.inv[this.sel] <= 0) this.sel = Object.keys(this.pz.inv).find(k => this.inv[k] > 0) || null;
    if (step) { this.guide.shift(); if (this.guide.length) this.sel = this.guide[0].k; else { this.guide = null; this.p.tips['guide_' + this.pz.id] = 1; this.p.tips['tip_' + this.pz.id] = 1; this.p.save(); this.doneMsg = true; } }
    this.render(true, [r, c]);
  }
  previewRow(r) { this.app.audio.init(); let k = 0; for (let c = 0; c < COLS; c++) { const v = this.board.get(r, c); if (!v) continue; const [x, y] = this.cellCenter(r, c); setTimeout(() => this.sky.burstAt(x, y, v.shape, v.color, false), k++ * 90); }
    if (!k) this.app.toast('이 줄은 비어 있어요'); }
  renderTray() {
    const inv = this.inv;
    $('#tray', this.el).innerHTML = Object.keys(this.pz.inv).map(k => { const { shape, color } = parseKey(k), n = inv[k];
      return `<button class="card tcard ${this.sel === k ? 'on' : ''} ${n ? '' : 'used'}" data-k="${k}">${shellIcon(shape, color)}<small>${SHELLS[shape].name}</small><em>${n}</em></button>`; }).join('');
    this.el.querySelectorAll('.tcard').forEach(b => { b.onclick = () => { if (this.guide) { this.app.toast('지금은 안내대로 해 볼게요'); return; } this.sel = this.sel === b.dataset.k ? null : b.dataset.k; this.renderTray(); this.renderHints(); };
      b.onpointerdown = e => this.dragStart(e, b.dataset.k); });
    this.renderHints();
  }
  /* 끌어다 놓기: 카드를 위로 끌면 손가락을 따라오고, 칸 위에서 놓으면 그 칸에 놓인다 */
  dragStart(e, k) {
    if (this.guide && k !== this.guide[0].k) return; const x0 = e.clientX, y0 = e.clientY; let ghost = null;
    const move = ev => { if (!ghost && y0 - ev.clientY > 12) { ghost = document.createElement('div'); ghost.className = 'dragghost'; const { shape, color } = parseKey(k); ghost.innerHTML = shellIcon(shape, color); document.body.appendChild(ghost); }
      if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; } };
    const up = ev => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!ghost) return; ghost.remove(); if (ev.type === 'pointercancel') return;
      const cell = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.cell'); if (!cell) return;
      if (!this.guide) this.sel = k; this.tapCell(+cell.dataset.r, +cell.dataset.c); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  /* 지금 무엇을 할지: 위 안내 줄 + 빈칸 반짝임 */
  renderHints() {
    const g = $('#grid', this.el), gd = $('#guide', this.el); if (!g) return; const step = this.guide?.[0];
    g.classList.toggle('armed', !!this.sel && !step);
    g.querySelectorAll('.cell').forEach(b => b.classList.toggle('target', !!step && +b.dataset.r === step.r && +b.dataset.c === step.c));
    if (step) gd.textContent = step.say;
    else if (this.doneMsg) { gd.textContent = GUIDE_DONE; }
    else if (this.sel) { const { shape, color } = parseKey(this.sel); gd.textContent = this.inv[this.sel] > 0 ? `${SHELLS[shape].name}을(를) 놓을 빈칸을 누르세요 (남은 ${this.inv[this.sel]}개)` : '그 불꽃은 다 썼어요. 다른 불꽃을 고르세요'; }
    else gd.textContent = '아래에서 불꽃을 하나 고르세요';
  }
  flashTarget() { const t = $('.cell.target', this.el); if (!t) return; t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); }
  render(pop = false, at = null) {
    const ev = Scorer.evaluate(this.board, this.pz); this.ev = ev;
    this.el.querySelectorAll('.cell').forEach(b => { const v = this.board.get(+b.dataset.r, +b.dataset.c); b.innerHTML = v ? shellIcon(v.shape, v.color, 'big') : ''; b.classList.toggle('full', !!v); });
    $('#score', this.el).textContent = ev.design; $('#fill', this.el).style.width = Math.min(92, ev.design / this.pz.stars[2] * 92) + '%';
    $('#goal', this.el).textContent = `${starStr(Scorer.stars(ev.design, this.pz))} · 관객 반응은 공연에서 더해짐`;
    $('#chips', this.el).innerHTML = comboChips(ev.hits) || '<span class="muted">콤보를 만들어 보세요 (콤보 책 참고)</span>';
    this.renderTray(); this.drawLinks();
    const ids = new Set(ev.hits.map(h => h.combo.id));
    if (pop && at) {
      const d = ev.design - (this.prevTotal ?? 0); if (d) this.floatText(at, `${d > 0 ? '+' : ''}${d}`, d > 0 ? '#ffe08a' : '#ff8a8a');
      for (const id of ids) if (!this.lastIds?.has(id)) { const cb = COMBO_BY_ID[id];
        if (cb.bad) this.app.toast('지루함: 같은 칸에 같은 모양 3줄 연속'); else { this.app.toast(`${cb.name}!`); this.app.audio.clap(0.8); } }
    }
    this.lastIds = ids; this.prevTotal = ev.design;
  }
  floatText([r, c], text, color) {
    const box = $('.skybox', this.el), [x, y] = this.cellCenter(r, c), f = document.createElement('div');
    f.className = 'pop'; f.textContent = text; f.style.left = x + 'px'; f.style.top = y + 'px'; f.style.color = color; box.appendChild(f); setTimeout(() => f.remove(), 900);
  }
  drawLinks() {
    const svg = $('#links', this.el); if (!svg || !this.ev) return; const box = svg.getBoundingClientRect(); if (!box.width) return;
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const back = -(this.pz.wind || 0);                 // 바람 판: 선은 실제로 놓은 자리에 그린다
    svg.innerHTML = this.ev.hits.map(h => { if (h.cells.length < 2) return '';
      const pts = h.cells.map(([r, c]) => this.cellCenter(r, Math.min(COLS - 1, Math.max(0, c + back))).join(',')).join(' ');
      return `<polyline points="${pts}" fill="none" stroke="${h.combo.color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" ${h.combo.bad ? 'stroke-dasharray="4 6"' : ''} opacity=".8"/>`; }).join('');
  }
  update(dt) { this.sky?.update(dt); }
}

/* 3. 공연(감상) */
class ShowScreen extends Screen {
  async begin(pz, board) {
    this.pz = pz; this.ev = Scorer.evaluate(board, pz, { hidden: true, crowd: true }); this.running = false; this.finished = false;
    this.el.innerHTML = `<div class="showtop"><span class="card" id="sTitle">${esc(pz.title)}</span><button class="ghost sm" id="bSkip">건너뛰기</button></div>
      <div class="banner" id="banner"></div><div class="clientpop card" id="client"><img src="a/${pz.face.replace(/\d+$/, '')}0.webp" alt=""><p></p></div><div class="groups">${pz.crowd.map((t, zi) => t ? `<span class="card g" id="g${zi}"><img src="a/face1.webp" alt=""><b>${CROWDS[t].name}</b><em>0</em></span>` : '<span></span>').join('')}</div><div class="loading card" id="ld">무대 준비 중…</div>`;
    this.app.cv.classList.remove('gone');
    this.stage = this.stage || new ShowStage(this.app.cv, this.app.audio);
    const meta = await (this.metaP = this.metaP || fetch('a/venues.json').then(r => r.json()));
    await this.stage.load(pz.venue, meta[pz.venue]); if (this.app.lowQuality) this.stage.setQuality('low');
    $('#ld', this.el)?.remove(); $('#bSkip', this.el).onclick = () => this.finish();
    this.stage.meter.reset(); this.stage.fw.shells = []; this.stage.lightsOn = 0; this.time = 0; this.beatI = -1; this.groupPts = {};
    this.popN = 0; this.popAt = -99; this.saidKeys = new Set(); this.comboSeen = false; this.clientFace = pz.face.replace(/\d+$/, '');
    this.buildCues(); this.running = true; this.app.audio.pad([196, 247, 294], 1, BEAT * 8);
  }
  buildCues() {
    const b = this.ev.board, cues = [], rowT = r => SHOW_T.pre + r * SHOW_T.row;
    for (const s of b.each()) { const S = SHELLS[s.shape], x = 0.12 + s.c * 0.19, h = S.h + (s.r % 2) * 0.03;
      cues.push({ t: rowT(s.r) - FireworkSystem.riseTime(h) + s.c * 0.05, k: 'fw', s, x, h }); }
    this.ev.hits.forEach(h => { const r = Math.max(...h.cells.map(([rr]) => rr)); cues.push({ t: rowT(r) + 0.3, k: 'combo', h }); });
    cues.push({ t: 0.3, k: 'client', key: 'start' }, { t: rowT(Math.floor(b.rows / 2)), k: 'worryCheck' });
    if (Scorer.stars(this.ev.total, this.pz) >= 2) cues.push({ t: rowT(b.rows - 1) + 0.6, k: 'client', key: 'finale', force: true });
    this.endT = rowT(b.rows - 1) + SHOW_T.tail; this.cues = cues.sort((a, z) => a.t - z.t); this.ci = 0;
  }
  /* 공연 큐 종류별 실행(종류마다 다른 동작: 분기 대신 표) */
  get cueRun() { return this._cueRun ||= {
    fw: c => { this.stage.fw.launch(c.x, c.h, SHELLS[c.s.shape].pattern, COLOR_KEYS[c.s.color], this.stage.scene, { glitter: c.s.shape === 'willow', ty: this.burstY(c) }); this.cheer(c.s); },
    client: c => this.client(c.key, c.force),
    worryCheck: () => { if (!this.comboSeen) this.client('worry'); },
    combo: c => this.showCombo(c.h)
  }; }
  label(h) { return h.flat ? `+${h.flat}` : h.totalMul ? `×${h.totalMul}` : h.rowMul ? '줄 ×1.2' : h.combo.bad ? '점수 절반' : '×1.5'; }
  update(dt) {
    if (!this.running) return; const st = this.stage; this.time += dt;
    while (this.ci < this.cues.length && this.cues[this.ci].t <= this.time) { const c = this.cues[this.ci++];
      this.cueRun[c.k](c); }
    const beat = Math.floor(this.time / BEAT); if (beat > this.beatI) { this.beatI = beat; if (this.time < this.endT - 2 * BEAT) this.app.audio.kick(0.45); if (beat % 8 === 0) this.app.audio.pad([[196, 247, 294], [220, 262, 330], [175, 220, 262]][(beat / 8) % 3], 0.8, BEAT * 8); }
    st.update(dt); st.draw(dt, 0.15);
    if (this.time > this.endT) this.finish();
  }
  /* 터지는 높이: 줄(시간)과 무관하게 불꽃 종류로 정하고, 늘 빈 하늘 안에서 터지게 한다 */
  burstY(c) { const sc = this.stage.scene, k = clamp((c.h - 0.25) / 0.14, 0, 1); return sc.skyLow - (sc.skyLow - sc.skyTop) * k - (c.s.r % 2) * sc.viewH * 0.02; }
  cheer(s) { this.ev.crowd.forEach(g => { if (!ZONES[g.zi].includes(s.c)) return; const T = CROWDS[g.type];
    const add = (T.shapes.includes(s.shape) ? CROWD_PTS.shape : 0) + (T.colors.includes(s.color) ? CROWD_PTS.color : 0);
    this.bumpGroup(g.zi, add); if (add >= CROWD_PTS.shape) { this.stage.crowd.cheer(g.zi, CROWD_CHEER[g.type]); this.client('liked'); } }); }
  /* 의뢰인 한마디: 공연 중 최대 3번, 1.8초씩 */
  client(key, force = false) {
    const L = CLIENT_LINES[key], box = $('#client', this.el); if (!L || !box) return;
    if (!force && (this.popN >= CLIENT_POP.max || this.time - this.popAt < CLIENT_POP.gap || this.saidKeys.has(key))) return;
    this.popN++; this.popAt = this.time; this.saidKeys.add(key);
    $('img', box).src = `a/${this.clientFace}${L.face}.webp`; $('p', box).textContent = L.say;
    box.classList.remove('on'); void box.offsetWidth; box.classList.add('on'); clearTimeout(this._ct); this._ct = setTimeout(() => box.classList.remove('on'), CLIENT_POP.show * 1000);
  }
  bumpGroup(zi, add) { if (!add) return; this.groupPts[zi] = (this.groupPts[zi] || 0) + add; const el = $(`#g${zi}`, this.el); if (!el) return;
    const v = this.groupPts[zi]; $('em', el).textContent = v; $('img', el).src = `a/face${Math.min(4, 1 + Math.floor(v / 10))}.webp`; el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); }
  showCombo(h) {
    const ban = $('#banner', this.el), isNew = h.combo.hidden && !this.p.found[h.combo.id];
    ban.innerHTML = `<b style="color:${h.combo.color}">${isNew ? '새 콤보 발견! ' : ''}${esc(h.combo.name)}</b> <span>${this.label(h)}</span>`; ban.classList.remove('on'); void ban.offsetWidth; ban.classList.add('on');
    if (!h.combo.bad) { this.app.audio.clap(1); this.stage.meter.v = Math.min(1, this.stage.meter.v + 0.12); this.comboSeen = true; this.client(isNew ? 'hidden' : 'combo', isNew); }
    this.ev.crowd.forEach(g => { if (CROWDS[g.type].combos.includes(h.combo.id) && h.cells.some(([, c]) => ZONES[g.zi].includes(c))) { this.bumpGroup(g.zi, CROWD_PTS.combo); this.stage.crowd.cheer(g.zi, 'jump'); this.stage.crowd.cheer(g.zi, 'star'); } });
  }
  finish() { if (this.finished) return; this.finished = true; this.running = false; this.app.showResult(this.pz, this.ev); }
  leave() { this.running = false; this.app.cv.classList.add('gone'); }
}

/* 4. 결과 */
class ResultScreen extends Screen {
  show(pz, ev) {
    const stars = Scorer.stars(ev.total, pz), prev = this.p.stars[pz.id] || 0; this.p.record(pz.id, stars);
    const newly = [...new Set(ev.hits.filter(h => h.combo.hidden && !this.p.found[h.combo.id]).map(h => h.combo))]; newly.forEach(c => { this.p.found[c.id] = true; }); this.p.save();
    const i = PUZZLES.indexOf(pz), next = PUZZLES[i + 1];
    this.el.innerHTML = `<div class="res card"><h2>${esc(pz.title)} 공연 결과</h2><div class="stars">${starStr(stars)}</div>
      <div class="big-score"><b>${ev.total}</b><small>★1 ${pz.stars[0]} · ★2 ${pz.stars[1]} · ★3 ${pz.stars[2]}</small></div>
      <table><tr><td>설계 점수</td><td>${ev.design}</td></tr>${ev.crowd.map(g => `<tr><td>${CROWDS[g.type].name} 관객 반응</td><td>+${g.pts}</td></tr>`).join('')}<tr class="sum"><td>합계</td><td>${ev.total}</td></tr></table>
      <div class="chips">${comboChips(ev.hits) || '<span class="muted">콤보 없음</span>'}</div>
      ${newly.map(c => `<p class="found">새 콤보 발견: <b>${esc(c.name)}</b> — 콤보 책에 등록됐어요</p>`).join('')}
      ${stars > prev ? '<p class="center ok">최고 기록 갱신!</p>' : ''}${stars === 0 ? `<p class="center">★1까지 ${pz.stars[0] - ev.total}점 남았어요. 콤보를 더 엮어 보세요.</p>` : ''}
      <div class="row"><button class="ghost" id="bRetry">다시 설계</button>${next && stars >= 1 ? '<button class="big" id="bNext">다음 판</button>' : '<button class="big" id="bMenu2">판 고르기</button>'}</div></div>`;
    $('#bRetry', this.el).onclick = () => this.app.openPuzzle(i);
    const bn = $('#bNext', this.el); if (bn) bn.onclick = () => this.app.openPuzzle(i + 1);
    const bm = $('#bMenu2', this.el); if (bm) bm.onclick = () => this.app.go('menu');
  }
}

/* ---------- 앱 ---------- */
class App {
  constructor() {
    this.progress = new Progress(); this.audio = new AudioFX(); this.cv = document.getElementById('cv');
    this.screens = { menu: new MenuScreen(this, 'sMenu'), board: new BoardScreen(this, 'sBoard'), show: new ShowScreen(this, 'sShow'), result: new ResultScreen(this, 'sResult') };
    this.cur = null; this.lowQuality = false;
    document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; this.audio.suspend(this.hidden); });
    addEventListener('resize', () => { this.screens.show.stage?.resize(); if (this.cur === this.screens.board) { this.cur.sky.resize(); this.cur.drawLinks(); } });
    document.addEventListener('pointerdown', () => this.audio.init(), { once: true });
    let last = performance.now(), fpsT = 0, fpsN = 0;
    const loop = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!this.hidden && this.cur) { this.cur.update(dt);
        if (this.cur === this.screens.show && this.cur.running && !this.lowQuality) { fpsT += dt; fpsN++; if (fpsT > 3) { if (fpsN / fpsT < 42) { this.lowQuality = true; this.screens.show.stage.setQuality('low'); } fpsT = 0; fpsN = 0; } } }
      requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    this.go('menu');
    this.preloadShow();
  }
  /* 공연 무대 그림은 메뉴에서 미리 받아 둔다(첫 공연 '무대 준비 중' 대기 줄이기) */
  preloadShow() {
    const names = ['M1_night', 'M1_day', 'M1_water', 'A1_night', 'A1_day', 'smoke1', 'smoke2', 'smoke3', 'face1', 'face2', 'face3', 'face4'];
    setTimeout(() => { this.screens.show.metaP = fetch('a/venues.json').then(r => r.json()); names.forEach(n => loadImg(`a/${n}.webp`).catch(() => {})); FigureCrowd.loadFigures().catch(() => {}); }, 200);
  }
  switchTo(name) { this.cur?.leave(); Object.values(this.screens).forEach(s => s.el.classList.add('gone')); const s = this.screens[name]; s.el.classList.remove('gone'); s.el.scrollTop = 0; this.cur = s; return s; }
  go(name) { this.switchTo(name).enter(); }
  openPuzzle(i) { const s = this.screens.board; s.open(i); this.switchTo('board'); s.enter(); }
  startShow(pz, board) { this.switchTo('show').begin(pz, board); }
  showResult(pz, ev) { this.switchTo('result').show(pz, ev); }
  showBook() {
    this.modal(`<h3>콤보 책</h3>${COMBOS.map(c => { const known = !c.hidden || this.progress.found[c.id];
      return `<p><b style="color:${c.color === '#ffffff' ? '#8a7a68' : c.color}">${known ? esc(c.name) : '??? (숨은 콤보)'}</b> — ${known ? esc(c.desc) : '공연에서 우연히 터뜨리면 등록돼요'}</p>`; }).join('')}
      <p><b>관객</b> — 무리마다 좋아하는 모양·색·콤보가 있어요. 무리 바로 위 칸만 봅니다(왼쪽 = 1·2칸, 가운데 = 3칸, 오른쪽 = 4·5칸). 좋아하는 모양 +3, 색 +2, 좋아하는 콤보 +10.</p>`);
  }
  modal(html) { const m = document.getElementById('modal'); m.innerHTML = `<div class="card">${html}<button class="big" id="mClose">확인</button></div>`; m.classList.remove('gone'); $('#mClose', m).onclick = () => m.classList.add('gone'); }
  toast(text, ms = 1600) { const t = document.getElementById('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('on'), ms); }
}
window.app = new App();
