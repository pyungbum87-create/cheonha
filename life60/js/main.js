// 시작점: 화면 전환·저장·소리·안내만 담당하고, 규칙은 Game, 그리기는 각 Screen이 맡는다
import { PlayTimer } from './ui/PlayTimer.js?v=12';
import { EventBus } from './core/core.js?v=12';
import { Game } from './model/Game.js?v=12';
import { WebPlatform } from './platform/WebPlatform.js?v=12';
import { TossPlatform } from './platform/TossPlatform.js?v=12';
import { loadManifest, el, img, Toast } from './ui/kit.js?v=12';
import { TitleScreen, SelectScreen, IntroScreen, HomeScreen, ReportPopup, EndingScreen } from './ui/screens.js?v=12';
import { SoundSystem } from './ui/sound.js?v=12';
import { Tutorial } from './ui/tutorial.js?v=12';
import { MonthIntro, EventCard, Celebrate, ChapterReview } from './ui/flow.js?v=12';
import { ENDINGS } from './data.js?v=12';

const MOOD = { title: 'title', select: 'title', intro: 'title', home: 'home', ending: 'end' };

class App {
  constructor(root, platform) {
    this.root = root; this.platform = platform; this.bus = new EventBus(); this.game = null; this.tutorial = null;
    this.sound = new SoundSystem(platform);
    this.stage = el('div', { cls: 'stage' }); root.append(this.stage); this.toast = new Toast(root);
    this.screens = { title: new TitleScreen(this), select: new SelectScreen(this), intro: new IntroScreen(this), home: new HomeScreen(this), ending: new EndingScreen(this) };
    this.bus.on('changed', () => this.save());
  }
  go(name) {
    this.current = name; this.screens[name].show();
    if (this.game) this.sound.setAge(this.game.age);
    if (MOOD[name]) this.sound.play(MOOD[name]);
    if (name === 'home' && this.game.month === 0 && !this.platform.load('tut_done')) setTimeout(() => this.startTutorial(), 500);
  }
  refresh() { if (this.game) this.sound.setAge(this.game.age); if (this.current === 'home') this.screens.home.render(); }
  newGame(hero, goal) { this.platform.track('newgame/' + hero); this.game = new Game(this.bus, hero); this.game.chooseGoal(goal); this.save(); this.go('intro'); }
  get hasSave() { const o = this.platform.load('save'); return !!o && o.v === 6; }
  continueGame() { const o = this.platform.load('save'); const g = o && Game.load(this.bus, o); if (!g) return this.go('select'); this.game = g; this.go(g.flags.ended ? 'ending' : 'home'); }
  save() { if (this.game) this.platform.save('save', this.game); }

  // 행동 결과(패널에서 호출): 소리·알림·튜토리얼 신호
  acted(res) {
    this.toast.show(res.msg, res.ok); res.ok ? this.sound.good() : this.sound.bad();
    if (res.ok) { this.tutorial?.signal('action'); this.platform.vibrate(); if (res.pose) this.#pose = res.pose; }
    if (res.celebrate) setTimeout(() => Celebrate.chain(this, res.celebrate, () => this.refresh()), 300);
  }
  #pose = null;
  openSheet(key) { this.screens.home.sheets[key]?.().open(); }
  takePose() { const p = this.#pose; this.#pose = null; return p; }
  sheetOpened(key) { this.sound.page(); this.tutorial?.signal('sheet:' + key); }

  nextMonth() {
    const g = this.game;
    if (g.time > 0 && !this.tutorial?.active) {
      return this.confirm(`이번 달 행동이 ${g.time}번 남았어요.<br>그래도 다음 달로 넘어갈까요?`, '다음 달로', () => this.#advance());
    }
    this.#advance();
  }
  #advance() {
    const rep = this.game.endMonth(); if (!rep) { this.go('ending'); return; }
    this.save(); this.platform.vibrate();
    if (this.game.month % 12 === 0 && this.game.age % 5 === 0) this.platform.track('age/' + this.game.age);
    if ([6, 12, 36].includes(this.game.month)) this.platform.track('month/' + this.game.month); // 초반 이탈 지점 보기
    this.tutorial?.signal('next'); this.sound.page(); this.refresh();
    new MonthIntro(this, rep).play(() => {
      const report = () => { rep.net >= 0 ? this.sound.coin() : this.sound.bad(); new ReportPopup(this, rep).open(); };
      if (rep.event) { this.sound.event(); this.sound.duck(true); new EventCard(this, rep).open(() => { this.sound.duck(false); this.save(); report(); }); } else report();
    });
  }
  // 빨리 넘기기(설정 안의 보조 기능): 지난달 행동으로 최대 n개월. 선택이 필요한 일이 생기면 그 달에서 멈춘다
  fastForward(n = 3) {
    const g = this.game; if (!g.lastActions.length) return this.tip('지난달 행동 기록이 있어야 쓸 수 있어요.');
    const start = g.netWorth; let rep = null; let i = 0;
    for (; i < n; i++) {
      if (g.time === 3) g.repeatLast();
      rep = g.endMonth(); if (!rep) break;
      if (rep.ending || rep.chapter || rep.event || rep.milestones?.length || rep.trade || rep.year) break;
    }
    this.save(); this.refresh();
    if (!rep) { this.go('ending'); return; }
    this.toast.show(`${i + (i < n ? 1 : 0)}개월 진행 · 순자산 ${start <= g.netWorth ? '+' : ''}${Math.round(g.netWorth - start).toLocaleString()}만원${i < n - 1 ? ' · 확인할 일이 생겨 멈췄어요' : ''}`);
    const report = () => new ReportPopup(this, rep).open();
    rep.event ? new EventCard(this, rep).open(() => { this.save(); report(); }) : report();
  }
  afterReport(rep) {
    this.save();
    if (rep.ending) { this.#recordEnding(rep.ending.end.id); const good = !['bankrupt', 'health', 'short'].includes(rep.ending.end.id); this.sound.play('end'); this.sound.ending(good); this.go('ending'); return; }
    const done = () => { this.refresh(); this.tutorial?.signal('report'); if (rep.message) this.showMessage(rep.message); };
    const chapter = () => (rep.chapter ? new ChapterReview(this, rep.chapter).open(() => { this.save(); done(); }) : done());
    rep.milestones?.length ? Celebrate.chain(this, rep.milestones, () => { this.save(); chapter(); }) : chapter();
  }
  // 가족·친구 메시지: 휴대폰 알림처럼 잠깐 떴다가 사라진다(누르면 바로 닫힘)
  showMessage(m) {
    this.root.querySelector('.msg-pop')?.remove();
    const pop = el('button', { cls: 'msg-pop' + (m.news ? ' news' : '') }, img(m.face, 'msg-face'), el('div', {}, el('small', {}, m.news ? m.name : `💬 ${m.name}`), el('p', {}, m.text)));
    const close = () => { pop.classList.add('out'); setTimeout(() => pop.remove(), 400); };
    pop.addEventListener('click', close); this.root.append(pop); this.sound.page(); setTimeout(close, 5200);
  }
  // 뒤로 가기: 맨 위 안내창 → 메뉴 창 → (집·제목 화면이면) 종료 확인. 사건·결산 카드는 선택을 끝내야 닫힌다
  back() {
    if (this.closeTop()) return;
    this.confirm('게임을 종료할까요?<br><small>지금까지의 인생은 자동으로 저장돼요.</small>', '종료', () => { this.save(); this.platform.exit(); });
  }
  // 게임 안에서 닫을 것(안내창·메뉴 창·사건 카드·선택 화면)이 있으면 처리하고 true. 원스토어 뒤로 가기는 이것만 쓴다(즉시 답해야 함)
  closeTop() {
    const modal = [...this.root.querySelectorAll('.modal')].pop(); if (modal) { modal.remove(); return true; }
    const sheet = [...this.root.querySelectorAll('.sheet-wrap.on')].pop(); if (sheet) { sheet.querySelector('.x')?.click(); return true; }
    if (this.root.querySelector('.overlay')) return true;
    if (this.current === 'select' || this.current === 'intro') { this.go('title'); return true; }
    return false;
  }
  #recordEnding(id) { this.platform.track('ending/' + id); const seen = new Set(this.platform.load('endings') || []); seen.add(id); this.platform.save('endings', [...seen]); }
  get endingsSeen() { return (this.platform.load('endings') || []).length; }
  get endingsTotal() { return ENDINGS.length; }

  // ---------- 안내 ----------
  confirm(html, okText, onOk) {
    const m = el('div', { cls: 'modal on' }, el('div', { cls: 'modal-box tip' }, el('p', { html }),
      el('div', { cls: 'modal-foot' }, el('button', { cls: 'btn', on: { click: () => m.remove() } }, '취소'),
        el('button', { cls: 'btn primary', on: { click: () => { m.remove(); onOk(); } } }, okText))));
    this.root.append(m);
  }
  // 소리 설정: 배경음·효과음 따로 켜고 끄기
  soundMenu(onClose = () => {}) {
    const s = this.sound;
    const row = (label, on, set) => el('button', { cls: 'snd-row', on: { click: () => { set(!on()); this.sound.tap(); draw(); } } }, el('span', {}, label), el('b', { cls: on() ? 'on' : '' }, on() ? '켬' : '끔'));
    const box = el('div', { cls: 'modal-box tip snd' });
    const draw = () => box.replaceChildren(el('h3', {}, '소리'),
      row('🎵 배경음악', () => s.musicOn, (v) => s.setMusic(v)), row('🔔 효과음', () => s.sfxOn, (v) => s.setSfx(v)),
      el('button', { cls: 'btn primary big', on: { click: () => { t.remove(); onClose(); } } }, '닫기'));
    const t = el('div', { cls: 'modal on' }, box); draw(); this.root.append(t);
  }
  tip(html) {
    const t = el('div', { cls: 'modal on' }, el('div', { cls: 'modal-box tip' }, el('p', { html }), el('button', { cls: 'btn primary big', on: { click: () => t.remove() } }, '알겠어요')));
    this.root.append(t);
  }
  help() {
    const t = el('div', { cls: 'modal on' }, el('div', { cls: 'modal-box tip help' },
      el('h3', {}, '게임 방법'),
      el('p', { html: '<b>목표</b> 저마다 다른 나이(26~40세)에서 60세까지 살며 <b>꿈꾸던 노후</b>를 준비하기. 60세에 노후 생활비·빚과 비상금·건강·사람 관계·5년 목표로 결산하고 엔딩이 정해져요.' }),
      el('p', { html: '<b>30·35·…·55세 중간 결산</b>에서 지금까지를 돌아보고 다음 목표를 골라요.' }),
      el('p', { html: '<b>한 달 = 행동 3번.</b> 직장·부업·창업 관리·가족·건강·가계 메뉴의 일은 1번씩 써요. <b>투자·이사·연금·대출 상환은 행동을 쓰지 않아요.</b>' }),
      el('p', { html: '<b>현금</b>은 통장에 바로 쓸 수 있는 돈, <b>순자산</b>은 가진 것 전부(현금·투자·집·가게·연금)에서 빚을 뺀 값. 돈은 모두 <b>만원 단위</b>예요.' }),
      el('p', { html: '<b>건강·가족(관계)</b>은 높을수록, <b>스트레스</b>는 낮을수록 좋아요. 나이가 들면 건강의 최고치가 낮아져요. 건강이 0이 되면 게임이 끝나요. 현금이 모자라면 안전한 투자부터 자동으로 팔고, 그래도 모자라면 카드론 이자가 붙어요.' }),
      el('p', { html: '<b>저장</b>은 매번 자동(이 기기 브라우저). 브라우저 기록을 지우면 저장도 지워져요.' }),
      el('h3', {}, '편의 기능'),
      el('p', { html: '<b>⏩ 이대로 3개월</b>: 지난달과 같은 행동으로 3개월을 넘겨요. 사건·결산처럼 확인할 일이 생기면 그 달에서 멈춰요.' }),
      el('button', { cls: 'btn wide', disabled: this.game?.lastActions.length ? null : 'true', on: { click: () => { t.remove(); this.fastForward(3); } } }, '⏩ 이대로 3개월'),
      el('div', { cls: 'modal-foot' }, el('button', { cls: 'btn', on: { click: () => { t.remove(); this.startTutorial(); } } }, '안내 다시 보기'),
        el('button', { cls: 'btn primary', on: { click: () => t.remove() } }, '닫기'))));
    this.root.append(t);
  }
  startTutorial() {
    if (this.current !== 'home') return;
    const g = this.game; const fam = g.family.married ? '가족' : '관계';
    const steps = [
      { text: `<b>${g.name}</b>의 ${60 - g.startAge}년이 시작돼요.<br>목표는 <b>60세에 꿈꾸던 노후</b>. 5년 단위 나이마다 중간 결산이 있고, 60세에 노후 준비를 결산해요.` },
      { sel: '.who', text: '내 이름·나이와 지금 몇 장(5년 단위)인지, 직급과 경제 분위기가 여기 보여요.' },
      { sel: '.fam-strip', text: '가족과 부모님이에요. 누르면 한 사람 한 사람을 볼 수 있어요.' },
      { sel: '.money', text: '<b>현금</b> = 통장에 바로 쓸 돈. <b>순자산</b> = 가진 것 전부 − 빚. <b>이번 달 예상</b>은 들어올 돈에서 고정 지출을 뺀 값이에요. 단위는 <b>만원</b>.' },
      { sel: '.stats', text: `건강·${fam}·기술은 <b>높을수록</b>, 스트레스는 <b>낮을수록</b> 좋아요(100점 만점). 너무 나빠지면 나쁜 사건이 생겨요.` },
      { sel: '.time', text: '한 달에 <b>행동 3번</b>. 다 쓰면 다음 달로 넘어가요.' },
      { sel: '.tab-work', text: '첫 행동을 해 볼까요? <b>직장</b>을 눌러요.', waitFor: 'sheet:work' },
      { free: true, text: '마음에 드는 일 하나를 골라 <b>하기</b>를 눌러요. 카드에 비용과 변하는 수치가 적혀 있어요.', waitFor: 'action', waitText: '하기를 눌러 보세요 👆' },
      { before: () => this.root.querySelector('.sheet-wrap .x')?.click(), sel: '.stats', text: '행동하면 상태 막대가 바로 바뀌어요. 위의 알림도 확인해 보세요.' },
      { sel: '.free-row', text: '남은 2번은 자유예요. 초록 줄의 <b>투자·부동산·내 자산은 행동을 쓰지 않으니</b> 남는 돈은 언제든 굴려 보세요.' },
      { sel: '.btn.next', text: '이번 달을 마치려면 <b>다음 달</b>. 월급이 들어오고 생활비가 나가요.', waitFor: 'next' },
      { free: true, text: '<b>월말 정산</b>이에요. 이번 달 남은 돈과 순자산 변화를 확인하고 <b>시작하기</b>를 눌러요. 가끔 사건 카드가 먼저 나와요.', waitFor: 'report', waitText: '확인을 눌러 보세요 👆' },
      { text: '이제 당신의 ${60 - g.startAge}년을 만들어 보세요!<br>각 메뉴를 처음 열면 짧은 설명이 나오고, 오른쪽 위 <b>?</b>에서 언제든 다시 볼 수 있어요.' },
    ];
    this.tutorial = new Tutorial(this, steps, () => { this.tutorial = null; this.platform.save('tut_done', 1); });
    this.tutorial.start();
  }
}

(async () => {
  // 토스 앱 안이면 toss/bridge.js가 window.__AIT를 만들어 둔다. 원스토어는 실행 주소에 ?market=onestore 를 붙여 등록한다
  const platform = window.__AIT ? new TossPlatform(window.__AIT)
    : new URLSearchParams(location.search).get('market') === 'onestore' ? new (await import('./platform/OneStorePlatform.js?v=12')).OneStorePlatform()
    : new WebPlatform();
  await Promise.all([loadManifest(), platform.init()]);
  const app = new App(document.getElementById('app'), platform);
  platform.onBack(() => app.back());
  platform.bind(app);
  await platform.start();
  platform.track('open');
  // 같은 기기가 다시 왔는지(개인정보 없이 '왔었음' 표시만 저장) · 화면을 본 시간(1·5·15·30·60분)
  platform.track(platform.load('visited') ? 'open/again' : 'open/first'); platform.save('visited', 1);
  new PlayTimer((min) => platform.track('time/' + min + 'm'));
  window.__app = app; // 자동 테스트용
  app.go('title');
})();
