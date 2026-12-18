// 앱인토스(토스 앱 안) 어댑터. WebPlatform과 같은 모양이고, 토스 기능은 toss/bridge.js가 만든 window.__AIT로만 쓴다.
// - 저장: 브라우저 저장(localStorage)을 그대로 쓰되 토스 저장소(Storage)에도 같이 써 둔다(웹뷰 저장이 지워져도 복구)
// - 토스 계정이 바뀌면 다른 저장 칸을 쓴다(한 폰에서 다른 계정으로 들어와도 남의 인생이 이어지지 않게)
// - 뒤로 가기: 열린 창 닫기 → 홈이면 "종료할까요?" 확인
// - 진동: 토스 햅틱
import { WebPlatform } from './WebPlatform.js?v=10';

const KEYS = ['save', 'endings', 'tut_done', 'bgm', 'sfx'];

export class TossPlatform extends WebPlatform {
  #ait; #ns = '';
  constructor(ait) { super(); this.#ait = ait; }
  get isToss() { return true; }
  get market() { return null; } // 토스 안에서는 바깥 통계를 붙이지 않는다

  // 시작 전에 한 번: 계정 확인 + 토스 저장소에서 복구
  async init() {
    try {
      const k = await this.#ait.getAnonymousKey?.();
      if (k && typeof k === 'object' && k.hash) this.#ns = 'u' + String(k.hash).slice(0, 12) + '_';
    } catch (e) { /* 계정 키를 못 받아도 게임은 계속 */ }
    for (const key of KEYS) {
      if (super.load(this.#ns + key) != null) continue;
      try { const v = await this.#ait.Storage.getItem('life60_' + this.#ns + key); if (v != null) localStorage.setItem('life60_' + this.#ns + key, v); } catch (e) { /* 없음 */ }
    }
  }
  save(key, obj) {
    const ok = super.save(this.#ns + key, obj);
    try { this.#ait.Storage.setItem('life60_' + this.#ns + key, JSON.stringify(obj)); } catch (e) { /* 무시 */ }
    return ok;
  }
  load(key) { return super.load(this.#ns + key); }
  remove(key) { super.remove(this.#ns + key); try { this.#ait.Storage.removeItem('life60_' + this.#ns + key); } catch (e) { /* 무시 */ } }
  vibrate() { try { this.#ait.Device.triggerHaptic({ type: 'tickWeak' }); } catch (e) { /* 무시 */ } }
  // 안드로이드 뒤로 가기·홈 버튼
  onBack(fn) { try { this.#ait.graniteEvent.addEventListener('backEvent', { onEvent: fn }); } catch (e) { /* 무시 */ } }
  exit() { try { this.#ait.closeView(); } catch (e) { /* 무시 */ } }
}
