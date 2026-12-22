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
    if (S.side || !S.guard || !S.alive || !S.compRef || S.psk) continue; const nm = S.compRef.name, K = NSK[nm]; if (!K || (cd[nm] || 0) > W.t) continue;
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
    if (used) { cd[nm] = W.t + K.cd; W.fxq.push({ k: "banner", text: `${S.compRef.disp || nm} · ${K.n}! ${K.say}` }); /* 난세2 도우미는 실제 장수 이름(disp)으로 */ event(W, "named_skill", { who: nm, sk: K.n }); }
  }
  if (W.nskQ) for (let q = W.nskQ.length - 1; q >= 0; q--) { const A = W.nskQ[q]; if (W.t < A.t) continue; W.nskQ.splice(q, 1); nskHit(W, A.S, nskFoes(W, A.x, A.y, A.r).slice(0, 14), A.dmg, 30, A.x, A.y); W.fxq.push({ k: "bslam", x: A.x, y: A.y, hit: false, r: A.r }); }
}
/* hitUnit에서 부름: 철벽진 안의 아군은 받는 피해 절반, 군신호령 중엔 아군 공격 +25% · 받는 피해 -20% */
function nskDmgMul(W, S, t) { let m = 1; if (W.jinUntil > W.t) { if (S.side === 0) m *= 1.25; if (W.side[t] === 0) m *= 0.8; }
  const Z = W.hanZone; if (Z && Z.until > W.t && W.side[t] === 0 && Math.hypot(W.x[t] - Z.x, W.y[t] - Z.y) < Z.r) m *= 0.5; return m; }
function bossSkillName(S) { return BOSS_SK[S.bsk] || BOSS_SK[S.skin] || BOSS_SK[S.name] || BOSS_SK[S.id] || null; }

// ---------------------------------------------------------------------
// 2026-12-02 적 부장·적장 고유 기술 (예고 0.9초 → 발동). 장이 지날수록 영리해짐:
//  0·1장: 기본 / 2장~: 재사용 15% 빨라지고 장수를 우선 노림 / 3장~: 내 회피가 쿨일 때를 노려서 씀
//  회피(무적)로 피하면 "완벽 회피" — 맞으면 장수는 heroTaken 배율로 아픔
// ---------------------------------------------------------------------
/* 2026-12-04 적 기술 개편 (사장님 "두목·장수 기술이 비슷하다, 강할수록 임팩트 세게"): 인물마다 모양이 다른 기술 하나씩.
   tier 1 부장 · 2 두목/적장 · 3 대장급(철악·묵진산) · 4 최종(위천극). tier가 높을수록 예고가 화려하고 흔들림·슬로가 커짐.
   tier 3 이상은 체력 절반 아래에서 '분노': 재사용 25% 빨라지고 기술이 한 단계 커짐(줄 수·고리 수 +1) */
const ESK = {
  적구: { n: "광견난도", k: "frenzy", cd: 14, tier: 1 },
  독아: { n: "독아습", k: "venom", cd: 12, dmg: 8, len: 130, tier: 1 }, /* 돌진 뒤 끝자리에 독 웅덩이 */
  거암: { n: "거산진탕", k: "quake", cd: 12, dmg: 10, r: 75, tier: 1, knock: 140 }, /* 제자리 내려찍기 + 밀쳐냄 */
  청각: { n: "청각돌창", k: "line", cd: 11, dmg: 10, len: 150, tier: 1 }, /* 긴 창 찌르기 한 줄 */
  철문: { n: "철문진", k: "wall", cd: 16, tier: 1 }, /* 부대가 받는 피해 30%↓ */
  비우: { n: "비우연사", k: "volley", cd: 12, dmg: 6, r: 38, tier: 1 }, /* 화살비 세 군데 연달아 */
  질풍: { n: "질풍왕복참", k: "back", cd: 10, dmg: 10, len: 150, tier: 1 }, /* 꿰뚫고 지나갔다가 되돌아옴 */
  혈창: { n: "혈창회선", k: "spin", cd: 13, dmg: 8, r: 42, tier: 1 }, /* 창을 돌려 안→밖 세 겹 */
  흑곰: { n: "흑곰의 포효", k: "roar", cd: 14, dmg: 7, r: 100, tier: 2 }, /* 둘레를 날려 버리고 도적들을 광폭하게 */
  흑랑: { n: "늑대 사냥", k: "hunt", cd: 12, dmg: 11, len: 120, tier: 2 }, /* 방향을 바꿔 가며 세 번 덮침 */
  철악: { n: "대지 파쇄", k: "ripple", cd: 13, dmg: 12, r: 55, tier: 3 }, /* 땅이 물결처럼 밖으로 갈라짐 — 틈으로 피함 */
  묵진산: { n: "흑룡 삼연창", k: "fan", cd: 11, dmg: 13, len: 210, tier: 3 }, /* 부채꼴 세 줄 관통 */
  위천극: { n: "천검 강림", k: "swords", cd: 13, dmg: 12, r: 42, tier: 4 }, /* 하늘에서 검이 연달아 꽂히고 마지막에 큰 검 */
};
const ESK_C = { red: [1, 0.2, 0.1], venom: [0.45, 1, 0.3], gold: [1, 0.8, 0.3], dark: [0.6, 0.3, 1] };
const ESK_TIER = { 1: { slow: 0, shake: 0 }, 2: { slow: 0, shake: 4 }, 3: { slow: 250, shake: 7 }, 4: { slow: 400, shake: 10 }, 5: { slow: 650, shake: 13 } }; /* 5 = 분노 순간 */
/* 기술 모양 표 (k → 함수). c: 시전 정보 {x,y,tx,ty,ux,uy,m,dmg,Q,more} — Q에 '언제 어디를 칠지'만 넣고 맞히기는 eskTick 아래쪽이 처리 */
/** 기술 크기 배율(c.z, 없으면 1): 시전 기준점(c.ox, c.oy)에서 얼마나 멀리·크게 그리고 맞힐지를 한꺼번에 줄인다 */
const escAt = (c, x, y) => c.z ? [c.ox + (x - c.ox) * c.z, c.oy + (y - c.oy) * c.z] : [x, y];
const escCirc = (W, c, t, x, y, r, col, o) => { [x, y] = escAt(c, x, y); r *= c.z || 1; c.Q.push(Object.assign({ t: W.t + t, a: "circ", z: c.z, x, y, r, dmg: c.dmg, S: c.S }, o)); W.fxq.push({ k: "skring", x, y, r, c: c.col || col || ESK_C.red, dur: t }); }; /* c.col: 장수별 기술 색 */
const escRing = (W, c, t, x, y, r0, r, col) => { [x, y] = escAt(c, x, y); r0 *= c.z || 1; r *= c.z || 1; c.Q.push({ t: W.t + t, a: "ring", z: c.z, x, y, r0, r, dmg: c.dmg, S: c.S }); W.fxq.push({ k: "skring", x, y, r, c: c.col || col || ESK_C.red, dur: t }, { k: "skring", x, y, r: r0, c: c.col || col || ESK_C.red, dur: t }); };
const escLine = (W, c, t, x, y, ux, uy, len, o) => { [x, y] = escAt(c, x, y); len *= c.z || 1; c.Q.push(Object.assign({ t: W.t + t, a: "line", z: c.z, x, y, ux, uy, len, w: 22, dmg: c.dmg, S: c.S }, o)); W.fxq.push({ k: "skline", x, y, ux, uy, len, c: c.col || (o && o.col) || ESK_C.red }); };
const ESK_PAT = {
  frenzy: (W, S, K, c) => { S.frenzyT = W.t + 5; W.fxq.push({ k: "skring", x: c.x, y: c.y, r: 40, c: ESK_C.red, dur: 5 }); },
  wall: (W, S, K, c) => { S.wallT = W.t + 4; W.fxq.push({ k: "skring", x: c.x, y: c.y, r: 70, c: [0.6, 0.6, 0.7], dur: 5 }); },
  quake: (W, S, K, c) => escCirc(W, c, 0.9, c.x, c.y, K.r, ESK_C.red, { knock: K.knock }),
  rain: (W, S, K, c) => escCirc(W, c, 1.0, c.tx, c.ty, K.r),
  line: (W, S, K, c) => escLine(W, c, 0.9, c.x, c.y, c.ux, c.uy, K.len),
  dash: (W, S, K, c) => escLine(W, c, 0.9, c.x, c.y, c.ux, c.uy, K.len, { dash: c.m }),
  triple: (W, S, K, c) => { for (let q = 0; q < 3; q++) escCirc(W, c, 0.8 + q * 0.35, c.x + c.ux * (40 + q * 45), c.y + c.uy * (40 + q * 45), K.r); },
  venom: (W, S, K, c) => { escLine(W, c, 0.8, c.x, c.y, c.ux, c.uy, K.len, { dash: c.m, col: ESK_C.venom }); const ex = c.x + c.ux * K.len, ey = c.y + c.uy * K.len;
    for (let q = 0; q < 4; q++) escCirc(W, Object.assign({}, c, { dmg: c.dmg * 0.35 }), 1.1 + q * 0.6, ex, ey, 38, ESK_C.venom); },
  volley: (W, S, K, c) => { for (let q = 0; q < 3 + c.more; q++) { const a = W.R() * 6.283, d = q ? 30 + W.R() * 25 : 0; escCirc(W, c, 0.9 + q * 0.22, c.tx + Math.cos(a) * d, c.ty + Math.sin(a) * d * 0.7, K.r); } },
  back: (W, S, K, c) => { escLine(W, c, 0.8, c.x, c.y, c.ux, c.uy, K.len, { dash: c.m }); escLine(W, c, 1.45, c.x + c.ux * K.len, c.y + c.uy * K.len, -c.ux, -c.uy, K.len, { dash: c.m }); },
  spin: (W, S, K, c) => { escCirc(W, c, 0.7, c.x, c.y, K.r); for (let q = 1; q < 3 + c.more; q++) escRing(W, c, 0.7 + q * 0.33, c.x, c.y, K.r + (q - 1) * 34, K.r + q * 34); },
  roar: (W, S, K, c) => { escCirc(W, c, 0.6, c.x, c.y, K.r, ESK_C.gold, { knock: 230 }); for (const E of W.squads) if (E.side === 1 && E.alive && E !== S && Math.hypot(E.cx - c.x, E.cy - c.y) < 170) { E.frenzyT = W.t + 5; W.fxq.push({ k: "skring", x: E.cx, y: E.cy, r: 30, c: ESK_C.red, dur: 5 }); } },
  hunt: (W, S, K, c) => { for (let q = 0; q < 3 + c.more; q++) c.Q.push({ t: W.t + q * 0.85, a: "call", S, f: () => { const m = nskUnit(W, S), h = W.heroI; if (m === undefined || h === undefined || !W.alive[h]) return; const dx = W.x[h] - W.x[m], dy = W.y[h] - W.y[m], dd = Math.hypot(dx, dy) || 1; escLine(W, c, 0.55, W.x[m], W.y[m], dx / dd, dy / dd, K.len, { dash: m, col: ESK_C.dark }); } }); },
  ripple: (W, S, K, c) => { escCirc(W, c, 0.9, c.x, c.y, K.r, ESK_C.red, { knock: 160 }); for (let q = 1; q < 3 + c.more; q++) escRing(W, c, 0.9 + q * 0.42, c.x, c.y, K.r + (q - 1) * 48 + 14, K.r + q * 48); },
  fan: (W, S, K, c) => { const n = 3 + 2 * c.more, a0 = Math.atan2(c.uy, c.ux); for (let q = 0; q < n; q++) { const a = a0 + (q - (n - 1) / 2) * 0.32; escLine(W, c, 0.95 + Math.abs(q - (n - 1) / 2) * 0.12, c.x, c.y, Math.cos(a), Math.sin(a), K.len, { col: ESK_C.dark }); } },
  swords: (W, S, K, c) => { const n = 6 + 3 * c.more; for (let q = 0; q < n; q++) { const a = W.R() * 6.283, d = 20 + W.R() * 70; escCirc(W, c, 0.8 + q * 0.17, c.tx + Math.cos(a) * d, c.ty + Math.sin(a) * d * 0.7, K.r, ESK_C.gold); }
    escCirc(W, Object.assign({}, c, { dmg: c.dmg * 1.6 }), 0.95 + n * 0.17, c.tx, c.ty, K.r * 1.7, ESK_C.gold, { knock: 200 }); }
};
/* 기술이 실제로 닿는 거리 (k → 함수). 이 안에 우리 병사가 있어야 씀 */
const ESK_REACH = { frenzy: () => 90, wall: () => 90, quake: K => K.r + 10, rain: () => 160, line: K => K.len, dash: K => K.len, triple: K => 130 + K.r, venom: K => K.len,
  volley: () => 160, back: K => K.len, spin: K => K.r + 50, roar: K => K.r + 10, hunt: () => 170, ripple: K => K.r + 60, fan: K => K.len * 0.85, swords: () => 170 };
const ESK_HERO_ONLY = { hunt: 1 }; /* 늑대 사냥은 장수만 노림 */
function eskName(S) { return S.eskKey && ESK[S.eskKey] ? S.eskKey : S.officer ? S.officer.name : S.boss ? (ESK[S.name] ? S.name : ESK[S.boss.name] ? S.boss.name : S.skin === "chief" && !S.compRef ? "흑곰" : S.skin === "nk" ? "흑랑" : null) : null; }
function eskRage(W, S, K, nm, m) { if (S.rage || K.tier < 3 || !S.boss) return; if (S.hp0 === undefined) S.hp0 = W.hp[m]; if (W.hp[m] > S.hp0 * 0.5) return;
  S.rage = 1; W.fxq.push({ k: "banner", text: `${S.eskKey ? S.label || nm : nm} 분노! 기술이 거세진다` }, { k: "eskcast", tier: K.tier + 1, x: W.x[m], y: W.y[m] }); }
function eskTick(W) {
  if (!W.def.journey || W.tick % 3 || (typeof window !== "undefined" && window.__noEsk)) return; const ch = W.def.ch || 0, H = W.squads.find(q => q.hero && q.alive), h = W.heroI;
  for (const S of W.squads) {
    if (S.side !== 1 || !S.alive || S.psk) continue; const nm = eskName(S), K = nm && ESK[nm]; if (!K) continue;
    if ((S.eskT || 0) > W.t || (typeof window !== "undefined" && window.__eskOff && window.__eskOff.includes(K.k))) continue; const m = nskUnit(W, S); if (m === undefined) continue; const x = W.x[m], y = W.y[m];
    eskRage(W, S, K, nm, m);
    let tx, ty; const hd = H && h !== undefined && W.alive[h] ? Math.hypot(W.x[h] - x, W.y[h] - y) : 1e9, reach = ESK_REACH[K.k] ? ESK_REACH[K.k](K) : 120;
    /* 2026-12-05 사장님 "앞에 우리 장수·병력이 없는데도 기술을 쓴다": 부대 한가운데가 아니라 실제 병사가 기술이 닿는 거리 안에 있을 때만 씀 */
    if (hd < Math.min(reach, ch >= 2 ? 190 : 140)) { tx = W.x[h]; ty = W.y[h]; }
    else if (!ESK_HERO_ONLY[K.k]) { let best = reach; for (const A of W.squads) { if (A.side || !A.alive || A.hero || A.npc) continue; if (Math.hypot(A.cx - x, A.cy - y) > reach + 120) continue; for (const j of A.members) { if (!W.alive[j] || W.die[j] > 0) continue; const d = Math.hypot(W.x[j] - x, W.y[j] - y); if (d < best) { best = d; tx = W.x[j]; ty = W.y[j]; } } } }
    if (tx === undefined) { S.eskT = W.t + 0.3; continue; }
    if (ch >= 3 && hd < 190 && W.dodgeCd <= 0 && W.R() < 0.6) { S.eskT = W.t + 0.5; continue; } /* 3장~: 내가 회피를 쓸 수 있을 땐 잠깐 기다림 */
    S.eskT = W.t + K.cd * (ch >= 3 ? 0.85 : ch === 2 ? 1.1 : 1.25) * (S.rage ? 0.75 : 1) * (S.eskCdMul || 1); /* eskCdMul: 지략이 높은 적장은 기술을 더 자주 */ const dmul = 1 + 0.12 * ch, dx = tx - x, dy = ty - y, dd = Math.hypot(dx, dy) || 1;
    W.fxq.push({ k: "banner", text: `${S.officer ? "부장 " : ""}${S.eskKey ? S.label || nm : nm} · ${K.n}!` }, { k: "eskcast", tier: K.tier, x, y });
    if (ESK_CAST_TEX[K.k]) W.fxq.push({ k: "skfx", tex: ESK_CAST_TEX[K.k], col: K.col || ESK_C.gold, x, y, ang: 0, size: 120, dur: 900 }); /* 시전 순간: 진법 문양(철벽·광폭·포효) */
    if (S.eskKeys) S.eskKey = S.eskKeys[(S.eskI = (S.eskI || 0) + 1) % S.eskKeys.length]; /* 기술이 여럿이면 돌아가며 */
    const P = ESK_PAT[K.k]; if (P) P(W, S, K, { x, y, tx, ty, ux: dx / dd, uy: dy / dd, m, dmg: (K.dmg || 0) * dmul, S, col: K.col, more: S.rage ? 1 : 0, Q: W.eskQ || (W.eskQ = []) });
  }
  if (!W.eskQ) return;
  for (let q = W.eskQ.length - 1; q >= 0; q--) { const A = W.eskQ[q]; if (W.t < A.t) continue; W.eskQ.splice(q, 1); if (!A.S.alive) continue;
    if (A.f) { A.f(); continue; } /* 'call': 그때 다시 겨냥(늑대 사냥) */
    if (A.dash !== undefined && W.alive[A.dash]) { W.kx[A.dash] += A.ux * A.len * 1.6; W.ky[A.dash] += A.uy * A.len * 1.6; }
    if (W.naval) W.naval.skillHit(A); const inA = ESK_HIT[A.a]; let n = 0;
    for (const T of W.squads) { if (T.side === A.S.side || !T.alive || T.watch) continue; for (const j of T.members) { if (!W.alive[j] || W.die[j] > 0 || !inA(W, A, j)) continue;
      if (A.knock) { const ex = W.x[j] - A.x, ey = W.y[j] - A.y, ed = Math.hypot(ex, ey) || 1; W.kx[j] += ex / ed * A.knock; W.ky[j] += ey / ed * A.knock; }
      if (T.hero) { if (W.dodgeT > 0) { W.fxq.push({ k: "perfect", x: W.x[j], y: W.y[j] }); W.musou = Math.min(100, (W.musou || 0) + 12); continue; } applyDmg(W, j, A.dmg * 2.5 * (W.def.heroTaken || CFG.heroTaken), A.S, "melee"); }
      else applyDmg(W, j, A.dmg * (T.side ? PassiveSkills.hurt(W, A, T) : 0.45), A.S, "melee"); n++; if (n > (T.side ? 14 : 8)) break; } } /* 병사에겐 약하게(최대 9명), 장수에게 위협 */
    const T0 = ESK[eskName(A.S)] || {}; { const tex = ESK_TEX[T0.k] || ESK_HIT_TEX[A.a]; if (tex) W.fxq.push({ k: "skfx", tex, col: A.c || T0.col || ESK_C.red, x: A.a === "line" ? A.x + A.ux * A.len * 0.5 : A.x, y: A.a === "line" ? A.y + A.uy * A.len * 0.5 : A.y, ang: A.ux !== undefined ? Math.atan2(A.uy, A.ux) : 0, size: A.a === "line" ? A.len : (A.r || 40) * 2.2 }); } /* 2026-12-06 기술 효과 그림(색은 장수별) */
    W.fxq.push({ k: "bslam", x: A.a === "line" ? A.x + A.ux * A.len * 0.5 : A.x, y: A.a === "line" ? A.y + A.uy * A.len * 0.5 : A.y, hit: n > 0, r: A.a === "line" ? 40 * (A.z || 1) : Math.min(A.r, 70), z: A.z, tier: T0.tier || 1 }); }
}
/* 기술 모양 → 효과 그림 (fx/sk_*.webp, 흰색 그림을 장수 색으로 물들여 더하기 섞기). 모양별이 없으면 판정 모양별 */
const ESK_TEX = { line: "sk_thrust", dash: "sk_thrust", back: "sk_thrust", hunt: "sk_thrust", venom: "sk_dust", spin: "sk_slash", fan: "sk_slash", swords: "sk_slash", triple: "sk_slash", quake: "sk_ring", roar: "sk_ring", ripple: "sk_circle", volley: "sk_flame", rain: "sk_flame" };
const ESK_CAST_TEX = { wall: "sk_circle", frenzy: "sk_flame", roar: "sk_circle" };
const ESK_HIT_TEX = { circ: "sk_ring", ring: "sk_ring", line: "sk_thrust" };
/* 맞았나 판정: 원 · 고리(가운데는 안전) · 직선 */
const ESK_HIT = {
  circ: (W, A, j) => Math.hypot(W.x[j] - A.x, W.y[j] - A.y) < A.r,
  ring: (W, A, j) => { const d = Math.hypot(W.x[j] - A.x, W.y[j] - A.y); return d >= A.r0 && d < A.r; },
  line: (W, A, j) => { const rx = W.x[j] - A.x, ry = W.y[j] - A.y, f = rx * A.ux + ry * A.uy; return f > -5 && f < A.len && Math.abs(-rx * A.uy + ry * A.ux) < A.w; }
};
/* hitUnit에서: 광폭(공격 1.6배) · 철문진(부대가 받는 피해 30% 감소) */
function eskDmgMul(W, S, T) { let m = 1; if (S.frenzyT > W.t) m *= 1.6; if (T.wallT > W.t) m *= 0.7; return m; }
