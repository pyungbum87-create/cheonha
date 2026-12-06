// =====================================================================
// 판 중간 사건 (객체지향: 추상화·상속·다형성)
//  - StageEvent: "언제(when)" 조건이 맞으면 한 번 "무엇(fire)"을 한다. 하위 클래스는 fire()만 구현.
//  - 판 데이터에 events: [{ type, when, ... }] 로 적으면 된다. 코드는 고치지 않는다(개방-폐쇄).
//  - when: { t: 초 } | { enemyBelow: 0~1 (처음 적 수 대비) } | { bossHp: 0~1 }
//  - 전투 계산 안에서 돌아가므로 같은 시드 = 같은 결과(재현 해시 유지)
// =====================================================================
class StageEvent {
  constructor(spec) { if (new.target === StageEvent) throw new Error("StageEvent는 추상 클래스입니다"); this.spec = spec; this.done = false; }
  ready(W) { const w = this.spec.when || {};
    if (w.t !== undefined && W.t < w.t && !this.early(W, w)) return false;
    if (w.enemyBelow !== undefined && W.counts[1] > W.enemy0 * w.enemyBelow) return false;
    if (w.burned && !(W.points.length && W.points.every(p => p.owner === 0))) return false;
    if (w.before !== undefined && W.t > w.before) { this.done = true; return false; } // 이 시각까지 조건이 안 되면 사건 취소
    if (w.bossHp !== undefined) { const B = W.squads.find(s => s.boss && s.alive); if (!B || bossHpRatio(W, B) > w.bossHp) return false; }
    return true; }
  /** 2026-12-05 사장님 "1-1 증원이 너무 늦어 오류인 줄": orFew = 남은 적이 이만큼 이하이면 시각을 기다리지 않고 바로 (직전 증원 5초 뒤부터) */
  early(W, w) { return w.orFew !== undefined && W.t >= 3 && W.counts[1] <= w.orFew && W.t - (W.reinT === undefined ? -99 : W.reinT) > 5; }
  /** 사건을 실행한다. 하위 클래스가 반드시 구현. */
  fire(W) { throw new Error(this.constructor.name + ".fire()를 구현해야 합니다"); }
  update(W) { if (!this.done && this.ready(W)) { this.done = true; this.fire(W); if (this.spec.say) W.fxq.push({ k: "banner", text: this.spec.say }); } }
}
class Reinforcement extends StageEvent { // 증원 물결: 정해진 곳에 부대가 나타난다. 적이 동시 상한(def.enemyCap)을 넘으면 대기열에 줄 선다
  fire(W) { W.reinT = W.t; for (const sq of this.spec.squads || []) reinforceQueue(W).push(Object.assign({ id: "EV" + (W.evN = (W.evN || 0) + 1) }, sq)); flushReinforce(W); }
}
class OrderSquad extends StageEvent { // 이름 붙은 부대에 명령 (전령 도주·수레 정지/출발 등)
  fire(W) { const S = W.squads.find(q => q.name === this.spec.squad && q.alive); if (S) { S.active = true; issue(W, S, this.spec.order, "ai"); } }
}
class Hazard extends StageEvent { // 낙석: 경고 원 → warn초 뒤 그 자리의 모두에게 피해
  fire(W) { const z = Object.assign({}, this.spec, hazardAim(W, this.spec)); (W.hazards || (W.hazards = [])).push({ x: z.x, y: z.y, r: z.r || 70, at: W.t + (z.warn || 3), dmg: z.dmg || 60, burn: z.burn || 0, dps: z.dps || 6, cap: z.cap }); /* burn초 = 그동안 타는 불(지속 피해) */ W.fxq.push({ k: "bwarn", x: z.x, y: z.y, bi: -1, dur: z.warn || 3, r: z.r || 70 }); }
}
class AllOut extends StageEvent { // 막판 총공세: 남은 적이 모두 가까운 아군에게 달려든다 (버티기만 하다 시간이 끝나는 일 방지)
  fire(W) { for (const S of W.squads) { if (S.side !== 1 || !S.alive || S.boss) continue; let b = null, bd = 1e9; for (const A of W.squads) if (A.side === 0 && A.alive && !A.npc) { const d = Math.hypot(A.cx - S.cx, A.cy - S.cy); if (d < bd) { bd = d; b = A; } }
    if (b) { S.active = true; if (S.ai) { S.ai.hold = false; S.ai.holdPos = false; } issue(W, S, { kind: "attack", target: b.id }, "ai"); } }
    let left = 0; for (const S of W.squads) if (S.side === 1 && S.alive && !S.boss && !S.routed) left += S.alive; // 몇 명 안 남은 적은 흩어져 달아난다 (적 전군 붕괴)
    if (left <= (this.spec.routBelow || 12) && !W.squads.some(S => S.side === 1 && S.boss && S.alive)) for (const S of W.squads) if (S.side === 1 && S.alive && !S.boss) { S.morale = 0; S.routed = true; issue(W, S, { kind: "retreat" }, "ai"); } }
}
/** 2026-12-05 낙석·화살비 겨냥: target "hero" = 주인공이 서 있는 곳(+ox/oy). 표에 없으면 판 데이터의 x,y 그대로 */
const HAZARD_AIM = { hero: W => { const i = W.heroI; return i !== undefined && W.alive[i] ? { x: W.x[i], y: W.y[i] } : null; } };
function hazardAim(W, z) { const f = HAZARD_AIM[z.target], p = f && f(W); return p ? { x: Math.round(p.x + (z.ox || 0)), y: Math.round(p.y + (z.oy || 0)) } : {}; }
function reinforceQueue(W) { return W.rq || (W.rq = []); }
/** 대기 중인 증원을 자리가 나는 만큼 내보낸다 (동시 적 상한 def.enemyCap, 없으면 제한 없음) */
function flushReinforce(W) { const q = W.rq; if (!q || !q.length) return; const cap = W.def.enemyCap || Infinity;
  while (q.length) { const sq = q[0], side = sq.side === undefined ? 1 : sq.side; if (side === 1 && W.counts[1] + sq.n > cap && W.counts[1] > 0) break; q.shift(); spawnSquad(W, side, sq, sq.from || true); } }
function hazardTick(W) { const H = W.hazards; if (!H || !H.length) return;
  for (let k = H.length - 1; k >= 0; k--) { const z = H[k]; if (W.t < z.at) continue;
    if (z.burn) { if (W.t > z.at + z.burn) { H.splice(k, 1); continue; } z.on = 1; const d = z.dps * W.dt; /* 불길: 안에 있는 모두(적·아군)가 조금씩 다친다 */
      for (let i = 0, n = 0; i < W.hi && n < (z.cap || 1e9); i++) if (W.alive[i] && W.die[i] <= 0 && (W.x[i] - z.x) ** 2 + (W.y[i] - z.y) ** 2 < z.r * z.r) { n++; W.hp[i] -= d; if (W.hp[i] <= 0) unitDown(W, i, null); } continue; } /* cap: 한 번에 다치는 인원 상한(수성 기물) */
    H.splice(k, 1); W.fxq.push({ k: "impact", x: z.x, y: z.y });
    for (let i = 0, n = 0; i < W.hi && n < (z.cap || 1e9); i++) if (W.alive[i] && W.die[i] <= 0 && (W.x[i] - z.x) ** 2 + (W.y[i] - z.y) ** 2 < z.r * z.r) { n++; W.hp[i] -= z.dmg; if (W.hp[i] <= 0) unitDown(W, i, null); } } }
class BossPhase extends StageEvent { // 적장 단계 변화: 체력이 줄면 더 세고 빨라진다
  fire(W) { const B = W.squads.find(s => s.boss && s.alive); if (!B) return; B.dmgMul = (B.dmgMul || 1) * (this.spec.dmg || 1.3); B.spdMul = (B.spdMul || 1) * (this.spec.spd || 1.15); }
}
class MoraleShift extends StageEvent { // 사기 변화: 나팔·함성 등으로 한쪽 사기가 오르내린다
  fire(W) { const side = this.spec.side || 0; for (const S of W.squads) if (S.side === side && S.alive) addMorale(W, S, this.spec.amount || 10, this.spec.say || "사기 변화"); }
}
class WallChange extends StageEvent { // 지형 변화: 다리 붕괴 등 → 지나갈 수 없는 칸을 더한다
  fire(W) { W.walls.push(this.spec.rect.slice()); }
}
class Announce extends StageEvent { fire(W) {} } // 글만 띄우는 사건 (say)
class LookAt extends StageEvent { fire(W) { W.fxq.push({ k: "look", x: this.spec.x, y: this.spec.y, hold: this.spec.hold || 1500 }); } } // 삼국지 천하대결: 카메라가 잠깐 그곳을 비춘다 (매복·화공 연출)
const EVENT_TYPES = { reinforce: Reinforcement, bossPhase: BossPhase, morale: MoraleShift, say: Announce, order: OrderSquad, hazard: Hazard, allOut: AllOut, wall: WallChange, look: LookAt };
function bossHpRatio(W, B) { const m = B.members.find(j => W.alive[j] && W.die[j] <= 0); if (m === undefined) return 0; return W.hp[m] / (CFG.units[B.type].hp * ((B.boss && B.boss.hp) || 15)); }
/** 판 데이터의 events를 객체로 만들어 매 틱 update()를 부른다. events가 없는 판은 아무 일도 하지 않는다. */
function runStageEvents(W) {
  if (!W.def.events) return;
  if (!W.stageEvents) { W.enemy0 = W.counts[1]; W.stageEvents = W.def.events.map(e => { const C = EVENT_TYPES[e.type]; if (!C) throw new Error("모르는 사건 종류: " + e.type); return new C(e); }); }
  for (const ev of W.stageEvents) ev.update(W);
  if (W.rq && W.rq.length) flushReinforce(W); hazardTick(W);
}
