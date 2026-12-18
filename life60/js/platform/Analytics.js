// 방문·진행 통계(GoatCounter, 쿠키·개인정보 없음). 대시보드: https://cheonha-games.goatcounter.com
// 플랫폼 어댑터만 이 파일을 쓴다(게임 코드는 platform.track()만 안다). 토스 번들에서는 쓰지 않는다.
// 기록 이름: life60/<시장>/<이름> 예) life60/onestore/open, life60/web/newgame/n2, life60/onestore/ending/rich
const ENDPOINT = 'https://cheonha-games.goatcounter.com/count';
const SCRIPT = 'https://gc.zgo.at/count.js';

export class Analytics {
  #market; #queue = []; #ready = false;
  constructor(market) {
    this.#market = market;
    try {
      window.goatcounter = { no_onload: true, allow_frame: true, endpoint: ENDPOINT }; // 원스토어는 iframe 안이라 allow_frame 필요
      const s = document.createElement('script');
      s.async = true; s.src = SCRIPT;
      s.onload = () => { this.#ready = true; this.#queue.splice(0).forEach((n) => this.#send(n)); };
      document.head.append(s);
    } catch (e) { /* 통계가 안 돼도 게임은 계속 */ }
  }
  track(name) { this.#ready ? this.#send(name) : this.#queue.push(name); }
  #send(name) {
    try { window.goatcounter.count({ path: `life60/${this.#market}/${name}`, title: name, event: name !== 'open' }); } catch (e) { /* 무시 */ }
  }
}
