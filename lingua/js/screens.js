'use strict';
/* 화면들: 모든 화면은 Screen을 물려받아 build()만 다르게 만든다(다형성). */

class Screen {
  constructor(app) { this.app = app; }
  get title() { return ''; }
  get showBack() { return true; }
  build() { return U.el('div'); }
  leave() { /* 필요한 화면만 정리 */ }
  /** 공용: 중국어 한 줄(병음 위, 한자 가운데, 한국어 아래) */
  line(zh, py, ko, { tappable = true, speak = true, tk = null } = {}) {
    const s = this.app.progress.settings;
    const box = U.el('div', { class: 'line' });
    if (s.pinyin && py) box.append(U.el('div', { class: 'py' }, py));
    const zhEl = U.el('div', { class: 'zh' });
    if (tappable) {
      for (const t of (tk || this.app.bank.segment(zh))) {
        const e = this.app.bank.get(t);
        if (e) {
          const known = this.app.progress.isLearned(t);
          zhEl.append(U.el('span', { class: 'tok' + (known ? ' known' : ''), onclick: (ev) => { ev.stopPropagation(); this.app.wordSheet(t); } }, t));
        } else zhEl.append(t);
      }
    } else zhEl.append(zh);
    if (speak) zhEl.append(U.el('button', { class: 'spk', 'aria-label': '듣기', onclick: (ev) => { ev.stopPropagation(); this.app.speech.speak(zh); } }, '🔊'));
    box.append(zhEl);
    if (s.korean && ko) box.append(U.el('div', { class: 'ko' }, ko));
    return box;
  }
}

/* ───────── 홈 ───────── */
class HomeScreen extends Screen {
  get title() { return '링구아 시티'; }
  get showBack() { return false; }
  #todayVerbs() {
    const lv = this.app.progress.startLevel || 1;
    let pool = [];
    for (let l = lv; l <= 7 && pool.length < 3; l++) pool = pool.concat(this.app.bank.verbs(l).filter(w => !this.app.progress.isLearned(w.w)));
    const d = new Date(); let seed = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const head = pool.slice(0, 40);
    return head.map(w => [rnd(), w]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
  }
  build() {
    const app = this.app, pr = app.progress;
    const root = U.el('div', { class: 'home' });
    root.append(U.el('div', { class: 'hero' },
      U.el('div', { class: 'me', html: Art.me(64) }),
      U.el('div', {},
        U.el('div', { class: 'hello' }, '你好! 오늘도 중국어 마을로'),
        U.el('div', { class: 'stats' }, `🔥 ${pr.streak}일 연속 · 🪙 ${pr.coins} · 📗 익힌 단어 ${app.learnedCount()}개`))));

    if (!pr.startLevel) {
      root.append(U.el('div', { class: 'card hl' },
        U.el('b', {}, '처음이세요? 5분 배치 테스트'),
        U.el('p', {}, '급수별 동사를 빠르게 확인해서 아는 동사는 도감에 채우고, 시작 구역을 추천해 드려요.'),
        U.el('div', { class: 'row' },
          U.el('button', { class: 'btn primary', onclick: () => app.go(new PlacementScreen(app)) }, '테스트 시작'),
          U.el('button', { class: 'btn', onclick: () => { pr.startLevel = 1; app.refresh(); } }, '건너뛰기(1급부터)'))));
    }

    const due = pr.dueWords();
    if (due.length) {
      root.append(U.el('button', { class: 'card review', onclick: () => app.go(new QuizScreen(app, due.slice(0, 15).map(w => app.bank.get(w)).filter(Boolean), '오늘의 복습')) },
        U.el('b', {}, `🔁 오늘의 복습 ${due.length}개`), U.el('span', {}, '잊기 전에 한 번 더! (최대 15개씩)')));
    }

    const tv = this.#todayVerbs();
    if (tv.length) {
      const card = U.el('div', { class: 'card' }, U.el('b', {}, '⭐ 오늘의 동사 3개'));
      const chips = U.el('div', { class: 'chips' });
      for (const w of tv) chips.append(U.el('button', { class: 'chip', onclick: () => app.wordSheet(w.w) }, U.el('span', { class: 'cz' }, w.w), U.el('small', {}, `${w.p} · ${app.bank.meaning(w)}`)));
      card.append(chips);
      const sc = app.scenesWithWords(tv.map(w => w.w));
      card.append(U.el('div', { class: 'row' },
        U.el('button', { class: 'btn primary', onclick: () => app.go(new QuizScreen(app, tv.concat(tv), '오늘의 동사 훈련')) }, '동사 훈련'),
        sc.length ? U.el('button', { class: 'btn', onclick: () => app.go(new ScenePlayer(app, sc[0])) }, `장면에서 써 보기: ${sc[0].title}`) : null));
      root.append(card);
    }

    root.append(U.el('h3', { class: 'sec' }, '🗺️ 도시 지도'));
    const map = U.el('div', { class: 'districts' });
    for (const l of app.bank.levels()) {
      const d = DISTRICTS[l], st = pr.levelStats(app.bank.level(l));
      const sc = app.scenesOf(l);
      const pct = Math.round(st.learned / st.total * 100);
      map.append(U.el('button', { class: 'district', style: `--c:${d.color};--sky:${d.sky}`, onclick: () => app.go(new DistrictScreen(app, l)) },
        U.el('div', { class: 'dtop' }, U.el('b', {}, d.name), (pr.startLevel || 1) === l ? U.el('span', { class: 'badge' }, '추천') : null),
        U.el('small', {}, `${d.sub} · 단어 ${st.total.toLocaleString()} · 장면 ${sc.length || '준비 중'}`),
        U.el('div', { class: 'bar' }, U.el('i', { style: `width:${pct}%` })),
        U.el('small', { class: 'muted' }, `익힘 ${st.learned} / 익히는 중 ${st.seen}`)));
    }
    root.append(map);
    return root;
  }
}

/* ───────── 구역(급수) ───────── */
class DistrictScreen extends Screen {
  constructor(app, level) { super(app); this.level = level; }
  get title() { return `${DISTRICTS[this.level].name} · ${DISTRICTS[this.level].sub}`; }
  build() {
    const app = this.app, l = this.level, d = DISTRICTS[l];
    const root = U.el('div', { class: 'district-page', style: `--c:${d.color};--sky:${d.sky}` });
    const scenes = app.scenesOf(l);
    root.append(U.el('h3', { class: 'sec' }, '🏙️ 장면'));
    if (scenes.length) {
      const grid = U.el('div', { class: 'town' });
      for (const s of scenes) {
        const stars = app.progress.sceneStars(s.id);
        grid.append(U.el('button', { class: 'bld', onclick: () => app.go(new ScenePlayer(app, s)) },
          U.el('div', { html: Art.building(s.place, 76) }),
          U.el('b', {}, s.title),
          U.el('small', {}, (PLACES[s.place] || {}).name || ''),
          U.el('div', { class: 'stars' }, '★'.repeat(stars) + '☆'.repeat(3 - stars))));
      }
      root.append(grid);
    } else {
      root.append(U.el('div', { class: 'card' }, U.el('b', {}, '이 구역 장면은 다음 업데이트에서 열려요'), U.el('p', {}, '단어 훈련소와 도감은 지금 바로 쓸 수 있어요.')));
    }
    const verbs = app.bank.verbs(l), all = app.bank.level(l);
    const pick = (list) => {
      const pr = app.progress;
      const due = list.filter(w => pr.isSeen(w.w) && !pr.isLearned(w.w));
      const fresh = list.filter(w => !pr.isSeen(w.w));
      return U.shuffle(due).slice(0, 4).concat(U.shuffle(fresh)).slice(0, 10);
    };
    root.append(U.el('h3', { class: 'sec' }, '🏋️ 단어 훈련소'));
    root.append(U.el('div', { class: 'train' },
      U.el('button', { class: 'btn primary', onclick: () => app.go(new QuizScreen(app, pick(verbs), `${d.sub} 동사 훈련`)) }, `동사 훈련 (${verbs.length}개 중 10개)`),
      U.el('button', { class: 'btn', onclick: () => app.go(new QuizScreen(app, pick(all), `${d.sub} 전체 단어`)) }, `전체 단어 (${all.length}개 중 10개)`),
      U.el('button', { class: 'btn', onclick: () => app.go(new QuizScreen(app, pick(all), `${d.sub} 듣기 훈련`, { only: 'listen' })) }, '🎧 듣기 훈련'),
      U.el('button', { class: 'btn', onclick: () => app.go(new DexScreen(app, l)) }, '📖 이 급수 도감')));
    const noKo = all.filter(w => !w.k).length;
    if (noKo) root.append(U.el('p', { class: 'muted small' }, `※ 이 급수 단어 중 ${noKo.toLocaleString()}개는 아직 영어 뜻이에요(동사는 모두 한국어). 한국어 뜻은 업데이트로 채워집니다.`));
    return root;
  }
}

/* ───────── 장면 대화 ───────── */
class Turn {
  constructor(data) { this.d = data; }
  get needsChoice() { return false; }
  /** 대화창에 보이는 말풍선 */
  bubble(screen) { return U.el('div'); }
  /** 선택 패널 (말할 차례일 때만) */
  panel(screen, done) { return null; }
}
class NpcTurn extends Turn {
  bubble(sc) {
    return U.el('div', { class: 'msg npc' }, U.el('div', { class: 'av', html: Art.face(sc.scene.npc, 40) }),
      U.el('div', { class: 'bub' }, U.el('div', { class: 'who' }, sc.scene.npc), sc.line(this.d.zh, this.d.py, this.d.ko, { tk: this.d.tk })));
  }
}
class PlayerTurn extends Turn {
  get needsChoice() { return true; }
  bubble(sc) {
    return U.el('div', { class: 'msg me' }, U.el('div', { class: 'bub' }, sc.line(this.d.zh, this.d.py, this.d.ko, { tk: this.d.tk })), U.el('div', { class: 'av', html: Art.me(40) }));
  }
  /** 정답 판정 후 기록할 단어(동사 선택이면 그 동사) */
  get targetWord() { return null; }
  options() { return []; }
  optionLabel(o) { return o; }
  optionPinyin(o) { return ''; }
  wrongHint(o, sc) { return '이 상황에는 맞지 않아요. 다시 골라 보세요.'; }
  prompt(sc) { return U.el('div'); }
  panel(sc, done) {
    let mistakes = 0;
    const wrap = U.el('div', { class: 'panel' }, this.prompt(sc));
    const hint = U.el('div', { class: 'hint' });
    const btns = U.el('div', { class: 'opts' });
    for (const o of U.shuffle(this.options())) {
      const b = U.el('button', { class: 'opt', onclick: () => {
        if (o === this.options()[0]) {
          b.classList.add('ok');
          if (this.targetWord) sc.app.progress.record(this.targetWord, mistakes === 0);
          setTimeout(() => done(mistakes), 350);
        } else {
          mistakes++; b.classList.add('ng'); b.disabled = true;
          hint.textContent = this.wrongHint(o, sc);
          sc.app.speech.speak(o);
        }
      } }, U.el('span', { class: 'oz' }, this.optionLabel(o)), sc.app.progress.settings.pinyin ? U.el('small', {}, this.optionPinyin(o, sc)) : null);
      btns.append(b);
    }
    wrap.append(btns, hint);
    return wrap;
  }
}
class VerbTurn extends PlayerTurn {
  get targetWord() { return this.d.o[0]; }
  options() { return this.d.o; }
  optionPinyin(o, sc) { const e = sc.app.bank.get(o); return e ? e.p : sc.app.bank.segment(o).map(t => (sc.app.bank.get(t) || {}).p || '').join(' '); }
  wrongHint(o, sc) { return `✗ ${sc.app.bank.explain(o)} → 이 문장에는 안 맞아요.`; }
  prompt(sc) {
    return U.el('div', { class: 'blank' }, U.el('span', {}, this.d.pre), U.el('span', { class: 'gap' }, '＿＿'), U.el('span', {}, this.d.post),
      sc.app.progress.settings.korean ? U.el('div', { class: 'ko' }, this.d.ko) : null);
  }
}
class ChoiceTurn extends PlayerTurn {
  options() { return this.d.o; }
  optionPinyin(o) { return this.d.opy[this.d.o.indexOf(o)] || ''; }
  prompt(sc) { return U.el('div', { class: 'blank' }, U.el('span', { class: 'muted' }, '알맞은 말을 고르세요'), sc.app.progress.settings.korean ? U.el('div', { class: 'ko' }, `(뜻: ${this.d.ko})`) : null); }
}
const TurnFactory = { n: NpcTurn, v: VerbTurn, c: ChoiceTurn, create(d) { return new this[d.s](d); } };

class ScenePlayer extends Screen {
  constructor(app, scene) { super(app); this.scene = scene; this.turns = scene.t.map(d => TurnFactory.create(d)); }
  get title() { return `${(PLACES[this.scene.place] || {}).icon || ''} ${this.scene.title}`; }
  build() {
    this.i = 0; this.mistakes = 0;
    this.root = U.el('div', { class: 'scene' });
    this.root.append(U.el('div', { class: 'goal', html: Art.building(this.scene.place, 44) },
      U.el('div', {}, U.el('b', {}, '목표 '), this.scene.goal)));
    this.chat = U.el('div', { class: 'chat' });
    this.dock = U.el('div', { class: 'dock' });
    this.root.append(this.chat, this.dock);
    setTimeout(() => this.#step(), 50);
    return this.root;
  }
  #scroll() { this.chat.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }
  #step() {
    this.dock.replaceChildren();
    if (this.i >= this.turns.length) return this.#finish();
    const t = this.turns[this.i];
    if (!t.needsChoice) {
      this.chat.append(t.bubble(this));
      if (this.app.progress.settings.autoSpeak !== false) this.app.speech.speak(t.d.zh);
      this.i++; this.#scroll();
      const next = this.turns[this.i];
      if (next && next.needsChoice) return this.#step();
      this.dock.append(U.el('button', { class: 'btn primary wide', onclick: () => this.#step() }, this.i >= this.turns.length ? '마치기 ▶' : '다음 ▶'));
      return;
    }
    this.dock.append(t.panel(this, (m) => {
      this.mistakes += m;
      this.chat.append(t.bubble(this));
      this.app.speech.speak(t.d.zh);
      this.i++; this.#scroll(); this.#step();
    }));
    this.#scroll();
  }
  #finish() {
    const stars = this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
    this.app.progress.setSceneStars(this.scene.id, stars);
    this.app.progress.addCoins(stars * 5);
    const words = [...new Set(this.scene.t.flatMap(t => t.w))].map(w => this.app.bank.get(w)).filter(e => e && !this.app.progress.isLearned(e.w)).sort((a, b) => (b.v - a.v) || (b.l - a.l));
    const box = U.el('div', { class: 'finish' },
      U.el('div', { class: 'bigstars' }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
      U.el('b', {}, stars === 3 ? '완벽해요! 한 번도 안 틀렸어요' : '장면 완료!'), U.el('div', { class: 'muted' }, `🪙 +${stars * 5}`));
    if (words.length) {
      const chips = U.el('div', { class: 'chips' });
      for (const e of words.slice(0, 12)) chips.append(U.el('button', { class: 'chip', onclick: () => this.app.wordSheet(e.w) }, U.el('span', { class: 'cz' }, e.w), U.el('small', {}, `${e.p} · ${this.app.bank.meaning(e)}`)));
      box.append(U.el('div', { class: 'sec2' }, '이 장면의 아직 못 익힌 단어'), chips,
        U.el('button', { class: 'btn', onclick: (ev) => { words.forEach(e => this.app.progress.bookmark(e.w)); this.app.progress.save(); ev.target.textContent = '✓ 복습 목록에 담았어요'; ev.target.disabled = true; } }, '모두 복습 목록에 담기'));
    }
    box.append(U.el('div', { class: 'row' },
      U.el('button', { class: 'btn', onclick: () => this.app.go(new ScenePlayer(this.app, this.scene), true) }, '다시 하기'),
      U.el('button', { class: 'btn primary', onclick: () => this.app.nextScene(this.scene) }, '다음 장면 ▶')));
    this.dock.classList.add('static');
    this.dock.append(box);
    this.#scroll();
    setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'end' }), 100);
  }
  leave() { if (this.app.speech.supported) speechSynthesis.cancel(); }
}

/* ───────── 퀴즈(단어 훈련·복습) ───────── */
class Question {
  constructor(app, word, pool) { this.app = app; this.w = word; this.pool = pool; }
  static usable(app) { return true; }
  distractors(n, key) {
    const same = this.pool.filter(x => x.w !== this.w.w && key(x) !== key(this.w) && x.v === this.w.v);
    const other = this.app.bank.level(this.w.l).filter(x => x.w !== this.w.w && key(x) !== key(this.w));
    const seen = new Set([key(this.w)]), out = [];
    for (const x of U.shuffle(same).concat(U.shuffle(other))) { const k = key(x); if (!seen.has(k) && k) { seen.add(k); out.push(x); } if (out.length >= n) break; }
    return out;
  }
  prompt() { return U.el('div'); }
  label(x) { return x.w; }
  sub(x) { return ''; }
  key(x) { return x.w; }
  onShow() {}
  choices() { return U.shuffle([this.w, ...this.distractors(3, x => this.key(x))]); }
}
class MeaningQ extends Question {
  prompt() { return U.el('div', { class: 'qbig' }, U.el('div', { class: 'qzh' }, this.w.w), U.el('div', { class: 'py' }, this.w.p), U.el('button', { class: 'spk', onclick: () => this.app.speech.speak(this.w.w) }, '🔊'), U.el('div', { class: 'muted' }, '뜻은?')); }
  label(x) { return this.app.bank.meaning(x); }
  key(x) { return this.app.bank.meaning(x); }
}
class HanziQ extends Question {
  prompt() { return U.el('div', { class: 'qbig' }, U.el('div', { class: 'qko' }, this.app.bank.meaning(this.w)), U.el('div', { class: 'muted' }, '중국어로는?')); }
  sub(x) { return x.p; }
}
class ListenQ extends Question {
  static usable(app) { return app.speech.supported; }
  onShow() { setTimeout(() => this.app.speech.speak(this.w.w), 250); }
  prompt() { return U.el('div', { class: 'qbig' }, U.el('button', { class: 'btn big', onclick: () => this.app.speech.speak(this.w.w) }, '🔊 다시 듣기'), U.el('div', { class: 'muted' }, '들은 단어는?')); }
}
class PinyinQ extends Question {
  prompt() { return U.el('div', { class: 'qbig' }, U.el('div', { class: 'qzh' }, this.w.w), U.el('div', { class: 'muted' }, '병음(발음)은?')); }
  label(x) { return x.p; }
  key(x) { return x.p.replace(/\s/g, ''); }
}
const QuestionFactory = {
  kinds: { meaning: MeaningQ, hanzi: HanziQ, listen: ListenQ, pinyin: PinyinQ },
  create(app, word, pool, only) {
    const names = only ? [only] : ['meaning', 'meaning', 'hanzi', 'listen', 'pinyin'];
    const usable = names.map(n => this.kinds[n]).filter(K => K.usable(app));
    const K = usable.length ? usable[Math.floor(Math.random() * usable.length)] : MeaningQ;
    return new K(app, word, pool);
  },
};

class QuizScreen extends Screen {
  constructor(app, words, name, opts = {}) { super(app); this.words = words.filter(Boolean); this.name = name; this.opts = opts; }
  get title() { return this.name; }
  build() {
    this.i = 0; this.score = 0; this.wrong = [];
    this.list = this.words.slice(0, 15);
    this.root = U.el('div', { class: 'quiz' });
    this.#show();
    return this.root;
  }
  #show() {
    this.root.replaceChildren();
    if (!this.list.length) { this.root.append(U.el('div', { class: 'card' }, '훈련할 단어가 없어요. 다른 구역을 골라 보세요!')); return; }
    if (this.i >= this.list.length) return this.#result();
    const w = this.list[this.i];
    const q = QuestionFactory.create(this.app, w, this.words, this.opts.only);
    this.root.append(U.el('div', { class: 'qhead' }, `${this.i + 1} / ${this.list.length}`, U.el('div', { class: 'bar' }, U.el('i', { style: `width:${this.i / this.list.length * 100}%` }))), q.prompt());
    const opts = U.el('div', { class: 'opts col' });
    let tried = false;
    for (const c of q.choices()) {
      const b = U.el('button', { class: 'opt', onclick: () => {
        if (b.disabled) return;
        const ok = c.w === w.w;
        if (!tried) { this.app.progress.record(w.w, ok); if (ok) this.score++; else this.wrong.push(w); }
        tried = true;
        if (ok) {
          b.classList.add('ok');
          this.root.append(this.#reveal(w));
          this.app.speech.speak(w.w);
          [...opts.children].forEach(x => x.disabled = true);
          this.root.append(U.el('button', { class: 'btn primary wide', onclick: () => { this.i++; this.#show(); } }, '다음 ▶'));
        } else { b.classList.add('ng'); b.disabled = true; }
      } }, U.el('span', { class: 'oz' }, q.label(c)), q.sub(c) ? U.el('small', {}, q.sub(c)) : null);
      opts.append(b);
    }
    this.root.append(opts);
    q.onShow();
  }
  #reveal(w) {
    const sc = this.app.scenesWithWords([w.w])[0];
    return U.el('div', { class: 'reveal' }, U.el('b', { class: 'cz' }, w.w), ` ${w.p} · ${this.app.bank.meaning(w)}`,
      sc ? U.el('div', { class: 'small muted' }, `💬 장면 「${sc.title}」에 나와요`) : null);
  }
  #result() {
    const n = this.list.length, coin = this.score * 2;
    this.app.progress.addCoins(coin);
    this.root.append(U.el('div', { class: 'finish' }, U.el('div', { class: 'bigstars' }, `${this.score} / ${n}`), U.el('div', { class: 'muted' }, `🪙 +${coin}`)));
    if (this.wrong.length) {
      const chips = U.el('div', { class: 'chips' });
      for (const e of this.wrong) chips.append(U.el('button', { class: 'chip', onclick: () => this.app.wordSheet(e.w) }, U.el('span', { class: 'cz' }, e.w), U.el('small', {}, `${e.p} · ${this.app.bank.meaning(e)}`)));
      this.root.append(U.el('div', { class: 'sec2' }, '틀린 단어 (내일 다시 나와요)'), chips);
    }
    this.root.append(U.el('div', { class: 'row' },
      this.wrong.length ? U.el('button', { class: 'btn', onclick: () => this.app.go(new QuizScreen(this.app, this.wrong, '틀린 것만 다시'), true) }, '틀린 것만 다시') : null,
      U.el('button', { class: 'btn primary', onclick: () => this.app.back() }, '돌아가기')));
  }
}

/* ───────── 배치 테스트 ───────── */
class PlacementScreen extends Screen {
  get title() { return '배치 테스트'; }
  build() {
    this.level = 1; this.root = U.el('div', { class: 'quiz' });
    this.root.append(U.el('div', { class: 'card' }, U.el('b', {}, '급수마다 동사 6개를 보여 드려요.'), U.el('p', {}, '뜻을 고르거나, 모르면 "몰라요"를 누르세요. 6개 중 5개 이상 맞히면 다음 급수로 올라가요. 맞힌 동사는 도감에 "익힘"으로 채워집니다.'),
      U.el('button', { class: 'btn primary', onclick: () => this.#round() }, '시작')));
    return this.root;
  }
  #round() {
    const verbs = U.pick(this.app.bank.verbs(this.level), 6);
    let i = 0, ok = 0; const right = [];
    const show = () => {
      this.root.replaceChildren();
      if (i >= verbs.length) {
        if (ok >= 5) { right.forEach(w => this.app.progress.markKnown(w)); this.app.progress.save(); }
        if (ok >= 5 && this.level < 7) { this.level++; return this.#between(ok); }
        return this.#done(ok >= 5 ? 7 : this.level);
      }
      const w = verbs[i], q = new MeaningQ(this.app, w, verbs);
      this.root.append(U.el('div', { class: 'qhead' }, `${DISTRICTS[this.level].sub} · ${i + 1}/6`), q.prompt());
      const opts = U.el('div', { class: 'opts col' });
      for (const c of q.choices()) opts.append(U.el('button', { class: 'opt', onclick: () => { if (c.w === w.w) { ok++; right.push(w.w); } i++; show(); } }, q.label(c)));
      opts.append(U.el('button', { class: 'opt dunno', onclick: () => { i++; show(); } }, '🤔 몰라요'));
      this.root.append(opts);
    };
    show();
  }
  #between(ok) {
    this.root.replaceChildren(U.el('div', { class: 'card' }, U.el('b', {}, `통과! (${ok}/6)`), U.el('p', {}, `${DISTRICTS[this.level].sub}에 도전할까요?`),
      U.el('div', { class: 'row' }, U.el('button', { class: 'btn primary', onclick: () => this.#round() }, '계속'), U.el('button', { class: 'btn', onclick: () => this.#done(this.level) }, `여기서 멈추기`))));
  }
  #done(level) {
    this.app.progress.startLevel = level;
    this.root.replaceChildren(U.el('div', { class: 'finish' }, U.el('div', { class: 'bigstars' }, '🎯'), U.el('b', {}, `추천 시작 구역: ${DISTRICTS[level].name} (${DISTRICTS[level].sub})`),
      U.el('p', {}, '아는 동사는 도감에 채워졌어요. 이제 "오늘의 동사"와 장면으로 모르는 동사를 하나씩 내 것으로 만들어요.'),
      U.el('button', { class: 'btn primary', onclick: () => this.app.home() }, '도시로 가기')));
  }
}

/* ───────── 도감 ───────── */
class DexScreen extends Screen {
  constructor(app, level = 1) { super(app); this.level = level; this.verbOnly = true; this.page = 1; }
  get title() { return '📖 동사 도감'; }
  build() {
    const root = U.el('div', { class: 'dex' });
    const tabs = U.el('div', { class: 'tabs' });
    for (const l of this.app.bank.levels()) tabs.append(U.el('button', { class: 'tab' + (l === this.level ? ' on' : ''), onclick: () => { this.level = l; this.page = 1; this.app.refresh(); } }, l === 7 ? '7~9급' : `${l}급`));
    const list = this.verbOnly ? this.app.bank.verbs(this.level) : this.app.bank.level(this.level);
    const st = this.app.progress.levelStats(list);
    root.append(tabs, U.el('div', { class: 'row between' },
      U.el('small', {}, `🟡 익힘 ${st.learned} · 🔵 익히는 중 ${st.seen} · ⚪ 처음 ${st.total - st.learned - st.seen}`),
      U.el('button', { class: 'btn tiny', onclick: () => { this.verbOnly = !this.verbOnly; this.page = 1; this.app.refresh(); } }, this.verbOnly ? '전체 단어 보기' : '동사만 보기')));
    const grid = U.el('div', { class: 'grid' });
    const shown = list.slice(0, this.page * 240);
    for (const e of shown) {
      const cls = this.app.progress.isLearned(e.w) ? 'g' : this.app.progress.isSeen(e.w) ? 'b' : '';
      grid.append(U.el('button', { class: 'cell ' + cls, onclick: () => this.app.wordSheet(e.w) }, e.w));
    }
    root.append(grid);
    if (shown.length < list.length) root.append(U.el('button', { class: 'btn wide', onclick: () => { this.page++; this.app.refresh(); } }, `더 보기 (${list.length - shown.length}개 남음)`));
    return root;
  }
}

/* ───────── 설정 ───────── */
class SettingsScreen extends Screen {
  get title() { return '⚙️ 설정'; }
  build() {
    const app = this.app, s = app.progress.settings;
    const toggle = (k, label) => U.el('label', { class: 'set' }, U.el('span', {}, label), (() => { const c = U.el('input', { type: 'checkbox' }); c.checked = s[k] !== false; c.addEventListener('change', () => app.progress.setSetting(k, c.checked)); return c; })());
    const rate = U.el('input', { type: 'range', min: '0.5', max: '1.2', step: '0.1', value: String(s.rate) });
    rate.addEventListener('change', () => { app.progress.setSetting('rate', +rate.value); app.speech.rate = +rate.value; app.speech.speak('你好，我们一起学汉语吧。'); });
    return U.el('div', { class: 'settings' },
      toggle('pinyin', '병음 보이기'), toggle('korean', '한국어 뜻 보이기'), toggle('autoSpeak', 'NPC 말 자동으로 읽기'),
      U.el('label', { class: 'set' }, U.el('span', {}, '읽는 속도'), rate),
      U.el('button', { class: 'btn', onclick: () => app.speech.speak('你好，我们一起学汉语吧。') }, '🔊 중국어 음성 시험'),
      U.el('p', { class: 'small muted' }, app.speech.hasChineseVoice ? '✓ 중국어 음성을 찾았어요.' : '※ 중국어 음성이 안 들리면: 안드로이드는 설정 → 텍스트 음성 변환에서 Google 음성 엔진의 중국어(중국) 음성 데이터를 설치, 아이폰은 설정 → 손쉬운 사용 → 읽기 및 말하기 → 음성에서 중국어를 받으세요.'),
      U.el('h3', { class: 'sec' }, '데이터'),
      U.el('p', { class: 'small muted' }, `단어 ${app.bank.size.toLocaleString()}개(HSK 3.0 1~9급), 장면 ${app.scenes.length}개. 단어 목록: complete-hsk-vocabulary(MIT). 한국어 뜻·장면은 직접 작성.`),
      U.el('button', { class: 'btn', onclick: () => { app.progress.startLevel = 0; app.home(); } }, '배치 테스트 다시 하기'),
      U.el('button', { class: 'btn danger', onclick: () => { if (confirm('학습 기록을 모두 지울까요?')) { app.progress.reset(); location.reload(); } } }, '학습 기록 초기화'));
  }
}
