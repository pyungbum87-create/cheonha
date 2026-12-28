// [gl_anim.js] WebGL 준비와 병사 동작(애니메이션) 시트 불러오기·고르기 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
function initGL() {
  const opt = { alpha: true, antialias: false, premultipliedAlpha: true }; gl = glC.getContext("webgl2", opt); AtlasFit.exact = !!gl; /* 2026-12-28 최적화: WebGL2면 그림 묶음 높이를 2배씩이 아니라 쓴 만큼만 잡는다 */
  if (gl) ext = { vertexAttribDivisorANGLE: (a, d) => gl.vertexAttribDivisor(a, d), drawArraysInstancedANGLE: (m, f, c, n) => gl.drawArraysInstanced(m, f, c, n) };
  else { gl = glC.getContext("webgl", opt); if (!gl) return false; ext = gl.getExtension("ANGLE_instanced_arrays"); if (!ext) return false; }
  const vs = `attribute vec2 aQ; attribute vec4 i0; attribute vec4 i1; attribute vec4 i2; attribute vec4 i3; uniform vec2 uRes;
  varying vec2 vUv; varying vec4 vC; varying float vF; varying float vM;
  void main(){ vM=i2.w; vec2 l=(aQ-0.5)*i0.zw; float c=cos(i2.x), s=sin(i2.x); l=vec2(l.x*c-l.y*s, l.x*s+l.y*c); vec2 p=i0.xy+l;
    gl_Position=vec4(p.x/uRes.x*2.0-1.0,1.0-p.y/uRes.y*2.0,0.0,1.0); vUv=mix(i1.xy,i1.zw,aQ); vC=vec4(i3.rgb,i2.z); vF=i2.y; }`;
  const fs = `precision mediump float; uniform sampler2D uTex; uniform sampler2D uMask; varying vec2 vUv; varying vec4 vC; varying float vF; varying float vM;
  void main(){ vec4 t=texture2D(uTex,vUv); vec3 c;
    if (vM > 0.5) { float m=texture2D(uMask,vUv).r; float l=dot(t.rgb,vec3(0.3,0.59,0.11)); c=mix(t.rgb, l*vC.rgb*1.75, m*step(0.01,t.a)); c=mix(c, c*vC.rgb*1.6, 0.22); c*=(vM>1.5?0.55:1.0); }
    else c=t.rgb*vC.rgb;
    c=mix(c,vec3(1.0,0.92,0.76)*t.a,vF); gl_FragColor=vec4(c,t.a)*vC.a; }`;
  const sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog); gl.useProgram(prog);
  for (const a of ["aQ", "i0", "i1", "i2", "i3"]) A[a] = gl.getAttribLocation(prog, a); for (const u of ["uRes", "uTex", "uMask"]) U[u] = gl.getUniformLocation(prog, u);
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(A.aQ); gl.vertexAttribPointer(A.aQ, 2, gl.FLOAT, false, 0, 0);
  ibuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, MAXI * FL * 4, gl.DYNAMIC_DRAW);
  ["i0", "i1", "i2", "i3"].forEach((a, k) => { gl.enableVertexAttribArray(A[a]); gl.vertexAttribPointer(A[a], 4, gl.FLOAT, false, FL * 4, k * 16); ext.vertexAttribDivisorANGLE(A[a], 1); });
  buildAtlas(); texA = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ATL); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  texM = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texM); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, MSK); gl.generateMipmap(gl.TEXTURE_2D); freeAtlasCanvas();
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(U.uTex, 0); gl.uniform1i(U.uMask, 1); gl.enable(gl.BLEND); return true;
}
// 런팟 연속 동작 (anim/<인물>.webp + .json) — 판에 나오는 인물만 불러와 아틀라스에 추가
let ANIMX = null; fetch("anim/index.json").then(r => r.ok ? r.json() : null).then(v => { if (v) ANIMX = v; }).catch(() => {}); // 준비된 인물 목록 (없는 파일 요청 안 함)
const ANM = {}, ADUR = { atk: 0.25, atk2: 0.25, atk3: 0.3, musou: 0.45, counter: 0.32, hurt: 0.2, down: 0.55, cheer: 0.6, taunt: 0.6, command: 0.6, sweep: 0.35, strike: 0.3, roll2: 0.11, roll3: 0.11, wind: 0.4, chop: 0.25, slam: 0.3 };
const ANIM_WAIT = { p: null };
function animLoad(list) { const need = [...new Set(list)].filter(c => c && !ANM[c]); if (!need.length) return ANIM_WAIT.p || Promise.resolve(); /* 이미 받는 중이면 그 끝을 기다림 (미리 불러 두기와 겹칠 때) */
  need.forEach(c => ANM[c] = { clips: null });
  return ANIM_WAIT.p = Promise.all(need.map(c => Promise.all([fetch("anim/" + c + ".json").then(r => r.ok ? r.json() : null).catch(() => null), new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "anim/" + c + ".webp"; })]).then(([m, im]) => {
    if (!m || !im) return; for (const nm in m) m[nm].f.forEach((r, k) => { SPR["A:" + c + ":" + nm + ":" + k] = new SheetCell(im, r); /* 2026-12-06 끊김: 프레임마다 캔버스를 만들던 것(1,162개) → 시트 칸 정보만 */ }); if (HeroArt.has(c)) HeroArt.still(c, m); ANM[c].clips = m; })))
    .then(() => { try { reAtlas(); } catch (e) { console.warn("anim atlas", e); } }); }
function reAtlas() { if (!gl || !texA) return; buildAtlas(); const mx = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if (ATL.height > mx) { for (const k in SPR) if (k.startsWith("A:")) delete SPR[k]; for (const c in ANM) ANM[c].clips = null; buildAtlas(); } // 너무 크면 연속 동작 포기(정지 그림으로)
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ATL); gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texM); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, MSK); gl.generateMipmap(gl.TEXTURE_2D); freeAtlasCanvas(); gl.activeTexture(gl.TEXTURE0); }
// 출시 기준 인물 크기(월드 단위, 모든 모드 공통): 병사 26 = 1.0 · 정예 1.1 · 동료 1.2 · 주인공 1.3 · 덩치 1.4 · 두목 1.45 · 말 탄 장수 1.75
const TT1 = [1, 1, 1];
function namedH(S) { return (S.officer ? S.officer.scale : 1) * namedH0(S); }
function compTier(lv) { return lv >= 7 ? 2 : lv >= 4 ? 1 : 0; } /* 장수 성장 외형: 1~3 기본 · 4~6 숙련 · 7~10 명장 */
const GSK = { "강철운": "gkang", "한태산": "ghan", "백서린": "gbaek", "윤천익": "gyun", "진무현": "gjin" }, GSP = { gcheol: "_slam", gmuk: "_sweep", gwi: "_strike" }; /* 이름 있는 장수 전용 그림 */
window.__rg = () => ({ SoldierPose, GSK, REG, ANM, cam, BGM, SFX, applyDmg, atl: typeof ATL !== "undefined" && ATL ? [ATL.width, ATL.height, ATL.used] : null }); /* 시험용 */
function gSkin(S) { const k = S.compRef ? S.compRef.look || GSK[S.compRef.name] : S.skin && S.skin[0] === "g" ? S.skin : null; return k && REG["ch_" + k] ? k : null; }
function namedH0(S) { const gk = gSkin(S); if (gk) return (gk === "gyun" ? 42 : gk === "gcheol" || gk === "gmuk" || gk === "gwi" || HeroArt.has(gk) ? 38 : S.boss ? 35 /* 체형 그림을 쓴 적장도 조금 크게 */ : S.compRef && gk === "gjin" ? 33 : 32) * (S.compRef ? [1, 1.04, 1.07][compTier(S.compRef.lv || 1)] : 1);
  return S.hero ? (HeroArt.mine(W && W.def) ? 38 : 34) : S.compRef ? 31 * [1, 1.04, 1.07][compTier(S.compRef.lv || 1)] : S.skin === "wolf" || S.skin === "nk" ? 46 : S.skin === "chief" ? 38 : S.big ? 36 : 29; }
// 자세 바뀜 추적: 이전 자세 → 지금 자세 영상을 정해진 시간에 재생, 동작이 끝나면 기본자세로 돌아오는 영상(0.2초)
function animPick(i, ac, suf, moving, dn, dist, HW, now, dyingP) { const A = ANM[ac], C = A && A.clips; if (!C) return null;
  const bk = ac === "wolf" || ac === "nk" ? ac + "_wSE" : ac, act = suf && !/^_w(S|E|NE|N)$/.test(suf) ? ac + suf : null, st = ANIM.ps || (ANIM.ps = new Map());
  let e = st.get(i); if (!e || e.g !== ANIM.gen[i]) { e = { k: null, t0: now, prev: null, g: ANIM.gen[i] }; st.set(i, e); }
  if (act !== e.k) { e.prev = e.k; e.k = act; e.t0 = now; }
  const fp = (nm, p) => { const c = C[nm]; if (!c) return null; return { c: ac, nm, k: Math.max(0, Math.min(c.n - 1, Math.floor(p * c.n))), m: c }; }, el = (now - e.t0) / 1000;
  if (act) { const sk = suf.slice(1), dur = ADUR[sk] || 0.3, p = sk === "down" && dyingP !== undefined ? Math.min(1, dyingP * 2.2) : el / dur;
    return (e.prev && fp(e.prev + ">" + act, p)) || fp(bk + ">" + act, p) || fp((sk === "roll3" ? ac + "_roll2" : sk === "roll2" ? ac + "_roll1" : sk === "chop" ? ac + "_wind" : bk) + ">" + act, p); }
  if (e.prev && el < 0.2) { const r = fp(e.prev + ">" + bk, el / 0.2); if (r) return r; }
  if (moving) { const cyc = HW * (HeroArt.has(ac) ? HeroArt.STEP[dn] : dn === "E" ? 1.3 : dn === "SE" || dn === "NE" ? 1.08 : 0.84); return fp("w" + dn, ((dist / cyc) % 1 + 1) % 1); } /* 옆걸음은 보폭이 길어 한 주기에 더 많이 나아감 (경보처럼 보이던 문제) */
  if (dn === "SE" && C.idle) return fp("idle", ((now / 1000 + i * 0.37) % 2) / 2);
  return fp("w" + dn, 0); }