// [assets.js] 그림 불러오기: 장식·효과·소품·바탕 그림, 아틀라스(묶음 그림) 만들기 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
function decDraw(c, k, sx, sy, w, a) { const im = FXI[k]; if (!im || a <= 0.01) return; const h = w * im.height / im.width; c.globalAlpha = Math.min(1, a); c.drawImage(im, sx - w / 2, sy - h / 2, w, h); c.globalAlpha = 1; }
function fxDraw(c, k, sx, sy, w, rot, a, hk) { const im = FXI[k]; if (!im || a <= 0.01) return; const h = (hk || 1) * w * im.height / im.width; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, a); c.translate(sx, sy); if (rot) c.rotate(rot); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); }
const TWR = { ok: null, burnt: null, gr: null, grb: null, gt: null, gtb: null }; // 망루 그림 (온전 / 불탄, 지피티 생성) — 탄 망루는 실제 높이 비율 0.76
const ENVI = { ok: false };
// 지형(바이옴): 장마다 바닥·얼룩·가장자리 소품이 바뀜 (bg/ 폴더 그림, 지피티 생성). g=바닥, p=얼룩, edge/mid=[소품, 높이, 비중], strip=숲 띠, top=위쪽 성벽, water=양옆 물
const BIO = {
  forest: { fl: [["bush", 34, 2], ["stump", 34, 1], ["log", 34, 1], ["boulders", 40, 1]], g: "forest", strip: 1, grass: 1, edge: [["tree_pine", 130, 3], ["tree_leaf", 118, 2], ["boulders", 46, 1]], mid: [["log", 30, 1], ["stump", 32, 1], ["bush", 30, 2]] },
  farm: { fl: [["crops", 48, 3], ["haystack", 50, 2], ["stonewall", 30, 2], ["scarecrow", 44, 1], ["wellsweep", 60, 1]], p: "farm", strip: 1, grass: 1, edge: [["farmhouse", 92, 1], ["haystack", 58, 2], ["crops", 48, 3], ["tree_leaf", 112, 2], ["wellsweep", 68, 1], ["scarecrow", 48, 1]], mid: [["stonewall", 26, 1], ["bush", 28, 1]] },
  field2: { wall: 1, fl: [["bush", 30, 1], ["boulders", 34, 1]], g: "field2", edge: [["ridge", 150, 3], ["boulders", 46, 1], ["bush", 32, 1]], mid: [["boulders", 26, 1]] }, /* 삼국지 천하대결: 풀·흙 바닥 */
  plain: { fl: [["stakes", 36, 2], ["supplies", 40, 2], ["boulders", 36, 1], ["bush", 30, 1]], strip: 1, grass: 1, edge: [["stakes", 38, 2], ["supplies", 46, 2], ["beacon", 78, 1], ["fortwall_ruin", 56, 1], ["tree_leaf", 112, 2], ["boulders", 44, 1]], mid: [["boulders", 30, 1], ["bush", 28, 1]] },
  canyon: { fl: [["boulders", 50, 3], ["riverrocks", 34, 2]], g: "canyon", wall: 1, edge: [["boulders", 72, 3], ["tree_pine", 118, 1], ["riverrocks", 42, 2]], mid: [["riverrocks", 26, 1], ["log", 28, 1]] },
  gate: { fl: [["stakes", 36, 2], ["supplies", 40, 2], ["ladder", 50, 1], ["boulders", 30, 1]], p: "paving", strip: 1, grass: 1, top: ["fortwall", "forttower"], edge: [["stakes", 38, 2], ["supplies", 46, 2], ["ladder", 66, 1], ["ram", 58, 1], ["trebuchet", 92, 1]], mid: [["boulders", 28, 1]] },
  steppe: { fl: [["campfire", 34, 1], ["corral", 46, 2], ["n_standard", 56, 1], ["boulders", 32, 1], ["yurt", 62, 1]], g: "steppe", edge: [["yurt", 78, 3], ["yurt_chief", 92, 1], ["corral", 52, 2], ["campfire", 38, 1], ["n_standard", 68, 1], ["boulders", 40, 1]], mid: [["boulders", 26, 1]] },
  river: { fl: [["reeds", 44, 3], ["riverrocks", 30, 2], ["cargo", 34, 1]], water: 1, grass: 1, edge: [["reeds", 52, 3], ["pier", 46, 1], ["ferryhut", 88, 1], ["moorposts", 42, 1], ["cargo", 38, 1], ["riverrocks", 34, 1]], mid: [["riverrocks", 24, 1]] },
  snow: { fl: [["snowrocks", 40, 3], ["icepond", 36, 1], ["snowcart", 40, 1], ["snowdead", 90, 1]], g: "snow", edge: [["snowpine", 128, 3], ["snowdead", 108, 2], ["snowrocks", 48, 2], ["snowcliff", 80, 1], ["icepond", 38, 1], ["snowcart", 42, 1]], mid: [["snowrocks", 26, 1]] },
  city: { fl: [["supplies", 40, 2], ["ladder", 50, 1], ["boulders", 30, 1], ["house_burnt", 80, 1]], g: "paving", top: ["citywall", "citygate"], edge: [["house_burnt", 92, 2], ["ladder", 66, 1], ["ram", 58, 1], ["trebuchet", 92, 1], ["supplies", 44, 1]], mid: [["boulders", 26, 1]] } };
const BIOI = {}, BIOP = new Map(); // 그림은 처음 쓸 때 불러옴
/* 소품 그림: 거점 깃발(게이지), 군량 수레, 낙석 */
function propsDraw(c, W) { const z = cam.z, fl = bioImg("x_flag"), cart = bioImg("x_cart");
  if (fl && W.gaugeList) for (const G of W.gaugeList) { const [gx, gy] = w2s(G.x, G.y), h = 84 * z, w = h * fl.width / fl.height; c.drawImage(fl, gx - w * 0.3, gy - h * 0.95, w, h); }
  if (cart) for (const S of W.squads) if (S.name === "군량 수레" && S.alive) { const m = S.members.find(j => W.alive[j]); if (m === undefined) continue; const [x, y] = w2s(W.x[m], W.y[m]), h = 54 * z, w = h * cart.width / cart.height, hit = W.hit[m] > 0 ? Math.sin(performance.now() / 25) * 2 * z : 0; c.drawImage(cart, x - w / 2 + hit, y - h * 0.8, w, h); }
  if (W.hazards) for (let k = 0; k < W.hazards.length; k++) { const Z = W.hazards[k]; if (Z.burn) continue; const R = Z.rk || (Z.rk = [1, 2, 3].map(q => [((k * 7 + q * 13) % 9) / 9 - 0.5, ((k * 5 + q * 11) % 7) / 7 - 0.5, "x_rock" + (1 + ((k + q) % 4)), 0.6 + ((k + q) % 3) * 0.2]));
    const pre = Z.at - W.t; for (const [ox, oy, key, sc] of R) { const im = bioImg(key); if (!im) continue; const [x, y] = w2s(Z.x + ox * Z.r, Z.y + oy * Z.r * 0.6), h = 34 * sc * z, w = h * im.width / im.height;
      if (pre > 0) { if (pre > 1.2) continue; const dy = pre / 1.2 * 420 * z; c.globalAlpha = 0.95; c.drawImage(im, x - w / 2, y - h * 0.8 - dy, w, h); c.globalAlpha = 1; } else c.drawImage(im, x - w / 2, y - h * 0.8, w, h); } } }
function bioImg(k) { const v = BIOI[k]; if (v) return v.complete && v.naturalWidth ? v : null; const i = new Image(); i.src = "bg/" + k + ".webp"; BIOI[k] = i; return null; }
function bioPat(c, k) { const im = bioImg(k); if (!im) return null; let P = BIOP.get(k); if (!P) { P = c.createPattern(im, "repeat"); BIOP.set(k, P); } return P; }
function bioOf(W) { return W.def.bio && BIO[W.def.bio] ? BIO[W.def.bio] : null; }
// G1.3 UI 틀 64~71 (지피티 승인, 글자는 코드 · 틀은 9-slice)
(() => { const r = document.documentElement.style, u = (k, v) => r.setProperty(k, `url("${v}")`); u("--ui-top", UIA.top); UIA.btn.forEach((v, i) => u("--ui-btn" + (i + 1), v)); UIA.card.forEach((v, i) => u("--ui-card" + (i + 1), v)); UIA.cmd.forEach((v, i) => u("--ui-cmd" + (i + 1), v)); u("--ui-ribbon", UIA.ribbon); u("--ui-result", UIA.result); })();
function tintImg(img, T, x0f) { const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g = cv.getContext("2d"); g.drawImage(img, 0, 0); try { const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, x0 = Math.ceil(cv.width * (x0f || 0));
  for (let y = 0; y < cv.height; y++) for (let x = x0; x < cv.width; x++) { const k = (y * cv.width + x) * 4; if (p[k + 3] < 20) continue; const r = p[k], gg = p[k + 1], b = p[k + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); if (mx - mn < 40) continue; const L = (r * 0.3 + gg * 0.59 + b * 0.11) / 150; p[k] = Math.min(255, T[0] * L); p[k + 1] = Math.min(255, T[1] * L); p[k + 2] = Math.min(255, T[2] * L); }
  g.putImageData(d, 0, 0); } catch (e) {} cv.complete = true; cv.naturalWidth = cv.width; cv.naturalHeight = cv.height; return cv; }
const TEAMRGB = [[205, 46, 38], [64, 78, 170]]; // 아군 붉은색 · 적 남색 (모든 깃발·표식 공통)
const UII = { wedge: UIA.wedge.map(v => { const i = new Image(); i.src = v; return i; }), btn: UIA.btn.map(v => { const i = new Image(); i.src = v; return i; }), tag: { a: UIA.tag.a.map(v => { const i = new Image(); i.src = v; return i; }), e: UIA.tag.e.map(v => { const i = new Image(); i.src = v; return i; }) } };
for (const sd of ["a", "e"]) UII.tag[sd].forEach((im, k) => { const go = () => { UII.tag[sd][k] = tintImg(im, TEAMRGB[sd === "a" ? 0 : 1]); }; if (im.complete && im.naturalWidth) go(); else im.addEventListener("load", go, { once: true }); });
function loadEnv() { const L = [], im = (src, set) => L.push(new Promise(ok => { const i = new Image(); i.onload = () => { set(i); ok(); }; i.onerror = () => ok(); i.src = src; }));
  im(ENV.grass, i => ENVI.grass = i); if (ENV.forest) im(ENV.forest, i => ENVI.forest = i); /* 숲 띠 그림: 이번 게임 바닥(field2)에선 안 써서 뺌 */ ENVI.decal = []; ENV.decal.forEach((u, f) => im(u, i => ENVI.decal[f] = i)); ENVI.debris = []; ENV.debris.forEach((u, f) => im(u, i => ENVI.debris[f] = i)); im(ENV.dirt, i => ENVI.dirt = i); ENVI.props = {}; for (const k in ENV.props) im(ENV.props[k], i => ENVI.props[k] = i);
  ENVI.flag = [[], []]; ENV.flag.forEach((a, s) => a.forEach((u, f) => im(u, i => ENVI.flag[s][f] = flagTint(i, s))));
  ENV.spark.forEach((u, f) => im(u, i => SPR["spark" + f] = canvasOf2(i))); ENV.dust.forEach((u, f) => im(u, i => SPR["dust" + f] = canvasOf2(i))); im(ENV.arrow, i => SPR.arrowImg = canvasOf2(i)); for (const k in CHA) im(CHA[k], i => SPR["ch_" + k] = canvasOf2(i)); im(TWRA.tw, i => TWR.ok = i); im(TWRA.twb, i => TWR.burnt = i); for (const k of ["gr", "grb", "gt", "gtb"]) if (TWRA[k]) im(TWRA[k], i => TWR[k] = i);
  return Promise.all(L).then(() => { ENVI.ok = !!(ENVI.grass && ENVI.dirt); }); }
function canvasOf2(i) { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); return c; }
const FXS = { spark: [], dust: [] }; // 타격 불꽃·흙먼지 (동시 64개 상한)
function loadArt() { return Promise.all(["col", "mask"].map(k => new Promise(ok => { const im = new Image(); im.onload = () => { ARTI[k] = im; ok(); }; im.onerror = () => ok(); im.src = ART[k]; }))).then(() => { ARTI.ok = !!(ARTI.col && ARTI.mask); }); }
/** 2026-12-28 최적화: 이번 판에 안 나오는 옛 이야기 인물·예전 주인공 그림은 묶음(그래픽 메모리)에 넣지 않는다 */
class AtlasFit {
  static exact = false; static #def = null;
  static OLD = /^ch_(gkang|ghan|gbaek|gyun|gjin|gcheol|gmuk|gwi)(_|$)/;
  /** 판이 바뀔 때 부른다. 빠져 있던 그림이 새로 필요하면 true */
  static plan(def) { this.#def = JSON.stringify(def || {}); this.mine = HeroArt.has(def && def.heroLook); return Object.keys(SPR).some(k => (k.startsWith("ch_hero") || this.OLD.test(k)) && this.need(k) && !REG[k]); }
  static need(k) { if (this.#def === null) return true; const m = this.OLD.exec(k); let ok = true; if (m) ok = this.#def.includes(m[1]) || (typeof JP !== "undefined" && !!JP && !!JP.comp && JP.comp.some(c => (c.look || GSK[c.name]) === m[1])); else if (this.mine && k.startsWith("ch_hero")) ok = false; if (!ok) delete REG[k]; return ok; }
}
function buildAtlas() { const AW = ARTI.ok ? ART.W : 512; let AH = ARTI.ok ? ART.H : 512;
  { let x = 4, y = ARTI.ok ? (ART.used || 560) + 8 : 4, rh = 0; for (const c of SPRS()) { if (x + c.width > AW - 4) { x = 4; y += rh + 8; rh = 0; } x += c.width + 8; rh = Math.max(rh, c.height); } if (AtlasFit.exact) AH = Math.max(AH, Math.ceil((y + rh + 4) / 64) * 64); else while (y + rh + 4 > AH) AH *= 2; } // 그림이 늘면 아틀라스 높이를 2배로
  ATL = document.createElement("canvas"); ATL.width = AW; ATL.height = AH; const g = ATL.getContext("2d");
  MSK = document.createElement("canvas"); MSK.width = AW; MSK.height = AH; const mg = MSK.getContext("2d"); mg.fillStyle = "#000"; mg.fillRect(0, 0, AW, AH);
  let x = 4, y = 4, rh = 0;
  if (ARTI.ok) { g.drawImage(ARTI.col, 0, 0); mg.drawImage(ARTI.mask, 0, 0); y = (ART.used || 560) + 8; } // 병사 그림이 위쪽 546px 사용
  for (const [k, c] of SPRE()) { if (x + c.width > AW - 4) { x = 4; y += rh + 8; rh = 0; } if (c instanceof SheetCell) c.drawTo(g, x, y); else g.drawImage(c, x, y); REG[k] = { u0: x / AW, v0: y / AH, u1: (x + c.width) / AW, v1: (y + c.height) / AH, w: c.width, h: c.height }; x += c.width + 8; rh = Math.max(rh, c.height); }
  ATL.aw = AW; ATL.ah = AH; ATL.used = y + rh; window.__reg = REG; }
/** 아틀라스 그림 한 칸(시트 원본의 사각 영역). 캔버스를 따로 만들지 않아 메모리를 아낀다 */
class SheetCell { #im; #r; constructor(im, r) { this.#im = im; this.#r = r; } get width() { return this.#r[2]; } get height() { return this.#r[3]; } drawTo(g, x, y) { const r = this.#r; g.drawImage(this.#im, r[0], r[1], r[2], r[3], x, y, r[2], r[3]); } }
/** GPU에 올린 아틀라스의 2D 원본 캔버스를 비운다(크기 정보만 남김). 다시 만들 때는 buildAtlas가 새로 그림 */
function freeAtlasCanvas() { if (!ATL || !ATL.getContext) return; const o = { width: ATL.width, height: ATL.height, aw: ATL.aw, ah: ATL.ah, used: ATL.used }; ATL.width = ATL.height = 0; if (MSK) MSK.width = MSK.height = 0; ATL = o; MSK = null; }
function SPRE() { return Object.entries(SPR).filter(e => AtlasFit.need(e[0])).sort((a, b) => b[1].height - a[1].height); } /* 2026-12-04: 키 큰 그림부터 줄 세워 담기 → 아틀라스 빈칸 줄임(병사 그림을 크게 다시 뽑으며) */
function SPRS() { return SPRE().map(e => e[1]); }
const TCOL = [[1.0, 0.24, 0.18], [0.30, 0.36, 0.72]]; // 진영 색: 아군 붉은색(관군) · 적 남색(반란군) — 11/30 GPT 상의 확정
// WebGL 묶음 그리기
let gl, ext, prog, U = {}, A = {}, ibuf, texA, texM;
const FL = 16, MAXI = 30000, stage = new Float32Array(MAXI * FL), keyA = new Float32Array(MAXI), up = new Float32Array(MAXI * FL), addB = new Float32Array(6000 * FL);
let sN = 0, aN = 0;