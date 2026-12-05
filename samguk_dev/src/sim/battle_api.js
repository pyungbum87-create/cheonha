// =====================================================================
// Battle: 전투 하나를 감싼 클래스 (캡슐화)
//  - 전투 상태(W)는 비공개(#W). 바깥은 명령(order)·진행(step)·결과(result) 같은 약속된 문으로만 다룬다.
//  - 그리기는 world()로 "읽기 전용"으로만 받는다(그리기가 결과를 바꾸지 않게).
//  - 같은 판·같은 시드 = 같은 결과 (재현 해시 그대로)
// =====================================================================
class Battle {
  #W;
  constructor(def, seed, opts = {}) { this.#W = createWorld(def, seed, opts); }
  /** n틱 진행. 끝났으면 멈춘다. */
  step(n = 1) { const W = this.#W; for (let k = 0; k < n && !W.over; k++) step(W); return this; }
  /** 끝날 때까지 진행하고 결과를 돌려준다 (자동 시험·밸런스 계산용). */
  run() { const W = this.#W; while (!W.over && W.t < W.T + 1) step(W); return this.result; }
  /** 플레이어 명령: 부대 번호와 명령 { kind: "attack"|"move"|"hold"..., target, tx, ty } */
  order(squadId, o) { const S = this.#W.squads[squadId]; return S ? issue(this.#W, S, o, "player") : false; }
  get over() { return !!this.#W.over; }
  get time() { return this.#W.t; }
  get counts() { return [...this.#W.counts]; }
  get result() { const r = this.#W.result; return r ? Object.assign({}, r, { grade: r.win ? winGrade(this.#W).t : "패배" }) : null; }
  /** 부대 목록 (복사본이라 바꿔도 전투에 영향 없음) */
  squads(side) { return this.#W.squads.filter(s => side === undefined || s.side === side).map(s => ({ id: s.id, side: s.side, type: s.type, alive: s.alive, morale: Math.round(s.morale), x: s.cx, y: s.cy, boss: !!s.boss, companion: s.compRef ? s.compRef.name : null })); }
  /** 그리기 전용 접근 (읽기만) */
  world() { return this.#W; }
}
