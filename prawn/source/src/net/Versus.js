import { NetClient } from './NetClient.js';
import { RemoteWallet, LocalWallet } from '../game/Wallet.js';
import { t } from '../ui/i18n.js';

// 가족 대결 진행자: 서버 소식을 받아 화면(순위표·알림판·옆자리 손님)에 나눠 줌.
// 내 포획은 game.onCatch 로 받아 서버에 보냄. 물리·낚시는 각자 자기 기기에서.
export class Versus {
  constructor({ store, hud, patrons, panel, settlement }) {
    this.store = store; this.hud = hud; this.patrons = patrons; this.panel = panel; this.settlement = settlement;
    this.net = new NetClient(); this.me = null; this.state = null; this.status = 'off'; this.skew = 0;
    const n = this.net;
    // 서버에 붙으면 지갑도 서버 지갑으로(충전은 사장님 승인). 나가면 내 기기 지갑으로
    this.remoteWallet = new RemoteWallet(n); this.remoteWallet.onChange = () => this.hud.refresh();
    n.on('status', (s) => {
      this.status = s; this.panel.update(this); this.hud.versusBoard(this);
      if (s === 'on' && settlement) { settlement.setWallet(this.remoteWallet); this.hud.wallet = this.remoteWallet; this.remoteWallet.refresh(); }
    });
    n.on('hello', (m) => { this.me = m.you; this.cfg.token = m.token; this.#save(); });
    n.on('error', (m) => { this.err = m.code; this.panel.update(this); });
    n.on('state', (m) => this.#onState(m));
    n.on('catch', (m) => this.#onCatch(m));
    n.on('end', (m) => this.#onEnd(m));
    n.on('stock', (m) => this.onStock?.(m)); // 서버가 정한 방류(모두 같은 시간·자리)
    setInterval(() => { if (this.state?.match.state === 'run' || this.state?.match.state === 'count') this.hud.versusBoard(this); }, 1000);
  }

  get cfg() { const d = this.store.data; return (d.vs = d.vs || { server: '', name: '', room: 'FAMILY', token: '' }); }
  #save() { this.store.save(); }
  get active() { return this.status !== 'off'; }
  get isHost() { return this.state?.players.find((p) => p.id === this.me)?.host; }
  // 서버 시계 기준 남은 시간(초)
  get left() { const m = this.state?.match; if (!m) return 0; return Math.max(0, (m.endsAt - (Date.now() + this.skew)) / 1000); }

  join(server, name, room) {
    Object.assign(this.cfg, { server, name, room }); this.#save(); this.err = null;
    this.net.connect(server, { name, room, token: this.cfg.token });
  }
  leave() { if (this.settlement) { this.settlement.setWallet(new LocalWallet(this.store)); this.hud.wallet = this.settlement.wallet; } this.net.leave(); this.state = null; this.me = null; this.patrons.seatRemotes([]); this.panel.update(this); this.hud.versusBoard(this); }
  start(minutes) { this.net.send({ t: 'start', minutes }); }
  stop() { this.net.send({ t: 'stop' }); }

  // 내가 잡은 것 → 서버
  sendCatch(c) {
    if (!this.net.online) return;
    this.net.send({ t: 'catch', species: c.species, cls: c.cls?.label || null, weight: c.weight, len: c.len, tag: !!c.tag });
  }

  #onState(m) {
    this.skew = m.match.now - Date.now();
    const prev = this.state?.match.state; this.state = m;
    this.patrons.seatRemotes(m.players.filter((p) => p.id !== this.me && p.online));
    if (m.match.state === 'count' && prev !== 'count') this.hud.toast(t('vsCount'));
    if (m.match.state === 'run' && prev !== 'run') { this.hud.toast(t('vsGo')); if (this.settlement) this.settlement.house.begin(m.match.target ?? -9, true); }
    if (this.settlement) this.settlement.house.fair = m.match.state === 'run' || m.match.state === 'count';
    this.panel.update(this); this.hud.versusBoard(this);
  }
  #onCatch(m) {
    if (m.id === this.me) return;
    this.patrons.remoteCatch(m.id, { species: m.species, cls: m.cls, weight: m.weight, len: m.len });
    // 손님이 들어 올리는 연출과 맞춰 조금 늦게 알림
    setTimeout(() => this.hud.feed({ who: m.name, species: m.species, cls: m.cls, weight: m.weight, big: m.weight >= 100 || m.tag, extra: m.scoring ? '' : '' }), 4500);
  }
  #onEnd(m) {
    // 대결 보상: 참가자 모두 추첨권 1장, 1등은 1장 더
    const d = this.store.data, mine = m.ranking.findIndex((r) => r.id === this.me);
    if (mine >= 0) { d.tickets += mine === 0 ? 2 : 1; this.store.save(); this.hud.refresh(); }
    this.result = m.ranking; this.panel.showResult(this);
  }
}
