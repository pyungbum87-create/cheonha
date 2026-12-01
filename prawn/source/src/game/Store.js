// 자동 저장 (이 게임 전용 저장 이름 앞말: dahuxia.)
const KEY = 'dahuxia.save.v1';
const DEF = { difficulty: 'normal', count: 0, weight: 0, best: 0, misses: 0, lost: 0, log: [], prizes: [], tickets: 0, sessionLeft: 3600, vol: { amb: 0.8, sfx: 0.9 } };

export class Store {
  constructor() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch { d = null; }
    this.data = { ...structuredClone(DEF), ...(d || {}) };
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* 저장 불가 환경 */ } }
  resetSession() { this.data.sessionLeft = 3600; this.save(); }
}
