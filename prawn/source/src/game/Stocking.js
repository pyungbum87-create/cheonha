import { STOCKING, SCENE } from '../config/balance.js';

const rnd = (a, b) => a + Math.random() * (b - a);

// 放虾(방류) 행사: 이용 시간 중 정해진 간격마다 직원이 양동이로 새우를 풀어 줌.
// 연출(직원 카드·물보라·소리·알림) + 잠깐 입질 증가(내 입질 eventRate, 손님 boost) → 시간이 지나며 평소로
export class Stocking {
  constructor({ bite, patrons, staff, ripple, audio, hud, t }) {
    Object.assign(this, { bite, patrons, staff, ripple, audio, hud, t });
    this.next = rnd(...STOCKING.first); this.phase = null; this.boostT = 0;
  }
  get boosting() { return this.boostT > 0; }
  // active: 이용 시간이 흐르는 중일 때만 시계가 감
  update(dt, active, cam) {
    this.staff?.update(dt, cam);
    if (this.boostT > 0) {
      this.boostT = Math.max(0, this.boostT - dt);
      const k = 1 + (STOCKING.boost - 1) * Math.min(1, this.boostT / (STOCKING.boostTime * 0.6));
      this.bite.eventRate = k; if (this.patrons) this.patrons.boost = k;
    } else { this.bite.eventRate = 1; if (this.patrons) this.patrons.boost = 1; }
    if (this.phase) return this.#run(dt);
    if (!active) return;
    this.next -= dt;
    if (this.next <= 0) this.start();
  }
  start() {
    // 맞은편 손님 5자리 사이 빈틈(1~4번째 사이) 중 하나에 섬
    const T = SCENE.tank, k = 1 + Math.floor(Math.random() * 4); this.x = T.minX + 0.5 + (T.maxX - T.minX - 1) * (k / 5);
    this.phase = 'come'; this.pt = 0; this.n = 0;
    this.staff?.show(this.x); this.hud.toast(this.t('stockSoon'));
  }
  #run(dt) {
    this.pt += dt;
    if (this.phase === 'come' && this.pt > 2.2) { this.phase = 'pour'; this.pt = 0; this.staff?.pour(true); this.hud.toast(this.t('stockNow')); }
    else if (this.phase === 'pour') {
      // 양동이에서 쏟아지는 물·새우: 0.25초 간격으로 물보라
      if (this.n < STOCKING.splashes && this.pt > this.n * 0.25) {
        const T = SCENE.tank, x = this.x + rnd(-0.35, 0.35), z = T.minZ + rnd(0.25, 0.9);
        this.ripple.drop(x, z, rnd(0.05, 0.12), rnd(0.03, 0.07)); if (this.n % 2 === 0) this.audio.farSplash?.();
        this.n++;
      }
      if (this.pt > STOCKING.splashes * 0.25 + 0.6) { this.phase = 'leave'; this.pt = 0; this.staff?.pour(false); this.boostT = STOCKING.boostTime; }
    } else if (this.phase === 'leave' && this.pt > 1.5) { this.staff?.hide(); this.phase = null; this.next = rnd(...STOCKING.every); }
  }
}
