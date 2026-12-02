import * as THREE from 'three';

// 렌더 파이프라인
// 1) 거울 카메라로 수면 위 장면을 반사 텍스처에 그림 (평면 반사)
// 2) 물을 뺀 장면을 색+깊이 텍스처로 그림
// 3) 화면에 장면을 복사(깊이 복원)한 뒤, 물 셰이더가 굴절·반사·탁도(Beer–Lambert)를 합성

const COPY_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const COPY_FRAG = `
#include <common>
varying vec2 vUv; uniform sampler2D tColor; uniform sampler2D tDepth; uniform float vignette; uniform float flash;
void main(){
  vec4 c = texture2D(tColor, vUv);
  float d = texture2D(tDepth, vUv).x;
  gl_FragColor = vec4(c.rgb + flash, 1.0);
  gl_FragDepth = d;
}`;

const WATER_VERT = `
varying vec3 vWorld; varying vec4 vClip; varying vec3 vView;
#include <clipping_planes_pars_vertex>
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vec4 mv = viewMatrix * w;
  vView = mv.xyz;
  vec4 mvPosition = mv;
  vClip = projectionMatrix * mv;
  gl_Position = vClip;
  #include <clipping_planes_vertex>
}`;

const WATER_FRAG = `
#include <common>
#include <packing>
#include <clipping_planes_pars_fragment>
varying vec3 vWorld; varying vec4 vClip; varying vec3 vView;
uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tReflect; uniform sampler2D tRipple;
uniform mat4 reflectMatrix; uniform vec4 region; uniform float time; uniform float sigma; uniform vec3 murk;
uniform float cameraNear; uniform float cameraFar; uniform vec3 airstones[3]; uniform vec3 camPos;
uniform float rippleScale; uniform vec2 rippleTexel;
uniform vec3 tubes[12]; uniform float tubeHalf; uniform float reflDim; uniform float specGain; uniform float specAA; uniform float specTilt; uniform float reflGain;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }

// 잔물결 높이 (위치마다 다른 패턴: 두 방향 스크롤 + 산소기 주변 난류)
float detailH(vec2 p, out float turb, out float foam){
  turb = 0.0; foam = 0.0; float h0b = 0.0;
  for (int i = 0; i < 3; i++){
    vec2 a = airstones[i].xy; float d = length(p - a);
    float t = exp(-d * d / 0.09);
    turb += t;
    // 끓어오름: 상승류가 만든 낮은 융기(중심이 천천히 흔들림) + 그 위의 빠른 끓는 요철
    vec2 c = a + (vec2(noise(vec2(time * 0.7, float(i) * 3.1)), noise(vec2(float(i) * 5.3, time * 0.6))) - 0.5) * 0.05;
    float dc = length(p - c);
    float b = exp(-dc * dc / 0.012);
    foam += b;
    h0b += b * (1.1 + 1.4 * fbm(p * 13.0 + vec2(time * 1.9, -time * 1.6) + float(i) * 7.0));
  }
  float h = fbm(p * 3.1 + vec2(time * 0.05, time * 0.032)) * 0.5
          + fbm(p * 7.3 - vec2(time * 0.09, -time * 0.06)) * 0.28
          + fbm(p * 19.0 + vec2(-time * 0.21, time * 0.17)) * 0.08;
  h += turb * fbm(p * 9.0 + vec2(time * 0.9, time * 0.6)) * 0.4 + h0b * 0.9;
  return h;
}

void main(){
  #include <clipping_planes_fragment>
  vec2 p = vWorld.xz;
  // 1. 파동 시뮬레이션 법선
  vec2 ruv = vec2((p.x - region.x) / region.z, 1.0 - (p.y - region.y) / region.z);
  vec3 n = vec3(0.0, 1.0, 0.0);
  float inRegion = step(0.002, ruv.x) * step(ruv.x, 0.998) * step(0.002, ruv.y) * step(ruv.y, 0.998);
  if (inRegion > 0.5) {
    float hl = texture2D(tRipple, ruv - vec2(rippleTexel.x, 0.)).r, hr = texture2D(tRipple, ruv + vec2(rippleTexel.x, 0.)).r;
    float hd = texture2D(tRipple, ruv - vec2(0., rippleTexel.y)).r, hu = texture2D(tRipple, ruv + vec2(0., rippleTexel.y)).r;
    n.x += (hl - hr) * rippleScale; n.z += (hu - hd) * rippleScale;
  }
  // 2. 잔물결 법선 (유한 차분)
  float turb, foam, t2, f2;
  float e = 0.004;
  float h0 = detailH(p, turb, foam);
  float hx = detailH(p + vec2(e, 0.0), t2, f2);
  float hz = detailH(p + vec2(0.0, e), t2, f2);
  float amp = 0.02 + turb * 0.012;
  n.x -= (hx - h0) / e * amp; n.z -= (hz - h0) / e * amp;
  n = normalize(n);

  vec3 V = normalize(camPos - vWorld);
  float dist = length(camPos - vWorld);
  float cosT = clamp(dot(n, V), 0.0, 1.0);
  float fres = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);

  // 3. 반사 (평면 반사 + 법선 왜곡)
  vec4 rc = reflectMatrix * vec4(vWorld, 1.0);
  vec2 ruv2 = rc.xy / rc.w + n.xz * 0.07 / (0.4 + dist * 0.25);
  // 수면 미세 거칠기: 멀수록 반사가 번짐 (5탭)
  float rough = 0.0012 + dist * 0.0012;
  vec3 refl = texture2D(tReflect, ruv2).rgb * 0.4
    + (texture2D(tReflect, ruv2 + vec2(rough, 0.0)).rgb + texture2D(tReflect, ruv2 - vec2(rough, 0.0)).rgb
     + texture2D(tReflect, ruv2 + vec2(0.0, rough * 1.6)).rgb + texture2D(tReflect, ruv2 - vec2(0.0, rough * 1.6)).rgb) * 0.15;
  // 밝은 조명은 남기고 어두운 벽 반사는 눌러 대비를 키움
  float lum = dot(refl, vec3(0.3, 0.59, 0.11));
  refl *= mix(reflDim, 1.0, smoothstep(0.9, 2.5, lum)) * reflGain;
  // 형광등 선광원 스펙큘러: 반사 광선에 가장 가까운 튜브 위 점 → GGX 근사 하이라이트 (물결에 따라 깨지며 반짝임)
  // 평면 반사(텍스처)와 같은 정도로만 노멀을 기울여 하이라이트가 형광등 반사선 주변에만 생기게 하고,
  // 픽셀 안의 노멀 변화(분산)만큼 거칠기를 키워 반짝임 깨짐·흰 얼룩(에일리어싱)을 막는다 (Specular AA)
  vec3 ns = normalize(vec3(n.x * specTilt, 1.0, n.z * specTilt));
  vec3 Rv = reflect(-V, ns); vec3 spec = vec3(0.0);
  vec3 ndx = dFdx(ns), ndy = dFdy(ns);
  float a2 = 0.00017 + specAA * min(0.5 * (dot(ndx, ndx) + dot(ndy, ndy)), 0.02) + foam * 0.0004;
  float ex = 2.0 / a2 - 2.0; float en = sqrt(0.00017 / a2);
  if (specGain > 0.001) for (int i = 0; i < 12; i++) {
    vec3 A = tubes[i] - vec3(tubeHalf, 0.0, 0.0), B = tubes[i] + vec3(tubeHalf, 0.0, 0.0);
    vec3 L0 = A - vWorld, Ld = B - A;
    float t = clamp((dot(Rv, L0) * dot(Rv, Ld) - dot(L0, Ld)) / max(dot(Ld, Ld) - pow(dot(Rv, Ld), 2.0), 1e-4), 0.0, 1.0);
    vec3 L = normalize(L0 + Ld * t);
    float d = max(dot(Rv, L), 0.0);
    spec += vec3(1.0, 1.0, 0.97) * pow(d, ex) * en * 1.6 * specGain;
  }
  spec = min(spec, vec3(3.0));

  // 4. 굴절 + 탁도
  vec2 suv = vClip.xy / vClip.w * 0.5 + 0.5;
  float fragViewZ = vView.z;
  vec2 duv = suv + n.xz * 0.03 / (0.5 + dist);
  float dS = texture2D(tDepth, duv).x;
  float sceneZ = perspectiveDepthToViewZ(dS, cameraNear, cameraFar);
  if (sceneZ > fragViewZ) { duv = suv; dS = texture2D(tDepth, suv).x; sceneZ = perspectiveDepthToViewZ(dS, cameraNear, cameraFar); }
  vec3 under = texture2D(tScene, duv).rgb;
  float rayK = length(vView) / max(-vView.z, 1e-3);
  float path = max(0.0, (fragViewZ - sceneZ)) * rayK;
  // 굴절(스넬 법칙): 물속 광선은 더 수직으로 꺾이므로 실제 수중 경로는 더 짧다
  float cosI = max(cosT, 0.05); float sinT2 = (1.0 - cosI * cosI) / 1.77; float cosTr = sqrt(max(0.0, 1.0 - sinT2));
  path *= cosI / cosTr;
  // 빛이 수면에서 바닥까지 내려갔다 돌아오는 길도 감쇠 (깊은 물체는 더 어둡게)
  float T = exp(-sigma * path);
  vec3 refr = under * T + murk * (1.0 - T);

  vec3 col = mix(refr, refl, fres) + spec * mix(0.25, 1.0, fres);
  gl_FragColor = vec4(col, 1.0);
}`;

const BRIGHT = `varying vec2 vUv; uniform sampler2D tIn; uniform float thr;
void main(){ vec3 c = texture2D(tIn, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(thr, thr * 2.0, l), 1.0); }`;
const BLUR = `varying vec2 vUv; uniform sampler2D tIn; uniform vec2 dir;
void main(){ vec3 c = texture2D(tIn, vUv).rgb * 0.227;
  c += (texture2D(tIn, vUv + dir * 1.38).rgb + texture2D(tIn, vUv - dir * 1.38).rgb) * 0.316;
  c += (texture2D(tIn, vUv + dir * 3.23).rgb + texture2D(tIn, vUv - dir * 3.23).rgb) * 0.07; gl_FragColor = vec4(c, 1.0); }`;
const FINAL = `#include <common>
varying vec2 vUv; uniform sampler2D tIn; uniform sampler2D tBloom; uniform sampler2D tBloom2; uniform float strength; uniform float vignette; uniform float time; uniform float grain;
void main(){
  vec3 c = texture2D(tIn, vUv).rgb + (texture2D(tBloom, vUv).rgb * 0.6 + texture2D(tBloom2, vUv).rgb * 0.4) * strength;
  vec2 q = vUv - 0.5; c *= 1.0 - vignette * dot(q, q) * 1.6;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // 아주 약한 필름 그레인 (화면 밝기 기준)
  float g = fract(sin(dot(vUv * vec2(1213.1, 717.7) + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor.rgb += g * grain;
}`;

export class WaterRenderer {
  constructor(renderer, scene, camera, tank, ripple, airstones) {
    this.renderer = renderer; this.scene = scene; this.camera = camera; this.ripple = ripple;
    this.reflectScale = 0.5;
    const hf = { type: THREE.HalfFloatType, format: THREE.RGBAFormat };
    this.sceneRT = new THREE.WebGLRenderTarget(4, 4, { ...hf, samples: 4 });
    this.sceneRT.depthTexture = new THREE.DepthTexture(4, 4);
    this.sceneRT.depthTexture.type = THREE.UnsignedIntType;
    this.reflectRT = new THREE.WebGLRenderTarget(4, 4, { ...hf, samples: 2 });
    this.mirrorCam = new THREE.PerspectiveCamera();
    this.reflectMatrix = new THREE.Matrix4();
    this.clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.002);

    // 물 메시 (수조 전체)
    const w = tank.maxX - tank.minX, d = tank.maxZ - tank.minZ;
    const geo = new THREE.PlaneGeometry(w, d, 1, 1); geo.rotateX(-Math.PI / 2);
    geo.translate((tank.maxX + tank.minX) / 2, 0, (tank.maxZ + tank.minZ) / 2);
    const reg = ripple.region;
    this.waterMat = new THREE.ShaderMaterial({
      vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, clipping: true,
      uniforms: {
        tScene: { value: this.sceneRT.texture }, tDepth: { value: this.sceneRT.depthTexture },
        tReflect: { value: this.reflectRT.texture }, tRipple: { value: null },
        reflectMatrix: { value: this.reflectMatrix },
        region: { value: new THREE.Vector4(reg.minX, reg.minZ, reg.size, reg.size) },
        rippleTexel: { value: new THREE.Vector2(1 / reg.res, 1 / reg.res) }, rippleScale: { value: 26 },
        time: { value: 0 }, sigma: { value: 5 }, murk: { value: new THREE.Color(0.03, 0.045, 0.03) },
        cameraNear: { value: camera.near }, cameraFar: { value: camera.far },
        airstones: { value: airstones.map((a) => new THREE.Vector3(a.x, a.z, 0)) },
        camPos: { value: new THREE.Vector3() },
        tubes: { value: Array.from({ length: 12 }, () => new THREE.Vector3(0, 99, 0)) }, tubeHalf: { value: 0.6 }, reflDim: { value: 0.62 }, specGain: { value: 0.0 }, specAA: { value: 0.0 }, specTilt: { value: 0.25 }, reflGain: { value: 1 },
      },
    });
    this.waterMat.toneMapped = false;
    this.water = new THREE.Mesh(geo, this.waterMat);
    this.water.frustumCulled = false;

    this.copyMat = new THREE.ShaderMaterial({ vertexShader: COPY_VERT, fragmentShader: COPY_FRAG,
      depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth,
      uniforms: { tColor: { value: this.sceneRT.texture }, tDepth: { value: this.sceneRT.depthTexture }, vignette: { value: 0.55 }, flash: { value: 0 } } });
    this.copyMat.toneMapped = false;
    // 후처리: HDR 장면 → ¼ 해상도 밝은 부분 블룸 → 톤매핑·비네트·그레인 합성
    this.postRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true });
    const lin = { type: THREE.HalfFloatType, depthBuffer: false };
    this.bloomA = new THREE.WebGLRenderTarget(4, 4, lin); this.bloomB = new THREE.WebGLRenderTarget(4, 4, lin);
    this.bloomC = new THREE.WebGLRenderTarget(4, 4, lin); this.bloomD = new THREE.WebGLRenderTarget(4, 4, lin);
    const mk = (frag, uniforms, toneMapped = false) => { const m = new THREE.ShaderMaterial({ vertexShader: COPY_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false }); m.toneMapped = toneMapped; return m; };
    this.brightMat = mk(BRIGHT, { tIn: { value: null }, thr: { value: 1.25 } });
    this.blurMat = mk(BLUR, { tIn: { value: null }, dir: { value: new THREE.Vector2() } });
    this.finalMat = mk(FINAL, { tIn: { value: this.postRT.texture }, tBloom: { value: this.bloomB.texture }, tBloom2: { value: this.bloomD.texture }, strength: { value: 0.16 }, vignette: { value: 0.22 }, time: { value: 0 }, grain: { value: 0.012 } }, true);
    this.fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.fsQuad.frustumCulled = false;
    this.fsScene = new THREE.Scene(); this.fsScene.add(this.fsQuad); this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.copyMat);
    quad.frustumCulled = false; quad.renderOrder = -10;
    this.water.renderOrder = 0;
    this.post = new THREE.Scene(); this.post.add(quad); this.post.add(this.water);
  }

  // 물 메시 다음에 그려야 하는 수면 위 효과(거품막 등)
  addSurface(obj) { obj.renderOrder = Math.max(obj.renderOrder, 1); this.post.add(obj); }

  setTubes(list, half) { list.slice(0, 12).forEach((p, i) => this.waterMat.uniforms.tubes.value[i].copy(p)); this.waterMat.uniforms.tubeHalf.value = half; }

  #pass(mat, target) { this.fsQuad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.fsScene, this.fsCam); }

  setSize(w, h) {
    this.postRT.setSize(w, h);
    const bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2);
    this.bloomA.setSize(bw, bh); this.bloomB.setSize(bw, bh); this.bloomC.setSize(bw >> 1, bh >> 1); this.bloomD.setSize(bw >> 1, bh >> 1);
    this.bw = bw; this.bh = bh;
    this.sceneRT.setSize(w, h);
    this.reflectRT.setSize(Math.max(2, Math.floor(w * this.reflectScale)), Math.max(2, Math.floor(h * this.reflectScale)));
  }

  setMurk(sigma) { this.waterMat.uniforms.sigma.value = sigma; }

  #updateMirror() {
    const cam = this.camera, mc = this.mirrorCam;
    const cp = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld);
    const look = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(cp);
    mc.position.set(cp.x, -cp.y, cp.z);
    mc.up.set(0, 1, 0).applyMatrix4(rot); mc.up.y = -mc.up.y;
    mc.lookAt(look.x, -look.y, look.z);
    mc.near = cam.near; mc.far = cam.far;
    mc.updateMatrixWorld();
    mc.projectionMatrix.copy(cam.projectionMatrix);
    this.reflectMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.reflectMatrix.multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
  }

  render(time, hideInReflection = []) {
    const r = this.renderer;
    const u = this.waterMat.uniforms;
    u.time.value = time; u.tRipple.value = this.ripple.texture;
    const rg = this.ripple.region; u.region.value.set(rg.minX, rg.minZ, rg.size, rg.size);
    u.camPos.value.setFromMatrixPosition(this.camera.matrixWorld);
    u.cameraNear.value = this.camera.near; u.cameraFar.value = this.camera.far;

    // 1. 반사
    this.#updateMirror();
    const hidden = hideInReflection.filter((o) => o.visible);
    hidden.forEach((o) => (o.visible = false));
    r.clippingPlanes = [this.clipPlane];
    r.setRenderTarget(this.reflectRT); r.clear();
    r.render(this.scene, this.mirrorCam);
    r.clippingPlanes = [];
    hidden.forEach((o) => (o.visible = true));

    // 2. 장면 (물 제외)
    r.setRenderTarget(this.sceneRT); r.clear();
    r.render(this.scene, this.camera);

    // 3. 화면 합성
    r.setRenderTarget(this.postRT); r.clear();
    r.render(this.post, this.camera);
    // 4. 블룸 (¼ → ⅛ 해상도) + 최종 합성
    this.brightMat.uniforms.tIn.value = this.postRT.texture; this.#pass(this.brightMat, this.bloomA);
    const B = this.blurMat.uniforms;
    B.tIn.value = this.bloomA.texture; B.dir.value.set(1 / this.bw, 0); this.#pass(this.blurMat, this.bloomB);
    B.tIn.value = this.bloomB.texture; B.dir.value.set(0, 1 / this.bh); this.#pass(this.blurMat, this.bloomA);
    B.tIn.value = this.bloomA.texture; B.dir.value.set(2 / this.bw, 0); this.#pass(this.blurMat, this.bloomC);
    B.tIn.value = this.bloomC.texture; B.dir.value.set(0, 2 / this.bh); this.#pass(this.blurMat, this.bloomD);
    // bloomB 자리에 ¼ 결과를 다시 둠
    B.tIn.value = this.bloomA.texture; B.dir.value.set(0, 0); this.#pass(this.blurMat, this.bloomB);
    this.finalMat.uniforms.time.value = time % 10;
    this.#pass(this.finalMat, null);
  }
}
