// 한 번 접속에서 실제로 화면을 보고 있던 시간을 재서, 1·5·15·30·60분을 넘길 때마다 한 번씩 알려 준다(통계용).
// 화면이 가려져 있는 동안(document.hidden)은 세지 않는다.
const MARKS = [1, 5, 15, 30, 60];
const TICK = 15; // 초

export class PlayTimer {
  #sec = 0; #next = 0; #onMark;
  constructor(onMark) {
    this.#onMark = onMark;
    setInterval(() => this.#tick(), TICK * 1000);
  }
  #tick() {
    if (document.hidden || this.#next >= MARKS.length) return;
    this.#sec += TICK;
    while (this.#next < MARKS.length && this.#sec >= MARKS[this.#next] * 60) this.#onMark(MARKS[this.#next++]);
  }
}
