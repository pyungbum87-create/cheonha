import * as THREE from 'three';
import { SCENE } from '../config/balance.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { contactShadow } from './Patrons.js';
import marbleUrl from '../tex/marble.webp';
import concreteUrl from '../tex/concrete.webp';
import wallUrl from '../tex/wall.webp';
const URLS = { 'tex/marble.jpg': marbleUrl, 'tex/concrete.jpg': concreteUrl, 'tex/wall.jpg': wallUrl };

// 실내 낚시터 공간: 수조, 녹색 대리석 테두리, 콘크리트 바닥, 벽(사진 배경 텍스처), 형광등, 살림망, 산소기 호스
export class Room {
  constructor(scene, loader) {
    this.scene = scene;
    const T = SCENE.tank, Ld = SCENE.ledge;
    const tex = (url, rep, srgb = true) => {
      const t = loader.load(URLS[url]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
    };
    const marble = (rx, ry) => new THREE.MeshPhysicalMaterial({ map: tex('tex/marble.jpg', [rx, ry]), roughness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.05, color: 0xb9c7bd });

    const floorY = SCENE.waterY + Ld.height - Ld.outerDrop - Ld.height; // 바닥 높이
    this.floorY = floorY;
    // 바닥
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: tex('tex/concrete.jpg', [16, 16]), roughness: 0.78, color: 0x9a9a98 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = floorY; scene.add(floor);

    // 수조 내부(바닥·벽) — 탁도가 낮을 때만 보임
    const inner = new THREE.MeshStandardMaterial({ color: 0x5b6a5e, roughness: 0.9, map: tex('tex/concrete.jpg', [6, 4]) });
    const w = T.maxX - T.minX, d = T.maxZ - T.minZ, cx = (T.maxX + T.minX) / 2, cz = (T.maxZ + T.minZ) / 2;
    const bottom = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: 0x4b5546, roughness: 1, map: tex('tex/concrete.jpg', [5, 3]) }));
    bottom.rotation.x = -Math.PI / 2; bottom.position.set(cx, -T.depth, cz); scene.add(bottom);
    const wallH = T.depth - 0.005; const IN = 0.004;
    const mkWall = (W, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, wallH), inner); m.position.set(x, -T.depth + wallH / 2, z); m.rotation.y = ry; scene.add(m); };
    mkWall(w, cx, T.minZ + IN, 0); mkWall(w, cx, T.maxZ - IN, Math.PI); mkWall(d, T.minX + IN, cz, Math.PI / 2); mkWall(d, T.maxX - IN, cz, -Math.PI / 2);
    // 바닥 퇴적물 몇 점 (맑은 물에서 보임)
    const pebbleGeo = new THREE.IcosahedronGeometry(0.012, 0);
    const pebbles = new THREE.InstancedMesh(pebbleGeo, new THREE.MeshStandardMaterial({ color: 0x3a3f33, roughness: 1 }), 260);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 260; i++) {
      m4.compose(new THREE.Vector3(cx + (Math.random() - 0.5) * w * 0.9, -T.depth + 0.004, T.maxZ - Math.random() * 3.5),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, 0)), new THREE.Vector3(1, 0.4, 1).multiplyScalar(0.4 + Math.random()));
      pebbles.setMatrixAt(i, m4);
    }
    scene.add(pebbles);

    // 대리석 테두리 (윗면 + 바깥 옆면 + 안쪽 모서리)
    const ledgeTopY = SCENE.waterY + Ld.height;
    const ledge = (x0, x1, z0, z1) => {
      const g = new RoundedBoxGeometry(x1 - x0, ledgeTopY - floorY, z1 - z0, 3, 0.012);
      const m = new THREE.Mesh(g, marble((x1 - x0) / 0.9, (ledgeTopY - floorY) / 0.9));
      m.position.set((x0 + x1) / 2, (ledgeTopY + floorY) / 2, (z0 + z1) / 2); scene.add(m); return m;
    };
    this.ledges = [
      ledge(T.minX - Ld.width, T.maxX + Ld.width, T.maxZ, T.maxZ + Ld.width),    // 앞(내 자리)
      ledge(T.minX - Ld.width, T.maxX + Ld.width, T.minZ - Ld.width, T.minZ),    // 건너편
      ledge(T.minX - Ld.width, T.minX, T.minZ, T.maxZ),
      ledge(T.maxX, T.maxX + Ld.width, T.minZ, T.maxZ),
    ];
    // 모서리 보호대(사진의 나무색 코너 가드)
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.12), new THREE.MeshStandardMaterial({ color: 0xd8c39a, roughness: 0.7 }));
    guard.position.set(-1.25, ledgeTopY - 0.03, T.maxZ + Ld.width + 0.01); scene.add(guard);

    // 방 벽 (사진 배경을 원근 맞춰 붙임)
    const roomW = 14, roomD = 12, roomH = 3.2;
    const wallTex = loader.load(wallUrl); wallTex.colorSpace = THREE.SRGBColorSpace;
    const wallMat = new THREE.MeshBasicMaterial({ map: wallTex, color: 0x8c8c8c });
    const far = new THREE.Mesh(new THREE.PlaneGeometry(roomW * 0.75, roomW * 0.75 / 1.5), wallMat);
    far.position.set(0, floorY + roomW * 0.75 / 3 - 0.1, T.minZ - 2.6); scene.add(far);
    const sideTex = wallTex.clone(); sideTex.wrapS = THREE.RepeatWrapping; sideTex.repeat.set(-1, 1); sideTex.offset.x = 1;
    const sideMat = new THREE.MeshBasicMaterial({ map: sideTex, color: 0x9a9a9a });
    const sideW = roomD, sideH = sideW / 1.5;
    const left = new THREE.Mesh(new THREE.PlaneGeometry(sideW, sideH), sideMat); left.rotation.y = Math.PI / 2;
    left.position.set(-roomW / 2, floorY + sideH / 2 - 0.25, -2.5); scene.add(left);
    const right = new THREE.Mesh(new THREE.PlaneGeometry(sideW, sideH), wallMat.clone()); right.material.color.set(0x9a9a9a); right.rotation.y = -Math.PI / 2;
    right.position.set(roomW / 2, floorY + sideH / 2 - 0.25, -2.5); scene.add(right);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH * 2), new THREE.MeshStandardMaterial({ color: 0x8fb9b0, roughness: 0.9 }));
    back.rotation.y = Math.PI; back.position.set(0, floorY + roomH, 4); scene.add(back);
    // 천장 + 형광등 (반사에 실제로 비침)
    const ceilY = floorY + roomH;
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD + 6), new THREE.MeshStandardMaterial({ color: 0x9aa3a0, roughness: 0.95 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, ceilY, -2); scene.add(ceil);
    const tubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 0.97).multiplyScalar(7) });
    const fixtureMat = new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: 0.5 });
    this.tubes = [];
    for (const z of [-0.8, -2.6, -4.4, -6.2]) for (const x of [-3.2, 0, 3.2]) {
      const fx = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.03, 0.09), fixtureMat); fx.position.set(x, ceilY - 0.02, z); scene.add(fx);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.2, 10), tubeMat); tube.rotation.z = Math.PI / 2; tube.position.set(x, ceilY - 0.055, z);
      scene.add(tube); this.tubes.push(tube);
    }
    // 조명: 형광등 반구광 + 위에서 내려오는 주광 몇 개
    scene.add(new THREE.HemisphereLight(0xe8f2ee, 0x3a3d38, 1.1));
    for (const [x, z] of [[0, -0.8], [0, -2.6], [-3.2, -1.7], [3.2, -1.7]]) {
      const l = new THREE.PointLight(0xf4f7f2, 4.2, 9, 1.4); l.position.set(x, ceilY - 0.2, z); scene.add(l);
    }

    this.#keepnet();
    this.#airHoses();
    this.#props(floorY, ledgeTopY);
  }

  // 원형 철망 살림망: 테두리 고리 + 마름모 철망(알파 패턴) + 테두리에 걸친 갈고리
  #keepnet() {
    const K = SCENE.keepnet, top = SCENE.waterY + K.above, bot = top - K.height;
    const g = new THREE.Group(); g.position.set(K.x, 0, K.z);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x8a8f8a, metalness: 0.8, roughness: 0.35 });
    const rings = 6;
    for (let i = 0; i < rings; i++) {
      const y = top - (K.height * i) / (rings - 1);
      const r = K.r * (1 - 0.06 * i / rings);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0022, 6, 48), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring);
    }
    const meshMat = new THREE.MeshStandardMaterial({ color: 0x6f746f, metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide, alphaTest: 0.5, transparent: false });
    meshMat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `
        vec2 q = vUv * vec2(70.0, 38.0);
        vec2 a = vec2(q.x + q.y, q.x - q.y);
        vec2 f = abs(fract(a) - 0.5);
        float wire = smoothstep(0.42, 0.47, max(f.x, f.y));
        diffuseColor.a = wire;
        if (diffuseColor.a < 0.5) discard;`);
    };
    meshMat.defines = { USE_UV: '' };
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(K.r, K.r * 0.94, K.height, 48, 1, true), meshMat);
    cyl.position.y = (top + bot) / 2; g.add(cyl);
    const base = new THREE.Mesh(new THREE.CircleGeometry(K.r * 0.94, 32), meshMat); base.rotation.x = -Math.PI / 2; base.position.y = bot; g.add(base);
    // 테두리에 거는 철사 고리
    const hookCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, top, K.r), new THREE.Vector3(0, top + 0.07, K.r + 0.03), new THREE.Vector3(0, SCENE.waterY + SCENE.ledge.height + 0.012, -K.z + 0.02),
      new THREE.Vector3(0, SCENE.waterY + SCENE.ledge.height + 0.012, -K.z + 0.12), new THREE.Vector3(0, SCENE.waterY + SCENE.ledge.height - 0.04, -K.z + 0.14)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 40, 0.0022, 6), ringMat));
    this.keepnet = g; this.scene.add(g);
    this.keepnetCatch = new THREE.Group(); g.add(this.keepnetCatch);
  }

  #airHoses() {
    const hoseMat = new THREE.MeshStandardMaterial({ color: 0xcfd8d0, roughness: 0.3, transparent: true, opacity: 0.75 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6c5f55, roughness: 1 });
    for (const a of SCENE.airstones) {
      const zEdge = a.z < -4 ? SCENE.tank.minZ : SCENE.tank.maxZ;
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(a.x + 0.2, SCENE.ledge.height + 0.01, zEdge + (zEdge > -1 ? 0.15 : -0.15)),
        new THREE.Vector3(a.x + 0.18, SCENE.ledge.height + 0.02, zEdge), new THREE.Vector3(a.x + 0.12, -0.2, zEdge - 0.05 * Math.sign(zEdge + 0.1)),
        new THREE.Vector3(a.x, -SCENE.tank.depth + 0.03, a.z)]);
      this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.003, 6), hoseMat));
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 10), stoneMat);
      stone.position.set(a.x, -SCENE.tank.depth + 0.025, a.z); this.scene.add(stone);
    }
  }

  // 근처 소품: 흰 양동이, 의자 다리 일부, 테두리 위 과일 상자 (사진 참고)
  #props(floorY, topY) {
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.26, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.45, side: THREE.DoubleSide }));
    bucket.position.set(-0.95, floorY + 0.13, 0.75); this.scene.add(bucket);
    const bs = contactShadow(0.5, 0.5); bs.position.set(-0.95, floorY + 0.002, 0.75); this.scene.add(bs);
    const xs = contactShadow(0.55, 0.42, 0.8); xs.position.set(1.05, topY + 0.001, 0.18); xs.rotation.z = -0.4; this.scene.add(xs);
    const cs = contactShadow(0.2, 0.2, 0.8); cs.position.set(0.72, topY + 0.001, 0.24); this.scene.add(cs);
    // 벽과 바닥이 만나는 곳의 어두운 띠 (구운 AO 대신)
    const aoC = document.createElement('canvas'); aoC.width = 4; aoC.height = 64; const ag = aoC.getContext('2d');
    const gr = ag.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ag.fillStyle = gr; ag.fillRect(0, 0, 4, 64);
    const aoT = new THREE.CanvasTexture(aoC);
    for (const [x, z, ry, w] of [[0, SCENE.tank.minZ - 2.59, 0, 11], [-7, -2.5, Math.PI / 2, 12], [7, -2.5, -Math.PI / 2, 12]]) {
      const ao = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.5), new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false }));
      ao.rotation.set(-Math.PI / 2, 0, ry); ao.position.set(x, floorY + 0.003, z + (ry === 0 ? 0.25 : 0)); if (ry) ao.position.x += -Math.sign(x) * 0.25; this.scene.add(ao);
    }
    // 대리석 테두리가 바닥과 만나는 곳
    const T = SCENE.tank, Ld = SCENE.ledge;
    const ls = contactShadow(T.maxX - T.minX + 0.8, 0.35, 0.7); ls.position.set(0, floorY + 0.002, T.maxZ + Ld.width + 0.06); this.scene.add(ls);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.24), new THREE.MeshStandardMaterial({ color: 0x47b8bf, roughness: 0.7 }));
    box.position.set(1.05, topY + 0.1, 0.18); box.rotation.y = -0.4; this.scene.add(box);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.205, 0.02), new THREE.MeshStandardMaterial({ color: 0xe9e04a, roughness: 0.5 }));
    strap.position.copy(box.position); strap.rotation.y = -0.4; this.scene.add(strap);
    const coconut = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), new THREE.MeshStandardMaterial({ color: 0xd9c9a9, roughness: 0.8 }));
    coconut.scale.set(1, 1.15, 1); coconut.position.set(0.72, topY + 0.07, 0.24); this.scene.add(coconut);
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.033, 0.17, 18), new THREE.MeshStandardMaterial({ color: 0xf3edc8, roughness: 0.25 }));
    bottle.position.set(0.85, topY + 0.085, 0.3); this.scene.add(bottle);
  }
}
