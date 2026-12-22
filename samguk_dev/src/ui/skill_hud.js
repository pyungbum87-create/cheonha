// [skill_hud.js] 장수 자동 기술 표시 (2026-12-22): 내 장수의 기술 칩(이름 + 남은 시간), 기술을 쓸 때 장수 머리 위 이름표
class SkillHud {
  static NAMES = []; /* 떠 있는 이름표 { S, n, side, t0 } */
  static reset() { SkillHud.sig = ""; SkillHud.NAMES.length = 0; const el = $("#skBar"), er = $("#skBarR"); if (el) el.innerHTML = ""; if (er) er.innerHTML = ""; }
  static chips(S) { return S && S.psk ? S.psk.map((A, j) => `<span class="skc" data-j="${j}"><i></i><b>${ExtBattle.clean(A.n)}</b><em></em></span>`).join("") : ""; }
  static fill(box, S) {
    if (!box || !S || !S.psk) return; const W0 = W; box.querySelectorAll(".skc").forEach((el, j) => { const A = S.psk[j]; if (!A) return; const left = Math.max(0, A.at - W0.t), sec = left > 0.5 ? String(Math.ceil(left)) : "", on = W0.t < A.at - A.cd + 1.1 && A.at - A.cd > 0;
      const p = Math.round((1 - Math.min(1, left / A.cd)) * 50) * 2; if (el._p !== p) { el._p = p; el.firstChild.style.transform = `scaleX(${p / 100})`; } if (el._s !== sec) { el._s = sec; el.lastChild.textContent = sec; } if (el._o !== on) { el._o = on; el.classList.toggle("on", on); } }); }
  static tick() {
    if (!W || !W.def.ext) return; const H = W.squads[W.heroS], B = W.def.duel ? W.squads.find(S => S.side === 1 && S.boss) : null, sig = (H && H.psk ? H.psk.length : 0) + "/" + (B && B.psk ? B.psk.length : 0) + W.seed;
    const L = $("#skBar"), R = $("#skBarR"); if (SkillHud.sig !== sig || SkillHud.W !== W) { SkillHud.sig = sig; SkillHud.W = W; SkillHud.NAMES.length = 0; L.style.top = R.style.top = (topH + 34) + "px"; L.innerHTML = SkillHud.chips(H); R.innerHTML = SkillHud.chips(B); }
    L.style.visibility = W.heroDown ? "hidden" : ""; SkillHud.fill(L, H); SkillHud.fill(R, B);
  }
  static cast(f) { const S = W.squads[f.sq]; if (!S) return; const now = performance.now(); if (S.hero) UI.muT = now; SkillHud.NAMES.push({ S, n: f.n, side: f.side, t0: now }); if (SkillHud.NAMES.length > 5) SkillHud.NAMES.shift(); SFX.play(S.hero ? "swing" : "warn", true); }
  static draw(c, now) {
    for (let k = SkillHud.NAMES.length - 1; k >= 0; k--) { const N = SkillHud.NAMES[k], p = (now - N.t0) / 1300; if (p >= 1) { SkillHud.NAMES.splice(k, 1); continue; }
      const m = N.S.members.find(j => W.alive[j]); if (m === undefined) continue; const [x, y0] = w2s(W.x[m], W.y[m]), y = Math.max(topH + 74, y0 - 62 * cam.z - 8 - p * 10), a = p < 0.8 ? 1 : (1 - p) / 0.2;
      c.save(); c.globalAlpha = a; c.font = "bold 14px 'Gowun Batang', serif"; const w = c.measureText(N.n).width + 20, x1 = Math.max(6, Math.min(SW - w - 6, x - w / 2)); c.fillStyle = N.side ? "#4a1712" : "#f3e6c6"; c.strokeStyle = N.side ? "#d8574a" : "#a3322a"; c.lineWidth = 1.5; c.beginPath(); if (c.roundRect) c.roundRect(x1, y - 13, w, 24, 4); else c.rect(x1, y - 13, w, 24); c.fill(); c.stroke();
      c.textAlign = "center"; c.noStroke = true; c.fillStyle = N.side ? "#ffd9cc" : "#7a1f16"; c.fillText(N.n, x1 + w / 2, y + 4); c.noStroke = false; c.restore(); }
  }
}
FX_ON.skname = f => SkillHud.cast(f);
