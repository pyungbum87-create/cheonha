import * as THREE from 'three';
import { taperTube } from './Shrimp.js';

// 중국 참게(大闸蟹) 절차적 3D 모델. 등딱지 윗면에 사진 투영(위에서 본 사진), 다리 4쌍 + 털 달린 집게.
// 원점 = 집게 끝(미끼를 문 곳). 몸은 -X 쪽, 등 = +Y.
export class Crab {
  constructor(scene, { length = 0.07, tag = null, photo = null } = {}) {
    this.scene = scene; this.length = length; this.species = 'crab'; this.tag = tag;
    const W = length; // 등딱지 폭
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); scene.add(this.root);
    const shellCol = new THREE.Color(0x4d4a2e);
    const mShell = photo ? new THREE.MeshPhysicalMaterial({ map: photo.tex, roughness: 0.4, clearcoat: 0.7 })
      : new THREE.MeshPhysicalMaterial({ color: shellCol, roughness: 0.45, clearcoat: 0.6 });
    const mLeg = new THREE.MeshPhysicalMaterial({ color: 0x5b4f30, roughness: 0.55, clearcoat: 0.35 });
    const mFur = new THREE.MeshStandardMaterial({ color: 0x3b2c1a, roughness: 1 });
    const mBelly = new THREE.MeshStandardMaterial({ color: 0xd9d2b8, roughness: 0.6 });

    // 등딱지: 납작한 돔, 앞쪽이 약간 넓은 둥근 사각
    const g = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    const a = g.attributes.position; const uv = new Float32Array(a.count * 2);
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      const sq = 1 + 0.12 * Math.cos(Math.atan2(z, x) * 4);       // 둥근 사각
      x *= 0.46 * W * sq; z *= 0.5 * W * sq * (1 + 0.08 * x / W); y *= 0.22 * W;
      a.setXYZ(i, x, y, z);
      uv[i * 2] = 0.5 + z / (1.15 * W); uv[i * 2 + 1] = 0.5 + x / (1.15 * W); // 윗면 사진: 머리(+X)가 위쪽
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals();
    const shell = new THREE.Mesh(g, mShell); shell.position.set(-0.55 * W, 0, 0); this.body.add(shell);
    const belly = new THREE.Mesh(new THREE.CircleGeometry(0.46 * W, 28), mBelly); belly.rotation.x = Math.PI / 2; belly.scale.set(1, 1.05, 1); belly.position.set(-0.55 * W, -0.002, 0); this.body.add(belly);
    // 눈
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03 * W, 8, 6), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 })); e.position.set(-0.12 * W, 0.06 * W, s * 0.09 * W); this.body.add(e); }

    const tube = (len, r0, r1, mat) => { const t = new THREE.CylinderGeometry(r1, r0, len, 7); t.rotateZ(-Math.PI / 2); t.translate(len / 2, 0, 0); return new THREE.Mesh(t, mat); };
    // 다리 4쌍: 넓적한 마디 3개 (끝마디는 털 있는 뾰족한 발끝)
    this.legs = [];
    const V = (x, y) => new THREE.Vector3(x, y, 0);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(-0.4 * W - k * 0.14 * W, 0.0, s * 0.42 * W); this.body.add(hip);
      const l1 = new THREE.Mesh(taperTube([V(0, 0), V(0.2 * W, 0.03 * W), V(0.4 * W, 0.02 * W)], 0.055 * W, 0.045 * W, 6, 8), mLeg); l1.scale.set(1, 1, 0.55); hip.add(l1);
      const kn = new THREE.Group(); kn.position.set(0.4 * W, 0.02 * W, 0); hip.add(kn);
      const l2 = new THREE.Mesh(taperTube([V(0, 0), V(0.18 * W, -0.02 * W), V(0.36 * W, -0.05 * W)], 0.045 * W, 0.035 * W, 6, 8), mLeg); l2.scale.set(1, 1, 0.55); kn.add(l2);
      const kn2 = new THREE.Group(); kn2.position.set(0.36 * W, -0.05 * W, 0); kn.add(kn2);
      kn2.add(new THREE.Mesh(taperTube([V(0, 0), V(0.12 * W, -0.03 * W), V(0.24 * W, -0.09 * W)], 0.032 * W, 0.006 * W, 6, 7), mLeg));
      hip.rotation.set(0, s * (-Math.PI / 2 + 0.35 - k * 0.32), 0);
      this.legs.push({ hip, kn, kn2, s, k });
    }
    // 집게 2개: 털(大闸蟹 특징) 뭉치
    this.claws = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(-0.18 * W, 0, s * 0.3 * W); this.body.add(sh);
      const arm = tube(0.4 * W, 0.05 * W, 0.06 * W, mLeg); sh.add(arm);
      const wr = new THREE.Group(); wr.position.x = 0.4 * W; arm.add(wr);
      const palm = tube(0.3 * W, 0.09 * W, 0.08 * W, mLeg); palm.scale.set(1, 1.2, 0.8); wr.add(palm);
      const fur = new THREE.Mesh(new THREE.SphereGeometry(0.11 * W, 10, 8), mFur); fur.scale.set(1.5, 1, 1.1); fur.position.set(0.12 * W, -0.02 * W, 0); wr.add(fur);
      const f1 = tube(0.2 * W, 0.04 * W, 0.008 * W, new THREE.MeshStandardMaterial({ color: 0xd8c9a6, roughness: 0.5 })); f1.position.x = 0.28 * W; wr.add(f1);
      const dac = new THREE.Group(); dac.position.set(0.28 * W, 0.035 * W, 0); wr.add(dac);
      dac.add(tube(0.2 * W, 0.035 * W, 0.006 * W, new THREE.MeshStandardMaterial({ color: 0xd8c9a6, roughness: 0.5 })));
      sh.rotation.set(0, s * -0.9, 0); wr.rotation.set(0, s * 1.3, 0);
      this.claws.push({ sh, wr, dac, s });
    }
    if (tag) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.3 * W, 0.012 * W, 6, 24), new THREE.MeshStandardMaterial({ color: tag.color, roughness: 0.5 }));
      band.rotation.x = Math.PI / 2; band.scale.set(1.6, 1.3, 1); band.position.set(-0.55 * W, 0.0, 0); this.body.add(band);
    }
    this.t = Math.random() * 10; this.curl = 0; this.antennae = [];
  }

  update(dt, mode = 'hang', intensity = 1) {
    this.t += dt; const t = this.t;
    const walk = mode === 'walk';
    for (const L of this.legs) {
      const ph = t * (walk ? 9 : 6) + L.k * 1.6 + (L.s > 0 ? Math.PI : 0);
      const flail = mode === 'hang' ? 0.5 : 0.25;
      L.hip.rotation.z = (mode === 'hang' ? -0.3 : -0.15) + Math.sin(ph) * flail * intensity;
      L.kn.rotation.z = -0.6 + Math.cos(ph) * 0.3 * intensity;
      L.kn2.rotation.z = -0.5 + Math.sin(ph * 1.3) * 0.2 * intensity;
    }
    for (const C of this.claws) {
      C.sh.rotation.z = Math.sin(t * 2.3 + C.s) * 0.35 * intensity;
      C.dac.rotation.z = Math.max(0, Math.sin(t * 4 + C.s)) * 0.5 * intensity;
    }
    this.root.updateMatrixWorld(true);
  }
  dispose() { this.scene.remove(this.root); }
}
