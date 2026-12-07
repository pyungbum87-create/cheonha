// =====================================================================
// 4. 화면 (망령 프로젝트의 그리기 엔진 재사용: 인스턴싱·세로 정렬·겹침 생략·2배 해상도)
// =====================================================================
const $ = s => document.querySelector(s);
const bgC = $("#bg"), glC = $("#gl"), ovC = $("#ov"), bg = bgC.getContext("2d", { alpha: false }) /* 2026-12-06: 바닥은 늘 화면을 꽉 채우므로 불투명(합성 비용↓) */, ov = ovC.getContext("2d");
/** 전장 글씨: 최소 12px + 검은 외곽선(어떤 바닥 위에서도 읽히게).
 *  2026-12-06 끊김: 매 프레임 strokeText 36번(둥근 이음 외곽선)이 폰 GPU 쪽에서 비쌈 → 같은 글자(내용·글꼴·색·정렬·배율)는
 *  한 번만 그려 두고(최대 600개) 이후엔 그림 한 장으로 찍는다. 회전·기울임·최대 폭·그림자가 있으면 원래대로 그림 */
class OutlineText {
  static #map = new Map(); static #max = 600; static #t = 0; static #made = 0; /* 한 프레임(16ms)에 새로 만드는 글자는 6개까지 — 색이 매 프레임 바뀌는 글자(흐려지는 알림)가 캐시를 휘젓지 않게 */
  static paint(g, raw, t, x, y, mw) { const f = g.font, m = f.match(/(\d+(?:\.\d+)?)px/); if (m && +m[1] < 12) g.font = f.replace(m[0], "12px");
    if (!g.noStroke) { const lw = g.lineWidth, ss = g.strokeStyle, lj = g.lineJoin, sb = g.shadowBlur; g.shadowBlur = 0; g.lineJoin = "round"; g.lineWidth = OutlineText.#lw(g.font); g.strokeStyle = "rgba(0,0,0,.85)"; mw ? g.strokeText(t, x, y, mw) : g.strokeText(t, x, y); g.lineWidth = lw; g.strokeStyle = ss; g.lineJoin = lj; g.shadowBlur = sb; }
    mw ? raw(t, x, y, mw) : raw(t, x, y); g.font = f; }
  static draw(g, raw, t, x, y, mw) { const m = g.getTransform();
    if (mw !== undefined || g.noStroke || m.b || m.c || m.a !== m.d || typeof g.fillStyle !== "string" || g.fillStyle[0] !== "#") /* 색이 rgba로 매 프레임 바뀌는 글자(흐려지는 숫자)는 캐시하지 않음 */ return OutlineText.paint(g, raw, t, x, y, mw);
    const cv = OutlineText.#get(g, String(t), m.a); if (!cv) return OutlineText.paint(g, raw, t, x, y, mw);
    const sb = g.shadowBlur; g.shadowBlur = 0; g.drawImage(cv, x - cv.ox, y - cv.oy, cv.width / m.a, cv.height / m.a); g.shadowBlur = sb; } /* 그림자(깃발 글자의 흐린 그림자)도 캐시 안에 미리 그려 둠 */
  static #lw(font) { return Math.max(3, (parseFloat(font.match(/(\d+(?:\.\d+)?)px/)?.[1]) || 12) / 4); }
  static #get(c, t, sc) { if (!t) return null; const M = OutlineText.#map, key = c.font + "|" + c.fillStyle + "|" + c.textAlign + "|" + c.textBaseline + "|" + sc + "|" + (c.shadowBlur ? c.shadowBlur + c.shadowColor : "") + "|" + t; let cv = M.get(key); if (cv) { M.delete(key); M.set(key, cv); return cv; }
    const now = performance.now(); if (now - OutlineText.#t > 16) { OutlineText.#t = now; OutlineText.#made = 0; } if (++OutlineText.#made > 6) return null;
    const f = c.font, mm = f.match(/(\d+(?:\.\d+)?)px/), font = mm && +mm[1] < 12 ? f.replace(mm[0], "12px") : f; c.font = font; const me = c.measureText(t); c.font = f;
    const pad = Math.ceil(OutlineText.#lw(font) / 2 + c.shadowBlur * 2) + 2, L = Math.ceil(me.actualBoundingBoxLeft || 0), R = Math.ceil(me.actualBoundingBoxRight || me.width), A = Math.ceil(me.actualBoundingBoxAscent || 12), D = Math.ceil(me.actualBoundingBoxDescent || 4);
    const w = L + R + pad * 2, h = A + D + pad * 2; if (w * sc > 1024 || h * sc > 256) return null;
    cv = document.createElement("canvas"); cv.width = Math.ceil(w * sc); cv.height = Math.ceil(h * sc); const g = cv.getContext("2d"); g.scale(sc, sc);
    g.font = font; g.textAlign = c.textAlign; g.textBaseline = c.textBaseline; g.fillStyle = c.fillStyle; if (c.shadowBlur) { g.shadowColor = c.shadowColor; g.shadowBlur = c.shadowBlur; } OutlineText.paint(g, g.fillText.bind(g), t, pad + L, pad + A); cv.ox = pad + L; cv.oy = pad + A;
    M.set(key, cv); if (M.size > OutlineText.#max) { const k0 = M.keys().next().value, o = M.get(k0); o.width = o.height = 0; M.delete(k0); } return cv; }
}
for (const g of [bg, ov]) { const raw = g.fillText.bind(g); g.fillText = function (t, x, y, mw) { OutlineText.draw(this, raw, t, x, y, mw); }; }
let SW, SH, DPR, BD, OD, quality = "auto", qLevel = 2, liteFx = false; /* liteFx: 버벅일 때 먼저 끄는 잔효과(구름·낙엽) */
const cam = { x: 375, y: 1300, z: 1, zf: 1, tz: 1, follow: true, followAt: 0, level: -1 };
let topH = 64, botH = 130;
function resize() {
  SW = innerWidth; SH = innerHeight;
  const dev = Math.min(3, devicePixelRatio || 1);
  DPR = quality === "high" ? dev : quality === "low" ? 1 : Math.min(qLevel, dev); BD = Math.min(1.25, DPR); OD = Math.min(2, DPR); /* 2026-12-07 끊김: 바닥·성벽 층(bg)은 1.25배까지(매 화면 통째로 다시 칠하는 층이라 점 수가 곧 부담), 병사(gl)·글씨(ov)는 선명하게 */
  /* 2026-12-07 끊김: 폰은 주소창이 들어가고 나올 때마다 resize가 오는데, 캔버스 크기를 다시 넣으면 크기가 같아도 통째로 새로 만들어져 한 번 크게 멈춘다 → 바뀐 것만 */
  const fit = (cv, w, h) => { w = Math.round(w); h = Math.round(h); if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h; };
  fit(glC, SW * DPR, SH * DPR); fit(bgC, SW * BD, SH * BD); fit(ovC, SW * OD, SH * OD);
  topH = $("#top").getBoundingClientRect().bottom + 12; /* 2026-12-04: 위 유리판이 떠 있고 단추 글자가 아래로 나옴 */ botH = $("#bot").style.visibility === "hidden" ? 0 : $("#bot").getBoundingClientRect().height; document.documentElement.style.setProperty("--botH", Math.round(botH) + "px"); /* 2026-12-06: 단추 높이를 실제 부대 막대 높이에 맞춤(전엔 130 고정이라 단추가 붕 떠 있었음) */
}
const baseZ = () => Math.min(SW, SH * 0.62) / 760;
const w2s = (x, y) => [(x - cam.x) * cam.z + SW / 2, (y - cam.y - fieldElev(x, y)) * cam.z + topH + (SH - topH - botH) / 2]; /* 삼국지 천하대결: 언덕·성벽 위는 높이만큼 위로 */
const s2w = (sx, sy) => [(sx - SW / 2) / cam.z + cam.x, (sy - topH - (SH - topH - botH) / 2) / cam.z + cam.y];

// 도형 텍스처 (위쪽이 정면): 흰 몸통 + 검은 디테일 → 진영 색을 곱해서 칠함
function tex(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.lineJoin = "round"; f(g, w, h); return c; }
const SPR = {
  shield: tex(64, 64, g => { g.fillStyle = "#fff"; g.strokeStyle = "#111"; g.lineWidth = 4; g.beginPath(); g.arc(32, 36, 16, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = "#d9d9d9"; g.fillRect(12, 10, 40, 12); g.strokeRect(12, 10, 40, 12); }),
  spear: tex(64, 64, g => { g.fillStyle = "#fff"; g.strokeStyle = "#111"; g.lineWidth = 4; g.beginPath(); g.arc(32, 38, 14, 0, 6.3); g.fill(); g.stroke(); g.strokeStyle = "#111"; g.lineWidth = 5; g.beginPath(); g.moveTo(42, 40); g.lineTo(42, 2); g.stroke(); g.fillStyle = "#eee"; g.beginPath(); g.moveTo(42, 0); g.lineTo(36, 10); g.lineTo(48, 10); g.closePath(); g.fill(); }),
  archer: tex(64, 64, g => { g.fillStyle = "#fff"; g.strokeStyle = "#111"; g.lineWidth = 4; g.beginPath(); g.arc(32, 38, 13, 0, 6.3); g.fill(); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(32, 30, 18, 3.6, 5.8); g.stroke(); }),
  cavalry: tex(64, 96, g => { g.fillStyle = "#cfcfcf"; g.strokeStyle = "#111"; g.lineWidth = 4; g.beginPath(); g.ellipse(32, 52, 15, 36, 0, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(32, 50, 12, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = "#111"; g.fillRect(29, 10, 6, 10); }),
  dot: tex(32, 32, g => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }),
  white: tex(8, 8, g => { g.fillStyle = "#fff"; g.fillRect(0, 0, 8, 8); }),
};
let REG = {}, ATL, MSK;
// G1.3: 실제 병사 그림 (지피티 승인 4병종 + 기병 대장). 원본 정렬·진영색 마스크(창날·칼날 제외)는 검수판과 같은 처리
const ARTI = { ok: false, col: null, mask: null };
// G1.3 지형·깃발·효과 (지피티 승인 53~59, 화면 전용)
const FXI = {}; for (const k in FXA) { const i = new Image(); i.onload = () => FXI[k] = i; i.src = FXA[k]; }
/* 새 효과는 표로 더함 (if 사슬을 늘리지 않음) */
const GMODE_NEXT = { follow: "charge", charge: "follow" }, GMODE_SAY = { follow: "동료: 내 곁을 지켜라", charge: "동료: 돌격하라!" }, GMODE_UI = { follow: ["호위", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/></svg>'], charge: ["돌격", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19L18 6"/><path d="M14 5h5v5"/><path d="M7 14l3 3"/><path d="M4 20l2-2"/></svg>'] }; /* 2026-12-04 A안: 그림문자 → 선 그림 */
const FORM_VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, FM = { on: false, sticky: false, dir: null, timer: 0 };
const FORM_ICON = { round: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.8" class="f"/>', wedge: '<path d="M12 3.5l8.5 15.5h-17z"/><circle cx="12" cy="13" r="1.6" class="f"/>', wing: '<path d="M2.5 6.5c3 9 16 9 19 0"/><circle cx="12" cy="10" r="1.8" class="f"/>', column: '<path d="M12 2.5v19"/><circle cx="12" cy="6.5" r="1.7" class="f"/><circle cx="12" cy="12" r="1.7" class="f"/><circle cx="12" cy="17.5" r="1.7" class="f"/>' },
  FORM_BASE = '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>', LOCK_ICON = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';