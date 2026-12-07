// [input_sound.js] 조이스틱 입력 보내기, 효과음(SFX), 화면 흔들림·진동 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
function joySend() { if (!W || W.heroI === undefined) return; let x = 0, y = 0; if (JOY.on) { const dx = JOY.x - JOY.ox, dy = JOY.y - JOY.oy, d = Math.hypot(dx, dy); if (d > 6) { const m = Math.min(1, d / 50); x = Math.round(dx / d * m * 10) / 10; y = Math.round(dy / d * m * 10) / 10; } }
  const key = x + "," + y; if (key !== JOY.last) { JOY.last = key; enqueue({ k: "hmove", x, y }); } }
(() => { const z = document.getElementById("joyZone");
  z.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); heroMode(); JOY.on = true; JOY.id = e.pointerId; JOY.ox = JOY.x = e.clientX; JOY.oy = JOY.y = e.clientY; z.setPointerCapture(e.pointerId); joySend(); });
  z.addEventListener("pointermove", e => { if (JOY.on && e.pointerId === JOY.id) { JOY.x = e.clientX; JOY.y = e.clientY; joySend(); } });
  const up = e => { if (e.pointerId === JOY.id) { JOY.on = false; JOY.id = -1; joySend(); } }; z.addEventListener("pointerup", up); z.addEventListener("pointercancel", up);
  new MarkMenu("gCharge", "cmdMenu", { items: cmdItems, pick: cmdPick, tip: "전군 지휘 · 밀어서 고르기", cls: "cmdopen" }); /* 2026-12-05 호위↔돌격 단추 → 지휘 단추(4방향) */
  { /* 2026-12-04 진형 버튼: 누르면 0.15초 뒤 둘레에 4개가 펼쳐짐(시간 0.5배) → 손 뗀 쪽으로 고름. 바로 밀어 떼도 됨(숙련). 그냥 톡 누르면 펼친 채 두고 눌러 고름 */
    const b = document.getElementById("formBtn"), m = document.getElementById("formMenu");
    b.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); if (!W) return; if (UI.formOpen && FM.sticky) { formMenuOpen(false); return; } heroMode(); FM.id = e.pointerId; FM.x0 = e.clientX; FM.y0 = e.clientY; FM.dir = null; FM.on = true; b.setPointerCapture(e.pointerId); clearTimeout(FM.timer); FM.timer = setTimeout(() => { if (FM.on) formMenuOpen(true); }, 150); });
    b.addEventListener("pointermove", e => { if (!FM.on || e.pointerId !== FM.id) return; FM.dir = formDir(e.clientX - FM.x0, e.clientY - FM.y0); formHi(FM.dir); });
    const up = e => { if (!FM.on || e.pointerId !== FM.id) return; FM.on = false; clearTimeout(FM.timer); if (FM.dir) formPick(FM.dir); else { formMenuOpen(true); FM.sticky = true; } };
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", e => { FM.on = false; clearTimeout(FM.timer); formMenuOpen(false); });
    m.addEventListener("pointerdown", e => { e.stopPropagation(); const o = e.target.closest("[data-fd]"); if (o && !o.disabled) formPick(o.dataset.fd); else formMenuOpen(false); });
    document.addEventListener("pointerdown", e => { if (UI.formOpen && FM.sticky && !e.target.closest("#formMenu,#formBtn")) formMenuOpen(false); }, true); }
  document.getElementById("cryBtn").addEventListener("pointerdown", e => { e.stopPropagation(); if (W && !(W.cryCd > 0)) enqueue({ k: "cry" }); });
  document.getElementById("musouBtn").addEventListener("pointerdown", e => { e.stopPropagation(); if (W && W.musou >= 100) enqueue({ k: "musou" }); });
  document.getElementById("dodgeBtn").addEventListener("pointerdown", e => { e.stopPropagation(); if (W && !(W.dodgeCd > 0)) enqueue({ k: "dodge" }); });
  const KS = {}; addEventListener("keydown", e => { const k = e.key.toLowerCase(); if (k === " ") { if (W && W.musou >= 100) enqueue({ k: "musou" }); return; } if (k === "shift" || k === "k") { if (W && !(W.dodgeCd > 0)) enqueue({ k: "dodge" }); return; } if (!"wasd".includes(k) || k.length !== 1) return; KS[k] = 1; JOY.on = false; const x = (KS.d ? 1 : 0) - (KS.a ? 1 : 0), y = (KS.s ? 1 : 0) - (KS.w ? 1 : 0), m = Math.hypot(x, y) || 1; if (W && W.heroI !== undefined) { const key = (x / m) + "," + (y / m); if (key !== JOY.last) { JOY.last = key; enqueue({ k: "hmove", x: x / m, y: y / m }); } } });
  addEventListener("keyup", e => { const k = e.key.toLowerCase(); if (!"wasd".includes(k) || k.length !== 1) return; KS[k] = 0; const x = (KS.d ? 1 : 0) - (KS.a ? 1 : 0), y = (KS.s ? 1 : 0) - (KS.w ? 1 : 0), m = Math.hypot(x, y) || 1; if (W && W.heroI !== undefined) { JOY.last = (x / m) + "," + (y / m); enqueue({ k: "hmove", x: x / m, y: y / m }); } });
})();
const HSL = [], HUDC = { combo: 0, t: 0 }, DNUM = [], BWARN = [], PERF = { t: -9999 }, HURT = { hp: -1, t: 0, W: null };
// HIT-1 손맛: 임시 효과음(웹오디오 합성, 그림·음원 파일 없음) · 화면 흔들림 · 진동 — 화면 전용, 전투 계산과 무관
/* 2026-12-05 효과음: plinkfx(코드로 만든 소리, 4가지 변형·소리 크기 맞춤)로 바꿈. 표에 없거나 plinkfx가 없으면 아래 직접 합성 소리로.
   [소리 이름, 볼륨, 큰 판(big)일 때 소리 이름] */
const SFX_PFX = { dodge: ["whoosh", 0.35], slam: ["explosion-distant", 0.55], musou: ["explosion", 0.5], die: ["body-fall", 0.2], ui: ["tap", 0.22] };
/* 2026-12-05 사장님 "때리는 소리가 깡깡, 옛날 RPG 느낌" → 지피티 상의('게임 전투 화면 상담'): 타격음은 금속이 아니라 '묵직한 몸통 충돌'이 본체.
   plinkfx는 음악처럼 들리는 소리(승리·레벨업·딩동 등)를 빼고 바람·쓰러짐·폭발·단추만 남김. 타격은 아래 SFX.hitL 층 쌓기 합성 */
const SFX_MASTER = 0.72; /* 전체 효과음 크기(1 = 예전). 녹음·합성 모두 이 값을 거침 */
const SFX_GAP = { hit: 60, die: 200, ui: 40, hurt: 450, swing: 90 };
/* 2026-12-05 녹음 효과음(Freesound CC0, sfx/*.mp3, 목록·출처: sfx/CREDITS.md): 지피티 권장대로 '몸통 충돌 녹음 + 합성 저음' 섞기.
   SFX_SMP: 종류 → 함수(재생할 녹음들). 녹음이 아직 안 받아졌으면 false → 예전 합성/plinkfx 소리 */
const SFX_FILES = ["hit0", "hit1", "hit2", "hit3", "hit4", "hit5", "thud", "blade0", "blade1", "swing0", "swing1", "block", "clash", "fall", "grunt", "cry", "crowd", "horn", "amb"];
const rnd6 = () => 0.94 + Math.random() * 0.12, pick = (a) => a[(Math.random() * a.length) | 0];
const SFX_SMP = {
  hit: (S, big) => { S.smp(pick(["hit0", "hit1", "hit2", "hit3", "hit4", "hit5"]), big ? 0.62 : 0.48, rnd6()); if (big) S.smp("thud", 0.58, 0.85 + Math.random() * 0.1); if (Math.random() < 0.35) S.smp(pick(["blade0", "blade1"]), 0.08, rnd6(), 0.004); return true; },
  swing: (S, big) => S.smp(pick(["swing0", "swing1"]), big ? 0.36 : 0.24, rnd6()),
  dodge: S => S.smp("swing1", 0.3, 1.25),
  hurt: S => S.smp("grunt", 0.4, rnd6()),
  die: S => S.smp("fall", 0.15, 0.9 + Math.random() * 0.2),
  perfect: S => S.smp("clash", 0.35, rnd6()),
  block: S => S.smp("block", 0.42, rnd6()),
  slam: S => S.smp("thud", 0.7, 0.72),
  cry: S => S.smp("cry", 0.55, 1) && S.smp("crowd", 0.28, 1, 0.12),
  boss: S => S.smp("horn", 0.48, 1),
  win: S => S.smp("horn", 0.45, 1.06) && S.smp("crowd", 0.26, 1, 0.3),
  lose: S => S.smp("horn", 0.32, 0.78)
};
const SFX = { ac: null, last: {}, on: true,
  pfx(kind, big) { const m = SFX_PFX[kind], P = window.PFX; if (!m || !P) return false; const snd = P.S[(big && m[2]) || m[0]]; if (!snd) return false; try { P.play(snd, { volume: m[1] * SFX_MASTER }); } catch (e) { return false; } return true; },
  ctx() { if (!this.on) return null; try { if (!this.ac) this.ac = new (window.AudioContext || window.webkitAudioContext)(); if (this.ac.state === "suspended") this.ac.resume(); } catch (e) { this.on = false; } return this.ac; },
  noise(a, dur) { const n = (a.sampleRate * dur) | 0, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / n); const s = a.createBufferSource(); s.buffer = b; return s; },
  /* 타격음 4층(지피티 권장값): 저음 충격 160→75Hz 70~150ms / 몸통 150~650Hz 50~130ms(기준) / 천·가죽 0.5~2.5kHz -6dB / 날 2~6kHz 15~50ms -12dB. 높낮이 ±6%, 크기 ±1.5dB 무작위 */
  hitL(a, t, out, big) { const r = 1 + (Math.random() - 0.5) * 0.12, v = Math.pow(10, (Math.random() - 0.5) * 0.15), L = (node, gain, dur, at) => { const g = a.createGain(); g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(gain * v, t + at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur); node.connect(g); g.connect(out); };
    const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime((big ? 140 : 165) * r, t); o.frequency.exponentialRampToValueAtTime((big ? 58 : 75) * r, t + (big ? 0.08 : 0.06)); L(o, big ? 0.85 : 0.6, big ? 0.17 : 0.12, 0); o.start(t); o.stop(t + 0.2);
    const band = (f, q, dur, gain, at, type) => { const n = this.noise(a, dur + 0.02), b = a.createBiquadFilter(); b.type = type || "bandpass"; b.frequency.value = f * r; b.Q.value = q; n.connect(b); L(b, gain, dur, at); n.start(t + at); };
    band(big ? 300 : 380, 0.9, big ? 0.13 : 0.1, big ? 0.75 : 0.6, 0); band(1300, 1.1, 0.07, 0.3, 0.004); band(3800, 0.7, 0.03, big ? 0.06 : 0.08, 0, "highpass"); },
  buf: {}, loading: false,
  loadSmp() { const a = this.ctx(); if (!a || this.loading) return; this.loading = true; for (const k of SFX_FILES) fetch("sfx/" + k + ".mp3").then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => a.decodeAudioData(b, ok, no))).then(d => { this.buf[k] = d; }).catch(() => {}); },
  smp(k, vol, rate, delay) { const a = this.ac, b = this.buf[k]; if (!a || !b) return false; const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = vol; s.connect(g); g.connect(this.bus(a)); s.start(a.currentTime + (delay || 0)); return true; },
  amb(on) { const a = this.ctx(); if (!a) return; if (on && this.buf.amb && !this.ambS) { const s = this.ambS = a.createBufferSource(), g = this.ambG = a.createGain(); s.buffer = this.buf.amb; s.loop = true; g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(0.055, a.currentTime + 1.5); s.connect(g); g.connect(this.bus(a)); s.start(); }
    else if (!on && this.ambS) { const s = this.ambS, g = this.ambG; this.ambS = null; g.gain.setTargetAtTime(0.0001, a.currentTime, 0.4); s.stop(a.currentTime + 2); } }, /* 전장 배경(대군 판만): 군중 함성 8초 고리, 아주 작게 */
  bus(a) { if (!this.comp) { const c = this.comp = a.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 3; c.attack.value = 0.005; c.release.value = 0.15; c.knee.value = 8; const m = this.mst = a.createGain(); m.gain.value = SFX_MASTER; c.connect(m); m.connect(a.destination); } return this.comp; }, /* 2026-12-05 사장님 "소리가 커서 거슬림" → 전체 크기(SFX_MASTER)를 압축기 뒤에서 한 번 더 낮춤 */
  play(kind, big) { const now = performance.now(); if (now - (this.last[kind] || 0) < (SFX_GAP[kind] || 70)) return; this.last[kind] = now; if (!this.on) return; const a0 = this.ctx(); if (a0 && SFX_SMP[kind] && SFX_SMP[kind](this, big)) { if (kind !== "hit") return; const g2 = a0.createGain(); g2.gain.value = 0.22; g2.connect(this.bus(a0)); this.hitL(a0, a0.currentTime, g2, big); /* 녹음 아래 합성 저음을 살짝 깔아 묵직하게 */ return; } if (this.pfx(kind, big)) return; const a = this.ctx(); if (!a) return; const t = a.currentTime, g = a.createGain(); g.connect(this.bus(a));
    if (kind === "swing") { const s = this.noise(a, 0.12), f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(big ? 2600 : 3400, t + 0.1); f.Q.value = 1.2; g.gain.setValueAtTime(big ? 0.22 : 0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); s.connect(f); f.connect(g); s.start(t); }
    else if (kind === "hit") { g.gain.value = 0.55; this.hitL(a, t, g, big);
      const s = this.noise(a, 0.05), g2 = a.createGain(), f = a.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 1800; g2.gain.setValueAtTime(0.18, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(f); f.connect(g2); g2.connect(this.bus(a)); s.start(t); }
    else if (kind === "dodge") { const s = this.noise(a, 0.18), f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(400, t + 0.18); g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); s.connect(f); f.connect(g); s.start(t); }
    else if (kind === "hurt") { const o = a.createOscillator(); o.type = "square"; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.15); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g); o.start(t); o.stop(t + 0.17); }
    else if (kind === "warn") { const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(880, t + 0.5); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); o.connect(g); o.start(t); o.stop(t + 0.62); }
    else if (kind === "slam") { const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.4); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45); o.connect(g); o.start(t); o.stop(t + 0.46); const s = this.noise(a, 0.3), f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900; s.connect(f); f.connect(g); s.start(t); }
    else if (kind === "fire") { const s = this.noise(a, 2.2), f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 700; f.Q.value = 0.6; g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2); s.connect(f); f.connect(g); s.start(t);
      for (let q = 0; q < 14; q++) { const c = this.noise(a, 0.03), g2 = a.createGain(), tt = t + 0.1 + Math.random() * 1.8; g2.gain.setValueAtTime(0.25 * Math.random(), tt); c.connect(g2); g2.connect(this.bus(a)); c.start(tt); } }
    else if (kind === "cheer") { for (let q = 0; q < 4; q++) { const s = this.noise(a, 1.6), f = a.createBiquadFilter(), g2 = a.createGain(), d = q * 0.08; f.type = "bandpass"; f.frequency.value = 500 + q * 350; f.Q.value = 3; g2.gain.setValueAtTime(0.001, t + d); g2.gain.linearRampToValueAtTime(0.22, t + d + 0.35); g2.gain.exponentialRampToValueAtTime(0.001, t + d + 1.6); s.connect(f); f.connect(g2); g2.connect(this.bus(a)); s.start(t + d); }
      [392, 523, 659].forEach((fq, q) => { const o = a.createOscillator(), g3 = a.createGain(); o.type = "triangle"; o.frequency.value = fq; g3.gain.setValueAtTime(0.001, t + q * 0.12); g3.gain.linearRampToValueAtTime(0.12, t + q * 0.12 + 0.03); g3.gain.exponentialRampToValueAtTime(0.001, t + q * 0.12 + 0.5); o.connect(g3); g3.connect(this.bus(a)); o.start(t + q * 0.12); o.stop(t + q * 0.12 + 0.52); }); }
    else if (kind === "musou") { const o = a.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.5); g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55); o.connect(g); o.start(t); o.stop(t + 0.56); const s = this.noise(a, 0.4); s.connect(g); s.start(t); } } };
addEventListener("pointerdown", () => { SFX.ctx(); SFX.loadSmp(); }, { once: true }); try { window.PFX && PFX.unlockAudio(); } catch (e) {} /* plinkfx: 첫 터치에 소리 켜기 */
addEventListener("click", e => { if (e.target.closest && e.target.closest("button, .btn")) SFX.play("ui"); }, true); /* 메뉴 단추 누름 소리 */
function shake(ms, px) { const until = performance.now() + ms; shake.u = until; shake.px = px; if (shake.r) return; const f = () => { const left = shake.u - performance.now(); if (left <= 0) { bgC.style.transform = glC.style.transform = ""; shake.r = 0; return; } const k = shake.px * left / ms, tr = `translate(${(Math.random() - 0.5) * 2 * k}px,${(Math.random() - 0.5) * 2 * k}px)`; bgC.style.transform = glC.style.transform = tr; shake.r = requestAnimationFrame(f); }; shake.r = requestAnimationFrame(f); }
function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
/* 2026-12-06 사장님 "병력이 한번에 몰리면 멈춘다": 난전에서 불꽃·먼지 알갱이가 1,300개까지 쌓여 화면(GPU)이 3배 느려짐(측정: 55ms → 155ms, 알갱이 층만 끄면 17ms).
   알갱이가 350개를 넘으면 타격·쓰러짐 알갱이를 줄여 뿌리고, 전체는 700개에서 오래된 것부터 지운다(전엔 5,000개) */
const P_BUSY = 350, P_CAP = 700;