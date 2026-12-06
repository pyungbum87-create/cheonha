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
  DPR = quality === "high" ? dev : quality === "low" ? 1 : Math.min(qLevel, dev); BD = Math.min(1.5, DPR); OD = Math.min(2, DPR); /* 2026-12-06 끊김: 바닥·성벽 층(bg)만 1.5배까지(그리는 점 44% 줄임), 병사(gl)·글씨(ov)는 선명하게 그대로 */
  glC.width = Math.round(SW * DPR); glC.height = Math.round(SH * DPR);
  bgC.width = Math.round(SW * BD); bgC.height = Math.round(SH * BD); ovC.width = Math.round(SW * OD); ovC.height = Math.round(SH * OD);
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
function formDir(dx, dy) { if (Math.hypot(dx, dy) < 26) return null; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"); }
function formHi(d) { for (const o of document.querySelectorAll("#formMenu [data-fd]")) o.classList.toggle("hi", o.dataset.fd === d); const t = document.getElementById("formTip"), F = d && FORMS[FORM_DIR[d]]; if (t) t.textContent = F && W && (W.def.forms || []).includes(FORM_DIR[d]) ? F.tip : "밀어서 고르기 · 가운데로 돌아오면 취소"; }
function formMenuOpen(on) { UI.formOpen = on; const m = document.getElementById("formMenu"); document.body.classList.toggle("formopen", !!on); if (!on) { m.style.display = "none"; FM.sticky = false; return; } const r = document.getElementById("formBtn").getBoundingClientRect(), fs = (W && W.def.forms) || [];
  m.style.left = (r.left + r.width / 2) + "px"; m.style.top = (r.top + r.height / 2) + "px";
  m.innerHTML = `<div id="formTip"></div>` + Object.keys(FORM_DIR).map(d => { const k = FORM_DIR[d], F = FORMS[k], ok = fs.includes(k), [vx, vy] = FORM_VEC[d]; return `<button data-fd="${d}" class="fo${ok ? "" : " lock"}${W && W.form === k ? " cur" : ""}" style="left:${vx * 70}px;top:${vy * 70}px" ${ok ? "" : "disabled"} aria-label="${F.nm}"><svg viewBox="0 0 24 24" aria-hidden="true">${ok ? FORM_ICON[k] : LOCK_ICON}</svg><span>${ok ? F.nm : "잠김"}</span></button>`; }).join("");
  m.style.display = "block"; formHi(FM.dir); }
function formPick(d) { const k = FORM_DIR[d]; if (W && k && (W.def.forms || []).includes(k) && !(W.formCd > 0)) enqueue({ k: "form", f: k }); formMenuOpen(false); }
function setFormBtn() { const b = document.getElementById("formBtn"), k = W && W.form; if (!b) return; b.innerHTML = `<span class="gi"><svg viewBox="0 0 24 24" aria-hidden="true">${k ? FORM_ICON[k] : FORM_BASE}</svg></span><span class="gl">${k ? FORMS[k].nm : "진형"}</span>`; }
/* 2026-12-05 지휘 단추 (사장님 "무쌍 라인에 전군 명령을 두면 아래 전군 선택은 필요 없지 않나" → 지피티 상의 '전군 지휘 UI 비교'):
   업계식 '마킹 메뉴' — 누른 채 밀었다 떼면 한 번에 명령(숙련), 톡 누르면 펼친 채 두고 눌러 고름(초보). 방향 고정: 위 돌격 · 아래 따르라 · 왼 방어 · 오른 후퇴.
   군단 전체 + 동료 장수에게 함께. 진형은 따로(지휘와 조합되는 개념). 아래 [전군]은 '전군을 한 곳으로 보내기'용으로만 남김(전술 줄 없음) */
const CMD_DIR = { up: "charge", down: "follow", left: "defend", right: "retreat" };
const CMD_UI = { charge: ["돌격", '<path d="M5 19L18 6"/><path d="M14 5h5v5"/><path d="M7 14l3 3"/><path d="M4 20l2-2"/>'], follow: ["따르라", '<circle cx="12" cy="7" r="3"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>'],
  defend: ["방어", '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/>'], retreat: ["후퇴", '<path d="M12 4v14"/><path d="M6 13l6 6 6-6"/>'] };
const CMD_GM = { charge: "charge", follow: "follow", defend: "follow", retreat: "follow" }; /* 동료 장수: 돌격만 적에게, 나머지는 내 곁 */
const CMD_SAY = { charge: "전군 돌격!", follow: "전군, 나를 따르라!", defend: "전군 제자리 사수!", retreat: "전군 후퇴!" };
const CMD_ARMY = { /* 군단 명령 (명령 종류 → 함수). 기존 전술 함수를 그대로 씀 */
  charge: L => canTactic("charge", L) ? cmdTactic("charge", L, "cmd") : (showBanner("가까운 적이 없다"), false),
  defend: L => cmdTactic("defend", L, "cmd"), retreat: L => cmdTactic("retreat", L, "cmd"), follow: L => cmdFollow(L) };
function cmdArmy() { const out = []; for (const C of aliveCorps()) for (const id of C.squads) { const q = W.squads[id]; if (q && q.alive && !q.npc) out.push(q); } return out; }
function cmdFollow(L) { if (tacticLocked(L) > 0) { showBanner(`전술 재정비 중 ${tacticLocked(L).toFixed(1)}초`); return false; } const h = W.heroI; if (h === undefined || !W.alive[h]) return false;
  const gx = W.x[h], gy = W.y[h] + 70, E = nearestEnemyTo(gx, gy); let fx = 0, fy = -1; if (E) { const d = Math.hypot(E.cx - gx, E.cy - gy) || 1; fx = (E.cx - gx) / d; fy = (E.cy - gy) / d; }
  const tg = L.length === 1 ? [[L[0], gx, gy, [fx, fy]]] : battleLine(L, gx, gy, fx, fy); for (const o of tg) { const c = clampField(o[1], o[2]); o[1] = c[0]; o[2] = c[1]; UI.pings.push({ x: o[1], y: o[2], t: performance.now(), c: "#e3b653" }); }
  enqueue({ k: "orders", tag: "rally", list: tg.map(([q, x, y, f]) => [q.id, { kind: "move", tx: x, ty: y, face: f }]) }); return true; }
function cmdItems() { const army = W ? cmdArmy().length > 0 : false, g = W && W.squads.some(S => S.guard && S.alive); return Object.keys(CMD_DIR).map(d => { const k = CMD_DIR[d], ok = army || (g && (k === "charge" || k === "follow")); return { d, nm: CMD_UI[k][0], ic: CMD_UI[k][1], ok, cur: W && W.cmdLast === k }; }); }
function cmdPick(d) { const k = CMD_DIR[d]; if (!W || !k) return; const L = cmdArmy(); let did = false; if (L.length) did = CMD_ARMY[k](L) !== false;
  if (W.squads.some(S => S.guard && S.alive)) { enqueue({ k: "gmode", m: CMD_GM[k] }); did = true; } if (!did) return; W.cmdLast = k; setGModeBtn(document.getElementById("gCharge"), k); showBanner(CMD_SAY[k]); SFX.play("ui"); }
/** 마킹 메뉴(누르고 밀기 4방향) — 단추 하나와 펼침 메뉴 하나를 묶는다. items()가 4칸 {d,nm,ic,ok,cur}, pick(d)가 실행 */
class MarkMenu {
  constructor(btnId, menuId, o) { this.b = document.getElementById(btnId); this.m = document.getElementById(menuId); this.o = o; this.st = { on: false, sticky: false, dir: null, timer: 0, id: -1 }; if (!this.b || !this.m) return;
    const S = this.st, b = this.b;
    b.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); if (!W) return; if (this.open && S.sticky) { this.show(false); return; } heroMode(); S.id = e.pointerId; S.x0 = e.clientX; S.y0 = e.clientY; S.dir = null; S.on = true; b.setPointerCapture(e.pointerId); clearTimeout(S.timer); S.timer = setTimeout(() => { if (S.on) this.show(true); }, 150); });
    b.addEventListener("pointermove", e => { if (!S.on || e.pointerId !== S.id) return; S.dir = formDir(e.clientX - S.x0, e.clientY - S.y0); this.hi(S.dir); });
    b.addEventListener("pointerup", e => { if (!S.on || e.pointerId !== S.id) return; S.on = false; clearTimeout(S.timer); const it = S.dir && this.o.items().find(i => i.d === S.dir); if (it && it.ok) { this.show(false); this.o.pick(S.dir); } else if (S.dir) this.show(false); else { this.show(true); S.sticky = true; } });
    b.addEventListener("pointercancel", () => { S.on = false; clearTimeout(S.timer); this.show(false); });
    this.m.addEventListener("pointerdown", e => { e.stopPropagation(); const t = e.target.closest("[data-fd]"); if (t && !t.disabled) { this.show(false); this.o.pick(t.dataset.fd); } else this.show(false); });
    document.addEventListener("pointerdown", e => { if (this.open && S.sticky && !this.m.contains(e.target) && !b.contains(e.target)) this.show(false); }, true); }
  show(on) { this.open = on; document.body.classList.toggle(this.o.cls || "formopen", !!on); if (!on) { this.m.style.display = "none"; this.st.sticky = false; return; } const r = this.b.getBoundingClientRect();
    this.m.style.left = (r.left + r.width / 2) + "px"; this.m.style.top = (r.top + r.height / 2) + "px";
    this.m.innerHTML = `<div class="mtip">${this.o.tip}</div>` + this.o.items().map(i => { const [vx, vy] = FORM_VEC[i.d]; return `<button data-fd="${i.d}" class="fo${i.ok ? "" : " lock"}${i.cur ? " cur" : ""}" style="left:${vx * 70}px;top:${vy * 70}px" ${i.ok ? "" : "disabled"} aria-label="${i.nm}"><svg viewBox="0 0 24 24" aria-hidden="true">${i.ok ? i.ic : LOCK_ICON}</svg><span>${i.ok ? i.nm : "군대 없음"}</span></button>`; }).join("");
    this.m.style.display = "block"; }
  hi(d) { for (const t of this.m.querySelectorAll("[data-fd]")) t.classList.toggle("hi", t.dataset.fd === d); }
}
function setGModeBtn(b, m) { if (!b) return; const ic = CMD_UI[m] ? CMD_UI[m][1] : CMD_UI.follow[1]; b.innerHTML = `<span class="gi"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg></span><span class="gl">지휘</span>`; b.classList.toggle("on", m === "charge"); }
const FXH = { sfx: f => SFX.play(f.s), /* 2026-12-05 판 규칙 쪽에서 소리만 낼 때 */ eskcast: f => { const T = ESK_TIER[f.tier] || ESK_TIER[1]; if (T.slow) UI.capSlow = Math.max(UI.capSlow || 0, performance.now() + T.slow); if (T.shake) shake(160 + f.tier * 60, T.shake); if (f.tier >= 5) SFX.play("boss"); if (f.tier >= 2) { SFX.play("slam"); buzz(20 * f.tier); HSL.push({ x: f.x, y: f.y, a: 0, big: f.tier >= 3, wave: true, t0: performance.now() }); } }, /* 2026-12-04 적 기술: 강한 적일수록 시전 때 흔들림·슬로·충격파 */ form: f => { const F = FORMS[f.f]; if (!F) return; SFX.play("form"); showBanner(F.say + " · " + F.tip); setFormBtn(); }, cry: f => { SFX.play("cry"); shake(90, 2); for (let q = 0; q < 28; q++) { const an = q / 28 * 6.283; P.push({ x: f.x, y: f.y - 8, vx: Math.cos(an) * f.r * 1.6, vy: Math.sin(an) * f.r * 0.8, l: 0.55, l0: 0.55, s: 10, c: [1, 0.82, 0.35], add: true }); } showBanner("함성! 주변 아군 공격 강화"); } };
const OFX = [], GDEC = [], DUST = [], GHO = [], DASHF = [2, 3, 4, 4, 5], SIDEF = [2, 3, 3, 3, 4]; // GDEC = 땅에 남는 자국 (금간 땅 등) // 그림 효과 목록 (화면 전용): {k, x, y, t0, dur, w0, w1, rot, a}
function decDraw(c, k, sx, sy, w, a) { const im = FXI[k]; if (!im || a <= 0.01) return; const h = w * im.height / im.width; c.globalAlpha = Math.min(1, a); c.drawImage(im, sx - w / 2, sy - h / 2, w, h); c.globalAlpha = 1; }
function fxDraw(c, k, sx, sy, w, rot, a, hk) { const im = FXI[k]; if (!im || a <= 0.01) return; const h = (hk || 1) * w * im.height / im.width; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, a); c.translate(sx, sy); if (rot) c.rotate(rot); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); }
const TWR = { ok: null, burnt: null, gr: null, grb: null, gt: null, gtb: null }; // 망루 그림 (온전 / 불탄, 지피티 생성) — 탄 망루는 실제 높이 비율 0.76
const ENVI = { ok: false };
// 지형(바이옴): 장마다 바닥·얼룩·가장자리 소품이 바뀜 (bg/ 폴더 그림, 지피티 생성). g=바닥, p=얼룩, edge/mid=[소품, 높이, 비중], strip=숲 띠, top=위쪽 성벽, water=양옆 물
const BIO = {
  forest: { fl: [["bush", 34, 2], ["stump", 34, 1], ["log", 34, 1], ["boulders", 40, 1]], g: "forest", strip: 1, grass: 1, edge: [["tree_pine", 130, 3], ["tree_leaf", 118, 2], ["boulders", 46, 1]], mid: [["log", 30, 1], ["stump", 32, 1], ["bush", 30, 2]] },
  farm: { fl: [["crops", 48, 3], ["haystack", 50, 2], ["stonewall", 30, 2], ["scarecrow", 44, 1], ["wellsweep", 60, 1]], p: "farm", strip: 1, grass: 1, edge: [["farmhouse", 92, 1], ["haystack", 58, 2], ["crops", 48, 3], ["tree_leaf", 112, 2], ["wellsweep", 68, 1], ["scarecrow", 48, 1]], mid: [["stonewall", 26, 1], ["bush", 28, 1]] },
  field2: { wall: 1, fl: [["bush", 30, 1], ["boulders", 34, 1]], g: "field2", edge: [["ridge", 150, 3], ["boulders", 46, 1], ["bush", 32, 1]], mid: [["boulders", 26, 1]] }, /* 삼국지 천하대결: 풀·흙 바닥 */
  plain: { fl: [["stakes", 36, 2], ["supplies", 40, 2], ["boulders", 36, 1], ["bush", 30, 1]], strip: 1, grass: 1, edge: [["stakes", 38, 2], ["supplies", 46, 2], ["beacon", 78, 1], ["fortwall_ruin", 56, 1], ["tree_leaf", 112, 2], ["boulders", 44, 1]], mid: [["boulders", 30, 1], ["bush", 28, 1]] },
  canyon: { fl: [["boulders", 50, 3], ["riverrocks", 34, 2]], g: "canyon", wall: 1, edge: [["boulders", 72, 3], ["tree_pine", 118, 1], ["riverrocks", 42, 2]], mid: [["riverrocks", 26, 1], ["log", 28, 1]] },
  gate: { fl: [["stakes", 36, 2], ["supplies", 40, 2], ["ladder", 50, 1], ["boulders", 30, 1]], p: "paving", strip: 1, grass: 1, top: ["fortwall", "forttower"], edge: [["stakes", 38, 2], ["supplies", 46, 2], ["ladder", 66, 1], ["ram", 58, 1], ["trebuchet", 92, 1]], mid: [["boulders", 28, 1]] },
  steppe: { fl: [["campfire", 34, 1], ["corral", 46, 2], ["n_standard", 56, 1], ["boulders", 32, 1], ["yurt", 62, 1]], g: "steppe", edge: [["yurt", 78, 3], ["yurt_chief", 92, 1], ["corral", 52, 2], ["campfire", 38, 1], ["n_standard", 68, 1], ["boulders", 40, 1]], mid: [["boulders", 26, 1]] },
  river: { fl: [["reeds", 44, 3], ["riverrocks", 30, 2], ["cargo", 34, 1]], water: 1, grass: 1, edge: [["reeds", 52, 3], ["pier", 46, 1], ["ferryhut", 88, 1], ["moorposts", 42, 1], ["cargo", 38, 1], ["riverrocks", 34, 1]], mid: [["riverrocks", 24, 1]] },
  snow: { fl: [["snowrocks", 40, 3], ["icepond", 36, 1], ["snowcart", 40, 1], ["snowdead", 90, 1]], g: "snow", edge: [["snowpine", 128, 3], ["snowdead", 108, 2], ["snowrocks", 48, 2], ["snowcliff", 80, 1], ["icepond", 38, 1], ["snowcart", 42, 1]], mid: [["snowrocks", 26, 1]] },
  city: { fl: [["supplies", 40, 2], ["ladder", 50, 1], ["boulders", 30, 1], ["house_burnt", 80, 1]], g: "paving", top: ["citywall", "citygate"], edge: [["house_burnt", 92, 2], ["ladder", 66, 1], ["ram", 58, 1], ["trebuchet", 92, 1], ["supplies", 44, 1]], mid: [["boulders", 26, 1]] } };
const BIOI = {}, BIOP = new Map(); // 그림은 처음 쓸 때 불러옴
/* 소품 그림: 거점 깃발(게이지), 군량 수레, 낙석 */
function propsDraw(c, W) { const z = cam.z, fl = bioImg("x_flag"), cart = bioImg("x_cart");
  if (fl && W.gaugeList) for (const G of W.gaugeList) { const [gx, gy] = w2s(G.x, G.y), h = 84 * z, w = h * fl.width / fl.height; c.drawImage(fl, gx - w * 0.3, gy - h * 0.95, w, h); }
  if (cart) for (const S of W.squads) if (S.name === "군량 수레" && S.alive) { const m = S.members.find(j => W.alive[j]); if (m === undefined) continue; const [x, y] = w2s(W.x[m], W.y[m]), h = 54 * z, w = h * cart.width / cart.height, hit = W.hit[m] > 0 ? Math.sin(performance.now() / 25) * 2 * z : 0; c.drawImage(cart, x - w / 2 + hit, y - h * 0.8, w, h); }
  if (W.hazards) for (let k = 0; k < W.hazards.length; k++) { const Z = W.hazards[k]; if (Z.burn) continue; const R = Z.rk || (Z.rk = [1, 2, 3].map(q => [((k * 7 + q * 13) % 9) / 9 - 0.5, ((k * 5 + q * 11) % 7) / 7 - 0.5, "x_rock" + (1 + ((k + q) % 4)), 0.6 + ((k + q) % 3) * 0.2]));
    const pre = Z.at - W.t; for (const [ox, oy, key, sc] of R) { const im = bioImg(key); if (!im) continue; const [x, y] = w2s(Z.x + ox * Z.r, Z.y + oy * Z.r * 0.6), h = 34 * sc * z, w = h * im.width / im.height;
      if (pre > 0) { if (pre > 1.2) continue; const dy = pre / 1.2 * 420 * z; c.globalAlpha = 0.95; c.drawImage(im, x - w / 2, y - h * 0.8 - dy, w, h); c.globalAlpha = 1; } else c.drawImage(im, x - w / 2, y - h * 0.8, w, h); } } }
function bioImg(k) { const v = BIOI[k]; if (v) return v.complete && v.naturalWidth ? v : null; const i = new Image(); i.src = "bg/" + k + ".webp"; BIOI[k] = i; return null; }
function bioPat(c, k) { const im = bioImg(k); if (!im) return null; let P = BIOP.get(k); if (!P) { P = c.createPattern(im, "repeat"); BIOP.set(k, P); } return P; }
function bioOf(W) { return W.def.bio && BIO[W.def.bio] ? BIO[W.def.bio] : null; }
// G1.3 UI 틀 64~71 (지피티 승인, 글자는 코드 · 틀은 9-slice)
(() => { const r = document.documentElement.style, u = (k, v) => r.setProperty(k, `url("${v}")`); u("--ui-top", UIA.top); UIA.btn.forEach((v, i) => u("--ui-btn" + (i + 1), v)); UIA.card.forEach((v, i) => u("--ui-card" + (i + 1), v)); UIA.cmd.forEach((v, i) => u("--ui-cmd" + (i + 1), v)); u("--ui-ribbon", UIA.ribbon); u("--ui-result", UIA.result); })();
function tintImg(img, T, x0f) { const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g = cv.getContext("2d"); g.drawImage(img, 0, 0); try { const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, x0 = Math.ceil(cv.width * (x0f || 0));
  for (let y = 0; y < cv.height; y++) for (let x = x0; x < cv.width; x++) { const k = (y * cv.width + x) * 4; if (p[k + 3] < 20) continue; const r = p[k], gg = p[k + 1], b = p[k + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); if (mx - mn < 40) continue; const L = (r * 0.3 + gg * 0.59 + b * 0.11) / 150; p[k] = Math.min(255, T[0] * L); p[k + 1] = Math.min(255, T[1] * L); p[k + 2] = Math.min(255, T[2] * L); }
  g.putImageData(d, 0, 0); } catch (e) {} cv.complete = true; cv.naturalWidth = cv.width; cv.naturalHeight = cv.height; return cv; }
const TEAMRGB = [[205, 46, 38], [64, 78, 170]]; // 아군 붉은색 · 적 남색 (모든 깃발·표식 공통)
const UII = { wedge: UIA.wedge.map(v => { const i = new Image(); i.src = v; return i; }), btn: UIA.btn.map(v => { const i = new Image(); i.src = v; return i; }), tag: { a: UIA.tag.a.map(v => { const i = new Image(); i.src = v; return i; }), e: UIA.tag.e.map(v => { const i = new Image(); i.src = v; return i; }) } };
for (const sd of ["a", "e"]) UII.tag[sd].forEach((im, k) => { const go = () => { UII.tag[sd][k] = tintImg(im, TEAMRGB[sd === "a" ? 0 : 1]); }; if (im.complete && im.naturalWidth) go(); else im.addEventListener("load", go, { once: true }); });
function loadEnv() { const L = [], im = (src, set) => L.push(new Promise(ok => { const i = new Image(); i.onload = () => { set(i); ok(); }; i.onerror = () => ok(); i.src = src; }));
  im(ENV.grass, i => ENVI.grass = i); if (ENV.forest) im(ENV.forest, i => ENVI.forest = i); /* 숲 띠 그림: 이번 게임 바닥(field2)에선 안 써서 뺌 */ ENVI.decal = []; ENV.decal.forEach((u, f) => im(u, i => ENVI.decal[f] = i)); ENVI.debris = []; ENV.debris.forEach((u, f) => im(u, i => ENVI.debris[f] = i)); im(ENV.dirt, i => ENVI.dirt = i); ENVI.props = {}; for (const k in ENV.props) im(ENV.props[k], i => ENVI.props[k] = i);
  ENVI.flag = [[], []]; ENV.flag.forEach((a, s) => a.forEach((u, f) => im(u, i => ENVI.flag[s][f] = flagTint(i, s))));
  ENV.spark.forEach((u, f) => im(u, i => SPR["spark" + f] = canvasOf2(i))); ENV.dust.forEach((u, f) => im(u, i => SPR["dust" + f] = canvasOf2(i))); im(ENV.arrow, i => SPR.arrowImg = canvasOf2(i)); for (const k in CHA) im(CHA[k], i => SPR["ch_" + k] = canvasOf2(i)); im(TWRA.tw, i => TWR.ok = i); im(TWRA.twb, i => TWR.burnt = i); for (const k of ["gr", "grb", "gt", "gtb"]) if (TWRA[k]) im(TWRA[k], i => TWR[k] = i);
  return Promise.all(L).then(() => { ENVI.ok = !!(ENVI.grass && ENVI.dirt); }); }
function canvasOf2(i) { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); return c; }
const FXS = { spark: [], dust: [] }; // 타격 불꽃·흙먼지 (동시 64개 상한)
function loadArt() { return Promise.all(["col", "mask"].map(k => new Promise(ok => { const im = new Image(); im.onload = () => { ARTI[k] = im; ok(); }; im.onerror = () => ok(); im.src = ART[k]; }))).then(() => { ARTI.ok = !!(ARTI.col && ARTI.mask); }); }
function buildAtlas() { const AW = ARTI.ok ? ART.W : 512; let AH = ARTI.ok ? ART.H : 512;
  { let x = 4, y = ARTI.ok ? (ART.used || 560) + 8 : 4, rh = 0; for (const c of SPRS()) { if (x + c.width > AW - 4) { x = 4; y += rh + 8; rh = 0; } x += c.width + 8; rh = Math.max(rh, c.height); } while (y + rh + 4 > AH) AH *= 2; } // 그림이 늘면 아틀라스 높이를 2배로
  ATL = document.createElement("canvas"); ATL.width = AW; ATL.height = AH; const g = ATL.getContext("2d");
  MSK = document.createElement("canvas"); MSK.width = AW; MSK.height = AH; const mg = MSK.getContext("2d"); mg.fillStyle = "#000"; mg.fillRect(0, 0, AW, AH);
  let x = 4, y = 4, rh = 0;
  if (ARTI.ok) { g.drawImage(ARTI.col, 0, 0); mg.drawImage(ARTI.mask, 0, 0); y = (ART.used || 560) + 8; } // 병사 그림이 위쪽 546px 사용
  for (const [k, c] of SPRE()) { if (x + c.width > AW - 4) { x = 4; y += rh + 8; rh = 0; } if (c instanceof SheetCell) c.drawTo(g, x, y); else g.drawImage(c, x, y); REG[k] = { u0: x / AW, v0: y / AH, u1: (x + c.width) / AW, v1: (y + c.height) / AH, w: c.width, h: c.height }; x += c.width + 8; rh = Math.max(rh, c.height); }
  ATL.aw = AW; ATL.ah = AH; ATL.used = y + rh; window.__reg = REG; }
/** 아틀라스 그림 한 칸(시트 원본의 사각 영역). 캔버스를 따로 만들지 않아 메모리를 아낀다 */
class SheetCell { #im; #r; constructor(im, r) { this.#im = im; this.#r = r; } get width() { return this.#r[2]; } get height() { return this.#r[3]; } drawTo(g, x, y) { const r = this.#r; g.drawImage(this.#im, r[0], r[1], r[2], r[3], x, y, r[2], r[3]); } }
/** GPU에 올린 아틀라스의 2D 원본 캔버스를 비운다(크기 정보만 남김). 다시 만들 때는 buildAtlas가 새로 그림 */
function freeAtlasCanvas() { if (!ATL || !ATL.getContext) return; const o = { width: ATL.width, height: ATL.height, aw: ATL.aw, ah: ATL.ah, used: ATL.used }; ATL.width = ATL.height = 0; if (MSK) MSK.width = MSK.height = 0; ATL = o; MSK = null; }
function SPRE() { return Object.entries(SPR).sort((a, b) => b[1].height - a[1].height); } /* 2026-12-04: 키 큰 그림부터 줄 세워 담기 → 아틀라스 빈칸 줄임(병사 그림을 크게 다시 뽑으며) */
function SPRS() { return SPRE().map(e => e[1]); }
const TCOL = [[1.0, 0.24, 0.18], [0.30, 0.36, 0.72]]; // 진영 색: 아군 붉은색(관군) · 적 남색(반란군) — 11/30 GPT 상의 확정
// WebGL 묶음 그리기
let gl, ext, prog, U = {}, A = {}, ibuf, texA, texM;
const FL = 16, MAXI = 30000, stage = new Float32Array(MAXI * FL), keyA = new Float32Array(MAXI), up = new Float32Array(MAXI * FL), addB = new Float32Array(6000 * FL);
let sN = 0, aN = 0;
function initGL() {
  gl = glC.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true }); if (!gl) return false;
  ext = gl.getExtension("ANGLE_instanced_arrays"); if (!ext) return false;
  const vs = `attribute vec2 aQ; attribute vec4 i0; attribute vec4 i1; attribute vec4 i2; attribute vec4 i3; uniform vec2 uRes;
  varying vec2 vUv; varying vec4 vC; varying float vF; varying float vM;
  void main(){ vM=i2.w; vec2 l=(aQ-0.5)*i0.zw; float c=cos(i2.x), s=sin(i2.x); l=vec2(l.x*c-l.y*s, l.x*s+l.y*c); vec2 p=i0.xy+l;
    gl_Position=vec4(p.x/uRes.x*2.0-1.0,1.0-p.y/uRes.y*2.0,0.0,1.0); vUv=mix(i1.xy,i1.zw,aQ); vC=vec4(i3.rgb,i2.z); vF=i2.y; }`;
  const fs = `precision mediump float; uniform sampler2D uTex; uniform sampler2D uMask; varying vec2 vUv; varying vec4 vC; varying float vF; varying float vM;
  void main(){ vec4 t=texture2D(uTex,vUv); vec3 c;
    if (vM > 0.5) { float m=texture2D(uMask,vUv).r; float l=dot(t.rgb,vec3(0.3,0.59,0.11)); c=mix(t.rgb, l*vC.rgb*1.75, m*step(0.01,t.a)); c=mix(c, c*vC.rgb*1.6, 0.22); c*=(vM>1.5?0.55:1.0); }
    else c=t.rgb*vC.rgb;
    c=mix(c,vec3(1.0,0.92,0.76)*t.a,vF); gl_FragColor=vec4(c,t.a)*vC.a; }`;
  const sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog); gl.useProgram(prog);
  for (const a of ["aQ", "i0", "i1", "i2", "i3"]) A[a] = gl.getAttribLocation(prog, a); for (const u of ["uRes", "uTex", "uMask"]) U[u] = gl.getUniformLocation(prog, u);
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(A.aQ); gl.vertexAttribPointer(A.aQ, 2, gl.FLOAT, false, 0, 0);
  ibuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, MAXI * FL * 4, gl.DYNAMIC_DRAW);
  ["i0", "i1", "i2", "i3"].forEach((a, k) => { gl.enableVertexAttribArray(A[a]); gl.vertexAttribPointer(A[a], 4, gl.FLOAT, false, FL * 4, k * 16); ext.vertexAttribDivisorANGLE(A[a], 1); });
  buildAtlas(); texA = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ATL); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  texM = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texM); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, MSK); gl.generateMipmap(gl.TEXTURE_2D); freeAtlasCanvas();
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(U.uTex, 0); gl.uniform1i(U.uMask, 1); gl.enable(gl.BLEND); return true;
}
// 런팟 연속 동작 (anim/<인물>.webp + .json) — 판에 나오는 인물만 불러와 아틀라스에 추가
let ANIMX = null; fetch("anim/index.json").then(r => r.ok ? r.json() : null).then(v => { if (v) ANIMX = v; }).catch(() => {}); // 준비된 인물 목록 (없는 파일 요청 안 함)
const ANM = {}, ADUR = { atk: 0.25, atk2: 0.25, atk3: 0.3, musou: 0.45, counter: 0.32, hurt: 0.2, down: 0.55, cheer: 0.6, taunt: 0.6, command: 0.6, sweep: 0.35, strike: 0.3, roll2: 0.11, roll3: 0.11, wind: 0.4, chop: 0.25, slam: 0.3 };
const ANIM_WAIT = { p: null };
function animLoad(list) { const need = [...new Set(list)].filter(c => c && !ANM[c]); if (!need.length) return ANIM_WAIT.p || Promise.resolve(); /* 이미 받는 중이면 그 끝을 기다림 (미리 불러 두기와 겹칠 때) */
  need.forEach(c => ANM[c] = { clips: null });
  return ANIM_WAIT.p = Promise.all(need.map(c => Promise.all([fetch("anim/" + c + ".json").then(r => r.ok ? r.json() : null).catch(() => null), new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "anim/" + c + ".webp"; })]).then(([m, im]) => {
    if (!m || !im) return; for (const nm in m) m[nm].f.forEach((r, k) => { SPR["A:" + c + ":" + nm + ":" + k] = new SheetCell(im, r); /* 2026-12-06 끊김: 프레임마다 캔버스를 만들던 것(1,162개) → 시트 칸 정보만 */ }); ANM[c].clips = m; })))
    .then(() => { try { reAtlas(); } catch (e) { console.warn("anim atlas", e); } }); }
function reAtlas() { if (!gl || !texA) return; buildAtlas(); const mx = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if (ATL.height > mx) { for (const k in SPR) if (k.startsWith("A:")) delete SPR[k]; for (const c in ANM) ANM[c].clips = null; buildAtlas(); } // 너무 크면 연속 동작 포기(정지 그림으로)
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ATL); gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texM); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, MSK); gl.generateMipmap(gl.TEXTURE_2D); freeAtlasCanvas(); gl.activeTexture(gl.TEXTURE0); }
// 출시 기준 인물 크기(월드 단위, 모든 모드 공통): 병사 26 = 1.0 · 정예 1.1 · 동료 1.2 · 주인공 1.3 · 덩치 1.4 · 두목 1.45 · 말 탄 장수 1.75
const TT1 = [1, 1, 1];
function namedH(S) { return (S.officer ? S.officer.scale : 1) * namedH0(S); }
function compTier(lv) { return lv >= 7 ? 2 : lv >= 4 ? 1 : 0; } /* 장수 성장 외형: 1~3 기본 · 4~6 숙련 · 7~10 명장 */
const GSK = { "강철운": "gkang", "한태산": "ghan", "백서린": "gbaek", "윤천익": "gyun", "진무현": "gjin" }, GSP = { gcheol: "_slam", gmuk: "_sweep", gwi: "_strike" }; /* 이름 있는 장수 전용 그림 */
window.__rg = () => ({ GSK, REG, ANM, cam, BGM, SFX, applyDmg, atl: typeof ATL !== "undefined" && ATL ? [ATL.width, ATL.height, ATL.used] : null }); /* 시험용 */
function gSkin(S) { const k = S.compRef ? GSK[S.compRef.name] : S.skin && S.skin[0] === "g" ? S.skin : null; return k && REG["ch_" + k] ? k : null; }
function namedH0(S) { const gk = gSkin(S); if (gk) return (gk === "gyun" ? 42 : gk === "gcheol" || gk === "gmuk" || gk === "gwi" ? 38 : S.compRef && gk === "gjin" ? 33 : 32) * (S.compRef ? [1, 1.04, 1.07][compTier(S.compRef.lv || 1)] : 1);
  return S.hero ? 34 : S.compRef ? 31 * [1, 1.04, 1.07][compTier(S.compRef.lv || 1)] : S.skin === "wolf" || S.skin === "nk" ? 46 : S.skin === "chief" ? 38 : S.big ? 36 : 29; }
// 자세 바뀜 추적: 이전 자세 → 지금 자세 영상을 정해진 시간에 재생, 동작이 끝나면 기본자세로 돌아오는 영상(0.2초)
function animPick(i, ac, suf, moving, dn, dist, HW, now, dyingP) { const A = ANM[ac], C = A && A.clips; if (!C) return null;
  const bk = ac === "wolf" || ac === "nk" ? ac + "_wSE" : ac, act = suf && !/^_w(S|E|NE|N)$/.test(suf) ? ac + suf : null, st = ANIM.ps || (ANIM.ps = new Map());
  let e = st.get(i); if (!e || e.g !== ANIM.gen[i]) { e = { k: null, t0: now, prev: null, g: ANIM.gen[i] }; st.set(i, e); }
  if (act !== e.k) { e.prev = e.k; e.k = act; e.t0 = now; }
  const fp = (nm, p) => { const c = C[nm]; if (!c) return null; return { c: ac, nm, k: Math.max(0, Math.min(c.n - 1, Math.floor(p * c.n))), m: c }; }, el = (now - e.t0) / 1000;
  if (act) { const sk = suf.slice(1), dur = ADUR[sk] || 0.3, p = sk === "down" && dyingP !== undefined ? Math.min(1, dyingP * 2.2) : el / dur;
    return (e.prev && fp(e.prev + ">" + act, p)) || fp(bk + ">" + act, p) || fp((sk === "roll3" ? ac + "_roll2" : sk === "roll2" ? ac + "_roll1" : sk === "chop" ? ac + "_wind" : bk) + ">" + act, p); }
  if (e.prev && el < 0.2) { const r = fp(e.prev + ">" + bk, el / 0.2); if (r) return r; }
  if (moving) { const cyc = HW * (dn === "E" ? 1.3 : dn === "SE" || dn === "NE" ? 1.08 : 0.84); return fp("w" + dn, ((dist / cyc) % 1 + 1) % 1); } /* 옆걸음은 보폭이 길어 한 주기에 더 많이 나아감 (경보처럼 보이던 문제) */
  if (dn === "SE" && C.idle) return fp("idle", ((now / 1000 + i * 0.37) % 2) / 2);
  return fp("w" + dn, 0); }
function put(B, k, x, y, w, h, reg, rot, flash, alpha, r, g, b) { const o = k * FL, R = REG[reg]; B[o] = x; B[o + 1] = y; B[o + 2] = w; B[o + 3] = h; B[o + 4] = R.u0; B[o + 5] = R.v0; B[o + 6] = R.u1; B[o + 7] = R.v1; B[o + 8] = rot; B[o + 9] = flash; B[o + 10] = alpha; B[o + 11] = 0; B[o + 12] = r; B[o + 13] = g; B[o + 14] = b; B[o + 15] = 0; }
function putS(B, k, x, y, w, h, u0, v0, u1, v1, rot, flash, alpha, mode, r, g, b) { const o = k * FL; B[o] = x; B[o + 1] = y; B[o + 2] = w; B[o + 3] = h; B[o + 4] = u0; B[o + 5] = v0; B[o + 6] = u1; B[o + 7] = v1; B[o + 8] = rot; B[o + 9] = flash; B[o + 10] = alpha; B[o + 11] = mode; B[o + 12] = r; B[o + 13] = g; B[o + 14] = b; B[o + 15] = 0; }
// 병사 동작 고르기 (화면 전용 — 전투 계산은 읽기만 함, 승패·재현 해시 영향 없음)
const ANIM = { gen: new Uint16Array(30000), lx: new Float32Array(30000), ly: new Float32Array(30000), dist: new Float32Array(30000), pcd: new Float32Array(30000), hitT: new Float32Array(30000).fill(-9), capt: new Uint8Array(30000), vx: new Float32Array(30000), vy: new Float32Array(30000) };
const DIR5 = [["S", 0, 1], ["SE", 0.7071, 0.7071], ["E", 1, 0], ["NE", 0.7071, -0.7071], ["N", 0, -1]];
const UDIR = { E: [1, 0], N: [0, -1], S: [0, 1], NE: [0.7071, -0.7071], SE: [0.7071, 0.7071] };
const WORLD_BODY = { spear: 26, shield: 26, archer: 26, cavalry: 34, captain: 35, jin: 30 }; // 장군 = 병사의 110%+
// 아군 총대장 진무현 (화면 전용 — 전투 계산·충돌·병력 수와 무관, 지피티 #004 승인 범위)
const GEN = { on: true, x: 0, y: 0, vx: 0, vy: 0, dist: 0, hitT: -9, init: false, fx: 0, fy: -1, wid: null }; // 화면 키(월드 단위) — 기존 도형 12~17보다 크게, 실루엣 가독성 우선
function drawGeneral(W, alpha, z, now, fdt) {
  if (GEN.wid !== W) { GEN.wid = W; GEN.init = false; }
  // 목표 위치: 아군 생존 병사 중심에서 아군 쪽(아래)으로 조금 뒤
  if (W.g2gen && !W.g2gen.some(g => g.k === "jin")) return; // G2: 진무현이 출전했을 때만
  let MS = null; for (const S of W.squads) if (S.side === 0 && S.alive && (!MS || S.alive > MS.alive)) MS = S; // 가장 큰 아군 부대 뒤를 따라감 (흩어진 부대 사이 빈 곳에 서 있지 않게)
  if (!MS) return; const fl = Math.hypot(MS.fx, MS.fy) || 1, back = fwidth(MS)[1] / 2 + 22, tx = MS.cx - MS.fx / fl * back, ty = MS.cy - MS.fy / fl * back;
  if (!GEN.init) { GEN.x = tx; GEN.y = ty; GEN.init = true; }
  const dx = tx - GEN.x, dy = ty - GEN.y, d = Math.hypot(dx, dy), sp = d > 4 ? Math.min(d * 1.5, 60) : 0;
  const mvx = d > 0 ? dx / d * sp * fdt : 0, mvy = d > 0 ? dy / d * sp * fdt : 0; GEN.x += mvx; GEN.y += mvy; GEN.dist += Math.hypot(mvx, mvy);
  // 가까운 적 (지휘 동작용)
  let best = -1, bd = 26 * 26; // 실제로 붙었을 때만 휘두름 for (let i = 0; i < W.hi; i++) if (W.alive[i] && !W.die[i] && W.side[i] === 1) { const ex = W.x[i] - GEN.x, ey = W.y[i] - GEN.y, q = ex * ex + ey * ey; if (q < bd) { bd = q; best = i; } }
  if (best >= 0) { const ex = W.x[best] - GEN.x, ey = W.y[best] - GEN.y, q = Math.hypot(ex, ey) || 1; GEN.fx = ex / q; GEN.fy = ey / q; if (now / 1000 - GEN.hitT > 1.4) GEN.hitT = now / 1000; }
  else if (sp > 0) { GEN.fx = dx / d; GEN.fy = dy / d; } else { GEN.fx += (0 - GEN.fx) * 0.05; GEN.fy += (-1 - GEN.fy) * 0.05; }
  const M = ART.meta.jin, since = now / 1000 - GEN.hitT; let an = sp > 0 ? "walk" : "idle", fr = 0;
  if (since < 0.5) { an = "attack"; fr = Math.min(4, (since / 0.1) | 0); }
  const an2 = an === "idle" ? "walk" : an, [d0, flip] = pickDir(M, an2, GEN.fx, GEN.fy), dd = d0 || "E", L = (M.fr[an2] && M.fr[an2][dd]) || M.fr.walk.E;
  if (an === "walk") fr = Math.floor(GEN.dist / (M.stride * WORLD_BODY.jin / M.body) * L.length) % L.length;
  const cell = L[Math.min(fr, L.length - 1)], [ssx, ssy] = w2s(GEN.x, GEN.y), sc = WORLD_BODY.jin / M.body * z, w = cell[2] * sc, h = cell[3] * sc;
  const pvx = flip ? 1 - M.pv[0] : M.pv[0], cx = ssx + (0.5 - pvx) * w, cy = ssy + (0.5 - M.pv[1]) * h;
  const u0 = cell[0] / ATL.aw, u1 = (cell[0] + cell[2]) / ATL.aw, v0 = cell[1] / ATL.ah, v1 = (cell[1] + cell[3]) / ATL.ah, c = TCOL[0];
  // 발밑 고리 (총대장 표시)
  P.push({ x: GEN.x, y: GEN.y, vx: 0, vy: 0, l: 0.03, l0: 0.03, s: 22, c: [1, 0.85, 0.45], add: true });
  keyA[sN] = ssy; putS(stage, sN++, cx, cy, w, h, flip ? u1 : u0, v0, flip ? u0 : u1, v1, 0, 0, 1, 1, c[0], c[1], c[2]);
}
function pickDir(meta, an, fx, fy) { const L = meta.fr[an] || meta.fr.idle, flip = fx < -0.12, ax = Math.abs(fx); let best = null, bd = -9;
  for (const d in L) { const v = UDIR[d]; if (!v) continue; const dot = ax * v[0] + fy * v[1] + (d === "E" ? 0.001 : 0); if (dot > bd) { bd = dot; best = d; } } return [best, flip]; }
const BK = 2048, bc = new Int32Array(BK + 1), ord = new Int32Array(MAXI), bkt = new Int32Array(MAXI);
function sortStage() { bc.fill(0); for (let i = 0; i < sN; i++) { let b = ((keyA[i] + 50) / (SH + 100) * BK) | 0; b = b < 0 ? 0 : b >= BK ? BK - 1 : b; bkt[i] = b; bc[b + 1]++; } for (let b = 0; b < BK; b++) bc[b + 1] += bc[b]; for (let i = 0; i < sN; i++) ord[bc[bkt[i]]++] = i; for (let k = 0; k < sN; k++) { const s = ord[k] * FL, d = k * FL; for (let j = 0; j < FL; j++) up[d + j] = stage[s + j]; } }
function drawBuf(B, n) { gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, B.subarray(0, n * FL)); ext.drawArraysInstancedANGLE(gl.TRIANGLES, 0, 6, n); }
// 효과 입자 (화면 전용, 전투 결과와 무관)
const P = []; let culled = 0, drawnU = 0; const SHOT = new WeakSet(); // 화살 발사 섬광은 한 번만
const JOY = { on: false, id: -1, ox: 0, oy: 0, x: 0, y: 0, last: "" };
/* 조이스틱·돌격·따르라를 누르면 부대 선택을 풀고 바로 내 장수 조작으로 (전군을 다시 누를 필요 없음) */
function heroMode() { if (typeof UI === "undefined" || UI.g) return; const had = UI.sel.length || UI.pick || UI.radial; UI.sel = []; UI.pick = null; UI.radial = null; cam.followAt = 0; if (had && typeof updateUI === "function") updateUI(true); }
function joySend() { if (!W || W.heroI === undefined) return; let x = 0, y = 0; if (JOY.on) { const dx = JOY.x - JOY.ox, dy = JOY.y - JOY.oy, d = Math.hypot(dx, dy); if (d > 6) { const m = Math.min(1, d / 50); x = Math.round(dx / d * m * 10) / 10; y = Math.round(dy / d * m * 10) / 10; } }
  const key = x + "," + y; if (key !== JOY.last) { JOY.last = key; enqueue({ k: "hmove", x, y }); } }
(() => { const z = document.getElementById("joyZone");
  z.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); heroMode(); JOY.on = true; JOY.id = e.pointerId; JOY.ox = JOY.x = e.clientX; JOY.oy = JOY.y = e.clientY; z.setPointerCapture(e.pointerId); joySend(); });
  z.addEventListener("pointermove", e => { if (JOY.on && e.pointerId === JOY.id) { JOY.x = e.clientX; JOY.y = e.clientY; joySend(); } });
  const up = e => { if (e.pointerId === JOY.id) { JOY.on = false; JOY.id = -1; joySend(); } }; z.addEventListener("pointerup", up); z.addEventListener("pointercancel", up);
  new MarkMenu("gCharge", "cmdMenu", { items: cmdItems, pick: cmdPick, tip: "전군 지휘 · 밀어서 고르기", cls: "cmdopen" }); /* 2026-12-05 호위↔돌격 단추 → 지휘 단추(4방향) */
  { /* 2026-12-04 진형 버튼: 누르면 0.15초 뒤 둘레에 4개가 펼쳐짐(시간 0.5배) → 손 뗀 쪽으로 고름. 바로 밀어 떼도 됨(숙련). 그냥 톡 누르면 펼친 채 두고 눌러 고름 */
    const b = document.getElementById("formBtn"), m = document.getElementById("formMenu");
    b.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); if (!W) return; if (UI.formOpen && FM.sticky) { formMenuOpen(false); return; } heroMode(); FM.id = e.pointerId; FM.x0 = e.clientX; FM.y0 = e.clientY; FM.dir = null; FM.on = true; b.setPointerCapture(e.pointerId); clearTimeout(FM.timer); FM.timer = setTimeout(() => { if (FM.on) formMenuOpen(true); }, 150); });
    b.addEventListener("pointermove", e => { if (!FM.on || e.pointerId !== FM.id) return; FM.dir = formDir(e.clientX - FM.x0, e.clientY - FM.y0); formHi(FM.dir); });
    const up = e => { if (!FM.on || e.pointerId !== FM.id) return; FM.on = false; clearTimeout(FM.timer); if (FM.dir) formPick(FM.dir); else { formMenuOpen(true); FM.sticky = true; } };
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", e => { FM.on = false; clearTimeout(FM.timer); formMenuOpen(false); });
    m.addEventListener("pointerdown", e => { e.stopPropagation(); const o = e.target.closest("[data-fd]"); if (o && !o.disabled) formPick(o.dataset.fd); else formMenuOpen(false); });
    document.addEventListener("pointerdown", e => { if (UI.formOpen && FM.sticky && !e.target.closest("#formMenu,#formBtn")) formMenuOpen(false); }, true); }
  document.getElementById("cryBtn").addEventListener("pointerdown", e => { e.stopPropagation(); if (W && !(W.cryCd > 0)) enqueue({ k: "cry" }); });
  document.getElementById("musouBtn").addEventListener("pointerdown", e => { e.stopPropagation(); if (W && W.musou >= 100) enqueue({ k: "musou" }); });
  document.getElementById("dodgeBtn").addEventListener("pointerdown", e => { e.stopPropagation(); if (W && !(W.dodgeCd > 0)) enqueue({ k: "dodge" }); });
  const KS = {}; addEventListener("keydown", e => { const k = e.key.toLowerCase(); if (k === " ") { if (W && W.musou >= 100) enqueue({ k: "musou" }); return; } if (k === "shift" || k === "k") { if (W && !(W.dodgeCd > 0)) enqueue({ k: "dodge" }); return; } if (!"wasd".includes(k) || k.length !== 1) return; KS[k] = 1; JOY.on = false; const x = (KS.d ? 1 : 0) - (KS.a ? 1 : 0), y = (KS.s ? 1 : 0) - (KS.w ? 1 : 0), m = Math.hypot(x, y) || 1; if (W && W.heroI !== undefined) { const key = (x / m) + "," + (y / m); if (key !== JOY.last) { JOY.last = key; enqueue({ k: "hmove", x: x / m, y: y / m }); } } });
  addEventListener("keyup", e => { const k = e.key.toLowerCase(); if (!"wasd".includes(k) || k.length !== 1) return; KS[k] = 0; const x = (KS.d ? 1 : 0) - (KS.a ? 1 : 0), y = (KS.s ? 1 : 0) - (KS.w ? 1 : 0), m = Math.hypot(x, y) || 1; if (W && W.heroI !== undefined) { JOY.last = (x / m) + "," + (y / m); enqueue({ k: "hmove", x: x / m, y: y / m }); } });
})();
const HSL = [], HUDC = { combo: 0, t: 0 }, DNUM = [], BWARN = [], PERF = { t: -9999 }, HURT = { hp: -1, t: 0, W: null };
// HIT-1 손맛: 임시 효과음(웹오디오 합성, 그림·음원 파일 없음) · 화면 흔들림 · 진동 — 화면 전용, 전투 계산과 무관
/* 2026-12-05 효과음: plinkfx(코드로 만든 소리, 4가지 변형·소리 크기 맞춤)로 바꿈. 표에 없거나 plinkfx가 없으면 아래 직접 합성 소리로.
   [소리 이름, 볼륨, 큰 판(big)일 때 소리 이름] */
const SFX_PFX = { dodge: ["whoosh", 0.35], slam: ["explosion-distant", 0.55], musou: ["explosion", 0.5], die: ["body-fall", 0.2], ui: ["tap", 0.22] };
/* 2026-12-05 사장님 "때리는 소리가 깡깡, 옛날 RPG 느낌" → 지피티 상의('게임 전투 화면 상담'): 타격음은 금속이 아니라 '묵직한 몸통 충돌'이 본체.
   plinkfx는 음악처럼 들리는 소리(승리·레벨업·딩동 등)를 빼고 바람·쓰러짐·폭발·단추만 남김. 타격은 아래 SFX.hitL 층 쌓기 합성 */
const SFX_MASTER = 0.72; /* 전체 효과음 크기(1 = 예전). 녹음·합성 모두 이 값을 거침 */
const SFX_GAP = { hit: 60, die: 200, ui: 40, hurt: 450, swing: 90 };
/* 2026-12-05 녹음 효과음(Freesound CC0, sfx/*.mp3, 목록·출처: sfx/CREDITS.md): 지피티 권장대로 '몸통 충돌 녹음 + 합성 저음' 섞기.
   SFX_SMP: 종류 → 함수(재생할 녹음들). 녹음이 아직 안 받아졌으면 false → 예전 합성/plinkfx 소리 */
const SFX_FILES = ["hit0", "hit1", "hit2", "hit3", "hit4", "hit5", "thud", "blade0", "blade1", "swing0", "swing1", "block", "clash", "fall", "grunt", "cry", "crowd", "horn", "amb"];
const rnd6 = () => 0.94 + Math.random() * 0.12, pick = (a) => a[(Math.random() * a.length) | 0];
const SFX_SMP = {
  hit: (S, big) => { S.smp(pick(["hit0", "hit1", "hit2", "hit3", "hit4", "hit5"]), big ? 0.62 : 0.48, rnd6()); if (big) S.smp("thud", 0.58, 0.85 + Math.random() * 0.1); if (Math.random() < 0.35) S.smp(pick(["blade0", "blade1"]), 0.08, rnd6(), 0.004); return true; },
  swing: (S, big) => S.smp(pick(["swing0", "swing1"]), big ? 0.36 : 0.24, rnd6()),
  dodge: S => S.smp("swing1", 0.3, 1.25),
  hurt: S => S.smp("grunt", 0.4, rnd6()),
  die: S => S.smp("fall", 0.15, 0.9 + Math.random() * 0.2),
  perfect: S => S.smp("clash", 0.35, rnd6()),
  block: S => S.smp("block", 0.42, rnd6()),
  slam: S => S.smp("thud", 0.7, 0.72),
  cry: S => S.smp("cry", 0.55, 1) && S.smp("crowd", 0.28, 1, 0.12),
  boss: S => S.smp("horn", 0.48, 1),
  win: S => S.smp("horn", 0.45, 1.06) && S.smp("crowd", 0.26, 1, 0.3),
  lose: S => S.smp("horn", 0.32, 0.78)
};
const SFX = { ac: null, last: {}, on: true,
  pfx(kind, big) { const m = SFX_PFX[kind], P = window.PFX; if (!m || !P) return false; const snd = P.S[(big && m[2]) || m[0]]; if (!snd) return false; try { P.play(snd, { volume: m[1] * SFX_MASTER }); } catch (e) { return false; } return true; },
  ctx() { if (!this.on) return null; try { if (!this.ac) this.ac = new (window.AudioContext || window.webkitAudioContext)(); if (this.ac.state === "suspended") this.ac.resume(); } catch (e) { this.on = false; } return this.ac; },
  noise(a, dur) { const n = (a.sampleRate * dur) | 0, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / n); const s = a.createBufferSource(); s.buffer = b; return s; },
  /* 타격음 4층(지피티 권장값): 저음 충격 160→75Hz 70~150ms / 몸통 150~650Hz 50~130ms(기준) / 천·가죽 0.5~2.5kHz -6dB / 날 2~6kHz 15~50ms -12dB. 높낮이 ±6%, 크기 ±1.5dB 무작위 */
  hitL(a, t, out, big) { const r = 1 + (Math.random() - 0.5) * 0.12, v = Math.pow(10, (Math.random() - 0.5) * 0.15), L = (node, gain, dur, at) => { const g = a.createGain(); g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(gain * v, t + at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur); node.connect(g); g.connect(out); };
    const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime((big ? 140 : 165) * r, t); o.frequency.exponentialRampToValueAtTime((big ? 58 : 75) * r, t + (big ? 0.08 : 0.06)); L(o, big ? 0.85 : 0.6, big ? 0.17 : 0.12, 0); o.start(t); o.stop(t + 0.2);
    const band = (f, q, dur, gain, at, type) => { const n = this.noise(a, dur + 0.02), b = a.createBiquadFilter(); b.type = type || "bandpass"; b.frequency.value = f * r; b.Q.value = q; n.connect(b); L(b, gain, dur, at); n.start(t + at); };
    band(big ? 300 : 380, 0.9, big ? 0.13 : 0.1, big ? 0.75 : 0.6, 0); band(1300, 1.1, 0.07, 0.3, 0.004); band(3800, 0.7, 0.03, big ? 0.06 : 0.08, 0, "highpass"); },
  buf: {}, loading: false,
  loadSmp() { const a = this.ctx(); if (!a || this.loading) return; this.loading = true; for (const k of SFX_FILES) fetch("sfx/" + k + ".mp3").then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => a.decodeAudioData(b, ok, no))).then(d => { this.buf[k] = d; }).catch(() => {}); },
  smp(k, vol, rate, delay) { const a = this.ac, b = this.buf[k]; if (!a || !b) return false; const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = vol; s.connect(g); g.connect(this.bus(a)); s.start(a.currentTime + (delay || 0)); return true; },
  amb(on) { const a = this.ctx(); if (!a) return; if (on && this.buf.amb && !this.ambS) { const s = this.ambS = a.createBufferSource(), g = this.ambG = a.createGain(); s.buffer = this.buf.amb; s.loop = true; g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(0.055, a.currentTime + 1.5); s.connect(g); g.connect(this.bus(a)); s.start(); }
    else if (!on && this.ambS) { const s = this.ambS, g = this.ambG; this.ambS = null; g.gain.setTargetAtTime(0.0001, a.currentTime, 0.4); s.stop(a.currentTime + 2); } }, /* 전장 배경(대군 판만): 군중 함성 8초 고리, 아주 작게 */
  bus(a) { if (!this.comp) { const c = this.comp = a.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 3; c.attack.value = 0.005; c.release.value = 0.15; c.knee.value = 8; const m = this.mst = a.createGain(); m.gain.value = SFX_MASTER; c.connect(m); m.connect(a.destination); } return this.comp; }, /* 2026-12-05 사장님 "소리가 커서 거슬림" → 전체 크기(SFX_MASTER)를 압축기 뒤에서 한 번 더 낮춤 */
  play(kind, big) { const now = performance.now(); if (now - (this.last[kind] || 0) < (SFX_GAP[kind] || 70)) return; this.last[kind] = now; if (!this.on) return; const a0 = this.ctx(); if (a0 && SFX_SMP[kind] && SFX_SMP[kind](this, big)) { if (kind !== "hit") return; const g2 = a0.createGain(); g2.gain.value = 0.22; g2.connect(this.bus(a0)); this.hitL(a0, a0.currentTime, g2, big); /* 녹음 아래 합성 저음을 살짝 깔아 묵직하게 */ return; } if (this.pfx(kind, big)) return; const a = this.ctx(); if (!a) return; const t = a.currentTime, g = a.createGain(); g.connect(this.bus(a));
    if (kind === "swing") { const s = this.noise(a, 0.12), f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(big ? 2600 : 3400, t + 0.1); f.Q.value = 1.2; g.gain.setValueAtTime(big ? 0.22 : 0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); s.connect(f); f.connect(g); s.start(t); }
    else if (kind === "hit") { g.gain.value = 0.55; this.hitL(a, t, g, big);
      const s = this.noise(a, 0.05), g2 = a.createGain(), f = a.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 1800; g2.gain.setValueAtTime(0.18, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(f); f.connect(g2); g2.connect(this.bus(a)); s.start(t); }
    else if (kind === "dodge") { const s = this.noise(a, 0.18), f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(400, t + 0.18); g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); s.connect(f); f.connect(g); s.start(t); }
    else if (kind === "hurt") { const o = a.createOscillator(); o.type = "square"; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.15); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g); o.start(t); o.stop(t + 0.17); }
    else if (kind === "warn") { const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(880, t + 0.5); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); o.connect(g); o.start(t); o.stop(t + 0.62); }
    else if (kind === "slam") { const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.4); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45); o.connect(g); o.start(t); o.stop(t + 0.46); const s = this.noise(a, 0.3), f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900; s.connect(f); f.connect(g); s.start(t); }
    else if (kind === "fire") { const s = this.noise(a, 2.2), f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 700; f.Q.value = 0.6; g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2); s.connect(f); f.connect(g); s.start(t);
      for (let q = 0; q < 14; q++) { const c = this.noise(a, 0.03), g2 = a.createGain(), tt = t + 0.1 + Math.random() * 1.8; g2.gain.setValueAtTime(0.25 * Math.random(), tt); c.connect(g2); g2.connect(this.bus(a)); c.start(tt); } }
    else if (kind === "cheer") { for (let q = 0; q < 4; q++) { const s = this.noise(a, 1.6), f = a.createBiquadFilter(), g2 = a.createGain(), d = q * 0.08; f.type = "bandpass"; f.frequency.value = 500 + q * 350; f.Q.value = 3; g2.gain.setValueAtTime(0.001, t + d); g2.gain.linearRampToValueAtTime(0.22, t + d + 0.35); g2.gain.exponentialRampToValueAtTime(0.001, t + d + 1.6); s.connect(f); f.connect(g2); g2.connect(this.bus(a)); s.start(t + d); }
      [392, 523, 659].forEach((fq, q) => { const o = a.createOscillator(), g3 = a.createGain(); o.type = "triangle"; o.frequency.value = fq; g3.gain.setValueAtTime(0.001, t + q * 0.12); g3.gain.linearRampToValueAtTime(0.12, t + q * 0.12 + 0.03); g3.gain.exponentialRampToValueAtTime(0.001, t + q * 0.12 + 0.5); o.connect(g3); g3.connect(this.bus(a)); o.start(t + q * 0.12); o.stop(t + q * 0.12 + 0.52); }); }
    else if (kind === "musou") { const o = a.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.5); g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55); o.connect(g); o.start(t); o.stop(t + 0.56); const s = this.noise(a, 0.4); s.connect(g); s.start(t); } } };
addEventListener("pointerdown", () => { SFX.ctx(); SFX.loadSmp(); }, { once: true }); try { window.PFX && PFX.unlockAudio(); } catch (e) {} /* plinkfx: 첫 터치에 소리 켜기 */
addEventListener("click", e => { if (e.target.closest && e.target.closest("button, .btn")) SFX.play("ui"); }, true); /* 메뉴 단추 누름 소리 */
function shake(ms, px) { const until = performance.now() + ms; shake.u = until; shake.px = px; if (shake.r) return; const f = () => { const left = shake.u - performance.now(); if (left <= 0) { bgC.style.transform = glC.style.transform = ""; shake.r = 0; return; } const k = shake.px * left / ms, tr = `translate(${(Math.random() - 0.5) * 2 * k}px,${(Math.random() - 0.5) * 2 * k}px)`; bgC.style.transform = glC.style.transform = tr; shake.r = requestAnimationFrame(f); }; shake.r = requestAnimationFrame(f); }
function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
/* 2026-12-06 사장님 "병력이 한번에 몰리면 멈춘다": 난전에서 불꽃·먼지 알갱이가 1,300개까지 쌓여 화면(GPU)이 3배 느려짐(측정: 55ms → 155ms, 알갱이 층만 끄면 17ms).
   알갱이가 350개를 넘으면 타격·쓰러짐 알갱이를 줄여 뿌리고, 전체는 700개에서 오래된 것부터 지운다(전엔 5,000개) */
const P_BUSY = 350, P_CAP = 700;
function spawnFx(W) {
  for (const f of W.fxq) { if (FXH[f.k]) { FXH[f.k](f); continue; }
    if (f.k === "die") { SFX.play("die"); for (let k = 0, n = P.length > P_BUSY ? 1 : 3; k < n; k++) P.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 20, l: 0.6, l0: 0.6, s: 7, c: [0.55, 0.5, 0.42], add: false }); }
    else if (f.k === "impact") { for (let k = 0, n = P.length > P_BUSY ? (Math.random() < 0.5 ? 1 : 0) : 5; k < n; k++) P.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80, l: 0.4, l0: 0.4, s: 10, c: [1, 0.85, 0.55], add: true }); }
    else if (f.k === "land") { if (Math.random() < 0.3) P.push({ x: f.x, y: f.y, vx: 0, vy: -6, l: 0.3, l0: 0.3, s: 5, c: [0.6, 0.55, 0.45], add: false }); }
    else if (f.k === "banner") showBanner(f.text);
    else if (FX_EXTRA[f.k]) FX_EXTRA[f.k](f); /* 삼국지 천하대결: 새 효과는 표에 더한다 (분기 늘리지 않음) */
    else if (f.k === "skline") { for (let q = 0; q < 26; q++) { const u = q / 25 * f.len; P.push({ x: f.x + f.ux * u + (Math.random() - 0.5) * 8, y: f.y + f.uy * u - 8 + (Math.random() - 0.5) * 8, vx: f.ux * 40, vy: f.uy * 40 - 20, l: 0.45 + q * 0.006, l0: 0.6, s: 12, c: f.c, add: true }); } buzz(15); } /* 고유 기술: 직선(관룡창·질풍돌격) */
    else if (f.k === "skring") { const n = Math.min(40, 12 + f.r / 4 | 0); for (let q = 0; q < n; q++) { const an = q / n * 6.283; P.push({ x: f.x + Math.cos(an) * f.r, y: f.y + Math.sin(an) * f.r * 0.62, vx: 0, vy: -18, l: Math.min(1.4, f.dur || 0.8), l0: Math.min(1.4, f.dur || 0.8), s: 10, c: f.c, add: true }); } } /* 고유 기술: 범위(철벽진·낙성우·군신호령) */
    else if (f.k === "tip") { if (typeof toast === "function") toast(f.text, 1.8); }
    else if (f.k === "ev") { if (typeof CTL !== "undefined") CTL.ev[f.type] = (CTL.ev[f.type] || 0) + 1; const h = ON_EVENT[f.type]; if (h) h(f.data || {}); }
    else if (f.k === "rein") { updateUI(true); }
    else if (f.k === "hslash") { UI.hsT = performance.now(); UI.hsP = f.big ? "_atk3" : W.comboI === 2 ? "_atk2" : "_atk"; HSL.push({ x: f.x, y: f.y, a: f.a, big: f.big, n: HSL.n = (HSL.n || 0) + 1, t0: performance.now() }); SFX.play("swing", f.big); if (f.n) { UI.hstop = performance.now() + (f.big ? 80 : 60); HUDC.combo += f.n; HUDC.t = performance.now(); if (f.big) { shake(140, 4); buzz(20); } } }
    else if (f.k === "dodge") { DUST.push({ k: "dust_s", x: f.x, y: f.y - 4, t0: performance.now(), dur: 450, w0: 30, w1: 55 }); SFX.play("dodge"); /* 잔상은 장수 그림으로 직접 그림(GHO) */ for (let q = 0; q < 8; q++) P.push({ x: f.x + (Math.random() - 0.5) * 12, y: f.y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 20, l: 0.35, l0: 0.35, s: 14, c: [0.75, 0.68, 0.55], add: false }); }
    else if (f.k === "perfect") { UI.capSlow = performance.now() + 500; showBanner("완벽한 회피! 반격하라", false); buzz(25); PERF.t = performance.now(); shake(60, 2); for (let q = 0; q < 20; q++) { const an = q / 20 * 6.283; P.push({ x: f.x, y: f.y - 10, vx: Math.cos(an) * 90, vy: Math.sin(an) * 60, l: 0.5, l0: 0.5, s: 9, c: [1, 0.85, 0.45], add: true }); } }
    else if (f.k === "counter") { UI.ctT = performance.now(); UI.hstop = performance.now() + 120; shake(200, 7); buzz(40); showBanner("반 격 !", true); }
    else if (f.k === "bwarn") { BWARN.push({ x: f.x, y: f.y, bi: f.bi, t0: performance.now(), dur: f.dur * 1000, r: f.r || 34 }); SFX.play("warn"); }
    else if (f.k === "bslam") { GDEC.push({ k: (f.r || 34) > 30 ? "crack" : "crack_s", x: f.x, y: f.y, w: (f.r || 34) * 2.6, t0: performance.now(), life: 4000, W }); if (GDEC.length > 12) GDEC.shift(); DUST.push({ k: "dust", x: f.x, y: f.y - 8, t0: performance.now(), dur: 700, w0: 50, w1: 110 }, { k: "rocks", x: f.x, y: f.y - 20, t0: performance.now(), dur: 450, w0: 40, w1: 80 }); OFX.push({ k: "shock", x: f.x, y: f.y, t0: performance.now(), dur: 420, w0: 40, w1: (f.r || 34) * 3, rot: 0 }, { k: "impact", x: f.x, y: f.y - 10, t0: performance.now(), dur: 260, w0: 50, w1: 90, rot: 0 }); SFX.play("slam"); shake(260 + ((f.tier || 1) - 1) * 80, (f.hit ? 10 : 6) + ((f.tier || 1) - 1) * 2); buzz(f.hit ? 60 : 25); HSL.push({ x: f.x, y: f.y, a: 0, big: true, wave: true, t0: performance.now() }); for (let q = 0; q < 24; q++) { const an = q / 24 * 6.283; P.push({ x: f.x, y: f.y, vx: Math.cos(an) * 120, vy: Math.sin(an) * 70, l: 0.45, l0: 0.45, s: 16, c: [0.55, 0.45, 0.32], add: false }); } }
    else if (f.k === "hhit") { OFX.push({ k: f.big ? "impact" : "spark", x: f.x, y: f.y - 14, t0: performance.now(), dur: f.big ? 260 : 180, w0: f.big ? 40 : 26, w1: f.big ? 70 : 40, rot: Math.random() * 6.28 }); SFX.play("hit", f.big); if (DNUM.length < 40) DNUM.push({ x: f.x, y: f.y - 20, v: f.v, big: f.big, t0: performance.now(), dx: (Math.random() - 0.5) * 14 }); for (let q = 0; q < (f.big ? 10 : 6); q++) { const an = Math.random() * 6.283, sp = 60 + Math.random() * 90; P.push({ x: f.x, y: f.y - 10, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 30, l: 0.22, l0: 0.22, s: f.big ? 7 : 5, c: [1, 0.88, 0.55], add: true }); } }
    else if (f.k === "hmusou") { UI.muT = performance.now(); HSL.push({ x: f.x, y: f.y, a: 0, big: true, wave: true, t0: performance.now() }); UI.hstop = performance.now() + 110; SFX.play("musou"); shake(320, 8); buzz([30, 40, 30]); UI.capSlow = performance.now() + 500; showBanner("무 쌍 !", true); for (let k = 0; k < 36; k++) { const an = k / 36 * 6.283; P.push({ x: f.x, y: f.y, vx: Math.cos(an) * 260, vy: Math.sin(an) * 260, l: 0.5, l0: 0.5, s: 14, c: [1, 0.8, 0.4], add: true }); } }
  }
  W.fxq.length = 0; if (P.length > P_CAP) P.splice(0, P.length - P_CAP);
}
const GROW_NAME = ["", "백인대 (100명)", "천인대 (1,000명)", "오천 대군 (5,000명)", "만인 대군 (10,000명)"];
function burst(x, y, col, n = 14) { for (let k = 0; k < n; k++) P.push({ x, y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 140, l: 0.7, l0: 0.7, s: 12, c: col, add: true }); }
const ON_EVENT = {
  reinforce_arrive: d => { showBanner(`지원군 ${(d.amount || 0).toLocaleString()}명 합류!`); updateUI(true); },
  corps_grow: d => showBanner(GROW_NAME[d.level] || "", true),
  formation_change: d => { if (d.tag === "regroup") showBanner("재정비"); else if (d.tag === "rally") showBanner("집결"); },
  morale_rise: () => showBanner("사기 충천!"),
  morale_break: () => showBanner("아군 부대가 무너진다!"),
  enemy_retreat: d => { showBanner("적 부대 후퇴!"); burst(d.x, d.y, [1, 0.6, 0.4]); },
  point_capture: d => { if (W && W.def.raid) SFX.play("fire"); else SFX.play("cheer"); showBanner(d.say || (W && W.def.raid ? `${d.name} 불탔다!` : W && W.def.ext ? `${d.name || "거점"} 차지!` : `${d.name || "거점"} 확보! 지원군 해금`)); burst(d.x, d.y, [0.6, 0.85, 1], 20); },
  point_lost: d => showBanner(`${d.name || "거점"}을 빼앗겼다`),
  hq_fall: d => { showBanner("적 본진 함락!", true); burst(d.x, d.y, [1, 0.85, 0.5], 30); },
  flank_complete: d => { showBanner("포위 완성!"); burst(d.x, d.y, [1, 0.85, 0.5]); },
  general_skill: d => showBanner(`${d.name} · ${d.act}`),
  victory: () => SFX.play("cheer"), defeat: () => {},
  captain_slain: d => { showBanner(d.escape ? `적장 ${jo(d.name, "이/가")} 패해 달아난다!` : `적장 ${jo(d.name, "을/를")} 베었다!`, true); UI.capSlow = performance.now() + 1100; burst(d.x, d.y, [1, 0.5, 0.3], 34); burst(d.x, d.y, [1, 0.9, 0.5], 28);
    for (let k = 0; k < 28; k++) { const an = k / 28 * 6.283; P.push({ x: d.x, y: d.y, vx: Math.cos(an) * 220, vy: Math.sin(an) * 220, l: 0.55, l0: 0.55, s: 16, c: [1, 0.78, 0.4], add: true }); } },
};
function render(W, alpha) {
  sN = 0; aN = 0; culled = 0; drawnU = 0;
  const z = cam.z, uscale = z * 1.0, now = performance.now(), fdt = Math.min(0.1, (now - (render.lt || now)) / 1000) || 1 / 60; render.lt = now;
  // 기병 대장 = 기병 부대마다 첫 번째 생존 병사 (등 깃발로 부대 식별)
  if (ARTI.ok) { ANIM.capt.fill(0, 0, W.hi); for (const S of W.squads) if (S.type === "cavalry") for (const m of S.members) if (W.alive[m] && !W.die[m]) { ANIM.capt[m] = 1; break; } }
  // 겹침 생략용 칸 (화면 기준)
  const cs = Math.max(5, 9 * z), gw = Math.ceil(SW / cs) + 2, gh = Math.ceil(SH / cs) + 2;
  if (!render.cnt || render.cnt.length < gw * gh) render.cnt = new Uint8Array(gw * gh); else render.cnt.fill(0, 0, gw * gh);
  const cnt = render.cnt;
  if (CORPSE.wid !== W) { CORPSE.wid = W; CORPSE.list.length = 0; CORPSE.last = new Int32Array(MAXI).fill(-1); }
  for (let k = CORPSE.list.length - 1; k >= 0; k--) { const C = CORPSE.list[k], age = (now - C.t0) / C.life; if (age >= 1) { CORPSE.list.splice(k, 1); continue; } if (age < 0) continue;
    const [sx, sy] = w2s(C.wx, C.wy); if (sx < -30 || sx > SW + 30 || sy < topH - 40 || sy > SH - botH + 40) continue;
    keyA[sN] = -45; putS(stage, sN++, sx + C.dx * z, sy + C.dy * z, C.w * z, C.h * z, C.u0, C.v0, C.u1, C.v1, C.tilt, 0, 0.6 * (1 - age * age), 1, C.c[0] * 0.55, C.c[1] * 0.55, C.c[2] * 0.55); }
  for (let i = 0; i < W.hi; i++) {
    if (!W.alive[i] || W.squads[W.sq[i]].hidden) continue; /* 2026-12-06 숲 속 복병은 안 보임 */
    const wx = W.px[i] + (W.x[i] - W.px[i]) * alpha, wy = W.py[i] + (W.y[i] - W.py[i]) * alpha;
    const [sx, sy] = w2s(wx, wy);
    if (sx < -30 || sx > SW + 30 || sy < topH - 40 || sy > SH - botH + 40) continue;
    const dying = W.die[i] > 0;
    if (!dying) { const cx = (sx / cs) | 0, cy = (sy / cs) | 0; if (cx >= 0 && cy >= 0 && cx < gw && cy < gh) { const k = cy * gw + cx; if (cnt[k] >= (ARTI.ok ? 4 : 3)) { culled++; continue; } cnt[k]++; } }
    drawnU++;
    const t = W.type[i], name = TYPES[t], side = W.side[i], c = TCOL[side];
    if (W.squads[W.sq[i]].name === "군량 수레" && bioImg("x_cart")) continue; /* 수레는 그림으로 (바닥 층에서 그림) */
    const S = W.squads[W.sq[i]], waver = S.morale < CFG.morale.waver ? Math.sin(now / 60 + i) * 0.25 : 0;
    const a = dying ? Math.max(0, W.die[i] / 0.45) : 1, fl = W.hit[i] > 0 ? 0.3 : 0; /* 2026-12-05 하얀 유령 실루엣 → 약하게(0.6→0.3), 상아색 */
    if (ARTI.ok) {
      if (ANIM.gen[i] !== W.gen[i]) { ANIM.gen[i] = W.gen[i]; ANIM.lx[i] = wx; ANIM.ly[i] = wy; ANIM.dist[i] = 0; ANIM.pcd[i] = W.cd[i]; ANIM.hitT[i] = -9; ANIM.vx[i] = 0; ANIM.vy[i] = 0; }
      const mdx = wx - ANIM.lx[i], mdy = wy - ANIM.ly[i], md = Math.hypot(mdx, mdy); ANIM.lx[i] = wx; ANIM.ly[i] = wy; if (md < 20) ANIM.dist[i] += md;
      const k2 = Math.min(1, fdt * 8); ANIM.vx[i] += (mdx / Math.max(fdt, 1e-3) - ANIM.vx[i]) * k2; ANIM.vy[i] += (mdy / Math.max(fdt, 1e-3) - ANIM.vy[i]) * k2;
      const spd = Math.hypot(ANIM.vx[i], ANIM.vy[i]);
      if (W.cd[i] > ANIM.pcd[i] + 0.25) { ANIM.hitT[i] = now / 1000; if (name !== "archer" && !dying && FXS.spark.length < 64 && SPR.spark0) FXS.spark.push({ x: wx + W.fx[i] * 11, y: wy + W.fy[i] * 11, t0: now }); } ANIM.pcd[i] = W.cd[i]; // 공격 직후 쿨다운이 다시 차오름 = 타격 순간
      const uk = name === "hero" ? "jin" : name === "cavalry" && ANIM.capt[i] ? "captain" : name, M = ART.meta[uk];
      let an = "idle", fr = 0; const sinceHit = now / 1000 - ANIM.hitT[i], moving = spd > 6;
      if (!dying && sinceHit < 0.3) { an = "attack"; fr = 2 + Math.min(2, (sinceHit / 0.1) | 0); }           // 3번째 장 = 타격 → 4·5번째
      else if (!dying && W.tgt[i] >= 0 && !moving && W.cd[i] < 0.2) { an = "attack"; fr = W.cd[i] >= 0.1 ? 0 : 1; } // 타격 0.2초 전부터 1·2번째
      else if (moving && !dying) { an = name === "cavalry" ? "run" : "walk"; if (name === "cavalry" && FXS.dust.length < 64 && SPR.dust0 && Math.random() < fdt * 0.8) FXS.dust.push({ x: wx - ANIM.vx[i] / spd * 8, y: wy - ANIM.vy[i] / spd * 8, t0: now }); }
      const TT = S.officer ? S.officer.tint : TT1; // 부장: 색 입히기
      let fxv = W.fx[i], fyv = W.fy[i]; if (moving && an !== "attack") { fxv = ANIM.vx[i] / spd; fyv = ANIM.vy[i] / spd; }
      if (!(fxv === fxv) || !(fyv === fyv)) { fxv = 0; fyv = side ? 1 : -1; }
      // ART-2 시험: 0장 마을에서는 새 인물 그림(정지 그림 1장) + 코드 움직임 — 걸음 흔들림·베기 기울임·맞으면 밀림
      const gk = gSkin(S); let skn = gk ? "ch_" + gk : (W.def.journey && (!W.def.ch || S.skin === "wolf" || (S.npc && S.skin && ANM[S.skin] && ANM[S.skin].clips))) /* 2026-12-04: 1장~ 피난민·백성도 자기 그림(삿갓) */ || ((S.hero || S.compRef) && ANM[S.hero ? heroSkin(W.def.rank).slice(3) : "c" + S.type] && ANM[S.hero ? heroSkin(W.def.rank).slice(3) : "c" + S.type].clips) ? (S.hero ? heroSkin(W.def.rank) : S.compRef ? "ch_c" + S.type : S.skin && (name !== "cavalry" || S.skin === "chief" || S.skin === "wolf") ? "ch_" + S.skin : null) : null; let pose = 1; const skn0 = skn; // 십인장부터 갑옷 차림
      if (gk) { const won = W.result && (W.result.win ? !S.side : S.side), P2 = dying ? "_down" : S.bwT > 0 && GSP[gk] ? GSP[gk] : W.hit[i] > 0.02 || now / 1000 - (ANIM.hurtT ? ANIM.hurtT[i] : -9) < 0.22 ? "_hurt" : an === "attack" && fr >= 2 ? "_atk" : won ? (gk === "gcheol" ? "_taunt" : GSP[gk] ? "_command" : "_cheer") : ""; if (W.hit[i] > 0.02) { if (!ANIM.hurtT) ANIM.hurtT = new Float32Array(MAXI).fill(-9); ANIM.hurtT[i] = now / 1000; } if (P2 && REG[skn + P2]) { pose = CHAF[skn.slice(3) + P2] || 1; skn += P2; } } /* 장수 전용: 필살·맞음·공격·승리 */
      else if (skn && S.hero) { const dv = W.dodgeV || [1, 0], P2 = dying ? "_down" : W.dodgeT > 0 ? "" /* 회피: 구르기 그림은 안 씀. 1단계 비키기 / 2단계 번개 대시 (아래 DSH) */ : now - (UI.muT || 0) < 450 && REG[skn + "_musou"] ? "_musou" : now - (UI.ctT || 0) < 320 && REG[skn + "_counter"] ? "_counter" : now - (UI.hsT || 0) < (UI.hsP === "_atk3" ? 300 : 230) ? (UI.hsP && REG[skn + UI.hsP] ? UI.hsP : "_atk") : now - HURT.t < 260 ? "_hurt" : W.result && W.result.win ? "_cheer" : ""; if (P2 && REG[skn + P2]) { pose = CHAF[skn.slice(3) + P2] || 1; skn += P2; } } // 자세 바꾸기 (정지 그림 여러 장)
      else if (skn && skn !== "ch_brute" && skn !== "ch_chief") { const P2 = dying ? "_down" : W.hit[i] > 0.02 || now / 1000 - (ANIM.hurtT ? ANIM.hurtT[i] : -9) < 0.22 ? "_hurt" : an === "attack" && fr >= 2 ? "_atk" : S.compRef && W.result && W.result.win ? "_cheer" : ""; if (W.hit[i] > 0.02) { if (!ANIM.hurtT) ANIM.hurtT = new Float32Array(MAXI).fill(-9); ANIM.hurtT[i] = now / 1000; } if (P2 && REG[skn + P2]) { pose = CHAF[skn.slice(3) + P2] || 1; skn += P2; } } // 동료·적: 칠 때·쓰러질 때
      if (skn === "ch_brute" && dying && REG.ch_brute_down) { skn = "ch_brute_down"; pose = CHAF.brute_down || 1; } else if (skn === "ch_brute" && S.bwT > 0 && REG.ch_brute_atk) { skn = "ch_brute_atk"; pose = CHAF.brute_atk || 1; } else if (skn === "ch_brute" && S.bcd > 3.6 && REG.ch_brute_slam) { skn = "ch_brute_slam"; pose = CHAF.brute_slam || 1; }
      if (skn === "ch_chief" || skn === "ch_wolf") { const P3 = dying ? "_down" : S.bwT > 0 ? "_wind" : (S.bcd > 4.1 || (an === "attack" && fr >= 2)) ? "_chop" : ""; if (P3 && REG[skn + P3]) { pose = CHAF[skn.slice(3) + P3] || 1; skn += P3; } } // 두목: 치켜듦 → 내려찍음
      if (skn && !/_(atk|hurt|down|roll\d|wind|chop|slam|sweep|strike|taunt|command|cheer)$/.test(skn)) { // 방향 그림: 아래·오른아래(기본)·오른쪽·오른위·위 (왼쪽은 뒤집기)
        if (!ANIM.dir) ANIM.dir = new Uint8Array(MAXI); const ax = Math.abs(fxv); let bi = (ANIM.dir[i] || 2) - 1, bd = -9; const cur = bi;
        for (let q = 0; q < 5; q++) { const v = DIR5[q], dd = ax * v[1] + fyv * v[2] + (q === cur ? 0.08 : 0); if (dd > bd) { bd = dd; bi = q; } }
        ANIM.dir[i] = bi + 1; const dn = DIR5[bi][0]; if (dn !== "SE" && REG[skn + "_w" + dn]) { pose = CHAF[skn.slice(3) + "_w" + dn] || 1; skn += "_w" + dn; } }
      const lying = skn && skn.endsWith("_down"), RG = skn && REG[skn];
      if (RG && skn0) { const HB = namedH(S), dn = ANIM.dir ? DIR5[(ANIM.dir[i] || 2) - 1][0] : "SE";
        let AF = animPick(i, skn0.slice(3), skn.slice(skn0.length), an === "walk" || an === "run" ? moving && !dying : false, dn, ANIM.dist[i], HB, now, dying ? 1 - a : undefined), DSH = null;
        if (S.hero && !dying && W.dodgeT > 0 && W.dodgeV) { const ac2 = skn0.slice(3), C2 = ANM[ac2] && ANM[ac2].clips, v = W.dodgeV, m = Math.hypot(v[0], v[1]) || 1, ux = v[0] / m, uy = v[1] / m, e = 0.33 - W.dodgeT, T2 = (W.def.dodgeTier || 1) >= 2;
          /* 1단계 슬쩍 비키기: 적(보던 쪽)을 바라본 채 옆걸음 그림으로 미끄러짐. 2단계 번개 대시: 가는 방향 걷기 그림 중 보폭 큰 장 + 잔상 */
          const ad = Math.abs(ux), d2 = T2 ? (ad > 0.92 ? "E" : (uy < 0 ? "N" : "S") + (ad > 0.38 ? "E" : "")) : "E", c2 = C2 && (C2["w" + d2] || C2.wE), FR = T2 ? DASHF : SIDEF;
          const RS = T2 && C2 && C2[ac2 + "_roll1>" + ac2 + "_roll2"] ? [ac2 + "_roll1>" + ac2 + "_roll2", ac2 + "_roll2>" + ac2 + "_roll3", ac2 + "_roll3>" + ac2] : null; /* 2026-12-04 사장님 선택 2안: 2단계 = 비스듬히 구르기 + 번개 잔상 (옆 구르기 그림 3단계, 옆모습만 보임) */
          if (RS) { const sg = Math.min(2, (e / 0.11) | 0), rc = C2[RS[sg]], pp = Math.min(0.999, (e - sg * 0.11) / 0.11), rfl = ux < -0.05 ? true : ux > 0.05 ? false : !!ANIM.lfl;
            AF = { c: ac2, nm: RS[sg], k: Math.min(rc.n - 1, Math.floor(pp * rc.n)), m: rc }; DSH = { fl: rfl, sx: 1, sy: 1, rot: (uy < 0 ? -1 : 1) * (rfl ? -1 : 1) * 0.38 * Math.sin(Math.PI * Math.min(1, e / 0.33)) * (1 - ad), t2: true }; }
          else if (c2) { AF = { c: ac2, nm: C2["w" + d2] ? "w" + d2 : "wE", k: Math.min(c2.n - 1, FR[Math.min(FR.length - 1, (e / 0.066) | 0)]), m: c2 }; const r = e < 0.03 ? 0 : e < 0.25 ? 1 : 1 + (e - 0.25) / 0.08, q = T2 ? 1 : 0.5, lean = T2 ? (ad > 0.38 && ad <= 0.92 ? Math.sign(ux) * 0.14 : 0) : ux * 0.17; /* 비키기는 가는 쪽으로 최대 10° 기울기 */
            DSH = { fl: T2 ? ux < -0.05 : !!ANIM.lfl, sx: e < 0.03 ? 1 + 0.06 * q : e < 0.25 ? 1 - 0.04 * q : 1 - 0.04 * q + 0.04 * q * Math.min(1, r - 1), sy: e < 0.03 ? 1 - 0.08 * q : e < 0.25 ? 1 + 0.06 * q : 1 + 0.06 * q - 0.06 * q * Math.min(1, r - 1), rot: e >= 0.03 && e < 0.25 ? lean : 0, t2: T2 }; } }
        const AR = AF && REG["A:" + AF.c + ":" + AF.nm + ":" + AF.k];
        if (AR) { const fl2 = DSH ? DSH.fl : fxv < -0.05 || (Math.abs(fxv) <= 0.05 && ANIM.fl && ANIM.fl[i]); if (!ANIM.fl) ANIM.fl = new Uint8Array(MAXI); ANIM.fl[i] = fl2 ? 1 : 0;
          const kk = HB * z / (AF.m.b || 96), qx = DSH ? DSH.sx : 1, qy = DSH ? DSH.sy : 1, w = AR.w * kk * qx, hh = AR.h * kk * qy, ax = (fl2 ? AR.w - AF.m.ax : AF.m.ax) * kk * qx, hk = !dying && W.hit[i] > 0 ? W.hit[i] / 0.12 : 0, kx = -W.fx[i] * 3.5 * z * hk, ky = -W.fy[i] * 3.5 * z * hk;
          const cx = sx - ax + w / 2 + kx, cy = sy - AF.m.ay * kk * qy + hh / 2 + ky, rr = DSH ? DSH.rot : 0;
          if (dying && CORPSE.last[i] !== W.gen[i] && CORPSE.list.length < 180 && AF.k === AF.m.n - 1) { CORPSE.last[i] = W.gen[i]; CORPSE.list.push({ wx, wy, dx: (cx - sx) / z, dy: (cy - sy) / z, w: w / z, h: hh / z, u0: fl2 ? AR.u1 : AR.u0, v0: AR.v0, u1: fl2 ? AR.u0 : AR.u1, v1: AR.v1, tilt: 0, c: [1, 1, 1], t0: now + W.die[i] * 1000, life: S.boss ? 10000 : 6000 }); }
          keyA[sN] = sy - 0.5; putS(stage, sN++, sx, sy - 1 * z, HB * z * 0.6, HB * z * 0.13, REG.dot.u0, REG.dot.v0, REG.dot.u1, REG.dot.v1, 0, 0, 0.35 * (dying ? a : 1), 0, 0, 0, 0);
          if (S.hero) { const dz = W.dodgeT > 0 && !dying; if (!dz) ANIM.lfl = fl2; /* 비키기 때 바라볼 쪽 = 회피 직전에 보던 쪽 */ /* 잔상: 2단계 번개 대시만. 40ms마다 남기고 0.15초에 사라짐, 정확한 회피면 금빛 */
            if (dz && DSH && DSH.t2 && now - (GHO.lt || 0) > 38) { GHO.lt = now; GHO.push({ wx, wy, dx: (cx - sx) / z, dy: (cy - sy) / z, w: w / z, h: hh / z, u0: fl2 ? AR.u1 : AR.u0, v0: AR.v0, u1: fl2 ? AR.u0 : AR.u1, v1: AR.v1, rot: rr, t0: now }); if (GHO.length > 3) GHO.shift(); }
            if (ANIM.dz && !dz) DUST.push({ k: "dust_s", x: wx, y: wy - 4, t0: now, dur: 220, w0: 18, w1: 34 }); ANIM.dz = dz; /* 멈출 때 먼지 */
            const gold = now - (PERF.t || -9e9) < 600;
            for (const g of GHO) { const ag = (now - g.t0) / 150; if (ag >= 1 || ag < 0) continue; const [gx, gy] = w2s(g.wx, g.wy); if (Math.abs(gx - sx) < 2 && Math.abs(gy - sy) < 2) continue;
              keyA[sN] = sy - 0.6; putS(stage, sN++, gx + g.dx * z, gy + g.dy * z, g.w * z, g.h * z, g.u0, g.v0, g.u1, g.v1, g.rot, 0.5, 0.45 * (1 - ag) * (1 - ag), 0, gold ? 1 : 0.6, gold ? 0.85 : 0.85, gold ? 0.5 : 1); } }
          keyA[sN] = sy; putS(stage, sN++, cx, cy, w, hh, fl2 ? AR.u1 : AR.u0, AR.v0, fl2 ? AR.u0 : AR.u1, AR.v1, rr, fl, dying ? Math.max(a, 0.55) : 1, 0, TT[0], TT[1], TT[2]);
          continue; } }
      if (RG) { const HW = namedH(S) * pose, h = HW * z, w = h * RG.w / RG.h, flip = fxv < -0.05 || (Math.abs(fxv) <= 0.05 && ANIM.fl && ANIM.fl[i]);
        if (!ANIM.fl) ANIM.fl = new Uint8Array(MAXI); ANIM.fl[i] = flip ? 1 : 0;
        const ph = ANIM.dist[i] / (HW * 0.42) * Math.PI, walkOn = an === "walk" && !dying, bob = walkOn ? Math.abs(Math.sin(ph)) * 2.2 * z : Math.sin(now / 420 + i) * 0.5 * z, sway = walkOn ? Math.sin(ph) * 0.06 : 0;
        const atk = !dying && an === "attack" ? (fr >= 2 ? Math.max(0, 1 - sinceHit / 0.3) : (fr === 1 ? -0.4 : -0.2)) : 0, lean = atk * 0.32 * (flip ? -1 : 1), lunge = atk * 4 * z * (flip ? -1 : 1);
        const hk = !dying && W.hit[i] > 0 ? W.hit[i] / 0.12 : 0, kx = -W.fx[i] * 3.5 * z * hk, ky = -W.fy[i] * 3.5 * z * hk;
        const fall = dying ? 1 - a : 0, tilt = lying ? 0 : dying ? Math.min(1, fall * 1.6) * 1.45 * (flip ? 1 : -1) : sway * (flip ? -1 : 1) + lean, sq = 1 - (walkOn ? Math.abs(Math.sin(ph)) * 0.03 : 0) - 0.06 * hk;
        const hh = h * sq, cx = sx + lunge + kx, cy = sy - hh * (lying ? 0.4 : 0.5) - (lying ? 0 : bob) + ky + (dying && !lying ? h * 0.25 * fall : 0);
        if (dying && CORPSE.last[i] !== W.gen[i] && CORPSE.list.length < 180) { CORPSE.last[i] = W.gen[i]; CORPSE.list.push({ wx, wy, dx: 0, dy: lying ? -h / z * 0.4 : -h / z * 0.25, w: w / z, h: h / z, u0: flip ? RG.u1 : RG.u0, v0: RG.v0, u1: flip ? RG.u0 : RG.u1, v1: RG.v1, tilt: lying ? 0 : 1.45 * (flip ? 1 : -1), c: [1, 1, 1], t0: now + W.die[i] * 1000, life: S.boss ? 10000 : 6000 }); }
        keyA[sN] = sy - 0.5; putS(stage, sN++, sx, sy - 1 * z, w * 0.75, h * 0.16, REG.dot.u0, REG.dot.v0, REG.dot.u1, REG.dot.v1, 0, 0, 0.35 * (dying ? a : 1), 0, 0, 0, 0); // 발밑 그림자
        keyA[sN] = sy; putS(stage, sN++, cx, cy, w, hh, flip ? RG.u1 : RG.u0, RG.v0, flip ? RG.u0 : RG.u1, RG.v1, tilt, fl, dying ? Math.max(a, 0.55) : 1, 0, (dying ? 0.6 : 1) * TT[0], (dying ? 0.6 : 1) * TT[1], (dying ? 0.6 : 1) * TT[2]);
        continue; }
      { const mk = name === "spear" ? (side ? "m_espear" : "m_aspear") : name === "shield" ? (side ? "m_eshield" : "m_ashield") : name === "archer" ? (side ? "m_earcher" : "m_aarcher") : name === "cavalry" && !ANIM.capt[i] && !S.boss ? (side ? "m_ecav" : "m_acav") : null, MA = mk && ANM[mk] && ANM[mk].clips;
        if (MA) { // 1장 대군: 런팟 연속 동작 (아군 붉은색·적 남색 그림, 옆모습 공격·쓰러짐)
          const HB = (mk.endsWith("spear") ? 38 : mk.endsWith("cav") ? 48 : 31) /* 2026-12-06 사장님 "병사 더 크게"·상담: 보병 키를 맞추고 약 15% 키움, 기병은 보병의 약 1.5배 */ * (W.def.prologue ? 1.12 : 1) /* 2026-12-05 프롤로그 병사 조금 크게 */ * (S.big ? 1.4 : ANIM.capt[i] ? 1.12 : 1) * (S.officer ? S.officer.scale : 1), ver = Math.abs(fyv) > Math.abs(fxv) * 1.2, d3 = ver ? (fyv < 0 ? "N" : "S") : "E", fl2 = fxv < -0.05 || (Math.abs(fxv) <= 0.05 && ANIM.fl && ANIM.fl[i]);
          if (!ANIM.fl) ANIM.fl = new Uint8Array(MAXI); ANIM.fl[i] = fl2 ? 1 : 0;
          const f = (nm, p) => { const c0 = MA[nm]; return c0 ? { nm, m: c0, k: Math.max(0, Math.min(c0.n - 1, Math.floor(p * c0.n))) } : null; }, wE = mk + "_wE";
          let F2 = null;
          if (dying) F2 = f(wE + ">" + mk + "_down", Math.min(1, (1 - a) * 2.2));
          else if (an === "attack") { if (mk.endsWith("archer")) F2 = sinceHit < 0.3 ? f(mk + "_draw>" + mk + "_loose", sinceHit / 0.15) : f(wE + ">" + mk + "_draw", (0.2 - W.cd[i]) / 0.2);
            else F2 = sinceHit < 0.1 ? f(wE + ">" + mk + "_atk", 0.5 + sinceHit / 0.2) : sinceHit < 0.3 ? f(wE + ">" + mk + "_atk", 1 - (sinceHit - 0.1) / 0.2) : f(wE + ">" + mk + "_atk", (0.2 - W.cd[i]) / 0.4); }
          if (!F2) F2 = f("w" + d3, moving ? ((ANIM.dist[i] / (HB * 0.9)) % 1 + 1) % 1 : 0);
          const AR = F2 && REG["A:" + mk + ":" + F2.nm + ":" + F2.k];
          if (AR) { const kk = HB * z / (F2.m.b || 56), w = AR.w * kk, hh = AR.h * kk, ax = (fl2 ? AR.w - F2.m.ax : F2.m.ax) * kk, hk = !dying && W.hit[i] > 0 ? W.hit[i] / 0.12 : 0, kx = -W.fx[i] * 3 * z * hk, ky = -W.fy[i] * 3 * z * hk;
            const cx = sx - ax + w / 2 + kx + waver * 4 * z, cy = sy - F2.m.ay * kk + hh / 2 + ky, ca = dying ? Math.max(a, 0.55) : 1;
            if (dying && CORPSE.last[i] !== W.gen[i] && CORPSE.list.length < 180 && F2.k === F2.m.n - 1) { CORPSE.last[i] = W.gen[i]; CORPSE.list.push({ wx, wy, dx: (cx - sx) / z, dy: (cy - sy) / z, w: w / z, h: hh / z, u0: fl2 ? AR.u1 : AR.u0, v0: AR.v0, u1: fl2 ? AR.u0 : AR.u1, v1: AR.v1, tilt: 0, c: [1, 1, 1], t0: now + W.die[i] * 1000, life: S.boss ? 10000 : 6000 }); }
            if (side === 0 && !dying && W.vb[i] >= 2 && drawnU < 260) P.push({ x: wx, y: wy + 2, vx: 0, vy: 0, l: 0.03, l0: 0.03, s: 9, c: W.vb[i] >= 5 ? [1, 0.78, 0.25] : [0.8, 0.86, 0.95], add: true });
            keyA[sN] = sy - 0.5; putS(stage, sN++, sx, sy - 1 * z, HB * z * 0.75, HB * z * 0.2, REG.dot.u0, REG.dot.v0, REG.dot.u1, REG.dot.v1, 0, 0, 0.3 * ca, 0, 0.16, 0.1, 0.05); /* 2026-12-05 일반 병사도 발밑 그림자(바닥에 붙어 보이게, 짙은 갈색) */
            keyA[sN] = sy; putS(stage, sN++, cx, cy, w, hh, fl2 ? AR.u1 : AR.u0, AR.v0, fl2 ? AR.u0 : AR.u1, AR.v1, 0, fl, ca, 0, TT[0], TT[1], TT[2]); continue; } } }
      const mv = name === "cavalry" ? "run" : "walk", an2 = an === "idle" ? mv : an; // 서 있기 = 그 방향 걷기 첫 장 (위·아래를 볼 때도 방향 유지)
      const [d0, flip] = pickDir(M, an2, fxv, fyv), d = d0 || "E", L = (M.fr[an2] && M.fr[an2][d]) || M.fr[mv].E;
      if (!L) { if (!render.err) { render.err = 1; console.error("art", uk, an, d0, fxv, fyv, JSON.stringify(Object.keys(M.fr))); } continue; }
      if (an === "walk" || an === "run") { const wb = WORLD_BODY[uk] / M.body, strideW = M.stride * wb; fr = Math.floor((ANIM.dist[i] / strideW) * L.length) % L.length; }
      const cell = L[Math.min(fr, L.length - 1)], sc = WORLD_BODY[uk] / M.body * z * (S.boss ? 1.45 : S.hero ? 1.5 : S.big ? 1.5 : 1), w = cell[2] * sc, h = cell[3] * sc;
      const pvx = flip ? 1 - M.pv[0] : M.pv[0], cx = sx + (0.5 - pvx) * w + waver * 4 * z, cy = sy + (0.5 - M.pv[1]) * h;
      const u0 = cell[0] / ATL.aw, u1 = (cell[0] + cell[2]) / ATL.aw, v0 = cell[1] / ATL.ah, v1 = (cell[1] + cell[3]) / ATL.ah;
      // F: 피격 반응(뒤로 살짝 밀림·눌림) + 쓰러짐(크게 기울며 뒤로) + 잠시 남는 쓰러진 병사
      const hk = !dying && W.hit[i] > 0 ? W.hit[i] / 0.12 : 0, kx = -W.fx[i] * 3.5 * z * hk, ky = -W.fy[i] * 3.5 * z * hk;
      const fall = dying ? 1 - a : 0, tilt = dying ? Math.min(1, fall * 1.6) * 1.45 * (flip ? -1 : 1) : 0, fx2 = -W.fx[i] * 6 * z * fall, fy2 = -W.fy[i] * 6 * z * fall + h * 0.18 * fall;
      const hh = h * (1 - 0.07 * hk), ca = dying ? Math.max(a, 0.55) : 1;
      if (dying && CORPSE.last[i] !== W.gen[i] && CORPSE.list.length < 180) { CORPSE.last[i] = W.gen[i]; CORPSE.list.push({ wx, wy, dx: (cx - sx) / z - W.fx[i] * 6, dy: (cy - sy) / z - W.fy[i] * 6 + h / z * 0.18, w: w / z, h: h / z, u0: flip ? u1 : u0, v0, u1: flip ? u0 : u1, v1, tilt: 1.45 * (flip ? -1 : 1), c, t0: now + W.die[i] * 1000, life: S.boss ? 10000 : 6000 }); }
      if (side === 0 && !dying && W.vb[i] >= 2 && drawnU < 260) P.push({ x: wx, y: wy + 2, vx: 0, vy: 0, l: 0.03, l0: 0.03, s: 9, c: W.vb[i] >= 5 ? [1, 0.78, 0.25] : [0.8, 0.86, 0.95], add: true });
      keyA[sN] = sy; putS(stage, sN++, cx + kx + fx2, cy + ky + fy2, w, hh, flip ? u1 : u0, v0, flip ? u0 : u1, v1, tilt, fl, ca, dying ? 2 : 1, c[0], c[1], c[2]);
      continue;
    }
    const sz = (name === "cavalry" ? 17 : name === "shield" ? 13 : 12) * uscale, hgt = name === "cavalry" ? sz * 1.5 : sz;
    const walk = Math.sin(now / 110 + i) * (name === "cavalry" ? 0.12 : 0.07);
    const rot = Math.atan2(W.fx[i], -W.fy[i]) + walk;
    stage[sN * FL] = 0; keyA[sN] = sy; put(stage, sN++, sx, sy, sz * (dying ? 1.2 : 1), hgt * (dying ? 0.6 : 1), name, rot + waver, fl, a, c[0] * (dying ? 0.6 : 1), c[1] * (dying ? 0.6 : 1), c[2] * (dying ? 0.6 : 1));
  }
  if (ARTI.ok && GEN.on && ART.meta.jin && W.heroI === undefined) drawGeneral(W, alpha, z, now, fdt);
  if (W.heroI !== undefined && W.alive[W.heroI] && !W.die[W.heroI]) P.push({ x: W.x[W.heroI], y: W.y[W.heroI], vx: 0, vy: 0, l: 0.03, l0: 0.03, s: 34, c: [1, 0.85, 0.4], add: true });
  for (const S of W.squads) if (S.boss && S.alive) for (const m of S.members) if (W.alive[m] && !W.die[m]) { // 적장 표시: 붉은 고리 + 체력 막대
    P.push({ x: W.x[m], y: W.y[m], vx: 0, vy: 0, l: 0.03, l0: 0.03, s: 30, c: [1, 0.25, 0.15], add: true });
    const [bx, by] = w2s(W.x[m], W.y[m] - 52), f = Math.max(0, W.hp[m] / (CFG.units[S.type].hp * (S.boss.hp || 15)));
    BOSSUI.push({ x: bx, y: by, f, name: S.boss.name }); break; }
  if (W.def.raid) for (const p of W.points) { const burning = p.owner === 0, igniting = !burning && p.prog > 0 && p.capBy === 0; if (!burning && !igniting) continue; // 불탄 망루: 불길·불티·연기 (화면 전용)
    const age = burning ? (now - (p._bt || (p._bt = now))) / 1000 : 0, big = burning ? Math.max(0.35, 1 - age / 14) : 0.35 * p.prog / (W.def.capHold || CFG.capture.hold), n = Math.random() < fdt * 40 * big ? 2 : 0;
    for (let q = 0; q < n && P.length < 4800; q++) { const ox = (Math.random() - 0.5) * 34, hot = Math.random(); P.push({ x: p.x + ox, y: p.y - 8 - Math.random() * 40, vx: (Math.random() - 0.5) * 10, vy: -40 - Math.random() * 50, l: 0.55, l0: 0.55, s: 12 + 14 * big * Math.random(), c: hot < 0.4 ? [1, 0.85, 0.35] : [1, 0.45, 0.12], add: true }); }
    if (burning && Math.random() < fdt * 6 && P.length < 4800) P.push({ x: p.x + (Math.random() - 0.5) * 20, y: p.y - 60, vx: 6 + Math.random() * 8, vy: -22, l: 2.2, l0: 2.2, s: 18, c: [0.18, 0.17, 0.16], add: false }); }
  // 화살 (호를 그리며 날아감)
  for (const ar of W.arrows) { if (ARTI.ok && !SHOT.has(ar)) { SHOT.add(ar); const dx = ar.x1 - ar.x0, dy = ar.y1 - ar.y0, dd = Math.hypot(dx, dy) || 1; for (let q = 0; q < 3; q++) P.push({ x: ar.x0 + dx / dd * 8, y: ar.y0 + dy / dd * 8 - 15, vx: dx / dd * 40 + (Math.random() - 0.5) * 20, vy: dy / dd * 40 + (Math.random() - 0.5) * 20, l: 0.18, l0: 0.18, s: 5, c: [1, 0.9, 0.6], add: true }); }
    const k = Math.min(1, (ar.t + alpha * W.dt) / ar.dur), x = ar.x0 + (ar.x1 - ar.x0) * k, y = ar.y0 + (ar.y1 - ar.y0) * k - Math.sin(k * Math.PI) * 30 - (ARTI.ok ? (1 - k) * 15 : 0); const [sx, sy] = w2s(x, y);
    if (REG.arrowImg) { const L = 16 * z, tx = ar.x1 - ar.x0, ty = ar.y1 - ar.y0 - Math.cos(k * Math.PI) * 60; keyA[sN] = sy; put(stage, sN++, sx, sy, L, Math.max(1.2, L * REG.arrowImg.h / REG.arrowImg.w), "arrowImg", Math.atan2(ty, tx), 0, 1, 1, 1, 1); }
    else if (aN < 6000) put(addB, aN++, sx, sy, 1.6 * z, 9 * z, "white", Math.atan2(ar.x1 - ar.x0, -(ar.y1 - ar.y0 - Math.cos(k * Math.PI) * 60)), 0, 0.8, 0.95, 0.9, 0.75); }
  // 타격 불꽃 (3번째 장 순간, 0.24초) · 흙먼지 (0.5초)
  for (let k = FXS.spark.length - 1; k >= 0; k--) { const f = FXS.spark[k], fr = ((now - f.t0) / 60) | 0; if (fr > 3) { FXS.spark.splice(k, 1); continue; } const R = REG["spark" + fr]; if (!R) continue; const [sx, sy] = w2s(f.x, f.y - 12), hh = 30 * z; if (aN < 6000) put(addB, aN++, sx, sy, hh * R.w / R.h, hh, "spark" + fr, 0, 0, 1, 1, 1, 1); }
  for (let k = FXS.dust.length - 1; k >= 0; k--) { const f = FXS.dust[k], fr = ((now - f.t0) / 125) | 0; if (fr > 3) { FXS.dust.splice(k, 1); continue; } const R = REG["dust" + fr]; if (!R) continue; const hh = 26 * z, [sx, sy] = w2s(f.x, f.y); keyA[sN] = sy - 1; put(stage, sN++, sx, sy - hh * 0.28, hh * R.w / R.h, hh, "dust" + fr, 0, 0, 0.75, 1, 1, 1); }
  // G2 장군 발동 중: 해당 부대 발밑 금빛
  if (W.g2gen) for (const S of W.squads) { if (S.side !== 0 || !S.alive) continue; const on = g2On(W, "jin") || g2On(W, "gang") || g2On(W, "han") || (g2On(W, "baek") && S.type !== "cavalry") || (g2On(W, "yun") && S.type === "cavalry"); if (!on) continue;
    const [sx, sy] = w2s(S.cx, S.cy), r = Math.max(30, fwidth(S)[0]) * z; if (aN < 6000) put(addB, aN++, sx, sy, r * 1.3, r * 0.8, "dot", 0, 0, 0.22 + 0.08 * Math.sin(now / 120), 1, 0.78, 0.3); }
  // 입자
  const dtv = 1 / 60;
  for (let k = P.length - 1; k >= 0; k--) { const p = P[k]; p.l -= dtv; if (p.l <= 0) { P.splice(k, 1); continue; } p.x += p.vx * dtv; p.y += p.vy * dtv; const [sx, sy] = w2s(p.x, p.y), a = p.l / p.l0;
    if (p.add) { if (aN < 6000) put(addB, aN++, sx, sy, p.s * z, p.s * z, "dot", 0, 0, a, ...p.c); } else { keyA[sN] = sy; put(stage, sN++, sx, sy, p.s * z * (1.5 - a * 0.5), p.s * z * (1.5 - a * 0.5), "dot", 0, 0, a * 0.5, ...p.c); } }
  sortStage();
  gl.viewport(0, 0, glC.width, glC.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(prog); gl.uniform2f(U.uRes, SW, SH);
  gl.bindTexture(gl.TEXTURE_2D, texA); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); drawBuf(up, sN);
  gl.blendFunc(gl.ONE, gl.ONE); if (aN) drawBuf(addB, aN);
}
// G1.3 바닥: 풀 타일 + 전선 중앙 흙 띠, 가장자리 소품(고정 시드), 양군 본진 뒤 깃발 2개씩 — 화면 전용
const TILE_W = 150; // 타일 한 장 = 월드 150 (병사 키 26)
// 근접 시점 마을 그림 시험 (ART-1): 풀밭·흙길 타일 + 초가집·우물·울타리·수레·짚단
const VIL = {}; for (const k in VILA) { const im = new Image(); im.src = VILA[k]; VIL[k] = im; }
const VPROPS = [["house0", 120, 380, 110, 0], ["fence", 215, 395, 28, 0], ["house1", 640, 600, 96, 1], ["cart", 545, 690, 42, 1], ["hay", 690, 760, 38, 0], ["house1", 105, 1300, 96, 0], ["fence", 200, 1320, 28, 1], ["house0", 650, 1320, 110, 1], ["hay", 560, 1360, 36, 1], ["well", 560, 900, 54, 0], ["cart", 150, 760, 42, 0], ["fence", 640, 380, 28, 1]]; // [그림, x, y(발밑), 높이, 좌우반전]
const JCMP = { k: 0.55, cx: 375, cy: 1080 }; /* 0장 전장 줄이기: 장수 시작점 쪽으로 좌표를 0.55배로 모음 (journey.js jCompact와 같은 값) */
function jcx(x, on) { return on ? JCMP.cx + (x - JCMP.cx) * JCMP.k : x; } function jcy(y, on) { return on ? JCMP.cy + (y - JCMP.cy) * JCMP.k : y; }
function vilWalls(on) { const out = []; for (const [k, x0, y0, h0] of VPROPS) { const x = jcx(x0, on), y = jcy(y0, on), h = on ? h0 * 0.85 : h0; if (!k.startsWith("house") && k !== "well") continue; const im = VIL[k], w = h * (im.naturalWidth || 1.3) / (im.naturalHeight || 1); out.push([x - w * 0.4, y - h * 0.38, w * 0.8, h * 0.36]); } return out; }
function drawVillage(c, W, x0, y0, x1, y1) {
  const z = cam.z, G = VIL.grass, D = VIL.dirt; if (!G.complete || !D.complete) return false;
  if (!drawVillage.p) drawVillage.p = [c.createPattern(G, "repeat"), c.createPattern(D, "repeat")];
  const [pg, pd] = drawVillage.p, T = 230; // 타일 한 장 = 월드 230 (근접 시점용 축척)
  pg.setTransform(new DOMMatrix([T * z / G.naturalWidth, 0, 0, T * z / G.naturalWidth, x0, y0])); c.fillStyle = pg; c.fillRect(0, 0, SW, SH);
  pd.setTransform(new DOMMatrix([T * z / D.naturalWidth, 0, 0, T * z / D.naturalWidth, x0 + 37 * z, y0 + 91 * z])); /* 2026-12-04: 흙 무늬 어긋남(37·91)을 화면 픽셀로 줘서 확대가 바뀔 때마다 흙만 미끄러지던 것 → 월드 단위로 */
  const road = [[[375, -20], [360, 300], [395, 620], [370, 900], [385, 1200], [375, 1520]], [[-20, 820], [200, 840], [370, 900], [560, 880], [770, 860]]];
  const on = !!W.def.vk;
  for (const [lw, a] of [[96, 0.35], [74, 1]]) { c.globalAlpha = a; c.strokeStyle = pd; c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = lw * z;
    for (const R of road) { c.beginPath(); R.forEach(([x, y], i) => { const [sx, sy] = w2s(jcx(x, on), jcy(y, on)); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); }); c.stroke(); } }
  c.globalAlpha = 1;
  return true;
}
function drawBounds(c, W) { const d = W.def; if (d.bx0 === undefined) return; /* 0장: 다닐 수 있는 곳 바깥을 어둡게 (보이지 않는 벽 대신 눈에 보이는 경계) */
  const [ax, ay] = w2s(d.bx0, d.by0), [bx, by] = w2s(d.bx1, d.by1), f = 26 * cam.z; c.fillStyle = "rgba(12,10,6,0.62)";
  c.fillRect(0, 0, SW, ay - f); c.fillRect(0, by + f, SW, SH); c.fillRect(0, ay - f, ax - f, by - ay + 2 * f); c.fillRect(bx + f, ay - f, SW, by - ay + 2 * f);
  for (const [g, X, Y, W2, H2] of [[c.createLinearGradient(0, ay - f, 0, ay), 0, ay - f, SW, f], [c.createLinearGradient(0, by + f, 0, by), 0, by, SW, f], [c.createLinearGradient(ax - f, 0, ax, 0), ax - f, ay - f, f, by - ay + 2 * f], [c.createLinearGradient(bx + f, 0, bx, 0), bx, ay - f, f, by - ay + 2 * f]]) { g.addColorStop(0, "rgba(12,10,6,0.62)"); g.addColorStop(1, "rgba(12,10,6,0)"); c.fillStyle = g; c.fillRect(X, Y, W2, H2); } }
function drawGround(c, W, x0, y0, x1, y1) {
  if (W.def.theme === "village" && drawVillage(c, W, x0, y0, x1, y1)) return;
  const z = cam.z, s = TILE_W * z / (ENVI.grass.naturalWidth || 256); /* 2026-12-05: 바닥 무늬를 Real-ESRGAN으로 2배(512) 키워서 숫자 대신 실제 크기로 */
  if (!drawGround.pat) { drawGround.pat = [c.createPattern(ENVI.grass, "repeat"), c.createPattern(ENVI.dirt, "repeat")]; }
  const B = bioOf(W), gk = B && B.g ? bioPat(c, "t_" + B.g) : null; let pg = drawGround.pat[0], m = new DOMMatrix([s, 0, 0, s, x0, y0]); if (gk) { pg = gk; m = new DOMMatrix([s * 256 / 512, 0, 0, s * 256 / 512, x0, y0]); } pg.setTransform(m);
  c.fillStyle = pg; { const [ex0] = w2s(-400, 0), [ex1] = w2s(1150, 0); c.fillRect(ex0, y0, ex1 - ex0, y1 - y0); } // 숲 밑까지 풀
  const FH = W.FH;
  // 흙: 직선 띠 대신 불규칙 얼룩 (고정 시드, 전선 중앙에 많고 가장자리로 갈수록 드묾) — 미리 그려 둔 흙 마스크 캔버스를 패턴으로
  if (!W._dirt) { let r = 777; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, S = 0.25, cv = document.createElement("canvas"); cv.width = 750 * S; cv.height = FH * S; const g = cv.getContext("2d");
    const blob = (x, y, rad, a) => { const gr = g.createRadialGradient(x * S, y * S, 0, x * S, y * S, rad * S); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.6, `rgba(0,0,0,${a * 0.8})`); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(x * S, y * S, rad * S * (0.8 + rnd() * 0.6), rad * S * (0.6 + rnd() * 0.5), rnd() * 3, 0, 6.3); g.fill(); };
    const mid = FH * 0.5;
    const vil = W.def.theme === "village"; for (let k = 0; k < (vil ? 12 : W.def.bio && BIO[W.def.bio] ? (BIO[W.def.bio].g ? 18 : 34) : 70); k++) { const y = mid + (rnd() + rnd() + rnd() - 1.5) * FH * 0.32, x = 60 + rnd() * 630, rad = 60 + rnd() * 150; blob(x, y, rad, 0.35 + rnd() * 0.5); }
    for (let k = 0; k < 14; k++) blob(rnd() * 750, 80 + rnd() * (FH - 160), 30 + rnd() * 60, 0.5); // 흩어진 작은 맨땅
    // 길: 양 본진을 잇는 구불구불한 흙길
    let x = 375 + (rnd() - 0.5) * 120; for (let y = 0; y < FH; y += 20) { x += (rnd() - 0.5) * 22; x = Math.max(250, Math.min(500, x)); blob(x, y, 34, W.def.bio && BIO[W.def.bio] && BIO[W.def.bio].g ? 0.3 : 0.55); }
    g.globalCompositeOperation = "destination-in"; for (const [ax, ay, bx, by] of [[0, 0, cv.width, 0], [0, 0, 0, cv.height]]) { const gr = g.createLinearGradient(ax, ay, bx, by); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.14, "rgba(0,0,0,1)"); gr.addColorStop(0.86, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height); } g.globalCompositeOperation = "source-over"; /* 2026-12-05: 맵 끝(PC 넓은 화면에서 보임)에서 흙이 직선으로 잘리던 것 → 가장자리로 갈수록 풀로 스며들게 */
    W._dirt = cv; }
  { /* 흙길: 전장 전체를 한 번만 합성해 두고(확대가 25% 넘게 바뀔 때만 다시) 매 프레임엔 한 장만 그림 — 폰 버벅임·흙길 떨림 해결 */
    const kH = Math.max(0.3, Math.min(2600 / FH, 2600 / 750, 2.5)) /* 2026-12-06: 1765x4000(28MB) → 긴 변 2600 이하 */, k = z * BD < kH * 0.45 ? Math.max(0.3, kH * 0.35) : kH, GC = W._gcs || (W._gcs = {}); let G = GC[k]; /* 2026-12-04: 확대 바뀔 때마다 다시 합성하던 것(전체 지도↔복귀 때 길이 덜컥거림) → 가까이용·멀리용 두 장만 만들어 두고 골라 씀 */
    if (!G) { const cv = document.createElement("canvas"), PW = Math.ceil(750 * k), PH = Math.ceil(FH * k); cv.width = PW; cv.height = PH; const t = cv.getContext("2d");
      t.drawImage(W._dirt, 0, 0, PW, PH); t.globalCompositeOperation = "source-in";
      const pim = B && B.p ? bioImg("t_" + B.p) : null, pt = t.createPattern(pim || ENVI.dirt, "repeat"), sc = TILE_W / (pim ? pim.naturalWidth : ENVI.dirt.naturalWidth || 256) * k; pt.setTransform(new DOMMatrix([sc, 0, 0, sc, 0, 0]).translate(37, 91)); t.fillStyle = pt; t.fillRect(0, 0, PW, PH); t.globalCompositeOperation = "source-over";
      G = GC[k] = { cv, k, pim: !!pim }; }
    if (B && B.p && !G.pim && bioImg("t_" + B.p)) W._gcs = null; /* 바닥 그림이 늦게 오면 다음 프레임에 다시 합성 */
    c.globalAlpha = B && B.g ? 0.6 : 1; c.drawImage(G.cv, x0, y0, x1 - x0, y1 - y0); c.globalAlpha = 1; }
  // 바닥 무늬(진흙·수레 자국·마른 풀·자갈) + 전장 잔해 — 고정 시드, 납작하게 깔림
  if (!W._decal) { let r = 4242; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, out = [];
    for (let k = 0; k < FH / 95; k++) { const t = (rnd() * 4) | 0; out.push({ im: ENVI.decal[t], x: 40 + rnd() * 670, y: 30 + rnd() * (FH - 60), h: 34 + rnd() * 40, fl: rnd() < 0.5, a: (t === 2 ? 0.32 : 0.4) + rnd() * 0.15 }); }
    if (W.def.theme !== "village") for (let k = 0; k < FH / 170; k++) out.push({ im: ENVI.debris[(rnd() * 3) | 0], x: 110 + rnd() * 530, y: FH * 0.5 + (rnd() + rnd() - 1) * FH * 0.35, h: 15 + rnd() * 5, fl: rnd() < 0.5, a: 1, up: 1 });
    out.sort((a, b) => a.y - b.y); W._decal = out; }
  for (const p of W._decal) { const im = p.im; if (!im) continue; const [sx, sy] = w2s(p.x, p.y), h = p.h * z, w = h * im.width / im.height; if (sy < -h || sy > SH + h) continue; c.globalAlpha = p.a * (B && B.g ? 0.55 : 1);
    const yy = p.up ? sy - h * 0.8 : sy - h / 2; if (p.fl) { c.save(); c.translate(sx, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, yy, w, h); c.restore(); } else c.drawImage(im, sx - w / 2, yy, w, h); }
  c.globalAlpha = 1;
  if (B && B.water) { const P = bioPat(c, "t_water"); if (P) { P.setTransform(new DOMMatrix([s * 0.5, 0, 0, s * 0.5, x0 + performance.now() * 0.004 * z, y0])); c.fillStyle = P; const [la] = w2s(-420, 0), [lb] = w2s(18, 0), [ra] = w2s(732, 0), [rb] = w2s(1170, 0); c.fillRect(la, y0 - 400, lb - la, y1 - y0 + 800); c.fillRect(ra, y0 - 400, rb - ra, y1 - y0 + 800);
      c.fillStyle = "rgba(220,235,230,.18)"; c.fillRect(lb - 3 * z, y0 - 400, 3 * z, y1 - y0 + 800); c.fillRect(ra, y0 - 400, 3 * z, y1 - y0 + 800); } }
}
/* 2026-12-05 사장님 "움막 근처에서 흑곰 기술이 소품 그림을 지운다": 집·움막·소품·숲·깃발을 바닥과 따로 그려,
   땅 갈라짐 자국·예고 원(바닥 효과) 위에 오게 함 (drawBg에서 바닥 효과 다음에 부름) */
function drawStanding(c, W) { const z = cam.z, FH = W.FH, B = bioOf(W);
  if (W.def.theme === "village") { if (!VIL.grass.complete || !VIL.dirt.complete) return; const on = !!W.def.vk;
  const L = VPROPS.filter(p => !(W.def.defend && p[0] === "well")).concat(W.def.defend ? [["well", 375, 1000, 54, 0]] : []).map(([k, x, y, h, fl]) => [k, jcx(x, on), jcy(y, on), on ? h * 0.85 : h, fl]).sort((a, b) => a[2] - b[2]);
  for (const [k, x, y, h, fl] of L) { const im = VIL[k]; if (!im.complete) continue; const [sx, sy] = w2s(x, y), hh = h * z, ww = hh * im.naturalWidth / im.naturalHeight; if (sy < -hh || sy - hh > SH) continue;
    c.fillStyle = "rgba(0,0,0,0.22)"; c.beginPath(); c.ellipse(sx, sy - hh * 0.04, ww * 0.42, hh * 0.1, 0, 0, 6.283); c.fill();
    if (fl) { c.save(); c.translate(sx, 0); c.scale(-1, 1); c.drawImage(im, -ww / 2, sy - hh, ww, hh); c.restore(); } else c.drawImage(im, sx - ww / 2, sy - hh, ww, hh); }
    return; }
  // 소품: 3~7개 무리로 묶어 가장자리 쪽에 불규칙 배치 (병사 이동·시야 방해 없음)
  if (B && !W._bprops) { let r = 9137; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, out = [], pick = L => { let t = 0; for (const e of L) t += e[2]; let v = rnd() * t; for (const e of L) if ((v -= e[2]) <= 0) return e; return L[0]; };
    for (const side of [0, 1]) for (let y = -20; y < FH + 60; y += 48 + rnd() * 52) { const e = pick(B.edge), big = e[1] >= 75, dx = big ? -40 + rnd() * 70 : 10 + rnd() * 85; out.push({ k: e[0], x: side ? 750 - dx : dx, y: y + rnd() * 20, h: e[1] * (0.85 + rnd() * 0.3), fl: rnd() < 0.5, sh: 1 });
      if (rnd() < 0.45) { const m = pick(B.mid); out.push({ k: m[0], x: side ? 750 - 70 - rnd() * 70 : 70 + rnd() * 70, y: y + rnd() * 40, h: m[1] * (0.8 + rnd() * 0.4), fl: rnd() < 0.5, sh: 1 }); } }
    for (let k = 0; k < FH / 105; k++) { const side = rnd() < 0.5, gx = side ? 475 + rnd() * 150 : 125 + rnd() * 150, gy = 80 + rnd() * (FH - 200), n = 2 + ((rnd() * 3) | 0); // 옆쪽: 중간 크기 무리
      for (let q = 0; q < n; q++) { const e = q ? pick(B.mid) : pick(B.fl), a = rnd() * 6.3, d = q ? 18 + rnd() * 30 : 0; out.push({ k: e[0], x: gx + Math.cos(a) * d, y: gy + Math.sin(a) * d * 0.7, h: e[1] * 1.2 * (q ? 0.8 + rnd() * 0.3 : 0.9 + rnd() * 0.25), fl: rnd() < 0.5, sh: 1 }); } }
    for (let k = 0; k < FH / 280; k++) { const m = pick(B.mid); out.push({ k: m[0], x: 250 + rnd() * 250, y: 120 + rnd() * (FH - 300), h: m[1] * 0.75, fl: rnd() < 0.5, sh: 1 }); } // 가운데: 작은 것 몇 개
    if (B.top) { const [wk, tk] = B.top; for (let x = -300; x < 1060; x += 58) out.push({ k: wk, x, y: -24, h: 88, sh: 0 }); if (tk === "citygate") out.push({ k: tk, x: 375, y: 2, h: 96, sh: 0 }); else for (const x of [-30, 780]) out.push({ k: tk, x, y: 0, h: 104, sh: 0 }); }
    out.sort((a, b) => a.y - b.y); W._bprops = out; }
  if (B && W._bprops) { for (const p of W._bprops) { const im = bioImg("p_" + p.k); if (!im) continue; const [sx, sy] = w2s(p.x, p.y), h = p.h * z, w = h * im.width / im.height; if (sy < -10 || sy - h > SH + 10 || sx + w < -10 || sx - w > SW + 10) continue;
      if (p.sh) { c.fillStyle = "rgba(10,12,8,.28)"; c.beginPath(); c.ellipse(sx, sy - h * 0.04, w * 0.42, w * 0.12, 0, 0, 6.283); c.fill(); }
      if (p.fl) { c.save(); c.translate(sx, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, sy - h, w, h); c.restore(); } else c.drawImage(im, sx - w / 2, sy - h, w, h); } }
  if (!B || B.grass) if (!W._props) { let r = 12345; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, out = [], K = { rock: ["rock_L", "rock_M", "rock_S"], grass: ["grass_L", "grass_M", "grass_S"], stump: ["stump_A", "stump_B"], bush: ["bush_1", "bush_2", "bush_3"] };
    const groups = Math.round(FH / 190);
    for (let gI = 0; gI < groups; gI++) { const side = rnd() < 0.5, gx = side ? 750 - 15 - rnd() * 85 : 15 + rnd() * 85, gy = 60 + rnd() * (FH - 120), kind = ["rock", "rock", "bush", "bush", "grass", "stump"][(rnd() * 6) | 0], n = 3 + ((rnd() * 5) | 0);
      for (let k = 0; k < n; k++) { const main = k === 0, kk = main ? kind : rnd() < 0.6 ? "grass" : kind, L = K[kk], key = main ? L[0] : L[(rnd() * L.length) | 0], a = rnd() * 6.3, d = main ? 0 : 10 + rnd() * 34;
        const base = kk === "bush" ? (key === "bush_1" ? 22 : 16) : kk === "stump" ? 30 : kk === "rock" ? (key.endsWith("L") ? 30 : key.endsWith("M") ? 20 : 13) : 13; out.push({ k: key, x: gx + Math.cos(a) * d, y: gy + Math.sin(a) * d * 0.7, h: base * (main ? 1.1 : 0.6 + rnd() * 0.5), fl: rnd() < 0.5 }); } }
    for (let k = 0; k < FH / 25; k++) { const side = rnd() < 0.5; out.push({ k: ["grass_S", "grass_M"][(rnd() * 2) | 0], x: side ? 750 - 5 - rnd() * 140 : 5 + rnd() * 140, y: rnd() * FH, h: 8 + rnd() * 6, fl: rnd() < 0.5 }); } // 잔풀
    out.sort((a, b) => a.y - b.y); W._props = out; }
  if (W._props && (!B || B.grass)) for (const p of W._props) { if (B && !p.k.startsWith("grass")) continue; const im = ENVI.props[p.k]; if (!im) continue; const [sx, sy] = w2s(p.x, p.y), h = p.h * z, w = h * im.width / im.height; if (sy < -h || sy > SH + h) continue; c.globalAlpha = 0.85;
    if (p.fl) { c.save(); c.translate(sx, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, sy - h, w, h); c.restore(); } else c.drawImage(im, sx - w / 2, sy - h, w, h); }
  c.globalAlpha = 1;
  // 숲 가장자리: 전장 좌우 바깥 (안쪽 25%만 전장에 걸침), 세로로 이어 붙임
  if (ENVI.forest && (!B || B.strip)) { const F = ENVI.forest, FW = 300, fw = FW * z, fh = fw * F.height / F.width, [, ty] = w2s(0, 0), [, by] = w2s(0, FH);
    for (const [k, off] of [[1, 0.55], [0, 0]]) { const [rx] = w2s(750 - FW * 0.2 + k * FW * 0.35, 0), [lx] = w2s(FW * 0.2 - k * FW * 0.35, 0);
      for (let y = ty - fh * (1 - off * 0.5); y < by + fh * 0.3; y += fh - 1) { if (y + fh < 0 || y > SH) continue; if (k) c.drawImage(F, F.width * 0.45, 0, F.width * 0.55, F.height, rx + fw * 0.45, y, fw * 0.55, fh); else c.drawImage(F, rx, y, fw, fh); }
      for (let y = ty - fh * (0.6 + off * 0.3); y < by + fh * 0.3; y += fh - 1) { if (y + fh < 0 || y > SH) continue; c.save(); c.translate(lx, 0); c.scale(-1, 1); if (k) c.drawImage(F, F.width * 0.45, 0, F.width * 0.55, F.height, fw * 0.45, y, fw * 0.55, fh); else c.drawImage(F, 0, y, fw, fh); c.restore(); } } }
  // 깃발 (4장 펄럭임)
  const fr = ((performance.now() / 160) | 0) % 4, FP = ENV.flagPole;
  for (const [side, fy] of [[1, 72], [0, FH - 30]]) for (const fx of [255, 495]) { const im = ENVI.flag[side][fr]; if (!im) continue; const h = 64 * z, w = h * im.width / im.height, [sx, sy] = w2s(fx, fy); c.drawImage(im, sx - w * FP[0], sy - h * FP[1], w, h); }
}
// 배경 (지형·거점)
// 살아 있는 전장 (화면 전용): 바람·구름 그림자·날리는 잎. 바람은 판마다 고정(나중에 불화살 규칙에 사용)
// 배경 음악 (픽사베이, 사장님 선곡 9곡): 장면이 바뀌면 1초 교차 전환, 승리·패배는 한 번만
const BGM = { cur: null, el: null, on: (() => { try { return Save.get("sgtd_cg_bgm") !== "0"; } catch (e) { return true; } })(), vol: 0.36, unlocked: false,
  NAMES: { title: "타이틀", village: "마을·진영", march: "행군(0장 전투)", battle: "전쟁(1장 전투)", raid: "기습", naval: "해상전", boss: "적장", victory: "승리·승급", defeat: "패배" },
  want(k) { if (k === this.cur) return; this.cur = k; if (!this.on || !this.unlocked) return; this.start(k); },
  start(k) { const old = this.el, once = k === "victory" || k === "defeat"; let a = null; if (k) { a = new Audio("music/" + k + ".mp3"); a.loop = !once; a.volume = 0; a.play().then(() => { this.err = null; }).catch(e => { this.err = (e && e.name) || "err"; this.cur = null; this.want0 = k; try { if (!this.warned) { this.warned = 1; showBanner("소리가 막혔어요 · 화면을 한 번 눌러 주세요"); } } catch (e2) {} }); }
    this.el = a; const t0 = performance.now(), f = () => { const p = Math.min(1, (performance.now() - t0) / 1000); if (a) a.volume = this.vol * p; if (old) old.volume = this.vol * (1 - p); if (p < 1) requestAnimationFrame(f); else if (old) old.pause(); }; requestAnimationFrame(f); },
  toggle() { this.on = !this.on; try { Save.set("sgtd_cg_bgm", this.on ? "1" : "0"); } catch (e) {} if (this.on) { const k = this.cur; this.cur = null; this.want(k); } else { if (this.el) this.el.pause(); this.el = null; } } };
addEventListener("pointerdown", () => { try { if (SFX.ac && SFX.ac.state !== "running") SFX.ac.resume(); } catch (e) {} if (BGM.unlocked && !BGM.err) return; BGM.unlocked = true; const k = BGM.err ? BGM.want0 : BGM.cur; BGM.err = null; BGM.cur = null; BGM.want(k); }, true); /* 소리 막힘 → 다음 터치 때 다시 시도 */
setTimeout(() => { const b = document.getElementById("bgmBtn"), L = document.getElementById("bgmList"), box = document.getElementById("bgmBox"); if (!b) return;
  const lab = () => b.textContent = BGM.on ? "음악 끄기" : "음악 켜기"; lab(); b.onclick = () => { BGM.unlocked = true; BGM.toggle(); lab(); };
  L.onclick = () => { BGM.unlocked = true; box.innerHTML = box.innerHTML ? "" : `<div class="resbox"><p style="margin:0 0 6px;color:var(--sub)">눌러서 들어 보세요 · 장면과 곡이 안 맞으면 알려 주세요</p>${Object.entries(BGM.NAMES).map(([k, n]) => `<button class="btn" data-bgm="${k}" style="margin:2px">${n}</button>`).join("")}</div>`;
    box.querySelectorAll("[data-bgm]").forEach(x => x.onclick = () => { if (!BGM.on) { BGM.on = true; lab(); } BGM.cur = null; BGM.want(x.dataset.bgm); }); }; }, 0);
function bgmScene(W) { if (W.over) return W.result && W.result.win ? "victory" : "defeat"; const d = W.def; if (d.raid) return "raid"; if (d.naval) return "naval"; if (W.squads.some(S => S.boss && S.alive && S.active !== false && S.side === 1)) return "boss"; return d.journey && !d.ch ? "march" : "battle"; }
const RANKSKIN = { "십인장": "hero2", "백인장": "hero3", "천인장": "hero4", "만인장": "hero5", "대장군": "hero6", "장군": "hero5" }; // 계급별 주인공 차림
// 초상화 (por/ 폴더, 지피티 생성): 작전 설명·결과·승급 화면
/* 전략 화면(난세2)에서 온 전투: 실제 장수 초상화(../portraits)로 소개. 이름은 그림 아래 */
function extPortRow(P) { const fig = (g, cls) => g ? `<figure class="xpf ${cls}">${g.img ? `<img src="../portraits/${g.img}.webp" alt="" onerror="this.style.visibility='hidden'">` : `<span class="xpn">${String(g.name || "").slice(0, 1)}</span>`}<figcaption>${g.name || ""}</figcaption></figure>` : "";
  return `<div class="xpr">${fig(P.me, "me")}<span class="ptv">VS</span>${fig(P.foe, "foe")}</div>${P.helpers && P.helpers.length ? `<div class="xph">${P.helpers.map(h => fig(h, "sm")).join("")}</div>` : ""}`; }
function portImg(k, cls) { return `<img class="pti${cls ? " " + cls : ""}" src="por/${k}.webp" alt="" onerror="this.style.display='none'">`; }
function portRow(def) { if (def.ports) return extPortRow(def.ports); const h = heroSkin(def.rank).slice(3), b = (def.enemy || []).find(e => e.boss && e.skin), cs = b ? [] : (def.ally || []).filter(a => a.comp).map(a => ({ k: GSK[a.comp.name] || "c" + a.comp.type, n: a.comp.disp || a.comp.name })).slice(0, 3); /* 2026-12-04: 진영 전체가 아니라 실제 출전하는 동료의 얼굴·이름 (전엔 병종별 대표 얼굴 2개라 고른 동료와 달라 보임) */
  return `<div class="ptr">${portImg(h)}${b ? `<span class="ptv">VS</span>${portImg(b.skin, "pte")}` : cs.map(c => `<figure class="ptf">${portImg(c.k, "pts")}<figcaption>${c.n}</figcaption></figure>`).join("")}</div>`; }
function heroSkin(r) { for (const k in RANKSKIN) if (r && r.includes(k) && REG["ch_" + RANKSKIN[k]]) return "ch_" + RANKSKIN[k]; return "ch_hero"; }
function windOf(W) { if (W._wind) return W._wind; const d = W.def, id = String(d.id || d.name || "x"); let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = d.wind ? d.wind.a : (h % 360) * Math.PI / 180, sp = d.wind ? d.wind.s : 8 + (h >> 9) % 14; return (W._wind = { a, s: sp, x: Math.cos(a), y: Math.sin(a) * 0.6 }); }
function drawClouds(c, W) { if (W.def.raid || qLevel < 1.5 || liteFx) return; const wd = windOf(W), t = performance.now() / 1000, FH = W.FH, z = cam.z;
  for (let k = 0; k < 4; k++) { const R = 260 + k * 70, span = 750 + R * 2, spanY = FH + R * 2;
    const wx = ((k * 211 + wd.x * wd.s * t) % span + span) % span - R, wy = ((k * 397 + wd.y * wd.s * t) % spanY + spanY) % spanY - R, [sx, sy] = w2s(wx, wy), r = R * z;
    if (sx + r < 0 || sx - r > SW || sy + r < 0 || sy - r > SH) continue; const g = c.createRadialGradient(sx, sy, r * 0.15, sx, sy, r); g.addColorStop(0, "rgba(10,14,20,0.20)"); g.addColorStop(0.6, "rgba(10,14,20,0.10)"); g.addColorStop(1, "rgba(10,14,20,0)");
    c.save(); c.translate(sx, sy); c.scale(1.6, 0.8); c.translate(-sx, -sy); c.fillStyle = g; c.fillRect(sx - r, sy - r, r * 2, r * 2); c.restore(); } }
const LEAF = []; function drawLeaves(c, W, now) { if (qLevel < 1.5 || liteFx) return; const wd = windOf(W), dt = Math.min(0.05, (now - (drawLeaves.t || now)) / 1000); drawLeaves.t = now;
  if (LEAF.length < 18 && Math.random() < dt * 3) { const fromLeft = wd.x >= 0; LEAF.push({ x: fromLeft ? -10 : SW + 10, y: topH + Math.random() * (SH - topH - botH), r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 6, ph: Math.random() * 6.28, s: 3 + Math.random() * 3, c: Math.random() < 0.5 ? "#7d8a3a" : "#9a6b2e" }); }
  for (let k = LEAF.length - 1; k >= 0; k--) { const L = LEAF[k]; L.ph += dt * 3; L.x += (wd.x * (30 + wd.s * 4)) * dt; L.y += (wd.y * 20 + Math.sin(L.ph) * 18 + 6) * dt; L.r += L.vr * dt;
    if (L.x < -20 || L.x > SW + 20 || L.y > SH) { LEAF.splice(k, 1); continue; } c.save(); c.translate(L.x, L.y); c.rotate(L.r); c.scale(1, Math.abs(Math.cos(L.ph)) * 0.7 + 0.3); c.fillStyle = L.c; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(0, 0, L.s, L.s * 0.45, 0, 0, 6.283); c.fill(); c.restore(); } }
// 진영 깃발 색: 아군 붉은색 · 적 남색 (그림의 천 부분만 다시 칠함, 깃대는 그대로)
function flagTint(img, side) { try { const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g = cv.getContext("2d"); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, T = TEAMRGB[side ? 1 : 0], x0 = cv.width * 0.17;
  for (let y = 0; y < cv.height; y++) for (let x = Math.ceil(x0); x < cv.width; x++) { const k = (y * cv.width + x) * 4; if (p[k + 3] < 20) continue; const r = p[k], gg = p[k + 1], b = p[k + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); if (mx - mn < 40) continue; const L = (r * 0.3 + gg * 0.59 + b * 0.11) / 150; p[k] = Math.min(255, T[0] * L); p[k + 1] = Math.min(255, T[1] * L); p[k + 2] = Math.min(255, T[2] * L); }
  g.putImageData(d, 0, 0); return cv; } catch (e) { return img; } }
function drawBg(W) {
  const c = bg; c.setTransform(BD, 0, 0, BD, 0, 0); c.fillStyle = "#0b0e11"; c.fillRect(0, 0, SW, SH);
  const [x0, y0] = w2s(0, 0), [x1, y1] = w2s(750, W.FH);
  if (ENVI.ok) { drawGround(c, W, x0, y0, x1, y1); } else {
  const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, "#2a2c25"); gr.addColorStop(1, "#2f3529"); c.fillStyle = gr; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.strokeStyle = "rgba(255,255,255,.035)"; c.lineWidth = 1; const step = 100 * cam.z;
  for (let y = y0; y < y1; y += step) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); } }
  drawClouds(c, W);
  { const now = performance.now(); for (let k = GDEC.length - 1; k >= 0; k--) { const D = GDEC[k], p = (now - D.t0) / D.life; if (p >= 1 || D.W !== W) { GDEC.splice(k, 1); continue; } const [dx, dy] = w2s(D.x, D.y); decDraw(c, D.k, dx, dy, D.w * cam.z, p < 0.7 ? 1 : (1 - p) / 0.3); } }
  { const now = performance.now(); for (const B of BWARN) { const p = Math.min(1, (now - B.t0) / B.dur), [bx, by] = w2s(B.x, B.y), R = B.r * cam.z * 1.15; // 적장 예고: 그림 원 + 안쪽부터 차오름 (바닥에)
      if (FXI.warn_ring) { fxDraw(c, "warn_ring", bx, by, R * 2.3, 0, 0.75 + 0.25 * Math.sin(now / 60), 1.4); fxDraw(c, "warn_fill", bx, by, R * 2.3 * (0.25 + 0.75 * p), 0, 0.35 + 0.65 * p, 1.4); }
      else { c.fillStyle = `rgba(220,40,20,${0.12 + 0.1 * Math.sin(now / 50)})`; c.beginPath(); c.ellipse(bx, by, R, R * 0.62, 0, 0, 6.283); c.fill(); } } }
  if (ENVI.ok) { drawStanding(c, W); drawBounds(c, W); } /* 바닥 효과 위에 집·소품, 그 위에 0장 경계 어둡게 */
  // 안전 지대
  const [sx0, sy0] = w2s(0, W.FH - 160); c.fillStyle = "rgba(79,134,198,.07)"; c.fillRect(x0, sy0, x1 - x0, y1 - sy0);
  const WB = bioOf(W), WP = WB && WB.wall ? bioPat(c, "t_canyon") : null, WR = WP ? bioImg("p_boulders") : null;
  if (W.def.arena) FieldPainter.arena(c, W.def.arena); /* 일기토 결투장 */
  if (W.def.bridges) FieldPainter.bridges(c, W.def.bridges); /* 하천성 다리 */
  if (W.field) FieldPainter.draw(c, W.field); /* 삼국지 천하대결: 언덕·성벽 그림 */
  if (W.def.theme !== "village") for (const w of W.walls) { if (FIELD_WALL_TAGS.has(w[4])) continue; const [a, b] = w2s(w[0], w[1]), [d, e] = w2s(w[0] + w[2], w[1] + w[3]);
    if (w[4] === "water" && bioImg("t_river")) { const RP = bioPat(c, "t_river"), z = cam.z, s2 = TILE_W * z / 512, [ox, oy] = w2s(0, 0), fl = (performance.now() / 1000 * 10 * z) % (TILE_W * z); /* 강물 그림(천천히 흐름) + 흙 둑 */
      RP.setTransform(new DOMMatrix([s2, 0, 0, s2, ox + fl, oy])); c.fillStyle = RP; c.fillRect(a, b, d - a, e - b);
      const g1 = c.createLinearGradient(0, b - 6 * z, 0, b + 8 * z); g1.addColorStop(0, "rgba(96,72,44,0)"); g1.addColorStop(0.45, "rgba(96,72,44,.95)"); g1.addColorStop(1, "rgba(60,80,80,0)"); c.fillStyle = g1; c.fillRect(a, b - 6 * z, d - a, 14 * z);
      const g2 = c.createLinearGradient(0, e - 8 * z, 0, e + 6 * z); g2.addColorStop(0, "rgba(60,80,80,0)"); g2.addColorStop(0.55, "rgba(96,72,44,.95)"); g2.addColorStop(1, "rgba(96,72,44,0)"); c.fillStyle = g2; c.fillRect(a, e - 8 * z, d - a, 14 * z); continue; }
    if (w[4] === "water") { c.fillStyle = "#2f5566"; c.fillRect(a, b, d - a, e - b); c.fillStyle = "rgba(160,210,230,.25)"; for (let k = 0; k < 3; k++) { const yy = b + (e - b) * (0.2 + 0.3 * k) + Math.sin(performance.now() / 700 + k + w[0]) * 2; c.fillRect(a, yy, d - a, 2); } c.fillStyle = "rgba(90,70,40,.5)"; c.fillRect(a, b, d - a, 3); c.fillRect(a, e - 3, d - a, 3); continue; } /* 강물 */
    if (WP) { const z = cam.z, s2 = TILE_W * z / 512; WP.setTransform(new DOMMatrix([s2, 0, 0, s2, a, b])); c.fillStyle = WP; c.fillRect(a, b, d - a, e - b); c.fillStyle = "rgba(40,22,10,.45)"; c.fillRect(a, b + (e - b) * 0.3, d - a, (e - b) * 0.7); c.fillStyle = "rgba(255,225,170,.18)"; c.fillRect(a, b, d - a, (e - b) * 0.22);
      if (WR) for (let x = w[0] + 20; x < w[0] + w[2] - 10; x += 52) { const h = 46 * z, ww = h * WR.width / WR.height, [px, py] = w2s(x + ((x * 7) % 13), w[1] + w[3] * 0.55); c.drawImage(WR, px - ww / 2, py - h, ww, h); } continue; }
    c.fillStyle = "#4a4237"; c.fillRect(a, b, d - a, e - b); c.fillStyle = "#5b5244"; c.fillRect(a, b, d - a, (e - b) * 0.25); }
  propsDraw(c, W);
  for (const p of W.points) {
    const [sx, sy] = w2s(p.x, p.y), r = CFG.capture.radius * cam.z;
    const pk = p.img || (p.name === "지휘 천막" ? "x_tent" : ""), pkB = p.img ? p.imgB : "x_tent_burnt";
    if (pk && bioImg(pk)) { const bt = p.owner === 0, im = bt && pkB && bioImg(pkB) ? bioImg(pkB) : bioImg(pk), h = (bt && pkB ? 70 : 96) * cam.z, w = h * im.width / im.height; /* 지휘 천막 그림 (불타면 탄 천막) · 난전 목표(성문·충차)도 같은 방식 */
      c.strokeStyle = bt ? "#6fa0dc" : "#d98a5f"; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.arc(sx, sy, r, 0, 6.3); c.stroke(); c.setLineDash([]);
      if (p.prog > 0 && !bt) { c.strokeStyle = "#ffb38a"; c.lineWidth = 5; c.beginPath(); c.arc(sx, sy, r + 4, -Math.PI / 2, -Math.PI / 2 + p.prog / (p.hold || W.def.capHold || CFG.capture.hold) * 6.283); c.stroke(); }
      c.drawImage(im, sx - w / 2, sy - h * 0.85, w, h); const now = performance.now(), fi = bioImg("f_fire" + (1 + (((now / 90) | 0) % 4))); if (fi && (bt || p.prog > 0)) { const fs = h * (bt ? 0.6 : 0.3); c.globalAlpha = 0.9; c.drawImage(fi, sx - fs / 2, sy - h * 0.45 - fs / 2, fs, fs); c.globalAlpha = 1; }
      c.fillStyle = bt ? "#ffb070" : "#f3e3b8"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillText(bt ? (p.say || p.name + " · 불탔다") : p.prog > 0 && p.capBy === 0 ? (p.img ? "부수는 중…" : "불 붙는 중…") : p.name, sx, sy + r + 14); continue; }
    c.strokeStyle = p.owner === 0 ? "#6fa0dc" : "#d98a5f"; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.arc(sx, sy, r, 0, 6.3); c.stroke(); c.setLineDash([]);
    if (p.prog > 0) { c.strokeStyle = p.capBy === 0 ? "#9fd0ff" : "#ffb38a"; c.lineWidth = 5; c.beginPath(); c.arc(sx, sy, r + 4, -Math.PI / 2, -Math.PI / 2 + p.prog / (p.hold || W.def.capHold || CFG.capture.hold) * 6.283); c.stroke(); }
    if (W.def.raid && TWR.ok) { const bt = p.owner === 0, kk = p.id === "G" && TWR.gr ? "gr" : p.id === "D" && TWR.gt ? "gt" : "", im = kk ? (bt && TWR[kk + "b"] ? TWR[kk + "b"] : TWR[kk]) : bt && TWR.burnt ? TWR.burnt : TWR.ok, h = (kk === "gr" ? 105 : kk === "gt" ? 112 : 120) * cam.z * (kk ? (bt ? (kk === "gr" ? 0.97 : 0.93) : 1) : im === TWR.burnt ? 0.76 : 1), w = h * im.width / im.height; c.drawImage(im, sx - w / 2, sy - h * 0.9, w, h); // 망루 그림 (불탄 뒤 = 탄 망루)
      { const now = performance.now(); if (bt && !p._bt) p._bt = now; if (!bt) p._bt = 0; const ign = !bt && p.prog > 0 ? p.prog / (W.def.capHold || CFG.capture.hold) : 0, el = bt ? (now - p._bt) / 1000 : 0, fa = bt ? Math.max(0.35, 1 - el / 25) : ign; // 불길(지피티 그림 4장) + 연기
        if (fa > 0.02) { const fi = bioImg("f_fire" + (1 + (((now / 90) | 0) % 4))), fs = h * (bt ? 0.55 : 0.25 + 0.3 * ign); if (fi) { c.globalAlpha = Math.min(1, fa + 0.2); c.drawImage(fi, sx - fs * 0.5, sy - h * 0.55 - fs * 0.5, fs, fs); c.globalAlpha = 1; }
          for (let q = 0; q < 3; q++) { const ph = ((now / 2600 + q / 3) % 1), sm = bioImg("f_smoke" + (1 + q)); if (!sm) continue; const ss = h * (0.35 + ph * 0.6); c.globalAlpha = (1 - ph) * 0.55 * Math.min(1, fa + 0.3); c.drawImage(sm, sx - ss / 2 + Math.sin(ph * 3 + q) * h * 0.12 + ph * h * 0.2, sy - h * 0.8 - ph * h * 0.9 - ss / 2, ss, ss); }
          const em = bioImg("f_embers"); if (em && bt) { const ph = (now / 1400) % 1, es = h * 0.5; c.globalAlpha = (1 - ph) * fa; c.drawImage(em, sx - es / 2, sy - h * 0.7 - ph * h * 0.5 - es / 2, es, es); } c.globalAlpha = 1; } }
      c.fillStyle = p.owner === 0 ? "#ffb070" : "#f3e3b8"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillText(p.owner === 0 ? p.name + " · 불탔다" : p.prog > 0 && p.capBy === 0 ? "불 붙는 중…" : p.name, sx, sy + r + 14); continue; }
    { const fl = bioImg("x_flag"); if (fl) { const h = 58 * Math.max(0.7, cam.z), w = h * fl.width / fl.height; if (p.owner !== 0) c.filter = "grayscale(0.85) brightness(0.8)"; c.drawImage(fl, sx - w * 0.3, sy - h * 0.95, w, h); c.filter = "none"; } /* 거점: 그림 깃발 (우리 것이면 붉은 깃발, 아니면 빛바랜 깃발) */
      else { c.fillStyle = p.owner === 0 ? "#c8402f" : "#c8653a"; c.fillRect(sx - 2, sy - 26 * Math.max(0.6, cam.z), 3, 26 * Math.max(0.6, cam.z)); } }
    c.fillStyle = "#f3e3b8"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; if (!(W.def.raid && TWR.ok)) c.fillText(p.kind === "hq" ? "적 본진" : W.def.raid ? p.name : "거점", sx, sy + r + 14);
  }
  if (W.heroI !== undefined && W.alive[W.heroI] && W.die[W.heroI] <= 0) { const [hx, hy] = w2s(W.x[W.heroI], W.y[W.heroI]), z = cam.z, rr = 15 * z, t = performance.now() / 1000; // 주인공 발밑 금색 원 (크기 대신 표시로 구분)
    c.save(); c.lineWidth = Math.max(1.5, 2.2 * z); c.strokeStyle = "rgba(255,206,90," + (0.75 + 0.2 * Math.sin(t * 3)) + ")"; c.shadowColor = "rgba(255,190,60,.8)"; c.shadowBlur = 6 * z; c.beginPath(); c.ellipse(hx, hy, rr, rr * 0.42, 0, 0, 6.283); c.stroke(); c.restore(); }
  for (const S of W.squads) { if (!S.officer || !S.alive) continue; const m = S.members.find(j => W.alive[j] && W.die[j] <= 0); if (m === undefined) continue; // 부장 발밑 금색 고리 (적이라 붉은 금색)
    const [ox, oy] = w2s(W.x[m], W.y[m]), z = cam.z, rr = 13 * z * S.officer.scale; c.save(); c.lineWidth = Math.max(1.5, 2 * z); c.strokeStyle = "rgba(255,170,60,.85)"; c.beginPath(); c.ellipse(ox, oy, rr, rr * 0.42, 0, 0, 6.283); c.stroke(); c.restore(); }
  for (const S of W.squads) { if (!S.compRef || S.side || !S.alive) continue; const tr = compTier(S.compRef.lv || 1); if (!tr) continue; const m = S.members.find(j => W.alive[j] && W.die[j] <= 0); if (m === undefined) continue; // 숙련(청동)·명장(금빛) 장수 발밑 고리
    const [ox, oy] = w2s(W.x[m], W.y[m]), z = cam.z, rr = 13 * z, pul = tr === 2 ? 0.75 + 0.25 * Math.sin(performance.now() / 260) : 0.8; c.save(); c.lineWidth = Math.max(1.5, (tr === 2 ? 2.6 : 2) * z); c.strokeStyle = tr === 2 ? `rgba(255,215,90,${pul})` : "rgba(196,128,62,.85)";
    if (tr === 2) { c.shadowColor = "rgba(255,210,80,.9)"; c.shadowBlur = 8 * z; } c.beginPath(); c.ellipse(ox, oy, rr, rr * 0.42, 0, 0, 6.283); c.stroke(); c.restore(); }
}
const FIELD_WALL_TAGS = new Set(["city", "gate", "ring"]); /* 그림이 따로 있거나(성벽·성문) 보이지 않는 벽(결투장) */
// 삼국지 천하대결 · 언덕과 성벽 그리기 (바닥 위, 병사 아래)
// 그림 규격(art brief): 위에서 약 55도로 내려다본 각도, 왼쪽 위 빛. 그림 쪽 비율은 FIELD_ART에서 맞춘다.
const FIELD_ART = {
  hill: { k: "p_n3hill", alt: "p_ridge", w: 2.6, mid: 0.42 },          // 언덕 그림 폭 = 반지름 × w, 그림 속 꼭대기 평지(위에서 mid 지점)가 언덕 중심(높이만큼 올라간 곳)에 오게
  wall: { k: "p_n3wall", alt: "p_citywall", h: 1.0, over: 0.08 },          // 성벽 그림 높이 = (깊이 + 높이) × h, 타일 겹침
  gate: { k: "p_n3gate", alt: "p_citygate", h: 1.29, w: 3.0, door: 0.33 },  // door = 그림 속 문 높이 비율(열린 문길 그리기)             // 성문 그림 높이·폭(성문 폭 배수)
  gateBroken: { k: "p_n3gate_broken", alt: "p_fortwall_ruin", h: 1.29, w: 3.0 },
  ladder: { k: "p_ladder", h: 0.78, lean: 0.28, axis: 666 },   // 그림 속 사다리는 약 16도 기울어 있음(lean) → 돌려 세움, axis = 그림 속 사다리 길이(px)                                       // 사다리 그림 높이 = (깊이 + 높이) × h
  ram: { k: "p_ram", w: 1.7, hx: 0.06, hy: 0.72 },                         // (옛) 옆모습 충차
  ramUp: { k: "p_ram_up", alt: "p_ram", w: 1.15 },                          // 2026-12-06 뒤에서 본 충차(우리가 아래에서 위 성문으로 밀고 감) — 머리가 그림 위쪽
  ramDown: { k: "p_ram_down", alt: "p_ram", w: 1.15 }                       // 앞에서 본 충차(적이 위에서 내려옴) — 머리가 그림 아래쪽
};
class FieldPainter {
  static img(A) { const v = bioImg(A.k); if (v) return v; const r = BIOI[A.k]; return r && r.complete && !r.naturalWidth && A.alt ? bioImg(A.alt) : null; } /* 새 그림이 아직 없으면(불러오기 실패) 기존 그림으로 */
  static draw(c, F) {
    const z = cam.z;
    for (const k of F.height.hills) {
      const A = FIELD_ART.hill, im = FieldPainter.img(A), [sx, sy] = w2s(k.x, k.y), w = k.rx * A.w * z; /* w2s가 이미 꼭대기 높이만큼 올려 줌 */
      if (im) { const h = w * im.height / im.width; c.drawImage(im, sx - w / 2, sy - h * A.mid, w, h); }
      else { const [cx, cy] = w2s(k.x, k.y), g = c.createRadialGradient(cx, cy, 0, cx, cy, k.rx * z); g.addColorStop(0, "rgba(150,130,70,.55)"); g.addColorStop(1, "rgba(150,130,70,0)"); c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, k.rx * z, k.ry * z, 0, 0, 6.283); c.fill(); }
    }
    if (F.zones) FieldPainter.zones(c, F.zones); /* 언덕 위에 숲·여울목 */
    const L = F.wall; if (!L) return;
    const A = FIELD_ART.wall, im = FieldPainter.img(A), gt = FieldPainter.img(L.gate.breached ? FIELD_ART.gateBroken : FIELD_ART.gate);
    const H = (L.depth + L.top) * A.h * z, [, by] = w2s(0, L.y);
    if (L.attSide) FieldPainter.ram(c, L); /* 바깥이 성벽 너머(위)면 충차는 누각 뒤에 가려지게 먼저 그림 */
    if (im) { const tw = H * im.width / im.height, step = tw * (1 - A.over), g0 = w2s(L.gate.x - L.gate.w / 2, L.y)[0], g1 = w2s(L.gate.x + L.gate.w / 2, L.y)[0];
      c.save(); c.beginPath(); c.rect(-10, by - H - 40, g0 + 10, H + 60); c.rect(g1, by - H - 40, SW + 20 - g1, H + 60); c.clip();
      for (let x = w2s(-60, 0)[0]; x < SW + tw; x += step) c.drawImage(im, x, by - H, tw, H); c.restore(); }
    if (gt) { const G = L.gate.breached ? FIELD_ART.gateBroken : FIELD_ART.gate, h = (L.depth + L.top) * G.h * z, w = h * gt.width / gt.height, [gx] = w2s(L.gate.x, L.y); c.drawImage(gt, gx - w / 2, by - h, w, h);
      if (L.gate.open && !L.gate.breached) { const dw = L.gate.w * 0.8 * z, dh = h * G.door; c.fillStyle = "rgba(18,12,8,.88)"; c.fillRect(gx - dw / 2, by - dh, dw, dh); c.fillStyle = "rgba(90,60,30,.9)"; c.fillRect(gx - dw / 2 - 5 * z, by - dh, 5 * z, dh); c.fillRect(gx + dw / 2, by - dh, 5 * z, dh); } } /* 출격으로 연 성문: 문짝이 열려 어두운 문길 */
    FieldPainter.ladders(c, L, H, by); if (!L.attSide) { FieldPainter.ram(c, L); FieldPainter.goal(c, L); }
  }
  /* 2026-12-06 지형 구역: 여울목(얕은 물 + 갈대) · 숲(어두운 풀밭 + 나무). 나무 자리는 구역마다 한 번만 정함 */
  static zones(c, Z) { const z = cam.z;
    for (const q of Z.list) { const [x0, y0] = w2s(q.x, q.y), [x1, y1] = w2s(q.x + q.w, q.y + q.h); if (x1 < -80 || x0 > SW + 80 || y1 < -120 || y0 > SH + 80) continue; (FieldPainter.ZONE[q.k] || (() => {}))(c, q, x0, y0, x1, y1, z); } }
  static trees(q) { if (q._t) return q._t; const T = [], n = Math.round(q.w * q.h / 5200); let h = 7 + q.x * 13 + q.y * 7; const r = () => (h = (h * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < n; k++) { const ex = r(), ey = r(); if ((ex - 0.5) ** 2 + (ey - 0.5) ** 2 > 0.25) continue; T.push([q.x + ex * q.w, q.y + ey * q.h, r() < 0.55 ? "p_tree_pine" : r() < 0.6 ? "p_tree_leaf" : "p_bush", 0.8 + r() * 0.4]); }
    T.sort((a, b) => a[1] - b[1]); return q._t = T; }
  static TREE_H = { p_bush: 34 };
  static ZONE = {
    ford: (c, q, x0, y0, x1, y1, z) => { const P = bioPat(c, "t_river"); c.save(); c.globalAlpha = 0.55; if (P) { const [ox, oy] = w2s(0, 0), s2 = TILE_W * z / 512; P.setTransform(new DOMMatrix([s2, 0, 0, s2, ox, oy + (performance.now() / 1000 * 6 * z) % (TILE_W * z)])); c.fillStyle = P; } else c.fillStyle = "#5f86a0"; c.fillRect(x0, y0, x1 - x0, y1 - y0);
      c.globalAlpha = 0.35; c.fillStyle = "#d8c9a0"; for (let k = 0; k < 7; k++) { const sx = x0 + (x1 - x0) * ((k * 0.37 + 0.1) % 1), sy = y0 + (y1 - y0) * ((k * 0.61 + 0.2) % 1); c.beginPath(); c.ellipse(sx, sy, 7 * z, 4 * z, 0, 0, 6.283); c.fill(); } c.restore();
      const im = bioImg("p_reeds"); if (im) { const w = 46 * z, h = w * im.height / im.width; for (const ex of [x0 - w * 0.55, x1 - w * 0.45]) { c.drawImage(im, ex, y0 - h * 0.55, w, h); c.drawImage(im, ex, y1 - h * 0.6, w, h); } } },
    forest: (c, q, x0, y0, x1, y1, z) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
      g.addColorStop(0, "rgba(28,52,22,.55)"); g.addColorStop(0.75, "rgba(34,58,26,.38)"); g.addColorStop(1, "rgba(34,58,26,0)"); c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, rx * 1.05, ry * 1.05, 0, 0, 6.283); c.fill();
      for (const [wx, wy, k, sc] of FieldPainter.trees(q)) { const im = bioImg(k); if (!im) continue; const [sx, sy] = w2s(wx, wy), h = (FieldPainter.TREE_H[k] || 92) * sc * z, w = h * im.width / im.height; if (sx < -w || sx > SW + w || sy < -10 || sy > SH + h) continue; c.drawImage(im, sx - w / 2, sy - h * 0.92, w, h); } }
  };
  /* 강 위 나무다리: 난간 두 줄 + 널빤지 */
  static bridges(c, list) { const z = cam.z;
    for (const b of list) { const [x0, y0] = w2s(b.x - b.w / 2, b.y - 6), [x1, y1] = w2s(b.x + b.w / 2, b.y + b.h + 6), w = x1 - x0, h = y1 - y0;
      c.fillStyle = "#7a5a36"; c.fillRect(x0, y0, w, h); c.fillStyle = "rgba(40,26,14,.55)"; for (let k = 0; k < h; k += 7 * z) c.fillRect(x0, y0 + k, w, 1.4 * z);
      c.fillStyle = "#4a3320"; c.fillRect(x0 - 2 * z, y0, 4 * z, h); c.fillRect(x1 - 2 * z, y0, 4 * z, h); } }
  /* 일기토 결투장: 다져진 흙바닥 + 새끼줄 테두리 + 둘레 깃발 */
  static arena(c, a) {
    const z = cam.z, [x, y] = w2s(a.x, a.y), rx = a.rx * z, ry = a.ry * z, g = c.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    g.addColorStop(0, "rgba(176,140,92,.55)"); g.addColorStop(0.8, "rgba(150,116,74,.45)"); g.addColorStop(1, "rgba(120,92,58,0)");
    c.save(); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx * 1.08, ry * 1.08, 0, 0, 6.283); c.fill();
    c.setLineDash([7 * z, 4 * z]); c.lineWidth = Math.max(1.5, 1.6 * z); c.strokeStyle = "rgba(226,196,140,.8)"; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.283); c.stroke(); c.restore();
    const im = bioImg("p_n_standard"); if (!im) return;
    for (let k = 0; k < 6; k++) { const an = (k + 0.5) / 6 * 6.283, [px, py] = w2s(a.x + Math.cos(an) * a.rx * 1.12, a.y + Math.sin(an) * a.ry * 1.12), h = 64 * z, w = h * im.width / im.height; c.drawImage(im, px - w / 2, py - h, w, h); }
  }
  /* 우리가 칠 때 목표 표시: 성문 앞 붉은 고리(성문 체력) + 사다리 아래 표시 */
  static goal(c, L) {
    if (L.gate.open) return; const z = cam.z, t = performance.now() / 1000, [gx, gy] = w2s(L.gate.x, L.y + 26), r = 34 * z, f = L.gate.hp / L.gate.hp0;
    c.lineWidth = Math.max(2, 2.4 * z); c.strokeStyle = `rgba(230,70,50,${0.55 + 0.3 * Math.sin(t * 4)})`; /* save/restore 없이 (그리기 중간 save가 느렸음) */ c.beginPath(); c.ellipse(gx, gy, r, r * 0.42, 0, 0, 6.283); c.stroke();
    c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(gx - 30 * z, gy + 12 * z, 60 * z, 5 * z); c.fillStyle = "#e0442c"; c.fillRect(gx - 30 * z, gy + 12 * z, 60 * z * f, 5 * z);
    c.font = `bold ${Math.round(11 * Math.min(z, 1.6))}px sans-serif`; c.textAlign = "center"; c.lineWidth = 3; c.strokeStyle = "#000"; c.fillStyle = "#ffd2c4"; c.fillText("성문 공격", gx, gy + 30 * z);
    for (const l of L.openLadders) { const [lx, ly] = w2s(l.x, L.y + 26); c.fillStyle = "#f3e3b8"; c.fillText("사다리", lx, ly + 18 * z); }
    c.textAlign = "left";
  }
  static ladders(c, L, H, by) {
    const im = FieldPainter.img(FIELD_ART.ladder); if (!im) return;
    const A = FIELD_ART.ladder, z = cam.z;
    for (const l of L.openLadders) {
      /* 병사가 실제로 오르는 길(성벽 바깥 밑 → 성벽 위 통로)에 맞춰 세로로 세워 그림. 적이 위에서 오면 바깥 밑이 화면 위쪽 */
      const [lx, ya] = w2s(l.x, L.attSide ? L.front - 8 : L.y + 8), yb = w2s(l.x, L.walkY)[1] - 14 * z, y0 = Math.max(ya, yb), y1 = Math.min(ya, yb) - (L.attSide ? 10 * z : 0), len = y0 - y1, s = len / A.axis;
      c.save(); c.translate(lx, (y0 + y1) / 2); c.rotate(-A.lean); c.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); c.restore(); }
  }
  static ram(c, L) {
    const R = L.ram, A = L.attSide ? FIELD_ART.ramDown : FIELD_ART.ramUp, im = FieldPainter.img(A); if (!R || !R.alive || !im || L.gate.open) return;
    const z = cam.z, w = L.gate.w * A.w * z, h = w * im.height / im.width, k = Math.max(0, 1 - (W.t - R.hitT) / 0.35) * 10 * z, dir = L.attSide ? 1 : -1, [hx, hy] = w2s(R.x, R.y + dir * 30); /* 머리 끝 = 성문 쪽 */
    c.drawImage(im, hx - w / 2, L.attSide ? hy - h + k : hy - k, w, h); /* 칠 때 성문 쪽으로 쿵 */
  }
}

// 삼국지 천하대결 · 추가 화면 효과 표 (fxq의 k → 처리). 새 효과는 여기에 한 줄 더한다.
/* 장수 기술 효과 그림: 흰 그림(fx/sk_*.webp)을 색으로 물들인 캔버스를 만들어 두고(색별 저장), 더하기 섞기로 커졌다 사라지게 */
const SKFX = [], SKT = {}, SKC = new Map();
function skTex(k) { let i = SKT[k]; if (!i) { i = SKT[k] = new Image(); i.src = "fx/" + k + ".webp"; } return i.complete && i.naturalWidth ? i : null; }
function skTint(k, col) { const im = skTex(k); if (!im) return null; const key = k + col.join(","); let cv = SKC.get(key); if (cv) return cv;
  cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height; const g = cv.getContext("2d"); g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = `rgb(${col.map(v => Math.round(Math.min(1, v) * 255)).join(",")})`; g.fillRect(0, 0, cv.width, cv.height); SKC.set(key, cv); return cv; }
function skfxDraw(c, now) { if (!SKFX.length) return; c.save(); c.globalCompositeOperation = "lighter";
  for (let k = SKFX.length - 1; k >= 0; k--) { const F = SKFX[k], p = (now - F.t0) / F.dur; if (p >= 1) { SKFX.splice(k, 1); continue; } const cv = skTint(F.tex, F.col); if (!cv) continue;
    const [x, y] = w2s(F.x, F.y), s = F.size * cam.z * (0.75 + 0.35 * Math.min(1, p * 2.5)) / Math.max(cv.width, cv.height); c.globalAlpha = (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85) * 0.95;
    c.save(); c.translate(x, y); c.rotate(F.ang || 0); c.scale(1, F.flat ? 0.55 : 1); c.drawImage(cv, -cv.width * s / 2, -cv.height * s / 2, cv.width * s, cv.height * s); c.restore(); }
  c.restore(); }
const FX_EXTRA = {
  skfx(f) { if (SKFX.length > 24) SKFX.shift(); SKFX.push({ tex: f.tex, col: f.col, x: f.x, y: f.y, ang: f.ang, size: f.size, t0: performance.now(), dur: f.dur || 520, flat: f.tex === "sk_circle" && !f.ang }); },
  look(f) { const n = performance.now(); UI.camAnim = { x0: cam.x, y0: cam.y, z0: cam.zf, x1: f.x, y1: f.y, z1: cam.zf, t0: n, d: 450 }; setTimeout(() => { UI.camAnim = { x0: f.x, y0: f.y, z0: cam.zf, x1: f.x, y1: f.y, z1: cam.zf, t0: performance.now(), d: f.hold }; }, 460); } /* 사건 지점을 잠깐 비춘다 */
};
