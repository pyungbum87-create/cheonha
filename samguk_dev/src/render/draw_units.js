// [draw_units.js] 병사·장수 그림 한 장씩 그리기 묶음(put)과 그리는 순서 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
function put(B, k, x, y, w, h, reg, rot, flash, alpha, r, g, b) { const o = k * FL, R = REG[reg]; B[o] = x; B[o + 1] = y; B[o + 2] = w; B[o + 3] = h; B[o + 4] = R.u0; B[o + 5] = R.v0; B[o + 6] = R.u1; B[o + 7] = R.v1; B[o + 8] = rot; B[o + 9] = flash; B[o + 10] = alpha; B[o + 11] = 0; B[o + 12] = r; B[o + 13] = g; B[o + 14] = b; B[o + 15] = 0; }
function putS(B, k, x, y, w, h, u0, v0, u1, v1, rot, flash, alpha, mode, r, g, b) { const o = k * FL; B[o] = x; B[o + 1] = y; B[o + 2] = w; B[o + 3] = h; B[o + 4] = u0; B[o + 5] = v0; B[o + 6] = u1; B[o + 7] = v1; B[o + 8] = rot; B[o + 9] = flash; B[o + 10] = alpha; B[o + 11] = mode; B[o + 12] = r; B[o + 13] = g; B[o + 14] = b; B[o + 15] = 0; }
// 병사 동작 고르기 (화면 전용 — 전투 계산은 읽기만 함, 승패·재현 해시 영향 없음)
const ANIM = { gen: new Uint16Array(30000), lx: new Float32Array(30000), ly: new Float32Array(30000), dist: new Float32Array(30000), pcd: new Float32Array(30000), hitT: new Float32Array(30000).fill(-9), capt: new Uint8Array(30000), vx: new Float32Array(30000), vy: new Float32Array(30000) };
const DIR5 = [["S", 0, 1], ["SE", 0.7071, 0.7071], ["E", 1, 0], ["NE", 0.7071, -0.7071], ["N", 0, -1]];
const UDIR = { E: [1, 0], N: [0, -1], S: [0, 1], NE: [0.7071, -0.7071], SE: [0.7071, 0.7071] };
const WORLD_BODY = { spear: 26, shield: 26, archer: 26, cavalry: 34, captain: 35, jin: 30 }; // 장군 = 병사의 110%+
// 아군 총대장 진무현 (화면 전용 — 전투 계산·충돌·병력 수와 무관, 지피티 #004 승인 범위)
const GEN = { on: true, x: 0, y: 0, vx: 0, vy: 0, dist: 0, hitT: -9, init: false, fx: 0, fy: -1, wid: null }; // 화면 키(월드 단위) — 기존 도형 12~17보다 크게, 실루엣 가독성 우선
function drawGeneral(W, alpha, z, now, fdt) {
  if (GEN.wid !== W) { GEN.wid = W; GEN.init = false; }
  // 목표 위치: 아군 생존 병사 중심에서 아군 쪽(아래)으로 조금 뒤
  if (W.g2gen && !W.g2gen.some(g => g.k === "jin")) return; // G2: 진무현이 출전했을 때만
  let MS = null; for (const S of W.squads) if (S.side === 0 && S.alive && (!MS || S.alive > MS.alive)) MS = S; // 가장 큰 아군 부대 뒤를 따라감 (흩어진 부대 사이 빈 곳에 서 있지 않게)
  if (!MS) return; const fl = Math.hypot(MS.fx, MS.fy) || 1, back = fwidth(MS)[1] / 2 + 22, tx = MS.cx - MS.fx / fl * back, ty = MS.cy - MS.fy / fl * back;
  if (!GEN.init) { GEN.x = tx; GEN.y = ty; GEN.init = true; }
  const dx = tx - GEN.x, dy = ty - GEN.y, d = Math.hypot(dx, dy), sp = d > 4 ? Math.min(d * 1.5, 60) : 0;
  const mvx = d > 0 ? dx / d * sp * fdt : 0, mvy = d > 0 ? dy / d * sp * fdt : 0; GEN.x += mvx; GEN.y += mvy; GEN.dist += Math.hypot(mvx, mvy);
  // 가까운 적 (지휘 동작용)
  let best = -1, bd = 26 * 26; // 실제로 붙었을 때만 휘두름 for (let i = 0; i < W.hi; i++) if (W.alive[i] && !W.die[i] && W.side[i] === 1) { const ex = W.x[i] - GEN.x, ey = W.y[i] - GEN.y, q = ex * ex + ey * ey; if (q < bd) { bd = q; best = i; } }
  if (best >= 0) { const ex = W.x[best] - GEN.x, ey = W.y[best] - GEN.y, q = Math.hypot(ex, ey) || 1; GEN.fx = ex / q; GEN.fy = ey / q; if (now / 1000 - GEN.hitT > 1.4) GEN.hitT = now / 1000; }
  else if (sp > 0) { GEN.fx = dx / d; GEN.fy = dy / d; } else { GEN.fx += (0 - GEN.fx) * 0.05; GEN.fy += (-1 - GEN.fy) * 0.05; }
  const M = ART.meta.jin, since = now / 1000 - GEN.hitT; let an = sp > 0 ? "walk" : "idle", fr = 0;
  if (since < 0.5) { an = "attack"; fr = Math.min(4, (since / 0.1) | 0); }
  const an2 = an === "idle" ? "walk" : an, [d0, flip] = pickDir(M, an2, GEN.fx, GEN.fy), dd = d0 || "E", L = (M.fr[an2] && M.fr[an2][dd]) || M.fr.walk.E;
  if (an === "walk") fr = Math.floor(GEN.dist / (M.stride * WORLD_BODY.jin / M.body) * L.length) % L.length;
  const cell = L[Math.min(fr, L.length - 1)], [ssx, ssy] = w2s(GEN.x, GEN.y), sc = WORLD_BODY.jin / M.body * z, w = cell[2] * sc, h = cell[3] * sc;
  const pvx = flip ? 1 - M.pv[0] : M.pv[0], cx = ssx + (0.5 - pvx) * w, cy = ssy + (0.5 - M.pv[1]) * h;
  const u0 = cell[0] / ATL.aw, u1 = (cell[0] + cell[2]) / ATL.aw, v0 = cell[1] / ATL.ah, v1 = (cell[1] + cell[3]) / ATL.ah, c = TCOL[0];
  // 발밑 고리 (총대장 표시)
  P.push({ x: GEN.x, y: GEN.y, vx: 0, vy: 0, l: 0.03, l0: 0.03, s: 22, c: [1, 0.85, 0.45], add: true });
  keyA[sN] = ssy; putS(stage, sN++, cx, cy, w, h, flip ? u1 : u0, v0, flip ? u0 : u1, v1, 0, 0, 1, 1, c[0], c[1], c[2]);
}
function pickDir(meta, an, fx, fy) { const L = meta.fr[an] || meta.fr.idle, flip = fx < -0.12, ax = Math.abs(fx); let best = null, bd = -9;
  for (const d in L) { const v = UDIR[d]; if (!v) continue; const dot = ax * v[0] + fy * v[1] + (d === "E" ? 0.001 : 0); if (dot > bd) { bd = dot; best = d; } } return [best, flip]; }
const BK = 2048, bc = new Int32Array(BK + 1), ord = new Int32Array(MAXI), bkt = new Int32Array(MAXI);
function sortStage() { bc.fill(0); for (let i = 0; i < sN; i++) { let b = ((keyA[i] + 50) / (SH + 100) * BK) | 0; b = b < 0 ? 0 : b >= BK ? BK - 1 : b; bkt[i] = b; bc[b + 1]++; } for (let b = 0; b < BK; b++) bc[b + 1] += bc[b]; for (let i = 0; i < sN; i++) ord[bc[bkt[i]]++] = i; for (let k = 0; k < sN; k++) { const s = ord[k] * FL, d = k * FL; for (let j = 0; j < FL; j++) up[d + j] = stage[s + j]; } }
function drawBuf(B, n) { gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, B.subarray(0, n * FL)); ext.drawArraysInstancedANGLE(gl.TRIANGLES, 0, 6, n); }
// 효과 입자 (화면 전용, 전투 결과와 무관)
const P = []; let culled = 0, drawnU = 0; const SHOT = new WeakSet(); // 화살 발사 섬광은 한 번만
const JOY = { on: false, id: -1, ox: 0, oy: 0, x: 0, y: 0, last: "" };
/* 조이스틱·돌격·따르라를 누르면 부대 선택을 풀고 바로 내 장수 조작으로 (전군을 다시 누를 필요 없음) */
function heroMode() { if (typeof UI === "undefined" || UI.g) return; const had = UI.sel.length || UI.pick || UI.radial; UI.sel = []; UI.pick = null; UI.radial = null; cam.followAt = 0; if (had && typeof updateUI === "function") updateUI(true); }