import { BITE, SCENE, TEASE, DEPTH, BITE_PROFILE } from '../config/balance.js';
import { rand, randR } from '../core/EventBus.js';

// 새우 행동 기반 입질. 찌를 직접 움직이지 않고, 새우가 "미끼를 얼마나 끌어갔는지(take)"와
// "어디로 옮겼는지(anchor)"만 정한다. 찌가 몇 목 잠기는지는 줄 물리가 계산한다.
//
// 패턴 4종 (커뮤니티 경험담 기반 합성 타임라인, 실측 아님):
//  normal: 움찔(輕頓) → 잠겼다 뜸 → 1~2목 → 살짝 상승 → 약 3목 안정(穩訊, 챔질 적기) → 놓음
//  carry : 1~2목 잠긴 채 옆으로 이동(拖標) → 멈추며 살짝 상승 → 다시 깊게 잠김(적기)
//  weak  : 잔떨림 → 일부만 잠겼다 복귀 → 약 1목 유지(숙련자 챔질 구간) → 놓음
//  brush : 줄 스침(撞線) — 0.2초 안에 급하게 잠기고 바로 복귀. 미끼는 잡지 않음
// 각 구간마다 "그 순간 챔질했을 때 바늘이 입에 걸릴 준비도(readiness)"를 함께 낸다.

const BEAD = 0.08 * 0.72; // 구슬 1목 = 줄 8cm (봉돌이 살짝 끌려 실제 잠김은 줄 길이보다 큼 → 보정)

function key(t, take, ready, hold = true, dx = 0) { return { t, take, ready, hold, dx }; }

const j = (v, a) => v + rand(-a, a);
// 입질 패턴 만들기 (종류마다 함수 하나 — 새 패턴은 표에 추가만)
const PATTERNS = {
  normal() {
    const settle = rand(1.8, 3.2);
    let t = 0; const k = [];
    k.push(key(t, 0, 0.02, true));
    if (Math.random() < 0.35) { t += 0.18; k.push(key(t, j(1.3, 0.3) * BEAD, 0.05)); t += 0.3; k.push(key(t, 0.2 * BEAD, 0.05)); }
    t += j(0.6, 0.2); k.push(key(t, 0.25 * BEAD, 0.05));
    t += j(0.5, 0.2); k.push(key(t, 0.05 * BEAD, 0.05));
    t += j(1.0, 0.3); k.push(key(t, 1.1 * BEAD, 0.25));
    t += j(1.0, 0.3); k.push(key(t, j(1.8, 0.3) * BEAD, 0.4));
    t += j(0.6, 0.2); k.push(key(t, j(1.3, 0.2) * BEAD, 0.45));
    t += j(1.0, 0.3); k.push(key(t, j(2.8, 0.4) * BEAD, 0.85));   // 안정 잠김 시작 (약 5초 전후)
    t += settle;      k.push(key(t, j(2.9, 0.4) * BEAD, 0.95));
    t += j(1.2, 0.4); k.push(key(t, j(2.0, 0.3) * BEAD, 0.35));   // 다 먹고 놓기 시작
    t += 0.9;         k.push(key(t, 0, 0, false));
    return { kind: 'normal', keys: k, steals: Math.random() < BITE.baitStealChance };
  },
  carry() {
    const dir = Math.random() < 0.5 ? -1 : 1; const dist = rand(0.22, 0.42);
    let t = 0; const k = [];
    k.push(key(t, 0, 0.02, true, 0));
    t += j(0.6, 0.2); k.push(key(t, 0.3 * BEAD, 0.1, true, 0));
    t += j(1.2, 0.3); k.push(key(t, 1.6 * BEAD, 0.3, true, 0.02 * dir));
    t += j(2.5, 0.7); k.push(key(t, 2.2 * BEAD, 0.45, true, dist * 0.7 * dir)); // 이동
    t += j(2.0, 0.5); k.push(key(t, 2.2 * BEAD, 0.5, true, dist * dir));
    t += j(0.9, 0.2); k.push(key(t, 1.6 * BEAD, 0.55, true, dist * dir));       // 멈추며 살짝 뜸
    t += j(1.0, 0.3); k.push(key(t, j(3.3, 0.4) * BEAD, 0.92, true, dist * dir)); // 다시 깊게 (적기)
    t += rand(2.2, 3.5); k.push(key(t, j(3.2, 0.3) * BEAD, 0.95, true, dist * dir));
    t += 1.0;         k.push(key(t, 0.6 * BEAD, 0.2, true, dist * dir));
    t += 0.7;         k.push(key(t, 0, 0, false, dist * dir));
    return { kind: 'carry', keys: k, steals: Math.random() < BITE.baitStealChance + 0.15 };
  },
  weak() {
    let t = 0; const k = [];
    k.push(key(t, 0, 0.0));
    for (let i = 0; i < 3; i++) { t += j(0.7, 0.3); k.push(key(t, j(0.3, 0.15) * BEAD, 0.05)); t += j(0.6, 0.2); k.push(key(t, 0.05 * BEAD, 0.03)); }
    t += j(1.0, 0.3); k.push(key(t, j(0.9, 0.2) * BEAD, 0.45));
    t += rand(2.2, 3.4); k.push(key(t, j(1.1, 0.2) * BEAD, 0.62));       // 약 1목 유지: 숙련자 챔질 구간
    t += j(1.3, 0.4); k.push(key(t, 0.7 * BEAD, 0.3));
    t += 1.0;         k.push(key(t, 0, 0, false));
    return { kind: 'weak', keys: k, steals: Math.random() < 0.3 };
  },
  brush() {
  // brush (줄 스침): 지나가던 새우가 줄을 건드림. 빠른 것과 느린 것 두 종류 — 느린 건 진짜 입질 시작과 헷갈림
  if (Math.random() < 0.45) {
    const pk = rand(1.0, 2.2) * BEAD, d1 = rand(0.25, 0.5), hold = rand(0.3, 0.9);
    return { kind: 'brush', brush: true, keys: [key(0, 0, 0, false), key(0.15, 0.2 * BEAD, 0, false), key(0.15 + d1, pk, 0, false), key(0.15 + d1 + hold, pk * rand(0.6, 0.95), 0, false),
      key(0.4 + d1 + hold, 0.3 * BEAD, 0, false), key(0.7 + d1 + hold, 0, 0, false)], steals: false };
  }
  const peak = rand(1.2, 2.4) * BEAD;
  return { kind: 'brush', brush: true, keys: [key(0, 0, 0, false), key(0.12, 0.1 * BEAD, 0, false), key(0.24, peak, 0, false), key(0.42, 0.6 * BEAD, 0, false),
    key(0.6, 0.15 * BEAD, 0, false), key(0.75, 0.25 * BEAD, 0, false), key(0.95, 0, 0, false)], steals: false };
  },
};
const buildPattern = (kind) => (PATTERNS[kind] || PATTERNS.normal)();
// 어종별 입질 성격 (게·장어는 주로 끌고 감, 호주가재는 약한 입질 대신 일반 입질)
const SPECIES_KIND = { crab: { carry: 0.75 }, eel: { carry: 0.75 }, lobster: { swap: { weak: 'normal' } } };

// 생물마다 찌가 다르게 움직이도록 입질 타임라인을 변형(같은 생물이라도 개체마다 ±편차) — 찌만 보고 100% 알아맞히지는 못하게
function shapeBySpecies(pat, P) {
  if (!P) return;
  const v = () => 1 + rand(-P.vary, P.vary), ts = P.time * v(), tk = P.take * v(), dxs = P.dx * v();
  let side = Math.random() < 0.5 ? -1 : 1;
  pat.keys.forEach((k, i) => {
    k.t *= ts; k.take *= tk; k.dx *= dxs;
    if (P.zig && k.hold && i > 1) { if (i % 2 === 0) side = -side; k.dx = Math.abs(k.dx || 0.04) * side * 0.8; }        // 게: 옆으로 왔다갔다, 멈춤 반복
    if (P.swerve && k.hold && i > 0) k.dx = rand(-1, 1) * (Math.abs(k.dx) + 0.08);                                        // 장어: 빠르게 방향 바꿈
    if (P.jerk && k.hold && i > 1 && Math.random() < 0.35) k.take += P.jerk * BEAD;                                         // 호주가재: 짧은 급당김
  });
}

function sample(keys, t) {
  if (t <= keys[0].t) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].t) {
      const a = keys[i - 1], b = keys[i]; const u = (t - a.t) / (b.t - a.t); const s = u * u * (3 - 2 * u);
      return { take: a.take + (b.take - a.take) * s, ready: a.ready + (b.ready - a.ready) * u, hold: a.hold && (b.hold || u < 0.5), dx: a.dx + (b.dx - a.dx) * s, t };
    }
  }
  return null; // 끝
}

export class BiteAI {
  static BRUSH = 'brush';
  constructor(bus, line) {
    this.bus = bus; this.line = line;
    this.state = 'idle'; this.timer = randR([3, 7]);
    this.brushTimer = randR(BITE.brushInterval);
    this.pattern = null; this.t = 0; this.cur = null;
    this.bait = [true, false]; this.diffBrush = 1;   // 바늘별 미끼 유무 (A, B)
    this.origin = null; this.weightPick = { normal: 50, carry: 25, weak: 25 };
    this.hotspot = 1; // 자리·미끼에 따른 입질 배율
    this.teaseRate = 1; this.eventRate = 1; this.depthRate = 1; this.baitRate = 1; this.stockRate = 1;
    this.roll = null;  // 입질마다 어종·크기를 정하는 함수 (Game이 넣어 줌)
    this.info = null; this.slot = 0;
  }
  get baitOn() { return this.bait[0] || this.bait[1]; }
  set baitOn(v) { this.bait = [v, v && this.double]; }

  get readiness() { return this.cur && !this.pattern?.brush ? this.cur.ready : 0; }
  get phaseKind() { return this.pattern ? this.pattern.kind : 'none'; }
  get holding() { return !!(this.cur && this.cur.hold && !this.pattern?.brush); }

  reset() {
    if (this.pattern && !this.pattern.brush) this.bus.emit('bite:end', { kind: this.pattern.kind, aborted: true });
    this.state = 'idle'; this.timer = randR([4, 9]); this.pattern = null; this.cur = null; this.line.anchor = null; this.line.setTake(0);
  }

  #start(kind) {
    if (!PATTERNS[kind] || kind !== this.constructor.BRUSH) {
      const slots = [0, 1].filter((h) => this.bait[h]); this.slot = slots[Math.floor(Math.random() * slots.length)];
      this.info = this.roll ? this.roll() : null;
      // 어종별 입질 성격: 게는 오래 끌고, 장어는 세게 끌고 감
      const sk = SPECIES_KIND[this.info?.species];
      if (sk?.carry) kind = Math.random() < sk.carry ? 'carry' : 'normal';
      kind = sk?.swap?.[kind] || kind;
    } else this.info = null;
    this.pattern = buildPattern(kind); this.t = 0; this.state = 'bite';
    if (this.info) shapeBySpecies(this.pattern, BITE_PROFILE[this.info.species]);
    const L = this.line; const s = L.sinkerIdx * 3;
    this.origin = [L.pos[s], L.bottomY + 0.004, L.pos[s + 2]];
    // 이동 방향은 찌에서 보이는 옆 방향(x)으로
    this.bus.emit('bite:start', { kind, info: this.info, slot: this.slot });
  }

  // 逗虾: 봉돌의 수평 속도로 판단(살살 = 관심↑, 휘젓기 = 겁먹음). 천천히 오르고 천천히 식음
  #tease(dt) {
    const L = this.line, s = L.sinkerIdx * 3, x = L.pos[s], z = L.pos[s + 2], T = TEASE;
    if (this.tx === undefined || dt <= 0) { this.tx = x; this.tz = z; this.teaseRate = 1; return; }
    const v = Math.hypot(x - this.tx, z - this.tz) / dt; this.tx = x; this.tz = z;
    this.teaseV = (this.teaseV || 0) * 0.85 + v * 0.15;
    const want = this.teaseV > T.scare ? T.scareMin : this.teaseV > T.slow[0] && this.teaseV < T.slow[1] ? T.gainMax : 1;
    this.teaseRate += (want - this.teaseRate) * Math.min(1, dt * (want > this.teaseRate ? T.rise : T.fall));
  }

  update(dt) {
    const L = this.line;
    // 줄 스침은 입질과 별개로 언제든 (미끼 없어도 생김)
    this.brushTimer -= dt * this.diffBrush;
    if (this.state === 'idle') {
      if (this.brushTimer <= 0) { this.brushTimer = randR(BITE.brushInterval); this.#start('brush'); return; }
      if (!this.baitOn) return;
      this.#tease(dt);
      // 환경 배율(방류·逗虾·수심·미끼 상태·수조 밀도)은 곱하되 상한 DEPTH.envCap — 겹쳐서 과하게 잦아지지 않게
      const env = Math.min(DEPTH.envCap, (this.eventRate || 1) * this.teaseRate * this.depthRate * this.baitRate * this.stockRate);
      this.timer -= dt * this.hotspot * (this.houseRate || 1) * env; // houseRate: 사장 조절
      if (this.timer <= 0) {
        const w = this.weightPick; const r = Math.random() * (w.normal + w.carry + w.weak);
        this.#start(r < w.normal ? 'normal' : r < w.normal + w.carry ? 'carry' : 'weak');
      }
      return;
    }
    if (this.state !== 'bite') return;
    this.t += dt;
    const c = sample(this.pattern.keys, this.t);
    if (!c) {
      // 패턴 종료: 미끼 털림 여부
      if (this.pattern.steals && !this.pattern.brush) { this.bait[this.slot] = false; this.bus.emit('bait:stolen', { slot: this.slot }); }
      else if (!this.pattern.brush) this.bus.emit('bait:nibbled', { slot: this.slot });
      this.reset(); return;
    }
    this.cur = c;
    // 미세 떨림(집게질): 잡고 있을 때만
    const jitter = c.hold ? Math.sin(this.t * 23) * 0.0035 + Math.sin(this.t * 9.7) * 0.004 : 0;
    L.setTake(c.take + jitter);
    if (this.pattern.brush) {
      // 몸이 줄을 눌러 순간적으로 끌어내림 (봉돌은 그 자리)
      L.anchor = c.take > 0.004 ? { x: this.origin[0], y: this.origin[1], z: this.origin[2], k: 0.5 } : null;
    } else if (c.hold) {
      L.anchor = { x: this.origin[0] + c.dx, y: this.origin[1], z: this.origin[2] - Math.abs(c.dx) * 0.25, k: 0.3, hook: this.slot };
    } else L.anchor = null;
  }

  // 챔질했을 때 새우가 그 자리에서 어떻게 되는지
  onStrike() { const r = this.readiness, kind = this.phaseKind; const stole = this.pattern?.steals; const info = this.info, slot = this.slot, brush = !!this.pattern?.brush; this.pattern = null; this.reset(); return { readiness: r, kind, stole, info, slot, brush }; }
}
