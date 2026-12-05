// ===== 2026-12-05 큰 타격 효과 (pixelfx, MIT · patch-gg/pixelfx) =====
// 효과 코드를 미리 그림 묶음(fx/*.webp + json, 15fps)으로 구워 두고, 맨 위 2D 화면(ov)에 월드 위치·확대에 맞춰 재생.
// 강한 적 기술(tier 2 이상)이 땅을 칠 때만 써서 '강할수록 임팩트'를 키움. 그림 큰 원본은 tools_esr/pxpack.py로 다시 구움
const PXDEF = { slam: { size: 2.3 }, roar: { size: 2.6 }, dirt: { size: 2.4 }, hit: { size: 1.6 } }; /* size: 효과 폭 = 칠 범위(반지름) × size */
const PXI = {}, PXL = [];
function pxLoad(k) { if (PXI[k]) return PXI[k]; const o = PXI[k] = { im: new Image(), m: null }; o.im.src = "fx/" + k + ".webp"; fetch("fx/" + k + ".json").then(r => r.json()).then(m => o.m = m).catch(() => {}); return o; }
function pxPreload() { for (const k in PXDEF) pxLoad(k); }
function pxSpawn(k, x, y, r) { const D = PXDEF[k]; if (!D || liteFx) return; pxLoad(k); PXL.push({ k, x, y, w: r * 2 * D.size, t0: performance.now() }); if (PXL.length > 6) PXL.shift(); }
function drawPxFx(c, now) {
  for (let i = PXL.length - 1; i >= 0; i--) { const e = PXL[i], o = PXI[e.k], m = o && o.m; if (!m || !o.im.complete) { if (now - e.t0 > 3000) PXL.splice(i, 1); continue; }
    const f = Math.floor((now - e.t0) / 1000 * m.fps); if (f >= m.n) { PXL.splice(i, 1); continue; }
    const [sx, sy] = w2s(e.x, e.y), sc = e.w * cam.z / (m.srcw || m.fw), dw = m.fw * sc, dh = m.fh * sc;
    c.drawImage(o.im, (f % m.cols) * m.fw, ((f / m.cols) | 0) * m.fh, m.fw, m.fh, sx - dw * m.ax, sy - dh * m.ay, dw, dh); }
}
/* 적 기술이 땅을 칠 때: [작은 판(반지름 60 미만), 큰 판] 효과. tier 1 부장은 맞혔을 때만 작은 충격 */
const PX_TIER = { 1: ["hit", "hit"], 2: ["hit", "roar"], 3: ["hit", "slam"], 4: ["slam", "dirt"] };
function pxImpact(f) { const T = PX_TIER[f.tier || 1] || PX_TIER[1], r = f.r || 34; if ((f.tier || 1) < 2 && !f.hit) return; pxSpawn(T[r >= 60 ? 1 : 0], f.x, f.y, Math.max(26, r));
  if (f.hit && (f.tier || 1) >= 2) UI.hstop = Math.max(UI.hstop || 0, performance.now() + 40 + f.tier * 15); } /* 맞았을 때 아주 잠깐 멈춤(히트스톱): 강한 적일수록 길게 */
