// 한 달 넘김 연출 → 사건 카드 → (정산) → 축하. 모두 같은 Overlay 틀을 물려받는다
import { el, img } from './kit.js?v=4';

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
  open(done) {
    const g = this.ui.game; const e = this.rep.event;
    const art = e.art.startsWith('m_') ? g.gender + e.art.slice(1) : e.art;
    const foot = el('div', { cls: 'story-opts' });
    const card = el('div', { cls: 'story-card' + (e.chain ? ' chain' : '') },
      el('div', { cls: 'story-art' }, img(art, '')),
      el('small', { cls: 'story-kicker' }, e.chain ? '📌 예전 선택이 돌아왔다' : g.pending ? '선택의 순간' : '이번 달 일어난 일'),
      el('h3', {}, e.title), e.msg ? el('p', { cls: 'story-msg' }, e.msg) : null, foot);
    const finish = (text) => { foot.replaceChildren(...[text ? el('p', { cls: 'story-result' }, text) : null, el('button', { cls: 'btn primary big', on: { click: () => this.close(done) } }, '계속')].filter(Boolean)); this.ui.sound.tap(); };
    if (g.pending) {
      const p = g.pending;
      const opts = p.opts ? p.opts.map((o) => [o.k, o.label, o.note || '', g.canAfford(o)]) : EventCard.CHOICES[p.choice].map(([k, t, n]) => [k, t, n, true]);
      const safe = p.opts ? p.safe : EventCard.SAFE_NO.includes(p.choice) ? 'no' : null;
      opts.forEach(([k, t, n, can]) => foot.append(el('button', { cls: 'btn opt' + (k === safe ? ' primary' : ''), disabled: can ? null : 'true', on: { click: () => { this.ui.platform.vibrate(); finish(g.resolveChoice(k)); this.ui.refresh(); } } },
        el('b', {}, t), n || !can ? el('small', {}, can ? n : '돈이 모자라요') : null)));
    } else finish('');
    this.node.append(card); this.mount();
  }
}

// 축하: 승진·첫 1억·내 집·목표 달성 등(색종이 + 큰 그림)
export class Celebrate extends Overlay {
  constructor(ui, ms) { super(ui, 'celebrate'); this.ms = ms; }
  open(done) {
    const colors = ['#D6AD55', '#71977C', '#607D96', '#BF7068', '#8B859D'];
    const bits = Array.from({ length: 28 }, (_, i) => el('i', { cls: 'confetti', style: `left:${(i * 37) % 100}%;background:${colors[i % 5]};animation-delay:${(i % 7) * 0.08}s;animation-duration:${1.6 + (i % 5) * 0.25}s` }));
    this.node.append(...bits, el('div', { cls: 'cele-card' }, el('div', { cls: 'cele-art' }, img(this.ms.art, '')), el('b', {}, this.ms.title),
      el('button', { cls: 'btn primary big', on: { click: () => this.close(done) } }, '좋아요!')));
    this.ui.sound.fanfare(); this.ui.platform.vibrate(40); this.mount();
  }
  // 여러 개를 차례로
  static chain(ui, list, done) { const [m, ...rest] = list; if (!m) return done(); new Celebrate(ui, m).open(() => Celebrate.chain(ui, rest, done)); }
}
