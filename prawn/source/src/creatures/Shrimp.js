import * as THREE from 'three';

// 罗氏沼虾(큰징거미새우) 절차적 3D 모델. 머리(+X) → 꼬리(-X), 등 = +Y. 원점 = 입(바늘 걸리는 곳)
// 껍질은 Lathe(회전체) 단면을 납작하게 눌러 만든 겹친 외골격, 텍스처는 캔버스로 직접 그린 반투명 청회색 + 갈색 얼룩.
const TMP = new THREE.Vector3();
let SHELL_TEX = null, CLAW_TEX = null;

function shellTexture() {
  if (SHELL_TEX) return SHELL_TEX;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  // u = 둘레(0=배, 0.5=등), v = 길이
  const grd = g.createLinearGradient(0, 0, 512, 0);
  grd.addColorStop(0, '#b9c6c4'); grd.addColorStop(0.25, '#7d9196'); grd.addColorStop(0.5, '#4f646c'); grd.addColorStop(0.75, '#7d9196'); grd.addColorStop(1, '#b9c6c4');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { // 갈색·올리브 얼룩
    const x = 120 + Math.random() * 272, y = Math.random() * 256, r = 1 + Math.random() * 5;
    g.fillStyle = `rgba(${70 + Math.random() * 40},${60 + Math.random() * 30},${40 + Math.random() * 20},${0.12 + Math.random() * 0.25})`;
    g.beginPath(); g.ellipse(x, y, r * 1.4, r, Math.random() * 3, 0, 6.3); g.fill();
  }
  for (let i = 0; i < 400; i++) { // 미세 점
    g.fillStyle = `rgba(20,30,40,${Math.random() * 0.4})`; g.fillRect(Math.random() * 512, Math.random() * 256, 1.2, 1.2);
  }
  g.fillStyle = 'rgba(40,55,60,0.5)'; g.fillRect(250, 0, 12, 256); // 등줄기
  SHELL_TEX = new THREE.CanvasTexture(c); SHELL_TEX.colorSpace = THREE.SRGBColorSpace; SHELL_TEX.wrapS = THREE.RepeatWrapping;
  return SHELL_TEX;
}
function clawTexture() {
  if (CLAW_TEX) return CLAW_TEX;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#27458f'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < 0.7 ? `rgba(10,20,50,${Math.random() * 0.5})` : `rgba(120,160,220,${Math.random() * 0.35})`; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 128, 0.6 + Math.random() * 1.6, 0, 6.3); g.fill(); }
  CLAW_TEX = new THREE.CanvasTexture(c); CLAW_TEX.colorSpace = THREE.SRGBColorSpace; CLAW_TEX.wrapS = CLAW_TEX.wrapT = THREE.RepeatWrapping;
  return CLAW_TEX;
}

// 단면 반지름 함수 r(t) (t:0~1, 앞→뒤)로 X축 방향 회전체를 만들고 높이/폭 비율로 납작하게
// pleura: 배마디 옆판(아래로 늘어진 둥근 날개) 길이(반지름 비율) — 마디마다 둥근 날개가 되어 아랫선이 물결 모양
// gill: 두흉갑 아래 옆(아가미방)이 불룩한 정도
function lathe(len, rf, { sy = 1, sz = 0.82, belly = 0.7, seg = 22, rad = 20, pleura = 0, gill = 0 } = {}) {
  const pts = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg; pts.push(new THREE.Vector2(Math.max(1e-4, rf(t)), t * len)); }
  const g = new THREE.LatheGeometry(pts, rad);
  // Lathe는 Y축 회전체 → X축으로 눕힘 (앞 = +X)
  g.rotateZ(Math.PI / 2);
  const a = g.attributes.position;
  const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < a.count; i++) {
    let y0 = a.getY(i), z0 = a.getZ(i);
    const r = Math.hypot(y0, z0), phi = Math.abs(Math.atan2(z0, y0)); // 0 = 등, π = 배
    const t = Math.min(1, Math.max(0, -a.getX(i) / len)); // 앞(0) → 뒤(1)
    if (gill) { const k = ss(1.3, 1.9, phi) * (1 - ss(2.5, 3.0, phi)) * Math.sin(Math.PI * Math.min(1, t * 1.15)); y0 -= k * gill * r * 0.6; z0 *= 1 + k * gill; }
    if (pleura) {
      const side = ss(1.15, 1.75, phi) * (1 - ss(2.55, 3.05, phi)), lobe = Math.pow(Math.sin(Math.PI * t), 0.7);
      y0 -= side * lobe * pleura * r; z0 *= 1 - side * lobe * pleura * 0.18;
      y0 += ss(2.6, 3.1, phi) * pleura * r * 0.55; // 배 가운데는 안으로 → 옆판이 더 내려와 보임
    }
    let y = y0 * sy, z = z0 * sz;
    if (y < 0) y *= belly;
    a.setY(i, y); a.setZ(i, z);
  }
  g.computeVertexNormals();
  return g;
}

// 곡선을 따라 끝이 가늘어지는 튜브 (집게 손가락·다리)
export function taperTube(points, r0, r1, seg = 10, rad = 7) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const a = g.attributes.position, fr = curve.computeFrenetFrames(seg, false);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = curve.getPointAt(t), r = r0 + (r1 - r0) * Math.pow(t, 1.3);
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; const v = new THREE.Vector3().fromBufferAttribute(a, k).sub(c); a.setXYZ(k, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); }
  }
  g.computeVertexNormals(); return g;
}

function shellMat(opts = {}) {
  return new THREE.MeshPhysicalMaterial({ map: shellTexture(), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1,
    sheen: 0.5, sheenColor: new THREE.Color(0xa8d0da), sheenRoughness: 0.4, transparent: true, opacity: 0.96, ...opts });
}

class Antenna {
  constructor(scene, count, length, color) {
    this.n = count; this.seg = length / count; this.pts = []; this.prev = [];
    for (let i = 0; i <= count; i++) { this.pts.push(new THREE.Vector3()); this.prev.push(new THREE.Vector3()); }
    const geo = new THREE.BufferGeometry(); this.arr = new Float32Array((count + 1) * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.arr, 3));
    this.line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.8 }));
    this.line.frustumCulled = false; scene.add(this.line); this.init = false;
  }
  // bounds: {x, z, r, y0} 가 있으면(살림망 안) 더듬이 마디가 원통 밖·바닥 아래로 나가지 않게 막음
  update(root, dir, dt, gravity, bounds = null) {
    if (!this.init) { for (let i = 0; i <= this.n; i++) { this.pts[i].copy(root).addScaledVector(dir, i * this.seg); this.prev[i].copy(this.pts[i]); } this.init = true; }
    this.pts[0].copy(root); this.prev[0].copy(root);
    for (let i = 1; i <= this.n; i++) {
      const p = this.pts[i], q = this.prev[i];
      TMP.subVectors(p, q).multiplyScalar(0.88); q.copy(p); p.add(TMP); p.y -= gravity * dt * dt;
      const want = TMP.copy(this.pts[0]).addScaledVector(dir, i * this.seg);
      p.lerp(want, 0.22 * (1 - i / this.n) + 0.03);
    }
    for (let it = 0; it < 3; it++) for (let i = 1; i <= this.n; i++) {
      const a = this.pts[i - 1], b = this.pts[i]; TMP.subVectors(b, a); const l = TMP.length() || 1e-6; b.copy(a).addScaledVector(TMP, this.seg / l);
    }
    if (bounds) for (const p of this.pts) {
      const dx = p.x - bounds.x, dz = p.z - bounds.z, r = Math.hypot(dx, dz);
      if (r > bounds.r) { p.x = bounds.x + (dx * bounds.r) / r; p.z = bounds.z + (dz * bounds.r) / r; }
      if (p.y < bounds.y0) p.y = bounds.y0;
    }
    for (let i = 0; i <= this.n; i++) { this.arr[i * 3] = this.pts[i].x; this.arr[i * 3 + 1] = this.pts[i].y; this.arr[i * 3 + 2] = this.pts[i].z; }
    this.line.geometry.attributes.position.needsUpdate = true;
  }
}

export class Shrimp {
  constructor(scene, { length = 0.15, tag = null, male = true, kind = 'prawn', photo = null, lite = false, clawMap = null } = {}) {
    this.scene = scene; this.length = length; this.tag = tag; this.kind = kind; this.species = kind;
    const L = length;
    // 종류별 생김새 표 (분기 대신 데이터)
    const PROF = { prawn: { cray: false }, crayfish: { cray: true, claw: 0x8c1a12, ant: 0x7a2a20, patch: false }, lobster: { cray: true, claw: 0x2f5a78, ant: 0x3c5566, patch: true } };
    const prof = PROF[kind] || PROF.prawn, cray = prof.cray;
    this.projectable = [];
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); scene.add(this.root);
    const tint = new THREE.Color().setHSL(0.52 + Math.random() * 0.05, 0.2, 0.62 + Math.random() * 0.12);
    const mShell = shellMat({ color: tint });
    const mClaw = new THREE.MeshPhysicalMaterial({ map: clawTexture(), color: male ? 0xffffff : 0x9fb3c8, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.2 });
    const mJoint = new THREE.MeshStandardMaterial({ color: 0xc9773a, roughness: 0.5 });
    const mLeg = new THREE.MeshPhysicalMaterial({ color: 0x86989e, roughness: 0.45, transparent: true, opacity: 0.72, clearcoat: 0.3 });
    const mEye = new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: 0.1, clearcoat: 1 });
    this.mats = [mShell, mClaw, mJoint, mLeg];

    // 1) 두흉갑: 몸길이의 약 42%, 높고 옆이 납작
    const cl = 0.42 * L;
    const carGeo = lathe(cl, (t) => 0.105 * L * Math.pow(Math.sin(Math.PI * (0.12 + t * 0.85)), 0.6) * (0.7 + 0.3 * t), { sy: 1.1, sz: 0.74, belly: 0.66, gill: cray ? 0.1 : 0.22, seg: 26, rad: 28 });
    const car = new THREE.Mesh(carGeo, mShell); car.position.set(0.02 * L, 0.02 * L, 0); this.body.add(car); this.projectable.push(car);
    if (cray) car.scale.set(1, 1.0, 1.25);
    // 2) 이마뿔: 위로 휘고 톱니가 있는 칼날
    const rs = new THREE.Shape(); rs.moveTo(0, 0); rs.quadraticCurveTo(0.12 * L, 0.04 * L, 0.24 * L, 0.075 * L);
    for (let i = 0; i < 9; i++) { const x = 0.22 * L - i * 0.022 * L, y = 0.068 * L - i * 0.0055 * L; rs.lineTo(x, y); rs.lineTo(x - 0.008 * L, y + 0.012 * L); }
    rs.lineTo(0, 0.025 * L); rs.lineTo(0, 0);
    const rGeo = new THREE.ExtrudeGeometry(rs, { depth: 0.006 * L, bevelEnabled: false }); rGeo.isExtrude = true; rGeo.translate(0, 0, -0.003 * L);
    const rost = new THREE.Mesh(rGeo, mShell); rost.position.set(0.0, 0.03 * L, 0); this.body.add(rost); this.projectable.push(rost);
    if (cray) rost.scale.set(0.35, 0.6, 1);
    // 3) 눈자루 + 반짝이는 검은 눈
    for (const s of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.009 * L, 0.012 * L, 0.04 * L, 8), mShell); st.rotation.set(s * 0.7, 0, -Math.PI / 2 + 0.2); st.position.set(0.01 * L, 0.035 * L, s * 0.025 * L); this.body.add(st);
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.02 * L, 14, 10), mEye); e.position.set(0.02 * L, 0.04 * L, s * 0.045 * L); this.body.add(e);
    }
    // 4) 복부 6마디 (뒤 테두리가 다음 마디를 덮는 겹친 껍질) — 관절마다 회전해 꼬리를 접음
    this.joints = [];
    const segL = [0.1, 0.085, 0.082, 0.078, 0.072, 0.09].map((v) => v * L);
    const segR = [0.088, 0.086, 0.08, 0.07, 0.058, 0.045].map((v) => v * L);
    let parent = this.body, x0 = -cl + 0.07 * L;
    for (let i = 0; i < 6; i++) {
      const j = new THREE.Group(); j.position.set(i === 0 ? x0 : -segL[i - 1] * 0.9, i === 0 ? 0.015 * L : 0, 0); parent.add(j);
      const r0 = segR[i], r1 = segR[Math.min(5, i + 1)];
      // 앞쪽은 앞 마디 속으로 들어가고(좁음) 뒤쪽 테두리가 살짝 부풂 → 겹친 외골격
      const g = lathe(segL[i] * 1.12, (t) => { const r = r0 + (r1 - r0) * t; return t < 0.12 ? r * (0.88 + t) : r * (1 + 0.04 * Math.sin(t * Math.PI)); }, { sy: 1.05, sz: 0.84, belly: 0.62, seg: 14, rad: 24, pleura: cray ? 0.25 : (i < 5 ? 0.42 : 0.2) });
      const m = new THREE.Mesh(g, mShell); m.position.x = segL[i] * 0.06; j.add(m); this.projectable.push(m);
      if (cray) m.scale.set(1, 0.9, 1.3);
      if (i < 5 && !lite) { // 헤엄다리
        for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.003 * L, 0.006 * L, 0.06 * L, 5), mLeg); sw.position.set(-segL[i] * 0.5, -r0 * 0.75, s * r0 * 0.3); sw.rotation.z = 0.5; j.add(sw); this.swim = this.swim || []; this.swim.push(sw); }
      }
      this.joints.push(j); parent = j;
    }
    // 5) 꼬리부채
    const fan = new THREE.Group(); fan.position.set(-segL[5] * 0.95, 0, 0); parent.add(fan); this.joints.push(fan);
    const telson = new THREE.Mesh(lathe(0.11 * L, (t) => 0.02 * L * (1 - t * 0.85), { sy: 0.5, sz: 1.3 }), mShell); fan.add(telson); this.projectable.push(telson);
    const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.bezierCurveTo(-0.04 * L, 0.035 * L, -0.11 * L, 0.04 * L, -0.13 * L, 0.0); fs.bezierCurveTo(-0.1 * L, -0.01 * L, -0.05 * L, -0.012 * L, 0, 0);
    const fGeo = new THREE.ShapeGeometry(fs, 10);
    const mFin = new THREE.MeshPhysicalMaterial({ color: 0x6d8794, roughness: 0.35, transparent: true, opacity: 0.85, side: THREE.DoubleSide, clearcoat: 0.8 });
    this.fins = [];
    for (const [s, a] of [[-1, 0.28], [-1, 0.6], [1, 0.28], [1, 0.6]]) { const f = new THREE.Mesh(fGeo.clone(), mFin); f.rotation.set(Math.PI / 2, 0, s * a); if (cray) f.scale.set(1.1, 1.6, 1); fan.add(f); this.fins.push({ f, s, a }); this.projectable.push(f); }
    // 6) 2번 집게다리: 길고 굵은 푸른 집게 (수컷은 몸길이 이상)
    const cL = cray ? 0.62 * L : (male ? 1.15 : 0.7) * L, cr = cray ? 0.022 * L : (male ? 0.016 : 0.011) * L;
    if (cray) mClaw.map = null, mClaw.color.set(prof.claw);
    if (clawMap) { mClaw.map = clawMap; mClaw.color.set(0xffffff); mClaw.roughness = 0.4; mClaw.needsUpdate = true; }
    const tube = (len, r0, r1, mat) => { const g = new THREE.CylinderGeometry(r1, r0, len, 9, 1); g.rotateZ(-Math.PI / 2); g.translate(len / 2, 0, 0); return new THREE.Mesh(g, mat); };
    this.claws = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(-0.05 * L, -0.05 * L, s * 0.03 * L); this.body.add(sh);
      const merus = tube(cL * 0.3, cr * 0.9, cr, mClaw); sh.add(merus);
      const el = new THREE.Group(); el.position.x = cL * 0.3; merus.add(el);
      el.add(new THREE.Mesh(new THREE.SphereGeometry(cr * 1.05, 8, 6), mClaw));
      const carpus = tube(cL * 0.28, cr, cr * 1.05, mClaw); el.add(carpus);
      const wr = new THREE.Group(); wr.position.x = cL * 0.28; carpus.add(wr);
      wr.add(new THREE.Mesh(new THREE.SphereGeometry(cr * 1.05, 8, 6), mClaw));
      // 손바닥: 길쭉한 타원체 (가재류는 크고 납작), 손가락: 끝이 뾰족하게 휜 테이퍼 튜브
      const pl = cL * (cray ? 0.34 : 0.24), pw = cray ? cr * 2.6 : cr * 1.35;
      const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), mClaw); palm.scale.set(pl * 0.5, pw, pw * (cray ? 0.55 : 0.9)); palm.position.x = pl * 0.5; wr.add(palm);
      if (prof.patch) { const patch = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), new THREE.MeshPhysicalMaterial({ color: 0xc4282a, roughness: 0.35, clearcoat: 1 })); patch.scale.set(pl * 0.22, pw * 1.02, pw * 0.57); patch.position.x = pl * 0.82; wr.add(patch); }
      const fx = new THREE.Group(); fx.position.x = pl * 0.92; wr.add(fx);
      const fl = cL * (cray ? 0.26 : 0.17);
      const fixed = new THREE.Mesh(taperTube([new THREE.Vector3(0, -pw * 0.25, 0), new THREE.Vector3(fl * 0.5, -pw * 0.3, 0), new THREE.Vector3(fl, pw * 0.05, 0)], pw * 0.42, pw * 0.05), mClaw); fx.add(fixed);
      const dac = new THREE.Group(); dac.position.set(0, pw * 0.3, 0); fx.add(dac);
      dac.add(new THREE.Mesh(taperTube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(fl * 0.5, pw * 0.1, 0), new THREE.Vector3(fl * 1.02, -pw * 0.2, 0)], pw * 0.4, pw * 0.05), mClaw));
      this.claws.push({ sh, el, wr, dac, s });
    }
    // 7) 보행다리 4쌍 (반투명, 무릎에서 꺾임)
    this.legs = [];
    for (let k = 0; k < (lite ? 0 : 4); k++) for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(-0.12 * L - k * 0.055 * L, -0.06 * L, s * 0.03 * L); this.body.add(hip);
      const a = tube(0.1 * L, 0.0045 * L, 0.004 * L, mLeg); hip.add(a);
      const kn = new THREE.Group(); kn.position.x = 0.1 * L; a.add(kn);
      kn.add(new THREE.Mesh(new THREE.SphereGeometry(0.0042 * L, 6, 4), mLeg)); // 관절 마디
      kn.add(tube(0.075 * L, 0.0036 * L, 0.0026 * L, mLeg));
      // 발끝 마디: 한 번 더 꺾이고 뾰족하게
      const ank = new THREE.Group(); ank.position.x = 0.075 * L; kn.add(ank);
      ank.add(new THREE.Mesh(new THREE.SphereGeometry(0.003 * L, 6, 4), mLeg));
      ank.add(tube(0.05 * L, 0.0026 * L, 0.0006 * L, mLeg));
      this.legs.push({ hip, kn, ank, s, k });
    }
    // 8) 케이블타이 (경품 새우): 2번째 복절에 감긴 띠 + 잠금 머리 + 잘린 꼬리
    if (tag) {
      const tm = new THREE.MeshStandardMaterial({ color: tag.color, roughness: 0.5 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 28), tm); band.scale.set(segR[1] * 1.02, segR[1] * 1.08, segR[1] * 0.9); band.rotation.y = Math.PI / 2; band.position.x = -segL[1] * 0.45;
      this.joints[1].add(band);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.007, 0.008), tm); hd.position.set(-segL[1] * 0.45, segR[1] * 1.12, 0); this.joints[1].add(hd);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.026, 0.0012), tm); tl.position.set(-segL[1] * 0.4, segR[1] * 1.12 + 0.013, 0.003); tl.rotation.z = -0.5; this.joints[1].add(tl);
    }
    // 9) 수염
    this.antennae = [];
    const antCol = new THREE.Color(0x6c7f8c);
    if (cray) antCol.set(prof.ant);
    for (const s of [-1, 1]) {
      this.antennae.push({ a: new Antenna(scene, lite ? 10 : 22, (cray ? 1.0 : 1.7) * L, antCol), off: new THREE.Vector3(0.03 * L, 0.02 * L, s * 0.03 * L), dir: new THREE.Vector3(1, 0.15, s * 0.45) });
      if (lite) continue;
      this.antennae.push({ a: new Antenna(scene, 7, 0.4 * L, antCol), off: new THREE.Vector3(0.05 * L, 0.035 * L, s * 0.012 * L), dir: new THREE.Vector3(1, 0.45, s * 0.2) });
      this.antennae.push({ a: new Antenna(scene, 6, 0.32 * L, antCol), off: new THREE.Vector3(0.05 * L, 0.03 * L, s * 0.016 * L), dir: new THREE.Vector3(1, 0.1, s * 0.35) });
    }
    if (photo) this.#applyPhoto(photo);
    this.t = Math.random() * 10; this.curl = 0; this.kick = 0; this.curlTarget = 0; this.flail = 1;
  }

  // 측면 사진을 몸통(두흉갑·복부·꼬리)에 투영. 등선(윗선)을 사진의 윗선에 맞추고 x는 기준점 사이 선형 보간.
  #applyPhoto(P) {
    const L = this.length;
    this.root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.body.matrixWorld).invert();
    const verts = []; // [mesh, 정점 배열(몸 좌표)]
    let minX = 1e9, maxX = -1e9;
    for (const m of this.projectable) {
      const mat = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
      const a = m.geometry.attributes.position, arr = [];
      for (let i = 0; i < a.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(mat); arr.push(v); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x); }
      verts.push([m, arr]);
    }
    const NB = 48, top = new Array(NB).fill(-1e9);
    const bin = (x) => Math.max(0, Math.min(NB - 1, Math.floor((x - minX) / (maxX - minX) * NB)));
    for (const [m, arr] of verts) { if (m.geometry.isExtrude) continue; for (const v of arr) top[bin(v.x)] = Math.max(top[bin(v.x)], v.y); }
    for (let i = 1; i < NB; i++) if (top[i] < -1e8) top[i] = top[i - 1];
    for (let i = NB - 2; i >= 0; i--) if (top[i] < -1e8) top[i] = top[i + 1];
    const A = P.anchors; // [[모델 x(÷L), 사진 x], ...] 오름차순
    const px = (x) => { const u = x / L; if (u <= A[0][0]) return A[0][1] + (u - A[0][0]) * (A[1][1] - A[0][1]) / (A[1][0] - A[0][0]);
      for (let i = 1; i < A.length; i++) if (u <= A[i][0]) { const t = (u - A[i - 1][0]) / (A[i][0] - A[i - 1][0]); return A[i - 1][1] + t * (A[i][1] - A[i - 1][1]); }
      const n = A.length - 1; return A[n][1] + (u - A[n][0]) * (A[n][1] - A[n - 1][1]) / (A[n][0] - A[n - 1][0]); };
    const D = P.data, kY = P.kY / L;
    const topAt = (X) => { const i = Math.max(0, Math.min(D.top.length - 1, X / D.step)); const i0 = Math.floor(i), i1 = Math.min(D.top.length - 1, i0 + 1); return D.top[i0] + (D.top[i1] - D.top[i0]) * (i - i0); };
    for (const [m, arr] of verts) {
      const uv = new Float32Array(arr.length * 2);
      arr.forEach((v, i) => {
        const X = px(v.x); const Y = topAt(X) + (top[bin(v.x)] - v.y) * kY;
        uv[i * 2] = X / D.w; uv[i * 2 + 1] = 1 - Y / D.h;
      });
      m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      m.material = P.material;
    }
  }

  set visible(v) { this.root.visible = v; this.antennae.forEach((x) => (x.a.line.visible = v)); }

  // mode: 'hang' 물 밖 매달림 / 'water' 물속 / 'rest' 살림망 속
  update(dt, mode = 'hang', intensity = 1) {
    this.t += dt; const t = this.t;
    this.kick -= dt;
    if (this.kick <= 0) {
      this.kick = (mode === 'hang' || mode === 'flop' ? 0.35 + Math.random() * 1.1 : 0.3 + Math.random() * 0.6) / Math.max(0.3, intensity);
      this.curlTarget = Math.random() < 0.65 ? 0.9 + Math.random() * 0.35 : 0.15;
      this.onKick?.(this.curlTarget);
    }
    const ct = this.curlTarget * intensity * this.flail;
    this.curl += (ct - this.curl) * Math.min(1, dt * (ct > this.curl ? 30 : 6));
    if (this.curl > 0.75 && this.curlTarget > 0.7) this.curlTarget = 0.08;
    const base = mode === 'rest' ? 0.25 : 0.06;
    for (let i = 0; i < this.joints.length; i++) this.joints[i].rotation.z = base + this.curl * (0.28 + i * 0.06) + Math.sin(t * 8 + i * 0.7) * 0.025 * intensity;
    this.fins.forEach(({ f, s, a }) => (f.rotation.z = s * (a + this.curl * 0.3)));
    (this.swim || []).forEach((sw, i) => (sw.rotation.z = 0.5 + Math.sin(t * 18 + i * 0.6) * 0.5 * intensity));
    for (const L of this.legs) {
      L.hip.rotation.set(L.s * (0.9 + Math.sin(t * 11 + L.k) * 0.25 * intensity), L.s * 0.25, -1.25 + Math.sin(t * 13 + L.k * 1.4 + L.s) * 0.35 * intensity);
      L.kn.rotation.z = -1.1 + Math.sin(t * 13 + L.k) * 0.3 * intensity;
      L.ank.rotation.z = -0.45 + Math.sin(t * 15 + L.k * 0.8) * 0.2 * intensity;
    }
    const hang = mode === 'hang';
    for (const C of this.claws) {
      // 집게: 물속에서는 앞으로, 매달리면 무게로 늘어져 아래·옆으로 벌어지며 휘저음
      const sw = Math.sin(t * 2.2 + C.s) * 0.25 * intensity;
      if (hang) C.sh.rotation.set(C.s * 0.2, C.s * -(0.9 + sw), -2.3 + Math.sin(t * 1.7 + C.s * 2) * 0.4 * intensity + this.curl * 0.5);
      else C.sh.rotation.set(C.s * 0.25, C.s * -(0.35 + sw), 0.15 + Math.sin(t * 1.7 + C.s * 2) * 0.35 * intensity - this.curl * 0.25);
      C.el.rotation.set(0, C.s * (0.35 + Math.sin(t * 2.9) * 0.2 * intensity), -0.25);
      C.wr.rotation.set(0, C.s * -0.15, 0.1 + Math.sin(t * 3.3 + C.s) * 0.15 * intensity);
      C.dac.rotation.z = 0.05 + Math.max(0, Math.sin(t * 4.6 + C.s * 1.3)) * 0.4 * intensity;
    }
    this.root.updateMatrixWorld(true);
    const m = this.body.matrixWorld; const q = new THREE.Quaternion().setFromRotationMatrix(m);
    for (const A of this.antennae) A.a.update(A.off.clone().applyMatrix4(m), A.dir.clone().normalize().applyQuaternion(q), dt, mode === 'hang' ? 3 : mode === 'flop' ? 1 : 0.2, this.bounds);
  }

  dispose() { this.scene.remove(this.root); this.antennae.forEach((A) => this.scene.remove(A.a.line)); }
}
