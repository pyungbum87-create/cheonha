// [fx_spawn.js] 판 규칙이 낸 사건(fxq) → 화면 효과·소리로 바꾸기 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
function spawnFx(W) {
  for (const f of W.fxq) { if (FXH[f.k]) { FXH[f.k](f); continue; }
    if (f.k === "die") { SFX.play("die"); for (let k = 0, n = P.length > P_BUSY ? 1 : 3; k < n; k++) P.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 20, l: 0.6, l0: 0.6, s: 7, c: [0.55, 0.5, 0.42], add: false }); }
    else if (f.k === "impact") { for (let k = 0, n = P.length > P_BUSY ? (Math.random() < 0.5 ? 1 : 0) : 5; k < n; k++) P.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80, l: 0.4, l0: 0.4, s: 10, c: [1, 0.85, 0.55], add: true }); }
    else if (f.k === "land") { if (Math.random() < 0.3) P.push({ x: f.x, y: f.y, vx: 0, vy: -6, l: 0.3, l0: 0.3, s: 5, c: [0.6, 0.55, 0.45], add: false }); }
    else if (f.k === "banner") showBanner(f.text);
    else if (FX_EXTRA[f.k]) FX_EXTRA[f.k](f); /* 삼국지 천하대결: 새 효과는 표에 더한다 (분기 늘리지 않음) */
    else if (f.k === "skline") { for (let q = 0; q < 26; q++) { const u = q / 25 * f.len; P.push({ x: f.x + f.ux * u + (Math.random() - 0.5) * 8, y: f.y + f.uy * u - 8 + (Math.random() - 0.5) * 8, vx: f.ux * 40, vy: f.uy * 40 - 20, l: 0.45 + q * 0.006, l0: 0.6, s: 12, c: f.c, add: true }); } buzz(15); } /* 고유 기술: 직선(관룡창·질풍돌격) */
    else if (f.k === "skring") { const n = Math.min(40, 12 + f.r / 4 | 0); for (let q = 0; q < n; q++) { const an = q / n * 6.283; P.push({ x: f.x + Math.cos(an) * f.r, y: f.y + Math.sin(an) * f.r * 0.62, vx: 0, vy: -18, l: Math.min(1.4, f.dur || 0.8), l0: Math.min(1.4, f.dur || 0.8), s: 10, c: f.c, add: true }); } } /* 고유 기술: 범위(철벽진·낙성우·군신호령) */
    else if (f.k === "tip") { if (typeof toast === "function") toast(f.text, 1.8); }
    else if (f.k === "ev") { if (typeof CTL !== "undefined") CTL.ev[f.type] = (CTL.ev[f.type] || 0) + 1; const h = ON_EVENT[f.type]; if (h) h(f.data || {}); }
    else if (f.k === "rein") { updateUI(true); }
    else if (f.k === "hslash") { UI.hsT = performance.now(); UI.hsP = f.big ? "_atk3" : W.comboI === 2 ? "_atk2" : "_atk"; HSL.push({ x: f.x, y: f.y, a: f.a, big: f.big, n: HSL.n = (HSL.n || 0) + 1, t0: performance.now() }); SFX.play("swing", f.big); if (f.n) { UI.hstop = performance.now() + (f.big ? 80 : 60); HUDC.combo += f.n; HUDC.t = performance.now(); if (f.big) { shake(140, 4); buzz(20); } } }
    else if (f.k === "dodge") { DUST.push({ k: "dust_s", x: f.x, y: f.y - 4, t0: performance.now(), dur: 450, w0: 30, w1: 55 }); SFX.play("dodge"); /* 잔상은 장수 그림으로 직접 그림(GHO) */ for (let q = 0; q < 8; q++) P.push({ x: f.x + (Math.random() - 0.5) * 12, y: f.y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 20, l: 0.35, l0: 0.35, s: 14, c: [0.75, 0.68, 0.55], add: false }); }
    else if (f.k === "perfect") { UI.capSlow = performance.now() + 500; showBanner("완벽한 회피! 반격하라", false); buzz(25); PERF.t = performance.now(); shake(60, 2); for (let q = 0; q < 20; q++) { const an = q / 20 * 6.283; P.push({ x: f.x, y: f.y - 10, vx: Math.cos(an) * 90, vy: Math.sin(an) * 60, l: 0.5, l0: 0.5, s: 9, c: [1, 0.85, 0.45], add: true }); } }
    else if (f.k === "counter") { UI.ctT = performance.now(); UI.hstop = performance.now() + 120; shake(200, 7); buzz(40); showBanner("반 격 !", true); }
    else if (f.k === "bwarn") { BWARN.push({ x: f.x, y: f.y, bi: f.bi, t0: performance.now(), dur: f.dur * 1000, r: f.r || 34 }); SFX.play("warn"); }
    else if (f.k === "bslam") { GDEC.push({ k: (f.r || 34) > 30 ? "crack" : "crack_s", x: f.x, y: f.y, w: (f.r || 34) * 2.6, t0: performance.now(), life: 4000, W }); if (GDEC.length > 12) GDEC.shift(); DUST.push({ k: "dust", x: f.x, y: f.y - 8, t0: performance.now(), dur: 700, w0: 50, w1: 110 }, { k: "rocks", x: f.x, y: f.y - 20, t0: performance.now(), dur: 450, w0: 40, w1: 80 }); OFX.push({ k: "shock", x: f.x, y: f.y, t0: performance.now(), dur: 420, w0: 40, w1: (f.r || 34) * 3, rot: 0 }, { k: "impact", x: f.x, y: f.y - 10, t0: performance.now(), dur: 260, w0: 50, w1: 90, rot: 0 }); SFX.play("slam"); shake(260 + ((f.tier || 1) - 1) * 80, (f.hit ? 10 : 6) + ((f.tier || 1) - 1) * 2); buzz(f.hit ? 60 : 25); HSL.push({ x: f.x, y: f.y, a: 0, big: true, wave: true, t0: performance.now() }); for (let q = 0; q < 24; q++) { const an = q / 24 * 6.283; P.push({ x: f.x, y: f.y, vx: Math.cos(an) * 120, vy: Math.sin(an) * 70, l: 0.45, l0: 0.45, s: 16, c: [0.55, 0.45, 0.32], add: false }); } }
    else if (f.k === "hhit") { OFX.push({ k: f.big ? "impact" : "spark", x: f.x, y: f.y - 14, t0: performance.now(), dur: f.big ? 260 : 180, w0: f.big ? 40 : 26, w1: f.big ? 70 : 40, rot: Math.random() * 6.28 }); SFX.play("hit", f.big); if (DNUM.length < 40) DNUM.push({ x: f.x, y: f.y - 20, v: f.v, big: f.big, t0: performance.now(), dx: (Math.random() - 0.5) * 14 }); for (let q = 0; q < (f.big ? 10 : 6); q++) { const an = Math.random() * 6.283, sp = 60 + Math.random() * 90; P.push({ x: f.x, y: f.y - 10, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 30, l: 0.22, l0: 0.22, s: f.big ? 7 : 5, c: [1, 0.88, 0.55], add: true }); } }
    else if (f.k === "hmusou") { UI.muT = performance.now(); HSL.push({ x: f.x, y: f.y, a: 0, big: true, wave: true, t0: performance.now() }); UI.hstop = performance.now() + 110; SFX.play("musou"); shake(320, 8); buzz([30, 40, 30]); UI.capSlow = performance.now() + 500; showBanner("무 쌍 !", true); for (let k = 0; k < 36; k++) { const an = k / 36 * 6.283; P.push({ x: f.x, y: f.y, vx: Math.cos(an) * 260, vy: Math.sin(an) * 260, l: 0.5, l0: 0.5, s: 14, c: [1, 0.8, 0.4], add: true }); } }
  }
  W.fxq.length = 0; if (P.length > P_CAP) P.splice(0, P.length - P_CAP);
}
const GROW_NAME = ["", "백인대 (100명)", "천인대 (1,000명)", "오천 대군 (5,000명)", "만인 대군 (10,000명)"];
function burst(x, y, col, n = 14) { for (let k = 0; k < n; k++) P.push({ x, y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 140, l: 0.7, l0: 0.7, s: 12, c: col, add: true }); }
const ON_EVENT = {
  reinforce_arrive: d => { showBanner(`지원군 ${(d.amount || 0).toLocaleString()}명 합류!`); updateUI(true); },
  corps_grow: d => showBanner(GROW_NAME[d.level] || "", true),
  formation_change: d => { if (d.tag === "regroup") showBanner("재정비"); else if (d.tag === "rally") showBanner("집결"); },
  morale_rise: () => showBanner("사기 충천!"),
  morale_break: () => showBanner("아군 부대가 무너진다!"),
  enemy_retreat: d => { showBanner("적 부대 후퇴!"); burst(d.x, d.y, [1, 0.6, 0.4]); },
  point_capture: d => { if (W && W.def.raid) SFX.play("fire"); else SFX.play("cheer"); showBanner(d.say || (W && W.def.raid ? `${d.name} 불탔다!` : W && W.def.ext ? `${d.name || "거점"} 차지!` : `${d.name || "거점"} 확보! 지원군 해금`)); burst(d.x, d.y, [0.6, 0.85, 1], 20); },
  point_lost: d => showBanner(`${d.name || "거점"}을 빼앗겼다`),
  hq_fall: d => { showBanner("적 본진 함락!", true); burst(d.x, d.y, [1, 0.85, 0.5], 30); },
  flank_complete: d => { showBanner("포위 완성!"); burst(d.x, d.y, [1, 0.85, 0.5]); },
  general_skill: d => showBanner(`${d.name} · ${d.act}`),
  victory: () => SFX.play("cheer"), defeat: () => {},
  captain_slain: d => { showBanner(d.escape ? `적장 ${jo(d.name, "이/가")} 패해 달아난다!` : `적장 ${jo(d.name, "을/를")} 베었다!`, true); UI.capSlow = performance.now() + 1100; burst(d.x, d.y, [1, 0.5, 0.3], 34); burst(d.x, d.y, [1, 0.9, 0.5], 28);
    for (let k = 0; k < 28; k++) { const an = k / 28 * 6.283; P.push({ x: d.x, y: d.y, vx: Math.cos(an) * 220, vy: Math.sin(an) * 220, l: 0.55, l0: 0.55, s: 16, c: [1, 0.78, 0.4], add: true }); } },
};