// [cmd_menu.js] 진형·명령 펼침 메뉴(마킹 메뉴)와 군단 명령 연결 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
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
const FXH = { sfx: f => SFX.play(f.s), /* 2026-12-05 판 규칙 쪽에서 소리만 낼 때 */ eskcast: f => { const T = ESK_TIER[f.tier] || ESK_TIER[1]; if (T.slow) UI.capSlow = Math.max(UI.capSlow || 0, performance.now() + T.slow); if (T.shake) shake(160 + f.tier * 60, T.shake); if (f.tier >= 5) SFX.play("boss"); if (f.tier >= 2) { SFX.play("slam"); buzz(20 * f.tier); HSL.push({ x: f.x, y: f.y, a: 0, big: f.tier >= 3, wave: true, z: (f.z || 1) * 0.6, t0: performance.now() }); } }, /* 2026-12-04 적 기술: 강한 적일수록 시전 때 흔들림·슬로·충격파 */ form: f => { const F = FORMS[f.f]; if (!F) return; SFX.play("form"); showBanner(F.say + " · " + F.tip); setFormBtn(); }, cry: f => { SFX.play("cry"); shake(90, 2); for (let q = 0; q < 28; q++) { const an = q / 28 * 6.283; P.push({ x: f.x, y: f.y - 8, vx: Math.cos(an) * f.r * 1.6, vy: Math.sin(an) * f.r * 0.8, l: 0.55, l0: 0.55, s: 10, c: [1, 0.82, 0.35], add: true }); } showBanner("함성! 주변 아군 공격 강화"); } };
const OFX = [], GDEC = [], DUST = [], GHO = [], DASHF = [2, 3, 4, 4, 5], SIDEF = [2, 3, 3, 3, 4]; // GDEC = 땅에 남는 자국 (금간 땅 등) // 그림 효과 목록 (화면 전용): {k, x, y, t0, dur, w0, w1, rot, a}