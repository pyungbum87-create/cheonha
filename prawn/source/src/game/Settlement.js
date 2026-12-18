import { POINTS, PRIZES } from '../config/balance.js';
import { LocalWallet } from './Wallet.js';
import { HouseEdge } from './HouseEdge.js';
import { sessionTarget, nextCarry, serviceTopUp } from './Economy.js';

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
    if (d.sessStart && d.sessionLeft > 0) this.house.begin(d.sessTarget ?? 0);
  }
  get d() { return this.store.data; }
  get active() { return !!this.d.sessStart && this.d.sessionLeft > 0; }
  setWallet(w) { this.wallet = w; }
  get free() { return !!POINTS.free; }
  fee(min) { return this.free ? 0 : Math.round((POINTS.feePerHour * min) / 60); }

  // 새 시간 시작: 이용료를 내야 시작됨. 목표 손익은 혼자면 여기서, 서버 지갑이면 서버가 정함(연속 손해·인원 반영)
  // fair: 가족 대결 중 → 모두 같은 목표(target), 조절 없음
  async begin(min, { target = null, fair = false } = {}) {
    const fee = this.fee(min);
    if (this.free) fair = true; // 무료 플레이: 돈을 안 냈으니 사장 몫 조절도 없음(실력대로)
    const r = fee > 0 ? await this.wallet.spend(fee, `${min}분 이용료`) : { ok: true };
    if (!r || r.ok === false) return false;
    const d = this.d, tg = target ?? r.target ?? sessionTarget(1, d.lossStreak || 0, d.carry || 0);
    const comp = r.comp ?? (d.lossStreak || 0) >= POINTS.house.winAfterLosses;
    Object.assign(d, { sessN: r.n || 1, sessComp: !fair && comp, sessStart: Date.now(), sessMin: min, sessFee: fee, sessionLeft: min * 60, sessTickets: 0, sessDex: 0, sessTarget: tg, catchW: {} });
    this.house.begin(tg, fair); this.store.save();
    return true;
  }

  onCatch(c) { const w = (this.d.catchW = this.d.catchW || {}); w[c.species] = (w[c.species] || 0) + c.weight; this.store.save(); }
  update(dt) { const d = this.d; if (!this.active) return; const total = (d.sessMin || 60) * 60; this.house.update(dt, this.report().total, total - d.sessionLeft, total); }

  // final: 시간 끝 정산일 때만 보상판 서비스 포함(진행 중에는 실제로 번 것만)
  report(final = false) {
    const d = this.d, since = d.sessStart || 0;
    const catchRows = Object.entries(d.catchW || {}).map(([sp, g]) => ({ sp, g, p: Math.round((g / 500) * (POINTS.catchPer500[sp] || 0)) }));
    const prizes = (d.prizes || []).filter((x) => x.at >= since).map((x) => ({ id: x.id, from: x.from, p: POINTS.prize[x.id] || 0, name: PRIZES.find((q) => q.id === x.id)?.name }));
    const catchP = catchRows.reduce((s, r) => s + r.p, 0), prizeP = prizes.reduce((s, r) => s + r.p, 0);
    const fee = d.sessFee || 0, min = d.sessMin || 60, svc = final ? serviceTopUp(d.sessComp, catchP + prizeP, fee, min) : 0, total = catchP + prizeP + svc;
    return { min, count: d.count, weight: d.weight, best: d.best, doubles: d.doubles || 0, tickets: d.sessTickets || 0, newDex: d.sessDex || 0,
      catchRows, prizes, catchP, prizeP, svc, fee, total, net: total - fee, balance: this.wallet.balance, used: min * 60 - Math.max(0, d.sessionLeft) };
  }

  // 시간 끝: 정산한 가치를 지갑에 넣음
  async close() {
    const r = this.report(true); this.d.sessStart = 0;
    this.d.lossStreak = r.net < 0 ? (this.d.lossStreak || 0) + 1 : 0;
    if (!this.house.fair && this.d.sessTarget != null) this.d.carry = nextCarry(this.d.carry, r.net, r.min, this.d.sessN || 1);
    this.store.save(); // 연속 손해 판 수(2판이면 다음은 이득 쪽)
    await this.wallet.credit(r.total - r.svc, `${r.min}분 정산`, { count: r.count, weight: r.weight, catchP: r.catchP, prizeP: r.prizeP, svc: r.svc });
    return { ...r, balance: this.wallet.balance };
  }
}
