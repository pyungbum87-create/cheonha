// 대결 서버 연결: 끊기면 1→2→4…최대 10초 간격으로 다시 붙음. 같은 토큰으로 재접속하면 점수 유지.
export class NetClient {
  constructor() { this.ws = null; this.url = null; this.handlers = {}; this.retry = 1000; this.want = false; this.state = 'off'; }
  on(type, fn) { (this.handlers[type] = this.handlers[type] || []).push(fn); return this; }
  #emit(type, m) { for (const f of this.handlers[type] || []) f(m); }

  // host: "xxxx.cpolar.cn" 또는 "https://xxxx.cpolar.cn" 또는 빈 값(지금 보고 있는 주소의 서버)
  static wsUrl(host) {
    const h = String(host || '').trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!h) return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    const secure = location.protocol === 'https:' || !/^(localhost|127\.|192\.168\.|10\.)/.test(h);
    return `${secure ? 'wss' : 'ws'}://${h}/ws`;
  }

  connect(host, join) {
    this.url = NetClient.wsUrl(host); this.join = join; this.want = true; this.#open();
  }
  #open() {
    if (!this.want) return;
    this.state = 'connecting'; this.#emit('status', this.state);
    let ws;
    try { ws = new WebSocket(this.url); } catch { this.#later(); return; }
    this.ws = ws;
    ws.onopen = () => { this.retry = 1000; this.state = 'on'; this.#emit('status', this.state); this.send({ t: 'join', ...this.join }); this.ping = setInterval(() => this.send({ t: 'ping' }), 12000); };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'hello') this.join.token = m.token; this.#emit(m.t, m); };
    ws.onclose = () => { clearInterval(this.ping); if (this.ws !== ws) return; this.state = this.want ? 'retry' : 'off'; this.#emit('status', this.state); this.#later(); };
    ws.onerror = () => { /* onclose 에서 처리 */ };
  }
  #later() { if (!this.want) return; setTimeout(() => this.#open(), this.retry); this.retry = Math.min(10000, this.retry * 2); }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  leave() { this.want = false; const w = this.ws; this.ws = null; try { w?.close(); } catch { /* 무시 */ } this.state = 'off'; this.#emit('status', 'off'); }
  get online() { return this.ws?.readyState === 1; }
}
