// [naval_painter.js] 수군전 그림 (2026-12-22): 강물·물살·배·불·불화살·가라앉기. 배는 바닥 층(bg)에, 병사는 그 위(gl)에 그려져 갑판에 선 것처럼 보인다
class NavalPainter {
  static alpha = 1; static VOL = []; static SPL = []; static DROP = [];
  static ART = { a: "b_ship_a", e: "b_ship_e", aF: "b_flag_a", eF: "b_flag_e" };
  static WARM = ["b_ship_a", "b_ship_e", "b_flag_a", "b_flag_e", "t_river", "p_reedbed", "p_reeds", "f_fire1", "f_fire2", "f_fire3", "f_fire4", "f_smoke1", "f_smoke2"];
  /** 배 그림의 갑판 가운데(그림 안 비율) — tools/hero/ship_art.py가 잰 값 */
  static at(s) { const k = NavalPainter.alpha; return [s.px === undefined ? s.x : s.px + (s.x - s.px) * k, s.py === undefined ? s.y : s.py + (s.y - s.py) * k]; }
  static sea(c, W) {
    const z = cam.z, t = performance.now() / 1000, P = bioPat(c, "t_river"), s2 = 300 * z / 512, [ox, oy] = w2s(0, 0);
    c.fillStyle = "#2f5a63"; c.fillRect(0, 0, SW, SH);
    if (P) { P.setTransform(new DOMMatrix([s2, 0, 0, s2, ox + t * 5 * z, oy + t * 3 * z])); c.fillStyle = P; c.fillRect(0, 0, SW, SH);
      if (qLevel >= 1.5) { P.setTransform(new DOMMatrix([s2 * 1.37, 0, 0, s2 * 1.37, ox - t * 7 * z, oy + t * 6 * z])); c.globalAlpha = 0.35; c.fillRect(0, 0, SW, SH); c.globalAlpha = 1; } }
    for (const [wx, dir] of [[18, 1], [732, -1]]) { const [sx] = w2s(wx, 0), w = 70 * z, g = c.createLinearGradient(sx - dir * w * 0.3, 0, sx + dir * w, 0); g.addColorStop(0, "#6d5a38"); g.addColorStop(0.32, "rgba(109,90,56,.85)"); g.addColorStop(0.5, "rgba(190,200,180,.35)"); g.addColorStop(1, "rgba(60,90,90,0)");
      c.fillStyle = "#6d5a38"; if (dir > 0) c.fillRect(-10, 0, sx - w * 0.3 + 10, SH); else c.fillRect(sx + w * 0.3, 0, SW, SH); c.fillStyle = g; c.fillRect(Math.min(sx - dir * w * 0.3, sx + dir * w), 0, w * 1.3, SH); } /* 양쪽 강기슭 */
    const R = bioImg("p_reedbed"); if (R) for (let k = 0; k < 14; k++) { const wy = 60 + k * 112 + (k * 37 % 50), L = k % 2, [sx, sy] = w2s(L ? 742 : 8, wy), w = (70 + k * 13 % 30) * z, h = w * R.height / R.width; if (sy < -10 || sy - h > SH) continue; c.drawImage(R, sx - w / 2, sy - h, w, h); }
  }
  static draw(c, W) {
    NavalPainter.sea(c, W); const F = W.naval; if (!F) return; const z = cam.z, t = performance.now() / 1000, L = F.ships.slice().sort((a, b) => a.y - b.y);
    for (const s of L) NavalPainter.wake(c, s, z, t); for (const s of L) NavalPainter.ship(c, W, s, z, t);
  }
  /* 항적: 배 뒤로 벌어지는 물살 두 갈래(속도에 따라 길이), 뱃머리 물보라 */
  static wake(c, s, z, t) {
    if (s.sink > 0.4) return; const [x, y] = NavalPainter.at(s), v = Math.hypot(s.vx, s.vy), fwd = s.vy * s.up > 0, k = Math.min(1, v / 60), up = s.up, [sx, sy] = w2s(x, y), B = Ship.B * z, H = Ship.L * z;
    c.lineCap = "round"; const g = c.createRadialGradient(sx, sy, B * 0.2, sx, sy, B); g.addColorStop(0, "rgba(10,30,36,.55)"); g.addColorStop(0.7, "rgba(10,30,36,.28)"); g.addColorStop(1, "rgba(10,30,36,0)"); c.save(); c.translate(sx, sy); c.scale(0.8, H / B * 0.62); c.translate(-sx, -sy); c.fillStyle = g; c.fillRect(sx - B, sy - B, B * 2, B * 2); c.restore(); /* 배 밑 그늘 */
    if (k < 0.08 || !fwd) return; for (let q = 0; q < 3; q++) { const p = (t * (0.7 + k * 0.6) + q / 3 + s.ph) % 1, a = (1 - p) * 0.42 * k, w = B * (0.32 + p * (0.35 + 0.4 * k)), yy = sy - up * H * (0.18 + p * (0.3 + 0.55 * k)); c.strokeStyle = `rgba(225,240,240,${a})`; c.lineWidth = (3 - 2 * p) * z * 0.8; c.beginPath(); c.moveTo(sx - w, yy); c.quadraticCurveTo(sx, yy + up * 14 * z, sx + w, yy); c.stroke(); }
    c.strokeStyle = `rgba(240,248,248,${0.55 * k})`; c.lineWidth = 2.2 * z; const by = sy + up * H * 0.44; c.beginPath(); c.moveTo(sx - B * 0.42, by - up * H * 0.16); c.quadraticCurveTo(sx - B * 0.2, by, sx, by + up * 3 * z); c.quadraticCurveTo(sx + B * 0.2, by, sx + B * 0.42, by - up * H * 0.16); c.stroke(); /* 뱃머리 물살 */
  }
  static ship(c, W, s, z, t) {
    const im = bioImg(NavalPainter.ART[(s.side ? "e" : "a") + (s.flag ? "F" : "")]), [x, y] = NavalPainter.at(s), [sx, sy0] = w2s(x, y), sk = s.sink || 0; if (sk >= 1) return;
    const h = Ship.L * (s.flag ? 1.18 : 1.08) * z, hit = Math.max(0, 1 - (W.t - s.hitT) / 0.5), sy = sy0 + Fleet.bob(W, s) * z + sk * 16 * z, w = im ? h * im.width / im.height : Ship.B * z;
    c.save(); c.translate(sx + (hit ? Math.sin(t * 60) * 3 * hit : 0), sy); c.rotate(s.heel * 0.06 + Math.sin(t * 1.7 + s.ph) * 0.008 + sk * 0.22 * (s.id % 2 ? 1 : -1)); c.scale(1 - sk * 0.12, 1 - sk * 0.3); c.globalAlpha = sk > 0.35 ? Math.max(0, 1 - (sk - 0.35) / 0.65) : 1;
    if (im) c.drawImage(im, -w / 2, -h / 2, w, h); else { c.fillStyle = s.side ? "#3a4256" : "#6a3a28"; c.beginPath(); c.ellipse(0, 0, w / 2, h / 2, 0, 0, 6.283); c.fill(); }
    if (sk) { c.globalCompositeOperation = "source-atop"; } c.restore();
    if (sk) for (let q = 0; q < 6; q++) { const p = (t * 0.8 + q / 6) % 1, a = (1 - p) * 0.5; c.strokeStyle = `rgba(230,242,242,${a})`; c.lineWidth = 2 * z; c.beginPath(); c.ellipse(sx, sy, w * (0.3 + p * 0.6), h * (0.2 + p * 0.3), 0, 0, 6.283); c.stroke(); }
    if (s.fire > 0 || (sk && sk < 0.5)) NavalPainter.fire(c, s, sx, sy, w, h, z, t);
  }
  static fire(c, s, sx, sy, w, h, z, t) { for (let q = 0; q < 4; q++) { const im = bioImg("f_fire" + (1 + ((Math.floor(t * 9) + q) % 4))); if (!im) continue; const fx = sx + ((q * 0.37 + s.ph) % 1 - 0.5) * w * 0.62, fy = sy + ((q * 0.53 + s.ph * 0.7) % 1 - 0.5) * h * 0.55, fh = (26 + q * 5) * z, fw = fh * im.width / im.height; c.drawImage(im, fx - fw / 2, fy - fh, fw, fh); }
    const sm = bioImg("f_smoke1"); if (sm) for (let q = 0; q < 2; q++) { const p = (t * 0.35 + q / 2 + s.ph) % 1, r = (30 + p * 46) * z; c.globalAlpha = 0.42 * (1 - p); c.drawImage(sm, sx - r / 2 + p * 16 * z, sy - h * 0.2 - p * 80 * z - r / 2, r, r); c.globalAlpha = 1; } }
  /* 병사 위에 덮는 층(ov): 불화살 줄기, 물보라, 배 체력 */
  static over(c, W, now) {
    const F = W.naval, z = cam.z; if (!F) return;
    for (let k = NavalPainter.VOL.length - 1; k >= 0; k--) { const V = NavalPainter.VOL[k], p = (now - V.t0) / 950; if (p >= 1.05) { NavalPainter.VOL.splice(k, 1); continue; } for (let q = 0; q < 7; q++) { const e = Math.min(1, p * 1.05 - q * 0.012); if (e <= 0) continue; const at = e2 => { const [a, b] = w2s(V.x0 + (q - 3) * 7, V.y0), [d, f] = w2s(V.x1 + (q - 3) * 9, V.y1 + (q % 3 - 1) * 16); return [a + (d - a) * e2, b + (f - b) * e2 - Math.sin(e2 * Math.PI) * 46 * z]; }, [x, y] = at(e), [x2, y2] = at(Math.max(0, e - 0.07));
        c.strokeStyle = "rgba(255,170,70,.9)"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x, y); c.stroke(); c.fillStyle = "#fff0b0"; c.beginPath(); c.arc(x, y, 2.6, 0, 6.283); c.fill(); } }
    for (let k = NavalPainter.SPL.length - 1; k >= 0; k--) { const S = NavalPainter.SPL[k], p = (now - S.t0) / 700; if (p >= 1) { NavalPainter.SPL.splice(k, 1); continue; } const [x, y] = w2s(S.x, S.y); c.fillStyle = `rgba(232,244,246,${0.85 * (1 - p)})`; for (let q = 0; q < 16; q++) { const a = q * 0.393 + S.ph, r = (14 + q % 4 * 9) * S.k * z * p * 1.6; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6 - Math.sin(p * Math.PI) * (18 + q % 5 * 6) * z * S.k, (3.6 - 2 * p) * z * 0.7, 0, 6.283); c.fill(); } }
    for (const s of F.ships) { if (s.sink) continue; const [x, y] = NavalPainter.at(s), [sx, sy] = w2s(x, y - Ship.L * 0.5), w = 58 * Math.min(1.3, z), yy = Math.max(topH + 66, sy - 4 * z); if (sx < -60 || sx > SW + 60 || yy > SH - botH - 10) continue;
      c.fillStyle = "rgba(20,16,12,.75)"; c.fillRect(sx - w / 2 - 1, yy - 1, w + 2, 7); c.fillStyle = s.side ? "#5f7fd0" : "#d8574a"; c.fillRect(sx - w / 2, yy, w * Math.max(0, s.hp / s.hp0), 5); c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillStyle = s.side ? "#d6e0ff" : "#ffe0d2"; c.fillText((s.side ? "적 " : "") + (s.flag ? "기함" : s.side ? "전선" : NavalStage.NAME(s.id)) + (s.fire > 0 ? " · 불" : s.tie ? " · 접전" : s.mode === "ram" ? " · 돌격" : s.mode === "guard" ? " · 방어" : ""), sx, yy - 4); }
  }
  static splash(x, y, k) { NavalPainter.SPL.push({ x, y, k, t0: performance.now(), ph: Math.random() * 6 }); }
}
FX_ON.firevolley = f => { NavalPainter.VOL.push(Object.assign({ t0: performance.now() }, f)); SFX.play("swing", true); };
FX_ON.ramhit = f => { NavalPainter.splash(f.x, f.y, 1.5); shake(380, 9); buzz(40); SFX.play("slam"); };
FX_ON.shipsink = f => { NavalPainter.splash(f.x, f.y, 1.8); shake(260, 6); SFX.play("fire"); };
{ const land = FX_ON.bslam; FX_ON.bslam = f => { if (!W || !W.naval) return land(f); NavalPainter.splash(f.x, f.y, 0.7); if (f.hit) { OFX.push({ k: "impact", x: f.x, y: f.y - 10, t0: performance.now(), dur: 260, w0: 40, w1: 74, rot: 0 }); SFX.play("hit", true); } }; } /* 물 위에서는 땅이 갈라지지 않는다 */
