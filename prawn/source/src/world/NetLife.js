import * as THREE from 'three';
import { SCENE, NET_LIFE } from '../config/balance.js';

const rand = (a, b) => a + Math.random() * (b - a);
const ease = (u) => u * u * (3 - 2 * u);

// 살림망 속 생물들의 생활: 생물마다 작은 상태 기계(행동 표 NET_LIFE)를 돌림.
// 물속: 바닥 걷기 / 쉬기 / 철망 타고 오르기 / 꼬리 튀겨 망에 부딪힘 / (게) 옆걸음 / (장어) 망 둘레 돌기
// 물 밖(망을 들었을 때): 튀어 오르기 / 다리·더듬이 버둥 / (게) 집게 들기 / (장어) 꿈틀
// 좌표는 망 중심 기준 원통 좌표 → 망을 들거나 자리를 옮겨도 같이 따라감
export class NetLife {
  constructor({ net, ripple, audio }) {
    this.net = net; this.ripple = ripple; this.audio = audio; this.list = []; this.lift = 0; this.t = 0; this.frame = 0;
    this.excite = 1; this.highAt = rand(...NET_LIFE.highClimbEvery); this.shake = 0; this.lastOut = false;
  }
  get R() { return SCENE.keepnet.r * 0.86; }
  get bottomY() { return SCENE.waterY + SCENE.keepnet.above - SCENE.keepnet.height + 0.012 + this.lift; }
  get out() { return this.bottomY > SCENE.waterY + 0.01; }
  get size() { return this.list.length; }

  add(c, info) {
    if (this.list.length >= NET_LIFE.max) this.list.shift().c.dispose();
    const kind = NET_LIFE.kind[info.species] || 'prawn';
    const a = { c, kind, info, ang: rand(0, 6.28), rad: kind === 'eel' ? 0 : rand(0, this.R * 0.6), h: 0, heading: rand(0, 6.28), act: 'rest', t: rand(0.5, 2), tilt: 0, jump: null };
    // 망 지름보다 긴 큰 새우는 수평으로 못 누우므로 망 벽에 머리를 기대 비스듬히 세움(최소 기울기)
    const re = NET_LIFE.reach[kind]; if (re && kind !== 'crab') {
      const need = (c.length || 0.12) * (re[0] + re[1]), fit = 2 * this.R * 0.92;
      a.minTilt = need > fit ? Math.acos(fit / need) / 1.25 : 0; a.tilt = a.minTilt;
    }
    this.list.push(a); this.#place(a, 0.016);
  }
  dispose() { for (const a of this.list) a.c.dispose(); this.list = []; }

  // 망 높이 변화(들어 올린 정도). lift: 0 = 물속 제자리
  setLift(h) { this.lift = h; }

  update(dt, visible = true) {
    this.t += dt; this.frame++;
    // 안 보일 때(탁한 물속, 화면 밖)는 3프레임에 한 번만 갱신
    const step = visible ? 1 : 3; if (this.frame % step) return; dt *= step;
    // 물 밖으로 나오거나 다시 들어갈 때 잠깐 활동 3배 → 6초에 걸쳐 평소로
    if (this.out !== this.lastOut) { this.lastOut = this.out; this.excite = 3; for (const a of this.list) a.t = Math.min(a.t, rand(0, 0.6)); }
    this.excite = Math.max(1, this.excite - dt / 3);
    this.highAt -= dt;
    for (const a of this.list) { this.#think(a, dt); this.#place(a, dt); }
    // 안에서 부딪히면 망이 살짝 흔들림(1~3mm, 0.3~1°)
    this.shake *= Math.exp(-dt * 6);
    this.net.rotation.z = Math.sin(this.t * 23) * this.shake * 0.015; this.net.rotation.x = Math.cos(this.t * 19) * this.shake * 0.01;
  }

  // 행동 고르기
  #think(a, dt) {
    a.t -= dt;
    const out = this.out, B = (out ? NET_LIFE.out : NET_LIFE.water)[a.kind];
    if (a.t <= 0 || (out !== a.wasOut)) {
      a.wasOut = out;
      const pick = pickWeighted(B);
      a.act = pick.id; a.t = rand(...pick.dur) / (pick.id === 'rest' ? this.excite : 1); a.t0 = a.t;
      a.speed = rand(...(pick.speed || [0, 0]));
      if (pick.id === 'turn') a.turnTo = a.heading + rand(-2, 2);
      if (pick.id === 'jump' || pick.id === 'flip') { a.jump = { v: rand(...pick.speed), dir: a.heading + Math.PI + rand(-0.6, 0.6) }; if (out) this.audio?.flap(); }
      if (pick.id === 'climb') {
        // 수면 가까이(물 밖에서 보이는 높이)까지는 망 전체에서 30~60초에 한 마리만
        const top = SCENE.keepnet.height - SCENE.keepnet.above - 0.05;
        if (!out && this.highAt <= 0) { a.climbTo = top; a.t = rand(3, 8) + top / Math.max(0.01, a.speed); this.highAt = rand(...NET_LIFE.highClimbEvery); }
        else a.climbTo = rand(0.08, 0.25);
      }
    }
    const R = this.R;
    switch (a.act) {
      case 'walk': case 'side': {
        const dir = a.act === 'side' ? a.heading + Math.PI / 2 : a.heading;
        let x = Math.cos(a.ang) * a.rad + Math.cos(dir) * a.speed * dt, z = Math.sin(a.ang) * a.rad - Math.sin(dir) * a.speed * dt;
        const lim = a.kind === 'eel' ? R * 0.15 : R; // 장어는 가운데 근처만
        const r = Math.hypot(x, z); if (r > lim) { x *= lim / r; z *= lim / r; a.heading += Math.PI * 0.6; }
        a.ang = Math.atan2(z, x); a.rad = Math.hypot(x, z); a.heading += Math.sin(this.t * 0.7 + a.ang) * dt * 0.6; a.h = Math.max(0, a.h - dt * 0.2);
        break;
      }
      // 장어는 망 지름보다 길어서 가운데에서 몸을 돌리며 맴돎(몸이 철망을 따라 휘어 도는 느낌)
      // 망 지름(약 30cm)보다 긴 장어는 머리를 위로 비스듬히 세워 철망에 기대고, 몸을 돌리며 맴돎
      case 'circle': { a.rad += (0.03 - a.rad) * Math.min(1, dt * 2); a.heading += (a.speed / 0.12) * dt; break; }
      case 'turn': a.heading += (a.turnTo - a.heading) * Math.min(1, dt * 3); break;
      case 'climb': {
        // 철망 벽까지 가서 위로 기어오름(몸을 세움) → 시간이 끝나면 떨어짐
        a.rad += (R - a.rad) * Math.min(1, dt * 2);
        if (a.rad > R * 0.95) { a.h = Math.min(a.climbTo, a.h + a.speed * dt); a.tilt = Math.min(1, a.tilt + dt * 3); }
        a.heading = -a.ang; // 벽을 바라봄
        if (a.h > SCENE.keepnet.height - SCENE.keepnet.above - 0.1 && !out && Math.random() < dt * 0.6) this.#surfaceRipple(a, 0.006);
        break;
      }
      case 'jump': case 'flip': {
        // 꼬리를 튀겨 뒤로 휙 → 벽에 부딪히면 튕기고 망이 흔들림
        const J = a.jump; if (!J) break;
        const k = Math.max(0, a.t / a.t0);
        let x = Math.cos(a.ang) * a.rad + Math.cos(J.dir) * J.v * k * dt, z = Math.sin(a.ang) * a.rad - Math.sin(J.dir) * J.v * k * dt;
        const r = Math.hypot(x, z);
        if (r > R) { x *= R / r; z *= R / r; J.dir += Math.PI; this.#hitWall(a); }
        a.ang = Math.atan2(z, x); a.rad = Math.hypot(x, z);
        a.h = (out ? 0.09 : 0.12) * Math.sin(Math.PI * (1 - k)) * (a.act === 'flip' ? 1 : 0.6);
        break;
      }
      default: a.h = Math.max(0, a.h - dt * 0.25);
    }
    if (a.kind === 'eel') { a.tilt = 1.0; a.h = 0.3 + Math.sin(this.t * 0.6 + a.ang) * 0.03; }
    else if (a.act !== 'climb') a.tilt = Math.max(a.minTilt || 0, a.tilt - dt * 2);
  }

  #hitWall(a) {
    this.shake = Math.min(1, this.shake + 0.6);
    if (this.out) { this.audio?.clink(); return; }
    if (a.h > 0.25) this.#surfaceRipple(a, 0.008);
  }
  #surfaceRipple(a, s) {
    const K = this.net.position, x = K.x + Math.cos(a.ang) * this.R, z = K.z + Math.sin(a.ang) * this.R;
    this.ripple?.drop(x, z, 0.03, (Math.random() < 0.5 ? -1 : 1) * s);
  }

  // 화면에 놓기 + 몸 동작
  #place(a, dt) {
    const K = this.net.position, c = a.c, out = this.out;
    if (a.kind === 'eel' && c.coil) { this.#placeEel(a, dt); return; }
    this.#keepInside(a);
    c.bounds = { x: K.x, z: K.z, r: this.R + 0.008, y0: this.bottomY - 0.004 };
    // 머리가 들리면 꼬리가 바닥 아래로 내려가지 않게 머리 높이를 그만큼 올림
    const pitch = Math.min(1.45, a.tilt * 1.25), tailDrop = a.kind === 'crab' ? 0 : (c.length || 0.1) * (NET_LIFE.reach[a.kind]?.[0] || 1) * Math.sin(pitch) * 0.9;
    c.root.position.set(K.x + Math.cos(a.ang) * a.rad, this.bottomY + Math.max(a.h, tailDrop) + (a.kind === 'crab' ? 0.028 : 0.01), K.z + Math.sin(a.ang) * a.rad);
    // 오를 때는 몸을 세움(머리가 위), 뛸 때는 앞뒤로 휘청
    const roll = a.act === 'jump' || a.act === 'flip' ? Math.sin(this.t * 25) * 0.25 : 0;
    c.root.rotation.set(roll, a.heading, a.tilt * 1.25 + (a.act === 'flip' ? 0.5 : 0), 'YXZ');
    const B = NET_LIFE.pose[out ? 'out' : 'water'][a.kind], act = B[a.act] || B.rest;
    c.update(dt, act[0], act[1]);
  }

  // 원점이 입(머리 끝)이라 몸이 머리 뒤로 몸길이만큼, 집게는 앞으로 뻗음 → 머리·꼬리·집게 끝이 모두 망 안에 들도록 안쪽으로 밀어 넣음
  #keepInside(a) {
    const c = a.c, L = c.length || 0.12, pitch = Math.min(1.45, a.tilt * 1.25), hor = Math.cos(pitch);
    const reach = NET_LIFE.reach[a.kind] || [1, 0.2], back = L * reach[0] * hor, front = L * reach[1] * hor;
    const fx = Math.cos(a.heading), fz = -Math.sin(a.heading), R = this.R - 0.012;
    for (let k = 0; k < 3; k++) {
      const hx = Math.cos(a.ang) * a.rad, hz = Math.sin(a.ang) * a.rad;
      let worst = 0, px = 0, pz = 0;
      // 확인할 점: [x, z, 그 점 둘레 반지름]. 게는 카드 몸통 중심(입 뒤 0.93L) 둘레로 다리가 1.4L 퍼짐
      const pts = a.kind === 'crab' ? [[hx - fx * L * 0.93, hz - fz * L * 0.93, L * 1.4]]
        : [[hx - fx * back, hz - fz * back, 0], [hx + fx * front, hz + fz * front, 0], [hx, hz, 0]];
      for (const [x, z, pad] of pts) {
        const r = Math.hypot(x, z) || 1e-6; if (r + pad - R > worst) { worst = r + pad - R; px = x / r; pz = z / r; }
      }
      if (worst <= 0) break;
      const nx = hx - px * (worst + 0.002), nz = hz - pz * (worst + 0.002);
      a.ang = Math.atan2(nz, nx); a.rad = Math.hypot(nx, nz);
    }
  }

  // 장어: 망 바닥에 똬리 → 천천히 돌며 미끄러짐, 물 밖에서는 더 빨리 꿈틀
  #placeEel(a, dt) {
    const K = this.net.position, c = a.c, out = this.out;
    const rc = Math.min(this.R * 0.72, c.length / (2 * Math.PI) * 1.05 + 0.03);
    a.phase = (a.phase ?? a.ang) + dt * (out ? 0.9 : a.act === 'circle' ? 0.35 : 0.08) * this.excite;
    const h = c.coil(dt, rc, a.phase, out ? 3 : 1);
    c.root.rotation.set(0, 0, 0);
    c.root.position.set(K.x + h.x, this.bottomY + 0.012 + (out ? Math.abs(Math.sin(this.t * 4)) * 0.01 : 0), K.z + h.z);
  }
}

function pickWeighted(list) {
  let s = 0; for (const x of list) s += x.w;
  let r = Math.random() * s; for (const x of list) { if ((r -= x.w) <= 0) return x; } return list[0];
}
