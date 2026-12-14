/* ---------- 보상형 광고: 플랫폼별 연결 + 하루 횟수 제한 ----------
   웹: 구글 H5 게임 광고(Ad Placement API) adBreak({type:'reward'}) — 승인 전에는 '시험용' 모드로 동작
   위챗: wx.createRewardedVideoAd → onClose(res.isEnded) / 더우인: tt.createRewardedVideoAd → onClose(res.isEnded)
   광고를 불러오지 못하면(onError·광고 없음) 보상을 그냥 준다. 전투 중에는 띄우지 않고, 고르는 순간에만 띄운다. */
class RewardAds {
  static DAILY = 5;                          // 하루 최대 횟수
  static UNIT = { wx: '', tt: '' };          // 광고 단위 ID(출시 때 채움)
  constructor() {
    this.kind = (window.wx && wx.createRewardedVideoAd) ? 'wx' : (window.tt && tt.createRewardedVideoAd) ? 'tt' : (typeof window.adBreak === 'function') ? 'web' : 'mock';
  }
  #key() { const d = new Date(); return `kr_war_ad_${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
  used() { try { return +localStorage.getItem(this.#key()) || 0; } catch (e) { return 0; } }
  left() { return Math.max(0, RewardAds.DAILY - this.used()); }
  #mark() { try { localStorage.setItem(this.#key(), String(this.used() + 1)); } catch (e) { } }
  // 보상을 줄지(true) 말지(false)를 돌려줌
  show(label) {
    if (!this.left()) return Promise.resolve(false);
    const done = ok => { if (ok) this.#mark(); return ok; };
    if (this.kind === 'web') return new Promise(res => window.adBreak({ type: 'reward', name: label, beforeReward: showAd => showAd(), adViewed: () => res(true), adDismissed: () => res(false), adBreakDone: p => { if (p && !['viewed', 'dismissed'].includes(p.breakStatus)) res(true); } })).then(done);
    if (this.kind === 'wx' || this.kind === 'tt') {
      const api = this.kind === 'wx' ? wx : tt, ad = api.createRewardedVideoAd({ adUnitId: RewardAds.UNIT[this.kind] });
      return new Promise(res => { const close = r => { ad.offClose && ad.offClose(close); res(!r || r.isEnded); }; ad.onClose(close); ad.onError && ad.onError(() => res(true)); ad.show().catch(() => ad.load().then(() => ad.show()).catch(() => res(true))); }).then(done);
    }
    // 시험용: 3초 기다리면 보상(광고 자리 확인용)
    return new Promise(res => {
      const el = document.createElement('div'); el.id = 'adMock'; let n = 3;
      el.innerHTML = `<div class="box"><b>광고 자리 (시험용)</b><p>${label}</p><div class="cnt">${n}</div><button class="go" disabled>보상 받기</button><button class="x">닫기(보상 없음)</button></div>`;
      document.body.appendChild(el); const cnt = el.querySelector('.cnt'), go = el.querySelector('.go');
      const iv = setInterval(() => { n--; cnt.textContent = n > 0 ? n : '✓'; if (n <= 0) { clearInterval(iv); go.disabled = false; } }, 1000);
      go.onclick = () => { el.remove(); res(true); }; el.querySelector('.x').onclick = () => { clearInterval(iv); el.remove(); res(false); };
    }).then(done);
  }
}
const ADS = new RewardAds();
document.head.insertAdjacentHTML('beforeend', `<style>
.sheet{z-index:20}
#adHelp{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 172px);z-index:14;display:none;padding:10px 18px;border-radius:22px;border:2px solid var(--gold,#d9b25a);background:#2a1d0ccc;color:#ffe7b0;font:800 15px "Noto Sans KR",sans-serif;box-shadow:0 0 18px #d9b25a66;animation:adPulse 1.4s ease-in-out infinite}
#adHelp small{display:block;font:600 11px "Noto Sans KR";color:#d8c79a}@keyframes adPulse{50%{box-shadow:0 0 30px #d9b25aaa}}
#adMock{position:fixed;inset:0;z-index:80;background:#000c;display:grid;place-items:center}#adMock .box{width:min(320px,86vw);padding:18px;border-radius:16px;background:#14202a;border:1px solid #ffffff33;text-align:center;color:#eef;font:14px "Noto Sans KR"}
#adMock .cnt{font:900 46px "Noto Sans KR";color:#d9b25a;margin:8px 0}#adMock button{display:block;width:100%;margin-top:8px;padding:11px;border-radius:10px;border:0;font:800 15px "Noto Sans KR"}#adMock .go{background:#d9b25a;color:#1b1408}#adMock .go:disabled{opacity:.4}#adMock .x{background:#ffffff14;color:#cde}
</style>`);
