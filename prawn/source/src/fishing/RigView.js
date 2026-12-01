import * as THREE from 'three';
import { RIG } from '../config/balance.js';

// 줄·찌·봉돌·바늘·미끼를 그린다. 계산은 FishingLine, 그리기는 여기 (책임 분리)
const LINE_VERT = `
attribute vec3 other; attribute float side;
uniform vec2 resolution; uniform float widthPx;
varying float vAlpha;
void main(){
  vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vec4 b = projectionMatrix * modelViewMatrix * vec4(other, 1.0);
  vec2 sa = a.xy / a.w, sb = b.xy / b.w;
  vec2 d = normalize((sb - sa) * resolution + 1e-6);
  vec2 nrm = vec2(-d.y, d.x);
  // 실제 굵기(0.2mm)가 1px보다 가늘면 1px로 그리고 투명도로 보정 (가는 선 안티에일리어싱)
  float worldPx = 0.00022 * 0.5 * resolution.y * projectionMatrix[1][1] / a.w;
  float w = max(worldPx, widthPx);
  vAlpha = clamp(worldPx / widthPx, 0.18, 1.0);
  a.xy += nrm * side * w / resolution * a.w;
  gl_Position = a;
}`;
const LINE_FRAG = `uniform vec3 color; uniform float opacity; varying float vAlpha;
void main(){ gl_FragColor = vec4(color, opacity * vAlpha); }`;

// 줄 리본 하나 (입자 번호 목록을 따라 그림)
class Ribbon {
  constructor(scene, mat, idx) {
    this.idx = idx; const n = idx.length;
    const geo = new THREE.BufferGeometry();
    this.p = new Float32Array(n * 6); this.o = new Float32Array(n * 6);
    const side = new Float32Array(n * 2), ii = [];
    for (let i = 0; i < n; i++) { side[i * 2] = 1; side[i * 2 + 1] = -1; }
    for (let i = 0; i < n - 1; i++) { const a = i * 2; ii.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); geo.setAttribute('other', new THREE.BufferAttribute(this.o, 3));
    geo.setAttribute('side', new THREE.BufferAttribute(side, 1)); geo.setIndex(ii);
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  update(P) {
    const id = this.idx, n = id.length;
    for (let k = 0; k < n; k++) {
      const i = id[k], j = id[Math.min(n - 1, k + 1)], pv = id[Math.max(0, k - 1)];
      for (let s = 0; s < 2; s++) {
        const o = (k * 2 + s) * 3;
        this.p[o] = P[i * 3]; this.p[o + 1] = P[i * 3 + 1]; this.p[o + 2] = P[i * 3 + 2];
        if (k === n - 1) { this.o[o] = 2 * P[i * 3] - P[pv * 3]; this.o[o + 1] = 2 * P[i * 3 + 1] - P[pv * 3 + 1]; this.o[o + 2] = 2 * P[i * 3 + 2] - P[pv * 3 + 2]; }
        else { this.o[o] = P[j * 3]; this.o[o + 1] = P[j * 3 + 1]; this.o[o + 2] = P[j * 3 + 2]; }
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.other.needsUpdate = true;
  }
}

// 미끼 모양: 덩어리(새우살·닭 심장), 굽은 새우(마른 새우·크릴), 홍충 다발, 반죽
function baitMesh(b) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: b.color, roughness: 0.55, clearcoat: 0.5, sheen: 0.3 });
  if (b.shape === 'chunk') {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.0045, 1), mat); m.scale.set(1.3, 1, 0.9);
    if (b.id === 'chickenHeart') { m.scale.set(1.0, 1.5, 1.0); const fat = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf1e6c8, roughness: 0.6 })); fat.position.y = 0.0055; g.add(fat); }
    g.add(m);
  } else if (b.shape === 'curl') {
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.004, 0.0018, 6, 12, Math.PI * 1.4), mat); g.add(c);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.0007, 6, 4), new THREE.MeshStandardMaterial({ color: 0x111111 })); e.position.set(0.004, 0.0005, 0.001); g.add(e);
  } else if (b.shape === 'worm') {
    for (let i = 0; i < 5; i++) { const w = new THREE.Mesh(new THREE.CapsuleGeometry(0.0007, 0.009, 3, 6), mat); w.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); g.add(w); }
  } else { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 10, 8), mat); m.scale.set(1, 1.3, 1); g.add(m); }
  g.position.set(-0.002, -0.002, 0);
  return g;
}

export class RigView {
  constructor(scene, line) {
    this.line = line; this.scene = scene;
    this.lineMat = new THREE.ShaderMaterial({ vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, transparent: true, depthWrite: false, clipping: true,
      uniforms: { resolution: { value: new THREE.Vector2(1, 1) }, widthPx: { value: 0.75 }, color: { value: new THREE.Color(0.82, 0.85, 0.86) }, opacity: { value: 0.75 } } });
    const main = []; for (let i = 0; i < line.nMain; i++) main.push(i);
    const br = [line.sinkerIdx]; for (let i = line.nMain; i < line.n; i++) br.push(i);
    this.ribbons = [new Ribbon(scene, this.lineMat, main), new Ribbon(scene, this.lineMat, br)];
    this.lineMesh = this.ribbons[0].mesh;
    const bgeo = new THREE.SphereGeometry(0.5, 16, 10); bgeo.scale(RIG.beadDia, RIG.beadLen, RIG.beadDia);
    this.beads = RIG.beadColors.slice(0, RIG.beadCount).map((c) => {
      const col = new THREE.Color(c);
      const m = new THREE.Mesh(bgeo, new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.32, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 }));
      scene.add(m); return m;
    });
    this.sinker = new THREE.Mesh(new THREE.CapsuleGeometry(0.0028, 0.012, 4, 10), new THREE.MeshStandardMaterial({ color: 0x5d5f63, roughness: 0.55, metalness: 0.45 }));
    scene.add(this.sinker);
    const hookMat = new THREE.MeshStandardMaterial({ color: 0x2b2c30, metalness: 0.9, roughness: 0.25 });
    this.hooks = [0, 1].map(() => {
      const h = new THREE.Group();
      const bend = new THREE.Mesh(new THREE.TorusGeometry(0.0042, 0.0005, 6, 16, Math.PI * 1.25), hookMat); bend.rotation.z = Math.PI * 0.9;
      const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.0005, 0.0005, 0.012, 6), hookMat); shank.position.set(0.0042, 0.006, 0);
      h.add(bend, shank); scene.add(h); h.bait = null; return h;
    });
    this._t = new THREE.Vector3(); this._a = [0, 0, 0]; this._b = [0, 0, 0];
    this.baitType = null;
  }

  setBait(b) { this.baitType = b; for (const h of this.hooks) { if (h.bait) h.remove(h.bait); h.bait = baitMesh(b); h.add(h.bait); } }
  setBaitVisible(slot, v) { const h = this.hooks[slot]; if (h.bait) h.bait.visible = v; }
  set baitVisible(v) { this.setBaitVisible(0, v); this.setBaitVisible(1, v && this.line.branchOn); }
  get bait() { return this.hooks[0].bait || { visible: false }; }

  setResolution(w, h) { this.lineMat.uniforms.resolution.value.set(w, h); }

  update() {
    const L = this.line, P = L.pos, n = L.n;
    this.ribbons[0].update(P);
    this.ribbons[1].mesh.visible = this.hooks[1].visible = L.branchOn;
    if (L.branchOn) this.ribbons[1].update(P);
    const up = new THREE.Vector3(0, 1, 0);
    const orient = (mesh, i) => {
      const a = L.getP(L.upOf(i), this._a), b = L.getP(Math.min(n - 1, i + 1), this._b);
      mesh.position.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      if (i === L.hooks[0] || i === L.hooks[1]) this._t.set(a[0] - P[i * 3], a[1] - P[i * 3 + 1], a[2] - P[i * 3 + 2]).normalize();
      else this._t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (this._t.lengthSq() > 0.5) mesh.quaternion.setFromUnitVectors(up, this._t);
    };
    L.beadIdx.forEach((i, b) => orient(this.beads[b], i));
    orient(this.sinker, L.sinkerIdx);
    L.hooks.forEach((i, k) => { orient(this.hooks[k], i); this.hooks[k].rotateY(1.2 + k); });
  }
}
