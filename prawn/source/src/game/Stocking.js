import { STOCKING, SCENE } from '../config/balance.js';

const rnd = (a, b) => a + Math.random() * (b - a);

// 放虾(방류) 행사: 이용 시간 중 정해진 간격마다 직원이 양동이로 새우를 풀어 줌.
// 연출(직원 카드·물보라·소리·알림) + 잠깐 입질 증가(내 입질 eventRate, 손님 boost) → 시간이 지나며 평소로
export class Stocking {
  constructor({ bite, patrons, staff, ripple, audio, hud, t, stock }) {
    Object.assign(this, { bite, patrons, staff, ripple, audio, hud, t, stock });
    this.next = rnd(...STOCKING.first); this.phase = null; this.boostT = 0;
  }
  get boosting() { return this.boostT > 0; }
  // active: 이용 시간이 흐르는 중일 때만 시계가 감
  update(dt, active, cam) {
    this.#landed(this.staff?.update(dt, cam) || []);
    if (this.boostT > 0) {
      this.boostT = Math.max(0, this.boostT - dt);
      this.since = (this.since || 0) + dt;
      const k = 1 + (STOCKING.boost - 1) * Math.min(1, this.since / STOCKING.ramp) * Math.min(1, this.boostT / (STOCKING.boostTime * 0.6));
      this.bite.eventRate = k; if (this.patrons) this.patrons.boost = k;
    } else { this.bite.eventRate = 1; if (this.patrons) this.patrons.boost = 1; }
    if (this.phase) return this.#run(dt);
    if (!active) return;
    this.next -= dt;
    if (this.next <= 0) this.start(this.eyeX || 0);
  }
  // eyeX: 내 자리(가로 위치). 내 맞은편 쪽 손님 사이 빈틈 중 가장 가까운 곳에 직원이 섬 → 어느 자리에서든 정면에 보임
  // 가족 대결처럼 모두 같은 장면을 봐야 할 때는 fixedX(공유 위치)를 넘김
  // 손님 5자리 사이 빈틈 k(1~4)의 가로 위치
  static gapX(k) { const T = SCENE.tank; return T.minX + 0.5 + (T.maxX - T.minX - 1) * (k / 5); }
  start(eyeX = 0, fixedK = null, add = null) {
    const gaps = [1, 2, 3, 4].map((k) => Stocking.gapX(k));
    this.x = fixedK ? Stocking.gapX(fixedK) : gaps.reduce((a, b) => (Math.abs(b - eyeX) < Math.abs(a - eyeX) ? b : a));
    this.addN = add; this.eyeX = eyeX;
    this.audio.shout?.('放虾啦！', this.#pan());
    this.phase = 'come'; this.pt = 0; this.n = 0;
    this.staff?.show(this.x); this.hud.toast(this.t('stockSoon'));
  }
  // 카메라가 살짝 직원 쪽을 볼 만한 때(오는 중·붓는 중). 입질·챔질 중이면 main에서 무시
  get watchTarget() { return this.phase === 'come' || this.phase === 'pour' ? { x: this.x, y: SCENE.waterY + 0.55, z: SCENE.tank.minZ - 0.2 } : null; }
  #run(dt) {
    this.pt += dt;
    if (this.phase === 'come' && this.pt > 2.2) { this.phase = 'pour'; this.pt = 0; this.staff?.pour(true); this.hud.toast(this.t('stockNow')); this.audio.pourAt?.(this.#pan(), this.#dist()); }
    else if (this.phase === 'pour' && this.pt > STOCKING.pour) {
      this.phase = 'leave'; this.pt = 0; this.staff?.pour(false); this.boostT = STOCKING.boostTime; this.since = 0;
      this.stock?.add(this.addN ?? STOCKING.add[0] + Math.floor(Math.random() * (STOCKING.add[1] - STOCKING.add[0] + 1)));
    } else if (this.phase === 'leave' && this.pt > 1.5) { this.staff?.hide(); this.phase = null; this.next = rnd(...STOCKING.every); }
  }
  // 공간 음향: 직원 위치가 내 왼쪽/오른쪽 어디인지(-1~1), 얼마나 먼지(m)
  #pan() { return Math.max(-0.9, Math.min(0.9, ((this.x ?? 0) - (this.eyeX ?? 0)) / 3)); }
  #dist() { return Math.hypot((this.x ?? 0) - (this.eyeX ?? 0), SCENE.tank.minZ - 0.6); }
  // 물줄기·새우가 수면에 닿은 곳마다 물결·소리
  #landed(list) {
    for (const l of list) { this.ripple.drop(l.x, l.z, l.big ? 0.05 : 0.025, l.big ? 0.03 : 0.012); if (l.big && Math.random() < 0.5) this.audio.splashAt?.(this.#pan(), this.#dist()); }
  }
}
