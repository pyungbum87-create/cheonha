// =====================================================================
// 책사의 계책 (2026-12-26 사장님 "지략 장수들은 다른 방향의 스킬이 있으면"): 무장은 적을 베고, 책사는 전장을 바꾼다.
//  - 지략 78 이상이고 무용보다 지략이 높은 장수는 무장 기술 대신 계책 2~3개를 쓴다 (수군전은 예전 기술 그대로).
//  - 화계(번지는 불) · 팔진도(느려짐·힘 빠짐) · 혼란계(한 부대가 우왕좌왕) · 매복(가장 뒤의 부대에 복병) · 연환계(묶음, 불에 더 잘 탐)
//    공성계(위태로울 때 둘레의 적이 겁먹고 멈춤) · 격려(아군 사기) · 연막·함정(일기토)
//  - 간파: 상대 진영에 지략 높은 장수가 살아 있으면 지략 차이만큼의 확률로 계책이 깨진다.
//  - 무작위는 W.R()만 쓴다(결정론). 앞에 적이 없으면 쓰지 않는 규칙은 무장과 같다(닿는 거리만 뒤에서 쓸 수 있게 길다).
// =====================================================================
class Schemes {
  static MIN = 78; static REACH = 105; static DUEL_REACH = 60;
  static N = { fire: ["화계", 17], maze: ["팔진도", 24], daze: ["혼란계", 20], ambush: ["매복", 22], chain: ["연환계", 21], empty: ["공성계", 40], rally: ["격려", 23], smoke: ["연막", 13], trap: ["함정", 11] };
  static OF = { zhugeliang: ["maze", "fire", "empty"], zhouyu: ["fire", "chain", "rally"], luxun: ["fire", "ambush"], simayi: ["daze", "ambush", "empty"], pangtong: ["chain", "fire"], guojia: ["daze", "ambush"], jiaxu: ["daze", "ambush"], xunyu: ["rally", "daze"], xunyou: ["ambush", "daze"],
    lusu: ["rally", "chain"], fazheng: ["ambush", "fire"], chengong: ["ambush", "daze"], chengyu: ["ambush", "fire"], jiangwei: ["ambush", "fire"], lumeng: ["ambush", "rally"], xushu: ["maze", "ambush"], huanggai: ["fire"], tianfeng: ["ambush", "rally"], jushou: ["rally", "maze"], simahui: ["maze", "rally"], dengai: ["ambush", "daze"], masu: ["daze", "ambush"], liru: ["fire", "daze"] };
  static POOL = [["fire", "daze"], ["daze", "ambush"], ["ambush", "fire"], ["rally", "daze"], ["fire", "rally"], ["maze", "ambush"]];
  static COL = { fire: [1, 0.5, 0.12], maze: [0.5, 0.75, 1], daze: [0.72, 0.45, 1], ambush: [0.6, 1, 0.45], chain: [0.85, 0.8, 0.6], empty: [1, 1, 0.85], rally: [1, 0.85, 0.35], smoke: [0.8, 0.8, 0.8], trap: [1, 0.6, 0.2] };
  static wise(g) { return !!g && (g.i || 0) >= Schemes.MIN && (g.i || 0) > (g.m || 0); }
  static listOf(g) { const L = Schemes.OF[g.gid]; if (L) return L; let h = 0; for (const c of String(g.gid || g.name || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0; return Schemes.POOL[h % Schemes.POOL.length]; }
  /** 이 부대의 기술 칸을 계책으로 채운다. 아니면 false */
  static equip(W, S, g, k) {
    if (!Schemes.wise(g) || PassiveSkills.place(W) === "naval") return false; const L = W.def.duel ? ["smoke", "trap"] : Schemes.listOf(g), f = 1.15 - (g.i - Schemes.MIN) * 0.012;
    S.wit = g.i; S.pskCol = Schemes.COL[L[0]]; S.pskGap = 0; S.psk = L.map((sch, j) => ({ sch, key: sch, n: Schemes.N[sch][0], k: "scheme", cd: +(Schemes.N[sch][1] * f).toFixed(1), at: 4 + k * 1.2 + j * 7 })); return true;
  }
  /** 적 진영에서 지금 살아 있는 가장 지략 높은 장수 */
  static rival(W, S) { let b = null; for (const E of W.squads) if (E.side !== S.side && E.alive && E.wit && (!b || E.wit > b.wit)) b = E; return b; }
  static foes(W, S, x, y, r) { return W.squads.filter(E => E.side !== S.side && E.alive && !E.watch && !E.routed && !E.hidden && Math.hypot(E.cx - x, E.cy - y) < r); }
  static cast(W, S, A, m) {
    const P = PassiveSkills, x = W.x[m], y = W.y[m], reach = W.def.duel ? Schemes.DUEL_REACH : Schemes.REACH, near = P.aim(W, S, x, y, reach); if (near === undefined) return false;
    if (!W.def.duel && P.crowd(W, S, x, y, reach) < 3 && !W.squads[W.sq[near]].boss) return false;
    const D = Schemes.DO[A.sch], T = D.pick ? D.pick(W, S, x, y, reach, near) : { x: W.x[near], y: W.y[near] }; if (!T) return false;
    const dx = W.x[near] - x, dy = W.y[near] - y, d = Math.hypot(dx, dy) || 1, col = Schemes.COL[A.sch];
    A.at = W.t + A.cd; S.pskGap = W.t + P.GAP; S.castT = W.t + 0.9; W.fx[m] = dx / d; W.fy[m] = dy / d; W.pskSide[S.side] = W.t + P.SIDE; W.pskAny = W.t + P.ANY;
    W.fxq.push({ k: "skname", sq: S.id, n: A.n, side: S.side, col }, { k: "skfx", tex: "sk_circle", col, x, y, ang: 0, size: 46, dur: 800 }); event(W, "passive_skill", { side: S.side, who: S.label || S.name, sk: A.n });
    const R = Schemes.rival(W, S), p = R ? Math.max(0.05, Math.min(0.6, 0.22 + (R.wit - S.wit) / 50)) : 0;
    if (R && (R.seeT || 0) <= W.t && W.R() < p) { R.seeT = W.t + 15; A.at = W.t + A.cd * 0.7; W.fxq.push({ k: "skname", sq: R.id, n: "간파!", side: R.side, col: [1, 1, 1] }, { k: "banner", text: `${R.label || R.name}, 「${A.n}」를 간파했다!` }); event(W, "scheme_seen", { side: R.side, who: R.label || R.name, sk: A.n }); for (const E of W.squads) if (E.side === R.side && E.alive) addMorale(W, E, 3, "간파"); return true; }
    D.run(W, S, T, col, S.wit / 90); return true;
  }
  static mark(W, E, n, col) { W.fxq.push({ k: "skname", sq: E.id, n, side: E.side, col }); }
  static slow(W, E, k, dur, why) { if (!(E.slowT > W.t) || E.slowK > k) E.slowK = k; E.slowT = Math.max(E.slowT || 0, W.t + dur); if (why) E.slowWhy = why; }
  static zone(W, o) { (W.schZ || (W.schZ = [])).push(Object.assign({ next: W.t }, o)); W.fxq.push({ k: "skring", x: o.x, y: o.y, r: o.r, c: o.col, dur: o.until - W.t }); }
  static big(W, S, x, y, r) { return Schemes.foes(W, S, x, y, r + 30).filter(E => !E.boss && !E.hero && !E.guard).sort((a, b) => b.alive - a.alive)[0]; }
  static DO = {
    fire: { pick: (W, S, x, y, r, near) => { const E = Schemes.big(W, S, x, y, r); return E ? { x: E.cx, y: E.cy } : { x: W.x[near], y: W.y[near] }; }, run: (W, S, T, col, k) => { const wx = (W.R() - 0.5) * 7, wy = (W.R() - 0.5) * 7; Schemes.zone(W, { k: "fire", x: T.x, y: T.y, r: 24, grow: 3, wx, wy, until: W.t + 6, S, side: S.side, dmg: 1.7 * k, col }); } },
    maze: { pick: (W, S, x, y, r, near) => ({ x: x + (W.x[near] - x) * 0.6, y: y + (W.y[near] - y) * 0.6 }), run: (W, S, T, col) => { Schemes.zone(W, { k: "maze", x: T.x, y: T.y, r: 62, until: W.t + 8, S, side: S.side, col }); W.fxq.push({ k: "skring", x: T.x, y: T.y, r: 38, c: col, dur: 8 }, { k: "skfx", tex: "sk_circle", col, x: T.x, y: T.y, ang: 0, size: 124, dur: 1600 }); } },
    daze: { pick: (W, S, x, y, r) => { const E = Schemes.big(W, S, x, y, r); return E && { x: E.cx, y: E.cy, E }; }, run: (W, S, T, col, k) => { T.E.dazeT = W.t + 4.5 * k; Schemes.slow(W, T.E, 0.2, 4.5 * k); addMorale(W, T.E, -12, "혼란계"); Schemes.mark(W, T.E, "혼란", col); W.fxq.push({ k: "skring", x: T.x, y: T.y, r: 34, c: col, dur: 1.2 }); } },
    ambush: { pick: (W, S, x, y, r) => { const L = Schemes.foes(W, S, x, y, r + 90).filter(E => !E.boss && !E.hero); const E = L.sort((a, b) => Math.hypot(b.cx - x, b.cy - y) - Math.hypot(a.cx - x, a.cy - y))[0]; return E && { x: E.cx, y: E.cy, E }; }, run: (W, S, T, col, k) => { const Q = W.eskQ || (W.eskQ = []); for (let q = 0; q < 4; q++) escCirc(W, { Q, S, dmg: 7 * k, col, z: 0.6, ox: T.x, oy: T.y }, 0.5 + q * 0.35, T.x + (W.R() - 0.5) * 50, T.y + (W.R() - 0.5) * 40, 34, col); T.E.flankUntil = Math.max(T.E.flankUntil || 0, W.t + 4); addMorale(W, T.E, -10, "매복"); Schemes.mark(W, T.E, "복병이다!", col); } },
    chain: { pick: (W, S, x, y, r, near) => { const E = Schemes.big(W, S, x, y, r); return E ? { x: E.cx, y: E.cy } : { x: W.x[near], y: W.y[near] }; }, run: (W, S, T, col) => { for (const E of Schemes.foes(W, S, T.x, T.y, 58)) if (!E.boss) { Schemes.slow(W, E, 0.25, 6); E.chainT = W.t + 8; Schemes.mark(W, E, "묶였다", col); } W.fxq.push({ k: "skring", x: T.x, y: T.y, r: 58, c: col, dur: 1.4 }); } },
    empty: { pick: (W, S, x, y) => { const m = nskUnit(W, S); if (S.hp0 === undefined) S.hp0 = W.hp[m]; return W.hp[m] < S.hp0 * 0.5 && { x, y }; }, run: (W, S, T, col) => { for (const E of Schemes.foes(W, S, T.x, T.y, 110)) { E.dazeT = W.t + 3.5; Schemes.slow(W, E, 0.05, 3.5); } W.fxq.push({ k: "skring", x: T.x, y: T.y, r: 110, c: col, dur: 1.6 }, { k: "banner", text: "공성계! 적이 의심하며 발을 멈췄다" }); } },
    rally: { pick: (W, S, x, y) => ({ x, y }), run: (W, S, T, col) => { for (const E of W.squads) if (E.side === S.side && E.alive && !E.watch && Math.hypot(E.cx - T.x, E.cy - T.y) < 170) { addMorale(W, E, 14, "격려"); if (E.routed && E.morale > 30) E.routed = false; E.slowT = 0; E.dazeT = 0; W.fxq.push({ k: "skring", x: E.cx, y: E.cy, r: 26, c: col, dur: 1.4 }); } } },
    smoke: { run: (W, S, T, col) => { const m = nskUnit(W, S); S.smokeT = W.t + 4; W.fxq.push({ k: "skring", x: W.x[m], y: W.y[m], r: 34, c: col, dur: 1.2 }, { k: "skfx", tex: "sk_dust", col, x: W.x[m], y: W.y[m], ang: 0, size: 90, dur: 1500 }); for (const E of Schemes.foes(W, S, W.x[m], W.y[m], 200)) Schemes.slow(W, E, 0.6, 3); } },
    trap: { run: (W, S, T, col, k) => { const Q = W.eskQ || (W.eskQ = []); escCirc(W, { Q, S, dmg: 11 * k * (S.side ? 0.55 : W.def.heroMul || 1), col }, 0.8, T.x, T.y, 26, col); for (const E of Schemes.foes(W, S, T.x, T.y, 60)) Schemes.slow(W, E, 0.35, 2.5); } }
  };
  /** 땅에 남는 계책(불·진)의 한 틱 */
  static tick(W) {
    const Z = W.schZ; if (!Z || !Z.length || W.tick % 3) return;
    for (let q = Z.length - 1; q >= 0; q--) { const A = Z[q]; if (W.t >= A.until) { Z.splice(q, 1); continue; } if (W.t < A.next) continue; A.next = W.t + 0.5; Schemes.ZONE[A.k](W, A); }
  }
  static ZONE = {
    fire: (W, A) => { A.r = Math.min(44, A.r + A.grow); A.x += A.wx; A.y += A.wy; for (let q = 0; q < 2; q++) { const a = W.R() * 6.28, r = W.R() * A.r * 0.8; W.fxq.push({ k: "skfx", tex: "sk_flame", col: A.col, x: A.x + Math.cos(a) * r, y: A.y + Math.sin(a) * r * 0.7, ang: 0, size: 30 + W.R() * 16, dur: 620 }); }
      for (const E of Schemes.foes(W, { side: A.side }, A.x, A.y, A.r + 70)) { let n = 0; const mul = (E.chainT > W.t ? 1.8 : 1) * (E.hero ? 0.8 * (W.def.heroTaken || 1) : E.boss ? 1.6 : 1); for (const j of E.members) { if (!W.alive[j] || W.die[j] > 0 || Math.hypot(W.x[j] - A.x, W.y[j] - A.y) > A.r) continue; applyDmg(W, j, A.dmg * mul, A.S, "melee"); if (++n >= 7) break; } if (n) addMorale(W, E, -1, "화계"); } },
    maze: (W, A) => { for (const E of Schemes.foes(W, { side: A.side }, A.x, A.y, A.r + 10)) { Schemes.slow(W, E, E.boss || E.hero ? 0.6 : 0.35, 0.8); E.mazeT = W.t + 0.8; } A.n = (A.n || 0) + 1; W.fxq.push({ k: "skring", x: A.x, y: A.y, r: A.n % 2 ? A.r : A.r * 0.6, c: A.col, dur: 0.9 }); }
  };
  /** 때리는 쪽·맞는 쪽에 걸린 계책이 피해를 바꾼다 */
  static mul(W, S, T) { let m = 1; if (S.dazeT > W.t) m *= 0.3; if (S.mazeT > W.t) m *= 0.7; if (T.smokeT > W.t) m *= 0.45; return m; }
}
