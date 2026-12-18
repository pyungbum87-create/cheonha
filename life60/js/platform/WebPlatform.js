// 플랫폼 차이는 이 파일에서만 처리(웹). 위챗·더우인은 같은 모양의 어댑터를 따로 만든다.
const PREFIX = 'life60_';

export class WebPlatform {
  save(key, obj) { try { localStorage.setItem(PREFIX + key, JSON.stringify(obj)); return true; } catch (e) { return false; } }
  load(key) { try { const s = localStorage.getItem(PREFIX + key); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  remove(key) { try { localStorage.removeItem(PREFIX + key); } catch (e) { /* 무시 */ } }
  vibrate(ms = 15) { try { navigator.vibrate?.(ms); } catch (e) { /* 무시 */ } }
  async init() {}
  onBack() {}
  bind(app) {}          // 게임이 만들어진 뒤 한 번(원스토어: 뒤로 가기·멈춤·종료 연결)
  async start() {}      // 첫 화면 직전 한 번(원스토어: 로딩 끝·게임 시작 알림)
  exit() {}
  get isToss() { return false; }
}
