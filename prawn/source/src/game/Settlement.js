import { POINTS, PRIZES } from '../config/balance.js';
import { LocalWallet } from './Wallet.js';
import { HouseEdge } from './HouseEdge.js';

// 포인트 정산만 책임짐: 고른 시간(15/30/60분)의 이용료를 받고, 그 시간에 잡은 생물·받은 경품을 포인트로 환산해 돌려줌.
// 지갑(혼자/서버)은 바꿔 끼울 수 있음 → 가족 대결 땐 서버 지갑(사장님 승인 충전)
export class Settlement {
  constructor(store) {
    this.store = store; this.house = new HouseEdge(); this.wallet = new LocalWallet(store);
    const d = this.d;
    // 예전 300P 지갑은 정리(사장님: 처음 포인트 필요 없음)
    if (!d.econV2) { d.econV2 = true; d.points = 0; d.ledger = []; d.sessStart = 0; d.sessionLeft = 0; store.save(); }
    // 오류 환불(2026-12-02 19:40~): 시작 버튼이 이용료만 받고 판이 시작되지 않던 문제 → 그동안 낸 이용료를 돌려줌
    if (!d.econV3) {
      d.econV3 = true; const back = (d.ledger || []).filter((x) => x.type === 'fee').reduce((s, x) => s - x.amt, 0);
      if (back > 0) { d.points = (d.points || 0) + back; d.ledger.push({ at: Date.now(), type: 'adjust', amt: back, note: '오류 환불', bal: d.points }); }
      d.sessStart = 0; d.sessionLeft = 0; store.save();
    }
    if (d.sessStart && d.sessionLeft > 0) this.house.begin(d.sessLuck ?? Math.random());
  }
  get d() { return this.store.data; }
  get active() { return !!this.d.sessStart && this.d.sessionLeft > 0; }
  setWallet(w) { this.wallet = w; }
  fee(min) { return Math.round((POINTS.feePerHour * min) / 60); }

  // 새 시간 시작: 이용료를 내야 시작됨. luck/fair 는 가족 대결 때 서버가 정함
  async begin(min, { luck = Math.random(), fair = false } = {}) {
    const fee = this.fee(min);
    if (!(await this.wallet.spend(fee, `${min}분 이용료`))) return false;
    const d = this.d;
    Object.assign(d, { sessStart: Date.now(), sessMin: min, sessFee: fee, sessionLeft: min * 60, sessTickets: 0, sessDex: 0, sessLuck: luck, catchW: {} });
    this.house.begin(luck, fair); this.store.save();
    return true;
  }

  onCatch(c) { const w = (this.d.catchW = this.d.catchW || {}); w[c.species] = (w[c.species] || 0) + c.weight; this.store.save(); }
  update(dt) { const d = this.d; if (!this.active) return; const total = (d.sessMin || 60) * 60; this.house.update(dt, this.report().total, total - d.sessionLeft, total); }

  report() {
    const d = this.d, since = d.sessStart || 0;
    const catchRows = Object.entries(d.catchW || {}).map(([sp, g]) => ({ sp, g, p: Math.round((g / 500) * (POINTS.catchPer500[sp] || 0)) }));
    const prizes = (d.prizes || []).filter((x) => x.at >= since).map((x) => ({ id: x.id, from: x.from, p: POINTS.prize[x.id] || 0, name: PRIZES.find((q) => q.id === x.id)?.name }));
    const catchP = catchRows.reduce((s, r) => s + r.p, 0), prizeP = prizes.reduce((s, r) => s + r.p, 0);
    const fee = d.sessFee || 0, total = catchP + prizeP, min = d.sessMin || 60;
    return { min, count: d.count, weight: d.weight, best: d.best, doubles: d.doubles || 0, tickets: d.sessTickets || 0, newDex: d.sessDex || 0,
      catchRows, prizes, catchP, prizeP, fee, total, net: total - fee, balance: this.wallet.balance, used: min * 60 - Math.max(0, d.sessionLeft) };
  }

  // 시간 끝: 정산한 가치를 지갑에 넣음
  async close() {
    const r = this.report(); this.d.sessStart = 0; this.store.save();
    await this.wallet.credit(r.total, `${r.min}분 정산`, { count: r.count, weight: r.weight, catchP: r.catchP, prizeP: r.prizeP });
    return { ...r, balance: this.wallet.balance };
  }
}
