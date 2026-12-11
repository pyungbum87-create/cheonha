// 토스 SDK 중 게임이 쓰는 것만 window.__AIT로 넘긴다(게임 코드는 SDK를 직접 몰라도 된다 → js/platform/TossPlatform.js)
import { Storage, Device, graniteEvent, closeView, getAnonymousKey, getOperationalEnvironment } from '@apps-in-toss/web-framework';

let env = 'web';
try { env = getOperationalEnvironment(); } catch (e) { env = 'web'; }
if (env === 'toss' || env === 'sandbox') {
  window.__AIT = { Storage, Device, graniteEvent, closeView, getAnonymousKey, env };
}
