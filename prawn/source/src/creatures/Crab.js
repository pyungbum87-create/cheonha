import * as THREE from 'three';
import topUrl from '../tex/crab_top.webp';
import botUrl from '../tex/crab_bot.webp';

// 참게(大闸蟹): 실사 윗면·아랫면 사진을 붙인 얇은 "사진 카드" 모델.
// 게는 원래 납작하므로 카드 방식이 현업에서도 쓰이는 저비용 고사실 기법이다.
// 등딱지 부분은 돔으로 부풀리고, 다리 부분은 정점 셰이더로 흔들어 몸부림을 표현한다.
const loader = new THREE.TextureLoader();
let TEX = null;
function textures() {
  if (TEX) return TEX;
  const t = loader.load(topUrl), b = loader.load(botUrl);
  for (const x of [t, b]) { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; }
  TEX = { t, b }; return TEX;
}

function cardMaterial(map, flip, uni) {
  const m = new THREE.MeshPhysicalMaterial({ map, alphaTest: 0.4, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2, side: THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uni.uT; sh.uniforms.uFlail = uni.uFlail;
    sh.vertexShader = 'uniform float uT; uniform float uFlail;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 q = uv - 0.5; float r = length(q);
      float dome = smoothstep(0.24, 0.0, r) * 0.055;
      float ang = atan(q.y, q.x);
      float leg = smoothstep(0.2, 0.45, r);
      float wig = sin(uT * 9.0 + ang * 5.0) * 0.025 + sin(uT * 13.0 + ang * 3.0) * 0.012;
      transformed.z += ${flip ? '-' : ''}(dome) + (leg * wig * uFlail - leg * leg * 0.05) * ${flip ? '-1.0' : '1.0'};`);
  };
  return m;
}

export class Crab {
  constructor(scene, { length = 0.07, tag = null } = {}) {
    this.scene = scene; this.length = length; this.species = 'crab'; this.tag = tag;
    const S = length * 3.1;
    const { t, b } = textures();
    this.uni = { uT: { value: Math.random() * 10 }, uFlail: { value: 0.3 } };
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); scene.add(this.root);
    const g = new THREE.PlaneGeometry(S, S, 40, 40);
    const top = new THREE.Mesh(g, cardMaterial(t, false, this.uni));
    top.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    const bot = new THREE.Mesh(g, cardMaterial(b, true, this.uni));
    bot.rotation.set(Math.PI / 2, 0, -Math.PI / 2); bot.scale.x = -1;
    const off = new THREE.Group(); off.position.x = -S * 0.3; off.add(top, bot); this.body.add(off);
    if (tag) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(S * 0.12, S * 0.006, 6, 24), new THREE.MeshStandardMaterial({ color: tag.color, roughness: 0.5 }));
      band.rotation.x = Math.PI / 2; band.scale.set(1.3, 1, 1); off.add(band);
    }
    this.antennae = []; this.curl = 0; this.t = 0;
    this.showTwist = Math.PI / 2; // 보여줄 때 등딱지(카드 면)가 카메라를 향하게
  }

  update(dt, mode = 'hang', intensity = 1) {
    this.t += dt; this.uni.uT.value += dt;
    const target = (mode === 'hang' ? 1.0 : mode === 'water' ? 0.6 : 0.25) * intensity;
    this.uni.uFlail.value += (target - this.uni.uFlail.value) * Math.min(1, dt * 4);
    this.curl = Math.abs(Math.sin(this.t * 2));
    this.root.updateMatrixWorld(true);
  }
  dispose() { this.scene.remove(this.root); }
}
