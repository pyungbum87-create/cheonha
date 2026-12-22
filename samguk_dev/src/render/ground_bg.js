// [ground_bg.js] 바닥·마을·경계·서 있는 지형지물·배경음악·초상·구름·바탕 그리기 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
function jcx(x, on) { return on ? JCMP.cx + (x - JCMP.cx) * JCMP.k : x; } function jcy(y, on) { return on ? JCMP.cy + (y - JCMP.cy) * JCMP.k : y; }
function vilWalls(on) { const out = []; for (const [k, x0, y0, h0] of VPROPS) { const x = jcx(x0, on), y = jcy(y0, on), h = on ? h0 * 0.85 : h0; if (!k.startsWith("house") && k !== "well") continue; const im = VIL[k], w = h * (im.naturalWidth || 1.3) / (im.naturalHeight || 1); out.push([x - w * 0.4, y - h * 0.38, w * 0.8, h * 0.36]); } return out; }
function drawVillage(c, W, x0, y0, x1, y1) {
  const z = cam.z, G = VIL.grass, D = VIL.dirt; if (!G.complete || !D.complete) return false;
  if (!drawVillage.p) drawVillage.p = [c.createPattern(G, "repeat"), c.createPattern(D, "repeat")];
  const [pg, pd] = drawVillage.p, T = 230; // 타일 한 장 = 월드 230 (근접 시점용 축척)
  pg.setTransform(new DOMMatrix([T * z / G.naturalWidth, 0, 0, T * z / G.naturalWidth, x0, y0])); c.fillStyle = pg; c.fillRect(0, 0, SW, SH);
  pd.setTransform(new DOMMatrix([T * z / D.naturalWidth, 0, 0, T * z / D.naturalWidth, x0 + 37 * z, y0 + 91 * z])); /* 2026-12-04: 흙 무늬 어긋남(37·91)을 화면 픽셀로 줘서 확대가 바뀔 때마다 흙만 미끄러지던 것 → 월드 단위로 */
  const road = [[[375, -20], [360, 300], [395, 620], [370, 900], [385, 1200], [375, 1520]], [[-20, 820], [200, 840], [370, 900], [560, 880], [770, 860]]];
  const on = !!W.def.vk;
  for (const [lw, a] of [[96, 0.35], [74, 1]]) { c.globalAlpha = a; c.strokeStyle = pd; c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = lw * z;
    for (const R of road) { c.beginPath(); R.forEach(([x, y], i) => { const [sx, sy] = w2s(jcx(x, on), jcy(y, on)); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); }); c.stroke(); } }
  c.globalAlpha = 1;
  return true;
}
function drawBounds(c, W) { const d = W.def; if (d.bx0 === undefined) return; /* 0장: 다닐 수 있는 곳 바깥을 어둡게 (보이지 않는 벽 대신 눈에 보이는 경계) */
  const [ax, ay] = w2s(d.bx0, d.by0), [bx, by] = w2s(d.bx1, d.by1), f = 26 * cam.z; c.fillStyle = "rgba(12,10,6,0.62)";
  c.fillRect(0, 0, SW, ay - f); c.fillRect(0, by + f, SW, SH); c.fillRect(0, ay - f, ax - f, by - ay + 2 * f); c.fillRect(bx + f, ay - f, SW, by - ay + 2 * f);
  for (const [g, X, Y, W2, H2] of [[c.createLinearGradient(0, ay - f, 0, ay), 0, ay - f, SW, f], [c.createLinearGradient(0, by + f, 0, by), 0, by, SW, f], [c.createLinearGradient(ax - f, 0, ax, 0), ax - f, ay - f, f, by - ay + 2 * f], [c.createLinearGradient(bx + f, 0, bx, 0), bx, ay - f, f, by - ay + 2 * f]]) { g.addColorStop(0, "rgba(12,10,6,0.62)"); g.addColorStop(1, "rgba(12,10,6,0)"); c.fillStyle = g; c.fillRect(X, Y, W2, H2); } }
function drawGround(c, W, x0, y0, x1, y1) {
  if (W.def.theme === "village" && drawVillage(c, W, x0, y0, x1, y1)) return;
  const z = cam.z, s = TILE_W * z / (ENVI.grass.naturalWidth || 256); /* 2026-12-05: 바닥 무늬를 Real-ESRGAN으로 2배(512) 키워서 숫자 대신 실제 크기로 */
  if (!drawGround.pat) { drawGround.pat = [c.createPattern(ENVI.grass, "repeat"), c.createPattern(ENVI.dirt, "repeat")]; }
  const B = bioOf(W), gk = B && B.g ? bioPat(c, "t_" + B.g) : null; let pg = drawGround.pat[0], m = new DOMMatrix([s, 0, 0, s, x0, y0]); if (gk) { pg = gk; m = new DOMMatrix([s * 256 / 512, 0, 0, s * 256 / 512, x0, y0]); } pg.setTransform(m);
  c.fillStyle = pg; { const [ex0] = w2s(-400, 0), [ex1] = w2s(1150, 0); c.fillRect(ex0, y0, ex1 - ex0, y1 - y0); } // 숲 밑까지 풀
  const FH = W.FH;
  // 흙: 직선 띠 대신 불규칙 얼룩 (고정 시드, 전선 중앙에 많고 가장자리로 갈수록 드묾) — 미리 그려 둔 흙 마스크 캔버스를 패턴으로
  if (!W._dirt) { let r = 777; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, S = 0.25, cv = document.createElement("canvas"); cv.width = 750 * S; cv.height = FH * S; const g = cv.getContext("2d");
    const blob = (x, y, rad, a) => { const gr = g.createRadialGradient(x * S, y * S, 0, x * S, y * S, rad * S); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.6, `rgba(0,0,0,${a * 0.8})`); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(x * S, y * S, rad * S * (0.8 + rnd() * 0.6), rad * S * (0.6 + rnd() * 0.5), rnd() * 3, 0, 6.3); g.fill(); };
    const mid = FH * 0.5;
    const vil = W.def.theme === "village"; for (let k = 0; k < (vil ? 12 : W.def.bio && BIO[W.def.bio] ? (BIO[W.def.bio].g ? 18 : 34) : 70); k++) { const y = mid + (rnd() + rnd() + rnd() - 1.5) * FH * 0.32, x = 60 + rnd() * 630, rad = 60 + rnd() * 150; blob(x, y, rad, 0.35 + rnd() * 0.5); }
    for (let k = 0; k < 14; k++) blob(rnd() * 750, 80 + rnd() * (FH - 160), 30 + rnd() * 60, 0.5); // 흩어진 작은 맨땅
    // 길: 양 본진을 잇는 구불구불한 흙길
    let x = 375 + (rnd() - 0.5) * 120; for (let y = 0; y < FH; y += 20) { x += (rnd() - 0.5) * 22; x = Math.max(250, Math.min(500, x)); blob(x, y, 34, W.def.bio && BIO[W.def.bio] && BIO[W.def.bio].g ? 0.3 : 0.55); }
    g.globalCompositeOperation = "destination-in"; for (const [ax, ay, bx, by] of [[0, 0, cv.width, 0], [0, 0, 0, cv.height]]) { const gr = g.createLinearGradient(ax, ay, bx, by); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.14, "rgba(0,0,0,1)"); gr.addColorStop(0.86, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height); } g.globalCompositeOperation = "source-over"; /* 2026-12-05: 맵 끝(PC 넓은 화면에서 보임)에서 흙이 직선으로 잘리던 것 → 가장자리로 갈수록 풀로 스며들게 */
    W._dirt = cv; }
  { /* 흙길: 전장 전체를 한 번만 합성해 두고(확대가 25% 넘게 바뀔 때만 다시) 매 프레임엔 한 장만 그림 — 폰 버벅임·흙길 떨림 해결 */
    const kH = Math.max(0.3, Math.min(2600 / FH, 2600 / 750, 2.5)) /* 2026-12-06: 1765x4000(28MB) → 긴 변 2600 이하 */, k = z * BD < kH * 0.45 ? Math.max(0.3, kH * 0.35) : kH, GC = W._gcs || (W._gcs = {}); let G = GC[k]; /* 2026-12-04: 확대 바뀔 때마다 다시 합성하던 것(전체 지도↔복귀 때 길이 덜컥거림) → 가까이용·멀리용 두 장만 만들어 두고 골라 씀 */
    if (!G) { const cv = document.createElement("canvas"), PW = Math.ceil(750 * k), PH = Math.ceil(FH * k); cv.width = PW; cv.height = PH; const t = cv.getContext("2d");
      t.drawImage(W._dirt, 0, 0, PW, PH); t.globalCompositeOperation = "source-in";
      const pim = B && B.p ? bioImg("t_" + B.p) : null, pt = t.createPattern(pim || ENVI.dirt, "repeat"), sc = TILE_W / (pim ? pim.naturalWidth : ENVI.dirt.naturalWidth || 256) * k; pt.setTransform(new DOMMatrix([sc, 0, 0, sc, 0, 0]).translate(37, 91)); t.fillStyle = pt; t.fillRect(0, 0, PW, PH); t.globalCompositeOperation = "source-over";
      G = GC[k] = { cv, k, pim: !!pim }; }
    if (B && B.p && !G.pim && bioImg("t_" + B.p)) W._gcs = null; /* 바닥 그림이 늦게 오면 다음 프레임에 다시 합성 */
    c.globalAlpha = B && B.g ? 0.6 : 1; c.drawImage(G.cv, x0, y0, x1 - x0, y1 - y0); c.globalAlpha = 1; }
  // 바닥 무늬(진흙·수레 자국·마른 풀·자갈) + 전장 잔해 — 고정 시드, 납작하게 깔림
  if (!W._decal) { let r = 4242; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, out = [];
    for (let k = 0; k < FH / 95; k++) { const t = (rnd() * 4) | 0; out.push({ im: ENVI.decal[t], x: 40 + rnd() * 670, y: 30 + rnd() * (FH - 60), h: 34 + rnd() * 40, fl: rnd() < 0.5, a: (t === 2 ? 0.32 : 0.4) + rnd() * 0.15 }); }
    if (W.def.theme !== "village") for (let k = 0; k < FH / 170; k++) out.push({ im: ENVI.debris[(rnd() * 3) | 0], x: 110 + rnd() * 530, y: FH * 0.5 + (rnd() + rnd() - 1) * FH * 0.35, h: 15 + rnd() * 5, fl: rnd() < 0.5, a: 1, up: 1 });
    out.sort((a, b) => a.y - b.y); W._decal = out; }
  for (const p of W._decal) { const im = p.im; if (!im) continue; const [sx, sy] = w2s(p.x, p.y), h = p.h * z, w = h * im.width / im.height; if (sy < -h || sy > SH + h) continue; c.globalAlpha = p.a * (B && B.g ? 0.55 : 1);
    const yy = p.up ? sy - h * 0.8 : sy - h / 2; if (p.fl) { c.save(); c.translate(sx, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, yy, w, h); c.restore(); } else c.drawImage(im, sx - w / 2, yy, w, h); }
  c.globalAlpha = 1;
  if (B && B.water) { const P = bioPat(c, "t_water"); if (P) { P.setTransform(new DOMMatrix([s * 0.5, 0, 0, s * 0.5, x0 + performance.now() * 0.004 * z, y0])); c.fillStyle = P; const [la] = w2s(-420, 0), [lb] = w2s(18, 0), [ra] = w2s(732, 0), [rb] = w2s(1170, 0); c.fillRect(la, y0 - 400, lb - la, y1 - y0 + 800); c.fillRect(ra, y0 - 400, rb - ra, y1 - y0 + 800);
      c.fillStyle = "rgba(220,235,230,.18)"; c.fillRect(lb - 3 * z, y0 - 400, 3 * z, y1 - y0 + 800); c.fillRect(ra, y0 - 400, 3 * z, y1 - y0 + 800); } }
}
/* 2026-12-05 사장님 "움막 근처에서 흑곰 기술이 소품 그림을 지운다": 집·움막·소품·숲·깃발을 바닥과 따로 그려,
   땅 갈라짐 자국·예고 원(바닥 효과) 위에 오게 함 (drawBg에서 바닥 효과 다음에 부름) */
function drawStanding(c, W) { const z = cam.z, FH = W.FH, B = bioOf(W);
  if (W.def.theme === "village") { if (!VIL.grass.complete || !VIL.dirt.complete) return; const on = !!W.def.vk;
  const L = VPROPS.filter(p => !(W.def.defend && p[0] === "well")).concat(W.def.defend ? [["well", 375, 1000, 54, 0]] : []).map(([k, x, y, h, fl]) => [k, jcx(x, on), jcy(y, on), on ? h * 0.85 : h, fl]).sort((a, b) => a[2] - b[2]);
  for (const [k, x, y, h, fl] of L) { const im = VIL[k]; if (!im.complete) continue; const [sx, sy] = w2s(x, y), hh = h * z, ww = hh * im.naturalWidth / im.naturalHeight; if (sy < -hh || sy - hh > SH) continue;
    c.fillStyle = "rgba(0,0,0,0.22)"; c.beginPath(); c.ellipse(sx, sy - hh * 0.04, ww * 0.42, hh * 0.1, 0, 0, 6.283); c.fill();
    if (fl) { c.save(); c.translate(sx, 0); c.scale(-1, 1); c.drawImage(im, -ww / 2, sy - hh, ww, hh); c.restore(); } else c.drawImage(im, sx - ww / 2, sy - hh, ww, hh); }
    return; }
  // 소품: 3~7개 무리로 묶어 가장자리 쪽에 불규칙 배치 (병사 이동·시야 방해 없음)
  if (B && !W._bprops) { const P0 = W.def.propPack || B, D = W.def.propPack ? 0.5 : 1; /* 삼국지 판: 소품을 절반 이하로(사장님 "디펜스 게임처럼 많다") */ /* 2026-12-07 판마다 다른 지형 소품 묶음(TerrainKit.pack) */ let r = W.def.propSeed || 9137; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, out = [], pick = L => { let t = 0; for (const e of L) t += e[2]; let v = rnd() * t; for (const e of L) if ((v -= e[2]) <= 0) return e; return L[0]; };
    for (const side of [0, 1]) for (let y = -20; y < FH + 60; y += (48 + rnd() * 52) / D) { const e = pick(P0.edge), big = e[1] >= 75, dx = big ? -40 + rnd() * 70 : 10 + rnd() * 85; out.push({ k: e[0], x: side ? 750 - dx : dx, y: y + rnd() * 20, h: e[1] * (0.85 + rnd() * 0.3), fl: rnd() < 0.5, sh: 1 });
      if (rnd() < 0.45 * D) { const m = pick(P0.mid); out.push({ k: m[0], x: side ? 750 - 70 - rnd() * 70 : 70 + rnd() * 70, y: y + rnd() * 40, h: m[1] * (0.8 + rnd() * 0.4), fl: rnd() < 0.5, sh: 1 }); } }
    for (let k = 0; k < FH / 105 * D * D; k++) { const side = rnd() < 0.5, gx = side ? 475 + rnd() * 150 : 125 + rnd() * 150, gy = 80 + rnd() * (FH - 200), n = 2 + ((rnd() * 3) | 0); // 옆쪽: 중간 크기 무리
      for (let q = 0; q < n; q++) { const e = q ? pick(P0.mid) : pick(P0.fl), a = rnd() * 6.3, d = q ? 18 + rnd() * 30 : 0; out.push({ k: e[0], x: gx + Math.cos(a) * d, y: gy + Math.sin(a) * d * 0.7, h: e[1] * 1.2 * (q ? 0.8 + rnd() * 0.3 : 0.9 + rnd() * 0.25), fl: rnd() < 0.5, sh: 1 }); } }
    for (let k = 0; k < FH / 280 * D; k++) { const m = pick(P0.mid); out.push({ k: m[0], x: 250 + rnd() * 250, y: 120 + rnd() * (FH - 300), h: m[1] * 0.75, fl: rnd() < 0.5, sh: 1 }); } // 가운데: 작은 것 몇 개
    if (B.top) { const [wk, tk] = B.top; for (let x = -300; x < 1060; x += 58) out.push({ k: wk, x, y: -24, h: 88, sh: 0 }); if (tk === "citygate") out.push({ k: tk, x: 375, y: 2, h: 96, sh: 0 }); else for (const x of [-30, 780]) out.push({ k: tk, x, y: 0, h: 104, sh: 0 }); }
    out.sort((a, b) => a.y - b.y); { const C = W.def.city, ok = p => p.y > 30 && p.y < FH - 10; /* 맵 위·아래 끝 밖에 걸친 언덕은 허공에 뜬 듯 보여 뺌 */ W._bprops = C ? out.filter(p => ok(p) && (p.y < Math.min(C.inY0, C.inY1) - 10 || p.y > Math.max(C.inY0, C.inY1) + 60)) : out.filter(ok); } } /* 성 안(시가지)에는 들판 소품(풀더미·바위)을 두지 않음 */
  if (B && W._bprops) { for (const p of W._bprops) { const im = bioImg("p_" + p.k); if (!im) continue; const [sx, sy] = w2s(p.x, p.y), h = p.h * z, w = h * im.width / im.height; if (sy < -10 || sy - h > SH + 10 || sx + w < -10 || sx - w > SW + 10) continue;
      if (p.sh && !GROUND_PROPS.has(p.k)) { c.fillStyle = "rgba(10,12,8,.28)"; /* 언덕 띠(ridge)는 그림 자체가 땅이라 그림자를 넣으면 공중에 뜬 듯 보임 */ c.beginPath(); c.ellipse(sx, sy - h * 0.04, w * 0.42, w * 0.12, 0, 0, 6.283); c.fill(); }
      if (p.fl) { c.save(); c.translate(sx, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, sy - h, w, h); c.restore(); } else c.drawImage(im, sx - w / 2, sy - h, w, h); } }
  if (!B || B.grass) if (!W._props) { let r = 12345; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, out = [], K = { rock: ["rock_L", "rock_M", "rock_S"], grass: ["grass_L", "grass_M", "grass_S"], stump: ["stump_A", "stump_B"], bush: ["bush_1", "bush_2", "bush_3"] };
    const groups = Math.round(FH / 190);
    for (let gI = 0; gI < groups; gI++) { const side = rnd() < 0.5, gx = side ? 750 - 15 - rnd() * 85 : 15 + rnd() * 85, gy = 60 + rnd() * (FH - 120), kind = ["rock", "rock", "bush", "bush", "grass", "stump"][(rnd() * 6) | 0], n = 3 + ((rnd() * 5) | 0);
      for (let k = 0; k < n; k++) { const main = k === 0, kk = main ? kind : rnd() < 0.6 ? "grass" : kind, L = K[kk], key = main ? L[0] : L[(rnd() * L.length) | 0], a = rnd() * 6.3, d = main ? 0 : 10 + rnd() * 34;
        const base = kk === "bush" ? (key === "bush_1" ? 22 : 16) : kk === "stump" ? 30 : kk === "rock" ? (key.endsWith("L") ? 30 : key.endsWith("M") ? 20 : 13) : 13; out.push({ k: key, x: gx + Math.cos(a) * d, y: gy + Math.sin(a) * d * 0.7, h: base * (main ? 1.1 : 0.6 + rnd() * 0.5), fl: rnd() < 0.5 }); } }
    for (let k = 0; k < FH / 25; k++) { const side = rnd() < 0.5; out.push({ k: ["grass_S", "grass_M"][(rnd() * 2) | 0], x: side ? 750 - 5 - rnd() * 140 : 5 + rnd() * 140, y: rnd() * FH, h: 8 + rnd() * 6, fl: rnd() < 0.5 }); } // 잔풀
    out.sort((a, b) => a.y - b.y); { const C = W.def.city; W._props = C ? out.filter(p => p.y < Math.min(C.inY0, C.inY1) - 10 || p.y > Math.max(C.inY0, C.inY1) + 60) : out; } }
  if (W._props && (!B || B.grass)) for (const p of W._props) { if (B && !p.k.startsWith("grass")) continue; const im = ENVI.props[p.k]; if (!im) continue; const [sx, sy] = w2s(p.x, p.y), h = p.h * z, w = h * im.width / im.height; if (sy < -h || sy > SH + h) continue; c.globalAlpha = 0.85;
    if (p.fl) { c.save(); c.translate(sx, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, sy - h, w, h); c.restore(); } else c.drawImage(im, sx - w / 2, sy - h, w, h); }
  c.globalAlpha = 1;
  // 숲 가장자리: 전장 좌우 바깥 (안쪽 25%만 전장에 걸침), 세로로 이어 붙임
  if (ENVI.forest && (!B || B.strip)) { const F = ENVI.forest, FW = 300, fw = FW * z, fh = fw * F.height / F.width, [, ty] = w2s(0, 0), [, by] = w2s(0, FH);
    for (const [k, off] of [[1, 0.55], [0, 0]]) { const [rx] = w2s(750 - FW * 0.2 + k * FW * 0.35, 0), [lx] = w2s(FW * 0.2 - k * FW * 0.35, 0);
      for (let y = ty - fh * (1 - off * 0.5); y < by + fh * 0.3; y += fh - 1) { if (y + fh < 0 || y > SH) continue; if (k) c.drawImage(F, F.width * 0.45, 0, F.width * 0.55, F.height, rx + fw * 0.45, y, fw * 0.55, fh); else c.drawImage(F, rx, y, fw, fh); }
      for (let y = ty - fh * (0.6 + off * 0.3); y < by + fh * 0.3; y += fh - 1) { if (y + fh < 0 || y > SH) continue; c.save(); c.translate(lx, 0); c.scale(-1, 1); if (k) c.drawImage(F, F.width * 0.45, 0, F.width * 0.55, F.height, fw * 0.45, y, fw * 0.55, fh); else c.drawImage(F, 0, y, fw, fh); c.restore(); } } }
  // 깃발 (4장 펄럭임)
  const fr = ((performance.now() / 160) | 0) % 4, FP = ENV.flagPole;
  for (const [side, fy] of [[1, 72], [0, FH - 30]]) for (const fx of [255, 495]) { const im = ENVI.flag[side][fr]; if (!im) continue; const h = 64 * z, w = h * im.width / im.height, [sx, sy] = w2s(fx, fy); c.drawImage(im, sx - w * FP[0], sy - h * FP[1], w, h); }
}
// 배경 (지형·거점)
// 살아 있는 전장 (화면 전용): 바람·구름 그림자·날리는 잎. 바람은 판마다 고정(나중에 불화살 규칙에 사용)
// 배경 음악 (픽사베이, 사장님 선곡 9곡): 장면이 바뀌면 1초 교차 전환, 승리·패배는 한 번만
const BGM = { cur: null, el: null, on: (() => { try { return Save.get("sgtd_cg_bgm") !== "0"; } catch (e) { return true; } })(), vol: 0.36, unlocked: false,
  NAMES: { title: "타이틀", village: "마을·진영", march: "행군(0장 전투)", battle: "전쟁(1장 전투)", raid: "기습", naval: "해상전", boss: "적장", victory: "승리·승급", defeat: "패배" },
  /* 2026-12-07 끊김: 곡을 32초 반복(승리·패배 9초)으로 줄이고, 곡마다 소리 장치를 한 번만 만들어 다시 씀(장면이 바뀔 때마다 새로 받아 풀던 것 없앰).
     전투 ↔ 적장 곡은 6초 안에 다시 바뀌지 않게(적장이 나왔다 숨었다 할 때 곡이 계속 새로 시작되던 것) */
  pool: {}, at: 0, ONCE: new Set(["victory", "defeat"]), FLIP: new Set(["battle", "boss"]),
  get(k) { let a = this.pool[k]; if (!a) { a = this.pool[k] = new Audio("music/" + k + ".mp3"); a.preload = "auto"; } return a; },
  prime(list) { for (const k of list) this.get(k); },
  want(k) { if (k === this.cur) return; const now = performance.now(); if (this.FLIP.has(k) && this.FLIP.has(this.cur) && now - this.at < 6000) return; this.cur = k; this.at = now; if (!this.on || !this.unlocked) return; this.start(k); },
  start(k) { const old = this.el, once = this.ONCE.has(k); let a = null; if (k) { a = this.get(k); if (a === old) return; a.loop = !once; a.volume = 0; if (once) a.currentTime = 0; a.play().then(() => { this.err = null; }).catch(e => { this.err = (e && e.name) || "err"; this.cur = null; this.want0 = k; try { if (!this.warned) { this.warned = 1; showBanner("소리가 막혔어요 · 화면을 한 번 눌러 주세요"); } } catch (e2) {} }); }
    this.el = a; const t0 = performance.now(), f = () => { const p = Math.min(1, (performance.now() - t0) / 1000); if (a) a.volume = this.vol * p; if (old) old.volume = this.vol * (1 - p); if (p < 1) requestAnimationFrame(f); else if (old) old.pause(); }; requestAnimationFrame(f); },
  toggle() { this.on = !this.on; try { Save.set("sgtd_cg_bgm", this.on ? "1" : "0"); } catch (e) {} if (this.on) { const k = this.cur; this.cur = null; this.want(k); } else { if (this.el) this.el.pause(); this.el = null; } } };
addEventListener("pointerdown", () => { try { if (SFX.ac && SFX.ac.state !== "running") SFX.ac.resume(); } catch (e) {} if (BGM.unlocked && !BGM.err) return; BGM.unlocked = true; const k = BGM.err ? BGM.want0 : BGM.cur; BGM.err = null; BGM.cur = null; BGM.want(k); }, true); /* 소리 막힘 → 다음 터치 때 다시 시도 */
setTimeout(() => { const b = document.getElementById("bgmBtn"), L = document.getElementById("bgmList"), box = document.getElementById("bgmBox"); if (!b) return;
  const lab = () => b.textContent = BGM.on ? "음악 끄기" : "음악 켜기"; lab(); b.onclick = () => { BGM.unlocked = true; BGM.toggle(); lab(); };
  L.onclick = () => { BGM.unlocked = true; box.innerHTML = box.innerHTML ? "" : `<div class="resbox"><p style="margin:0 0 6px;color:var(--sub)">눌러서 들어 보세요 · 장면과 곡이 안 맞으면 알려 주세요</p>${Object.entries(BGM.NAMES).map(([k, n]) => `<button class="btn" data-bgm="${k}" style="margin:2px">${n}</button>`).join("")}</div>`;
    box.querySelectorAll("[data-bgm]").forEach(x => x.onclick = () => { if (!BGM.on) { BGM.on = true; lab(); } BGM.cur = null; BGM.want(x.dataset.bgm); }); }; }, 0);
function bgmScene(W) { if (W.over) return W.result && W.result.win ? "victory" : "defeat"; const d = W.def; if (d.raid) return "raid"; if (d.naval) return "naval"; if (W.squads.some(S => S.boss && S.alive && S.active !== false && S.side === 1)) return "boss"; return d.journey && !d.ch ? "march" : "battle"; }
const RANKSKIN = { "십인장": "hero2", "백인장": "hero3", "천인장": "hero4", "만인장": "hero5", "대장군": "hero6", "장군": "hero5" }; // 계급별 주인공 차림
// 초상화 (por/ 폴더, 지피티 생성): 작전 설명·결과·승급 화면
/* 전략 화면(난세2)에서 온 전투: 실제 장수 초상화(../portraits)로 소개. 이름은 그림 아래 */
function extPortRow(P) { const fig = (g, cls) => g ? `<figure class="xpf ${cls}">${g.img ? `<img src="../portraits/${g.img}.webp" alt="" onerror="this.style.visibility='hidden'">` : `<span class="xpn">${String(g.name || "").slice(0, 1)}</span>`}<figcaption>${g.name || ""}</figcaption></figure>` : "";
  return `<div class="xpr">${fig(P.me, "me")}<span class="ptv">VS</span>${fig(P.foe, "foe")}</div>${P.helpers && P.helpers.length ? `<div class="xph">${P.helpers.map(h => fig(h, "sm")).join("")}</div>` : ""}`; }
function portImg(k, cls) { return `<img class="pti${cls ? " " + cls : ""}" src="por/${k}.webp" alt="" onerror="this.style.display='none'">`; }
function portRow(def) { if (def.ports) return extPortRow(def.ports); const h = heroSkin(def.rank).slice(3), b = (def.enemy || []).find(e => e.boss && e.skin), cs = b ? [] : (def.ally || []).filter(a => a.comp).map(a => ({ k: GSK[a.comp.name] || "c" + a.comp.type, n: a.comp.disp || a.comp.name })).slice(0, 3); /* 2026-12-04: 진영 전체가 아니라 실제 출전하는 동료의 얼굴·이름 (전엔 병종별 대표 얼굴 2개라 고른 동료와 달라 보임) */
  return `<div class="ptr">${portImg(h)}${b ? `<span class="ptv">VS</span>${portImg(b.skin, "pte")}` : cs.map(c => `<figure class="ptf">${portImg(c.k, "pts")}<figcaption>${c.n}</figcaption></figure>`).join("")}</div>`; }
function heroSkin(r) { for (const k in RANKSKIN) if (r && r.includes(k) && REG["ch_" + RANKSKIN[k]]) return "ch_" + RANKSKIN[k]; return "ch_hero"; }
function windOf(W) { if (W._wind) return W._wind; const d = W.def, id = String(d.id || d.name || "x"); let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = d.wind ? d.wind.a : (h % 360) * Math.PI / 180, sp = d.wind ? d.wind.s : 8 + (h >> 9) % 14; return (W._wind = { a, s: sp, x: Math.cos(a), y: Math.sin(a) * 0.6 }); }
function drawClouds(c, W) { if (W.def.raid || qLevel < 1.5 || liteFx) return; const wd = windOf(W), t = performance.now() / 1000, FH = W.FH, z = cam.z;
  for (let k = 0; k < 4; k++) { const R = 260 + k * 70, span = 750 + R * 2, spanY = FH + R * 2;
    const wx = ((k * 211 + wd.x * wd.s * t) % span + span) % span - R, wy = ((k * 397 + wd.y * wd.s * t) % spanY + spanY) % spanY - R, [sx, sy] = w2s(wx, wy), r = R * z;
    if (sx + r < 0 || sx - r > SW || sy + r < 0 || sy - r > SH) continue; const g = c.createRadialGradient(sx, sy, r * 0.15, sx, sy, r); g.addColorStop(0, "rgba(10,14,20,0.20)"); g.addColorStop(0.6, "rgba(10,14,20,0.10)"); g.addColorStop(1, "rgba(10,14,20,0)");
    c.save(); c.translate(sx, sy); c.scale(1.6, 0.8); c.translate(-sx, -sy); c.fillStyle = g; c.fillRect(sx - r, sy - r, r * 2, r * 2); c.restore(); } }
const LEAF = []; function drawLeaves(c, W, now) { if (qLevel < 1.5 || liteFx) return; const wd = windOf(W), dt = Math.min(0.05, (now - (drawLeaves.t || now)) / 1000); drawLeaves.t = now;
  if (LEAF.length < 18 && Math.random() < dt * 3) { const fromLeft = wd.x >= 0; LEAF.push({ x: fromLeft ? -10 : SW + 10, y: topH + Math.random() * (SH - topH - botH), r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 6, ph: Math.random() * 6.28, s: 3 + Math.random() * 3, c: Math.random() < 0.5 ? "#7d8a3a" : "#9a6b2e" }); }
  for (let k = LEAF.length - 1; k >= 0; k--) { const L = LEAF[k]; L.ph += dt * 3; L.x += (wd.x * (30 + wd.s * 4)) * dt; L.y += (wd.y * 20 + Math.sin(L.ph) * 18 + 6) * dt; L.r += L.vr * dt;
    if (L.x < -20 || L.x > SW + 20 || L.y > SH) { LEAF.splice(k, 1); continue; } c.save(); c.translate(L.x, L.y); c.rotate(L.r); c.scale(1, Math.abs(Math.cos(L.ph)) * 0.7 + 0.3); c.fillStyle = L.c; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(0, 0, L.s, L.s * 0.45, 0, 0, 6.283); c.fill(); c.restore(); } }
// 진영 깃발 색: 아군 붉은색 · 적 남색 (그림의 천 부분만 다시 칠함, 깃대는 그대로)
function flagTint(img, side) { try { const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g = cv.getContext("2d"); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, T = TEAMRGB[side ? 1 : 0], x0 = cv.width * 0.17;
  for (let y = 0; y < cv.height; y++) for (let x = Math.ceil(x0); x < cv.width; x++) { const k = (y * cv.width + x) * 4; if (p[k + 3] < 20) continue; const r = p[k], gg = p[k + 1], b = p[k + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); if (mx - mn < 40) continue; const L = (r * 0.3 + gg * 0.59 + b * 0.11) / 150; p[k] = Math.min(255, T[0] * L); p[k + 1] = Math.min(255, T[1] * L); p[k + 2] = Math.min(255, T[2] * L); }
  g.putImageData(d, 0, 0); return cv; } catch (e) { return img; } }
function drawBg(W) {
  const c = bg; c.setTransform(BD, 0, 0, BD, 0, 0); c.fillStyle = "#0b0e11"; c.fillRect(0, 0, SW, SH);
  const [x0, y0] = w2s(0, 0), [x1, y1] = w2s(750, W.FH);
  if (W.def.naval) NavalPainter.draw(c, W); else if (ENVI.ok) { drawGround(c, W, x0, y0, x1, y1); } else {
  const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, "#2a2c25"); gr.addColorStop(1, "#2f3529"); c.fillStyle = gr; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.strokeStyle = "rgba(255,255,255,.035)"; c.lineWidth = 1; const step = 100 * cam.z;
  for (let y = y0; y < y1; y += step) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); } }
  drawClouds(c, W);
  if (!W.def.naval) { const now = performance.now(); for (let k = GDEC.length - 1; k >= 0; k--) { const D = GDEC[k], p = (now - D.t0) / D.life; if (p >= 1 || D.W !== W) { GDEC.splice(k, 1); continue; } const [dx, dy] = w2s(D.x, D.y); decDraw(c, D.k, dx, dy, D.w * cam.z, p < 0.7 ? 1 : (1 - p) / 0.3); } }
  { const now = performance.now(); for (const B of BWARN) { const p = Math.min(1, (now - B.t0) / B.dur), [bx, by] = w2s(B.x, B.y), R = B.r * cam.z * 1.15; // 적장 예고: 그림 원 + 안쪽부터 차오름 (바닥에)
      if (FXI.warn_ring) { fxDraw(c, "warn_ring", bx, by, R * 2.3, 0, 0.75 + 0.25 * Math.sin(now / 60), 1.4); fxDraw(c, "warn_fill", bx, by, R * 2.3 * (0.25 + 0.75 * p), 0, 0.35 + 0.65 * p, 1.4); }
      else { c.fillStyle = `rgba(220,40,20,${0.12 + 0.1 * Math.sin(now / 50)})`; c.beginPath(); c.ellipse(bx, by, R, R * 0.62, 0, 0, 6.283); c.fill(); } } }
  if (W.def.naval) return; /* 물 위: 소품·깃발·안전 지대 없음 */
  if (ENVI.ok) { drawStanding(c, W); drawBounds(c, W); } /* 바닥 효과 위에 집·소품, 그 위에 0장 경계 어둡게 */
  // 안전 지대
  const [sx0, sy0] = w2s(0, W.FH - 160); c.fillStyle = "rgba(79,134,198,.07)"; c.fillRect(x0, sy0, x1 - x0, y1 - sy0);
  const WB = bioOf(W), WP = WB && WB.wall ? bioPat(c, "t_canyon") : null, WR = WP ? bioImg("p_boulders") : null;
  if (W.def.arena) FieldPainter.arena(c, W.def.arena); /* 일기토 결투장 */
  if (W.def.bridges) FieldPainter.bridges(c, W.def.bridges); /* 하천성 다리 */
  if (W.def.city) FieldPainter.city(c, W.def.city); /* 성 안 길·건물 (성벽보다 먼저: 공성 땐 성벽이 건물 앞) */
  if (W.field) FieldPainter.draw(c, W.field); /* 삼국지 천하대결: 언덕·성벽 그림 */
  if (W.def.theme !== "village") for (const w of W.walls) { if (FIELD_WALL_TAGS.has(w[4])) continue; const [a, b] = w2s(w[0], w[1]), [d, e] = w2s(w[0] + w[2], w[1] + w[3]);
    if (w[4] === "water" && bioImg("t_river")) { const RP = bioPat(c, "t_river"), z = cam.z, s2 = TILE_W * z / 512, [ox, oy] = w2s(0, 0), fl = (performance.now() / 1000 * 10 * z) % (TILE_W * z); /* 강물 그림(천천히 흐름) + 흙 둑 */
      RP.setTransform(new DOMMatrix([s2, 0, 0, s2, ox + fl, oy])); c.fillStyle = RP; c.fillRect(a, b, d - a, e - b);
      const g1 = c.createLinearGradient(0, b - 6 * z, 0, b + 8 * z); g1.addColorStop(0, "rgba(96,72,44,0)"); g1.addColorStop(0.45, "rgba(96,72,44,.95)"); g1.addColorStop(1, "rgba(60,80,80,0)"); c.fillStyle = g1; c.fillRect(a, b - 6 * z, d - a, 14 * z);
      const g2 = c.createLinearGradient(0, e - 8 * z, 0, e + 6 * z); g2.addColorStop(0, "rgba(60,80,80,0)"); g2.addColorStop(0.55, "rgba(96,72,44,.95)"); g2.addColorStop(1, "rgba(96,72,44,0)"); c.fillStyle = g2; c.fillRect(a, e - 8 * z, d - a, 14 * z); continue; }
    if (w[4] === "water") { c.fillStyle = "#2f5566"; c.fillRect(a, b, d - a, e - b); c.fillStyle = "rgba(160,210,230,.25)"; for (let k = 0; k < 3; k++) { const yy = b + (e - b) * (0.2 + 0.3 * k) + Math.sin(performance.now() / 700 + k + w[0]) * 2; c.fillRect(a, yy, d - a, 2); } c.fillStyle = "rgba(90,70,40,.5)"; c.fillRect(a, b, d - a, 3); c.fillRect(a, e - 3, d - a, 3); continue; } /* 강물 */
    if (WP) { const z = cam.z, s2 = TILE_W * z / 512; WP.setTransform(new DOMMatrix([s2, 0, 0, s2, a, b])); c.fillStyle = WP; c.fillRect(a, b, d - a, e - b); c.fillStyle = "rgba(40,22,10,.45)"; c.fillRect(a, b + (e - b) * 0.3, d - a, (e - b) * 0.7); c.fillStyle = "rgba(255,225,170,.18)"; c.fillRect(a, b, d - a, (e - b) * 0.22);
      if (WR) for (let x = w[0] + 20; x < w[0] + w[2] - 10; x += 52) { const h = 46 * z, ww = h * WR.width / WR.height, [px, py] = w2s(x + ((x * 7) % 13), w[1] + w[3] * 0.55); c.drawImage(WR, px - ww / 2, py - h, ww, h); } continue; }
    c.fillStyle = "#4a4237"; c.fillRect(a, b, d - a, e - b); c.fillStyle = "#5b5244"; c.fillRect(a, b, d - a, (e - b) * 0.25); }
  propsDraw(c, W);
  for (const p of W.points) {
    const [sx, sy] = w2s(p.x, p.y), r = CFG.capture.radius * cam.z;
    const pk = p.img || (p.name === "지휘 천막" ? "x_tent" : ""), pkB = p.img ? p.imgB : "x_tent_burnt";
    if (pk && bioImg(pk)) { const bt = p.owner === 0, im = bt && pkB && bioImg(pkB) ? bioImg(pkB) : bioImg(pk), h = (bt && pkB ? 70 : 96) * cam.z, w = h * im.width / im.height; /* 지휘 천막 그림 (불타면 탄 천막) · 난전 목표(성문·충차)도 같은 방식 */
      c.strokeStyle = bt ? "#6fa0dc" : "#d98a5f"; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.arc(sx, sy, r, 0, 6.3); c.stroke(); c.setLineDash([]);
      if (p.prog > 0 && !bt) { c.strokeStyle = "#ffb38a"; c.lineWidth = 5; c.beginPath(); c.arc(sx, sy, r + 4, -Math.PI / 2, -Math.PI / 2 + p.prog / (p.hold || W.def.capHold || CFG.capture.hold) * 6.283); c.stroke(); }
      c.drawImage(im, sx - w / 2, sy - h * 0.85, w, h); const now = performance.now(), fi = bioImg("f_fire" + (1 + (((now / 90) | 0) % 4))); if (fi && (bt || p.prog > 0)) { const fs = h * (bt ? 0.6 : 0.3); c.globalAlpha = 0.9; c.drawImage(fi, sx - fs / 2, sy - h * 0.45 - fs / 2, fs, fs); c.globalAlpha = 1; }
      c.fillStyle = bt ? "#ffb070" : "#f3e3b8"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillText(bt ? (p.say || p.name + " · 불탔다") : p.prog > 0 && p.capBy === 0 ? (p.img ? "부수는 중…" : "불 붙는 중…") : p.name, sx, sy + r + 14); continue; }
    c.strokeStyle = p.owner === 0 ? "#6fa0dc" : "#d98a5f"; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.arc(sx, sy, r, 0, 6.3); c.stroke(); c.setLineDash([]);
    if (p.prog > 0) { c.strokeStyle = p.capBy === 0 ? "#9fd0ff" : "#ffb38a"; c.lineWidth = 5; c.beginPath(); c.arc(sx, sy, r + 4, -Math.PI / 2, -Math.PI / 2 + p.prog / (p.hold || W.def.capHold || CFG.capture.hold) * 6.283); c.stroke(); }
    if (W.def.raid && TWR.ok) { const bt = p.owner === 0, kk = p.id === "G" && TWR.gr ? "gr" : p.id === "D" && TWR.gt ? "gt" : "", im = kk ? (bt && TWR[kk + "b"] ? TWR[kk + "b"] : TWR[kk]) : bt && TWR.burnt ? TWR.burnt : TWR.ok, h = (kk === "gr" ? 105 : kk === "gt" ? 112 : 120) * cam.z * (kk ? (bt ? (kk === "gr" ? 0.97 : 0.93) : 1) : im === TWR.burnt ? 0.76 : 1), w = h * im.width / im.height; c.drawImage(im, sx - w / 2, sy - h * 0.9, w, h); // 망루 그림 (불탄 뒤 = 탄 망루)
      { const now = performance.now(); if (bt && !p._bt) p._bt = now; if (!bt) p._bt = 0; const ign = !bt && p.prog > 0 ? p.prog / (W.def.capHold || CFG.capture.hold) : 0, el = bt ? (now - p._bt) / 1000 : 0, fa = bt ? Math.max(0.35, 1 - el / 25) : ign; // 불길(지피티 그림 4장) + 연기
        if (fa > 0.02) { const fi = bioImg("f_fire" + (1 + (((now / 90) | 0) % 4))), fs = h * (bt ? 0.55 : 0.25 + 0.3 * ign); if (fi) { c.globalAlpha = Math.min(1, fa + 0.2); c.drawImage(fi, sx - fs * 0.5, sy - h * 0.55 - fs * 0.5, fs, fs); c.globalAlpha = 1; }
          for (let q = 0; q < 3; q++) { const ph = ((now / 2600 + q / 3) % 1), sm = bioImg("f_smoke" + (1 + q)); if (!sm) continue; const ss = h * (0.35 + ph * 0.6); c.globalAlpha = (1 - ph) * 0.55 * Math.min(1, fa + 0.3); c.drawImage(sm, sx - ss / 2 + Math.sin(ph * 3 + q) * h * 0.12 + ph * h * 0.2, sy - h * 0.8 - ph * h * 0.9 - ss / 2, ss, ss); }
          const em = bioImg("f_embers"); if (em && bt) { const ph = (now / 1400) % 1, es = h * 0.5; c.globalAlpha = (1 - ph) * fa; c.drawImage(em, sx - es / 2, sy - h * 0.7 - ph * h * 0.5 - es / 2, es, es); } c.globalAlpha = 1; } }
      c.fillStyle = p.owner === 0 ? "#ffb070" : "#f3e3b8"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillText(p.owner === 0 ? p.name + " · 불탔다" : p.prog > 0 && p.capBy === 0 ? "불 붙는 중…" : p.name, sx, sy + r + 14); continue; }
    { const fl = bioImg("x_flag"); if (fl) { const h = 58 * Math.max(0.7, cam.z), w = h * fl.width / fl.height; if (p.owner !== 0) c.filter = "grayscale(0.85) brightness(0.8)"; c.drawImage(fl, sx - w * 0.3, sy - h * 0.95, w, h); c.filter = "none"; } /* 거점: 그림 깃발 (우리 것이면 붉은 깃발, 아니면 빛바랜 깃발) */
      else { c.fillStyle = p.owner === 0 ? "#c8402f" : "#c8653a"; c.fillRect(sx - 2, sy - 26 * Math.max(0.6, cam.z), 3, 26 * Math.max(0.6, cam.z)); } }
    c.fillStyle = "#f3e3b8"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; if (!(W.def.raid && TWR.ok)) c.fillText(p.kind === "hq" ? "적 본진" : W.def.raid ? p.name : "거점", sx, sy + r + 14);
  }
  if (W.heroI !== undefined && W.alive[W.heroI] && W.die[W.heroI] <= 0) { const [hx, hy] = w2s(W.x[W.heroI], W.y[W.heroI]), z = cam.z, rr = 15 * z, t = performance.now() / 1000; // 주인공 발밑 금색 원 (크기 대신 표시로 구분)
    c.save(); c.lineWidth = Math.max(1.5, 2.2 * z); c.strokeStyle = "rgba(255,206,90," + (0.75 + 0.2 * Math.sin(t * 3)) + ")"; c.shadowColor = "rgba(255,190,60,.8)"; c.shadowBlur = 6 * z; c.beginPath(); c.ellipse(hx, hy, rr, rr * 0.42, 0, 0, 6.283); c.stroke(); c.restore(); }
  for (const S of W.squads) { if (!S.officer || !S.alive) continue; const m = S.members.find(j => W.alive[j] && W.die[j] <= 0); if (m === undefined) continue; // 부장 발밑 금색 고리 (적이라 붉은 금색)
    const [ox, oy] = w2s(W.x[m], W.y[m]), z = cam.z, rr = 13 * z * S.officer.scale; c.save(); c.lineWidth = Math.max(1.5, 2 * z); c.strokeStyle = "rgba(255,170,60,.85)"; c.beginPath(); c.ellipse(ox, oy, rr, rr * 0.42, 0, 0, 6.283); c.stroke(); c.restore(); }
  for (const S of W.squads) { if (!S.compRef || S.side || !S.alive) continue; const tr = compTier(S.compRef.lv || 1); if (!tr) continue; const m = S.members.find(j => W.alive[j] && W.die[j] <= 0); if (m === undefined) continue; // 숙련(청동)·명장(금빛) 장수 발밑 고리
    const [ox, oy] = w2s(W.x[m], W.y[m]), z = cam.z, rr = 13 * z, pul = tr === 2 ? 0.75 + 0.25 * Math.sin(performance.now() / 260) : 0.8; c.save(); c.lineWidth = Math.max(1.5, (tr === 2 ? 2.6 : 2) * z); c.strokeStyle = tr === 2 ? `rgba(255,215,90,${pul})` : "rgba(196,128,62,.85)";
    if (tr === 2) { c.shadowColor = "rgba(255,210,80,.9)"; c.shadowBlur = 8 * z; } c.beginPath(); c.ellipse(ox, oy, rr, rr * 0.42, 0, 0, 6.283); c.stroke(); c.restore(); }
}
const GROUND_PROPS = new Set(["ridge", "rockridge", "gully", "outcrop", "deadtree", "scrub", "fence", "knoll", "reedbed", "mossrock", "bamboo", "hedge", "debris"]); /* 그림 자체가 땅인 소품(그림자 없음) */
const FIELD_WALL_TAGS = new Set(["city", "gate", "ring", "bld"]); /* bld = 성 안 건물 밑동(그림은 FieldPainter.city) */ /* 그림이 따로 있거나(성벽·성문) 보이지 않는 벽(결투장) */
// 삼국지 천하대결 · 언덕과 성벽 그리기 (바닥 위, 병사 아래)
// 그림 규격(art brief): 위에서 약 55도로 내려다본 각도, 왼쪽 위 빛. 그림 쪽 비율은 FIELD_ART에서 맞춘다.