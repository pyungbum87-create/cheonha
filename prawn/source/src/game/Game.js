import * as THREE from 'three';
import { SCENE, SHOWCASE, NET_VIEW, FEED_BIG, HOOKSET, DIFFICULTY, SPECIES, BAITS, SPOTS, TAG_CHANCE, DOUBLE_HIT_CHANCE } from '../config/balance.js';
import { clamp, rand, pickWeighted } from '../core/EventBus.js';
import { createCreature } from '../creatures/CreatureFactory.js';
import { t, i18n } from '../ui/i18n.js';
import { recordDex } from '../ui/Panels.js';
import { TAG_PRIZE } from '../config/balance.js';
import { NetLife } from '../world/NetLife.js';
import { DepthControl } from '../fishing/DepthControl.js';
import { BaitWear } from '../fishing/BaitWear.js';
import { WeighProbe } from '../fishing/WeighProbe.js';
import { BAIT_SIZE, WEIGH } from '../config/balance.js';

const TAGS = [
  { color: 0xe8262b, name: 'tagRed', prize: 'przWatermelon' },
  { color: 0x1f6fe0, name: 'tagBlue', prize: 'przDrinks' },
  { color: 0xf3c51a, name: 'tagYellow', prize: 'przFruitBox' },
  { color: 0x1dbb4c, name: 'tagGreen', prize: 'przFree' },
];

// 게임 흐름: 기다림(fishing) → 걸림(hooked) → 들어올림/살림망(landing) → 미끼(rebait), 자리 이동(moving)
export class Game {
  constructor(ctx) {
    Object.assign(this, ctx); // scene, camera, rod, line, rigView, bite, ripple, bubbles, audio, hud, room, input, bus, store, water, life
    this.state = 'rebait'; this.timer = 0; this.time = 0;
    this.strikeCool = 0; this.prevBeadY = this.line.beadIdx.map(() => 0);
    this.catches = []; this.outTime = 0; this.slackTime = 0;
    this.netLife = new NetLife({ net: this.room.keepnet, ripple: this.ripple, audio: this.audio });
    this.ndc = new THREE.Vector3();
    this.drops = []; this.dropPts = this.#makeDroplets();
    this.lastTension = 0; this.tickT = 0; this.shake = 0; this.creakT = 0;
    this.diff = DIFFICULTY[this.store.data.difficulty] || DIFFICULTY.normal;
    this.spot = SPOTS.find((s) => s.id === this.store.data.spot) || SPOTS[0];
    this.baitDef = BAITS.find((b) => b.id === this.store.data.bait) || BAITS[0];
    this.rigView.setBait(this.baitDef);
    this.bite.roll = () => this.#rollCatch();
    this.depth = new DepthControl(this.line, this.store); this.wear = new BaitWear(); this.probe = new WeighProbe();
    this.setDouble(!!this.store.data.double);
    this.rod.aim = this.store.data.aim || 0;
    this.#applySpot(true);
    this.line.lay([this.hand.x, 0.5, -1.2], this.hand.x - 0.05, -1.3);
    this.rigView.baitVisible = false;
    this.bus.on('bait:stolen', (e) => { this.rigView.setBaitVisible(e.slot, false); if (this.diff.guide) this.hud.toast(t('stolenGuide')); });
    this.bus.on('bait:stolen', (e) => { this.wear.v[e.slot] = 0; });
    this.bus.on('bait:nibbled', (e) => { if (this.wear.hit(e.slot, 'eat')) this.#baitGone(e.slot); });
    this.bus.on('bite:start', () => this.probe.reset());
    this.bus.on('bite:start', (e) => { if (e.info) { const sk = this.line.getP(this.line.sinkerIdx, [0, 0, 0]); this.life.startActor(e.info, new THREE.Vector3(sk[0], sk[1], sk[2])); } });
    this.bus.on('bite:end', () => this.life.endActor());
    this.beginRebait(true);
  }

  // ───────── 설정
  get hand() { return new THREE.Vector3(SCENE.hand.x + this.spot.x, SCENE.hand.y, SCENE.hand.z); }
  get eye() {
    // 살림망 볼 때는 망 위·뒤쪽으로 고개를 숙여 안을 내려다봄
    if (this.state === 'net' && this.netPhase !== 'down') { const K = this.room.keepnet.position; return new THREE.Vector3(K.x + NET_VIEW.eye[0], NET_VIEW.eye[1], K.z + NET_VIEW.eye[2]); }
    return new THREE.Vector3(SCENE.eye.x + this.spot.x, SCENE.eye.y, SCENE.eye.z);
  }
  // 새 판: 살림망 속 생물 비우기
  clearNet() { this.netLife.dispose(); }

  // 살림망 들어 보기: 낚시 중(걸리지 않았을 때)만. 망과 안의 생물을 함께 들어 올리고, 닫으면 다시 내림
  viewNet(open) {
    if (open) {
      if (this.state !== 'fishing' && this.state !== 'rebait') return;
      this.netPrev = this.state; this.state = 'net'; this.netPhase = 'up'; this.timer = 0; this.netLastH = 0; this.bite.reset();
      this.netBase = this.netBase ?? this.room.keepnet.position.y;
      this.audio.clink(); this.hud.netSummary(true);
    } else if (this.state === 'net' && this.netPhase !== 'down') {
      this.netPhase = 'down'; this.timer = 0; this.hud.netSummary(false);
    }
  }
  #updateNet(dt) {
    this.timer += dt;
    const ease = (u) => u * u * (3 - 2 * u), K = this.room.keepnet.position, V = NET_VIEW;
    let h;
    if (this.netPhase === 'up') {
      const u = Math.min(1, this.timer / V.up); h = ease(u) * V.lift;
      if (this.netLastH < 0.47 && h >= 0.47) { this.ripple.drop(K.x, K.z, 0.2, 0.08); this.audio.splash(0.8); }
      if (u >= 1) { this.netPhase = 'look'; this.timer = 0; }
    } else if (this.netPhase === 'look') {
      h = V.lift + Math.sin(this.time * 1.4) * 0.006;
    } else {
      const u = Math.min(1, this.timer / V.down); h = (1 - ease(u)) * V.lift;
      if (this.netLastH > 0.45 && h <= 0.45) { this.ripple.drop(K.x, K.z, 0.2, -0.06); this.audio.splash(0.6); setTimeout(() => this.audio.clink(), 80); }
      if (u >= 1) { this.state = this.netPrev === 'rebait' ? 'rebait' : 'fishing'; h = 0; }
    }
    this.netLastH = h;
    K.y = this.netBase + h;
    // 들어 올린 뒤 처음엔 물이 많이, 점점 똑똑
    const out = this.netPhase === 'down' ? 0 : Math.max(0, 1 - (this.netPhase === 'look' ? this.timer / V.drip : 0));
    if (h > 0.48 && Math.random() < dt * (4 + 40 * out)) {
      const a = rand(0, Math.PI * 2), r = rand(0, SCENE.keepnet.r);
      this.drops.push({ p: new THREE.Vector3(K.x + Math.cos(a) * r, SCENE.waterY + SCENE.keepnet.above - SCENE.keepnet.height + h, K.z + Math.sin(a) * r), v: new THREE.Vector3(), life: 2 });
    }
    this.netLife.setLift(h);
  }

  // 보여주기 중에는 시선이 생물에 완전히 고정
  get showing() { return this.state === 'landing' && this.landPhase !== 'net'; }
  get look() { return new THREE.Vector3(SCENE.lookAt.x + this.spot.x + Math.sin(this.rod.aim || 0) * 1.6, SCENE.lookAt.y, SCENE.lookAt.z); }
  // 찌 던질 방향(좌우). 대가 그쪽으로 돌아가고 채비가 따라감
  setAim(a) { this.rod.aim = clamp(a, -0.45, 0.45); this.store.data.aim = this.rod.aim; this.store.save(); }
  setDifficulty(key) { this.diff = DIFFICULTY[key]; this.store.data.difficulty = key; this.store.save(); this.water.setMurk(this.diff.sigma); this.life.setVisibility(this.diff.sigma); this.waterMotion?.setStrength(this.diff.drift ?? 1); this.#applyRates(); }
  setBait(id) { this.baitDef = BAITS.find((b) => b.id === id) || BAITS[0]; this.store.data.bait = id; this.store.save(); this.rigView.setBait(this.baitDef); this.rigView.baitVisible = false; this.bite.baitOn = false; this.#applyRates(); if (this.state === 'fishing') this.beginRebait(); }
  setDouble(on) { this.line.branchOn = on; this.bite.double = on; this.store.data.double = on; this.store.save(); if (this.state === 'fishing') this.beginRebait(); }
  #applyRates() { this.bite.hotspot = this.spot.rate * this.baitDef.rate; this.bite.diffBrush = this.diff.brushRate * this.spot.brush; }
  moveSpot(id) {
    if (this.state === 'hooked' || this.state === 'landing' || this.state === 'net') return;
    this.spot = SPOTS.find((s) => s.id === id) || SPOTS[0]; this.store.data.spot = this.spot.id; this.store.save();
    this.state = 'moving'; this.timer = 0; this.bite.reset(); this.hud.setPhase(t('moving'));
  }
  // 가장 가까운 산소기 소리 (거리·좌우)
  #airstoneSound() {
    const e = this.eye; let best = null;
    for (const a of SCENE.airstones) { const d = Math.hypot(a.x - e.x, a.z - e.z); if (!best || d < best.d) best = { d, dx: a.x - e.x }; }
    this.audio.setAirstone(best.d, best.dx);
  }
  #applySpot(instant) {
    const x = this.spot.x; this.depth?.onSpot(this.spot.id);
    this.rod.handTarget.copy(this.hand); if (instant) this.rod.hand.copy(this.hand);
    this.room.keepnet.position.x = SCENE.keepnet.x + x;
    this.ripple.setCenter(x);
    this.life.setCenter(x);
    this.#airstoneSound();
    this.#applyRates();
  }

  // 어종·크기 뽑기: 기본 가중치 × 미끼 선호 × 자리 선호
  #rollCatch() {
    const H = this.settlement?.house; // 사장 조절: 운·손익에 따라 크기 분포를 살짝 치우침
    const list = Object.entries(SPECIES).map(([id, sp]) => ({ id, w: (H ? H.speciesW(id, sp.w) : sp.w) * (this.baitDef.like[id] ?? 1) * (this.spot.likes?.[id] ?? 1) }));
    const id = pickWeighted(list).id, sp = SPECIES[id];
    const cls = pickWeighted(H ? H.classes(sp.classes) : sp.classes);
    const big = clamp(this.spot.big + (BAIT_SIZE[this.store.data.baitSize] || BAIT_SIZE.M).big, 0, 0.9); // 큰 미끼 → 큰 놈 쪽
    const tt = clamp(Math.random() * (1 - big) + big * Math.random() ** 0.5, 0, 1);
    const len = cls.len[0] + (cls.len[1] - cls.len[0]) * tt;
    const weight = Math.round(cls.weight[0] + (cls.weight[1] - cls.weight[0]) * (tt * 0.7 + Math.random() * 0.3));
    const tag = id === 'prawn' && Math.random() < TAG_CHANCE ? TAGS[Math.floor(Math.random() * TAGS.length)] : null;
    return { species: id, cls, len, weight, tag };
  }

  // ───────── 미끼 끼우기 → 채비 넣기
  beginRebait(first = false) {
    if (this.state === 'hooked' || this.state === 'landing' || this.state === 'moving' || this.state === 'net') return;
    this.state = 'rebait'; this.timer = 0; this.bite.reset(); this.bite.bait = [false, false];
    this.hud.setPhase(first ? t('firstHint') : t('baiting'));
  }
  #updateRebait(dt) {
    this.timer += dt;
    const h = this.hand;
    const hand = [h.x - 0.12, h.y + 0.18, h.z - 0.25];
    // 손에 바늘을 들고 미끼를 끼움 — 쌍바늘이면 두 바늘이 나란히 보이고 하나씩 끼움
    const dbl = this.line.branchOn, T = dbl ? 1.9 : 1.2;
    if (this.timer < T) {
      const hookA = { idx: this.line.hooks[0], p: hand };
      this.line.locked = dbl ? [hookA, { idx: this.line.hooks[1], p: [hand[0] + 0.035, hand[1] - 0.025, hand[2] + 0.01] }] : hookA;
      this.rod.setIntent(0.35, -0.1);
      if (this.timer > 0.5 && !this.baitDone0) { this.baitDone0 = true; this.rigView.setBaitVisible(0, true); this.audio.flap(); }
      if (dbl && this.timer > 1.2 && !this.baitDone1) { this.baitDone1 = true; this.rigView.setBaitVisible(1, true); this.audio.flap(); }
    } else {
      this.baitDone0 = this.baitDone1 = false;
      this.line.locked = null;
      const tip = this.rod.restTip;
      this.line.lay([tip.x, tip.y, tip.z], tip.x + rand(-0.05, 0.05), tip.z - rand(0.0, 0.08));
      this.audio.plop(); this.ripple.drop(tip.x, tip.z, 0.03, -0.05);
      this.bite.reset(); this.bite.baitOn = true; this.rigView.baitVisible = true; this.wear.refill(this.baitDef.id, this.bite.bait);
      this.state = 'fishing'; this.hud.setPhase(''); this.strikeCool = 1.2;
    }
  }
  #updateMoving(dt) {
    this.timer += dt;
    this.line.locked = { idx: this.line.hooks[0], p: [this.rod.hand.x - 0.1, 0.45, this.rod.hand.z - 0.2] };
    this.rod.setIntent(0.5, 0);
    if (this.timer > 0.35 && !this.movedSpot) { this.movedSpot = true; this.#applySpot(false); }
    if (this.timer > 1.6) { this.movedSpot = false; this.line.locked = null; this.line.calm(); this.state = 'fishing'; this.beginRebait(); }
  }

  // ───────── 챔질
  #strike(speed) {
    this.strikeCool = 0.9; this.recoil = 1;
    const res = this.bite.onStrike();
    this.audio.swish(speed);
    const speedF = clamp((speed - HOOKSET.minTipSpeed) / (HOOKSET.goodTipSpeed - HOOKSET.minTipSpeed), 0, 1) * 0.35 + 0.65;
    const tooHard = speed > 4.5 ? 0.82 : 1;
    let p = res.readiness * speedF * tooHard + (this.probe.ok && res.info ? WEIGH.bonus : 0); // 秤虾 확인한 입질은 +10%p
    const weighed = this.probe.ok; this.probe.reset();
    const MISS = { none: 'missNone', brush: 'missBrush' };
    if (res.brush) p = 0.03;
    if (!res.info) p = Math.min(p, 0.03);
    if (Math.random() < p && res.info) {
      const c = this.life.takeActor() || createCreature(this.scene, res.info.species, { length: res.info.len, tag: res.info.tag });
      this.#hook(res.slot, res.info, c, res.readiness * speedF, weighed);
      // 쌍바늘 더블히트
      const other = 1 - res.slot;
      if (this.line.branchOn && this.bite.bait[other] && Math.random() < DOUBLE_HIT_CHANCE) {
        const info2 = this.#rollCatch();
        this.#hook(other, info2, createCreature(this.scene, info2.species, { length: info2.len, tag: info2.tag }), 0.6 + Math.random() * 0.3);
        this.hud.toast(t('double'));
      }
      return;
    }
    this.life.endActor();
    let msg;
    if (MISS[res.kind]) msg = t(MISS[res.kind]);
    else if (res.readiness < 0.35) msg = t('missEarly');
    else msg = t('missLate');
    if (res.info && Math.random() < 0.35 + res.readiness * 0.3) { this.bite.bait[res.slot] = false; this.rigView.setBaitVisible(res.slot, false); }
    else if (this.bite.bait[res.slot] && this.wear.hit(res.slot, 'miss')) this.#baitGone(res.slot, true); // 헛챔질에 미끼가 깎임
    this.hud.toast(msg); this.store.data.misses++;
  }

  // 수심·미끼 닳음·秤虾·수조 밀도를 입질 배율에 반영하고 HUD에 수심 정보를 보냄
  #fishingAids(dt, inWater) {
    const fishing = this.state === 'fishing' && inWater, B = this.bite;
    this.depth.update(dt, fishing && B.state === 'idle' && !this.input.active);
    B.depthRate = this.depth.rate; B.stockRate = this.stock ? this.stock.rate : 1;
    if (fishing) for (const g of this.wear.tick(dt, B.bait)) this.#baitGone(g);
    B.baitRate = this.wear.rate(B.bait, this.store.data.baitSize || 'M');
    const v = this.rod.restTipVel, grabbed = B.state === 'bite' && !!B.info && B.readiness > 0.15;
    const r = fishing ? this.probe.update(dt, v.y, grabbed, this.input.active) : null;
    if (r === 'weighed') { this.hud.haptic([12, 40, 12]); this.hud.toast(t('weighed')); }
    if (r === 'scared') { B.reset(); this.life.endActor(); this.hud.toast(t('scared')); }
    this.aidT = (this.aidT || 0) - dt;
    if (this.aidT <= 0) { this.aidT = 0.25; this.hud.depthInfo?.({ ...this.depth.info, auto: this.depth.auto, bait: this.wear.left(B.bait), size: this.store.data.baitSize || 'M' }); }
  }
  #baitGone(slot, quiet = false) {
    this.bite.bait[slot] = false; this.rigView.setBaitVisible(slot, false);
    if (!quiet && !this.bite.baitOn) this.hud.toast(t('baitGone'));
  }
  setBaitSize(s) { this.store.data.baitSize = s; this.store.save(); if (this.state === 'fishing') this.beginRebait(); }
  depthStep(dir) { this.depth.step(dir); }
  depthAuto(on) { this.depth.setAuto(on); }

  #hook(slot, info, creature, quality, weighed = false) {
    const fight = SPECIES[info.species].fight;
    this.catches.push({ weighed, slot, info, c: creature, q: quality, fight, kickT: 0.15, kickDur: 0, kick: [0, 0, 0], hold: fight.hold || 0, wasOut: false });
    this.line.setCarried(slot, info.weight / 1000);
    this.line.buoyFrac[slot] = info.species === 'crab' ? 0.25 : info.species === 'eel' ? 0.75 : 0.55;
    this.bite.bait[slot] = false; this.rigView.setBaitVisible(slot, false);
    if (this.state !== 'hooked') { this.state = 'hooked'; this.outTime = 0; this.slackTime = 0; }
    this.audio.lineTick(3); this.hud.haptic([18, 30, Math.min(120, 30 + info.weight / 3)]);
    if (info.weight >= 120) setTimeout(() => this.hud.toast(t('heavy')), 350);
  }

  #lose(k, msg) {
    const C = this.catches[k];
    this.line.setCarried(C.slot, 0); this.line.hookForce[C.slot] = [0, 0, 0];
    this.falling = [...(this.falling || []), { s: C.c, v: new THREE.Vector3(rand(-0.3, 0.3), 0.4, rand(-0.2, 0.2)), p: C.c.root.position.clone() }];
    this.catches.splice(k, 1);
    if (!this.catches.length) this.state = 'fishing';
    this.hud.toast(msg); this.hud.haptic([8]); this.store.data.lost++;
  }

  #updateHooked(dt) {
    const L = this.line;
    for (let k = this.catches.length - 1; k >= 0; k--) {
      const C = this.catches[k], F = C.fight, m = L.carried[C.slot];
      const hi = L.hooks[C.slot], hp = L.getP(hi, [0, 0, 0]);
      const inWater = hp[1] < SCENE.waterY - 0.01;
      // 바닥에 매달리기(게·가재): 처음 몇 초는 아래로 버팀 → 묵직함
      if (C.hold > 0 && inWater) C.hold -= dt;
      C.kickT -= dt;
      if (C.kickT <= 0) {
        C.kickDur = rand(0.08, 0.2) * (C.info.species === 'eel' ? 1.8 : 1); C.kickT = inWater ? rand(...F.every) : rand(0.18, 0.5);
        const mag = m * 9.81 * (inWater ? rand(...F.kick) : rand(...F.air));
        const a = rand(0, Math.PI * 2);
        C.kick = [Math.cos(a) * mag * F.side, -mag * (inWater ? 0.8 : 0.2), Math.sin(a) * mag * F.side * 0.7];
        if (!inWater) this.audio.flap();
        this.hud.haptic([Math.round((inWater ? 20 : 10) * (1 + m * 6))]);
        this.shake = Math.max(this.shake, Math.min(1, mag * 1.5));
        if (Math.random() < (1 - C.q) * F.slip * (C.weighed ? WEIGH.slipMul : 1)) { this.#lose(k, inWater ? t('lostPull') : t('lostAir')); continue; }
      }
      const hold = C.hold > 0 && inWater ? [0, -m * 9.81 * 1.6, 0] : [0, 0, 0];
      L.hookForce[C.slot] = C.kickDur > 0 ? (C.kickDur -= dt, [C.kick[0] + hold[0], C.kick[1] + hold[1], C.kick[2] + hold[2]]) : hold;

      if (!inWater && !C.wasOut) {
        C.wasOut = true; this.audio.splash(1 + m * 10); this.ripple.drop(hp[0], hp[2], 0.06 + m * 0.2, 0.08 + m * 0.3);
        this.#spray(hp, 18 + m * 260); this.hud.haptic([30, 20, 30]); this.shake = Math.max(this.shake, 0.5 + m * 2);
        if (Math.random() < (1 - C.q) * 0.3) { this.#lose(k, t('lostSurface')); continue; }
      }
      if (inWater && C.wasOut) { C.wasOut = false; this.ripple.drop(hp[0], hp[2], 0.04, -0.05); this.audio.splash(0.6); }
      if (!inWater && Math.random() < dt * (6 + m * 30)) this.drops.push({ p: new THREE.Vector3(hp[0] + rand(-0.02, 0.02), hp[1] - 0.05, hp[2] + rand(-0.02, 0.02)), v: new THREE.Vector3(), life: 2 });
      const up = L.getP(L.upOf(L.upOf(L.upOf(hi))), [0, 0, 0]);
      this.#place(C.c, hp, up, inWater ? 'water' : 'hang', dt, m);
    }
    if (!this.catches.length) return;
    // 줄이 느슨하면 빠짐 / 너무 세게 당기면 털림
    const mTot = L.carried[0] + L.carried[1];
    const anyIn = this.catches.some((C) => L.getP(L.hooks[C.slot], [0, 0, 0])[1] < -0.01);
    if (anyIn && L.tension < mTot * 9.81 * 0.25) { this.slackTime += dt; if (this.slackTime > HOOKSET.slackDropTime && Math.random() < dt * 2.2) { this.#lose(0, t('lostSlack')); return; } }
    else this.slackTime = Math.max(0, this.slackTime - dt * 2);
    const jerk = (L.tension - this.lastTension) / dt;
    if (jerk > 60 && L.tension > mTot * 9.81 * HOOKSET.tooHardTension && Math.random() < 0.25) { this.#lose(0, t('lostHard')); return; }
    const allOut = this.catches.every((C) => L.getP(L.hooks[C.slot], [0, 0, 0])[1] > 0.0);
    if (allOut) { this.outTime += dt; if (this.outTime > 0.9) this.#beginLanding(); }
    const h0 = L.getP(L.hooks[this.catches[0].slot], [0, 0, 0]);
    if (this.rod.pitch > 0.85 && h0[1] > -0.2) { this.nearT = (this.nearT || 0) + dt; if (this.nearT > 0.8) this.#beginLanding(); } else this.nearT = 0;
    // 묵직한 손맛: 대 삐걱 소리
    this.creakT -= dt;
    if (L.tension > 0.35 && this.creakT <= 0 && Math.abs(this.rod.pitchVel) > 0.15) { this.audio.creak(L.tension); this.creakT = 0.25 + Math.random() * 0.3; }
  }

  // 생물 배치: 원점(입·집게)이 바늘, 몸은 줄 반대쪽
  #place(c, hp, up, mode, dt, m) {
    c.root.position.set(hp[0], hp[1], hp[2]);
    const dir = new THREE.Vector3(up[0] - hp[0], up[1] - hp[1], up[2] - hp[2]).normalize();
    if (mode === 'water') dir.lerp(new THREE.Vector3(0, 0.2, 1), 0.5).normalize();
    dir.x += Math.sin(this.time * 2.3) * 0.15 * (c.curl || 0); dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    const twist = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.sin(this.time * 1.7) * 0.6 + 1.2);
    c.root.quaternion.copy(q).multiply(twist);
    c.update(dt, mode, mode === 'hang' ? 1 : 0.6);
  }

  #beginLanding() {
    this.state = 'landing'; this.timer = 0; this.landPhase = 'rise';
    const s = this.catches[0].slot, info = this.catches[0].info;
    this.landSlot = s; this.landFrom = new THREE.Vector3().fromArray(this.line.getP(this.line.hooks[s], [0, 0, 0]));
    this.line.hookForce = [[0, 0, 0], [0, 0, 0]];
    // 눈앞 보여주기 위치: 시선 방향(수평)으로 몸길이에 맞춘 거리, 몸 가운데가 화면 가운데 오도록 바늘은 몸길이 절반만큼 위
    const e = this.eye, f = this.look.sub(e); f.y = 0; f.normalize();
    const len = Math.max(...this.catches.map((C) => C.info.len));
    const d = SHOWCASE.dist[0] + len * SHOWCASE.dist[1];
    this.showAt = e.clone().addScaledVector(f, d).add(new THREE.Vector3(f.z * SHOWCASE.left, -SHOWCASE.below + len * 0.5, -f.x * SHOWCASE.left));
    this.showFace = f.clone().negate();
    this.holdFor = this.catches.some((C) => C.info.tag) ? SHOWCASE.holdPrize : SHOWCASE.hold;
    // 解钩(바늘 빼기): 보통은 한 번 톡, 왕새우·호주가재·게는 먼저 몸통을 잡고(1번) 바늘을 뺌(2번). 안 누르면 잠시 뒤 자동
    this.unhookNeed = this.catches.some((C) => C.info.weight >= SHOWCASE.bigUnhook || C.info.species === 'lobster' || C.info.species === 'crab') ? 2 : 1;
    this.unhookDone = 0;
    this.tapWas = true; // 이미 누르고 있던 손가락은 "넘기기"로 치지 않음
    for (const C of this.catches) this.#record(C.info, (SHOWCASE.rise + this.holdFor) * 1000);
    if (this.catches.length > 1) { this.store.data.tickets++; this.store.data.sessTickets = (this.store.data.sessTickets || 0) + 1; this.store.data.doubles = (this.store.data.doubles || 0) + 1; this.store.save(); setTimeout(() => this.hud.toast(t('doubleBonus')), 900); }
  }

  // 들어 올림(rise) → 보여주기(hold, 누르면 넘김) → 살림망(net)
  #updateLanding(dt) {
    this.timer += dt;
    const tap = this.input.active || this.input.keyLift;
    const tapped = tap && !this.tapWas; this.tapWas = tap;
    const ease = (u) => u * u * (3 - 2 * u);
    let p;
    if (this.landPhase === 'rise') {
      const u = Math.min(1, this.timer / SHOWCASE.rise);
      p = this.landFrom.clone().lerp(this.showAt, ease(u));
      p.y += Math.sin(u * Math.PI) * 0.06;
      if (u >= 1) { this.landPhase = 'hold'; this.timer = 0; this.audio.flap(); }
    } else if (this.landPhase === 'hold') {
      // 손에 들린 듯 살짝 흔들림
      this.twitch = Math.max(0, (this.twitch || 0) - dt * 5);
      p = this.showAt.clone().add(new THREE.Vector3(Math.sin(this.time * 1.3) * 0.006 + Math.sin(this.time * 40) * 0.012 * this.twitch, Math.sin(this.time * 2.1) * 0.004 + 0.01 * this.twitch, 0));
      if (Math.random() < dt * 1.6) { this.audio.flap(); this.hud.haptic([8]); }
      if (this.timer > SHOWCASE.minHold && this.unhookDone === 0 && !this.unhookHint) { this.unhookHint = true; this.hud.setPhase(t(this.unhookNeed > 1 ? 'unhookHold' : 'unhookTap')); }
      if (tapped && this.timer > SHOWCASE.minHold) {
        this.unhookDone++; this.twitch = 1; this.audio.flap(); this.hud.haptic([14]);
        if (this.unhookDone < this.unhookNeed) this.hud.setPhase(t('unhookTap'));
      }
      const byHand = this.unhookDone >= this.unhookNeed;
      if (this.timer > this.holdFor + (this.unhookDone ? 1.5 : 0) || byHand) {
        if (byHand) { this.audio.lineTick(0.6); this.hud.haptic([10, 30, 22]); for (let i = 0; i < 5; i++) this.drops.push({ p: p.clone(), v: new THREE.Vector3(rand(-0.3, 0.3), rand(0, 0.4), rand(-0.2, 0.2)), life: 2 }); }
        this.landPhase = 'net'; this.timer = 0; this.netFrom = p.clone(); this.hud.hideCard(); this.hud.setPhase(''); this.unhookHint = false;
      }
    } else {
      const K = this.room.keepnet.position, net = new THREE.Vector3(K.x, 0.16, K.z);
      const u = Math.min(1, this.timer / SHOWCASE.toNet);
      p = this.netFrom.clone().lerp(net, ease(u)); p.y += Math.sin(u * Math.PI) * 0.1;
      if (u >= 1) { this.#dropToNet(); return; }
    }
    this.line.locked = { idx: this.line.hooks[this.landSlot], p: [p.x, p.y, p.z] };
    const R = this.showRod || SHOWCASE.rod;
    if (this.landPhase === 'net') this.rod.setIntent(0.45, -0.25); else this.rod.setIntent(R[0], R[1]);
    for (const C of this.catches) {
      const hp = this.line.getP(this.line.hooks[C.slot], [0, 0, 0]);
      if (this.landPhase === 'net') this.#place(C.c, hp, [hp[0], hp[1] + 1, hp[2]], 'hang', dt, 0);
      else this.#present(C.c, hp, dt);
    }
    if (Math.random() < dt * (this.landPhase === 'hold' ? 2 : 5)) this.drops.push({ p: p.clone().add(new THREE.Vector3(0, -0.06, 0)), v: new THREE.Vector3(), life: 2 });
  }

  // 보여주기 자세: 바늘에 매달려 아래로 늘어지고, 옆모습이 카메라를 향한 채 좌우로 천천히 돌며 버둥거림
  #present(c, hp, dt) {
    c.root.position.set(hp[0], hp[1], hp[2]);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(Math.sin(this.time * 2.7) * 0.08, 1, 0).normalize());
    const yaw = Math.atan2(this.showFace.x, this.showFace.z) + Math.sin(this.time * 0.9) * 0.45;
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const twist = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.showTwist ?? c.showTwist ?? SHOWCASE.sideTwist);
    c.root.quaternion.copy(turn).multiply(q).multiply(twist);
    c.update(dt, 'hang', 1.0);
  }

  #dropToNet() {
    this.line.locked = null; this.line.setCarried(0, 0); this.line.setCarried(1, 0); this.line.calm();
    for (const C of this.catches) this.falling = [...(this.falling || []), { s: C.c, info: C.info, v: new THREE.Vector3(rand(-0.1, 0.1), -0.3, rand(-0.1, 0.1)), p: C.c.root.position.clone(), toNet: true }];
    this.catches = [];
    this.state = 'fishing'; this.bite.bait = [false, false]; this.rigView.baitVisible = false;
    this.hud.setPhase(t('rebaitNow'));
  }

  #record(c, showMs) {
    const d = this.store.data;
    d.count++; d.weight += c.weight; d.best = Math.max(d.best, c.weight);
    d.species = d.species || {}; d.species[c.species] = (d.species[c.species] || 0) + 1;
    d.log.unshift({ w: c.weight, l: Math.round(c.len * 1000) / 10, sp: c.species, cls: c.cls.label, tag: c.tag?.name || null, at: Date.now() });
    d.log = d.log.slice(0, 50);
    if (c.tag) { d.prizes.push({ id: TAG_PRIZE[c.tag.name], from: c.tag.name, at: Date.now() }); this.audio.prize(); }
    recordDex(this.store, c, this.baitDef.id);
    this.store.save();
    this.tickets?.onCatch(c);
    this.settlement?.onCatch(c);
    this.hud.catchCard(c, showMs);
    this.hud.feed({ me: true, species: c.species, cls: c.species === 'prawn' ? c.cls.label : null, weight: c.weight, big: c.weight >= FEED_BIG || !!c.tag });
    this.onCatch?.(c);
    this.hud.haptic([40]);
  }

  #makeDroplets() {
    const g = new THREE.BufferGeometry(); this.dropArr = new Float32Array(400 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.dropArr, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfeaf0, size: 0.004, transparent: true, opacity: 0.8 }));
    pts.frustumCulled = false; this.scene.add(pts); return pts;
  }
  #spray(p, n) {
    for (let i = 0; i < n && this.drops.length < 400; i++)
      this.drops.push({ p: new THREE.Vector3(p[0], 0.005, p[2]), v: new THREE.Vector3(rand(-0.5, 0.5), rand(0.4, 1.4), rand(-0.5, 0.5)), life: 2 });
  }
  #updateDrops(dt) {
    let n = 0;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; d.v.y -= 9.81 * dt; d.p.addScaledVector(d.v, dt); d.life -= dt;
      if (d.p.y < SCENE.waterY || d.life <= 0) {
        if (d.p.y < SCENE.waterY + 0.01) { this.ripple.drop(d.p.x, d.p.z, 0.008, -0.012); if (Math.random() < 0.3) this.audio.drip(); }
        this.drops.splice(i, 1); continue;
      }
      this.dropArr[n * 3] = d.p.x; this.dropArr[n * 3 + 1] = d.p.y; this.dropArr[n * 3 + 2] = d.p.z; n++;
    }
    this.dropPts.geometry.setDrawRange(0, n); this.dropPts.geometry.attributes.position.needsUpdate = true;
  }
  #updateFalling(dt) {
    if (!this.falling) return;
    for (const f of this.falling) {
      if (!f.toNet && f.splashed && (f.swim = (f.swim ?? 1.6) - dt) > 0) {
        // 수면 바로 아래(2~4cm)에서 꼬리를 치며 달아남 → 탁한 물에서도 잠깐 보임
        if (!f.dir) { const a = rand(0, Math.PI * 2); f.dir = new THREE.Vector3(Math.cos(a), 0, -Math.abs(Math.sin(a))); f.s.root.rotation.set(0, Math.atan2(-f.dir.z, f.dir.x) + Math.PI, 0); }
        f.p.addScaledVector(f.dir, dt * 0.35); f.p.y += (-0.03 - f.p.y) * Math.min(1, dt * 6);
        if (Math.random() < dt * 6) this.ripple.drop(f.p.x, f.p.z, 0.015, -0.006);
        f.s.root.position.copy(f.p); f.s.update(dt, 'water', 1.4); continue;
      }
      f.v.y -= 9.81 * dt * (f.p.y > 0 ? 1 : 0.06); f.p.addScaledVector(f.v, dt);
      if (f.p.y < 0 && !f.splashed) { f.splashed = true; this.ripple.drop(f.p.x, f.p.z, 0.05, -0.06); this.audio.splash(0.8); if (f.toNet) setTimeout(() => this.audio.clink(), 60); f.v.multiplyScalar(0.2); if (!f.toNet) f.p.y = -0.03; }
      if (f.p.y <= 0 && !f.toNet && !f.splashed) f.splashed = true;
      f.s.root.position.copy(f.p); f.s.update(dt, f.p.y > 0 ? 'hang' : 'water', 1);
      if (f.p.y < -0.25) {
        if (f.toNet) this.#keepInNet(f.s, f.info); else f.s.dispose();
        f.done = true;
      }
    }
    this.falling = this.falling.filter((f) => !f.done);
  }
  // 살림망 속에 쌓임 (물속이라 탁도에 따라 보이거나 안 보임)
  #keepInNet(s, info) { this.netLife.add(s, info || { species: 'prawn' }); }

  // 살림망이 화면 안에 있나 (안 보이면 생물 움직임을 3프레임에 한 번만 계산)
  #netInView() { const K = this.room.keepnet.position; this.ndc.set(K.x, SCENE.waterY - 0.15, K.z).project(this.camera); return Math.abs(this.ndc.x) < 1.2 && Math.abs(this.ndc.y) < 1.2 && this.ndc.z < 1; }

  get focus() {
    const L = this.line;
    if (this.state === 'net') { const K = this.room.keepnet.position, k = SCENE.keepnet; return new THREE.Vector3(K.x, SCENE.waterY + k.above - k.height + (this.netLastH || 0) + 0.06, K.z); }
    if (this.state === 'landing' && this.landPhase !== 'net' && this.catches.length) { const h = L.getP(L.hooks[this.landSlot], [0, 0, 0]); return new THREE.Vector3(h[0], h[1] - this.catches[0].info.len * 0.5, h[2]); }
    if ((this.state === 'hooked' || this.state === 'landing') && this.catches.length) { const h = L.getP(L.hooks[this.catches[0].slot], [0, 0, 0]); return new THREE.Vector3(h[0], Math.max(h[1], -0.05), h[2]); }
    if (this.state === 'rebait' && this.timer > 0.15) { const h = L.getP(L.hooks[0], [0, 0, 0]); return new THREE.Vector3(h[0], h[1] - 0.2, h[2] - 0.15); }
    const b = L.getP(L.beadIdx[2], [0, 0, 0]); return new THREE.Vector3(b[0], Math.min(b[1], 0.05), Math.min(b[2], -0.6));
  }

  update(dt) {
    this.time += dt;
    const L = this.line, rod = this.rod;
    this.netLife.update(dt, this.state === 'net' || this.#netInView());
    this.input.update(dt);
    if (this.state === 'fishing' || this.state === 'hooked') rod.setIntent(this.input.dPitch, this.input.dYaw);
    rod.load = L.tension;
    rod.update(dt);
    L.tipTarget = [rod.restTip.x, rod.restTip.y, rod.restTip.z];

    const sk = L.getP(L.sinkerIdx, [0, 0, 0]);
    const rigInWater = sk[1] < -0.05;
    // 이용 시간이 없으면(시작 전·끝난 뒤) 입질 없음
    const paid = !this.settlement || this.settlement.free || this.settlement.active; // 무료 플레이면 언제나 입질
    if (this.settlement) this.bite.houseRate = this.settlement.house.rate;
    if (this.state === 'fishing') { if (rigInWater && paid) this.bite.update(dt); else if (this.bite.state !== 'idle') this.bite.reset(); }
    this.#fishingAids(dt, rigInWater);
    if (this.state === 'rebait') this.#updateRebait(dt);
    if (this.state === 'moving') this.#updateMoving(dt);
    if (this.state === 'hooked') this.#updateHooked(dt);
    if (this.state === 'landing') this.#updateLanding(dt);
    if (this.state === 'net') this.#updateNet(dt);

    this.acc = (this.acc || 0) + dt;
    let steps = 0;
    while (this.acc >= 1 / 60 && steps < 4) { L.step(1 / 60, this.time); this.acc -= 1 / 60; steps++; }
    const tip = L.getP(0, [0, 0, 0]);
    rod.shape(new THREE.Vector3(tip[0], tip[1], tip[2]), dt);

    this.strikeCool -= dt;
    const v = rod.restTipVel; const spd = Math.hypot(v.x, v.y, v.z * 0.5);
    if (this.state === 'fishing' && rigInWater && this.strikeCool <= 0 && (this.input.active || this.input.keyLift || this.input.simulated) && (v.y > HOOKSET.minTipSpeed || (spd > HOOKSET.minTipSpeed * 1.25 && v.y > -0.1))) this.#strike(spd);

    if (L.tension > 0.25 && L.tension - this.lastTension > 0.15 && this.time - this.tickT > 0.12) { this.audio.lineTick(L.tension); this.tickT = this.time; }
    this.lastTension = L.tension;
    this.shake = Math.max(0, this.shake - dt * 3);
    this.recoil = Math.max(0, (this.recoil || 0) - dt * 4);

    L.beadIdx.forEach((i, b) => {
      const y = L.pos[i * 3 + 1]; const vy = (y - this.prevBeadY[b]) / dt; this.prevBeadY[b] = y;
      if (y > -0.012 && y < 0.01 && Math.abs(vy) > 0.006) this.ripple.drop(L.pos[i * 3], L.pos[i * 3 + 2], 0.006, clamp(-vy * 0.012, -0.004, 0.004));
    });
    for (let i = 1; i < L.nMain; i++) {
      const y0 = L.pos[(i - 1) * 3 + 1], y1 = L.pos[i * 3 + 1];
      if ((y0 > 0) !== (y1 > 0)) {
        const sp = Math.hypot((L.pos[i * 3] - L.prev[i * 3]) * 60, (L.pos[i * 3 + 2] - L.prev[i * 3 + 2]) * 60);
        if (sp > 0.03) this.ripple.drop(L.pos[i * 3], L.pos[i * 3 + 2], 0.006, Math.min(0.006, sp * 0.01));
      }
    }
    this.#updateDrops(dt);
    this.#updateFalling(dt);
    this.bubbles.update(dt, this.time);
    this.life.update(dt, this.time, this.state === 'fishing' ? L.anchor : null);
    if (this.bubbles.popCount > 0) { const n = Math.min(3, this.bubbles.popCount); for (let i = 0; i < n; i++) if (Math.random() < 0.06) this.audio.bubble(); this.bubbles.popCount = 0; }
    if (!this.skipFx) this.ripple.update(2);
    this.rigView.update();
    this.hud.guide(this.diff.guide && this.state === 'fishing' ? this.bite.readiness : 0);
    this.hud.tension?.(this.state === 'hooked' ? L.tension : 0);
  }
}
