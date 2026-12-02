// =====================================================================
// 2026-12-02 이름 있는 장수의 고유 기술 (여정 전투). 지피티 상의 #1 표를 우리 수치로 맞춤.
//  - 동료 5명: 조건이 맞으면 스스로 씀 (재사용 대기 cd초). 효과는 이 파일에서 직접 처리.
//  - 적장(철악·묵진산·위천극)·두목: 기존 큰 한방(bossTick)에 기술 이름을 붙여 알림.
//  - 결정론: 무작위는 W.R()만 사용.
// =====================================================================
const NSK = {
  "강철운": { n: "관룡창", cd: 12, say: "적진을 꿰뚫는다!" },
  "한태산": { n: "철벽진", cd: 18, say: "곁의 아군 피해 절반 (4초)" },
  "백서린": { n: "낙성우", cd: 15, say: "화살비가 쏟아진다!" },
  "윤천익": { n: "질풍돌격", cd: 16, say: "기병 돌파!" },
  "진무현": { n: "군신호령", cd: 25, say: "전군 공격·방어 +25% (6초)" },
};
const BOSS_SK = { gcheol: "대지분쇄", gmuk: "흑룡관통", gwi: "천검연무", 흑곰: "광폭난타", 거암: "거산진탕" };
function nskUnit(W, S) { return S.members.find(j => W.alive[j] && W.die[j] <= 0); }
function nskFoes(W, x, y, r) { const out = []; for (const E of W.squads) { if (E.side !== 1 || !E.alive) continue; for (const j of E.members) if (W.alive[j] && W.die[j] <= 0 && Math.hypot(W.x[j] - x, W.y[j] - y) < r) out.push(j); } return out; }
function nskHit(W, S, list, dmg, kb, x, y) { for (const j of list) { applyDmg(W, j, dmg, S, "melee"); if (kb) { const dx = W.x[j] - x, dy = W.y[j] - y, d = Math.hypot(dx, dy) || 1; W.kx[j] += dx / d * kb; W.ky[j] += dy / d * kb; } W.fxq.push({ k: "impact", x: W.x[j], y: W.y[j] }); } }
function namedSkillsTick(W) {
  if (!W.def.journey || W.tick % 4) return; const cd = W.nskCd || (W.nskCd = {});
  for (const S of W.squads) {
    if (S.side || !S.guard || !S.alive || !S.compRef) continue; const nm = S.compRef.name, K = NSK[nm]; if (!K || (cd[nm] || 0) > W.t) continue;
    const m = nskUnit(W, S); if (m === undefined) continue; const x = W.x[m], y = W.y[m], lvM = 1 + 0.08 * ((S.compRef.lv || 1) - 1); let used = false;
    if (nm === "강철운") { const near = nskFoes(W, x, y, 120); if (near.length >= 3) { let tx = 0, ty = 0; for (const j of near) { tx += W.x[j]; ty += W.y[j]; } tx = tx / near.length - x; ty = ty / near.length - y; const d = Math.hypot(tx, ty) || 1, ux = tx / d, uy = ty / d;
        const line = nskFoes(W, x, y, 150).filter(j => { const rx = W.x[j] - x, ry = W.y[j] - y, f = rx * ux + ry * uy; return f > -5 && f < 150 && Math.abs(-rx * uy + ry * ux) < 18; }).slice(0, 10);
        if (line.length >= 2) { nskHit(W, S, line, 9 * lvM, 60, x, y); W.fxq.push({ k: "skline", x, y, ux, uy, len: 150, c: [1, 0.85, 0.4] }); used = true; } } }
    else if (nm === "한태산") { if (nskFoes(W, x, y, 70).length >= 5) { W.hanZone = { x, y, r: 95, until: W.t + 4 }; W.fxq.push({ k: "skring", x, y, r: 95, c: [0.5, 0.75, 1], dur: 4 }); used = true; } }
    else if (nm === "백서린") { let best = null, bn = 0; for (const E of W.squads) { if (E.side !== 1 || !E.alive) continue; const d = Math.hypot(E.cx - x, E.cy - y); if (d > 240) continue; const n = nskFoes(W, E.cx, E.cy, 55).length; if (n > bn) { bn = n; best = E; } }
      if (best && bn >= 5) { (W.nskQ || (W.nskQ = [])).push({ t: W.t + 0.7, x: best.cx, y: best.cy, r: 55, dmg: 6 * lvM, S }); W.fxq.push({ k: "skring", x: best.cx, y: best.cy, r: 55, c: [1, 0.55, 0.3], dur: 0.7 }); used = true; } }
    else if (nm === "윤천익") { const near = nskFoes(W, x, y, 160); if (near.length >= 4) { let tx = 0, ty = 0; for (const j of near) { tx += W.x[j]; ty += W.y[j]; } tx = tx / near.length; ty = ty / near.length; const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1;
        W.kx[m] += dx / d * 260; W.ky[m] += dy / d * 260; const path = nskFoes(W, x + dx * 0.5, y + dy * 0.5, Math.max(40, d * 0.6)).slice(0, 12); nskHit(W, S, path, 7 * lvM, 110, x, y); W.fxq.push({ k: "skline", x, y, ux: dx / d, uy: dy / d, len: d, c: [0.9, 0.95, 1] }); used = true; } }
    else if (nm === "진무현") { let eng = 0; for (const A of W.squads) if (!A.side && A.alive && A.engaged) eng += A.alive; if (eng >= 8) { W.jinUntil = W.t + 6; for (const A of W.squads) if (!A.side && A.alive) addMorale(W, A, 10, "군신호령"); W.fxq.push({ k: "skring", x, y, r: 140, c: [1, 0.8, 0.3], dur: 1.2 }); used = true; } }
    if (used) { cd[nm] = W.t + K.cd; W.fxq.push({ k: "banner", text: `${nm} · ${K.n}! ${K.say}` }); event(W, "named_skill", { who: nm, sk: K.n }); }
  }
  if (W.nskQ) for (let q = W.nskQ.length - 1; q >= 0; q--) { const A = W.nskQ[q]; if (W.t < A.t) continue; W.nskQ.splice(q, 1); nskHit(W, A.S, nskFoes(W, A.x, A.y, A.r).slice(0, 14), A.dmg, 30, A.x, A.y); W.fxq.push({ k: "bslam", x: A.x, y: A.y, hit: false, r: A.r }); }
}
/* hitUnit에서 부름: 철벽진 안의 아군은 받는 피해 절반, 군신호령 중엔 아군 공격 +25% · 받는 피해 -20% */
function nskDmgMul(W, S, t) { let m = 1; if (W.jinUntil > W.t) { if (S.side === 0) m *= 1.25; if (W.side[t] === 0) m *= 0.8; }
  const Z = W.hanZone; if (Z && Z.until > W.t && W.side[t] === 0 && Math.hypot(W.x[t] - Z.x, W.y[t] - Z.y) < Z.r) m *= 0.5; return m; }
function bossSkillName(S) { return BOSS_SK[S.skin] || BOSS_SK[S.name] || BOSS_SK[S.id] || null; }

// ---------------------------------------------------------------------
// 2026-12-02 적 부장·적장 고유 기술 (예고 0.9초 → 발동). 장이 지날수록 영리해짐:
//  0·1장: 기본 / 2장~: 재사용 15% 빨라지고 장수를 우선 노림 / 3장~: 내 구르기가 쿨일 때를 노려서 씀
//  구르기(무적)로 피하면 "완벽 회피" — 맞으면 장수는 heroTaken 배율로 아픔
// ---------------------------------------------------------------------
const ESK = {
  적구: { n: "광견난도", k: "frenzy", cd: 14 }, 독아: { n: "독아습", k: "dash", cd: 12, dmg: 9, len: 130 },
  거암: { n: "거산진탕", k: "quake", cd: 12, dmg: 10, r: 75 }, 청각: { n: "청각돌창", k: "line", cd: 11, dmg: 10, len: 150 },
  철문: { n: "철문진", k: "wall", cd: 16 }, 비우: { n: "비우연사", k: "rain", cd: 12, dmg: 7, r: 60 },
  질풍: { n: "질풍참", k: "dash", cd: 10, dmg: 11, len: 170 }, 혈창: { n: "혈창난무", k: "quake", cd: 13, dmg: 10, r: 65 },
  흑곰: { n: "광폭난타", k: "frenzy", cd: 15 }, 흑랑: { n: "흑랑질주", k: "dash", cd: 11, dmg: 12, len: 160 },
  철악: { n: "대지분쇄", k: "quake", cd: 14, dmg: 13, r: 85 }, 묵진산: { n: "흑룡관통", k: "line", cd: 11, dmg: 15, len: 190 },
  위천극: { n: "천검연무", k: "triple", cd: 13, dmg: 14, r: 55 },
};
function eskName(S) { return S.officer ? S.officer.name : S.boss ? (ESK[S.name] ? S.name : ESK[S.boss.name] ? S.boss.name : S.skin === "chief" && !S.compRef ? "흑곰" : S.skin === "nk" ? "흑랑" : null) : null; }
function eskTick(W) {
  if (!W.def.journey || W.tick % 3 || (typeof window !== "undefined" && window.__noEsk)) return; const ch = W.def.ch || 0, H = W.squads.find(q => q.hero && q.alive), h = W.heroI;
  for (const S of W.squads) {
    if (S.side !== 1 || !S.alive) continue; const nm = eskName(S), K = nm && ESK[nm]; if (!K) continue;
    if ((S.eskT || 0) > W.t || (typeof window !== "undefined" && window.__eskOff && window.__eskOff.includes(K.k))) continue; const m = nskUnit(W, S); if (m === undefined) continue; const x = W.x[m], y = W.y[m];
    let tx, ty; const hd = H && h !== undefined && W.alive[h] ? Math.hypot(W.x[h] - x, W.y[h] - y) : 1e9;
    if (hd < (ch >= 2 ? 190 : 140)) { tx = W.x[h]; ty = W.y[h]; }
    else { let best = 1e9; for (const A of W.squads) { if (A.side || !A.alive || A.hero) continue; const d = Math.hypot(A.cx - x, A.cy - y); if (d < best && d < 140) { best = d; tx = A.cx; ty = A.cy; } } }
    if (tx === undefined) continue;
    if (ch >= 3 && hd < 190 && W.dodgeCd <= 0 && W.R() < 0.6) { S.eskT = W.t + 0.5; continue; } /* 3장~: 내가 구르기를 쓸 수 있을 땐 잠깐 기다림 */
    S.eskT = W.t + K.cd * (ch >= 3 ? 0.85 : ch === 2 ? 1.1 : 1.25); const dmul = 1 + 0.12 * ch, dx = tx - x, dy = ty - y, dd = Math.hypot(dx, dy) || 1, ux = dx / dd, uy = dy / dd;
    W.fxq.push({ k: "banner", text: `${S.officer ? "부장 " : ""}${nm} · ${K.n}!` });
    if (K.k === "frenzy") { S.frenzyT = W.t + 5; S.dmgMul = (S.dmgMul || 1); S._fz = (S._fz || 0) + 1; W.fxq.push({ k: "skring", x, y, r: 40, c: [1, 0.25, 0.15], dur: 5 }); continue; }
    if (K.k === "wall") { S.wallT = W.t + 4; W.fxq.push({ k: "skring", x, y, r: 70, c: [0.6, 0.6, 0.7], dur: 5 }); continue; }
    const Q = W.eskQ || (W.eskQ = []);
    if (K.k === "quake") { Q.push({ t: W.t + 0.9, a: "circ", x, y, r: K.r, dmg: K.dmg * dmul, S }); W.fxq.push({ k: "skring", x, y, r: K.r, c: [1, 0.2, 0.1], dur: 0.9 }); }
    else if (K.k === "rain") { Q.push({ t: W.t + 1.0, a: "circ", x: tx, y: ty, r: K.r, dmg: K.dmg * dmul, S }); W.fxq.push({ k: "skring", x: tx, y: ty, r: K.r, c: [1, 0.2, 0.1], dur: 1.0 }); }
    else if (K.k === "triple") { for (let q = 0; q < 3; q++) { const px = x + ux * (40 + q * 45), py = y + uy * (40 + q * 45); Q.push({ t: W.t + 0.8 + q * 0.35, a: "circ", x: px, y: py, r: K.r, dmg: K.dmg * dmul, S }); W.fxq.push({ k: "skring", x: px, y: py, r: K.r, c: [1, 0.2, 0.1], dur: 0.8 + q * 0.35 }); } }
    else { /* line·dash: 일직선 예고 후 관통 (dash는 본인이 돌진) */ Q.push({ t: W.t + 0.9, a: "line", x, y, ux, uy, len: K.len, w: 22, dmg: K.dmg * dmul, S, dash: K.k === "dash" ? m : undefined }); W.fxq.push({ k: "skline", x, y, ux, uy, len: K.len, c: [1, 0.2, 0.1] }); }
  }
  if (!W.eskQ) return;
  for (let q = W.eskQ.length - 1; q >= 0; q--) { const A = W.eskQ[q]; if (W.t < A.t) continue; W.eskQ.splice(q, 1); if (!A.S.alive) continue;
    if (A.dash !== undefined && W.alive[A.dash]) { W.kx[A.dash] += A.ux * A.len * 1.6; W.ky[A.dash] += A.uy * A.len * 1.6; }
    const inA = j => A.a === "circ" ? Math.hypot(W.x[j] - A.x, W.y[j] - A.y) < A.r : (() => { const rx = W.x[j] - A.x, ry = W.y[j] - A.y, f = rx * A.ux + ry * A.uy; return f > -5 && f < A.len && Math.abs(-rx * A.uy + ry * A.ux) < A.w; })();
    let n = 0;
    for (const T of W.squads) { if (T.side || !T.alive) continue; for (const j of T.members) { if (!W.alive[j] || W.die[j] > 0 || !inA(j)) continue;
      if (T.hero) { if (W.dodgeT > 0) { W.fxq.push({ k: "perfect", x: W.x[j], y: W.y[j] }); W.musou = Math.min(100, (W.musou || 0) + 12); continue; } applyDmg(W, j, A.dmg * 2.5 * (W.def.heroTaken || CFG.heroTaken), A.S, "melee"); }
      else applyDmg(W, j, A.dmg * 0.45, A.S, "melee"); n++; if (n > 8) break; } } /* 병사에겐 약하게(최대 9명), 장수에게 위협 */
    W.fxq.push({ k: "bslam", x: A.a === "circ" ? A.x : A.x + A.ux * A.len * 0.5, y: A.a === "circ" ? A.y : A.y + A.uy * A.len * 0.5, hit: n > 0, r: A.a === "circ" ? A.r : 40 }); }
}
/* hitUnit에서: 광폭(공격 1.6배) · 철문진(부대가 받는 피해 30% 감소) */
function eskDmgMul(W, S, T) { let m = 1; if (S.frenzyT > W.t) m *= 1.6; if (T.wallT > W.t) m *= 0.7; return m; }
