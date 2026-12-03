import * as THREE from 'three';

// 장어: 등뼈 마디(N개)를 따라 매 프레임 튜브 정점을 다시 만든다. 측면 사진을 길이 방향으로 투영.
// 원점 = 입(머리 끝). 몸은 -X 방향으로 뻗음. 물속: 옆으로 S자 파동, 매달림: 아래로 늘어져 비틀며 몸부림.
const N = 34, R = 12;

export class Eel {
  constructor(scene, { length = 0.55, tag = null, photo = null } = {}) {
    this.scene = scene; this.length = length; this.species = 'eel'; this.tag = tag;
    this.root = new THREE.Group(); scene.add(this.root);
    this.spine = []; this.prev = [];
    for (let i = 0; i < N; i++) { this.spine.push(new THREE.Vector3(-i * length / (N - 1), 0, 0)); this.prev.push(this.spine[i].clone()); }
    const L = length;
    this.radius = (u) => { // u: 0 머리 → 1 꼬리
      const head = Math.min(1, u / 0.06); return L * 0.032 * Math.sqrt(head) * (1 - Math.pow(u, 2.2) * 0.85);
    };
    const count = N * R;
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(count * 3); this.nor = new Float32Array(count * 3);
    const uv = new Float32Array(count * 2), idx = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) {
      const k = i * R + j, ang = (j / (R - 1)) * Math.PI * 2;
      // 사진 투영: u = 길이, v = 높이(위쪽 = 사진 위). 측면 사진에서 몸 높이를 그대로 감음
      uv[k * 2] = photo ? photo.u0 + (photo.u1 - photo.u0) * (i / (N - 1)) : i / (N - 1);
      const vy = Math.cos(ang); // +1 등, -1 배
      uv[k * 2 + 1] = photo ? photo.vMid + vy * photo.vHalf * (this.radius(i / (N - 1)) / (L * 0.032)) : 0.5 + vy * 0.5;
    }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = a + 1, c = a + R, d = c + 1; idx.push(a, c, b, b, c, d); }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.geo.setIndex(idx);
    const mat = photo ? new THREE.MeshPhysicalMaterial({ map: photo.tex, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 })
      : new THREE.MeshPhysicalMaterial({ color: 0x2b2a22, roughness: 0.25, clearcoat: 1 });
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.root.add(this.mesh);
    // 등·배 지느러미 (반투명 띠)
    this.finGeo = new THREE.BufferGeometry(); this.finPos = new Float32Array(N * 4 * 3);
    const fidx = []; for (let i = 0; i < N - 1; i++) for (const o of [0, 2]) { const a = i * 4 + o, b = a + 1, c = a + 4, d = c + 1; fidx.push(a, c, b, b, c, d); }
    this.finGeo.setAttribute('position', new THREE.BufferAttribute(this.finPos, 3)); this.finGeo.setIndex(fidx);
    this.fin = new THREE.Mesh(this.finGeo, new THREE.MeshStandardMaterial({ color: 0x3a3a2a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.4 }));
    this.fin.frustumCulled = false; this.root.add(this.fin);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(L * 0.006, 8, 6), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.1 })); this.root.add(e); (this.eyes = this.eyes || []).push({ e, s }); }
    if (tag) { this.tagMesh = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 20), new THREE.MeshStandardMaterial({ color: tag.color })); this.root.add(this.tagMesh); }
    this.t = Math.random() * 10; this.curl = 0; this.antennae = [];
    this.#rebuild();
  }

  // 등뼈 갱신. 로컬 좌표(원점=입). 'hang': 아래로 늘어짐 + 비틀림, 'water'/'walk': 수평 S자 헤엄
  update(dt, mode = 'hang', intensity = 1) {
    this.t += dt; const t = this.t, L = this.length, seg = L / (N - 1);
    const sp = this.spine;
    if (mode === 'hang') {
      // 로컬 -X가 아래쪽(부모가 회전). Verlet + 몸 비틀기 힘
      sp[0].set(0, 0, 0);
      for (let i = 1; i < N; i++) {
        const p = sp[i], q = this.prev[i]; const v = p.clone().sub(q).multiplyScalar(0.94);
        q.copy(p); p.add(v); p.x -= 9.8 * dt * dt * 0.6;
        const u = i / (N - 1);
        p.y += Math.sin(t * 7 - u * 9) * 0.0016 * intensity * (0.4 + u);
        p.z += Math.cos(t * 5.3 - u * 7) * 0.0016 * intensity * (0.4 + u);
      }
      for (let it = 0; it < 4; it++) for (let i = 1; i < N; i++) { const a = sp[i - 1], b = sp[i]; const d = b.clone().sub(a); const l = d.length() || 1e-6; b.copy(a).addScaledVector(d, seg / l); }
    } else {
      const amp = (mode === 'walk' ? 0.06 : 0.09) * L * intensity;
      for (let i = 0; i < N; i++) { const u = i / (N - 1); sp[i].set(-u * L, 0, Math.sin(t * 6 - u * 10) * amp * (0.2 + u)); this.prev[i].copy(sp[i]); }
    }
    this.#rebuild();
    this.curl = Math.abs(Math.sin(t * 3));
  }

  // 살림망 안: 바닥에 둥글게 똬리를 틀고 천천히 미끄러져 돎(몸이 망 지름보다 길어서 원을 따라 감김)
  // rc: 감는 반지름, phase: 머리 각도, rise: 한 바퀴 넘으면 위로 겹쳐 올라가는 높이. 반환: 머리 위치(로컬 원 중심 기준)
  coil(dt, rc, phase, intensity = 1, rise = 0.035) {
    this.t += dt; const t = this.t, L = this.length, seg = L / (N - 1), sp = this.spine;
    const hx = rc * Math.cos(phase), hz = rc * Math.sin(phase);
    for (let i = 0; i < N; i++) {
      const s = i * seg, th = phase - s / rc, u = i / (N - 1);
      const r = rc * (1 - 0.18 * u) + Math.sin(t * 2.2 - u * 8) * 0.006 * intensity;
      sp[i].set(r * Math.cos(th) - hx, (s / (2 * Math.PI * rc)) * rise + Math.sin(t * 3 - u * 6) * 0.003 * intensity, r * Math.sin(th) - hz);
      this.prev[i].copy(sp[i]);
    }
    this.#rebuild(); this.curl = 0.3;
    return { x: hx, z: hz };
  }

  #rebuild() {
    const sp = this.spine, P = this.pos, Nn = this.nor, F = this.finPos;
    const tng = new THREE.Vector3(), nrm = new THREE.Vector3(), bin = new THREE.Vector3(), v = new THREE.Vector3();
    let up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++) {
      tng.subVectors(sp[Math.max(0, i - 1)], sp[Math.min(N - 1, i + 1)]).normalize();
      bin.crossVectors(tng, up); if (bin.lengthSq() < 1e-6) bin.set(0, 0, 1); bin.normalize();
      nrm.crossVectors(bin, tng).normalize(); up = nrm.clone();
      const r = this.radius(i / (N - 1));
      for (let j = 0; j < R; j++) {
        const ang = (j / (R - 1)) * Math.PI * 2;
        v.copy(nrm).multiplyScalar(Math.cos(ang)).addScaledVector(bin, Math.sin(ang) * 0.82);
        const k = (i * R + j) * 3;
        P[k] = sp[i].x + v.x * r; P[k + 1] = sp[i].y + v.y * r; P[k + 2] = sp[i].z + v.z * r;
        Nn[k] = v.x; Nn[k + 1] = v.y; Nn[k + 2] = v.z;
      }
      const u = i / (N - 1), fh = u > 0.35 ? this.length * 0.018 * Math.min(1, (u - 0.35) * 5) : 0;
      const o = i * 12;
      F[o] = sp[i].x + nrm.x * r; F[o + 1] = sp[i].y + nrm.y * r; F[o + 2] = sp[i].z + nrm.z * r;
      F[o + 3] = sp[i].x + nrm.x * (r + fh); F[o + 4] = sp[i].y + nrm.y * (r + fh); F[o + 5] = sp[i].z + nrm.z * (r + fh);
      const fb = u > 0.5 ? fh : 0;
      F[o + 6] = sp[i].x - nrm.x * r; F[o + 7] = sp[i].y - nrm.y * r; F[o + 8] = sp[i].z - nrm.z * r;
      F[o + 9] = sp[i].x - nrm.x * (r + fb); F[o + 10] = sp[i].y - nrm.y * (r + fb); F[o + 11] = sp[i].z - nrm.z * (r + fb);
      if (i === 2 && this.eyes) for (const E of this.eyes) E.e.position.set(sp[i].x, sp[i].y + r * 0.45, sp[i].z + E.s * r * 0.7);
      if (i === 6 && this.tagMesh) { this.tagMesh.position.copy(sp[i]); this.tagMesh.scale.setScalar(r * 1.15); this.tagMesh.lookAt(sp[i].clone().add(tng)); }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
    this.finGeo.attributes.position.needsUpdate = true; this.finGeo.computeVertexNormals();
    this.geo.computeBoundingSphere();
  }
  dispose() { this.scene.remove(this.root); }
}
