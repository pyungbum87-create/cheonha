// =====================================================================
// 4-1. G1.1 지휘 화면: 깃발·미리보기·원형 전술 메뉴 (위층 캔버스)
// =====================================================================
const UI = { sel: [], hintStep: 0, hintT: 0, g: null, radial: null, slow: false, autoCam: true, manualZoom: false, pings: [], fbT: 0, preview: null };
// 조작 옵션 (기기에 저장, 비교 시험용)
const OPT_DEF = { menuMode: "both", longMs: 350, flagR: 28, groupLayout: "keep", slowMode: "button", edgePan: false, showHit: false, match: "C",
  radialLayout: "five", stripMode: "one", flagMode: "auto", stratView: "slow", reserveMode: "manual", focus: false };
let OPT = Object.assign({}, OPT_DEF);
try { const o = Save.get("sgtd_cg12_opt"); if (o) { const j = JSON.parse(o); if (!j.v2) { j.match = "C"; j.v2 = 1; } OPT = Object.assign(OPT, j); } } catch (e) {} // G1.2.1: 지피티 결정으로 상성 C 기본 (예전 저장값도 C로 이전)
/** 불타는 지형 그리기 (불화살 계책·끓는 기름). 시간 순서: 불화살이 날아와 꽂힘(예고 동안) → 1.2초에 걸쳐 번짐 → 타는 동안 깜빡이는 불길·땅을 비추는 불빛·바람 따라 흐르는 연기·불티 → 끝 2.5초 사그라들며 그을린 자국.
 *  불길은 아래쪽(앞)이 나중에 그려지게 줄 세우고, 크기·프레임·좌우를 하나씩 달리해 도장 찍은 느낌을 없앤다 */
class FireFx {
  static WIND = 0.35; /* 연기가 옆으로 흐르는 정도 */
  static DK = new Map();
  /** 연기 그림을 한 번만 어둡게 칠해 둠(전장 연기는 회갈색) — 매 프레임 filter를 쓰지 않으려고 */
  static dark(im) { if (!im) return null; let d = FireFx.DK.get(im); if (d) return d; d = document.createElement("canvas"); d.width = im.width; d.height = im.height; const g = d.getContext("2d"); g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(52,44,38,.5)"; g.fillRect(0, 0, d.width, d.height); FireFx.DK.set(im, d); return d; }
  static seed(z) { if (z.fx) return z.fx; let s = (z.x * 13 + z.y * 7) | 0; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const fl = []; for (let k = 0; k < 9; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.78; fl.push({ ox: Math.cos(a) * d, oy: Math.sin(a) * d * 0.7, s: 0.55 + r() * 0.55, f: (r() * 4) | 0, ph: r() * 6.28, flip: r() < 0.5, dl: r() * 0.8 }); }
    fl.sort((a, b) => a.oy - b.oy); const ar = []; for (let k = 0; k < 10; k++) ar.push({ ox: (r() - 0.5) * 1.4, oy: (r() - 0.5) * 0.9, t: r() * 0.7, sx: (r() - 0.5) * 120 });
    return z.fx = { fl, ar }; }
  static draw(c, W, z, now) {
    const F = FireFx.seed(z), [hx, hy] = w2s(z.x, z.y), Z = cam.z, R = z.r * Z, T = now / 1000;
    if (W.t < z.at) { FireFx.arrows(c, W, z, F, hx, hy, R, Z); return; }
    const age = W.t - z.at, left = z.at + z.burn - W.t, grow = Math.min(1, age / 1.2), I = Math.max(0, Math.min(grow, left / 2.5)), fl = 0.88 + 0.12 * Math.sin(T * 11 + z.x) * Math.sin(T * 7.3);
    c.save();
    { const g = c.createRadialGradient(hx, hy, 0, hx, hy, R); g.addColorStop(0, `rgba(28,16,8,${0.42 * grow})`); g.addColorStop(0.7, `rgba(40,24,12,${0.22 * grow})`); g.addColorStop(1, "rgba(40,24,12,0)"); /* 그을린 땅 (불이 꺼져도 남음) */
      c.fillStyle = g; c.beginPath(); c.ellipse(hx, hy, R, R * 0.7, 0, 0, 6.283); c.fill(); }
    if (I > 0.01) { c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(hx, hy - R * 0.1, 0, hx, hy - R * 0.1, R * 1.25); g.addColorStop(0, `rgba(255,130,40,${0.26 * I * fl})`); g.addColorStop(1, "rgba(255,90,20,0)"); /* 둘레 병사·땅을 비추는 불빛 */
      c.fillStyle = g; c.beginPath(); c.ellipse(hx, hy - R * 0.1, R * 1.25, R * 0.95, 0, 0, 6.283); c.fill(); c.globalCompositeOperation = "source-over"; }
    for (const f of F.fl) { const e = Math.max(0, Math.min(1, (age - f.dl) / 0.6)) * Math.min(1, left / (1.2 + f.dl * 1.5)); if (e <= 0.02) continue; const fi = bioImg("f_fire" + (1 + ((((now / 85) | 0) + f.f) % 4))); if (!fi) continue;
      const fh = 40 * Z * f.s * (0.45 + 0.55 * e) * (1 + 0.1 * Math.sin(T * 9 + f.ph)), fw = fh * fi.width / fi.height, px = hx + f.ox * R, py = hy + f.oy * R;
      c.globalAlpha = 0.92 * e; if (f.flip) { c.save(); c.translate(px, 0); c.scale(-1, 1); c.drawImage(fi, -fw / 2, py - fh * 0.92, fw, fh); c.restore(); } else c.drawImage(fi, px - fw / 2, py - fh * 0.92, fw, fh); }
    const sm = I * 0.9 + (left < 4 && left > 0 ? 0.25 : 0); /* 꺼질 때 연기가 잠깐 더 짙어짐 */
    for (let k = 0; k < 6; k++) { const ph = (T * 0.22 + k / 6 + z.x * 0.01) % 1, im = FireFx.dark(bioImg("f_smoke" + (1 + (k % 3)))); if (!im || sm <= 0.02) continue; const f = F.fl[k % F.fl.length], s = R * (0.45 + ph * 1.2), up = ph * R * 1.8;
      c.globalAlpha = Math.min(1, ph * 4) * (1 - ph) * 0.95 * Math.min(1, sm); c.drawImage(im, hx + f.ox * R * 0.7 + up * FireFx.WIND + Math.sin(ph * 4 + k) * R * 0.08 - s / 2, hy + f.oy * R - R * 0.15 - up - s / 2, s, s); }
    { const em = bioImg("f_embers"); if (em && I > 0.05) for (let k = 0; k < 2; k++) { const ph = (T * 0.55 + k * 0.5) % 1, es = R * 0.7; c.globalAlpha = (1 - ph) * I; c.drawImage(em, hx + (k ? 0.25 : -0.2) * R + ph * R * 0.3 * FireFx.WIND * 2 - es / 2, hy - R * 0.3 - ph * R * 0.9 - es / 2, es, es); } }
    c.restore(); }
  /* 예고 동안: 쏜 쪽(판 아래 = 우리, 위 = 적)에서 불화살이 포물선으로 날아와 꽂힌다 */
  static arrows(c, W, z, F, hx, hy, R, Z) { const w = z.warn || 1.5, p0 = 1 - (z.at - W.t) / w; if (p0 < 0) return; const dir = z.y < W.FH / 2 ? 1 : -1;
    c.save(); c.lineCap = "round";
    for (const a of F.ar) { const p = (p0 - a.t) / 0.45; if (p < 0) continue; const tx = hx + a.ox * R, ty = hy + a.oy * R;
      if (p >= 1) { c.globalAlpha = 0.9; c.fillStyle = "#ffb040"; c.beginPath(); c.arc(tx, ty, 2.6 * Z, 0, 6.283); c.fill(); continue; } /* 꽂힌 불씨 */
      const sx = tx + a.sx * Z, sy = ty + dir * 300 * Z, P = q => [sx + (tx - sx) * q, sy + (ty - sy) * q - Math.sin(q * Math.PI) * 110 * Z], [x1, y1] = P(p), [x0, y0] = P(Math.max(0, p - 0.12));
      c.globalAlpha = 0.5; c.strokeStyle = "#ff7a20"; c.lineWidth = 2.2 * Z; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.globalAlpha = 1; c.fillStyle = "#ffe08a"; c.beginPath(); c.arc(x1, y1, 2.4 * Z, 0, 6.283); c.fill(); }
    c.restore(); }
}
function saveOpt() { OPT.v2 = 1; try { Save.set("sgtd_cg12_opt", JSON.stringify(OPT)); } catch (e) {} }
function applyMatch() { if (MATCH_SETS[OPT.match]) CFG.matchup = JSON.parse(JSON.stringify(MATCH_SETS[OPT.match])); CFG.archerFocus = OPT.focus ? 3 : 1; }
// 처음 쓰는 사람 안내: 끌기·길게 누르기를 몇 번 썼는지 기기에 저장 (익숙해지면 팁이 사라짐)
let LEARN = { drag: 0, radial: 0, multi: 0 };
try { const l = Save.get("sgtd_cg12_learn"); if (l) LEARN = Object.assign(LEARN, JSON.parse(l)); } catch (e) {}
function saveLearn() { try { Save.set("sgtd_cg12_learn", JSON.stringify(LEARN)); } catch (e) {} }
// 조작 기록 (검수 기준: 오입력·취소·화면 이동 충돌·반응 시간)
let CTL;
function resetCtl() { CTL = { cmd: { drag: 0, tap: 0, radialTap: 0, radialDrag: 0, radialAim: 0, strip: 0 }, touches: 0, lastCmdTouch: 0, perCmd: [], lat: [], fixes: 0, emptyTap: 0, menuOpen: 0, menuCancel: 0, pinchCancel: 0, uiDropCancel: 0, panConflict: 0, pans: 0, pinches: 0, slowSec: 0, lastBySq: {}, lockBlocked: 0, ambig: 0, overview: 0, stratSec: 0, tipsShown: 0, ev: {} }; }
resetCtl();
function fbMark(e) { let t = e && e.timeStamp; const now = performance.now(); if (!(t > 0) || t > now + 50 || now - t > 2000) t = now; if (!UI.fbT) UI.fbT = t; }

const RAD5 = [["charge", "돌격", -90], ["flank", "측면", -18], ["retreat", "후퇴", 54], ["rally", "집결", 126], ["defend", "방어", 198]];
const RAD4 = [["charge", "돌격", -90], ["flank", "측면", 0], ["retreat", "후퇴", 90], ["defend", "방어", 180], ["rally", "집결", null]];
function radItems() { return OPT.radialLayout === "four" ? RAD4 : RAD5; }
function corpsCount(list) { return new Set(list.map(q => q.corps)).size; }
// G1.2: 군단 하나 = 「재정비」(제자리 전투 대형), 여러 군단 = 「집결」(지정한 곳에 모임)
function radName(k, name, list) { return k === "rally" ? (corpsCount(list) > 1 ? "집결" : "재정비") : name; }
function radPos(R, ang) { return ang === null ? [R.cx, R.cy] : [R.cx + Math.cos(ang * Math.PI / 180) * RR, R.cy + Math.sin(ang * Math.PI / 180) * RR]; }
const RR = 76, RB = 29; // 전술 메뉴 반지름, 버튼 반지름 (지름 58px ≥ 44px)
const TNAME = { shield: "방", spear: "창", archer: "궁", cavalry: "기" };

function aliveCorps() { return W.corps.filter(c => corpsAlive(W, c) > 0); }
function selSquads() { const out = []; for (const cid of UI.sel) { const C = W.corps[cid]; if (!C) continue; for (const id of C.squads) { const q = W.squads[id]; if (q.alive) out.push(q); } } return out; }
function corpsSquads(cid) { return W.corps[cid].squads.map(i => W.squads[i]).filter(q => q.alive); }
function cleanSel() { UI.sel = UI.sel.filter(c => W.corps[c] && corpsAlive(W, W.corps[c]) > 0); }
function centroid(list) { let x = 0, y = 0, n = 0; for (const q of list) { x += q.cx * q.alive; y += q.cy * q.alive; n += q.alive; } return n ? [x / n, y / n] : [375, 700]; }
function cdRing(b, cd) { if (!b) return; cd = cd || 0; if (cd > (b._last || 0) + 0.01) b._max = cd; b._last = cd; const p = cd > 0 && b._max > 0 ? Math.round((1 - cd / b._max) * 50) * 2 : 100; if (b._p !== p) { b._p = p; b.style.setProperty("--p", p + "%"); } } /* 2026-12-04 A안: 재사용 대기 둥근 고리 */
function fwidth(S) { const f = formation(S); return [f.cols * f.sp, f.rows * f.sp]; }

// 화면 좌표의 부대 찾기: 깃발 반경(옵션) 또는 진형 몸통 안
function hitSquad(x, y, side) {
  if (side === 0) { const p = pickAlly(x, y); return p.best; }
  let best = null, bd = OPT.flagR;
  for (const S of W.squads) { if (!S.alive || S.side !== side || !S._flag) continue; const d = Math.hypot(S._flag[0] - x, S._flag[1] - y); if (d < bd) { bd = d; best = S; } }
  if (best) return best;
  const [wx, wy] = s2w(x, y), m = 8 / cam.z;
  for (const S of W.squads) { if (!S.alive || S.side !== side) continue; const [fw, fh] = fwidth(S), rx = wx - S.cx, ry = wy - S.cy, fwd = rx * S.fx + ry * S.fy, lat = -rx * S.fy + ry * S.fx;
    if (Math.abs(lat) < fw / 2 + m && Math.abs(fwd) < fh / 2 + m) return S; }
  return null;
}
// 아군 군단 고르기: 깃발 거리 + 진형 몸통 + 이미 선택된 군단 우선. 점수가 비슷한 군단이 둘 이상이면 모호함
function pickAlly(x, y) {
  const [wx, wy] = s2w(x, y), m = 8 / cam.z, sc = {};
  for (const S of W.squads) {
    if (!S.alive || S.side !== 0 || S.hero || S.guard) continue; let v = 1e9;
    if (S._flag) { const d = Math.hypot(S._flag[0] - x, S._flag[1] - y); if (d < OPT.flagR) v = d; }
    const [fw, fh] = fwidth(S), rx = wx - S.cx, ry = wy - S.cy, fwd = rx * S.fx + ry * S.fy, lat = -rx * S.fy + ry * S.fx;
    if (Math.abs(lat) < fw / 2 + m && Math.abs(fwd) < fh / 2 + m) v = Math.min(v, OPT.flagR * 0.75 + Math.hypot(lat, fwd) * cam.z * 0.05);
    if (v >= 1e9) continue; if (UI.sel.includes(S.corps)) v -= 12;
    if (!sc[S.corps] || v < sc[S.corps].v) sc[S.corps] = { v, S };
  }
  const c = Object.values(sc).sort((a, b) => a.v - b.v);
  const L = c.length ? corpsLeader(W, W.corps[c[0].S.corps]) : null;
  return { best: c.length ? c[0].S : null, cands: c.map(o => o.S.corps), amb: c.length >= 2 && c[1].v - c[0].v < 8 && !UI.sel.includes(c[0].S.corps), leader: L };
}
function showPick(x, y, cands) {
  const el = $("#pick"); CTL.ambig++;
  el.innerHTML = `<div class="pt">어느 군단?</div>` + cands.slice(0, 4).map(c => `<button data-pc="${c}">${W.corps[c].name} <small>${corpsAlive(W, W.corps[c]).toLocaleString()}</small></button>`).join("");
  el.style.display = "block"; const r = el.getBoundingClientRect();
  el.style.left = Math.max(6, Math.min(SW - r.width - 6, x - r.width / 2)) + "px"; el.style.top = Math.max(topH + 4, Math.min(SH - botH - r.height - 4, y - r.height - 24)) + "px";
}
function hidePick() { $("#pick").style.display = "none"; }