const SAMPLES = import.meta.glob('../sfx/*.ogg', { eager: true, import: 'default' });
// 예전 iPhone(iOS 18.3 이하)은 OGG를 못 풀 수 있어 같은 이름의 MP3로 다시 시도한다
const FALLBACK = import.meta.glob('../sfx/*.mp3', { eager: true, import: 'default' });
const nameOf = (k) => k.split('/').pop().replace(/\.(ogg|mp3)$/, '');
const ALT = Object.fromEntries(Object.entries(FALLBACK).map(([k, u]) => [nameOf(k), u]));
// 절차적 사운드 엔진 (녹음 파일 없이 Web Audio로 합성). 나중에 현장 녹음으로 교체할 수 있게 소리마다 함수 하나.
export class AudioEngine {
  constructor() { this.ctx = null; this.vol = { amb: 0.8, sfx: 0.9 }; this.lastBubble = 0; this.buf = {}; this.airTarget = { gain: 0.5, pan: 0 }; this.proc = {}; }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.master = C.createGain(); this.master.gain.value = 0.9; this.master.connect(C.destination);
    this.amb = C.createGain(); this.amb.gain.value = this.vol.amb; this.amb.connect(this.master);
    this.sfx = C.createGain(); this.sfx.gain.value = this.vol.sfx; this.sfx.connect(this.master);
    // 공간감: 짧은 실내 잔향
    this.verb = C.createConvolver(); this.verb.buffer = this.#impulse(1.1, 2.6);
    const vg = C.createGain(); vg.gain.value = 0.28; this.verb.connect(vg); vg.connect(this.master);
    this.noiseBuf = this.#noise(2);
    // CC0 녹음 샘플 (OpenGameArt·Freesound, 출처는 README 「소리 출처」)
    this.buf = {};
    this.#ambience();
    for (const [k, url] of Object.entries(SAMPLES)) {
      const name = nameOf(k);
      this.#decode(url).catch(() => (ALT[name] ? this.#decode(ALT[name]) : Promise.reject()))
        .then((b) => { this.buf[name] = b; this.#onSample(name); }).catch(() => {});
    }
  }

  #decode(url) { return fetch(url).then((r) => r.arrayBuffer()).then((a) => new Promise((ok, no) => this.ctx.decodeAudioData(a, ok, no))); }

  // 반복 재생 (시작 위치를 무작위로 해 여러 번 들어도 같은 구간부터 시작하지 않게)
  #loop(name, out, gain) {
    const C = this.ctx, src = C.createBufferSource(); src.buffer = this.buf[name]; src.loop = true;
    const g = C.createGain(); g.gain.setValueAtTime(0, C.currentTime); g.gain.setTargetAtTime(gain, C.currentTime, 1.2);
    src.connect(g).connect(out); src.start(0, Math.random() * this.buf[name].duration); return g;
  }

  // 현장 녹음이 도착하면 그 자리를 대신하던 합성음을 줄인다
  #onSample(name) {
    const C = this.ctx, t = C.currentTime, P = this.proc;
    if (name === 'amb_air') {
      P.pump?.gain.setTargetAtTime(0, t, 0.8); P.motor?.gain.setTargetAtTime(0, t, 0.8);
      this.airPan = C.createStereoPanner ? C.createStereoPanner() : C.createGain();
      const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 100;
      this.airPan.connect(hp).connect(this.amb);
      const v = C.createGain(); v.gain.value = 0.35; this.airPan.connect(v).connect(this.verb);
      this.airGain = this.#loop('amb_air', this.airPan, this.airTarget.gain);
      this.setAirstone(this.airTarget.dist ?? 2.6, this.airTarget.dx ?? 0);
    } else if (name === 'amb_crowd') {
      P.babbleOff = true;
      // 먼 웅성거림: 고음을 깎아 거리감, 잔향을 더 섞는다
      const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4000;
      const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 150; hp.connect(lp);
      lp.connect(this.amb); const v = C.createGain(); v.gain.value = 0.4; lp.connect(v).connect(this.verb);
      this.#loop('amb_crowd', hp, 0.28);
    } else if (name === 'amb_pool') {
      // 실내 수조 물소리(수영장 녹음): 물소리 -16dB, 아이 목소리는 고음을 깎아 뒤로
      const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120;
      const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3500; hp.connect(lp).connect(this.amb);
      const v = C.createGain(); v.gain.value = 0.3; lp.connect(v).connect(this.verb);
      this.#loop('amb_pool', hp, 0.2);
    } else if (name === 'amb_ac') {
      P.fan?.gain.setTargetAtTime(0, t, 0.8);
      const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 100;
      const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2500; hp.connect(lp).connect(this.amb);
      this.#loop('amb_ac', hp, 0.22);
    }
  }

  // 가장 가까운 산소기까지의 거리(m)와 좌우 차이(m): 가까울수록 크게, 방향 쪽으로 기울여 들린다
  setAirstone(dist, dx) {
    // 믹스 기준(지피티 상의): 웅성거림 -11dB, 산소기 -17dB, 에어컨 -17dB (원본 음량을 맞춘 상태 기준)
    const gain = Math.min(0.2, 0.15 * Math.exp(-(dist - 2.5) / 1.5));
    this.airTarget = { gain, dist, dx };
    if (!this.airGain) return;
    const t = this.ctx.currentTime;
    this.airGain.gain.setTargetAtTime(gain, t, 0.8);
    this.airPan.pan?.setTargetAtTime(Math.max(-0.8, Math.min(0.8, dx / 2)), t, 0.8);
  }

  // 물에서 꺼내는 순간 주변 소리만 -3dB 잠깐 내렸다 복귀
  #duck() {
    if (!this.ctx) return; const g = this.amb.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(this.vol.amb * 0.7, t, 0.04); g.setTargetAtTime(this.vol.amb, t + 0.6, 0.3);
  }

  setVolume(kind, v) { this.vol[kind] = v; if (this.ctx) this[kind].gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }

  #noise(sec) {
    const C = this.ctx, b = C.createBuffer(1, C.sampleRate * sec, C.sampleRate), d = b.getChannelData(0);
    let p = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; p = 0.97 * p + 0.03 * w; d[i] = w * 0.5 + p * 2.5; }
    return b;
  }
  #impulse(sec, decay) {
    const C = this.ctx, len = C.sampleRate * sec, b = C.createBuffer(2, len, C.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  #src(loop = true) { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = loop; return s; }

  #ambience() {
    const C = this.ctx, now = C.currentTime;
    // 1. 실내 바탕 소음
    const room = this.#src(); const rf = C.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 380;
    const rg = C.createGain(); rg.gain.value = 0.05; room.connect(rf).connect(rg).connect(this.amb); room.start();
    // 2. 산소기: 보글거림 바탕 (대역 잡음 + 빠른 진폭 변조)
    const pump = this.#src(); const pf = C.createBiquadFilter(); pf.type = 'bandpass'; pf.frequency.value = 850; pf.Q.value = 0.9;
    const pg = C.createGain(); pg.gain.value = 0.035;
    const lfo = C.createOscillator(); lfo.frequency.value = 11; const lg = C.createGain(); lg.gain.value = 0.02; lfo.connect(lg).connect(pg.gain); lfo.start();
    pump.connect(pf).connect(pg).connect(this.amb); pg.connect(this.verb); pump.start(); this.proc.pump = pg;
    // 산소 펌프 모터 웅웅
    const mot = C.createOscillator(); mot.type = 'sawtooth'; mot.frequency.value = 100; const mf = C.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 220;
    const mg = C.createGain(); mg.gain.value = 0.006; mot.connect(mf).connect(mg).connect(this.amb); mot.start(); this.proc.motor = mg;
    // 3. 벽걸이 선풍기: 바람 소리 + 천천히 회전하며 커졌다 작아짐
    const fan = this.#src(); const ff = C.createBiquadFilter(); ff.type = 'lowpass'; ff.frequency.value = 1100;
    const fg = C.createGain(); fg.gain.value = 0.025; const fl = C.createOscillator(); fl.frequency.value = 0.09; const flg = C.createGain(); flg.gain.value = 0.015;
    const fo = C.createGain(); fl.connect(flg).connect(fg.gain); fl.start(); fan.connect(ff).connect(fg).connect(fo).connect(this.amb); fan.start(); this.proc.fan = fo;
    // 4. 냉장고 컴프레서 (가끔 켜짐)
    const fr = C.createOscillator(); fr.type = 'triangle'; fr.frequency.value = 58; const frg = C.createGain(); frg.gain.value = 0; fr.connect(frg).connect(this.amb); fr.start();
    const cycle = () => { const t = C.currentTime; frg.gain.setTargetAtTime(0.012, t, 1.5); frg.gain.setTargetAtTime(0, t + 25 + Math.random() * 20, 2); setTimeout(cycle, 60000 + Math.random() * 30000); };
    setTimeout(cycle, 4000);
    // 5. 멀리서 들리는 대화 (포먼트 잡음 웅얼거림) — 실제 녹음으로 교체 권장
    const babble = () => {
      if (!this.ctx || this.proc.babbleOff) return;
      const t = C.currentTime; const syll = 4 + Math.floor(Math.random() * 10);
      const pan = C.createStereoPanner ? C.createStereoPanner() : null; if (pan) pan.pan.value = Math.random() * 1.6 - 0.8;
      const out = C.createGain(); out.gain.value = 0.02 + Math.random() * 0.02;
      const base = 110 + Math.random() * 120;
      for (let i = 0; i < syll; i++) {
        const st = t + i * (0.13 + Math.random() * 0.12);
        const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.35), st);
        o.frequency.linearRampToValueAtTime(base * (0.85 + Math.random() * 0.4), st + 0.15);
        const f1 = C.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 400 + Math.random() * 600; f1.Q.value = 5;
        const f2 = C.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 1500;
        const g = C.createGain(); g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(1, st + 0.03); g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
        o.connect(f1).connect(f2).connect(g).connect(out); o.start(st); o.stop(st + 0.2);
      }
      if (pan) { out.connect(pan); pan.connect(this.verb); pan.connect(this.amb); } else { out.connect(this.verb); }
      setTimeout(babble, 1500 + Math.random() * 6000);
    };
    setTimeout(babble, 2500);
  }

  // 기포 하나 터지는 소리 (주파수가 올라가는 짧은 사인 — 기포 공명 모델)
  bubble(size = 1) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime;
    if (t - this.lastBubble < 0.018) return; this.lastBubble = t;
    const f = (500 + Math.random() * 900) / size;
    const o = C.createOscillator(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.8, t + 0.05);
    const g = C.createGain(); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.012 * Math.random() + 0.004, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g).connect(this.amb); g.connect(this.verb); o.start(t); o.stop(t + 0.07);
  }

  #burst({ dur = 0.3, f = 1500, q = 0.8, type = 'bandpass', gain = 0.2, sweep = 0, verb = 0.5, bus = 'sfx' }) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime;
    const s = this.#src(false); const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (sweep) fl.frequency.exponentialRampToValueAtTime(Math.max(60, f * sweep), t + dur);
    const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(this[bus]); if (verb) { const vg = C.createGain(); vg.gain.value = verb; g.connect(vg).connect(this.verb); }
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }

  #sample(names, gain = 0.5, rate = 1, bus = 'sfx', verb = 0.2, pan = 0) {
    const list = names.map((n) => this.buf[n]).filter(Boolean); if (!this.ctx || !list.length) return false;
    const C = this.ctx, src = C.createBufferSource(); src.buffer = list[Math.floor(Math.random() * list.length)];
    src.playbackRate.value = rate * (0.92 + Math.random() * 0.16);
    const g = C.createGain(); g.gain.value = gain;
    if (pan && C.createStereoPanner) { const P = C.createStereoPanner(); P.pan.value = pan; src.connect(g).connect(P).connect(this[bus]); } else src.connect(g).connect(this[bus]);
    if (verb) { const v = C.createGain(); v.gain.value = verb; g.connect(v).connect(this.verb); }
    src.start(); return true;
  }
  // 다른 손님이 새우를 꺼낼 때: 멀리서 작게(-20dB), 잔향 많이
  farSplash() { this.#sample(['catch_splash'], 0.1, 1.08, 'amb', 0.6); }
  // 방류: 직원 쪽(좌우 pan)에서 거리만큼 작게 — 양동이 물 쏟는 소리(물소리를 낮고 길게 여러 겹), 새우가 떨어지는 소리
  pourAt(pan, dist) { const g = Math.min(0.5, 1.6 / Math.max(2, dist)); for (let i = 0; i < 4; i++) setTimeout(() => this.#sample(['catch_splash'], g * (1 - i * 0.15), 0.72 + i * 0.06, 'amb', 0.5, pan), i * 260); }
  splashAt(pan, dist) { this.#sample(['catch_splash'], Math.min(0.25, 0.8 / Math.max(2, dist)), 1.15, 'amb', 0.5, pan); }
  // 직원 외침(현장감): 브라우저 음성 합성(중국어)으로 작게. 지원 안 하면 조용히 넘어감
  shout(text) {
    try {
      const S = window.speechSynthesis; if (!S || !this.ctx || this.vol.amb < 0.05) return;
      const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = 1.1; u.pitch = 0.9; u.volume = Math.min(1, 0.45 * this.vol.amb); S.speak(u);
    } catch { /* 음성 합성 없음 */ }
  }
  splash(size = 1) {
    // 물 밖으로 끌려 나올 때: 실제 녹음 (작은 새우는 작게, 무거운 놈은 크게)
    if (size >= 1) this.#duck();
    if (size >= 1 && this.#sample(['catch_splash'], Math.min(0.95, 0.3 + size * 0.12), 1.1 - Math.min(0.25, size * 0.03), 'sfx', 0.25)) {
      for (let i = 0; i < 2; i++) setTimeout(() => this.bubble(0.7), 60 + Math.random() * 200); return;
    }
    this.#burst({ dur: 0.25 + size * 0.25, f: 2600, q: 0.6, gain: 0.12 * size, sweep: 0.35 }); for (let i = 0; i < 3 * size; i++) setTimeout(() => this.bubble(0.7), 30 + Math.random() * 160);
  }
  plop() { this.#burst({ dur: 0.12, f: 700, q: 2, gain: 0.08, sweep: 1.8 }); this.bubble(1.3); }
  drip() { if (!this.ctx) return; const C = this.ctx, t = C.currentTime, f = 1200 + Math.random() * 1400;
    const o = C.createOscillator(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.03);
    const g = C.createGain(); g.gain.setValueAtTime(0.02, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.06); }
  swish(speed) { if (this.#sample(['swish_2', 'swish_3'], Math.min(0.5, 0.12 * speed), 1.15, 'sfx', 0.1)) return; this.#burst({ dur: 0.18, f: 900 + speed * 900, q: 1.4, gain: Math.min(0.08, 0.02 * speed), sweep: 1.6, verb: 0.1 }); }
  // 줄이 팽팽해지는 "팅" (나일론 줄 진동)
  lineTick(strength) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime;
    const o = C.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(180 + strength * 120, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.12);
    const g = C.createGain(); g.gain.setValueAtTime(Math.min(0.05, 0.015 * strength), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.15);
  }
  // 탄소 대가 크게 휠 때 나는 삐걱·끼익 (짧은 마찰음)
  creak(load) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime;
    const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70 + load * 25, t); o.frequency.linearRampToValueAtTime(55 + load * 20, t + 0.12);
    const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + load * 300; f.Q.value = 6;
    const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.05, 0.015 * load), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(f).connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.18);
  }
  // 새우 몸부림: 딱딱한 껍질이 튀는 소리
  flap() { this.#burst({ dur: 0.05, f: 3200, q: 3, gain: 0.05, verb: 0.15 }); }
  // 철망 살림망
  clink() {
    if (this.#sample(['chainmail1', 'chainmail2'], 0.45, 1.25)) return;
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime;
    for (const [f, a] of [[1830, 0.03], [2950, 0.02], [4410, 0.012], [5220, 0.008]]) {
      const o = C.createOscillator(); o.frequency.value = f * (0.98 + Math.random() * 0.04);
      const g = C.createGain(); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(this.sfx); g.connect(this.verb); o.start(t); o.stop(t + 0.4);
    }
  }
  // 종이 바스락
  rustle() { this.#burst({ dur: 0.07, f: 4800, q: 0.6, gain: 0.035, verb: 0.1 }); }
  // 추첨 등급별 소리 (지피티 상의: 참가상 종이 소리 / 3등 짧은 알림 / 2등 2음 차임 / 1등 밝은 차임 / 특등 1초 축하음)
  fanfare(tier) {
    if (!this.ctx) return; const C = this.ctx, t0 = C.currentTime;
    const note = (f, at, len = 0.7, gain = 0.05, type = 'sine') => { const o = C.createOscillator(); o.type = type; o.frequency.value = f;
      const g = C.createGain(); g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(gain, t0 + at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      o.connect(g).connect(this.sfx); g.connect(this.verb); o.start(t0 + at); o.stop(t0 + at + len + 0.05); };
    const seq = {
      D: () => this.rustle(),
      C: () => note(1046, 0, 0.5, 0.045),
      B: () => { note(1046, 0, 0.6); note(1568, 0.12, 0.8); },
      A: () => { [1046, 1318, 1568, 2093].forEach((f, i) => note(f, i * 0.08, 0.9, 0.055)); note(523, 0, 1.2, 0.04, 'triangle'); },
      S: () => { [784, 988, 1175, 1568, 1976, 2349, 3136].forEach((f, i) => note(f, i * 0.07, 1.1, 0.055)); [523, 659, 784].forEach((f) => note(f, 0.5, 1.6, 0.035, 'triangle')); for (let i = 0; i < 8; i++) setTimeout(() => this.#burst({ dur: 0.04, f: 7000 + Math.random() * 3000, q: 4, gain: 0.02, verb: 0.4 }), 500 + i * 70); },
    };
    (seq[tier] || seq.C)();
  }
  // 케이블타이 경품 새우 — 현장 사람들이 "오!" 하는 느낌 대신 짧은 종소리
  prize() {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime;
    [880, 1108, 1318, 1760].forEach((f, i) => { const o = C.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = C.createGain(); g.gain.setValueAtTime(0, t + i * 0.09); g.gain.linearRampToValueAtTime(0.05, t + i * 0.09 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.6);
      o.connect(g).connect(this.sfx); g.connect(this.verb); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.7); });
  }
}
