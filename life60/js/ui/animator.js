import { artUrl } from './kit.js?v=11';
// 주인공 움직임: 런팟 영상에서 뽑은 프레임 묶음(art/hero/<주인공>/<동작>.webp)을 캔버스에 재생한다.
// 바깥에는 node, setStage(), react()만 보인다. 그림 불러오기·대기 동작 고르기·눈 깜빡임은 안에서 처리한다.

const FPS = 8;
const BASE = 'art/hero/';

// 프레임 묶음 그림을 한 번만 불러 두고 여러 화면이 같이 쓴다
class SheetCache {
  static #imgs = new Map();
  static #index = null;
  static async index() {
    if (!SheetCache.#index) SheetCache.#index = fetch(BASE + 'index.json').then((r) => r.json()).catch(() => ({}));
    return SheetCache.#index;
  }
  // 불러오기 시작만 하고 바로 돌려준다(아직 안 끝났으면 ready=false)
  static get(hero, clip) {
    const key = `${hero}/${clip}`;
    let rec = SheetCache.#imgs.get(key);
    if (!rec) {
      const img = new Image(); rec = { img, ready: false };
      img.onload = () => { rec.ready = true; };
      img.src = `${BASE}${key}.webp`;
      SheetCache.#imgs.set(key, rec);
    }
    return rec;
  }
}

// 대기 동작 고르기(옷 단계마다 쓸 수 있는 동작이 다르다)
class IdlePicker {
  static OUTFIT = { A1: [['idle_breath', 60], ['idle_shift', 15], ['idle_look', 10]], A3: [['idle3_breath', 1]], A6: [['idle6_breath', 1]] };
  static pick(outfit, last) {
    const list = IdlePicker.OUTFIT[outfit];
    // 같은 동작(숨쉬기 제외)이 두 번 연속 나오지 않게
    const pool = list.filter(([c]) => c !== last || c.endsWith('breath'));
    const total = pool.reduce((s, [, w]) => s + w, 0); let r = Math.random() * total;
    for (const [c, w] of pool) { r -= w; if (r <= 0) return c; }
    return pool[0][0];
  }
}

export class HeroAnimator {
  // 행동 → 반응 동작(옷이 1단계일 때만 영상, 그 외에는 통통 튀기)
  static REACT = { hard: 'tired', repeat: 'tired', study: 'worry', checkup: 'worry', network: 'phone', side: 'phone', budget: 'phone', used: 'phone', exercise: 'stretch', rest: 'stretch', negotiate: 'joy', jobchange: 'joy', biz: 'joy' };
  static outfitOf(stage) { return stage >= 5 ? 'A6' : stage >= 3 ? 'A3' : 'A1'; }

  #hero; #meta = null; #canvas; #ctx; #outfit = 'A1';
  #clip = null; #frame = 0; #acc = 0; #last = 0; #raf = 0;
  #queue = []; #hold = 0; #blink = 0; #prevIdle = null;

  constructor(hero, stage = 1) {
    this.#hero = hero; this.#outfit = HeroAnimator.outfitOf(stage);
    this.#canvas = document.createElement('canvas'); this.#canvas.className = 'hero anim';
    this.#ctx = this.#canvas.getContext('2d');
    SheetCache.index().then((idx) => { this.#meta = idx[hero] || null; if (this.#meta) this.#setup(); });
  }
  get hero() { return this.#hero; }
  get node() { return this.#canvas; }
  get ready() { return !!this.#meta; }

  setStage(stage) {
    const o = HeroAnimator.outfitOf(stage);
    if (o === this.#outfit) return;
    this.#outfit = o; this.#queue = []; this.#hold = 0; this.#preload(); this.#nextIdle();
  }
  // 행동 반응: 들어가기 → 잠깐 멈춤 → 돌아오기
  react(action) {
    const kind = HeroAnimator.REACT[action] || 'joy';
    const canPlay = this.#outfit === 'A1' && this.#meta && SheetCache.get(this.#hero, kind + '_in').ready && SheetCache.get(this.#hero, kind + '_out').ready;
    if (!canPlay) { this.#hop(); return; }
    this.#queue = [kind + '_in', 'hold', kind + '_out'];
    this.#advance();
  }

  // ---------- 안쪽 ----------
  #setup() {
    const { w, h } = this.#meta; this.#canvas.width = w; this.#canvas.height = h;
    SheetCache.get(this.#hero, 'blink');
    this.#nextIdle();
    setTimeout(() => this.#preload(), 600);
    this.#raf = requestAnimationFrame((t) => this.#tick(t));
  }
  #preload() {
    const list = this.#outfit === 'A1' ? Object.keys(this.#meta.clips) : IdlePicker.OUTFIT[this.#outfit].map(([c]) => c);
    list.forEach((c) => SheetCache.get(this.#hero, c));
  }
  #nextIdle() {
    let c = IdlePicker.pick(this.#outfit, this.#prevIdle);
    if (!SheetCache.get(this.#hero, c).ready) c = IdlePicker.OUTFIT[this.#outfit][0][0];
    this.#prevIdle = c; this.#play(c);
  }
  #play(clip) { this.#clip = clip; this.#frame = 0; this.#acc = 0; }
  #advance() {
    const next = this.#queue.shift();
    if (!next) return this.#nextIdle();
    if (next === 'hold') { this.#hold = 0.9; return; }
    this.#play(next);
  }
  #hop() {
    this.#canvas.classList.remove('react'); void this.#canvas.offsetWidth; this.#canvas.classList.add('react');
  }
  #tick(t) {
    // 화면에서 빠졌다가 다시 붙을 수 있으므로 멈추지 않고, 안 보일 때는 그리지만 않는다
    this.#raf = requestAnimationFrame((n) => this.#tick(n));
    const dt = Math.min(0.25, (t - (this.#last || t)) / 1000); this.#last = t;
    if (!this.#canvas.isConnected || !this.#clip) return;
    if (this.#hold > 0) { this.#hold -= dt; if (this.#hold <= 0) this.#advance(); return; }
    if (this.#blink > 0) { this.#blink -= dt; this.#draw('blink', 0); if (this.#blink <= 0) this.#draw(this.#clip, this.#frame); return; }
    this.#acc += dt;
    const info = this.#meta.clips[this.#clip];
    while (this.#acc >= 1 / FPS) {
      this.#acc -= 1 / FPS; this.#frame++;
      if (this.#frame >= info.n) {
        this.#frame = info.n - 1;
        if (this.#queue.length) { this.#advance(); break; }
        if (!info.loop) { this.#nextIdle(); break; }
        // 숨쉬기 한 번이 끝날 때 가끔 눈 깜빡임(1단계 옷 그림만 있음)
        if (this.#outfit === 'A1' && this.#clip === 'idle_breath' && Math.random() < 0.35 && SheetCache.get(this.#hero, 'blink').ready) this.#blink = 0.13;
        this.#nextIdle(); break;
      }
    }
    if (this.#blink <= 0) this.#draw(this.#clip, this.#frame);
  }
  #draw(clip, frame) {
    const rec = SheetCache.get(this.#hero, clip);
    if (!rec.ready) return;
    const { w, h } = this.#meta;
    this.#ctx.clearRect(0, 0, w, h);
    this.#ctx.drawImage(rec.img, frame * w, 0, w, h, 0, 0, w, h);
  }
}

// 나이 든 주인공(45세 이상): 그림 한 장을 숨쉬기·살짝 흔들기로 살아 있게 보인다. 바깥에 보이는 것은 HeroAnimator와 같다(node, setStage, react)
export class StillHero {
  static ART = (hero, age) => `${hero}_body${age >= 53 ? 56 : 47}`;
  #hero; #art; #img;
  constructor(hero, age) {
    this.#hero = hero; this.#art = StillHero.ART(hero, age);
    this.#img = document.createElement('img'); this.#img.className = 'hero still'; this.#img.alt = '';
    this.#img.src = artUrl(this.#art);
  }
  get hero() { return this.#hero; }
  get node() { return this.#img; }
  get art() { return this.#art; }
  static has(hero, age) { return !!artUrl(StillHero.ART(hero, age)); }
  setStage() {}
  react() { this.#img.classList.remove('react'); void this.#img.offsetWidth; this.#img.classList.add('react'); }
}
