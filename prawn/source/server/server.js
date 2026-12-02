// 大头虾 가족 대결 서버 — 설치할 것 없음(Node.js만 있으면 됨).
// 1) 게임 파일 제공: 이 파일이 있는 폴더의 상위 폴더(prawn/)를 그대로 웹으로 보여줌
// 2) 실시간 중계: /ws 주소로 WebSocket. 각자 자기 수조에서 낚고, "잡았다" 소식과 점수만 오감
// 실행: node server.js  (기본 포트 8080, 바꾸려면 PORT=9000 node server.js)
// 외부 공개: cpolar http 8080  → 나오는 https 주소를 가족에게 보내면 끝
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = +process.env.PORT || 8080;
const ROOT = path.resolve(__dirname, '..');
const MAX_PLAYERS = 8;
// 생물별 한 마리 최대 무게(g) — 이보다 크면 거짓 기록으로 보고 무시
const MAX_W = { prawn: 450, crayfish: 80, lobster: 700, crab: 400, eel: 900 };
const MIN_GAP_MS = 3000; // 같은 사람이 3초 안에 또 잡았다고 하면 무시

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.json': 'application/json', '.svg': 'image/svg+xml' };

// ───────── 정적 파일 (브라우저 캐시를 길게 줘서 무료 터널의 느린 속도를 덜 탐)
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/' || p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(ROOT) || file.includes(`${path.sep}server${path.sep}`)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=604800' });
    res.end(buf);
  });
});

// ───────── 아주 작은 WebSocket 구현 (텍스트 프레임만)
class Conn {
  constructor(sock) { this.sock = sock; this.buf = Buffer.alloc(0); this.alive = true; this.onmsg = null; this.onclose = null; }
  send(obj) {
    if (!this.alive) return;
    const data = Buffer.from(JSON.stringify(obj)); const n = data.length;
    const head = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : null;
    if (!head) return; // 64KB 넘는 메시지는 쓰지 않음
    this.sock.write(Buffer.concat([head, data]));
  }
  feed(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    while (this.buf.length >= 2) {
      const b0 = this.buf[0], b1 = this.buf[1], op = b0 & 15, masked = b1 & 128;
      let len = b1 & 127, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { this.close(); return; }
      const need = off + (masked ? 4 : 0) + len; if (this.buf.length < need) return;
      let payload = this.buf.subarray(off + (masked ? 4 : 0), need);
      if (masked) { const m = this.buf.subarray(off, off + 4); payload = Buffer.from(payload.map((v, i) => v ^ m[i % 4])); }
      this.buf = this.buf.subarray(need);
      if (op === 8) { this.close(); return; }
      if (op === 9) { this.sock.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload])); continue; }
      if (op === 1) { try { this.onmsg?.(JSON.parse(payload.toString())); } catch { /* 잘못된 메시지 무시 */ } }
    }
  }
  close() { if (!this.alive) return; this.alive = false; try { this.sock.end(Buffer.from([0x88, 0])); } catch { /* 이미 닫힘 */ } this.onclose?.(); }
}

server.on('upgrade', (req, sock) => {
  if (!req.url.startsWith('/ws')) return sock.destroy();
  const key = req.headers['sec-websocket-key'];
  const acc = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`);
  sock.setNoDelay(true);
  const c = new Conn(sock);
  sock.on('data', (d) => c.feed(d));
  sock.on('close', () => c.close()); sock.on('error', () => c.close());
  lobby.attach(c);
});

// ───────── 방·대결
class Room {
  constructor(code) { this.code = code; this.players = new Map(); this.match = { state: 'lobby', minutes: 15, endsAt: 0 }; this.timer = null; }
  get view() {
    return { t: 'state', room: this.code, match: { ...this.match, now: Date.now() },
      players: [...this.players.values()].map((p) => ({ id: p.id, name: p.name, total: p.total, count: p.count, best: p.best, bestSp: p.bestSp, online: !!p.conn, host: p.id === this.hostId })) };
  }
  broadcast(m) { for (const p of this.players.values()) p.conn?.send(m); }
  sync() { this.broadcast(this.view); }
  start(minutes) {
    const m = [10, 15, 30, 60].includes(minutes) ? minutes : 15;
    for (const p of this.players.values()) Object.assign(p, { total: 0, count: 0, best: 0, bestSp: null, last: 0 });
    this.match = { state: 'count', minutes: m, startsAt: Date.now() + 3000, endsAt: Date.now() + 3000 + m * 60000 };
    clearTimeout(this.timer); this.sync();
    setTimeout(() => { if (this.match.state === 'count') { this.match.state = 'run'; this.sync(); } }, 3000);
    this.timer = setTimeout(() => this.end(), 3000 + m * 60000);
  }
  end() {
    if (this.match.state !== 'run' && this.match.state !== 'count') return;
    this.match.state = 'end'; const ranking = [...this.players.values()].sort((a, b) => b.total - a.total || b.best - a.best).map((p) => ({ id: p.id, name: p.name, total: p.total, count: p.count, best: p.best, bestSp: p.bestSp }));
    this.broadcast({ t: 'end', ranking }); this.sync();
  }
  catch(p, c) {
    const sp = String(c.species), w = Math.round(+c.weight);
    if (!(sp in MAX_W) || !(w > 0) || w > MAX_W[sp]) return;
    const now = Date.now(); if (now - p.last < MIN_GAP_MS) return; p.last = now;
    const scoring = this.match.state === 'run';
    if (scoring) { p.total += w; p.count++; if (w > p.best) { p.best = w; p.bestSp = sp; } }
    this.broadcast({ t: 'catch', id: p.id, name: p.name, species: sp, cls: c.cls || null, weight: w, len: +c.len || 0.15, tag: !!c.tag, scoring });
    this.sync();
  }
}

const lobby = {
  rooms: new Map(),
  attach(c) {
    let me = null, room = null;
    c.onmsg = (m) => {
      if (m.t === 'join') {
        const code = String(m.room || 'FAMILY').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'FAMILY';
        room = this.rooms.get(code) || new Room(code); this.rooms.set(code, room);
        const name = String(m.name || '').trim().slice(0, 10) || '손님';
        // 같은 토큰이면 재접속(점수 유지)
        me = [...room.players.values()].find((p) => p.token && p.token === m.token);
        if (!me) {
          if (room.players.size >= MAX_PLAYERS) { c.send({ t: 'error', code: 'full' }); return; }
          me = { id: crypto.randomBytes(4).toString('hex'), token: m.token || crypto.randomBytes(8).toString('hex'), name, total: 0, count: 0, best: 0, bestSp: null, last: 0 };
          room.players.set(me.id, me);
        }
        me.name = name; me.conn = c; room.hostId = room.hostId && room.players.has(room.hostId) ? room.hostId : me.id;
        c.send({ t: 'hello', you: me.id, token: me.token }); room.sync();
        log(`${name} 입장 (${code}, ${room.players.size}명)`);
      } else if (!me) return;
      else if (m.t === 'start' && me.id === room.hostId) { room.start(+m.minutes); log(`대결 시작 ${room.match.minutes}분 (${room.code})`); }
      else if (m.t === 'stop' && me.id === room.hostId) room.end();
      else if (m.t === 'catch') room.catch(me, m);
      else if (m.t === 'ping') c.send({ t: 'pong', now: Date.now() });
    };
    c.onclose = () => {
      if (!me || !room) return; me.conn = null; log(`${me.name} 나감`);
      // 대결 중이 아니고 60초 안에 안 돌아오면 자리 비움
      setTimeout(() => { if (!me.conn && room.match.state !== 'run') { room.players.delete(me.id); if (room.hostId === me.id) room.hostId = room.players.keys().next().value; room.sync(); } }, 60000);
      room.sync();
    };
  },
};

function log(s) { console.log(new Date().toLocaleTimeString(), s); }

server.listen(PORT, () => {
  log(`大头虾 대결 서버 켜짐: http://localhost:${PORT}/  (게임 폴더 ${ROOT})`);
  log(`cpolar 에서 http ${PORT} 터널을 만들고, 나온 https 주소를 가족에게 보내세요.`);
});
