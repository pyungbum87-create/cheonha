import * as THREE from 'three';

// 수면 위 작은 거품막: 기포가 터진 자리에 생기는 1~6mm 투명 고리. 바깥으로 1~5cm/s 흘러가며 0.15~0.8초(가끔 2초)에 사라진다.
// 물 메시 다음에 그려야 하므로 WaterRenderer의 합성 장면(addSurface)에 넣는다.
const VERT = `
attribute float aLife;
varying vec2 vUv; varying float vLife;
void main(){ vUv = position.xz; vLife = aLife; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`;
const FRAG = `
varying vec2 vUv; varying float vLife;
void main(){
  float r = length(vUv);
  if (r > 1.0) discard;
  // 얇은 막: 안쪽은 비고, 테두리만 밝다. 끝날 때는 고리가 얇아지며 사라짐
  float edge = smoothstep(0.55 + 0.3 * (1.0 - vLife), 0.9, r) * (1.0 - smoothstep(0.9, 1.0, r));
  float a = edge * 0.55 * smoothstep(0.0, 0.25, vLife);
  if (a < 0.02) discard;
  gl_FragColor = vec4(vec3(0.78, 0.8, 0.76) * (0.7 + 0.6 * edge), a);
}`;

export class SurfaceFoam {
  constructor(max = 500) {
    this.max = max;
    const geo = new THREE.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2);
    this.life = new Float32Array(max);
    geo.setAttribute('aLife', new THREE.InstancedBufferAttribute(this.life, 1).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mat.toneMapped = false;
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
    this.f = []; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3();
  }

  // 큰 기포일수록 거품 무리가 크다. 기포가 많아도 덮는 면적은 작게 유지(최대 개수)
  spawn(x, z, r) {
    const n = r > 0.002 ? 2 + (Math.random() * 3 | 0) : (Math.random() < 0.45 ? 1 : 0);
    for (let k = 0; k < n && this.f.length < this.max; k++) {
      const ang = Math.random() * Math.PI * 2, sp = 0.01 + Math.random() * 0.04;
      const long = Math.random() < 0.08;
      const T = long ? 1.2 + Math.random() * 1.0 : 0.15 + Math.random() * 0.65;
      this.f.push({ x: x + (Math.random() - 0.5) * 0.008, z: z + (Math.random() - 0.5) * 0.008,
        vx: Math.cos(ang) * sp, vz: Math.sin(ang) * sp, rad: long ? 0.003 + Math.random() * 0.003 : 0.001 + Math.random() ** 2 * 0.003, t: T, T });
    }
  }

  update(dt) {
    let n = 0;
    for (let i = this.f.length - 1; i >= 0; i--) {
      const f = this.f[i];
      f.t -= dt; if (f.t <= 0) { this.f.splice(i, 1); continue; }
      f.x += f.vx * dt; f.z += f.vz * dt;
      this.s.setScalar(f.rad);
      this.m.compose(this.p.set(f.x, 0.0006, f.z), this.q, this.s);
      this.mesh.setMatrixAt(n, this.m); this.life[n] = f.t / f.T; n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.geometry.attributes.aLife.needsUpdate = true;
  }
}
