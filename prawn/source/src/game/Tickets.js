import { TICKET_RULES } from '../config/balance.js';
import { t } from '../ui/i18n.js';

// 추첨권 지급 규칙만 책임짐: 누적 무게, 한 마리 무게, 15분 보장. (1시간 완료·더블히트는 기존 그대로)
export class Tickets {
  constructor(store, hud, audio) { this.store = store; this.hud = hud; this.audio = audio; this.sinceT = 0; this.guaranteed = false; }

  get d() { return this.store.data; }
  // 다음 추첨권까지 남은 무게(g)
  get nextAt() { return this.d.tw0 ? TICKET_RULES.everyTotal : TICKET_RULES.firstTotal; }
  get progress() { return Math.min(1, (this.d.tw || 0) / this.nextAt); }

  give(n, why) {
    this.d.tickets += n; this.d.sessTickets = (this.d.sessTickets || 0) + n; this.sinceT = 0; this.store.save();
    this.hud.toast(t('ticketGot').replace('{why}', why).replace('{n}', n)); this.audio.prize?.();
    this.hud.refresh();
  }

  onCatch(c) {
    const R = TICKET_RULES, d = this.d;
    for (const [w, n] of R.single) if (c.weight >= w) { setTimeout(() => this.give(n, t('ticketSingle').replace('{w}', w)), 1200); break; }
    d.tw = (d.tw || 0) + c.weight;
    while (d.tw >= this.nextAt) {
      const need = this.nextAt; d.tw -= need; d.tw0 = true;
      setTimeout(() => this.give(1, t('ticketTotal').replace('{w}', need)), 2200);
    }
    this.store.save();
  }

  // 낚시하는 동안만 시간을 셈
  tick(dt) {
    this.sinceT += dt;
    if (!this.guaranteed && this.sinceT >= TICKET_RULES.guarantee) { this.guaranteed = true; this.give(1, t('ticketTime')); }
  }
}
