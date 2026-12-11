import { defineConfig } from '@apps-in-toss/web-framework/config';

// appName은 앱인토스 콘솔에 등록한 앱 이름(영문 키)과 같아야 해요. 콘솔 등록 후 맞춰 주세요.
export default defineConfig({
  appName: 'life60',
  permissions: [],
  navigationBar: { withBackButton: true, withHomeButton: false, withTitle: true, transparentBackground: false, theme: 'light' },
  webView: { bounces: false, pullToRefreshEnabled: false, overScrollMode: 'never', allowsBackForwardNavigationGestures: false, mediaPlaybackRequiresUserAction: false, allowsInlineMediaPlayback: true },
  webBundleDir: 'dist',
});
