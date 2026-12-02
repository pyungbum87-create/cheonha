// 포인트 지갑 (같은 약속을 지키는 두 종류)
// LocalWallet: 혼자 할 때. 충전은 바로 됨(내 기기 안의 가상 포인트)
// RemoteWallet: 가족 대결 서버에 연결됐을 때. 잔액은 서버가 관리하고, 충전은 사장님(관리자)이 승인해야 들어옴
export class LocalWallet {
  constructor(store) { this.store = store; }
  get remote() { return false; }
  get balance() { return this.store.data.points || 0; }
  get pending() { return 0; }
  #log(type, amt, note) { const L = (this.store.data.ledger = this.store.data.ledger || []); L.push({ at: Date.now(), type, amt, note, bal: this.balance }); if (L.length > 300) L.shift(); this.store.save(); }
  async charge(amt) { this.store.data.points = this.balance + amt; this.#log('charge', amt, ''); return { ok: true }; }
  async spend(amt, note) { if (this.balance < amt) return { ok: false }; this.store.data.points = this.balance - amt; this.#log('fee', -amt, note); return { ok: true }; }
  async credit(amt, note, detail = {}) {
    this.store.data.points = this.balance + amt; this.#log('settle', amt, note);
    if (detail.svc > 0) { this.store.data.points = this.balance + detail.svc; this.#log('service', detail.svc, ''); }
    return true;
  }
}

export class RemoteWallet {
  constructor(net) { this.net = net; this.bal = 0; this.pend = 0; this.waiters = new Map(); this.rid = 0; this.onChange = null;
    net.on('wallet', (m) => { this.bal = m.balance; this.pend = m.pending; const w = this.waiters.get(m.rid); if (w) { this.waiters.delete(m.rid); w(m); } this.onChange?.(); });
  }
  get remote() { return true; }
  get balance() { return this.bal; }
  get pending() { return this.pend; }
  #ask(m) { const rid = ++this.rid; return new Promise((ok) => { this.waiters.set(rid, ok); this.net.send({ ...m, rid }); setTimeout(() => { if (this.waiters.delete(rid)) ok({ ok: false, timeout: true }); }, 8000); }); }
  async charge(amt) { const r = await this.#ask({ t: 'charge', amount: amt }); return { ok: false, pending: true, ...r }; }
  async spend(amt, note) { const r = await this.#ask({ t: 'spend', amount: amt, note }); return { ok: !!r.ok, target: r.target, comp: r.comp, n: r.n }; }
  async credit(amt, note, detail) { const r = await this.#ask({ t: 'credit', amount: amt, note, detail }); return !!r.ok; }
  refresh() { this.net.send({ t: 'wallet' }); }
}
