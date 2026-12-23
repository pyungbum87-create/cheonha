// 묵천파권 — 자세 그림(4x4 시트) 방식
'use strict';
(() => {
let W = 960; const H = 540, PANEL = 1440, GT = 306, GB = 516, GRAV = 1950;
const INK = '#171719', PAPER = '#e9dfc6', RED = '#a62d32', CREAM = '#f3ead6';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let scale = 1, dpr = 1;
// 화면 비율에 맞춰 논리 화면 폭을 늘려 휴대폰 가로 화면을 꽉 채운다(높이 540 고정, 폭 960~1280)
function fit() {
  const vw = (window.visualViewport ? visualViewport.width : innerWidth), vh = (window.visualViewport ? visualViewport.height : innerHeight);
  const nw = Math.round(clamp(H * vw / Math.max(1, vh), 960, 1280));
  if (nw !== W) { W = nw; if (PAPER_FX) initTextures(); }
  dpr = Math.min(devicePixelRatio || 1, 2); scale = Math.min(vw / W, vh / H); cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
  const ox = window.visualViewport ? visualViewport.offsetLeft : 0, oy = window.visualViewport ? visualViewport.offsetTop : 0;
  cv.style.left = Math.round(ox + (vw - W * scale) / 2) + 'px'; cv.style.top = Math.round(oy + (vh - H * scale) / 2) + 'px'; cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr); }
addEventListener('resize', fit); if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); } addEventListener('orientationchange', () => setTimeout(fit, 250));
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const store = { get(k, d) { try { const v = localStorage.getItem('mukcheon_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('mukcheon_' + k, JSON.stringify(v)); } catch (e) {} } };
function brush(a, b, w0, w1, col) {   // 끝이 둥근 붓 획
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 0.001, nx = -dy / L, ny = dx / L;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a[0] + nx * w0, a[1] + ny * w0); ctx.lineTo(b[0] + nx * w1, b[1] + ny * w1);
  ctx.arc(b[0], b[1], w1, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true); ctx.lineTo(a[0] - nx * w0, a[1] - ny * w0);
  ctx.arc(a[0], a[1], w0, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI, true); ctx.fill();
}

// ================= 자세 그림 =================
// 시트 칸 번호(0부터): 주인공 / 적 공통 배치
const BODY = 0.9, REACH = 0.93;   // 인물 크기와 팔 닿는 거리 비율(맵이 넓어 보이게 10% 축소)
const RUN = 365, RUN_Y = 215;   // 걷는 빠르기는 하나다. 중간에 빨라지지 않는다
const STRIDE = 29;   // 달리기 한 칸당 이동 거리(px) — 발이 땅에서 미끄러지지 않게 거리로 넘김
const HP = { idle: 0, run: [1, 2, 3, 2], wind: 4, jab: 5, cross: 6, kick: 7, crouch: 8, upper: 9, tuck: 10, airkick: 11, hurt: 12, knock: 13, lie: 14, palm: 15 };
// 이동 시트(heroM): 100 + 칸 번호. 없으면 FALLBACK_M의 기존 자세로 대신함
const MP = { run: [100, 101, 102, 103, 104, 105, 106, 107], take: 108, rise: 109, apex: 110, fall: 111, land: 112, back: 113, dash: 114, dive: 115 };
const FALLBACK_M = [1, 2, 3, 2, 1, 2, 3, 2, 8, 10, 10, 10, 8, 8, 1, 11];
// 적 이동 시트(걷기 8장 + 휘청·도발·돌진·바닥 튕김·엎어짐·엎드려 일어남·뒤에서 맞음·옆 회전)가 없을 때 쓸 기존 자세
const FALLBACK_EM = [1, 2, 3, 2, 1, 2, 3, 2, 7, 0, 3, 13, 14, 8, 15, 10];
const EM = { walk: [100, 101, 102, 103, 104, 105, 106, 107], daze: 108, taunt: 109, rush: 110, bounce: 111, faceDown: 112, pushUp: 113, behind: 114, spin: 115 };
const EP = { idle: 0, walk: [1, 2, 3, 2], wind: 4, strike: 5, block: 6, stagger: 7, kneel: 8, launch: 9, tumble: 10, wall: 11, hitFace: 12, knock: 13, lie: 14, hitGut: 15 };
// 200+: 주인공 공격 사이 동작(잽·관산권·횡월각·진악장 4장씩) / 졸개 반응(상·중·하단)과 새 공격, 300+: 연환 갈래(승룡·진천·관천·회선 4장씩). 시트가 없으면 아래 자세로 대신
const FALL_A = [4, 5, 5, 0, 4, 6, 6, 0, 8, 7, 7, 8, 4, 15, 15, 0], FALL_B = [8, 9, 9, 10, 10, 11, 8, 8, 4, 15, 15, 0, 8, 7, 7, 8];
const FALL_EA = [12, 12, 12, 7, 15, 15, 15, 7, 7, 7, 8, 8, 4, 5, 4, 5];
// 반대 방향으로 그려진 적 자세: 맞을 때(12)·뜰 때(9)·날아갈 때(13)는 모두, 휘청(7)과 공격(4·5)은 일부 시트만 → 그릴 때 뒤집는다
const MIRROR_ALL = new Set([9, 12, 13]), FRONT_DAZE = new Set(['spear', 'brute', 'thrower', 'boss']), MIRROR = { thug: [4, 5], danju: [4, 5], thrower: [4], bigak: [5] };
const mirrored = (sheet, i) => !/^hero|[MAB]$/.test(sheet) && (MIRROR_ALL.has(i) || (i === 7 && !FRONT_DAZE.has(sheet)) || (MIRROR[sheet] || []).includes(i));
let SPR = null;
// 색 바꾸기: CSS filter 문자열을 색 행렬로 바꿔 그림에 한 번만 입힌다(매 프레임 filter보다 빠르고 구형 아이폰에서도 보임)
const COLOR_OPS = {
  brightness: v => [v, 0, 0, 0, v, 0, 0, 0, v, 0],
  contrast: v => [v, 0, 0, 0, v, 0, 0, 0, v, 127.5 * (1 - v)],
  saturate: v => [0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v, 0],
  sepia: v => { const q = 1 - v; return [0.393 + 0.607 * q, 0.769 - 0.769 * q, 0.189 - 0.189 * q, 0.349 - 0.349 * q, 0.686 + 0.314 * q, 0.168 - 0.168 * q, 0.272 - 0.272 * q, 0.534 - 0.534 * q, 0.131 + 0.869 * q, 0]; },
  'hue-rotate': d => { const a = d * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); return [0.213 + c * 0.787 - n * 0.213, 0.715 - c * 0.715 - n * 0.715, 0.072 - c * 0.072 + n * 0.928, 0.213 - c * 0.213 + n * 0.143, 0.715 + c * 0.285 + n * 0.14, 0.072 - c * 0.072 - n * 0.283, 0.213 - c * 0.213 - n * 0.787, 0.715 - c * 0.715 + n * 0.715, 0.072 + c * 0.928 + n * 0.072, 0]; },
};
// 휴대폰은 메모리가 모자라거나 다른 앱에 다녀오면 캔버스를 비워 버리기도 한다. 비었는지 작게 줄여 확인한다
let PROBE = null;
function alive(c) {
  if (!(c instanceof HTMLCanvasElement)) return true; if (!c.width) return false;
  try { PROBE = PROBE || Object.assign(document.createElement('canvas'), { width: 16, height: 4 }); const x = PROBE.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 16, 4); x.drawImage(c, 0, 0, 16, 4); return x.getImageData(0, 0, 16, 4).data.some((v, k) => k % 4 === 3 && v > 0); } catch (e) { return true; }
}
const drop = c => { if (c instanceof HTMLCanvasElement) c.width = c.height = 0; };
function recolor(img, css) {
  try {
    const t = document.createElement('canvas'); t.width = img.width; t.height = img.height;
    const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const im = x.getImageData(0, 0, t.width, t.height), d = im.data, keepSkin = css.startsWith('cloth'), ops = [...css.matchAll(/([a-z-]+)\((-?[\d.]+)/g)].map(m => COLOR_OPS[m[1]](+m[2]));
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; let r = d[i], g = d[i + 1], b = d[i + 2];
      if (keepSkin && r > 95 && r > g * 1.18 && r - b > 38) continue;   // 살색은 그대로, 옷만 바꾼다
      for (const o of ops) { const nr = o[0] * r + o[1] * g + o[2] * b + o[9], ng = o[3] * r + o[4] * g + o[5] * b + o[9], nb = o[6] * r + o[7] * g + o[8] * b + o[9]; r = nr < 0 ? 0 : nr > 255 ? 255 : nr; g = ng < 0 ? 0 : ng > 255 ? 255 : ng; b = nb < 0 ? 0 : nb > 255 ? 255 : nb; }
      d[i] = r; d[i + 1] = g; d[i + 2] = b; }
    x.putImageData(im, 0, 0);
    const c = document.createElement('canvas'); c.width = t.width; c.height = t.height; c.getContext('2d').drawImage(t, 0, 0); t.width = t.height = 0; c.addEventListener('contextrestored', () => SPR.revive()); return alive(c) ? c : img;
  } catch (e) { return img; }
}
const MUTED = 'saturate(0.72) brightness(0.93)';   // 졸개 색을 가라앉혀 주인공이 먼저 보이게
const SKIN_MAX = 22;   // 색 다른 판은 이만큼만 만든다(한 장 약 3MB). 넘으면 원래 색으로 나온다
class Sprites {
  // meta: { 이름: { src, f: [[x,y,w,h,발x,발y,중심x,중심y] x16] } }
  constructor(meta) {
    this.meta = {}; this.src = {}; this.img = {}; this.wait = {}; this.mul = {}; this.skins = {};
    for (const [k, v] of Object.entries(meta)) { const key = k === 'heroMW' ? 'heroWM' : k; this.meta[key] = v.f; if (v.k) this.meta[key].k = v.k; this.src[key] = v.src; }
    const avg = (a, ids) => ids.reduce((t, i) => t + (a[i] ? a[i][3] : a[0][3]), 0) / ids.length;
    for (const k of Object.keys(this.meta)) {
      if (this.meta[k].k) this.mul[k] = this.meta[k].k;
      if (!k.endsWith('M')) continue;
      const base = k.slice(0, -1), M = this.meta[k];
      // 이동 시트 8장: 발이 모두 뜬 장면은 키 높이 기준으로 띄워 몸이 꺼지지 않게
      const r = M.slice(0, 8).filter(Boolean), hs = r.map(m => m[3]).sort((a, b) => a - b), med = hs[hs.length >> 1];
      r.forEach(m => { m[5] += Math.max(0, med - m[3]); });
      const ref = this.meta[base] || this.meta[base.replace('W', '')];
      if (ref) this.mul[k] = avg(ref, [1, 2, 3]) / avg(M, [0, 1, 2, 3, 4, 5, 6, 7]);
    }
    if (this.meta.heroW && this.meta.hero) this.mul.heroW = avg(this.meta.hero, [0, 1, 2, 3]) / avg(this.meta.heroW, [0, 1, 2, 3]);
  }
  ready(sheet) { return !!(this.meta[sheet] && this.img[sheet]); }
  has(sheet) { return this.ready(sheet); }
  ensure(list) {
    return Promise.all([...new Set(list)].filter(n => this.src[n]).map(n => this.img[n] ? null : (this.wait[n] = this.wait[n] || load('img/' + this.src[n]).then(im => { delete this.wait[n]; if (im) this.img[n] = this.common(n) ? recolor(im, MUTED) : im; }))));
  }
  common(n) { const b = n.replace(/[MA]$/, ''); return Object.values(KINDS).some(K => K.sheet === b && !K.boss); }
  // 같은 그림의 색 다른 판(졸개 변형·정예·중간 보스). 장이 바뀌면 비운다
  skin(sheet, css) { const k = sheet + '|' + css; if (!this.skins[k] && this.img[sheet] && Object.keys(this.skins).length < SKIN_MAX) { const c = recolor(this.img[sheet], css); if (c !== this.img[sheet]) this.skins[k] = c; } return this.skins[k]; }
  bake(sheet, css) { this.skin(sheet, css); this.skin(sheet + 'M', css); this.skin(sheet + 'A', css); }
  clearSkins() { Object.values(this.skins).forEach(drop); this.skins = {}; }
  // 이번 장에 안 쓰는 그림은 놓아 준다(메모리)
  keepOnly(list) { const K = new Set(list); for (const n of Object.keys(this.img)) if (!K.has(n) && !n.startsWith('hero')) { drop(this.img[n]); delete this.img[n]; } }
  // 비어 버린 그림을 찾아 다시 받는다
  revive() { for (const k of Object.keys(this.skins)) if (!alive(this.skins[k])) delete this.skins[k]; const lost = Object.keys(this.img).filter(n => !alive(this.img[n])); for (const n of lost) delete this.img[n]; return this.ensure(lost); }
  // 싸우는 중에도 화면에 있는 적의 그림을 1초에 하나씩 살핀다. 하나라도 비었으면 모두 확인해 되살린다
  watch(actors, dt) {
    if ((this.eyeT = (this.eyeT || 0) + dt) < 1 || !actors.length) return; this.eyeT = 0; const a = actors[this.eye = ((this.eye || 0) + 1) % actors.length], n = this.res(a.sheet, a.pose())[0], c = (a.tint && this.skins[n + '|' + a.tint]) || this.img[n];
    if (c && !alive(c)) this.revive();
  }
  // 그릴 그림이 없을 때: 3초에 한 번 다시 받는다
  miss(n) { const t = performance.now(); if (!this.src[n] || t < ((this.missT = this.missT || {})[n] || 0)) return; this.missT[n] = t + 3000; this.ensure([n]); }
  res(sheet, i) {
    if (i >= 200) { const k = i >= 300 ? 'B' : 'A', n = i % 100; if (this.ready(sheet + k)) return [sheet + k, n]; const hero = sheet.startsWith('hero'); return [sheet, (hero ? (k === 'B' ? FALL_B : FALL_A) : FALL_EA)[n]]; }
    if (i >= 100) return this.ready(sheet + 'M') ? [sheet + 'M', i - 100] : [sheet, (sheet.startsWith('hero') ? FALLBACK_M : FALLBACK_EM)[i - 100]]; return [sheet, i]; }
  dims(sheet, i) { [sheet, i] = this.res(sheet, i); const k = this.mul[sheet] || 1, F = this.meta[sheet] || this.meta.thug, m = F[i] || F[0]; return { w: m[2] * k, h: m[3] * k, fx: m[4] * k, fy: m[5] * k, cx: m[6] * k, cy: m[7] * k }; }
  // pivot: 'foot' 발바닥 / 'center' 몸 가운데. native: 그림이 보는 방향(주인공 1, 적 -1)
  draw(sheet, i, x, y, face, s, o = {}) {
    [sheet, i] = this.res(sheet, i); if (!this.img[sheet]) { this.miss(sheet); if (o.stand && this.img[o.stand]) { [sheet, i] = this.res(o.stand, i % 100 < 16 ? i % 100 : 0); o = { ...o, skin: undefined }; } } s *= this.mul[sheet] || 1;
    const F = this.meta[sheet], m = F && (F[i] || F[0]), img = (o.skin && this.skin(sheet, o.skin)) || this.img[sheet]; if (!m || !img) return;
    const [sx, sy, sw, sh, fx, fy, cx, cy] = m, flip = face * (o.native || 1) * (mirrored(sheet, i) ? -1 : 1);
    ctx.save(); ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha; ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(flip * s * (o.sx || 1), s * (o.sy || 1));
    if (o.filter) ctx.filter = o.filter;
    const px = o.pivot === 'center' ? cx : fx, py = o.pivot === 'center' ? cy : fy;
    ctx.drawImage(img, sx, sy, sw, sh, -px, -py, sw, sh);
    ctx.restore();
  }
}
// 웹 주소로 열 때는 판 번호를 붙여, 휴대폰에 남은 옛 파일 대신 새 파일을 받게 한다
const BUILD = '12.23-다', fresh = src => /github\.io$/.test(location.hostname) ? src + '?v=' + encodeURIComponent(BUILD) : src;
// 휴대폰은 통신이 잠깐 끊겨 그림 한 장이 빠질 수 있다. 네 번까지 다시 받고, 15초 동안 답이 없어도 다시 받는다
const loadOnce = src => new Promise(ok => { const i = new Image(), t = setTimeout(() => { i.onload = i.onerror = null; i.src = ''; ok(null); }, 15000); i.onload = () => { clearTimeout(t); ok(i); }; i.onerror = () => { clearTimeout(t); ok(null); }; i.src = src; });
const load = async src => { const u = fresh(src); for (let k = 0; k < 4; k++) { const im = await loadOnce(k ? u + (u.includes('?') ? '&' : '?') + 'r=' + k : u); if (im) return im; await new Promise(r => setTimeout(r, [300, 900, 2200, 0][k])); } return null; };

// ================= 질감 =================
let PAPER_FX = null;
function initTextures() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  for (let i = 0; i < 2600; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(90,70,40,0.06)' : 'rgba(255,250,235,0.07)'; x.fillRect(Math.random() * W, Math.random() * H, rnd(1, 3), rnd(1, 2)); }
  const g = x.createRadialGradient(W / 2, H * 0.55, H * 0.45, W / 2, H * 0.55, W * 0.72); g.addColorStop(0, 'rgba(60,40,20,0)'); g.addColorStop(1, 'rgba(60,40,20,0.26)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  PAPER_FX = c;
}

// ================= 전체 화면 =================
let fsTried = false;
function tryFullscreen() {
  if (fsTried) return; fsTried = true;
  if (!matchMedia('(pointer:coarse)').matches) return;
  try { const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen; if (rq && !document.fullscreenElement) { const r = rq.call(el, { navigationUI: 'hide' }); if (r && r.then) r.then(() => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} setTimeout(fit, 300); }).catch(() => {}); } } catch (e) {}
}
// ================= 소리 =================
// 효과음과 배경음악은 모두 코드로 합성한다(파일 없음). 효과음·음악 음량은 설정에서 따로 끈다
// 곡 길이(초). 파일 앞뒤에 0.4초씩 겹쳐 두어, 그 안쪽을 돌리면 이음매 없이 반복된다
const SONGS = { title: 91.42856, inn: 101.05263, boss: 98.82353 };
// 배경음악: 필요한 곡만 받아 두고, 장면이 바뀌면 부드럽게 겹쳐 넘긴다
class Music {
  #ac; #out; #bufs = {}; #wait = {}; #now = null; #used = [];
  constructor(ac, out) { this.#ac = ac; this.#out = out; }
  #load(n) { return this.#wait[n] = this.#wait[n] || fetch(fresh('audio/' + n + '.mp3')).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => this.#ac.decodeAudioData(b, ok, no))).then(b => { this.#bufs[n] = b; }).catch(() => { setTimeout(() => { delete this.#wait[n]; }, 8000); }); }
  // 지금 틀 곡과 크기. 곡이 아직 없으면 앞 곡을 두고 받은 뒤 바꾼다. 메모리를 아끼려고 최근 두 곡만 쥐고 있는다
  play(n, vol) {
    const t = this.#ac.currentTime, cur = this.#now; if (cur && cur.n === n) { if (cur.vol !== vol) { cur.vol = vol; cur.g.gain.cancelScheduledValues(t); cur.g.gain.setTargetAtTime(vol, t, 0.25); } return; }
    const buf = this.#bufs[n]; if (!buf) { this.#load(n); return; }
    const src = this.#ac.createBufferSource(), g = this.#ac.createGain(); src.buffer = buf; src.loop = true; src.loopStart = 0.4; src.loopEnd = Math.min(buf.duration, 0.4 + SONGS[n]); g.gain.setValueAtTime(0.0001, t); g.gain.setTargetAtTime(vol, t, cur ? 0.35 : 0.6); src.connect(g).connect(this.#out); src.start(t, 0.4);
    if (cur) { cur.g.gain.cancelScheduledValues(t); cur.g.gain.setTargetAtTime(0, t, 0.35); cur.src.stop(t + 2.2); } this.#now = { n, src, g, vol };
    this.#used = [n, ...this.#used.filter(q => q !== n)]; for (const old of this.#used.splice(2)) { delete this.#bufs[old]; delete this.#wait[old]; }
  }
}
// 효과음: 북·목탁·지터·붓 스치는 소리를 실제 악기로 녹음한 한 파일(sfx.wav)에서 [시작, 길이]만큼 잘라 쓴다
const SFX = {"light":[[0.0,0.2],[0.21,0.2],[0.42,0.2],[0.63,0.2]],"mid":[[0.84,0.3],[1.15,0.3],[1.46,0.3]],"heavy":[[1.77,0.6],[2.38,0.6]],"guard":[[2.99,0.24],[3.24,0.24]],"swish":[[3.49,0.2],[3.7,0.2],[3.91,0.2]],"swishbig":[[4.12,0.34]],"dodge":[[4.47,0.28]],"jump":[[4.76,0.22]],"step1":[[4.99,0.75]],"step2":[[5.75,0.75]],"step3":[[6.51,0.75]],"step4":[[7.27,0.75]],"step5":[[8.03,0.75]],"step6":[[8.79,0.75]],"step7":[[9.55,0.75]],"step8":[[10.31,0.75]],"step9":[[11.07,0.75]],"flourish":[[11.83,2.0]],"tear":[[13.84,0.75]],"confirm":[[14.6,0.6]],"deny":[[15.21,0.24]],"ready":[[15.46,0.12]],"menace":[[15.59,0.7]],"tick":[[16.3,0.05],[16.36,0.05]],"pickup":[[16.42,0.6]],"cue":[[17.03,0.16]],"bark":[[17.2,0.34]]};
class Sound {
  #ac = null; #sfx = null; #bgm = null; #timer = 0; #music = null; #kit = null; #last = {}; #turn = 0;
  opt = { sfx: true, bgm: true };
  unlock() {
    if (!this.#ac) { try { const ac = new (window.AudioContext || window.webkitAudioContext)(); this.#ac = ac; this.#sfx = ac.createGain(); this.#bgm = ac.createGain(); this.#sfx.connect(ac.destination); this.#bgm.connect(ac.destination); this.apply(); this.#music = new Music(ac, this.#bgm); this.#timer = setInterval(() => this.#tick(), 200);
      fetch(fresh('audio/sfx.wav')).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(b => { this.#kit = b; }).catch(() => {}); } catch (e) {} }
    if (this.#ac && this.#ac.state === 'suspended' && !document.hidden) this.#ac.resume();
  }
  setOpt(o) { this.opt = o; this.apply(); }
  apply() { if (!this.#ac) return; this.#sfx.gain.value = this.opt.sfx ? 0.6 : 0; this.#bgm.gain.value = this.opt.bgm ? 1 : 0; }
  suspend() { if (this.#ac && this.#ac.state === 'running') this.#ac.suspend(); }
  resume() { if (this.#ac && this.#ac.state === 'suspended') this.#ac.resume(); }
  // 같은 소리는 gap 초 안에 겹쳐 내지 않고, 녹음 여러 벌을 돌려 가며 높이를 조금씩 바꿔 기계처럼 들리지 않게 한다
  #play(id, vol = 1, gap = 0.045, wobble = 0.05) {
    if (!this.#kit || !this.opt.sfx) return; const t = this.#ac.currentTime; if (t - (this.#last[id] || -1) < gap) return; this.#last[id] = t;
    const L = SFX[id], [at, len] = L[this.#turn++ % L.length], src = this.#ac.createBufferSource(), g = this.#ac.createGain(); src.buffer = this.#kit; src.playbackRate.value = 1 + rnd(-wobble, wobble); g.gain.value = vol; src.connect(g).connect(this.#sfx); src.start(t, at, len);
  }
  hit(p) { if (p >= 0.85) this.#play('heavy', 1, 0.09); else if (p >= 0.45) this.#play('mid', 0.75 + p * 0.3); else this.#play('light', 0.8 + p * 0.4); }
  block() { this.#play('guard'); }
  whoosh(p = 0.4) { if (p >= 0.8) this.#play('swishbig'); else this.#play('swish', 0.6 + p * 0.5); }
  dodge() { this.#play('dodge'); }
  jump() { this.#play('jump'); }
  step(n) { this.#play('step' + n, 1, 0.03, 0); }
  flourish() { this.#play('flourish', 1, 0.5, 0); }
  tear() { this.#play('tear', 1, 0.2); }
  gong() { this.#play('confirm', 1, 0.1, 0); }
  deny() { this.#play('deny', 1, 0.15); }
  warn() { this.#play('ready', 1, 0.25); }
  bossWarn() { this.#play('menace', 1, 0.6); }
  tick() { this.#play('tick'); }
  cue() { this.#play('cue', 1, 0.1, 0); }
  pickup() { this.#play('pickup', 1, 0.09, 0.02); }
  bark() { this.#play('bark'); }
  #tick() { const ac = this.#ac; if (!ac || ac.state !== 'running' || !game || !this.opt.bgm) return; const [song, vol] = game.song(); this.#music.play(song, vol); }
}
const sound = new Sound();
// 플랫폼 차이(진동·순위표 등)는 여기 한 곳에서만 처리한다. 토스·스토어 연동 시 이 객체만 바꾼다
const platform = {
  vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} },
  // 보상형 광고: 토스·스토어에 올릴 때 window.__rewardAd(끝까지 봤으면 true 를 주는 Promise)만 이어 붙인다
  get hasAds() { return typeof window.__rewardAd === 'function'; },
  rewardAd() { return window.__rewardAd().catch(() => false); },
  submitScore(score) { try { if (window.__submitScore) window.__submitScore(score); } catch (e) {} },
};

// ================= 측정 =================
// 화면 속도(느린 5% 구간), 누른 뒤 화면에 나올 때까지의 시간, 연환 성공률. 멈춤·설정 화면 아래에 보여 준다
class Meter {
  #ms = new Float32Array(1800); #n = 0; #down = 0; #lat = []; #try = 0; #ok = 0;
  frame(ms) { if (ms < 250) this.#ms[this.#n++ % 1800] = ms; }
  press() { this.#down = this.#down || performance.now(); }
  shown() { if (!this.#down) return; this.#lat.push(performance.now() - this.#down); if (this.#lat.length > 60) this.#lat.shift(); this.#down = 0; }
  yeonhwan(ok) { this.#try++; if (ok) this.#ok++; }
  report() {
    const n = Math.min(this.#n, 1800), a = Array.from(this.#ms.slice(0, n)).sort((x, y) => x - y), L = this.#lat;
    return { n, p95: n ? a[Math.floor((n - 1) * 0.95)] : 0, fps: n ? 1000 * n / a.reduce((t, v) => t + v, 0) : 0, lat: L.length ? L.reduce((t, v) => t + v, 0) / L.length : 0, tried: this.#try, ok: this.#ok };
  }
  get line() { const r = this.report(); return r.n < 60 ? '' : `측정 · 초당 ${Math.round(r.fps)}장 (느린 구간 ${r.p95.toFixed(0)}ms) · 누름 반응 ${r.lat.toFixed(0)}ms` + (r.tried ? ` · 연환 성공 ${r.ok}/${r.tried}` : ''); }
}
const meter = new Meter();

// ================= 입력 =================
const STICK = 52;
class Input {
  constructor() {
    this.move = { x: 0, y: 0 }; this.events = []; this.holding = false; this.holdT = 0; this.stick = null; this.pad = null; this.keys = {};
    const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; };
    cv.addEventListener('pointerdown', e => {
      sound.unlock(); tryFullscreen(); const p = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      if (game.mode !== 'play') { game.click(p); return; }
      if (Math.hypot(p.x - (W - 44), p.y - 30) < 30) { game.pause(); e.preventDefault(); return; }
      if (game.tut && game.tut.skipHit(p)) { game.tut.finish(); return; }
      if (game.cut) { game.cut.t = Math.max(game.cut.t, 0.95); return; }
      const pad = PADS.find(b => b.on() && Math.hypot(p.x - (W - b.dx), p.y - (H - b.dy)) < b.r + 7); if (pad) { this.events.push(pad.send()); pad.lit = 0.15; e.preventDefault(); return; }
      if (p.x < W * 0.45 && !this.stick) this.stick = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
      else if (!this.pad) { this.pad = { id: e.pointerId, ox: p.x, oy: p.y, swiped: false }; this.press(); }
      e.preventDefault();
    });
    cv.addEventListener('pointermove', e => {
      const p = pt(e);
      if (this.stick && e.pointerId === this.stick.id) { this.stick.x = p.x; this.stick.y = p.y; }
      if (this.pad && e.pointerId === this.pad.id && !this.pad.swiped) {
        const dx = p.x - this.pad.ox, dy = p.y - this.pad.oy;
        if (Math.hypot(dx, dy) > 30) { this.pad.swiped = true; this.holding = false; this.events.push(Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : (dx * game.hero.face > 0 ? 'fwd' : 'back')); }
      }
    });
    const end = e => {
      if (this.stick && e.pointerId === this.stick.id) this.stick = null;
      if (this.pad && e.pointerId === this.pad.id) { if (!this.pad.swiped) this.lift(); this.pad = null; this.holding = false; }
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    addEventListener('keydown', e => {
      if (e.repeat) return; sound.unlock(); this.keys[e.code] = true;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (e.code === 'Escape' || e.code === 'KeyP') { game.togglePause(); return; }
      if (game.mode !== 'play') { if (['Enter', 'Space', 'KeyJ', 'KeyX', 'Digit1', 'Digit2', 'Digit3'].includes(e.code)) game.key(e.code); return; }
      if (e.code === 'KeyJ') { this.press(); this.kb = true; }
      if (e.code === 'Space' || e.code === 'KeyX') this.events.push('jump');
      const map = { KeyK: 'up', KeyL: 'back', KeyU: 'fwd', KeyI: 'down', KeyO: { hold: 1 } }; if (e.code === 'KeyO') this.events.push(hotNow() && game.hero.yh >= 3 ? 'close' : map.KeyO); else if (map[e.code]) this.events.push(map[e.code]);
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; if (e.code === 'KeyJ' && this.kb) { this.lift(); this.holding = false; this.kb = false; } });
    addEventListener('blur', () => { this.keys = {}; });
  }
  update(dt) {
    if (this.holding) this.holdT += dt; for (const b of PADS) b.lit = Math.max(0, b.lit - dt);
    let x = 0, y = 0; const k = this.keys;
    if (k.ArrowLeft || k.KeyA) x -= 1; if (k.ArrowRight || k.KeyD) x += 1; if (k.ArrowUp || k.KeyW) y -= 1; if (k.ArrowDown || k.KeyS) y += 1;
    if (this.stick) { const dx = this.stick.x - this.stick.ox, dy = this.stick.y - this.stick.oy, m = Math.hypot(dx, dy); if (m > (this.stick.on ? 9 : 14)) { this.stick.on = true; x = dx / m; y = dy / m; if (Math.abs(y) < 0.26) { y = 0; x = Math.sign(x); } if (m > STICK) { this.stick.ox += dx * (1 - STICK / m); this.stick.oy += dy * (1 - STICK / m); } } else this.stick.on = false; }
    const m = Math.hypot(x, y); this.move = m > 1 ? { x: x / m, y: y / m } : { x, y };
  }
  // 누르는 순간 바로 친다(손을 뗄 때까지 기다리지 않음). 이어서 밀면 그 기술로 바뀌고, 0.22초 넘게 누르면 뗄 때 모아치기
  press() { this.holding = true; this.holdT = 0; this.events.push('tap'); meter.press(); }
  lift() { if (this.holdT >= 0.22) this.events.push({ hold: this.holdT }); }
  take() { const e = this.events; this.events = []; return e; }
}

// ================= 비급 =================
// 공격 버튼을 둘러싼 기술 버튼. 피시의 K·U·L·I 를 손가락으로 누르는 자리이고, 연환의 '지금!' 순간에는 같은 자리가 네 갈래로 바뀐다
const hotNow = () => { const b = game.hero.breath; return !!b && b.t >= b.dur - b.win; };
const skillsOn = () => game.meta.opt.pad && (!game.inn || !!game.tut), branchName = d => (game.artOf(d) || { name: BRANCH[d][1] }).name;
const PADS = [
  { id: 'down', dx: 228, dy: 66, r: 40, lit: 0, on: () => true, send: () => hotNow() && skillsOn() ? 'down' : 'jump', label: () => hotNow() && skillsOn() ? branchName('down') : '점프' },
  { id: 'back', dx: 234, dy: 158, r: 36, lit: 0, on: skillsOn, send: () => 'back', label: () => hotNow() ? branchName('back') : '회피' },
  { id: 'up', dx: 172, dy: 230, r: 36, lit: 0, on: skillsOn, send: () => game.hero.air ? 'down' : 'up', label: () => hotNow() ? branchName('up') : game.hero.air ? '찍기' : '띄우기' },
  { id: 'fwd', dx: 82, dy: 246, r: 36, lit: 0, on: skillsOn, send: () => 'fwd', label: () => hotNow() ? branchName('fwd') : '돌진' },
  { id: 'super', dx: 268, dy: 246, r: 40, lit: 0, gold: true, on: () => skillsOn() && (hotNow() ? game.hero.yh >= 3 : game.hero.gauge >= 100), send: () => hotNow() ? 'close' : { hold: 1 }, label: () => hotNow() ? '맺음' : '붕계' },
];
fit();
const BIGUP = [
  { id: 'chain', name: '연쇄파경', desc: '날아간 적이 부딪힐 때 충격파가 터진다' },
  { id: 'rebound', name: '반천결', desc: '벽에 박힌 적이 내 쪽으로 튕겨 돌아온다' },
  { id: 'float', name: '체운심법', desc: '띄운 적이 천천히 떨어진다 (공중 콤보 연장)' },
  { id: 'quake', name: '천근낙', desc: '낙천각 착지 때 주변 적까지 띄운다' },
  { id: 'returnwave', name: '회류장', desc: '파계장 충격파가 끝에서 되돌아온다' },
  { id: 'pierce', name: '관통경', desc: '날아간 적이 부딪혀도 속도를 잃지 않는다' },
  { id: 'shadow', name: '묵영보', desc: '무영보 잔상이 늦게 한 번 더 친다' },
  { id: 'onestroke', name: '일획파계', desc: '칸을 찢을 때마다 기가 절반 찬다' },
  { id: 'stack', name: '중첩권', desc: '4연타를 끝까지 치면 진악장이 두 배로 커진다' },
  { id: 'counter', name: '역류경', desc: '저스트 회피 후 다음 일격이 적의 방어를 부순다' },
  { id: 'stride', name: '축지결', desc: '추풍보가 멀리 나가고 띄운 적에게 따라붙는다' },
  { id: 'vital', name: '혈맥환원', desc: '적을 쓰러뜨릴 때마다 체력을 조금 회복한다' },
];

// ================= 주인공 무공 표 =================
// pre: 준비 자세와 시간, pose: 타격 자세, act: 판정 [시작, 끝], len: 전체, lunge: 앞으로 나가는 속도(처음 0.18초)
const MOVES = {
  jab:    { low: 0, frames: [[200, 0.018], [201, 0.042], [HP.jab, 0.09], [202, 0.14], [203, 9]], breath: true, name: '쇄풍권', pre: [HP.wind, 0.03], pose: HP.jab,   act: [0.04, 0.12], len: 0.22, lunge: 150, range: 128, dmg: 4, kind: 'light', kb: 80, stop: 45, sfx: '퍽', p: 0.3, next: 'cross', arc: 1 },
  cross:  { low: 0, frames: [[204, 0.03], [205, 0.062], [HP.cross, 0.11], [206, 0.175], [207, 9]], breath: true, name: '관산권', pre: [HP.wind, 0.05], pose: HP.cross, act: [0.06, 0.15], len: 0.27, lunge: 210, range: 140, dmg: 5, kind: 'light', kb: 100, stop: 55, sfx: '팍', p: 0.4, next: 'kick', arc: 1 },
  kick:   { low: 1, frames: [[208, 0.045], [209, 0.075], [HP.kick, 0.15], [210, 0.23], [211, 9]], breath: true, name: '횡월각', pre: [HP.crouch, 0.06], pose: HP.kick, act: [0.07, 0.2], len: 0.36, lunge: 110, range: 158, dmg: 7, kind: 'light', kb: 160, stop: 65, sfx: '퍼억', p: 0.55, multi: true, next: 'palm', arc: 2 },
  palm:   { frames: [[212, 0.075], [213, 0.122], [HP.palm, 0.2], [214, 0.31], [215, 9]], breath: true, name: '진악장', pre: [HP.wind, 0.11], pose: HP.palm,  act: [0.12, 0.24], len: 0.46, lunge: 360, range: 150, dmg: 10, kind: 'blast', vx: 700, vy: 280, stop: 65, sfx: '콰앙', p: 1, multi: true, arc: 3 },
  charge: { frames: [[212, 0.18], [213, 0.215], [HP.palm, 0.3], [214, 0.46], [215, 9]], breath: true, name: '파계장', pre: [HP.crouch, 0.2], pose: HP.palm, act: [0.21, 0.34], len: 0.62, lunge: 520, range: 175, dmg: 16, kind: 'blast', vx: 1050, vy: 310, stop: 90, sfx: '파계장', p: 1, multi: true, wave: true, guardBreak: true, arc: 3 },
  upper:  { breath: true, name: '승천권', pre: [HP.crouch, 0.08], pose: HP.upper, act: [0.08, 0.2], len: 0.42, lunge: 90, range: 120, dmg: 7, kind: 'launch', vx: 30, vy: 800, stop: 65, sfx: '승천', p: 0.85, multi: true, guardBreak: true, launch: true, arc: 4 },
  airA:   { name: '연운격', pre: [HP.tuck, 0.04], pose: HP.airkick, act: [0.05, 0.15], len: 0.26, lunge: 200, range: 140, dmg: 4, kind: 'juggle', vx: 120, vy: 600, stop: 55, sfx: '팍', p: 0.45, air: true, arc: 2 },
  airB:   { name: '연운격', pre: [HP.tuck, 0.04], pose: HP.kick, rot: -0.35, act: [0.05, 0.16], len: 0.28, lunge: 180, range: 150, dmg: 5, kind: 'juggle', vx: 160, vy: 640, stop: 60, sfx: '퍽', p: 0.5, air: true, arc: 2 },
  spike:  { name: '낙천각', pre: [MP.apex, 0.07], pose: MP.dive, rot: 0.15, act: [0.08, 0.24], len: 0.4, lunge: 120, range: 140, dmg: 9, kind: 'spike', vx: 140, vy: -1200, stop: 65, sfx: '쿠웅', p: 0.95, air: true, guardBreak: true, arc: 5 },
  // 연환 갈래: 신호가 왔을 때 밀면 방향에 따라 갈라진다
  y_up:   { frames: [[300, 0.05], [301, 0.1], [302, 0.3], [303, 9]], breath: true, airBreath: true, name: '승룡추', pre: [HP.crouch, 0.05], pose: HP.upper, act: [0.06, 0.2], len: 0.44, lunge: 120, range: 130, dmg: 8, kind: 'launch', vx: 20, vy: 800, stop: 0, sfx: '퍼억', p: 0.8, multi: true, guardBreak: true, launch: true, arc: 4 },
  y_down: { frames: [[304, 0.07], [305, 0.13], [306, 0.32], [307, 9]], breath: true, name: '진천각', pre: [HP.tuck, 0.1], pose: HP.crouch, act: [0.13, 0.24], len: 0.5, lunge: 0, range: 0, around: 185, dmg: 10, kind: 'launch', vx: 60, vy: 430, stop: 0, sfx: '쿠웅', p: 0.95, multi: true, guardBreak: true, quake: true },
  y_fwd:  { low: 1, frames: [[308, 0.05], [309, 0.15], [310, 0.27], [311, 9]], breath: true, name: '관천보', pre: [HP.wind, 0.05], pose: MP.dash, act: [0.05, 0.27], len: 0.42, lunge: 0, rush: 1250, range: 95, dmg: 9, kind: 'light', kb: 130, stop: 0, sfx: '파팍', p: 0.7, multi: true, guardBreak: true, arc: 3 },
  y_back: { frames: [[312, 0.06], [313, 0.11], [314, 0.26], [315, 9]], breath: true, name: '회선각', pre: [HP.crouch, 0.06], pose: HP.kick, act: [0.1, 0.24], len: 0.46, lunge: 0, range: 0, around: 150, away: true, dmg: 8, kind: 'blast', vx: 560, vy: 260, stop: 0, sfx: '퍽', p: 0.75, multi: true, arc: 2 },
  dash:   { low: 1, breath: true, name: '추풍보', pre: null, pose: MP.dash, act: [0.04, 0.24], len: 0.32, lunge: 0, range: 90, dmg: 4, kind: 'light', kb: 180, stop: 45, sfx: '탁', p: 0.4, multi: true },
};

// 공격 종류별 성질(타입 비교 대신 표를 본다)
const ATK_KIND = {
  light:  { light: true, blockable: true },
  juggle: { blockable: true },
  blast:  { blast: true },
  spike:  { spike: true },
  launch: {},
};
// 공격 동작과 그때의 이동 빠르기. 1 이 원래 속도이고 작을수록 묵직하다. GLIDE 는 다음 적에게 미끄러져 가는 시간(초)
const PACE = 0.84, GLIDE = 0.15;
// ================= 연환 =================
// 타격 직후 먹 고리가 붉어질 때 누르면, 한 호흡에 다음 적에게 날아가 이어 친다. 끊기지 않고 아홉 번이면 구천묵화
const BREATH_WIN = 0.18;
const YH = [
  { n: '일보', move: 'jab', mul: 1.2 }, { n: '쌍영', move: 'cross', mul: 1.3 }, { n: '삼첩랑', move: 'kick', mul: 1.4 },
  { n: '사방풍', move: 'palm', mul: 1.5 }, { n: '오행류', move: 'cross', mul: 1.6 }, { n: '육합단', move: 'kick', mul: 1.7 },
  { n: '칠성보', move: 'jab', mul: 1.8 }, { n: '팔황붕', move: 'palm', mul: 2.0 }, { n: '구천묵화', move: 'charge', mul: 2.6 },
];
// 연환을 시작할 때마다 세 벌 가운데 다음 벌로 바뀐다. flank: 그 걸음에는 적의 등 뒤로 돌아 들어간다
const FORMS = [
  { n: '묵룡', steps: YH, flank: [] },
  { n: '운보', flank: [2, 4, 6, 8], steps: [{ n: '유영', move: 'cross', mul: 1.2 }, { n: '배월', move: 'upper', mul: 1.3 }, { n: '운수', move: 'jab', mul: 1.4 }, { n: '천엽', move: 'kick', mul: 1.5 }, { n: '비성', move: 'dash', mul: 1.6 }, { n: '망월', move: 'upper', mul: 1.7 }, { n: '낙화', move: 'cross', mul: 1.8 }, { n: '회운', move: 'kick', mul: 2.0 }, YH[8]] },
  { n: '철산', flank: [5], steps: [{ n: '개산', move: 'palm', mul: 1.2 }, { n: '단악', move: 'kick', mul: 1.3 }, { n: '붕석', move: 'palm', mul: 1.4 }, { n: '충천', move: 'upper', mul: 1.5 }, { n: '관암', move: 'dash', mul: 1.6 }, { n: '진산', move: 'palm', mul: 1.7 }, { n: '파석', move: 'cross', mul: 1.8 }, { n: '추악', move: 'kick', mul: 2.0 }, YH[8]] },
];
// 아홉째 식은 그 연환에서 가장 많이 쓴 갈래를 따라 바뀐다. 네 갈래를 모두 섞으면 사방묵천
const FINALES = {
  none: { n: '구천묵화', d: '한 획에 매화가 핀다', go: (g, h) => { g.fx.paint('plum', W / 2, h.y - 150, 980, 'right'); g.fx.petals(26, ['#a5443a', '#b8645a', '#c08a78']); [0.12, 0.34].forEach((t, i) => g.fx.later(t, () => g.sweep(h, 15, e => ({ kind: i ? 'blast' : 'light', kb: 30, vx: Math.sign(e.x - h.x || 1) * 480, vy: 460 })))); } },
  up: { n: '승천묵룡', d: '묵룡이 적을 물고 솟는다', go: (g, h) => {
    h.attack('upper'); g.fx.paint('dragon', clamp(h.x - g.cam + h.homeFace * 190, 170, W - 190), h.y + 26, 226, 'up'); g.fx.petals(16, ['#b08d4a', '#8d8778']); g.fx.later(0.1, () => g.sweep(h, 10, () => ({ kind: 'launch', vx: 0, vy: 980 })));
    g.fx.later(0.68, () => { g.shake(6); g.sweep(h, 24, () => ({ kind: 'spike', vx: 0, vy: -1400, sfx: '쿵' })); g.fx.groundWave(h.x, h.y, 300); }); } },
  down: { n: '지붕천열', d: '땅에서 봉우리가 솟는다', go: (g, h) => {
    h.attack('y_down'); g.fx.paint('peaks', W / 2, h.y + 16, 800, 'grow'); g.fx.petals(12, ['#5a5348', '#8d8778', '#a5443a']); [170, 330, 560].forEach((r, i) => g.fx.later(0.08 + i * 0.2, () => { g.shake(4); sound.hit(0.7); g.fx.groundWave(h.x, h.y, r); g.sweep(h, 12, () => ({ kind: 'launch', vx: 0, vy: 420 + i * 120, sfx: '쿠웅' }), r); })); } },
  fwd: { n: '관천일섬', d: '학이 화면을 꿰뚫는다', go: (g, h) => {
    g.fx.paint('crane', W / 2, h.y - 86, 1000, h.homeFace > 0 ? 'right' : 'left', h.homeFace); g.fx.petals(12, ['#8d8778', '#a5443a', '#b08d4a']);
    [0, 0.24, 0.48].forEach((t, i) => g.fx.later(t, () => { const dir = i % 2 ? -h.homeFace : h.homeFace; h.pierce(dir, g.cam + (dir > 0 ? W - 130 : 130)); g.sweep(h, 13, () => ({ kind: i < 2 ? 'light' : 'blast', kb: 40, vx: dir * 520, vy: 320, sfx: '파팍' })); })); } },
  back: { n: '회천묵류', d: '물결이 끌어모아 터진다', go: (g, h) => {
    g.fx.paint('swirl', clamp(h.x - g.cam, 330, W - 330), h.y - 24, 860, 'spread'); g.fx.petals(14, ['#5d7482', '#8d9aa0', '#a5443a']);
    [0, 0.16, 0.32].forEach(t => g.fx.later(t, () => { h.turn(); h.attack('y_back'); g.sweep(h, 7, e => ({ kind: 'blast', pull: true, vx: Math.min(620, Math.abs(e.x - h.x) * 2.2), vy: 200, sfx: '휘익' })); }));
    g.fx.later(0.7, () => { g.shake(6); g.fx.groundWave(h.x, h.y, 260); g.sweep(h, 22, () => ({ kind: 'blast', away: true, vx: 400, vy: 500, sfx: '콰앙' })); }); } },
  all: { n: '사방묵천', d: '네 갈래가 하나의 원이 된다', go: (g, h) => {
    g.fx.paint('ring', W / 2, h.y - 118, 560, 'circle'); g.fx.petals(34, ['#a5443a', '#b08d4a', '#5d7482', '#8d8778']);
    [['upper', 0], ['y_back', 0.15], ['y_down', 0.3], ['dash', 0.45]].forEach(([mv, t], i) => g.fx.later(t, () => { h.turn(); h.attack(mv); g.sweep(h, 9, () => ({ kind: 'light', kb: 30, sfx: pick(['퍽', '팍']) }), 360 + i * 80); }));
    g.fx.later(0.75, () => { g.shake(7); g.fx.groundWave(h.x, h.y, 420); g.sweep(h, 30, () => ({ kind: 'blast', away: true, vx: 440, vy: 600, sfx: '묵' })); }); } },
};
// 쓸수록 오르는 숙련도 1~10성. 위력은 성마다 5%, 3성 닿는 넓이, 6성 한 번 더 울리는 여파, 10성 여파가 적을 비틀거리게 한다
const STAR_AT = [0, 8, 20, 38, 62, 92, 130, 175, 230, 300], starOf = xp => { let n = 1; while (n < 10 && xp >= STAR_AT[n]) n++; return n; };
// 넘기면 실패하는 외전 조건
const LIMITS = { time: { used: c => c.t, title: '늦었다' }, nohit: { used: c => c.hits, title: '너무 많이 맞았다' } };
const NUM = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
// ================= 공통 인물 =================
class Actor {
  constructor(sheet, x, y, size) { this.sheet = sheet; this.x = x; this.y = y; this.z = 0; this.vx = 0; this.vz = 0; this.face = 1; this.size = size * BODY; this.t = 0; this.state = 'idle'; this.flash = 0; this.rot = 0; }
  get s() { return this.size * (0.9 + (this.y - GT) / (GB - GT) * 0.16); }   // 앞쪽일수록 조금 크게
  get height() { return SPR.dims(this.sheet, 0).h * this.s; }
  center() { return [this.x, this.y - this.z - this.height * 0.55]; }
  head() { return [this.x, this.y - this.z - this.height * 0.92]; }
  setState(s) { this.state = s; this.t = 0; if (s !== 'bossWind') this.ring = null; }
  inLine() { return false; }
  shadow() { const r = 34 * this.s / 0.66, h = this.z; ctx.fillStyle = `rgba(30,22,14,${this.inLine() ? 0.46 : 0.26})`; ctx.beginPath(); ctx.ellipse(this.x - game.cam, this.y, r * (1 - Math.min(h, 240) / 480), 6, 0, 0, 7); ctx.fill(); }
}

// ================= 주인공 =================
const SWIPES = new Set(['up', 'down', 'fwd', 'back']);
const BRANCH = { up: ['y_up', '승룡추'], down: ['y_down', '진천각'], fwd: ['y_fwd', '관천보'], back: ['y_back', '회선각'] };
const MOVING = new Set(['idle', 'walk', 'air', 'land']);
class Hero extends Actor {
  constructor(x, y, hp = 100, gauge = 0, sheet = 'hero', maxhp = 100) { super(sheet, x, y, 0.66); this.yh = 0; this.breath = null; this.yhBest = 0; this.kinds = new Set(); this.formNo = -1; this.used = {}; this.yhStep = 0; this.maxhp = maxhp; this.hp = Math.min(hp, maxhp); this.gauge = gauge; this.inv = 0; this.airHits = 0; this.chain = null; this.grace = 0; this.buffer = null; this.mv = null; this.walkT = 0; this.mvx = 0; this.mvy = 0; this.stackReady = false; this.counterReady = false; }
  get air() { return this.z > 1 || this.vz > 0; }
  get form() { return FORMS[Math.max(0, this.formNo)]; }
  heal(n) { this.hp = Math.min(this.maxhp, this.hp + n); }
  rise(hp) { this.rest(); this.hp = hp; this.inv = 2; }
  rest() { this.glide = null; this.breakChain(); this.breath = null; this.z = 0; this.vz = 0; this.vx = 0; this.setState('idle'); }
  train(max) { this.maxhp = this.hp = max; }
  knock(dir) { this.vx = dir * 620; this.z = 1; this.vz = 360; }
  spendGauge() { this.gauge = 0; }
  addGauge(n) { this.gauge = Math.min(100, this.gauge + n * (game && game.perk('gauge') ? 1.15 : 1)); }
  can() { if (this.state === 'hurt') return false; if (this.state !== 'attack') return true; return this.t >= this.mv.act[1]; }
  attack(key) {
    const m = MOVES[key]; this.state = 'attack'; this.moveKey = key; this.mv = m; this.t = 0; this.pressed = false; this.hitDone = new Set(); this.atk = Object.assign({}, m, { range: m.range * REACH }); this.waved = false; this.launchHit = false; sound.whoosh(m.p);
    if (key === 'palm' && this.stackReady) { this.atk.vx *= 1.4; this.atk.range *= 1.4; this.atk.big = true; this.stackReady = false; }
    if (this.counterReady) { this.atk.guardBreak = true; this.atk.dmg *= 1.5; } this.atk.dmg *= 1 + game.perks('dmg') * 0.05;
    if (key === 'charge') game.fx.ring(this.x + this.face * 30, this.y - 80, RED);
    // 가까운 적 쪽으로 몸 돌리기(땅) / 공중 추적
    const tgt = game.nearestFoe(this, m.air ? 200 : 170, m.air);
    if (tgt && !this.inputDir) this.face = tgt.x > this.x ? 1 : -1;
    if (m.air && tgt) { const tc = tgt.center(); this.x += clamp(tc[0] - this.face * 52 - this.x, -80, 80); const want = (this.y - tc[1]) - 70; this.vz = clamp((want - this.z) * 4, -120, 380); }
  }
  handle(ev) {
    const g = game; if (this.state === 'hurt' || this.state === 'down') { this.queue(ev); return; }
    if (ev === 'close') { if (this.breath && this.yh >= 3) { this.breath = null; g.close(this); } return; }
    if (SWIPES.has(ev)) {
      const b = this.breath, hot = b && b.t >= b.dur - b.win && b.t <= b.dur + 0.06;
      if (hot) { this.breath = null; meter.yeonhwan(true); this.yeonhwan(); }
      if (hot || (this.yhStep && performance.now() - this.yhStep < 200)) { this.branch(ev); return; }
      this.buffer = null; if (this.pressed && this.state === 'attack' && this.t < 0.17) this.setState(this.air ? 'air' : 'idle'); }
    this.inputDir = Math.abs(g.input.move.x) > 0.3; if (this.inputDir) this.face = g.input.move.x > 0 ? 1 : -1;
    if (ev === 'jump') { if (!this.air && this.can()) { this.setState('air'); this.vz = 700; this.z = 1; this.airHits = 0; sound.jump(); g.fx.dust(this.x, this.y); } else if (!this.air) this.queue(ev); return; }
    if (ev === 'back') { if (this.can()) { this.setState('dodge'); this.inv = g.perk('dodge') ? 0.44 : 0.34; if (this.inputDir) this.face = -this.face; this.vx = -this.face * 600; this.dodgeFrom = [this.x, this.y]; sound.dodge(); g.ai.onDodge(this); } else this.queue(ev); return; }
    if (ev === 'fwd') { if (!this.air && this.can()) { this.attack('dash'); this.state = 'dash'; const sp = g.has('stride') ? 1000 : 720; this.vx = this.face * sp; } else if (!this.air) this.queue(ev); return; }
    if (ev === 'up') { if (!this.air && this.can()) this.attack('upper'); else if (!this.air) this.queue(ev); return; }
    if (ev === 'down') { if (this.air && this.can()) this.attack('spike'); return; }
    if (typeof ev === 'object') { if (this.air) return; if (ev.hold >= 1 && this.gauge >= 100) { g.superMove(); return; } if (this.can()) this.attack('charge'); else this.queue(ev); return; }
    if (this.breath) {
      const b = this.breath; this.breath = null;
      if (b.t >= b.dur - b.win && b.t <= b.dur + 0.06) { meter.yeonhwan(true); this.yeonhwan(); return; }
      if (b.t > b.dur * 0.45) { meter.yeonhwan(false); if (this.yh || (g.tut && g.tut.teach)) this.say('조금 빨랐다'); }
      this.breakChain();
    }
    if (this.air) { if (this.can()) { this.airHits++; this.attack(this.airHits >= 3 ? 'spike' : this.airHits === 1 ? 'airA' : 'airB'); this.pressed = true; } else this.buffer = 'tap'; return; }
    if (this.state === 'attack') { if (this.mv.next) this.buffer = 'tap'; return; }
    if (this.state === 'dash') { this.queue(ev); return; }
    this.attack(this.grace > 0 && this.chain ? this.chain : 'jab'); this.pressed = true;
  }
  update(dt) {
    const g = game, inp = g.input;
    const real = dt; if (this.glide) { const q = this.glide; q.t += dt; const k = Math.min(1, q.t / q.dur), e = 1 - Math.pow(1 - k, 2.2); this.x = lerp(q.x0, q.x1, e); this.y = lerp(q.y0, q.y1, e); if (k < 0.62) this.t = -dt; if (k >= 1) this.glide = null; } if (this.state === 'attack' || this.state === 'dash') dt *= PACE;
    this.t += dt; this.inv = Math.max(0, this.inv - dt); this.grace = Math.max(0, this.grace - dt); this.flash = Math.max(0, this.flash - dt);
    if (this.breath) { const b = this.breath; b.t += real; this.nextFoe = g.chainTarget(this); if (!b.cue && b.t >= b.dur - b.win) { b.cue = true; sound.cue(); } if (b.t > b.dur + 0.06) { this.breath = null; if (this.yh || (g.tut && g.tut.teach)) { meter.yeonhwan(false); this.say('늦었다'); } this.breakChain(); } }
    if (this.air) {
      const hang = this.state === 'attack' ? 0.32 : 1; this.vz -= GRAV * hang * dt; this.z += this.vz * dt;
      if (this.z <= 0) { this.z = 0; this.vz = 0; this.airHits = 0; if (this.moveKey === 'spike' && this.state === 'attack') g.spikeLand(this); if (this.state === 'attack' || this.state === 'air') { this.setState('land'); game.fx.dust(this.x, this.y); } }
    }
    if (!MOVING.has(this.state)) { this.mvx = 0; this.mvy = 0; }
    switch (this.state) {
      case 'idle': case 'walk': case 'air': case 'land': {
        const mv = inp.move;
        if (Math.abs(mv.x) > 0.2) this.face = mv.x > 0 ? 1 : -1;
        // 출발은 약 0.12초, 정지는 약 0.07초. 멈추는 동안에도 발은 걷는 그림이라 미끄러져 보이지 않는다
        const go = mv.x || mv.y, k = 1 - Math.exp(-dt * (go ? 20 : 34)), still = this.state === 'land' && this.t < 0.09 && !this.air;
        this.mvx = still ? 0 : this.mvx + (mv.x * (this.air ? 300 : RUN) - this.mvx) * k; this.mvy = still ? 0 : this.mvy + (mv.y * RUN_Y - this.mvy) * k;
        this.x += this.mvx * dt; this.y += this.mvy * dt;
        if (this.air) this.state = 'air';
        else if (!still) { const v = Math.hypot(this.mvx, this.mvy * 1.3), w = go || v > 70; if (w && this.state !== 'walk') this.walkT = 0; this.state = w ? 'walk' : 'idle'; if (w) this.walkT += v * dt; else this.mvx = this.mvy = 0; }
        if (this.buffer && this.air) { const b = this.buffer; this.buffer = null; this.handle(b); }
        break;
      }
      case 'dodge': this.x += this.vx * dt; this.vx *= Math.pow(0.01, dt); if (this.t > 0.34) { this.setState('idle'); if (g.has('shadow')) g.fx.later(0.22, () => g.shadowStrike(this.dodgeFrom, this.face)); } break;
      case 'dash': this.x += this.vx * dt; this.vx *= Math.pow(0.03, dt); this.strike(); if (this.t > this.mv.len) this.setState('idle'); break;
      case 'hurt': this.x += this.vx * dt; this.vx *= Math.pow(0.01, dt); if (this.t > 0.3) this.setState('idle'); break;
      case 'attack': {
        const m = this.mv;
        if (this.t < 0.18 && m.lunge) this.x += this.face * m.lunge * dt * (1 - this.t / 0.18) * 1.6;
        if (m.launch && this.launchHit && this.z <= 0 && this.t > m.act[0] + 0.03) { this.vz = 660; this.z = 1; this.launchHit = false; }
        if (m.rush && this.t >= m.act[0] && this.t < m.act[1]) this.x += this.face * m.rush * dt;
        this.strike();
        if (this.buffer && this.t >= m.act[1] && m.next) { this.buffer = null; this.attack(m.next); break; }
        if (this.t >= m.len) { this.chain = m.next || null; this.grace = this.chain ? 0.32 : 0; this.setState(this.air ? 'air' : 'idle'); }
      }
    }
    if (this.qEv && (this.state === 'idle' || this.state === 'walk' || this.state === 'air' || (this.state === 'land' && this.t >= 0.09))) { const q = this.qEv; this.qEv = null; if (performance.now() - q.t < 170) this.handle(q.ev); }
    const [x0, x1] = g.stage.heroBounds(); this.x = clamp(this.x, x0 + 30, x1 - 30); this.y = clamp(this.y, GT, GB);
  }
  // 선입력: 막 행동할 수 없을 때 누른 입력을 0.17초 기억했다가 풀리자마자 낸다(눌렀는데 안 나가는 느낌 방지)
  queue(ev) { this.qEv = { ev, t: performance.now() }; }
  pullTo(x) { this.x = x; this.vx = 0; }
  turn() { this.face = -this.face; }
  breakChain() { this.yh = 0; }
  guardFor(t) { this.inv = Math.max(this.inv, t); this.calmT = performance.now() + t * 1600; }
  say(s) { const c = this.center(); game.fx.text(c[0], c[1] - 110, s, '#5a5348', 0.3); }
  // 연환 갈래: 위 = 띄워 쫓기, 아래 = 방어를 깨는 땅울림, 앞 = 한 줄 꿰뚫기, 뒤 = 둘레를 쓸어 밀치기. 같은 연환에서 새 갈래를 쓸수록 기가 더 찬다
  branch(dir) {
    const g = game, art = g.artOf(dir), key = BRANCH[dir][0], name = art ? art.name : BRANCH[dir][1], st = this.form.steps[Math.max(0, this.yh - 1)]; this.yhStep = 0; this.used[dir] = (this.used[dir] || 0) + 1; if (!this.yh) return;
    this.z = 0; this.vz = 0; this.attack(key); this.atk = Object.assign({}, this.atk, art && art.mod, { branch: dir }); const star = g.star(dir); this.artMul = (art ? 1 + g.artLv(art.id) * 0.12 : 1) * (1 + (star - 1) * 0.05); this.atk.dmg *= st.mul * this.artMul;
    if (star >= 3) { if (this.atk.range) this.atk.range *= 1.18; if (this.atk.around) this.atk.around *= 1.18; } if (star >= 6) g.fx.later(0.34, () => { if (this.state !== 'hurt') g.aftershock(this, dir, star); }); if (art && art.later) g.fx.later(art.later[0], () => { if (this.state !== 'hurt') art.later[1](g, this); });
    const c = this.center(), fresh = !this.kinds.has(dir); g.practice(dir, fresh ? 2 : 1); g.cs.branches = (g.cs.branches || 0) + 1; this.kinds.add(dir); if (g.cs.kinds) g.cs.kinds.add(dir);
    g.fx.callout(c[0], c[1] - 118, NUM[Math.max(0, this.yh - 1)] + '식 ' + name + (star > 1 ? ` ${star}성` : ''), RED, 0.8); if (fresh) { this.addGauge(8); g.combo.bonus('변초 ' + this.kinds.size, 5); }
  }
  // 이번 연환에서 쓴 갈래로 마무리를 정한다
  get finaleKey() { const L = Object.entries(this.used).sort((a, b) => b[1] - a[1]); return L.length >= 4 ? 'all' : L.length ? L[0][0] : 'none'; }
  pierce(dir, x) { this.face = dir; this.attack('dash'); this.glideTo(x, this.y, 0.2); this.vx = 0; }
  // 순간 이동하지 않고 눈에 보이게 미끄러져 간다. 멀수록 조금 더 걸린다
  glideTo(x, y, dur) { const d = Math.abs(x - this.x); this.glide = { x0: this.x, y0: this.y, x1: x, y1: y, t: 0, dur: dur || GLIDE * clamp(0.55 + d / 420, 0.55, 1.35) }; }
  // 연환 한 걸음: 가까운 다음 적 앞으로 순간 이동해 더 센 일격
  yeonhwan() {
    const g = game, from = [this.x, this.y - this.height * 0.55], tgt = g.chainTarget(this); if (!this.yh) { this.formNo = (this.formNo + 1) % FORMS.length; this.used = {}; }
    this.yh = Math.min(9, this.yh + 1); this.yhBest = Math.max(this.yhBest, this.yh); g.stats.yhBest = Math.max(g.stats.yhBest || 0, this.yh); g.noteYh(this.yh); if (this.yh % 3 === 0 && g.trait('water')) this.heal(3 * g.trait('water'));
    this.z = 0; this.vz = 0; if (tgt) { const side = (tgt.x >= this.x ? 1 : -1) * (this.form.flank.includes(this.yh) ? -1 : 1); this.face = side; this.glideTo(tgt.x - side * 66, tgt.y); this.lastYh = tgt; if (tgt.airborne) tgt.pullDown(); }
    g.fx.path(from, [this.x, this.y - this.height * 0.55], this.yh >= 7);
    const st = this.form.steps[this.yh - 1]; this.attack(st.move);
    this.atk = Object.assign({}, this.atk, { kind: 'light', kb: 110, multi: true, launch: false, range: Math.max(this.atk.range, 140), dmg: this.atk.dmg * st.mul, guardBreak: this.yh >= 3 || this.atk.guardBreak, sfx: pick(['퍽', '팍', '퍼억']), p: Math.min(1, 0.5 + this.yh * 0.06), stop: Math.min(this.atk.stop, 70) });
    const c = this.center(); g.fx.callout(c[0], c[1] - 118, (this.yh === 1 ? this.form.n + '연환 · ' : NUM[this.yh - 1] + '식 ') + st.n, this.yh >= 7 ? RED : INK, 0.6 + this.yh * 0.04);
    g.combo.bonus('연환 ' + this.yh + '식', this.yh * 2); this.addGauge(4); sound.step(this.yh);
    this.yhStep = performance.now(); if (this.yh === 1) this.kinds = new Set();
    if (this.yh >= 9) { this.homeFace = this.face; g.finale(this, FINALES[this.finaleKey]); this.yh = 0; this.yhStep = 0; }
  }
  strike() {
    const m = this.atk; if (!m || this.t < m.act[0] || this.t > m.act[1]) return;
    if (!this.struckFx) { this.struckFx = true; if (m.quake) { game.fx.groundWave(this.x, this.y, m.around); game.shake(6); game.fx.dust(this.x - 40, this.y); game.fx.dust(this.x + 40, this.y); } if (m.arc) game.fx.arc(this, m.arc, m.range, this.moveKey === 'charge' || m.big); }
    if (m.wave && !this.waved) { this.waved = true; game.fx.wave(this.x + this.face * 60, this.y, this.face, game.has('returnwave')); game.waveSweep(this, m); }
    let any = false;
    for (const e of game.enemies) {
      if (e.dead || this.hitDone.has(e) || !e.hittable) continue;
      if (Math.abs(e.y - this.y) > (m.around ? 70 : 38)) continue;
      const dx = (e.x - this.x) * this.face;
      const zOk = this.air ? Math.abs((e.z + e.height * 0.5) - (this.z + this.height * 0.5)) < 120 : e.z < (m.launch ? 150 : 90);
      if ((m.around ? Math.abs(dx) < m.around : dx > -30 && dx < m.range) && zOk) { this.hitDone.add(e); e.hit(this, m); any = true; if (!m.multi) break; }
    }
    for (const pr of game.projectiles) if (!pr.friendly && Math.abs(pr.y - this.y) < 40 && (pr.x - this.x) * this.face > -20 && (pr.x - this.x) * this.face < m.range && pr.reflect(this)) any = true;
    if (any) {
      if (m.launch) this.launchHit = true;
      if (this.air) this.vz = this.moveKey === 'spike' ? -320 : Math.max(this.vz, 160);
      if (this.moveKey === 'kick' && game.has('stack')) this.stackReady = true;
      this.counterReady = false;
      if ((!this.air || m.airBreath) && m.breath && !this.breath) this.breath = game.breathFor(this.yh);
    }
  }
  hurt(src, dmg, power = 0.5) {
    dmg = Math.round(dmg * (1 - 0.1 * game.trait('earth')) * (src.dmgMul || (src.owner && src.owner.dmgMul) || 1));
    if (this.inv > 0 || this.state === 'dodge') return false;
    this.glide = null; this.hp = Math.max(0, this.hp - dmg); this.setState('hurt'); this.inv = 0.7; this.flashUntil = performance.now() + 90; this.vx = (this.x > src.x ? 1 : -1) * (180 + power * 220); this.z = 0; this.vz = 0;
    game.combo.reset(); game.shake(6 + power * 6); sound.hit(0.5); game.onHeroHit(); const c = this.center(); game.fx.spark(c[0], c[1] - 20, 0.5, INK);
    if (this.hp <= 0) game.lose();
    return true;
  }
  pose() {
    const t = this.t;
    switch (this.state) {
      case 'walk': return [MP.run[Math.floor(this.walkT / STRIDE) % 8], 0];
      case 'air': return [this.t < 0.07 && this.vz > 0 ? MP.take : this.vz > 260 ? MP.rise : this.vz > -260 ? MP.apex : MP.fall, 0];
      case 'land': return [MP.land, 0];
      case 'dodge': return [MP.back, 0];
      case 'dash': return [MP.dash, 0];
      case 'hurt': return [HP.hurt, 0];
      case 'attack': { const m = this.mv; if (m.frames && this.z <= (m.launch ? 999 : 2) && SPR.ready(this.sheet + (m.frames[0][0] >= 300 ? 'B' : 'A'))) return [m.frames.find(f => t < f[1])[0], 0]; if (m.pre && t < m.pre[1]) return [m.pre[0], 0]; if (m.pre && !m.air && this.z <= 0 && t > lerp(m.act[1], m.len, 0.55)) return [m.pre[0], 0]; return [m.pose, m.rot || 0]; }
    }
    if (game.input.holding && game.input.holdT > 0.22) return [HP.crouch, 0];
    return [HP.idle, 0];
  }
  draw() {
    const cam = game.cam;
    if (this.breath) this.drawBreath(cam);
    const [p, rot] = this.pose();
    this.struckFx = this.state === 'attack' && this.t >= this.mv.act[0] ? this.struckFx : false;
    const blink = this.inv > 0 && performance.now() > (this.calmT || 0) && this.state !== 'dodge' && ((performance.now() / 50) | 0) % 2;
    const bob = this.state === 'idle' ? Math.sin(performance.now() / 260) * 0.012 : 0;
    const o = { alpha: blink ? 0.5 : 1, rot: rot * this.face, sy: 1 + bob, filter: performance.now() < (this.flashUntil || 0) ? 'brightness(0.72) sepia(0.35) contrast(1.15)' : undefined };
    let ox = 0;
    if (this.state === 'attack' && this.z <= 2 && !rot) {   // 두 장짜리 동작에 무게를 싣는다: 뒤로 당겼다가 앞으로 쏟고 제자리로
      const p0 = this.mv.pre ? this.mv.pre[1] : 0, u = this.t - p0;
      if (u < 0) { const q = this.t / p0; ox = -6 * q; o.rot = -0.08 * q * this.face; o.sx = 1 - 0.03 * q; }
      else { const q = Math.exp(-u * 13), w = this.mv.p; ox = (4 + w * 7) * Math.min(1, u * 30) * (1 - clamp((u - 0.12) * 5, 0, 1)); o.rot = (0.05 + w * 0.05) * q * this.face; o.sx = 1 + (0.03 + w * 0.04) * q; o.sy = 1 - 0.02 * q; }
    }
    if (this.z > 2 || rot) { o.pivot = 'center'; const d = SPR.dims(this.sheet, p); SPR.draw(this.sheet, p, this.x - cam, this.y - this.z - (d.fy - d.cy) * this.s, this.face, this.s, o); }
    else SPR.draw(this.sheet, p, this.x - cam + ox * this.face, this.y - this.z, this.face, this.s, o);
  }
  // 연환 고리: 먹 고리가 줄어들어 붉은 과녁과 겹치는 순간이 신호. 다음 상대 머리 위에는 붉은 표식
  drawBreath(cam) {
    const b = this.breath, c = this.center(), x = c[0] - cam, y = c[1], open = b.dur - b.win, hot = b.t >= open, k = Math.min(1, b.t / open), R = 44; ctx.save();
    ctx.strokeStyle = RED; ctx.globalAlpha = hot ? 0.95 : 0.55; ctx.lineWidth = hot ? 7 : 3; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke();
    if (hot) { ctx.globalAlpha = 0.16; ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); }
    else { const r = lerp(118, R, k); ctx.strokeStyle = INK; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.35 + k * 0.5; ctx.lineWidth = 3 + k * 3 - i; ctx.beginPath(); ctx.arc(x, y, r + i * 2, i * 2.1 + k * 2, i * 2.1 + k * 2 + 1.7); ctx.stroke(); } }
    if (this.yh) for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.2; ctx.globalAlpha = i < this.yh ? 1 : 0.28; ctx.fillStyle = i < this.yh ? RED : INK; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 72, y + Math.sin(a) * 72, i < this.yh ? 5 : 3.5, 0, 7); ctx.fill(); }
    const n = this.nextFoe;
    if (n && !n.dead) { const h = n.head(), q = hot ? 1.25 : 1, hy = h[1] - 34 + Math.sin(performance.now() / 90) * 3; ctx.globalAlpha = hot ? 1 : 0.7; ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(h[0] - cam - 13 * q, hy - 14 * q); ctx.lineTo(h[0] - cam + 13 * q, hy - 14 * q); ctx.lineTo(h[0] - cam, hy + 6 * q); ctx.fill();
      ctx.strokeStyle = RED; ctx.lineWidth = hot ? 4 : 2; ctx.beginPath(); ctx.ellipse(n.x - cam, n.y, 40, 11, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
}

// ================= 적 =================
// 적 종류 표 — 행동 차이는 여기 성질로만 정한다(코드에서 종류 이름으로 분기하지 않음)
const KINDS = {
  thug:     { moves: [{ w: 5 }, { w: 3, windup: 0.6, reach: 112, dmg: 8, windPose: 214, hitPose: 215, power: 1.1, tip: '밀어차기' }, { w: 2, windup: 0.75, reach: 235, dash: 640, dmg: 9, windPose: 212, hitPose: 213, power: 1.1, tip: '어깨치기' }],
    skins: [null, 'cloth hue-rotate(125deg) saturate(0.8) brightness(1.02)', 'cloth sepia(0.7) hue-rotate(-22deg) saturate(1.15) brightness(0.92)'], sheet: 'thug', hp: 24, size: 0.68, speed: 110, dmg: 7, reach: 105, windup: 0.55 },
  spear:    { moves: [{ w: 5 }, { w: 3, windup: 0.85, reach: 250, dash: 520, lunge: 0, dmg: 12, power: 1 }],
    skins: [null, 'cloth sepia(0.6) hue-rotate(-15deg) brightness(0.9)'], sheet: 'spear', hp: 26, size: 0.68, speed: 95, dmg: 10, reach: 175, windup: 0.7, lunge: 30, hint: '창수' },
  brute:    { sheet: 'brute', hp: 60, size: 0.84, speed: 70, dmg: 16, reach: 130, armor: true, heavy: true, windup: 0.85, coolMul: 1.3, slam: true, fallbackSize: 1.3, hint: '거한은 가벼운 공격을 막는다 — 파계장·승천권·날아온 적으로 부숴라' },
  thrower:  { sheet: 'thrower', hp: 18, size: 0.66, speed: 125, dmg: 6, reach: 0, ranged: true, windup: 0.4, hint: '날아오는 암기는 때려서 되돌릴 수 있다' },
  bigak:    { sheet: 'bigak', hp: 26, size: 0.68, speed: 135, dmg: 9, reach: 150, windup: 0.5, lunge: 95, evade: 0.55, hint: '비각객은 땅 위 연타를 피한다 — 승천권으로 띄워라' },
  shield:   { sheet: 'shield', hp: 40, size: 0.74, speed: 80, dmg: 10, reach: 115, windup: 0.65, lunge: 40, frontGuard: true, heavy: true, hint: '철패병은 정면을 막는다 — 뒤로 돌거나 날린 적을 부딪혀라' },
  monk:     { sheet: 'monk', hp: 34, size: 0.72, speed: 85, dmg: 12, reach: 420, windup: 0.8, quakeWave: true, coolMul: 1.4, hint: '진각승의 땅울림은 점프로 넘어라' },
  flash:    { sheet: 'flash', hp: 30, size: 0.68, speed: 140, dmg: 12, reach: 260, windup: 0.55, dash: 820, parry: true, hint: '섬돌객은 정면 공격을 흘린다 — 돌진을 피한 뒤 빈틈에 쳐라' },
  seal:     { sheet: 'seal', hp: 26, size: 0.72, speed: 90, dmg: 7, reach: 0, ranged: true, talisman: true, windup: 0.6, seal: true, hint: '쇄계수가 서 있으면 칸이 찢어지지 않는다 — 먼저 쓰러뜨려라' },
  hook:     { sheet: 'hook', hp: 34, size: 0.7, speed: 100, dmg: 11, reach: 140, windup: 0.6, catcher: true, hint: '쌍구객은 날아오는 적을 낚아챈다 — 직접 쳐서 무너뜨려라' },
  danju:    { ironName: '철권 파괴', sheet: 'danju', hp: 230, size: 0.96, speed: 105, dmg: 14, reach: 170, boss: true, ai: 'boss', faceHitOnly: true, title: '잔월객잔 징세관 단주악' },
  cheongsa: { sheet: 'cheongsa', hp: 240, size: 0.9, speed: 150, dmg: 12, reach: 160, boss: true, ai: 'boss', title: '죽림의 추적자 청사령' },
  boss:     { sheet: 'boss', hp: 320, size: 0.98, speed: 95, dmg: 16, reach: 150, armor: true, boss: true, ai: 'boss', getupPose: 'hitGut', fallbackSize: 1.4, title: '흑천맹 간부 철산귀' },
  baekmuk:  { shadeMinions: true, sealWithIron: true, sheet: 'baekmuk', hp: 300, size: 0.96, speed: 90, dmg: 14, reach: 170, boss: true, ai: 'boss', faceHitOnly: true, title: '비고의 관리인 백묵사' },
  mukcheon: { ironName: '흑천세 해제', sealWithIron: true, sheet: 'mukcheon', hp: 380, size: 1.0, speed: 100, dmg: 16, reach: 200, boss: true, ai: 'boss', faceHitOnly: true, title: '흑천맹주 묵천존' },
  hanwol:   { sheet: 'hanwol', hp: 340, size: 0.95, speed: 150, dmg: 14, reach: 200, boss: true, ai: 'boss', title: '설령의 주인 한월' },
  takrang:  { sheet: 'takrang', hp: 430, size: 1.06, speed: 85, dmg: 17, reach: 240, armor: true, boss: true, ai: 'boss', getupPose: 'hitGut', title: '탁류수채 두목 탁랑귀' },
  hyeonmuk: { ironName: '묵영진 해제', shadeMinions: true, sealWithIron: true, sheet: 'hyeonmuk', hp: 470, size: 0.96, speed: 125, dmg: 16, reach: 200, boss: true, ai: 'boss', faceHitOnly: true, title: '사부 현묵' },
  baekmyeon: { sheet: 'baekmyeon', hp: 440, size: 0.96, speed: 140, dmg: 15, reach: 200, boss: true, ai: 'boss', weak: ['fwd', '품 안으로', '백면'], title: '가짜 붉은 띠 백면' },
  moran:    { sheet: 'moran', hp: 520, size: 1.04, speed: 90, dmg: 18, reach: 240, armor: true, boss: true, ai: 'boss', title: '염전 감독 모란' },
  geumsan:  { ironName: '값이 떨어졌다', sheet: 'geumsan', hp: 500, size: 1.0, speed: 95, dmg: 16, reach: 190, boss: true, ai: 'boss', weak: ['back', '주판 걷기', '금산'], title: '그림자 저자의 경매인 금산' },
  gongya:   { ironName: '빈 이름 해제', shadeMinions: true, sealWithIron: true, sheet: 'gongya', hp: 620, size: 1.02, speed: 120, dmg: 17, reach: 230, boss: true, ai: 'boss', cycle: [['fwd', '첫 획', '공야'], ['down', '둘째 획', '공야'], ['up', '셋째 획', '공야'], ['back', '끝 획', '공야']], title: '이름을 처음 산 자 공야' },
  // 중간 보스: 새 그림 없이 기존 인물에 색을 입히고 보스 패턴을 준다(장 가운데 칸)
  m_ugom:   { sheet: 'brute', hp: 120, size: 0.92, speed: 80, dmg: 14, reach: 150, armor: true, boss: true, mid: true, ai: 'boss', tint: 'sepia(0.6) hue-rotate(-25deg) saturate(1.8) brightness(0.8)', fallbackSize: 1.3, title: '객잔 행동대장 우곰' },
  m_sabi:   { sheet: 'spear', hp: 120, size: 0.8, speed: 120, dmg: 12, reach: 220, boss: true, mid: true, ai: 'boss', tint: 'sepia(0.6) hue-rotate(160deg) saturate(1.6) brightness(0.8)', title: '죽림 창두 사비' },
  m_gangu:  { sheet: 'shield', hp: 150, size: 0.86, speed: 90, dmg: 13, reach: 150, frontGuard: true, heavy: true, boss: true, mid: true, ai: 'boss', tint: 'sepia(0.5) hue-rotate(-25deg) saturate(2) brightness(0.75)', title: '철패 대장 강우' },
  m_mujin:  { sheet: 'monk', hp: 160, size: 0.84, speed: 85, dmg: 14, reach: 260, boss: true, mid: true, ai: 'boss', tint: 'sepia(0.7) hue-rotate(-40deg) saturate(1.6) brightness(0.8)', title: '진각 장로 무진' },
  m_yeon:   { sheet: 'flash', hp: 170, size: 0.8, speed: 150, dmg: 14, reach: 260, parry: true, boss: true, mid: true, ai: 'boss', tint: 'sepia(0.6) hue-rotate(200deg) saturate(1.6) brightness(0.75)', title: '섬돌 수좌 연' },
  m_cheongyeong: { sheet: 'cheongsa', pats: 'cheongsa', hp: 190, size: 0.88, speed: 150, dmg: 13, reach: 160, boss: true, mid: true, ai: 'boss', tint: 'brightness(0.55) contrast(1.3) sepia(0.4) hue-rotate(160deg)', title: '청사령의 그림자 청영' },
  m_pyo:    { sheet: 'bigak', hp: 190, size: 0.82, speed: 160, dmg: 14, reach: 200, evade: 0.3, boss: true, mid: true, ai: 'boss', tint: 'sepia(0.6) hue-rotate(-30deg) saturate(2) brightness(0.75)', title: '비각 두령 표' },
  m_gaksi:  { sheet: 'bigak', hp: 210, size: 0.84, speed: 165, dmg: 14, reach: 200, evade: 0.3, boss: true, mid: true, ai: 'boss', tint: 'sepia(0.5) hue-rotate(-40deg) saturate(2.2) brightness(0.95)', title: '탈춤패 앞놀이꾼 각시' },
  m_galgwi: { sheet: 'hook', hp: 240, size: 0.86, speed: 105, dmg: 15, reach: 190, catcher: true, boss: true, mid: true, ai: 'boss', tint: 'sepia(0.4) hue-rotate(170deg) saturate(1.3) brightness(0.9)', title: '염전 집행 갈퀴' },
  m_hopae:  { sheet: 'seal', hp: 230, size: 0.86, speed: 110, dmg: 15, reach: 220, talisman: true, boss: true, mid: true, ai: 'boss', tint: 'sepia(0.6) hue-rotate(-10deg) saturate(1.8) brightness(0.8)', title: '값 매기는 자 호패' },
  m_yetnal: { sheet: 'hyeonmuk', pats: 'hyeonmuk', shadeMinions: true, hp: 260, size: 0.94, speed: 125, dmg: 15, reach: 200, boss: true, mid: true, ai: 'boss', faceHitOnly: true, tint: 'brightness(0.4) contrast(1.3) sepia(0.3)', title: '현묵이 두고 간 그림자' },
  m_mukyeong: { sheet: 'baekmuk', pats: 'baekmuk', shadeMinions: true, sealWithIron: true, ironName: '묵영 결계', hp: 220, size: 0.94, speed: 95, dmg: 15, reach: 170, boss: true, mid: true, ai: 'boss', faceHitOnly: true, tint: 'brightness(0.4) contrast(1.4)', title: '묵영 — 백묵사의 그림자' },
};
// 적마다 통하는 연환 갈래. [갈래, 약점 이름, 도감 이름, 설명]. 맞히면 잠시 방어·회피가 풀리고(OPEN 초) 크게 아프다. stand: 차례를 기다리는 거리
const OPEN = 3.4, WEAK = {
  spear:   ['fwd', '창 안으로', '창수', '멀리서 찌른다. 창끝 안쪽으로 파고들면 휘두르지 못한다', 250],
  thrower: ['fwd', '거리 좁히기', '암기꾼', '물러서며 던진다. 단숨에 붙어라. 던진 암기는 쳐서 되돌린다', 320],
  brute:   ['down', '오금 꺾기', '거한', '웬만한 주먹은 버틴다. 땅을 울려 무릎부터 꺾어라', 185],
  hook:    ['down', '갈고리 밟기', '쌍구객', '날아오는 동료를 낚아챈다. 늘어뜨린 갈고리를 밟아라', 215],
  seal:    ['down', '부적 흩기', '쇄계수', '서 있는 동안 칸이 찢어지지 않는다. 땅울림이 부적을 흩는다', 300],
  bigak:   ['up', '발목 걷기', '비각객', '땅에서 치면 피한다. 디딘 발을 걷어 올려라', 200],
  monk:    ['up', '진각 끊기', '진각승', '발을 굴러 땅을 울린다. 발이 땅을 떠나면 아무것도 못 한다', 290],
  shield:  ['back', '방패 걷기', '철패병', '정면을 막는다. 돌아 차서 방패를 옆으로 걷어 내라', 140],
  flash:   ['back', '칼 흘리기', '섬돌객', '곧은 주먹은 흘린다. 돌아 차면 칼날이 길을 잃는다', 210],
};
for (const K of Object.values(KINDS)) { const w = WEAK[K.sheet]; if (w) { K.weak = w; K.stand = w[4]; if (K.hint) K.hint = `${w[2]} — 연환 「지금!」에 ${{ up: '띄우기', down: '점프', fwd: '돌진', back: '회피' }[w[0]]} 버튼으로 ${w[1]}`; } }
for (const K of Object.values(KINDS)) { K.reach *= REACH; if (K.moves) K.moves = K.moves.map(m => Object.assign({}, K, m, m.reach ? { reach: m.reach * REACH } : {})); }
class Enemy extends Actor {
  constructor(kind, x, y, panel) {
    const K = KINDS[kind], sheet = SPR.has(K.sheet) ? K.sheet : 'thug';
    super(sheet, x, y, K.size * (sheet !== K.sheet ? K.fallbackSize || 1 : 1));
    this.kind = kind; this.K = K; this.hp = K.hp; this.maxhp = K.hp; this.panel = panel; this.face = -1; this.tint = sheet !== K.sheet ? 'brightness(0.7) contrast(1.2)' : K.tint || (K.skins && pick(K.skins)) || undefined; this.catchReady = true;
    this.pace = 1; if (!K.boss) { this.size *= rnd(0.94, 1.07); this.pace = rnd(0.85, 1.18); }
    if (this.tint) SPR.bake(sheet, this.tint);
    this.active = false; this.cool = rnd(0.6, 2.2); this.phase = Math.random(); this.dead = false; this.fade = 1; this.juggles = 0; this.stagger = 0; this.guard = 0; this.walkT = Math.random() * 160; this.spin = 0; this.flyPose = EP.knock; this.lean = 0; this.passive = false;
  }
  inLine() { const h = game.hero; return !this.dead && Math.abs(this.y - h.y) < 38 && Math.abs(this.x - h.x) < 220; }
  // 이번에 쓸 공격(없으면 종류 표 그대로)
  get M() { return this.move || this.K; }
  pickMove() { const L = this.K.moves; if (!L) return; let r = Math.random() * L.reduce((t, m) => t + m.w, 0); this.move = L.find(m => (r -= m.w) <= 0) || L[0]; }
  // 약점이 차례로 바뀌는 상대(cycle)는 열릴 때마다 다음 갈래로 넘어간다
  get weak() { const C = this.K.cycle; return C ? C[(this.opened || 0) % C.length] : this.K.weak; }
  get hittable() { return !this.dead; }
  takeDamage(n) { this.hp -= n; }
  daze(t) { if (this.K.boss) return; this.stagger = t; this.setState('stagger'); game.ai.release(this); }
  pullDown() { this.z = Math.min(this.z, 30); this.vz = 120; this.vx = 0; }
  // 연습 상대: 덤비지 않고 쓰러지지 않는다 → 연습이 끝나면 보통 졸개로
  train() { this.passive = true; this.maxhp = this.hp = 99999; return this; }
  wake() { this.passive = false; this.maxhp = this.hp = this.K.hp; this.cool = rnd(0.8, 2); }
  addPoise() { if (!this.K.boss || this.dead) return; this.poiseT = 2.2; this.poise = (this.poise || 0) + 1; if (this.poise >= (this.phase2 ? 7 : 10) && !(this.burstT > 0) && this.state !== 'bossAct') { this.burstT = 0.3; this.flashUntil = performance.now() + 300; } }
  applyLevel(L, elite) {
    const hp = this.K.boss ? L.boss : L.hp * (elite ? 1.7 : 1);
    this.maxhp = this.hp = Math.round(this.K.hp * hp); this.dmgMul = L.dmg * (elite ? 1.25 : 1); this.coolMul = L.cool * (elite ? 0.75 : 1); this.elite = elite;
    if (elite) { this.tint = 'cloth sepia(0.5) hue-rotate(-28deg) saturate(2.4) brightness(0.78)'; this.size *= 1.06; SPR.bake(this.sheet, this.tint); }
  }
  get airborne() { return this.state === 'air' || this.state === 'fly'; }
  center() { return this.airborne ? [this.x, this.y - this.z - this.height * 0.35] : super.center(); }
  launch(vx, vz, spin) { this.setState('air'); this.vx = vx; this.vz = vz; this.z = Math.max(this.z, 2); this.spin = spin !== undefined ? spin : rnd(-6, 6); this.bounced = false; this.flyPose = pick([EP.knock, EM.spin, EP.tumble]); game.ai.release(this); }
  hit(by, atk) {
    const g = game; this.active = true; this.lastHitBy = by; this.flashUntil = performance.now() + 70;
    const c = this.center(), at = [c[0] - by.face * 10, c[1]];
    atk = this.temper(by, atk); const A = ATK_KIND[atk.kind] || {};
    const front = (by.x - this.x) * this.face > 0, calm = !(this.open > 0) && !this.airborne && this.stagger <= 0 && this.state !== 'recover';
    if (this.K.evade && calm && A.light && this.state !== 'strike' && Math.random() < this.K.evade) { this.setState('evade'); this.kbv = -Math.sign(by.x - this.x) * 520; g.fx.text(at[0], at[1] - 40, '회피', '#555', 0.5); sound.whoosh(); return; }
    if (this.K.parry && calm && !atk.guardBreak) { this.face = by.x < this.x ? -1 : 1; this.setState('block'); this.kbv = -this.face * 120; g.fx.text(at[0], at[1] - 40, '흘림', '#555', 0.5); g.fx.spark(at[0], at[1], 0.3, '#888'); sound.block(); return; }
    if (this.K.frontGuard && calm && front && !atk.guardBreak) { this.face = by.x < this.x ? -1 : 1; this.setState('block'); this.kbv = -this.face * (A.blast ? 260 : 80); this.guard++; g.fx.text(at[0], at[1] - 40, '막힘', '#555', 0.5); g.hitstop(30); sound.block(); if (this.guard >= 4) this.breakGuard(); return; }
    if ((this.K.armor || this.iron) && !this.airborne && this.stagger <= 0 && A.blockable && !atk.guardBreak) {
      this.hp -= atk.dmg * 0.25; g.combo.add('막힘'); g.hitstop(30); g.fx.spark(at[0], at[1], 0.3, '#888'); g.fx.text(at[0], at[1] - 40, '막힘', '#555', 0.4); sound.block();
      this.setState('block'); this.guard++; if (this.guard >= (this.K.boss ? 9 : 5)) this.breakGuard(); return;
    }
    if (this.state === 'shield' && !atk.guardBreak) { g.fx.text(at[0], at[1] - 40, '금강', '#555', 0.5); g.hitstop(40); sound.block(); return; }
    if (this.state === 'shield') this.breakGuard();
    this.hp -= atk.dmg; this.addPoise(); g.combo.add(atk.sfx); if (by.addGauge) by.addGauge(3);
    g.hitstop(atk.stop); sound.hit(atk.p); g.fx.spark(at[0], at[1], atk.p, INK);
    if (atk.p >= 0.5) g.fx.sfx(at[0] + rnd(-10, 10), at[1] - 54, atk.sfx, atk.p > 0.8 ? RED : INK, atk.p * 0.8);
    if (atk.p >= 0.85) { g.shake(atk.p * 7); g.buzz(22); }
    this.hurtRow = this.airborne || atk.low === undefined ? undefined : atk.low;
    this.hitBehind = (by.x - this.x) * this.face < 0 && SPR.ready(this.sheet + 'M'); this.face = by.x < this.x ? -1 : 1;
    const dir = atk.pull ? Math.sign(by.x - this.x) || 1 : atk.away ? Math.sign(this.x - by.x) || by.face : by.face, heavy = this.K.heavy || this.K.boss ? 0.6 : 1;
    if (this.K.boss && !this.airborne && !A.blast && this.hp > this.maxhp * 0.3 && this.stagger <= 0) { this.flinch(dir, atk.kb || 120); return; }
    if (this.airborne) {
      this.juggles++; const decay = Math.max(0.45, 1 - this.juggles * 0.08);
      if (A.spike) { this.vz = atk.vy; this.vx = dir * atk.vx; this.bounced = false; }
      else if (A.light) { this.vz = 420 * decay; this.vx = dir * (atk.kb + 60) * 0.6; }
      else { this.vz = (atk.vy || 500) * decay * heavy; this.vx = dir * (atk.vx || 200) * heavy; }
      this.spin += rnd(-5, 5); if (this.state === 'fly') this.state = 'air';
      return;
    }
    if (A.light) { if (this.hp <= 0) { this.launch(dir * 250, 320); return; } this.flinch(dir, atk.kb); return; }
    if (A.blast) { this.setState('fly'); const vary = this.K.boss ? 1 : rnd(0.72, 1.12); this.flyPose = pick([EP.knock, EP.knock, EM.spin, EP.tumble]); this.vx = dir * atk.vx * heavy * vary; this.vz = atk.vy * heavy * rnd(0.4, 0.85); this.z = Math.max(this.z, 14); this.spin = dir * rnd(2, 5); this.bounced = false; game.ai.release(this); return; }
    this.launch(dir * (atk.vx || 60) * heavy, (atk.vy || 700) * heavy * (atk.around ? rnd(0.8, 1.25) : 1), atk.around ? rnd(-9, 9) : rnd(-3, 3));
  }
  // 약점: 맞는 갈래면 틈이 열리고, 틈이 없는 적에게 연환을 곧게만 이으면 버틴다
  temper(by, atk) {
    const W = this.weak, g = game, air = this.airborne ? 1 + 0.12 * g.trait('sky') : 1; if (!W) return air > 1 ? { ...atk, dmg: atk.dmg * air } : atk;
    if (atk.branch === W[0] && !(this.open > 0)) { this.open = this.K.boss ? OPEN * 0.7 : OPEN; g.weakHit(this, W[1]); this.opened = (this.opened || 0) + 1; }
    if (this.open > 0) return { ...atk, dmg: atk.dmg * air * (this.K.boss ? 1.25 : 1.45), guardBreak: true };
    if (by.yh > 0 && !atk.branch && !this.airborne && this.stagger <= 0) { if (g.time > (this.toughT || 0)) { this.toughT = g.time + 0.9; const h = this.head(); g.fx.text(h[0], h[1] - 34, '버팀', '#5a5348', 0.45); } return { ...atk, dmg: atk.dmg * 0.6 }; }
    return air > 1 ? { ...atk, dmg: atk.dmg * air } : atk;
  }
  flinch(dir, kb) {
    if (this.hp <= 0) { this.launch(dir * 250, 340); return; }
    this.setState('hurt'); this.hurtPose = this.hitBehind ? EM.behind : this.K.faceHitOnly || Math.random() < 0.5 ? EP.hitFace : EP.hitGut; this.kbv = dir * kb * 0.34 * (this.K.boss ? 0.4 : 1); this.lean = dir * clamp(0.1 + kb / 900, 0.1, 0.3) * (this.K.boss ? 0.45 : 1); if (kb >= 100) game.fx.skid(this.x, this.y, dir); game.ai.release(this);
  }
  breakGuard() { this.guard = 0; this.stagger = this.K.boss ? 2.2 : 1.6; this.setState('stagger'); const h = this.head(); game.fx.text(h[0], h[1] - 30, '파갑', RED, 0.9); game.hitstop(80); sound.hit(1); game.combo.bonus('방어 파괴', 6); }
  update(dt) {
    const g = game;
    this.t += dt; if (this.open > 0) this.open -= dt; if ((this.poiseT -= dt) <= 0) this.poise = 0; this.flash = Math.max(0, this.flash - dt); this.catchCD = Math.max(0, (this.catchCD || 0) - dt); this.stagger = Math.max(0, this.stagger - dt); this.immune = Math.max(0, (this.immune || 0) - dt);
    if (this.dead) { this.fade -= dt * 1.1; this.x += (this.vx || 0) * dt; this.vx = (this.vx || 0) * Math.pow(0.006, dt); return; }
    if (!this.active && g.stage.panelOf(g.hero.x) === this.panel) this.active = true;
    switch (this.state) {
      case 'air': case 'fly': this.updateAir(dt); break;
      case 'hurt': this.x += this.kbv * dt; this.kbv *= Math.pow(0.04, dt); if (this.t > 0.36) this.setState('idle'); break;
      case 'block': this.x += (this.kbv || 0) * dt; this.kbv = (this.kbv || 0) * Math.pow(0.01, dt); if (this.t > 0.3) this.setState('idle'); break;
      case 'evade': this.x += this.kbv * dt; this.kbv *= Math.pow(0.02, dt); if (this.t > 0.38) { this.setState('idle'); this.cool = Math.min(this.cool, 0.4); } break;
      case 'recover': if (this.t > 1.0) this.setState('idle'); break;
      case 'taunt': if (this.t > 0.9) this.setState('idle'); break;
      case 'catch': if (this.t > 0.45) this.setState('idle'); break;
      case 'stagger': if (this.stagger <= 0) this.setState('idle'); break;
      case 'wall': if (this.t > 0.26) { this.launch(-this.wallDir * 160, 160, rnd(-2, 2)); this.z = 40; } break;
      case 'down': { this.x += this.vx * dt; this.vx *= Math.pow(0.006, dt); const [x0, x1] = game.stage.bounds(this.panel); this.x = clamp(this.x, x0 + 26, x1 - 26); if (this.hp <= 0) { this.die(); return; } if (this.t > 0.8) this.setState('getup'); break; }
      case 'getup': if (this.t > 0.32) { this.setState('idle'); this.cool = rnd(0.5, 1.4); } break;
      default: if (this.active) g.ai.think(this, dt); else if (this.state === 'idle' && this.t > 2 && Math.random() < 0.004) this.setState('taunt');
    }
    if (!this.airborne) {
      for (const o of g.enemies) {
        if (o === this || o.dead || o.airborne) continue; const dx = this.x - o.x, dy = (this.y - o.y) * 1.25, d = Math.hypot(dx, dy), R = 82 * (this.s + o.s) / 1.22;
        if (d < R) { const ux = d > 0.5 ? dx / d : (this.phase > o.phase ? 1 : -1), uy = d > 0.5 ? dy / d : 0, push = Math.min(300, (R - d) * 9) * dt; this.x += ux * push; this.y += uy * push * 0.6; }
      }
      const h = g.hero, hx = this.x - h.x; if (!this.K.boss && this.state !== 'strike' && Math.abs(hx) < 58 && Math.abs(this.y - h.y) < 30 && h.state !== 'dodge') this.x += (hx < 0 ? -1 : 1) * (58 - Math.abs(hx)) * Math.min(1, dt * 8);
      const [x0, x1] = g.stage.bounds(this.panel); this.x = clamp(this.x, x0 + 30, x1 - 30); this.y = clamp(this.y, GT, GB);
    }
  }
  updateAir(dt) {
    const g = game, gm = (g.has('float') && this.juggles > 0 ? 0.5 : 1) * (this.juggles > 6 ? 1.5 : 1);
    this.vz -= GRAV * gm * dt; this.z += this.vz * dt; this.x += this.vx * dt; this.rot += this.spin * dt;
    if (this.state === 'fly') this.vx *= Math.pow(0.4, dt); else this.vx *= Math.pow(0.7, dt);
    // 칸 테두리
    const [x0, x1] = g.stage.bounds(this.panel);
    if ((this.x < x0 + 26 && this.vx < 0) || (this.x > x1 - 26 && this.vx > 0)) {
      const side = this.vx > 0 ? 1 : -1, sp = Math.abs(this.vx);
      if (sp > 300) g.stage.wallImpact(this, side, sp, this.y - this.z - this.height * 0.5);
      else { this.vx = -this.vx * 0.3; this.x = clamp(this.x, x0 + 26, x1 - 26); }
    }
    // 날아가는 몸이 곧 무기
    const sp = Math.hypot(this.vx, this.vz);
    if (sp > 420 && this.z < 140) for (const o of g.enemies) {
      if (o === this || o.dead || o.airborne || o.immune > 0) continue;
      if (o.K.catcher && o.catchCD <= 0 && o.stagger <= 0 && Math.abs(o.y - this.y) < 60 && Math.abs(o.x - this.x) < 120 && (o.x - this.x) * this.vx > 0) {
        o.catchCD = 4; o.face = this.vx > 0 ? -1 : 1; o.setState('catch'); this.vx *= 0.05; this.vz = Math.min(this.vz, 0); const hh = o.head(); g.fx.text(hh[0], hh[1] - 40, '낚아챔', INK, 0.8); sound.hit(0.4); g.hitstop(40); continue;
      }
      if (Math.abs(o.y - this.y) > 40 || Math.abs(o.x - this.x) > 54 * o.s / 0.68) continue;
      o.active = true; o.takeDamage(7); o.immune = 0.25; g.combo.add('연쇄'); g.combo.bonus('연쇄 충돌', 3); g.hitstop(28); sound.hit(0.75);
      const c = o.center(); g.fx.spark(c[0], c[1], 0.9, INK); g.fx.sfx(c[0], c[1] - 50, pick(['퍽', '콰직', '쿵']), RED, 0.7);
      if ((o.K.armor || o.K.frontGuard || o.K.parry) && !o.K.boss && o.stagger <= 0) { o.guard += 2; if (o.guard >= 5) o.breakGuard(); else o.flinch(Math.sign(this.vx), 120); }
      else if (o.K.boss) { if (o.iron) { o.iron = false; const hh = o.head(); g.fx.text(hh[0], hh[1] - 40, o.ironName || '방어 파괴', RED, 1); o.breakGuard(); } else o.flinch(Math.sign(this.vx), 80); o.takeDamage(6); }
      else o.launch(this.vx * 0.75, 380 + Math.abs(this.vx) * 0.2, Math.sign(this.vx) * rnd(3, 7));
      if (!g.has('pierce') && !g.chainPower) this.vx *= 0.62;
      if (g.has('chain')) g.chainWave(this.x, this.y);
    }
    if (this.z <= 0) {
      this.z = 0;
      if (this.vz < -650 && !this.bounced) { this.bounced = true; this.vz = Math.min(560, -this.vz * 0.45); this.spin *= -0.6; g.shake(7); g.fx.dust(this.x, this.y); g.fx.text(this.x, this.y - 60, '쿵', INK, 0.6); sound.hit(0.6); g.combo.bonus('바닥 튕김', 2); this.takeDamage(3); if (this.lastHitBy && this.lastHitBy.moveKey === 'spike' && g.has('quake')) g.quake(this.x, this.y); }
      else { this.vz = 0; this.vx *= 0.72; this.rot = 0; this.faceDown = Math.random() < 0.45; this.setState('down'); g.fx.dust(this.x, this.y); }
    }
  }
  die() { this.dead = true; game.onDefeat(this); game.fx.inkBurst(this.center(), this.s); }
  pose() {
    const P = this.P;
    switch (this.state) {
      case 'walk': return EM.walk[((Math.floor(this.walkT / 20) % 8) + 8) % 8];
      case 'windup': return this.M.windPose && SPR.ready(this.sheet + 'A') ? this.M.windPose : EP.wind;
      case 'bossWind': return P ? P.windPose : EP.wind;
      case 'strike': return this.M.hitPose && SPR.ready(this.sheet + 'A') ? this.M.hitPose : EP.strike;
      case 'bossAct': return P ? (typeof P.actPose === 'function' ? P.actPose(this) : P.actPose) : EP.strike;
      case 'hurt': if (this.hurtRow !== undefined && SPR.ready(this.sheet + 'A')) return 200 + this.hurtRow * 4 + (this.t < 0.06 ? 0 : this.t < 0.17 ? 1 : this.t < 0.27 ? 2 : 3); return this.hurtPose;
      case 'block': case 'shield': case 'evade': case 'catch': return EP.block;
      case 'taunt': return EM.taunt;
      case 'stagger': case 'recover': return EM.daze;
      case 'wall': return EP.wall;
      case 'down': return this.faceDown ? EM.faceDown : EP.lie;
      case 'getup': return this.faceDown ? EM.pushUp : EP[this.K.getupPose || 'kneel'];
      case 'fly': return this.flyPose;
      case 'air': return this.bounced && this.vz > 0 ? EM.bounce : this.vz > 220 && this.juggles < 2 ? EP.launch : Math.abs(this.spin) > 7 ? EM.spin : Math.abs(this.spin) > 4 ? EP.tumble : EP.knock;
    }
    return EP.idle;
  }
  draw() {
    const a = this.dead ? Math.max(0, this.fade) : 1; if (a <= 0) return;
    const cam = game.cam, p = this.pose(), o = { native: -1, alpha: a, stand: 'thug', skin: this.tint, filter: performance.now() < (this.flashUntil || 0) ? 'brightness(0.72) sepia(0.35) contrast(1.15)' : undefined };
    if (this.state === 'idle') o.sy = 1 + Math.sin(performance.now() / (240 + this.phase * 140) + this.phase * 6) * 0.014;
    if (this.state === 'shield') { const c = this.center(); ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(performance.now() / 90) * 0.1; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(c[0] - cam, c[1], 90 * this.s, 0, 7); ctx.stroke(); ctx.restore(); }
    if (this.airborne) { o.pivot = 'center'; o.rot = p === EP.knock || p === EM.spin || p === EM.bounce ? clamp(-this.vz / 1600, -0.6, 0.6) * this.face + this.rot * 0.15 : this.rot; const d = SPR.dims(this.sheet, p); SPR.draw(this.sheet, p, this.x - cam, this.y - this.z - (d.fy - d.cy) * this.s, this.face, this.s, o); }
    else {
      const hitK = (this.flashUntil || 0) + 60 - performance.now(); if (hitK > 0) { o.sx = 0.93; o.sy = 1.05; }
      if (this.state === 'hurt') o.rot = this.lean * Math.min(1, this.t / 0.04) * Math.exp(-this.t * 8);
      SPR.draw(this.sheet, p, this.x - cam, this.y - this.z, this.face, this.s, o);
    }
    if (!this.dead && !this.passive && this.hp > 0 && this.hp < this.maxhp && !this.K.boss) { const h = this.head(), w = 50 * this.s / 0.68; ctx.fillStyle = INK; ctx.fillRect(h[0] - cam - w / 2, h[1] - 18, w, 5); ctx.fillStyle = '#6b8f7a'; ctx.fillRect(h[0] - cam - w / 2, h[1] - 18, w * Math.max(0, this.hp) / this.maxhp, 4); }
    if (this.elite && !this.dead) { const h = this.head(); ctx.save(); ctx.fillStyle = RED; ctx.font = "14px 'Noto Serif KR'"; ctx.textAlign = 'center'; ctx.fillText('정예', h[0] - cam, h[1] - 28); ctx.restore(); }
    if (this.state === 'windup' && !this.K.boss) { const h = this.head(); ctx.save(); ctx.fillStyle = RED; ctx.font = `${30}px 'Black Han Sans'`; ctx.textAlign = 'center'; ctx.fillText('!', h[0] - cam, h[1] - 26); ctx.restore(); }
    if (this.ring && !this.K.boss) { const rx = this.ring.fixed ? this.ring.x : this.x, ry = this.ring.fixed ? this.ring.y : this.y; ctx.save(); ctx.strokeStyle = RED; ctx.globalAlpha = 0.6; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(rx - cam, ry, this.ring.r, this.ring.r * 0.28, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  }
}

// ================= 암기 =================
class Dart {
  constructor(from, tx, vy = 0, speed = 440) { this.x = from.x + from.face * 30; this.yh = from.y - from.height * 0.62; this.y = from.y; this.vx = Math.sign(tx - this.x) * speed; this.vy = vy; this.friendly = false; this.life = 3; this.owner = from; this.paper = !!from.K.talisman; }
  reflect(h) { if (this.friendly) return false; this.friendly = true; this.vy = 0; this.vx = h.face * 780; game.fx.text(this.x, this.yh - 30, '반사', RED, 0.6); sound.hit(0.4); game.combo.bonus('암기 반사', 4); return true; }
  update(dt) {
    this.x += this.vx * dt; this.life -= dt; const g = game;
    if (this.vy) { const ny = clamp(this.y + this.vy * dt, GT, GB); this.yh += ny - this.y; this.y = ny; }
    if (!this.friendly) { const h = g.hero; if (Math.abs(h.x - this.x) < 20 && Math.abs(h.y - this.y) < 26 && h.z < 60) { if (h.hurt(this, this.owner.K.dmg, 0.3)) this.life = 0; } }
    else for (const e of g.enemies) { if (!e.dead && !e.airborne && Math.abs(e.x - this.x) < 24 && Math.abs(e.y - this.y) < 28) { e.hit(g.hero, { dmg: 8, kind: 'blast', vx: 520, vy: 300, stop: 60, sfx: '퍽', p: 0.7 }); this.life = 0; break; } }
  }
  draw() { const x = this.x - game.cam; ctx.save(); ctx.strokeStyle = this.friendly ? 'rgba(166,45,50,0.5)' : 'rgba(23,23,25,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, this.yh); ctx.lineTo(x - Math.sign(this.vx) * 46, this.yh); ctx.stroke();
    if (this.paper) { ctx.translate(x, this.yh); ctx.rotate(Math.sin(performance.now() / 60) * 0.5); ctx.fillStyle = this.friendly ? RED : '#efe6cf'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillRect(-6, -14, 12, 28); ctx.strokeRect(-6, -14, 12, 28); ctx.fillStyle = INK; ctx.fillRect(-2, -9, 4, 3); ctx.fillRect(-3, -3, 6, 2); ctx.fillRect(-2, 3, 4, 5); ctx.restore(); return; }
    ctx.translate(x, this.yh); ctx.rotate(performance.now() / 35); ctx.lineJoin = 'round'; ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.fillStyle = this.friendly ? RED : '#c9cdd4';
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4 : 13, a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, 7); ctx.fill(); ctx.restore(); ctx.fillStyle = 'rgba(40,30,20,0.2)'; ctx.beginPath(); ctx.ellipse(x, this.y, 6, 2, 0, 0, 7); ctx.fill(); }
}

// ================= 땅울림(점프로 넘어야 하는 파동) =================
class GroundWave {
  constructor(from, dir, speed = 380, dmg = 11) { this.x = from.x + dir * 50; this.y = from.y; this.vx = dir * speed; this.dmg = dmg; this.owner = from; this.life = 2.2; this.friendly = false; this.hitDone = false; }
  reflect() { return false; }
  update(dt) {
    this.x += this.vx * dt; this.life -= dt; const h = game.hero;
    if (!this.hitDone && Math.abs(h.x - this.x) < 30 && Math.abs(h.y - this.y) < 38 && h.z < 26 && h.hurt(this, this.dmg, 0.7)) this.hitDone = true;
    if (Math.random() < 0.3) game.fx.dust(this.x, this.y);
  }
  draw() { const x = this.x - game.cam, k = Math.min(1, this.life); ctx.save(); ctx.globalAlpha = 0.75 * k; ctx.strokeStyle = INK; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.lineWidth = 7 - i * 2; ctx.beginPath(); ctx.ellipse(x - Math.sign(this.vx) * i * 16, this.y, 16 + i * 6, 30 - i * 6, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    ctx.restore(); }
}

// ================= 보스 패턴 표 =================
// 각 패턴: 예고(wind 초, windPose 자세, ring 경고 고리 [시작,끝]) → 실행(actPose, len 초; once 한 번 / tick 매 프레임)
const noMinions = e => !game.enemies.some(o => o.summoner === e && !o.dead);
function hitFront(e, range, dmg, power, jumpZ = 999) { if (e.K.boss && range > 250) game.fx.stamp('crane', e.x + e.face * range * 0.55, e.y - 78, range * 1.35, 'right', e.face); const h = game.hero, fx = (h.x - e.x) * e.face; if (Math.abs(h.y - e.y) < 44 && fx > -30 && fx < range && h.z < jumpZ) h.hurt(e, dmg, power); }
function quakeAt(e, x, y, r, dmg) { const h = game.hero; game.fx.groundWave(x, y, r); if (e.K.boss) game.fx.stamp('peaks', x, y + 10, r * 1.9, 'grow'); game.shake(6); sound.tear(); if (Math.hypot(h.x - x, (h.y - y) * 2) < r && h.z < 40) h.hurt(e, dmg, 1); }
function summon(e, n) {
  const g = game, h = g.hero, [x0, x1] = g.stage.bounds(e.panel);
  for (let i = 0; i < n; i++) { const x = i % 2 ? x1 - 60 : x0 + 60, m = g.spawn('thug', x, clamp(h.y + rnd(-50, 50), GT, GB), e.panel, true); m.summoner = e; m.cool = rnd(0.8, 1.6); if (e.K.shadeMinions) m.tint = 'brightness(0.35) contrast(1.3)'; }
  e.iron = true; e.ironName = e.K.ironName || '결계 파괴'; const hh = e.head(); g.fx.text(hh[0], hh[1] - 60, '날려 부딪히면 해제', INK, 0.6);
}
// 패턴 공장: 같은 모양의 패턴을 이름·수치만 바꿔 여러 보스가 쓴다
const PAT = {
  sweep: (label, reach, dmg, w = 35) => ({ id: 'sweep', label, w, wind: 0.7, windLow: 0.5, windPose: EP.wind, actPose: EP.strike, len: 0.6, ring: [reach, 60], once(e, g) { g.fx.arc(e, 2, reach, true); sound.whoosh(0.9); g.shake(4); hitFront(e, reach + 5, dmg, 0.9, 45); } }),
  slam: (label, r, dmg, w = 30) => ({ id: 'slam', label, w, wind: 0.9, windLow: 0.7, windPose: EP.wind, actPose: EP.hitGut, len: 0.7, ring: [40, r], once(e) { quakeAt(e, e.x + e.face * 40, e.y, r, dmg); } }),
  rush: (label, speed, dmg, w = 30) => ({ id: 'dash', label, w, wind: 0.55, windLow: 0.42, windPose: EP.wind, actPose: EP.strike, len: 0.55,
    tick(e, g, h, dt) { if (e.t > 0.4) return; e.x += e.face * speed * dt; const fx = (h.x - e.x) * e.face; if (!e.qHit && Math.abs(h.y - e.y) < 40 && fx > -40 && fx < 60 && h.z < 45) { e.qHit = true; h.hurt(e, dmg, 0.9); } } }),
  fan: (label, n, speed, w = 35) => ({ id: 'fan', label, w, wind: 0.6, windLow: 0.45, windPose: EP.wind, actPose: EP.strike, len: 0.55, once(e, g, h) { const c = (n - 1) / 2; for (let i = 0; i < n; i++) g.projectiles.push(new Dart(e, h.x, (i - c) * 90, speed)); sound.whoosh(0.6); } }),
  wave: (label, speed, dmg, w = 35) => ({ id: 'wave', label, w, wind: 0.7, windLow: 0.5, windPose: EP.hitGut, actPose: EP.strike, len: 0.6, once(e, g) { g.projectiles.push(new GroundWave(e, e.face, speed, dmg)); g.shake(5); sound.hit(0.6); } }),
  dive: (label, r, dmg, w = 30) => ({ id: 'dive', label, w, wind: 0.9, windLow: 0.7, windPose: EP.launch, actPose: EP.hitGut, len: 0.6, ring: [30, r], fixed: true,
    start(e, g, h) { e.tx = h.x; e.ty = h.y; }, windTick(e, g, h, dt, k) { e.z = Math.sin(Math.min(1, k * 1.4) * Math.PI / 2) * 260; }, once(e) { e.x = e.tx; e.y = e.ty; e.z = 0; quakeAt(e, e.x, e.y, r, dmg); } }),
  call: (label, n, w = 25) => ({ id: 'call', label, w, when: noMinions, wind: 0.6, windPose: EP.block, actPose: EP.block, len: 0.5, recover: 0, cool: 1.4, once(e) { sound.gong(); summon(e, n); } }),
  guard: (label, t, w = 18) => ({ id: 'shield', label, w, instant(e) { e.setState('shield'); e.shieldT = t; } }),
};
const BOSSES = {
  danju: { chase: 150, pats: [
    { id: 'sweep', label: '철권 휩쓸기', w: 34, wind: 0.7, windLow: 0.55, windPose: EP.wind, actPose: EP.strike, len: 0.7, ring: [200, 60], once(e, g) { g.fx.arc(e, 2, 210, true); sound.whoosh(); g.shake(5); hitFront(e, 215, 14, 0.9, 45); } },
    { id: 'slam', label: '내려찍기', w: 38, wind: 0.9, windPose: EP.wind, actPose: EP.hitGut, len: 0.7, ring: [40, 220], once(e) { quakeAt(e, e.x + e.face * 40, e.y, 215, 16); } },
    { id: 'call', label: '손뼉 — 졸개 호출', w: 28, when: noMinions, wind: 0.6, windPose: EP.block, actPose: EP.block, len: 0.5, recover: 0, cool: 1.6, once(e) { sound.gong(); summon(e, 2); } },
  ] },
  cheongsa: { chase: 240, pats: [
    { id: 'fan', label: '부채꼴 암기', w: 40, wind: 0.6, windLow: 0.45, windPose: EP.wind, actPose: EP.strike, len: 0.55, once(e, g, h) { for (const vy of [-110, 0, 110]) g.projectiles.push(new Dart(e, h.x, vy, 520)); sound.whoosh(); } },
    { id: 'dive', label: '공중 급습', w: 30, wind: 0.9, windPose: EP.launch, actPose: EP.hitGut, len: 0.6, ring: [30, 110], fixed: true,
      start(e, g, h) { e.tx = h.x; e.ty = h.y; }, windTick(e, g, h, dt, k) { e.z = Math.sin(Math.min(1, k * 1.4) * Math.PI / 2) * 260; },
      once(e) { e.x = e.tx; e.y = e.ty; e.z = 0; quakeAt(e, e.x, e.y, 110, 13); } },
    { id: 'dash', label: '수평 돌진', w: 30, wind: 0.5, windPose: EP.wind, actPose: EP.block, len: 0.55,
      tick(e, g, h, dt) { if (e.t > 0.4) return; e.x += e.face * 950 * dt; const fx = (h.x - e.x) * e.face; if (!e.qHit && Math.abs(h.y - e.y) < 40 && fx > -40 && fx < 50 && h.z < 45) { e.qHit = true; h.hurt(e, 12, 0.9); } } },
  ] },
  boss: { chase: 130, pats: [
    { id: 'rush', label: '철산붕', w: 45, wind: 0.75, windLow: 0.55, windPose: EP.wind, actPose: EP.strike, len: 1.0, ring: [150, 20],
      tick(e, g, h, dt) { const k = Math.floor(e.t / 0.22); if (e.t < 0.66) e.x += e.face * 260 * dt; if (k > e.hitsDone - 1 && k < 3 && e.t % 0.22 > 0.06) { e.hitsDone = k + 1; g.fx.arc(e, 3, 150, true); sound.whoosh(); hitFront(e, 170, 12, 0.8); } } },
    { id: 'quake', label: '진지장', w: 35, wind: 1.0, windPose: EP.kneel, actPose: e => e.t < 0.12 ? EP.kneel : EP.idle, len: 0.8, ring: [30, 240], once(e) { quakeAt(e, e.x, e.y, 250, 18); } },
    { id: 'shield', label: '금강세', w: 20, instant(e) { e.setState('shield'); e.shieldT = 2.6; } },
  ] },
  baekmuk: { chase: 200, pats: [
    { id: 'inkwave', label: '먹빛 지면파', w: 45, wind: 0.7, windLow: 0.5, windPose: EP.hitGut, actPose: EP.strike, len: 0.6, once(e, g) { g.projectiles.push(new GroundWave(e, e.face, 420, 13)); g.shake(6); sound.hit(0.6); } },
    { id: 'seal', label: '경계 봉인 — 묵영 소환', w: 35, when: noMinions, wind: 0.6, windPose: EP.wind, actPose: EP.block, len: 0.5, recover: 0, cool: 1.4, once(e) { sound.gong(); summon(e, 2); } },
    { id: 'sweep', label: '붓 휩쓸기', w: 25, wind: 0.6, windPose: EP.hitGut, actPose: EP.strike, len: 0.6, ring: [180, 60], once(e, g) { g.fx.arc(e, 2, 200, true); hitFront(e, 200, 13, 0.9, 45); } },
  ] },
  hanwol: { chase: 260, pats: [
    PAT.fan('서리 부채', 5, 560, 40), PAT.dive('설풍낙', 130, 14, 28), PAT.sweep('빙선 휩쓸기', 230, 14, 30),
    { id: 'blizzard', label: '빙결 회오리 — 뛰어라', w: 22, wind: 0.8, windLow: 0.6, windPose: EP.block, actPose: EP.strike, len: 0.9, once(e, g) { for (const d of [-1, 1]) g.projectiles.push(new GroundWave(e, d, 430, 12)); g.shake(6); sound.tear(); } },
  ] },
  takrang: { chase: 200, pats: [
    PAT.sweep('쇠닻 휘두르기', 280, 17, 38), PAT.slam('닻 내려찍기', 260, 18, 30),
    { id: 'pull', label: '쇠사슬 끌어당기기', w: 26, wind: 0.65, windLow: 0.5, windPose: EP.wind, actPose: EP.strike, len: 0.55, once(e, g, h) { g.fx.path(e.center(), h.center(), true); sound.block(); if (Math.abs(h.y - e.y) < 60 && (h.x - e.x) * e.face > 0 && Math.abs(h.x - e.x) < 460 && h.z < 70 && h.hurt(e, 7, 0.1)) { h.pullTo(e.x + e.face * 95); g.shake(5); } } },
    PAT.call('수적 호출', 3, 20),
  ] },
  hyeonmuk: { chase: 190, pats: [
    { id: 'rush', label: '쇄풍 사연격', w: 34, wind: 0.6, windLow: 0.45, windPose: EP.wind, actPose: EP.strike, len: 1.0, ring: [170, 30],
      tick(e, g, h, dt) { const k = Math.floor(e.t / 0.2); if (e.t < 0.7) e.x += e.face * 240 * dt; if (k > e.hitsDone - 1 && k < 4 && e.t % 0.2 > 0.05) { e.hitsDone = k + 1; g.fx.arc(e, k % 2 ? 2 : 1, 160, k === 3); sound.whoosh(0.7); hitFront(e, 175, 9, 0.6); } } },
    { id: 'palm', label: '진악장', w: 30, wind: 0.6, windLow: 0.45, windPose: EP.wind, actPose: EP.strike, len: 0.6, ring: [280, 80], once(e, g) { g.fx.wave(e.x + e.face * 60, e.y, e.face, false); hitFront(e, 300, 16, 1); } },
    { id: 'blink', label: '무영보 — 등 뒤', w: 26, wind: 0.5, windLow: 0.38, windPose: EP.block, actPose: EP.strike, len: 0.5, once(e, g, h) { const from = e.center(); e.x = h.x - h.face * 110; e.y = h.y; e.face = h.face; g.fx.path(from, e.center(), true); g.fx.arc(e, 3, 190, true); sound.whoosh(1); hitFront(e, 195, 14, 0.9, 50); } },
    PAT.slam('천근 지면파', 300, 16, 22),
    PAT.call('묵영진', 3, 22),
  ] },
  baekmyeon: { chase: 250, pats: [
    PAT.sweep('긴 소매', 330, 15, 36),
    { id: 'dance', label: '세 박자 춤', w: 30, wind: 0.6, windLow: 0.45, windPose: EP.block, actPose: e => Math.floor(e.t / 0.12) % 2 ? EP.strike : EP.wind, len: 1.05,
      tick(e, g, h, dt) { const k = Math.floor(e.t / 0.32); e.x += e.face * 210 * dt; if (k > e.hitsDone - 1 && k < 3 && e.t % 0.32 > 0.08) { e.hitsDone = k + 1; e.face = h.x > e.x ? 1 : -1; g.fx.arc(e, 2, 210, k === 2); sound.whoosh(0.6); hitFront(e, 215, 10, 0.6, 45); } } },
    PAT.dive('탈 벗은 척', 120, 15, 22), PAT.call('가짜 붉은 띠들', 3, 20),
  ] },
  moran: { chase: 210, pats: [
    PAT.sweep('고무래 휘두르기', 300, 18, 34), PAT.slam('소금 찍기', 270, 19, 26),
    { id: 'salt', label: '소금 물결', w: 26, wind: 0.8, windLow: 0.6, windPose: EP.hitGut, actPose: EP.strike, len: 1.1, tick(e, g) { const k = Math.floor(e.t / 0.36); if (k > e.hitsDone - 1 && k < 3) { e.hitsDone = k + 1; g.projectiles.push(new GroundWave(e, e.face, 360 + k * 90, 13)); g.shake(4); sound.hit(0.5); } } },
    { id: 'rake', label: '긁어 당기기', w: 22, wind: 0.6, windLow: 0.48, windPose: EP.block, actPose: EP.strike, len: 0.55, once(e, g, h) { g.fx.arc(e, 2, 320, true); sound.block(); if (Math.abs(h.y - e.y) < 50 && (h.x - e.x) * e.face > 0 && Math.abs(h.x - e.x) < 380 && h.z < 40 && h.hurt(e, 8, 0.1)) h.pullTo(e.x + e.face * 95); } },
  ] },
  geumsan: { chase: 260, pats: [
    PAT.fan('주판알 다섯', 5, 520, 36),
    { id: 'beads', label: '셈 다시 하기', w: 24, wind: 0.5, windPose: EP.block, actPose: EP.strike, len: 1.3, tick(e, g, h) { const k = Math.floor(e.t / 0.24); if (k > e.hitsDone - 1 && k < 5) { e.hitsDone = k + 1; e.face = h.x > e.x ? 1 : -1; g.projectiles.push(new Dart(e, h.x, clamp((h.y - e.y) * 1.4, -160, 160), 600)); sound.whoosh(0.4); } } },
    PAT.rush('배로 밀기', 820, 16, 24), PAT.guard('값 올리기', 2, 16), PAT.call('흥정꾼 호출', 3, 20),
  ] },
  gongya: { chase: 200, pats: [
    { id: 'strokes', label: '네 획', w: 32, wind: 0.65, windLow: 0.48, windPose: EP.wind, actPose: e => Math.floor(e.t / 0.14) % 2 ? EP.strike : EP.wind, len: 1.35,
      tick(e, g, h, dt) { const k = Math.floor(e.t / 0.3); if (e.t < 1.2) e.x += e.face * 230 * dt; if (k > e.hitsDone - 1 && k < 4 && e.t % 0.3 > 0.07) { e.hitsDone = k + 1; e.face = h.x > e.x ? 1 : -1; g.fx.arc(e, 1 + k % 3, 230, k === 3); sound.whoosh(0.7); hitFront(e, 235, k === 3 ? 15 : 9, 0.6); } } },
    { id: 'blot', label: '번지는 먹', w: 24, wind: 0.9, windLow: 0.7, windPose: EP.hitGut, actPose: EP.hitGut, len: 1.1, tick(e) { const k = Math.floor(e.t / 0.35); if (k > e.hitsDone - 1 && k < 3) { e.hitsDone = k + 1; quakeAt(e, e.x + e.face * (60 + k * 170), e.y, 150, 14); } } },
    { id: 'vanish', label: '지운 자리', w: 24, wind: 0.5, windLow: 0.36, windPose: EP.block, actPose: EP.strike, len: 0.55, once(e, g, h) { const from = e.center(); e.x = clamp(h.x - h.face * 120, g.stage.bounds(e.panel)[0] + 40, g.stage.bounds(e.panel)[1] - 40); e.y = h.y; e.face = h.x > e.x ? 1 : -1; g.fx.path(from, e.center(), true); g.fx.arc(e, 3, 210, true); sound.whoosh(1); hitFront(e, 215, 15, 0.9, 50); } },
    PAT.wave('붓 끌기', 480, 14, 18), PAT.call('이름 없는 그림자', 3, 22),
  ] },
  m_gaksi: { chase: 220, pats: [PAT.dive('재주넘기', 120, 13), PAT.sweep('부채춤', 210, 13), PAT.call('탈춤패', 2, 20)] },
  m_galgwi: { chase: 190, pats: [PAT.sweep('갈퀴 긁기', 230, 14, 36), PAT.rush('소금 가마 밀기', 820, 14), PAT.slam('갈퀴 찍기', 210, 14, 24)] },
  m_hopae: { chase: 300, pats: [PAT.fan('호패 던지기', 4, 560, 40), PAT.wave('낙인', 420, 13, 28), PAT.call('일꾼 부르기', 2, 22)] },
  m_ugom: { chase: 150, pats: [PAT.slam('내려찍기', 190, 12), PAT.rush('몸통 박치기', 700, 11), PAT.sweep('팔 휘두르기', 170, 11)] },
  m_sabi: { chase: 210, pats: [PAT.rush('창 돌격', 900, 12, 40), PAT.sweep('창 회전베기', 230, 12)] },
  m_gangu: { chase: 150, pats: [PAT.rush('방패 돌진', 760, 13, 34), PAT.guard('철벽', 2.2), PAT.slam('방패 내려찍기', 200, 13)] },
  m_mujin: { chase: 240, pats: [PAT.wave('진각파', 400, 13, 40), PAT.slam('진각', 240, 14), PAT.call('제자 호출', 2)] },
  m_yeon: { chase: 230, pats: [PAT.rush('섬광 돌파', 1100, 14, 40), PAT.fan('비수 세 자루', 3, 600), PAT.dive('낙섬', 110, 13, 20)] },
  m_pyo: { chase: 220, pats: [PAT.dive('비각 낙하', 120, 13), PAT.rush('질풍각', 950, 13), PAT.sweep('선풍각', 200, 13)] },
  mukcheon: { chase: 180, pats: [
    { id: 'palm', label: '무영장', w: 40, wind: 0.6, windLow: 0.45, windPose: EP.wind, actPose: EP.strike, len: 0.6, ring: [260, 80], once(e, g) { g.fx.wave(e.x + e.face * 60, e.y, e.face, false); hitFront(e, 290, 15, 1); } },
    { id: 'wave', label: '전역 지면파', w: 30, wind: 1.0, windPose: EP.block, actPose: EP.block, len: 0.8, ring: [40, 360], once(e) { quakeAt(e, e.x, e.y, 360, 16); } },
    { id: 'heaven', label: '흑천세', w: 30, when: noMinions, wind: 0.8, windPose: EP.hitGut, actPose: EP.hitGut, len: 0.6, recover: 0, cool: 1.2, once(e, g) { g.flash = 1; summon(e, 3); } },
  ] },
};

// ================= 적 지휘 =================
class Director {
  #tok = new Set();
  release(e) { this.#tok.delete(e); }
  onDodge(h) { for (const e of game.enemies) if ((e.state === 'strike' && e.t < 0.12 || e.state === 'windup' && e.t > 0.4) && Math.abs(e.x - h.x) < 220) { game.just(e); break; } }
  think(e, dt) {
    const g = game, h = g.hero, dx = h.x - e.x, ady = Math.abs(h.y - e.y), d = Math.abs(dx);
    if (e.state !== 'strike' && e.state !== 'bossAct') e.face = dx > 0 ? 1 : -1;
    e.cool -= dt;
    if (e.K.ai) return this[e.K.ai](e, dt, dx, ady, d);
    const windLen = e.M.windup || 0.6, ranged = !!e.K.ranged;
    if (e.state === 'windup') { if (e.t >= windLen) { e.setState('strike'); e.struck = false; e.x += e.face * (e.M.lunge || 0); } return; }
    if (e.state === 'strike') {
      if (e.M.dash && e.t < 0.3) { e.x += e.face * e.M.dash * dt; const fx = (h.x - e.x) * e.face; if (!e.struck && Math.abs(h.y - e.y) < 34 && fx > -30 && fx < 60 && h.z < 50) { e.struck = true; h.hurt(e, e.M.dmg, e.M.power || 0.8); } }
      else if (!e.M.dash) this.resolve(e);
      if (e.t > 0.45) { this.release(e); e.cool = rnd(1.1, 2.4) * (e.K.coolMul || 1) * (e.coolMul || 1); if (e.K.parry) { e.setState('recover'); const hh = e.head(); g.fx.text(hh[0], hh[1] - 36, '빈틈!', RED, 0.6); } else e.setState('idle'); }
      return;
    }
    if (e.state === 'taunt') return;
    const attacker = !e.passive && (this.#tok.has(e) || (this.#tok.size < g.level.attackers && e.cool <= 0 && h.hp > 0));
    if (attacker && !this.#tok.has(e)) { this.#tok.add(e); e.pickMove(); }
    const side = e.x < h.x ? -1 : 1, q = attacker ? 0 : this.rank(e, side);
    const want = ranged ? 320 + q * 30 : attacker ? e.M.reach - 10 : (e.K.stand || 185) + q * 62;
    const tx = h.x + side * want, ty = attacker ? h.y : clamp(lerp(GT, GB, 0.5 + [0.36, -0.36, 0.08][q % 3]) + (e.phase - 0.5) * 24, GT, GB);
    const mx = tx - e.x, my = ty - e.y, m = Math.hypot(mx, my);
    if (m > 14) { const sp = e.K.speed * e.pace * (attacker ? 1.4 : 0.8); e.x += mx / m * sp * dt; e.y += my / m * sp * 0.6 * dt; e.walkT += sp * dt * (Math.abs(mx) > Math.abs(my) && mx * e.face < 0 ? -0.8 : 1); if (Math.abs(mx) > Math.abs(my) && mx * e.face < 0) { e.x -= mx / m * sp * dt * 0.35; } if (e.state !== 'walk') e.setState('walk'); }
    else if (e.state !== 'idle') e.setState('idle');
    else if (!attacker && e.t > 0.8 && Math.random() < dt * 0.35 && !e.K.boss) e.setState('taunt');
    if (attacker && e.cool <= 0 && ady < 28 && (ranged ? d < 440 : d < e.M.reach + 12)) { e.setState('windup'); sound.warn(); }
  }
  // 같은 쪽에서 기다리는 적 가운데 몇 번째로 가까운가 — 줄마다 다른 자리에 세운다
  rank(e, side) { const h = game.hero, d = Math.abs(e.x - h.x); return game.enemies.filter(o => o !== e && !o.dead && !o.K.boss && !this.#tok.has(o) && (o.x < h.x ? -1 : 1) === side && Math.abs(o.x - h.x) < d).length; }
  resolve(e) {
    const g = game, h = g.hero;
    if (e.struck || e.t < 0.04) return;
    e.struck = true;
    if (e.K.ranged) { g.projectiles.push(new Dart(e, h.x)); return; }
    if (e.K.quakeWave) { g.projectiles.push(new GroundWave(e, e.face)); g.shake(5); sound.hit(0.5); return; }
    if (e.K.slam) { g.fx.groundWave(e.x + e.face * 50, e.y, 160); g.shake(7); sound.hit(0.7); if (Math.abs(h.y - e.y) < 34 && Math.abs(h.x - (e.x + e.face * 50)) < 120 && h.z < 30) h.hurt(e, e.K.dmg, 1); return; }
    const dx = (h.x - e.x) * e.face;
    if (Math.abs(h.y - e.y) < 32 && dx > -20 && dx < e.M.reach + 25 && h.z < 70) h.hurt(e, e.M.dmg, e.M.power || 0.5);
  }
  // 호신강기: 보스를 오래 묶어 두면 주변을 튕겨낸다 — 몰아치다 한 번 빠지는 박자가 필요
  burst(e) {
    const g = game, h = g.hero, c = e.center(); e.poise = 0; e.stagger = 0; e.cool = 0.35;
    g.fx.groundWave(e.x, e.y, 230); g.fx.stamp('swirl', e.x, e.y - 10, 520, 'spread'); g.shake(6); sound.tear();
    if (Math.hypot(h.x - e.x, (h.y - e.y) * 2) < 230 && h.state !== 'dodge') { h.hurt(e, 9, 1.2); h.knock(Math.sign(h.x - e.x) || 1); }
  }
  // 보스: 패턴 표(BOSSES)를 따라 예고 → 실행 → 빈틈을 반복
  boss(e, dt, dx, ady, d) {
    const g = game, h = g.hero, B = BOSSES[e.K.pats || e.kind], P = e.P;
    if (e.iron && noMinions(e)) e.iron = false;
    if (!e.phase2 && e.hp < e.maxhp * 0.5) { e.phase2 = true; const hh = e.head(); g.fx.stamp('ring', e.x, hh[1] + 70, 330, 'circle'); g.shake(6); sound.tear(); e.cool = 0; }
    if (e.burstT > 0) { e.burstT -= dt; if (e.burstT <= 0) this.burst(e); return; }
    if (e.state === 'bossWind') {
      e.windT -= dt; const k = 1 - e.windT / e.windMax;
      if (e.ring && P.ring) e.ring.r = lerp(P.ring[0], P.ring[1], k);
      if (P.windTick) P.windTick(e, g, h, dt, k);
      if (e.windT <= 0) { e.setState('bossAct'); e.qDone = false; e.qHit = false; e.hitsDone = 0; }
      return;
    }
    if (e.state === 'bossAct') {
      if (P.once && !e.qDone && e.t > 0.05) { e.qDone = true; P.once(e, g, h); }
      if (P.tick) P.tick(e, g, h, dt);
      if (e.t > P.len) { const k = e.phase2 ? 0.55 : 1; e.z = 0; e.setState('idle'); e.cool = (P.cool === undefined ? 1.1 : P.cool) * k * (e.coolMul || 1); e.stagger = (P.recover === undefined ? 0.8 : P.recover) * (e.phase2 ? 0.6 : 1); if (e.phase2 && Math.random() < 0.35) { e.cool = 0; e.stagger = 0; } }
      return;
    }
    if (e.state === 'shield') { e.shieldT -= dt; if (e.shieldT <= 0) { e.setState('idle'); e.cool = 0.6; } return; }
    const side = e.x < h.x ? -1 : 1, tx = h.x + side * B.chase, mx = tx - e.x, my = h.y - e.y, m = Math.hypot(mx, my);
    if (m > 16) { e.x += mx / m * e.K.speed * dt; e.y += my / m * e.K.speed * 0.6 * dt; e.walkT += e.K.speed * dt * (mx * e.face < 0 ? -0.8 : 1); if (e.state !== 'walk') e.setState('walk'); } else if (e.state !== 'idle') e.setState('idle');
    if (e.cool > 0 || (d > B.chase + 180 && e.cool > -2)) return;
    const opts = B.pats.filter(p => !p.when || p.when(e)), tot = opts.reduce((t, p) => t + p.w, 0);
    let r = Math.random() * tot, N = opts[0]; for (const p of opts) { r -= p.w; if (r <= 0) { N = p; break; } }
    e.P = N; e.pat = N.id;
    if (N.instant) { N.instant(e, g, h); return; }
    e.setState('bossWind'); e.windMax = e.windT = (e.hp < e.maxhp * 0.5 && N.windLow) || N.wind; e.windMax = e.windT *= 1.12; if (N.ring) sound.bossWarn(); else sound.warn();
    if (N.start) N.start(e, g, h);
    e.ring = N.ring ? { r: N.ring[0], fixed: !!N.fixed, x: N.fixed ? h.x : e.x, y: N.fixed ? h.y : e.y } : null;
  }
}

// ================= 날씨 =================
// 화면 앞에 흩날리는 것들. n 개수, vx·vy 속도, draw 한 알 그리기(한 번에 이어 그려 가볍게)
const SKY = {
  rain:  { n: 80, vx: -150, vy: 900, col: 'rgba(52,56,70,0.42)', w: 1.6, line: [-3, 18] },
  snow:  { n: 60, vx: -45, vy: 75, col: 'rgba(120,122,130,0.55)', dot: 2.4, sway: 22 },
  leaf:  { n: 14, vx: -75, vy: 42, col: 'rgba(110,72,38,0.7)', w: 3.4, line: [6, 3], sway: 40 },
  bamboo: { n: 16, vx: -90, vy: 55, col: 'rgba(74,92,66,0.7)', w: 2.6, line: [11, 3], sway: 34 },
  ember: { n: 26, vx: 30, vy: -60, col: 'rgba(186,84,34,0.75)', dot: 1.8, sway: 26 },
  dust:  { n: 22, vx: -14, vy: 6, col: 'rgba(90,72,48,0.35)', dot: 1.7, sway: 12 },
};
class Weather {
  constructor() { this.k = null; this.a = 0; this.p = []; }
  update(dt, kind) {
    if (kind !== this.k) { this.a -= dt * 2; if (this.a > 0) return; this.a = 0; this.k = kind; const S = SKY[kind]; this.p = S ? Array.from({ length: S.n }, () => ({ x: rnd(0, W), y: rnd(0, H), z: rnd(0.6, 1.3), f: rnd(0, 6) })) : []; }
    const S = SKY[this.k]; if (!S) return; this.a = Math.min(1, this.a + dt * 1.2);
    for (const q of this.p) { q.f += dt; q.x += (S.vx + (S.sway ? Math.sin(q.f * 1.7) * S.sway : 0)) * q.z * dt; q.y += S.vy * q.z * dt; if (q.x < -20) q.x += W + 40; if (q.x > W + 20) q.x -= W + 40; if (q.y > H + 20) q.y -= H + 40; if (q.y < -20) q.y += H + 40; }
  }
  draw() {
    const S = SKY[this.k]; if (!S || this.a <= 0) return; ctx.save(); ctx.globalAlpha = Math.max(0, this.a); ctx.beginPath();
    if (S.line) { ctx.strokeStyle = S.col; ctx.lineWidth = S.w; ctx.lineCap = 'round'; for (const q of this.p) { const t = S.sway ? Math.sin(q.f * 2.3) : 1; ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + S.line[0] * q.z, q.y + S.line[1] * q.z * t); } ctx.stroke(); }
    else { ctx.fillStyle = S.col; for (const q of this.p) { ctx.moveTo(q.x + 3, q.y); ctx.arc(q.x, q.y, S.dot * q.z, 0, 7); } ctx.fill(); }
    ctx.restore();
  }
}

// ================= 무대 =================
// pool: 그 장에 나오는 적과 뽑힐 비중 / panels: 칸 수(마지막 칸은 보스) / waves: 칸마다 몰려오는 무리 수 / size: 한 무리 인원
const INN = { name: '잔월객잔', hub: true, bg: 'inn', gf: 0.66, weather: 'dust', panels: 1, waves: 0, size: [0, 0], elite: 0, pool: {} };
const CHAPTERS = [
  { name: '1장 · 잔월객잔', bg: 'bg1', gf: 0.665, scenes: [{ from: 0, bg: 'bg1', weather: 'leaf' }, { from: 2, bg: 'bg1b', weather: 'ember', market: true }, { from: 4, bg: 'bg1c', weather: 'rain' }], folk: [{ id: 'duchi', panel: 2, x: 1180, y: 322, until: 'mid' }], talk: TALKS[0], boss: 'danju', mid: 'm_ugom', openCut: ['cut3', '다시, 붉은 띠'], bossCut: ['cut4', '단주악'], panels: 5, waves: 2, size: [3, 5], elite: 0,
    pool: { thug: 6, spear: 2 }, star: 'yh3',
    story: ['흑천맹을 떠나 숨어 살던 진무혁의 객잔에 징세관 단주악이 들이닥친다.', '찻잔이 깨지던 밤, 그는 다시 붉은 띠를 맨다.'] },
  { name: '2장 · 죽림추혼', weather: 'bamboo', bg: 'bg2', gf: 0.535, scenes: [{ from: 0, bg: 'bg2', weather: 'bamboo' }, { from: 2, bg: 'bg2b', weather: 'bamboo' }, { from: 4, bg: 'bg2c', weather: 'dust' }], folk: [{ id: 'yeonsil', panel: 2, x: 1200, y: 322, until: 'mid' }, { id: 'meokdol', panel: 2, x: 1110, y: 348, until: 'mid' }], talk: TALKS[1], boss: 'cheongsa', mid: 'm_sabi', openCut: ['cut5', '밀서'], bossCut: ['cut6', '청사령'], panels: 5, waves: 3, size: [4, 6], elite: 0.12,
    pool: { thug: 5, spear: 2, bigak: 2, thrower: 2, brute: 1 }, star: 'nohit',
    story: ['단주악이 남긴 말 — 사부의 죽음은 사고가 아니었다.', '대나무 숲 너머, 그 밤의 밀서를 쫓는다.'] },
  { name: '3장 · 흑천산문', weather: 'dust', bg: 'bg3', gf: 0.65, scenes: [{ from: 0, bg: 'bg3', weather: 'dust' }, { from: 2, bg: 'bg3b', weather: 'leaf' }, { from: 4, bg: 'bg3c', weather: 'dust' }], folk: [{ id: 'sohae', panel: 2, x: 1200, y: 322, until: 'mid' }], talk: TALKS[2], boss: 'boss', mid: 'm_gangu', bossCut: ['cut2', '철산귀'], panels: 6, waves: 3, size: [4, 6], elite: 0.18,
    pool: { thug: 4, spear: 2, shield: 2, monk: 2, brute: 2, thrower: 2, bigak: 1 }, star: 'breaks',
    story: ['밀서가 가리킨 곳은 흑천맹 산문.', '그 앞을 막아선 것은 옛 동료 철산귀였다. "돌아올 줄 알았다."'] },
  { name: '4장 · 무명비고', weather: 'dust', bg: 'bg4', gf: 0.64, scenes: [{ from: 0, bg: 'bg4', weather: 'dust' }, { from: 2, bg: 'bg4b', weather: 'ember' }, { from: 4, bg: 'bg4c', weather: 'dust' }], folk: [{ id: 'doyun', panel: 2, x: 1200, y: 322, until: 'mid' }], talk: TALKS[3], boss: 'baekmuk', mid: 'm_mujin', openCut: ['cut7', '지워진 이름'], bossCut: ['cut8', '백묵사'], panels: 6, waves: 3, size: [5, 7], elite: 0.24,
    pool: { thug: 4, shield: 2, monk: 2, bigak: 2, hook: 1, seal: 1, thrower: 2, spear: 1 }, star: 'grade',
    story: ['철산귀가 쓰러지며 말했다. "비고에 가 봐라."', '흑천맹은 무인들의 이름과 무공을 지워 왔다.'] },
  { name: '5장 · 묵천대전', weather: 'ember', bg: 'bg5', gf: 0.64, scenes: [{ from: 0, bg: 'bg5', weather: 'ember' }, { from: 3, bg: 'bg5b', weather: 'ember' }, { from: 5, bg: 'bg5c', weather: 'dust' }], folk: [{ id: 'harin', panel: 3, x: 1200, y: 322, until: 'mid' }], talk: TALKS[4], boss: 'mukcheon', mid: 'm_yeon', bossCut: ['cut9', '묵천존'], endCut: ['cut10', '파천'], panels: 7, waves: 3, size: [5, 8], elite: 0.32,
    pool: { thug: 4, flash: 2, hook: 1, brute: 2, shield: 2, monk: 1, bigak: 2, thrower: 2, spear: 1, seal: 1 }, star: 'yh5',
    story: ['지워진 명부에 사부의 이름이 있었다.', '검은 태양 아래, 맹주 묵천존이 기다린다.'] },
  { name: '6장 · 설령잔도', weather: 'snow', bg: 'bg6', gf: 0.64, scenes: [{ from: 0, bg: 'bg6', weather: 'snow' }, { from: 2, bg: 'bg6b', weather: 'dust' }, { from: 4, bg: 'bg6c', weather: 'snow' }], folk: [{ id: 'geosan', panel: 2, x: 1200, y: 322, until: 'mid' }], talk: TALKS[5], boss: 'hanwol', mid: 'm_cheongyeong', openCut: ['cut11', '설령'], bossCut: ['cut12', '한월'], panels: 6, waves: 3, size: [5, 8], elite: 0.34,
    pool: { thug: 3, spear: 2, bigak: 3, flash: 2, thrower: 3, shield: 1, seal: 1 }, star: 'nohit',
    story: ['쓰러진 묵천존이 웃었다. "나는 붓일 뿐. 쓰는 손은 북쪽에 있다."', '눈보라 치는 설령 잔도, 부채 소리가 먼저 들려왔다.'] },
  { name: '7장 · 탁류수채', weather: 'rain', bg: 'bg7', gf: 0.64, scenes: [{ from: 0, bg: 'bg7', weather: 'rain' }, { from: 3, bg: 'bg7b', weather: 'rain' }, { from: 5, bg: 'bg7c', weather: 'dust' }], folk: [{ id: 'yeoul', panel: 3, x: 1200, y: 322, until: 'mid' }], talk: TALKS[6], boss: 'takrang', mid: 'm_pyo', openCut: ['cut13', '탁류'], bossCut: ['cut14', '탁랑귀'], panels: 7, waves: 3, size: [5, 8], elite: 0.38,
    pool: { thug: 4, brute: 2, hook: 1, thrower: 2, spear: 2, monk: 2, shield: 2, bigak: 1 }, star: 'breaks',
    story: ['한월의 품에서 나온 것은 탁류수채로 가는 뱃길 표.', '비 내리는 강 위에서, 지워진 이름이 팔리고 있었다.'] },
  { name: '8장 · 천문각', weather: 'leaf', bg: 'bg8', gf: 0.64, scenes: [{ from: 0, bg: 'bg8', weather: 'leaf' }, { from: 3, bg: 'bg8b', weather: 'leaf' }, { from: 5, bg: 'bg8c', weather: 'dust' }], folk: [{ id: 'cheolsan', panel: 3, x: 1200, y: 322, until: 'mid' }], talk: TALKS[7], boss: 'hyeonmuk', mid: 'm_mukyeong', openCut: ['cut15', '사부'], bossCut: ['cut16', '현묵'], endCut: ['cut17', '해원'], panels: 7, waves: 3, size: [6, 8], elite: 0.42,
    pool: { thug: 3, flash: 2, hook: 1, brute: 2, shield: 2, monk: 2, bigak: 2, thrower: 2, spear: 1, seal: 1 }, star: 'yh5',
    story: ['장부의 마지막 장에 적힌 이름 — 현묵. 죽은 줄 알았던 사부.', '구름 위 천문각, 그는 처음부터 기다리고 있었다.'] },
  // ---- 2부 돌아온 이름 ----
  { name: '9장 · 백지마을', weather: 'leaf', bg: 'bg9', gf: 0.662, scenes: [{ from: 0, bg: 'bg9', weather: 'leaf' }, { from: 2, bg: 'bg2b', weather: 'bamboo' }, { from: 4, bg: 'bg9b', weather: 'dust' }], folk: [{ id: 'hansol', panel: 2, x: 1200, y: 322, until: 'mid' }], talk: TALKS[8], boss: 'baekmyeon', mid: 'm_gaksi', bossCut: ['cut18', '백면'], panels: 6, waves: 3, size: [5, 8], elite: 0.42,
    pool: { thug: 4, bigak: 3, flash: 2, thrower: 2, spear: 2, shield: 1 }, star: 'yh5',
    story: ['2부 · 돌아온 이름. 천이백서른한 사람의 이름을 모두 썼지만, 찾아가지 않는 마을이 있었다.', '종이를 뜨는 마을. 진무혁이라는 사람이 먼저 다녀갔다고 한다.'] },
  { name: '10장 · 거울 염전', weather: 'dust', bg: 'bg10', gf: 0.686, scenes: [{ from: 0, bg: 'bg10', weather: 'dust' }, { from: 3, bg: 'bg7b', weather: 'rain' }, { from: 5, bg: 'bg10b', weather: 'rain' }], folk: [{ id: 'makdong', panel: 3, x: 1200, y: 322, until: 'mid' }], talk: TALKS[9], boss: 'moran', mid: 'm_galgwi', bossCut: ['cut19', '모란'], panels: 7, waves: 3, size: [5, 8], elite: 0.44,
    pool: { thug: 4, hook: 1, brute: 3, spear: 2, monk: 2, shield: 2 }, star: 'breaks',
    story: ['손도장을 찍은 사람들은 남쪽 염전으로 팔려 갔다.', '하늘이 비치는 소금밭에서, 번호로 불리는 사람들이 가락만 남은 노래를 부른다.'] },
  { name: '11장 · 그림자 저자', weather: 'ember', bg: 'bg11', gf: 0.637, scenes: [{ from: 0, bg: 'bg11', weather: 'ember' }, { from: 3, bg: 'bg1b', weather: 'ember', market: true }, { from: 5, bg: 'bg11b', weather: 'ember' }], folk: [{ id: 'danbi', panel: 3, x: 1200, y: 322, until: 'mid' }], talk: TALKS[10], boss: 'geumsan', mid: 'm_hopae', bossCut: ['cut20', '금산'], panels: 7, waves: 3, size: [6, 8], elite: 0.46,
    pool: { thug: 3, thrower: 3, seal: 1, flash: 2, bigak: 2, hook: 1, brute: 2 }, star: 'grade',
    story: ['달 없는 밤, 산속에 장이 선다. 파는 물건은 사람의 이름.', '오늘의 마지막 물건은, 열다섯 살의 진무혁.'] },
  { name: '12장 · 이름 없는 무덤', weather: 'dust', bg: 'bg12', gf: 0.692, scenes: [{ from: 0, bg: 'bg12', weather: 'leaf' }, { from: 3, bg: 'bg8b', weather: 'leaf' }, { from: 5, bg: 'bg12b', weather: 'ember' }], folk: [{ id: 'hyeonga', panel: 3, x: 1200, y: 322, until: 'mid' }], talk: TALKS[11], boss: 'gongya', mid: 'm_yetnal', bossCut: ['cut21', '공야'], panels: 7, waves: 3, size: [6, 9], elite: 0.48,
    pool: { thug: 3, flash: 2, hook: 1, brute: 2, shield: 2, monk: 2, bigak: 2, thrower: 2, spear: 2, seal: 1 }, star: 'yh5',
    story: ['장부의 첫 줄은 글씨가 아니라 구멍이었다. 이름을 맨 처음 산 사람, 공야.', '글자 없는 비석이 끝없이 선 언덕에서, 그는 발소리만으로 이름의 무게를 센다.'] },
];
const PART1 = 8;
// 장별 별 3개: ★1 깨기, ★2 기준 시간 안에, ★3 장마다 다른 과제
const CHALLENGE = {
  yh3:    { text: '연환 3식 이상', ok: c => c.yh >= 3 },
  yh5:    { text: '연환 5식 이상', ok: c => c.yh >= 5 },
  nohit:  { text: '맞은 횟수 3번 이하', ok: c => c.hits <= 3 },
  breaks: { text: '파계 3번 이상', ok: c => c.breaks >= 3 },
  grade:  { text: '연격 등급 S 이상', ok: c => GRADES.indexOf(c.grade) <= GRADES.indexOf('S') },
};
const parTime = d => d.panels * 50 + 70;
// 칸별 무리를 무작위로 짠다(판마다 다름). 방해형(쇄계수·쌍구객)은 장당 1마리까지
const RARE = new Set(['seal', 'hook']);
// 배경 그림마다 땅이 시작되는 높이(그림 세로에 대한 비율)
const GROUND = { bg2b: 0.668, bg2c: 0.7, bg3b: 0.672, bg3c: 0.69, bg4b: 0.676, bg4c: 0.67, bg5b: 0.69, bg5c: 0.69, bg6b: 0.68, bg6c: 0.68, bg7b: 0.68, bg7c: 0.68, bg8b: 0.68, bg8c: 0.68, bg9: 0.662, bg9b: 0.662, bg10: 0.686, bg10b: 0.686, bg11: 0.637, bg11b: 0.637, bg12: 0.692, bg12b: 0.692 };
const midPanel = d => d.mid ? Math.floor((d.panels - 1) / 2) : -1;
function rollWaves(d) {
  const kinds = Object.keys(d.pool), tot = kinds.reduce((t, k) => t + d.pool[k], 0), panels = [];
  let rareUsed = false;
  const pick = () => { for (let i = 0; i < 20; i++) { let r = Math.random() * tot; for (const k of kinds) { r -= d.pool[k]; if (r <= 0) { if (RARE.has(k) && rareUsed) break; if (RARE.has(k)) rareUsed = true; return k; } } } return 'thug'; };
  for (let p = 0; p < d.panels; p++) {
    const waves = [], nw = p === d.panels - 1 ? 1 : (p === 0 || p === midPanel(d) ? Math.max(1, d.waves - 1) : d.waves);
    for (let w = 0; w < nw; w++) { const n = (p === d.panels - 1 ? 2 : d.size[0] + ((Math.random() * (d.size[1] - d.size[0] + 1)) | 0)); const list = []; for (let i = 0; i < n; i++) list.push(p === 0 && w === 0 && i < 2 ? 'thug' : pick()); waves.push(list); }
    if (p === d.panels - 1 && d.boss) waves[0].unshift(d.boss); if (d.solo) waves[0].length = 1; if (d.quest && !d.boss && p === d.panels - 1) while (waves[0].length < d.size[0]) waves[0].push(pick());
    if (p === midPanel(d)) waves[0].splice(0, 1, d.mid);
    panels.push(waves);
  }
  return panels;
}
// 장이 뒤로 갈수록 세진다(+ 마경 난이도)
function levelOf(ch, hard) { ch = ch > 7 ? 7 + (ch - 7) * 0.6 : ch; const k = hard ? 1.5 : 1; return { hp: (1 + ch * 0.18) * k, dmg: (1 + ch * 0.16) * k, attackers: hard ? 3 : 2, cool: Math.max(0.42, 1 - ch * 0.11 - (hard ? 0.15 : 0)), boss: 1.7 * k }; }
// 장마다 필요한 그림(인물 시트 + 이동 시트 + 배경·컷인)
function chapterAssets(d, costume) {
  const sheets = [costume, costume + 'M', costume + 'A', costume + 'B', 'thug', 'thugM', 'thugA'];
  for (const kind of [...Object.keys(d.pool), ...(d.extra || []), d.boss, d.mid].filter(Boolean)) { const k = KINDS[kind].sheet; sheets.push(k, k + 'M', k + 'A'); }
  if (d.hub) sheets.push('npc', 'npc2', 'npc3', 'npc4', 'life1', 'life2', 'life3'); else for (const f of d.folk || []) sheets.push(FOLK[f.id].sheet, FOLK[f.id].life);
  const imgs = [d.bg, ...(d.talk || d.hub ? ['faces2', 'faces3', 'faces4', 'faces5', 'faces6'] : []), ...(d.scenes || []).map(c => c.bg), ...[d.openCut, d.bossCut, d.endCut].filter(Boolean).map(c => c[0])];
  return { sheets: sheets.filter(Boolean), imgs };
}
class Stage {
  constructor(ch, imgs, def = CHAPTERS[ch]) { this.chapter = ch; this.def = def; this.n = this.def.panels || 3; this.weather = new Weather();
    // 장면: 칸을 넘으면 장소(배경)·날씨·빛이 바뀐다. 따로 정하지 않은 장은 같은 장소에서 해가 기운다
    const list = def.scenes || (this.n < 4 ? [{ from: 0 }] : [{ from: 0 }, { from: midPanel(def), shade: 'rgba(110,60,30,0.10)' }, { from: this.n - 1, shade: 'rgba(30,24,44,0.20)' }]);
    this.scenes = list.map((c, i) => ({ get img() { return imgs[c.bg || def.bg] || imgs.bg1; }, gf: c.gf || GROUND[c.bg] || def.gf || 0.6, weather: c.weather || def.weather, shade: c.shade, market: c.market, from: c.from, to: i + 1 < list.length ? list[i + 1].from : this.n })); this.borders = Array.from({ length: this.n - 1 }, () => ({ broken: false })); this.queue = Array.from({ length: this.n }, () => []); this.ground = this.paintGround();
    this.fore = Array.from({ length: 30 }, (_, i) => ({ x: i * 200 + rnd(-60, 60), r: rnd(40, 110), bl: Array.from({ length: 7 }, () => rnd(0.5, 0.9)), grass: Math.random() < 0.5 })); }
  panelX(i) { return i * PANEL; }
  sceneOf(p) { return this.scenes.find(c => p >= c.from && p < c.to) || this.scenes[0]; }
  panelOf(x) { return clamp(Math.floor(x / PANEL), 0, this.n - 1); }
  get last() { return this.n - 1; }
  remaining(p) { return game.enemies.filter(e => e.panel === p && !e.dead).length + this.queue[p].reduce((t, w) => t + w.length, 0); }
  alive(p) { return game.enemies.filter(e => e.panel === p && !e.dead).length; }
  bounds(p) { let a = p, b = p; while (a > 0 && this.borders[a - 1].broken) a--; while (b < this.n - 1 && this.borders[b].broken) b++; return [this.panelX(a), this.panelX(b + 1)]; }
  heroBounds() { return this.bounds(this.panelOf(game.hero.x)); }
  sealed(p) { return game.enemies.some(e => !e.dead && e.panel === p && !e.airborne && (e.K.seal || (e.K.sealWithIron && e.iron))); }
  wallImpact(e, side, speed, y) {
    const g = game, p = e.panel, idx = side > 0 ? p : p - 1, border = this.borders[idx], x = side > 0 ? this.bounds(p)[1] : this.bounds(p)[0];
    const easy = this.chapter === 0 && idx === 0;
    const realBorder = border && (side > 0 ? x === this.panelX(p + 1) : x === this.panelX(p));
    if (realBorder && g.tut) { e.x = x - side * 30; e.vx = 0; return; }
    const sealed = realBorder && !border.broken && this.sealed(p);
    if (realBorder && !border.broken && !sealed && (g.sureBreak || speed > 620 || ((this.remaining(p) <= 2 || easy) && speed > 340) || e.K.boss && e.hp < e.maxhp * 0.3)) {
      if (g.sureBreak) { g.sureBreak = false; g.fx.text(x - side * 40, y - 80, '확정 파계', RED, 1); }
      this.breakBorder(idx, y, true); e.panel = p + side; return;
    }
    if (sealed) g.fx.text(x - side * 40, y - 90, '봉인', INK, 0.9);
    e.x = x - side * 30; e.wallDir = side; e.setState('wall'); e.vx = 0; e.vz = 0; e.rot = 0; e.z = Math.max(20, e.z);
    e.takeDamage(5); g.hitstop(45); g.shake(7); sound.hit(1); g.fx.crack(x, y); g.fx.text(x - side * 40, y - 40, '쾅', RED, 1);
    g.combo.add('벽'); g.combo.bonus('벽 박힘', 3); g.hero.addGauge(8);
    if (g.has('rebound')) g.fx.later(0.2, () => { if (e.state === 'wall') { e.launch(-side * 1100, 320, -side * 6); g.fx.text(e.x, y - 80, '반천', RED, 0.7); } });
  }
  breakBorder(i, y, big) { if (game.perk('heal')) game.hero.heal(6);
    const b = this.borders[i]; if (!b || b.broken) return; b.broken = true; const g = game, x = this.panelX(i + 1);
    g.fx.shatter(x, y); g.hitstop(big ? 120 : 60); if (big) g.flash = 1; g.shake(12); sound.tear();
    g.fx.banner('파계', big ? '파계 — 칸을 찢었다' : '칸이 열렸다'); g.combo.bonus('파계', 8);
    g.hero.addGauge(g.has('onestroke') ? 50 : 20); g.stats.breaks++;
    for (const e of g.enemies) if (e.panel === i + 1) e.active = true;
    if (big && !g.seenBreakCut) { g.seenBreakCut = true; g.cutin('cut1', '파계!'); }
  }
  paintGround() {
    const c = document.createElement('canvas'); c.width = PANEL; c.height = H - GT + 60; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, 'rgba(120,100,70,0.0)'); gr.addColorStop(0.2, 'rgba(120,100,70,0.1)'); gr.addColorStop(1, 'rgba(90,70,50,0.2)');
    x.fillStyle = gr; x.fillRect(0, 0, PANEL, c.height);
    for (let k = 0; k < 160; k++) { x.fillStyle = `rgba(23,23,25,${Math.random() * 0.05})`; x.fillRect(Math.random() * PANEL, 40 + Math.random() * (c.height - 40), rnd(20, 110), rnd(1, 2.5)); }
    return c;
  }
  draw(cam) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    for (const c of this.scenes) {
      const x0 = this.panelX(c.from) - cam, x1 = this.panelX(c.to) - cam; if (!c.img || x1 < 0 || x0 > W) continue;
      const P = 0.055, ar = c.img.height / c.img.width, span = (c.to - c.from) * PANEL, iw = Math.max(W * 1.2, W + (span + W) * P + 20, 254 / (1 - c.gf) / ar), ih = iw * ar;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, x1 - x0, H); ctx.clip(); ctx.drawImage(c.img, (x0 - W) * P, 290 - ih * c.gf, iw, ih);
      if (c.shade) { ctx.fillStyle = c.shade; ctx.fillRect(x0, 0, x1 - x0, H); } ctx.restore();
    }
    for (let i = 0; i < this.n; i++) { const sx = this.panelX(i) - cam; if (sx > W || sx + PANEL < 0) continue; ctx.drawImage(this.ground, sx, GT - 60); }
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, 12); ctx.fillRect(0, H - 12, W, 12);
    for (let i = 0; i <= this.n; i++) {
      const bx = this.panelX(i) - cam; if (bx < -50 || bx > W + 50) continue;
      const b = i > 0 && i < this.n ? this.borders[i - 1] : null;
      if (b && b.broken) { this.torn(bx); continue; }
      ctx.fillStyle = PAPER; ctx.fillRect(bx - 13, 0, 26, H); ctx.fillStyle = INK;
      for (const o of [-13, 8]) { ctx.beginPath(); ctx.moveTo(bx + o, 10); for (let y = 10; y <= H - 10; y += 30) ctx.lineTo(bx + o + Math.sin(y * 0.05 + o) * 1.2, y); ctx.lineTo(bx + o + 5.5, H - 10); for (let y = H - 10; y >= 10; y -= 30) ctx.lineTo(bx + o + 5 + Math.sin(y * 0.07) * 1, y); ctx.fill(); }
      if (b && (this.sealed(i - 1) || this.sealed(i))) { ctx.save(); ctx.fillStyle = RED; ctx.globalAlpha = 0.75; for (let y = 40; y < H - 40; y += 70) { ctx.fillRect(bx - 9, y, 18, 34); ctx.fillStyle = '#efe6cf'; ctx.fillRect(bx - 4, y + 8, 8, 3); ctx.fillRect(bx - 4, y + 16, 8, 3); ctx.fillStyle = RED; } ctx.restore(); }
      if (b && this.remaining(i - 1) === 0) { ctx.fillStyle = RED; ctx.font = "24px 'Black Han Sans'"; ctx.textAlign = 'center'; ctx.fillText('▶', bx - 36, 300 + Math.sin(performance.now() / 200) * 6); }
    }
  }
  drawFore(cam) {
    if (this.def.hub) return;
    for (const f of this.fore) { if (!f.grass) continue; const x = f.x - cam * 1.25; if (x < -150 || x > W + 150) continue;
      ctx.strokeStyle = 'rgba(23,23,25,0.55)'; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.12 + Math.sin(performance.now() / 900 + f.x) * 0.05, L = f.r * f.bl[i]; ctx.lineWidth = 3 - i * 0.25; ctx.beginPath(); ctx.moveTo(x + i * 4, H); ctx.quadraticCurveTo(x + i * 4 + Math.cos(a) * L * 0.3, H - L * 0.6, x + i * 4 + Math.cos(a) * L * 0.6, H + Math.sin(a) * L); ctx.stroke(); } }
  }
  torn(bx) { ctx.strokeStyle = INK; ctx.lineWidth = 5; for (const side of [-1, 1]) { ctx.beginPath(); for (let y = 12; y <= H - 12; y += 9) { const j = (Math.sin(y * 0.73 + side) * 0.5 + Math.sin(y * 0.19 + side * 2)) * 9; ctx.lineTo(bx + side * (18 + j), y); } ctx.stroke(); } }
}

// ================= 효과 =================
class FX {
  constructor() { this.stamps = []; this.list = []; this.timers = []; }
  add(o) { this.list.push(Object.assign({ t: 0 }, o)); }
  later(s, fn) { this.timers.push({ s, fn }); }
  spark(x, y, p, col) { if (this.calm > 0 && Math.random() < 0.8) return; const a0 = rnd(-0.7, 0.7); this.add({ k: 'spark', x, y, p, col, life: 0.16 + p * 0.08, rot: a0, streaks: Array.from({ length: 4 + (p * 4 | 0) }, (_, i) => ({ a: a0 + Math.PI + rnd(-0.9, 0.9) + (i % 2 ? Math.PI : 0) * (p > 0.7 ? 1 : 0), d: rnd(18, 34 + p * 40), w: rnd(1.5, 2.5 + p * 2) })) }); if (p >= 0.85) game.punchAt(x, y); }
  text(x, y, s, col, p = 0.5) { if (this.list.some(f => f.s === s && f.t < 0.1)) return; this.add({ k: 'text', x: x + rnd(-10, 10), y, s, col, p, life: 0.5, rot: rnd(-0.25, 0.25) }); }
  skid(x, y, dir) { for (let i = 0; i < 4; i++) this.add({ k: 'dust', x: x - dir * rnd(0, 16), y: y + rnd(-3, 3), dir: -dir, len: rnd(12, 26), life: rnd(0.22, 0.36), curl: rnd(0.3, 0.8) }); }
  // 의성어는 한 번 휘두를 때 하나만(여러 명이 맞아도 글자가 겹치지 않게)
  sfx(x, y, s, col, p) { if (this.list.some(f => f.snd && f.t < 0.16) || (this.calm > 0 && Math.random() < 0.7)) return; this.add({ k: 'text', snd: true, x, y, s, col, p, life: 0.42, rot: rnd(-0.2, 0.2) }); }
  lines(x, y) { this.add({ k: 'lines', x, y, life: 0.15 }); }
  dust(x, y) { for (let i = 0; i < 6; i++) { const dir = i % 2 ? 1 : -1; this.add({ k: 'dust', x: x + dir * rnd(4, 22), y, dir, len: rnd(14, 30), life: rnd(0.3, 0.45), curl: rnd(0.4, 1) }); } }
  ring(x, y, col) { this.add({ k: 'ring', x, y, col, life: 0.35 }); }
  wave(x, y, dir, ret) { this.add({ k: 'wave', x, y, dir, life: 0.45 }); if (ret) this.later(0.45, () => this.add({ k: 'wave', x: x + dir * 240, y, dir: -dir, life: 0.45 })); }
  // 먹그림: 붓이 지나가듯 way 방향으로 드러났다가 종이에 스며들듯 옅어진다. 인물 뒤에 그려 싸움을 가리지 않는다
  paint(img, x, y, w, way, dir = 1) { this.under = { img, x, y, w, way, dir, t: 0, life: 1.75 }; }
  petals(n, cols) { for (let i = 0; i < n; i++) this.add({ k: 'petal', x: rnd(-60, W), y: rnd(-120, H * 0.55), vx: rnd(30, 110), fall: rnd(60, 150), rot: rnd(0, 6), vr: rnd(-3, 3), s: rnd(4, 8), col: pick(cols), sway: rnd(0, 6), life: rnd(1.3, 2.3), screen: true }); }
  // 큰 기술이 나오는 동안에는 자잘한 불꽃과 의성어를 줄여 눈을 편하게 한다
  hush(sec) { this.calm = sec; }
  stamp(img, x, y, w, way, dir = 1) { this.stamps.push({ img, x, y, w, way, dir, t: 0, life: 0.95 }); }
  drawUnder(imgs, cam) {
    const u = this.under; if (u) { const dim = Math.min(1, u.t * 5) * Math.min(1, (u.life - u.t) * 2); ctx.save(); ctx.fillStyle = `rgba(66,50,34,${0.26 * dim})`; ctx.fillRect(0, 0, W, H); ctx.restore(); this.drawInk(u, imgs, u.x, 0.5); }
    for (const q of this.stamps) this.drawInk(q, imgs, q.x - cam, 0.2);
  }
  drawInk(u, imgs, x, quick) {
    const im = imgs['ink_' + u.img], k = u.t / u.life; ctx.save();
    if (im) {
      const ease = 1 - Math.pow(1 - Math.min(1, u.t / quick), 3), a = Math.min(1, (1 - k) / 0.38), h = u.w * im.height / im.width, z = 1 + k * 0.035, feather = 6, foot = u.way === 'up' || u.way === 'grow';
      ctx.translate(x, u.y); ctx.scale(u.dir * z, z); const L = -u.w / 2, T = foot ? -h : -h / 2, part = (sx, sy, sw, sh, al) => { if (al > 0) { ctx.globalAlpha = al * a * 0.94; ctx.drawImage(im, sx * im.width, sy * im.height, sw * im.width, sh * im.height, L + sx * u.w, T + sy * h, sw * u.w, sh * h); } };
      if (u.way === 'grow') { ctx.scale(1, 0.25 + 0.75 * ease); part(0, 0, 1, 1, ease); } else if (u.way === 'spread') { ctx.scale(0.55 + 0.45 * ease, 0.55 + 0.45 * ease); part(0, 0, 1, 1, ease); }
      else if (u.way === 'circle') { if (ease < 1) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, u.w, -1.2, -1.2 + 6.29 * ease); ctx.closePath(); ctx.clip(); } part(0, 0, 1, 1, 1); }
      else { const n = 30, front = ease * (n + feather), full = clamp(Math.floor(front - feather), 0, n), up = u.way === 'up'; if (full) { const q = full / n; if (up) part(0, 1 - q, 1, q, 1); else part(0, 0, q, 1, 1); } for (let i = full; i < n; i++) { const al = clamp((front - i) / feather, 0, 1); if (up) part(0, 1 - (i + 1) / n, 1, 1 / n, al); else part(i / n, 0, 1 / n, 1, al); } }
    }
    ctx.restore();
  }
  groundWave(x, y, r) { this.add({ k: 'gwave', x, y, r, life: 0.5 }); }
  crack(x, y) { this.add({ k: 'crack', x, y, life: 0.7 }); }
  shatter(x, y) { for (let i = 0; i < 26; i++) this.add({ k: 'shard', x: x + rnd(-10, 10), y: rnd(20, H - 20), vx: rnd(-460, 460), vy: rnd(-320, 160), rot: rnd(0, 6), vr: rnd(-12, 12), s: rnd(8, 26), life: 1 }); this.crack(x, y); }
  inkBurst(at, s) { for (let i = 0; i < 9; i++) this.add({ k: 'blot', x: at[0] + rnd(-30, 30), y: at[1] + rnd(-40, 30), vx: rnd(-140, 140), vy: rnd(-260, -60), r: rnd(2, 6) * s / 0.66, life: rnd(0.4, 0.7) }); }
  // 싸움을 가리지 않게 위쪽에 띄우는 큰 이름
  title(big, small) { this.list = this.list.filter(f => f.k !== 'title' && !f.call); this.add({ k: 'title', x: 0, big, small, life: 1.7 }); }
  banner(big, small) { this.add({ k: 'banner', big, small, life: 1.3 }); }
  // 타격 호: 붓으로 그은 초승달(1 짧은 주먹, 2 발차기, 3 장법, 4 올려치기, 5 내려찍기)
  // 기술 이름은 한 번에 하나만: 새 이름이 뜨면 앞 이름은 지운다
  callout(x, y, s, col, p) { this.list = this.list.filter(f => !f.call); this.add({ k: 'text', call: true, x, y, s, col, p, life: 0.6, rot: 0 }); }
  path(a, b, red) { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 80) return; this.add({ k: 'path', x: 0, a, b, red, life: 0.32 }); }
  arc(a, type, range, red) { const c = a.center(); this.add({ k: 'arc', x: a.x + a.face * 20, y: c[1], face: a.face, type, range, red, life: 0.16 }); }
  update(dt) {
    this.calm = Math.max(0, (this.calm || 0) - dt); if (this.under && (this.under.t += dt) > this.under.life) this.under = null; if (this.stamps.length) { for (const q of this.stamps) q.t += dt; this.stamps = this.stamps.filter(q => q.t < q.life); }
    for (const f of this.list) { f.t += dt; if (f.vx) f.x += f.vx * dt; if (f.vy !== undefined) { f.vy += 900 * dt; f.y += f.vy * dt; } if (f.vr) f.rot += f.vr * dt; }
    this.list = this.list.filter(f => f.t < f.life);
    for (const t of this.timers) { t.s -= dt; if (t.s <= 0) t.fn(); } this.timers = this.timers.filter(t => t.s > 0);
  }
  draw(cam) {
    for (const f of this.list) {
      const k = f.t / f.life, x = f.x - cam; ctx.save();
      switch (f.k) {
        case 'spark': {
          // 한 줄 베임(크림색 심 + 먹 테두리) + 바깥으로 튀는 가는 붓 획 + 얇은 충격 고리
          ctx.translate(x, f.y); const e = Math.min(1, k * 3), L = (34 + f.p * 46) * (0.5 + e * 0.5), th = (3 + f.p * 3) * (1 - k);
          ctx.globalAlpha = 1 - k * k;
          for (const st of f.streaks) { const d0 = st.d * (0.3 + e * 0.5), d1 = st.d * (0.55 + e); brush([Math.cos(st.a) * d0, Math.sin(st.a) * d0], [Math.cos(st.a) * d1, Math.sin(st.a) * d1], st.w * (1 - k), 0.4, f.col); }
          ctx.save(); ctx.rotate(f.rot); brush([-L, 0], [L, 0], 0.5, th + 1.5, INK); brush([-L * 0.7, 0], [L * 0.7, 0], 0.3, th * 0.45, f.p >= 0.85 ? '#8f2a2e' : '#5a4a3a'); ctx.restore();
          if (f.p >= 0.6) { ctx.globalAlpha = (1 - k) * 0.7; ctx.strokeStyle = INK; ctx.lineWidth = 2.2 * (1 - k); ctx.beginPath(); ctx.ellipse(0, 0, 14 + k * (50 + f.p * 40), (14 + k * (50 + f.p * 40)) * 0.8, f.rot, 0, 7); ctx.stroke(); }
          break; }
        case 'text': { const sc = k < 0.12 ? 0.75 + k * 2.6 : 1.06 - (k - 0.12) * 0.12; ctx.translate(x, f.y - k * 26); ctx.rotate(f.rot * 0.5); ctx.scale(sc, sc); ctx.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
          ctx.font = `${20 + f.p * 18}px 'Black Han Sans'`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(23,23,25,0.18)'; ctx.fillText(f.s, 2, 2); ctx.fillStyle = f.col; ctx.fillText(f.s, 0, 0); break; }
        case 'lines': { ctx.translate(x, f.y); ctx.strokeStyle = INK; ctx.globalAlpha = 0.8 - k * 4; ctx.lineWidth = 3; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.28 + i; const r0 = 90 + (i % 3) * 22; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * 520, Math.sin(a) * 520); ctx.stroke(); } break; }
        case 'dust': { ctx.translate(x, f.y); ctx.globalAlpha = 0.5 * (1 - k); ctx.strokeStyle = '#5f5240'; ctx.lineCap = 'round'; ctx.lineWidth = 2.2 * (1 - k) + 0.6; const L = f.len * (0.4 + k); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(f.dir * L * 0.6, -2, f.dir * L, -L * f.curl * 0.5 - k * 6); ctx.stroke(); break; }
        case 'blot': ctx.globalAlpha = 1 - k; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, f.y, f.r * (1 + k * 1.5), 0, 7); ctx.fill(); break;
        case 'ring': ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.col; ctx.lineWidth = 6 * (1 - k); ctx.beginPath(); ctx.arc(x, f.y, 18 + k * 90, 0, 7); ctx.stroke(); break;
        case 'wave': { ctx.translate(x, f.y - 80); ctx.scale(f.dir, 1); ctx.globalAlpha = 1 - k; for (let i = 0; i < 3; i++) { ctx.strokeStyle = i === 1 ? RED : INK; ctx.lineWidth = 12 - i * 3; ctx.beginPath(); ctx.ellipse(20 + k * 220 + i * 18, 0, 24 + k * 30, 74 + k * 30, 0, -1.2, 1.2); ctx.stroke(); } break; }
        case 'gwave': { ctx.strokeStyle = INK; const r = f.r * (0.3 + k * 0.9); for (let i = 0; i < 2; i++) { ctx.globalAlpha = (1 - k) * (i ? 0.35 : 0.85); ctx.lineWidth = (i ? 2 : 5) * (1 - k) + 0.5; ctx.beginPath(); ctx.ellipse(x, f.y, r * (i ? 0.8 : 1), r * (i ? 0.8 : 1) * 0.26, 0, 0, 7); ctx.stroke(); } break; }
        case 'crack': { ctx.translate(x, f.y); ctx.scale(1, 0.34); ctx.strokeStyle = INK; ctx.globalAlpha = 1 - k * 0.8; ctx.lineWidth = 4; for (let i = 0; i < 9; i++) { let a = i / 9 * 6.28, px = 0, py = 0; ctx.beginPath(); ctx.moveTo(0, 0); for (let s = 0; s < 4; s++) { a += Math.sin(i * 7 + s) * 0.5; px += Math.cos(a) * 28; py += Math.sin(a) * 28; ctx.lineTo(px, py); } ctx.stroke(); } break; }
        case 'shard': ctx.translate(x, f.y); ctx.rotate(f.rot); ctx.globalAlpha = 1 - k; ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-f.s, -f.s * 0.3); ctx.lineTo(f.s, -f.s * 0.6); ctx.lineTo(f.s * 0.4, f.s * 0.5); ctx.closePath(); ctx.fill(); break;
        case 'title': { ctx.globalAlpha = Math.min(1, f.t * 10, (f.life - f.t) * 4); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const z = 1 + Math.max(0, 0.16 - f.t) * 4; ctx.translate(W / 2, 138); ctx.scale(z, z); ctx.font = "58px 'Black Han Sans'"; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.strokeStyle = CREAM; ctx.strokeText(f.big, 0, 0); ctx.fillStyle = RED; ctx.fillText(f.big, 0, 0); ctx.font = "17px 'Noto Serif KR'"; ctx.lineWidth = 5; ctx.strokeText(f.small, 0, 44); ctx.fillStyle = INK; ctx.fillText(f.small, 0, 44); break; }
        case 'petal': { ctx.translate(f.x + Math.sin(f.t * 2.4 + f.sway) * 14, f.y + f.fall * f.t); ctx.rotate(f.rot); ctx.globalAlpha = Math.min(1, f.t * 4, (1 - k) * 3) * 0.85; ctx.fillStyle = f.col; ctx.beginPath(); ctx.moveTo(0, -f.s); ctx.quadraticCurveTo(f.s * 0.95, -f.s * 0.2, 0, f.s); ctx.quadraticCurveTo(-f.s * 0.95, -f.s * 0.2, 0, -f.s); ctx.fill(); break; }
        case 'path': { ctx.translate(-cam, 0); ctx.globalAlpha = 1 - k; const n = 10; for (let i = 1; i <= n; i++) { const t0 = (i - 1) / n, t1 = i / n, w = Math.sin(t1 * Math.PI) * 7 + 2; brush([lerp(f.a[0], f.b[0], t0), lerp(f.a[1], f.b[1], t0) - Math.sin(t0 * Math.PI) * 30], [lerp(f.a[0], f.b[0], t1), lerp(f.a[1], f.b[1], t1) - Math.sin(t1 * Math.PI) * 30], w * 0.8, w, f.red ? RED : INK); } break; }
        case 'slash': { ctx.translate(cam - f.x, 0); ctx.globalAlpha = k < 0.2 ? 1 : 1 - (k - 0.2) / 0.8; const n = 24; for (let i = 1; i <= n; i++) { const t0 = (i - 1) / n, t1 = i / n, w = Math.sin(t1 * Math.PI) * 26 + 3; brush([t0 * W * Math.min(1, k * 4), f.y + (t0 - 0.5) * 60], [t1 * W * Math.min(1, k * 4), f.y + (t1 - 0.5) * 60], w * 0.8, w, i % 7 === 0 ? RED : INK); } break; }
        case 'arc': {
          ctx.translate(x, f.y); ctx.scale(f.face, 1); const col = f.red ? RED : INK, R0 = f.range * 0.72;
          const spec = { 1: [-0.35, 0.25, 30], 2: [-1.1, 0.6, 70], 3: [-0.6, 0.6, 50], 4: [-1.9, -0.2, 110], 5: [-0.4, 1.3, 90] }[f.type];
          const [a0, a1, rh] = spec, n = 18, head = Math.min(1, k * 3.2), vs = f.type >= 4 ? 1.2 : 1, thick = f.type === 1 ? 7 : 14;
          const P = (t, r) => { const a = lerp(a0, a1, t); return [Math.cos(a) * r, Math.sin(a) * rh / R0 * r * vs]; };
          for (let i = 1; i <= n; i++) { const t0 = (i - 1) / n * head, t1 = i / n * head, w = thick * Math.sin(Math.PI * i / n) * (1 - k * 0.6);
            ctx.globalAlpha = (1 - k) * (0.25 + 0.75 * i / n); ctx.fillStyle = col; const o0 = P(t0, R0 + w * 0.5), o1 = P(t1, R0 + w * 0.5), i1 = P(t1, R0 - w * 0.5), i0 = P(t0, R0 - w * 0.5);
            ctx.beginPath(); ctx.moveTo(o0[0], o0[1]); ctx.lineTo(o1[0], o1[1]); ctx.lineTo(i1[0], i1[1]); ctx.lineTo(i0[0], i0[1]); ctx.closePath(); ctx.fill(); }
          ctx.globalAlpha = (1 - k) * 0.6; ctx.strokeStyle = f.red ? '#5c1a1d' : '#6b5b48'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = Math.floor(n * 0.25); i <= n; i++) { const q = P(i / n * head, R0 + thick * 0.35 * Math.sin(Math.PI * i / n)); i === Math.floor(n * 0.25) ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1]); } ctx.stroke();
          break; }
        case 'banner': { const a = k < 0.12 ? k / 0.12 : k > 0.8 ? (1 - k) / 0.2 : 1; ctx.globalAlpha = a; ctx.fillStyle = 'rgba(23,23,25,0.86)'; ctx.fillRect(0, 196, W, 112); ctx.font = "86px 'Noto Serif KR'"; ctx.textAlign = 'center'; ctx.fillStyle = CREAM; ctx.fillText(f.big, W / 2 - 40 + k * 60, 280); ctx.font = "19px 'Noto Serif KR'"; ctx.fillStyle = '#e46a5e'; ctx.fillText(f.small, W / 2, 300); break; }
      }
      ctx.restore();
    }
  }
}

// ================= 콤보 =================
const GRADES = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D'];
const gradeOf = s => s >= 80 ? 'SSS' : s >= 56 ? 'SS' : s >= 38 ? 'S' : s >= 24 ? 'A' : s >= 13 ? 'B' : s >= 5 ? 'C' : 'D';
class Combo {
  constructor() { this.best = 0; this.reset(); }
  reset() { this.n = 0; this.score = 0; this.t = 0; this.recent = []; this.tag = ''; this.tagT = 0; }
  add(name) { this.n++; this.t = 2; this.best = Math.max(this.best, this.n); const fresh = !this.recent.includes(name); this.recent = [name, ...this.recent].slice(0, 3); this.score += fresh ? 3 : 1; this.peak = Math.max(this.peak || 0, this.score); }
  bonus(tag, s) { this.score += s; this.peak = Math.max(this.peak || 0, this.score); this.tag = tag; this.tagT = 1.1; if (this.t <= 0) this.t = 2; }
  get grade() { return gradeOf(this.score); }
  update(dt) { if (this.n) { this.t -= dt; if (this.t <= 0) this.reset(); } this.tagT -= dt; }
}

// ================= 무한 대전 =================
// 깬 장의 적이 끝없이 몰려온다. 5파마다 보스. 점수는 순위표(플랫폼 연동)로 보낸다
class Endless {
  constructor(g) { this.g = g; this.wave = 0; this.kills = 0; this.wait = 1.6; this.score = 0; }
  static def(meta) {
    const n = Math.max(1, Math.min(CHAPTERS.length, meta.cleared)), chs = CHAPTERS.slice(0, n), base = pick(chs), pool = {};
    for (const d of chs) for (const k of Object.keys(d.pool)) pool[k] = (pool[k] || 0) + d.pool[k];
    const bosses = chs.flatMap(d => [d.mid, d.boss]);
    return { name: '무한 대전', bg: base.bg, gf: base.gf, panels: 1, waves: 1, size: [3, 3], elite: 0.2, pool, extra: bosses, bosses, endless: true };
  }
  get total() { return this.score + this.wave * 100 + this.g.combo.best * 5; }
  onKill(e) { this.kills++; this.score += e.K.boss ? 300 : e.elite ? 40 : 20; }
  update(dt) {
    const g = this.g, alive = g.enemies.filter(e => !e.dead).length;
    if (alive > (this.wave >= 4 ? 1 : 0)) return;
    this.wait -= dt; if (this.wait <= 0) this.spawnWave();
  }
  spawnWave() {
    const g = this.g, d = g.stage.def; this.wave++; this.wait = 1.4;
    g.level = levelOf(Math.min(CHAPTERS.length - 1, Math.floor(this.wave / 3)), g.hard);
    const kinds = Object.keys(d.pool), tot = kinds.reduce((t, k) => t + d.pool[k], 0), one = () => { let r = Math.random() * tot; for (const k of kinds) { r -= d.pool[k]; if (r <= 0) return k; } return 'thug'; };
    const list = Array.from({ length: Math.min(10, 3 + Math.floor(this.wave * 0.7)) }, one);
    if (this.wave % 5 === 0) { const b = d.bosses, i = Math.min(b.length - 1, Math.floor(Math.random() * Math.min(b.length, 2 + this.wave / 2.5))); list.unshift(b[i]); }
    list.forEach((kind, i) => { const x = i % 2 ? g.cam + W + 40 : g.cam - 40; g.spawn(kind, clamp(x, 60, PANEL - 60), rnd(GT + 12, GB - 8), 0, true); });
    g.hero.heal(this.wave > 1 ? 8 : 0); g.fx.banner(`제 ${this.wave}파`, this.wave % 5 === 0 ? '강자가 나타났다' : `점수 ${this.total}`); sound.warn();
  }
}

// ================= 대화 =================
// 말하는 사람 얼굴 + 이름 + 한 글자씩 나오는 글. 누르면 글을 다 보여 주고, 다시 누르면 다음. 끝에 고르기(menu)를 붙일 수 있다
class Talk {
  constructor(lines, done, menu) { this.lines = lines; this.done = done; this.menu = menu; this.i = 0; this.t = 0; this.age = 0; this.rest = 0; }
  get line() { return this.lines[this.i]; }
  get full() { return this.t * 38 >= this.line[1].length; }
  get last() { return this.i >= this.lines.length - 1; }
  update(dt) { this.t += dt; this.age += dt; this.rest = this.full ? this.rest + dt : 0; }
  buttons() { return this.menu && this.last && this.full ? this.menu.map(([label, act], i, all) => { const w = Math.min(160, (W - 372) / all.length - 10); return { label, act, x: 56 + i * (w + 10), y: H - 80, w, h: 44 }; }) : []; }
  tap(p) {
    if (this.age < (this.menu ? 0.2 : 1)) return; // 싸우며 누르던 손이 첫 줄을 넘기지 않게 잠깐 받지 않는다
    if (p && p.x > W - 150 && p.y < 62 && !this.menu) { this.done(''); return; }
    if (!this.full) { this.t = 99; return; } if (this.rest < 0.35) return;
    const B = this.buttons(); if (B.length) { const b = p ? B.find(q => p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h) : B[0]; if (b) { sound.gong(); this.done(b.act); } return; }
    if (this.last) { this.done(''); return; }
    this.i++; this.t = 0; this.rest = 0; sound.tick();
  }
  draw(faces) {
    const [who, text] = this.line, C = CAST[who], me = who === 'muhyeok', y = H - 176, h = 152, S = 236, fx = me ? 34 : W - 34 - S; ctx.save(); ctx.textBaseline = 'alphabetic';
    const g = ctx.createLinearGradient(0, H - 320, 0, H); g.addColorStop(0, 'rgba(23,23,25,0)'); g.addColorStop(1, 'rgba(23,23,25,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, H - 320, W, 320);
    ctx.fillStyle = 'rgba(233,223,198,0.97)'; ctx.fillRect(24, y, W - 48, h); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(29, y + 5, W - 58, h - 10);
    const sheet = faces['faces' + (C.face < 6 ? '' : Math.floor(C.face / 6) + 1)];
    if (sheet) { const k = Math.min(1, this.t * 6), bottom = y + h - 6; ctx.save(); ctx.beginPath(); ctx.rect(30, 0, W - 60, bottom); ctx.clip(); ctx.globalAlpha = 0.4 + 0.6 * k; ctx.drawImage(sheet, (C.face % 6) * 320, 0, 320, 320, fx + (me ? -1 : 1) * (1 - k) * 24, bottom - S * 0.915, S, S); ctx.restore(); }
    ctx.font = "19px 'Noto Serif KR'"; const nw = ctx.measureText(C.name).width + 32, nx = me ? 292 : 50; ctx.fillStyle = INK; ctx.fillRect(nx, y - 18, nw, 34); ctx.fillStyle = CREAM; ctx.textAlign = 'left'; ctx.fillText(C.name, nx + 16, y + 6);
    ctx.fillStyle = INK; ctx.font = "21px 'Noto Serif KR'"; para(text.slice(0, Math.floor(this.t * 38)), nx + 6, y + 50, W - 370, 31, text);
    if (this.full && !this.buttons().length) { ctx.fillStyle = RED; ctx.beginPath(); const by = y + 124 + Math.sin(performance.now() / 180) * 3; const ax = me ? W - 58 : W - 290; ctx.moveTo(ax - 8, by); ctx.lineTo(ax + 8, by); ctx.lineTo(ax, by + 9); ctx.fill(); }
    for (const b of this.buttons()) { ctx.fillStyle = b.act ? RED : INK; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = CREAM; ctx.lineWidth = 2; ctx.strokeRect(b.x + 4, b.y + 4, b.w - 8, b.h - 8); ctx.fillStyle = CREAM; ctx.font = "18px 'Noto Serif KR'"; ctx.textAlign = 'center'; ctx.fillText(b.label, b.x + b.w / 2, b.y + 29, b.w - 14); }
    if (!this.menu) { ctx.fillStyle = 'rgba(23,23,25,0.6)'; ctx.fillRect(W - 136, 16, 112, 34); ctx.fillStyle = CREAM; ctx.font = "15px 'Noto Serif KR'"; ctx.textAlign = 'center'; ctx.fillText('건너뛰기', W - 80, 38); }
    ctx.restore();
  }
}
// 줄바꿈 자리는 글 전체로 미리 정해, 한 글자씩 나올 때 낱말이 튀지 않게 한다
function para(shown, x, y, maxW, lh, whole) { let line = '', yy = y, left = shown.length; for (const w of whole.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line.slice(0, Math.max(0, left)), x, yy); left -= line.length + 1; line = w; yy += lh; } else line = t; } ctx.fillText(line.slice(0, Math.max(0, left)), x, yy); }

// ================= 사람들(싸우지 않는 인물) =================
// 하는 일(brain): 서 있기 → 걷기 → 제 일 하기 → 이웃과 이야기하기를 번갈아 한다. 주인공이 다가오면 멈추고 돌아본다
class Folk extends Actor {
  constructor(id, x, y, roam) { super(FOLK[id].sheet, x, y, 0.66); this.id = id; this.F = FOLK[id]; this.ph = Math.random() * 6; this.face = Math.random() < 0.5 ? -1 : 1; this.gone = 0; this.roam = roam; this.home = [x, y]; this.goal = null; this.todo = 'stand'; this.left = rnd(0.5, 3); this.bubble = null; this.stride = 0; if (roam && Math.random() < 0.6) this.begin('work'); }
  leave() { this.gone = 0.001; }
  begin(what, sec) { this.todo = what; this.left = sec || rnd(...{ stand: [1.5, 4], walk: [9, 9], work: [5, 10], chat: [3, 5] }[what]); this.goal = null; }
  mutter(text) { this.bubble = { text, t: 0 }; }
  // 다음에 할 일: 이웃에게 가서 말 걸기, 어슬렁거리기, 제자리로 돌아가 일하기
  decide() {
    const r = Math.random(), inn = game.inn, pal = r < 0.3 && inn ? pick(inn.folk.filter(f => f !== this && f.todo !== 'walk' && f.todo !== 'chat')) : null;
    if (pal) { this.begin('walk'); this.pal = pal; this.goal = [clamp(pal.x + (this.x < pal.x ? -74 : 74), 90, PANEL - 190), clamp(pal.y + 4, GT + 24, GB - 14)]; return; }
    this.pal = null; if (r < 0.62) { this.begin('walk'); this.goal = [clamp(this.home[0] + rnd(-230, 230), 90, PANEL - 190), clamp(this.home[1] + rnd(-40, 40), GT + 24, GB - 14)]; } else if (r < 0.9) { this.begin('walk'); this.goal = this.home.slice(); this.then = 'work'; } else this.begin('stand');
  }
  update(dt) {
    const h = game.hero, close = Math.abs(h.x - this.x) < 120 && Math.abs(h.y - this.y) < 100; this.ph += dt; if (this.bubble && (this.bubble.t += dt) > 3.4) this.bubble = null;
    if (this.gone) { this.gone += dt; this.face = -1; this.moving = true; this.x -= 120 * dt; this.stride += 120 * dt; return; }
    if (this.called) return; this.moving = false; if (this.speaking || close || !this.roam) { if (Math.abs(h.x - this.x) < 320) this.face = h.x > this.x ? 1 : -1; return; }
    if (this.todo === 'walk') {
      const dx = this.goal[0] - this.x, dy = this.goal[1] - this.y, d = Math.hypot(dx, dy), v = (this.F.pace || 78) * dt;
      if (d > v * 1.5) { this.x += dx / d * v; this.y += dy / d * v; if (Math.abs(dx) > 4) this.face = Math.sign(dx); this.moving = true; this.stride += v; }
      else if (this.pal) { const p = this.pal; this.pal = null; this.face = p.x > this.x ? 1 : -1; this.begin('chat'); p.answer(this); this.mutter(pick(this.F.hum)); } else { this.begin(this.then || 'stand'); this.then = null; }
    }
    if ((this.left -= dt) <= 0) { if (this.todo === 'work' && Math.random() < 0.4) this.mutter(pick(this.F.hum)); this.decide(); }
  }
  // 구해 준 사람이 주인공 곁으로 달려온다. 다 왔으면 true
  // 그림이 아직 없으면 이름과 그림자도 내놓지 않는다(다시 받는 중)
  get seen() { const n = this.look()[0]; if (SPR.ready(n)) return true; SPR.miss(n); return false; }
  shadow() { if (this.seen) super.shadow(); }
  come(h, i) { this.called = true; const side = this.x >= h.x ? 1 : -1, gx = h.x + side * (88 + i * 64), gy = clamp(h.y - 8 + i * 22, GT + 6, GB - 6), dx = gx - this.x, dy = gy - this.y, d = Math.hypot(dx, dy); this.moving = d > 8; if (this.moving) { const v = Math.min(d, 6.5); this.x += dx / d * v; this.y += dy / d * v; this.stride += v; if (Math.abs(dx) > 2) this.face = Math.sign(dx); } else this.face = -side; return !this.moving; }
  answer(f) { this.face = f.x > this.x ? 1 : -1; this.begin('chat', 5); game.fx.later(1.7, () => { if (this.todo === 'chat') this.mutter(pick(this.F.hum)); }); }
  near() { const h = game.hero; return !this.gone && Math.abs(h.x - this.x) < 100 && Math.abs(h.y - this.y) < 95; }
  // [시트, 칸]: 걷기는 앞발·모음·뒷발·모음 네 박자
  look() {
    if (this.F.solo) { const q = this.F.row * 4; return [this.F.sheet, q + (this.moving ? Math.floor(this.stride / 24) % 2 : this.speaking || (this.todo === 'chat' && this.bubble) ? (Math.floor(this.ph * 1.8) % 3 ? 2 : 0) : this.todo === 'work' && this.roam && !this.near() ? 3 : 0)]; }
    const r = this.F.row * 4, life = this.F.life, L = SPR.ready(life); if (L && !SPR.ready(this.F.sheet)) { SPR.miss(this.F.sheet); return [life, r + (this.moving ? Math.floor(this.stride / 24) % 2 : this.todo === 'work' ? 2 : 1)]; }
    if (this.moving) { const q = Math.floor(this.stride / 24) % 4; return L && q % 2 === 0 ? [life, r + (q ? 1 : 0)] : [this.F.sheet, r]; }
    if (this.speaking || (this.todo === 'chat' && this.bubble)) return [this.F.sheet, r + (Math.floor(this.ph * 1.8) % 3 ? 2 : 0)];
    if (this.todo === 'work' && this.roam && L && !this.near()) return [life, r + 2 + Math.floor(this.ph * (this.F.beat || 1.1)) % 2];
    return [this.F.sheet, r + Math.floor(this.ph * 0.9) % 2];
  }
  draw() { const a = this.gone ? clamp(1.8 - this.gone, 0, 1) : 1; if (a <= 0) return; const [sh, p] = this.look(); SPR.draw(sh, p, this.x - game.cam, this.y, this.face, this.s, { native: -1, alpha: a, sy: 1 + (this.moving ? 0 : Math.sin(this.ph * 2.2) * 0.008) }); }
  drawBubble() { if (!this.seen) return;
    if (!this.bubble) return; const b = this.bubble, x = this.x - game.cam, y = this.head()[1] - 58; ctx.font = "15px 'Noto Serif KR'"; const w = ctx.measureText(b.text).width + 22, bx = clamp(x - w / 2, 8, W - w - 8); ctx.globalAlpha = Math.min(1, b.t * 6, (3.4 - b.t) * 3);
    ctx.fillStyle = 'rgba(233,223,198,0.95)'; ctx.fillRect(bx, y - 15, w, 30); ctx.beginPath(); ctx.moveTo(x - 7, y + 14); ctx.lineTo(x + 7, y + 14); ctx.lineTo(x, y + 23); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(bx + 2, y - 13, w - 4, 26); ctx.fillStyle = INK; ctx.fillText(b.text, bx + w / 2, y + 1); ctx.globalAlpha = 1;
  }
}

// ================= 객잔 =================
// 싸움과 싸움 사이에 돌아오는 곳. 가까이 가서 공격 버튼(대화)을 누르면 말을 걸고, 오른쪽 문으로 나가면 다음 장
class Inn {
  constructor(g, next) {
    this.g = g; this.next = next; this.t = 0; this.level = g.meta.cleared; this.left = false;
    this.folk = Object.keys(FOLK).filter(id => FOLK[id].need <= this.level).map(id => new Folk(id, FOLK[id].x, FOLK[id].y, true));
    const say = (who, text) => g.talk([[who, text]]), m = g.meta;
    const pay = (who, n, flag, ok) => { if (m[flag]) { say(who, '이미 준비해 뒀어요. 다음 싸움까지 그대로예요.'); return; } if (m.ink < n) { sound.deny(); say(who, `은자가 ${n}냥 필요해요. 지금은 ${m.ink}냥뿐이네요.`); return; } g.spend(n, flag); sound.gong(); say(who, ok); };
    this.act = {
      train: () => { g.mode = 'shop'; }, learn: () => { m.drill = (m.drill === undefined ? -1 : m.drill) + 1; g.tut = new Spar(g, m.drill); }, forge: () => { g.mode = 'forge'; },
      quest: id => { const Q = QUESTS[id]; g.talk(Q.ask, act => { if (act) g.startSide(g.questDef(id)); }, [['받아들인다', 'go'], ['나중에', '']]); }, duel: () => { g.mode = 'duel'; }, foes: () => { g.mode = 'foes'; }, brewAd: () => { if (m.brew) { say('yeonsil', '이미 달여 뒀어요. 다음 싸움까지 그대로예요.'); return; } g.watchAd(() => { g.mode = 'play'; g.spend(0, 'brew'); sound.gong(); say('yeonsil', '자, 식기 전에 드세요. 다음 싸움에서 체력이 서른 늘어요.'); }); },
      endless: () => this.level ? g.startEndless() : say('baekro', '서두르지 말게. 첫 싸움부터 이기고 오게.'),
      brew: () => pay('yeonsil', 60, 'brew', '쓰지만 효과는 좋아요. 다음 싸움에서 체력이 서른 늘어요.'),
      tune: () => pay('harin', 60, 'tune', '끝 음까지 들었으니, 다음 싸움은 기가 가득한 채로 시작해요.'),
      scout: () => say('sohae', SCOUT[this.next] || '이제 만날 사람이 없어요. 다들 자기 이름으로 살고 있거든요.'),
      swap: () => { const r = g.swapPieces(); say('doyun', r ? `${r[0]} 석 장을 ${r[1]} 한 장으로 옮겨 적었소.` : '같은 조각 석 장이 있어야 하오. 조금 더 모아 오시오.'); },
      gift: () => { if (this.gifted) { say('geosan', '오늘 짐은 다 풀었네. 한바탕 다녀오면 또 주워 두지.'); return; } this.gifted = true; const a = pick(PIECES), b = pick(PIECES); g.gather(a, true); g.gather(b, true); g.saveMeta(); sound.gong(); say('geosan', `${a.n} 조각하고 ${b.n} 조각일세. 가져가게.`); },
      paper: () => { if (m.ink < 90) { sound.deny(); say('hansol', `은자가 90냥 필요해요. 지금은 ${m.ink}냥뿐이네요.`); return; } const P = [...PIECES].sort((a, b) => (m.pieces[a.id] || 0) - (m.pieces[b.id] || 0))[0]; m.ink -= 90; g.gather(P, true); g.gather(P, true); g.saveMeta(); sound.gong(); say('hansol', `가장 모자란 ${P.n} 조각 두 장이요. 제가 뜬 종이라 안 찢어져요.`); },
      salt: () => { if (this.salted) { say('makdong', '오늘 치는 다 줬네. 짜게 먹으면 몸에 안 좋아.'); return; } this.salted = true; m.ink += 25; g.saveMeta(); sound.gong(); say('makdong', '소금 한 줌이면 은자 스물다섯 냥은 받지. 가져가게.'); },
      loot: () => { if (this.looted) { say('danbi', '지금은 빈손이에요. 진짜예요. 주머니 뒤집어 볼까요?'); return; } this.looted = true; const P = pick(PIECES); g.gather(P, true); g.saveMeta(); sound.gong(); say('danbi', `${P.n} 조각이요! 어디서 났는지는 묻지 마세요.`); },
      ferry: () => { g.mode = 'title'; g.titleSub = true; },
      pet: () => { sound.bark(); say('meokdol', '멍멍! (배를 보이며 눕는다)'); },
    };
  }
  get near() { if (this.g.tut) return null; const h = this.g.hero, d = f => Math.hypot(f.x - h.x, f.y - h.y); return this.folk.filter(f => f.near()).sort((a, b) => d(a) - d(b))[0]; }
  update(dt) {
    this.t += dt; for (const f of this.folk) f.update(dt);
    const news = INN_NEWS[this.level], g = this.g; if (g.after) { const L = g.after; g.after = null; g.talk(L); return; } if (this.t > 0.6 && news && !g.meta.told['inn' + this.level]) { g.meta.told['inn' + this.level] = true; g.saveMeta(); g.talk(news); }
    if (!g.tut && !this.told && g.hero.x > PANEL - 330) { this.told = true; const E = this.evening; if (E) { g.meta.told['eve_' + E.id] = true; g.saveMeta(); g.talk(E.lines); return; } }
    if (!this.left && !g.tut && g.hero.x > PANEL - 90) { this.left = true; g.depart(this.next); }
  }
  get evening() { const m = this.g.meta, L = this.level; return EVENINGS.find(q => q.need <= L && L <= (q.until || 99) && !m.told['eve_' + q.id] && (!q.quest || m.quests[q.quest])); }
  // 객잔은 사람이 늘수록 밝아진다: 처음에는 어둑하고, 등이 하나씩 걸리고, 도윤이 온 뒤로 벽과 들보에 되찾은 이름이 붙는다
  drawBack() {
    const g = this.g, c = g.stage.scenes[0], L = this.level; if (!c.img) return; const P = 0.055, ar = c.img.height / c.img.width, iw = Math.max(W * 1.2, W + (PANEL + W) * P + 20, 254 / (1 - c.gf) / ar), k = iw / 1500, X = u => (-g.cam - W) * P + u * k, Y = v => 290 - iw * ar * c.gf + v * k, t = performance.now() / 1000;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const dark = [0.36, 0.34, 0.27, 0.2, 0.13, 0.07, 0.03][L] || 0; if (dark) { ctx.fillStyle = `rgba(22,24,44,${dark})`; ctx.fillRect(0, 0, W, H); }
    const strip = (x, y, w, h, i) => { const q = Math.sin(t * 0.9 + i * 1.7) * 0.02; ctx.save(); ctx.translate(x, y); ctx.rotate(q); ctx.fillStyle = i % 3 ? '#efe3c4' : '#e6d6b0'; ctx.fillRect(-w / 2, 0, w, h); ctx.strokeStyle = 'rgba(60,42,24,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(-w / 2, 0, w, h); };
    if (L >= 4) {
      for (let i = 0; i < Math.min(46, (L - 3) * 7); i++) { const u = 30 + (i * 397) % 1220; if (u > 780 && u < 850) continue; const h = 24 + (i * 7) % 12; strip(X(u), Y(243), 9, h, i); ctx.fillStyle = 'rgba(40,30,22,0.7)'; for (let j = 0; j < 3; j++) ctx.fillRect(-2.5, 5 + j * 6, 5, 2.5); ctx.restore(); }
      const wall = Object.keys(FOLK).filter(id => FOLK[id].need > 0 && FOLK[id].need <= L && id !== 'meokdol' && id !== 'baekro').map(id => CAST[id].name.split(' ').pop()); ctx.font = "15px 'Noto Serif KR'";
      wall.forEach((nm, i) => { const u = i < 6 ? 866 + i * 26 : 590 + (i - 6) * 25, y = Y(304 + (i % 2) * 8); strip(X(u), y, 20, nm.length * 18 + 10, i); ctx.fillStyle = '#2a211a'; [...nm].forEach((ch, j) => ctx.fillText(ch, 0, 14 + j * 18)); ctx.restore(); });
    }
    [[286, 2], [560, 3], [1031, 5], [1259, 6], [148, 9], [430, 11]].forEach(([u, need], i) => { if (L < need) return; const x = X(u) + Math.sin(t * 0.8 + i) * 1.5, y = Y(292), r = ctx.createRadialGradient(x, y, 4, x, y, 74); r.addColorStop(0, 'rgba(250,196,110,0.34)'); r.addColorStop(1, 'rgba(250,196,110,0)'); ctx.fillStyle = r; ctx.fillRect(x - 76, y - 76, 152, 152);
      ctx.strokeStyle = '#4a3524'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, y - 22); ctx.stroke(); ctx.fillStyle = '#f0cf92'; ctx.beginPath(); ctx.ellipse(x, y, 15, 20, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y, 7, 20, 0, 0, 7); ctx.stroke(); ctx.fillStyle = '#6b4a2e'; ctx.fillRect(x - 9, y - 23, 18, 5); ctx.fillRect(x - 9, y + 18, 18, 5); });
    ctx.restore();
  }
  tap() { const f = this.near; if (!f) return false; this.speak(f); return true; }
  // 처음에는 할 일을 알려 주는 말, 다시 걸면 그때그때 다른 이야기
  words(f) { const m = this.g.meta, key = f.id + this.level, n = m.said[key] || 0; m.said[key] = n + 1; this.g.saveMeta(); return n ? [[f.id, f.F.more[(n - 1 + this.level * 2) % f.F.more.length]]] : f.F.say[Math.min(this.level - f.F.need, f.F.say.length - 1)]; }
  speak(f) { f.speaking = true; f.bubble = null; this.g.talk(this.words(f), act => { f.speaking = false; if (act) this.act[act](f.id); }, this.menuOf(f)); }
  menuOf(f) { return this.g.questOpen(f.id) ? [['부탁 듣기', 'quest'], ...(f.F.menu || [['그만', '']])] : f.F.menu; }
  drawUI() {
    const g = this.g, n = this.near; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(233,223,198,0.8)'; ctx.fillRect(20, 16, 220, 36); ctx.fillStyle = INK; ctx.font = "18px 'Noto Serif KR'"; ctx.fillText('잔월객잔', 74, 35); ctx.font = "15px 'Noto Serif KR'"; item('silver', 146, 34, 30); ctx.fillText(g.meta.ink, 190, 35);
    ctx.fillStyle = 'rgba(233,223,198,0.8)'; ctx.fillRect(248, 16, 262, 36);
    PIECES.forEach((P, i) => { const x = 270 + i * 62; seal(P, x, 34, 14); ctx.fillStyle = INK; ctx.font = "16px 'Noto Serif KR'"; ctx.fillText(g.meta.pieces[P.id] || 0, x + 26, 35); });
    if (!g.tut) for (const f of this.folk) { const h = f.head(), on = f === n; if (!f.seen) continue; if (!on && Math.abs(f.x - g.hero.x) > 210) continue; ctx.font = "14px 'Noto Serif KR'"; const nm = CAST[f.id].name, w = ctx.measureText(nm).width + 16; ctx.fillStyle = on ? RED : 'rgba(23,23,25,0.62)'; ctx.fillRect(h[0] - g.cam - w / 2, h[1] - 36, w, 22); ctx.fillStyle = CREAM; ctx.fillText(nm, h[0] - g.cam, h[1] - 24); }
    if (!g.tut) for (const f of this.folk) if (g.questOpen(f.id) && f.seen) { const q = f.head(), y = q[1] - 52 + Math.sin(performance.now() / 300 + f.x) * 3; ctx.fillStyle = '#8a6a1e'; ctx.beginPath(); ctx.arc(q[0] - g.cam, y, 15, 0, 7); ctx.fill(); ctx.strokeStyle = CREAM; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = CREAM; ctx.font = "12px 'Noto Serif KR'"; ctx.fillText('부탁', q[0] - g.cam, y + 1, 24); }
    if (!g.tut) for (const f of this.folk) if (f !== n && !g.questOpen(f.id)) f.drawBubble();
    const dx = PANEL - 96 - g.cam, q = Math.sin(performance.now() / 260) * 5; if (dx < W + 60) { ctx.fillStyle = RED; ctx.font = "19px 'Noto Serif KR'"; const t = CHAPTERS[this.next].name, w = ctx.measureText(t).width + 40; ctx.fillRect(Math.min(dx, W - w / 2 - 12) - w / 2, 214, w, 34); ctx.fillStyle = CREAM; ctx.fillText(t + ' ▶', Math.min(dx, W - w / 2 - 12), 232); ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(dx + q, 262); ctx.lineTo(dx + 24 + q, 276); ctx.lineTo(dx + q, 290); ctx.fill(); }
    ctx.restore();
  }
}

// ================= 무공서 조각과 합성 =================
const PIECES = [{ id: 'sky', n: '하늘', c: '#3d6f94' }, { id: 'earth', n: '땅', c: '#855528' }, { id: 'wind', n: '바람', c: '#4f7a4a' }, { id: 'water', n: '물', c: '#5b4e8c' }];
const PIECE = Object.fromEntries(PIECES.map(p => [p.id, p]));
// 물건 그림 여섯 칸: 하늘·땅·바람·물 조각, 은자, 탕약
const ITEM = { sky: 0, earth: 1, wind: 2, water: 3, silver: 4, brew: 5 };
function item(id, x, y, size) { const im = game && game.imgs.items; if (im) ctx.drawImage(im, ITEM[id] * 128, 0, 128, 128, x - size / 2, y - size / 2, size, size); }
function seal(P, x, y, r) { ctx.save(); ctx.fillStyle = P.c; ctx.beginPath(); ctx.arc(x, y, r * 1.12, 0, 7); ctx.fill(); ctx.strokeStyle = CREAM; ctx.lineWidth = 1.5; ctx.stroke(); item(P.id, x, y, r * 2.35); ctx.restore(); }
// 두 조각을 맞대면 연환 갈래 하나가 바뀐다. mod 는 공격 성질, later 는 [몇 초 뒤, 무엇을]
const ARTS = [
  { id: 'twin', name: '쌍룡추', pair: ['sky', 'sky'], dir: 'up', desc: '솟은 뒤 한 번 더 쳐올린다', later: [0.2, (g, h) => g.area(h, h.x + h.face * 40, h.y, 130, { dmg: 7, kind: 'launch', vx: 20, vy: 760, sfx: '퍽', p: 0.8, guardBreak: true })] },
  { id: 'swallow', name: '비연추', pair: ['sky', 'wind'], dir: 'up', desc: '앞줄의 적까지 함께 띄운다', mod: { range: 250 } },
  { id: 'cloud', name: '운무추', pair: ['sky', 'water'], dir: 'up', desc: '적을 띄우며 체력을 회복한다', later: [0.12, (g, h) => { h.heal(6 + g.artLv('cloud')); const c = h.center(); g.fx.ring(c[0], c[1], PIECE.water.c); }] },
  { id: 'thunder', name: '낙뢰각', pair: ['sky', 'earth'], dir: 'down', desc: '떠오른 적을 다시 내리꽂는다', later: [0.4, (g, h) => g.area(h, h.x, h.y, 280, { dmg: 8, kind: 'spike', vx: 0, vy: -1250, sfx: '쾅', p: 0.9, air: true })] },
  { id: 'quake', name: '지진각', pair: ['earth', 'earth'], dir: 'down', desc: '땅울림이 훨씬 넓어진다', mod: { around: 300, dmg: 12 } },
  { id: 'mire', name: '침수각', pair: ['earth', 'water'], dir: 'down', desc: '둘레의 적이 한동안 비틀거린다', mod: { kind: 'light', kb: 40 }, later: [0.2, (g, h) => { for (const e of g.enemies) if (!e.dead && !e.airborne && Math.abs(e.x - h.x) < 230 && Math.abs(e.y - h.y) < 90) e.daze(1.8); }] },
  { id: 'break', name: '파진보', pair: ['earth', 'wind'], dir: 'fwd', desc: '지나간 끝에서 충격파가 뻗는다', later: [0.28, (g, h) => { g.fx.wave(h.x + h.face * 40, h.y, h.face, false); g.area(h, h.x + h.face * 170, h.y, 170, { dmg: 9, kind: 'blast', vx: 620, vy: 300, sfx: '콰앙', p: 0.9 }); }] },
  { id: 'gale', name: '질풍보', pair: ['wind', 'wind'], dir: 'fwd', desc: '꿰뚫은 뒤 되돌아오며 또 벤다', later: [0.3, (g, h) => { if (h.moveKey === 'y_fwd' && h.state === 'attack') { h.turn(); h.attack('y_fwd'); } }] },
  { id: 'cyclone', name: '선풍각', pair: ['wind', 'water'], dir: 'back', desc: '두 번 돌며 더 멀리 쓸어 낸다', later: [0.24, (g, h) => { g.fx.arc(h, 2, 170, false); g.area(h, h.x, h.y, 200, { dmg: 8, kind: 'blast', vx: 400, vy: 280, away: true, sfx: '퍼억', p: 0.8 }); }] },
  { id: 'eddy', name: '회류각', pair: ['water', 'water'], dir: 'back', desc: '밀어내는 대신 눈앞으로 끌어모은다', mod: { away: false, pull: true, around: 260, vx: 300, vy: 240 } },
];
// 기운: 쓰는 무공 네 개에 같은 조각이 셋 이상 들어 있으면 켜진다(넷이면 2단)
const TRAITS = { sky: n => `공중의 적에게 위력 +${12 * n}%`, earth: n => `받는 피해 −${10 * n}%`, wind: n => `「지금!」 구간이 ${n > 1 ? '훨씬' : '조금'} 길어진다`, water: n => `연환 3·6·9식마다 체력 +${3 * n}` };
const ART_MAX = 5; // 강화 단계 상한. 한 단계마다 위력 +12%
const growCost = (a, lv) => a.pair[0] === a.pair[1] ? { [a.pair[0]]: 2 * (lv + 2) } : { [a.pair[0]]: lv + 2, [a.pair[1]]: lv + 2 };
const costOf = a => a.pair[0] === a.pair[1] ? { [a.pair[0]]: 5 } : { [a.pair[0]]: 3, [a.pair[1]]: 3 };
class Pickup {
  constructor(id, x, y) { this.P = PIECE[id]; this.x = x; this.y = y; this.z = 60; this.vx = rnd(-120, 120); this.vz = rnd(260, 420); this.t = 0; this.life = 1; }
  update(dt) {
    const h = game.hero; this.t += dt; this.vz -= 1400 * dt; this.z += this.vz * dt; this.x += this.vx * dt; if (this.z < 0) { this.z = 0; this.vz *= -0.35; this.vx *= 0.5; }
    const dx = h.x - this.x, dy = h.y - this.y, d = Math.hypot(dx, dy); if (this.t > 0.45 && (d < 190 || this.t > 9)) { const v = Math.min(d, (500 + this.t * 80) * dt); this.x += dx / (d || 1) * v; this.y += dy / (d || 1) * v; }
    if (this.t > 0.45 && d < 34) { this.life = 0; game.gather(this.P); }
  }
  draw() { const x = this.x - game.cam; ctx.fillStyle = 'rgba(30,22,14,0.25)'; ctx.beginPath(); ctx.ellipse(x, this.y, 13, 4, 0, 0, 7); ctx.fill(); seal(this.P, x, this.y - this.z - 16 + Math.sin(this.t * 4) * 3, 12); }
}

// ================= 첫 연습 =================
// 글 대신 손으로 배운다: 걷기 → 치기 → 연환 3식. 연습 상대는 때리지 않고, 끝나면 그대로 첫 전투가 된다
const LESSONS = [
  { label: '왼쪽을 밀어 걷기', key: '방향키', spot: () => [150, H - 118], done: T => Math.abs(T.g.hero.x - T.x0) > 150 },
  { label: '톡톡 눌러 치기', key: 'J', foes: 1, spot: () => [W - 104, H - 104], done: T => T.g.combo.n >= 4 },
  { label: '고리가 과녁에 겹칠 때 톡', key: 'J', foes: 3, spot: () => [W - 104, H - 104], count: T => Math.min(3, T.g.cs.yh), done: T => T.g.cs.yh >= 3 },
  { get label() { return skillsOn() || game.meta.opt.pad ? '「지금!」 때 둘레 버튼 누르기' : '「지금!」 때 버튼 밀기'; }, key: 'K·I·U·L', foes: 3, spot: () => [W - 104, H - 104], goal: 2, enter: T => { T.g.cs.kinds = new Set(); }, count: T => Math.min(2, T.g.cs.kinds ? T.g.cs.kinds.size : 0), done: T => T.g.cs.kinds && T.g.cs.kinds.size >= 2 },
];
class Tutorial {
  constructor(g) { this.g = g; this.x0 = g.hero.x; this.foes = []; this.t = 0; this.enter(0); }
  enter(i) { this.i = i; this.t = 0; const L = LESSONS[i]; while (this.foes.length < (L.foes || 0)) this.add(); if (L.enter) L.enter(this); }
  add() { const g = this.g, k = this.foes.length, x = g.hero.x + [230, 400, -230][k]; this.foes.push(g.spawn('thug', clamp(x, 70, PANEL - 120), clamp(g.hero.y + [0, 46, -46][k], GT + 10, GB - 10), 0, true).train()); }
  update(dt) { this.t += dt; if (this.t > 0.4 && LESSONS[this.i].done(this)) { sound.gong(); if (this.i + 1 < LESSONS.length) this.enter(this.i + 1); else this.finish(); } }
  finish() { for (const e of this.foes) e.wake(); this.g.endTutorial(); }
  get teach() { return this.i >= 2; }
  skipHit(p) { return p.x > W - 214 && p.x < W - 84 && p.y < 62; }
  draw() {
    const L = LESSONS[this.i], [x, y] = L.spot(), pc = matchMedia('(hover: hover)').matches, pulse = (performance.now() / 700) % 1, left = x < W / 2; ctx.save(); ctx.textBaseline = 'middle';
    ctx.strokeStyle = RED; ctx.lineWidth = 5; ctx.globalAlpha = 1 - pulse; ctx.beginPath(); ctx.arc(x, y, 60 + pulse * 34, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    if (left && !this.g.input.stick) { const q = Math.sin(performance.now() / 380) * 30; ctx.globalAlpha = 0.55; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x, y, 46, 0, 7); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + q, y, 20, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    const text = L.label + (pc ? ` (${L.key})` : '') + (L.count ? `  ${L.count(this)}/${L.goal || 3}` : ''); ctx.font = "20px 'Noto Serif KR'"; const w = ctx.measureText(text).width + 32, bx = left ? 40 : W - 40 - w, by = y - (left || !skillsOn() ? 146 : 240);
    ctx.fillStyle = 'rgba(23,23,25,0.84)'; ctx.fillRect(bx, by, w, 40); ctx.fillStyle = CREAM; ctx.textAlign = 'left'; ctx.fillText(text, bx + 16, by + 21);
    ctx.fillStyle = 'rgba(23,23,25,0.55)'; ctx.fillRect(W - 204, 14, 112, 32); ctx.fillStyle = CREAM; ctx.font = "15px 'Noto Serif KR'"; ctx.textAlign = 'center'; ctx.fillText('연습 건너뛰기', W - 148, 31); ctx.restore();
  }
}

// ================= 대련 =================
// 강서와 하는 짧은 대련. 목표를 이루거나 45초가 지나거나 '그만하기'를 누르면 반드시 끝난다
const DRILLS = [
  { label: '연환 3식까지 잇기', goal: 3, now: T => T.g.hero.yh, praise: '세 번을 이었소. 숨이 고르오. 다음에는 갈래를 섞어 보시오.' },
  { label: '서로 다른 갈래 두 가지 쓰기', goal: 2, now: T => T.kinds.size, praise: '앞만 보지 않게 되었군. 그 한 걸음이 목숨을 살리오.' },
  { label: '연환 6식까지 잇기', goal: 6, now: T => T.g.hero.yh, praise: '여섯이라… 나는 다섯에서 칼을 맞았소.' },
  { label: '9식 마무리 보기 — 쓴 갈래마다 다르다', goal: 9, now: T => T.g.cs.finale ? 9 : T.g.hero.yh, praise: '그 마무리는 당신이 고른 갈래에서 나온 것이오. 갈래를 바꾸면 끝도 바뀌오.' },
];
class Spar {
  constructor(g, no) { this.g = g; this.D = DRILLS[no % DRILLS.length]; this.t = 45; this.best = 0; this.kinds = new Set(); g.newSpar(this.kinds); [230, 380, -230].forEach((dx, k) => g.spawn('thug', clamp(g.hero.x + dx, 70, PANEL - 120), clamp(430 + [0, 40, -40][k], GT + 10, GB - 10), 0, true).train()); }
  get teach() { return true; }
  update(dt) { this.t -= dt; this.best = Math.max(this.best, this.D.now(this)); if (this.best >= this.D.goal) { this.hold = (this.hold || 0) + dt; if (this.hold > 1.3) this.finish(true); } else if (this.t <= 0) this.finish(false); }
  finish(won) { this.g.endSpar(won === true ? this.D.praise : this.t <= 0 ? '오늘은 여기까지. 고리가 과녁에 겹칠 때를 눈이 아니라 숨으로 맞추시오.' : '쉬는 것도 수련이오. 언제든 다시 오시오.', won === true); }
  skipHit(p) { return p.x > W - 236 && p.x < W - 80 && p.y < 66; }
  draw() {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const t = `${this.D.label}  ${Math.min(this.best, this.D.goal)}/${this.D.goal}  ·  ${Math.ceil(Math.max(0, this.t))}초`; ctx.font = "19px 'Noto Serif KR'"; const w = ctx.measureText(t).width + 40;
    ctx.fillStyle = 'rgba(23,23,25,0.84)'; ctx.fillRect(W / 2 - w / 2, 64, w, 38); ctx.fillStyle = CREAM; ctx.fillText(t, W / 2, 84); ctx.fillStyle = RED; ctx.fillRect(W - 226, 12, 138, 40); ctx.strokeStyle = CREAM; ctx.lineWidth = 2; ctx.strokeRect(W - 222, 16, 130, 32); ctx.fillStyle = CREAM; ctx.font = "18px 'Noto Serif KR'"; ctx.fillText('그만하기', W - 157, 33); ctx.restore();
  }
}

// ================= 게임 =================
const HINTS = [
  { id: 'jump', text: '점프 후 공중에서도 톡톡 — 찍기로 내려찍는다', when: g => g.time > 9 },
  { id: 'palm', text: '4번째 진악장으로 적을 칸 테두리에 날려라', when: g => g.combo.best >= 4 },
  { id: 'hold', text: '길게 눌렀다 놓기 — 파계장', when: g => g.stats.breaks >= 1 },
  { id: 'up', text: '띄우기(위로 밀기) — 떠오르면 톡톡 공중 연격', when: g => g.stage.chapter === 0 && g.stage.panelOf(g.hero.x) >= 1 },
  { id: 'back', text: '회피(뒤로 밀기) — 맞기 직전에 피하면 반류', when: g => g.stage.chapter === 0 && g.stage.panelOf(g.hero.x) >= 2 },
  { id: 'down', text: '공중에서 찍기(아래로 밀기) — 낙천각', when: g => g.stage.chapter === 1 },
  { id: 'fwd', text: '돌진(앞으로 밀기) — 멀리 있는 적에게 파고든다', when: g => g.stage.chapter === 1 && g.stage.panelOf(g.hero.x) >= 1 },
  { id: 'close', text: '연환 3식부터 「지금!」에 맺음 — 3식은 체력, 6식은 기를 얻는다', when: g => g.cs.yh >= 4 },
  { id: 'weak', text: '금빛 테두리 버튼 = 지금 상대의 약점. 맞히면 방어가 풀린다', when: g => g.enemies.some(e => e.K.weak && e.active && !e.dead) },
  { id: 'piece', text: '무공서 조각 — 객잔에서 두 개를 합치면 연환 기술이 바뀐다', when: g => Object.values(g.meta.pieces).some(n => n > 0) },
  ...Object.entries(KINDS).filter(([, K]) => K.hint).map(([id, K]) => ({ id: 'k_' + id, text: K.hint, when: g => g.enemies.some(e => e.K === K && e.active && !e.dead) })),
];
class Game {
  constructor(imgs) {
    this.imgs = imgs; this.input = new Input(); this.mode = 'title'; this.best = store.get('best', null); this.seenHints = new Set(store.get('hints', []));
    this.meta = Object.assign({ ink: 0, cleared: 0, seen: [], costume: 'hero', owned: ['hero'], hpLv: 0, firstPick: false, grades: {}, stars: {}, endlessBest: 0 }, store.get('meta', {}));
    this.meta.opt = Object.assign({ sfx: true, bgm: true, vib: true, shake: true, pad: true }, this.meta.opt || {}); this.meta.stars = this.meta.stars || {};
    this.meta.pieces = this.meta.pieces || {}; this.meta.arts = this.meta.arts || []; this.meta.slots = this.meta.slots || {}; this.meta.artLv = this.meta.artLv || {}; this.meta.skill = this.meta.skill || {}; this.meta.perks = this.meta.perks || []; this.meta.quests = this.meta.quests || {}; this.meta.duel = this.meta.duel || {}; this.meta.weak = this.meta.weak || {}; this.meta.met = this.meta.met || {}; this.meta.told = this.meta.told || {}; this.meta.said = this.meta.said || {}; sound.setOpt(this.meta.opt);
    this.cs = { t: 0, hits: 0, yh: 0, breaks: 0 };
    this.newRun(0, true);
  }
  saveMeta() { store.set('meta', this.meta); }
  perk(k) { return this.meta.perks.includes(k); }
  perks(name) { return this.meta.perks.filter(p => p === name).length; }
  get maxhp() { return 100 + this.meta.hpLv * 10 + this.perks('hp') * 10; }
  loadImg(n) { return this.imgs[n] ? Promise.resolve() : load('img/' + n + '.webp').then(im => { if (im) this.imgs[n] = im; }); }
  tidy(def) { const a = chapterAssets(def, this.meta.costume), K = new Set([...a.imgs, ...names, ...INKS]); SPR.keepOnly(a.sheets); for (const n of Object.keys(this.imgs)) if (!K.has(n)) delete this.imgs[n]; SPR.revive(); for (const n of a.imgs) this.loadImg(n); }
  prepare(ch) { return this.prepareDef(CHAPTERS[ch]); }
  prepareDef(d) { const a = chapterAssets(d, this.meta.costume); return Promise.all([SPR.ensure(a.sheets), ...a.imgs.map(n => this.loadImg(n))]); }
  // 장 시작: 그림을 다 받은 뒤 시작하고, 다음 장 그림은 뒤에서 미리 받는다
  goChapter(ch) {
    this.mode = 'loading'; this.loadingDef = CHAPTERS[ch];
    this.prepare(ch).then(() => { this.mode = 'play'; this.startChapter(ch); this.boons(); if (this.perk('start')) this.hero.addGauge(30); if (ch + 1 < CHAPTERS.length) this.prepare(ch + 1); });
  }
  newRun(ch = 0, quiet = false) {
    this.bigup = []; this.stats = { breaks: 0, kills: 0, time: 0, cleared: 0, startCh: ch }; this.combo = new Combo(); this.heroHp = this.maxhp; this.seenBreakCut = false; this.freshRun = true;
    this.sureBreak = false; this.chainPower = false; this.pendingStart = null; this.startPick = false; this.lastGain = 0; this.banked = 0; this.inn = null; this.hard = !!this.meta.hard;
    // 뒤 장부터 시작하면 그 장 수만큼 비급을 무작위로 받고 시작
    const pool = BIGUP.slice(); for (let i = 0; i < ch; i++) this.bigup.push(pool.splice((Math.random() * pool.length) | 0, 1)[0].id);
    if (quiet) { this.startChapter(ch); return; }
    if (this.meta.firstPick) { this.offerPick(); this.pendingStart = ch; return; }
    this.goChapter(ch);
  }
  // ---- 외전(부탁)과 보스 재대결: 이야기 밖의 짧은 싸움. 끝나면 객잔으로 돌아온다 ----
  startSide(def) { this.newRun(0, true); this.side = def; this.mode = 'loading'; this.loadingDef = def; this.prepareDef(def).then(() => { this.mode = 'play'; this.startChapter(-3, def); if (this.perk('start')) this.hero.addGauge(30); }); }
  questDef(id) { const Q = QUESTS[id], bg = Q.bg || Q.scenes[0].bg; return Object.assign({ elite: 0.1, waves: 1, size: [4, 5], bg, gf: GROUND[bg] || 0.665 }, Q, { side: true, quest: id, name: '외전 · ' + Q.name, talk: { start: Q.start, clear: Q.clear }, refill: ['kinds', 'survive', 'finale'].includes(Q.goal[0]) }); }
  questOpen(id) { const Q = QUESTS[id]; return !!Q && Q.need <= this.meta.cleared && !this.meta.quests[id]; }
  duelDef(i) { const d = CHAPTERS[i], sc = d.scenes[d.scenes.length - 1]; return { side: true, duel: i, name: '재대결 · ' + KINDS[d.boss].title.split(' ').pop(), bg: sc.bg, gf: GROUND[sc.bg] || d.gf, weather: sc.weather, panels: 1, waves: 1, size: [0, 0], pool: { thug: 1 }, boss: d.boss, bossCut: d.bossCut, solo: true, elite: 0, lv: i + 1.5 }; }
  // 목표가 어디까지 왔는지 [지금, 목표, 글]
  goalNow() {
    const Q = this.stage.def.goal; if (!Q) return null; const [k, n] = Q, c = this.cs, left = Math.max(0, Math.ceil(n - c.t));
    return { all: () => [0, 0, '모두 쓰러뜨리기'], time: () => [0, 0, `${left}초 안에 모두 쓰러뜨리기`], nohit: () => [0, 0, `맞은 횟수 ${c.hits}/${n}`], survive: () => [c.t, n, `${left}초 더 버티기`], finale: () => [c.finales || 0, n, `9식 마무리 ${c.finales || 0}/${n}`], kinds: () => [c.branches || 0, n, `연환 갈래 ${Math.min(n, c.branches || 0)}/${n}`], pieces: () => [c.got || 0, n, `조각 ${Math.min(n, c.got || 0)}/${n}`] }[k]();
  }
  // 외전 진행: 시간·횟수를 넘기면 실패, 채우는 목표면 적을 계속 채우다가 다 되면 끝낸다
  watchGoal(dt) {
    const d = this.stage.def; if (!d.goal || this.sideOver) return; const [k, n] = d.goal, G = this.goalNow(), live = this.enemies.filter(e => !e.dead);
    const limit = LIMITS[k];
    if (limit && live.length && limit.used(this.cs) > n) { this.sideOver = true; this.fallen(limit.title, true); return; }
    if (!d.refill) return;
    if (G[0] >= G[1]) { this.sideOver = true; for (const e of live) e.hit(this.hero, { dmg: 9999, kind: 'blast', vx: 200, vy: 260, stop: 0, sfx: '퍽', p: 0.3, guardBreak: true }); return; }
    if (live.length < 4 && (this.refillT += dt) > 0.9) { this.refillT = 0; const ks = Object.keys(d.pool); for (let i = 0; i < 2; i++) this.spawn(pick(ks), i ? Math.min(PANEL - 40, this.cam + W + 30) : Math.max(40, this.cam - 30), rnd(GT + 14, GB - 10), 0, true); this.enemies = this.enemies.filter(e => !e.dead || e.fade > 0); }
  }
  sideClear() {
    const d = this.stage.def, m = this.meta; this.gatherAll(); let lines;
    if (d.quest) { m.quests[d.quest] = true; m.perks.push(d.perk); m.ink += 80; lines = [['muhyeok', `(${PERKS[d.perk]} · 은자 80냥을 받았다)`]]; }
    else { const t = Math.round(this.cs.t), g = t <= 35 ? 'S' : t <= 60 ? 'A' : t <= 95 ? 'B' : 'C', old = m.duel[d.duel], up = !old || 'SABC'.indexOf(g) < 'SABC'.indexOf(old.g), gain = up ? { S: 120, A: 80, B: 50, C: 30 }[g] : 10; m.duel[d.duel] = { g: up ? g : old.g, t: old ? Math.min(old.t, t) : t }; m.ink += gain; lines = [['cheolsan', `${t}초. ${g} 등급이다. ${g === 'S' ? '군더더기가 없군.' : '서른다섯 초 안에 끝내면 S를 주지.'}`], ['muhyeok', `(은자 ${gain}냥을 받았다)`]]; }
    this.saveMeta(); this.after = lines; this.goInn(this.nextCh);
  }
  startEndless() {
    const d = Endless.def(this.meta); this.newRun(0, true); this.mode = 'loading'; this.loadingDef = d;
    this.prepareDef(d).then(() => { this.mode = 'play'; this.startChapter(-1, d); });
  }
  startChapter(ch, def = CHAPTERS[ch]) {
    this.stage = new Stage(ch, this.imgs, def); this.endless = def.endless ? new Endless(this) : null; this.cs = { t: 0, hits: 0, yh: 0, breaks: this.stats.breaks }; this.fx = new FX(); this.ai = new Director(); this.projectiles = []; this.items = []; SPR.clearSkins(); this.tidy(def);
    const keepG = this.hero && !this.freshRun ? this.hero.gauge : 0; this.freshRun = false; this.hero = new Hero(180, 430, this.heroHp, keepG, this.meta.costume, this.maxhp);
    this.enemies = []; this.cam = 0; this.freeze = 0; this.flash = 0; this.shk = 0; this.cut = null; this.slow = 0; this.time = 0; this.hint = null; this.hintT = 0; this.combo.peak = 0;
    this.level = levelOf(def.lv !== undefined ? def.lv : Math.max(0, ch), this.hard); this.sideOver = false; this.refillT = 0; this.revived = false; if (!def.side) this.side = null;
    this.tut = null; const learn = ch === 0 && (this.wantTut || !this.meta.tut); this.wantTut = false;
    if (!def.endless && !def.hub) rollWaves(def).forEach((waves, p) => {
      if (learn && p === 0) { this.stage.queue[0] = waves; return; }
      waves[0].forEach(kind => this.spawn(kind, this.stage.panelX(p) + rnd(p === 0 ? 620 : 360, PANEL - 120), rnd(GT + 12, GB - 8), p, p === 0));
      this.stage.queue[p] = waves.slice(1);
    });
    if (learn) this.tut = new Tutorial(this);
    this.folk = (def.folk || []).filter(f => !this.meta.told[ch + f.until]).map(f => Object.assign(new Folk(f.id, this.stage.panelX(f.panel) + f.x, f.y), { until: f.until }));
    this.inn = def.hub ? new Inn(this, this.innNext) : null;
    if (def.hub) { this.hero.y = 420; } else if (def.duel !== undefined) this.fx.banner('재대결', KINDS[def.boss].title); else if (def.endless) this.fx.banner('무한 대전', '끝없이 몰려온다 — 얼마나 버티나');
    this.roadShown = false; this.bossShown = !def.boss; this.midShown = !def.mid; this.storyT = def.story && !(def.talk && !this.meta.told[ch + 'start']) ? 5.5 : 0;
    // 이야기가 있으면 적이 나오기 전에 먼저 다 듣고, 그다음 장 이름과 컷이 나오며 싸움이 시작된다
    const oc = def.openCut, open = () => { this.quiet = false; if (def.hub || def.endless) return; const [a, b] = def.name.split(' · '); this.fx.banner(a, b); this.fx.later(1.4, () => { if (oc && this.imgs[oc[0]] && this.mode === 'play' && !this.cut) this.cutin(oc[0], oc[1]); }); };
    this.owed = null; this.quiet = !!(def.talk && def.talk.start && !this.meta.told[(def.quest || ch) + 'start']); if (this.quiet) this.fx.later(0.3, () => this.tell('start', open)); else open();
  }
  newSpar(kinds) { this.cs = { t: 0, hits: 0, yh: 0, kinds, breaks: this.stats.breaks }; }
  endSpar(line, won) { this.tut = null; this.enemies = []; this.fx.list = []; this.hero.rest(); this.input.holding = false; if (won && !this.inn.sparred) { this.inn.sparred = true; const P = pick(PIECES); this.gather(P, true); this.saveMeta(); this.talk([['gangseo', line], ['gangseo', `이건 내가 지니던 ${P.n} 조각이오. 당신에게 더 어울리오.`]]); } else this.talk([['gangseo', line]]); }
  endTutorial() { this.tut = null; this.meta.tut = true; this.saveMeta(); if (this.inn) { this.enemies = []; this.hero.breakChain(); return; } this.cs = { t: 0, hits: 0, yh: 0, breaks: this.stats.breaks }; this.fx.banner('실전', '배운 대로 — 연환을 이어라'); }
  // 연환 고리의 길이와 성공 구간: 연습은 넉넉하게, 처음 두 번은 조금 넉넉하게
  breathFor(yh) { return this.tut ? { t: 0, dur: 0.8, win: 0.34, cue: false } : { t: 0, dur: Math.max(0.32, 0.5 - yh * 0.018), win: (yh < 2 ? 0.24 : BREATH_WIN) + (this.perk('breath') ? 0.03 : 0) + 0.025 * this.trait('wind'), cue: false }; }
  // ---- 이야기 ----
  talk(lines, done, menu) { this.input.holding = false; this.fx.list = this.fx.list.filter(f => f.k !== 'banner'); this.dialog = new Talk(lines, act => { this.mode = 'play'; this.dialog = null; if (done) done(act); }, menu); this.mode = 'talk'; }
  // 장마다 정해 둔 대화(start·mid·boss·clear)를 처음 한 번만 들려주고, 없거나 이미 들었으면 바로 이어 간다
  tell(part, then) { const L = this.stage.def.talk, key = (this.stage.def.quest || this.stage.chapter) + part, go = then || (() => {}); if (!L || !L[part] || this.meta.told[key] || this.mode !== 'play') { go(); return; } this.meta.told[key] = true; this.saveMeta(); this.talk(L[part], go); }
  // ---- 객잔 ----
  goInn(next) { this.mode = 'loading'; this.loadingDef = INN; this.heroHp = this.maxhp; this.prepareDef(INN).then(() => { this.mode = 'play'; this.innNext = Math.min(next, CHAPTERS.length - 1); this.startChapter(-2, INN); this.prepare(this.innNext); }); }
  enterInn() { const ch = this.nextCh; this.newRun(ch, true); this.startPick = this.meta.firstPick; this.goInn(ch); }
  depart(ch) { if (this.startPick) { this.startPick = false; this.offerPick(); this.pendingStart = ch; return; } this.goChapter(ch); }
  leaveMenu() { this.mode = this.inn ? 'play' : 'title'; }
  // ---- 무공서 조각 ----
  artOf(dir) { return ARTS.find(a => a.id === this.meta.slots[dir]); }
  spend(n, flag) { this.meta.ink -= n; this.meta[flag] = true; this.saveMeta(); }
  // 가장 많은 조각 석 장을 가장 모자란 조각 한 장으로
  swapPieces() { const m = this.meta.pieces, n = P => m[P.id] || 0, L = PIECES.slice().sort((a, b) => n(b) - n(a)), hi = L[0], lo = L[L.length - 1]; if (n(hi) < 3 || hi === lo) return null; m[hi.id] -= 3; m[lo.id] = n(lo) + 1; this.saveMeta(); return [hi.n, lo.n]; }
  // 객잔에서 마신 탕약과 들은 곡은 다음 장 한 번에만 쓰인다
  boons() { const m = this.meta, h = this.hero; if (!m.brew && !m.tune) return; if (m.brew) h.train(h.maxhp + 30); if (m.tune) h.addGauge(100); const t = [m.brew && '탕약 — 체력 +30', m.tune && '가락 — 기 가득'].filter(Boolean).join(' · '); this.fx.later(0.9, () => this.fx.text(h.x + 60, h.y - 170, t, RED, 0.6)); m.brew = m.tune = false; this.saveMeta(); }
  gather(P, quiet) { this.cs.got = (this.cs.got || 0) + 1; const m = this.meta.pieces; m[P.id] = (m[P.id] || 0) + 1; if (quiet) return; this.fx.text(this.hero.x, this.hero.y - 150, `${P.n} 조각`, P.c, 0.25); sound.pickup(); }
  drop(e) { const n = e.K.mid ? 3 : e.K.boss ? 5 : Math.random() < (e.elite ? 0.8 : 0.4) + (this.perk('drop') ? 0.15 : 0) ? 1 : 0; for (let i = 0; i < n; i++) this.items.push(new Pickup(pick(PIECES).id, e.x, clamp(e.y, GT + 6, GB - 6))); }
  gatherAll() { if (!this.items.length) return; for (const it of this.items) this.gather(it.P, true); this.fx.text(this.hero.x, this.hero.y - 150, `무공서 조각 ${this.items.length}장`, RED, 0.5); this.items = []; }
  area(h, x, y, r, atk) { for (const e of this.enemies) if (!e.dead && Math.abs(e.x - x) < r && Math.abs(e.y - y) < 80 && (!atk.air || e.airborne)) e.hit(h, Object.assign({ stop: 0 }, atk, { dmg: atk.dmg * (h.artMul || 1) })); }
  weigh(id) { return ARTS.reduce((t, a) => t + (this.meta.slots[a.dir] === a.id ? a.pair.filter(p => p === id).length : 0), 0); }
  trait(id) { return clamp(this.weigh(id) - 2, 0, 2); }
  // 약점을 맞혔을 때: 이름을 외치고 기를 준다. 네 번 맞힌 적은 익힌 것으로 보고 버튼 테두리로 더 알려 주지 않는다
  weakHit(e, name) {
    const h = e.head(), m = this.meta.weak, k = e.K.sheet; m[k] = (m[k] || 0) + 1; this.cs.weaks = (this.cs.weaks || 0) + 1; this.fx.text(h[0], h[1] - 46, name, '#8a6a1e', 0.95); this.hero.addGauge(8); this.combo.bonus(name, 4); sound.hit(0.7);
    if (m[k] === 4 && e.K.weak) { this.fx.later(0.7, () => this.fx.text(this.hero.x, this.hero.y - 210, `${e.K.weak[2]} 공략을 익혔다`, '#8a6a1e', 0.9)); this.saveMeta(); }
  }
  get weakPad() { const n = this.hero.nextFoe, W = n && !n.dead && n.weak; return W && !(n.open > 0) && (this.meta.weak[n.K.sheet] || 0) < 4 ? W[0] : null; }
  artLv(id) { return this.meta.artLv[id] || 0; }
  canPay(cost) { return Object.entries(cost).every(([k, n]) => (this.meta.pieces[k] || 0) >= n); }
  pay(cost) { for (const [k, n] of Object.entries(cost)) this.meta.pieces[k] -= n; }
  // 네 줄기: 위·아래·앞·뒤. 줄기마다 하나만 끼운다
  forgeCards() { const w = Math.min(290, (W - 60) / 4), x0 = W / 2 - (w * 4 + 24) / 2, row = { up: 0, down: 0, fwd: 0, back: 0 }, col = ['up', 'down', 'fwd', 'back']; return ARTS.map(a => ({ a, x: x0 + col.indexOf(a.dir) * (w + 8), y: 158 + row[a.dir]++ * 112, w, h: 106 })); }
  forgeClick(p) {
    const c = this.forgeCards().find(q => p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h), m = this.meta; if (!c) { this.leaveMenu(); return; }
    const { a } = c, lv = this.artLv(a.id), flash = () => { sound.hit(0.6); sound.step(Math.min(9, 5 + lv)); this.made = { id: a.id, t: performance.now() }; };
    if (!m.arts.includes(a.id)) { if (!this.canPay(costOf(a))) { sound.deny(); return; } this.pay(costOf(a)); m.arts.push(a.id); m.slots[a.dir] = a.id; flash(); }
    else if (p.y > c.y + 72 && p.x > c.x + c.w * 0.5) { const cost = growCost(a, lv); if (lv >= ART_MAX || !this.canPay(cost)) { sound.deny(); return; } this.pay(cost); m.artLv[a.id] = lv + 1; flash(); }
    else { m.slots[a.dir] = a.id; sound.gong(); }
    this.saveMeta();
  }
  // 번 먹을 그때그때 넣는다(객잔에서 그만둬도 사라지지 않게)
  bank(total) { const gain = Math.max(0, total - (this.banked || 0)); this.banked = total; this.lastGain = (this.lastGain || 0) + gain; this.meta.ink += gain; }
  earned(win) { const s = this.stats, yh = s.yhBest || 0, wave = this.endless ? this.endless.wave * 12 : 0; return Math.round((s.kills * 2 + s.breaks * 10 + s.cleared * 40 + Math.floor(this.combo.best / 2) + yh * 5 + wave + (win ? 150 : 0)) * (this.hard ? 2 : 1) * (1 + this.perks('silver') * 0.15)); }
  has(id) { return this.bigup.includes(id); }
  chainTarget(h) {
    let best = null, bd = 1e9;
    for (const e of this.enemies) { if (e.dead) continue; const dx = Math.abs(e.x - h.x), dy = Math.abs(e.y - h.y); if (dx > 460 || dy > 160) continue; const d = dx + dy * 1.5 + (e === h.lastYh ? 260 : 0) + (e.airborne || e.z > 40 ? 520 : 0); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  // ---- 숙련도 ----
  star(k) { return starOf(this.meta.skill[k] || 0); }
  practice(k, n) {
    const before = this.star(k); this.meta.skill[k] = (this.meta.skill[k] || 0) + n; const now = this.star(k); if (now === before) return; this.saveMeta(); sound.gong();
    const h = this.hero, name = k === 'fin' ? '마무리' : branchName(k); this.fx.later(0.5, () => this.fx.text(h.x, h.y - 210, `${name} ${now}성${{ 3: ' — 더 넓게', 6: ' — 여파', 10: ' — 대성' }[now] || ''}`, '#8a6a1e', 0.9));
  }
  // 6성부터 기술 뒤에 따라오는 먹그림 여파
  aftershock(h, dir, star) {
    const [r, img, w, way, dy] = { up: [150, 'dragon', 150, 'up', 10], down: [300, 'peaks', 420, 'grow', 10], fwd: [220, 'crane', 420, 'right', -80], back: [280, 'swirl', 420, 'spread', -10] }[dir];
    this.fx.stamp(img, h.x, h.y + dy, w, way, dir === 'fwd' ? h.face : 1); this.area(h, h.x, h.y, r, { dmg: 4, kind: 'light', kb: 40, sfx: '웅', p: 0.4 }); if (star >= 10) for (const e of this.enemies) if (!e.dead && !e.airborne && Math.abs(e.x - h.x) < r) e.daze(1);
  }
  // 연환을 3식 넘게 잇고 '맺음'으로 스스로 끝내면 얻는 것: 3~5식은 숨 고르기(체력), 6~8식은 기 모으기. 9식은 마무리 기술(피해)
  close(h) {
    const n = h.yh; h.attack('y_back'); this.practice('fin', 1); this.cs.closes = (this.cs.closes || 0) + 1; if (n < 6) { h.heal(4 + n * 2); this.fx.stamp('swirl', h.x, h.y - 10, 380, 'spread'); for (const e of this.enemies) if (!e.dead && !e.airborne && Math.abs(e.x - h.x) < 210 && Math.abs(e.y - h.y) < 90) e.daze(1.1); }
    else { h.addGauge(20 + n * 4); this.fx.stamp('ring', h.x, h.y - 70, 330, 'circle'); this.area(h, h.x, h.y, 270, { dmg: 8 + n * 2, kind: 'blast', away: true, vx: 380, vy: 380, sfx: '콰앙', p: 0.9, guardBreak: true }); }
    this.fx.callout(h.x, h.y - 190, `맺음 ${n}식 · ${n < 6 ? '숨 고르기' : '기 모으기'}`, '#8a6a1e', 0.9); h.breakChain();
  }
  // 연환 9식 마무리: 쓴 갈래마다 다른 기술(FINALES)
  finale(h, F) {
    this.slow = 0.3; this.shake(4); sound.flourish(); this.fx.hush(1.6); this.fx.title(F.n, F.d); h.guardFor(1.1); F.go(this, h);
    this.combo.bonus(F.n, 20); this.stats.finales = (this.stats.finales || 0) + 1; this.cs.finale = F.n; this.cs.finales = (this.cs.finales || 0) + 1; this.practice('fin', 3);
  }
  // 화면 안(또는 r 안)의 적 모두에게 한 번에 닿는 타격
  sweep(h, dmg, make, r = 1e9) { for (const e of this.enemies) if (!e.dead && Math.abs(e.x - this.cam - W / 2) < W / 2 + 40 && Math.abs(e.x - h.x) < r) e.hit(h, Object.assign({ dmg: (e.K.boss ? dmg * 1.4 : dmg) * (1 + (this.star('fin') - 1) * 0.05), stop: 0, sfx: '묵', p: 0.9, guardBreak: true }, make(e))); }
  spawn(kind, x, y, p, active) {
    const e = new Enemy(kind, x, y, p), L = this.level, d = this.stage.def;
    e.applyLevel(L, !e.K.boss && Math.random() < d.elite * (this.hard ? 1.6 : 1));
    e.active = !!active; if (WEAK[e.K.sheet]) this.meta.met[e.K.sheet] = true; this.enemies.push(e); return e;
  }
  // 칸에 남은 적이 적으면 다음 무리가 양쪽 끝에서 몰려온다
  reinforce(p) {
    const st = this.stage, q = st.queue[p]; if (this.tut || !q.length || st.alive(p) > 1) return;
    const wave = q.shift(), [x0, x1] = st.bounds(p), cx = this.hero.x;
    wave.forEach((kind, i) => { const left = i % 2 === 0 ? cx - x0 > 400 : cx - x0 > x1 - cx, x = left ? Math.max(x0 + 40, this.cam - 40) : Math.min(x1 - 40, this.cam + W + 40); this.spawn(kind, clamp(x, x0 + 40, x1 - 40), rnd(GT + 12, GB - 8), p, true); });
    this.fx.text(this.hero.x, this.hero.y - 200, '증원', RED, 0.8); sound.warn();
  }
  nearestFoe(h, maxd, air) { let best = null, bd = maxd; for (const e of this.enemies) { if (e.dead || Math.abs(e.y - h.y) > 50) continue; if (air && !e.airborne) continue; const d = Math.abs(e.x - h.x); if (d < bd) { bd = d; best = e; } } return best; }
  click(p) {
    if (this.mode === 'loading') return;
    if (this.mode === 'title') { this.titleClick(p); return; }
    if (this.mode === 'shop') { this.shopClick(p); return; }
    if (this.mode === 'pick') { const i = this.pickHit(p); if (i >= 0) this.choose(i); return; }
    if (this.mode === 'talk') { this.dialog.tap(p); return; }
    if (this.mode === 'forge') { this.forgeClick(p); return; }
    if (this.mode === 'fallen') { this.fallenClick(p); return; }
    if (this.mode === 'duel') { this.duelClick(p); return; }
    if (this.mode === 'foes') { this.leaveMenu(); return; }
    if (this.mode === 'pause') { this.pauseClick(p); return; }
    if (this.mode === 'book') { this.bookClick(p); return; }
    if (this.mode === 'over' || this.mode === 'win') { this.mode = 'title'; sound.gong(); }
  }
  duelButtons() { return CHAPTERS.map((d, i) => ({ i, open: this.meta.cleared > i, rec: this.meta.duel[i], label: KINDS[d.boss].title.split(' ').pop(), x: W / 2 - 465 + (i % 3) * 313, y: 118 + ((i / 3) | 0) * 72, w: 304, h: 58 })); }
  duelClick(p) { const b = this.duelButtons().find(q => p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h); if (!b) { this.leaveMenu(); return; } if (!b.open) { sound.deny(); return; } sound.gong(); this.startSide(this.duelDef(b.i)); }
  // ---- 멈춤 · 설정 (소리·음악·진동·화면 흔들림) ----
  pause() { if (this.mode === 'play') { this.mode = 'pause'; this.pauseFrom = 'play'; this.input.holding = false; } }
  togglePause() { if (this.mode === 'play') this.pause(); else if (this.mode === 'pause') this.closePause(); else if (this.mode === 'title') { this.mode = 'pause'; this.pauseFrom = 'title'; } }
  closePause() { this.mode = this.pauseFrom || 'title'; }
  pauseButtons() {
    const o = this.meta.opt, play = this.pauseFrom === 'play', x = W / 2 - 150, b = [];
    b.push(play ? { id: 'resume', label: '계속하기', y: 118 } : { id: 'learn', label: '연환 연습 다시 하기', y: 118 });
    [['sfx', '효과음'], ['bgm', '배경음악'], ['vib', '진동'], ['shake', '화면 흔들림'], ['pad', '기술 버튼']].forEach(([id, n], i) => b.push({ id, label: `${n} · ${o[id] ? '켜짐' : '꺼짐'}`, x: W / 2 - 204 + (i % 2) * 208, y: 182 + ((i / 2) | 0) * 54, w: 200 }));
    b.push({ id: 'book', label: '지난 이야기', x: W / 2 + 4, y: 290, w: 200 });
    if (!play) b.push({ id: 'slot', label: this.slotAsk ? '한 번 더 누르면 바뀐다' : store.get('keep', null) ? '보관한 기록으로 바꾸기' : '새 기록으로 처음부터', y: 426 });
    b.push(play ? { id: 'quit', label: '처음 화면으로', y: 372 } : { id: 'resume', label: '돌아가기', y: 372 });
    return b.map(q => Object.assign({ x, w: 300, h: 44 }, q));
  }
  // 들은 이야기는 언제든 장마다 다시 읽는다
  heard(ch) { const T = CHAPTERS[ch].talk; return T ? ['start', 'mid', 'road', 'boss', 'clear'].filter(k => T[k] && this.meta.told[ch + k]).flatMap(k => T[k]).concat(EVENINGS.filter(q => q.need === ch + 1 && this.meta.told['eve_' + q.id]).flatMap(q => q.lines)) : []; }
  bookButtons() { return CHAPTERS.map((d, i) => ({ ch: i, label: d.name, open: this.heard(i).length > 0, x: W / 2 - 465 + (i % 3) * 313, y: 118 + ((i / 3) | 0) * 72, w: 304, h: 58 })); }
  bookClick(p) {
    const b = this.bookButtons().find(q => p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h); if (!b) { this.mode = 'pause'; return; } if (!b.open) { sound.deny(); return; }
    this.talk(this.heard(b.ch), () => { this.mode = 'book'; });
  }
  pauseClick(p) {
    const hit = this.pauseButtons().find(b => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h); if (!hit) return;
    const o = this.meta.opt;
    if (hit.id === 'slot') { if (!this.slotAsk) { this.slotAsk = true; sound.gong(); return; } const keep = store.get('keep', null); store.set('keep', this.meta); store.set('meta', keep || { opt: this.meta.opt }); location.reload(); return; } this.slotAsk = false;
    if (hit.id === 'resume') { this.closePause(); return; }
    if (hit.id === 'book') { this.mode = 'book'; return; }
    if (hit.id === 'learn') { this.wantTut = true; this.newRun(0); return; }
    if (hit.id === 'quit') { this.mode = 'title'; this.newRun(0, true); return; }
    o[hit.id] = !o[hit.id]; sound.setOpt(o); this.saveMeta(); if (hit.id === 'vib' && o.vib) platform.vibrate(30); sound.gong();
  }
  // 기본은 첫 화면 곡을 작게. 객잔과 저잣거리는 장터 곡, 장의 마지막 보스와 싸울 때만 보스 곡. 읽거나 고를 때는 더 작게
  song() {
    const k = this.mode === 'play' ? 1 : this.mode === 'title' ? 1.35 : 0.65; if (this.mode === 'title' || !this.stage) return ['title', 0.2 * k]; if (this.inn) return ['inn', 0.17 * k];
    if (this.enemies.some(e => e.K.boss && !e.K.mid && e.active && !e.dead)) return ['boss', 0.2 * k]; return this.stage.sceneOf(this.stage.panelOf(this.hero.x)).market ? ['inn', 0.15 * k] : ['title', 0.16 * k];
  }
  buzz(ms) { if (this.meta.opt.vib) platform.vibrate(ms); }
  onHeroHit() { this.cs.hits++; this.buzz(35); }
  noteYh(n) { this.cs.yh = Math.max(this.cs.yh, n); }
  // ---- 첫 화면: 장 고르기 · 수련 · 의상 ----
  // 첫 화면은 시작·장 고르기·수련·무한 대전만. 나머지는 '장 고르기' 안으로
  get nextCh() { return Math.min(this.meta.cleared, CHAPTERS.length - 1); }
  titleButtons() {
    const b = [], n = CHAPTERS.length, c = this.meta.cleared, ww = 170;
    b.push({ id: 'settings', x: W - 104, y: 14, w: 88, h: 40 });
    if (!this.titleSub) {
      b.push({ id: 'go', x: W / 2 - 150, y: 352, w: 300, h: 66 });
      ['chapters', 'shop', 'endless'].forEach((id, i) => b.push({ id, x: W / 2 - (ww * 3 + 24) / 2 + i * (ww + 12), y: 438, w: ww, h: 48, locked: id === 'endless' && c < 1 }));
      return b;
    }
    const bw = 132, gap = 12, x0 = W / 2 - (6 * bw + 5 * gap) / 2;
    for (let i = 0; i < n; i++) b.push({ id: 'ch', ch: i, x: x0 + (i % 6) * (bw + gap), y: 292 + ((i / 6) | 0) * 72, w: bw, h: 64, locked: i > c });
    ['hard', 'costume', 'back'].forEach((id, i) => b.push({ id, x: W / 2 - (ww * 3 + 24) / 2 + i * (ww + 12), y: 438, w: ww, h: 48, locked: id === 'hard' && c < PART1 }));
    return b;
  }
  titleAct = {
    go: () => this.meta.cleared ? this.enterInn() : this.newRun(0), ch: b => this.newRun(b.ch), shop: () => { this.mode = 'shop'; }, endless: () => this.startEndless(),
    settings: () => { this.mode = 'pause'; this.pauseFrom = 'title'; }, chapters: () => { this.titleSub = true; }, back: () => { this.titleSub = false; },
    hard: () => { this.meta.hard = !this.meta.hard; this.saveMeta(); this.newRun(0, true); },
    costume: () => { const owned = this.meta.owned, i = owned.indexOf(this.meta.costume); this.meta.costume = owned[(i + 1) % owned.length]; this.saveMeta(); this.prepare(0); this.newRun(0, true); },
  };
  titleClick(p) {
    const hit = this.titleButtons().find(b => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h); if (!hit) return;
    sound.gong(); if (!hit.locked) this.titleAct[hit.id](hit);
  }
  shopItems() {
    const m = this.meta;
    return [
      { id: 'hp', name: '체력 수련', desc: `최대 체력 +10 (현재 ${this.maxhp})`, cost: m.hpLv >= 3 ? null : 150 * (m.hpLv + 1), done: m.hpLv >= 3 },
      { id: 'pick', name: '선수 비급', desc: '판을 시작할 때 비급 하나를 먼저 고른다', cost: m.firstPick ? null : 400, done: m.firstPick },
      { id: 'white', name: '백의 (흰 상복)', desc: '진무혁의 두 번째 의상. 3장을 깨면 무료', cost: m.owned.includes('heroW') ? null : (m.cleared >= 3 ? 0 : 300), done: m.owned.includes('heroW') },
    ];
  }
  shopClick(p) {
    const items = this.shopItems(), x0 = W / 2 - 405;
    for (let i = 0; i < items.length; i++) {
      const x = x0 + i * 280, it = items[i];
      if (p.x > x && p.x < x + 250 && p.y > 150 && p.y < 420) {
        if (it.done || this.meta.ink < it.cost) { sound.deny(); return; }
        this.meta.ink -= it.cost; if (it.id === 'hp') this.meta.hpLv++; if (it.id === 'pick') this.meta.firstPick = true; if (it.id === 'white') { this.meta.owned.push('heroW'); this.meta.costume = 'heroW'; this.prepare(0); }
        this.saveMeta(); sound.gong(); if (this.inn) { this.heroHp = this.maxhp; this.hero.train(this.maxhp); } else this.newRun(0, true); return;
      }
    }
    this.leaveMenu();
  }
  offerPick() {
    const pool = BIGUP.filter(b => !this.has(b.id)); this.choices = []; while (this.choices.length < 3 && pool.length) this.choices.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
    this.mode = 'pick';
  }
  // 판이 끝나면 먹을 번다: 격파·파계·깬 장·최대 연격
  endRun(win) {
    const yh = this.stats.yhBest || 0;
    if (this.endless) { const t = this.endless.total; this.newRecord = t > (this.meta.endlessBest || 0); this.meta.endlessBest = Math.max(this.meta.endlessBest || 0, t); this.meta.endlessWave = Math.max(this.meta.endlessWave || 0, this.endless.wave); platform.submitScore(t); }
    this.meta.yhBest = Math.max(this.meta.yhBest || 0, yh);
    this.gatherAll(); this.bank(this.earned(win)); this.saveMeta(); this.saveBest(win);
  }
  key(code) { if (this.mode === 'fallen') { const b = this.fallenButtons().find(q => q.id === 'again') || this.fallenButtons()[0]; if (code === 'Enter') this.fallenClick({ x: b.x + 9, y: b.y + 9 }); return; } if (this.mode === 'duel' || this.mode === 'foes') { this.leaveMenu(); return; } if (this.mode === 'ad') return; if (this.mode === 'talk') { this.dialog.tap(); return; } if (this.mode === 'forge') { this.leaveMenu(); return; } if (this.mode === 'book') { this.mode = 'pause'; return; } if (this.mode === 'pick') { const i = { Digit1: 0, Digit2: 1, Digit3: 2 }[code]; if (i !== undefined) this.choose(i); return; } if (this.mode === 'title') { this.titleAct.go(); return; } if (this.mode === 'shop') { this.leaveMenu(); return; } this.click({ x: W / 2, y: H / 2 }); }
  punchAt(x, y) { if (this.meta.opt.shake) this.punch = { t: performance.now(), x: x - this.cam, y }; }
  // 화면 전체 멈춤은 큰 순간(파계·파갑·모아치기)에만 0.03초, 그것도 0.5초에 한 번까지. 보통 타격은 멈추지 않는다
  hitstop(ms) { const now = performance.now(); if (ms < 80 || now - (this.lastStop || 0) < 500) return; this.lastStop = now; this.freeze = 0.03; }
  shake(p) { if (this.meta.opt.shake) this.shk = Math.max(this.shk, p); }
  lose() { this.fallen('쓰러졌다', false); }
  // failed: 외전 조건 실패(일어설 수 없음). 광고 부활은 한 판에 한 번, 다시 하기는 언제나 공짜
  fallen(title, failed) { this.mode = 'fallen'; this.fallTitle = title; this.canRise = !failed && !this.revived; sound.tear(); }
  fallenButtons() { const b = []; if (this.canRise) b.push(['rise', '광고 보고 일어서기 (체력 절반)']); if (!this.endless) b.push(['again', '처음부터 다시 하기']); b.push(['leave', this.endless ? '결과 보기' : this.meta.cleared || this.side ? '객잔으로' : '처음 화면으로']); return b.map(([id, label], i) => ({ id, label, x: W / 2 - 190, y: 236 + i * 72, w: 380, h: 58 })); }
  fallenClick(p) {
    const b = this.fallenButtons().find(q => p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h); if (!b) return; sound.gong(); const side = this.side, ch = this.stage.chapter;
    if (b.id === 'rise') { this.watchAd(() => this.standUp()); return; }
    if (this.endless) { this.mode = 'over'; this.endRun(false); return; }
    if (b.id === 'again') { if (side) { this.startSide(side); return; } this.gatherAll(); this.saveMeta(); this.heroHp = this.maxhp; this.goChapter(ch); return; }
    this.endRun(false); if (this.meta.cleared || side) this.goInn(side ? this.nextCh : ch); else { this.newRun(0, true); this.mode = 'title'; }
  }
  standUp() { const h = this.hero; this.mode = 'play'; this.revived = true; h.rise(Math.round(this.maxhp / 2)); this.area(h, h.x, h.y, 260, { dmg: 2, kind: 'blast', away: true, vx: 420, vy: 320, sfx: '퍽', p: 0.4, guardBreak: true }); this.fx.stamp('ring', h.x, h.y - 70, 340, 'circle'); }
  // 보상형 광고: 실제 광고 도구가 연결되면 platform 이 틀고, 시험판에서는 3초짜리 자리 표시만 나온다
  watchAd(done) { const back = this.mode; if (platform.hasAds) { platform.rewardAd().then(ok => { if (ok) done(); else this.mode = back; }); return; } this.mode = 'ad'; this.adT = 3; this.adDone = done; }
  just(e) { this.slow = 0.2; this.fx.text(this.hero.x, this.hero.y - 170, '반류!', RED, 1); this.combo.bonus('저스트 회피', 5); this.hero.addGauge(15); this.hero.inv = 0.6; this.hero.counterReady = true; if (this.has('counter')) e.breakGuard(); sound.gong(); }
  cutin(img, word) { this.cut = { t: 0, img, word }; sound.tear(); }
  superMove() {
    const h = this.hero; h.spendGauge(); h.attack('upper'); h.atk = Object.assign({}, h.atk, { act: [9, 9] });
    this.cutin('cut1', '묵천붕계');
    this.afterCut = () => {
      this.flash = 1; this.shake(18); sound.tear(); this.fx.lines(h.x, h.y - 90);
      for (const e of this.enemies) if (!e.dead && Math.abs(e.x - this.cam - W / 2) < W / 2 + 40) { e.active = true; e.takeDamage(e.K.boss ? 40 : 22); this.combo.add('묵천붕계'); const c = e.center(); this.fx.spark(c[0], c[1], 1, INK); if (e.K.boss) e.breakGuard(); else e.launch(Math.sign(e.x - h.x) * 300, 1000, rnd(-6, 6)); }
      const p = this.stage.panelOf(h.x); if (p < this.stage.last) this.stage.breakBorder(p, 260, false);
      this.combo.bonus('묵천붕계', 10);
    };
  }
  waveSweep(h, atk) {
    for (const e of this.enemies) { if (e.dead || h.hitDone.has(e)) continue; const dx = (e.x - h.x) * h.face; if (dx > 0 && dx < 280 && Math.abs(e.y - h.y) < 70) { h.hitDone.add(e); e.hit(h, Object.assign({}, atk, { vx: atk.vx * 0.8, sfx: '파' })); } }
    if (this.has('returnwave')) this.fx.later(0.45, () => { for (const e of this.enemies) { if (e.dead) continue; const dx = (e.x - h.x) * h.face; if (dx > 0 && dx < 320 && Math.abs(e.y - h.y) < 80) e.hit(h, { dmg: 6, kind: 'blast', vx: -720, vy: 340, stop: 60, sfx: '회류', p: 0.8 }); } });
  }
  spikeLand(h) { this.fx.groundWave(h.x, h.y, 120); this.shake(5); if (this.has('quake')) this.quake(h.x, h.y); }
  quake(x, y) { this.fx.groundWave(x, y, 220); for (const e of this.enemies) if (!e.dead && !e.airborne && !e.K.boss && Math.hypot(e.x - x, (e.y - y) * 2) < 200) { e.takeDamage(4); e.launch(0, 760, rnd(-3, 3)); this.combo.add('천근'); } }
  chainWave(x, y) { this.fx.groundWave(x, y, 140); for (const e of this.enemies) if (!e.dead && !e.airborne && !e.K.boss && Math.hypot(e.x - x, (e.y - y) * 2) < 110) { e.takeDamage(4); e.launch(Math.sign(e.x - x) * 500, 420); } }
  shadowStrike(from, face) { this.fx.add({ k: 'arc', x: from[0] + face * 20, y: from[1] - 90, face, type: 3, range: 160, red: false, life: 0.2 }); for (const e of this.enemies) if (!e.dead && Math.abs(e.x - from[0]) < 120 && Math.abs(e.y - from[1]) < 40) e.hit(this.hero, { dmg: 6, kind: 'blast', vx: 600, vy: 400, stop: 60, sfx: '묵영', p: 0.8 }); }
  onDefeat(e) {
    this.stats.kills++; if (this.has('vital')) this.hero.heal(3); if (this.endless) this.endless.onKill(e);
    const hh = e.head();
    if (!this.inn) this.drop(e);
    if (e.K.mid) this.owed = { t: 0, panel: e.panel };
    if (e.K.seal) { this.sureBreak = true; this.fx.text(hh[0], hh[1] - 40, '봉인 해제 — 다음 파계 확정', RED, 0.8); }
    if (e.K.catcher) { this.chainPower = true; this.fx.text(hh[0], hh[1] - 40, '연쇄력 상승', RED, 0.8); }
    if (this.side && this.stage.def.refill && !this.sideOver) return;
    if (this.side && this.stage.def.goal && this.stage.def.goal[0] === 'pieces' && this.enemies.every(o => o.dead)) { const need = this.stage.def.goal[1] - (this.cs.got || 0) - this.items.length; for (let i = 0; i < need; i++) this.items.push(new Pickup(pick(PIECES).id, e.x + rnd(-60, 60), clamp(e.y, GT + 6, GB - 6))); }
    if (!this.endless && this.enemies.every(o => o.dead)) { this.slow = 0.25; this.fx.later(1.0, () => this.tell('clear', () => this.chapterClear())); }
  }
  chapterClear() {
    if (this.mode !== 'play') return; if (this.stage.def.side) { this.sideClear(); return; } this.gatherAll();
    const ch = this.stage.chapter, m = this.meta, grade = gradeOf(this.combo.peak), d = this.stage.def;
    this.heroHp = Math.min(this.maxhp, this.hero.hp + 20); this.stats.cleared++;
    m.cleared = Math.max(m.cleared, ch + 1); if (!m.grades[ch] || GRADES.indexOf(grade) < GRADES.indexOf(m.grades[ch])) m.grades[ch] = grade;
    const c = { t: this.cs.t, hits: this.cs.hits, yh: this.cs.yh, breaks: this.stats.breaks - this.cs.breaks, grade }, ch3 = CHALLENGE[d.star];
    const got = [true, c.t <= parTime(d), ch3.ok(c)], before = m.stars[ch] || [false, false, false], fresh = got.filter((v, i) => v && !before[i]).length;
    m.stars[ch] = got.map((v, i) => v || before[i]); m.ink += fresh * 30; this.bank(this.earned(false));
    this.lastStars = { ch, got, fresh, lines: [`장 깨기`, `${parTime(d)}초 안에 (${Math.round(c.t)}초)`, ch3.text] };
    this.saveMeta();
    const ec = d.endCut, last = ch >= CHAPTERS.length - 1, next = () => { if (last) { this.endRun(true); this.mode = 'win'; } else this.offerPick(); };
    if (ec && this.imgs[ec[0]]) { this.cutin(ec[0], ec[1]); this.afterCut = next; } else next();
  }
  choose(i) {
    const c = this.choices[i]; if (!c) return; this.bigup.push(c.id); sound.gong();
    if (!this.meta.seen.includes(c.id)) { this.meta.seen.push(c.id); this.saveMeta(); }
    if (this.pendingStart !== null) { const ch = this.pendingStart; this.pendingStart = null; this.goChapter(ch); return; }
    this.goInn(this.stage.chapter + 1);
  }
  pickHit(p) { for (let i = 0; i < 3; i++) { const x = (W - 960) / 2 + 90 + i * 270; if (p.x > x && p.x < x + 240 && p.y > 150 && p.y < 430) return i; } return -1; }
  saveBest(win) { if (this.endless) return; const r = { win, ch: this.stage.chapter + 1, combo: this.combo.best, kills: this.stats.kills }; const b = this.best; if (!b || (r.win && !b.win) || r.kills > b.kills) { this.best = r; store.set('best', r); } }
  showHint() { if (this.hint || this.tut || this.time < (this.hintGap || 0)) return; this.hintGap = this.time + 0.5; for (const h of HINTS) if (!this.seenHints.has(h.id) && h.when(this)) { this.hint = h; this.hintT = 2.8; this.hintGap = this.time + 14; this.seenHints.add(h.id); store.set('hints', [...this.seenHints]); return; } }
  update(rdt) {
    this.input.update(rdt);
    if (this.mode === 'talk') { this.dialog.update(rdt); this.input.take(); return; }
    if (this.mode === 'ad') { this.adT -= rdt; this.input.take(); if (this.adT <= 0) { const f = this.adDone; this.adDone = null; f(); } return; }
    if (this.mode !== 'play') { this.input.take(); return; }
    if (this.cut) { this.cut.t += rdt; if (this.cut.t > 1.05) { this.cut = null; if (this.afterCut) { const f = this.afterCut; this.afterCut = null; f(); } } return; }
    let dt = rdt; if (this.slow > 0) { this.slow -= rdt; dt = rdt * 0.3; }
    this.time += dt; this.stats.time += rdt; this.cs.t += rdt;
    for (const ev of this.input.take()) if (!(this.inn && ev === 'tap' && this.inn.tap())) this.hero.handle(ev); else break;
    if (this.mode !== 'play') return;
    this.stage.weather.update(rdt, this.stage.sceneOf(this.stage.panelOf(this.hero.x)).weather);
    this.fx.update(dt); this.combo.update(dt); this.shk *= Math.pow(0.02, rdt);
    if (this.storyT > 0) this.storyT -= rdt; else if (this.hint) { this.hintT -= rdt; if (this.hintT <= 0) this.hint = null; } else this.showHint();
    if (this.freeze > 0) { this.freeze -= rdt; return; }
    if (this.tut && !this.quiet) this.tut.update(rdt);
    this.hero.update(dt);
    for (const f of this.folk) f.update(dt); for (const it of this.items) it.update(dt); if (this.items.length) this.items = this.items.filter(q => q.life > 0);
    if (this.inn && !this.tut) { this.inn.update(rdt); if (this.mode !== 'play') return; }
    if (this.quiet) return;
    // 중간 보스 뒤 대화는 남은 적까지 다 쓰러진 뒤에 나온다
    if (this.owed && this.stage.remaining(this.owed.panel) === 0 && (this.owed.t += rdt) > 0.6 && (this.folk.filter((f, i) => !f.come(this.hero, i)).length === 0 || this.owed.t > 5)) { this.owed = null; this.tell('mid', () => this.folk.forEach(f => f.leave())); }
    if (this.side) { this.watchGoal(rdt); if (this.mode !== 'play') return; }
    for (const e of this.enemies) e.update(dt); SPR.watch(this.enemies.filter(e => !e.dead && Math.abs(e.x - this.hero.x) < W), rdt);
    for (const p of this.projectiles) p.update(dt); this.projectiles = this.projectiles.filter(p => p.life > 0);
    const p = this.stage.panelOf(this.hero.x);
    if (p < this.stage.last && !this.stage.borders[p].broken && this.stage.remaining(p) === 0 && this.hero.x > this.stage.panelX(p + 1) - 60) this.stage.breakBorder(p, 260, false);
    if (this.endless) { this.endless.update(dt); this.enemies = this.enemies.filter(e => !e.dead || e.fade > 0); } else this.reinforce(p);
    if (!this.midShown && p === midPanel(this.stage.def)) { const mb = this.enemies.find(e => e.K.mid && !e.dead); this.midShown = true; if (mb) { this.fx.banner('중간 보스', mb.K.title); sound.bossWarn(); } }
    if (!this.roadShown && !this.side && !this.endless && !this.owed && p > midPanel(this.stage.def) && p < this.stage.last && this.hero.x > this.stage.panelX(p) + 60) { this.roadShown = true; this.tell('road'); if (this.mode !== 'play') return; }
    if (!this.bossShown && p === this.stage.last) { this.bossShown = true; const bc = this.stage.def.bossCut, b = this.enemies.find(e => e.K === KINDS[this.stage.def.boss]); if (bc && this.imgs[bc[0]]) { this.cutin(bc[0], bc[1]); this.afterCut = () => this.tell('boss'); } else { if (b) this.fx.banner(b.K.title.split(' ').pop(), b.K.title); this.tell('boss'); } }
    const [x0, x1] = this.stage.heroBounds();
    this.cam += (clamp(this.hero.x - W * 0.42, x0, x1 - W) - this.cam) * (1 - Math.exp(-rdt * 8));
  }
  draw() {
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    ctx.save(); if (this.shk > 0.3) ctx.translate(rnd(-this.shk, this.shk), rnd(-this.shk, this.shk) * 0.6);
    if (this.punch) { const pk = 1 - (performance.now() - this.punch.t) / 110; if (pk > 0) { const z = 1 + 0.028 * pk; ctx.translate(this.punch.x, this.punch.y); ctx.scale(z, z); ctx.translate(-this.punch.x, -this.punch.y); } else this.punch = null; }
    this.stage.draw(this.cam); if (this.inn) this.inn.drawBack();
    if (this.mode !== 'title') {
      const actors = [this.hero, ...this.folk, ...(this.inn ? this.inn.folk.filter(f => !this.tut || f.id === 'gangseo') : []), ...(this.quiet ? [] : this.enemies.filter(e => !e.dead || e.fade > 0))].sort((a, b) => a.y - b.y);
      this.fx.drawUnder(this.imgs, this.cam);
      for (const a of actors) a.shadow();
      for (const a of actors) a.draw();
      for (const it of this.items) it.draw();
      for (const p of this.projectiles) p.draw();
      this.fx.draw(this.cam);
      this.stage.weather.draw();
    }
    this.stage.drawFore(this.cam);
    ctx.restore();
    if (PAPER_FX) ctx.drawImage(PAPER_FX, 0, 0);
    if (this.flash > 0) { ctx.save(); const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7); vg.addColorStop(0, 'rgba(23,23,25,0)'); vg.addColorStop(1, 'rgba(23,23,25,0.45)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); ctx.restore(); this.flash = 0; }
    if (!['title', 'shop', 'loading', 'talk', 'forge', 'book', 'duel', 'foes', 'ad'].includes(this.mode)) { if (this.inn) this.inn.drawUI(); this.drawUI(); }
    if (this.cut) this.drawCut();
    if (this.mode !== 'play') this.drawOverlay();
  }
  drawUI() {
    const h = this.hero; ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    if (!this.inn) this.drawHud(h);
    this.drawPads(h); ctx.restore();
  }
  drawHud(h) {
    ctx.fillStyle = INK; ctx.fillRect(22, 24, 250, 18); ctx.fillStyle = RED; ctx.fillRect(25, 27, 244 * h.hp / h.maxhp, 12); ctx.fillStyle = 'rgba(255,220,200,0.5)'; ctx.fillRect(25, 27, 244 * h.hp / h.maxhp, 3);
    ctx.fillStyle = INK; ctx.fillRect(22, 46, 180, 12); ctx.fillStyle = h.gauge >= 100 ? `hsl(43,68%,${64 + Math.sin(performance.now() / 420) * 7}%)` : '#c9a24a'; ctx.fillRect(24, 48, 176 * h.gauge / 100, 8);
    ctx.font = "17px 'Noto Serif KR'"; ctx.fillStyle = INK; ctx.fillText('진무혁', 282, 34); ctx.font = "12px 'Noto Serif KR'"; ctx.fillText(h.gauge >= 100 ? '기 가득 — 묵천붕계' : '기', 210, 52);
    this.bigup.forEach((id, i) => drawIcon(BIGUP.findIndex(b => b.id === id), 24 + i * 30, 66, 26));
    const p = this.stage.panelOf(h.x), d = this.stage.def; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(233,223,198,0.72)'; ctx.fillRect(W / 2 - 118, 14, 236, 54); ctx.fillRect(276, 22, 58, 24); ctx.fillStyle = INK; ctx.font = "17px 'Noto Serif KR'"; ctx.textAlign = 'left'; ctx.fillText('진무혁', 282, 34); ctx.textAlign = 'center'; ctx.font = "15px 'Noto Serif KR'"; ctx.fillText(d.name, W / 2, 30);
    if (this.endless) { ctx.font = "18px 'Noto Serif KR'"; ctx.fillStyle = RED; ctx.fillText(`제 ${this.endless.wave}파 · 점수 ${this.endless.total}`, W / 2, 54); }
    else for (let i = 0; i < this.stage.n; i++) { ctx.font = "18px 'Noto Serif KR'"; ctx.fillStyle = i === p ? RED : 'rgba(23,23,25,0.35)'; ctx.fillText(i === midPanel(d) ? '◆' : i === this.stage.last ? '■' : String(i + 1), W / 2 - (this.stage.n - 1) * 15 + i * 30, 54); }
    const boss = this.enemies.find(e => e.K.boss && !e.dead && e.active), goal = this.goalNow(), gy = boss ? 104 : 78; if (goal && !this.sideOver) { ctx.font = "17px 'Noto Serif KR'"; const w = ctx.measureText(goal[2]).width + 32; ctx.fillStyle = 'rgba(23,23,25,0.8)'; ctx.fillRect(W / 2 - w / 2, gy, w, 30); ctx.fillStyle = CREAM; ctx.fillText(goal[2], W / 2, gy + 16); }
    if (boss) { const bw = 420, bx = W / 2 - bw / 2; ctx.fillStyle = INK; ctx.fillRect(bx, 66, bw, 14); ctx.fillStyle = RED; ctx.fillRect(bx + 3, 69, (bw - 6) * Math.max(0, boss.hp) / boss.maxhp, 8); if (boss.iron) { ctx.fillStyle = 'rgba(243,234,214,0.5)'; ctx.fillRect(bx + 3, 69, bw - 6, 3); } ctx.font = "13px 'Noto Serif KR'"; ctx.fillStyle = INK; ctx.fillText(boss.K.title + (boss.iron ? ' — ' + (boss.ironName || '방어') + ' 전' : ''), W / 2, 92); }
    const c = this.combo;
    if (c.n > 1) { ctx.textAlign = 'right'; ctx.font = "52px 'Black Han Sans'"; const gx = W - 36 - ctx.measureText(c.grade).width; ctx.font = "56px 'Black Han Sans'"; ctx.fillStyle = 'rgba(23,23,25,0.15)'; ctx.fillText(c.n, gx + 2, 122); ctx.fillStyle = INK; ctx.fillText(c.n, gx, 120); ctx.font = "15px 'Noto Serif KR'"; ctx.fillText('연격', gx, 152);
      ctx.font = "52px 'Black Han Sans'"; ctx.fillStyle = RED;  ctx.fillText(c.grade, W - 24, 120); if (c.tagT > 0) { ctx.font = "17px 'Noto Serif KR'"; ctx.fillText(c.tag + '!', W - 24, 182); } }
    const st = d.story;
    if (this.fx.under || goal) { /* 큰 기술 이름과 겹치지 않게 안내 글은 쉰다 */ } else if (this.storyT > 0 && st && this.storyT < 4.4) { ctx.textAlign = 'center'; ctx.globalAlpha = Math.min(1, this.storyT, (4.4 - this.storyT) * 2); ctx.fillStyle = 'rgba(23,23,25,0.82)'; ctx.fillRect(W / 2 - 330, 104, 660, 62); ctx.fillStyle = CREAM; ctx.font = "16px 'Noto Serif KR'"; st.forEach((l, i) => ctx.fillText(l, W / 2, 128 + i * 24)); ctx.globalAlpha = 1; }
    else if (this.hint) { ctx.textAlign = 'center'; ctx.globalAlpha = Math.min(1, this.hintT); ctx.font = "14px 'Noto Serif KR'"; const hw = ctx.measureText(this.hint.text).width + 28; ctx.fillStyle = 'rgba(23,23,25,0.55)'; ctx.fillRect(W / 2 - hw / 2, 106, hw, 26); ctx.fillStyle = CREAM; ctx.fillText(this.hint.text, W / 2, 120); ctx.globalAlpha = 1; }
  }
  drawPads(h) {
    ctx.globalAlpha = 0.55; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(W - 44, 30, 20, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = CREAM; ctx.fillRect(W - 51, 21, 5, 18); ctx.fillRect(W - 42, 21, 5, 18);
    const inp = this.input; ctx.globalAlpha = 0.5;
    if (inp.stick) { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(inp.stick.ox, inp.stick.oy, 46, 0, 7); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(clamp(inp.stick.x, inp.stick.ox - 46, inp.stick.ox + 46), clamp(inp.stick.y, inp.stick.oy - 46, inp.stick.oy + 46), 20, 0, 7); ctx.fill(); }
    const bx = W - 104, by = H - 104; const br = h.breath, now = br && br.t >= br.dur - br.win; ctx.globalAlpha = now ? 0.95 : 0.6; ctx.fillStyle = now || (this.inn && this.inn.near) || inp.pad || inp.kb ? RED : INK; ctx.beginPath(); ctx.arc(bx, by, now ? 64 : 56, 0, 7); ctx.fill();
    if (inp.holding && inp.holdT > 0.22) { ctx.strokeStyle = h.gauge >= 100 && inp.holdT >= 1 ? '#f0d98a' : CREAM; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx, by, 64, -1.57, -1.57 + Math.min(1, inp.holdT) * 6.28); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.font = "22px 'Noto Serif KR'"; ctx.fillText(now ? '지금!' : this.inn && this.inn.near ? '대화' : '공격', bx, by);
    if (now && !skillsOn()) { ctx.fillStyle = RED; const f = h.face, words = this.tut ? ['승룡', '진천', '관천', '회선'] : null; [[0, -1], [0, 1], [f, 0], [-f, 0]].forEach(([ax, ay], i) => { const px = bx + ax * 80, py = by + ay * 80; ctx.beginPath(); ctx.moveTo(px + ax * 11, py + ay * 11); ctx.lineTo(px + ay * 9 - ax * 3, py + ax * 9 - ay * 3); ctx.lineTo(px - ay * 9 - ax * 3, py - ax * 9 - ay * 3); ctx.fill(); if (words) { ctx.font = "14px 'Noto Serif KR'"; ctx.fillText(words[i], ax ? (ax > 0 ? W - 22 : bx - 104) : ay > 0 ? bx - 40 : bx, ax ? by - 20 : ay > 0 ? H - 20 : by - 100); } }); ctx.fillStyle = CREAM; }
    if (this.tut && !this.quiet) this.tut.draw();
    const weak = this.weakPad;
    for (const b of PADS) {
      if (!b.on()) continue; const x = W - b.dx, y = H - b.dy, hot = now && skillsOn(), text = b.label();
      ctx.globalAlpha = hot ? 0.92 : 0.5; ctx.fillStyle = b.lit > 0 || hot ? RED : b.gold ? '#8a6a1e' : INK; ctx.beginPath(); ctx.arc(x, y, b.r, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; if (hot && weak && b.id === weak) { ctx.strokeStyle = '#f0d98a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, b.r + 6, 0, 7); ctx.stroke(); } if (b.gold) { ctx.strokeStyle = '#f0d98a'; ctx.lineWidth = 3; ctx.stroke(); } ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.font = `${text.length > 2 ? 16 : 18}px 'Noto Serif KR'`; ctx.fillText(text, x, y);
    }
  }
  drawCut() {
    const k = this.cut.t, img = this.imgs[this.cut.img]; ctx.save(); ctx.fillStyle = `rgba(23,23,25,${Math.min(0.72, k * 3)})`; ctx.fillRect(0, 0, W, H);
    if (img) { const w = W * 0.9, hh = w * img.height / img.width, sl = Math.min(1, k / 0.16), x = (W - w) / 2 + (1 - sl) * W * 0.7 - Math.max(0, k - 0.16) * 22, y = H * 0.13;
      ctx.translate(x + w / 2, y + hh / 2); ctx.rotate(-0.035); ctx.fillStyle = INK; ctx.fillRect(-w / 2 - 10, -hh / 2 - 10, w + 20, hh + 20); ctx.drawImage(img, -w / 2, -hh / 2, w, hh); }
    ctx.restore();
    if (k > 0.22) { ctx.save(); ctx.font = "64px 'Black Han Sans'"; ctx.textAlign = 'right'; ctx.lineWidth = 10; ctx.strokeStyle = INK; const s = 1 + Math.max(0, 0.34 - k) * 2; ctx.translate(W - 40, H - 46); ctx.scale(s, s); ctx.strokeText(this.cut.word, 0, 0); ctx.fillStyle = RED; ctx.fillText(this.cut.word, 0, 0); ctx.restore(); }
  }
  drawOverlay() {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const dim = () => { ctx.fillStyle = 'rgba(23,23,25,0.88)'; ctx.fillRect(0, 0, W, H); };
    const btn = (x, y, w, h, fill, line) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ctx.strokeStyle = line || INK; ctx.lineWidth = 3; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6); };
    if (this.mode === 'title') {
      const img = this.imgs.title || this.imgs.bg3; if (img) { const s = Math.max(W / img.width, H / img.height); ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s); }
      const gr = ctx.createLinearGradient(0, 250, 0, H); gr.addColorStop(0, 'rgba(23,23,25,0)'); gr.addColorStop(0.35, 'rgba(23,23,25,0.8)'); gr.addColorStop(1, 'rgba(23,23,25,0.94)'); ctx.fillStyle = gr; ctx.fillRect(0, 250, W, H - 250);
      ctx.font = "92px 'Noto Serif KR'"; ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(233,223,198,0.9)'; ctx.strokeText('묵천파권', W / 2, 118); ctx.fillStyle = INK; ctx.fillText('묵천파권', W / 2, 118);
      ctx.font = "20px 'Noto Serif KR'"; ctx.fillStyle = RED; ctx.fillText('싸우며 완성하는 무협 만화', W / 2, 154);
      const m = this.meta;
      for (const b of this.titleButtons()) {
        const cx = b.x + b.w / 2;
        if (b.ch !== undefined) {
          btn(b.x, b.y, b.w, b.h, b.locked ? '#3a3834' : PAPER, b.locked ? '#55524c' : INK);
          const nm = CHAPTERS[b.ch].name.split(' · '), st = m.stars[b.ch]; ctx.fillStyle = b.locked ? '#8a857a' : INK; ctx.font = "22px 'Noto Serif KR'"; ctx.fillText(nm[0], cx, b.y + 30);
          ctx.font = st && !b.locked ? "15px 'Noto Serif KR'" : "12px 'Noto Serif KR'"; ctx.fillStyle = b.locked ? '#8a857a' : RED; ctx.fillText(b.locked ? '잠김' : st ? st.map(v => v ? '★' : '☆').join('') : nm[1], cx, b.y + 52);
          continue;
        }
        const main = b.y === 352;
        btn(b.x, b.y, b.w, b.h, main ? PAPER : '#2a2826', main ? RED : b.locked ? '#55524c' : '#8a7a5c'); ctx.fillStyle = main ? INK : b.locked ? '#8a857a' : CREAM; ctx.font = main ? "30px 'Noto Serif KR'" : b.locked ? "14px 'Noto Serif KR'" : "17px 'Noto Serif KR'";
        const label = { go: m.cleared ? `이어하기 · ${this.nextCh + 1}장` : '시작', chapters: '장 고르기', back: '돌아가기', shop: `수련 · 은자 ${m.ink}`, endless: b.locked ? '무한 대전 · 1장 후' : '무한 대전', hard: b.locked ? `마경 · ${PART1}장 완주 후` : `난이도 · ${m.hard ? '마경' : '보통'}`, costume: `의상 · ${m.costume === 'heroW' ? '백의' : '흑의'}${m.owned.length > 1 ? ' ⇄' : ''}`, settings: '설정' }[b.id];
        ctx.fillText(label, cx, b.y + b.h / 2 + (main ? 10 : 6));
      }
      if (this.titleSub) {
        const starN = Object.values(m.stars).reduce((t, a) => t + a.filter(Boolean).length, 0); ctx.font = "13px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6';
        ctx.fillText(`별 ${starN}/${CHAPTERS.length * 3} · 비급 도감 ${m.seen.length}/${BIGUP.length}` + (m.yhBest ? ` · 최고 연환 ${m.yhBest}식` : '') + (m.endlessBest ? ` · 무한 대전 최고 ${m.endlessBest}점(${m.endlessWave}파)` : ''), W / 2, 512);
      }
    } else if (this.mode === 'shop') {
      dim(); ctx.fillStyle = CREAM; ctx.font = "38px 'Noto Serif KR'"; ctx.fillText('수련', W / 2, 92); ctx.font = "16px 'Noto Serif KR'"; ctx.fillText(`가진 은자 ${this.meta.ink}냥 — 판을 끝낼 때마다 격파·파계·깬 장만큼 은자를 얻는다`, W / 2, 124);
      this.shopItems().forEach((it, i) => { const x = W / 2 - 405 + i * 280; btn(x, 150, 250, 270, it.done ? '#cfc6ae' : PAPER);
        ctx.fillStyle = RED; ctx.font = "26px 'Noto Serif KR'"; ctx.fillText(it.name, x + 125, 215); ctx.fillStyle = INK; ctx.font = "15px 'Noto Serif KR'"; wrap(it.desc, x + 125, 262, 200, 22);
        ctx.font = "20px 'Noto Serif KR'"; ctx.fillStyle = it.done ? '#6b8f7a' : this.meta.ink >= it.cost ? INK : '#9a8f7a'; ctx.fillText(it.done ? '익힘' : it.cost === 0 ? '무료' : `은자 ${it.cost}`, x + 125, 392); });
      ctx.fillStyle = '#c9bfa6'; ctx.font = "15px 'Noto Serif KR'"; ctx.fillText('바깥을 누르면 돌아간다', W / 2, 470);
    } else if (this.mode === 'talk') {
      this.dialog.draw(this.imgs);
    } else if (this.mode === 'forge') {
      const m = this.meta, HEAD = { up: ['위', '띄우기'], down: ['아래', '점프'], fwd: ['앞', '돌진'], back: ['뒤', '회피'] }, need = c => Object.entries(c).map(([k, n]) => `${PIECE[k].n}${n}`).join(' '); dim(); ctx.fillStyle = CREAM; ctx.font = "30px 'Noto Serif KR'"; ctx.fillText('무공서 합성', W / 2, 42);
      ctx.textAlign = 'left'; PIECES.forEach((P, i) => { const x = W / 2 - 200 + i * 108; seal(P, x, 68, 14); ctx.fillStyle = CREAM; ctx.font = "18px 'Noto Serif KR'"; ctx.fillText(m.pieces[P.id] || 0, x + 23, 74); }); ctx.textAlign = 'center';
      ctx.fillStyle = '#c9bfa6'; ctx.font = "14px 'Noto Serif KR'"; ctx.fillText('연환 중 「지금!」에 누르는 버튼의 기술을 바꾼다 — 방향마다 하나씩, 네 가지를 함께 쓴다', W / 2, 106);
      const cards = this.forgeCards(); for (const d of ['up', 'down', 'fwd', 'back']) { const c = cards.find(q => q.a.dir === d); ctx.fillStyle = CREAM; ctx.font = "18px 'Noto Serif KR'"; const xp = m.skill[d] || 0, st = starOf(xp), a0 = STAR_AT[st - 1], a1 = STAR_AT[st] || a0; ctx.fillText(`${HEAD[d][0]} · ${HEAD[d][1]} 버튼 · ${st}성`, c.x + c.w / 2, 138); ctx.fillStyle = 'rgba(233,223,198,0.25)'; ctx.fillRect(c.x + 20, 146, c.w - 40, 4); ctx.fillStyle = '#d9b45a'; ctx.fillRect(c.x + 20, 146, (c.w - 40) * (st >= 10 ? 1 : (xp - a0) / (a1 - a0)), 4); }
      for (const { a, x, y, w, h } of cards) {
        const own = m.arts.includes(a.id), on = m.slots[a.dir] === a.id, lv = this.artLv(a.id), cost = own ? growCost(a, lv) : costOf(a), can = this.canPay(cost), fresh = this.made && this.made.id === a.id && performance.now() - this.made.t < 700, ink = own || can ? INK : '#a39c8a';
        btn(x, y, w, h, own ? PAPER : can ? '#d8cba6' : '#4a4740', on || fresh ? RED : INK); if (on) { ctx.strokeStyle = RED; ctx.lineWidth = 5; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6); }
        a.pair.forEach((k, i) => seal(PIECE[k], x + 26 + i * 28, y + 25, 12)); ctx.textAlign = 'left'; ctx.font = "20px 'Noto Serif KR'"; ctx.fillStyle = own ? RED : ink; ctx.fillText(a.name + (lv ? ` +${lv}` : ''), x + 74, y + 32);
        ctx.font = "13px 'Noto Serif KR'"; ctx.fillStyle = ink; ctx.fillText(a.desc, x + 14, y + 60, w - 24);
        ctx.font = "14px 'Noto Serif KR'"; ctx.fillStyle = on ? RED : own ? '#4f7a4a' : can ? RED : '#a39c8a'; ctx.fillText(on ? '● 쓰는 중' : own ? '눌러서 쓰기' : can ? '눌러서 합성' : '조각 모으는 중', x + 14, y + h - 14); ctx.textAlign = 'center';
        const bx = x + w * 0.5, bw = w * 0.5 - 10; if (own) { const max = lv >= ART_MAX; ctx.fillStyle = max ? '#b8a77e' : can ? INK : '#a89f8a'; ctx.fillRect(bx, y + 74, bw, 24); ctx.fillStyle = CREAM; ctx.font = "13px 'Noto Serif KR'"; ctx.fillText(max ? '끝까지 강화함' : `강화 ${need(cost)}`, bx + bw / 2, y + 91, bw - 8); } else { ctx.font = "13px 'Noto Serif KR'"; ctx.fillStyle = ink; ctx.fillText(need(cost) + ' 필요', bx + bw / 2, y + 91); }
      }
      { const c = cards.find(q => q.a.dir === 'fwd'), x = c.x, y = 382, w = c.w * 2 + 8; ctx.strokeStyle = 'rgba(233,223,198,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 106); ctx.textAlign = 'left'; ctx.fillStyle = CREAM; ctx.font = "16px 'Noto Serif KR'"; ctx.fillText('기운 — 쓰는 무공에 같은 조각이 셋 이상이면 켜진다', x + 14, y + 24, w - 24);
        PIECES.forEach((P, i) => { const n = this.weigh(P.id), t = this.trait(P.id), yy = y + 42 + i * 17; ctx.fillStyle = t ? '#f0d98a' : '#a39c8a'; ctx.font = "13px 'Noto Serif KR'"; ctx.fillText(`${P.n} ${n}/${t ? 4 : 3}`, x + 14, yy); ctx.fillText((t ? '● ' : '○ ') + TRAITS[P.id](t || 1), x + 74, yy, w - 90); }); ctx.textAlign = 'center'; }
      ctx.fillStyle = '#c9bfa6'; ctx.font = "14px 'Noto Serif KR'"; ctx.fillText('강화 한 번에 위력 +12% · 기술은 쓸수록 10성까지 오른다 (3성 넓이, 6성 여파, 10성 대성) · 바깥을 누르면 돌아간다', W / 2, 520);
    } else if (this.mode === 'pick') {
      dim(); const ls = this.lastStars; if (ls && this.pendingStart === null) { ctx.font = "16px 'Noto Serif KR'"; ctx.fillStyle = '#e9c46a'; ctx.fillText(`${CHAPTERS[ls.ch].name.split(' · ')[0]} 별  ` + ls.got.map((v, i) => (v ? '★ ' : '☆ ') + ls.lines[i]).join('   ') + (ls.fresh ? `   (새 별 +${ls.fresh * 30} 은자)` : ''), W / 2, 50); }
      ctx.fillStyle = CREAM; ctx.font = "38px 'Noto Serif KR'"; ctx.fillText('비급을 하나 고르라', W / 2, 100); ctx.font = "15px 'Noto Serif KR'"; ctx.fillText('고른 비급은 이번 판 끝까지 기술의 규칙을 바꾼다', W / 2, 130);
      this.choices.forEach((c, i) => { const x = (W - 960) / 2 + 90 + i * 270; btn(x, 160, 240, 260, PAPER);
        drawIcon(BIGUP.indexOf(c), x + 120 - 32, 176, 64);
        ctx.fillStyle = RED; ctx.font = "28px 'Noto Serif KR'"; ctx.fillText(c.name, x + 120, 278); ctx.fillStyle = INK; ctx.font = "15px 'Noto Serif KR'"; wrap(c.desc, x + 120, 314, 200, 22);
        if (!this.meta.seen.includes(c.id)) { ctx.fillStyle = RED; ctx.font = "13px 'Noto Serif KR'"; ctx.fillText('새 비급', x + 120, 404); } });
    } else if (this.mode === 'pause') {
      const ti = this.pauseFrom === 'title' && this.imgs.title; if (ti) { const sc = Math.max(W / ti.width, H / ti.height); ctx.drawImage(ti, (W - ti.width * sc) / 2, (H - ti.height * sc) / 2, ti.width * sc, ti.height * sc); }
      dim(); ctx.fillStyle = CREAM; ctx.font = "34px 'Noto Serif KR'"; ctx.fillText(this.pauseFrom === 'play' ? '잠시 멈춤' : '설정', W / 2, 82);
      for (const b of this.pauseButtons()) { btn(b.x, b.y, b.w, b.h, b.id === 'resume' ? PAPER : '#2a2826', b.id === 'resume' ? INK : '#8a7a5c'); ctx.fillStyle = b.id === 'resume' ? INK : CREAM; ctx.font = "18px 'Noto Serif KR'"; ctx.fillText(b.label, b.x + b.w / 2, b.y + 29); }
      ctx.font = "13px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6'; ctx.fillText(meter.line + ' · ' + BUILD + '판' + (this.pauseFrom === 'title' ? ' · 기록을 바꿔도 지금 기록은 지워지지 않는다' : ''), W / 2, 492);
    } else if (this.mode === 'ad') {
      dim(); ctx.fillStyle = CREAM; ctx.font = "26px 'Noto Serif KR'"; ctx.fillText('광고가 나올 자리 (시험판)', W / 2, H / 2 - 10); ctx.font = "18px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6'; ctx.fillText(`${Math.ceil(this.adT)}초 뒤 보상을 받는다`, W / 2, H / 2 + 28);
    } else if (this.mode === 'fallen') {
      dim(); ctx.fillStyle = CREAM; ctx.font = "54px 'Noto Serif KR'"; ctx.fillText(this.fallTitle, W / 2, 140); ctx.font = "17px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6'; ctx.fillText('붉은 띠는 아직 풀리지 않았다', W / 2, 182);
      for (const b of this.fallenButtons()) { const hot = b.id === 'again'; btn(b.x, b.y, b.w, b.h, hot ? PAPER : '#2a2826', hot ? RED : '#8a7a5c'); ctx.fillStyle = hot ? INK : CREAM; ctx.font = "20px 'Noto Serif KR'"; ctx.fillText(b.label, W / 2, b.y + 36); }
    } else if (this.mode === 'foes') {
      dim(); ctx.fillStyle = CREAM; ctx.font = "32px 'Noto Serif KR'"; ctx.fillText('적의 약점', W / 2, 52); ctx.font = "15px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6'; ctx.fillText('연환 중 「지금!」에 맞는 버튼을 누르면 잠시 방어가 풀리고 1.45배 아프다', W / 2, 82);
      const HEAD = { up: '띄우기', down: '점프', fwd: '돌진', back: '회피' }, cw = Math.min(330, (W - 60) / 3), x0 = W / 2 - (cw * 3 + 20) / 2;
      Object.entries(WEAK).forEach(([k, w], i) => { const x = x0 + (i % 3) * (cw + 10), y = 100 + ((i / 3) | 0) * 126, on = this.meta.met[k], n = this.meta.weak[k] || 0; btn(x, y, cw, 118, on ? PAPER : '#2a2826', on ? INK : '#5c5444'); ctx.textAlign = 'left';
        ctx.fillStyle = on ? RED : '#8d8778'; ctx.font = "20px 'Noto Serif KR'"; ctx.fillText(on ? w[2] : '아직 만나지 못함', x + 16, y + 32); if (on) { ctx.fillStyle = INK; ctx.font = "14px 'Noto Serif KR'"; ctx.textAlign = 'center'; wrap(w[3], x + cw / 2, y + 56, cw - 28, 18); ctx.textAlign = 'right'; ctx.fillStyle = '#8a6a1e'; ctx.font = "15px 'Noto Serif KR'"; ctx.fillText(`${HEAD[w[0]]} · ${w[1]}`, x + cw - 14, y + 31); if (n >= 4) { ctx.font = "12px 'Noto Serif KR'"; ctx.fillText('익힘', x + cw - 14, y + 106); } } ctx.textAlign = 'center'; });
      ctx.font = "14px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6'; ctx.fillText('화면을 누르면 돌아간다', W / 2, 508);
    } else if (this.mode === 'duel') {
      dim(); ctx.fillStyle = CREAM; ctx.font = "34px 'Noto Serif KR'"; ctx.fillText('보스 재대결', W / 2, 62); ctx.font = "15px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6'; ctx.fillText('혼자서 보스 하나와. 35초 안 S · 60초 안 A · 95초 안 B', W / 2, 94);
      for (const b of this.duelButtons()) { btn(b.x, b.y, b.w, b.h, b.open ? PAPER : '#2a2826', b.open ? INK : '#5c5444'); ctx.fillStyle = b.open ? INK : '#8d8778'; ctx.font = "20px 'Noto Serif KR'"; ctx.fillText(b.open ? b.label + (b.rec ? `  ·  ${b.rec.g}  ${b.rec.t}초` : '') : '아직 만나지 못함', b.x + b.w / 2, b.y + 36); }
      ctx.font = "14px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6'; ctx.fillText('바깥을 누르면 돌아간다', W / 2, 470);
    } else if (this.mode === 'book') {
      dim(); ctx.fillStyle = CREAM; ctx.font = "34px 'Noto Serif KR'"; ctx.fillText('지난 이야기', W / 2, 82);
      for (const b of this.bookButtons()) { btn(b.x, b.y, b.w, b.h, b.open ? PAPER : '#2a2826', b.open ? INK : '#5c5444'); ctx.fillStyle = b.open ? INK : '#8d8778'; ctx.font = "19px 'Noto Serif KR'"; ctx.fillText(b.open ? b.label : b.label.split(' · ')[0] + ' · 아직 듣지 못함', b.x + b.w / 2, b.y + 36); }
      ctx.font = "14px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6'; ctx.fillText('바깥을 누르면 돌아간다', W / 2, 470);
    } else if (this.mode === 'loading') {
      dim(); ctx.fillStyle = CREAM; ctx.font = "24px 'Noto Serif KR'"; ctx.fillText('먹을 가는 중…', W / 2, H / 2 - 10); ctx.font = "16px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6'; ctx.fillText(this.loadingDef.name, W / 2, H / 2 + 24);
    } else {
      dim(); const win = this.mode === 'win', en = this.endless; ctx.fillStyle = CREAM; ctx.font = "62px 'Noto Serif KR'"; ctx.fillText(win ? '돌아온 이름' : en ? `제 ${en.wave}파까지` : '쓰러졌다', W / 2, 150);
      if (win) { ctx.font = "17px 'Noto Serif KR'"; ctx.fillStyle = '#c9bfa6'; ctx.fillText('빈 비석마다 이름이 새겨졌다. 붉은 띠는 객잔 문고리에 걸어 두었다. 누가 찾아와도 보이도록.', W / 2, 186); }
      if (en) { ctx.font = "22px 'Noto Serif KR'"; ctx.fillStyle = this.newRecord ? '#e9c46a' : '#c9bfa6'; ctx.fillText(`점수 ${en.total}` + (this.newRecord ? ' — 최고 기록!' : ` (최고 ${this.meta.endlessBest})`), W / 2, 190); }
      ctx.font = "20px 'Noto Serif KR'"; ctx.fillStyle = CREAM; ctx.fillText(`${en ? '무한 대전' : this.side ? '외전' : this.stage.chapter + 1 + '장'} · 최대 연격 ${this.combo.best} · 격파 ${this.stats.kills} · 파계 ${this.stats.breaks} · ${Math.round(this.stats.time)}초`, W / 2, 230);
      this.bigup.forEach((id, i, a) => drawIcon(BIGUP.findIndex(b => b.id === id), W / 2 - a.length * 22 + i * 44 + 4, 250, 36));
      ctx.fillStyle = '#e9c46a'; ctx.font = "26px 'Noto Serif KR'"; ctx.fillText(`은자 +${this.lastGain}  (모두 ${this.meta.ink}냥)`, W / 2, 334);
      ctx.fillStyle = CREAM; ctx.font = "16px 'Noto Serif KR'"; ctx.fillText('은자로 수련해 체력·선수 비급·의상을 얻는다 · 다음 판에는 다른 비급이 나온다', W / 2, 368);
      ctx.fillStyle = '#e46a5e'; ctx.font = "28px 'Noto Serif KR'"; ctx.fillText('처음 화면으로', W / 2, 430 + Math.sin(performance.now() / 250) * 3);
    }
    ctx.restore();
  }
}
// 비급 아이콘 한 칸 그리기
let ICONS = null;
function drawIcon(i, x, y, s) { if (ICONS && i >= 0) ctx.drawImage(ICONS, i * 96, 0, 96, 96, x, y, s, s); }
function wrap(text, x, y, maxW, lh) { const words = text.split(' '); let line = '', yy = y; for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t; } ctx.fillText(line, x, yy); }

// ================= 시작 =================
let game;
ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); ctx.fillStyle = CREAM; ctx.font = '20px serif'; ctx.textAlign = 'center'; ctx.fillText('먹을 가는 중…', W / 2, H / 2);
const INKS = ['ink_plum', 'ink_dragon', 'ink_peaks', 'ink_crane', 'ink_swirl', 'ink_ring'];
const names = ['bg1', 'items', 'faces', 'cut1', 'cut3', 'cut4', 'title', 'icons'];
Promise.all([...names.map(n => load('img/' + n + '.webp')), fetch(fresh('img/sprites.json')).then(r => r.json()), document.fonts ? document.fonts.load("40px 'Black Han Sans'").catch(() => 0) : 0, document.fonts ? document.fonts.load("20px 'Noto Serif KR'").catch(() => 0) : 0]).then(async r => {
  const imgs = {}; names.forEach((n, i) => { if (r[i]) imgs[n] = r[i]; });
  SPR = new Sprites(r[names.length]); ICONS = imgs.icons; initTextures();
  const costume = (store.get('meta', {}) || {}).costume || 'hero';
  await SPR.ensure(chapterAssets(CHAPTERS[0], costume).sheets);
  game = new Game(imgs); window.__game = game; for (const n of INKS) game.loadImg(n);
  // 휴대폰은 화면 간격이 들쭉날쭉해 걸음이 떨려 보인다. 평균 간격 쪽으로 다듬는다(합계 시간은 같다)
  let last = performance.now(), avg = 1 / 60;
  const loop = now => { const raw = Math.min(0.05, (now - last) / 1000); avg += (raw - avg) * 0.1; const dt = Math.abs(raw - avg) < 0.012 ? raw * 0.25 + avg * 0.75 : raw; if (game.mode === 'play') meter.frame(now - last); last = now; try { game.update(dt); game.draw(); meter.shown(); } catch (e) { console.error(e); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  // 다른 앱으로 넘어가거나 전화가 오면 바로 멈추고 소리를 끈다. 돌아오면 멈춤 화면에서 이어 한다
  document.addEventListener('visibilitychange', () => { if (document.hidden) { game.pause(); sound.suspend(); } else { sound.resume(); setTimeout(() => SPR.revive(), 200); } });
  addEventListener('pagehide', () => { game.pause(); sound.suspend(); });
});
})();
