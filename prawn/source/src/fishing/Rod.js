import * as THREE from 'three';
import { ROD, SCENE } from '../config/balance.js';
import { clamp } from '../core/EventBus.js';

// 중국식 새우 민장대. 손 자세(피치·요)는 입력이 정하고,
// 초릿대 끝은 줄 물리의 0번 입자(스프링)로 실제 하중에 따라 휜다.
// 휨은 테이퍼드 빔 근사: 손잡이 쪽은 거의 안 휘고 끝으로 갈수록 크게 휨.
const SEG = 72, RAD = 10;

export class Rod {
  #geo; #posAttr; #normAttr; #center = []; #frames = [];
  constructor(scene) {
    this.pitch = ROD.restPitch; this.yaw = ROD.restYaw;
    this.targetPitch = this.pitch; this.targetYaw = this.yaw;
    this.hand = new THREE.Vector3(SCENE.hand.x, SCENE.hand.y, SCENE.hand.z);
    this.handTarget = this.hand.clone();
    this.butt = new THREE.Vector3(); this.dir = new THREE.Vector3();
    this.restTip = new THREE.Vector3(); this.tip = new THREE.Vector3();
    this.tipVel = new THREE.Vector3(); this._prevRest = new THREE.Vector3();
    this.restTipVel = new THREE.Vector3();
    this.length = ROD.length;
    for (let i = 0; i <= SEG; i++) this.#center.push(new THREE.Vector3());

    // 블랭크(탄소) 메시: 매 프레임 중심선을 따라 튜브 정점 갱신
    const vcount = (SEG + 1) * RAD;
    this.#geo = new THREE.BufferGeometry();
    this.#posAttr = new THREE.BufferAttribute(new Float32Array(vcount * 3), 3);
    this.#normAttr = new THREE.BufferAttribute(new Float32Array(vcount * 3), 3);
    const uv = new Float32Array(vcount * 2); const idx = [];
    for (let i = 0; i <= SEG; i++) for (let j = 0; j < RAD; j++) { uv[(i * RAD + j) * 2] = i / SEG; uv[(i * RAD + j) * 2 + 1] = j / RAD; }
    for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) {
      const a = i * RAD + j, b = i * RAD + ((j + 1) % RAD), c = a + RAD, d = b + RAD;
      idx.push(a, c, b, b, c, d);
    }
    this.#geo.setAttribute('position', this.#posAttr); this.#geo.setAttribute('normal', this.#normAttr);
    this.#geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.#geo.setIndex(idx);
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x2a0a0c, roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12 });
    mat.defines = { USE_UV: '' };
    mat.onBeforeCompile = (sh) => {
      // 마디 이음새의 금색 띠 + 미세한 탄소 결
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float s = vUv.x;
        float band = 0.0;
        for (int k = 1; k < ${ROD.sections}; k++) { float c = float(k) / ${ROD.sections}.0; band += smoothstep(0.006, 0.0, abs(s - c + 0.004)); }
        band += smoothstep(0.012, 0.0, abs(s - 0.155));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.45, 0.16), clamp(band, 0.0, 1.0));
        diffuseColor.rgb *= 0.92 + 0.08 * sin(vUv.y * 60.0 + s * 900.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02), smoothstep(0.93, 1.0, s));`);
    };
    this.blank = new THREE.Mesh(this.#geo, mat);
    this.blank.frustumCulled = false; this.blank.castShadow = false;
    scene.add(this.blank);

    // 코르크 손잡이 + 끝마개
    const grip = new THREE.CylinderGeometry(0.0125, 0.0115, 0.26, 20, 1);
    grip.rotateX(Math.PI / 2);
    this.gripMat = new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.85, map: corkTexture() });
    this.grip = new THREE.Mesh(grip, this.gripMat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0128, 0.0128, 0.02, 20).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4, metalness: 0.6 }));
    cap.position.z = 0.14; this.grip.add(cap);
    scene.add(this.grip);
  }

  // 입력 → 목표 자세 (라디안 오프셋)
  setIntent(dPitch, dYaw) {
    this.targetPitch = clamp(ROD.restPitch + dPitch, ROD.minPitch, ROD.maxPitch);
    this.targetYaw = clamp(ROD.restYaw + (this.aim || 0) + dYaw, -ROD.maxYaw - 0.4, ROD.maxYaw + 0.4);
  }

  // 손 자세 갱신 → 초릿대 목표점(restTip) 계산
  update(dt) {
    // 묵직함: 걸린 무게(줄 장력)가 클수록 손이 늦게 따라가고 들어 올리는 속도가 제한됨
    const heavy = 1 + Math.min(6, this.load || 0) * 1.8;
    const k = 1 - Math.exp(-(ROD.handLag / heavy) * dt);
    const maxRate = 5 / heavy;
    const prevPitch = this.pitch;
    this.pitch += clamp((this.targetPitch - this.pitch) * k, -maxRate * dt, maxRate * dt);
    this.yaw += clamp((this.targetYaw - this.yaw) * k, -maxRate * dt, maxRate * dt);
    this.pitchVel = (this.pitch - prevPitch) / Math.max(dt, 1e-4);
    // 무거우면 손끝이 미세하게 떨림
    if (this.load > 0.3) { this.pitch += Math.sin(performance.now() * 0.05) * 0.0015 * this.load; }
    this.hand.lerp(this.handTarget, k);
    this.dir.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    this.butt.copy(this.hand).addScaledVector(this.dir, -0.12);
    this._prevRest.copy(this.restTip);
    this.restTip.copy(this.butt).addScaledVector(this.dir, this.length);
    this.restTipVel.copy(this.restTip).sub(this._prevRest).divideScalar(Math.max(dt, 1e-4));
    this.grip.position.copy(this.butt).addScaledVector(this.dir, 0.1);
    this.grip.lookAt(this.grip.position.clone().sub(this.dir));
  }

  // 줄 물리에서 받은 실제 초릿대 위치로 블랭크 모양을 만든다
  shape(tipPos, dt) {
    this.tipVel.copy(tipPos).sub(this.tip).divideScalar(Math.max(dt, 1e-4));
    this.tip.copy(tipPos);
    const defl = new THREE.Vector3().subVectors(tipPos, this.restTip);
    // 휜 만큼 길이 보정(호의 길이가 유지되도록 대 방향으로 당김)
    const along = defl.dot(this.dir);
    const lateral = defl.clone().addScaledVector(this.dir, -along);
    const L = this.length;
    const up = Math.abs(this.dir.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG;
      const f = Math.pow(u, 2.4);                   // 끝으로 갈수록 크게 휨
      const shorten = -0.5 * lateral.lengthSq() / L * Math.pow(u, 3.2);
      this.#center[i].copy(this.butt).addScaledVector(this.dir, u * L + along * f + shorten).addScaledVector(lateral, f);
    }
    // 프레임(법선) 계산 후 튜브 정점 채우기
    const pos = this.#posAttr.array, nor = this.#normAttr.array;
    const t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= SEG; i++) {
      const a = this.#center[Math.max(0, i - 1)], c = this.#center[Math.min(SEG, i + 1)];
      t.subVectors(c, a).normalize();
      n.crossVectors(t, up).normalize(); b.crossVectors(n, t).normalize();
      const u = i / SEG;
      let r = ROD.buttRadius + (ROD.tipRadius - ROD.buttRadius) * Math.pow(u, 0.85);
      // 마디마다 살짝 굵어지는 이음부
      const sec = u * ROD.sections; const fr = sec - Math.floor(sec);
      if (fr < 0.02 && u > 0.05 && u < 0.99) r *= 1.12;
      for (let j = 0; j < RAD; j++) {
        const ang = (j / RAD) * Math.PI * 2;
        v.copy(n).multiplyScalar(Math.cos(ang)).addScaledVector(b, Math.sin(ang));
        const o = (i * RAD + j) * 3;
        pos[o] = this.#center[i].x + v.x * r; pos[o + 1] = this.#center[i].y + v.y * r; pos[o + 2] = this.#center[i].z + v.z * r;
        nor[o] = v.x; nor[o + 1] = v.y; nor[o + 2] = v.z;
      }
    }
    this.#posAttr.needsUpdate = true; this.#normAttr.needsUpdate = true;
    this.#geo.computeBoundingSphere();
  }

  get bend() { return this.tip.distanceTo(this.restTip); }
}

function corkTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#b48d5c'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256, y = Math.random() * 64, r = Math.random() * 2.2 + 0.3;
    g.fillStyle = Math.random() < 0.6 ? `rgba(90,60,30,${Math.random() * 0.5})` : `rgba(230,200,150,${Math.random() * 0.35})`;
    g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, 6.3); g.fill();
  }
  for (let x = 0; x < 256; x += 22) { g.fillStyle = 'rgba(70,45,20,0.25)'; g.fillRect(x, 0, 1.5, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
