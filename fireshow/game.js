'use strict';
/* =========================================================
   게임1 「불꽃 상권」 첫 수직 슬라이스
   의뢰·협상 → 불꽃 만들기 → 공연 짜기 → 공연 → 결과
   밸런스 값은 전부 아래 데이터 표에서 바꾼다(가상 수치).
   ========================================================= */

/* ---------- 데이터 표 ---------- */
const START = { money: 1000, rep: 0 };
const CLIENTS = {
  market: { name: '전통시장 상인회', person: '김만복 회장', type: '신중형', face: 'kim', bg: 'No05', venue: 'No07a', venueName: '시장 앞 광장',
    base: { trust: 40, fee: 1200, budget: 800, req: 65, risk: 4 }, minShapes: 2, minForms: 1, first: true,
    intro: '사람은 좀 왔으면 좋겠는데… 민원 생기면 곤란해요. 우리 시장 형편도 넉넉지 않고요.',
    keys: { careful: true } },
  alley: { name: '골목 상점가 번영회', person: '박순자 회장', type: '홍보형', face: 'park', bg: 'No06', venue: 'No06', venueName: '골목 상점가',
    base: { trust: 40, fee: 1800, budget: 1200, req: 75, risk: 4 }, minShapes: 3, minForms: 2, first: false,
    intro: '요즘은 SNS에 한 번 뜨는 게 제일이에요! 화끈하게 사람 좀 모아 봅시다.',
    keys: { promo: true } }
};
/* 협상 카드: trust는 [신중형, 홍보형] 순서. 나머지는 계약서 값 변화 */
const NEGO = [
  { title: '견적', cards: [
    { id: 'cheap', name: '실속 견적', fx: { fee: -200, budget: -100, req: -5, adv: 0.2 }, trust: [20, 5], say: ['그래요, 그 정도면 상인들 설득이 되겠네.', '음… 너무 소박하면 사람들이 안 와요.'] },
    { id: 'std', name: '표준 견적', fx: { adv: 0.3 }, trust: [10, 10], say: ['무난하네요.', '나쁘지 않네요.'] },
    { id: 'big', name: '대형 공연', fx: { fee: 400, budget: 200, req: 10, adv: 0.2 }, trust: [-10, 20], say: ['아이고, 그 돈이면 상인회가 뒤집혀요.', '좋아요! 이왕이면 크게 가야죠!'] } ] },
  { title: '날짜', cards: [
    { id: 'weekday', name: '평일 저녁', fx: { fee: -100, req: -5 }, trust: [15, -5], say: ['평일이 민원도 적고 좋지요.', '평일엔 사람이 없어요…'] },
    { id: 'weekend', name: '주말 저녁', fx: { fee: 200, budget: 100, req: 5 }, trust: [0, 15], say: ['주말은 좀 시끄러울 텐데…', '주말이죠! 가족 손님이 와요.'] } ] },
  { title: '안전 계획', cards: [
    { id: 'lowrisk', name: '저위험 공연', fx: { budget: -50, risk: -2, op: 80 }, trust: [25, -5], say: ['그거예요. 안전이 제일이지.', '그럼 너무 얌전해지지 않아요?'] },
    { id: 'normal', name: '일반 허가', fx: { op: 150 }, trust: [5, 10], say: ['허가만 제대로 받으면야…', '허가 받고 제대로 해 주세요.'] } ] },
  { title: '위약 조건', cards: [
    { id: 'guarantee', name: '성과 보장', fx: { fee: 200, req: 10, pen: 0.25 }, trust: [15, 20], say: ['책임지신다니 믿음이 가네요.', '자신 있으시네요! 좋아요.'] },
    { id: 'basic', name: '기본 계약', fx: { pen: 0.10 }, trust: [5, 5], say: ['보통 그렇게 하지요.', '네, 보통 그렇죠.'] },
    { id: 'ease', name: '부담 완화', fx: { fee: -200, req: -10, pen: 0 }, trust: [-5, -10], say: ['자신이 없으신가…', '흠, 그럼 저희만 손해잖아요.'] } ] }
];
const TRUST_OK = 75, TRUST_RETRY = 50, CONSULT_FEE = 30, REQ_CAP = 95;
const BASE_RECIPE = { cost: 30, density: 3, size: 3, dur: 2, risk: 1 };
const MATERIALS = {
  bead: { name: '연출 구슬', desc: '빛 알갱이 +2', cost: 30, density: 2, risk: 1 },
  tube: { name: '대형 종이통', desc: '크기 +2', cost: 40, size: 2, risk: 2 },
  gold: { name: '금박 장식', desc: '지속 +2·반짝임', cost: 25, dur: 2, glitter: true },
  chip: { name: '타이밍 칩', desc: '박자에 딱 맞춤', cost: 45, chip: true }
};
const MAX_MATS = 3, MAX_RECIPES = 5;
const SHAPE_DEF = {
  chrys: { name: '국화', pattern: 'chrys' }, willow: { name: '버들', pattern: 'willow', dur: 1 },
  palm: { name: '야자', pattern: 'palm', size: 1, density: -1 }, ring: { name: '링', pattern: 'ring' },
  heart: { name: '하트', pattern: 'heart', cost: 10 }
};
const COLOR_DEF = { red: { name: '빨강', key: 'red' }, yellow: { name: '금색', key: 'gold' }, green: { name: '초록', key: 'green' },
  blue: { name: '파랑', key: 'blue' }, purple: { name: '보라', key: 'purple' } };
const FORM_DEF = { circle: '원', heart: '하트', star: '별', wave: '물결', house: '집', smile: '웃는 얼굴' };
const FORM_COLOR = { circle: 'blue', heart: 'red', star: 'gold', wave: 'blue', house: 'gold', smile: 'gold' };
const DRONE_COST = 30, FINALE_SHELLS = 3, RISK_WARN = 3, MISFIRE_P = 0.1;
const SONGS = { market: { accents: [0, 3, 5, 7], chords: [[196,247,294],[220,262,330],[175,220,262],[196,247,294]] },
                alley:  { accents: [0, 2, 4, 6, 7], chords: [[220,277,330],[247,294,370],[196,247,294],[220,277,330]] } };
const SLOTS = 8, SLOT_BEATS = 4, PRE_BEATS = 4;
const SECTIONS = ['도입', '', '', '전개', '', '', '', '피날레'];
const REACTION_TABLE = [ { min: 80, name: '열광', rep: 20, revive: 35 }, { min: 65, name: '환호', rep: 10, revive: 20 },
                         { min: 50, name: '보통', rep: 2, revive: 5 }, { min: 0, name: '실망', rep: -5, revive: 0 } ];

/* ---------- 저장(이 게임 앞말만 사용) ---------- */
class Store {
  static KEY = 'fireshow_save_v1';
  static load() { try { return JSON.parse(localStorage.getItem(Store.KEY) || 'null'); } catch (e) { return null; } }
  static save(d) { try { localStorage.setItem(Store.KEY, JSON.stringify(d)); } catch (e) {} }
  static clear() { try { localStorage.removeItem(Store.KEY); } catch (e) {} }
}

/* ---------- 계약서 ---------- */
class Contract {
  constructor(clientId) { this.clientId = clientId; this.picks = []; }
  get client() { return CLIENTS[this.clientId]; }
  get personality() { return this.client.keys.careful ? 0 : 1; }
  card(turn) { return this.picks[turn] ? NEGO[turn].cards.find(c => c.id === this.picks[turn]) : null; }
  get terms() {
    const b = this.client.base;
    const t = { trust: b.trust, fee: b.fee, budget: b.budget, req: b.req, risk: b.risk, adv: 0.3, op: 150, pen: 0.1 };
    this.picks.forEach((id, i) => { if (!id) return; const c = NEGO[i].cards.find(x => x.id === id);
      t.trust += c.trust[this.personality];
      for (const [k, v] of Object.entries(c.fx)) { if (k === 'adv' || k === 'op' || k === 'pen') t[k] = v; else t[k] += v; } });
    t.req = Math.min(REQ_CAP, t.req); t.advance = Math.round(t.fee * t.adv);
    return t;
  }
  trustDelta(turn, id) { return NEGO[turn].cards.find(c => c.id === id).trust[this.personality]; }
  toJSON() { return { clientId: this.clientId, picks: this.picks }; }
  static from(o) { const c = new Contract(o.clientId); c.picks = o.picks; return c; }
}

/* ---------- 불꽃 설계(레시피) ---------- */
class Recipe {
  constructor(shape = 'chrys', color = 'red', mats = []) { this.shape = shape; this.color = color; this.mats = [...mats]; this.id = Recipe.nextId++; }
  static nextId = 1;
  get stats() {
    const s = { ...BASE_RECIPE, glitter: false, chip: false };
    const sh = SHAPE_DEF[this.shape];
    ['cost', 'density', 'size', 'dur', 'risk'].forEach(k => { s[k] += sh[k] || 0; });
    for (const m of this.mats) { const d = MATERIALS[m];
      ['cost', 'density', 'size', 'dur', 'risk'].forEach(k => { s[k] += d[k] || 0; });
      if (d.glitter) s.glitter = true; if (d.chip) { s.chip = true; s.risk -= 1; } }
    s.risk = Math.max(0, s.risk); return s;
  }
  get intensity() { const s = this.stats; return s.size + s.density + s.dur; }
  get label() { return `${COLOR_DEF[this.color].name} ${SHAPE_DEF[this.shape].name}`; }
  get mods() { const s = this.stats;
    return { nMul: 0.55 + s.density * 0.12, speedMul: 0.72 + s.size * 0.085, lifeMul: 0.7 + s.dur * 0.12, sizeMul: 0.85 + s.size * 0.05, glitter: s.glitter }; }
  toggle(m) { const i = this.mats.indexOf(m); if (i >= 0) this.mats.splice(i, 1); else if (this.mats.length < MAX_MATS) this.mats.push(m); }
  clone() { return new Recipe(this.shape, this.color, this.mats); }
  toJSON() { return { shape: this.shape, color: this.color, mats: this.mats }; }
  static from(o) { return new Recipe(o.shape, o.color, o.mats); }
}

/* ---------- 공연 계획 + 점수 ---------- */
class ShowPlan {
  constructor() { this.fw = Array(SLOTS).fill(null); this.drone = Array(SLOTS).fill(null); }
  cost(recipes) { let c = 0;
    this.fw.forEach((rid, i) => { const r = recipes.find(x => x.id === rid); if (r) c += r.stats.cost * (i === SLOTS - 1 ? FINALE_SHELLS : 1); });
    this.drone.forEach(f => { if (f) c += DRONE_COST; }); return c; }
  toJSON() { return { fw: this.fw, drone: this.drone }; }
}
class ScoreCalculator {
  static compute(plan, recipes, terms, clientId) {
    const song = SONGS[clientId], get = id => recipes.find(r => r.id === id);
    // 박자(30): 강박 칸에 불꽃(칩 있으면 1, 없으면 0.75) + 드론 0.25
    let beat = 0; song.accents.forEach(i => { const r = get(plan.fw[i]); let v = r ? (r.stats.chip ? 1 : 0.75) : 0; if (plan.drone[i]) v += 0.25; beat += Math.min(1, v); });
    beat = 30 * beat / song.accents.length;
    // 다양성(25)
    const used = plan.fw.map(get).filter(Boolean);
    const shapes = new Set(used.map(r => r.shape)), colors = new Set(used.map(r => r.color)), forms = new Set(plan.drone.filter(Boolean));
    const variety = Math.min(25, shapes.size * 4 + colors.size * 2 + forms.size * 2);
    // 클라이맥스(30): 피날레 세기 + 갈수록 커지는가
    const inten = i => (get(plan.fw[i])?.intensity || 0) + (plan.drone[i] ? 2 : 0);
    const fin = get(plan.fw[SLOTS - 1]); const finale = fin ? 15 * clamp(fin.intensity * FINALE_SHELLS / 40, 0, 1) : 0;
    const avg = a => a.reduce((s, i) => s + inten(i), 0) / a.length;
    const build = 15 * clamp((avg([4, 5, 6, 7]) - avg([0, 1, 2, 3])) / 6 + 0.5, 0, 1) * (used.length ? 1 : 0);
    // 예산(15): 한도의 절반만 쓰면 만점, 다 쓰면 6점
    const cost = plan.cost(recipes); const ratio = cost / Math.max(1, terms.budget);
    const budget = used.length ? 15 * clamp(1.6 - 1.2 * ratio, 0, 1) : 0;
    // 위험 감점
    const risky = used.filter(r => r.stats.risk >= RISK_WARN).length; const penalty = risky * 5;
    const total = Math.round(clamp(beat + variety + finale + build - penalty + budget, 0, 100));
    return { beat: Math.round(beat), variety: Math.round(variety), climax: Math.round(finale + build), budget: Math.round(budget), penalty, total, cost,
      shapes: shapes.size, forms: forms.size, overBudget: cost > terms.budget };
  }
  static reaction(score) { return REACTION_TABLE.find(r => score >= r.min); }
}

/* ---------- 게임 상태 ---------- */
class GameState {
  constructor() { this.reset(); }
  reset() { this.money = START.money; this.rep = 0; this.revival = { market: 10, alley: 10 }; this.cleared = {}; this.tips = {};
    this.job = null; this.phase = null; this.recipes = []; this.plan = new ShowPlan(); this.result = null; }
  load() { const d = Store.load(); if (!d) return;
    Object.assign(this, { money: d.money, rep: d.rep, revival: d.revival, cleared: d.cleared || {}, tips: d.tips || {}, phase: d.phase || null });
    this.job = d.job ? Contract.from(d.job) : null; this.recipes = (d.recipes || []).map(Recipe.from);
    this.plan = new ShowPlan(); if (d.plan) { this.plan.fw = d.plan.fw.map(i => (i === null ? null : this.recipes[i]?.id ?? null)); this.plan.drone = d.plan.drone; } }
  save() { Store.save({ money: this.money, rep: this.rep, revival: this.revival, cleared: this.cleared, tips: this.tips, job: this.job, phase: this.phase,
    recipes: this.recipes, plan: { fw: this.plan.fw.map(id => { const k = this.recipes.findIndex(r => r.id === id); return k < 0 ? null : k; }), drone: this.plan.drone } }); }
  startJob(clientId) { this.job = new Contract(clientId); this.phase = 'nego'; this.recipes = []; this.plan = new ShowPlan(); this.result = null; this.save(); }
  get resumable() { return this.job && (this.phase === 'craft' || this.phase === 'editor') ? this.phase : null; }
  get nextClient() { return !this.cleared.market ? 'market' : (!this.cleared.alley ? 'alley' : null); }
}

/* ---------- 작은 UI 도구 ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const G = n => `${n < 0 ? '-' : ''}${Math.abs(Math.round(n)).toLocaleString('ko-KR')}G`;
function formThumb(name, size = 44) {
  const c = document.createElement('canvas'); c.width = c.height = size * 2; const g = c.getContext('2d');
  g.fillStyle = '#1c2540'; g.fillRect(0, 0, c.width, c.height);
  const col = COLORS[FORM_COLOR[name]]; g.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
  FORMATIONS[name](48).forEach(([x, y]) => { g.beginPath(); g.arc(size + x * size * 0.75, size + y * size * 0.75, 2.4, 0, 6.283); g.fill(); });
  return c.toDataURL();
}

/* ---------- 화면 기본 틀(다형성: 화면마다 enter/update를 다르게) ---------- */
class Screen {
  constructor(app, id) { this.app = app; this.el = document.getElementById(id); }
  get s() { return this.app.state; }
  enter() {} leave() {} update(dt) {}
  tip(key, text) { if (this.s.tips[key]) return; this.s.tips[key] = 1; this.s.save(); this.app.toast(text, 5000); }
}

/* 1. 사무실 */
class OfficeScreen extends Screen {
  enter() {
    const s = this.s, next = s.nextClient;
    const list = ['market', 'alley'].map(id => { const c = CLIENTS[id]; const done = s.cleared[id]; const open = id === next;
      return `<button class="job card ${open ? '' : 'off'}" data-id="${id}" ${open ? '' : 'disabled'}>
        <img src="a/${c.face}0.webp" alt=""><span><b>${esc(c.name)}</b><small>${esc(c.person)} · ${esc(c.type)}</small>
        <small>상권 활기 ${s.revival[id]}%</small></span><em>${done ? '완료' : open ? (s.job?.clientId === id && s.resumable ? '준비 중' : '의뢰 도착') : '잠김'}</em></button>`; }).join('');
    this.el.innerHTML = `<div class="hud"></div>
      <div class="pane card"><img class="ceo" src="a/ceo_bust.webp" alt="">
        <h2>불꽃 상권 주식회사</h2><p>손님이 끊긴 거리를 공연으로 다시 북적이게 만드는 작은 회사입니다.</p></div>
      <div class="jobs">${list}</div>
      ${next ? '' : '<div class="pane card"><h2>첫 시험판 끝!</h2><p>두 상권을 모두 살렸습니다. 다음 판에서는 광장·강변·해변으로 넓어집니다.</p></div>'}
      <div class="row"><button class="ghost" id="bReset">처음부터</button></div>`;
    this.app.hud(this.el);
    this.el.querySelectorAll('.job').forEach(b => b.onclick = () => { const id = b.dataset.id, r = this.s.job?.clientId === id && this.s.resumable;
      if (r) { this.app.go(r); return; } this.s.startJob(id); this.app.go('nego'); });
    $('#bReset', this.el).onclick = () => { if (this.el.dataset.confirm) { Store.clear(); this.s.reset(); this.s.save(); delete this.el.dataset.confirm; this.enter(); }
      else { this.el.dataset.confirm = 1; $('#bReset', this.el).textContent = '한 번 더 누르면 초기화'; } };
    this.tip('office', '의뢰를 눌러 상인회장과 계약 조건을 협상하세요.');
  }
}

/* 2. 협상 */
class NegoScreen extends Screen {
  enter() { this.turn = 0; this.revise = false; this.face = 0; this.line = this.s.job.client.intro; this.render(); this.tip('nego', '카드를 고르면 계약서 숫자가 바뀝니다. 회장님 성격에 맞춰 신뢰도 75 이상을 만드세요.'); }
  faceFor(d) { return d >= 15 ? 5 : d >= 5 ? 1 : d >= 0 ? 0 : d >= -6 ? 2 : 3; }
  render() {
    const j = this.s.job, c = j.client, t = j.terms, done = this.turn >= NEGO.length;
    this.el.style.backgroundImage = `url(a/bg_${c.bg}.webp)`;
    const bar = clamp(t.trust, 0, 100);
    const sheet = `<div class="sheet card"><h3>계약서 <small>${esc(c.name)}</small></h3>
      <div class="trust"><i style="width:${bar}%"></i><span style="left:${TRUST_RETRY}%"></span><span class="ok" style="left:${TRUST_OK}%"></span></div>
      <dl><dt>신뢰도</dt><dd>${t.trust}</dd><dt>계약금</dt><dd>${G(t.fee)}</dd><dt>선금</dt><dd>${G(t.advance)}</dd>
      <dt>제작비 한도</dt><dd>${G(t.budget)}</dd><dt>요구 점수</dt><dd>${t.req}점${t.req >= 90 ? ' ⚠' : ''}</dd><dt>허용 위험도</dt><dd>${t.risk}</dd>
      <dt>안전 운영비</dt><dd>${G(t.op)}</dd><dt>위약금</dt><dd>${Math.round(t.pen * 100)}%</dd></dl></div>`;
    let body = '';
    if (!done) {
      const T = NEGO[this.turn];
      body = `<h3 class="turn">${this.turn + 1}/${NEGO.length} · ${T.title}</h3><div class="opts">` + T.cards.map(k => {
        const fx = Object.entries(k.fx).map(([a, v]) => ({ fee: `계약금 ${v > 0 ? '+' : ''}${v}`, budget: `제작비 ${v > 0 ? '+' : ''}${v}`, req: `요구점수 ${v > 0 ? '+' : ''}${v}`,
          risk: `허용위험 ${v}`, op: `운영비 ${v}G`, pen: `위약금 ${Math.round(v * 100)}%`, adv: `선금 ${Math.round(v * 100)}%` }[a])).join(' · ');
        return `<button class="opt card" data-id="${k.id}"><b>${esc(k.name)}</b><small>${esc(fx || '기준 조건')}</small></button>`; }).join('') + '</div>';
    } else if (t.trust >= TRUST_OK) {
      body = `<div class="stamp">계약 성사</div><p class="center">선금 <b>${G(t.advance)}</b> 입금</p><button class="big" id="bGo">공방으로 가서 불꽃 만들기</button>`;
    } else if (t.trust >= TRUST_RETRY && !this.revise) {
      body = `<p class="center">"한 가지만 다시 생각해 주시겠어요?"</p><div class="opts">` +
        NEGO.map((T, i) => `<button class="opt card" data-redo="${i}"><b>${T.title}</b><small>${esc(j.card(i).name)} → 다시 고르기</small></button>`).join('') + '</div>';
    } else {
      body = `<div class="stamp no">계약 불발</div><p class="center">상담비 ${G(CONSULT_FEE)}가 들었습니다.</p><button class="big" id="bRetry">처음부터 다시 협상</button>`;
    }
    this.el.innerHTML = `<div class="hud"></div><div class="talk card"><img src="a/${c.face}${this.face}.webp" alt=""><div><b>${esc(c.person)} <small>${esc(c.type)}</small></b><p>“${esc(this.line)}”</p></div></div>${sheet}<div class="act">${body}</div>`;
    this.app.hud(this.el);
    this.el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => this.pick(b.dataset.id));
    this.el.querySelectorAll('[data-redo]').forEach(b => b.onclick = () => { this.revise = true; this.turn = +b.dataset.redo; this.line = '그 부분만 다시 얘기해 봅시다.'; this.render(); });
    const go = $('#bGo', this.el); if (go) go.onclick = () => { this.s.money += t.advance; this.s.phase = 'craft'; this.s.save(); this.app.audio.clap(1); this.app.go('craft'); };
    const re = $('#bRetry', this.el); if (re) re.onclick = () => { this.s.money -= CONSULT_FEE; this.s.job.picks = []; this.s.save(); this.enter(); };
  }
  pick(id) {
    const j = this.s.job, d = j.trustDelta(this.turn, id), card = NEGO[this.turn].cards.find(c => c.id === id);
    j.picks[this.turn] = id; this.face = this.faceFor(d); this.line = card.say[j.personality] + `  (신뢰도 ${d >= 0 ? '+' : ''}${d})`;
    this.turn = this.revise ? NEGO.length : this.turn + 1; this.s.save(); this.app.audio.kick(0.4); this.render();
  }
}

/* 3. 공방(불꽃 만들기) — 미리보기 캔버스 포함 */
class PreviewStage {
  constructor(canvas, audio) { this.cv = canvas; this.ctx = canvas.getContext('2d'); this.fx = document.createElement('canvas').getContext('2d');
    this.fw = new FireworkSystem(new EventBus(), audio); this.fw.setCap(1500); this.scene = { W: 0, H: 0, horizonY: 0, wind: 4 }; this.resize(); }
  resize() { const r = this.cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return;
    for (const c of [this.cv, this.fx.canvas]) { c.width = r.width * d; c.height = r.height * d; }
    this.ctx.setTransform(d, 0, 0, d, 0, 0); this.fx.setTransform(d, 0, 0, d, 0, 0); this.d = d;
    Object.assign(this.scene, { W: r.width, H: r.height * 1.6, horizonY: r.height * 0.98 }); }
  fire(recipe) { if (!this.scene.W) this.resize(); this.fw.launch(0.5, 0.4, SHAPE_DEF[recipe.shape].pattern, COLOR_DEF[recipe.color].key, this.scene, recipe.mods); }
  update(dt) { this.fw.update(dt, this.scene); const c = this.ctx, W = this.scene.W, H = this.cv.height / this.d;
    c.fillStyle = '#0d1326'; c.fillRect(0, 0, W, H); this.fw.draw(this.fx, dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.drawImage(this.fx.canvas, 0, 0); c.globalCompositeOperation = 'source-over'; c.setTransform(this.d, 0, 0, this.d, 0, 0); }
}
class CraftScreen extends Screen {
  enter() { this.draft = this.s.recipes.length ? this.s.recipes[this.s.recipes.length - 1].clone() : new Recipe('chrys', 'red', []); this.render();
    this.tip('craft', '모양·색·재료를 골라 불꽃을 설계하세요. 위험도가 계약서의 허용 위험도를 넘으면 쓸 수 없습니다.'); }
  leave() { this.preview = null; }
  render() {
    const t = this.s.job.terms, c = this.s.job.client, st = this.draft.stats, bad = st.risk > t.risk, warn = st.risk >= RISK_WARN && !bad;
    const pick = (obj, cur, pre, attr) => Object.entries(obj).map(([k, v]) => `<button class="tile ${k === cur ? 'on' : ''}" data-${attr}="${k}"><img src="a/${pre}_${k}.webp" alt=""><small>${esc(v.name)}</small></button>`).join('');
    const mats = Object.entries(MATERIALS).map(([k, m]) => `<button class="tile ${this.draft.mats.includes(k) ? 'on' : ''}" data-mat="${k}"><img src="a/m_${k}.webp" alt=""><small>${esc(m.name)}<br>${m.cost}G · ${esc(m.desc)}</small></button>`).join('');
    const book = this.s.recipes.map(r => `<span class="chip card"><img src="a/s_${r.shape}.webp" alt="">${esc(r.label)} <small>${r.stats.cost}G·위험${r.stats.risk}</small><button data-del="${r.id}" aria-label="삭제">×</button></span>`).join('') || '<small class="muted">아직 저장한 불꽃이 없습니다</small>';
    this.el.style.backgroundImage = `url(a/bg_No04a.webp)`;
    this.el.innerHTML = `<div class="hud"></div>
      <div class="rule card">허용 위험도 <b>${t.risk}</b> · 제작비 한도 <b>${G(t.budget)}</b> · 불꽃 <b>${c.minShapes}종</b> 이상 필요</div>
      <canvas class="pv"></canvas>
      <div class="build card"><h4>모양</h4><div class="tiles">${pick(SHAPE_DEF, this.draft.shape, 's', 'shape')}</div>
        <h4>색 (안료)</h4><div class="tiles">${pick(COLOR_DEF, this.draft.color, 'm', 'color')}</div>
        <h4>재료 <small>최대 ${MAX_MATS}개</small></h4><div class="tiles">${mats}</div>
        <div class="stats"><span>비용 <b>${st.cost}G</b></span><span>크기 ${st.size}</span><span>알갱이 ${st.density}</span><span>지속 ${st.dur}</span>
          <span class="${bad ? 'red' : warn ? 'amber' : ''}">위험 ${st.risk}${bad ? ' 허가 불가' : warn ? ' 감점' : ''}</span></div>
        <div class="row"><button id="bFire">미리 쏴 보기</button><button id="bSave" ${bad || this.s.recipes.length >= MAX_RECIPES ? 'disabled' : ''}>설계 저장</button></div></div>
      <div class="book">${book}</div>
      <div class="row"><button class="ghost" id="bBack">협상 결과 보기</button><button class="big" id="bNext" ${this.s.recipes.length ? '' : 'disabled'}>공연 짜러 가기</button></div>`;
    this.app.hud(this.el);
    const cv = $('.pv', this.el); this.preview = new PreviewStage(cv, this.app.audio);
    this.el.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => { this.draft.shape = b.dataset.shape; this.render(); this.preview.fire(this.draft); });
    this.el.querySelectorAll('[data-color]').forEach(b => b.onclick = () => { this.draft.color = b.dataset.color; this.render(); this.preview.fire(this.draft); });
    this.el.querySelectorAll('[data-mat]').forEach(b => b.onclick = () => { this.draft.toggle(b.dataset.mat); this.render(); });
    this.el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const id = +b.dataset.del; this.s.recipes = this.s.recipes.filter(r => r.id !== id);
      this.s.plan.fw = this.s.plan.fw.map(x => (x === id ? null : x)); this.s.save(); this.render(); });
    $('#bFire', this.el).onclick = () => { this.app.audio.init(); this.preview.fire(this.draft); };
    $('#bSave', this.el).onclick = () => { this.s.recipes.push(this.draft); this.draft = this.draft.clone(); this.s.save(); this.app.toast('설계를 저장했습니다'); this.render(); };
    $('#bNext', this.el).onclick = () => { this.s.phase = 'editor'; this.s.save(); this.app.go('editor'); };
    $('#bBack', this.el).onclick = () => this.app.toast(`계약: 계약금 ${G(t.fee)} · 요구 ${t.req}점 · 위약금 ${Math.round(t.pen * 100)}%`);
  }
  update(dt) { this.preview?.update(dt); }
}

/* 4. 공연 짜기(슬롯형 편집기) */
class EditorScreen extends Screen {
  enter() { this.thumbs = this.thumbs || Object.fromEntries(Object.keys(FORM_DEF).map(k => [k, formThumb(k)])); this.sheet = null; this.render();
    this.tip('editor', '★ 칸은 음악의 강한 박자입니다. 여기에 불꽃을 두면 점수가 오르고, 타이밍 칩이 있으면 더 정확합니다. 8번은 피날레(3발 연속)!'); }
  render() {
    const s = this.s, t = s.job.terms, c = s.job.client, song = SONGS[s.job.clientId], plan = s.plan;
    const sc = ScoreCalculator.compute(plan, s.recipes, t, s.job.clientId), need = sc.cost + t.op;
    const cell = (track, i) => { const v = plan[track][i];
      if (track === 'fw') { const r = s.recipes.find(x => x.id === v);
        return `<button class="slot ${song.accents.includes(i) ? 'acc' : ''} ${i === SLOTS - 1 ? 'fin' : ''}" data-t="fw" data-i="${i}">${r ? `<img src="a/s_${r.shape}.webp" alt=""><i class="dot c-${r.color}"></i>${r.stats.chip ? '<i class="tag">칩</i>' : ''}` : '+'}</button>`; }
      return `<button class="slot ${song.accents.includes(i) ? 'acc' : ''} ${i === SLOTS - 1 ? 'fin' : ''}" data-t="drone" data-i="${i}">${v ? `<img src="${this.thumbs[v]}" alt="">` : '+'}</button>`; };
    const idx = [...Array(SLOTS).keys()];
    const okReq = sc.total >= t.req, okS = sc.shapes >= c.minShapes, okF = sc.forms >= c.minForms;
    this.el.style.backgroundImage = `url(a/bg_No04c.webp)`;
    this.el.innerHTML = `<div class="hud"></div>
      <div class="score card"><div><small>예상 점수</small><b class="${okReq ? 'ok' : 'red'}">${sc.total}</b><small>/ 요구 ${t.req}</small></div>
        <ul><li>박자 ${sc.beat}/30</li><li>다양성 ${sc.variety}/25</li><li>클라이맥스 ${sc.climax}/30</li><li>예산 ${sc.budget}/15</li>${sc.penalty ? `<li class="red">위험 -${sc.penalty}</li>` : ''}</ul></div>
      <div class="checks"><span class="${okS ? 'ok' : ''}">불꽃 ${sc.shapes}/${c.minShapes}종</span><span class="${okF ? 'ok' : ''}">드론 대형 ${sc.forms}/${c.minForms}종</span>
        <span class="${sc.overBudget ? 'red' : 'ok'}">제작비 ${G(sc.cost)} / ${G(t.budget)}</span></div>
      <div class="grid card"><div class="lab"></div>${idx.map(i => `<div class="lab ${song.accents.includes(i) ? 'acc' : ''}">${song.accents.includes(i) ? '★' : ''}${i + 1}<small>${SECTIONS[i]}</small></div>`).join('')}
        <div class="lab">불꽃</div>${idx.map(i => cell('fw', i)).join('')}<div class="lab">드론</div>${idx.map(i => cell('drone', i)).join('')}</div>
      <div id="picker"></div>
      <div class="row"><button class="ghost" id="bCraft">불꽃 더 만들기</button>
        <button class="big" id="bShow" ${sc.overBudget || sc.cost === 0 || s.money < need || !okS || !okF ? 'disabled' : ''}>공연 시작 (${G(need)})</button></div>
      ${s.money < need ? `<p class="center red">자금이 부족합니다 (보유 ${G(s.money)})</p>` : ''}`;
    this.app.hud(this.el);
    this.el.querySelectorAll('.slot').forEach(b => b.onclick = () => this.open(b.dataset.t, +b.dataset.i));
    $('#bCraft', this.el).onclick = () => { this.s.phase = 'craft'; this.s.save(); this.app.go('craft'); };
    $('#bShow', this.el).onclick = () => { this.app.audio.init(); this.app.go('show'); };
    if (this.sheet) this.open(this.sheet.t, this.sheet.i);
  }
  open(track, i) {
    this.sheet = { t: track, i }; const box = $('#picker', this.el), s = this.s;
    const items = track === 'fw'
      ? s.recipes.map(r => `<button class="tile ${s.plan.fw[i] === r.id ? 'on' : ''}" data-v="${r.id}"><img src="a/s_${r.shape}.webp" alt=""><small>${esc(r.label)}<br>${r.stats.cost * (i === SLOTS - 1 ? FINALE_SHELLS : 1)}G</small></button>`).join('')
      : Object.entries(FORM_DEF).map(([k, n]) => `<button class="tile ${s.plan.drone[i] === k ? 'on' : ''}" data-v="${k}"><img src="${this.thumbs[k]}" alt=""><small>${n}<br>${DRONE_COST}G</small></button>`).join('');
    box.innerHTML = `<div class="sheetbox card"><h4>${i + 1}번 칸 · ${track === 'fw' ? '불꽃' : '드론 대형'}${i === SLOTS - 1 && track === 'fw' ? ' (피날레 3발)' : ''}</h4>
      <div class="tiles">${items}<button class="tile" data-v="">비우기</button></div><button class="ghost" id="bClose">닫기</button></div>`;
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const v = b.dataset.v;
      s.plan[track][i] = v === '' ? null : (track === 'fw' ? +v : v); s.save(); this.app.audio.kick(0.3); this.sheet = null; this.render(); });
    $('#bClose', box).onclick = () => { this.sheet = null; box.innerHTML = ''; };
  }
}

/* 5. 공연 무대(실시간) */
class ShowStage {
  constructor(cv, audio) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.audio = audio; this.bus = new EventBus();
    [this.fx, this.refl, this.lit, this.tint] = [0, 0, 0, 0].map(() => document.createElement('canvas').getContext('2d'));
    this.fw = new FireworkSystem(this.bus, audio); this.sky = new NightSky(); this.meter = new ReactionMeter(this.bus);
    this.q = 'high'; this.swarm = new DroneSwarm(QUALITY.high.drones); this.lightsOn = 0; this.time = 0;
    this.scene = { W: 0, H: 0, horizonY: 0, wind: 6, droneBox: { cx: 0, cy: 0, r: 0 } };
  }
  async load(venueKey, meta) {
    this.venue = new Venue({ key: venueKey }, meta); await this.venue.load();
    if (!this.crowd) { const [c1, c2, ...sm] = await Promise.all(['crowd1', 'crowd2', 'smoke1', 'smoke2', 'smoke3'].map(n => loadImg(`a/${n}.webp`)));
      this.crowd = new Crowd(c2, c1); this.smokeImgs = sm; }
    this.resize();
  }
  setQuality(q) { this.q = q; const Q = QUALITY[q]; this.fw.setCap(Q.particles); this.fw.glow = q === 'high'; this.swarm.setCount(Q.drones); this.resize(); }
  resize() {
    const r = this.cv.getBoundingClientRect(); if (!r.width || !this.venue) return; const d = Math.min(devicePixelRatio || 1, QUALITY[this.q].dpr);
    for (const c of [this.cv, this.fx.canvas, this.refl.canvas, this.lit.canvas, this.tint.canvas]) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    this.dpr = d; const W = r.width, H = r.height; Object.assign(this.scene, { W, H });
    [this.ctx, this.fx, this.refl, this.lit, this.tint].forEach(c => c.setTransform(d, 0, 0, d, 0, 0));
    const img = this.venue.night, sc = Math.max(W / img.width, H / img.height), w = img.width * sc, h = img.height * sc;
    this.bg = { x: (W - w) / 2, y: (H - h) * 0.35, w, h }; this.scene.horizonY = this.bg.y + h * this.venue.meta.horizon;
    this.scene.droneBox = { cx: W * 0.5, cy: this.scene.horizonY * 0.5, r: Math.min(W * 0.34, this.scene.horizonY * 0.26) };
    this.cityLights = this.venue.meta.lights.map(([x, y], i) => ({ x: this.bg.x + x * w, y: this.bg.y + y * h, th: i / this.venue.meta.lights.length, ph: rand(0, 6) }));
    this.sky.build(this.cv.width, this.cv.height, this.scene.horizonY * d); this.crowd.setup(W);
    this.swarm.placed = false; this.swarm.setFormation(this.swarm.form, 'white', this.scene, 0);
  }
  update(dt) { this.time += dt; this.scene.wind = 6 + Math.sin(this.time * 0.2) * 4; this.fw.update(dt, this.scene); this.swarm.update(dt, this.scene, this.lightsOn);
    this.meter.update(dt); const st = this.meter.stage; this.crowd.update(dt, STAGES[st].bob, st); }
  draw(dt, baseRevival) {
    const ctx = this.ctx, S = this.scene, W = S.W, H = S.H, v = this.venue, bg = this.bg, f = this.fw.flash, fc = this.fw.flashColor, d = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0); this.sky.draw(ctx, this.time); ctx.setTransform(d, 0, 0, d, 0, 0);
    if (f > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${fc[0]},${fc[1]},${fc[2]},${Math.min(0.16, f * 0.11)})`; ctx.fillRect(0, 0, W, S.horizonY); ctx.globalCompositeOperation = 'source-over'; }
    for (const m of this.fw.smokes) { ctx.globalAlpha = m.a * (0.5 + f * 1.5); ctx.drawImage(this.smokeImgs[m.img], m.x - m.r, m.y - m.r, m.r * 2, m.r * 2); } ctx.globalAlpha = 1;
    this.swarm.draw(ctx, 1); this.fw.draw(this.fx, dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(this.fx.canvas, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.drawImage(v.night, bg.x, bg.y, bg.w, bg.h);
    const on = baseRevival + this.meter.revival * 0.85; ctx.globalCompositeOperation = 'lighter';
    for (const L of this.cityLights) { if (L.th > on) continue; const a = 0.55 + 0.25 * Math.sin(this.time * 1.5 + L.ph); ctx.fillStyle = `rgba(255,205,130,${a})`; ctx.fillRect(L.x - 1, L.y - 1, 2.2, 2.2); }
    ctx.globalCompositeOperation = 'source-over';
    if (f > 0.02) { const l = this.lit; l.setTransform(d, 0, 0, d, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H); l.drawImage(v.day, bg.x, bg.y, bg.w, bg.h);
      l.globalCompositeOperation = 'source-atop'; l.fillStyle = `rgba(${fc[0]},${fc[1]},${fc[2]},0.45)`; l.fillRect(0, 0, W, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(0.42, f * 0.3); ctx.drawImage(l.canvas, 0, 0); ctx.globalAlpha = 1; ctx.setTransform(d, 0, 0, d, 0, 0); }
    this.crowd.draw(ctx, W, H, f, fc, this.tint, d);
  }
}
class ShowScreen extends Screen {
  async enter() {
    const s = this.s, t = s.job.terms, c = s.job.client;
    this.el.innerHTML = `<div class="showhud"><span class="card" id="react"><img id="rface" src="a/face1.webp" alt=""><b id="rtxt">무관심</b></span><span class="card" id="venueName">${esc(c.venueName)}</span></div>
      <button class="finale gone" id="bFinale">피날레!</button><div class="loading card" id="ld">무대 준비 중…</div>`;
    this.app.cv.classList.remove('gone');
    this.stage = this.stage || new ShowStage(this.app.cv, this.app.audio);
    const meta = await (this.metaP = this.metaP || fetch('a/venues.json').then(r => r.json()));
    await this.stage.load(c.venue, meta[c.venue]);
    if (this.app.lowQuality) this.stage.setQuality('low');
    $('#ld', this.el)?.remove();
    // 비용 지불
    const cost = s.plan.cost(s.recipes); s.money -= cost + t.op;
    this.ledger = [['선금(계약 때 받음)', t.advance], ['제작비', -cost], ['안전 운영비', -t.op]];
    this.crowdGain = 0.14 * clamp((ScoreCalculator.compute(s.plan, s.recipes, t, s.job.clientId).total - 35) / 60, 0, 1);  // 계획이 좋을수록 관객이 더 크게 반응
    this.misfires = 0; this.tapBonus = 0; this.stage.meter.reset(); this.stage.lightsOn = 0; this.time = 0; this.beatI = -1; this._st = -1;
    if (!this.hooked) { this.hooked = true; this.stage.bus.on('misfire', () => { this.misfires++; this.app.toast('불발! -10점'); });
      this.stage.bus.on('burst', () => { this.stage.meter.v = Math.min(1, this.stage.meter.v + this.crowdGain); }); }
    this.stage.fw.shells = []; this.tapped = false;
    this.buildCues(); this.running = true; this.audio = this.app.audio; this.audio.pad(SONGS[s.job.clientId].chords[0], 1, BEAT * 8);
  }
  leave() { this.running = false; this.app.cv.classList.add('gone'); }
  buildCues() {
    const s = this.s, plan = s.plan, cues = [], first = s.job.client.first, get = id => s.recipes.find(r => r.id === id);
    const slotT = i => (PRE_BEATS + i * SLOT_BEATS) * BEAT;
    cues.push({ t: 0, k: 'form', name: 'ground' }, { t: BEAT, k: 'lights', v: 1 });
    for (let i = 0; i < SLOTS; i++) {
      if (plan.drone[i]) cues.push({ t: slotT(i) - BEAT, k: 'form', name: plan.drone[i] });
      const r = get(plan.fw[i]); if (!r) continue;
      const shots = i === SLOTS - 1 ? [[0.5, 0], [0.25, 0.5], [0.75, 1]] : [[[0.35, 0.65, 0.5][i % 3], 0]];
      shots.forEach(([x, off]) => { const h = 0.32 + r.stats.size * 0.02, burst = slotT(i) + off * BEAT, jit = r.stats.chip ? 0 : rand(-0.16, 0.16);
        const fizzle = !first && r.stats.risk >= RISK_WARN && Math.random() < MISFIRE_P;
        cues.push({ t: burst + jit - FireworkSystem.riseTime(h), k: 'fw', r, x, h, fizzle }); });
    }
    this.finaleT = slotT(SLOTS - 1); this.endT = slotT(SLOTS) + 5 * BEAT;
    cues.push({ t: slotT(SLOTS) + 2 * BEAT, k: 'form', name: 'ground' }, { t: slotT(SLOTS) + 3 * BEAT, k: 'lights', v: 0 });
    this.cues = cues.sort((a, b) => a.t - b.t); this.ci = 0;
  }
  update(dt) {
    if (!this.running) return; const st = this.stage, s = this.s; this.time += dt;
    while (this.ci < this.cues.length && this.cues[this.ci].t <= this.time) { const c = this.cues[this.ci++];
      if (c.k === 'fw') st.fw.launch(c.x, c.h, SHAPE_DEF[c.r.shape].pattern, COLOR_DEF[c.r.color].key, st.scene, { ...c.r.mods, fizzle: c.fizzle });
      else if (c.k === 'form') { st.swarm.setFormation(c.name, FORM_COLOR[c.name] || 'white', st.scene); if (c.name !== 'ground') st.bus.emit('formation', {}); }
      else if (c.k === 'lights') st.lightsOn = c.v; }
    // 음악: 박마다 북, 강박 칸 시작에 박수, 2마디마다 화음
    const beat = Math.floor(this.time / BEAT);
    if (beat > this.beatI) { this.beatI = beat; const slot = Math.floor((beat - PRE_BEATS) / SLOT_BEATS), inSlot = (beat - PRE_BEATS) % SLOT_BEATS;
      if (beat >= 2 && this.time < this.endT - 3 * BEAT) this.audio.kick(slot >= SLOTS - 1 ? 1 : 0.6);
      if (slot >= 0 && slot < SLOTS && inSlot === 0) { if (SONGS[s.job.clientId].accents.includes(slot)) this.audio.clap(1); if (slot % 2 === 0) this.audio.pad(SONGS[s.job.clientId].chords[(slot / 2) % 4], 0.9, BEAT * 8); } }
    // 피날레 버튼(정확히 누르면 보너스)
    const fb = $('#bFinale', this.el);
    if (fb && this.time > this.finaleT - 1.6 * BEAT && this.time < this.finaleT + 0.6 && !this.tapped) { fb.classList.remove('gone');
      fb.onclick = () => { this.tapped = true; fb.classList.add('gone'); const err = Math.abs(this.time - this.finaleT);
        if (err < 0.45) { this.tapBonus = 5; this.app.toast('완벽한 피날레! +5'); for (const x of [0.15, 0.85]) st.fw.launch(x, 0.42, 'chrys', 'gold', st.scene, { glitter: true }); } else this.app.toast('조금 빗나갔어요'); }; }
    else if (fb && this.time >= this.finaleT + 0.6) fb.classList.add('gone');
    st.update(dt); st.draw(dt, (s.revival[s.job.clientId] || 0) / 100);
    const stg = st.meter.stage; if (stg !== this._st) { this._st = stg; $('#rface', this.el).src = `a/face${stg + 1}.webp`; $('#rtxt', this.el).textContent = STAGES[stg].name; }
    if (this.time > this.endT) { this.running = false; this.finish(); }
  }
  finish() {
    const s = this.s, t = s.job.terms, c = s.job.client;
    const base = ScoreCalculator.compute(s.plan, s.recipes, t, s.job.clientId);
    const total = clamp(base.total - this.misfires * 10 + this.tapBonus, 0, 100), ok = total >= t.req, rx = ScoreCalculator.reaction(total);
    if (ok) { this.ledger.push(['잔금', t.fee - t.advance]); s.money += t.fee - t.advance; } else { const p = Math.round(t.fee * t.pen); this.ledger.push(['위약금', -p]); s.money -= p; }
    s.rep += rx.rep; const before = s.revival[s.job.clientId]; s.revival[s.job.clientId] = Math.min(100, before + rx.revive);
    if (ok) s.cleared[s.job.clientId] = true; s.phase = 'done';
    s.result = { base, total, ok, rx, req: t.req, misfires: this.misfires, tap: this.tapBonus, ledger: this.ledger, before, after: s.revival[s.job.clientId], name: c.name };
    s.save(); this.tapped = false; this.app.go('result');
  }
}

/* 6. 결과 */
class ResultScreen extends Screen {
  enter() {
    const r = this.s.result, c = CLIENTS[this.s.job.clientId], b = r.base, net = r.ledger.reduce((a, x) => a + x[1], 0);
    this.el.style.backgroundImage = `url(a/bg_${c.venue === 'No06' ? 'No06' : 'No07a'}.webp)`;
    this.el.innerHTML = `<div class="hud"></div><div class="res card">
      <h2>${esc(r.name)} 공연 결과</h2>
      <div class="big-score"><b>${r.total}</b><small>/ 요구 ${r.req}점</small></div>
      <div class="stamp ${r.ok ? '' : 'no'}">${r.ok ? '계약 이행' : '기준 미달'}</div>
      <ul class="bd"><li>박자 ${b.beat}</li><li>다양성 ${b.variety}</li><li>클라이맥스 ${b.climax}</li><li>예산 ${b.budget}</li>
        ${b.penalty ? `<li class="red">위험 감점 -${b.penalty}</li>` : ''}${r.misfires ? `<li class="red">불발 -${r.misfires * 10}</li>` : ''}${r.tap ? `<li class="ok">피날레 +${r.tap}</li>` : ''}</ul>
      <p>관객 반응 <b>${r.rx.name}</b> · 평판 ${r.rx.rep >= 0 ? '+' : ''}${r.rx.rep}</p>
      <div class="revive"><span>상권 활기</span><div class="bar"><i style="width:${r.before}%"></i><i class="up" style="width:${r.after - r.before}%"></i></div><b>${r.before}% → ${r.after}%</b></div>
      <table>${r.ledger.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="${v < 0 ? 'red' : 'ok'}">${v >= 0 ? '+' : ''}${G(v)}</td></tr>`).join('')}
        <tr class="sum"><td>이번 의뢰 합계</td><td>${net >= 0 ? '+' : ''}${G(net)}</td></tr></table>
      <button class="big" id="bOffice">${r.ok ? '사무실로 돌아가기' : '다시 도전하기'}</button></div>`;
    this.app.hud(this.el);
    $('#bOffice', this.el).onclick = () => this.app.go('office');
  }
}

/* ---------- 앱 ---------- */
class App {
  constructor() {
    this.state = new GameState(); this.state.load(); this.audio = new AudioFX(); this.cv = document.getElementById('cv');
    this.screens = { office: new OfficeScreen(this, 'sOffice'), nego: new NegoScreen(this, 'sNego'), craft: new CraftScreen(this, 'sCraft'),
      editor: new EditorScreen(this, 'sEditor'), show: new ShowScreen(this, 'sShow'), result: new ResultScreen(this, 'sResult') };
    this.cur = null; this.lowQuality = false;
    document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; this.audio.suspend(this.hidden); });
    addEventListener('resize', () => { this.screens.show.stage?.resize(); this.cur?.preview?.resize(); });
    document.addEventListener('pointerdown', () => this.audio.init(), { once: true });
    let last = performance.now(), fpsT = 0, fpsN = 0;
    const loop = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!this.hidden && this.cur) { this.cur.update(dt);
        if (this.cur === this.screens.show && this.cur.running) { fpsT += dt; fpsN++; if (fpsT > 4 && !this.lowQuality) { if (fpsN / fpsT < 42) { this.lowQuality = true; this.screens.show.stage.setQuality('low'); this.toast('기기 성능에 맞춰 화질을 낮췄습니다'); } fpsT = -1e9; } } }
      requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    this.go(this.state.resumable || 'office');
  }
  go(name) { this.cur?.leave(); Object.values(this.screens).forEach(sc => sc.el.classList.add('gone'));
    const sc = this.screens[name]; sc.el.classList.remove('gone'); sc.el.scrollTop = 0; this.cur = sc; sc.enter(); }
  hud(el) { const s = this.state; $('.hud', el).innerHTML = `<span class="card">자금 <b>${G(s.money)}</b></span><span class="card">평판 <b>${s.rep}</b></span>`; }
  toast(text, ms = 2200) { const t = document.getElementById('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('on'), ms); }
}
window.app = new App();
