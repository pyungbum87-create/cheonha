import { SCENE, RIG } from '../config/balance.js';

// 낚싯줄 + 칠성찌 + 봉돌 + 바늘(1~2개)을 하나의 XPBD 로프로 계산한다.
// 0번 입자 = 초릿대 끝(대가 스프링으로 끌어당김), 본줄 마지막 = 윗바늘(A), 갈래 끝 = 아랫바늘(B).
// "몇 목이 잠기는가"는 애니메이션이 아니라 이 계산의 결과다.
const G = 9.81;

export class FishingLine {
  constructor() {
    const seg = RIG.segment;
    this.waterY = SCENE.waterY;
    this.bottomY = SCENE.waterY - SCENE.tank.depth;
    const beadSpan = (RIG.beadCount - 1) * RIG.beadSpacing;
    const lowBeadDepth = (RIG.beadCount - RIG.exposed) * RIG.beadSpacing;
    const toSinker = SCENE.tank.depth - lowBeadDepth + 0.04;
    this.lenAbove = 0.42 + RIG.slackAboveWater;
    const total = this.lenAbove + beadSpan + toSinker + RIG.leader;
    const nMain = Math.round(total / seg) + 1;
    const nBranch = Math.round(RIG.leader2 / seg);
    const n = (this.n = nMain + nBranch); this.nMain = nMain;
    this.pos = new Float32Array(n * 3); this.prev = new Float32Array(n * 3);
    this.mass = new Float32Array(n); this.w = new Float32Array(n);
    this.buoy = new Float32Array(n); this.radius = new Float32Array(n); this.isBead = new Uint8Array(n);
    this.extForce = new Float32Array(n * 3); this.lraLoad = [0, 0, 0];
    for (let i = 0; i < n; i++) { this.mass[i] = RIG.lineMassPerSeg; this.radius[i] = 0.0008; }

    // 거리 제약 목록 [a, b, 기본길이]
    this.cons = [];
    for (let i = 0; i < nMain - 1; i++) this.cons.push([i, i + 1, seg]);
    this.sinkerIdx = nMain - 1 - Math.round(RIG.leader / seg);
    this.cons.push([this.sinkerIdx, nMain, seg]);
    for (let i = nMain; i < n - 1; i++) this.cons.push([i, i + 1, seg]);
    this.rest = new Float32Array(this.cons.length); this.cons.forEach((c, k) => (this.rest[k] = c[2]));
    // LRA: 각 입자의 초릿대로부터 줄 길이(최대 거리) 계산용 부모 제약
    this.parentCon = new Int32Array(n).fill(-1);
    this.cons.forEach((c, k) => (this.parentCon[c[1]] = k));

    this.beadIdx = [];
    const firstBead = Math.round(this.lenAbove / seg), stepIdx = Math.round(RIG.beadSpacing / seg);
    const beadMass = 0.00011;
    for (let b = 0; b < RIG.beadCount; b++) {
      const i = firstBead + b * stepIdx; this.beadIdx.push(i); this.isBead[i] = 1;
      this.mass[i] += beadMass; this.buoy[i] = RIG.beadBuoy; this.radius[i] = RIG.beadDia / 2;
    }
    this.hooks = [nMain - 1, n - 1];        // A(윗바늘), B(아랫바늘)
    const netBead = RIG.beadBuoy - beadMass * G;
    this.sinkerMass = (netBead * (RIG.beadCount - RIG.exposed + 0.55)) / G;
    this.mass[this.sinkerIdx] += this.sinkerMass; this.radius[this.sinkerIdx] = 0.004;
    for (const h of this.hooks) { this.mass[h] += 0.00025; this.radius[h] = 0.003; }
    this.baseMass = Float32Array.from(this.mass);
    this.mass[0] = 0.01;
    this.takeStart = Math.max(this.beadIdx[RIG.beadCount - 1] + 4, this.sinkerIdx - 26);
    this.updateMass();

    this.tipTarget = [0, 0.5, -1.4];
    this.tipK = 2.4; this.tipK3 = 41; this.tipDamp = 0.12;
    this.tension = 0;
    this.anchor = null;                      // 새우가 미끼를 잡고 있을 때 {x,y,z,k,hook}
    this.carried = [0, 0];                   // 바늘마다 매달린 생물 질량(kg)
    this.hookForce = [[0, 0, 0], [0, 0, 0]];
    this.buoyFrac = [0.55, 0.55];            // 물속 생물의 부력 비율(게는 무거움)
    this.surfaceH = () => 0;
    this.currentAt = null;                   // (x,y,z,t) → [vx,vz] 물 흐름 (WaterMotion)
    this.locked = null;                      // {idx, p:[x,y,z]} 손으로 잡은 바늘
    this.branchOn = false;                   // 쌍바늘 사용 여부
  }

  get hookIdx() { return this.hooks[0]; }
  updateMass() {
    for (let i = 0; i < this.n; i++) this.w[i] = 1 / this.mass[i];
    for (let h = 0; h < 2; h++) { const i = this.hooks[h]; this.w[i] = 1 / (this.baseMass[i] + (this.carried?.[h] || 0)); }
  }
  setCarried(h, kg) { this.carried[h] = kg; this.updateMass(); }

  lay(tip, x, z) {
    const n = this.n;
    for (let i = 0; i < n; i++) {
      const s = i < this.nMain ? i : this.sinkerIdx + (i - this.nMain + 1);
      const t = s / (this.nMain - 1);
      const px = tip[0] + (x - tip[0]) * Math.min(1, t * 3) + (i >= this.nMain ? 0.01 : 0);
      const pz = tip[2] + (z - tip[2]) * Math.min(1, t * 3);
      const y = Math.max(this.bottomY + 0.004, tip[1] - s * RIG.segment * 0.98);
      this.pos.set([px, y, pz], i * 3); this.prev.set([px, y, pz], i * 3);
    }
  }
  calm() { this.prev.set(this.pos); }

  setTake(meters) {
    const a = this.takeStart, b = this.sinkerIdx, cnt = b - a; this.lastTake = meters;
    const per = Math.min(RIG.segment * 0.92, Math.max(0, meters) / cnt), dp = this.depthPer || 0;
    for (let i = a; i < b; i++) this.rest[i] = RIG.segment - per + dp;
  }
  // 调漂: 찌(마지막 구슬)~봉돌 사이 줄 길이를 늘이고(+, 미끼가 바닥에 눕고 찌가 더 뜸) 줄임(-, 봉돌·미끼가 바닥에서 뜸)
  setDepthAdjust(m) {
    this.depthAdj = Math.max(-0.3, Math.min(0.12, m));
    const a0 = this.beadIdx[this.beadIdx.length - 1], cnt = this.sinkerIdx - a0;
    this.depthPer = this.depthAdj / cnt;
    for (let i = a0; i < this.takeStart; i++) this.rest[i] = RIG.segment + this.depthPer;
    this.setTake(this.lastTake || 0);
  }
  // 바늘(A)과 바닥 사이 간격(m)·물 밖으로 나온 구슬 수 — 수심 표시·입질 배율에 씀
  get leaderLen() { return RIG.leader - 0.004; }
  depthInfo() {
    const hy = this.pos[this.hooks[0] * 3 + 1], sy = this.pos[this.sinkerIdx * 3 + 1];
    let exposed = 0; for (const i of this.beadIdx) if (this.pos[i * 3 + 1] > this.waterY - RIG.beadDia * 0.15) exposed++;
    return { gap: hy - this.bottomY, sinkerGap: sy - this.bottomY, exposed, adj: this.depthAdj || 0 };
  }
  getP(i, out) { out[0] = this.pos[i * 3]; out[1] = this.pos[i * 3 + 1]; out[2] = this.pos[i * 3 + 2]; return out; }
  upOf(i) { const k = this.parentCon[i]; return k >= 0 ? this.cons[k][0] : i; }

  step(dt, time) {
    const sub = 10; const h = dt / sub;
    const n = this.n, p = this.pos, q = this.prev, w = this.w;
    const [hA, hB] = this.hooks;
    // 수면 높이·물 흐름은 한 프레임에 한 번만 계산(모바일 비용 절약)
    const SH = (this._sh = this._sh || new Float32Array(n)), CX = (this._cx = this._cx || new Float32Array(n)), CZ = (this._cz = this._cz || new Float32Array(n));
    for (let i = 0; i < n; i++) {
      const k = i * 3; SH[i] = this.surfaceH(p[k], p[k + 2], time);
      if (this.currentAt && i !== 0 && p[k + 1] < SH[i] + 0.01) { const c = this.currentAt(p[k], p[k + 1], p[k + 2], time); CX[i] = c[0]; CZ[i] = c[1]; } else { CX[i] = 0; CZ[i] = 0; }
    }
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < n; i++) {
        if (i >= this.nMain && !this.branchOn) continue;
        const k = i * 3;
        let vx = (p[k] - q[k]) / h, vy = (p[k + 1] - q[k + 1]) / h, vz = (p[k + 2] - q[k + 2]) / h;
        const m = 1 / w[i];
        let fx = this.extForce[k], fy = -G * m + this.extForce[k + 1], fz = this.extForce[k + 2];
        const depth = SH[i] - p[k + 1];
        const r = this.radius[i];
        const sub01 = Math.min(1, Math.max(0, (depth + r) / (2 * r)));
        const hk = i === hA ? 0 : i === hB ? 1 : -1;
        if (this.buoy[i] > 0) fy += this.buoy[i] * sub01;
        else if (i !== this.sinkerIdx && hk < 0) fy += G * m * 1.02 * Math.min(1, sub01 * 3); // 나일론 줄: 물에서 거의 중성
        if (hk >= 0 && this.carried[hk] > 0) {
          const f = this.hookForce[hk]; fx += f[0]; fy += f[1]; fz += f[2];
          if (depth > 0) fy += G * this.carried[hk] * this.buoyFrac[hk];
        }
        if (i === 0) {
          // 초릿대는 처음엔 부드럽고 많이 휠수록 단단해짐(허리 힘): 힘 = k1·d + k3·d³
          const t = this.tipTarget, dx = t[0] - p[k], dy = t[1] - p[k + 1], dz = t[2] - p[k + 2];
          const d2 = dx * dx + dy * dy + dz * dz, kk = this.tipK + this.tipK3 * d2;
          fx += dx * kk + this.lraLoad[0]; fy += dy * kk + G * m + this.lraLoad[1]; fz += dz * kk + this.lraLoad[2];
          fx -= vx * this.tipDamp; fy -= vy * this.tipDamp; fz -= vz * this.tipDamp;
        }
        let c = 0.35;
        if (depth > -r) c = hk >= 0 && this.carried[hk] > 0 ? 3.5 : 9;
        const cy = this.isBead[i] && sub01 > 0.02 && sub01 < 0.98 ? 28 : c;
        const e = Math.exp(-c * h), ey = Math.exp(-cy * h);
        // 물속에서는 물과의 상대 속도에 저항이 걸림 → 흐름을 따라 줄·찌가 천천히 밀림
        const inW = depth > -r, cx = inW ? CX[i] : 0, cz = inW ? CZ[i] : 0;
        vx = (vx - cx) * e + cx + fx / m * h; vy = vy * ey + fy / m * h; vz = (vz - cz) * e + cz + fz / m * h;
        q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2];
        p[k] += vx * h; p[k + 1] += vy * h; p[k + 2] += vz * h;
      }
      // 거리 제약 (늘어나지 않는 줄, 밀지는 못함)
      const alpha = 1e-7 / (h * h);
      for (let it = 0; it < 2; it++) {
        for (let ci = 0; ci < this.cons.length; ci++) {
          const [ia, ib] = this.cons[ci];
          if (ib >= this.nMain && !this.branchOn) continue;
          const a = ia * 3, b = ib * 3, wa = w[ia], wb = w[ib];
          const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
          const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
          const C = len - this.rest[ci];
          if (C < 0 && ci > 2) continue;
          const dl = -C / (wa + wb + alpha), nx = dx / len, ny = dy / len, nz = dz / len;
          p[a] -= nx * dl * wa; p[a + 1] -= ny * dl * wa; p[a + 2] -= nz * dl * wa;
          p[b] += nx * dl * wb; p[b + 1] += ny * dl * wb; p[b + 2] += nz * dl * wb;
        }
      }
      // LRA: 무거운 끝이 매달려도 줄이 늘어나지 않게, 초릿대로부터 줄 길이 이상 못 멀어짐
      const acc = this._acc || (this._acc = new Float32Array(n));
      acc[0] = 0; const taut = [false, false];
      for (let ci = 0; ci < this.cons.length; ci++) {
        const [ia, ib] = this.cons[ci];
        if (ib >= this.nMain && !this.branchOn) continue;
        acc[ib] = acc[ia] + this.rest[ci];
        const k = ib * 3; const dx = p[k] - p[0], dy = p[k + 1] - p[1], dz = p[k + 2] - p[2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > acc[ib] * 0.995) {
          if (ib === hA) taut[0] = true; if (ib === hB) taut[1] = true;
          if (d > acc[ib]) { const cc = (d - acc[ib]) / d; p[k] -= dx * cc; p[k + 1] -= dy * cc; p[k + 2] -= dz * cc; }
        }
      }
      // 반작용: 줄이 팽팽한 바늘의 무게(+몸부림 힘)가 초릿대를 당김 → 대가 휨. 직접 계산이라 안정적
      let lx = 0, ly = 0, lz = 0;
      for (let hh = 0; hh < 2; hh++) {
        const cm = this.carried[hh]; if (!taut[hh] || cm <= 0) continue;
        const k = this.hooks[hh] * 3; const dx = p[k] - p[0], dy = p[k + 1] - p[1], dz = p[k + 2] - p[2];
        const d = Math.hypot(dx, dy, dz) || 1; const ux = dx / d, uy = dy / d, uz = dz / d;
        const inW = p[k + 1] < this.waterY;
        const f = this.hookForce[hh];
        let F = cm * G * (inW ? 1 - this.buoyFrac[hh] : 1) * -uy * 1 + (f[0] * ux + f[1] * uy + f[2] * uz);
        F = Math.max(0, F) + cm * 2.5 * (inW ? 1 : 0); // 물속에서 끌려오는 저항
        lx += ux * F; ly += uy * F; lz += uz * F;
      }
      const sm = 0.15; this.lraLoad[0] += (lx - this.lraLoad[0]) * sm; this.lraLoad[1] += (ly - this.lraLoad[1]) * sm; this.lraLoad[2] += (lz - this.lraLoad[2]) * sm;
      // 새우·게가 미끼를 잡고 끌고 감
      if (this.anchor) {
        const A = this.anchor, st = A.k ?? 0.35, k = this.sinkerIdx * 3;
        p[k] += (A.x - p[k]) * st; p[k + 1] += (A.y - p[k + 1]) * st; p[k + 2] += (A.z - p[k + 2]) * st;
        const hk = this.hooks[A.hook || 0] * 3;
        p[hk] += (A.x + 0.03 - p[hk]) * st; p[hk + 1] += (A.y + 0.005 - p[hk + 1]) * st; p[hk + 2] += (A.z - p[hk + 2]) * st;
      }
      if (this.locked) for (const lk of [].concat(this.locked)) {
        const k = lk.idx * 3, L = lk.p;
        p[k] = L[0]; p[k + 1] = L[1]; p[k + 2] = L[2]; q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2];
      }
      // 바닥·벽
      const bt = this.bottomY;
      for (let i = 1; i < n; i++) {
        const k = i * 3, r = this.radius[i];
        if (p[k + 1] < bt + r) { p[k + 1] = bt + r; p[k] = q[k] + (p[k] - q[k]) * 0.4; p[k + 2] = q[k + 2] + (p[k + 2] - q[k + 2]) * 0.4; }
        if (p[k + 2] > SCENE.tank.maxZ - 0.01 && p[k + 1] < 0.02) p[k + 2] = SCENE.tank.maxZ - 0.01;
      }
      // 쌍바늘을 안 쓰면 갈래는 봉돌에 붙여 둠
      if (!this.branchOn) for (let i = this.nMain; i < n; i++) { const k = i * 3, sk = this.sinkerIdx * 3; p[k] = q[k] = p[sk]; p[k + 1] = q[k + 1] = p[sk + 1]; p[k + 2] = q[k + 2] = p[sk + 2]; }
    }
    // 대가 실제로 받는 하중 = 초릿대 스프링 변형 × 강성
    const t0 = this.tipTarget;
    const dd = Math.hypot(p[0] - t0[0], p[1] - t0[1], p[2] - t0[2]);
    this.tension = this.tipK * dd + this.tipK3 * dd * dd * dd;
    // 안전장치: 계산이 깨지면 채비를 다시 놓음
    if (!Number.isFinite(this.tension) || !Number.isFinite(p[0])) { this.lay(t0, t0[0], t0[2] - 0.05); this.tension = 0; this.lraLoad = [0, 0, 0]; }
  }

  sunkBeads() {
    let s = 0;
    for (const i of this.beadIdx) { const r = this.radius[i]; s += Math.min(1, Math.max(0, (this.waterY - this.pos[i * 3 + 1] + r) / (2 * r))); }
    return s;
  }
}
