// 원스토어 앱(웹게임) 어댑터. WebPlatform과 같은 모양이고, 원스토어 기능은 이 파일에서만 쓴다.
// 실행 주소: https://pyungbum87-create.github.io/cheonha/life60/?market=onestore (main.js가 이 표시를 보고 고른다)
// 원스토어 H5 Game SDK v1.2.0 — 순서: 이벤트 등록 → initializeAsync → setLoadingProgress → startGameAsync
// - 저장: localStorage 그대로(WebPlatform). 'exit' 때 즉시(동기) 저장
// - 뒤로 가기: 게임 안 창이 열려 있으면 닫고 true, 아니면 false → 원스토어 앱이 종료 확인을 띄운다
// - 멈춤·재개: 소리만 멈춘다(차례 진행 게임이라 시간이 흐르지 않음)
// - 일반 브라우저에서는 SDK가 err로 답한다 → 평소 웹처럼 동작
import { createSDK } from 'https://h5sdk.onestore.net/lib/v1.2.0/onestore-h5-sdk.min.js';
import { WebPlatform } from './WebPlatform.js?v=12';

export class OneStorePlatform extends WebPlatform {
  #sdk = createSDK(); #app = null; #ok = false;

  async init() {
    const sdk = this.#sdk;
    // 이벤트는 초기화 전에 등록(초기화 직후 바로 올 수 있음)
    sdk.on('pause', () => this.#app?.sound.pause());
    sdk.on('resume', () => this.#app?.sound.resume());
    sdk.on('exit', () => this.#app?.save());
    sdk.onBackPressed(() => this.#app?.closeTop() === true);
    try {
      const info = await sdk.initializeAsync();
      this.#ok = !info?.err;
      if (this.#ok) sdk.setLoadingProgress(50);
    } catch (e) { this.#ok = false; }
  }
  get market() { return 'onestore'; }
  bind(app) { this.#app = app; }
  async start() {
    if (!this.#ok) return;
    try { this.#sdk.setLoadingProgress(100); await this.#sdk.startGameAsync(); } catch (e) { /* 시작 알림이 실패해도 게임은 계속 */ }
  }
  // 게임 안 "종료" 확인 → 저장은 main.js가 먼저 한다. quit 뒤에는 exit 이벤트가 오지 않는다
  exit() { if (this.#ok) { this.#app?.save(); this.#sdk.quit(); } }
}
