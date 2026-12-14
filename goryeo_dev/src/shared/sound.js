/* ---------- 소리: 효과음(plinkfx, 코드 MIT · 소리 CC0)과 코드로 만드는 배경음악(직접 작곡, 계면조 5음) ---------- */
class Music {
  // 계면조 느낌의 5음(라·도·레·미·솔)으로 만든 짧은 가락을 북·장구 장단 위에 얹어 반복
  static SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
  static MOODS = {
    // 이야기·작전: 느린 진양조 느낌, 북은 드문드문, 대금 같은 가락
    story: { bpm: 52, sub: 3, beats: 6, drum: 'D....-K.....|......D.....', lead: [[5, 4], [4, 2], [3, 6], [2, 4], [3, 2], [1, 6], [0, 12]], leadType: 'flute', drone: .5, leadVol: .16 },
    // 전투: 빠른 자진모리 느낌(12박), 북·장구가 몰아치고 태평소 같은 가락이 가끔
    battle: { bpm: 104, sub: 3, beats: 4, drum: 'D.KD.KD.K-KK', lead: [[5, 1], [6, 1], [5, 1], [4, 3], [5, 2], [3, 1], [4, 3], [-1, 12], [3, 1], [4, 1], [5, 1], [7, 3], [6, 2], [5, 1], [5, 3], [-1, 12]], leadType: 'reed', drone: .35, leadVol: .09 },
    // 밤 매복: 숨죽인 북과 낮은 소리
    night: { bpm: 60, sub: 3, beats: 4, drum: 'D...........|.....k......', lead: [[0, 6], [-1, 6], [1, 3], [0, 9], [-1, 12]], leadType: 'flute', drone: .4, leadVol: .1 },
  };
  constructor(ctx, out) { this.ctx = ctx; this.out = out; this.mood = null; this.next = 0; this.step = 0; this.li = 0; this.lt = 0; this.timer = null; }
  play(mood) {
    if (this.mood === mood) return; this.mood = mood; const M = Music.MOODS[mood]; if (!M) { this.stop(); return; }
    this.M = M; this.pat = M.drum.replace(/\|/g, ''); this.step = 0; this.li = 0; this.lt = 0; this.next = this.ctx.currentTime + .08;
    this.#drone(M.drone);
    if (!this.timer) this.timer = setInterval(() => this.#tick(), 90);
  }
  stop() { this.mood = null; clearInterval(this.timer); this.timer = null; this.#drone(0); }
  #tick() {
    const c = this.ctx, M = this.M; if (!M || c.state !== 'running') return; const dt = 60 / M.bpm / M.sub;
    while (this.next < c.currentTime + .35) {
      const ch = this.pat[this.step % this.pat.length];
      if (ch === 'D') this.#buk(this.next, 1); else if (ch === 'K') this.#janggu(this.next, .8); else if (ch === 'k') this.#janggu(this.next, .35); else if (ch === '-') this.#buk(this.next, .45);
      if (this.lt <= 0) { const [n, len] = M.lead[this.li % M.lead.length]; this.li++; this.lt = len; if (n >= 0) this.#note(this.next, Music.SCALE[n] * (M.leadType === 'reed' ? 2 : 1), len * dt, M.leadType, M.leadVol); }
      this.lt--; this.step++; this.next += dt;
    }
  }
  #env(t, a, d, v) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + a + d); g.connect(this.out); return g; }
  #buk(t, v) { const c = this.ctx, o = c.createOscillator(), g = this.#env(t, .004, .45, .55 * v); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + .3); o.connect(g); o.start(t); o.stop(t + .5);
    const n = this.#noise(t, .05), f = c.createBiquadFilter(), g2 = this.#env(t, .002, .05, .25 * v); f.type = 'lowpass'; f.frequency.value = 900; n.connect(f); f.connect(g2); }
  #janggu(t, v) { const c = this.ctx, n = this.#noise(t, .08), f = c.createBiquadFilter(), g = this.#env(t, .001, .07, .22 * v); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 2.5; n.connect(f); f.connect(g);
    const o = c.createOscillator(), g2 = this.#env(t, .002, .09, .12 * v); o.type = 'triangle'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(260, t + .08); o.connect(g2); o.start(t); o.stop(t + .12); }
  #noise(t, len) { const c = this.ctx; if (!this.nb) { const b = c.createBuffer(1, c.sampleRate * .5, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = b; } const s = c.createBufferSource(); s.buffer = this.nb; s.start(t, Math.random() * .3); s.stop(t + len); return s; }
  #note(t, f, len, type, v) {
    // 음 머리에서 아래로부터 밀어 올리는 꾸밈(농현 비슷)과 느린 떨림
    const c = this.ctx, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), fl = c.createBiquadFilter(), g = c.createGain();
    o.type = type === 'reed' ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(f * .94, t); o.frequency.exponentialRampToValueAtTime(f, t + .09);
    lfo.frequency.value = 5.2; lg.gain.value = f * .012; lfo.connect(lg); lg.connect(o.frequency);
    fl.type = type === 'reed' ? 'bandpass' : 'lowpass'; fl.frequency.value = type === 'reed' ? 1500 : 1800; fl.Q.value = type === 'reed' ? 1.4 : .7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.setValueAtTime(v, t + Math.max(.07, len - .12)); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(fl); fl.connect(g); g.connect(this.out); o.start(t); lfo.start(t); o.stop(t + len + .05); lfo.stop(t + len + .05);
    if (type === 'flute') { const n = this.#noise(t, len), nf = c.createBiquadFilter(), ng = c.createGain(); nf.type = 'bandpass'; nf.frequency.value = f * 2; nf.Q.value = 3; ng.gain.setValueAtTime(v * .25, t); ng.gain.linearRampToValueAtTime(0, t + len); n.connect(nf); nf.connect(ng); ng.connect(this.out); }
  }
  #drone(v) {
    const c = this.ctx, t = c.currentTime;
    if (!this.dr) { const g = c.createGain(), f = c.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 420; f.connect(g); g.connect(this.out);
      this.dr = { g, os: [110, 110.6, 164.8].map(fr => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); return o; }) }; }
    this.dr.g.gain.cancelScheduledValues(t); this.dr.g.gain.setTargetAtTime(v * .06, t, .8);
  }
}
class Sound {
  // 종류 → [plinkfx 이름, 볼륨, 1초에 최대 몇 번]
  static MAP = { hit: ['sword-clash', .22, 7], hitCav: ['hit-heavy', .3, 4], die: ['body-fall', .25, 4], bow: ['bow-twang', .14, 4], arrowHit: ['arrow-hit', .14, 4], swing: ['swing', .45, 6], heroHit: ['sword-hit', .55, 6], charge: ['step-heavy', .6, 2], gate: ['rock-crumble', .7, 1], ram: ['thud', .5, 2], alarm: ['warning', .5, 1], page: ['page-turn', .5, 3], tap: ['tap', .4, 8], confirm: ['confirm', .5, 3], start: ['round-start', .5, 1], win: ['victory', .7, 1], lose: ['lose', .6, 1], fire: ['fire-crackle', .25, 1] };
  constructor() {
    this.ok = !!window.PFX; this.rate = {}; this.on = true; try { this.on = localStorage.getItem('kr_war_sound') !== 'off'; } catch (e) { }
    if (this.ok) PFX.muted(!this.on);
    const unlock = () => { if (!this.ok) return; try { PFX.unlockAudio(); this.#ensure(); } catch (e) { } };
    addEventListener('pointerdown', unlock, { passive: true }); addEventListener('keydown', unlock);
  }
  #ensure() { if (this.music || !this.ok) return; const c = PFX.context(); if (!c) return; this.mg = c.createGain(); this.mg.gain.value = this.on ? .7 : 0; this.mg.connect(c.destination); this.music = new Music(c, this.mg); if (this.want) this.bgm(this.want); }
  // 배경음악: Pixabay Content License 곡(상업 이용 가능·출처 표기 의무 없음) — 이야기 RibhavAgrawal, 전투 Sonican, 밤 nojisuma, 승리 RFM-1011
  static TRACKS = { story: 'snd/story.mp3', battle: 'snd/battle.mp3', night: 'snd/night.mp3', win: 'snd/win.mp3' };
  static VOL = { story: .45, battle: .4, night: .4, win: .55 };
  bgm(mood) {
    this.want = mood; this.au = this.au || {}; const src = Sound.TRACKS[mood];
    for (const [k, a] of Object.entries(this.au)) if (k !== mood) this.#fade(a, 0);
    if (!src || !this.on) return; let a = this.au[mood];
    if (!a) { a = this.au[mood] = new Audio(src); a.loop = mood !== 'win'; a.volume = 0; a.preload = 'auto'; }
    if (mood === 'win') a.currentTime = 0; a.play().catch(() => {}); this.#fade(a, Sound.VOL[mood]);
  }
  #fade(a, v) { clearInterval(a._f); a._f = setInterval(() => { const d = v - a.volume; if (Math.abs(d) < .03) { a.volume = v; if (v === 0) a.pause(); clearInterval(a._f); } else a.volume = Math.max(0, Math.min(1, a.volume + Math.sign(d) * .03)); }, 50); }
  // vol: 화면 중심에서 멀수록 작게(0~1)
  fx(kind, vol = 1) {
    if (!this.ok || !this.on || vol < .05) return; const m = Sound.MAP[kind]; if (!m) return; const now = performance.now() / 1000, r = this.rate[kind] || (this.rate[kind] = []);
    while (r.length && now - r[0] > 1) r.shift(); if (r.length >= m[2]) return; r.push(now);
    try { PFX.play(PFX.S[m[0]], { volume: m[1] * vol, rate: .92 + Math.random() * .16 }); } catch (e) { }
  }
  toggle() { this.on = !this.on; try { localStorage.setItem('kr_war_sound', this.on ? 'on' : 'off'); } catch (e) { } if (this.ok) { PFX.muted(!this.on); if (this.mg) this.mg.gain.value = this.on ? .7 : 0; } if (this.on) this.bgm(this.want); else for (const a of Object.values(this.au || {})) a.pause(); return this.on; }
}
