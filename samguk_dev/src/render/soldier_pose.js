// [soldier_pose.js] 병사 자세 고르기: 걷나 서 있나, 어느 쪽을 보나, 공격 몇째 칸인가 (2026-12-22, 화면 전용 — 전투 계산은 읽기만)
//  - 밀려서 떨리는 것은 걷기로 치지 않는다: 최근 0.5초 동안 "실제로 옮겨 간 거리"로 판단(시작 36% · 멈춤 20% · 0.15초 유지).
//  - 방향은 0.9초 동안 지키고, 경계에서 15도 넘게 돌아야 바꾼다. 공격을 시작하면 거둘 때까지 그대로.
//  - 위아래로 싸울 때는 앞모습·뒷모습 공격 그림(aS·aN)을 쓴다(예전엔 칠 때만 갑자기 옆으로 돌았다).
class SoldierPose {
  static T = 0.5; static KEEP = 0.9;
  static x = new Float32Array(MAXI); static y = new Float32Array(MAXI); static t = new Float64Array(MAXI); static v = new Float32Array(MAXI); static mv = new Uint8Array(MAXI); static off = new Float64Array(MAXI);
  static dir = new Uint8Array(MAXI); static fl = new Uint8Array(MAXI); static dt = new Float64Array(MAXI); static gen = new Uint16Array(MAXI);
  /** 걷는 중인가 (speed = 병종의 보통 걸음 속도) */
  static moving(W, i, wx, wy, speed, now) {
    const P = SoldierPose, s = now / 1000;
    if (P.gen[i] !== W.gen[i]) { P.gen[i] = W.gen[i]; P.x[i] = wx; P.y[i] = wy; P.t[i] = s; P.v[i] = 0; P.mv[i] = 0; P.dt[i] = 0; P.dir[i] = 0; P.off[i] = 0; }
    const e = s - P.t[i]; if (e >= P.T || e < 0) { P.v[i] = e > 1.5 || e <= 0 ? 0 : Math.hypot(wx - P.x[i], wy - P.y[i]) / e; P.x[i] = wx; P.y[i] = wy; P.t[i] = s; }
    if (P.mv[i]) { if (P.v[i] > speed * 0.2) P.off[i] = s; else if (s - P.off[i] > 0.15) P.mv[i] = 0; } else if (P.v[i] > speed * 0.36) { P.mv[i] = 1; P.off[i] = s; }
    return P.mv[i] === 1;
  }
  /** 보는 쪽: 0 옆 · 1 위(뒷모습) · 2 아래(앞모습). hold = 공격 동작 중(바꾸지 않음) */
  static face(i, fx, fy, now, hold) {
    const P = SoldierPose, s = now / 1000, cur = P.dir[i] - 1, a = Math.atan2(Math.abs(fy), Math.abs(fx)) * 57.3;
    const lim = cur === 0 ? 65 : 35, d = a > lim ? (fy < 0 ? 1 : 2) : 0, f = d ? P.fl[i] : fx < -0.2 ? 1 : fx > 0.2 ? 0 : P.fl[i]; /* 앞·뒷모습일 때는 좌우를 뒤집지 않음 */
    if (cur < 0) { P.dir[i] = d + 1; P.fl[i] = f; P.dt[i] = s; }
    else if (!hold && (d !== cur || f !== P.fl[i]) && s - P.dt[i] > P.KEEP) { P.dir[i] = d + 1; P.fl[i] = f; P.dt[i] = s; }
    return P.dir[i] - 1;
  }
  static NAME = ["E", "N", "S"];
  /** 동작 칸 고르기: c = 이 병종의 동작 표, k = "m_aspear" 같은 이름 → { nm, m, k } */
  static pick(c, k, d, st) {
    const f = (nm, p) => { const m = c[nm]; return m ? { nm, m, k: Math.max(0, Math.min(m.n - 1, Math.floor(p * m.n))) } : null; }, D = SoldierPose.NAME[d], wE = k + "_wE", bow = !!c[k + "_draw>" + k + "_loose"];
    if (st.dead !== undefined) return f(wE + ">" + k + "_down", Math.min(1, st.dead * 2.2));
    if (st.atk) { const h = st.since, pre = st.cd;                              /* h = 친 뒤 지난 시간, pre = 치기까지 남은 시간 */
      const v = d ? c["a" + D] : null; if (v) return { nm: "a" + D, m: v, k: h < 0.12 ? 1 : h < 0.34 ? 2 : 0 };
      if (bow) return h < 0.3 ? f(k + "_draw>" + k + "_loose", h / 0.15) : f(wE + ">" + k + "_draw", (0.2 - pre) / 0.2);
      return h < 0.1 ? f(wE + ">" + k + "_atk", 0.5 + h / 0.2) : h < 0.34 ? f(wE + ">" + k + "_atk", 1 - (h - 0.1) / 0.24) : f(wE + ">" + k + "_atk", (0.2 - pre) / 0.4); }
    if (st.moving) return f("w" + D, st.phase);
    return f("s" + D, 0) || { nm: "w" + D, m: c["w" + D], k: SoldierPose.still(c["w" + D]) };
  }
  /** 서기 그림이 따로 없을 때: 걷기 칸 가운데 두 발이 가장 모인(폭이 좁은) 칸 */
  static still(m) { if (m.st === undefined) { let b = 0; m.f.forEach((r, j) => { if (r[2] < m.f[b][2]) b = j; }); m.st = b; } return m.st; }
}
