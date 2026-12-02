// 자동 저장 (이 게임 전용 저장 이름 앞말: dahuxia.)
const KEY = 'dahuxia.save.v1';
const DEF = { difficulty: 'normal', count: 0, weight: 0, best: 0, misses: 0, lost: 0, log: [], prizes: [], tickets: 0, sessionLeft: 3600, points: null, sessStart: 0, sessTickets: 0, sessDex: 0, vol: { amb: 0.8, sfx: 0.9 } };

export class Store {
  constructor() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch { d = null; }
    this.data = { ...structuredClone(DEF), ...(d || {}) };
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* 저장 불가 환경 */ } }
  resetSession() { this.data.sessionLeft = 3600; this.save(); }
  // 이번 판 새로 시작: 마릿수·무게·최대·시간·누적 진행만 0으로. 도감·경품·추첨권·설정은 그대로
  newRound() {
    Object.assign(this.data, { count: 0, weight: 0, best: 0, misses: 0, lost: 0, log: [], species: {}, sessionLeft: 3600, tw: 0, tw0: false, doubles: 0, catchW: {}, sessStart: 0, sessTickets: 0, sessDex: 0 });
    this.save();
  }
  // 전부 지우기: 이 게임 저장(dahuxia.)만 지움 (다른 게임 저장은 건드리지 않음)
  wipe() { try { localStorage.removeItem(KEY); } catch { /* 저장 불가 환경 */ } this.data = structuredClone(DEF); }
}
