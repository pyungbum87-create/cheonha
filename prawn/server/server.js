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
const MIN_GAP_MS = 3000;
// 사장 몫 규칙 (게임 src/game/Economy.js 와 같은 식 — 함께 고칠 것)
// 판마다 목표 손익(1시간 기준 P): 보통 판 = 인원별 가운데값 ±20, 2판 연속 손해면 다음 판은 +3~+12 → 길게 보면 1명·1시간당 5~10P가 사장님 몫
const HOUSE = { takeMin: 5, takeMax: 10, spread: 20, winAfterLosses: 2, winRange: [3, 12], center: [-9, -10, -11.5, -12.5, -14, -15.4, -16.7, -18], carryGain: 0.5, carryStep: 40, carryMax: 80, carryMin: -40, floor: -45 };
function sessionTarget(n, losses, carry = 0) {
  if (losses >= HOUSE.winAfterLosses) return HOUSE.winRange[0] + (HOUSE.winRange[1] - HOUSE.winRange[0]) * Math.random();
  const c = HOUSE.center[Math.max(1, Math.min(8, n)) - 1] - HOUSE.carryGain * carry;
  return Math.max(HOUSE.floor, c - HOUSE.spread + 2 * HOUSE.spread * Math.random());
}
function houseTake(n) { const k = Math.max(1, Math.min(8, n)); return HOUSE.takeMin + ((HOUSE.takeMax - HOUSE.takeMin) * (k - 1)) / 7; }
function nextCarry(carry, net, min, n) {
  const err = Math.max(-HOUSE.carryStep, Math.min(HOUSE.carryStep, (net * 60) / Math.max(15, min) + houseTake(n)));
  return Math.max(HOUSE.carryMin, Math.min(HOUSE.carryMax, (carry || 0) + err));
} // 같은 사람이 3초 안에 또 잡았다고 하면 무시

// ───────── 포인트 지갑 (서버가 관리 → 가족이 임의로 포인트를 넣을 수 없음. 충전은 관리자 승인)
const BANK_FILE = path.join(__dirname, 'wallets.json');
const bank = (() => { try { return JSON.parse(fs.readFileSync(BANK_FILE, 'utf8')); } catch { return {}; } })();
bank.wallets = bank.wallets || {}; bank.requests = bank.requests || []; bank.ledger = bank.ledger || [];
bank.adminKey = process.env.ADMIN_KEY || bank.adminKey || String(100000 + crypto.randomInt(900000));
let saveTimer = null;
function saveBank() { clearTimeout(saveTimer); saveTimer = setTimeout(() => fs.writeFile(BANK_FILE, JSON.stringify(bank, null, 1), () => {}), 300); }
const wkey = (room, name) => `${room}/${name}`;
function wallet(room, name) { const k = wkey(room, name); return (bank.wallets[k] = bank.wallets[k] || { room, name, balance: 0, lastFee: 0 }); }
function ledger(w, type, amt, note, flag = '') {
  bank.ledger.push({ at: Date.now(), room: w.room, name: w.name, type, amt, bal: w.balance, note: String(note || '').slice(0, 60), flag });
  if (bank.ledger.length > 2000) bank.ledger.splice(0, bank.ledger.length - 2000); saveBank();
}
function walletMsg(w, rid, ok) { return { t: 'wallet', rid, ok, balance: w.balance, pending: bank.requests.filter((r) => r.key === wkey(w.room, w.name) && r.state === 'wait').reduce((s, r) => s + r.amount, 0) }; }
const online = new Map(); // 지갑 키 → 연결 (승인되면 바로 알려줌)

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.json': 'application/json', '.svg': 'image/svg+xml' };

// ───────── 정적 파일 (브라우저 캐시를 길게 줘서 무료 터널의 느린 속도를 덜 탐)
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/admin')) return admin(req, res);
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

// ───────── 관리자 화면 (사장님만: 주소 뒤에 /admin?key=관리자번호)
function admin(req, res) {
  const u = new URL(req.url, 'http://x'), ok = u.searchParams.get('key') === bank.adminKey;
  if (!ok) { res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('관리자 번호가 틀렸습니다'); }
  if (u.pathname === '/admin') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(ADMIN_HTML); }
  if (u.pathname === '/admin/api' && req.method === 'GET') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ wallets: Object.values(bank.wallets), requests: bank.requests.slice(-100), ledger: bank.ledger.slice(-300) })); }
  if (u.pathname === '/admin/api' && req.method === 'POST') {
    let body = ''; req.on('data', (c) => { body += c; if (body.length > 1e4) req.destroy(); });
    req.on('end', () => {
      let m; try { m = JSON.parse(body); } catch { res.writeHead(400); return res.end(); }
      const r = bank.requests.find((x) => x.id === m.id);
      if ((m.action === 'approve' || m.action === 'reject') && r && r.state === 'wait') {
        r.state = m.action === 'approve' ? 'ok' : 'no'; r.done = Date.now();
        const w = wallet(r.room, r.name);
        if (r.state === 'ok') { w.balance += r.amount; ledger(w, 'charge', r.amount, '관리자 승인'); } else ledger(w, 'reject', 0, `충전 ${r.amount}P 거절`);
        online.get(r.key)?.send(walletMsg(w, 0, true));
      } else if (m.action === 'adjust' && m.room && m.name && Number.isFinite(+m.amount)) {
        const w = wallet(m.room, m.name), a = Math.round(+m.amount); w.balance += a; ledger(w, 'adjust', a, m.note || '관리자 조정');
        online.get(wkey(m.room, m.name))?.send(walletMsg(w, 0, true));
      }
      saveBank(); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"ok":true}');
    });
    return;
  }
  res.writeHead(404); res.end();
}
const ADMIN_HTML = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>大头虾 관리자</title>
<style>body{font:14px system-ui;background:#111614;color:#eee;margin:0;padding:12px}h2{margin:14px 0 6px;font-size:16px}table{width:100%;border-collapse:collapse}td,th{padding:6px 4px;border-bottom:1px solid #2a332f;text-align:left;font-size:13px}
button{background:#2f6b4a;color:#fff;border:1px solid #58b07e;border-radius:8px;padding:6px 10px;margin:2px}button.no{background:#6b2f2f;border-color:#b05858}.flag{color:#ffb4a8;font-weight:700}.wait{background:#2b2a1a}input{width:70px;background:#0e1412;color:#fff;border:1px solid #444;border-radius:6px;padding:5px}</style>
<h1 style="font-size:18px">🦐 大头虾 포인트 관리 (사장님 전용)</h1><p style="opacity:.7">충전 요청은 사장님이 승인해야 들어갑니다. ⚠ 표시는 정산이 이용료에 비해 지나치게 큰 기록(확인 필요). 10초마다 새로고침.</p>
<p id="sum" style="font-size:15px"></p><h2>충전 요청</h2><table id="req"></table><h2>가족 지갑</h2><table id="wal"></table><h2>최근 기록</h2><table id="led"></table>
<script>
const key=new URLSearchParams(location.search).get('key');const api='/admin/api?key='+key;
const fmt=t=>new Date(t).toLocaleString();
async function act(o){await fetch(api,{method:'POST',body:JSON.stringify(o)});load()}
async function load(){const d=await (await fetch(api)).json();
req.innerHTML='<tr><th>시간</th><th>방/이름</th><th>금액</th><th>상태</th><th></th></tr>'+d.requests.slice().reverse().map(r=>'<tr class="'+(r.state==='wait'?'wait':'')+'"><td>'+fmt(r.at)+'</td><td>'+r.room+' / '+r.name+'</td><td>'+r.amount+'P</td><td>'+({wait:'대기',ok:'승인',no:'거절'})[r.state]+'</td><td>'+(r.state==='wait'?'<button data-a="approve" data-id="'+r.id+'">승인</button><button class=no data-a="reject" data-id="'+r.id+'">거절</button>':'')+'</td></tr>').join('');
wal.innerHTML='<tr><th>방/이름</th><th>잔액</th><th>조정(+/-)</th></tr>'+d.wallets.map((w,i)=>'<tr><td>'+w.room+' / '+w.name+'</td><td>'+w.balance+'P</td><td><input id="a'+i+'" type=number placeholder="±P"><button data-a="adjust" data-i="'+i+'">적용</button></td></tr>').join('');
window.W=d.wallets;
led.innerHTML='<tr><th>시간</th><th>이름</th><th>종류</th><th>금액</th><th>잔액</th><th>내용</th></tr>'+d.ledger.slice().reverse().map(x=>'<tr><td>'+fmt(x.at)+'</td><td>'+x.name+'</td><td>'+x.type+'</td><td class="'+(x.flag?'flag':'')+'">'+(x.flag?'⚠ ':'')+x.amt+'P</td><td>'+x.bal+'P</td><td>'+x.note+(x.flag?' ('+x.flag+')':'')+'</td></tr>').join('')}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;
if(a==='adjust'){const w=W[+b.dataset.i];act({action:'adjust',room:w.room,name:w.name,amount:+document.getElementById('a'+b.dataset.i).value})}else act({action:a,id:b.dataset.id})});
async function sumUp(){const d=await (await fetch(api)).json();const S={};for(const x of d.ledger)S[x.type]=(S[x.type]||0)+x.amt;const fee=-(S.fee||0),set=S.settle||0,svc=S.service||0;sum.innerHTML='사장님 몫(최근 기록 기준): 이용료 '+fee+'P − 돌려준 정산 '+set+'P − 보상 서비스 '+svc+'P = <b>'+(fee-set-svc)+'P</b>'}
load();sumUp();setInterval(()=>{load();sumUp()},10000);
</script>`;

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
    // target: 이번 대결의 목표(모두 같음, 조절 없음) → 실력대로 공정
    const n = [...this.players.values()].filter((p) => p.conn).length;
    this.match = { state: 'count', minutes: m, target: HOUSE.center[Math.max(1, Math.min(8, n)) - 1] + (Math.random() - 0.5) * 10, startsAt: Date.now() + 3000, endsAt: Date.now() + 3000 + m * 60000 };
    clearTimeout(this.timer); this.sync();
    setTimeout(() => { if (this.match.state === 'count') { this.match.state = 'run'; this.sync(); } }, 3000);
    this.timer = setTimeout(() => this.end(), 3000 + m * 60000);
    // 대결 중 放虾(방류)는 서버가 시간·자리를 정해 모두에게 똑같이 보냄(공정). 첫 회 = 대결 시간의 25~40%, 이후 14~19분마다
    clearTimeout(this.stockT);
    const plan = (delay) => { this.stockT = setTimeout(() => { if (this.match.state !== 'run') return; this.broadcast({ t: 'stock', k: 1 + Math.floor(Math.random() * 4), add: 35 + Math.floor(Math.random() * 11) }); plan((14 + Math.random() * 5) * 60000); }, delay); };
    plan(3000 + m * 60000 * (0.25 + Math.random() * 0.15));
  }
  end() {
    if (this.match.state !== 'run' && this.match.state !== 'count') return;
    clearTimeout(this.stockT); this.match.state = 'end'; const ranking = [...this.players.values()].sort((a, b) => b.total - a.total || b.best - a.best).map((p) => ({ id: p.id, name: p.name, total: p.total, count: p.count, best: p.best, bestSp: p.bestSp }));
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
        me.name = name; me.conn = c; online.set(wkey(room.code, name), c); room.hostId = room.hostId && room.players.has(room.hostId) ? room.hostId : me.id;
        c.send({ t: 'hello', you: me.id, token: me.token }); room.sync();
        log(`${name} 입장 (${code}, ${room.players.size}명)`);
      } else if (!me) return;
      else if (m.t === 'start' && me.id === room.hostId) { room.start(+m.minutes); log(`대결 시작 ${room.match.minutes}분 (${room.code})`); }
      else if (m.t === 'stop' && me.id === room.hostId) room.end();
      else if (m.t === 'catch') room.catch(me, m);
      else if (m.t === 'wallet') c.send(walletMsg(wallet(room.code, me.name), m.rid, true));
      else if (m.t === 'charge') {
        const a = Math.round(+m.amount); if (!(a > 0 && a <= 1000)) return c.send(walletMsg(wallet(room.code, me.name), m.rid, false));
        bank.requests.push({ id: crypto.randomBytes(4).toString('hex'), key: wkey(room.code, me.name), room: room.code, name: me.name, amount: a, at: Date.now(), state: 'wait' }); saveBank();
        log(`충전 요청: ${me.name} ${a}P (관리자 화면에서 승인)`);
        c.send({ ...walletMsg(wallet(room.code, me.name), m.rid, false), pendingReq: true });
      } else if (m.t === 'spend') {
        const w = wallet(room.code, me.name), a = Math.round(+m.amount);
        if (!(a > 0 && a <= 200) || w.balance < a) return c.send(walletMsg(w, m.rid, false));
        w.balance -= a; w.lastFee = a; w.sessAt = Date.now();
        const n = [...room.players.values()].filter((p) => p.conn).length;
        const target = sessionTarget(n, w.lossStreak || 0, w.carry || 0);
        const comp = (w.lossStreak || 0) >= HOUSE.winAfterLosses; w.lastComp = comp && room.match.state !== 'run';
        w.lastTarget = room.match.state === 'run' ? null : target; w.lastN = n; w.lastMin = Math.round((a * 60) / 50);
        ledger(w, 'fee', -a, `${m.note || ''} (${n}명, 목표 ${target >= 0 ? '+' : ''}${target.toFixed(0)}P/시간${(w.lossStreak || 0) >= 2 ? ', 연속손해 보상판' : ''})`);
        c.send({ ...walletMsg(w, m.rid, true), target, comp, n });
      } else if (m.t === 'credit') {
        // 정산: 이용료에 비해 지나치게 크면 ⚠ 표시(사장님 확인). 한 번에 300P 넘으면 막음
        const w = wallet(room.code, me.name), a = Math.round(+m.amount);
        if (!(a >= 0 && a <= 300)) return c.send(walletMsg(w, m.rid, false));
        const flag = a > w.lastFee * 2 + 30 ? '이용료 대비 큼' : !w.sessAt ? '이용료 없이 정산' : '';
        // 보상판인데 손해면 사장님 서비스로 최소 이득까지 채움(클라이언트 serviceTopUp과 같은 식, 서버 값이 기준)
        const svc = w.lastComp && w.sessAt ? Math.max(0, Math.ceil((w.lastFee || 0) + (HOUSE.winRange[0] * (w.lastMin || 60)) / 60) - a) : 0;
        const net = a + svc - (w.lastFee || 0); w.lossStreak = net < 0 ? (w.lossStreak || 0) + 1 : 0;
        if (w.lastTarget != null && w.sessAt) w.carry = nextCarry(w.carry, net, w.lastMin || 60, w.lastN || 1);
        w.balance += a; w.sessAt = 0; ledger(w, 'settle', a, `${m.note || ''} ${m.detail ? `${m.detail.count}마리 ${m.detail.weight}g` : ''}`, flag);
        if (svc > 0) { w.balance += svc; ledger(w, 'service', svc, '연속 손해 보상 서비스'); } w.lastComp = false; c.send(walletMsg(w, m.rid, true));
      }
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
  log(`관리자 화면(사장님만): http://localhost:${PORT}/admin?key=${bank.adminKey}  ← 이 번호는 가족에게 알려주지 마세요`);
  saveBank();
});
