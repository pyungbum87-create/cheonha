// 음악·효과음
// - 배경음: sound/ 폴더의 음원 파일(CC0, 출처는 sound/CREDITS.txt). 첫 터치 뒤에 내려받아 끊김 없이 반복한다.
// - 짧은 음악(좋은 일·나쁜 일·축하): 음원 파일. 버튼·동전 같은 아주 짧은 소리는 브라우저 합성.
// - 크기: 배경음은 작게(게임을 방해하지 않게), 사건 카드가 뜨면 배경음을 잠깐 더 낮춘다(덕킹).
// - 배경음·효과음을 따로 켜고 끌 수 있다(저장됨).

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI 번호 → 주파수

// 화면 분위기 → 배경음 파일. loop: 반복 구간 길이(초, 원본 길이 그대로)
// 집 화면은 나이대마다 곡 두 개를 번갈아 튼다(한 곡을 두 번 돌면 다음 곡). 곡 이름은 sound/CREDITS.txt
const T = (file, loop) => ({ file, loop });
const TRACKS = {
  title: [T('bgm_title', 56.47059)],
  home20: [T('bgm_20a', 72), T('bgm_20b', 43.8261)],
  home30: [T('bgm_30a', 33.684218), T('bgm_30b', 43.636372)],
  home40: [T('bgm_40a', 61.333333), T('bgm_40b', 31.764717)],
  home50: [T('bgm_50a', 28.235306), T('bgm_50b', 21.333333)],
  end: [T('bgm_end', 28.8)],
};
const LOOPS_PER_TRACK = 2;
const JINGLES = { good: 'jg_good', bad: 'jg_bad', fanfare: 'jg_fanfare' };
const LEVEL = { music: 0.24, duck: 0.4, sfx: 0.55, jingle: 0.5 }; // 0~1 게인(음원은 같은 크기로 맞춰 둠)

export class SoundSystem {
  #ctx = null; #master = null; #musicBus = null; #sfxBus = null; #platform;
  #musicOn; #sfxOn; #mood = null; #cur = null; #age = 30; #idx = 0; #timer = 0; #buffers = {}; #loading = {}; #ducked = false; #hostPaused = false;
  constructor(platform) {
    this.#platform = platform;
    const old = platform.load('mute'); // 예전 저장값(전체 끄기)
    this.#musicOn = (platform.load('bgm') ?? (old ? 0 : 1)) !== 0;
    this.#sfxOn = (platform.load('sfx') ?? (old ? 0 : 1)) !== 0;
    // 소리 켜기: 휴대폰은 손을 '뗄 때'(touchend·click)만 사용자 동작으로 쳐 주는 곳이 많다(원스토어 앱 안 등).
    // 그래서 한 번만 시도하고 끝내지 않고, 꺼져 있으면 탭할 때마다 다시 켠다
    // 탭 = 화면이 보인다는 뜻이라 document.hidden은 믿지 않는다(일부 앱 안 화면은 늘 hidden으로 알려 줌)
    const unlock = () => { this.#hostPaused = false; this.#wake(true); this.#diagnose(); };
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, unlock, true);
    document.addEventListener('visibilitychange', () => { if (!this.#ctx) return; document.hidden ? this.#ctx.suspend() : this.#wake(); });
  }
  // 꺼져 있으면 켜고, 켜지면 지금 화면의 배경음을 튼다
  #wake(byUser = false) {
    if (this.#hostPaused || (!byUser && document.hidden) || !this.#ensure()) return;
    const go = () => { if (this.#mood && !this.#cur) this.#startMusic(this.#mood); };
    if (this.#ctx.state === 'running') { go(); return; }
    try { this.#ctx.resume().then(go, () => {}); } catch (e) { /* 다음 탭에 다시 */ }
  }
  // 원인 추적: 첫 탭 2.5초 뒤 소리 상태를 통계에 한 번 남긴다(예: sound/running/v/ok). 개인정보 없음
  #diagnosed = false; #decodeFail = 0;
  #diagnose() {
    if (this.#diagnosed) return; this.#diagnosed = true;
    setTimeout(() => {
      const st = this.#ctx ? this.#ctx.state : 'noctx';
      const buf = Object.keys(this.#buffers).length ? 'ok' : this.#decodeFail ? 'decodefail' : 'nobuf';
      try { this.#platform.track?.(`sound/${st}/${document.hidden ? 'h' : 'v'}/${buf}/${this.#musicOn ? 'm1' : 'm0'}${this.#sfxOn ? 's1' : 's0'}`); } catch (e) { /* 무시 */ }
    }, 2500);
  }
  // 앱이 멈추라고 할 때(원스토어 광고·결제·백그라운드). 재개 신호가 안 와도 다음 탭에 다시 켜진다
  pause() { this.#hostPaused = true; this.#ctx?.suspend(); }
  resume() { this.#hostPaused = false; this.#wake(); }
  // ---------- 설정 ----------
  get musicOn() { return this.#musicOn; }
  get sfxOn() { return this.#sfxOn; }
  get muted() { return !this.#musicOn && !this.#sfxOn; }
  setMusic(on) { this.#musicOn = on; if (!on && this.#cur) { this.#cur.src.stop(); this.#cur = null; } this.#platform.save('bgm', on ? 1 : 0); if (this.#musicBus) this.#ramp(this.#musicBus.gain, this.#musicLevel(), 0.3); if (on && this.#mood) this.#startMusic(this.#mood); }
  setSfx(on) { this.#sfxOn = on; this.#platform.save('sfx', on ? 1 : 0); }
  toggle() { const on = this.muted; this.setMusic(on); this.setSfx(on); }
  #ensure() {
    if (this.#ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    this.#ctx = new AC();
    this.#master = this.#ctx.createGain(); this.#master.gain.value = 1; this.#master.connect(this.#ctx.destination);
    this.#musicBus = this.#ctx.createGain(); this.#musicBus.gain.value = this.#musicLevel(); this.#musicBus.connect(this.#master);
    this.#sfxBus = this.#ctx.createGain(); this.#sfxBus.gain.value = LEVEL.sfx; this.#sfxBus.connect(this.#master);
    return true;
  }
  #musicLevel() { return this.#musicOn ? LEVEL.music * (this.#ducked ? LEVEL.duck : 1) : 0; }
  #ramp(param, v, sec) { const t = this.#ctx.currentTime; param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); param.linearRampToValueAtTime(v, t + sec); }
  async #load(name) {
    if (this.#buffers[name]) return this.#buffers[name];
    this.#loading[name] ||= fetch(`sound/${name}.m4a`).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, no) => this.#ctx.decodeAudioData(b, ok, no)))
      .then((buf) => (this.#buffers[name] = buf)).catch(() => { this.#decodeFail++; return null; });
    return this.#loading[name];
  }

  // ---------- 배경음 ----------
  // 집 화면 곡은 나이대(20·30·40·50대)로 고른다
  setAge(age) {
    this.#age = age;
    if (this.#mood === 'home' && this.#cur && this.#cur.key !== this.#key('home')) { this.#idx = 0; this.#startMusic('home'); }
  }
  #key(mood) { return mood === 'home' ? `home${Math.min(50, Math.max(20, Math.floor(this.#age / 10) * 10))}` : mood; }
  play(mood) {
    if (this.#mood === mood) return; this.#mood = mood; this.#idx = 0;
    if (this.#ctx) this.#startMusic(mood);
  }
  async #startMusic(mood, next = false) {
    const key = this.#key(mood); const list = TRACKS[key]; if (!list || !this.#musicOn) return;
    if (!next && this.#cur && this.#cur.key === key) return;
    const tr = list[this.#idx % list.length];
    const buf = await this.#load(tr.file); if (!buf || this.#mood !== mood) return;
    if (!next && this.#cur && this.#cur.key === key) return;
    // 이전 곡은 0.8초에 걸쳐 줄이고, 새 곡은 0.8초에 걸쳐 키운다
    const old = this.#cur; if (old) { this.#ramp(old.g.gain, 0, 0.8); old.src.stop(this.#ctx.currentTime + 0.9); }
    const src = this.#ctx.createBufferSource(), g = this.#ctx.createGain();
    src.buffer = buf; src.loop = true; if (tr.loop) { src.loopStart = 0; src.loopEnd = Math.min(tr.loop, buf.duration); }
    g.gain.value = 0; src.connect(g); g.connect(this.#musicBus); src.start(); this.#ramp(g.gain, 1, 0.8);
    this.#cur = { key, src, g };
    // 같은 곡을 두 번 돌면 같은 나이대의 다음 곡으로
    clearTimeout(this.#timer);
    if (list.length > 1) this.#timer = setTimeout(() => { if (this.#mood !== mood) return; this.#idx++; this.#startMusic(mood, true); }, (tr.loop || buf.duration) * LOOPS_PER_TRACK * 1000);
  }
  // 사건 카드·결산이 떠 있는 동안 배경음을 낮춘다
  duck(on) { this.#ducked = on; if (this.#musicBus) this.#ramp(this.#musicBus.gain, this.#musicLevel(), on ? 0.12 : 0.6); }

  // ---------- 효과음 ----------
  #osc(type, f, t, dur, peak) {
    const o = this.#ctx.createOscillator(), g = this.#ctx.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.#sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  #blip(notes, type, v, gap, dur) {
    if (!this.#sfxOn || !this.#ensure()) return;
    const t0 = this.#ctx.currentTime + 0.01; notes.forEach((n, i) => this.#osc(type, NOTE(n), t0 + i * gap, dur, v));
  }
  async #jingle(key) {
    if (!this.#sfxOn || !this.#ensure()) return;
    const buf = await this.#load(JINGLES[key]); if (!buf) return;
    const src = this.#ctx.createBufferSource(), g = this.#ctx.createGain(); g.gain.value = LEVEL.jingle;
    src.buffer = buf; src.connect(g); g.connect(this.#sfxBus); src.start();
  }
  tap() { this.#blip([84], 'sine', 0.06, 0, 0.06); }
  coin() { this.#blip([88, 93], 'square', 0.03, 0.07, 0.12); }
  page() { this.#blip([76, 79], 'sine', 0.05, 0.05, 0.12); }
  event() { this.#blip([79, 86], 'sine', 0.07, 0.12, 0.4); }
  // 행동 결과(자주 나는 소리): 아주 짧은 합성음
  good() { this.#blip([72, 76, 79], 'triangle', 0.06, 0.06, 0.18); }
  bad() { this.#blip([62, 58], 'triangle', 0.06, 0.1, 0.22); }
  // 큰 순간(드물게): 짧은 음악
  fanfare() { this.#jingle('fanfare'); }
  ending(good) { this.#jingle(good ? 'good' : 'bad'); }
}
