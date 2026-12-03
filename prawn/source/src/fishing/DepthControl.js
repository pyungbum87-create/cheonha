import { DEPTH, SCENE } from '../config/balance.js';

const lerpCurve = (c, x) => {
  if (x <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const [x0, y0] = c[i - 1], [x1, y1] = c[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  return c[c.length - 1][1];
};
// 자리별 바닥 높이 차(배관·경사) — 자리 id로 고정된 값(같은 자리는 늘 같음)
const seatOffset = (id) => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 997; return ((h / 997) * 2 - 1) * DEPTH.seatVar; };

// 수심 재기·찌맞춤(调漂). 찌~봉돌 줄 길이(adj)를 조절해 바늘~바닥 간격을 맞춤.
// 자동(초보): 기다리는 동안 바늘을 바닥 위 1.5cm로 천천히 맞춤. 수동: 1cm씩 +/−
// 입질 배율은 '실제 줄 물리로 나온' 바늘 높이로 계산 → 화면의 찌 노출과 늘 일치
export class DepthControl {
  constructor(line, store) {
    this.line = line; this.store = store; this.baseBottom = line.bottomY;
    this.auto = store.data.autoDepth ?? true; this.info = line.depthInfo();
    line.setDepthAdjust(store.data.depthAdj ?? -0.19);
  }
  onSpot(id) { this.line.bottomY = this.baseBottom + seatOffset(id); }
  step(dir) { this.auto = false; this.#save(this.line.depthAdj + dir * DEPTH.step); }
  setAuto(on) { this.auto = on; this.store.data.autoDepth = on; this.store.save(); }
  #save(adj) { this.line.setDepthAdjust(adj); this.store.data.depthAdj = this.line.depthAdj; this.store.data.autoDepth = this.auto; this.store.save(); }
  // settled: 채비가 물에 있고 입질·조작이 없을 때(자동 맞춤은 이때만 움직임)
  update(dt, settled) {
    this.info = this.line.depthInfo();
    if (this.auto && settled && this.info.gap < 0.25) {
      // 바늘이 바닥에 닿아 있으면 바늘 높이로는 얼마나 줄여야 할지 모름 → 봉돌 높이에서 목줄 길이를 빼서 추정
      const lead = this.line.leaderLen, est = this.info.sinkerGap < 0.006 ? -0.06 : this.info.sinkerGap - lead;
      const err = Math.max(est, this.info.gap) - DEPTH.target;
      if (Math.abs(err) > 0.003) { this.line.setDepthAdjust(this.line.depthAdj + err * DEPTH.autoGain * dt); this.store.data.depthAdj = this.line.depthAdj; }
    }
  }
  get rate() {
    const r = lerpCurve(DEPTH.curve, Math.max(0, this.info.gap));
    return this.info.gap < 0.006 && this.line.depthAdj > DEPTH.slackAdj ? r * DEPTH.slackRate : r;
  }
  get waterDepth() { return SCENE.waterY - this.line.bottomY; }
}
