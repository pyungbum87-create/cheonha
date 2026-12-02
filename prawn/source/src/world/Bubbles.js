import * as THREE from 'three';
import { SCENE } from '../config/balance.js';

// 산소기 기포: 회색 공이 아니라 "빛의 점". 카메라를 보는 사각형(빌보드)에 가장자리 고리 + 작은 하이라이트만 그린다.
// 투명한 안쪽은 버리고(discard) 보이는 픽셀만 깊이를 써서, 물 셰이더의 탁도(Beer-Lambert)가 기포 깊이 그대로 적용된다
// → 깊은 기포는 탁한 물에 묻히고, 수면 가까이 온 기포만 은빛으로 반짝인다.
const VERT = `
varying vec2 vUv; varying float vFade;
uniform float pxScale;
void main(){
  vec4 c = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float r = length(instanceMatrix[0].xyz);
  vec4 mv = viewMatrix * c;
  // 화면에서 1픽셀보다 작아지는 기포는 키우지 않고 흐리게 (깜빡임 방지)
  float px = r * pxScale / max(-mv.z, 0.05);
  float rr = r * max(1.0, 0.8 / max(px, 1e-4));
  vFade = clamp(px / 0.8, 0.0, 1.0);
  mv.xy += position.xy * rr;
  vUv = position.xy;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
varying vec2 vUv; varying float vFade;
uniform vec3 tint;
void main(){
  float r = length(vUv);
  if (r > 1.0) discard;
  float rim = smoothstep(0.62, 0.92, r) * (1.0 - smoothstep(0.92, 1.0, r));
  vec2 q = vUv - vec2(-0.32, 0.38);
  float hl = exp(-dot(q, q) * 38.0);
  float a = (rim * 0.32 + hl * 0.85) * vFade;
  if (a < 0.035) discard;
  gl_FragColor = vec4(tint * (0.55 * rim + 1.8 * hl), a);
}`;

export class Bubbles {
  constructor(scene, ripple, foam = null) {
    this.ripple = ripple; this.foam = foam; this.max = 1100;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: true,
      uniforms: { pxScale: { value: 400 }, tint: { value: new THREE.Color(0.82, 0.88, 0.84) } },
    });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), this.mat, this.max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
    this.b = []; this.acc = SCENE.airstones.map(() => 0); this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3();
    this.popCount = 0;
  }
  // 화면 높이(px)와 시야각으로 "1m 거리에서 1m가 몇 px인지"를 맞춘다
  setViewport(heightPx, fovDeg) { this.mat.uniforms.pxScale.value = heightPx * 0.5 / Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2); }

  // 크기 분포: 작은 기포 70%, 중간 25%, 큰 기포 5% (반지름 m)
  static #radius() {
    const u = Math.random();
    if (u < 0.7) return 0.0004 + Math.random() * 0.0008;
    if (u < 0.95) return 0.0012 + Math.random() * 0.0013;
    return 0.0025 + Math.random() * 0.0015;
  }

  #emit(a) {
    const r = Bubbles.#radius();
    this.b.push({ x: a.x + (Math.random() - 0.5) * 0.04, y: -SCENE.tank.depth + 0.05, z: a.z + (Math.random() - 0.5) * 0.04, r,
      v: 0.12 + r * 45, ph: Math.random() * 6.28, f: 6 + Math.random() * 8, drift: (Math.random() - 0.5) * 0.05 });
  }

  #surface(b) {
    // 상승류가 만든 융기 위에서 터짐: 위(+)·아래(-) 임펄스를 섞어 국소적으로 끓는 잔물결
    const sgn = Math.random() < 0.5 ? -1 : 1;
    this.ripple.drop(b.x, b.z, 0.005 + b.r * 2.2, sgn * (0.002 + b.r * 1.1));
    this.foam?.spawn(b.x, b.z, b.r);
    this.popCount++;
  }

  update(dt) {
    SCENE.airstones.forEach((a, i) => {
      this.acc[i] += dt * a.rate * (0.7 + 0.6 * Math.random());
      while (this.acc[i] >= 1 && this.b.length < this.max) { this.acc[i] -= 1; this.#emit(a); }
    });
    let n = 0;
    for (let i = this.b.length - 1; i >= 0; i--) {
      const b = this.b[i];
      b.y += b.v * dt; b.ph += b.f * dt;
      // 기포 기둥은 위로 갈수록 살짝 퍼진다
      const spread = 1 + (b.y + SCENE.tank.depth) * 1.5;
      b.x += (Math.sin(b.ph) * 0.05 * spread + b.drift) * dt; b.z += Math.cos(b.ph * 0.8) * 0.04 * spread * dt;
      if (b.y > -b.r) { this.#surface(b); this.b.splice(i, 1); continue; }
      this.s.setScalar(b.r);
      this.m.compose(this.p.set(b.x, b.y, b.z), this.q, this.s);
      this.mesh.setMatrixAt(n++, this.m);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.foam?.update(dt);
  }
}
