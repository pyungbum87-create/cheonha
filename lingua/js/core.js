'use strict';
/* 링구아 시티 — 핵심 객체들 (저장, 음성, 단어장, 학습 기록, 복습 간격) */

/** 저장소: 이 게임 앞말(lingua_)만 쓴다. 다른 게임 저장값은 건드리지 않는다. */
class Store {
  static PREFIX = 'lingua_';
  static load(key, fallback) {
    try {
      const raw = localStorage.getItem(Store.PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  static save(key, value) {
    try { localStorage.setItem(Store.PREFIX + key, JSON.stringify(value)); } catch (e) { /* 저장 공간 없음: 무시 */ }
  }
  static remove(key) {
    try { localStorage.removeItem(Store.PREFIX + key); } catch (e) { /* 무시 */ }
  }
}

/** 중국어 읽어 주기: 폰에 들어 있는 음성(브라우저 읽기 기능)을 쓴다. 무료, 사용량 없음. */
class Speech {
  #voice = null;
  #rate = 0.8;
  constructor() {
    this.supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    if (!this.supported) return;
    const pick = () => {
      const vs = speechSynthesis.getVoices();
      this.#voice = vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null;
    };
    pick();
    speechSynthesis.onvoiceschanged = pick;
  }
  get hasChineseVoice() { return !!this.#voice; }
  set rate(r) { this.#rate = r; }
  get rate() { return this.#rate; }
  speak(text, rate) {
    if (!this.supported) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[A-Za-z가-힣]/g, ''));
    u.lang = 'zh-CN';
    if (this.#voice) u.voice = this.#voice;
    u.rate = rate || this.#rate;
    speechSynthesis.speak(u);
  }
}

/** 단어장: HSK 1~9급 전체. 문장 나누기(가장 긴 단어부터 맞추기)와 뜻 찾기를 맡는다. */
class WordBank {
  #map = new Map();
  #byLevel = new Map();
  #maxLen = 1;
  constructor(words) {
    for (const w of words) {
      this.#map.set(w.w, w);
      if (!this.#byLevel.has(w.l)) this.#byLevel.set(w.l, []);
      this.#byLevel.get(w.l).push(w);
      if (w.w.length > this.#maxLen) this.#maxLen = w.w.length;
    }
  }
  get size() { return this.#map.size; }
  get(w) { return this.#map.get(w); }
  has(w) { return this.#map.has(w); }
  level(l) { return this.#byLevel.get(l) || []; }
  verbs(l) { return this.level(l).filter(w => w.v); }
  levels() { return [...this.#byLevel.keys()].sort((a, b) => a - b); }
  meaning(entry) { return entry ? (entry.k || entry.e || '') : ''; }
  isKorean(entry) { return !!(entry && entry.k); }
  /** 문장을 단어 조각으로 나눈다. 단어장에 없는 글자는 한 글자씩. */
  segment(text) {
    const out = [];
    let i = 0;
    while (i < text.length) {
      let hit = null;
      for (let L = Math.min(this.#maxLen, text.length - i); L >= 1; L--) {
        const t = text.substr(i, L);
        if (this.#map.has(t)) { hit = t; break; }
      }
      const piece = hit || text[i];
      out.push(piece);
      i += piece.length;
    }
    return out;
  }
  /** 사전에 없는 말(예: 找不到)은 조각 뜻을 이어 붙여 설명한다. */
  explain(text) {
    const e = this.get(text);
    if (e) return `${e.w} [${e.p}] ${this.meaning(e)}`;
    return this.segment(text).map(t => {
      const x = this.get(t);
      return x ? `${x.w}=${this.meaning(x)}` : t;
    }).join(' · ');
  }
}

/** 복습 간격(일): 맞히면 다음 칸, 틀리면 1칸(내일). 3칸 이상이면 '익힘'. */
class Srs {
  static DAYS = [0, 1, 3, 7, 14, 30, 60];
  static LEARNED_BOX = 3;
  static next(box, correct) {
    return correct ? Math.min(box + 1, Srs.DAYS.length - 1) : 1;
  }
  static dueAt(box, now) {
    return now + Srs.DAYS[box] * 86400000;
  }
}

/** 학습 기록: 단어별 상자 번호·다음 복습일, 장면 별점, 코인, 연속 출석. */
class Progress {
  #s;
  constructor() {
    this.#s = Store.load('progress', null) || {
      words: {}, scenes: {}, coins: 0, streak: 0, lastDay: '', startLevel: 0, settings: { pinyin: true, korean: true, rate: 0.8, verbFirst: true }
    };
    this.#touchDay();
  }
  #today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
  #touchDay() {
    const t = this.#today();
    if (this.#s.lastDay === t) return;
    const y = new Date(Date.now() - 86400000);
    const yk = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
    this.#s.streak = this.#s.lastDay === yk ? this.#s.streak + 1 : 1;
    this.#s.lastDay = t;
    this.save();
  }
  save() { Store.save('progress', this.#s); }
  get settings() { return this.#s.settings; }
  setSetting(k, v) { this.#s.settings[k] = v; this.save(); }
  get coins() { return this.#s.coins; }
  get streak() { return this.#s.streak; }
  get startLevel() { return this.#s.startLevel; }
  set startLevel(l) { this.#s.startLevel = l; this.save(); }
  addCoins(n) { this.#s.coins += n; this.save(); }
  word(w) { return this.#s.words[w] || { box: 0, due: 0, ok: 0, ng: 0 }; }
  isLearned(w) { return this.word(w).box >= Srs.LEARNED_BOX; }
  isSeen(w) { return !!this.#s.words[w]; }
  /** 정답/오답 기록 → 다음 복습일 계산 */
  record(w, correct) {
    const r = { ...this.word(w) };
    r.box = Srs.next(r.box, correct);
    r.due = Srs.dueAt(r.box, Date.now());
    if (correct) r.ok++; else r.ng++;
    this.#s.words[w] = r;
    this.save();
  }
  /** 배치 테스트에서 이미 안다고 확인된 단어 */
  markKnown(w) {
    this.#s.words[w] = { box: Srs.LEARNED_BOX, due: Srs.dueAt(Srs.LEARNED_BOX, Date.now()), ok: 1, ng: 0 };
  }
  /** 장면에서 눌러 본 모르는 단어 → 오늘 복습 목록에 넣기 */
  bookmark(w) {
    if (this.#s.words[w]) return;
    this.#s.words[w] = { box: 0, due: Date.now(), ok: 0, ng: 0 };
    this.save();
  }
  dueWords(now = Date.now()) {
    return Object.entries(this.#s.words).filter(([, r]) => r.due <= now)
      .sort((a, b) => a[1].due - b[1].due).map(([w]) => w);
  }
  sceneStars(id) { return this.#s.scenes[id] || 0; }
  setSceneStars(id, n) { if (n > (this.#s.scenes[id] || 0)) { this.#s.scenes[id] = n; this.save(); } }
  levelStats(list) {
    let learned = 0, seen = 0;
    for (const e of list) { if (this.isLearned(e.w)) learned++; else if (this.isSeen(e.w)) seen++; }
    return { learned, seen, total: list.length };
  }
  reset() { Store.remove('progress'); }
}

/** 작은 도구 모음 */
const U = {
  shuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
  pick(a, n) { return U.shuffle(a).slice(0, n); },
  el(tag, attrs = {}, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'html') e.innerHTML = v; // 고정 문자열(아이콘)에만 사용
      else e.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return e;
  },
};
