import * as THREE from 'three';
import { SCENE } from '../config/balance.js';
import { rand } from '../core/EventBus.js';
import { createCreature } from '../creatures/CreatureFactory.js';

// 수조 속 생물: 바닥을 돌아다니는 새우(초급처럼 물이 맑으면 보임), 수면 가까이 떠다니는 새우,
// 그리고 입질할 때 실제로 미끼로 다가오는 개체(actor). 걸리면 그 개체가 그대로 낚여 올라온다.
const BOTTOM = SCENE.waterY - SCENE.tank.depth;

export class AmbientLife {
  constructor(scene, ripple) {
    this.scene = scene; this.ripple = ripple;
    this.group = new THREE.Group(); scene.add(this.group);
    this.walkers = []; this.cruisers = []; this.actor = null; this.center = 0; this.showWalkers = true;
    for (let i = 0; i < 6; i++) this.walkers.push(this.#make('prawn', rand(0.1, 0.17), BOTTOM + 0.012));
    
  }

  #make(species, length, y) {
    const c = createCreature(this.scene, species, { length, lite: true });
    this.scene.remove(c.root); this.group.add(c.root);
    const a = { c, pos: new THREE.Vector3(this.center + rand(-1.4, 1.4), y, rand(-2.6, -0.4)), heading: rand(0, 6.28), target: null, wait: rand(0, 3), speed: rand(0.03, 0.07), y, dart: 0 };
    a.c.root.position.copy(a.pos);
    return a;
  }

  setCenter(x) {
    this.center = x;
    for (const a of [...this.walkers, ...this.cruisers]) { a.pos.x = x + rand(-1.4, 1.4); a.target = null; }
  }
  setVisibility(sigma) { this.showWalkers = sigma < 4; for (const a of this.walkers) a.c.visible = this.showWalkers; }

  // 입질 시작: 그 어종의 개체가 미끼 쪽으로 다가옴
  startActor(info, baitPos) {
    this.endActor();
    let a;
    if (info.species === 'prawn' && this.walkers.length) {
      // 가장 가까운 바닥 새우를 데려오고, 모습은 이번에 정한 크기로 교체
      const idx = this.walkers.reduce((b, w, i) => (w.pos.distanceTo(baitPos) < this.walkers[b].pos.distanceTo(baitPos) ? i : b), 0);
      const w = this.walkers.splice(idx, 1)[0];
      this.group.remove(w.c.root); w.c.dispose();
    }
    const c = createCreature(this.scene, info.species, { length: info.len, tag: info.tag, male: info.weight > 45 });
    this.scene.remove(c.root); this.group.add(c.root);
    const ang = rand(0, Math.PI * 2), d = info.species === 'eel' ? 0.6 : 0.35;
    a = { c, pos: new THREE.Vector3(baitPos.x + Math.cos(ang) * d, BOTTOM + (info.species === 'crab' ? 0.02 : 0.012), Math.min(-0.2, baitPos.z + Math.sin(ang) * d)), heading: ang + Math.PI, info, approach: 1 };
    c.root.position.copy(a.pos);
    this.actor = a;
    return c;
  }
  // 입질 끝(안 걸림): 개체는 떠나감
  endActor() {
    const a = this.actor; if (!a) return; this.actor = null;
    a.leaving = 3; a.speed = 0.12; a.target = a.pos.clone().add(new THREE.Vector3(rand(-1, 1), 0, rand(-1.2, -0.4)));
    if (a.info.species === 'prawn' && this.walkers.length < 6) { a.y = a.pos.y; a.wait = 2; a.leaving = 0; this.walkers.push(a); a.c.visible = this.showWalkers; }
    else this.leavers = [...(this.leavers || []), a];
  }
  // 걸림: 그 개체를 낚시 쪽으로 넘김
  takeActor() { const a = this.actor; this.actor = null; if (!a) return null; this.group.remove(a.c.root); this.scene.add(a.c.root); return a.c; }

  #face(a, dir) {
    a.heading = Math.atan2(-dir.z, dir.x);
    a.c.root.rotation.set(0, a.heading, 0);
  }

  update(dt, t, anchor) {
    // 바닥 새우: 목표점까지 걷고, 쉬고, 가끔 꼬리를 쳐서 뒤로 튐
    for (const a of this.walkers) {
      if (!this.showWalkers) continue; // 탁한 물에서는 안 보이므로 계산 생략
      if (a.dart > 0) { a.dart -= dt; a.pos.addScaledVector(a.dartV, dt); a.dartV.multiplyScalar(0.9); a.c.update(dt, 'water', 1.2); }
      else if (a.wait > 0) { a.wait -= dt; a.c.update(dt, 'walk', 0.15); if (Math.random() < dt * 0.04) { a.dart = 0.35; a.dartV = new THREE.Vector3(-Math.cos(a.heading), 0.4, Math.sin(a.heading)).multiplyScalar(0.9); } }
      else {
        if (!a.target) a.target = new THREE.Vector3(this.center + rand(-1.5, 1.5), a.y, rand(-2.7, -0.35));
        const d = a.target.clone().sub(a.pos); d.y = 0; const L = d.length();
        if (L < 0.03) { a.target = null; a.wait = rand(1, 5); }
        else { d.normalize(); a.pos.addScaledVector(d, a.speed * dt); this.#face(a, d); }
        a.c.update(dt, 'walk', 0.5);
      }
      a.pos.y += (a.y - a.pos.y) * Math.min(1, dt * 3);
      a.c.root.position.copy(a.pos);
    }
    // 수면 새우: 천천히 원을 그리며 떠다니고, 가끔 수면을 건드려 잔물결
    for (const a of this.cruisers) {
      a.heading += dt * (0.25 + Math.sin(t * 0.3 + a.speed * 40) * 0.35);
      const d = new THREE.Vector3(Math.cos(a.heading), 0, -Math.sin(a.heading));
      a.pos.addScaledVector(d, 0.06 * dt);
      a.pos.x = this.center + Math.max(-1.8, Math.min(1.8, a.pos.x - this.center)); a.pos.z = Math.max(-3, Math.min(-0.25, a.pos.z));
      a.pos.y = -0.03 + Math.sin(t * 0.8 + a.speed * 50) * 0.012;
      a.c.root.position.copy(a.pos); a.c.root.rotation.set(0, a.heading, Math.sin(t * 2) * 0.05);
      a.c.update(dt, 'water', 0.35);
      if (a.pos.y > -0.025 && Math.random() < dt * 4) this.ripple.drop(a.pos.x, a.pos.z, 0.02, -0.006);
    }
    // 입질 개체: 미끼(봉돌 앵커) 쪽으로 다가가 붙어 있음
    const A = this.actor;
    if (A) {
      const goal = anchor ? new THREE.Vector3(anchor.x, A.pos.y, anchor.z) : A.goal || A.pos;
      const d = goal.clone().sub(A.pos); d.y = 0; const L = d.length();
      if (L > 0.01) { this.#face(A, d.clone().normalize()); A.pos.addScaledVector(d.normalize(), Math.min(L, (anchor ? 0.6 : 0.25) * dt)); }
      A.c.root.position.copy(A.pos);
      A.c.update(dt, A.info.species === 'eel' ? 'water' : 'walk', anchor ? 0.8 : 0.4);
    }
    for (const a of this.leavers || []) {
      a.leaving -= dt; const d = a.target.clone().sub(a.pos); d.y = 0;
      if (d.length() > 0.02) { d.normalize(); a.pos.addScaledVector(d, a.speed * dt); this.#face(a, d); }
      a.c.root.position.copy(a.pos); a.c.update(dt, 'walk', 0.6);
      if (a.leaving <= 0) { this.group.remove(a.c.root); a.c.dispose(); }
    }
    if (this.leavers) this.leavers = this.leavers.filter((a) => a.leaving > 0);
  }
}
