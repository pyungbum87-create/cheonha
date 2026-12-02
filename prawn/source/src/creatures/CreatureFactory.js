import * as THREE from 'three';
import { Shrimp } from './Shrimp.js';
import { Crab } from './Crab.js';
import { Eel } from './Eel.js';
import prawnUrl from '../tex/prawn.webp';
import prawnData from '../tex/prawn.json';
import { PHOTO_EXTRA } from './photos.js';
import clawPrawn from '../tex/claw_prawn.webp';
import clawCray from '../tex/claw_cray.webp';
import clawLob from '../tex/claw_lob.webp';
const CLAW = { prawn: clawPrawn, crayfish: clawCray, lobster: clawLob };
function clawTex(sp) { const t = tex(CLAW[sp]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); return t; }

// 어종별 생물 생성 (팩토리). 사진 텍스처는 한 번만 불러와 공유.
const loader = new THREE.TextureLoader();
const cache = {};
function tex(url) {
  if (!cache[url]) { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cache[url] = t; }
  return cache[url];
}
function photoMat(url) {
  // 젖은 외골격: 플라스틱처럼 번들거리지 않게 광택 층을 얇게 (지피티 시작값 roughness 0.25~0.4, clearcoat 0.2~0.4)
  return new THREE.MeshPhysicalMaterial({ map: tex(url), roughness: 0.4, clearcoat: 0.32, clearcoatRoughness: 0.18, side: THREE.DoubleSide });
}
let prawnMat = null;

export function createCreature(scene, species, { length, tag = null, lite = false, male = true } = {}) {
  if (species === 'prawn') {
    prawnMat = prawnMat || photoMat(prawnUrl);
    // 기준점: [모델 x ÷ 몸길이, 사진 x(px)] — 꼬리 끝, 두흉갑 뒤, 눈, 이마뿔 끝
    return new Shrimp(scene, { length, tag, lite, male, kind: 'prawn',
      photo: { material: prawnMat, data: prawnData, kY: 870, anchors: [[-0.95, 30], [-0.35, 600], [0.02, 873], [0.24, 1078]] }, clawMap: clawTex('prawn') });
  }
  if (species === 'crayfish' || species === 'lobster') {
    const P = PHOTO_EXTRA[species];
    const photo = P ? { material: (P.mat = P.mat || photoMat(P.url)), data: P.data, kY: P.kY, anchors: P.anchors } : null;
    return new Shrimp(scene, { length, tag, lite, male: true, kind: species, photo, clawMap: clawTex(species) });
  }
  if (species === 'crab') return new Crab(scene, { length, tag });
  if (species === 'eel') { const P = PHOTO_EXTRA.eel; return new Eel(scene, { length, tag, photo: P ? { tex: tex(P.url), ...P.map } : null }); }
  throw new Error('unknown species ' + species);
}
