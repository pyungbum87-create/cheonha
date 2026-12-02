import { POINTS, PRIZES } from '../config/balance.js';

// 포인트 정산만 책임짐: 1시간 이용료를 받고, 이번 시간에 잡은 생물·받은 경품을 포인트로 환산해 손익 계산
export class Settlement {
  constructor(store) { this.store = store; if (this.d.points == null) this.d.points = POINTS.start; }
  get d() { return this.store.data; }

  // 새 1시간 시작: 이용료를 받고 이번 시간 기록 시작점 표시 (무료 1시간권으로 시작하면 요금 없음)
  begin(free = false) {
    const d = this.d; d.sessStart = Date.now(); d.sessFree = free; d.sessTickets = 0; d.sessDex = 0;
    if (!free) d.points -= POINTS.fee;
    this.store.save();
  }
  ensureStarted() { if (!this.d.sessStart) this.begin(); }

  // 잡은 생물 무게를 생물별로 모음
  onCatch(c) { const w = (this.d.catchW = this.d.catchW || {}); w[c.species] = (w[c.species] || 0) + c.weight; this.store.save(); }

  // 지금까지(또는 끝난 1시간)의 정산표
  report() {
    const d = this.d, since = d.sessStart || 0;
    const catchRows = Object.entries(d.catchW || {}).map(([sp, g]) => ({ sp, g, p: Math.round((g / 500) * (POINTS.catchPer500[sp] || 0)) }));
    const prizes = (d.prizes || []).filter((x) => x.at >= since).map((x) => ({ id: x.id, from: x.from, p: POINTS.prize[x.id] || 0, name: PRIZES.find((q) => q.id === x.id)?.name }));
    const catchP = catchRows.reduce((s, r) => s + r.p, 0), prizeP = prizes.reduce((s, r) => s + r.p, 0);
    const fee = d.sessFree ? 0 : POINTS.fee, total = catchP + prizeP;
    return { count: d.count, weight: d.weight, best: d.best, doubles: d.doubles || 0, tickets: d.sessTickets || 0, newDex: d.sessDex || 0,
      catchRows, prizes, catchP, prizeP, fee, total, net: total - fee, balance: d.points, used: 3600 - Math.max(0, d.sessionLeft) };
  }

  // 1시간 끝: 정산한 가치를 지갑에 넣음(한 번만)
  close() { const r = this.report(); this.d.points += r.total; this.store.save(); return { ...r, balance: this.d.points }; }
}
