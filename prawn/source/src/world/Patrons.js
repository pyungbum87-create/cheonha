import * as THREE from 'three';
import { SCENE } from '../config/balance.js';

// 맞은편·옆 테두리의 다른 손님들. 저폴리 사람 + 접이식 의자 + 양동이 + 민장대·찌.
// 단순 반복 동작(숨쉬기, 고개, 가끔 대 들기)만 — 멀리 있고 반사에도 비치므로 생활감이 크게 늘어남.
export const _x = 0; const SKIN = [0xa88068, 0x9a7258, 0xb08a70];
const SHIRT = [0x2b3038, 0x4a2a2a, 0x353d33, 0x6e6c66, 0x1e1e22, 0x2e4456];

function softShadowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
let SH = null;
// 접지 그림자 데칼 (실시간 그림자 대신 — 모바일 비용 거의 0)
export function contactShadow(w, d, opacity = 1) {
  SH = SH || softShadowTex();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: SH, transparent: true, depthWrite: false, opacity }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
}

const PHOTOS = import.meta.glob('../tex/icons/patron_*.webp', { eager: true, import: 'default' });
const loader = new THREE.TextureLoader();

// 사진 카드(임포스터) 손님: 실사 사진을 알파로 오려 카메라 쪽으로 돌려 세움 (배경 군중에 업계가 흔히 쓰는 방식)
// 대·줄·찌는 3D라 물에 실제로 들어가고 반사·파동과 맞물림.
class Patron {
  constructor(seed) {
    this.root = new THREE.Group();
    const url = PHOTOS[`../tex/icons/patron_${seed % 3}.webp`];
    const tex = loader.load(url); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const H = 1.28, W = H * 0.5;
    const g = new THREE.PlaneGeometry(W, H); g.translate(0, H / 2, 0);
    this.card = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.35, color: 0xb8bcb6, fog: true }));
    this.root.add(this.card);
    this.hand = new THREE.Vector3(0, 0.56, 0.05);
    this.rod = new THREE.Group(); this.rod.position.copy(this.hand); this.root.add(this.rod);
    const rg = new THREE.CylinderGeometry(0.0015, 0.007, 2.5, 6); rg.rotateX(Math.PI / 2); rg.translate(0, 0, 1.2);
    this.rod.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0x2a0a0c, roughness: 0.3, metalness: 0.2 })));
    this.rod.rotation.x = -0.3 + (seed % 3) * 0.04;
    this.arms = this.rod; this.body = this.card; this.head = new THREE.Object3D();
    this.lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.line = new THREE.Line(this.lineGeo, new THREE.LineBasicMaterial({ color: 0xbfc6c8, transparent: true, opacity: 0.45 }));
    this.line.frustumCulled = false;
    this.beads = [];
    const cols = [0xff3b1f, 0xc8ff2a, 0xc8ff2a, 0xff6a10];
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i] })); b.scale.y = 1.6; this.beads.push(b); }
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.25, 18), new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.45 })); bucket.position.set(0.48, 0.125, 0.05); this.root.add(bucket);
    const sh = contactShadow(0.9, 0.7, 0.9); sh.position.y = 0.002; this.root.add(sh);
    const sb = contactShadow(0.4, 0.4, 0.8); sb.position.set(0.48, 0.003, 0.05); this.root.add(sb);
    this.t = seed * 3.7; this.lift = 0; this.nextLift = 8 + seed * 5;
  }
  addTo(scene) { scene.add(this.root, this.line, ...this.beads); }
  update(dt) {
    this.t += dt; const t = this.t;
    this.card.scale.y = 1 + Math.sin(t * 1.3) * 0.004;
    if (Patron.cam) { const c = Patron.cam.position; this.card.rotation.y = Math.atan2(c.x - this.root.position.x, c.z - this.root.position.z) - this.root.rotation.y; }
    // 가끔 챔질
    this.nextLift -= dt; if (this.nextLift <= 0) { this.lift = 1.4; this.nextLift = 14 + Math.random() * 30; }
    this.lift = Math.max(0, this.lift - dt);
    const up = this.lift > 0 ? Math.sin(Math.min(1, (1.4 - this.lift) / 0.25) * Math.PI * 0.5) * (this.lift > 0.4 ? 1 : this.lift / 0.4) : 0;
    this.rod.rotation.x = -0.3 - up * 0.35; this.rod.rotation.y = Math.sin(t * 0.4) * 0.03;
    this.root.updateMatrixWorld(true);
    const tip = new THREE.Vector3(0, 0, 2.4).applyMatrix4(this.rod.matrixWorld);
    const fx = tip.x, fz = tip.z + 0.05;
    const P = this.lineGeo.attributes.position; P.setXYZ(0, tip.x, tip.y, tip.z); P.setXYZ(1, fx, SCENE.waterY - 0.3, fz); P.needsUpdate = true;
    this.beads.forEach((b, i) => { const y = SCENE.waterY + 0.012 - i * 0.04 + up * 0.06 + Math.sin(t * 2 + i) * 0.001; b.position.set(fx + (tip.x - fx) * Math.max(0, y) / Math.max(0.01, tip.y), y, fz); });
  }
}

export class Patrons {
  constructor(scene, floorY, camera) {
    Patron.cam = camera;
    const T = SCENE.tank, L = SCENE.ledge;
    this.list = [];
    const zFar = T.minZ - L.width - 0.5;
    const spots = [[-2.6, zFar, 0], [-0.4, zFar, 0], [1.5, zFar, 0], [3.4, zFar, 0], [T.minX - L.width - 0.42, -2.6, Math.PI / 2], [T.maxX + L.width + 0.42, -1.4, -Math.PI / 2]];
    spots.forEach(([x, z, ry], i) => {
      const p = new Patron(i + 1); p.root.position.set(x, floorY, z); p.root.rotation.y = ry; p.addTo(scene); this.list.push(p);
    });
  }
  update(dt) { for (const p of this.list) p.update(dt); }
}
