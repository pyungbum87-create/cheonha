// =====================================================================
// 시간·날씨 (화면 전용, 전투 결과에 영향 없음)
//  - Weather: 공통 틀. 하위 클래스는 draw()만 구현(다형성). 판 데이터 weather: "rain" 처럼 고른다.
//  - 시험: 주소에 ?weather=rain|fog|night|dusk|snow|dawn 을 붙이면 어느 판이든 덮어쓴다(개발용).
// =====================================================================
class Weather {
  constructor() { if (new.target === Weather) throw new Error("Weather는 추상 클래스입니다"); }
  /** 위층 캔버스에 날씨를 그린다. 하위 클래스가 반드시 구현. */
  draw(c, w, h, now) { throw new Error(this.constructor.name + ".draw()를 구현해야 합니다"); }
}
class Tint extends Weather { // 색만 덮는 시간대 (새벽·석양·밤)
  constructor(top, bottom) { super(); this.top = top; this.bottom = bottom; }
  draw(c, w, h) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, this.top); g.addColorStop(1, this.bottom); c.fillStyle = g; c.fillRect(0, 0, w, h); }
}
class Night extends Tint { constructor() { super("rgba(10,16,40,.55)", "rgba(10,16,40,.35)"); }
  draw(c, w, h, now) { super.draw(c, w, h); const g = c.createRadialGradient(w / 2, h * 0.55, 40, w / 2, h * 0.55, Math.max(w, h) * 0.7); g.addColorStop(0, "rgba(255,170,80,.10)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); } }
class Particles extends Weather { // 떨어지는 입자 (비·눈)
  constructor(n, color, speed, len, tint) { super(); this.n = n; this.color = color; this.speed = speed; this.len = len; this.tint = tint; }
  draw(c, w, h, now) {
    if (this.tint) { c.fillStyle = this.tint; c.fillRect(0, 0, w, h); }
    c.strokeStyle = this.color; c.fillStyle = this.color; c.lineWidth = 1.2; const t = now / 1000;
    for (let k = 0; k < this.n; k++) { const sx = (k * 97.13) % w, ph = (k * 0.61) % 1, y = ((t * this.speed + ph * h) % (h + 40)) - 20, x = (sx + y * 0.18) % w;
      if (this.len) { c.beginPath(); c.moveTo(x, y); c.lineTo(x - this.len * 0.18, y - this.len); c.stroke(); } else { c.beginPath(); c.arc(x + Math.sin(t + k) * 6, y, 1.8, 0, 6.283); c.fill(); } }
  }
}
class Rain extends Particles { constructor() { super(140, "rgba(190,210,235,.45)", 900, 14, "rgba(40,55,75,.22)"); } }
class Snow extends Particles { constructor() { super(110, "rgba(255,255,255,.85)", 70, 0, "rgba(210,225,240,.12)"); } }
class Fog extends Weather {
  draw(c, w, h, now) { const t = now / 1000; for (let k = 0; k < 4; k++) { const y = h * (0.15 + k * 0.22) + Math.sin(t * 0.3 + k) * 20, g = c.createLinearGradient(0, y - 90, 0, y + 90);
    g.addColorStop(0, "rgba(220,225,230,0)"); g.addColorStop(0.5, "rgba(220,225,230,.32)"); g.addColorStop(1, "rgba(220,225,230,0)"); c.fillStyle = g; c.fillRect(0, y - 90, w, 180); } }
}
const WEATHER = { overcast: () => new Tint("rgba(70,80,95,.25)", "rgba(60,65,75,.18)"), dust: () => new Particles(70, "rgba(190,160,110,.35)", 140, 0, "rgba(170,130,80,.18)"), night: () => new Night(), dusk: () => new Tint("rgba(255,120,40,.18)", "rgba(120,40,60,.22)"), dawn: () => new Tint("rgba(150,170,220,.20)", "rgba(255,190,140,.10)"), rain: () => new Rain(), snow: () => new Snow(), fog: () => new Fog() };
let weatherNow = null, weatherKey = null;
/** 지금 판의 날씨를 그린다. 날씨가 없는 판은 아무것도 그리지 않는다. */
function drawWeather(c, W, now) {
  let k = W.def.weather || null; try { const q = new URLSearchParams(location.search).get("weather"); if (q && WEATHER[q]) k = q; } catch (e) {}
  if (k !== weatherKey) { weatherKey = k; weatherNow = k && WEATHER[k] ? WEATHER[k]() : null; }
  if (weatherNow) weatherNow.draw(c, SW, SH, now);
}
