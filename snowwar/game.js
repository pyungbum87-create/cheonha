// Santa Snow War - 20 vs 20 snowball war prototype (knock out = joins your side)
import * as THREE from 'three';
import { mergeGeometries } from './jsm/utils/BufferGeometryUtils.js?v=170';
import { loadModels, buildCabin, inst } from './models.js?v=2';
import { GLTFLoader } from './jsm/loaders/GLTFLoader.js?v=170';
import * as SkeletonUtils from './jsm/utils/SkeletonUtils.js?v=170';

const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const Q = new URLSearchParams(location.search); const COARSE = matchMedia('(pointer:coarse)').matches;
if (COARSE) document.body.classList.add('coarse');
// ---------- phone load test: records every frame of a match, prints a summary to copy at the end ----------
const PERF = { on: !!store.get('sw_perf3', false), cap: store.get('sw_perfcap', 0), ms: [], thMs: [], calls: 0, tris: 0, samp: 0, maxTh: 0, qual: [], t0: 0 };
function perfReset() { Object.assign(PERF, { seg: [], ms: [], thMs: [], calls: 0, tris: 0, samp: 0, maxTh: 0, qual: [], t0: performance.now() }); }
function perfGpu() { try { const gl = document.createElement('canvas').getContext('webgl'); const e = gl && gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; } catch (e) { return '?'; } }
function perfReport() {
  const a = PERF.ms.length ? PERF.ms.slice().sort((x, y) => x - y) : [16.7], n = a.length;
  const avg = a.reduce((x, y) => x + y, 0) / n, pct = q => a[Math.min(n - 1, Math.floor(n * q))], fps = ms => Math.round(1000 / ms);
  const low1 = a.slice(Math.floor(n * 0.99)).reduce((x, y) => x + y, 0) / Math.max(1, n - Math.floor(n * 0.99));
  const thAvg = PERF.thMs.length ? PERF.thMs.reduce((x, y) => x + y, 0) / PERF.thMs.length : 0;
  const ua = navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 150);
  return [`SW-PERF v1 · ${new Date().toISOString().slice(0, 16)}`,
    `모드 ${{ thief: '도둑5분', sniper: '저격전3분', classic: '클래식3분' }[MODE]} · ${N_A}대${N_E} · 난이도 ${DIFF().name} · ${MODE === 'thief' ? 5 : MATCH_MIN}분 · 도둑상한 ${THIEF_CAP()} · 최대동시도둑 ${PERF.maxTh}`,
    !PERF.ms.length ? '프레임 기록 없음 (판이 너무 짧았어요)' : `평균 ${fps(avg)}fps · 중간 ${fps(pct(0.5))} · 하위5% ${fps(pct(0.95))} · 하위1% ${fps(low1)} · 최악 ${Math.round(a[n - 1])}ms`,
    `느린프레임 33ms+ ${(a.filter(x => x > 33.4).length / n * 100).toFixed(1)}% · 50ms+ ${(a.filter(x => x > 50).length / n * 100).toFixed(1)}% · 프레임수 ${n}`,
    `도둑 있을 때 평균 ${thAvg ? fps(thAvg) + 'fps' : '-'} (${PERF.thMs.length}프레임)`,
    `그리기 호출 평균 ${Math.round(PERF.calls / Math.max(1, PERF.samp))} · 삼각형 평균 ${Math.round(PERF.tris / Math.max(1, PERF.samp) / 1000)}k · 화질 단계변경 ${PERF.qual.join(',') || '없음'}`,
    `화면 ${screen.width}x${screen.height} · dpr ${devicePixelRatio} · 렌더배율 ${renderer.getPixelRatio()} · 코어 ${navigator.hardwareConcurrency || '?'} · 메모리 ${navigator.deviceMemory || '?'}GB`,
    (() => { const f = PERF.seg.filter(Boolean).map(g => Math.round(1000 / (g[0] / g[1]))); if (f.length < 2) return '30초 구간 fps: -'; const a0 = Math.max(f[0], f[1] || 0), a1 = f[f.length - 1], drop = Math.round((1 - a1 / a0) * 100);
      return `30초 구간 fps: ${f.join(' / ')} → ${drop >= 15 ? `⚠ 후반 ${drop}% 떨어짐 (발열로 속도를 낮춘 흔적)` : '후반에도 유지 (발열 영향 없음)'}`; })(),
    `연속 판 마지막 구간 fps: ${(store.get('sw_heat', []) || []).map(h => h.f).join(' → ') || '-'} (판이 이어질수록 떨어지면 발열)`,
    `기기점검(산타80) ${BENCH.res ? `중간 ${BENCH.res.med}fps · 하위5% ${BENCH.res.p95}fps → 추천 ${BENCH.rec}대${BENCH.rec}` : '없음'}`,
    `3D 받기 ${LOADLOG.ok.length}/5 성공 (${(LOADLOG.ms / 1000).toFixed(1)}초, 시도 ${LOADLOG.tries})${LOADLOG.fail.length ? ' · 실패 ' + LOADLOG.fail.join(' / ') : ''}`,
    `GPU ${perfGpu()}`, `기기 ${ua}`].join('\n');
}

// ---------- audio ----------
let ac = null, master = null, muted = false;
// sound effects + ambience made with VARCO Sound (Verse8 MCP sfx_generate -> varco_text_to_sound), trimmed/levelled. tick/pick/box: Kenney CC0 UI sounds
const V = n => 'vsfx/' + n;
const SND_FILES = { throw: ['throw0', 'throw2', 'throw3', 'throw4'].map(V), whiz: ['whiz0', 'whiz1'].map(V), hit: ['hit0', 'hit1'].map(V), head: [V('head0')], bomb: [V('bomb0')], wall: ['wall0', 'wall1'].map(V), down: [V('down0')], convert: [V('convert0')], step: [V('step0')], scope: [V('scope0')], start: [V('start0')], win: [V('win0')],
  ambV: [V('amb_village')], ambB: [V('amb_battle')], hoof: [V('hoof_loop')], pick: ['pick'], tick: ['tick'], box: ['box0', 'box1'], bell: ['bell1'], boing: ['boing'] };
const RAW = {}, BUF = {};
const sndLoad = Promise.all(Object.values(SND_FILES).flat().map(n => fetch(`${n.includes('/') ? n : 'sfx/' + n}.mp3?v=2`).then(r => r.arrayBuffer()).then(b => { RAW[n] = b; }).catch(() => {})));
// downloads retry up to 3 times (slow or flaky connections), and what loaded is written into the load log for the perf report
const LOADLOG = { t0: performance.now(), ok: [], fail: [], tries: 0, ms: 0 };
async function getRetry(url, kind) { let err; for (let a = 0; a < 3; a++) { LOADLOG.tries++; const ac2 = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = ac2 && setTimeout(() => ac2.abort(), 40000);
  try { const r = await fetch(url, ac2 ? { signal: ac2.signal } : {}); if (!r.ok) throw new Error('HTTP ' + r.status); const v = await (kind === 'text' ? r.text() : r.arrayBuffer()); clearTimeout(tm); return v; } catch (e) { clearTimeout(tm); err = e; await new Promise(r => setTimeout(r, 800 * (a + 1))); } }
  throw err; }
// the artifact viewer will not hand over files bigger than about 1 MB, so big files are stored in pieces and joined here
async function fetchParts(base, n, ext) { const bufs = await Promise.all(Array.from({ length: n }, (_, i) => getRetry(`${base}_${i}.${ext}?v=1`, 'buf'))); const out = new Uint8Array(bufs.reduce((a, b) => a + b.byteLength, 0)); let o = 0; for (const b of bufs) { out.set(new Uint8Array(b), o); o += b.byteLength; } return out.buffer; }
async function fetchB64(base, n) { const t = (await Promise.all(Array.from({ length: n }, (_, i) => getRetry(`${base}_${i}.txt?v=1`, 'text')))).join('').replace(/\s/g, ''); const bin = atob(t), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
const music = new Audio(); music.loop = true; music.volume = 0.09;
fetchParts('sfx/music', 2, 'mp3').then(b => { music.src = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); }).catch(() => { music.src = 'sfx/music.mp3?v=1'; });
let liveVoices = 0;
function audioInit() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination); } catch (e) { ac = null; return; }
  sndLoad.then(() => { for (const n in RAW) ac.decodeAudioData(RAW[n].slice(0), b => { BUF[n] = b; }, () => {}); });
}
function play(name, o = {}) {
  if (!ac || muted || liveVoices > 22) return; const list = SND_FILES[name]; if (!list) return;
  const b = BUF[list[Math.random() * list.length | 0]]; if (!b) return;
  const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (1 + rnd(-0.06, 0.06));
  const g = ac.createGain(); g.gain.value = o.vol == null ? 1 : o.vol; s.connect(g);
  if (o.pan != null && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); g.connect(p); p.connect(master); } else g.connect(master);
  liveVoices++; s.onended = () => liveVoices--; s.start(ac.currentTime + (o.when || 0));
}
// my own throw gets an extra launch layer made in code, on top of the recorded whoosh: a low thump (the arm's force), a short crunch
// (packed snow leaving the hand) and an air rush. Each class has its own recipe so the 4 weapons sound different.
let NOISE = null;
function noiseBuf() { if (!NOISE) { NOISE = ac.createBuffer(1, ac.sampleRate * 0.6 | 0, ac.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return NOISE; }
function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
// low thump with overtones: a phone speaker cannot play 60-120 Hz, but the ear rebuilds the low note from its 2x-4x overtones (missing fundamental)
const THUMP_H = [1, 0.45, 0.25, 0.12];
function thump(t, f0, f1, dur, vol) { const g = ac.createGain(); env(g, t, 0.003, vol, dur); g.connect(master); const sum = THUMP_H.reduce((a, b) => a + b, 0);
  THUMP_H.forEach((amp, i) => { const o = ac.createOscillator(), h = ac.createGain(), n = i + 1; o.type = 'sine'; o.frequency.setValueAtTime(f0 * n, t); o.frequency.exponentialRampToValueAtTime(f1 * n, t + dur); h.gain.value = amp / sum * (i ? 1.6 : 1.3); o.connect(h); h.connect(g); o.start(t); o.stop(t + dur + 0.02); }); }
// the very first 10-20 ms: a dry glove/packed-snow snap, the part that makes a shot feel instant
function snap(t, vol, dur = 0.014, f = 3200) { hiss(t, 'highpass', f, f * 0.8, 0.7, dur, vol, 0.001); }
function hiss(t, type, f0, f1, q, dur, vol, att = 0.002) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf(); n.playbackRate.value = rnd(0.9, 1.1); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, att, vol, dur); n.connect(f); f.connect(g); g.connect(master); n.start(t, Math.random() * 0.2); n.stop(t + dur + 0.02); }
const THROW_SND = {
  assault: { sample: { vol: 0.42, rate: 1.18 }, go: (t, r) => { snap(t, 0.42, 0.012); thump(t, 190 * r, 70, 0.07, 0.42); hiss(t, 'bandpass', 2600 * r, 1800, 1.4, 0.045, 0.32); hiss(t + 0.01, 'highpass', 1800, 5000, 0.7, 0.12, 0.12, 0.02); } },
  sniper: { sample: { vol: 0.5, rate: 0.92 }, go: (t, r) => { snap(t, 0.5, 0.02, 2600); thump(t, 150 * r, 42, 0.17, 0.55); hiss(t, 'highpass', 3200, 2200, 0.8, 0.028, 0.38); hiss(t + 0.004, 'bandpass', 1500 * r, 900, 1.2, 0.07, 0.3); hiss(t + 0.02, 'highpass', 900, 4200, 0.6, 0.3, 0.16, 0.05); thump(t + 0.09, 120 * r, 50, 0.12, 0.12); } },
  bomber: { sample: { vol: 0.4, rate: 0.8 }, go: (t, r) => { snap(t, 0.3, 0.025, 1800); thump(t, 115 * r, 38, 0.22, 0.6); thump(t, 520 * r, 180, 0.05, 0.2); hiss(t, 'lowpass', 1400, 400, 0.9, 0.12, 0.3); hiss(t + 0.03, 'bandpass', 700, 1600, 1.1, 0.22, 0.14, 0.06); } },
  rudolf: { sample: { vol: 0.5, rate: 0.95 }, go: (t, r) => { snap(t, 0.4, 0.015, 2800); thump(t, 165 * r, 55, 0.11, 0.6); hiss(t, 'bandpass', 2100 * r, 1300, 1.3, 0.06, 0.34); hiss(t + 0.015, 'highpass', 1400, 4200, 0.7, 0.16, 0.13, 0.03); } },
};
function launchSound(key) { if (!ac || muted) return; const L = THROW_SND[key] || THROW_SND.assault; play('throw', L.sample); try { L.go(ac.currentTime + 0.002, rnd(0.94, 1.06)); } catch (e) { /* very old browsers: the recorded whoosh alone */ } }
// distance + left/right relative to the player's view
function spatial(x, z, range = 40) { const me = chars[0]; if (!me) return { vol: 1, pan: 0 }; const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); const rx = Math.cos(me.yaw), rz = -Math.sin(me.yaw); return { vol: clamp(1 - d / range, 0.05, 1), pan: d > 0.5 ? (dx * rx + dz * rz) / d * 0.85 : 0 }; }
const SFX = {
  throw: (c) => { if (!c.bot) launchSound(c.cls.key); else { const s = spatial(c.x, c.z, 25); if (s.vol > 0.3) play('throw', { vol: 0.3 * s.vol, pan: s.pan }); } },
  whoosh: (pan) => play('whiz', { vol: 0.9, pan, rate: rnd(1.05, 1.3) }),
  splatMe: () => { play('hit', { vol: 1, rate: 0.9 }); },
  hitOther: (c, head) => { const s = spatial(c.x, c.z); play(head ? 'head' : 'hit', { vol: 0.8 * s.vol, pan: s.pan }); },
  hitMark: (head) => { if (head) { play('head', { vol: 0.7, rate: 1.1 }); play('tick', { vol: 0.5, rate: 2.2 }); } else play('hit', { vol: 0.7, rate: 1.25 }); },
  convert: (c, mine) => { const s = spatial(c.x, c.z, 50); play('convert', { vol: (mine ? 0.8 : 0.35) * Math.max(s.vol, mine ? 0.7 : 0), pan: mine ? 0 : s.pan, rate: mine ? 1 : 0.92 }); },
  down: (c) => { const s = spatial(c.x, c.z); play('down', { vol: (c.bot ? 0.7 : 1) * s.vol, pan: s.pan }); },
  thudWall: (x, z) => { const s = spatial(x, z, 25); if (s.vol > 0.25) play('wall', { vol: 0.55 * s.vol, pan: s.pan }); },
  bomb: (x, z) => { const s = spatial(x, z, 50); play('bomb', { vol: s.vol, pan: s.pan }); },
  scope: () => play('scope', { vol: 0.6 }),
  step: (v) => play('step', { vol: v * 1.4, rate: rnd(0.85, 1.15) }),
  tick: () => play('tick', { vol: 0.35, rate: 1.4 }),
  bell: () => play('start', { vol: 0.8 }),
  end: (won) => { if (won) play('win', { vol: 0.85 }); else play('win', { vol: 0.6, rate: 0.82 }); },
};
// looping ambience: quiet village wind always, distant battle noise that swells with the fighting, reindeer hooves while riding
const loops = {};
function loopOn(name, vol) { if (!ac || !BUF[SND_FILES[name][0]]) return null; let L = loops[name]; if (!L) { const s = ac.createBufferSource(); s.buffer = BUF[SND_FILES[name][0]]; s.loop = true; const g = ac.createGain(); g.gain.value = 0; s.connect(g); g.connect(master); s.start(); L = loops[name] = { s, g }; } L.g.gain.setTargetAtTime(muted ? 0 : vol, ac.currentTime, 0.4); return L; }


// ---------- renderer ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
let baseRatio = Math.min(1.5, window.devicePixelRatio || 1), hiRes = false; renderer.setPixelRatio(baseRatio);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#32578a'); scene.fog = new THREE.Fog('#32578a', 55, 150);
new THREE.TextureLoader().load('env/sky_night.jpg?v=1', t => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }); // AI sky (Verse8 skybox tool)
const BASE_FOV = 72;
const camera = new THREE.PerspectiveCamera(BASE_FOV, 16 / 9, 0.05, 220); scene.add(camera);
const fx = $('fx'), fxc = fx.getContext('2d');
let radarAt = null;
function resize() { radarAt = null; const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fx.width = w; fx.height = h; }
addEventListener('resize', resize); resize();
{ const hl = new THREE.HemisphereLight('#c4d6ff', '#6b5a70', 1.15); hl.layers.enableAll(); scene.add(hl); }
const sun = new THREE.DirectionalLight('#ffe6cc', 1.5); sun.position.set(-20, 32, 12); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 120 }); sun.shadow.bias = -0.0015; sun.layers.enableAll(); scene.add(sun);

const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o));
const MAT = { snow: M('#f2f6fb', { roughness: 1 }), wall: M('#e8f0fb', { roughness: 1 }), wallTop: M('#ffffff', { roughness: 1 }) };
const BOX = new THREE.BoxGeometry(1, 1, 1), SPH = new THREE.SphereGeometry(1, 12, 9);
function mesh(geo, mat, sx, sy, sz, x, y, z, parent = scene, shadow = true) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); if (shadow) { m.castShadow = true; m.receiveShadow = true; } parent.add(m); return m; }

// ---------- teams / classes ----------
const TEAM = [{ name: '빨강', col: '#d9463f', css: '#ff5263', glow: '#ff6a55' }, { name: '파랑', col: '#3f78c4', css: '#48a7ff', glow: '#5aa0ff' }];
// balance v2 (TTK ~1.2-1.3 s with every shot landing; see ledger): dmg = body, head = headshot, mag/reload = snowballs packed per handful
const CLS = {
  assault: { key: 'assault', icon: '⚡', name: '돌격산타', hp: 180, speed: 5.6, cd: 0.33, dmg: 40, head: 66, mag: 8, reload: 1.0, spd: 45, g: 0.6, err: 1.1, range: [6, 24], desc: '소총형 · 8발 연사, 어디서나 무난' },
  sniper: { key: 'sniper', icon: '🎯', name: '저격산타', hp: 140, speed: 4.6, cd: 1.15, dmg: 95, head: 220, mag: 0, reload: 0, spd: 100, g: 0.12, err: 0.6, range: [20, 60], scope: true, desc: '저격형 · 렌즈 조준, 머리는 한 방' },
  bomber: { key: 'bomber', icon: '💣', name: '눈폭탄산타', hp: 200, speed: 4.6, cd: 0.95, dmg: 95, head: 120, edge: 35, splash: 3.4, fuse: 1.1, mag: 4, reload: 1.3, spd: 30, g: 0.45, size: 1.8, err: 1.2, range: [8, 32], desc: '유탄형 · 조준한 곳에서 펑! 스치기만 해도 터지는 범위 공격' },
  rudolf: { key: 'rudolf', icon: '🦌', name: '루돌프산타', hp: 170, speed: 8.2, cd: 0.75, dmg: 35, head: 45, pellets: 3, spread: 0.105, mag: 4, reload: 0.9, spd: 40, g: 0.8, err: 1.4, range: [3, 12], ride: true, desc: '산탄형 · 가장 빠름, 가까이서 3발' },
};
const GRAV = 9;
const clampN = n => Math.max(4, Math.min(40, n | 0));
let N_A = clampN(Number(Q.get('n')) || store.get('sw_na', store.get('sw_n', COARSE ? 12 : 30))), N_E = clampN(Number(Q.get('n')) || store.get('sw_ne', store.get('sw_n', COARSE ? 12 : 30))); // our village / the other village
let MATCH_MIN = store.get('sw_min', 3), DIFF_K = store.get('sw_diff', 'normal');
const DIFFS = { easy: { name: '쉬움', err: 1.2, fire: 0.9, dmg: 0.9, hp: 0.85 }, normal: { name: '보통', err: 1, fire: 1, dmg: 1, hp: 1 }, hard: { name: '어려움', err: 0.92, fire: 1.05, dmg: 1.05, hp: 1.25 } };
const DIFF = () => DIFFS[DIFF_K] || DIFFS.normal; const isFoe = c => c.team !== (chars[0] ? chars[0].team : 0);
let START_N = [1, 1];

// ---------- map ----------
const HALF = 52;
{ const g = new THREE.PlaneGeometry(300, 300, 90, 90); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const out = Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - HALF - 2); p.setY(i, Math.sin(x * 0.3) * Math.cos(z * 0.27) * 0.07 + out * 0.3 + (out > 0 ? Math.sin(x * 0.2 + z * 0.3) * out * 0.1 : 0)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, MAT.snow); m.receiveShadow = true; scene.add(m); }
for (const t of [0, 1]) { const m = mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshBasicMaterial({ color: TEAM[t].col, transparent: true, opacity: 0.14, depthWrite: false }), 1, 1, 1, 0, 0.03, t === 0 ? 46 : -46, scene, false); m.rotation.x = -Math.PI / 2; }
$('card').innerHTML = '<h1>Santa Snow War</h1><p id="ld">눈싸움터를 만드는 중… 0%</p>';
await loadModels(p => { const e = $('ld'); if (e) e.textContent = '눈싸움터를 만드는 중… ' + Math.round(p * 90) + '%'; });
// original Santa (made with Verse8 AI 3D tool): rigged, with idle / walk / jog / death clips. Blue team = recoloured texture
let SANTA = null; const SANTAS = {};
function recolorBlue(red) {
  const img = red.map.image, cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
  const id = cx.getImageData(0, 0, cv.width, cv.height), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dl = mx - mn; if (dl < 0.18 || mx !== r) continue; let h = ((g - b) / dl) % 6 * 60; if (h < 0) h += 360; if (h > 22 && h < 335) continue;
    const C = dl, X = C * (1 - Math.abs((215 / 60) % 2 - 1)), m = l - C / 2; d[i] = m * 255; d[i + 1] = (X + m) * 255; d[i + 2] = (C + m) * 255; } // red -> blue (hue 215), keep shading
  cx.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.flipY = red.map.flipY; t.colorSpace = THREE.SRGBColorSpace; const blue = red.clone(); blue.map = t; return blue;
}
// original Santas made with Verse8 AI 3D tool (rigged, idle/walk/jog/death). Blue team = recoloured texture
let santaDone = 0; const ldSay = () => { const e = $('ld'); if (e) e.textContent = `3D 산타 받는 중… ${santaDone}/4`; }; ldSay();
await Promise.all(['assault', 'sniper', 'bomber', 'rudolf'].map(async k => {
  try {
    const gl = await new GLTFLoader().parseAsync(await fetchB64(`chars/santa_${k}`, 2), ''); santaDone++; ldSay(); LOADLOG.ok.push(k);
    let red = null; gl.scene.traverse(o => { if (o.isMesh) red = o.material; });
    const clip = n => gl.animations.find(a => a.name.startsWith(n));
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (red.map) { red.map.anisotropy = aniso; red.map.needsUpdate = true; }
    SANTAS[k] = { scene: gl.scene, mats: [red, recolorBlue(red)], clips: { idle: clip('Idle'), walk: clip('Walk'), jog: clip('Jog'), death: clip('Death') } };
  } catch (e) { console.warn('santa model failed', k, e); LOADLOG.fail.push(`${k}:${String(e && e.message || e).slice(0, 40)}`); }
}));
LOADLOG.ms = performance.now() - LOADLOG.t0;
SANTA = SANTAS.assault || null;
// AI-made props (Verse8 image -> 3D), simplified to ~4.4k triangles each
const PROPS = {};
await Promise.all(['giftbox', 'snowfort', 'candylamp'].map(async k => { try { const gl = await new GLTFLoader().loadAsync(`env/prop_${k}.json?v=1`); gl.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); PROPS[k] = gl.scene; } catch (e) { console.warn('prop failed', k, e); } }));
const LAUNCH = {}; await Promise.all(['launcher_base', 'launcher_sniper'].map(async k => { try { const gl = await new GLTFLoader().loadAsync(`env/${k}.json?v=1`); LAUNCH[k] = gl.scene; } catch (e) { console.warn('launcher failed', k, e); } }));
function prop(k, x, z, sx, sy, sz, ry = 0, parent = scene) { if (!PROPS[k]) return null; const o = PROPS[k].clone(); o.scale.set(sx, sy, sz); o.position.set(x, 0.5 * sy, z); o.rotation.y = ry; parent.add(o); return o; }

// solids: rectangles (walls, cabins) and circles (trees). h = height for snowball blocking
const rects = [], circles = [];
function addRect(x, z, w, d, ang, h, b = 0, holes = null) { const r = { x, z, hw: w / 2, hd: d / 2, ca: Math.cos(ang), sa: Math.sin(ang), h, b, holes }; rects.push(r); return r; }
function wall(x, z, len, ang = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ang; scene.add(g);
  if (PROPS.snowfort) { const o = prop('snowfort', 0, 0, 2.2, 1.75, len * 1.02, Math.PI / 2 + (z > 0 ? 0 : Math.PI), g); o.position.y = 0.38 * 1.75; addRect(x, z, len, 1.0, ang, 1.32); return; }
  mesh(BOX, MAT.wall, len, 1.25, 0.8, 0, 0.62, 0, g); mesh(BOX, MAT.wallTop, len + 0.1, 0.16, 0.9, 0, 1.28, 0, g);
  for (let k = -len / 2 + 0.5; k < len / 2; k += 1.1) mesh(SPH, MAT.wallTop, 0.32, 0.2, 0.32, k + rnd(-0.1, 0.1), 1.36, rnd(-0.15, 0.15), g, false);
  addRect(x, z, len, 0.8, ang, 1.32);
}
const cabins = [];
function cabin(x, z, ang, v) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ang; scene.add(g); const c = buildCabin(v); c.scale.setScalar(2.4); g.add(c);
  const ca = Math.cos(ang), sa = Math.sin(ang), W = (lx, lz) => [x + lx * ca + lz * sa, z - lx * sa + lz * ca], E = 2.4, T = 0.32, WH = [0.85, 1.9], WIN = 0.62;
  const cab = { x, z, ca, sa, door: { out: W(-1.2, E + 1.3), in: W(-1.2, E - 1.2) } }; cabins.push(cab);
  // segment along local x at local z = zc, from x0 to x1, windows centred at wx[]
  const segX = (x0, x1, zc, wins = []) => { const [cx, cz] = W((x0 + x1) / 2, zc); const mid = (x0 + x1) / 2; addRect(cx, cz, x1 - x0, T, ang, 2.45, 0, wins.length ? wins.map(w => [w - mid - WIN, w - mid + WIN, WH[0], WH[1]]) : null); };
  // segment along local z at local x = xc (rect rotated so its own x axis = cabin z axis)
  const segZ = (z0, z1, xc, wins = []) => { const [cx, cz] = W(xc, (z0 + z1) / 2); const mid = (z0 + z1) / 2; addRect(cx, cz, z1 - z0, T, ang - Math.PI / 2, 2.45, 0, wins.length ? wins.map(w => [w - mid - WIN, w - mid + WIN, WH[0], WH[1]]) : null); };
  const frontWin = !(v % 2);
  segX(-E, -1.85, E); segX(-0.55, E, E, frontWin ? [1.2] : []);          // front: doorway at x=-1.2
  segX(-E, E, -E, [1.2]);                                                // back: window at x=+1.2
  segZ(-E, E, E, [1.2]); segZ(-E, E, -E, [1.2]);                         // sides: windows at the front half
  addRect(x, z, 2 * E + 0.3, 2 * E + 0.3, ang, 6, 2.45);                  // roof (blocks snowballs flying over)
  // window spots inside for snipers / anyone who wants to fight from the house
  const wins = [[1.2, E, 0, 1], [1.2, -E, 0, -1], [E, 1.2, 1, 0], [-E, 1.2, -1, 0]]; if (!frontWin) wins.shift();
  cab.wins = wins.map(([lx, lz, nx, nz]) => { const [wx, wz] = W(lx, lz), [px, pz] = W(lx - nx * 0.75, lz - nz * 0.75); const wnx = -(nx * ca + nz * sa), wnz = -(-nx * sa + nz * ca); return { x: px, z: pz, nx: wnx, nz: wnz, wx, wz, by: null, cab }; });
}
function inCabin(c, cb) { const dx = c.x - cb.x, dz = c.z - cb.z, lx = dx * cb.ca - dz * cb.sa, lz = dx * cb.sa + dz * cb.ca; return Math.abs(lx) < 2.3 && Math.abs(lz) < 2.3; }
function tree(x, z, s = 1, kind, block = true) { const o = inst(kind || ['tree-snow-a', 'tree-snow-b', 'tree-snow-c'][Math.random() * 3 | 0], 2.1 * s); o.position.set(x, 0, z); o.rotation.y = rnd(0, 6.28); scene.add(o); if (block) circles.push({ x, z, r: 0.9 * s, h: 5 }); }
function deco(name, x, z, s, ry = 0, r = 0, h = 2) { const o = inst(name, s); o.position.set(x, 0, z); o.rotation.y = ry; scene.add(o); if (r) circles.push({ x, z, r, h }); return o; }
// symmetric layout (mirror z for the blue side)
for (const s of [1, -1]) {
  const mw = (x, z, l, a = 0) => wall(x, z * s, l, a * s), face = s > 0 ? 0 : Math.PI;
  // line 1 (in front of base)
  mw(-16, 38, 5); mw(-5, 37, 4); mw(5, 37, 4); mw(16, 38, 5); mw(-34, 36, 5, 0.3); mw(34, 36, 5, -0.3);
  // line 2
  cabin(-30, 27 * s, face, s > 0 ? 0 : 1); cabin(30, 27 * s, face, s > 0 ? 2 : 3);
  mw(-17, 27, 5); mw(0, 28, 6); mw(17, 27, 5); mw(-44, 26, 4, Math.PI / 2); mw(44, 26, 4, Math.PI / 2);
  // line 3
  mw(-38, 16, 5, 0.35); mw(-24, 17, 4); mw(-9, 17, 4, 0.3); mw(9, 17, 4, -0.3); mw(24, 17, 4); mw(38, 16, 5, -0.35);
  deco('snowman', -15, 21 * s, 1.8, face, 0.9, 2.4); deco('snowman-hat', 15, 21 * s, 1.8, face, 0.9, 2.4);
  // line 4 (near the middle)
  cabin(-16, 8 * s, face, s > 0 ? 1 : 2); cabin(16, 8 * s, face, s > 0 ? 3 : 0);
  mw(-31, 7, 4); mw(31, 7, 4); mw(-5, 6.5, 3.5, 0.25); mw(5, 6.5, 3.5, -0.25); mw(-45, 8, 4, Math.PI / 2); mw(45, 8, 4, Math.PI / 2);
  tree(-48, 40 * s, 1.1); tree(48, 40 * s, 1.1); tree(-24, 33 * s, 1); tree(24, 33 * s, 1); tree(-40, 3 * s, 0.9); tree(40, 3 * s, 0.9);
}
for (const [x, z, r] of [[-8, 13, 0.3], [8, -13, -0.3], [-36, -8, 0.8], [36, 8, -0.8], [-26, -33, 0.2], [26, 33, 0.5], [0, -20, 0.1], [0, 20, -0.4]]) { if (prop('giftbox', x, z, 2.6, 2.6, 2.6, r)) addRect(x, z, 2.3, 2.3, r, 2.6); }
for (const [x, z] of [[-6, 50], [6, 50], [-6, -50], [6, -50], [-13, 4], [13, -4], [-30, 18], [30, -18], [-30, -18], [30, 18]]) if (prop('candylamp', x, z, 3.6, 3.6, 3.6, rnd(0, 6))) circles.push({ x, z, r: 0.45, h: 3.6 });
tree(0, 0, 1.5, 'tree-decorated-snow'); wall(-22, 0, 4); wall(22, 0, 4); wall(-10, 0, 3, Math.PI / 2); wall(10, 0, 3, Math.PI / 2);
deco('sled', -36, 0, 2.2, 1.4, 1.2); deco('sled', 36, 0, 2.2, -1.7, 1.2);
deco('reindeer', -48, -47, 1.8, 1.2, 0.9); deco('reindeer', 48, 47, 1.8, -2, 0.9);
for (let i = 0; i < 80; i++) { const a = i / 80 * Math.PI * 2, r = rnd(60, 80); tree(Math.cos(a) * r, Math.sin(a) * r, rnd(1.2, 2.1), null, false); }
for (let i = 0; i < 32; i++) { const a = i / 32 * 6.28 + 0.2, r = rnd(55, 58); deco(i % 2 ? 'rocks-large' : 'rocks-medium', Math.cos(a) * r, Math.sin(a) * r, rnd(1.2, 2), rnd(0, 6)); }
if (!PROPS.candylamp) for (const t of [0, 1]) for (let k = -2; k <= 2; k += 4) { const o = inst('lantern', 1.8); o.position.set(k * 4, 0, t ? -50 : 50); scene.add(o); }
const fenceMat = M('#8a6a4f');
for (let i = -HALF; i <= HALF; i += 2) for (const [x, z] of [[i, -HALF - 1], [i, HALF + 1], [-HALF - 1, i], [HALF + 1, i]]) mesh(BOX, fenceMat, 0.15, 0.9, 0.15, x, 0.45, z, scene, false);

// ---------- gift warehouses (one per village) ----------
const PRESENTS = ['present-a-cube', 'present-b-cube', 'present-a-rectangle', 'present-b-rectangle', 'present-a-round'];
const storeMax = () => MODE === 'thief' ? 1000 : 500;
function labelSprite(text, col, w = 4.2) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const g = cv.getContext('2d'); g.font = '900 64px sans-serif'; g.textAlign = 'center'; g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText(text, 256, 78); g.fillStyle = col; g.fillText(text, 256, 78); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); s.scale.set(w, w * 112 / 512, 1); return s; }
const stores = [0, 1].map(t => {
  const z = t === 0 ? 50.4 : -50.4, g = new THREE.Group(); g.position.set(0, 0, z); scene.add(g); const boxes = [], S = 1.5;
  const spots = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) spots.push([(i - 1) * 0.95, 0, (j - 1) * 0.95]); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) spots.push([(i - 0.5) * 0.95, 0.78, (j - 0.5) * 0.95]); spots.push([0, 1.56, 0]);
  spots.forEach(([x, y, zz], k) => { const o = inst(PRESENTS[k % PRESENTS.length], S); o.position.set(x + rnd(-0.06, 0.06), y, zz + rnd(-0.06, 0.06)); o.rotation.y = rnd(-0.3, 0.3); g.add(o); boxes.push(o); });
  const sign = labelSprite(`${TEAM[t].name} 선물 창고`, TEAM[t].css); sign.position.set(0, 3.5, 0); g.add(sign);
  const pad = mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshBasicMaterial({ color: TEAM[t].col, transparent: true, opacity: 0.25, depthWrite: false }), 1, 1, 1, 0, 0.035, 0, g, false); pad.rotation.x = -Math.PI / 2;
  circles.push({ x: 0, z, r: 1.55, h: 2.3 });
  return { t, x: 0, z, g, boxes, sign, taken: 0, lost: 0, robT: 0 };
});
function showStore(st) { const n = Math.ceil(st.boxes.length * Math.max(0, 1 - st.taken / storeMax())); st.boxes.forEach((b, k) => { b.visible = k < n; }); }

const covers = [];
function buildCovers() {
  for (const cb of cabins) for (const w of cb.wins) covers.push(w);
  for (const q of rects) { if (q.h > 2) continue; const ux = q.ca, uz = -q.sa, nx = q.sa, nz = q.ca; const xs = q.hw > 1.6 ? [-q.hw * 0.55, 0, q.hw * 0.55] : [0];
    for (const side of [1, -1]) for (const lx of xs) { const off = q.hd + 0.8, x = q.x + ux * lx + nx * off * side, z = q.z + uz * lx + nz * off * side; if (Math.abs(x) < HALF - 1 && Math.abs(z) < HALF - 1 && !solidAt(x, z, 0.45)) covers.push({ x, z, nx: nx * side, nz: nz * side, wx: q.x, wz: q.z, by: null }); } }
}
function solidAt(x, z, r, y = 0) {
  for (const q of rects) { if (y > q.h || y < q.b) continue; const dx = x - q.x, dz = z - q.z; const lx = dx * q.ca - dz * q.sa, lz = dx * q.sa + dz * q.ca; if (Math.abs(lx) < q.hw + r && Math.abs(lz) < q.hd + r) { if (q.holes && y > 0.3) { let open = false; for (const h of q.holes) if (lx > h[0] && lx < h[1] && y > h[2] && y < h[3]) { open = true; break; } if (open) continue; } return true; } }
  for (const c of circles) { if (y > c.h) continue; if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true; }
  return false;
}
// line of sight from a (eye) to b at height ~1.2
function clearShot(ax, az, ay, bx, bz, by) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.9); for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(ax + (bx - ax) * t, az + (bz - az) * t, 0.05, ay + (by - ay) * t)) return false; } return true; }
buildCovers();

// falling snow
const SNOW_N = 1500; const snowGeo = new THREE.BufferGeometry(); const spos = new Float32Array(SNOW_N * 3);
for (let i = 0; i < SNOW_N; i++) { spos[i * 3] = rnd(-30, 30); spos[i * 3 + 1] = rnd(0, 18); spos[i * 3 + 2] = rnd(-30, 30); }
snowGeo.setAttribute('position', new THREE.BufferAttribute(spos, 3));
scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.1, transparent: true, opacity: 0.85, depthWrite: false })));

// ---------- santa model (merged, light) ----------
function colorGeo(geo, col, m) { geo = geo.clone().applyMatrix4(m); const c = new THREE.Color(col), n = geo.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return geo; }
const mtx = (x, y, z, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
const CYLG = new THREE.CylinderGeometry(1, 1, 1, 12), SPHG = new THREE.SphereGeometry(1, 12, 9), CONEG = new THREE.ConeGeometry(1, 1, 12);
const BASE_GEO = mergeGeometries([
  colorGeo(CYLG, '#fbf6ee', mtx(0, 0.25, 0, 0.56, 0.12, 0.56)), colorGeo(CYLG, '#2b2b33', mtx(0, 0.82, 0, 0.47, 0.1, 0.47)),
  colorGeo(SPHG, '#f0c7a1', mtx(0, 1.55, 0, 0.3, 0.3, 0.3)), colorGeo(SPHG, '#fbf6ee', mtx(0, 1.43, 0.14, 0.3, 0.28, 0.2)),
  colorGeo(CYLG, '#fbf6ee', mtx(0, 1.75, 0, 0.32, 0.1, 0.32)), colorGeo(SPHG, '#22222a', mtx(0.1, 1.6, 0.27, 0.045, 0.055, 0.04)), colorGeo(SPHG, '#22222a', mtx(-0.1, 1.6, 0.27, 0.045, 0.055, 0.04)),
]);
const COAT_GEO = new THREE.CylinderGeometry(0.42, 0.56, 1.1, 12).translate(0, 0.75, 0);
const HAT_GEO = mergeGeometries([new THREE.ConeGeometry(0.31, 0.6, 12).translate(0, 2.0, -0.04)]);
const POM_GEO = new THREE.SphereGeometry(0.1, 8, 6).translate(0, 2.32, -0.06);
const ARM_GEO = new THREE.CylinderGeometry(0.12, 0.12, 0.62, 8).translate(0, -0.25, 0), LEG_GEO = new THREE.CylinderGeometry(0.13, 0.13, 0.36, 8).translate(0, -0.12, 0);
const BASE_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
const COAT_MAT = TEAM.map(t => M(t.col)), DARK = M('#2b2b33'), WHITE = M('#fbf6ee');
const SHADOW_MAT = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false }), SHADOW_GEO = new THREE.CircleGeometry(0.65, 16).rotateX(-Math.PI / 2);
const RING_GEO = new THREE.RingGeometry(0.62, 0.78, 20).rotateX(-Math.PI / 2), RING_MAT = TEAM.map(t => new THREE.MeshBasicMaterial({ color: t.glow, transparent: true, opacity: 0.85, depthWrite: false }));
function makeSanta(team, cls) {
  if (SANTAS[cls] || SANTA) return makeSantaModel(team, cls);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const base = new THREE.Mesh(BASE_GEO, BASE_MAT), coat = new THREE.Mesh(COAT_GEO, COAT_MAT[team]), hat = new THREE.Mesh(HAT_GEO, COAT_MAT[team]), pom = new THREE.Mesh(POM_GEO, WHITE);
  for (const m of [base, coat, hat]) m.castShadow = true;
  body.add(base, coat, hat, pom);
  const armL = new THREE.Mesh(ARM_GEO, COAT_MAT[team]), armR = new THREE.Mesh(ARM_GEO, COAT_MAT[team]); armL.position.set(-0.52, 1.2, 0); armR.position.set(0.52, 1.2, 0); body.add(armL, armR);
  const legL = new THREE.Mesh(LEG_GEO, DARK), legR = new THREE.Mesh(LEG_GEO, DARK); legL.position.set(-0.18, 0.3, 0); legR.position.set(0.18, 0.3, 0); body.add(legL, legR);
  const sh = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT); sh.position.y = 0.03; g.add(sh);
  const ring = new THREE.Mesh(RING_GEO, RING_MAT[team]); ring.position.y = 0.05; g.add(ring);
  let deer = null;
  if (cls === 'rudolf') { deer = inst('reindeer', 2.2); deer.rotation.y = Math.PI; deer.position.set(0, 0, 0.2); g.add(deer); body.position.y = 0.85; legL.visible = legR.visible = false; }
  if (cls === 'bomber') { mesh(SPHG, WHITE, 0.42, 0.42, 0.36, 0, 1.15, -0.45, body, false); mesh(SPHG, WHITE, 0.2, 0.2, 0.2, 0.55, 1.25, 0.1, body, false); }
  if (cls === 'sniper') { const lens = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.25, 8), M('#2b2b33'), 1, 1, 1, 0.2, 1.62, 0.3, body, false); lens.rotation.x = Math.PI / 2; }
  scene.add(g);
  return { g, body, coat, hat, pom, armL, armR, legL, legR, ring, deer };
}
const DUMMY = () => new THREE.Object3D();
// ---------- snow guns in every santa's hands: the real model up close, a light stand-in far away ----------
const HELD_LEN = { assault: 0.85, rudolf: 0.85, bomber: 1.0, sniper: 1.35 }, HELD_COL = { assault: '#2f8a4f', rudolf: '#d9a35a', bomber: '#7fb48a', sniper: '#7a4a24' };
const HELD_FAR_GEO = (() => { const a = new THREE.BoxGeometry(0.11, 0.13, 0.62); a.translate(0, 0, 0.05); const b = new THREE.CylinderGeometry(0.04, 0.04, 0.34, 6); b.rotateX(Math.PI / 2); b.translate(0, 0.02, 0.5); return mergeGeometries([a, b]); })();
const HELD_FAR_MAT = {}; for (const k in HELD_COL) HELD_FAR_MAT[k] = M(HELD_COL[k]);
const HELD = {}, GUN_CFG = { x: 0.0, y: 0.0, z: 0.12, pitch: 0.0, near: 34 };
function heldTemplate(k) { if (k in HELD) return HELD[k]; const G = GUN_SPEC[k] || BASE_GUN, src = LAUNCH[G.src]; if (!src) return (HELD[k] = null);
  const root = new THREE.Group(), m = src.clone(true); m.rotation.y = GUN_DIR > 0 ? Math.PI : 0; root.add(m);
  const bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), L = Math.max(sz.x, sz.z) || 1, c = bb.getCenter(new THREE.Vector3()); m.position.sub(c); root.scale.setScalar(HELD_LEN[k] / L);
  m.traverse(o => { if (o.isMesh) { if (G.tint) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(G.tint)); } o.castShadow = false; } });
  const w = new THREE.Group(); w.add(root); return (HELD[k] = w); }
const _hv = new THREE.Vector3();
function holdGun(md, dd, show) { // place the gun at the right hand, pointing where the santa faces
  if (!md.gun) return; md.gun.visible = show; if (!show) return;
  const near = dd < GUN_CFG.near && md.gunNear; if (md.gunNear) md.gunNear.visible = near; md.gunFar.visible = !near;
  md.hand.getWorldPosition(_hv); md.body.worldToLocal(_hv); md.gun.position.set(_hv.x + GUN_CFG.x, _hv.y + GUN_CFG.y, _hv.z + GUN_CFG.z); md.gun.rotation.x = GUN_CFG.pitch; }
function makeSantaModel(team, cls) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const S = SANTAS[cls] || SANTA; const m = SkeletonUtils.clone(S.scene); m.scale.setScalar(cls === 'bomber' ? 2.2 : 2.05); body.add(m);
  let skin = null; m.traverse(o => { if (o.isMesh) { o.material = S.mats[team]; o.castShadow = !noSantaShadow; o.frustumCulled = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.03, 0.45, 0.02), 1.0); skin = o; } });
  const mixer = new THREE.AnimationMixer(m), act = {}; for (const k in S.clips) if (S.clips[k]) act[k] = mixer.clipAction(S.clips[k]);
  if (act.death) { act.death.setLoop(THREE.LoopOnce, 1); act.death.clampWhenFinished = true; }
  const sh = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT); sh.position.y = 0.03; g.add(sh);
  const ring = new THREE.Mesh(RING_GEO, RING_MAT[team]); ring.position.y = 0.05; g.add(ring);
  let deer = null;
  if (cls === 'rudolf') { deer = inst('reindeer', 2.2); deer.rotation.y = Math.PI; deer.position.set(0, 0, 0.2); g.add(deer); body.position.y = 0.8; body.scale.setScalar(0.85); }
  if (!SANTAS[cls] && cls === 'sniper') { const lens = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8), M('#2b2b33'), 1, 1, 1, 0.22, 1.62, 0.34, body, false); lens.rotation.x = Math.PI / 2; }
  if (!SANTAS[cls] && cls === 'bomber') { mesh(SPHG, WHITE, 0.5, 0.5, 0.42, 0, 1.15, -0.5, body, false); }
  const cur = cls === 'rudolf' ? 'idle' : 'idle'; if (act.idle) act.idle.play();
  const hand = m.getObjectByName('Hand_R'); let gun = null, gunNear = null, gunFar = null;
  if (hand) { gun = new THREE.Group(); body.add(gun); const t = heldTemplate(cls); if (t) { gunNear = t.clone(); gun.add(gunNear); } gunFar = new THREE.Mesh(HELD_FAR_GEO, HELD_FAR_MAT[cls] || HELD_FAR_MAT.assault); gunFar.scale.setScalar(HELD_LEN[cls] / 0.85); gun.add(gunFar); }
  scene.add(g);
  return { g, body, skin, mixer, act, cur, ring, deer, ai3d: true, S, hand, gun, gunNear, gunFar, coat: DUMMY(), hat: DUMMY(), pom: DUMMY(), armL: DUMMY(), armR: DUMMY(), legL: DUMMY(), legR: DUMMY() };
}
function animTo(md, name, fade = 0.2) { if (!md.act || md.cur === name || !md.act[name]) return; const a = md.act[name], b = md.act[md.cur]; a.reset(); a.play(); if (b) a.crossFadeFrom(b, fade, false); md.cur = name; }
function paintSanta(c) { if (c.model.ai3d) { c.model.skin.material = c.model.S.mats[c.team]; c.model.ring.material = RING_MAT[c.team]; return; } const md = c.model; for (const m of [md.coat, md.hat, md.armL, md.armR]) m.material = COAT_MAT[c.team]; md.ring.material = RING_MAT[c.team]; }

// ---------- characters ----------
// anything that can be hit (santas, thieves): its health lives inside and changes only through these methods
class Fighter {
  constructor(props) { Object.assign(this, props); }
  takeDamage(n) { this.hp -= n; return this.hp <= 0; }
  knockOut() { this.hp = 0; }
  restore() { this.hp = this.cls.hp; }
  regen(n) { this.hp = Math.min(this.cls.hp, this.hp + n); }
}
const NAMES = ['루돌', '진저', '쿠키', '캔디', '호두', '체리', '모찌', '방울', '별이', '솔이', '눈꽃', '코코', '초코', '밤톨', '보리', '단비', '토리', '하리', '누리', '다온', '빛나', '한울', '가온', '라온', '봄이', '여름', '나래', '마루', '두리', '새봄', '은솔', '해든', '시루', '바다', '구름', '하늘', '달래', '산들', '아라', '이슬'];
let chars = [], balls = [], parts = [], feed = [];
function mkChar(i, team, cls, bot, x, z) {
  const C = CLS[cls];
  const c = new Fighter({ i, team, team0: team, cls: C, name: bot ? NAMES[i % NAMES.length] : '나', bot, x, z, vx: 0, vz: 0, yaw: team === 0 ? 0 : Math.PI, pitch: 0, hp: C.hp, ammo: C.mag, reloadT: 0, cd: rnd(0, 1), down: 0, prot: 0, hurtT: 9, walk: 0, conv: 0, heads: 0, shots: 0, hitsN: 0, falls: 0, flash: 0, hatPop: 0,
    ai: { t: rnd(0, 0.4), tgt: null, side: Math.random() < 0.5 ? -1 : 1, strafeT: 0, flank: cls === 'rudolf' ? (Math.random() < 0.5 ? -1 : 1) * rnd(14, 26) : rnd(-8, 8), aggro: rnd(0.6, 1.2), st: 0 } });
  c.model = makeSanta(team, cls); return c;
}
function spawnPoint(team, k) { const NT = team === 0 ? N_A : N_E, rows = NT > 30 ? 3 : 2, cols = Math.ceil(NT / rows), row = k % rows, col = Math.floor(k / rows) % cols; return [(col - (cols - 1) / 2) * 3.4 + rnd(-0.4, 0.4), (team === 0 ? 1 : -1) * ((rows === 3 ? 42.6 : 44.5) + row * 2.4)]; }
function teamCount(t) { let n = 0; for (const c of chars) if (c.team === t) n++; return n; }

// ---------- first-person view ----------
const fpRig = new THREE.Group(); camera.add(fpRig); fpRig.visible = false;
const sleeve = M('#d9463f'), mitten = M('#1c5a3c', { roughness: 0.95 }), cuffM = M('#fbf6ee'); const sleeves = [];
const handBall = mesh(SPHG, MAT.snow, 0.11, 0.11, 0.11, 0.26, -0.27, -0.95, fpRig, false); handBall.visible = false;
const gunRig = new THREE.Group(); gunRig.position.set(0.21, -0.25, -0.6); gunRig.scale.setScalar(0.62); gunRig.rotation.y = 0.07; fpRig.add(gunRig); const guns = {}; let muzzle = new THREE.Object3D();
{ const red = M('#c9342c', { roughness: 0.5 }), grn = M('#38d9b5', { roughness: 0.6 }), gold = M('#e2b13c', { roughness: 0.35, metalness: 0.5 }), wood = M('#7a5236'), wht = M('#f4f7fb', { roughness: 0.9 }), dark = M('#2b2b33');
  const tube = (r, len, mat, x, y, z, parent) => { const t = mesh(CYLG, mat, r, len, r, x, y, z, parent, false); t.rotation.x = Math.PI / 2; return t; };
  const mk = (k, build) => { const g = new THREE.Group(); build(g); g.visible = false; gunRig.add(g); guns[k] = g; };
  mk('assault', g => { mesh(BOX, red, 0.12, 0.13, 0.32, 0, 0, 0.02, g, false); tube(0.05, 0.36, wht, 0, 0.02, -0.3, g); for (let i = 0; i < 3; i++) tube(0.054, 0.03, red, 0, 0.02, -0.18 - i * 0.09, g); mesh(SPHG, wht, 0.07, 0.07, 0.07, 0, 0.12, 0.02, g, false); mesh(SPHG, wht, 0.06, 0.06, 0.06, 0.03, 0.17, 0.06, g, false); mesh(BOX, grn, 0.07, 0.14, 0.07, 0, -0.11, 0.1, g, false); const m = new THREE.Object3D(); m.position.set(0, 0.02, -0.5); g.add(m); g.userData.muzzle = m; });
  mk('sniper', g => { mesh(BOX, wood, 0.09, 0.1, 0.42, 0, 0, 0.08, g, false); tube(0.035, 0.75, gold, 0, 0.03, -0.45, g); tube(0.045, 0.22, dark, 0, 0.12, 0.0, g); tube(0.05, 0.02, gold, 0, 0.12, -0.11, g); mesh(BOX, grn, 0.06, 0.13, 0.06, 0, -0.1, 0.16, g, false); const m = new THREE.Object3D(); m.position.set(0, 0.03, -0.84); g.add(m); g.userData.muzzle = m; });
  mk('bomber', g => { tube(0.11, 0.42, grn, 0, 0.02, -0.12, g); tube(0.125, 0.05, gold, 0, 0.02, -0.32, g); mesh(SPHG, wht, 0.1, 0.1, 0.1, 0, 0.02, -0.33, g, false); mesh(BOX, wood, 0.1, 0.12, 0.2, 0, -0.08, 0.16, g, false); const m = new THREE.Object3D(); m.position.set(0, 0.02, -0.42); g.add(m); g.userData.muzzle = m; });
  mk('rudolf', g => { mesh(BOX, wood, 0.16, 0.1, 0.26, 0, 0, 0.05, g, false); for (const x of [-0.05, 0, 0.05]) tube(0.026, 0.3, red, x, 0.03, -0.22, g); mesh(BOX, gold, 0.17, 0.03, 0.03, 0, 0.03, -0.12, g, false); const m = new THREE.Object3D(); m.position.set(0, 0.03, -0.38); g.add(m); g.userData.muzzle = m; });
}
// arms + mittens that grip the gun (in gunRig space so they follow recoil and reload)
const armSet = new THREE.Group(); gunRig.add(armSet); const _up = new THREE.Vector3(0, 1, 0);
function limb(a, b, r, mat) { const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(CYLG, mat); m.scale.set(r, d.length(), r); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(_up, d.clone().normalize()); armSet.add(m); return m; }
const TAPER = new THREE.CylinderGeometry(0.82, 1, 1, 14), CUFF_GEO = new THREE.TorusGeometry(1, 0.42, 9, 18), KNIT = [M('#c9342c'), M('#fbf6ee')];
function taper(a, b, r, mat) { const m = limb(a, b, r, mat); m.geometry = TAPER; return m; } // sleeve narrows toward the wrist
function furCuff(p, dir, r) { const m = new THREE.Mesh(CUFF_GEO, cuffM); m.scale.setScalar(r); m.position.copy(p); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); armSet.add(m); return m; }
function mittenAt(p, from, left) {
  const dir = new THREE.Vector3().subVectors(p, from).normalize(), g = new THREE.Group(); g.position.copy(p); g.quaternion.setFromUnitVectors(_up, dir); armSet.add(g);
  const sp = (mat, sx, sy, sz, x, y, z, rz = 0) => { const m = new THREE.Mesh(SPHG, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.z = rz; g.add(m); return m; };
  sp(mitten, 0.095, 0.11, 0.08, 0, 0.0, 0);                                   // palm
  sp(mitten, 0.09, 0.075, 0.095, 0, 0.085, 0.03);                             // fingers curled round the grip
  sp(mitten, 0.038, 0.07, 0.04, left ? 0.08 : -0.08, 0.02, 0.035, left ? -0.7 : 0.7); // thumb
  return g;
}
const HANDS = { assault: { r: [0.02, -0.13, 0.12], l: [-0.03, -0.07, -0.26] }, sniper: { r: [0.0, -0.11, 0.2], l: [0.0, -0.05, -0.38] }, bomber: { r: [0.03, -0.16, 0.14], l: [-0.04, -0.1, -0.22] }, rudolf: { r: [0.02, -0.13, 0.12], l: [-0.03, -0.07, -0.24] } };
function buildArms(k) {
  while (armSet.children.length) armSet.remove(armSet.children[0]); sleeves.length = 0;
  const H = HANDS[k] || HANDS.assault, V = a => new THREE.Vector3(a[0], a[1], a[2]);
  let HR = V(H.r), HL = V(H.l); const gh = guns[k] && guns[k].userData.hands;
  if (gh) { gunRig.updateWorldMatrix(true, true); [HR, HL] = gh.map(a => gunRig.worldToLocal(a.getWorldPosition(new THREE.Vector3()))); }
  for (const [hand, sh, left] of [[HR, new THREE.Vector3(0.6, -0.75, 0.5), false], [HL, new THREE.Vector3(-0.85, -0.8, 0.42), true]]) {
    const wrist = hand.clone().lerp(sh, 0.16), elbow = wrist.clone().lerp(sh, 0.55).add(new THREE.Vector3(left ? -0.12 : 0.1, -0.12, 0));
    const cuffEnd = wrist.clone().addScaledVector(elbow.clone().sub(wrist).normalize(), 0.09); sleeves.push(taper(sh, elbow, 0.14, sleeve.clone()), taper(elbow, cuffEnd, 0.125, sleeve.clone()));
    { const s = new THREE.Mesh(SPHG, sleeve.clone()); s.scale.setScalar(0.125); s.position.copy(elbow); armSet.add(s); sleeves.push(s); } // rounded elbow
    furCuff(cuffEnd.clone().lerp(wrist, 0.35), wrist.clone().sub(elbow).normalize(), 0.1);
    mittenAt(hand, wrist, left);
  }
  armSet.traverse(o => o.layers.set(1)); paintArms();
}
const GUN_DIR = Number(Q.get('gundir') || 1); // which end of the AI model is the muzzle (+1 = -z forward)
// snow-gun look per class (data, not branches)
const BASE_GUN = { src: 'launcher_base', len: 0.62, turn: 0.42, at: [0, 0.03, -0.06], y: -0.06, mzY: 0.06, hands: [[0, -0.3, 0.28], [0, -0.16, -0.22]] };
const GUN_SPEC = { assault: BASE_GUN, rudolf: { ...BASE_GUN, tint: '#ffd08a' }, bomber: { ...BASE_GUN, len: 0.8, tint: '#9fd0a8' },
  sniper: { src: 'launcher_sniper', len: 1.15, turn: 0.05, at: null, y: 0.02, mzY: 0.04, hands: [[0, -0.12, 0.26], [0, -0.06, -0.16]] } };
function aiGun(k) {
  const G = GUN_SPEC[k] || BASE_GUN, src = LAUNCH[G.src]; if (!src) return null;
  const g = new THREE.Group(), m = src.clone(true); const len = G.len; m.scale.setScalar(len); m.rotation.y = (GUN_DIR > 0 ? 0 : Math.PI) + G.turn; g.add(m); if (G.at) g.position.set(...G.at);
  const tint = G.tint;
  m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (tint) o.material.color.multiply(new THREE.Color(tint)); o.frustumCulled = false; } });
  m.position.set(0, G.y, -len * 0.12);
  const mz = new THREE.Object3D(); mz.position.set(0, G.mzY, -len * 0.62); g.add(mz); g.userData.muzzle = mz;
  g.userData.hands = G.hands.map(v => { const a = new THREE.Object3D(); a.position.set(v[0], v[1], v[2]); m.add(a); return a; });
  g.visible = false; gunRig.add(g); g.traverse(o => o.layers.set(1)); return g;
}
function showGun(k) {
  if (LAUNCH.launcher_base && !guns[k].userData.ai) { const a = aiGun(k); if (a) { gunRig.remove(guns[k]); a.userData.ai = true; guns[k] = a; } }
  for (const n in guns) guns[n].visible = n === k; muzzle = guns[k].userData.muzzle; buildArms(k); }
let recoil = 0, pendingSpawn = null;
const KICK = { assault: { z: 0.07, r: 0.2, back: 9 }, sniper: { z: 0.16, r: 0.42, back: 4.5 }, bomber: { z: 0.13, r: 0.34, back: 5 }, rudolf: { z: 0.09, r: 0.26, back: 7 } };
fpRig.traverse(o => { o.layers.set(1); if (o.isMesh) o.material = o.material.clone(); }); // drawn in a second pass so arms never sink into walls
function paintArms() { const me = chars[0]; if (me) for (const a of sleeves) a.material.color.set(TEAM[me.team].col); }
function setMyClass(k) {
  const me = chars[0]; const old = me.model; scene.remove(old.g); me.cls = CLS[k]; me.model = makeSanta(me.team, k); me.model.g.visible = false; myCls = k; store.set('sw_cls', k);
  deerHead.visible = !!CLS[k].ride; showGun(k); me.ammo = me.cls.mag; me.reloadT = 0; $('cname').textContent = me.cls.name; scopeBtn(k);
}
function showPick() { if (MODE === 'sniper') return; const el = $('pick'); el.innerHTML = '<div class="pt">다시 일어날 병과를 고르세요 (1~4)</div>' + Object.values(CLS).map((c, i) => `<div class="pb${c.key === pendingCls ? ' on' : ''}" data-k="${c.key}"><b>${i + 1}</b> ${c.icon} ${c.name}</div>`).join(''); el.style.display = 'flex';
  el.querySelectorAll('.pb').forEach(d => d.addEventListener('pointerdown', e => { e.stopPropagation(); choosePending(d.dataset.k); })); }
function choosePending(k) { if (MODE === 'sniper') return; pendingCls = k; document.querySelectorAll('#pick .pb').forEach(x => x.classList.toggle('on', x.dataset.k === k)); play('pick', { vol: 0.5 }); }
const deerHead = new THREE.Group(); fpRig.add(deerHead); { const d = inst('reindeer', 1.6); d.rotation.y = Math.PI; d.position.set(0, -2.05, -0.9); deerHead.add(d); } deerHead.visible = false;

// ---------- state ----------
const RULES0 = $('rules').innerHTML;
let pendingCls = null, rr = 0, state = 'title', timeLeft = 180, countdown = 0, msgT = 0, endT = 0, shake = 0, hitMark = 0, hitHead = false, scoped = false, zoomed = false, zoomT = 0, scopeT = 0, myCls = store.get('sw_cls', 'assault'), dmgDirs = [], frost = 0, rulesT = 0, best = store.get('sw_best', { conv: 0, heads: 0 }), result = null;
const MODES = ['classic', 'sniper', 'thief']; let MODE = store.get('sw_mode2', 'classic'); if (!MODES.includes(MODE)) MODE = 'classic'; if (Q.get('mode')) MODE = MODES.includes(Q.get('mode')) ? Q.get('mode') : 'classic';
const modeCls = k => MODE === 'sniper' ? 'sniper' : k; // sniper mode: everyone carries a sniper
const matchLen = () => MODE === 'thief' ? 300 : MATCH_MIN * 60;
function say(s, t = 1.6, col = '#ff5263') { const m = $('msg'); m.textContent = s; m.style.color = '#f1f6fc'; m.style.borderLeftColor = col; msgT = t; }
function addFeed(html) { feed.unshift({ html, t: 5 }); feed = feed.slice(0, 6); }
// big centre banner (comeback, last one standing, final countdown, streaks)
function banner(text, col = '#ff5263', small = false) { const el = $('big'); el.textContent = text; el.style.color = col; el.className = ''; void el.offsetWidth; el.className = small ? 'pop sm' : 'pop'; }
let lead = 0, leadCd = 0, lastOne = [false, false], streak = 0, streakT = 0;
// short-lived 3D effects: snow mounds, light pillars, floating +1
let fxs = [];
const MOUND_GEO = new THREE.SphereGeometry(0.85, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), PILLAR_GEO = new THREE.CylinderGeometry(0.6, 0.85, 7, 18, 1, true).translate(0, 3.5, 0);
const PILLAR_MAT = TEAM.map(t => new THREE.MeshBasicMaterial({ color: t.glow, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
const plusTex = TEAM.map(t => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const g = cv.getContext('2d'); g.font = '900 54px sans-serif'; g.textAlign = 'center'; g.lineWidth = 10; g.strokeStyle = '#fff'; g.strokeText('+1 우리 편!', 128, 66); g.fillStyle = t.css; g.fillText('+1 우리 편!', 128, 66); return new THREE.CanvasTexture(cv); });
// each short effect carries its own animation (light pillar widens and fades, '+1' floats up)
const FX = { pillar: (f, k) => { f.m.material.opacity = 0.32 * (1 - k) * (1 - k); f.m.scale.set(0.8 + k * 1.2, 1, 0.8 + k * 1.2); }, plus: (f, k, dt) => { f.m.position.y += dt * 1.6; f.m.material.opacity = Math.min(1, (1 - k) * 3); } };
function addFx(m, life, step) { scene.add(m); fxs.push({ m, t: 0, life, step }); }
function stepFx(dt) {
  for (const f of fxs) { f.t += dt; const k = f.t / f.life;
    f.step(f, k, dt);
    if (f.t >= f.life) { scene.remove(f.m); if (f.m.material) f.m.material.dispose(); } }
  fxs = fxs.filter(f => f.t < f.life);
}
function start() {
  if (BENCH.run) benchEnd(false);
  LOBBY.on = false; stores[0].sign.visible = true; if (LOBBY.md) { scene.remove(LOBBY.md.g); LOBBY.md = null; LOBBY.cls = null; } closeSheet(); $('overlay').classList.remove('lb');
  clearThieves(); for (const c of chars) { scene.remove(c.model.g); if (c.mound) scene.remove(c.mound); } for (const f of fxs) scene.remove(f.m); fxs = []; for (const b of balls) scene.remove(b.m); balls = []; chars = []; feed = [];
  lead = 0; leadCd = 0; lastOne = [false, false]; streak = 0; streakT = 0; $('big').className = '';
  const mix = (k, n) => k < Math.round(n * 0.4) ? 'assault' : k < Math.round(n * 0.6) ? 'sniper' : k < Math.round(n * 0.8) ? 'bomber' : 'rudolf';
  let id = 0;
  START_N = [N_A, MODE === 'thief' ? 1 : N_E]; HABIT.pts = []; HABIT.spot = null; STANCE = [0, 0];
  TEAM_TAC = [TACTICS[Q.get('ta')] || TACTICS.normal, TACTICS[Q.get('tb')] || TACTICS[DIFF_K] || TACTICS.normal]; // enemy village thinks at the chosen difficulty
  for (const t of MODE === 'thief' ? [0] : [0, 1]) for (let k = 0, NT = t === 0 ? N_A : N_E; k < NT; k++) {
    const [x, z] = spawnPoint(t, k);
    if (t === 0 && k === 4) { chars.unshift(mkChar(id++, 0, modeCls(myCls), false, x, z)); continue; }
    chars.push(mkChar(id++, t, modeCls(mix(k, NT)), true, x, z));
  }
  timeLeft = matchLen(); clearThieves(); perfReset(); document.body.classList.toggle('thiefmode', MODE === 'thief'); stores[1].g.visible = MODE !== 'thief'; $('convl').textContent = MODE === 'thief' ? '퇴치' : '전향'; unitedT = MODE === 'thief' ? 1 : 0; countdown = 3; rulesT = 8; endT = 0; result = null; dmgDirs = []; frost = 0; scoped = false;
  $('rules').innerHTML = MODE === 'thief' ? '🦹 <b style="color:#d9b8ff">도둑 대군</b>이 6번 몰려와요 · 마을 산타 모두가 한편!<br>🎁 창고에 닿은 도둑은 선물을 담아 뒤 울타리로 도망가요 · 맞혀서 쫓아내면 되찾아요<br>❄ 도둑도 얼음덩이를 던져요 · 5분 뒤 지킨 선물이 점수!' : MODE === 'sniper' ? '🎯 <b style="color:#ffc857">저격전</b> · 모두 저격산타! 머리는 한 방, 몸은 두 방<br>❄ 쓰러뜨린 상대는 우리 편 · 렌즈로 멀리, 눈벽 뒤로 숨어요<br>한쪽 마을이 모두 사라지면 끝!' : RULES0;
  state = 'play'; $('overlay').style.display = 'none'; $('hud').style.display = 'block'; $('rules').classList.remove('small');
  const me = chars[0]; fpRig.visible = true; me.model.g.visible = false; deerHead.visible = me.cls.key === 'rudolf'; showGun(me.cls.key); paintArms(); $('pick').style.display = 'none'; pendingCls = null;
  $('cname').textContent = me.cls.name; scopeBtn(me.cls.key);
  try { renderer.compile(scene, camera); } catch (er) {}
  SFX.bell(); music.volume = 0.09; if (!muted) { try { music.currentTime = 0; music.play(); } catch (er) {} }
  if (!matchMedia('(pointer:coarse)').matches) { try { canvas.requestPointerLock(); } catch (er) {} }
  else if (!document.fullscreenElement && document.documentElement.requestFullscreen) { try { document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { radarAt = null; try { screen.orientation.lock('landscape').catch(() => {}); } catch (er) {} }).catch(() => {}); } catch (er) {} }
}

// ---------- input ----------
const keys = {}; let jumpReq = 0, joy = null, look = null, fireHeld = false;
const joyEl = { ox: 0, oy: 0, x: 0, y: 0 };
addEventListener('keydown', e => { keys[e.code] = true; audioInit(); if (e.code === 'KeyR' && chars[0] && state === 'play') startReload(chars[0]); if (chars[0] && chars[0].down > 0 && /^Digit[1-4]$/.test(e.code)) choosePending(Object.keys(CLS)[+e.code[5] - 1]); if (e.code === 'Space') { jumpReq = 0.15; e.preventDefault(); } if (e.code === 'KeyE' || e.code === 'ShiftLeft') setScope(!scoped); });
addEventListener('keyup', e => { keys[e.code] = false; });
$('jump').addEventListener('pointerdown', e => { e.stopPropagation(); audioInit(); jumpReq = 0.15; });
const muteIcon = () => { $('mute').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#fff"/>${muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>'}</svg>`; }; muteIcon();
$('mute').addEventListener('pointerdown', e => { e.stopPropagation(); muted = !muted; muteIcon(); if (muted) music.pause(); else { try { music.play(); } catch (er) {} } });
// throw button: hold to fire and drag to aim at the same time. Sniper: press = lens, drag = aim, release = shot
let btn = null;
$('throw').addEventListener('pointerdown', e => { e.stopPropagation(); audioInit(); if (state !== 'play') return; try { $('throw').setPointerCapture(e.pointerId); } catch (er) {}
  btn = { id: e.pointerId, x: e.clientX, y: e.clientY }; const me = chars[0]; if (me && me.cls.key === 'sniper') setScope(true); else fireHeld = true; });
function btnUp(e) { if (!btn || e.pointerId !== btn.id) return; btn = null; const me = chars[0]; if (me && me.cls.key === 'sniper' && scoped) { if (canFire(me)) playerThrow(me); setScope(false); } fireHeld = false; }
$('throw').addEventListener('pointerup', btnUp); $('throw').addEventListener('pointercancel', btnUp);
$('throw').addEventListener('pointermove', e => { if (!btn || e.pointerId !== btn.id) return; const me = chars[0]; if (me && state === 'play') { const k = (scoped ? 0.0022 : 0.006) * lookFric(me, e.clientX - btn.x, e.clientY - btn.y); me.yaw -= (e.clientX - btn.x) * k; me.pitch = clamp(me.pitch - (e.clientY - btn.y) * k, -0.6, 0.6); } btn.x = e.clientX; btn.y = e.clientY; });
$('scope').addEventListener('pointerdown', e => { e.stopPropagation(); setScope(!(scoped || zoomed)); });
// sniper: full lens. Everyone else: a light zoom (about 1.3x) for aiming a little further
function scopeBtn(k) { const b = $('scope'); if (COARSE) b.style.display = 'flex'; $('scopeL').textContent = CLS[k].scope ? '렌즈' : '줌'; scoped = zoomed = false; b.classList.remove('on'); }
// right-hand action cluster: ring around the throw button = shots left (gold), refills in mint while reloading; counter beside it.
// Only touches the page when something changed.
const ACT = { key: '' };
function actHud(me) {
  const C = me.cls, mag = C.mag, rl = me.reloadT > 0, frac = mag ? (rl ? 1 - me.reloadT / C.reload : me.ammo / mag) : (me.cd > 0 ? 1 - me.cd / C.cd : 1);
  const n = mag ? (rl ? 0 : me.ammo) : (me.cd > 0 ? 0 : 1), key = [C.key, n, rl, Math.round(frac * 40)].join(',');
  if (key === ACT.key) return; const prevN = ACT.n; ACT.key = key; ACT.n = n;
  const ring = $('ring'), t = $('throw'); ring.style.strokeDashoffset = String(289 * (1 - clamp(frac, 0, 1)));
  t.classList.toggle('reload', rl || (!mag && me.cd > 0)); t.classList.toggle('empty', !!mag && !rl && me.ammo <= 0);
  if (prevN !== undefined && n < prevN) { t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); setTimeout(() => t.classList.remove('pop'), 110); }
  const A = $('ammo'); A.classList.toggle('low', !!mag && !rl && me.ammo <= Math.ceil(mag / 4));
  $('ammoN').textContent = mag ? (rl ? '…' : String(me.ammo)) : (me.cd > 0 ? '…' : '●'); $('ammoM').textContent = mag ? '/' + mag : '';
  $('ammoT').textContent = !mag && !rl ? (me.cd > 0 ? '' : '한 방') : '';
}
function setScope(v) { const me = chars[0]; if (!me || state !== 'play' || me.down > 0) v = false; const lens = me && me.cls.scope;
  if (lens) { if (v && !scoped) SFX.scope(); scoped = v; zoomed = false; } else { scoped = false; zoomed = v; } $('scope').classList.toggle('on', scoped || zoomed); }
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  audioInit(); if (state !== 'play') return;
  if (e.pointerType === 'mouse') { if (document.pointerLockElement !== canvas) { try { canvas.requestPointerLock(); } catch (er) {} } return; }
  if (e.clientX < innerWidth * 0.42 && !joy) { joy = { id: e.pointerId }; joyEl.ox = joyEl.x = e.clientX; joyEl.oy = joyEl.y = e.clientY; }
  else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
canvas.addEventListener('mousedown', e => { audioInit(); if (state !== 'play' || document.pointerLockElement !== canvas) return; if (e.button === 0) fireHeld = true; if (e.button === 2) setScope(true); });
addEventListener('mouseup', e => { if (e.button === 0) fireHeld = false; if (e.button === 2) setScope(false); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; fireHeld = false; joy = look = null; setScope(false); });
document.addEventListener('visibilitychange', () => { for (const k in keys) keys[k] = false; fireHeld = false; joy = look = null; });
// during a match the browser must never take a drag for itself (scroll, pull-to-refresh, pinch zoom): when it did, an up/down drag on the
// move stick was 'cancelled' halfway, so only left/right kept working
document.addEventListener('touchmove', e => { if (state === 'play') e.preventDefault(); }, { passive: false });
canvas.addEventListener('touchstart', e => { if (state === 'play') e.preventDefault(); }, { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());
// iPhone sends 'cancel' instead of 'up' when the system steps in (volume bar, edge swipe): treat both as letting go, and drop the stick if no finger is left
const touchEnd = e => { if (joy && e.pointerId === joy.id) joy = null; if (look && e.pointerId === look.id) look = null; };
addEventListener('pointerup', touchEnd); addEventListener('pointercancel', touchEnd);
addEventListener('touchend', e => { if (!e.touches.length) { joy = null; look = null; } }); addEventListener('touchcancel', e => { if (!e.touches.length) { joy = null; look = null; } });
addEventListener('mousemove', e => { if (document.pointerLockElement === canvas && chars[0] && state === 'play') { const me = chars[0], k = scoped ? 0.0009 : zoomed ? 0.0018 : 0.0024; me.yaw -= e.movementX * k; me.pitch = clamp(me.pitch - e.movementY * k, -0.6, 0.6); } });
addEventListener('pointermove', e => {
  if (joy && e.pointerId === joy.id) { joyEl.x = e.clientX; joyEl.y = e.clientY; }
  if (look && e.pointerId === look.id) { const me = chars[0]; if (me) { const k = (scoped ? 0.002 : zoomed ? 0.0045 : 0.006) * lookFric(me, e.clientX - look.x, e.clientY - look.y); me.yaw -= (e.clientX - look.x) * k; me.pitch = clamp(me.pitch - (e.clientY - look.y) * k, -0.6, 0.6); } look.x = e.clientX; look.y = e.clientY; }
});
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas) { fireHeld = false; setScope(false); } $('lockhint').style.display = document.pointerLockElement === canvas || state !== 'play' || matchMedia('(pointer:coarse)').matches ? 'none' : 'block'; });

// ---------- throwing ----------
const BALL_GEO = new THREE.SphereGeometry(0.15, 10, 8), BALL_MAT = M('#ffffff', { emissive: '#bcd4ff', emissiveIntensity: 0.25 });
const TRAIL_MAT = TEAM.map(t => new THREE.MeshBasicMaterial({ color: t.glow, transparent: true, opacity: 0.55, depthWrite: false }));
// move with sliding along walls (angled walls used to trap you at their corners)
function moveChar(c, nx, nz, r, dt) {
  if (solidAt(c.x, c.z, r)) { for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, d = 0.25 + (k >> 3) * 0.3, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (!solidAt(x, z, r)) { c.x = x; c.z = z; break; } } return; } // pushed inside something: step out
  if (!solidAt(nx, nz, r)) { c.x = nx; c.z = nz; return; }
  if (!solidAt(nx, c.z, r)) { c.x = nx; c.vz *= 0.5; return; }
  if (!solidAt(c.x, nz, r)) { c.z = nz; c.vx *= 0.5; return; }
  const sp = Math.hypot(c.vx, c.vz); if (sp < 0.01) return; const base = Math.atan2(c.vz, c.vx);
  for (const a of [0.5, -0.5, 1.0, -1.0, 1.45, -1.45]) { const x = clamp(c.x + Math.cos(base + a) * sp * dt, -HALF, HALF), z = clamp(c.z + Math.sin(base + a) * sp * dt, -HALF, HALF); if (!solidAt(x, z, r)) { c.x = x; c.z = z; return; } }
  c.vx *= 0.3; c.vz *= 0.3;
}
function eyeY(c) { return (c.cls.key === 'rudolf' ? 2.35 : 1.6) + (c.y || 0); }
function startReload(c) { if (!c.cls.mag || c.reloadT > 0 || c.ammo >= c.cls.mag) return; c.reloadT = c.cls.reload; if (!c.bot) { play('box', { vol: 0.25, rate: 0.7 }); } }
const canFire = c => c.cd <= 0 && c.reloadT <= 0 && c.down <= 0;
function throwSpread(c, vel) { if (!c.cls.pellets) return throwBall(c, vel); const sp = vel.length(); for (let k = 0; k < c.cls.pellets; k++) { const v = vel.clone(); const a = (k - (c.cls.pellets - 1) / 2) * c.cls.spread + rnd(-0.012, 0.012); const ca = Math.cos(a), sa = Math.sin(a); const vx = v.x * ca - v.z * sa, vz = v.x * sa + v.z * ca; v.x = vx; v.z = vz; v.y += rnd(-0.4, 0.4); throwBall(c, v, k > 0); } }
function throwBall(c, vel, quiet) {
  if (balls.length > 260) return;
  const y = eyeY(c) - 0.1, fx_ = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
  const m = new THREE.Mesh(BALL_GEO, BALL_MAT); if (c.cls.size) m.scale.setScalar(c.cls.size); if (pendingSpawn) m.position.set(...pendingSpawn); else m.position.set(c.x + fx_ * 0.6 + Math.cos(c.yaw) * 0.25, y, c.z + fz * 0.6 - Math.sin(c.yaw) * 0.25); scene.add(m);
  balls.push({ m, o: c, team: c.team, v: vel, t: 0, near: false, cls: c.cls, g: GRAV * c.cls.g, mine: !c.bot });
  c.cd = c.cls.cd; if (quiet) return; c.shots++; SFX.throw(c);
  if (c.cls.mag) { c.ammo--; if (c.ammo <= 0) startReload(c); }
  if (c.bot) { c.model.armR.rotation.x = -2.4; c.throwAnim = 0.2; }
}
// what is under the crosshair? (enemy, wall, or ground) -> the snowball is thrown to land exactly there
function aimPoint(me) {
  const o = camera.position, d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  let hitChar = null;
  for (let t = 0.6; t < 90; t += 0.35) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    if (y < 0.02) return { x, y: 0.02, z, c: null };
    for (const c of chars) { if (c.team === me.team || c.down > 0) continue; const by = c.cls.key === 'rudolf' ? 0.85 : 0, hd = Math.hypot(x - c.x, z - c.z); if (hd < 0.62 && y > 0.1 && y < 1.85 + by) return { x, y, z, c }; }
    for (const c of thieves) { if (c.gone) continue; if (Math.hypot(x - c.x, z - c.z) < 0.62 && y > 0.1 && y < 1.9) return { x, y, z, c }; }
    if (solidAt(x, z, 0.02, y)) return { x, y, z, c: null };
  }
  return { x: o.x + d.x * 90, y: o.y + d.y * 90, z: o.z + d.z * 90, c: null };
}
function velTo(c, tx, ty, tz, spd, g) { const d = Math.max(0.3, Math.hypot(tx - c.x, tz - c.z)), t = d / spd, y0 = eyeY(c) - 0.1; return new THREE.Vector3((tx - c.x) / d * spd, (ty - y0) / t + 0.5 * g * t, (tz - c.z) / d * spd); }
// throw assist: a snowball takes time to fly, so a target that keeps running is gone when it lands. At the moment of the throw the ball is
// turned a little toward where the enemy near the crosshair will be (lead) - only once, never homing in flight. Phones get more help than a mouse.
const ASSIST = { // cone: how far from the crosshair a target is picked (deg); turn: most the throw may be turned (deg) when the crosshair is only
  // near the enemy; onTurn: when the crosshair is ON the enemy (intent is clear, so more help); lead: share of the run-ahead that is added
  coarse: { assault: { cone: 4.5, turn: 2.5, onTurn: 8, lead: 0.85, range: 42 }, sniper: { cone: 2, turn: 1, onTurn: 5, lead: 0.7, range: 70 }, bomber: { cone: 4, turn: 1.5, onTurn: 5, lead: 0.5, range: 40 }, rudolf: { cone: 4.5, turn: 2.5, onTurn: 8, lead: 0.85, range: 30 } },
  fine: { assault: { cone: 1.5, turn: 0.8, onTurn: 4, lead: 0.6, range: 32 }, sniper: { cone: 0.8, turn: 0.4, onTurn: 3, lead: 0.5, range: 60 }, bomber: { cone: 1.5, turn: 0.6, onTurn: 3, lead: 0.35, range: 32 }, rudolf: { cone: 1.5, turn: 0.8, onTurn: 4, lead: 0.6, range: 25 } } };
const DEG = Math.PI / 180;
function assistTarget(me, P, from, dir, A) {
  if (P.c && !P.c.gone && Math.hypot(P.c.x - me.x, P.c.z - me.z) < A.range) return { o: P.c, y: P.y, on: true };
  let best = null, bd = A.cone * DEG;
  for (const o of chars.concat(thieves)) { if (o.team === me.team || o.down > 0 || o.gone) continue;
    const ty = 1.15 + (o.cls && o.cls.key === 'rudolf' ? 0.85 : 0) + (o.y || 0), to = new THREE.Vector3(o.x, ty, o.z).sub(from), dd = to.length(); if (dd > A.range || dd < 1) continue;
    const a = to.normalize().angleTo(dir); if (a < bd && !wallBetween(from, o.x, ty, o.z)) { bd = a; best = { o, y: ty }; } }
  return best;
}
function wallBetween(from, x, y, z) { const dx = x - from.x, dy = y - from.y, dz = z - from.z, d = Math.hypot(dx, dy, dz); for (let t = 0.8; t < d - 0.6; t += 0.5) if (solidAt(from.x + dx * t / d, from.z + dz * t / d, 0.02, from.y + dy * t / d)) return true; return false; }
// phone aim slowdown: while the crosshair passes over an enemy the drag turns the view more slowly, so a small thumb move stays on target.
// A fast swipe is never slowed (turning away to another enemy stays easy). Worked out once per frame.
const FRIC_MIN = { assault: 0.55, sniper: 0.55, bomber: 0.7, rudolf: 0.8 };
let fricFrame = -1, fricVal = 1;
function lookFric(me, dx, dy) {
  if (!COARSE || state !== 'play' || Math.hypot(dx, dy) > 24) return 1;
  if (fricFrame === frameNo) return fricVal; fricFrame = frameNo; fricVal = 1;
  const from = camera.position, dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), lo = FRIC_MIN[me.cls.key] || 0.6, v = new THREE.Vector3();
  for (const o of chars.concat(thieves)) { if (o.team === me.team || o.down > 0 || o.gone) continue;
    v.set(o.x - from.x, 1.15 + (o.cls && o.cls.key === 'rudolf' ? 0.85 : 0) + (o.y || 0) - from.y, o.z - from.z); const d = v.length(); if (d > 45 || d < 1.5) continue;
    const zone = clamp(Math.atan(0.55 / d) * 3.2, 2 * DEG, 6 * DEG), a = v.normalize().angleTo(dir); if (a >= zone) continue;
    const t = clamp((a - zone * 0.3) / (zone * 0.7), 0, 1), f = lo + (1 - lo) * t * t * (3 - 2 * t); if (f < fricVal) fricVal = f; }
  return fricVal;
}
// average speed of each enemy over about half a second: a santa peeking left-right averages out to ~0 (little lead), a steady runner keeps his
const SMV = new WeakMap();
function trackVel(dt) { const k = Math.min(1, dt * 2.5); for (const o of chars.concat(thieves)) { let v = SMV.get(o); if (!v) SMV.set(o, v = { x: 0, z: 0 }); v.x += ((o.vx || 0) - v.x) * k; v.z += ((o.vz || 0) - v.z) * k; } }
function throwAssist(me, P, sx, sy, sz, C, g) {
  const A = (COARSE ? ASSIST.coarse : ASSIST.fine)[C.key] || ASSIST.fine.assault, from = new THREE.Vector3(sx, sy, sz), aimDir = new THREE.Vector3(P.x - sx, P.y - sy, P.z - sz).normalize();
  const T = assistTarget(me, P, from, aimDir, A); if (!T) return P;
  const o = T.o; let d = Math.hypot(o.x - sx, o.z - sz), t = d / C.spd; // two passes: the lead changes the distance a little
  const sv = SMV.get(o) || { x: o.vx || 0, z: o.vz || 0 }; let px = o.x, pz = o.z; for (let k = 0; k < 2; k++) { px = o.x + sv.x * t * A.lead; pz = o.z + sv.z * t * A.lead; d = Math.hypot(px - sx, pz - sz); t = d / C.spd; }
  const want = new THREE.Vector3(px - sx, T.y - sy, pz - sz), wd = want.length(); want.normalize();
  const ang = aimDir.angleTo(want); if (ang < 1e-5) return { x: px, y: T.y, z: pz, c: o };
  const k = Math.min(1, ((T.on ? A.onTurn : A.turn) * DEG) / ang), dir = aimDir.clone().lerp(want, k).normalize(); // never turn more than A.turn
  return { x: sx + dir.x * wd, y: sy + dir.y * wd, z: sz + dir.z * wd, c: k >= 1 ? o : P.c };
}
function playerThrow(me) {
  const C = me.cls, g = GRAV * C.g; let P = aimPoint(me);
  const o = camera.position, f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const sx = o.x + f.x * 0.45, sy = o.y + f.y * 0.45 - 0.08, sz = o.z + f.z * 0.45; // spawn just under the eye so the ball runs along the crosshair line
  if (Q.get('aa') !== '0') P = throwAssist(me, P, sx, sy, sz, C, g);
  const d = Math.max(0.3, Math.hypot(P.x - sx, P.z - sz)), t = d / C.spd;
  const v = new THREE.Vector3((P.x - sx) / d * C.spd, (P.y - sy) / t + 0.5 * g * t, (P.z - sz) / d * C.spd);
  pendingSpawn = [sx, sy, sz]; throwSpread(me, v); pendingSpawn = null;
  recoil = 1; const mp = new THREE.Vector3(); muzzle.getWorldPosition(mp); puff(mp, 5, '#ffffff');
}
// velocity that hits target (with lead + gravity) at horizontal speed spd
function leadVel(c, o, spd, err, head) {
  const ty = (o.cls.key === 'rudolf' ? 0.85 : 0) + (o.y || 0) + (head ? 1.58 + rnd(-0.08, 0.08) : 1.2 + rnd(-0.15, 0.25));
  let tx = o.x, tz = o.z, d = Math.hypot(tx - c.x, tz - c.z), t = d / spd;
  const lead = rnd(0.5, 0.75); tx += o.vx * t * lead + rnd(-err, err) * (0.35 + d * 0.05); tz += o.vz * t * lead + rnd(-err, err) * (0.35 + d * 0.05);
  d = Math.hypot(tx - c.x, tz - c.z); t = Math.max(0.05, d / spd);
  const y0 = eyeY(c) - 0.1; const vy = (ty - y0) / t + 0.5 * GRAV * c.cls.g * t;
  return new THREE.Vector3((tx - c.x) / d * spd, vy, (tz - c.z) / d * spd);
}

// ---------- damage / convert ----------
function dmgScale(c) { const mine = teamCount(c.team), other = chars.length - mine, r = (other / START_N[1 - c.team]) / Math.max(0.01, mine / START_N[c.team]); let k = r >= 2.5 ? 0.55 : r >= 1.8 ? 0.68 : r >= 1.3 ? 0.82 : 1; if (mine <= 3) k = Math.min(k, 0.5); return k; }
function damage(c, b, head, amt) {
  if (c.down > 0 || c.prot > 0) return;
  const raw = amt != null ? amt : head ? b.cls.head : b.cls.dmg, dmg = raw * dmgScale(c) * ((b.o.bot || b.o.thief) && isFoe(b.o) ? DIFF().dmg : 1);
  c.takeDamage(dmg); if (c.bot && b.o && b.o !== c) c.ai.hitBy = b.o; c.hurtT = 0; c.flash = 0.12; c.flinch = 0.32; c.flinchS = Math.random() < 0.5 ? -1 : 1; b.o.hitsN++;
  const push = b.v.clone().setY(0).normalize(); c.vx += push.x * 2.5; c.vz += push.z * 2.5;
  puff(b.m.position, head ? 22 : 14, '#ffffff'); { const q = b.m.position; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; emit(q.x, q.y, q.z, Math.cos(a) * 6, rnd(0.5, 2.5), Math.sin(a) * 6, 0.3, '#e8f2ff', 6); } }
  if (head && !b.cls.splash) { b.o.heads++; if (!c.model.ai3d) { c.hatPop = 1.4; c.model.hat.visible = c.model.pom.visible = false; popHat(c, push); } else puff(new THREE.Vector3(c.x, 2.2 + (c.cls.key === 'rudolf' ? 0.7 : 0), c.z), 14, '#ffd23f'); }
  if (!c.bot) { SFX.splatMe(); shake = Math.max(shake, head ? 0.35 : 0.2); frost = Math.min(1, frost + (head ? 0.7 : 0.4)); dmgDirs.push({ a: Math.atan2(-push.x, -push.z), t: 1 }); }
  else SFX.hitOther(c, head);
  if (b.o === chars[0]) { hitMark = 0.22; hitHead = head && !b.cls.splash; SFX.hitMark(hitHead);
    if (b.cls.key === 'sniper') { // sniper hit: brief slow-motion, heavy thud, big burst, distance callout
      hitStop = head ? 0.14 : 0.09; snipeTxt = `${head ? '헤드샷' : '명중'} ${Math.round(Math.hypot(c.x - b.o.x, c.z - b.o.z))}m`; snipeT = 1.1; c.vx += push.x * 4; c.vz += push.z * 4;
      puff(b.m.position, 30, '#ffffff'); play('bomb', { vol: 0.22, rate: 1.7 }); play(head ? 'head' : 'hit', { vol: 0.5, rate: 0.75 }); shake = Math.max(shake, 0.12); } }
  if (c.hp <= 0) knockDown(c, b.o, head);
}
function explode(b, direct) {
  const p = b.m.position; puff(p, 40, '#ffffff'); puff(p, 12, '#cfe0ff'); SFX.bomb(p.x, p.z);
  const me = chars[0]; const dm = Math.hypot(me.x - p.x, me.z - p.z); if (dm < 9) shake = Math.max(shake, 0.25 * (1 - dm / 9));
  for (const c of chars) { if (c.team === b.team || c === direct || c.down > 0) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < b.cls.splash && p.y < 2.6) damage(c, b, false, b.cls.dmg + (b.cls.edge - b.cls.dmg) * (d / b.cls.splash)); }
  for (const th of thieves) { if (th === direct || th.gone) continue; const d = Math.hypot(th.x - p.x, th.z - p.z); if (d < b.cls.splash && p.y < 2.6) hitThief(th, b, false, b.cls.dmg + (b.cls.edge - b.cls.dmg) * (d / b.cls.splash)); }
}
function popHat(c, push) { const m = new THREE.Mesh(HAT_GEO, COAT_MAT[c.team]); m.position.set(c.x, c.model.body.position.y + (c.model.ai3d ? 0.2 : 0), c.z); scene.add(m); parts.push({ m, v: new THREE.Vector3(push.x * 3 + rnd(-1, 1), 6, push.z * 3 + rnd(-1, 1)), t: 1.3, spin: 9, keep: true }); }
// my knock-down gets its own reward: gold X marker, a bell that climbs with a streak, and 처치! / 더블! / 트리플! (weak thieves get a lighter one)
const STREAK = ['처치!', '더블!', '트리플!', '쿼드라!', '산타 폭풍!'];
function killConfirm(head, light) {
  kStreakN = kStreakT > 0 ? kStreakN + 1 : 1; kStreakT = 3; const n = Math.min(kStreakN, STREAK.length) - 1;
  killTxt = light ? STREAK[n] : (head ? '🎯 처치!' : '처치!'); killT = light && n === 0 ? 0.55 : 0.9; killBig = !light || n > 0; // santas already get the delayed 더블 전향! banner, so their text stays 처치!
  play('bell', { vol: light ? 0.35 : 0.6, rate: 1.25 + n * 0.12 }); play('down', { vol: light ? 0.45 : 0.75, rate: 1.1 }); if (!light) hitMark = Math.max(hitMark, 0.22);
}
function knockDown(c, by, head) {
  c.knockOut(); c.y = 0; c.vy = 0; c.down = c.bot ? 1.3 : 3; c.falls++; c.downBy = by; SFX.down(c); if (by === chars[0] && c !== by) killConfirm(head, false);
  if (c.bot) { if (c.mound) scene.remove(c.mound); c.mound = new THREE.Mesh(MOUND_GEO, MAT.snow); c.mound.position.set(c.x, 0, c.z); c.mound.scale.setScalar(0.01); scene.add(c.mound); }
  puff(new THREE.Vector3(c.x, 1, c.z), 22, '#ffffff');
  if (!c.bot) { say(`쓰러졌다! ${by.name}의 눈덩이${head ? ' (머리)' : ''} · 3초 뒤 우리 진영에서 다시 일어나요`, 2.2); scoped = zoomed = false; pendingCls = c.cls.key; showPick(); }
}
function finishDown(c) {
  if (c.bot) {
    if (MODE === 'thief') { dropCover(c); const [sx, sz] = spawnPoint(c.team, c.i % 10); c.x = sx; c.z = sz; c.vx = c.vz = 0; c.restore(); c.ammo = c.cls.mag; c.reloadT = 0; c.prot = 3; if (c.mound) { scene.remove(c.mound); c.mound = null; } puff(new THREE.Vector3(c.x, 0.8, c.z), 20, '#ffffff'); return; }
    const by = c.downBy, from = c.team; dropCover(c); c.team = by ? by.team : 1 - c.team; c.restore(); c.ammo = c.cls.mag; c.reloadT = 0; c.prot = 3; c.regroup = 3; c.ai.tgt = null; paintSanta(c);
    if (by) by.conv++;
    if (c.mound) { scene.remove(c.mound); c.mound = null; }
    puff(new THREE.Vector3(c.x, 0.8, c.z), 36, '#ffffff'); ribbons(new THREE.Vector3(c.x, 1.6, c.z), 30, c.team); c.popT = 0.45;
    { const pl = new THREE.Mesh(PILLAR_GEO, PILLAR_MAT[c.team].clone()); pl.position.set(c.x, 0, c.z); addFx(pl, 0.8, FX.pillar); }
    if (by === chars[0]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: plusTex[c.team], transparent: true, depthTest: false })); sp.scale.set(2.6, 0.98, 1); sp.position.set(c.x, 3.2 + (c.cls.key === 'rudolf' ? 0.8 : 0), c.z); sp.renderOrder = 5; addFx(sp, 1.3, FX.plus);
      streak = streakT > 0 ? streak + 1 : 1; streakT = 5; if (streak >= 2) banner(['', '', '더블 전향!', '트리플 전향!', '쿼드라 전향!'][streak] || `${streak}연속 전향!`, TEAM[c.team].css, true); }
    const me = chars[0], mineSide = c.team === me.team;
    SFX.convert(c, by === me);
    addFeed(`<span style="color:${TEAM[by ? by.team : c.team].css}">${by ? by.name : '?'}</span> ❄ → <span style="color:${TEAM[from].css}">${c.name}</span> 전향!`);
    if (by === me) say(`+1 전향! ${c.name}이(가) 우리 편이 됐어요`, 1.5, '#38d9b5');
    else if (!mineSide && teamCount(me.team) <= 4) say(`우리 편이 ${teamCount(me.team)}명 남았어요!`, 1.4);
  } else {
    // single player: I stay on my own village and get back up at our base 3 s later (may pick a new class)
    const by = c.downBy; if (pendingCls && pendingCls !== c.cls.key) setMyClass(pendingCls);
    const [sx, sz] = spawnPoint(c.team, Math.random() * 10 | 0); c.x = sx; c.z = sz; c.vx = c.vz = 0; c.yaw = c.team === 0 ? 0 : Math.PI;
    c.restore(); c.ammo = c.cls.mag; c.reloadT = 0; c.prot = 3; frost = 0; paintSanta(c); paintArms(); $('pick').style.display = 'none';
    ribbons(new THREE.Vector3(c.x, 1.6, c.z), 30, c.team); SFX.convert(c, true); banner('다시 출격!', TEAM[c.team].css, true);
    addFeed(`<span style="color:${by ? TEAM[by.team].css : '#fff'}">${by ? by.name : '?'}</span> ❄ → <span style="color:${TEAM[c.team].css}">나</span> 쓰러짐`);
  }
}

// ---------- particles ----------
const PUFF_GEO = new THREE.SphereGeometry(0.07, 6, 5), RIB_GEO = new THREE.BoxGeometry(0.12, 0.02, 0.05);
const puffMats = {}; const pm = col => puffMats[col] || (puffMats[col] = new THREE.MeshBasicMaterial({ color: col, transparent: true }));
const PN = 3000, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN), pGrav = new Float32Array(PN); let pHead = 0;
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
for (let i = 0; i < PN; i++) pPos[i * 3 + 1] = -50;
const pDot = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'); const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); })();
const pPoints = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.12, map: pDot, vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.05 })); pPoints.frustumCulled = false; scene.add(pPoints);
const tmpC = new THREE.Color();
function emit(x, y, z, vx, vy, vz, life, col, grav = 11) { const i = pHead; pHead = (pHead + 1) % PN; pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z; pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz; pLife[i] = life; pGrav[i] = grav; tmpC.set(col); pCol[i * 3] = tmpC.r; pCol[i * 3 + 1] = tmpC.g; pCol[i * 3 + 2] = tmpC.b; }
function stepParticles(dt) { for (let i = 0; i < PN; i++) { if (pLife[i] <= 0) continue; pLife[i] -= dt; if (pLife[i] <= 0) { pPos[i * 3 + 1] = -50; continue; } pVel[i * 3 + 1] -= pGrav[i] * dt; pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; if (pPos[i * 3 + 1] < 0.05) { pPos[i * 3 + 1] = 0.05; pVel[i * 3] *= 0.5; pVel[i * 3 + 1] = 0; pVel[i * 3 + 2] *= 0.5; } } pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true; }
function puff(pos, n, col = '#ffffff') { for (let i = 0; i < n; i++) emit(pos.x, pos.y, pos.z, rnd(-3.5, 3.5), rnd(1, 5), rnd(-3.5, 3.5), rnd(0.35, 0.7), col); }
function ribbons(pos, n, team) { const cols = [TEAM[team].glow, '#fff4c8', '#f0b429']; for (let i = 0; i < n; i++) emit(pos.x, pos.y, pos.z, rnd(-4, 4), rnd(3, 7), rnd(-4, 4), rnd(0.8, 1.3), cols[i % 3], 7); }
function puffOld(pos, n, col = '#ffffff') { for (let i = 0; i < n && parts.length < 500; i++) { const m = new THREE.Mesh(PUFF_GEO, pm(col).clone()); m.position.copy(pos); scene.add(m); parts.push({ m, v: new THREE.Vector3(rnd(-3.5, 3.5), rnd(1, 5), rnd(-3.5, 3.5)), t: rnd(0.35, 0.7) }); } }
function ribbonsOld(pos, n, team) { const cols = [TEAM[team].glow, '#fff4c8', '#f0b429']; for (let i = 0; i < n && parts.length < 500; i++) { const m = new THREE.Mesh(RIB_GEO, pm(cols[i % 3]).clone()); m.position.copy(pos); scene.add(m); parts.push({ m, v: new THREE.Vector3(rnd(-4, 4), rnd(3, 7), rnd(-4, 4)), t: rnd(0.8, 1.3), spin: rnd(5, 15) }); } }

// ---------- AI ----------
// ---------- bot brains ----------
// Difficulty switches tactics on, it does not just raise numbers. Our village's bots always think at 'normal'.
//  peek: shoot from behind a wall and duck back · dodge: sidestep / jump incoming snowballs · retreat: pull back hurt, return healed
//  flank: one attacker circles round while others pin the target · focus: gang up on weak targets · role: each class plays its part
//  react: turn on whoever hit you, even unseen · stance: push when ahead, hold when behind · read: hunt the player's favourite spots
const TACTICS = {
  old: { peek: 0, role: 0, dodge: 0, retreat: 0, flank: 0, focus: 0, react: 0, stance: 0, read: 0, think: 1 },
  easy: { peek: 1, role: 1, dodge: 0, retreat: 0, flank: 0, focus: 0, react: 0, stance: 0, read: 0, think: 1.35 },
  normal: { peek: 1, role: 1, dodge: 0.45, retreat: 1, flank: 1, focus: 1, react: 0, stance: 0, read: 0, think: 1 },
  hard: { peek: 1, role: 1, dodge: 0.8, retreat: 1, flank: 1, focus: 1, react: 1, stance: 1, read: 1, think: 0.6 } };
let TEAM_TAC = [TACTICS.normal, TACTICS.normal], STANCE = [0, 0], squadT = 0;
const tac = c => TEAM_TAC[c.team] || TACTICS.normal;
const ROLE = { assault: { pref: 1, relocate: 0 }, sniper: { pref: 1.2, relocate: 3 }, bomber: { pref: 0.85, relocate: 0, lob: 1 }, rudolf: { pref: 1, relocate: 0, flanker: 1 } };
// where the player likes to stand still (for 'read')
const HABIT = { pts: [], t: 0, spot: null };
function habitTick(dt) { const me = chars[0]; HABIT.t += dt; if (HABIT.t < 0.5 || !me || me.down > 0) return; HABIT.t = 0;
  if (Math.hypot(me.vx, me.vz) < 1.2) { HABIT.pts.push([me.x, me.z]); if (HABIT.pts.length > 40) HABIT.pts.shift(); }
  let best = null, bn = 3; for (const p of HABIT.pts) { let n = 0; for (const q of HABIT.pts) if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 5) n++; if (n > bn) { bn = n; best = p; } } HABIT.spot = best; }
function crowdAt(o, team) { let n = 0; for (const q of chars) if (q !== o && q.team === o.team && q.down <= 0 && Math.abs(q.x - o.x) + Math.abs(q.z - o.z) < 4.5) n++; return n; }
function incomingBall(c) { // a snowball that will pass within ~1 m in the next 0.7 s
  for (const b of balls) { if (b.dead || b.team === c.team || b.o === c) continue; const p = b.m.position, vx = b.v.x, vz = b.v.z, v2 = vx * vx + vz * vz; if (v2 < 1) continue;
    const rx = c.x - p.x, rz = c.z - p.z; if (rx * rx + rz * rz > 400) continue; const t = (rx * vx + rz * vz) / v2; if (t < 0 || t > 0.7) continue;
    const cx = p.x + vx * t - c.x, cz = p.z + vz * t - c.z; if (cx * cx + cz * cz < 1.2) return b; }
  return null; }
function think(c) {
  const ai = c.ai, C = c.cls, me = chars[0], T = tac(c);
  const hitBy = T.react && c.hurtT < 2.5 && ai.hitBy && ai.hitBy.down <= 0 && !ai.hitBy.gone && ai.hitBy.team !== c.team ? ai.hitBy : null;
  let best = null, bv = -1e9;
  for (const o of chars) { if (o.team === c.team || o.down > 0) continue; const d = Math.hypot(o.x - c.x, o.z - c.z); if (d > 48 && o !== hitBy) continue;
    let v = -d + (o.hp < o.cls.hp * 0.4 ? 4 : 0) - (o === me ? 3 : 0);
    v += T.focus ? (o.hp < o.cls.hp * 0.5 ? 7 : 0) + Math.min(o.focus || 0, 2) * 2.5 - Math.max(0, (o.focus || 0) - 3) * 4 : -(o.focus || 0) * 4;
    if (o === hitBy) v += 18;
    if (T.role && ROLE[C.key] && ROLE[C.key].lob) v += crowdAt(o) * 5; // snow bombs go where they are bunched up
    if (v > bv) { bv = v; best = o; } }
  for (const o of thieves) { if (o.gone) continue; const d = Math.hypot(o.x - c.x, o.z - c.z), mine = o.tgt === c.team, def = ai.defend > 0 && mine; if (d > (MODE === 'thief' ? 80 : def ? 90 : 24)) continue;
    const v = -d * (def ? 0.4 : 1) - (o.focus || 0) * 3 + (mine ? 4 : 0) + (def ? 12 : 0) + (mine && o.carry > 0 ? 4 : 0); if (v > bv) { bv = v; best = o; } }
  if (ai.tgt) ai.tgt.focus = Math.max(0, (ai.tgt.focus || 1) - 1);
  ai.tgt = best; if (best) best.focus = (best.focus || 0) + 1;
  const bh = best && best.cls.key === 'rudolf' ? 0.85 : 0;
  ai.see = !best ? 0 : clearShot(c.x, c.z, eyeY(c), best.x, best.z, 1.3 + bh) ? 1 : clearShot(c.x, c.z, eyeY(c), best.x, best.z, 1.62 + bh) ? 2 : 0; // 2 = only the head pokes out
  // dodge: sidestep (and sometimes jump) a snowball about to hit
  if (T.dodge && !((ai.dodgeT || 0) > 0)) { const b = incomingBall(c); if (b && Math.random() < T.dodge) { const n = Math.hypot(b.v.x, b.v.z) || 1, sd = Math.random() < 0.5 ? -1 : 1; ai.dodgeT = 0.38; ai.dodgeX = -b.v.z / n * sd; ai.dodgeZ = b.v.x / n * sd; if (T.read && !(c.y > 0) && Math.random() < 0.35) { c.vy = 5.2; c.y = 0.001; } } }
  // retreat when badly hurt, come back once healed
  if (T.retreat) { if (!ai.retreat && c.hp < C.hp * 0.35 && c.hurtT < 2) { ai.retreat = true; dropCover(c); ai.flankT = 0; } else if (ai.retreat && c.hp > C.hp * 0.8) ai.retreat = false; }
  // nobody in sight: go and look where the player likes to hide
  ai.hunt = T.read && (!best || !ai.see) && HABIT.spot && me.team !== c.team && me.down <= 0 ? HABIT.spot : null;
}
// every 1.5 s each village coordinates: who flanks whom, and whether to push or hold
function squadTick() {
  for (const team of [0, 1]) { const T = TEAM_TAC[team]; if (!T) continue;
    const mine = teamCount(team), other = chars.length - mine, pm = mine / Math.max(1, START_N[team]), po = other / Math.max(1, START_N[1 - team]);
    STANCE[team] = T.stance ? (pm > po * 1.3 ? 1 : pm * 1.3 < po ? -1 : 0) : 0;
    if (!T.flank) continue; const by = new Map();
    for (const c of chars) if (c.bot && c.team === team && c.down <= 0 && c.ai.tgt && !c.ai.tgt.thief && !c.ai.retreat) { const a = by.get(c.ai.tgt) || []; a.push(c); by.set(c.ai.tgt, a); }
    for (const [o, list] of by) { if (list.length < 2 || list.some(c => c.ai.flankT > 0)) continue;
      const f = list.slice().sort((a, b) => ((b.cls.key === 'rudolf') - (a.cls.key === 'rudolf')) || ((a.cls.key === 'sniper') - (b.cls.key === 'sniper')) || (Math.hypot(b.x - o.x, b.z - o.z) - Math.hypot(a.x - o.x, a.z - o.z)))[0];
      if (f.cls.key === 'sniper') continue; f.ai.flankT = rnd(5, 8); f.ai.flankSide = Math.random() < 0.5 ? -1 : 1; dropCover(f); } } }
const cent = [{ x: 0, z: 0 }, { x: 0, z: 0 }];
function pickCover(c, E) {
  const C = c.cls, T = tac(c), R = (T.role && ROLE[C.key]) || ROLE.assault, st = STANCE[c.team], pref = (C.range[0] + C.range[1]) / 2 * R.pref * (st > 0 ? 0.75 : st < 0 ? 1.2 : 1), low = c.hp < C.hp * 0.4 || c.ai.retreat, home = c.team === 0 ? 1 : -1; let best = null, bv = -1e9;
  for (const cp of covers) {
    if (cp.by && cp.by !== c && cp.by.down <= 0 && cp.by.team === c.team) continue;
    if ((E.x - cp.wx) * cp.nx + (E.z - cp.wz) * cp.nz > -0.5) continue; // the wall must be between us and them
    const dE = Math.hypot(cp.x - E.x, cp.z - E.z), dS = Math.hypot(cp.x - c.x, cp.z - c.z); if (dS > 32) continue;
    let v = low ? dE * 0.6 - dS * 0.5 + rnd(0, 3) : -Math.abs(dE - pref) - dS * 0.35 + rnd(0, 4);
    if (cp === c.ai.lastCover) v -= 12; if (st < 0) v -= Math.max(0, -cp.z * home) * 0.4; // holding: stay on our half
    if (v > bv) { bv = v; best = cp; }
  }
  return best;
}
function dropCover(c) { if (c.ai.cover && c.ai.cover.by === c) c.ai.cover.by = null; c.ai.cover = null; }
function botMove(c, dt) {
  const ai = c.ai, C = c.cls, t = ai.tgt, dir = c.team === 0 ? -1 : 1, T = tac(c), me = chars[0];
  if ((ai.dodgeT || 0) > 0) { ai.dodgeT -= dt; return [ai.dodgeX, ai.dodgeZ]; } // sidestep
  let gx, gz;
  const shooter = T.react && c.hurtT < 2.5 && ai.hitBy && ai.hitBy.down <= 0 && !ai.hitBy.gone ? ai.hitBy : null;
  const E = shooter || t || cent[1 - c.team];
  if ((ai.flankT || 0) > 0) ai.flankT -= dt;
  if (ai.defend > 0) ai.defend -= dt;
  if (MODE === 'thief' && !t) { dropCover(c); const a = c.i * 2.4; gx = Math.sin(a) * 15; gz = stores[0].z - 10 - Math.abs(Math.cos(a)) * 16; } // horde: wait on the guard line
  else if (c.regroup > 0) { dropCover(c); gx = c.x * 0.8; gz = c.z - dir * 10; } // just switched sides: run back to the new team
  else if (ai.retreat && !(t && t.thief)) { // hurt: fall back to a safe wall (or toward home) and heal
    if (!ai.cover) { ai.cover = pickCover(c, E); if (ai.cover) ai.cover.by = c; }
    if (ai.cover) { gx = ai.cover.x + ai.cover.nx * 0.5; gz = ai.cover.z + ai.cover.nz * 0.5; } else { gx = c.x * 0.7; gz = -dir * 44; } }
  else if (ai.flankT > 0 && t && !t.thief) { // circle round to the target's side while the others keep it busy
    const d = Math.hypot(t.x - c.x, t.z - c.z) || 1, px = -(t.z - c.z) / d, pz = (t.x - c.x) / d;
    if (d < 9) ai.flankT = 0; const arc = d > 16 ? 11 : 6; gx = t.x + px * ai.flankSide * arc; gz = t.z + pz * ai.flankSide * arc; }
  else if (ai.hunt && !t) { const d = Math.hypot(ai.hunt[0] - c.x, ai.hunt[1] - c.z) || 1; gx = ai.hunt[0] + (-(ai.hunt[1] - c.z) / d) * ai.side * 5; gz = ai.hunt[1] + ((ai.hunt[0] - c.x) / d) * ai.side * 5; } // check the player's favourite spot
  else if (t && t.thief) { dropCover(c); const d = Math.hypot(t.x - c.x, t.z - c.z); if (d > C.range[1] * 0.8 || !ai.see) { gx = t.x; gz = t.z; } else { const px = -(t.z - c.z) / d, pz = (t.x - c.x) / d; gx = c.x + px * ai.side * 3; gz = c.z + pz * ai.side * 3; } } // thieves: run them down
  else if (C.key !== 'rudolf' && E) {
    // take cover behind a low wall, shoot over it, then move up to the next one
    ai.coverT = (ai.coverT || 0) - dt;
    const cv = ai.cover, exposed = cv && (E.x - cv.wx) * cv.nx + (E.z - cv.wz) * cv.nz > 0;
    // no line of sight from this cover for a while -> leave it and push forward (no more standing around)
    if (cv && !ai.see) ai.blind = (ai.blind || 0) + dt * (Math.hypot(cv.x - c.x, cv.z - c.z) < 2 ? 1 : 0.4); else ai.blind = Math.max(0, (ai.blind || 0) - dt * 0.5);
    if (ai.blind > 1.6) { dropCover(c); ai.blind = 0; ai.advT = rnd(1.8, 3); ai.side = Math.random() < 0.5 ? -1 : 1; }
    if (ai.advT > 0) ai.advT -= dt;
    else if (!cv || ai.coverT <= 0 || exposed || (c.hurtT < 0.2 && c.hp < C.hp * 0.4) || (T.role && ROLE[C.key] && ROLE[C.key].relocate && (ai.coverShots || 0) >= ROLE[C.key].relocate)) { ai.lastCover = cv; dropCover(c); ai.coverShots = 0; ai.peekOut = false; ai.cover = pickCover(c, E); if (ai.cover) { ai.cover.by = c; ai.coverT = rnd(4, 9) * (STANCE[c.team] > 0 ? 0.6 : STANCE[c.team] < 0 ? 1.5 : 1); } }
    if (ai.advT > 0) { const d = Math.hypot(E.x - c.x, E.z - c.z) || 1; gx = E.x + (-(E.z - c.z) / d) * ai.side * 6; gz = E.z + ((E.x - c.x) / d) * ai.side * 6; }
    else if (ai.cover) { gx = ai.cover.x; gz = ai.cover.z;
      const cb = ai.cover.cab, here = cabins.find(k => inCabin(c, k));
      if (cb && here !== cb) { const out = (here || cb).door; const tgtDoor = here ? out.in : out.out; if (here) { [gx, gz] = Math.hypot(out.in[0] - c.x, out.in[1] - c.z) > 0.7 ? out.in : out.out; } else { [gx, gz] = Math.hypot(cb.door.out[0] - c.x, cb.door.out[1] - c.z) > 0.9 ? cb.door.out : cb.door.in; } }
      else if (!cb && here) { [gx, gz] = Math.hypot(here.door.in[0] - c.x, here.door.in[1] - c.z) > 0.7 ? here.door.in : here.door.out; } if (T.peek && !cb && (Math.hypot(gx - c.x, gz - c.z) < 1.6 || ai.peekOut)) { ai.peekT = (ai.peekT || 0) - dt; const cv2 = ai.cover, tx = -cv2.nz, tz = cv2.nx;
        if (ai.peekT <= 0) { ai.peekOut = !ai.peekOut; ai.peekT = ai.peekOut ? rnd(0.9, 1.7) : rnd(0.6, 1.3) + Math.max(0, c.reloadT); if (ai.peekOut) ai.peekSide = Math.random() < 0.5 ? -1 : 1; }
        if (ai.peekOut) { gx = cv2.x + tx * ai.peekSide * 1.3 - cv2.nx * 0.1; gz = cv2.z + tz * ai.peekSide * 1.3 - cv2.nz * 0.1; } else { gx = cv2.x + cv2.nx * 0.45; gz = cv2.z + cv2.nz * 0.45; if (C.mag && c.ammo < C.mag) startReload(c); } }
      else if (Math.hypot(gx - c.x, gz - c.z) < 1.2) { ai.peek = (ai.peek || 0) + dt; const tx = -ai.cover.nz, tz = ai.cover.nx, k = Math.sin(ai.peek * 1.3 + c.i) * 0.9; gx += tx * k; gz += tz * k; } }
    else { gx = E.x; gz = E.z; }
  }
  else if (c.hp < C.hp * 0.35 && c.hurtT < 3) { gx = c.x + ai.side * 3; gz = c.z - dir * 6; } // back off
  else if (t) {
    const d = Math.hypot(t.x - c.x, t.z - c.z), [r0, r1] = C.range;
    if (d > r1 * ai.aggro || !ai.see) { gx = C.key === 'rudolf' && d > 12 ? t.x + ai.flank * (T.role ? 0.7 : 0.4) : t.x; gz = t.z; }
    else if (d < r0) { gx = c.x - (t.x - c.x); gz = c.z - (t.z - c.z); }
    else { const px = -(t.z - c.z) / d, pz = (t.x - c.x) / d; gx = c.x + px * ai.side * 4; gz = c.z + pz * ai.side * 4; }
  } else { gx = ai.flank; gz = c.z + dir * 8; }
  if (T.read && t === me && me.cls.scope && gx !== undefined) { const d = Math.hypot(t.x - c.x, t.z - c.z) || 1, w = Math.sin(performance.now() / 380 + c.i * 1.7) * 4; gx += -(t.z - c.z) / d * w; gz += (t.x - c.x) / d * w; } // zigzag in on a sniping player
  ai.strafeT -= dt; if (ai.strafeT <= 0) { ai.strafeT = rnd(1, 2.5); ai.side *= -1; }
  let mx = gx - c.x, mz = gz - c.z; const m = Math.hypot(mx, mz); if (m < 0.35) return [0, 0]; mx /= m; mz /= m; if (m < 1.5) { mx *= m / 1.5; mz *= m / 1.5; }
  // keep apart from teammates
  for (const o of chars) if (o !== c && o.team === c.team) { const dx = c.x - o.x, dz = c.z - o.z, dd = dx * dx + dz * dz; if (dd < 2.2 && dd > 1e-4) { mx += dx / dd * 0.6; mz += dz / dd * 0.6; } }
  const n = Math.hypot(mx, mz), sc = Math.min(1, n); mx = mx / n * sc; mz = mz / n * sc;
  if (solidAt(c.x + mx * 1.3, c.z + mz * 1.3, 0.5)) { for (const a of [0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) { const ca = Math.cos(a * ai.side), sa = Math.sin(a * ai.side), tx = mx * ca - mz * sa, tz = mx * sa + mz * ca; if (!solidAt(c.x + tx * 1.3, c.z + tz * 1.3, 0.5)) { mx = tx; mz = tz; break; } } }
  return [mx, mz];
}
function aimAt(c, x, y, z, spd) { const d = Math.max(0.5, Math.hypot(x - c.x, z - c.z)), t = d / spd, y0 = eyeY(c) - 0.1; return new THREE.Vector3((x - c.x) / d * spd, (y - y0) / t + 0.5 * GRAV * c.cls.g * t, (z - c.z) / d * spd); }
function wallNear(o) { for (const cp of covers) if (!cp.cab && Math.abs(cp.x - o.x) + Math.abs(cp.z - o.z) < 2.2) return cp; return null; }
function botFire(c) {
  const ai = c.ai, T = tac(c);
  if (c.cls.mag && c.ammo < c.cls.mag && (!ai.tgt || !ai.see) && Math.random() < 0.02) startReload(c);
  const t = ai.tgt; if (!t || !canFire(c) || countdown > 0 || c.regroup > 0) return;
  const d = Math.hypot(t.x - c.x, t.z - c.z); if (d > c.cls.range[1] * 1.25) return;
  const me = chars[0], D = isFoe(c) ? DIFF() : DIFFS.normal;
  // snow bomb over the wall someone hides behind
  if (!ai.see) { if (T.role && ROLE[c.cls.key] && ROLE[c.cls.key].lob && !t.thief && d < c.cls.range[1] && Math.random() < 0.5) { const w = wallNear(t); if (w) { const k = 1 / (Math.hypot(c.x - t.x, c.z - t.z) || 1); throwSpread(c, aimAt(c, t.x + (c.x - t.x) * k * 0.6 + rnd(-0.5, 0.5), 1.45, t.z + (c.z - t.z) * k * 0.6 + rnd(-0.5, 0.5), c.cls.spd)); ai.coverShots = (ai.coverShots || 0) + 1; } } return; }
  if (T.peek && ai.cover && !ai.cover.cab && !ai.peekOut && ai.see === 1 && Math.hypot(ai.cover.x - c.x, ai.cover.z - c.z) < 1.8) return; // ducking: wait to pop out
  if (ai.retreat && d > 12) return;
  const err = c.cls.err * D.err * (t === me ? 1.5 : 1.1) * (c.cls.key === 'sniper' ? 1 + d / 40 : 1);
  if (Math.random() > (c.cls.key === 'sniper' ? 0.35 : 0.45) * D.fire * (T.peek && ai.peekOut ? 1.6 : 1)) { c.cd = rnd(0.25, 0.6); return; } // bots hesitate (less when out of cover on purpose)
  throwSpread(c, leadVel(c, t, c.cls.spd, ai.see === 2 ? err * 0.6 : err, ai.see === 2)); if (ai.cover) ai.coverShots = (ai.coverShots || 0) + 1;
}

// ---------- invasion mode: Frost Snatcher thieves raid both gift warehouses ----------
const THIEF = { key: 'thief', name: '도둑', hp: 100, speed: 6.0, slow: 4.6, sack: 20, rate: 5 };  // horde mobs: weak one by one, dangerous in numbers
const THIEF_CAP = () => COARSE ? 24 : 36; // most thieves on screen at once; the rest wait and come in as reinforcements
const thiefPool = [];
const WAVES = [8, 55, 105, 155, 205, 255], WAVE_N = [18, 28, 38, 50, 64, 80], THIEF_COL = '#b388ff';
const ICE = { key: 'ice', dmg: 20, head: 30, g: 0.8, spd: 24 }, ICE_MAT = M('#d6f2ff', { emissive: '#7fd3ff', emissiveIntensity: 0.6 });
const TS = { reached: 0, rec: 0, dist: [] }; let unitedT = 0, spawnCd = 0, firstBatch = 0, reinfN = 0, thiefSpawned = 0, thieves = [], waveNo = 0, spawnQ = [], robSayT = 0, THIEF3D = null;
try { const gl = await new GLTFLoader().parseAsync(await fetchB64('chars/thief', 2), ''); let mat = null; gl.scene.traverse(o => { if (o.isMesh) mat = o.material; }); const clip = n => gl.animations.find(a => a.name.startsWith(n)); gl.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; } }); LOADLOG.ok.push('thief'); THIEF3D = { scene: gl.scene, mat, clips: { idle: clip('Idle'), walk: clip('Walk'), jog: clip('Jog') || clip('Run') } }; } catch (e) { THIEF3D = null; LOADLOG.fail.push('thief:' + String(e && e.message || e).slice(0, 40)); } // AI 3D model once it exists; primitive stand-in until then
const TM = { cloak: M('#6a3ea1'), dark: M('#2a1c3d'), face: M('#1b1428'), eye: M('#ffe14a', { emissive: '#ffd21f', emissiveIntensity: 1.2 }), horn: M('#bfeaff', { emissive: '#7fd3ff', emissiveIntensity: 0.5, roughness: 0.3 }), red: M('#d9463f'), white: M('#fbf6ee'), sack: M('#c9a46a') };
const T_RING = new THREE.MeshBasicMaterial({ color: THIEF_COL, transparent: true, opacity: 0.9, depthWrite: false });
function makeThiefModel() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  if (THIEF3D) { const m = SkeletonUtils.clone(THIEF3D.scene); m.scale.setScalar(2.0); body.add(m); m.traverse(o => { if (o.isMesh) o.castShadow = !noSantaShadow; }); const mixer = new THREE.AnimationMixer(m), act = {}; for (const k in THIEF3D.clips) if (THIEF3D.clips[k]) act[k] = mixer.clipAction(THIEF3D.clips[k]); if (act.idle) act.idle.play();
    const ring = new THREE.Mesh(RING_GEO, T_RING); ring.position.y = 0.05; g.add(ring); scene.add(g); return { g, body, mixer, act, cur: 'idle', ai3d: true, sack: null, legL: DUMMY(), legR: DUMMY() }; }
  const part = (geo, mat, sx, sy, sz, x, y, z, par = body) => { const m = mesh(geo, mat, sx, sy, sz, x, y, z, par, false); m.castShadow = !noSantaShadow; return m; };
  const leg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.58, 0); body.add(p); part(CYLG, TM.dark, 0.12, 0.56, 0.12, 0, -0.28, 0, p); part(SPHG, TM.dark, 0.13, 0.08, 0.18, 0, -0.55, 0.05, p); return p; };
  const legL = leg(-0.15), legR = leg(0.15);
  part(new THREE.CylinderGeometry(0.3, 0.5, 1, 12), TM.cloak, 1, 1, 1, 0, 0.98, 0);                         // cloak
  part(CYLG, TM.red, 0.36, 0.09, 0.36, 0, 1.38, 0); part(CYLG, TM.white, 0.37, 0.05, 0.37, 0, 1.31, 0);       // striped scarf
  part(BOX, TM.red, 0.13, 0.36, 0.05, 0.14, 1.16, 0.33); part(BOX, TM.white, 0.135, 0.07, 0.055, 0.14, 1.1, 0.335);
  part(SPHG, TM.cloak, 0.37, 0.39, 0.37, 0, 1.66, -0.05);                                                       // hood
  part(SPHG, TM.face, 0.27, 0.26, 0.2, 0, 1.6, 0.17);                                                          // shadowed face
  part(SPHG, TM.eye, 0.06, 0.045, 0.03, -0.1, 1.63, 0.35); part(SPHG, TM.eye, 0.06, 0.045, 0.03, 0.1, 1.63, 0.35);
  for (const s of [-1, 1]) { const h = part(CONEG, TM.horn, 0.09, 0.42, 0.09, s * 0.2, 2.05, -0.02); h.rotation.z = -s * 0.45; }  // ice horns
  for (const s of [-1, 1]) { const a = part(CYLG, TM.cloak, 0.09, 0.55, 0.09, s * 0.4, 1.05, 0.05); a.rotation.z = s * 0.35; }
  const sack = new THREE.Group(); sack.position.set(0, 1.15, -0.48); body.add(sack); part(SPHG, TM.sack, 0.42, 0.46, 0.38, 0, 0, 0, sack); part(CYLG, TM.red, 0.1, 0.12, 0.1, 0, 0.45, 0, sack);
  const ring = new THREE.Mesh(RING_GEO, T_RING); ring.position.y = 0.05; g.add(ring);
  scene.add(g); return { g, body, sack, legL, legR };
}
function spawnThief(t) {
  const side = Math.random() < 0.5 ? -1 : 1, st = stores[t], far = Math.random() < 0.55; let x = side * (HALF - 0.5), z = st.z * rnd(-0.7, 0.6);
  if (far) { x = rnd(-42, 42); z = -Math.sign(st.z) * (HALF - 0.5); } // most pour in over the far fence and cross the whole field
  const th = new Fighter({ thief: true, team: -1, cls: THIEF, name: '도둑', x, z, vx: 0, vz: 0, yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2, hp: THIEF.hp * DIFF().hp, down: 0, hurtT: 9, flash: 0, walk: 0, tgt: t, side, mode: 'in', carry: 0, grabT: 0, focus: 0, zig: rnd(0, 6) });
  if (solidAt(th.x, th.z, 0.5)) th.z += st.z > 0 ? -3 : 3;
  th.model = thiefPool.pop() || makeThiefModel(); th.model.g.position.set(th.x, 0, th.z); th.model.body.scale.setScalar(1); scene.add(th.model.g); thieves.push(th); thiefSpawned++;
  puff(new THREE.Vector3(th.x, 0.6, th.z), 8, '#c9a6ff');
}
function startWave() {
  waveNo++; const n = Math.round(WAVE_N[waveNo - 1] * (0.6 + N_A / 30 * 0.6) * DIFF().hp); // waves keep growing; only THIEF_CAP are on the field at once
  for (let k = 0; k < n; k++) spawnQ.push({ t: 0 }); spawnCd = 0; firstBatch = Math.round(THIEF_CAP() * 0.6); reinfN = 0;
  banner(waveNo === WAVES.length ? '🦹 마지막 대침공!' : `🦹 ${waveNo}번째 침공!`, THIEF_COL); play('bell', { vol: 0.5, rate: 0.7 });
  setTimeout(() => state === 'play' && say(`도둑 ${n}명이 몰려와요! 선물 창고를 지켜요`, 2.4, THIEF_COL), 1300);
  addFeed(`<span style="color:${THIEF_COL}">🦹 ${waveNo}번째 침공 · 도둑 ${n}명</span>`);
}
// thieves throw ice balls at santas near them (weak, but a horde adds up)
function thiefThrow(th, c) {
  const y0 = 1.5, d = Math.hypot(c.x - th.x, c.z - th.z), t0 = d / ICE.spd, ty = 1.2 + (c.y || 0) + (c.cls.ride ? 0.85 : 0) + rnd(-0.2, 0.3), e = 0.4 + d * 0.07;
  const tx = c.x + c.vx * t0 * 0.5 + rnd(-e, e), tz = c.z + c.vz * t0 * 0.5 + rnd(-e, e), dd = Math.max(0.5, Math.hypot(tx - th.x, tz - th.z)), tt = dd / ICE.spd;
  const v = new THREE.Vector3((tx - th.x) / dd * ICE.spd, (ty - y0) / tt + 0.5 * GRAV * ICE.g * tt, (tz - th.z) / dd * ICE.spd);
  const m = new THREE.Mesh(BALL_GEO, ICE_MAT); m.position.set(th.x, y0, th.z); scene.add(m);
  balls.push({ m, o: th, team: -1, v, t: 0, near: false, cls: ICE, g: GRAV * ICE.g, mine: false });
  const sp = spatial(th.x, th.z, 25); if (sp.vol > 0.3) play('throw', { vol: 0.22 * sp.vol, pan: sp.pan, rate: 1.25 });
}
function removeThief(th) { if (th.gone) return; th.gone = true; th.down = 99; scene.remove(th.model.g); thiefPool.push(th.model); }
function chaseAway(th, by) {
  const st = stores[th.tgt]; TS.rec += th.carry; TS.dist.push(Math.round(Math.hypot(th.x - st.x, th.z - st.z))); st.taken -= th.carry; showStore(st); removeThief(th);
  puff(new THREE.Vector3(th.x, 1, th.z), 30, '#ffffff'); puff(new THREE.Vector3(th.x, 1.2, th.z), 14, '#c9a6ff');
  { const s = spatial(th.x, th.z, 50); play('boing', { vol: 0.8 * Math.max(s.vol, by === chars[0] ? 0.8 : 0), pan: s.pan }); }
  if (by) by.chased = (by.chased || 0) + 1;
  if (th.carry > 0) { const pl = new THREE.Mesh(PILLAR_GEO, PILLAR_MAT[th.tgt].clone()); pl.position.set(th.x, 0, th.z); addFx(pl, 0.8, FX.pillar); ribbons(new THREE.Vector3(th.x, 1.4, th.z), 24, th.tgt); }
  if (by === chars[0] || th.carry) addFeed(`<span style="color:${by ? TEAM[by.team].css : '#fff'}">${by ? by.name : '?'}</span> ❄ → <span style="color:${THIEF_COL}">🦹 도둑 쫓아냄!</span>${th.carry ? ` 🎁${th.carry}개 되찾음` : ''}`);
  if (by === chars[0]) { banner(th.carry ? `도둑 쫓아냄! 🎁 ${th.carry}개 되찾음` : '도둑 쫓아냄!', THIEF_COL, true); }
}
function hitThief(th, b, head, amt) {
  if (th.gone) return; const raw = amt != null ? amt : head ? b.cls.head : b.cls.dmg; th.takeDamage(raw); th.hurtT = 0; th.flash = 0.12; b.o.hitsN++;
  const push = b.v.clone().setY(0).normalize(); th.vx += push.x * 2; th.vz += push.z * 2; puff(b.m.position, head ? 20 : 12, '#ffffff');
  if (b.o === chars[0]) { hitMark = 0.22; hitHead = head && !b.cls.splash; SFX.hitMark(hitHead); if (b.cls.key === 'sniper') { hitStop = 0.08; snipeTxt = `${head ? '헤드샷' : '명중'} ${Math.round(Math.hypot(th.x - b.o.x, th.z - b.o.z))}m`; snipeT = 1.1; } } else SFX.hitOther(th, head);
  if (head && !b.cls.splash) b.o.heads++;
  if (th.hp <= 0) { if (b.o === chars[0]) killConfirm(head, true); chaseAway(th, b.o); }
}
function stepThieves(dt) {
  if (MODE !== 'thief') return;
  const el = matchLen() - timeLeft;
  for (const w of WAVES) { if (waveNo < WAVES.indexOf(w) + 1 && el >= w - 5 && !stepThieves['warn' + w]) { stepThieves['warn' + w] = 1; banner('도둑 떼가 몰려와요!', THIEF_COL, true); play('bell', { vol: 0.35, rate: 0.6 }); } if (waveNo === WAVES.indexOf(w) && el >= w) startWave(); }
  spawnCd -= dt;
  if (spawnQ.length && spawnCd <= 0 && thieves.length < THIEF_CAP()) { const q = spawnQ.shift(); spawnThief(q.t);
    if (firstBatch > 0) { firstBatch--; spawnCd = 0.3; } else { spawnCd = rnd(0.5, 1.1); reinfN++; if (reinfN % 5 === 1) { addFeed(`<span style="color:${THIEF_COL}">🦹 도둑 지원군이 몰려와요! (남은 ${spawnQ.length + 1}명)</span>`); } } }
  const me = chars[0]; robSayT -= dt;
  for (const th of thieves) {
    if (th.gone) continue; const st = stores[th.tgt]; th.hurtT += dt;
    let gx, gz;
    if (th.mode === 'in') { gx = th.side * 2.5; gz = st.z; if (Math.hypot(gx - th.x, gz - th.z) < 1.1) { th.mode = 'grab'; TS.reached++; } }
    if (th.mode === 'grab') { gx = th.x; gz = th.z; th.grabT += dt; const left = storeMax() - st.taken;
      if (th.grabT >= 1 / THIEF.rate && left > 0) { th.grabT = 0; th.carry++; st.taken++; showStore(st); if (th.carry % 5 === 0) emit(th.x, 1.6, th.z, rnd(-1, 1), 3, rnd(-1, 1), 0.6, '#f0b429', 7); }
      st.robT = 0.5; if (th.carry >= THIEF.sack || left <= 0 || (th.hurtT < 0.15 && th.hp < THIEF.hp * 0.5)) th.mode = 'out';
      if (me.team === th.tgt && robSayT <= 0) { robSayT = 6; say('🦹 우리 선물 창고가 털리고 있어요!', 2, THIEF_COL); } }
    if (th.mode === 'out') { gx = th.x + th.side * 2; gz = Math.sign(st.z) * (HALF + 3); } // grab and jump the back fence
    let mx = gx - th.x, mz = gz - th.z; const m = Math.hypot(mx, mz);
    if (m > 0.2) { mx /= m; mz /= m; { th.zig += dt * 5; const k = Math.sin(th.zig) * (th.hurtT < 1.5 || th.mode === 'out' ? 0.6 : 0.3); const px = -mz, pz = mx; mx += px * k; mz += pz * k; }
      if (solidAt(th.x + mx * 1.3, th.z + mz * 1.3, 0.5)) for (const a of [0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) { const ca = Math.cos(a), sa = Math.sin(a), tx = mx * ca - mz * sa, tz = mx * sa + mz * ca; if (!solidAt(th.x + tx * 1.3, th.z + tz * 1.3, 0.5)) { mx = tx; mz = tz; break; } }
      const n = Math.hypot(mx, mz) || 1; mx /= n; mz /= n; } else mx = mz = 0;
    th.throwT = (th.throwT ?? rnd(1, 3)) - dt;
    if (th.throwT <= 0 && countdown <= 0) { th.throwT = rnd(1.8, 3.4); let tgt = null, bd = 16; for (const c of chars) { if (c.down > 0 || c.prot > 0) continue; const d = Math.hypot(c.x - th.x, c.z - th.z); if (d < bd && clearShot(th.x, th.z, 1.5, c.x, c.z, 1.3)) { bd = d; tgt = c; } } if (tgt && Math.random() < 0.6) thiefThrow(th, tgt); }
    const sp = th.carry > 0 ? THIEF.slow : THIEF.speed; th.vx += (mx * sp - th.vx) * Math.min(1, dt * 6); th.vz += (mz * sp - th.vz) * Math.min(1, dt * 6);
    moveChar(th, clamp(th.x + th.vx * dt, -HALF, HALF), clamp(th.z + th.vz * dt, -HALF, HALF), 0.45, dt);
    if (th.mode === 'out' && (Math.abs(th.x) >= HALF - 0.4 || Math.abs(th.z) >= HALF - 0.4)) { // got away with the gifts
      st.lost += th.carry; removeThief(th); puff(new THREE.Vector3(th.x, 1, th.z), 16, '#c9a6ff');
      if (th.carry) { addFeed(`<span style="color:${THIEF_COL}">🦹 도둑이 ${TEAM[th.tgt].name} 선물 ${th.carry}개를 훔쳐 달아났어요</span>`); if (me.team === th.tgt) say(`선물 ${th.carry}개를 도둑맞았어요…`, 2, THIEF_COL); }
      continue; }
    // pose
    const spd = Math.hypot(th.vx, th.vz); th.walk += spd * dt; if (spd > 0.4) { const ty = Math.atan2(-th.vx, -th.vz); let d = ty - th.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); th.yaw += d * Math.min(1, dt * 8); }
    const md = th.model; md.g.position.set(th.x, 0, th.z); md.g.rotation.y = th.yaw + Math.PI;
    const sw = Math.sin(th.walk * 3.4) * 0.75 * Math.min(1, spd / 3); md.legL.rotation.x = sw; md.legR.rotation.x = -sw;
    if (md.ai3d) { const want = spd < 0.6 ? 'idle' : spd < 4.8 ? 'walk' : 'jog'; animTo(md, md.act[want] ? want : 'idle'); const dd = Math.abs(th.x - me.x) + Math.abs(th.z - me.z), every = dd < 28 ? 1 : dd < 60 ? 2 : 4; th.mixAcc = (th.mixAcc || 0) + dt; if ((frameNo + thiefSpawned + (th.zig * 10 | 0)) % every === 0) { md.mixer.update(th.mixAcc); th.mixAcc = 0; } }
    else { md.body.position.y = Math.abs(Math.sin(th.walk * 3.4)) * 0.08 * Math.min(1, spd / 3); md.body.rotation.x = th.mode === 'grab' ? 0.35 : spd > 1 ? 0.18 : 0; const s = 0.55 + 0.6 * th.carry / THIEF.sack; md.sack.scale.setScalar(s); }
    let bs = 1; if (th.flash > 0) { th.flash -= dt; bs += th.flash * 1.5; } md.body.scale.setScalar(bs);
  }
  thieves = thieves.filter(th => !th.gone);
  for (const st of stores) st.robT -= dt;
}
function giftsNow(t) { if (MODE === 'thief') return t === 0 ? Math.max(0, 1000 - stores[0].taken) : 0; const n0 = teamCount(0), N = Math.max(1, chars.length), n = t === 0 ? n0 : N - n0; return Math.max(0, Math.round(1000 * n / N) - stores[t].taken); }
function clearThieves() { for (const th of thieves) removeThief(th); thieves = []; spawnQ = []; waveNo = 0; unitedT = 0; thiefSpawned = 0; TS.reached = 0; TS.rec = 0; TS.dist = []; for (const w of WAVES) stepThieves['warn' + w] = 0; for (const st of stores) { st.taken = 0; st.lost = 0; st.robT = 0; showStore(st); } }

// ---------- update ----------
function update(dt) {
  const now = performance.now() / 1000;
  // snow
  const cx0 = camera.position.x, cz0 = camera.position.z, p = snowGeo.attributes.position;
  for (let i = 0; i < SNOW_N; i++) { let y = p.getY(i) - dt * 1.5, x = p.getX(i) + Math.sin(y * 0.5 + i) * dt * 0.3, z = p.getZ(i); if (y < 0) y = 18; if (x - cx0 > 30) x -= 60; if (x - cx0 < -30) x += 60; if (z - cz0 > 30) z -= 60; if (z - cz0 < -30) z += 60; p.setXYZ(i, x, y, z); } p.needsUpdate = true;
  stepParticles(dt);
  if (ac) { const me = chars[0]; let heat = 0; if (state === 'play' && me) { for (const b of balls) { const d = Math.hypot(b.m.position.x - me.x, b.m.position.z - me.z); if (d < 40) heat += 1 - d / 40; } }
    loopOn('ambV', state === 'title' ? 0.5 : 0.35); loopOn('ambB', state === 'play' ? clamp(0.08 + heat * 0.04, 0.08, 0.55) : 0);
    loopOn('hoof', state === 'play' && me && me.cls.key === 'rudolf' && me.down <= 0 ? clamp(Math.hypot(me.vx, me.vz) / 8.2, 0, 1) * 0.55 : 0); }
  for (const q of parts) { q.t -= dt; q.v.y -= (q.spin ? 7 : 11) * dt; q.m.position.addScaledVector(q.v, dt); if (q.spin) { q.m.rotation.x += q.spin * dt; q.m.rotation.z += q.spin * 0.7 * dt; } if (q.m.position.y < 0.05) { q.m.position.y = 0.05; q.v.set(0, 0, 0); } if (!q.keep) q.m.material.opacity = Math.min(1, q.t * 2); if (q.t <= 0) scene.remove(q.m); } parts = parts.filter(q => q.t > 0);
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').textContent = ''; }
  for (const f of feed) f.t -= dt; feed = feed.filter(f => f.t > 0);
  stepFx(dt); frameNo++;
  if (state === 'end') endT += dt;
  if (state !== 'play') return;
  if (countdown > 0) { countdown -= dt; say(countdown > 0.5 ? '' + Math.ceil(countdown - 0.5) : '돌격!', 0.3); }
  else { const before = timeLeft; timeLeft -= dt; if (Math.ceil(before) !== Math.ceil(timeLeft) && timeLeft <= 10 && timeLeft > 0) { SFX.tick(); banner('' + Math.ceil(timeLeft), '#c8423b'); } }
  if (countdown <= 0) { // drama: comeback and last one standing
    const n0 = teamCount(0), n1 = chars.length - n0, L = Math.sign(n0 - n1); leadCd -= dt; streakT -= dt; kStreakT -= dt;
    if (L !== 0 && lead !== 0 && L !== lead && leadCd <= 0 && timeLeft > 10) { const t = L > 0 ? 0 : 1; banner(`역전! ${TEAM[t].name} 마을이 앞서요`, TEAM[t].css); play('bell', { vol: 0.35, rate: 1.25 }); leadCd = 8; }
    if (L !== 0) lead = L;
    for (const t of [0, 1]) if (!lastOne[t] && (t === 0 ? n0 : n1) === 1) { lastOne[t] = true; const solo = chars.find(c => c.team === t); banner(solo === chars[0] ? '내가 마지막 1명! 버텨요!' : `${TEAM[t].name} 마을 마지막 1명!`, TEAM[t].css); play('bell', { vol: 0.35, rate: 0.9 }); }
  }
  if (rulesT > 0) { rulesT -= dt; if (rulesT <= 0) $('rules').classList.add('small'); }
  const me = chars[0];
  // player fire
  trackVel(dt);
  if (fireHeld && canFire(me) && countdown <= 0) playerThrow(me);
  { const me0 = chars[0], K = KICK[me0 && me0.cls.key] || KICK.assault; recoil = Math.max(0, recoil - dt * K.back); const rl = me0 && me0.reloadT > 0 ? Math.sin(Math.min(1, 1 - me0.reloadT / me0.cls.reload) * Math.PI) : 0, rc = recoil * recoil * (3 - 2 * recoil); gunRig.position.set(0.24, -0.3 - rl * 0.16 - rc * 0.015, -0.58 + rc * K.z); gunRig.rotation.x = rc * K.r - rl * 0.5; }
  if (handBall.userData.t > 0) { handBall.userData.t -= dt; if (handBall.userData.t <= 0) handBall.visible = true; }
  if (scoped !== hiRes) { hiRes = scoped; renderer.setPixelRatio(hiRes ? Math.min(window.devicePixelRatio || 1, quality === 2 ? 2.5 : 1.75) : baseRatio); resize(); } // lens view: render sharper while looking far
  scopeT += ((scoped ? 1 : 0) - scopeT) * Math.min(1, dt * 12); zoomT += ((zoomed ? 1 : 0) - zoomT) * Math.min(1, dt * 12);
  const fov = BASE_FOV - scopeT * 46 - zoomT * 17; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  fpRig.visible = scopeT < 0.5;
  for (const t of [0, 1]) { let x = 0, z = 0, n = 0; for (const c of chars) if (c.team === t) { x += c.x; z += c.z; n++; } if (n) { cent[t].x = x / n; cent[t].z = z / n; } }
  let thinkBudget = 20; rr = (rr + 7) % chars.length;
  for (let ci = 0; ci < chars.length; ci++) { const c = chars[(ci + rr) % chars.length];
    c.cd -= dt; c.prot -= dt; c.hurtT += dt; if (c.reloadT > 0) { c.reloadT -= dt; if (c.reloadT <= 0) { c.ammo = c.cls.mag; if (!c.bot) play('step', { vol: 0.5, rate: 1.4 }); } } if (c.regroup > 0) c.regroup -= dt;
    if (c.down > 0) { c.down -= dt; c.vx *= 0.9; c.vz *= 0.9; if (c.down <= 0) finishDown(c); }
    else if (c.hurtT > 5 && c.hp < c.cls.hp) c.regen(12 * dt);
    let mx = 0, mz = 0;
    if (c.down <= 0) {
      if (c.bot) { c.ai.t -= dt; if (c.ai.t <= 0 && thinkBudget-- > 0) { c.ai.t = rnd(0.25, 0.45) * tac(c).think; think(c); } [mx, mz] = botMove(c, dt); botFire(c);
        const t = c.ai.tgt; if (t && c.ai.see) { const ty = Math.atan2(-(t.x - c.x), -(t.z - c.z)); let d = ty - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 7); }
        else if (Math.hypot(c.vx, c.vz) > 0.5) { const ty = Math.atan2(-c.vx, -c.vz); let d = ty - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 7); } }
      else {
        let f = 0, s = 0;
        if (joy) { const dx = joyEl.x - joyEl.ox, dy = joyEl.y - joyEl.oy, d = Math.hypot(dx, dy); if (d > 6) { const k = Math.min(1, d / 55); s = dx / d * k; f = -dy / d * k; } }
        if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1; if (keys.KeyA) s -= 1; if (keys.KeyD) s += 1;
        if (keys.ArrowLeft) c.yaw += 2.2 * dt; if (keys.ArrowRight) c.yaw -= 2.2 * dt;
        const fx_ = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
        mx = fx_ * f + rx * s; mz = fz * f + rz * s; const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
        jumpReq -= dt; if (jumpReq > 0 && !(c.y > 0) && countdown <= 0) { jumpReq = 0; c.vy = c.cls.key === 'rudolf' ? 6.2 : 5.4; c.y = 0.001; play('step', { vol: 0.5, rate: 0.8 }); }
      }
    }
    if (countdown > 0) mx = mz = 0;
    if (c.y > 0) { c.vy -= 14 * dt; c.y += c.vy * dt; if (c.y <= 0) { c.y = 0; c.vy = 0; if (!c.bot) { land = 1; SFX.step(0.5); } } } // jump arc (about 1 m, 0.8 s)
    const air = c.y > 0 ? 0.3 : 1;
    const speed = c.cls.speed * (c.bot ? 1 : scoped ? 0.45 : zoomed ? 0.8 : 1);
    c.vx += (mx * speed - c.vx) * Math.min(1, dt * 8 * air); c.vz += (mz * speed - c.vz) * Math.min(1, dt * 8 * air);
    const nx = clamp(c.x + c.vx * dt, -HALF, HALF), nz = clamp(c.z + c.vz * dt, -HALF, HALF), r = c.cls.key === 'rudolf' ? 0.7 : 0.45;
    moveChar(c, nx, nz, r, dt);
    // stuck helper for bots
    if (c.bot) { const ai = c.ai; ai.st += dt; if (ai.st > 1.6) { if (Math.hypot(c.x - (ai.px ?? 0), c.z - (ai.pz ?? 0)) < 0.5 && c.down <= 0) { ai.side *= -1; ai.flank = rnd(-25, 25); if (ai.cover && Math.hypot(ai.cover.x - c.x, ai.cover.z - c.z) > 1.5) { dropCover(c); ai.advT = rnd(1, 2); } } ai.st = 0; ai.px = c.x; ai.pz = c.z; } }
    const spd = Math.hypot(c.vx, c.vz), pw = c.walk; c.walk += spd * dt;
    if (!c.bot && spd > 1.5 && Math.floor(pw / (c.cls.key === 'rudolf' ? 2.6 : 1.7)) !== Math.floor(c.walk / (c.cls.key === 'rudolf' ? 2.6 : 1.7))) { if (c.cls.key !== 'rudolf') SFX.step(0.3); }
    // pose
    const md = c.model; md.g.position.set(c.x, c.y || 0, c.z); md.g.rotation.y = c.yaw + Math.PI;
    const sw = Math.sin(c.walk * (c.cls.key === 'rudolf' ? 2.2 : 3)) * 0.6 * Math.min(1, spd / 3);
    md.legL.rotation.x = sw; md.legR.rotation.x = -sw;
    if (c.throwAnim > 0) { c.throwAnim -= dt; } else { md.armR.rotation.x = -sw * 0.6; } md.armL.rotation.x = sw * 0.6; md.armL.rotation.z = -0.25; md.armR.rotation.z = 0.25;
    if (md.deer) md.deer.position.y = Math.abs(Math.sin(c.walk * 2.2)) * 0.12 * Math.min(1, spd / 4);
    if (md.ai3d) { const want = c.down > 0 ? 'death' : c.cls.key === 'rudolf' ? 'idle' : spd < 0.6 ? 'idle' : spd < 4.8 ? 'walk' : 'jog'; animTo(md, want, want === 'death' ? 0.1 : 0.25);
      if (md.act.walk) md.act.walk.timeScale = clamp(spd / 3.2, 0.6, 1.6); if (md.act.jog) md.act.jog.timeScale = clamp(spd / 6, 0.7, 1.4);
      if (c !== me) { const dd = Math.abs(c.x - me.x) + Math.abs(c.z - me.z), every = scoped || dd < 28 ? 1 : dd < 60 ? 2 : 4; c.mixAcc = (c.mixAcc || 0) + dt; if (c.down > 0 || (frameNo + c.i) % every === 0) { md.mixer.update(c.mixAcc); c.mixAcc = 0; holdGun(md, dd, c.down <= 0); } }
      if (c.throwAnim > 0) { c.throwAnim -= dt; md.body.rotation.x = -Math.sin((0.2 - c.throwAnim) / 0.2 * Math.PI) * 0.25; } else md.body.rotation.x = 0; }
    else md.body.rotation.x = c.down > 0 ? -Math.min(1.45, (c.bot ? 1.3 - c.down : 2.6 - c.down) * 5) : 0;
    md.g.visible = c !== me;
    const blink = c.prot > 0 && Math.sin(now * 30) > 0; md.body.visible = !blink;
    let bs = 1; if (c.flash > 0) { c.flash -= dt; bs += c.flash; } if (c.popT > 0) { c.popT -= dt; bs *= 1 + Math.sin(Math.max(0, c.popT) / 0.45 * Math.PI) * 0.28; } md.body.scale.setScalar(bs * (md.body.userData.s0 || 1));
    if (c.flinch > 0 && c.down <= 0) { c.flinch -= dt; const fk = Math.sin(Math.max(0, c.flinch) / 0.32 * Math.PI); md.body.rotation.x -= fk * 0.32; md.body.rotation.z = fk * 0.18 * c.flinchS; } else md.body.rotation.z = 0;
    if (c.mound && c.down > 0) { const k = clamp(1 - (c.down - 0.25) / 1.0, 0, 1), e = 1 - (1 - k) * (1 - k); c.mound.scale.set(1.1 * e + 0.01, 0.95 * e + 0.01, 1.25 * e + 0.01); c.mound.position.set(c.x, 0, c.z); }
    if (c.hatPop > 0) { c.hatPop -= dt; if (c.hatPop <= 0) md.hat.visible = md.pom.visible = true; }
  }
  stepThieves(dt); habitTick(dt); squadT -= dt; if (squadT <= 0) { squadT = 1.5; squadTick(); }
  // balls
  const camPos = camera.position;
  for (const b of balls) {
    b.t += dt; const bp = b.m.position; const sub = Math.max(1, Math.ceil(b.v.length() * dt / 0.3)), sdt = dt / sub;
    for (let k = 0; k < sub && !b.dead; k++) {
      b.v.y -= b.g * sdt; bp.addScaledVector(b.v, sdt);
      if (bp.y < 0.08 || b.t > 4 || Math.abs(bp.x) > 75 || Math.abs(bp.z) > 75) { b.dead = true; if (b.cls.splash) explode(b); else puff(bp, 6); break; }
      if (solidAt(bp.x, bp.z, 0.1, bp.y)) { b.dead = true; if (b.cls.splash) explode(b); else { puff(bp, 10); SFX.thudWall(bp.x, bp.z); } break; }
      if (b.cls.fuse && b.t > 0.08) { let near = false; for (const c of b.cls.fuse ? chars : []) { if (c.team === b.team || c.down > 0) continue; if (Math.hypot(bp.x - c.x, bp.z - c.z) < b.cls.fuse && bp.y < 2.4 + (c.y || 0) + (c.cls.key === 'rudolf' ? 0.85 : 0)) { near = true; break; } } if (!near) for (const th of thieves) if (!th.gone && Math.hypot(bp.x - th.x, bp.z - th.z) < b.cls.fuse && bp.y < 2.4) { near = true; break; } if (near) { b.dead = true; explode(b); break; } }
      const hr = b.mine ? (COARSE ? 0.6 : 0.55) : 0.5, hh = 0.36;
      for (const c of chars) { if (c.team === b.team || c.down > 0) continue;
        const by = (c.cls.key === 'rudolf' ? 0.85 : 0) + (c.y || 0), hd = Math.hypot(bp.x - c.x, bp.z - c.z);
        if (hd > 1.3) continue;
        const dh = Math.hypot(hd, bp.y - (1.55 + by));
        if (dh < hh) { b.dead = true; damage(c, b, true); if (b.cls.splash) explode(b, c); break; }
        if (bp.y > 0.1 + by && bp.y < 1.4 + by && hd < hr) { b.dead = true; damage(c, b, false); if (b.cls.splash) explode(b, c); break; }
        if (by && bp.y > 0.2 && bp.y < 1.5 && hd < 0.85) { b.dead = true; damage(c, b, false); if (b.cls.splash) explode(b, c); break; } // the reindeer is a big target
      }
      if (!b.dead && !b.o.thief) for (const th of thieves) { if (th.gone) continue; const hd = Math.hypot(bp.x - th.x, bp.z - th.z); if (hd > 1.3) continue;
        if (Math.hypot(hd, bp.y - 1.6) < hh) { b.dead = true; hitThief(th, b, true); if (b.cls.splash) explode(b, th); break; }
        if (bp.y > 0.1 && bp.y < 1.45 && hd < hr) { b.dead = true; hitThief(th, b, false); if (b.cls.splash) explode(b, th); break; } }
    }
    if (b.dead) continue;
    b.tr = (b.tr || 0) - dt; if (b.tr <= 0) { b.tr = 0.03; emit(bp.x, bp.y, bp.z, 0, -0.2, 0, 0.2, b.team < 0 ? '#bfe8ff' : TEAM[b.team].glow, 0); }
    if (!b.dead && b.team !== me.team && !b.near && me.down <= 0) { const dx = bp.x - camPos.x, dy = bp.y - camPos.y, dz = bp.z - camPos.z, d = Math.hypot(dx, dy, dz); if (d < 1.6) { b.near = true; const rx = Math.cos(me.yaw), rz = -Math.sin(me.yaw); SFX.whoosh(clamp((dx * rx + dz * rz) / Math.max(d, 0.3), -1, 1)); } }
  }
  balls = balls.filter(b => { if (b.dead) scene.remove(b.m); return !b.dead; });
  for (const d of dmgDirs) d.t -= dt * 0.8; dmgDirs = dmgDirs.filter(d => d.t > 0);
  frost = Math.max(0, frost - dt * 0.35);
  if (shake > 0) shake -= dt;
  // end conditions
  const meAlone = me.down > 0 && teamCount(me.team) === 1; let nr = teamCount(0), nb = chars.length - nr; if (meAlone) { if (me.team === 0) nr = 0; else nb = 0; } // I count only while I'm standing as the last one
  if (MODE === 'thief' && (nb === 0 || nr === 0) && timeLeft > 0) { if (!unitedT) { unitedT = 1; banner('모든 산타가 한 마을! 도둑 떼를 막아요', TEAM[nr ? 0 : 1].css); } } // invasion mode always runs the full 5 minutes
  else if (nb === 0 || nr === 0 || timeLeft <= 0) finish(nr, nb);
}
function finish(nr, nb) {
  for (const th of thieves) { stores[th.tgt].taken -= th.carry; th.carry = 0; }
  const TH = MODE === 'thief', gR = TH ? giftsNow(0) : Math.round(1000 * nr / (nr + nb)), gB = TH ? giftsNow(1) : 1000 - gR, stolen = TH ? stores[0].lost + stores[1].lost : 0;
  for (const th of thieves) removeThief(th); thieves = []; spawnQ = [];
  const me = chars[0], win = TH ? (gR === gB ? -1 : gR > gB ? 0 : 1) : nr === nb ? -1 : nr > nb ? 0 : 1, gr = gR;
  state = 'end'; endT = 0; scoped = zoomed = false; try { document.exitPointerLock(); } catch (er) {} $('lockhint').style.display = 'none'; if (!TH) SFX.end(win >= 0 && win === me.team); music.volume = 0.08; $('hud').style.display = 'none';
  const isNew = me.conv > best.conv || me.heads > best.heads; best = { conv: Math.max(best.conv, me.conv), heads: Math.max(best.heads, me.heads) }; store.set('sw_best', best);
  const top = chars.filter(c => c.conv > 0).sort((a, b) => b.conv - a.conv).slice(0, 3);
  const acc = me.shots ? Math.round(me.hitsN / me.shots * 100) : 0;
  const mine = win === me.team ? '나는 이긴 편! ' : win < 0 ? '' : '아쉽게 진 편… ';
  const wcol = win < 0 ? '#c9d3e0' : TEAM[win].css;
  $('card').innerHTML = `<div class="eyebrow">${TH ? '도둑 침공' : MODE === 'sniper' ? '저격전' : '클래식'} · 경기 종료</div><h1 class="res-title" style="color:${wcol};text-shadow:0 0 22px ${wcol}66">${win < 0 ? '무승부' : TEAM[win].name + ' 마을 승리!'}</h1>` +
    `<p>${mine}나는 <b style="color:${TEAM[me.team].css}">${TEAM[me.team].name} 마을</b> 산타${TH ? ' · 끝날 때 인원만큼 선물을 나누고 도둑맞은 만큼 빠져요' : ''}</p>` +
    `<div class="vs"><div class="vill r"><div class="nm">빨강 마을</div><div class="g num">🎁 <span id="gcR">0</span></div><div class="s num">생존 ${nr}명</div><div class="stack" id="gsR"></div></div>` +
    `<div class="vsmid">VS<br><span class="num">선물 1000</span>${TH ? `<br><span style="color:${THIEF_COL}">🦹 도난 ${stolen}</span>` : ''}</div>` +
    `<div class="vill b"><div class="nm">파랑 마을</div><div class="g num">🎁 <span id="gcB">0</span></div><div class="s num">생존 ${nb}명</div><div class="stack" id="gsB"></div></div></div>` +
    `<div class="lbl">내 기록${isNew ? ' · <span style="color:var(--gold)">🏅 개인 신기록!</span>' : ` · 최고 전향 ${best.conv} · 헤드샷 ${best.heads}`}</div><div class="stats num">` +
    [['전향', me.conv], ...(TH ? [['도둑 퇴치', me.chased || 0]] : []), ['헤드샷', me.heads], ['명중률', acc + '%'], ['쓰러짐', me.falls]].map(([a, v]) => `<div><b>${v}</b><span>${a}</span></div>`).join('') + `</div>` +
    (top.length ? '<p>전향왕 ' + top.map((c, i) => `${['🥇', '🥈', '🥉'][i]} <b style="color:${TEAM[c.team0].css}">${c.name}</b> ${c.conv}`).join(' · ') + '</p>' : '') +
    (PERF.on ? `<details class="adv" open><summary>📊 성능 기록 <span class="startbtn sub" id="pcopy">복사</span></summary><textarea id="ptxt" readonly>${perfReport()}</textarea></details>` : '') +
    `<div class="resbtns"><div class="playbtn small sub" id="tolobby">🏠 로비</div><div class="playbtn small" id="go">다시 전투 ▶</div></div>`;
  if (TH) { // horde result: how many gifts the village kept
    const kept = gR, grade = kept >= 900 ? 'S' : kept >= 750 ? 'A' : kept >= 550 ? 'B' : 'C', gcol = { S: '#ffc857', A: '#38d9b5', B: '#48a7ff', C: '#ff5263' }[grade], allChased = chars.reduce((a, c) => a + (c.chased || 0), 0);
    const bestH = store.get('sw_besth', 0), newH = kept > bestH; if (newH) store.set('sw_besth', kept);
    $('card').innerHTML = `<div class="eyebrow">도둑 대침공 · 경기 종료</div><h1 class="res-title" style="color:${gcol};text-shadow:0 0 22px ${gcol}66">${grade} 등급 · 선물 ${kept}개 지킴</h1>` +
      `<p>도둑 ${thiefSpawned}명이 몰려왔고 마을 산타들이 ${allChased}명을 쫓아냈어요${newH ? ' · <b style="color:var(--gold)">🏅 최고 기록!</b>' : ` · 최고 ${bestH}개`}</p>` +
      `<div class="vs"><div class="vill r" style="max-width:420px"><div class="nm">지킨 선물</div><div class="g num">🎁 <span id="gcR">0</span> / 1000</div><div class="s num">도둑맞음 ${stolen}</div><div class="stack" id="gsR"></div><span id="gcB" hidden></span><span id="gsB" hidden></span></div></div>` +
      `<div class="lbl">내 기록</div><div class="stats num">` + [['도둑 퇴치', me.chased || 0], ['헤드샷', me.heads], ['명중률', acc + '%'], ['쓰러짐', me.falls]].map(([a, v]) => `<div><b>${v}</b><span>${a}</span></div>`).join('') + `</div>` +
      (PERF.on ? `<details class="adv" open><summary>📊 성능 기록 <span class="startbtn sub" id="pcopy">복사</span></summary><textarea id="ptxt" readonly>${perfReport()}</textarea></details>` : '') +
      `<div class="resbtns"><div class="playbtn small sub" id="tolobby">🏠 로비</div><div class="playbtn small" id="go">다시 전투 ▶</div></div>`;
    SFX.end(kept >= 550); }
  if (PERF.on) { const f = PERF.seg.filter(Boolean); if (f.length) { const last = Math.round(1000 / (f[f.length - 1][0] / f[f.length - 1][1])), now = Date.now(); let h = (store.get('sw_heat', []) || []).filter(x => now - x.t < 20 * 60000); h.push({ t: now, f: last }); store.set('sw_heat', h.slice(-6)); } $('ptxt') && ($('ptxt').value = perfReport()); const g = $('go'); if (g) g.insertAdjacentHTML('beforebegin', perfAdvice()); }
  $('overlay').classList.remove('lb'); $('overlay').style.display = 'flex'; bindPicker(); $('tolobby').addEventListener('pointerdown', e => { e.stopPropagation(); if (endT > 0.5) goLobby(); }); giftShow(gR, gB);
  if (PERF.on) { store.set('sw_perf_last', perfReport()); const pc = $('pcopy'); pc.addEventListener('pointerdown', e => e.stopPropagation()); pc.addEventListener('click', async e => { e.preventDefault(); e.stopPropagation(); const t = $('ptxt'), txt = t.value; let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(txt); ok = true; } } catch (er) {}
    if (!ok) { try { t.removeAttribute('readonly'); t.focus(); t.setSelectionRange(0, txt.length); ok = document.execCommand('copy'); t.setAttribute('readonly', ''); } catch (er) {} }
    pc.textContent = ok ? '복사됨!' : '글 상자를 길게 눌러 복사'; }); }
}
// result: the 1000 gifts fly into two piles (one box = 50 gifts)
function giftShow(gr, gb) {
  const nR = Math.round(gr / 50), nB = Math.round(gb / 50), NB = nR + nB, T = 2200, t0 = performance.now(); let shown = 0; const id = state + t0;
  giftShow.id = id;
  (function tick() { if (giftShow.id !== id || state !== 'end') return; const k = Math.min(1, (performance.now() - t0) / T), e = 1 - Math.pow(1 - k, 2);
    const r = $('gcR'), b = $('gcB'); if (!r) return; r.textContent = Math.round(gr * e); b.textContent = Math.round(gb * e);
    const want = Math.round(NB * e); while (shown < want) { const toR = shown % 2 === 0 ? shown / 2 < nR : (shown - 1) / 2 >= nB; const side = (toR && $('gsR').children.length < nR) || $('gsB').children.length >= nB ? 'gsR' : 'gsB'; const i = document.createElement('i'); i.textContent = '🎁'; $(side).appendChild(i); shown++; if (shown % 3 === 0) play('box', { vol: 0.3, rate: 1.1 + shown * 0.02 }); }
    if (k < 1) requestAnimationFrame(tick); else play('bell', { vol: 0.4 }); })();
}

// ---------- camera & HUD ----------
function updateCamera() {
  const me = chars[0];
  if (!me || state === 'title') { if (BENCH.run || !LOBBY.on) { const t = performance.now() / 8000; camera.position.set(Math.sin(t) * 34, 15, Math.cos(t) * 34); camera.lookAt(0, 1, 0); if (camera.fov !== BASE_FOV) { camera.fov = BASE_FOV; camera.updateProjectionMatrix(); } return; }
    if (!LOBBY.t0) LOBBY.t0 = performance.now(); const k = Math.min(1, (performance.now() - LOBBY.t0) / 1300); const e = k * k * (3 - 2 * k), P = LOBBY.camPos, L = LOBBY.look; camera.position.lerpVectors(LOBBY.from, P, e); camera.lookAt(L.x, L.y, L.z); const f = BASE_FOV + (LOBBY.fov - BASE_FOV) * e; if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } return; }
  const sh = shake > 0 ? shake * 0.15 : 0, spd = Math.hypot(me.vx, me.vz);
  const bob = Math.sin(me.walk * (me.cls.key === 'rudolf' ? 2.2 : 3)) * (me.cls.key === 'rudolf' ? 0.07 : 0.04) * Math.min(1, spd / 3);
  land = Math.max(0, land - 1 / 60 * 5); const landY = -Math.sin(land * Math.PI) * 0.12;
  const downY = me.down > 0 ? -1.1 * Math.min(1, (2.6 - me.down) * 3) : 0;
  camera.position.set(me.x + rnd(-sh, sh), eyeY(me) + (me.y > 0 ? 0 : bob) + downY + landY, me.z + rnd(-sh, sh));
  camera.rotation.set(me.pitch, me.yaw, me.down > 0 ? 0.5 : 0, 'YXZ');
}
let hudKey = '', lastFeed = '', lastHp = -1, giftKey = '';
function updateHud() {
  if (state !== 'play') return;
  const me = chars[0], nr = teamCount(0), nb = MODE === 'thief' ? thieves.length + spawnQ.length : chars.length - nr;
  const tl = Math.max(0, Math.ceil(timeLeft)), key = nr + ',' + nb + ',' + tl + ',' + me.conv + ',' + (me.chased || 0);
  if (key !== hudKey) { hudKey = key; $('nr').textContent = nr; $('nb').textContent = nb; $('time').textContent = Math.floor(tl / 60) + ':' + String(tl % 60).padStart(2, '0'); $('time').classList.toggle('hot', tl <= 20); $('bar').firstChild.style.width = (nr / (nr + nb) * 100) + '%'; $('conv').textContent = MODE === 'thief' ? (me.chased || 0) : me.conv; }
  if (MODE === 'thief') { const el = matchLen() - timeLeft, nx = WAVES.find(w => w > el), robbed = stores[0].robT > 0;
    const gk = giftsNow(0) + ',' + robbed + ',' + waveNo + ',' + (nx ? Math.ceil(nx - el) : -1);
    if (gk !== giftKey) { giftKey = gk; $('gift').innerHTML = `<b style="color:var(--gold)">${robbed ? '🚨' : '🎁'} ${giftsNow(0)}</b><span>웨이브 ${waveNo}/${WAVES.length}${nx ? ` · 다음 ${Math.floor((nx - el) / 60)}:${String(Math.ceil(nx - el) % 60).padStart(2, '0')}` : ' · 마지막'}</span>`; } }
  const fh = feed.map(f => `<div${f.t < 1 ? ' style="opacity:.4"' : ''}>${f.html}</div>`).join(''); if (fh !== lastFeed) { lastFeed = fh; $('feed').innerHTML = fh; }
  const r = Math.round(clamp(me.hp / me.cls.hp, 0, 1) * 50) / 50; if (r === lastHp) return; lastHp = r; const hb = $('hp').firstChild; hb.style.width = r * 100 + '%'; hb.style.background = r < 0.35 ? '#d9463f' : r < 0.65 ? '#f0b429' : '#7fc46b';
}
const projV = new THREE.Vector3();
function drawFx() {
  fxc.clearRect(0, 0, fx.width, fx.height);
  const me = chars[0]; if (state !== 'play' || !me) return;
  const W = fx.width, H = fx.height, cx = W / 2, cy = H / 2;
  // markers over the last few enemies so the end doesn't turn into hide-and-seek
  const foes = chars.filter(c => c.team !== me.team);
  if (foes.length <= 3) for (const o of foes) { projV.set(o.x, 2.7 + (o.cls.key === 'rudolf' ? 0.85 : 0), o.z).project(camera); if (projV.z < 1) { const x = (projV.x * 0.5 + 0.5) * W, y = (-projV.y * 0.5 + 0.5) * H; fxc.fillStyle = TEAM[o.team].css; fxc.strokeStyle = '#fff'; fxc.lineWidth = 3; fxc.beginPath(); fxc.moveTo(x, y + 10); fxc.lineTo(x - 9, y - 6); fxc.lineTo(x + 9, y - 6); fxc.closePath(); fxc.fill(); fxc.stroke(); } }
  for (const o of thieves) { const d = Math.hypot(o.x - me.x, o.z - me.z); if (d > 75) continue; projV.set(o.x, 2.75, o.z).project(camera); if (projV.z < 1 && Math.abs(projV.x) < 1.1 && Math.abs(projV.y) < 1.1) { const x = (projV.x * 0.5 + 0.5) * W, y = (-projV.y * 0.5 + 0.5) * H, r = d < 20 ? 1 : 0.75; fxc.fillStyle = THIEF_COL; fxc.strokeStyle = '#fff'; fxc.lineWidth = 3; fxc.beginPath(); fxc.moveTo(x, y + 10 * r); fxc.lineTo(x - 9 * r, y - 6 * r); fxc.lineTo(x + 9 * r, y - 6 * r); fxc.closePath(); fxc.fill(); fxc.stroke(); if (o.carry > 0) { fxc.font = `900 ${Math.round(14 * r)}px sans-serif`; fxc.textAlign = 'center'; fxc.lineWidth = 3; fxc.strokeStyle = '#3b2a20'; fxc.fillStyle = '#ffd23f'; fxc.strokeText('🎁' + o.carry, x, y - 12 * r); fxc.fillText('🎁' + o.carry, x, y - 12 * r); } } }
  // frost on hit
  if (frost > 0.02) { const g = fxc.createRadialGradient(cx, cy, H * 0.25, cx, cy, H * 0.85); g.addColorStop(0, 'rgba(230,242,255,0)'); g.addColorStop(1, `rgba(230,242,255,${0.85 * frost})`); fxc.fillStyle = g; fxc.fillRect(0, 0, W, H); }
  // damage direction arcs
  for (const d of dmgDirs) { const a = d.a - me.yaw; const ang = -a - Math.PI / 2; fxc.strokeStyle = `rgba(220,50,40,${0.8 * d.t})`; fxc.lineWidth = 10; fxc.beginPath(); fxc.arc(cx, cy, H * 0.22, ang - 0.35, ang + 0.35); fxc.stroke(); }
  // low hp red edge
  const hr = me.hp / me.cls.hp; if (hr < 0.4 && me.down <= 0) { const g = fxc.createRadialGradient(cx, cy, H * 0.3, cx, cy, H * 0.8); g.addColorStop(0, 'rgba(200,30,30,0)'); g.addColorStop(1, `rgba(200,30,30,${(0.4 - hr) * 1.2})`); fxc.fillStyle = g; fxc.fillRect(0, 0, W, H); }
  // scope
  if (me) actHud(me);
  if (scopeT > 0.5) { const R = H * 0.42; fxc.fillStyle = 'rgba(10,14,22,.92)'; fxc.beginPath(); fxc.rect(0, 0, W, H); fxc.arc(cx, cy, R, 0, Math.PI * 2, true); fxc.fill(); fxc.strokeStyle = '#111'; fxc.lineWidth = 6; fxc.beginPath(); fxc.arc(cx, cy, R, 0, 7); fxc.stroke(); fxc.lineWidth = 1.5; fxc.strokeStyle = 'rgba(20,20,20,.85)'; fxc.beginPath(); fxc.moveTo(cx - R, cy); fxc.lineTo(cx - 8, cy); fxc.moveTo(cx + 8, cy); fxc.lineTo(cx + R, cy); fxc.moveTo(cx, cy - R); fxc.lineTo(cx, cy - 8); fxc.moveTo(cx, cy + 8); fxc.lineTo(cx, cy + R); fxc.stroke(); fxc.fillStyle = '#c8423b'; fxc.beginPath(); fxc.arc(cx, cy, 2.5, 0, 7); fxc.fill(); for (let k = 1; k <= 3; k++) { fxc.beginPath(); fxc.moveTo(cx - 6, cy + k * 18); fxc.lineTo(cx + 6, cy + k * 18); fxc.stroke(); } }
  else if (me.down <= 0) { // crosshair with cooldown ring
    fxc.strokeStyle = 'rgba(255,255,255,.9)'; fxc.lineWidth = 2.5; fxc.beginPath(); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { fxc.moveTo(cx + a * 6, cy + b * 6); fxc.lineTo(cx + a * 14, cy + b * 14); } fxc.stroke();
    if (me.reloadT > 0) { fxc.strokeStyle = 'rgba(255,214,90,.95)'; fxc.lineWidth = 4; fxc.beginPath(); fxc.arc(cx, cy, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - me.reloadT / me.cls.reload)); fxc.stroke(); fxc.font = '800 15px sans-serif'; fxc.textAlign = 'center'; fxc.fillStyle = '#fff'; fxc.strokeStyle = '#3b2a20'; fxc.lineWidth = 3; fxc.strokeText('눈 뭉치는 중…', cx, cy + 46); fxc.fillText('눈 뭉치는 중…', cx, cy + 46); }
    else if (me.cd > 0) { fxc.strokeStyle = 'rgba(255,255,255,.6)'; fxc.lineWidth = 3; fxc.beginPath(); fxc.arc(cx, cy, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - me.cd / me.cls.cd)); fxc.stroke(); }
  }
  if (hitMark > 0) { hitMark -= 1 / 60; const age = 0.22 - hitMark, r = 15 * (1 + Math.max(0, 0.06 - age) * 6) + age * 10; fxc.strokeStyle = hitHead ? '#ffd23f' : '#fff'; fxc.lineWidth = hitHead ? 5 : 4; fxc.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { fxc.moveTo(cx + a * r * 0.5, cy + b * r * 0.5); fxc.lineTo(cx + a * r, cy + b * r); } fxc.stroke(); if (hitHead && killT <= 0) { fxc.font = '900 22px sans-serif'; fxc.textAlign = 'center'; fxc.fillStyle = '#ffd23f'; fxc.strokeStyle = '#3b2a20'; fxc.lineWidth = 4; fxc.strokeText('헤드샷!', cx, cy - 34); fxc.fillText('헤드샷!', cx, cy - 34); } }
  if (snipeT > 0) { snipeT -= 1 / 60; const a = Math.min(1, snipeT * 3); fxc.globalAlpha = a; fxc.font = '900 30px sans-serif'; fxc.textAlign = 'center'; fxc.lineWidth = 6; fxc.strokeStyle = '#3b2a20'; fxc.fillStyle = snipeTxt.startsWith('헤드') ? '#ffd23f' : '#ffffff'; const yy = cy + 58 - (1.1 - snipeT) * 18; fxc.strokeText('🎯 ' + snipeTxt, cx, yy); fxc.fillText('🎯 ' + snipeTxt, cx, yy); fxc.globalAlpha = 1; }
  if (killT > 0) { killT -= 1 / 60; const life = killBig ? 0.9 : 0.55, age = life - killT, pop = 1 + Math.max(0, 0.12 - age) * 4, a = Math.min(1, killT * 4);
    fxc.globalAlpha = a; fxc.strokeStyle = '#ffc857'; fxc.lineWidth = 5; const r = 17 * pop; fxc.beginPath(); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { fxc.moveTo(cx + p * r * 0.35, cy + q * r * 0.35); fxc.lineTo(cx + p * r, cy + q * r); } fxc.stroke();
    fxc.font = `900 ${Math.round((killBig ? 30 : 22) * pop)}px sans-serif`; fxc.textAlign = 'center'; fxc.lineWidth = 6; fxc.strokeStyle = '#3b2a20'; fxc.fillStyle = '#ffc857'; const yy = cy - 46 - age * 14; fxc.strokeText(killTxt, cx, yy); fxc.fillText(killTxt, cx, yy); fxc.globalAlpha = 1; }
  if (me.down > 0) { fxc.fillStyle = 'rgba(255,255,255,.35)'; fxc.fillRect(0, 0, W, H); fxc.font = '900 26px sans-serif'; fxc.textAlign = 'center'; fxc.fillStyle = '#3b2a20'; fxc.fillText(`${Math.ceil(me.down)}초 뒤 우리 진영에서 다시 일어나요 · 1~4로 병과 바꾸기`, cx, cy + 60); }
  drawRadar(me);
  if (PERF.on && PERF.ms.length) { const k = PERF.ms.slice(-30), f = Math.round(1000 / (k.reduce((x, y) => x + y, 0) / k.length)); fxc.font = '800 14px sans-serif'; fxc.textAlign = 'left'; fxc.fillStyle = f < 30 ? '#ff6b5e' : f < 50 ? '#ffd23f' : '#9be37a'; fxc.fillText(`${f}fps · 산타 ${chars.length} · 도둑 ${thieves.length}`, 14, fx.height - 96); }
  if (joy) { fxc.globalAlpha = 0.5; fxc.fillStyle = '#fff'; fxc.beginPath(); fxc.arc(joyEl.ox, joyEl.oy, 55, 0, 7); fxc.fill(); fxc.globalAlpha = 0.85; const dx = joyEl.x - joyEl.ox, dy = joyEl.y - joyEl.oy, d = Math.hypot(dx, dy), k = Math.min(1, 55 / Math.max(d, 1)); fxc.beginPath(); fxc.arc(joyEl.ox + dx * k, joyEl.oy + dy * k, 24, 0, 7); fxc.fill(); fxc.globalAlpha = 1; }
}
function drawRadar(me) {
  const R = Math.min(62, fx.height * 0.1), mr = radarAt || (radarAt = $('mute').getBoundingClientRect()), cx = mr.right - R - 2, cy = mr.bottom + 10 + R, S = R / 30;
  fxc.save(); fxc.fillStyle = 'rgba(255,255,255,.22)'; fxc.beginPath(); fxc.arc(cx, cy, R + 1.5, 0, 7); fxc.fill(); fxc.beginPath(); fxc.arc(cx, cy, R, 0, 7); fxc.clip(); fxc.fillStyle = 'rgba(14,24,38,.68)'; fxc.fillRect(cx - R, cy - R, R * 2, R * 2); fxc.strokeStyle = 'rgba(255,255,255,.08)'; fxc.lineWidth = 1; fxc.beginPath(); fxc.arc(cx, cy, R * 0.5, 0, 7); fxc.stroke();
  const ca = Math.cos(-me.yaw), sa = Math.sin(-me.yaw), P = (x, z) => { const dx = x - me.x, dz = z - me.z; return [cx + (dx * ca - dz * sa) * S, cy + (dx * sa + dz * ca) * S]; };
  fxc.fillStyle = 'rgba(255,255,255,.3)'; for (const q of rects) if (q.h < 2) { const [x, y] = P(q.x, q.z); fxc.fillRect(x - 2, y - 2, 4, 4); }
  for (const c of chars) if (c !== me) { if (c.team !== me.team && !(c.hurtT < 2 || Math.hypot(c.x - me.x, c.z - me.z) < 14)) continue; const [x, y] = P(c.x, c.z); fxc.fillStyle = TEAM[c.team].css; fxc.beginPath(); fxc.arc(x, y, c.down > 0 ? 2 : 3.2, 0, 7); fxc.fill(); }
  for (const o of thieves) { const [x, y] = P(o.x, o.z); fxc.fillStyle = THIEF_COL; fxc.strokeStyle = '#fff'; fxc.lineWidth = 1.5; fxc.beginPath(); fxc.arc(x, y, 4, 0, 7); fxc.fill(); fxc.stroke(); }
  if (MODE === 'thief') for (const st of stores) { const [x, y] = P(st.x, st.z); fxc.font = '12px sans-serif'; fxc.textAlign = 'center'; fxc.fillText('🎁', x, y + 4); }
  fxc.restore(); fxc.fillStyle = '#fff'; fxc.beginPath(); fxc.moveTo(cx, cy - 8); fxc.lineTo(cx - 6, cy + 6); fxc.lineTo(cx + 6, cy + 6); fxc.closePath(); fxc.fill();
}

// ---------- title ----------
function perfRow() { return `<div class="cls" style="margin:4px 0"><div data-perf="1" class="${PERF.on ? 'on' : ''}"><b style="font-size:13px">📊 폰 성능 기록 ${PERF.on ? '켜짐' : '꺼짐'}</b></div></div>`; }
// ---------- device check: draw 80 animated 3D santas (a 40 vs 40 battle's load) for ~3 s on the title screen, then recommend a battle size ----------
const BENCH = { run: false, t: 0, ms: [], models: [], res: store.get('sw_bench', null), rec: (store.get('sw_bench', null) || {}).rec || 0 };
function benchText() { return BENCH.run ? '· 기기 점검 중…' : BENCH.res ? `· 이 기기 추천 ${BENCH.rec} vs ${BENCH.rec} (점검 ${BENCH.res.med}fps)` : ''; }
function benchStart() { if (BENCH.run || state !== 'title') return; BENCH.run = true; BENCH.t = 0; BENCH.ms = []; BENCH.w0 = performance.now(); const ks = ['assault', 'sniper', 'bomber', 'rudolf'];
  for (let i = 0; i < 80; i++) { const md = makeSanta(i % 2, ks[i % 4]); md.g.position.set(((i % 10) - 4.5) * 3.2, 0, (Math.floor(i / 10) - 3.5) * 3.2); md.g.rotation.y = rnd(0, 6.28); if (md.act && md.act.walk) animTo(md, 'walk', 0); BENCH.models.push(md); }
  const e = $('benchline'); if (e) e.textContent = benchText(); }
function benchStep(raw) { BENCH.t += raw; for (const md of BENCH.models) if (md.mixer) md.mixer.update(raw); if (BENCH.t > 0.7) BENCH.ms.push(raw * 1000); if (BENCH.t > 3.6 || performance.now() - BENCH.w0 > 6500) benchEnd(true); }
function benchEnd(done) { BENCH.run = false; for (const md of BENCH.models) scene.remove(md.g); BENCH.models = []; if (!done) return;
  const a = BENCH.ms.length ? BENCH.ms.sort((x, y) => x - y) : [200], med = Math.round(1000 / a[a.length >> 1]), p95 = Math.round(1000 / a[Math.floor(a.length * 0.95)]); // too slow to collect frames = a weak device
  const rec = med >= 55 && p95 >= 45 ? 40 : med >= 45 ? 30 : med >= 32 ? 20 : 12; BENCH.res = { med, p95, rec }; BENCH.rec = rec; store.set('sw_bench', BENCH.res);
  if (!store.get('sw_npick', 0) && !Q.get('n')) { N_A = N_E = rec; store.set('sw_na', rec); store.set('sw_ne', rec); }
  syncChips(); document.querySelectorAll('.cls div[data-na],.cls div[data-ne]').forEach(x => { const n = +(x.dataset.na || x.dataset.ne); const bb = x.querySelector('b'); if (bb) bb.textContent = `${n}명${n === rec ? ' ⭐' : ''}`; });
  const e = $('benchline'); if (e) e.textContent = benchText(); if (state === 'title') { LOBBY.t0 = 0; LOBBY.from.copy(camera.position); renderLobby(); } }
// after a match: nudge the battle size up or down from what this phone actually did
function perfAdvice() { if (!PERF.ms.length) return ''; const a = PERF.ms.slice().sort((x, y) => x - y), avg = 1000 / (a.reduce((x, y) => x + y, 0) / a.length), low = 1000 / (a.slice(Math.floor(a.length * 0.99)).reduce((x, y) => x + y, 0) / Math.max(1, a.length - Math.floor(a.length * 0.99)));
  const tot = N_A + (MODE === 'thief' ? 0 : N_E), steps = [24, 40, 60, 80], i = steps.findIndex(v => tot <= v); let tip = '지금 규모가 딱 좋아요';
  if (avg < 45 || low < 22) tip = i > 0 ? `조금 버벅였어요 · 다음엔 전체 ${steps[i - 1]}명 이하(예: ${steps[i - 1] / 2} vs ${steps[i - 1] / 2}) 추천` : '조금 버벅였어요';
  else if (avg >= 57 && low >= 35 && i >= 0 && i < steps.length - 1) tip = `여유 있어요 · 전체 ${steps[i + 1]}명(${steps[i + 1] / 2} vs ${steps[i + 1] / 2})도 괜찮아요`;
  return `<p style="color:var(--mint)">📊 이 판 평균 ${Math.round(avg)}fps · ${tip}</p>`; }
const SIZES = [6, 12, 20, 30, 40];
// highlight current choices; the other village's size and the time are fixed in the horde mode
function syncChips() { const H = MODE === 'thief';
  document.querySelectorAll('.cls div[data-na]').forEach(x => x.classList.toggle('on', +x.dataset.na === N_A)); document.querySelectorAll('.cls div[data-ne]').forEach(x => x.classList.toggle('on', +x.dataset.ne === N_E));
  document.querySelectorAll('.cls div[data-tm]').forEach(x => x.classList.toggle('on', +x.dataset.tm === (H ? 5 : MATCH_MIN))); document.querySelectorAll('.cls div[data-df]').forEach(x => x.classList.toggle('on', x.dataset.df === DIFF_K));
  for (const id of ['nerow', 'tmrow']) { const r = $(id); if (r) { r.style.opacity = H ? '.35' : ''; r.style.pointerEvents = H ? 'none' : ''; } } }
// ---------- lobby: my 3D santa in the middle, my card on the left, mode + big start button on the right; details live in sheets ----------
const LOBBY = { on: false, md: null, cls: null, t: 0, cam: 0, from: new THREE.Vector3(), camPos: new THREE.Vector3(0.15, 1.5, 37.6), look: new THREE.Vector3(0.15, 1.12, 41.6), fov: 40, sheet: null };
const MODE_INFO = { classic: { icon: '❄', name: '클래식', desc: '쓰러뜨린 상대는 우리 편이 돼요' }, sniper: { icon: '🎯', name: '저격전', desc: '모두 저격산타 · 머리는 한 방' }, thief: { icon: '🦹', name: '도둑 대침공', desc: '마을 산타 모두가 도둑 대군을 막아요' } };
const STAT = k => { const c = CLS[k]; return [['체력', c.hp / 220], ['속도', c.speed / 6.4], ['사거리', c.range[1] / 60], ['연사', Math.min(1, 0.33 / c.cd)]]; };
const bars = k => STAT(k).map(([n, v]) => `<div class="bar"><span>${n}</span><i><b style="width:${Math.round(Math.max(0.08, Math.min(1, v)) * 100)}%"></b></i></div>`).join('');
const lobbyCls = () => modeCls(myCls);
function lobbyTick(dt) { if (!LOBBY.on) return; const k = lobbyCls();
  if (LOBBY.cls !== k) { if (LOBBY.md) scene.remove(LOBBY.md.g); LOBBY.md = makeSanta(0, k); LOBBY.cls = k; LOBBY.md.g.position.set(0, 0, 41.6); puff(new THREE.Vector3(0, 1, 41.6), 18, '#ffffff'); }
  const md = LOBBY.md; LOBBY.t += dt; stores[0].sign.visible = false; md.g.rotation.y = Math.PI + Math.sin(LOBBY.t * 0.5) * 0.35; if (md.mixer) { md.mixer.update(dt); holdGun(md, 0, true); } }
function battleSummary() { return MODE === 'thief' ? `우리 ${N_A}명 · 5분 · ${DIFF().name}` : `${N_A} vs ${N_E} · ${MATCH_MIN}분 · ${DIFF().name}`; }
function renderLobby() { const c = CLS[lobbyCls()], mi = MODE_INFO[MODE], best = store.get('sw_best', { conv: 0, heads: 0 }), bh = store.get('sw_besth', 0);
  $('lobby').innerHTML = `<div class="lb-logo"><small>WINTER SNOWBALL WAR</small><b>SANTA <i class="r">SNOW</i> <i class="b">WAR</i></b></div>
  <div class="lb-icons"><div class="ib" data-sheet="help">?</div><div class="ib" data-sheet="gear">⚙</div></div>
  <div class="lb-left"><div class="lb-card"><div class="cap">나의 산타</div><div class="who"><span class="ic">${c.icon}</span><div><b>${c.name}</b><small>${c.desc}</small></div></div><div class="bars">${bars(c.key)}</div>
    <div class="lb-btn" data-sheet="cls" ${MODE === 'sniper' ? 'style="opacity:.45;pointer-events:none"' : ''}>${MODE === 'sniper' ? '저격전은 모두 저격산타' : '병과 변경 ›'}</div></div>
    <div class="lb-card sm"><div class="cap">최고 기록</div><div class="rec num">전향 <b>${best.conv}</b> · 헤드샷 <b>${best.heads}</b>${bh ? ` · 선물 <b>${bh}</b>` : ''}</div></div></div>
  <div class="lb-right"><div class="lb-card mode" data-sheet="mode"><div class="cap">게임 모드</div><div class="mname"><span>${mi.icon}</span>${mi.name}</div><small>${mi.desc}</small><div class="sum num">${battleSummary()}</div><div class="lb-btn">모드 · 전투 설정 ›</div></div>
    <div class="playbtn" id="go">전투 시작 <span>▶</span></div></div>
  <div class="lb-foot" id="benchline">${benchText().replace(/^· /, '')}</div>`;
  document.querySelectorAll('#lobby [data-sheet]').forEach(d => d.addEventListener('pointerdown', e => { e.stopPropagation(); audioInit(); play('pick', { vol: 0.5 }); openSheet(d.dataset.sheet); }));
  $('go').addEventListener('pointerdown', e => { e.stopPropagation(); audioInit(); if (state === 'title') start(); }); }
function showLobby() { $('card').innerHTML = ''; LOBBY.on = true; LOBBY.t0 = 0; LOBBY.from.copy(camera.position); $('overlay').classList.add('lb'); $('overlay').style.display = 'flex'; closeSheet(); renderLobby(); }
// sheets: each one builds its own content (mode + battle, character, settings, help)
const SHEETS = {
  mode: () => `<h3>모드 · 전투 설정</h3><div class="modes">${MODES.map(m => { const i = MODE_INFO[m]; return `<div data-m="${m}" class="mcard${m === MODE ? ' on' : ''}"><span>${i.icon}</span><b>${i.name}</b><small>${i.desc}</small></div>`; }).join('')}</div>
    <div class="lbl">전투 규모 <span style="letter-spacing:0;color:var(--mint)">${benchText()}</span></div>
    <div class="row2"><span class="rl" style="color:var(--red)">우리 편</span><div class="cls">${SIZES.map(n => `<div data-na="${n}"><b class="num">${n}명${BENCH.rec === n ? ' ⭐' : ''}</b></div>`).join('')}</div></div>
    <div class="row2" id="nerow"><span class="rl" style="color:var(--blue)">상대 편</span><div class="cls">${SIZES.map(n => `<div data-ne="${n}"><b class="num">${n}명${BENCH.rec === n ? ' ⭐' : ''}</b></div>`).join('')}</div></div>
    <div class="row2"><span class="rl">시간</span><div class="cls" id="tmrow">${[3, 5, 7, 10].map(m => `<div data-tm="${m}"><b class="num">${m}분</b></div>`).join('')}</div></div>
    <div class="row2"><span class="rl">난이도</span><div class="cls">${Object.entries(DIFFS).map(([k, d]) => `<div data-df="${k}"><b>${d.name}</b><small>${{ easy: '기본 전술만', normal: '엄폐·협공·후퇴', hard: '9가지 전술 · 빠른 판단' }[k]}</small></div>`).join('')}</div></div>`,
  cls: () => `<h3>병과 선택</h3><div class="chars">${Object.values(CLS).map(c => `<div data-k="${c.key}" class="ccard${c.key === myCls ? ' on' : ''}"><span class="ic">${c.icon}</span><b>${c.name}</b><small>${c.desc}</small><div class="bars">${bars(c.key)}</div></div>`).join('')}</div>`,
  gear: () => `<h3>설정</h3><div class="cls" style="margin-bottom:8px"><div data-mute="1" class="${muted ? '' : 'on'}"><b>소리 ${muted ? '꺼짐' : '켜짐'}</b></div></div>${perfRow()}<p class="hint">기기 점검: ${BENCH.res ? `${BENCH.res.med}fps → 추천 ${BENCH.rec} vs ${BENCH.rec}` : '아직 없음'}</p>`,
  help: () => `<h3>조작법</h3><p class="hint" style="font-size:14px!important;line-height:1.8">${COARSE ? '왼쪽 엄지: 이동<br>오른쪽 화면 끌기: 둘러보기<br>던지기 버튼을 누른 채 끌기: 조준하며 던지기<br>점프 · 줌(저격은 렌즈) 버튼' : 'WASD 이동 · 스페이스 점프<br>마우스 조준 · 클릭 던지기 · R 눈 뭉치기<br>오른쪽 클릭: 줌 (저격은 렌즈) · 1~4 쓰러졌을 때 병과 바꾸기'}<br>❄ 쓰러뜨린 상대 산타는 우리 편이 돼요</p>` };
function openSheet(name) { const sh = $('sheet'); LOBBY.sheet = name; sh.innerHTML = `<div class="sh-in">${SHEETS[name]()}<div class="playbtn small" id="shok">확인</div></div>`; sh.style.display = 'flex';
  bindPicker(); const m = $('shok'); m.addEventListener('pointerdown', e => { e.stopPropagation(); play('pick', { vol: 0.4 }); closeSheet(); renderLobby(); });
  sh.querySelectorAll('[data-mute]').forEach(d => d.addEventListener('pointerdown', e => { e.stopPropagation(); $('mute').dispatchEvent(new Event('pointerdown')); openSheet('gear'); }));
  sh.onpointerdown = e => { if (e.target === sh) { closeSheet(); renderLobby(); } }; }
function closeSheet() { const sh = $('sheet'); if (sh) { sh.style.display = 'none'; sh.innerHTML = ''; } LOBBY.sheet = null; }
function goLobby() { for (const c of chars) { scene.remove(c.model.g); if (c.mound) scene.remove(c.mound); } chars = []; clearThieves(); state = 'title'; fpRig.visible = false; $('hud').style.display = 'none'; music.volume = 0.09; showLobby(); }
function classPicker() { return `<div class="lbl">모드</div><div class="cls">${[['classic', '❄ 클래식', '쓰러뜨린 상대는 우리 편'], ['sniper', '🎯 저격전', '모두 저격산타, 머리 한 방'], ['thief', '🦹 도둑 대침공', '5분 · 몰려오는 도둑 대군을 막아요']].map(([k, a, b]) => `<div data-m="${k}" class="${k === MODE ? 'on' : ''}"><b>${a}</b><small>${b}</small></div>`).join('')}</div>` +
  `<div class="lbl">전투 규모 <span id="benchline" style="letter-spacing:0;font-weight:600;color:var(--mint)">${benchText()}</span></div>` +
  `<div class="row2"><span class="rl" style="color:var(--red)">우리 편</span><div class="cls">${SIZES.map(n => `<div data-na="${n}"><b class="num">${n}명${BENCH.rec === n ? ' ⭐' : ''}</b></div>`).join('')}</div></div>` +
  `<div class="row2" id="nerow"><span class="rl" style="color:var(--blue)">상대 편</span><div class="cls">${SIZES.map(n => `<div data-ne="${n}"><b class="num">${n}명${BENCH.rec === n ? ' ⭐' : ''}</b></div>`).join('')}</div></div>` +
  `<div class="row2"><span class="rl">시간</span><div class="cls" id="tmrow">${[3, 5, 7, 10].map(m => `<div data-tm="${m}"><b class="num">${m}분</b></div>`).join('')}</div><span class="rl" style="margin-left:6px">난이도</span><div class="cls">${Object.entries(DIFFS).map(([k, d]) => `<div data-df="${k}"><b>${d.name}</b></div>`).join('')}</div></div>` +
  `<div class="lbl">병과 <span id="clsnote" style="letter-spacing:0;color:var(--gold)">${MODE === 'sniper' ? '· 저격전은 모두 저격산타' : ''}</span></div><div class="cls" id="clsrow" style="${MODE === 'sniper' ? 'opacity:.35;pointer-events:none' : ''}">${Object.values(CLS).map(c => `<div data-k="${c.key}" class="${c.key === myCls ? 'on' : ''}"><span class="ic">${c.icon}</span><b>${c.name}</b><small>${c.desc}</small></div>`).join('')}</div>` +
  `<details class="adv"><summary>고급 설정</summary>${perfRow()}</details>`; }
function bindPerf() {
  document.querySelectorAll('.cls div[data-perf]').forEach(d => d.addEventListener('pointerdown', e => { e.stopPropagation(); PERF.on = !PERF.on; store.set('sw_perf3', PERF.on); d.parentElement.outerHTML = perfRow(); bindPerf(); play('pick', { vol: 0.5 }); }));
}
function bindPicker() {
  bindPerf();
  document.querySelectorAll('.cls div[data-m], .modes [data-m]').forEach(d => d.addEventListener('pointerdown', e => { e.stopPropagation(); MODE = d.dataset.m; store.set('sw_mode2', MODE); { const r = $('clsrow'), n = $('clsnote'), sn = MODE === 'sniper'; if (r) { r.style.opacity = sn ? '.35' : ''; r.style.pointerEvents = sn ? 'none' : ''; } if (n) n.textContent = sn ? '· 저격전은 모두 저격산타' : ''; } document.querySelectorAll('.cls div[data-m], .modes [data-m]').forEach(x => x.classList.toggle('on', x === d)); syncChips(); audioInit(); play('pick', { vol: 0.5 }); }));
  const chip = (sel, fn) => document.querySelectorAll(sel).forEach(d => d.addEventListener('pointerdown', e => { e.stopPropagation(); fn(d.dataset); syncChips(); audioInit(); play('pick', { vol: 0.5 }); }));
  chip('.cls div[data-na]', ds => { N_A = +ds.na; store.set('sw_na', N_A); store.set('sw_npick', 1); }); chip('.cls div[data-ne]', ds => { N_E = +ds.ne; store.set('sw_ne', N_E); store.set('sw_npick', 1); });
  chip('.cls div[data-tm]', ds => { MATCH_MIN = +ds.tm; store.set('sw_min', MATCH_MIN); }); chip('.cls div[data-df]', ds => { DIFF_K = ds.df; store.set('sw_diff', DIFF_K); });
  syncChips();
  document.querySelectorAll('.cls div[data-k], .chars [data-k]').forEach(d => d.addEventListener('pointerdown', e => { e.stopPropagation(); myCls = d.dataset.k; store.set('sw_cls', myCls); document.querySelectorAll('.cls div[data-k], .chars [data-k]').forEach(x => x.classList.toggle('on', x === d)); audioInit(); play('pick', { vol: 0.5 }); }));
  const go = $('go'); if (go && !LOBBY.on) go.addEventListener('pointerdown', e => { e.stopPropagation(); audioInit(); if (state === 'end' && endT > 0.8) start(); });
}
showLobby(); setTimeout(benchStart, 900);

let last = performance.now(), slowT = 0, quality = 2;
function adapt(dt) {
  if (state !== 'play' || countdown > 0) return;
  if (dt > 1 / 40) slowT += dt; else slowT = Math.max(0, slowT - dt * 0.5);
  if (slowT > 2.5 && quality > 0) { quality--; slowT = 0; PERF.qual.push(`${quality}@${Math.round(matchLen() - timeLeft)}s`);
    if (quality === 1) { baseRatio = 1; renderer.setPixelRatio(1); sun.shadow.mapSize.set(1024, 1024); sun.shadow.map && sun.shadow.map.dispose(); sun.shadow.map = null; }
    if (quality === 0) { for (const c of chars) c.model.g.traverse(o => { if (o.isMesh) o.castShadow = false; }); noSantaShadow = true; }
    resize(); }
}
let land = 0, noSantaShadow = COARSE, frameNo = 0, hitStop = 0, snipeTxt = "", snipeT = 0, killT = 0, killTxt = "", killBig = false, kStreakN = 0, kStreakT = 0;
function renderAll() {
  camera.layers.set(0); renderer.autoClear = true; renderer.render(scene, camera);
  if (fpRig.visible) { renderer.autoClear = false; renderer.clearDepth(); const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null; camera.layers.set(1); renderer.render(scene, camera); scene.background = bg; scene.fog = fog; camera.layers.set(0); renderer.autoClear = true; }
}
function frame(t) { const raw = (t - last) / 1000; if (PERF.on && state === 'play' && countdown <= 0 && raw > 0 && raw < 2) { PERF.ms.push(raw * 1000); { const si = Math.floor((matchLen() - timeLeft) / 30), sg = PERF.seg[si] || (PERF.seg[si] = [0, 0]); sg[0] += raw * 1000; sg[1]++; } if (thieves.length) PERF.thMs.push(raw * 1000); PERF.maxTh = Math.max(PERF.maxTh, thieves.length); if (frameNo % 30 === 0) { const i = renderer.info.render; PERF.calls += i.calls; PERF.tris += i.triangles; PERF.samp++; } } let dt = Math.min(0.05, raw); if (hitStop > 0) { hitStop -= dt; dt *= 0.15; } last = t; adapt(raw); if (BENCH.run) benchStep(Math.min(0.1, raw)); try { if (state === 'title') lobbyTick(dt); update(dt); updateCamera(); updateHud(); renderAll(); drawFx(); } catch (e) { console.error(e); window.__err = (window.__err || 0) + 1; window.__lastErr = String(e && e.stack || e); } requestAnimationFrame(frame); }
requestAnimationFrame(frame);
window.__sw = { get state() { return state; }, abTest: (n, D = 20) => { const me = chars[0], r = { shots: 0, hits: 0, onT: 0 }; me.prot = 1e9;
    for (let t = 0; t < n; t++) { for (let k = 0; k < 8; k++) update(1 / 30);
      const cand = chars.concat(thieves).filter(o => o.team !== me.team && !(o.down > 0) && !o.gone && Math.hypot(o.vx, o.vz) > 1.5); if (!cand.length) continue; const o = cand[(Math.random() * cand.length) | 0];
      let ok = false; for (let k = 0; k < 24 && !ok; k++) { const a = Math.random() * 6.283, x = o.x + Math.cos(a) * D, z = o.z + Math.sin(a) * D; if (Math.abs(x) > 60 || Math.abs(z) > 60 || solidAt(x, z, 0.5)) continue; if (wallBetween(new THREE.Vector3(x, 1.6, z), o.x, 1.2, o.z)) continue; me.x = x; me.z = z; ok = true; } if (!ok) continue;
      me.vx = me.vz = 0; const cy0 = 1.6 + (me.cls.key === 'rudolf' ? 0.75 : 0); me.yaw = Math.atan2(-(o.x - me.x), -(o.z - me.z)); me.pitch = 0; updateCamera(); const ty = 1.15 + (o.cls && o.cls.key === 'rudolf' ? 0.85 : 0); me.pitch = Math.atan2(ty - camera.position.y, D); updateCamera(); camera.updateMatrixWorld();
      r.onT += aimPoint(me).c ? 1 : 0; const h0 = me.hitsN; me.cd = 0; me.reloadT = 0; me.ammo = me.cls.mag || 0; playerThrow(me); r.shots++; for (let k = 0; k < 40; k++) update(1 / 30); if (me.hitsN > h0) r.hits++; }
    r.rate = Math.round(r.hits / Math.max(1, r.shots) * 100) + '%'; return r; },
 hudShot: (n) => { killConfirm(false, n > 0); for (let i = 0; i < n; i++) killConfirm(false, true); hitMark = 0.2; hitHead = false; renderer.render(scene, camera); for (let i = 0; i < 4; i++) drawFx(); }, renderLaunch: async (key) => { const sr = 44100, off = new OfflineAudioContext(1, sr * 0.6 | 0, sr), keep = [ac, master, NOISE]; ac = off; master = off.createGain(); master.gain.value = 0.9; master.connect(off.destination); NOISE = null;
    try { (THROW_SND[key] || THROW_SND.assault).go(0.01, 1); } finally { } const buf = await off.startRendering(); [ac, master, NOISE] = keep; const d = buf.getChannelData(0); let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); return { peak: pk, data: Array.from(d, v => Math.round(v * 32767)) }; }, drawOnly: () => { updateCamera(); renderer.render(scene, camera); drawFx(); }, ammoState: (n, rl) => { const me = chars[0]; me.ammo = n; me.reloadT = rl ? me.cls.reload * rl : 0; me.cd = 0; }, throwNow: () => { const me = chars[0]; me.cd = 0; me.reloadT = 0; me.ammo = me.cls.mag || 0; playerThrow(me); }, onTarget: () => { const P = aimPoint(chars[0]); return P.c ? 1 : 0; }, killUI: () => [killT, killTxt, hitMark], place: (x, z, yaw) => { const me = chars[0]; me.x = x; me.z = z; me.yaw = yaw; me.vx = me.vz = 0; me.y = 0; me.vy = 0; me.prot = 999; me.restore(); me.down = 0; return [me.x, me.z]; }, myPos: () => { const me = chars[0]; return [me.x, me.z, me.y || 0, me.vx, me.vz]; }, solid: (x, z) => solidAt(x, z, 0.45), freeAhead: (x, z, yaw, dist) => { for (let d = 0.3; d <= dist; d += 0.3) if (solidAt(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d, 0.45)) return false; return true; }, showcase: (k, anim, x, z, ry, t) => { const md = makeSanta(0, k); md.g.position.set(x, 0, z); md.g.rotation.y = ry; if (anim) animTo(md, anim, 0); md.mixer.update(t || 0.3); scene.updateMatrixWorld(true); holdGun(md, 0, true); scene.updateMatrixWorld(true); return !!md.gun; }, bench: () => ({ run: BENCH.run, t: BENCH.t, n: BENCH.ms.length, res: BENCH.res, models: BENCH.models.length, fn: frameNo }), clsStats: () => { const o = {}; for (const c of chars) { if (!c.bot) continue; const k = c.cls.key; o[k] = o[k] || { n: 0, conv: 0, shots: 0, hits: 0, falls: 0 }; const r = o[k]; r.n++; r.conv += c.conv; r.shots += c.shots; r.hits += c.hitsN; r.falls += c.falls; } return o; }, thief3d: () => !!THIEF3D, thiefSize: () => { if (!thieves[0]) return null; const bb = new THREE.Box3().setFromObject(thieves[0].model.g); return [bb.min.y, bb.max.y, bb.max.x - bb.min.x].map(v => +v.toFixed(2)); }, th: () => ({ TS, sp: thiefSpawned, n: thieves.length, wave: waveNo, taken: stores.map(s => s.taken), lost: stores.map(s => s.lost), g: [giftsNow(0), giftsNow(1)], pos: thieves.map(t => [+t.x.toFixed(1), +t.z.toFixed(1), t.mode, t.carry, t.hp]), defenders: chars.filter(c => c.ai.defend > 0).length, chasing: chars.filter(c => c.ai.tgt && c.ai.tgt.thief).length, chased: chars.reduce((a, c) => a + (c.chased || 0), 0) }), setTime: v => { timeLeft = v; }, mode: m => { MODE = m; }, card: () => $('card').innerText, camY: () => { updateCamera(); return camera.position.y; }, pos: () => chars.slice(1).map(c => [c.x, c.z, c.down > 0, c.ai.see, !!c.ai.cover, c.ai.tgt ? Math.hypot(c.ai.tgt.x - c.x, c.ai.tgt.z - c.z) : -1]), downed: () => { const c = chars.find(c => c.bot && c.down > 0); return c ? [c.x, c.z, c.down, !!c.mound] : null; }, popping: () => { const c = chars.find(c => c.popT > 0); return c ? [c.x, c.z] : null; }, bsph: () => chars.slice(1, 3).map(c => { const s = c.model.skin; s.computeBoundingSphere(); const sc = new THREE.Vector3(); s.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc); const ws = s.boundingSphere.clone().applyMatrix4(s.matrixWorld); return [s.boundingSphere.center.toArray().map(v => +v.toFixed(2)), +s.boundingSphere.radius.toFixed(2), sc.toArray().map(v => +v.toFixed(3)), ws.center.toArray().map(v => +v.toFixed(2)), +ws.radius.toFixed(2), c.x.toFixed(1), c.z.toFixed(1)]; }), start, step: (dt, n = 1) => { for (let i = 0; i < n; i++) update(dt); }, inCab: () => chars.filter(c => cabins.some(k => inCabin(c, k))).length, snd: () => [Object.keys(BUF).length, Object.values(SND_FILES).flat().length, Object.keys(loops)], findCls: k => { const c = chars.find(c => c.bot && c.cls.key === k && c.team === 0); return c ? { x: c.x, z: c.z, yaw: c.yaw } : null; }, dbg: () => chars.filter(c => c.cls.key === 'rudolf').slice(0, 3).map(c => { const md = c.model; let arm = null; md.body.traverse(o => { if (o.isBone && o.name === 'UpperArm_L') arm = o.quaternion.toArray().map(v => +v.toFixed(2)); }); return [c.cls.key, md.cur, md.act.idle && md.act.idle.isRunning(), md.act.idle && md.act.idle.getEffectiveWeight(), arm, md.S.clips.idle && md.S.clips.idle.duration]; }), camAt: null, render: () => { updateCamera(); if (window.__sw.camAt) { const [a, b2, c2, d, e, f] = window.__sw.camAt; camera.position.set(a, b2, c2); camera.lookAt(d, e, f); fpRig.visible = false; } updateHud(); renderAll(); drawFx(); }, counts: () => [teamCount(0), chars.length - teamCount(0)], time: () => timeLeft, me: () => { const m = chars[0]; return { conv: m.conv, heads: m.heads, falls: m.falls, shots: m.shots, hits: m.hitsN, hp: m.hp }; }, botMe: () => { chars[0].bot = true; }, cls: k => { myCls = k; }, yaw: v => { chars[0].yaw += v; }, scope: v => setScope(v), info: () => renderer.info.render, me2: () => { const m = chars[0]; return { x: m.x, z: m.z, down: m.down, vx: m.vx, vz: m.vz, team: m.team, cls: m.cls.key }; }, hitMe: () => { const me = chars[0], o = chars.find(c => c.team !== me.team); me.takeDamage(me.hp - 1); damage(me, { cls: o.cls, o, v: new THREE.Vector3(0, 0, 1), m: { position: new THREE.Vector3(me.x, 1.5, me.z) } }, false); } };
