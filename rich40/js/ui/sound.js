// 음악·효과음: 파일 없이 브라우저 소리 합성(Web Audio)으로 직접 연주 → 저작권 걱정 없음, 용량 0
// 분위기(mood)마다 코드 진행·빠르기·악기가 다르다. 첫 터치 뒤에만 소리가 난다(브라우저 규칙).

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI 번호 → 주파수

// 코드: 근음(MIDI) + 구성음(반음 간격)
const MAJ7 = [0, 4, 7, 11], MIN7 = [0, 3, 7, 10], DOM7 = [0, 4, 7, 10], ADD9 = [0, 4, 7, 14], MIN = [0, 3, 7], MAJ = [0, 4, 7];
const MOODS = {
  title: { bpm: 66, bars: [[53, MAJ7], [57, MIN7], [50, MIN7], [55, ADD9]], pad: 0.05, keys: 0.05, bass: 0.07, hat: 0, mel: 0.35 },
  home: { bpm: 80, bars: [[53, MAJ7], [52, MIN7], [50, MIN7], [48, MAJ7]], pad: 0.035, keys: 0.06, bass: 0.08, hat: 0.018, mel: 0.5 },
  good: { bpm: 92, bars: [[48, MAJ], [55, MAJ], [57, MIN], [53, MAJ7]], pad: 0.04, keys: 0.07, bass: 0.08, hat: 0.02, mel: 0.65 },
  bad: { bpm: 62, bars: [[57, MIN], [53, MAJ], [48, MAJ], [52, MAJ]], pad: 0.05, keys: 0.04, bass: 0.07, hat: 0, mel: 0.25 },
};
const PENTA = [0, 2, 4, 7, 9];

export class SoundSystem {
  #ctx = null; #master = null; #music = null; #mood = null; #timer = null; #next = 0; #step = 0; #muted; #platform; #melNote = 72;
  constructor(platform) {
    this.#platform = platform; this.#muted = !!platform.load('mute');
    const unlock = () => { this.#ensure(); if (this.#mood) this.#startLoop(); window.removeEventListener('pointerdown', unlock); };
    window.addEventListener('pointerdown', unlock);
    document.addEventListener('visibilitychange', () => { if (!this.#ctx) return; document.hidden ? this.#ctx.suspend() : this.#ctx.resume(); });
  }
  get muted() { return this.#muted; }
  toggle() { this.#muted = !this.#muted; this.#platform.save('mute', this.#muted ? 1 : 0); if (this.#master) this.#master.gain.value = this.#muted ? 0 : 0.9; }
  #ensure() {
    if (this.#ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    this.#ctx = new AC(); this.#master = this.#ctx.createGain(); this.#master.gain.value = this.#muted ? 0 : 0.9; this.#master.connect(this.#ctx.destination);
    this.#music = this.#ctx.createGain(); this.#music.gain.value = 0.8;
    const lp = this.#ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; this.#music.connect(lp); lp.connect(this.#master);
    return true;
  }

  // ---------- 배경음 ----------
  play(mood) {
    if (this.#mood === mood) return; this.#mood = mood;
    if (this.#ctx) this.#startLoop();
  }
  #startLoop() {
    clearInterval(this.#timer); this.#step = 0; this.#next = this.#ctx.currentTime + 0.15;
    this.#timer = setInterval(() => this.#schedule(), 90);
  }
  #schedule() {
    const m = MOODS[this.#mood]; if (!m || !this.#ctx) return;
    const eighth = 60 / m.bpm / 2;
    while (this.#next < this.#ctx.currentTime + 0.35) {
      const bar = Math.floor(this.#step / 8) % m.bars.length; const pos = this.#step % 8; const [root, chord] = m.bars[bar]; const t = this.#next;
      if (pos === 0) { chord.forEach((iv) => this.#pad(NOTE(root + iv + 12), t, eighth * 8, m.pad)); this.#bass(NOTE(root - 12), t, eighth * 3, m.bass); }
      if (pos === 4) this.#bass(NOTE(root - 12 + 7), t, eighth * 2, m.bass * 0.7);
      if (pos % 2 === 1) { const iv = chord[(pos >> 1) % chord.length]; this.#keys(NOTE(root + iv + 24), t, eighth * 1.6, m.keys * 0.6); }
      if (m.hat && pos % 2 === 1) this.#hat(t, m.hat);
      if (Math.random() < m.mel * (pos % 2 === 0 ? 0.7 : 0.25)) this.#keys(NOTE(this.#melody(root)), t, eighth * 2.2, m.keys);
      this.#next += eighth; this.#step++;
    }
  }
  // 근음 위 5음계에서 조금씩 움직이는 멜로디(튀는 음 없이)
  #melody(root) {
    const scale = []; for (let o = 0; o < 2; o++) PENTA.forEach((p) => scale.push(root + 24 + o * 12 + p));
    const near = scale.filter((n) => Math.abs(n - this.#melNote) <= 4);
    this.#melNote = near[Math.floor(Math.random() * near.length)] || scale[2];
    return this.#melNote;
  }
  #env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  #osc(type, f, t, dur, peak, a, dest, detune = 0) {
    const o = this.#ctx.createOscillator(), g = this.#ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = detune; this.#env(g, t, a, peak, dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  #pad(f, t, dur, v) { this.#osc('triangle', f, t, dur, v, 0.6, this.#music, -6); this.#osc('triangle', f, t, dur, v, 0.6, this.#music, 6); }
  #keys(f, t, dur, v) { this.#osc('sine', f, t, dur, v, 0.01, this.#music); this.#osc('triangle', f * 2, t, dur * 0.4, v * 0.25, 0.005, this.#music); }
  #bass(f, t, dur, v) { this.#osc('sine', f, t, dur, v, 0.02, this.#music); }
  #hat(t, v) {
    const len = 0.05, buf = this.#ctx.createBuffer(1, this.#ctx.sampleRate * len, this.#ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = this.#ctx.createBufferSource(), hp = this.#ctx.createBiquadFilter(), g = this.#ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 7000; g.gain.value = v; s.buffer = buf; s.connect(hp); hp.connect(g); g.connect(this.#music); s.start(t);
  }

  // ---------- 효과음 ----------
  #sfx(notes, type = 'sine', v = 0.12, gap = 0.07, dur = 0.18) {
    if (!this.#ensure() || this.#muted) return;
    const t0 = this.#ctx.currentTime + 0.01;
    notes.forEach((n, i) => this.#osc(type, NOTE(n), t0 + i * gap, dur, v, 0.005, this.#master));
  }
  tap() { this.#sfx([84], 'sine', 0.06, 0, 0.06); }
  coin() { this.#sfx([88, 93], 'square', 0.035, 0.07, 0.12); }
  good() { this.#sfx([72, 76, 79, 84], 'triangle', 0.09, 0.07, 0.25); }
  bad() { this.#sfx([62, 58, 55], 'triangle', 0.09, 0.11, 0.3); }
  event() { this.#sfx([79, 86], 'sine', 0.08, 0.12, 0.5); }
  page() { this.#sfx([76, 79], 'sine', 0.05, 0.05, 0.12); }
  fanfare() { this.#sfx([72, 76, 79, 84, 88], 'triangle', 0.1, 0.1, 0.45); }
}
