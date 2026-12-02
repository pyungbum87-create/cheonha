import * as THREE from 'three';
import { SCENE } from '../config/balance.js';

// 맞은편·옆 테두리의 다른 손님들. 저폴리 사람 + 접이식 의자 + 양동이 + 민장대·찌.
// 단순 반복 동작(숨쉬기, 고개, 가끔 대 들기)만 — 멀리 있고 반사에도 비치므로 생활감이 크게 늘어남.
const SKIN = [0xa88068, 0x9a7258, 0xb08a70];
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

class Patron {
  constructor(seed) {
    const mat = (c, r = 0.95) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const shirt = mat(SHIRT[seed % SHIRT.length]), pants = mat([0x23262b, 0x3a3f4a, 0x2d2a26][seed % 3]), skin = mat(SKIN[seed % 3], 0.6);
    this.root = new THREE.Group();
    // 의자: 검은 천 + 나무 팔걸이 (사진 참고)
    const black = mat(0x151515, 0.7), wood = mat(0xc9a36a, 0.6), metal = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, metalness: 0.6, roughness: 0.4 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.02, 0.42), black); seat.position.y = 0.38; this.root.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.02), black); back.position.set(0, 0.62, -0.2); back.rotation.x = -0.18; this.root.add(back);
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.4), wood); arm.position.set(s * 0.26, 0.56, 0.0); this.root.add(arm);
      for (const z of [-0.18, 0.18]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.56), metal); leg.position.set(s * 0.25, 0.28, z); leg.rotation.x = z > 0 ? 0.25 : -0.25; this.root.add(leg); }
    }
    // 사람
    this.body = new THREE.Group(); this.body.position.y = 0.4; this.root.add(this.body);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.32, 4, 10), shirt); torso.scale.set(1.1, 1, 0.72); torso.position.set(0, 0.3, -0.06); torso.rotation.x = 0.18; this.body.add(torso);
    this.head = new THREE.Group(); this.head.position.set(0, 0.68, 0.02); this.body.add(this.head);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), skin); face.scale.set(0.95, 1.1, 1); this.head.add(face);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0x111111, 0.9)); hair.position.y = 0.015; this.head.add(hair);
    if (seed % 3 === 1) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.05, 14), mat(0x2d4a7a)); cap.position.y = 0.07; this.head.add(cap); const brim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.01, 0.1), mat(0x2d4a7a)); brim.position.set(0, 0.05, 0.1); this.head.add(brim); }
    for (const s of [-1, 1]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.3, 4, 8), pants); thigh.rotation.x = Math.PI / 2; thigh.position.set(s * 0.1, 0.02, 0.16); this.body.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.32, 4, 8), pants); shin.position.set(s * 0.1, -0.18, 0.34); this.body.add(shin);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.2), mat(0xeeeeee, 0.5)); shoe.position.set(s * 0.1, -0.37, 0.4); this.body.add(shoe);
    }
    // 팔: 양손이 앞쪽 대 손잡이를 잡음
    this.arms = new THREE.Group(); this.arms.position.set(0, 0.48, 0.02); this.body.add(this.arms);
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.34, 4, 8), shirt); a.position.set(s * 0.15, -0.05, 0.16); a.rotation.set(1.1, 0, -s * 0.35); this.arms.add(a); }
    const hands = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), skin); hands.scale.set(1.6, 0.8, 1); hands.position.set(0, -0.14, 0.34); this.arms.add(hands);
    // 민장대 (가는 테이퍼) + 줄 + 칠성찌
    this.rod = new THREE.Group(); this.rod.position.set(0, -0.14, 0.34); this.arms.add(this.rod);
    const rg = new THREE.CylinderGeometry(0.0015, 0.008, 2.5, 6); rg.rotateX(Math.PI / 2); rg.translate(0, 0, 1.15);
    this.rod.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0x2a0a0c, roughness: 0.3, metalness: 0.2 })));
    this.rod.rotation.x = -0.32 + (seed % 3) * 0.04;
    this.lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.line = new THREE.Line(this.lineGeo, new THREE.LineBasicMaterial({ color: 0xbfc6c8, transparent: true, opacity: 0.45 }));
    this.line.frustumCulled = false;
    this.beads = [];
    const cols = [0xff3b1f, 0xc8ff2a, 0xc8ff2a, 0xff6a10];
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i] })); b.scale.y = 1.6; this.beads.push(b); }
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.25, 18), mat(0xf1f1ec, 0.45)); bucket.position.set(0.42, 0.125, 0.05); this.root.add(bucket);
    const sh = contactShadow(1.1, 0.9, 0.9); sh.position.y = 0.002; this.root.add(sh);
    this.t = seed * 3.7; this.lift = 0; this.nextLift = 8 + seed * 5;
  }
  addTo(scene) { scene.add(this.root, this.line, ...this.beads); }
  update(dt) {
    this.t += dt; const t = this.t;
    this.body.position.y = 0.4 + Math.sin(t * 1.3) * 0.004;
    this.head.rotation.set(0.25 + Math.sin(t * 0.37) * 0.06, Math.sin(t * 0.23) * 0.25, 0);
    // 가끔 챔질
    this.nextLift -= dt; if (this.nextLift <= 0) { this.lift = 1.4; this.nextLift = 14 + Math.random() * 30; }
    this.lift = Math.max(0, this.lift - dt);
    const up = this.lift > 0 ? Math.sin(Math.min(1, (1.4 - this.lift) / 0.25) * Math.PI * 0.5) * (this.lift > 0.4 ? 1 : this.lift / 0.4) : 0;
    this.arms.rotation.x = -up * 0.5; this.rod.rotation.y = Math.sin(t * 0.4) * 0.03;
    this.root.updateMatrixWorld(true);
    const tip = new THREE.Vector3(0, 0, 2.4).applyMatrix4(this.rod.matrixWorld);
    const fx = tip.x, fz = tip.z + 0.05;
    const P = this.lineGeo.attributes.position; P.setXYZ(0, tip.x, tip.y, tip.z); P.setXYZ(1, fx, SCENE.waterY - 0.3, fz); P.needsUpdate = true;
    this.beads.forEach((b, i) => { const y = SCENE.waterY + 0.012 - i * 0.04 + up * 0.06 + Math.sin(t * 2 + i) * 0.001; b.position.set(fx + (tip.x - fx) * Math.max(0, y) / Math.max(0.01, tip.y), y, fz); });
  }
}

export class Patrons {
  constructor(scene, floorY) {
    const T = SCENE.tank, L = SCENE.ledge;
    this.list = [];
    const zFar = T.minZ - L.width - 0.95; // 화면 위 밖에 앉아 대·찌·반사만 보이게
    const spots = [[-2.6, zFar, 0], [-0.4, zFar, 0], [1.5, zFar, 0], [3.4, zFar, 0], [T.minX - L.width - 0.42, -2.6, Math.PI / 2], [T.maxX + L.width + 0.42, -1.4, -Math.PI / 2]];
    spots.forEach(([x, z, ry], i) => {
      const p = new Patron(i + 1); p.root.position.set(x, floorY, z); p.root.rotation.y = ry; p.addTo(scene); this.list.push(p);
    });
  }
  update(dt) { for (const p of this.list) p.update(dt); }
}
