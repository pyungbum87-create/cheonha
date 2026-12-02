import { SCENE } from '../config/balance.js';

// 수조 물의 움직임(보이지 않는 힘): 찌가 가만히 있지 않게 함.
// 1) 너울: 수조 전체에 느리게 지나가는 3~6mm 물결 몇 개의 합 → 찌가 위아래로 살짝 오르내림
// 2) 흐름: 산소기 기포가 밀어내는 바깥쪽 표층 흐름 + 천천히 바뀌는 순환 → 찌가 옆으로 흘렀다 돌아옴
// 3) 파문: 옆 손님이 던지거나 꺼낼 때 퍼지는 물결 → 찌가 톡 하고 흔들림(입질과 헷갈림)
// 값의 크기는 난이도(drift)로 조절: 초급 0.5 / 중급 1 / 고급 1.5
const SW = [ // [진폭 m, 파장 m, 방향 rad, 속도 m/s]
  [0.0018, 1.9, 0.4, 0.32], [0.0013, 1.1, 2.1, 0.26], [0.0009, 0.63, 4.0, 0.2], [0.0006, 0.37, 5.2, 0.15],
];
export class WaterMotion {
  constructor() { this.k = 1; this.pulses = []; this.nextNoise = 6; this.t = 0; }
  setStrength(k) { this.k = k; }
  // 바깥에서 생긴 물결 (손님 챔질·던지기, 사람이 지나가며 난간을 침 등)
  pulse(x, z, amp = 0.004) { this.pulses.push({ x, z, amp, t0: this.t }); if (this.pulses.length > 8) this.pulses.shift(); }

  update(dt) {
    this.t += dt;
    // 가끔 이유 모를 작은 물결(누가 지나가며 물을 건드림)
    if ((this.nextNoise -= dt) <= 0) {
      this.nextNoise = 8 + Math.random() * 20;
      const T = SCENE.tank; this.pulse(T.minX + Math.random() * (T.maxX - T.minX), T.minZ + Math.random() * (T.maxZ - T.minZ) * 0.8, 0.002 + Math.random() * 0.003);
    }
    this.pulses = this.pulses.filter((p) => this.t - p.t0 < 6);
  }

  // 수면 높이(m)
  height(x, z, t) {
    let h = 0;
    h += 0.0007 * Math.sin(x * 9 + t * 1.7) * Math.cos(z * 7 - t * 1.3); // 잔물결
    for (const [a, L, d, c] of SW) { const kx = Math.cos(d), kz = Math.sin(d); h += a * Math.sin((x * kx + z * kz - c * t) * 6.2832 / L); }
    for (const p of this.pulses) {
      // 0.25m/s로 퍼지는 고리 물결, 거리·시간에 따라 줄어듦
      const r = Math.hypot(x - p.x, z - p.z), age = this.t - p.t0, front = age * 0.25, d = r - front;
      if (Math.abs(d) < 0.12) h += p.amp * Math.cos(d * 52) * Math.exp(-d * d * 300) * Math.exp(-age * 0.7) / (1 + r * 2);
    }
    return h * this.k;
  }

  // 표층 흐름 속도(m/s) [vx, vz] — 깊을수록 약해짐
  current(x, y, z, t) {
    const depthK = Math.exp(Math.min(0, y) * 6); // 수면 1, 30cm 아래 약 0.17
    let vx = 0.0045 * Math.sin(t * 0.07 + z * 0.9) + 0.003 * Math.sin(t * 0.13 + 1.3);
    let vz = 0.0035 * Math.cos(t * 0.05 + x * 0.7) + 0.0025 * Math.sin(t * 0.11);
    for (const a of SCENE.airstones) { // 기포 기둥에서 바깥으로 퍼지는 흐름
      const dx = x - a.x, dz = z - a.z, r = Math.hypot(dx, dz) + 0.15, s = 0.018 * Math.exp(-r * 0.9) * (0.8 + 0.2 * Math.sin(t * 0.9 + a.x));
      vx += (dx / r) * s; vz += (dz / r) * s;
    }
    return [vx * depthK * this.k, vz * depthK * this.k];
  }
}
