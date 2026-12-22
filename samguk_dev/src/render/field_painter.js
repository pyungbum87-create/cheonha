// [field_painter.js] 전장 그림 장식(성벽·사다리·충차·강·다리 등)과 장수 기술 효과 그림 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
const FIELD_ART = {
  hill: { k: "p_n3hill", alt: "p_ridge", w: 2.6, mid: 0.42 },          // 언덕 그림 폭 = 반지름 × w, 그림 속 꼭대기 평지(위에서 mid 지점)가 언덕 중심(높이만큼 올라간 곳)에 오게
  wall: { k: "p_n3wall", alt: "p_citywall", h: 1.0, over: 0.08 },          // 성벽 그림 높이 = (깊이 + 높이) × h, 타일 겹침
  gate: { k: "p_gatew", alt: "p_n3gate", dw: 0.539, door: 0.33, roof: 0.36, back: { dw: 0.33 } },  /* 2026-12-09 넓은 성문(문길 폭 = gate.w): 그림 폭 = gate.w ÷ dw(그림 속 문 폭 비율) */  // door = 그림 속 문 높이 비율(열린 문길 그리기)             // 성문 그림 높이·폭(성문 폭 배수)
  gateBroken: { k: "p_gatew_broken", alt: "p_n3gate_broken", dw: 0.539, roof: 0.36, back: { dw: 0.33 } },
  /* 2026-12-09 수성(성 안에서 봄): 안쪽 면 누각(계단·빗장), 없으면 바깥 그림 */
  gateIn: { k: "p_gatein", alt: "p_gatew", dw: 0.47, roof: 0.47, back: { dw: 0.539 } },
  gateInBroken: { k: "p_gatein_broken", alt: "p_gatew_broken", dw: 0.47, roof: 0.47, back: { dw: 0.539 } },
  ladder: { k: "p_ladder", h: 0.78, lean: 0.28, axis: 666 },   // 그림 속 사다리는 약 16도 기울어 있음(lean) → 돌려 세움, axis = 그림 속 사다리 길이(px)                                       // 사다리 그림 높이 = (깊이 + 높이) × h
  ram: { k: "p_ram", w: 1.7, hx: 0.06, hy: 0.72 },                         // (옛) 옆모습 충차
  ramUp: { k: "p_ram_up", alt: "p_ram", w: 1.15 },                          // 2026-12-06 뒤에서 본 충차(우리가 아래에서 위 성문으로 밀고 감) — 머리가 그림 위쪽
  ramDown: { k: "p_ram_down", alt: "p_ram", w: 1.15 }                       // 앞에서 본 충차(적이 위에서 내려옴) — 머리가 그림 아래쪽
};
class FieldPainter {
  /* 성문 그림 고르기: 수성(attSide=바깥 적)이면 안쪽 면, 부서졌으면 부서진 그림. back = 안쪽 그림이 없을 때 쓰는 바깥 그림(폭 비율도 그 그림 것) */
  /* 2026-12-09 수성: 성 밖 적이 누각 바로 뒤에 서면 지붕 위에 겹쳐 보였다 → 병사를 그린 뒤 누각 윗부분(성가퀴 위)만 한 번 더 덮어 그림 */
  static towerFront(c, W) { const L = W.field && W.field.wall; if (!L) return; /* 2026-12-14 공성(바깥 그림)에도 */ const GA = FieldPainter.gateArt(L), gt = FieldPainter.img(GA); if (!gt || gt !== bioImg(GA.k) || !GA.roof) return;
    const z = cam.z, w = L.gate.w / GA.dw * z, h = w * gt.height / gt.width, [gx, by] = w2s(L.gate.x, L.y), sh = gt.height * GA.roof; c.drawImage(gt, 0, 0, gt.width, sh, gx - w / 2, by - h, w, h * GA.roof); }
  static gateArt(L) { const A = FIELD_ART, b = L.gate.breached; return L.attSide ? (b ? A.gateInBroken : A.gateIn) : (b ? A.gateBroken : A.gate); }
  static img(A) { const v = bioImg(A.k); if (v) return v; const r = BIOI[A.k]; return r && r.complete && !r.naturalWidth && A.alt ? bioImg(A.alt) : null; } /* 새 그림이 아직 없으면(불러오기 실패) 기존 그림으로 */
  static draw(c, F) {
    const z = cam.z;
    for (const k of F.height.hills) {
      const A = FIELD_ART.hill, im = FieldPainter.img(A), [sx, sy] = w2s(k.x, k.y), w = k.rx * A.w * z; /* w2s가 이미 꼭대기 높이만큼 올려 줌 */
      if (im) { const h = w * im.height / im.width; c.drawImage(im, sx - w / 2, sy - h * A.mid, w, h); }
      else { const [cx, cy] = w2s(k.x, k.y), g = c.createRadialGradient(cx, cy, 0, cx, cy, k.rx * z); g.addColorStop(0, "rgba(150,130,70,.55)"); g.addColorStop(1, "rgba(150,130,70,0)"); c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, k.rx * z, k.ry * z, 0, 0, 6.283); c.fill(); }
    }
    if (F.zones) FieldPainter.zones(c, F.zones); /* 언덕 위에 숲·여울목 */
    const L = F.wall; if (!L) return;
    const A = FIELD_ART.wall, im = FieldPainter.img(A), GA = FieldPainter.gateArt(L), gt = FieldPainter.img(GA);
    const H = (L.depth + L.top) * A.h * z, [, by] = w2s(0, L.y);
    if (L.attSide) FieldPainter.ram(c, L); /* 바깥이 성벽 너머(위)면 충차는 누각 뒤에 가려지게 먼저 그림 */
    if (im) { const tw = H * im.width / im.height, step = tw * (1 - A.over), g0 = w2s(L.gate.x - L.gate.w / 2, L.y)[0], g1 = w2s(L.gate.x + L.gate.w / 2, L.y)[0];
      c.save(); c.beginPath(); c.rect(-10, by - H - 40, g0 + 10, H + 60); c.rect(g1, by - H - 40, SW + 20 - g1, H + 60); c.clip();
      for (let x = w2s(-60, 0)[0]; x < SW + tw; x += step) c.drawImage(im, x, by - H, tw, H); c.restore(); }
    if (gt) { const G = gt === bioImg(GA.k) ? GA : GA.back, w = L.gate.w / G.dw * z, h = w * gt.height / gt.width, [gx] = w2s(L.gate.x, L.y); c.drawImage(gt, gx - w / 2, by - h, w, h);
      if (L.gate.open && !L.gate.breached) { const dw = L.gate.w * 0.96 * z, dh = h * 0.36; c.fillStyle = "rgba(18,12,8,.88)"; c.fillRect(gx - dw / 2, by - dh, dw, dh); c.fillStyle = "rgba(90,60,30,.9)"; c.fillRect(gx - dw / 2 - 5 * z, by - dh, 5 * z, dh); c.fillRect(gx + dw / 2, by - dh, 5 * z, dh); } } /* 출격으로 연 성문: 문짝이 열려 어두운 문길 */
    FieldPainter.ladders(c, L, H, by); if (!L.attSide) { FieldPainter.ram(c, L); FieldPainter.goal(c, L); }
  }
  /* 2026-12-07 성 안: 바닥을 조금 어둡게(다져진 흙) + 성문→관아 돌길 + 건물 그림(밑동 = 가운데 아래). 그림이 아직 없으면 그 건물만 건너뜀 */
  static city(c, C) { const z = cam.z, s2 = TILE_W * z / (ENVI.grass.naturalWidth || 256) * 0.5, [ox, oy] = w2s(0, 0), lo = Math.min(C.inY0, C.inY1), hi = Math.max(C.inY0, C.inY1), [, a] = w2s(0, lo), [, b] = w2s(0, hi);
    /* 성 안 바닥: 들판 그림을 다져진 흙빛으로 바꾼 무늬(t_town, 붓 터치가 같아 이어져 보임). 성벽 반대쪽 끝은 60만큼 서서히 섞임 */
    const P = bioPat(c, "t_town"), fade = 60 * z, wallLo = C.wallSide === "lo"; if (P) { P.setTransform(new DOMMatrix([s2, 0, 0, s2, ox, oy])); c.fillStyle = P; c.fillRect(0, a, SW, b - a);
      for (let k = 0; k < 6; k++) { c.globalAlpha = 1 - (k + 1) / 7; const y = wallLo ? b + k * fade / 6 : a - (k + 1) * fade / 6; c.fillRect(0, y, SW, fade / 6); } c.globalAlpha = 1; }
    const R = C.road, [rx] = w2s(R.x, 0), [, r0] = w2s(0, Math.min(R.y0, R.y1)), [, r1] = w2s(0, Math.max(R.y0, R.y1)), rw = R.w * z, Q = bioPat(c, "x_road"); /* 성문→관아 밟혀 다져진 길(가장자리는 흐리게) */
    if (Q) { Q.setTransform(new DOMMatrix([s2, 0, 0, s2, ox, oy])); c.fillStyle = Q; for (let k = 0; k < 9; k++) { const hw = rw * (0.95 - k * 0.075); c.globalAlpha = 0.2; c.fillRect(rx - hw, r0, hw * 2, r1 - r0); } c.globalAlpha = 1; /* 2026-12-22 가장자리가 세로 줄로 보이던 것 → 아홉 겹으로 서서히 */ }
    for (const p of C.props) { const im = bioImg(p.k); if (!im) continue; const [sx, sy] = w2s(p.x, p.y), h = p.h * z, w = h * im.width / im.height; if (sy < -10 || sy - h > SH + 10 || sx + w / 2 < -10 || sx - w / 2 > SW + 10) continue;
      c.fillStyle = "rgba(48,36,24,.32)"; c.beginPath(); c.ellipse(sx, sy - h * 0.02, w * 0.6, w * 0.13, 0, 0, 6.283); c.fill(); /* 밑동 둘레 밟힌 흙 */
      c.fillStyle = "rgba(14,12,8,.34)"; c.beginPath(); c.ellipse(sx + w * 0.1, sy - h * 0.06, w * 0.5, w * 0.09, 0, 0, 6.283); c.fill(); /* 왼쪽 위 빛 → 오른쪽 아래 그림자 */
      c.drawImage(im, sx - w / 2, sy - h, w, h); } }
  /* 2026-12-06 지형 구역: 여울목(얕은 물 + 갈대) · 숲(어두운 풀밭 + 나무). 나무 자리는 구역마다 한 번만 정함 */
  static zones(c, Z) { const z = cam.z;
    for (const q of Z.list) { const [x0, y0] = w2s(q.x, q.y), [x1, y1] = w2s(q.x + q.w, q.y + q.h); if (x1 < -80 || x0 > SW + 80 || y1 < -120 || y0 > SH + 80) continue; (FieldPainter.ZONE[q.k] || (() => {}))(c, q, x0, y0, x1, y1, z); } }
  static trees(q) { if (q._t) return q._t; const T = [], n = Math.round(q.w * q.h / 5200); let h = 7 + q.x * 13 + q.y * 7; const r = () => (h = (h * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < n; k++) { const ex = r(), ey = r(); if ((ex - 0.5) ** 2 + (ey - 0.5) ** 2 > 0.25) continue; T.push([q.x + ex * q.w, q.y + ey * q.h, r() < 0.55 ? "p_tree_pine" : r() < 0.6 ? "p_tree_leaf" : "p_bush", 0.8 + r() * 0.4]); }
    T.sort((a, b) => a[1] - b[1]); return q._t = T; }
  static TREE_H = { p_bush: 34 };
  static ZONE = {
    ford: (c, q, x0, y0, x1, y1, z) => { const P = bioPat(c, "t_river"); c.save(); c.globalAlpha = 0.55; if (P) { const [ox, oy] = w2s(0, 0), s2 = TILE_W * z / 512; P.setTransform(new DOMMatrix([s2, 0, 0, s2, ox, oy + (performance.now() / 1000 * 6 * z) % (TILE_W * z)])); c.fillStyle = P; } else c.fillStyle = "#5f86a0"; c.fillRect(x0, y0, x1 - x0, y1 - y0);
      c.globalAlpha = 0.35; c.fillStyle = "#d8c9a0"; for (let k = 0; k < 7; k++) { const sx = x0 + (x1 - x0) * ((k * 0.37 + 0.1) % 1), sy = y0 + (y1 - y0) * ((k * 0.61 + 0.2) % 1); c.beginPath(); c.ellipse(sx, sy, 7 * z, 4 * z, 0, 0, 6.283); c.fill(); } c.restore();
      const im = bioImg("p_reeds"); if (im) { const w = 46 * z, h = w * im.height / im.width; for (const ex of [x0 - w * 0.55, x1 - w * 0.45]) { c.drawImage(im, ex, y0 - h * 0.55, w, h); c.drawImage(im, ex, y1 - h * 0.6, w, h); } } },
    forest: (c, q, x0, y0, x1, y1, z) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
      g.addColorStop(0, "rgba(28,52,22,.55)"); g.addColorStop(0.75, "rgba(34,58,26,.38)"); g.addColorStop(1, "rgba(34,58,26,0)"); c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, rx * 1.05, ry * 1.05, 0, 0, 6.283); c.fill();
      for (const [wx, wy, k, sc] of FieldPainter.trees(q)) { const im = bioImg(k); if (!im) continue; const [sx, sy] = w2s(wx, wy), h = (FieldPainter.TREE_H[k] || 92) * sc * z, w = h * im.width / im.height; if (sx < -w || sx > SW + w || sy < -10 || sy > SH + h) continue; c.drawImage(im, sx - w / 2, sy - h * 0.92, w, h); } }
  };
  /* 강 위 나무다리: 난간 두 줄 + 널빤지 */
  static bridges(c, list) { const z = cam.z;
    for (const b of list) { const [x0, y0] = w2s(b.x - b.w / 2, b.y - 6), [x1, y1] = w2s(b.x + b.w / 2, b.y + b.h + 6), w = x1 - x0, h = y1 - y0;
      c.fillStyle = "#7a5a36"; c.fillRect(x0, y0, w, h); c.fillStyle = "rgba(40,26,14,.55)"; for (let k = 0; k < h; k += 7 * z) c.fillRect(x0, y0 + k, w, 1.4 * z);
      c.fillStyle = "#4a3320"; c.fillRect(x0 - 2 * z, y0, 4 * z, h); c.fillRect(x1 - 2 * z, y0, 4 * z, h); } }
  /* 일기토 결투장: 다져진 흙바닥 + 새끼줄 테두리 + 둘레 깃발 */
  static arena(c, a) {
    const z = cam.z, [x, y] = w2s(a.x, a.y), rx = a.rx * z, ry = a.ry * z, g = c.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    g.addColorStop(0, "rgba(176,140,92,.55)"); g.addColorStop(0.8, "rgba(150,116,74,.45)"); g.addColorStop(1, "rgba(120,92,58,0)");
    c.save(); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx * 1.08, ry * 1.08, 0, 0, 6.283); c.fill();
    c.setLineDash([7 * z, 4 * z]); c.lineWidth = Math.max(1.5, 1.6 * z); c.strokeStyle = "rgba(226,196,140,.8)"; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.283); c.stroke(); c.restore();
    const im = bioImg("p_n_standard"); if (!im) return;
    for (let k = 0; k < 6; k++) { const an = (k + 0.5) / 6 * 6.283, [px, py] = w2s(a.x + Math.cos(an) * a.rx * 1.12, a.y + Math.sin(an) * a.ry * 1.12), h = 64 * z, w = h * im.width / im.height; c.drawImage(im, px - w / 2, py - h, w, h); }
  }
  /* 우리가 칠 때 목표 표시: 성문 앞 붉은 고리(성문 체력) + 사다리 아래 표시 */
  static goal(c, L) {
    if (L.gate.open) return; const z = cam.z, t = performance.now() / 1000, [gx, gy] = w2s(L.gate.x, L.y + 26), r = 34 * z, f = L.gate.hp / L.gate.hp0;
    c.lineWidth = Math.max(2, 2.4 * z); c.strokeStyle = `rgba(230,70,50,${0.55 + 0.3 * Math.sin(t * 4)})`; /* save/restore 없이 (그리기 중간 save가 느렸음) */ c.beginPath(); c.ellipse(gx, gy, r, r * 0.42, 0, 0, 6.283); c.stroke();
    c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(gx - 30 * z, gy + 12 * z, 60 * z, 5 * z); c.fillStyle = "#e0442c"; c.fillRect(gx - 30 * z, gy + 12 * z, 60 * z * f, 5 * z);
    c.font = `bold ${Math.round(11 * Math.min(z, 1.6))}px sans-serif`; c.textAlign = "center"; c.lineWidth = 3; c.strokeStyle = "#000"; c.fillStyle = "#ffd2c4"; c.fillText("성문 공격", gx, gy + 30 * z);
    for (const l of L.upLadders) { const [lx, ly] = w2s(l.x, L.y + 26); c.fillStyle = "#f3e3b8"; c.fillText("사다리", lx, ly + 18 * z); }
    c.textAlign = "left";
  }
  static ladders(c, L, H, by) {
    const im = FieldPainter.img(FIELD_ART.ladder); if (!im) return;
    const A = FIELD_ART.ladder, z = cam.z;
    for (const l of L.upLadders) {
      /* 병사가 실제로 오르는 길(성벽 바깥 밑 → 성벽 위 통로)에 맞춰 세로로 세워 그림. 적이 위에서 오면 바깥 밑이 화면 위쪽 */
      const [lx, ya] = w2s(l.x, L.attSide ? L.front - 8 : L.y + 8), yb = w2s(l.x, L.walkY)[1] - 14 * z, y0 = Math.max(ya, yb), y1 = Math.min(ya, yb) - (L.attSide ? 10 * z : 0), len = y0 - y1, s = len / A.axis;
      c.save(); c.translate(lx, (y0 + y1) / 2); c.rotate(-A.lean); c.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); c.restore(); }
  }
  static ram(c, L) {
    const R = L.ram, A = L.attSide ? FIELD_ART.ramDown : FIELD_ART.ramUp, im = FieldPainter.img(A); if (!R || !R.alive || !im || L.gate.open) return;
    const z = cam.z, w = Math.min(L.gate.w, 84) * A.w * z, h = w * im.height / im.width, k = Math.max(0, 1 - (W.t - R.hitT) / 0.35) * 10 * z, dir = L.attSide ? 1 : -1, [hx, hy] = w2s(R.x, R.y + dir * 30); /* 머리 끝 = 성문 쪽 */
    c.drawImage(im, hx - w / 2, L.attSide ? hy - h + k : hy - k, w, h); /* 칠 때 성문 쪽으로 쿵 */
  }
}

// 삼국지 천하대결 · 추가 화면 효과 표 (fxq의 k → 처리). 새 효과는 여기에 한 줄 더한다.
/* 장수 기술 효과 그림: 흰 그림(fx/sk_*.webp)을 색으로 물들인 캔버스를 만들어 두고(색별 저장), 더하기 섞기로 커졌다 사라지게 */
const SKFX = [], SKT = {}, SKC = new Map();
function skTex(k) { let i = SKT[k]; if (!i) { i = SKT[k] = new Image(); i.src = "fx/" + k + ".webp"; } return i.complete && i.naturalWidth ? i : null; }
function skTint(k, col) { const im = skTex(k); if (!im) return null; const key = k + col.join(","); let cv = SKC.get(key); if (cv) return cv;
  cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height; const g = cv.getContext("2d"); g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = `rgb(${col.map(v => Math.round(Math.min(1, v) * 255)).join(",")})`; g.fillRect(0, 0, cv.width, cv.height); SKC.set(key, cv); return cv; }
function skfxDraw(c, now) { if (!SKFX.length) return; c.save(); c.globalCompositeOperation = "lighter";
  for (let k = SKFX.length - 1; k >= 0; k--) { const F = SKFX[k], p = (now - F.t0) / F.dur; if (p >= 1) { SKFX.splice(k, 1); continue; } const cv = skTint(F.tex, F.col); if (!cv) continue;
    const [x, y] = w2s(F.x, F.y), s = F.size * cam.z * (0.75 + 0.35 * Math.min(1, p * 2.5)) / Math.max(cv.width, cv.height); c.globalAlpha = (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85) * 0.95;
    c.save(); c.translate(x, y); c.rotate(F.ang || 0); c.scale(1, F.flat ? 0.55 : 1); c.drawImage(cv, -cv.width * s / 2, -cv.height * s / 2, cv.width * s, cv.height * s); c.restore(); }
  c.restore(); }
const FX_EXTRA = {
  skfx(f) { if (SKFX.length > 24) SKFX.shift(); SKFX.push({ tex: f.tex, col: f.col, x: f.x, y: f.y, ang: f.ang, size: f.size, t0: performance.now(), dur: f.dur || 520, flat: f.tex === "sk_circle" && !f.ang }); },
  look(f) { const n = performance.now(); UI.camAnim = { x0: cam.x, y0: cam.y, z0: cam.zf, x1: f.x, y1: f.y, z1: cam.zf, t0: n, d: 450 }; setTimeout(() => { UI.camAnim = { x0: f.x, y0: f.y, z0: cam.zf, x1: f.x, y1: f.y, z1: cam.zf, t0: performance.now(), d: f.hold }; }, 460); } /* 사건 지점을 잠깐 비춘다 */
};
