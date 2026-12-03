import * as THREE from 'three';
import { SCENE, STOCKING } from '../config/balance.js';
import { speciesImg } from '../ui/assets.js';

// 방류하는 직원: 사진 카드 두 장(양동이 들고 옴 / 붓기)을 바꿔 보여 주고, 들어왔다 나가며 희미해짐.
// 테두리(대리석) 바로 뒤 통로 끝에 서고, 카드를 STAFF_LIFT만큼 올려 양동이가 테두리 위로 보이게 함
// (다리는 테두리에 가려 안 보임). 붓기는 사진만이 아니라 3D 물줄기·새우가 양동이 입구에서 테두리를 넘어 물에 떨어짐
const PICS = import.meta.glob('../tex/icons/staff_*.webp', { eager: true, import: 'default' });
const loader = new THREE.TextureLoader();
const H = 1.83, W = H * 0.62;
const STAFF_LIFT = 0.32;               // 카드 바닥 높이 보정(m)
const MOUTH = { x: -0.13, y: 0.57 };   // 붓기 사진 속 양동이 입구(카드 기준, m) — staff_pour.webp 측정값

export class Staff {
  constructor(scene, floorY) {
    const urls = ['carry', 'pour'].map((k) => PICS[`../tex/icons/staff_${k}.webp`]);
    this.ok = urls.every(Boolean); this.a = 0; this.want = 0; this.floorY = floorY;
    this.fx = new PourFx(scene);
    if (!this.ok) return;
    this.tex = urls.map((u) => { const t = loader.load(u); t.colorSpace = THREE.SRGBColorSpace; return t; });
    const g = new THREE.PlaneGeometry(W, H); g.translate(0, H / 2, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex[0], transparent: true, alphaTest: 0.3, opacity: 0, color: 0xc4c7c2, fog: true, depthWrite: false });
    this.card = new THREE.Mesh(g, this.mat); this.card.visible = false; scene.add(this.card);
  }
  show(x) {
    if (!this.ok) return;
    const T = SCENE.tank, L = SCENE.ledge;
    this.card.position.set(x, this.floorY + STAFF_LIFT, T.minZ - L.width - 0.06); this.card.visible = true; this.want = 1; this.mat.map = this.tex[0];
  }
  pour(on) { if (this.ok) this.mat.map = this.tex[on ? 1 : 0]; this.pouring = on; }
  hide() { this.want = 0; }
  // 양동이 입구 세계 좌표
  get mouth() { const p = this.card?.position; return p ? { x: p.x + MOUTH.x, y: p.y + MOUTH.y, z: p.z + 0.06 } : null; }
  // 반환: 이번 프레임에 수면에 떨어진 지점들(물보라·소리용)
  update(dt, cam) {
    const landed = this.fx.update(dt, this.pouring && this.ok ? this.mouth : null);
    if (!this.ok || !this.card.visible) return landed;
    this.a += (this.want - this.a) * Math.min(1, dt * 3); this.mat.opacity = this.a;
    if (cam) this.card.rotation.y = Math.atan2(cam.position.x - this.card.position.x, cam.position.z - this.card.position.z);
    if (this.want === 0 && this.a < 0.02) this.card.visible = false;
    return landed;
  }
}

// 양동이에서 쏟아지는 물방울(점)과 새우(작은 사진 스프라이트). 포물선으로 테두리를 넘어 수면에 닿으면 사라지거나(물) 가라앉음(새우)
class PourFx {
  constructor(scene) {
    const N = 160; this.N = N; this.p = []; this.spawnT = 0; this.prawnLeft = 0;
    this.pos = new Float32Array(N * 3).fill(-99);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfeef0, size: 0.028, transparent: true, opacity: 0.8, depthWrite: false }));
    this.points.frustumCulled = false; scene.add(this.points);
    const url = speciesImg('prawn'); this.sprites = [];
    if (url) {
      const tex = loader.load(url); tex.colorSpace = THREE.SRGBColorSpace;
      for (let i = 0; i < 10; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: 0xbfc4c0 }));
        s.scale.set(0.13, 0.042, 1); s.visible = false; scene.add(s); this.sprites.push({ s, v: new THREE.Vector3(), live: false, sink: 0 });
      }
    }
  }
  update(dt, mouth) {
    const landed = [], G = 9.8, wy = SCENE.waterY;
    if (mouth) {
      // 붓는 동안 불규칙하게 쏟아짐(처음 몰리고 점점 줄어듦)
      this.spawnT += dt; const rate = 260 * Math.max(0.15, 1 - this.spawnT / 1.6) * (0.6 + Math.random() * 0.8);
      for (let k = 0, n = Math.floor(rate * dt + Math.random()); k < n && this.p.length < this.N; k++)
        this.p.push({ x: mouth.x + (Math.random() - 0.5) * 0.08, y: mouth.y, z: mouth.z, vx: (Math.random() - 0.5) * 0.5, vy: 0.2 + Math.random() * 0.4, vz: 1.7 + Math.random() * 0.8 });
      if (this.prawnLeft > 0 && Math.random() < dt * 7) {
        const sp = this.sprites.find((q) => !q.live);
        if (sp) { this.prawnLeft--; sp.live = true; sp.sink = 0; sp.s.visible = true; sp.s.material.opacity = 1; sp.s.position.set(mouth.x + (Math.random() - 0.5) * 0.1, mouth.y, mouth.z); sp.v.set((Math.random() - 0.5) * 0.4, 0.3, 1.8 + Math.random() * 0.6); sp.s.material.rotation = Math.random() * 6; }
      }
    } else { this.spawnT = 0; this.prawnLeft = STOCKING.prawnsShown; }
    for (let i = this.p.length - 1; i >= 0; i--) {
      const q = this.p[i]; q.vy -= G * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      if (q.y < wy) { if (Math.random() < 0.18) landed.push({ x: q.x, z: q.z, big: false }); this.p.splice(i, 1); }
    }
    this.pos.fill(-99); this.p.forEach((q, i) => { this.pos[i * 3] = q.x; this.pos[i * 3 + 1] = q.y; this.pos[i * 3 + 2] = q.z; });
    this.points.geometry.attributes.position.needsUpdate = true;
    for (const sp of this.sprites) {
      if (!sp.live) continue; const s = sp.s;
      if (s.position.y > wy && sp.sink === 0) { sp.v.y -= G * dt; s.position.addScaledVector(sp.v, dt); s.material.rotation += dt * 9; if (s.position.y <= wy) { sp.sink = 0.001; landed.push({ x: s.position.x, z: s.position.z, big: true }); } }
      else { sp.sink += dt; s.position.y = wy - sp.sink * 0.12; s.position.z += dt * 0.05; s.material.opacity = Math.max(0, 1 - sp.sink / 1.2); if (sp.sink > 1.2) { sp.live = false; s.visible = false; } }
    }
    return landed;
  }
}
