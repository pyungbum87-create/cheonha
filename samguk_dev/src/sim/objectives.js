// =====================================================================
// 승리·패배 조건 (객체지향: 추상화·상속·다형성)
//  - Objective: 모든 조건의 공통 틀(추상 클래스). 하위 클래스는 check()만 구현한다.
//  - 전투 루프는 조건의 종류를 모른다. 목록을 돌며 check()만 부른다(다형성).
//  - 새 판 목표(호위·추격·탈출 등)는 클래스를 "추가"만 하고 루프는 고치지 않는다(개방-폐쇄).
//  - phase: 예전 코드와 같은 시점에 검사해 결과(재현 해시)가 바뀌지 않게 한다.
//      "rules" = 여정 규칙 단계(jStep 끝), "end" = 한 틱의 마지막(checkEnd)
// =====================================================================
class Objective {
  constructor(phase = "end") { if (new.target === Objective) throw new Error("Objective는 추상 클래스입니다"); this.phase = phase; }
  /** 조건을 검사한다. 끝났으면 { win, why }, 아니면 null. 하위 클래스가 반드시 구현. */
  check(W, ctx) { throw new Error(this.constructor.name + ".check()를 구현해야 합니다"); }
}
// --- 여정 규칙 단계 ---
class BurnAllPoints extends Objective { // 기습: 목표 지점을 모두 불태우면 승리
  constructor(why = "망루 방화") { super("rules"); this.why = why; }
  check(W) { return W.points.length && W.points.every(p => p.owner === 0) ? { win: true, why: this.why } : null; }
}
class GuardPoints extends Objective { // 방어: 지킬 곳을 하나라도 빼앗기면 패배
  constructor(why = "우물을 빼앗김") { super("rules"); this.why = why; }
  check(W) { return W.points.some(p => p.owner === 1) ? { win: false, why: this.why } : null; }
}
// --- 틱 마지막 단계 (예전 checkEnd 순서 그대로) ---
class HeroDown extends Objective { // 주인공이 쓰러지면 패배 (부상 허용 판은 한 번 버팀)
  check(W) {
    if (W.heroI === undefined || (W.alive[W.heroI] && W.die[W.heroI] <= 0)) return null;
    if (!W.def.heroDownOk) return { win: false, why: "내 장수가 쓰러졌다" };
    if (!W.heroDown) { W.heroDown = 1; W.fxq.push({ k: "banner", text: "내 장수 부상! 부대가 싸움을 이어 간다" }); for (const S of W.squads) if (S.side === 0 && S.alive) addMorale(W, S, -15, "주인공 부상"); }
    return null;
  }
}
class AllyWipe extends Objective { // 아군이 모두 쓰러지고 지원군도 없으면 패배
  check(W, c) { return c.a === 0 && c.pending <= 0 && W.t > 1 ? { win: false, why: "아군 전멸" } : null; }
}
class Annihilate extends Objective { // 적이 모두 쓰러지거나 도망치면 승리
  check(W, c) { return c.e === 0 && !W.blockWin && !(W.rq && W.rq.length) && !(W.stageEvents && W.stageEvents.some(e => !e.done && e instanceof Reinforcement)) ? { win: true, why: W.counts[1] ? "적 전군 붕괴" : "적 전멸" } : null; }
}
class TimeLimit extends Objective { // 제한 시간이 지나면 패배
  check(W) { return W.t >= W.T ? { win: false, why: "시간 초과" } : null; }
}
// --- 2장부터 쓰는 목표 (판 데이터 objectives: [{ type, ... }]) ---
function namedSquad(W, name) { return W.squads.find(q => q.name === name); }
function squadHpRatio(W, S, base) { let h = 0, n = 0; for (const m of S.members) if (W.alive[m] && W.die[m] <= 0) { h += W.hp[m]; n++; } return n ? h / (base || 1) : 0; }
class Rescue extends Objective { // 장수 구출: 제한 시간 안에 주인공이 다가가면 합류. 그 전에는 다치지 않음
  constructor(o) { super("end"); this.o = o; this.done = false; }
  check(W) { const S = namedSquad(W, this.o.squad); if (!S) return null; const o = this.o;
    if (!this.done) { W.blockWin = true; for (const m of S.members) if (W.alive[m]) W.hp[m] = Math.max(W.hp[m], CFG.units[S.type].hp * 3);
      const m = S.members.find(j => W.alive[j] && W.die[j] <= 0), h = W.heroI;
      W.rescueP = m !== undefined ? { x: W.x[m], y: W.y[m], r: o.r || 100, left: Math.max(0, (o.limit || 75) - W.t), name: o.squad } : null; /* 화면에 구출 대상 표시 */
      if (m !== undefined && h !== undefined && Math.hypot(W.x[m] - W.x[h], W.y[m] - W.y[h]) < (o.r || 100)) { this.done = true; W.rescueP = null; W.blockWin = false; W.fxq.push({ k: "sfx", s: "rescue" }); if (o.flee) { const H = W.def.hero || { x: S.cx, y: S.cy + 300 }; S.order = { kind: "retreat", tx: H.x, ty: H.y }; S.fled = true; } /* 백성: 구하면 뒤로 피신 (동료로 따라오지 않음) */ else { S.guard = true; S.compRef = S.compRef || { name: o.squad, type: S.type, lv: o.lv || 3 }; S.spdMul = 42 / CFG.units[S.type].speed; }
        for (const Q of W.squads) if (Q.side === 0 && Q.alive) addMorale(W, Q, o.morale || 15, o.squad + " 구출"); W.fxq.push({ k: "banner", text: o.say || jo(o.squad, "을/를") + " 구했다!" }); return null; }
      if (W.t > (o.limit || 75)) return { win: false, why: jo(o.squad, "을/를") + " 구하지 못함" }; }
    return null; }
}
class SurviveTime extends Objective { // 시간 버티기
  constructor(o) { super("end"); this.o = o; }
  check(W) { return W.t >= this.o.sec ? { win: true, why: this.o.why || "버텨 냈다" } : null; }
}
class PointGauge extends Objective { // 거점 게이지: 적이 많으면 줄고 아군이 많으면 회복. 0이면 패배. 여러 개 가능(4장 전선)
  constructor(o) { super("end"); this.o = o; this.v = o.start || 100; }
  check(W) { const o = this.o; let a = 0, e = 0; const r2 = (o.r || 150) ** 2;
    for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.die[i] <= 0 && (W.x[i] - o.x) ** 2 + (W.y[i] - o.y) ** 2 < r2) { if (W.side[i]) e++; else a++; }
    if (e > a) this.v -= (o.lose || 3) * W.dt; else if (a > e) this.v = Math.min(100, this.v + (o.gain || 2) * W.dt); else if (o.drift && W.counts[1] > 0) this.v -= o.drift * W.dt; /* drift = 아무도 없을 때 서서히 밀림(화면 밖 전선) */
    const L = W.gaugeList || (W.gaugeList = []); let me = L.find(q => q.o === o); if (!me) { me = { o }; L.push(me); } Object.assign(me, { x: o.x, y: o.y, r: o.r || 150, v: this.v, name: o.name || "거점" });
    if (L[0] === me) { W.gauge = this.v; W.gaugeP = { x: o.x, y: o.y, r: o.r || 150 }; }
    return this.v <= 0 ? { win: false, why: o.why || "거점 함락" } : null; }
}
class Escort extends Objective { // 호위: 지정 부대(수레)가 목표 줄까지 가면 승리, 쓰러지면 패배
  constructor(o) { super("end"); this.o = o; }
  check(W) { const S = namedSquad(W, this.o.squad); if (!S) return null; if (S.hp0 === undefined) S.hp0 = squadHpRatio(W, S, 1);
    if (!S.alive) return { win: false, why: this.o.lost || "수레 파괴" };
    if (S.cy <= this.o.y) { if (this.o.flag && squadHpRatio(W, S, S.hp0) >= (this.o.keep || 0.5)) (W.flagsOut || (W.flagsOut = {}))[this.o.flag] = 1; return { win: true, why: this.o.why || "수레 도착" }; }
    return null; }
}
class KillBoss extends Objective { // 적장을 베면 승리 (남은 적은 무너짐)
  constructor(o = {}) { super("end"); this.o = o; }
  check(W) { const B = W.squads.find(s => s.boss); return B && B.bossDown ? { win: true, why: this.o.why || "적장 격파" } : null; }
}
class Pursuit extends Objective { // 선택 목표: 도망치는 부대를 시간 안에 처치하면 플래그 (승패에는 영향 없음)
  constructor(o) { super("end"); this.o = o; this.over = false; }
  check(W) { if (this.over) return null; const S = namedSquad(W, this.o.squad); if (!S) return null;
    if (!S.alive && W.t <= this.o.until) { this.over = true; (W.flagsOut || (W.flagsOut = {}))[this.o.flag] = 1; W.fxq.push({ k: "banner", text: this.o.say || "추격 성공!" }); }
    else if (W.t > this.o.until) { this.over = true; W.fxq.push({ k: "banner", text: this.o.miss || "놓쳤다…" }); }
    return null; }
}
class Capture extends Objective { // 점령(퇴로 봉쇄 등): 원 안에서 아군이 더 많은 시간을 need초 쌓으면 그곳 점령. 모두 점령하면 승리
  constructor(o) { super("end"); this.o = o; this.prog = o.points.map(() => 0); }
  check(W) { const o = this.o, need = o.need || 15; W.capP = o.points.map((p, k) => { if (this.prog[k] < need) { let a = 0, e = 0; const r2 = (p.r || 110) ** 2;
      for (let i = 0; i < W.hi; i++) if (W.alive[i] && W.die[i] <= 0 && (W.x[i] - p.x) ** 2 + (W.y[i] - p.y) ** 2 < r2) { if (W.side[i]) e++; else a++; }
      if (a >= 3 && a > e && (!o.clear || e <= 1) && W.counts[0] >= W.counts[1] * (o.minRatio || 0)) { this.prog[k] += W.dt; /* minRatio: 남은 아군이 적의 이 비율은 돼야 점령 (몇 명만 숨어 들어가 이기는 것 방지) */ if (this.prog[k] >= need) W.fxq.push({ k: "banner", text: (p.name || "거점") + " 봉쇄!" }); } }
      return { x: p.x, y: p.y, r: p.r || 110, f: Math.min(1, this.prog[k] / need), name: p.name || "거점" }; });
    if (this.prog.every(v => v >= need)) { if (o.flag && W.t <= (o.flagBy || 1e9)) (W.flagsOut || (W.flagsOut = {}))[o.flag] = 1; return { win: true, why: o.why || "퇴로 봉쇄" }; }
    return null; }
}
class Stalemate extends Objective { // 교착: sec초 동안 아무도 쓰러지지 않으면 남은 힘으로 판정 (2026-12-06 검수: 남은 몇 명이 서로 안 만나 7분을 다 채우던 것)
  constructor(o) { super("end"); this.o = o; this.last = -1; this.since = 0; }
  check(W, c) { const n = W.stats.lost[0] + W.stats.lost[1]; if (n !== this.last) { this.last = n; this.since = W.t; return null; }
    if (W.t < (this.o.after || 60) || W.t - this.since < (this.o.sec || 45)) return null;
    const win = c.a > c.e * (this.o.edge || 1.2); return { win, why: win ? "적이 싸울 뜻을 잃고 물러났다" : "전선이 굳어 군을 물렸다" }; }
}
const OBJECTIVE_TYPES = { stalemate: Stalemate, rescue: Rescue, capture: Capture, survive: SurviveTime, gauge: PointGauge, escort: Escort, killBoss: KillBoss, pursuit: Pursuit };
// 판 데이터 → 조건 목록 (판 종류별 if 분기는 여기 한 곳에만 둔다)
function buildObjectives(def) {
  const list = [];
  if (def.journey && def.raid) list.push(new BurnAllPoints());
  if (def.journey && def.defend) list.push(new GuardPoints());
  list.push(new HeroDown());
  for (const o of def.objectives || []) { const C = OBJECTIVE_TYPES[o.type]; if (!C) throw new Error("모르는 목표 종류: " + o.type); list.push(new C(o)); }
  list.push(new AllyWipe(), new Annihilate(), new TimeLimit());
  return list;
}
/** 한 단계의 조건을 순서대로 검사하고, 처음 끝난 조건으로 전투를 끝낸다. */
function runObjectives(W, phase, ctx) {
  const list = W.objectives || (W.objectives = buildObjectives(W.def));
  for (const o of list) { if (o.phase !== phase) continue; const r = o.check(W, ctx); if (r) { endBattle(W, r.win, r.why); return true; } }
  return false;
}
