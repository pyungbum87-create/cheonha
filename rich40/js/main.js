// 시작점: 화면 전환·저장만 담당하고, 규칙은 Game, 그리기는 각 Screen이 맡는다
import { EventBus } from './core/core.js';
import { Game } from './model/Game.js';
import { WebPlatform } from './platform/WebPlatform.js';
import { loadManifest, el, Toast } from './ui/kit.js';
import { TitleScreen, SelectScreen, IntroScreen, HomeScreen, ReportPopup, EndingScreen } from './ui/screens.js';

class App {
  constructor(root, platform) {
    this.root = root; this.platform = platform; this.bus = new EventBus(); this.game = null;
    this.stage = el('div', { cls: 'stage' }); root.append(this.stage); this.toast = new Toast(root);
    this.screens = { title: new TitleScreen(this), select: new SelectScreen(this), intro: new IntroScreen(this), home: new HomeScreen(this), ending: new EndingScreen(this) };
    this.bus.on('changed', () => this.save());
  }
  go(name) { this.current = name; this.screens[name].show(); }
  refresh() { if (this.current === 'home') this.screens.home.render(); }
  newGame(gender) { this.game = new Game(this.bus, gender); this.save(); this.go('intro'); }
  continueGame() { const o = this.platform.load('save'); if (!o) return this.go('select'); this.game = Game.load(this.bus, o); this.go(this.game.flags.ended ? 'ending' : 'home'); }
  save() { if (this.game) this.platform.save('save', this.game); }
  nextMonth() {
    const g = this.game;
    if (g.time > 0 && !this.confirmSkip) { this.confirmSkip = true; this.toast.show(`아직 시간이 ${g.time}칸 남았어요. 한 번 더 누르면 다음 달로.`, false); return; }
    this.confirmSkip = false;
    const rep = g.endMonth(); this.save(); this.platform.vibrate();
    new ReportPopup(this, rep).open(); this.refresh();
  }
  afterReport(rep) { this.save(); if (rep.ending) this.go('ending'); else this.refresh(); }
  tip(text) {
    const t = el('div', { cls: 'modal on' }, el('div', { cls: 'modal-box tip' }, el('p', {}, text), el('button', { cls: 'btn primary', on: { click: () => { t.remove(); this.platform.save('tip', 1); } } }, '알겠어요')));
    this.root.append(t);
  }
}

(async () => {
  await loadManifest();
  const app = new App(document.getElementById('app'), new WebPlatform());
  window.__app = app; // 자동 테스트용
  app.go('title');
})();
