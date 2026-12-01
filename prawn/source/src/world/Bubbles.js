import * as THREE from 'three';
import { SCENE } from '../config/balance.js';

// 산소기 기포: 인스턴싱. 크기마다 속도·흔들림이 다르고, 수면에 닿으면 파동을 넣고 터진다.
export class Bubbles {
  constructor(scene, ripple) {
    this.ripple = ripple; this.max = 900;
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.5, metalness: 0, clearcoat: 1, envMapIntensity: 1 });
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mat, this.max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.b = []; this.acc = SCENE.airstones.map(() => 0); this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3();
    this.popCount = 0;
  }
  update(dt, t) {
    SCENE.airstones.forEach((a, i) => {
      this.acc[i] += dt * a.rate * (0.7 + 0.6 * Math.random());
      while (this.acc[i] >= 1 && this.b.length < this.max) {
        this.acc[i] -= 1;
        const r = 0.0012 + Math.pow(Math.random(), 3) * 0.0045;
        this.b.push({ x: a.x + (Math.random() - 0.5) * 0.03, y: -SCENE.tank.depth + 0.05, z: a.z + (Math.random() - 0.5) * 0.03, r,
          v: 0.18 + r * 55, ph: Math.random() * 6.28, f: 6 + Math.random() * 8, drift: (Math.random() - 0.5) * 0.06 });
      }
    });
    let n = 0;
    for (let i = this.b.length - 1; i >= 0; i--) {
      const b = this.b[i];
      b.y += b.v * dt; b.ph += b.f * dt;
      b.x += (Math.sin(b.ph) * 0.05 + b.drift) * dt; b.z += Math.cos(b.ph * 0.8) * 0.04 * dt;
      if (b.y > -b.r) {
        // 수면 도달: 작은 파동 + 소리 카운트
        this.ripple.drop(b.x, b.z, 0.006 + b.r * 2.5, -0.006 - b.r * 1.6);
        this.popCount++;
        this.b.splice(i, 1); continue;
      }
      const sq = 1 + Math.sin(b.ph * 2) * 0.12;
      this.s.set(b.r * sq, b.r / sq, b.r * sq);
      this.m.compose(this.p.set(b.x, b.y, b.z), this.q, this.s);
      this.mesh.setMatrixAt(n++, this.m);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
