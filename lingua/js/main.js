'use strict';
/* 앱: 화면 이동, 단어 카드, 데이터 불러오기 */

class App {
  #stack = [];
  constructor(root, words, scenes) {
    this.root = root;
    this.bank = new WordBank(words);
    this.scenes = scenes;
    this.progress = new Progress();
    this.speech = new Speech();
    this.speech.rate = this.progress.settings.rate || 0.8;
    this.#verbIndex = new Map();
    for (const s of scenes) for (const t of s.t) for (const w of t.w || []) {
      if (!this.#verbIndex.has(w)) this.#verbIndex.set(w, []);
      const arr = this.#verbIndex.get(w); if (!arr.includes(s)) arr.push(s);
    }
    this.header = U.el('header', { class: 'top' });
    this.main = U.el('main', { class: 'view' });
    this.nav = U.el('nav', { class: 'nav' },
      U.el('button', { onclick: () => this.home() }, '🏙️', U.el('small', {}, '도시')),
      U.el('button', { onclick: () => this.#reviewNow() }, '🔁', U.el('small', {}, '복습')),
      U.el('button', { onclick: () => this.go(new DexScreen(this, this.progress.startLevel || 1)) }, '📖', U.el('small', {}, '도감')),
      U.el('button', { onclick: () => this.go(new SettingsScreen(this)) }, '⚙️', U.el('small', {}, '설정')));
    this.sheet = U.el('div', { class: 'sheet hidden', onclick: (e) => { if (e.target === this.sheet) this.closeSheet(); } });
    root.replaceChildren(this.header, this.main, this.nav, this.sheet);
    this.home();
  }
  #verbIndex;
  learnedCount() { let n = 0; for (const l of this.bank.levels()) n += this.progress.levelStats(this.bank.level(l)).learned; return n; }
  scenesOf(l) { return this.scenes.filter(s => s.lv === l); }
  scenesWithWords(ws) {
    const out = [];
    for (const w of ws) for (const s of this.#verbIndex.get(w) || []) if (!out.includes(s)) out.push(s);
    const base = this.progress.startLevel || 1;
    return out.sort((a, b) => Math.abs(a.lv - base) - Math.abs(b.lv - base) || this.progress.sceneStars(a.id) - this.progress.sceneStars(b.id));
  }
  nextScene(cur) {
    const same = this.scenesOf(cur.lv);
    const notDone = same.filter(s => s !== cur && !this.progress.sceneStars(s.id));
    const nxt = notDone[0] || same[(same.indexOf(cur) + 1) % same.length];
    this.go(new ScenePlayer(this, nxt), true);
  }
  #reviewNow() {
    const due = this.progress.dueWords();
    if (due.length) this.go(new QuizScreen(this, due.slice(0, 15).map(w => this.bank.get(w)).filter(Boolean), '오늘의 복습'));
    else this.toast('오늘 복습할 단어가 없어요. 장면이나 훈련으로 새 단어를 만나 보세요!');
  }
  home() { this.#stack.forEach(s => s.leave()); this.#stack = []; this.go(new HomeScreen(this)); }
  go(screen, replace = false) {
    const cur = this.#stack[this.#stack.length - 1];
    if (cur) cur.leave();
    if (replace) this.#stack.pop();
    this.#stack.push(screen);
    this.#render();
    window.scrollTo(0, 0);
  }
  back() { const cur = this.#stack.pop(); if (cur) cur.leave(); if (!this.#stack.length) return this.home(); this.#render(); }
  refresh() { this.#render(); }
  #render() {
    const s = this.#stack[this.#stack.length - 1];
    this.header.replaceChildren(
      s.showBack ? U.el('button', { class: 'back', onclick: () => this.back() }, '‹') : U.el('span', { class: 'logo' }, '🏮'),
      U.el('h1', {}, s.title),
      U.el('span', { class: 'coins' }, `🪙 ${this.progress.coins}`));
    this.main.replaceChildren(s.build());
  }
  /** 단어 카드(아래에서 올라오는 창) */
  wordSheet(w) {
    const e = this.bank.get(w); if (!e) return;
    const r = this.progress.word(w);
    const state = this.progress.isLearned(w) ? '🟡 익힘' : this.progress.isSeen(w) ? `🔵 익히는 중 (맞힘 ${r.ok} · 틀림 ${r.ng})` : '⚪ 처음 보는 단어';
    const scenes = this.scenesWithWords([w]).slice(0, 3);
    this.sheet.replaceChildren(U.el('div', { class: 'card sheetbox' },
      U.el('div', { class: 'row between' }, U.el('span', { class: 'badge' }, e.l === 7 ? 'HSK 7~9' : `HSK ${e.l}`), e.v ? U.el('span', { class: 'badge v' }, '동사') : null, U.el('button', { class: 'x', onclick: () => this.closeSheet() }, '✕')),
      U.el('div', { class: 'qzh' }, e.w), U.el('div', { class: 'py big' }, e.p),
      U.el('div', { class: 'mean' }, this.bank.meaning(e) + (this.bank.isKorean(e) ? '' : ' (영어 뜻)')),
      U.el('div', { class: 'muted small' }, state),
      scenes.length ? U.el('div', { class: 'small' }, '💬 나오는 장면: ', ...scenes.map(s => U.el('a', { href: '#', onclick: (ev) => { ev.preventDefault(); this.closeSheet(); this.go(new ScenePlayer(this, s)); } }, s.title + ' '))) : null,
      U.el('div', { class: 'row' },
        U.el('button', { class: 'btn', onclick: () => this.speech.speak(e.w) }, '🔊 듣기'),
        U.el('button', { class: 'btn', onclick: () => this.speech.speak(e.w, 0.5) }, '🐢 천천히'),
        this.progress.isSeen(w) ? null : U.el('button', { class: 'btn primary', onclick: (ev) => { this.progress.bookmark(w); ev.target.textContent = '✓ 담았어요'; ev.target.disabled = true; } }, '복습에 담기'))));
    this.sheet.classList.remove('hidden');
    this.speech.speak(e.w);
  }
  closeSheet() { this.sheet.classList.add('hidden'); }
  toast(msg) {
    const t = U.el('div', { class: 'toast' }, msg);
    document.body.append(t); setTimeout(() => t.remove(), 2600);
  }
}

(async function boot() {
  const root = document.getElementById('app');
  try {
    const [words, scenes] = await Promise.all([
      fetch('data/words.json').then(r => r.json()),
      fetch('data/scenes.json').then(r => r.json()),
    ]);
    window.linguaApp = new App(root, words, scenes);
  } catch (e) {
    root.textContent = '데이터를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.';
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
