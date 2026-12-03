import * as THREE from 'three';
import { SCENE } from '../config/balance.js';

// 방류하는 직원: 사진 카드 두 장(양동이 들고 옴 / 붓기)을 바꿔 보여 주고, 들어왔다 나가며 희미해짐.
// 사진이 없으면(번들에 없으면) 아무것도 그리지 않음 — 물보라·소리만으로도 방류는 진행됨
const PICS = import.meta.glob('../tex/icons/staff_*.webp', { eager: true, import: 'default' });
const loader = new THREE.TextureLoader();

export class Staff {
  constructor(scene, floorY) {
    const urls = ['carry', 'pour'].map((k) => PICS[`../tex/icons/staff_${k}.webp`]);
    this.ok = urls.every(Boolean); this.a = 0; this.want = 0;
    if (!this.ok) return;
    this.tex = urls.map((u) => { const t = loader.load(u); t.colorSpace = THREE.SRGBColorSpace; return t; });
    const H = 1.83, g = new THREE.PlaneGeometry(H * 0.62, H); g.translate(0, H / 2, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex[0], transparent: true, alphaTest: 0.3, opacity: 0, color: 0xc4c7c2, fog: true, depthWrite: false });
    this.card = new THREE.Mesh(g, this.mat); this.card.visible = false; this.floorY = floorY; scene.add(this.card);
  }
  // x: 붓는 자리. 맞은편 손님 줄 앞(수조 쪽) 통로에 섬
  show(x) {
    if (!this.ok) return;
    const T = SCENE.tank, L = SCENE.ledge;
    this.card.position.set(x, this.floorY, T.minZ - L.width - 0.15); this.card.visible = true; this.want = 1; this.mat.map = this.tex[0];
  }
  pour(on) { if (this.ok) this.mat.map = this.tex[on ? 1 : 0]; }
  hide() { this.want = 0; }
  update(dt, cam) {
    if (!this.ok || !this.card.visible) return;
    this.a += (this.want - this.a) * Math.min(1, dt * 3); this.mat.opacity = this.a;
    if (cam) this.card.rotation.y = Math.atan2(cam.position.x - this.card.position.x, cam.position.z - this.card.position.z);
    if (this.want === 0 && this.a < 0.02) this.card.visible = false;
  }
}
