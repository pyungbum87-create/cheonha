// =====================================================================
// 서비스 (의존성 역전): 게임은 "저장소" 약속(SaveStore)만 알고, 실제 저장 방식은 갈아 끼운다.
//  - 웹: BrowserSaveStore(localStorage) · 위챗/더우인: 플랫폼 저장소로 교체 · 시험: MemorySaveStore
//  - 저장 실패(사생활 모드 등)는 여기서 조용히 처리하고 기본값을 돌려준다.
// =====================================================================
class SaveStore {
  constructor() { if (new.target === SaveStore) throw new Error("SaveStore는 추상 클래스입니다"); }
  get(k) { throw new Error(this.constructor.name + ".get()을 구현해야 합니다"); }
  set(k, v) { throw new Error(this.constructor.name + ".set()을 구현해야 합니다"); }
  remove(k) { throw new Error(this.constructor.name + ".remove()를 구현해야 합니다"); }
  getJSON(k, def = null) { try { const s = this.get(k); return s == null ? def : JSON.parse(s); } catch (e) { return def; } }
  setJSON(k, v) { this.set(k, JSON.stringify(v)); }
}
class BrowserSaveStore extends SaveStore {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  remove(k) { try { localStorage.removeItem(k); } catch (e) {} }
}
class MemorySaveStore extends SaveStore {
  constructor() { super(); this.m = new Map(); }
  get(k) { return this.m.has(k) ? this.m.get(k) : null; }
  set(k, v) { this.m.set(k, String(v)); }
  remove(k) { this.m.delete(k); }
}
let Save = new BrowserSaveStore();
function useSaveStore(s) { if (!(s instanceof SaveStore)) throw new Error("SaveStore가 아닙니다"); Save = s; }
// 광고 (의존성 역전): 게임은 AdService 약속만 안다. 웹 시험판 = MockAdService(2초 시험 화면), 미니게임 = 플랫폼 광고로 교체
class AdService {
  constructor() { if (new.target === AdService) throw new Error("AdService는 추상 클래스입니다"); }
  /** 보상형 광고를 보여 주고, 끝까지 보면 true */
  show(kind) { throw new Error(this.constructor.name + ".show()를 구현해야 합니다"); }
}
class MockAdService extends AdService { show(kind) { return new Promise(res => mockAd(kind, ok => res(!!ok))); } }
let Ads = new MockAdService();
function useAdService(a) { if (!(a instanceof AdService)) throw new Error("AdService가 아닙니다"); Ads = a; }
// 광고 보상 규칙 (설계서 4부): 선택형만, 하루 합계 10회, 실제 전투 5분이 지난 뒤부터
const AD_RULES = { win: 5, box: 3, loss: 2, total: 10, minPlaySec: 300 };
function adState() { const d = new Date().toISOString().slice(0, 10); let s = Save.getJSON("ad_day", null); if (!s || s.day !== d) s = { day: d, n: {} }; return s; }
function adLeft(kind) { const s = adState(), used = s.n[kind] || 0, tot = Object.values(s.n).reduce((a, b) => a + b, 0); return Math.max(0, Math.min(AD_RULES[kind] - used, AD_RULES.total - tot)); }
function adCan(kind) { return adLeft(kind) > 0 && Save.getJSON("play_sec", 0) >= AD_RULES.minPlaySec; }
function adOffer(kind, onReward) { if (!adCan(kind)) return; Ads.show(kind).then(ok => { if (!ok) return; const s = adState(); s.n[kind] = (s.n[kind] || 0) + 1; Save.setJSON("ad_day", s); onReward(); }); }
function addPlayTime(sec) { Save.setJSON("play_sec", Save.getJSON("play_sec", 0) + Math.max(0, sec || 0)); }