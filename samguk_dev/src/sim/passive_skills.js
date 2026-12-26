// =====================================================================
// 장수 자동 기술 (2026-12-22 사장님 "무쌍 같은 건 넣지 말고, 아군 장수건 적군 장수건 일정 시간에 기술이 나가도록")
//  - 내 장수·도우미·적장이 같은 규칙으로 각자 기술 1~3개를 재사용 시간마다 스스로 쓴다. 단추(무쌍·강타·함성)는 없앴다.
//  - 기술 이름·모양은 일기토 기술 표(DuelSkills)를 그대로 쓰고, 맞히기는 적장 기술 처리(eskTick의 eskQ)를 함께 쓴다.
//  - 상담 수치(추정값): 일반 10초 · 전술 20초 · 필살 38초 / 같은 장수 최소 간격 2.5초 / 한 진영 큰 기술 동시 1개 / 양쪽 간격 0.8초 / 처음은 장수마다 다르게.
//  - 바로 앞(NEAR 안)에 싸우는 적이 없으면 시간이 되어도 쓰지 않고 기다린다. 달아나는 적은 세지 않는다.
//  - 기술 크기는 SIZE 배 (2026-12-22 사장님 "스킬 범위가 너무 넓다"). 좁아진 만큼 위력은 조금 올림(MUL).
// =====================================================================
class PassiveSkills {
  static CD = [10, 20, 38];
  static POW = [1, 1.25, 1.7];
  static GAP = 2.5; static SIDE = 1.8; static ANY = 0.8;
  static SIZE = { duel: 0.42, field: 0.55, naval: 1 }; static NEAR = { duel: 110, field: 62, naval: 170 }; static MUL = { duel: 1, field: 1.25, naval: 1 };
  static AIMED = new Set(["rain", "volley", "swords"]); /* 적이 있는 자리에 떨어지는 기술 */
  static place(W) { return W.def.duel ? "duel" : W.naval ? "naval" : "field"; }
  static BUFF = new Set(["frenzy", "wall", "cry"]);
  static CRY = { key: "cry", n: "함성", k: "cry", cd: 25, pow: 1 };
  /** 이 부대(장수 한 명)에게 기술을 붙인다. g = 전략 화면이 보낸 장수, k = 차례(처음 쓰는 때를 어긋나게) */
  static equip(W, S, g, k) {
    if (!S || !g || S.psk || Schemes.equip(W, S, g, k)) return; const sk = DuelSkills.register(Object.assign({ m: 60 }, g), "P" + S.id + ":"), P = PassiveSkills;
    S.psk = sk.keys.map((key, j) => ({ key, n: sk.names[j], k: ESK[key].k, cd: +(P.CD[Math.min(j, 2)] * sk.cdMul).toFixed(1), pow: P.POW[Math.min(j, 2)], at: 3.5 + k * 1.3 + j * 6 }));
    S.pskCol = sk.col; S.pskGap = 0; if (S.hero && !W.def.duel) S.psk.push(Object.assign({ at: 9 }, P.CRY));
  }
  static setup(W, q) {
    let k = 0; const H = W.squads[W.heroS], B = W.squads.find(S => S.side === 1 && S.boss), hs = q.my.helpers || [];
    if (H) PassiveSkills.equip(W, H, q.my.general || { m: 70, i: 60, l: 70 }, k++); if (B) PassiveSkills.equip(W, B, q.foe.general || { m: 60 }, k++);
    for (const S of W.squads) if (S.compRef && !S.side) PassiveSkills.equip(W, S, hs.find(h => h.gid === S.compRef.gid), k++);
    W.pskSide = [0, 0]; W.pskAny = 0;
  }
  /** 닿는 거리 안의 적: 적 장수를 먼저, 없으면 가장 가까운 병사 */
  static aim(W, S, x, y, r) {
    const G = W.squads.find(E => E.side !== S.side && E.alive && !E.hidden && (E.hero || E.boss)), g = G && nskUnit(W, G);
    if (g !== undefined && G && Math.hypot(W.x[g] - x, W.y[g] - y) < r) return g;
    const t = nearestEnemy(W, W.squads.length ? nskUnit(W, S) : -1, r); const T = t >= 0 && W.squads[W.sq[t]]; return T && !T.watch && !T.routed ? t : undefined;
  }
  static crowd(W, S, x, y, r) { let n = 0; for (const E of W.squads) { if (E.side === S.side || !E.alive || E.watch || E.routed) continue; for (const j of E.members) if (W.alive[j] && W.die[j] <= 0 && Math.hypot(W.x[j] - x, W.y[j] - y) < r && ++n > 5) return n; } return n; }
  static tick(W) {
    if (W.tick % 3 || W.over) return; const P = PassiveSkills;
    for (const S of W.squads) {
      if (!S.psk || !S.alive || S.routed || W.t < S.pskGap) continue; const m = nskUnit(W, S); if (m === undefined) continue;
      for (let j = S.psk.length - 1; j >= 0; j--) { const A = S.psk[j]; if (W.t < A.at) continue;
        if (!P.BUFF.has(A.k) && (W.t < W.pskSide[S.side] || W.t < W.pskAny)) continue;
        if (P.cast(W, S, A, m)) break; A.at = Math.max(A.at, W.t + 0.35); }
    }
  }
  static cast(W, S, A, m) {
    if (A.sch) return Schemes.cast(W, S, A, m); /* 책사의 계책 (schemes.js) */
    const x = W.x[m], y = W.y[m], K = ESK[A.key], P = PassiveSkills, at = P.place(W), z = P.SIZE[at], reach = Math.min(P.NEAR[at], K && !P.BUFF.has(K.k) && !P.AIMED.has(K.k) ? ESK_REACH[K.k](K) * z : 170), near = P.aim(W, S, x, y, reach);
    if (near === undefined) return false; if (!W.def.duel && !W.squads[W.sq[near]].boss && !W.squads[W.sq[near]].hero && P.crowd(W, S, x, y, reach + 15) < 3) return false;
    const dx = W.x[near] - x, dy = W.y[near] - y, d = Math.hypot(dx, dy) || 1, big = !PassiveSkills.BUFF.has(A.k);
    A.at = W.t + A.cd; S.pskGap = W.t + PassiveSkills.GAP; S.castT = W.t + 0.9; W.fx[m] = dx / d; W.fy[m] = dy / d; if (big) { W.pskSide[S.side] = W.t + PassiveSkills.SIDE; W.pskAny = W.t + PassiveSkills.ANY; }
    W.fxq.push({ k: "skname", sq: S.id, n: A.n, side: S.side, col: S.pskCol }); event(W, "passive_skill", { side: S.side, who: S.label || S.name, sk: A.n });
    if (!K) { heroCry(W); return true; }
    S.eskKey = A.key; W.fxq.push({ k: "eskcast", tier: Math.min(K.tier, 3), x, y, z }); if (ESK_CAST_TEX[K.k]) W.fxq.push({ k: "skfx", tex: ESK_CAST_TEX[K.k], col: S.pskCol, x, y, ang: 0, size: 120 * z, dur: 900 });
    const aimed = P.AIMED.has(K.k), c = { z, ox: aimed ? W.x[near] : x, oy: aimed ? W.y[near] : y, x, y, tx: W.x[near], ty: W.y[near], ux: dx / d, uy: dy / d, m, dmg: (K.dmg || 0) * A.pow * P.MUL[at] * (S.side ? (W.def.duel ? 0.55 : 1) : W.def.heroMul || 1), S, col: S.side && big ? ESK_C.red : S.pskCol, more: j2more(A), Q: W.eskQ || (W.eskQ = []) };
    (PassiveSkills.PAT[K.k] || ESK_PAT[K.k])(W, S, K, c); return true;
  }
  /* 진영을 가리지 않게 다시 쓴 모양: 포효(우리 편 둘레를 사납게) · 연속 덮침(그때마다 다시 겨냥) */
  static PAT = {
    roar: (W, S, K, c) => { escCirc(W, c, 0.6, c.x, c.y, K.r, c.col, { knock: 200 }); for (const E of W.squads) if (E.side === S.side && E.alive && E !== S && !E.watch && Math.hypot(E.cx - c.x, E.cy - c.y) < 170 * c.z) { E.frenzyT = W.t + 5; W.fxq.push({ k: "skring", x: E.cx, y: E.cy, r: 30, c: c.col, dur: 5 }); } },
    hunt: (W, S, K, c) => { for (let q = 0; q < 3; q++) c.Q.push({ t: W.t + q * 0.85, a: "call", S, f: () => { const m = nskUnit(W, S); if (m === undefined) return; const h = PassiveSkills.aim(W, S, W.x[m], W.y[m], 190 * c.z); if (h === undefined) return; const dx = W.x[h] - W.x[m], dy = W.y[h] - W.y[m], d = Math.hypot(dx, dy) || 1; escLine(W, Object.assign({}, c, { ox: W.x[m], oy: W.y[m] }), 0.55, W.x[m], W.y[m], dx / d, dy / d, Math.min(K.len, d / c.z + 24), { dash: m }); } }); }
  };
  /** 우리 편 기술이 적 병사·적장에게 주는 피해 배율 */
  static hurt(W, A, T) { const h = A.S.hero; return T.boss ? (W.def.duel ? 2.6 : h ? 2.6 : 1.4) : h ? 0.9 : 0.6; }
}
const j2more = A => A.pow >= 1.6 ? 1 : 0; /* 필살(세 번째)은 줄·고리 하나 더 */
