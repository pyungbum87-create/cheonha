import * as THREE from 'three';
import { SCENE, DIFFICULTY, FEED_BIG } from './config/balance.js';
import { EventBus } from './core/EventBus.js';
import { RodInput } from './core/Input.js';
import { RippleSim } from './render/RippleSim.js';
import { WaterRenderer } from './render/WaterRenderer.js';
import { Room } from './world/Room.js';
import { Bubbles } from './world/Bubbles.js';
import { SurfaceFoam } from './world/SurfaceFoam.js';
import { Rod } from './fishing/Rod.js';
import { FishingLine } from './fishing/Line.js';
import { RigView } from './fishing/RigView.js';
import { BiteAI } from './fishing/BiteAI.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { HUD } from './ui/HUD.js';
import { Store } from './game/Store.js';
import { Game } from './game/Game.js';
import { AmbientLife } from './world/AmbientLife.js';
import { Patrons } from './world/Patrons.js';
import { i18n } from './ui/i18n.js';
import { createCreature } from './creatures/CreatureFactory.js';
import { Stocking } from './game/Stocking.js';
import { Staff } from './world/Staff.js';
import { TankStock } from './game/TankStock.js';
import { Tickets } from './game/Tickets.js';
import { Settlement } from './game/Settlement.js';
import { WaterMotion } from './world/WaterMotion.js';
import { Versus } from './net/Versus.js';
import { LotteryPanel, CollectionPanel, VersusPanel, SettlementPanel, SessionPanel } from './ui/Panels.js';

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const mobile = matchMedia('(pointer:coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a201e);
scene.fog = new THREE.Fog(0x3a403d, 5, 16); // 실내 공기층: 먼 곳일수록 대비가 줄어듦
const camera = new THREE.PerspectiveCamera(mobile ? SCENE.fovMobile : SCENE.fovDesktop, 1, 0.05, 30);
camera.position.set(SCENE.eye.x, SCENE.eye.y, SCENE.eye.z);
const look = new THREE.Vector3(SCENE.lookAt.x, SCENE.lookAt.y, SCENE.lookAt.z);
camera.lookAt(look);

const bus = new EventBus();
const store = new Store();
const loader = new THREE.TextureLoader();
const room = new Room(scene, loader);
if (mobile) SCENE.rippleRegion.res = 256; // 모바일: 파동 계산 격자 절반
const ripple = new RippleSim(renderer, SCENE.rippleRegion);
const water = new WaterRenderer(renderer, scene, camera, SCENE.tank, ripple, SCENE.airstones);
if (mobile) water.reflectScale = 0.35;
const foam = new SurfaceFoam(); water.addSurface(foam.mesh);
const bubbles = new Bubbles(scene, ripple, foam);
water.setTubes(room.tubes.map((m) => m.position), 0.6);
const patrons = new Patrons(scene, room.floorY, camera, {
  spawn: (len, sp = 'prawn') => createCreature(scene, sp, { length: len, lite: true }),
  ripple: (x, z, r, s) => { ripple.drop(x, z, r, s); waterMotion.pulse(x, z, Math.min(0.006, Math.abs(s) * 0.1 + 0.002)); },
  splash: () => audio.farSplash(),
  onCatch: (c) => { stock.take(); hud.feed({ ...c, big: c.weight >= FEED_BIG }); },
});
const rod = new Rod(scene);
const line = new FishingLine();
const waterMotion = new WaterMotion();
line.surfaceH = (x, z, t) => waterMotion.height(x, z, t);
line.currentAt = (x, y, z, t) => waterMotion.current(x, y, z, t);
const rigView = new RigView(scene, line);
const bite = new BiteAI(bus, line);
const life = new AmbientLife(scene, ripple);
const audio = new AudioEngine();
const hud = new HUD(document.body, store);
let fovBase = camera.fov;
const input = new RodInput(canvas, { onZoom: (k) => { fovBase = THREE.MathUtils.clamp(fovBase * k, SCENE.fovMin, SCENE.fovMax); } });

input.onAim = (d) => game.setAim((rod.aim || 0) + d);
const staff = new Staff(scene, room.floorY);
const stock = new TankStock();
const game = new Game({ stock, scene, camera, rod, line, rigView, bite, ripple, bubbles, audio, hud, room, input, bus, store, water, life });
game.tickets = new Tickets(store, hud, audio);
// 포인트 정산: 1시간 50P, 끝나면 정산표
const settlement = new Settlement(store); game.settlement = settlement;
const settlePanel = new SettlementPanel(); hud.wallet = settlement.wallet;
// 시간 고르고 이용료 내기 → 새 판 시작 (가족 대결 중이면 모두 같은 운, 사장 조절 없음 = 공정)
async function startSession(min) {
  const m = versus.state?.match, fair = m?.state === 'run' || m?.state === 'count';
  if (settlement.wallet.balance < settlement.fee(min)) return false;
  store.newRound(); game.clearNet(); game.tickets.sinceT = 0; game.tickets.guaranteed = false;
  if (!(await settlement.begin(min, fair ? { target: m.target ?? -9, fair: true } : {}))) return false;
  hud.refresh(); hud.toast(settlement.free ? i18n.t('stStartedFree').replace('{m}', min) : i18n.t('stStarted').replace('{m}', min).replace('{fee}', settlement.fee(min)));
  if (!store.data.teaseHinted) { store.data.teaseHinted = true; store.save(); setTimeout(() => hud.toast(i18n.t('teaseHint')), 9000); }
  if (store.data.sessComp) setTimeout(() => hud.toast(i18n.t('stComp')), 2200);
  return true;
}
const sessionPanel = new SessionPanel({ settlement, onStart: startSession });
let ending = false, askedOnce = false;
// 가족 대결: ?vs=서버주소&room=방 으로 들어오면 바로 대결 창을 엶
const vsPanel = new VersusPanel();
const versus = new Versus({ store, hud, patrons, panel: vsPanel, settlement }); vsPanel.bind(versus);
game.onCatch = (c) => { stock.take(); versus.sendCatch(c); };
{
  const q = new URLSearchParams(location.search);
  if (q.has('vs') || q.has('room')) { Object.assign(versus.cfg, { server: q.get('vs') ?? versus.cfg.server, room: q.get('room') || versus.cfg.room }); store.save(); vsPanel.open(); }
}
game.waterMotion = waterMotion;
game.setDifficulty(store.data.difficulty in DIFFICULTY ? store.data.difficulty : 'normal');
audio.vol = { ...store.data.vol };

let running = false;
const lottery = new LotteryPanel(store, audio, () => hud.refresh());
const dex = new CollectionPanel(store);
// 옛 저장 형식의 경품(i18n 키) → 경품 id로 옮김
store.data.prizes = store.data.prizes.map((p) => (p.id ? p : { id: ({ przWatermelon: 'watermelon', przDrinks: 'cola', przFruitBox: 'fruitBox', przFree: 'freeHour' })[p.prize], from: p.from, at: p.at }));
hud.bind({
  onStart: () => { audio.start(); running = true; },
  onRebait: () => game.beginRebait(),
  onNet: (open) => game.viewNet(open),
  onDifficulty: (k) => game.setDifficulty(k),
  onBait: (id) => game.setBait(id),
  onDepth: (d) => game.depthStep(d),
  onDepthAuto: (on) => game.depthAuto(on),
  onBaitSize: (sz) => game.setBaitSize(sz),
  onSpot: (id) => game.moveSpot(id),
  onDouble: (on) => game.setDouble(on),
  onAim: (d) => game.setAim((rod.aim || 0) + d),
  onLottery: () => { audio.start(); lottery.open(); },
  onDex: () => dex.open(),
  onSettle: () => (settlement.active ? settlePanel.show(settlement.report(), false) : sessionPanel.open()),
  onReset: (kind) => {
    if (kind === 'all') { versus.leave(); store.wipe(); location.reload(); return; }
    // 이번 판 그만두기(남은 시간은 환불 없음) → 새로 시간 고르기
    store.newRound(); store.data.sessStart = 0; store.data.sessionLeft = 0; game.clearNet(); hud.refresh(); sessionPanel.open();
  },
  onVersus: () => { audio.start(); vsPanel.open(); },
  onVolume: (k, v) => { audio.setVolume(k, v); store.data.vol[k] = v; store.save(); },
  onFullscreen: () => { const el = document.documentElement; (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.())?.catch?.(() => {}); },
});

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const pr = renderer.getPixelRatio();
  water.setSize(Math.floor(w * pr), Math.floor(h * pr));
  rigView.setResolution(w * pr, h * pr);
}
window.addEventListener('resize', resize); resize();

// 시선: 숨 쉬는 듯한 미세한 흔들림 + 찌 쪽으로 살짝 따라감
const clock = new THREE.Timer();
let saveT = 0, sessionT = 0;
// 자동 해상도: 2초 평균이 40fps 아래면 해상도를 한 단계 내리고, 55 넘게 여유 있으면 다시 올림
let fpsN = 0, fpsT = 0, prMax = renderer.getPixelRatio(), pr = prMax;
function adaptRes(dt) {
  fpsN++; fpsT += dt; if (fpsT < 2) return;
  const fps = fpsN / fpsT; fpsN = 0; fpsT = 0;
  const next = fps < 40 ? Math.max(0.75, pr - 0.25) : fps > 57 ? Math.min(prMax, pr + 0.25) : pr;
  if (next !== pr) { pr = next; renderer.setPixelRatio(pr); resize(); }
}
// 放虾(방류): 이용 시간 중 15~19분마다(첫 회 4~7분). 가족 대결 중에는 모두 공정하게 끔
const stocking = new Stocking({ bite, patrons, staff, ripple, audio, hud, t: (k) => i18n.t(k), stock });
versus.onStock = (m) => stocking.start(game.eye.x, m.k, m.add);
const camTarget = look.clone();
let watchK = 0;
const camPos = new THREE.Vector3(SCENE.eye.x, SCENE.eye.y, SCENE.eye.z);
function frame() {
  clock.update();
  const dt = Math.min(clock.getDelta(), 1 / 20);
  const t = clock.getElapsed();
  game.update(dt);
  adaptRes(dt);
  patrons.quiet = game.state === 'hooked' || game.state === 'landing';
  stocking.eyeX = game.eye.x; stocking.update(dt, running && settlement.active && !settlement.house.fair, camera);
  patrons.update(dt);
  waterMotion.update(dt);
  const fv = game.focus; const follow = game.showing || game.state === 'net' ? 1 : game.state === 'hooked' || game.state === 'landing' ? 0.75 : game.state === 'rebait' ? 0.55 : 0.3;
  camTarget.lerp(game.look.lerp(fv, follow), 1 - Math.exp(-dt * (follow > 0.5 ? 3 : 1.5)));
  // 챔질 순간 시선이 살짝 따라 올라가는 반동
  const target = camTarget.clone(); target.y += Math.sin((game.recoil || 0) * Math.PI) * 0.05;
  // 방류 구경: 찌만 보며 기다리는 중일 때만 시선을 직원 쪽으로 살짝(최대 35%) 올림. 입질·챔질·이동 중이면 안 함, 화면을 만지면 바로 복귀
  const wt = stocking.watchTarget, calm = game.state === 'fishing' && game.bite.state === 'idle' && !game.input?.active;
  watchK += ((wt && calm ? 0.35 : 0) - watchK) * Math.min(1, dt * (wt && calm ? 1.6 : 4));
  if (watchK > 0.002 && wt) target.lerp(new THREE.Vector3(wt.x, wt.y, wt.z), watchK);
  // 자리 이동은 부드럽게, 무거운 몸부림은 화면이 살짝 흔들림
  camPos.lerp(game.eye, 1 - Math.exp(-dt * 2.5));
  const sh = game.shake * 0.004;
  camera.position.set(camPos.x + Math.sin(t * 0.31) * 0.004 + (Math.random() - 0.5) * sh, camPos.y + Math.sin(t * 0.47) * 0.003 + (Math.random() - 0.5) * sh, camPos.z);
  if (window.__cam) { camera.position.fromArray(window.__cam[0]); target.fromArray(window.__cam[1]); }
  camera.lookAt(target);
  if (Math.abs(camera.fov - fovBase) > 0.01) { camera.fov += (fovBase - camera.fov) * 0.2; camera.updateProjectionMatrix(); }
  bubbles.setViewport(renderer.domElement.height, camera.fov);
  water.render(t, [rigView.lineMesh, life.group, bubbles.mesh]);
  if (running) {
    if (settlement.active) { store.data.sessionLeft -= dt; settlement.update(dt); }
    else if (!ending && !askedOnce && !sessionPanel.isOpen && !settlePanel.isOpen) { askedOnce = true; if (settlement.free) startSession(60); else sessionPanel.open(); } // 무료면 바로 60분 시작
    sessionT += dt; game.tickets.tick(dt);
    if (settlement.d.sessStart && store.data.sessionLeft <= 0 && !ending) {
      // 시간 끝: 완료 보너스 추첨권 + 정산표 → "다음 시간 고르기"
      ending = true; store.data.sessionLeft = 0; store.data.tickets++; store.data.sessTickets = (store.data.sessTickets || 0) + 1; hud.toast(i18n.t('hourDone'));
      settlement.close().then((r) => { settlePanel.show(r, true, () => { ending = false; if (settlement.free) startSession(60); else sessionPanel.open(); }); hud.refresh(); });
    }
    saveT += dt; if (saveT > 5) { saveT = 0; store.save(); }
    if (sessionT > 0.5) { sessionT = 0; hud.refresh(); }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.getElementById('loading')?.remove(); document.getElementById('start')?.classList.remove('hide');

window.__game = { stock, stocking, versus, patrons, foam, bubbles, water, game, line, bite, rod, camera, store, input, ripple, life }; // 테스트용
// 테스트: 렌더 없이 게임 시간을 빠르게 진행
window.__spawn = (sp, len, x, y, z) => { const c = createCreature(scene, sp, { length: len }); c.root.position.set(x, y, z); c.update(0.016, 'hang', 0.5); return c; };
window.__sim = (sec, fn) => { const out = []; const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { game.update(1 / 60); if (fn && i % 6 === 0) out.push(fn(i / 60)); } return out; };
