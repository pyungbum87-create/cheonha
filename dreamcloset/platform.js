// 꿈의 드레스룸 — 플랫폼 어댑터 (웹 · 위챗 · 더우인 차이는 이 파일에서만 처리)
'use strict';
(function (root) {
  const env = (typeof wx !== 'undefined' && wx.getSystemInfoSync) ? 'wx'
    : (typeof tt !== 'undefined' && tt.getSystemInfoSync) ? 'tt' : 'web';
  const api = env === 'wx' ? wx : env === 'tt' ? tt : null;
  const KEY = 'dreamcloset_save';

  class Platform {
    constructor() { this.env = env; this._hide = []; this._show = []; this._bind(); }
    _bind() {
      if (api) {
        api.onHide(() => this._hide.forEach(f => f()));
        api.onShow(() => this._show.forEach(f => f()));
        if (api.showShareMenu) try { api.showShareMenu({}); } catch (e) { /* 공유 메뉴 미지원 */ }
      } else if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => (document.hidden ? this._hide : this._show).forEach(f => f()));
      }
    }
    onHide(f) { this._hide.push(f); }
    onShow(f) { this._show.push(f); }
    lang() {
      try {
        if (api) return /^ko/i.test(api.getSystemInfoSync().language || '') ? 'ko' : 'zh';
        const q = new URLSearchParams(location.search).get('lang');
        if (q === 'ko' || q === 'zh') return q;
        const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
        if (/^zh/i.test(navigator.language || '') || /Shanghai|Chongqing|Hong_Kong|Macau|Taipei|Urumqi/.test(tz)) return 'zh';
      } catch (e) { /* 기본값 사용 */ }
      return 'ko';
    }
    load() {
      try { const s = api ? api.getStorageSync(KEY) : localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; }
    }
    save(obj) {
      try { const s = JSON.stringify(obj); if (api) api.setStorageSync(KEY, s); else localStorage.setItem(KEY, s); } catch (e) { /* 저장 실패 무시 */ }
    }
    track(name, data) {
      try {
        if (env === 'wx' && api.reportEvent) api.reportEvent(name, data || {});
        else if (env === 'tt' && api.reportAnalytics) api.reportAnalytics(name, data || {});
        else if (root.__bepaLog) root.__bepaLog.push([name, data]);
      } catch (e) { /* 통계 실패 무시 */ }
    }
    vibrate(ms) {
      try {
        if (api && api.vibrateShort) api.vibrateShort({ type: ms > 30 ? 'medium' : 'light' });
        else if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(ms);
      } catch (e) { /* 진동 미지원 */ }
    }
    share(title) {
      try {
        if (api && api.shareAppMessage) api.shareAppMessage({ title });
        else if (typeof navigator !== 'undefined' && navigator.share) navigator.share({ title, url: location.href });
      } catch (e) { /* 공유 취소 */ }
    }
    // 보상형 광고: adUnit 이 비어 있으면 테스트 광고(웹은 항상 테스트)
    rewardedAd(adUnit, done) {
      if (!api || !adUnit || !api.createRewardedVideoAd) { done('test'); return; }
      try {
        const ad = api.createRewardedVideoAd({ adUnitId: adUnit });
        const onClose = r => { ad.offClose(onClose); done(r && r.isEnded === false ? 'skip' : 'ok'); };
        ad.onClose(onClose);
        ad.show().catch(() => ad.load().then(() => ad.show()).catch(() => { ad.offClose(onClose); done('fail'); }));
      } catch (e) { done('fail'); }
    }
  }
  root.Platform = Platform;
})(typeof window !== 'undefined' ? window : globalThis);
