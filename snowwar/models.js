// Kenney Holiday Kit (CC0) loader and builders
import * as THREE from 'three';
import { GLTFLoader } from './jsm/loaders/GLTFLoader.js?v=170';

const NAMES = ['cabin-wall', 'cabin-window-a', 'cabin-window-b', 'cabin-doorway', 'cabin-corner', 'cabin-roof-snow', 'cabin-roof-snow-point', 'cabin-roof-snow-chimney', 'cabin-wall-wreath', 'cabin-wall-roof', 'tree-snow-a', 'tree-snow-b', 'tree-snow-c', 'tree-decorated-snow', 'present-a-cube', 'present-b-cube', 'present-a-rectangle', 'present-b-rectangle', 'present-a-round', 'snowman', 'snowman-hat', 'lantern', 'reindeer', 'snow-pile', 'rocks-large', 'rocks-medium', 'cabin-fence', 'sled', 'bench', 'lights-colored', 'wreath-decorated', 'candy-cane-red', 'snow-flat-large'];
export const LIB = {};
export async function loadModels(onProgress) {
  const loader = new GLTFLoader();
  let done = 0;
  await Promise.all(NAMES.map(n => new Promise(res => {
    loader.load(`models/${n}.json?v=1`, g => { LIB[n] = g.scene; g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material && o.material.map) o.material.map.colorSpace = THREE.SRGBColorSpace; } }); done++; onProgress && onProgress(done / NAMES.length); res(); },
      undefined, () => { done++; onProgress && onProgress(done / NAMES.length); res(); });
  })));
  return LIB;
}
export function inst(name, scale = 1) { const src = LIB[name]; if (!src) return new THREE.Group(); const o = src.clone(true); o.scale.setScalar(scale); return o; }

// a 2x2 cabin; local +z is the front (door). Returned group is in "cell" units (1 cell = 1), scale it outside.
export function buildCabin(variant = 0) {
  const g = new THREE.Group();
  const put = (name, x, y, z, ry = 0) => { const o = inst(name); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const cells = [-0.5, 0.5];
  // front (+z edge at z=1): doorway + window/wreath
  put('cabin-doorway', -0.5, 0, 0.5, 0);
  put(variant % 2 ? 'cabin-wall-wreath' : 'cabin-window-a', 0.5, 0, 0.5, 0);
  // back (-z edge)
  for (const x of cells) put(x < 0 ? 'cabin-wall' : 'cabin-window-b', x, 0, -0.5, Math.PI);
  // sides
  for (const z of cells) { put(z > 0 ? 'cabin-window-a' : 'cabin-wall', 0.5, 0, z, Math.PI / 2); put(z > 0 ? 'cabin-window-b' : 'cabin-wall', -0.5, 0, z, -Math.PI / 2); }
  // corners
  [[-0.5, 0.5, 0], [0.5, 0.5, Math.PI / 2], [0.5, -0.5, Math.PI], [-0.5, -0.5, -Math.PI / 2]].forEach(([x, z, r]) => put('cabin-corner', x, 0, z, r));
  // gables (half triangles, mirrored)
  for (const [z, r] of [[0.5, 0], [-0.5, Math.PI]]) { put('cabin-wall-roof', 0.5 * (r ? -1 : 1), 1, z, r); const m = put('cabin-wall-roof', -0.5 * (r ? -1 : 1), 1, z, r); m.scale.x = -1; }
  // roof: slope pieces, ridge along z at x=0
  for (const z of cells) { put(z < 0 && variant % 2 === 0 ? 'cabin-roof-snow-chimney' : 'cabin-roof-snow', 0.5, 1, z, 0); put('cabin-roof-snow', -0.5, 1, z, Math.PI); }
  return g;
}
