import * as THREE from 'three';

// GPU 높이장(heightfield) 파동 시뮬레이션. R = 높이, G = 속도.
// 찌·줄·기포·물보라가 drop()으로 파동을 넣으면 실제로 퍼지고 벽에서 반사된다.
const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const STEP = `precision highp float; varying vec2 vUv;
uniform sampler2D tPrev; uniform vec2 texel; uniform float damping;
void main(){
  vec4 c = texture2D(tPrev, vUv);
  float avg = ( texture2D(tPrev, vUv + vec2(texel.x,0.)).r + texture2D(tPrev, vUv - vec2(texel.x,0.)).r
              + texture2D(tPrev, vUv + vec2(0.,texel.y)).r + texture2D(tPrev, vUv - vec2(0.,texel.y)).r ) * 0.25;
  c.g += (avg - c.r) * 1.92;
  c.g *= damping;
  c.r += c.g;
  c.r *= 0.9992;
  gl_FragColor = c;
}`;

const DROP = `precision highp float; varying vec2 vUv;
uniform sampler2D tPrev; uniform vec4 drops[16]; uniform int count; uniform float aspect;
void main(){
  vec4 c = texture2D(tPrev, vUv);
  for (int i = 0; i < 16; i++) {
    if (i >= count) break;
    vec4 d = drops[i];               // xy = uv, z = 반지름(uv), w = 세기
    vec2 dv = vUv - d.xy;
    float r = length(dv) / max(d.z, 1e-4);
    float k = max(0.0, 1.0 - r);
    c.r += (0.5 - cos(k * 3.14159265) * 0.5) * d.w;
  }
  gl_FragColor = c;
}`;

export class RippleSim {
  #rts; #cur = 0; #quad; #scene; #cam; #stepMat; #dropMat; #queue = [];
  constructor(renderer, region) {
    this.renderer = renderer;
    this.region = region;
    const res = region.res;
    const opts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
    this.#rts = [new THREE.WebGLRenderTarget(res, res, opts), new THREE.WebGLRenderTarget(res, res, opts)];
    this.#stepMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: STEP,
      uniforms: { tPrev: { value: null }, texel: { value: new THREE.Vector2(1 / res, 1 / res) }, damping: { value: 0.986 } } });
    const drops = []; for (let i = 0; i < 16; i++) drops.push(new THREE.Vector4());
    this.#dropMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: DROP,
      uniforms: { tPrev: { value: null }, drops: { value: drops }, count: { value: 0 }, aspect: { value: 1 } } });
    this.#quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.#stepMat);
    this.#scene = new THREE.Scene(); this.#scene.add(this.#quad);
    this.#cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    for (const rt of this.#rts) { renderer.setRenderTarget(rt); renderer.clear(); }
    renderer.setRenderTarget(null);
  }
  // 낚시 자리를 옮기면 파동 계산 영역도 그 앞으로 이동
  setCenter(x) {
    this.region.minX = x - this.region.size / 2;
    for (const rt of this.#rts) { this.renderer.setRenderTarget(rt); this.renderer.clear(); }
    this.renderer.setRenderTarget(null); this.#queue.length = 0;
  }
  get texture() { return this.#rts[this.#cur].texture; }

  // 세계 좌표(x,z)에 파동 추가. radius(m), strength(높이 단위)
  drop(x, z, radius, strength) {
    const r = this.region;
    const u = (x - r.minX) / r.size, v = 1 - (z - r.minZ) / r.size;
    if (u < -0.05 || u > 1.05 || v < -0.05 || v > 1.05) return;
    if (this.#queue.length >= 64) return;
    this.#queue.push([u, v, radius / r.size, strength]);
  }

  #pass(mat) {
    const src = this.#rts[this.#cur], dst = this.#rts[1 - this.#cur];
    mat.uniforms.tPrev.value = src.texture;
    this.#quad.material = mat;
    this.renderer.setRenderTarget(dst);
    this.renderer.render(this.#scene, this.#cam);
    this.#cur = 1 - this.#cur;
  }

  update(steps = 2) {
    const prevAuto = this.renderer.autoClear; this.renderer.autoClear = false;
    while (this.#queue.length) {
      const batch = this.#queue.splice(0, 16);
      const u = this.#dropMat.uniforms;
      batch.forEach((d, i) => u.drops.value[i].set(d[0], d[1], d[2], d[3]));
      u.count.value = batch.length;
      this.#pass(this.#dropMat);
    }
    for (let i = 0; i < steps; i++) this.#pass(this.#stepMat);
    this.renderer.setRenderTarget(null);
    this.renderer.autoClear = prevAuto;
  }
}
