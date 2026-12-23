// 한 달 넘김 연출 → 사건 카드 → (정산) → 축하. 모두 같은 Overlay 틀을 물려받는다
import { el, img, artUrl } from './kit.js?v=12';
import { won } from '../core/core.js?v=12';
import { lineChart } from './charts.js?v=12';
import { CHAPTER_GOALS, ART_SEX } from '../data.js?v=12';

class Overlay {
  constructor(ui, cls) { this.ui = ui; this.node = el('div', { cls: 'overlay ' + cls }); }
  mount() { this.ui.root.append(this.node); requestAnimationFrame(() => this.node.classList.add('on')); }
  close(cb) { this.node.classList.remove('on'); this.node.classList.add('out'); setTimeout(() => { this.node.remove(); cb?.(); }, 260); }
}

// 달력이 넘어가듯 큰 글씨로 다음 달을 보여 준다(눌러서 건너뛰기)
export class MonthIntro extends Overlay {
  constructor(ui, rep) { super(ui, 'month-intro' + ((rep.net ?? 0) < 0 ? ' minus' : '')); this.rep = rep; }
  play(done) {
    const g = this.ui.game; let fired = false;
    const go = () => { if (fired) return; fired = true; this.close(done); };
    this.node.append(el('div', { cls: 'mi-page' }, el('small', {}, `${g.age}세 · ${g.year}년차`), el('b', {}, `${g.monthOfYear}월`), el('span', {}, g.monthOfYear === 1 ? '새해가 밝았다' : '')));
    this.node.addEventListener('click', go); this.mount(); setTimeout(go, 700);
  }
}

// 사건 카드: 큰 그림 + 제목 + 선택지. 이어지는 사건은 ‘예전 선택의 결과’로 표시
export class EventCard extends Overlay {
  static SAFE_NO = ['scam'];
  static CHOICES = {
    scam: [['yes', '투자한다', '모 아니면 도'], ['no', '거절한다', '']], jeonse: [['yes', '법적 절차', '−150만원'], ['no', '기다린다', '돈이 묶임']],
    proposal: [['yes', '결혼한다', '−1,200만원'], ['no', '지금은 아니다', '']], baby: [['yes', '아이를 갖는다', '지출↑ 행복↑'], ['no', '아직은 둘이서', '']],
  };
  constructor(ui, rep) { super(ui, 'story'); this.rep = rep; }
  // 그림 속 사람이 내 주인공과 성별이 다르면 내 얼굴 표정으로 바꾼다
  static artFor(g, art) {
    if (art.startsWith('m_')) art = g.gender + art.slice(1);
    const s = ART_SEX[art]; if (!s || s[0] === g.gender) return art;
    if (artUrl(`${art}_${g.gender}`)) return `${art}_${g.gender}`; // 성별을 바꿔 그린 장면
    const emo = g.hero.startsWith('n') && !['joy', 'neutral', 'smile', 'tired', 'worried'].includes(s[1]) ? 'neutral' : s[1];
    return `${g.hero}_${emo}`;
  }
  open(done) {
    const g = this.ui.game; const e = this.rep.event;
    const art = EventCard.artFor(g, e.art);
    const foot = el('div', { cls: 'story-opts' });
    const title = el('h3', {}, e.title); const msg = el('p', { cls: 'story-msg' }, e.msg || ''); if (!e.msg) msg.hidden = true;
    const card = el('div', { cls: 'story-card' + (e.chain ? ' chain' : '') },
      el('div', { cls: 'story-art' + (/^(crisis|bad)_/.test(e.art) ? ' bad' : /^(ach|ev_promotion|fam_happy|end_freedom)/.test(e.art) ? ' good' : '') }, img(art, '')),
      el('small', { cls: 'story-kicker' }, e.chain ? '📌 예전 선택이 돌아왔다' : g.pending ? '선택의 순간' : '이번 달 일어난 일'),
      title, msg, foot);
    const finish = (text) => { foot.replaceChildren(...[text ? el('p', { cls: 'story-result' }, text) : null, el('button', { cls: 'btn primary big', on: { click: () => this.close(done) } }, '계속')].filter(Boolean)); this.ui.sound.tap(); };
    // 선택지 그리기. 조사처럼 선택 뒤에 새 선택이 이어지면 결과를 보여 주고 다시 그린다
    const choose = () => {
      const p = g.pending; foot.replaceChildren();
      const opts = p.opts ? p.opts.map((o) => [o.k, o.label, o.note || '', g.canAfford(o)]) : EventCard.CHOICES[p.choice].map(([k, t, n]) => [k, t, n, true]);
      const safe = p.opts ? p.safe : EventCard.SAFE_NO.includes(p.choice) ? 'no' : null;
      opts.forEach(([k, t, n, can]) => foot.append(el('button', { cls: 'btn opt' + (k === safe ? ' primary' : ''), disabled: can ? null : 'true', on: { click: () => {
        this.ui.platform.vibrate(); const text = g.resolveChoice(k); this.ui.refresh();
        if (g.pending) { title.textContent = g.pending.title; msg.textContent = text; msg.hidden = false; this.ui.sound.tap(); choose(); } else finish(text);
      } } }, el('b', {}, t), n || !can ? el('small', {}, can ? n : '돈이 모자라요') : null)));
    };
    if (g.pending) choose(); else finish('');
    this.node.append(card); this.mount();
  }
}

// 축하: 승진·첫 1억·내 집·목표 달성 등(색종이 + 큰 그림)
export class Celebrate extends Overlay {
  constructor(ui, ms) { super(ui, 'celebrate'); this.ms = ms; }
  open(done) {
    const colors = ['#D6AD55', '#71977C', '#607D96', '#BF7068', '#8B859D'];
    const bad = !!this.ms.bad;
    const bits = bad ? [] : Array.from({ length: 28 }, (_, i) => el('i', { cls: 'confetti', style: `left:${(i * 37) % 100}%;background:${colors[i % 5]};animation-delay:${(i % 7) * 0.08}s;animation-duration:${1.6 + (i % 5) * 0.25}s` }));
    this.node.append(...bits, el('div', { cls: 'cele-card' }, el('div', { cls: 'cele-art' }, img(EventCard.artFor(this.ui.game, this.ms.art), '')), el('b', {}, this.ms.title),
      this.ms.sub ? el('p', { cls: 'cele-sub' }, this.ms.sub) : null,
      el('button', { cls: 'btn primary big', on: { click: () => this.close(done) } }, bad ? '그렇구나' : '좋아요!')));
    if (bad) this.ui.sound.ending(false); else { this.ui.sound.fanfare(); this.ui.platform.vibrate(40); }
    this.node.classList.toggle('bad', bad); this.mount();
  }
  // 여러 개를 차례로
  static chain(ui, list, done) { const [m, ...rest] = list; if (!m) return done(); new Celebrate(ui, m).open(() => Celebrate.chain(ui, rest, done)); }
}

// 5년 장 결산: 지난 5년 그래프 → 60세 미리보기 → 다음 5년 목표 고르기
export class ChapterReview extends Overlay {
  constructor(ui, ch) { super(ui, 'chapter'); this.ch = ch; }
  open(done) {
    const g = this.ui.game; const c = this.ch; const r = c.review; const pct = Math.round(Math.min(1.5, r.effective) * 100);
    const diff = c.to - c.from; let pick = null;
    const fromM = c.lastGoal ? c.lastGoal.from : 0; const series = g.netSeries.slice(fromM); const fromAge = g.startAge + Math.floor(fromM / 12);
    const lg = c.lastGoal ? CHAPTER_GOALS.find((x) => x.id === c.lastGoal.id) : null;
    const startBtn = el('button', { cls: 'btn primary big', disabled: 'true', on: { click: () => { if (!pick) return; g.chooseGoal(pick); this.ui.save(); this.close(done); } } }, '목표를 골라 주세요');
    const grid = el('div', { cls: 'goal-grid' });
    const draw = () => grid.replaceChildren(...CHAPTER_GOALS.map((x) => el('button', { cls: 'goal-card' + (pick === x.id ? ' on' : ''), on: { click: () => { pick = x.id; this.ui.sound.tap(); startBtn.disabled = false; startBtn.textContent = `${c.next.n}장 시작하기`; draw(); } } }, img(x.icon, 'goal-icon'), el('b', {}, x.name), el('small', {}, x.desc))));
    draw();
    this.node.append(el('div', { cls: 'chapter-card' },
      el('small', { cls: 'kicker' }, `${c.done.n}장 ${c.done.name} 끝 · ${c.age}세`),
      el('h3', {}, `${c.age}세 중간 결산`),
      el('div', { cls: 'rep-net' }, el('small', {}, '순자산'), el('span', {}, won(c.from)), el('i', {}, '→'), el('b', {}, won(c.to)), el('em', { cls: diff >= 0 ? 'pos' : 'neg' }, won(diff, { sign: true }))),
      lineChart(series, { startLabel: `${fromAge}세`, endLabel: `${c.age}세` }),
      lg ? el('p', { cls: 'note hl' }, `지난 목표 ‘${lg.name}’ ${c.lastGoal.done ? '달성 🎉' : '미달'}`) : null,
      el('div', { cls: 'retire-box' }, el('b', {}, '🧓 지금 속도로 가면 60세에'),
        c.proj != null ? el('small', {}, `예상 순자산 약 ${won(c.proj)}`) : null,
        el('div', { cls: 'gb' }, el('i', { style: `width:${Math.min(100, pct)}%` })),
        el('small', {}, `노후 생활비 충당 ${pct}% · 65세부터 월 ${won(r.after65)} (필요 ${won(r.need)})`)),
      el('p', { cls: 'next-line' }, `다음 ${c.next.n}장 「${c.next.name}」 — ${c.next.next}`),
      el('h4', {}, `다음 목표 하나(${g.startAge + Math.floor(g.nextReviewMonth() / 12)}세까지)`), grid, startBtn));
    this.ui.sound.fanfare(); this.mount();
  }
}
