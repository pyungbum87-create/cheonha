import * as THREE from 'three';
import { SCENE, PATRON_FISHING, PATRON_NAMES, SPECIES } from '../config/balance.js';
import { pickWeighted } from '../core/EventBus.js';

// 맞은편·옆 테두리의 다른 손님들. 저폴리 사람 + 접이식 의자 + 양동이 + 민장대·찌.
// 가끔 입질 → 챔질 → 들어 올려 손으로 떼어 양동이에 넣는 한 사이클(PatronAction)을 보여줌.
export const _x = 0; const SKIN = [0xa88068, 0x9a7258, 0xb08a70];
const SHIRT = [0x2b3038, 0x4a2a2a, 0x353d33, 0x6e6c66, 0x1e1e22, 0x2e4456];

function softShadowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
let SH = null;
// 접지 그림자 데칼 (실시간 그림자 대신 — 모바일 비용 거의 0)
export function contactShadow(w, d, opacity = 1) {
  SH = SH || softShadowTex();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: SH, transparent: true, depthWrite: false, opacity }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
}

const PHOTOS = import.meta.glob('../tex/icons/patron_*.webp', { eager: true, import: 'default' });
// 자세 사진(같은 사람·같은 카메라 4장): pose_<사진번호>_<0 대기|1 챔질|2 들어올림|3 바늘빼기>.webp, 260x520, 대기 자세 키 400px
const POSES = import.meta.glob('../tex/icons/pose_*.webp', { eager: true, import: 'default' });
const poseUrls = (photo) => { const u = [0, 1, 2, 3].map((k) => POSES[`../tex/icons/pose_${photo}_${k}.webp`]); return u.every(Boolean) ? u : null; };
// 단계 → 자세 사진
const STEP_POSE = { bite: 0, cast: 0, strike: 1, miss: 1, fight: 1, lift: 2, swing: 2, unhook: 3, stow: 3, rebait: 3 };
// 자세별 손(대 손잡이) 위치: 카드 기준 미터(사진 1px = 0.0032m, 가로는 사진 왼쪽 = 손님 오른손 = -x)
const POSE_HAND = [[-0.016, 0.56], [-0.048, 1.0], [-0.19, 1.3], [0.03, 0.85]];
const loader = new THREE.TextureLoader();

// 사진 카드(임포스터) 손님: 실사 사진을 알파로 오려 카메라 쪽으로 돌려 세움 (배경 군중에 업계가 흔히 쓰는 방식)
// 대·줄·찌는 3D라 물에 실제로 들어가고 반사·파동과 맞물림.
const PHOTO_URLS = Object.keys(PHOTOS).sort().map((k) => PHOTOS[k]);
// 자리 순서: 비슷한 옷·나이가 나란히 앉지 않게 섞음(사진 0~2 남성 1차, 3~5 2차 촬영)
const SEAT_ORDER = [0, 3, 1, 4, 2, 5];
const photoAt = (i) => (i < SEAT_ORDER.length && SEAT_ORDER[i] < PHOTO_URLS.length ? SEAT_ORDER[i] : i);
class Patron {
  // photo: 사진 번호, mirror: 좌우 뒤집기(같은 사진을 옆 벽에 쓸 때), skill: 실력(PATRON_FISHING.skills)
  constructor(seed, photo = seed, mirror = false, skill = null) {
    this.root = new THREE.Group(); this.skill = skill;
    const pid = photo % PHOTO_URLS.length, pu = poseUrls(pid);
    const mk = (url) => { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (mirror) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; } return t; };
    this.poses = pu ? pu.map(mk) : null; this.poseK = 0; this.mirror = mirror;
    const tex = this.poses ? this.poses[0] : mk(PHOTO_URLS[pid]);
    const H = this.poses ? 1.664 : 1.28, W = H * 0.5;
    const g = new THREE.PlaneGeometry(W, H); g.translate(0, H / 2, 0);
    this.card = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.35, color: 0xb8bcb6, fog: true }));
    this.card.rotation.order = 'YXZ'; // 카메라 쪽으로 돈 다음, 그 자리에서 앞뒤로 숙이고 좌우로 기움(발밑 기준)
    this.lean = 0; this.lift = 0; this.swayPh = seed * 1.7;
    this.root.add(this.card);
    this.hand = new THREE.Vector3(0, 0.56, 0.05);
    this.rod = new THREE.Group(); this.rod.position.copy(this.hand); this.root.add(this.rod);
    const rg = new THREE.CylinderGeometry(0.0015, 0.007, 2.5, 6); rg.rotateX(Math.PI / 2); rg.translate(0, 0, 1.2);
    this.rod.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0x2a0a0c, roughness: 0.3, metalness: 0.2 })));
    this.rod.rotation.x = -0.3 + (seed % 3) * 0.04;
    this.arms = this.rod; this.body = this.card; this.head = new THREE.Object3D();
    this.lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.line = new THREE.Line(this.lineGeo, new THREE.LineBasicMaterial({ color: 0xbfc6c8, transparent: true, opacity: 0.45 }));
    this.line.frustumCulled = false;
    this.beads = [];
    const cols = [0xff3b1f, 0xc8ff2a, 0xc8ff2a, 0xff6a10];
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i] })); b.scale.y = 1.6; this.beads.push(b); }
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.25, 18), new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.45 })); bucket.position.set(0.48, 0.125, 0.05); this.root.add(bucket);
    const sh = contactShadow(0.9, 0.7, 0.9); sh.position.y = 0.002; this.root.add(sh);
    const sb = contactShadow(0.4, 0.4, 0.8); sb.position.set(0.48, 0.003, 0.05); this.root.add(sb);
    this.t = seed * 3.7; this.pitch = -0.3; this.dip = 0;
    this.act = null;              // 지금 하고 있는 동작(PatronAction) — 없으면 찌만 보고 앉아 있음
    this.catch = null;            // 매달린 생물
    this.hangP = new THREE.Vector3();
  }
  addTo(scene) { scene.add(this.root, this.line, ...this.beads); }
  get busy() { return !!this.act; }
  // 가족 대결: 이 자리를 원격 참가자에게 줌(이름표 표시). null 이면 다시 일반 손님
  setRemote(r) {
    this.remote = r;
    if (this.tag) { this.root.remove(this.tag); this.tag.material.map.dispose(); this.tag = null; }
    if (!r) return;
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = 'rgba(12,18,16,.78)'; g.beginPath(); g.roundRect(4, 8, 248, 48, 24); g.fill();
    g.strokeStyle = '#8dffb4'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#ffffff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r.name, 128, 33);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    this.tag.scale.set(0.56, 0.14, 1); this.tag.position.set(0, 1.42, 0); this.tag.renderOrder = 10; this.root.add(this.tag);
  }
  begin(action) { this.act = action; action.start(this); }

  // 대 끝 위치(월드)
  tip() { this.root.updateMatrixWorld(true); return new THREE.Vector3(0, 0, 2.4).applyMatrix4(this.rod.matrixWorld); }
  // 손 위치(월드), 양동이 위치(월드)
  local(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.root.matrixWorld); }

  update(dt, fx) {
    this.t += dt; const t = this.t;
    // 사진이 한 장이라도 살아 있게: 숨쉬기(세로 ±0.4%, 0.25Hz), 느린 좌우 흔들림(±1.5°), 동작별 숙임·들썩임
    this.card.scale.y = 1 + Math.sin(t * 1.6) * 0.004;
    // 사진 속 사람이 '자기 찌'(대가 향한 정면)를 보도록 카드를 앞(찌 쪽)으로 향하게 함.
    // 카메라 쪽으로 완전히 돌리면 모두 나를 쳐다보는 것처럼 보임 → 정면 65% + 카메라 35%, 카메라와는 최대 52°까지만 비껴서 납작해 보이지 않게
    if (Patron.cam) {
      const c = Patron.cam.position; let rc = Math.atan2(c.x - this.root.position.x, c.z - this.root.position.z) - this.root.rotation.y;
      rc = Math.atan2(Math.sin(rc), Math.cos(rc));
      let r = rc * 0.35; if (Math.abs(rc - r) > 0.9) r = rc - Math.sign(rc) * 0.9;
      this.card.rotation.y = r;
    }
    let pose = { pitch: -0.3, shake: 0, dip: 0, line: 'float' };
    if (this.act) { pose = this.act.update(this, dt, fx) || pose; if (this.act.done) this.act = null; }
    // 자세 사진 바꾸기 + 대 손잡이를 그 자세의 손 위치로(챔질은 빠르게)
    if (this.poses) {
      const k = this.act ? STEP_POSE[this.act.step] ?? 0 : 0;
      if (k !== this.poseK) { this.poseK = k; this.card.material.map = this.poses[k]; }
      const [hx, hy] = POSE_HAND[k], sp = Math.min(1, dt * (k === 1 ? 18 : 6));
      this.rod.position.x += ((this.mirror ? -hx : hx) - this.rod.position.x) * sp;
      this.rod.position.y += (hy - this.rod.position.y) * sp;
    }
    this.pitch += (pose.pitch - this.pitch) * Math.min(1, dt * (pose.fast ? 14 : 4));
    this.lean += ((pose.lean || 0) - this.lean) * Math.min(1, dt * 5);
    this.lift += ((pose.lift || 0) - this.lift) * Math.min(1, dt * (pose.fast ? 20 : 6));
    this.card.rotation.x = -this.lean;
    this.card.rotation.z = Math.sin(t * 0.31 + this.swayPh) * 0.022 + Math.sin(t * 0.83 + this.swayPh) * 0.008;
    this.card.position.y = this.lift;
    const sk = pose.shake || 0;
    this.rod.rotation.x = this.pitch + Math.sin(t * 31) * sk; this.rod.rotation.y = Math.sin(t * 0.4) * 0.03 + Math.sin(t * 23) * sk * 0.6;
    const tip = this.tip();
    if (!this.floatAt) this.floatAt = new THREE.Vector3(tip.x, SCENE.waterY, tip.z + 0.05);
    const F = this.floatAt, P = this.lineGeo.attributes.position;
    P.setXYZ(0, tip.x, tip.y, tip.z);
    // 줄 끝: 찌 아래(기다림) / 물속 생물(싸움) / 매달린 생물(들어 올림)
    const end = pose.line === 'hang' ? this.hangP : pose.line === 'fight' ? this.hangP : new THREE.Vector3(F.x, SCENE.waterY - 0.3, F.z);
    P.setXYZ(1, end.x, end.y, end.z); P.needsUpdate = true;
    const showFloat = pose.line !== 'none';
    this.beads.forEach((b, i) => {
      b.visible = showFloat;
      if (pose.line === 'float') {
        const y = SCENE.waterY + 0.012 - i * 0.04 - pose.dip + Math.sin(t * 2 + i) * 0.001;
        b.position.set(F.x, y, F.z);
      } else {
        // 줄을 따라 올라감
        const u = 0.55 + i * 0.07; b.position.lerpVectors(tip, end, u);
      }
    });
    if (this.catch) {
      const c = this.catch, d = tip.clone().sub(this.hangP).normalize();
      c.root.position.copy(this.hangP);
      c.root.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.sin(t * 1.9) * 0.7));
      c.update(dt, this.hangP.y > SCENE.waterY ? 'hang' : 'water', pose.wiggle ?? 1);
    }
  }
}

const rnd = (a, b) => a + Math.random() * (b - a);
const ease = (u) => u * u * (3 - 2 * u);

// 손님 한 번의 입질~수납. 단계는 표(STEPS)로: 각 단계가 자세를 돌려주고, 시간이 다 되면 다음 단계로.
// 실패(헛챔질)면 fight 이후 단계를 건너뛰고 미끼 다시 끼우기.
export class PatronAction {
  // info를 주면(원격 가족의 실제 포획) 반드시 성공하고 그 크기로 보여줌
  constructor(cfg, info = null) { this.cfg = cfg; this.done = false; this.preset = info; }
  start(p) {
    const C = this.cfg;
    const sk = p.skill || {}; this.speed = sk.speed || 1;
    this.hit = this.preset ? true : Math.random() < (sk.hit ?? C.hitRate);
    this.plan = this.hit ? ['bite', 'strike', 'fight', 'lift', 'swing', 'unhook', 'stow', 'rebait', 'cast'] : ['bite', 'strike', 'miss', 'rebait', 'cast'];
    this.i = -1; this.#next(p);
  }
  #next(p) {
    this.i++; if (this.i >= this.plan.length) { this.done = true; return; }
    this.step = this.plan[this.i]; this.t = 0; this.T = rnd(...this.cfg.time[this.step]) * (this.step === 'bite' || this.step === 'fight' ? 1 : this.speed);
    PatronAction.ENTER[this.step]?.(p, this);
  }
  update(p, dt, fx) {
    this.t += dt; const u = Math.min(1, this.t / this.T);
    const pose = PatronAction.POSE[this.step](p, this, u, dt, fx);
    if (this.t >= this.T) { PatronAction.EXIT[this.step]?.(p, this, fx); this.#next(p); }
    return pose;
  }
}
PatronAction.ENTER = {
  fight: (p, a) => {
    // 무엇이 걸렸나: 징거미새우 크기 등급을 가중치로 뽑음
    if (a.preset) a.info = a.preset;
    else { const cls = pickWeighted(SPECIES.prawn.classes), u = Math.random(); a.info = { species: 'prawn', cls: cls.label, len: cls.len[0] + (cls.len[1] - cls.len[0]) * u, weight: Math.round(cls.weight[0] + (cls.weight[1] - cls.weight[0]) * u) }; }
    p.catch = a.cfg.spawn(a.info.len, a.info.species); p.catch.root.visible = true; p.hangP.set(p.floatAt.x, SCENE.waterY - 0.18, p.floatAt.z);
  },
};
PatronAction.EXIT = {
  strike: (p, a, fx) => fx.ripple?.(p.floatAt.x, p.floatAt.z, 0.03, 0.02),
  fight: (p, a, fx) => { fx.ripple?.(p.hangP.x, p.hangP.z, 0.06, 0.07); fx.splash?.(p.hangP); },
  stow: (p, a, fx) => { p.catch?.dispose(); p.catch = null; if (!a.preset) fx.onCatch?.({ who: p.name, ...a.info }); },
  cast: (p, a, fx) => fx.ripple?.(p.floatAt.x, p.floatAt.z, 0.03, -0.03),
};
PatronAction.POSE = {
  // 찌가 두세 번 톡톡 → 쑥
  bite: (p, a, u) => ({ pitch: -0.3, dip: Math.max(0, Math.sin(u * Math.PI * 5)) * 0.02 * (u > 0.75 ? 2.5 : 1), line: 'float' }),
  strike: (p, a, u) => ({ pitch: -0.3 - 0.45 * ease(u), fast: true, dip: 0, line: 'float', lift: 0.018, lean: -0.03 }),
  miss: (p, a, u) => ({ pitch: u < 0.5 ? -0.75 : -0.35, line: 'float', lean: u < 0.5 ? -0.03 : 0.02 }),
  // 물속에서 버팀: 대가 휘청, 생물이 수면 쪽으로 끌려옴
  fight: (p, a, u, dt) => {
    p.hangP.y = SCENE.waterY - 0.18 + 0.15 * ease(u);
    p.hangP.x = p.floatAt.x + Math.sin(a.t * 5) * 0.03;
    return { pitch: -0.8 - u * 0.2, shake: 0.02, line: 'fight', wiggle: 1.4, lean: -0.04, lift: 0.006 };
  },
  // 대를 세워 물 밖으로: 대 끝 아래 매달림
  lift: (p, a, u) => {
    const tip = p.tip(), drop = THREE.MathUtils.lerp(0.9, 0.75, u);
    p.hangP.lerp(new THREE.Vector3(tip.x + Math.sin(a.t * 4) * 0.08 * (1 - u), tip.y - drop, tip.z), Math.min(1, 0.15 + u));
    return { pitch: -0.8 - 0.55 * ease(u), shake: 0.01 * (1 - u), line: 'hang', wiggle: 1.5, lean: -0.05, lift: 0.01 };
  },
  // 줄을 잡아 손 쪽으로 당김
  swing: (p, a, u) => {
    const hand = p.local(0.12, 0.72, 0.3);
    if (!a.from) a.from = p.hangP.clone();
    p.hangP.lerpVectors(a.from, hand, ease(u));
    return { pitch: -1.35, line: 'hang', wiggle: 1.2, lean: 0.02 };
  },
  // 손으로 바늘 빼기 (생물이 손 앞에서 버둥거림)
  unhook: (p, a, u) => {
    p.hangP.copy(p.local(0.12 + Math.sin(a.t * 9) * 0.01, 0.72, 0.3));
    return { pitch: -1.35, line: 'hang', wiggle: 1.6, lean: 0.06 };
  },
  // 양동이(살림통)에 넣음
  stow: (p, a, u) => {
    if (!a.from2) a.from2 = p.hangP.clone();
    const b = p.local(0.48, 0.28, 0.05); p.hangP.lerpVectors(a.from2, b, ease(u)); p.hangP.y += Math.sin(u * Math.PI) * 0.08;
    return { pitch: -1.2, line: 'none', wiggle: 1, lean: 0.07 * Math.sin(u * Math.PI) + 0.02 };
  },
  // 미끼 끼우기: 대를 내려 손 근처에서 작업 (찌는 물 밖)
  rebait: (p, a, u) => ({ pitch: -0.05 + Math.sin(a.t * 3) * 0.02, line: 'none', lean: 0.07 + Math.sin(a.t * 2.3) * 0.01 }),
  // 던져 넣기
  cast: (p, a, u) => ({ pitch: u < 0.35 ? -0.9 : -0.3, fast: u >= 0.35, line: u < 0.5 ? 'none' : 'float', lean: u < 0.35 ? -0.03 : 0.01 }),
};
// 시야 밖이면 연출 없이 결과만 (stow 단계에서 생물이 사라짐)
Object.freeze(PatronAction.POSE);

export class Patrons {
  // spawn(): 손님이 낚은 생물 만들기 / fx: 수면 파동·소리 (의존성은 밖에서 주입)
  constructor(scene, floorY, camera, { spawn, ripple, splash, onCatch } = {}) {
    Patron.cam = camera;
    const T = SCENE.tank, L = SCENE.ledge;
    this.list = [];
    const zFar = T.minZ - L.width - 0.5, N = PHOTO_URLS.length, S = PATRON_FISHING.skills;
    // 맞은편 벽: 사진 수만큼(최대 5명) 같은 사람이 겹치지 않게 고르게 앉힘. 옆 벽 2자리는 남는 사진, 모자라면 좌우 뒤집어 씀
    const far = Math.min(5, N), seats = [];
    for (let i = 0; i < far; i++) seats.push({ x: T.minX + 0.5 + (T.maxX - T.minX - 1) * ((i + 0.5) / far), z: zFar, ry: 0, photo: photoAt(i), mirror: false });
    seats.push({ x: T.minX - L.width - 0.42, z: -2.6, ry: Math.PI / 2, photo: photoAt(far % N), mirror: N <= far });
    seats.push({ x: T.maxX + L.width + 0.42, z: -1.4, ry: -Math.PI / 2, photo: photoAt((far + 1) % N), mirror: N <= far + 1 });
    const skillOf = PATRON_FISHING.skillSeats;
    seats.forEach((st, i) => {
      const p = new Patron(i + 1, st.photo, st.mirror, S[skillOf[i % skillOf.length]]);
      p.name = PATRON_NAMES[i % PATRON_NAMES.length]; p.root.position.set(st.x, floorY, st.z); p.root.rotation.y = st.ry; p.addTo(scene);
      p.next = rnd(...PATRON_FISHING.firstAfter) + i * rnd(3, 9); this.list.push(p);
    });
    this.cfg = { ...PATRON_FISHING, spawn };
    this.fx = { ripple, splash, onCatch };
    this.quiet = false; // 플레이어가 걸었을 때는 새 입질을 시작하지 않음
  }
  // 원격 참가자 자리 배정: 앞쪽(맞은편) 자리부터
  seatRemotes(players) {
    const want = new Map(players.map((r) => [r.id, r]));
    for (const p of this.list) if (p.remote && !want.has(p.remote.id)) p.setRemote(null);
    for (const r of players) {
      const has = this.list.find((p) => p.remote?.id === r.id);
      if (has) { if (has.remote.name !== r.name) has.setRemote(r); continue; }
      const seat = this.list.find((p) => !p.remote); if (seat) seat.setRemote(r);
    }
  }
  remoteCatch(id, info) { const p = this.list.find((x) => x.remote?.id === id); if (p && !p.busy) p.begin(new PatronAction(this.cfg, info)); }
  trigger(i) { if (!this.list[i].busy) this.list[i].begin(new PatronAction(this.cfg)); }
  update(dt) {
    // 손님마다 자기 실력대로 다음 입질을 기다림. 동시에 최대 2명, 내가 걸었을 땐 새로 시작 안 함
    let active = this.list.filter((p) => p.busy).length;
    for (const p of this.list) {
      if (p.busy || p.remote) continue;
      p.next -= dt * (this.boost || 1); // 방류 직후엔 손님들도 잘 낚음
      if (p.next <= 0 && !this.quiet && active < PATRON_FISHING.maxActive) {
        p.begin(new PatronAction(this.cfg)); active++;
        p.next = rnd(...(p.skill?.every || PATRON_FISHING.every));
      } else if (p.next <= 0) p.next = rnd(2, 6);
    }
    for (const p of this.list) p.update(dt, this.fx);
  }
}
