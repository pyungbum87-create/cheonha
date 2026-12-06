// =====================================================================
// 5. 진행·입력·UI
// =====================================================================
let W = null, running = false, paused = false, acc = 0, lastT = 0, curId = null, adPre = false, perfMode = null;
const ft = []; let simMs = 0, drawMs = 0;
function startBattle(id, opts = {}) { UI.spk = null; document.body.classList.toggle("duel", !!(opts.def && opts.def.duel)); /* 일기토: 군대 지휘 화면 숨김 */ autoQ.next = 5; autoQ.down = 0; if (quality === "auto" && qLevel < 2) { qLevel = 2; resize(); } pxPreload(); loadHold = performance.now() + 2500; try { const d0 = opts.def || {}; animLoad([heroSkin(d0.rank).slice(3), "cspear", "cshield", ...(typeof JP !== "undefined" && JP && JP.comp ? JP.comp.map(c => GSK[c.name]) : []), ...(d0.npc || []).map(e => e.skin), ...(d0.enemy || []).map(e => e.skin), ...(!d0.journey || d0.ch ? ["m_aspear", "m_ashield", "m_espear", "m_eshield", "m_earcher", "m_ecav", "m_aarcher", "m_acav"] : [])].filter(c => !ANIMX || ANIMX.includes(c))).then(() => { loadHold = 0; }, () => { loadHold = 0; }); } catch (e) { loadHold = 0; } /* 2026-12-05 끊김: 그림을 다 불러 아틀라스에 넣을 때까지(최대 2.5초) 전투 시간을 멈춤 — 싸우는 도중에 아틀라스를 다시 만들며 멈칫하던 것 */
  if (OPT.match !== "data") applyMatch();
  const def = Object.assign({ id }, opts.def || SCN[id]);
  const so = { adReserve: adPre && !opts.perf, allyAI: !!opts.allyAI, script: opts.script, autoReserve: !!opts.autoReserve || (!opts.perf && OPT.reserveMode === "auto") };
  curId = id; W = createWorld(def, +$("#seed").value || 7, so); W.startOpts = so; W.isPerf = !!opts.perf;
  if (adPre) { event(W, "reward_granted", { kind: "reserve10" }); adPre = false; $("#adPre").classList.remove("on"); }
  $("#menu").style.display = "none"; $("#panel").style.display = "none"; hidePick();
  UI.sel = []; UI.g = null; UI.radial = null; UI.preview = null; UI.slow = false; UI.autoCam = true; UI.manualZoom = false; UI.pings = []; UI.ov = null; UI.heroHid = false; UI.camAnim = null; UI.pick = null; UI.coach = null; UI.tip = null; UI.tutSlow = false; UI.lastTip = 0;
  UI.tut = def.hints && !opts.perf && !opts.script ? { st: 1, t0: 0, msg: "" } : null; P.length = 0; resetCtl();
  cam.level = -1; cam.follow = true; cam.followAt = 0; zoomForCount(true); cam.zf = cam.tz; cam.z = cam.zf * baseZ();
  { let sy = 0, n = 0, front = 1e9; for (const S of W.squads) if (S.side === 0 && S.alive) { sy += S.cy * S.alive; n += S.alive; front = Math.min(front, S.cy); } cam.x = 375; cam.y = n ? (sy / n) * 0.55 + front * 0.45 - 40 / cam.zf : W.FH / 2; }
  if (def.startZoom) { cam.tz = cam.zf = def.startZoom; cam.z = cam.zf * baseZ(); cam.y = def.startY || cam.y; UI.autoCam = false; } // 튜토리얼: 아군과 거점이 한 화면에
  { const h = W.heroI !== undefined; $("#joyZone").style.display = h ? "block" : "none"; $("#musouBtn").style.display = h ? "flex" : "none"; $("#dodgeBtn").style.display = h ? "flex" : "none"; { $("#bot").style.visibility = W.def.journey && !W.def.ch ? "hidden" : ""; const g = W.squads.some(S => S.guard) || W.squads.some(S => S.side === 0 && !S.hero && !S.npc && !S.guard); $("#gCharge").style.display = h && g && !W.def.prologue ? "flex" : "none"; /* 프롤로그(말단 병사)는 지휘 없음 */ setGModeBtn($("#gCharge"), "follow"); W.cmdLast = null; /* 지휘: 동료 장수나 군단이 있으면 */ if (W.squads.some(S => S.side === 1 && S.boss)) setTimeout(() => SFX.play("boss"), 900); SFX.amb(false); if (W.squads.reduce((n, S) => n + S.members.length, 0) >= 60) setTimeout(() => SFX.amb(true), 600); /* 대군 판만 전장 배경 */ /* 두목 등장 소리 */ $("#cryBtn").style.display = h && W.squads.some(S => S.side === 0 && !S.hero && !S.npc) ? "flex" : "none"; $("#formBtn").style.display = h && (W.def.forms || []).length && W.squads.some(S => S.side === 0 && !S.hero && !S.npc) ? "flex" : "none"; setFormBtn(); formMenuOpen(false); if (getComputedStyle($("#formBtn")).display === "flex" /* 2026-12-06: 진형 단추가 숨겨진 판(삼국지)에선 안내 안 띄움 */ && Save.get("sgtd_m1_form_tip") !== "1") { Save.set("sgtd_m1_form_tip", "1"); setTimeout(() => showBanner("새 기술 · 진형: 진형 단추를 누르고 위·아래·옆으로 밀어 고르세요"), 2500); } } JOY.last = ""; JOY.on = false; if (h) { cam.tz = cam.zf = W.def.journey && !W.def.ch ? 4.5 : Math.max(cam.zf, W.def.prologue ? 1.75 : 1.4); /* 0장(여정 시작) 장수 크게: 3.0 → 4.5 */ cam.z = cam.zf * baseZ(); } HUDC.combo = 0; }
  $("#hRank").textContent = def.rank || ""; running = true; paused = false; acc = 0; lastT = performance.now(); ft.length = 0;
  $("#slowBtn").style.display = OPT.slowMode === "button" ? "" : "none"; $("#slowBtn").classList.remove("on"); $("#ovBtn").classList.remove("on");
  resize(); clampCam(); updateUI(true); hint();
  if (def.brief && !opts.perf && !opts.script) showBrief(def);
  else if (!opts.perf && !opts.script && LEARN.drag < 1) firstCoach();
}
function firstCoach() { const C = aliveCorps()[0]; if (!C) return; UI.coach = { kind: "drag", from: () => C._flag || [SW / 2, SH * 0.7], to: () => { const f = C._flag || [SW / 2, SH * 0.7]; return [f[0], Math.max(topH + 60, f[1] - 160)]; }, until: performance.now() + 4500 }; toast("깃발을 <b>끌어서</b> 놓으면 이동 · <b>길게</b> 누르면 전술", 4.5); }
// 전투 전 작전 설명 (전투는 멈춘 상태)
/* 판마다 짧은 이야기: 화자 초상 + 한 줄 (서술은 기울임). 전투 시작 버튼 하나로 바로 넘어감 = 누르는 횟수 그대로 */
const STORY_POR = { shield: "cshield", spear: "cspear" }; /* 동료 병종 → 초상 */
function storyBox(def) { const P = { "나": "por/" + heroSkin(def.rank || "말단 병사").slice(3) + ".webp", "진무현": "por/jin.webp", "흑랑": "por/wolf.webp" };
  const pic = n => P[n] || (typeof JP !== "undefined" && JP && JP.comp ? (c => c ? "por/" + (STORY_POR[c.type] || "cspear") + ".webp" : "")(JP.comp.find(c => c.name === n)) : "");
  return `<div class="story">${def.story.map(([n, t]) => n ? `<div class="sl"><img src="${pic(n)}" alt="" onerror="this.style.visibility='hidden'"><div><b>${n}</b><span>${t}</span></div></div>` : `<p class="sn">${t}</p>`).join("")}</div>`; }
function showBrief(def) {
  paused = true; const army = !(def.journey && !def.ch) && !def.duel, seen = (() => { try { return Save.get("sgtd_m1_ctrl_" + (army ? "a" : "h")) === "1"; } catch (e) { return false; } })();
  const ctrl = army ? `<div class="gest"><div><b>끌어 놓기</b><span>깃발을 끌어<br>이동 · 적 위면 공격</span></div><div><b>깃발 누르기</b><span>그 군단만<br>돌격·측면·방어</span></div><div><b>두 손가락</b><span>확대·축소</span></div></div>
    <p><b>지휘</b> 단추를 누른 채 밀기 = 전군에 명령 · 진형은 명령에 따라 저절로 바뀐다(돌격 어린진·방어 방원진·측면 학익진)</p>`
    : `<div class="gest"><div><b>왼쪽 끌기</b><span>주인공 이동<br>공격은 자동</span></div><div><b>회피</b><span>적 공격을<br>피한다</span></div><div><b>무쌍</b><span>게이지가 차면<br>큰 기술</span></div></div>
    ${def.duel ? "<p>결투장 밖으로는 나갈 수 없다 · 둘러선 병사들은 구경만 한다</p>" : "<p><b>지휘</b> = 누른 채 밀기: 위 돌격 · 아래 따르라 · 왼쪽 방어 · 오른쪽 후퇴 (군대·동료 모두) · <b>함성</b> = 주변 아군 잠시 강해짐</p>"}`;
  panel(`<div class="resbox brief"><h1>${def.name}</h1>${def.story ? storyBox(def) : ""}${def.journey ? portRow(def) : ""}${def.brief.map(t => `<p class="bline">${t}</p>`).join("")}</div>
  <details class="ctrl"${seen ? "" : " open"}><summary>조작 방법</summary>${ctrl}</details>
  <div class="row"><button class="btn main" id="bGo" style="min-height:54px;font-size:18px">전투 시작</button></div>`);
  $("#bGo").onclick = () => { try { Save.set("sgtd_m1_ctrl_" + (army ? "a" : "h"), "1"); } catch (e) {} $("#panel").style.display = "none"; paused = false; lastT = performance.now(); acc = 0; if (!UI.tut && LEARN.drag < 1) firstCoach(); if (UI.tut) tutor(); };
}
const ZOOMS = [[20, 4.3], [45, 4.0], [90, 3.2], [150, 2.5], [400, 1.75], [1200, 1.1], [4000, 0.85], [1e9, 0.68]]; /* 2026-12-04: 47명 판이 2.8배로 너무 멀다(사장님) → 원래 표의 약 1.5배를 90명까지 유지하고 천천히 줄임 */ /* 2026-12-02 오후: 병력 적을 때 1.3~1.5배 더 크게(20명 이하 4.3) → 1200명부터 전과 같음 */
const busy = () => UI.sel.length > 0 || !!UI.g || !!UI.radial || !!UI.pick || !!UI.ov;
function zoomOf(lv) { return Math.max(W && W.def.prologue ? Math.max(ZOOMS[lv][1], 1.75) : ZOOMS[lv][1], (W && W.def.camMin) || 0); } /* 삼국지 천하대결: 판마다 최소 확대(병사가 너무 작아지지 않게) */ /* 2026-12-05 프롤로그: 병사가 너무 작다(사장님) → 조금 가까이 (화면 안 병사 수가 줄어 가벼워짐) */
function zoomForCount(force) {
  const n = W.counts[0]; let lv = 0; while (n > ZOOMS[lv][0]) lv++;
  if (force) { cam.level = lv; cam.tz = zoomOf(lv); UI.zoomPending = undefined; return; }
  if (lv > cam.level) { cam.level = lv; if (!UI.manualZoom && !busy()) cam.tz = zoomOf(lv); else UI.zoomPending = lv; }
  else if (lv < cam.level && n <= ZOOMS[cam.level - 1][0] * 0.8) { cam.level = lv; if (!UI.manualZoom && !busy()) cam.tz = zoomOf(lv); else UI.zoomPending = lv; } /* 병력이 줄면 다시 가까이 (80% 아래로 줄었을 때만, 들락날락 방지) */
  // 선택·입력이 끝난 뒤에만 미뤄 둔 확대 단계를 적용 (명령 중 자동 줌 금지)
  if (UI.zoomPending !== undefined && !UI.manualZoom && !busy()) { cam.tz = zoomOf(UI.zoomPending); UI.zoomPending = undefined; }
}
let bannerT = 0;
function showBanner(t, big) { const b = $("#banner"); b.textContent = t; b.style.fontSize = big ? "36px" : "22px"; b.style.opacity = 1; clearTimeout(bannerT); bannerT = setTimeout(() => b.style.opacity = 0, big ? 1600 : Math.min(3400, 1300 + 55 * String(t).length)); } /* 2026-12-05 대사는 길이만큼 오래 (최대 3.4초) */
function updateCamera(dt) {
  if (UI.camAnim) { const A = UI.camAnim, p = Math.min(1, (performance.now() - A.t0) / A.d), e = 1 - (1 - p) ** 3; cam.zf = A.z0 + (A.z1 - A.z0) * e; cam.z = cam.zf * baseZ(); cam.x = A.x0 + (A.x1 - A.x0) * e; cam.y = A.y0 + (A.y1 - A.y0) * e; if (p >= 1) { UI.camAnim = null; clampCam(); } return; }
  if (!UI.pinching) { cam.zf += (cam.tz - cam.zf) * Math.min(1, dt * 1.6); }
  cam.z = cam.zf * baseZ();
  // G1.1: 선택·명령 입력 중에는 자동 추적하지 않음. 손으로 옮긴 뒤 6초간도 멈춤
  if (W.heroI !== undefined && W.alive[W.heroI] && !busy()) { const hv = W.hin || [0, 0]; cam.lx = (cam.lx || 0) + (hv[0] * 40 - (cam.lx || 0)) * Math.min(1, dt * 2); cam.ly = (cam.ly || 0) + (hv[1] * 55 - (cam.ly || 0)) * Math.min(1, dt * 2); // 가는 방향 앞을 더 보여줌
    cam.x += (W.x[W.heroI] + cam.lx - cam.x) * Math.min(1, dt * 5); cam.y += (W.y[W.heroI] + cam.ly - 30 / cam.zf - cam.y) * Math.min(1, dt * 5); }
  else if (UI.autoCam && !busy() && performance.now() - cam.followAt > 6000) {
    let sx = 0, sy = 0, n = 0, front = 1e9;
    const hd = W.heroI !== undefined; /* 장수가 쓰러진 뒤: 지금 싸우는 아군 부대 쪽을 따라감 (가로도) */ let fx = 0, fy = 0, fn = 0;
    for (const S of W.squads) if (S.side === 0 && S.alive) { sx += S.cx * S.alive; sy += S.cy * S.alive; n += S.alive; front = Math.min(front, S.cy); if (hd && (S.engPrev || 0) > 0) { fx += S.cx * S.alive; fy += S.cy * S.alive; fn += S.alive; } }
    if (hd && !fn) for (const S of W.squads) if (S.side === 1 && S.alive && ((S.engPrev || 0) > 0 || (W.gaugeP && Math.hypot(S.cx - W.gaugeP.x, S.cy - W.gaugeP.y) < W.gaugeP.r))) { fx += S.cx * S.alive; fy += S.cy * S.alive; fn += S.alive; } /* 아군이 안 싸우면 싸움이 벌어지는 곳(거점에 들어온 적)을 보여 줌 */
    if (n) { const ty = fn ? fy / fn - 20 / cam.zf : (sy / n) * 0.55 + front * 0.45 - 40 / cam.zf, tx = hd ? (fn ? fx / fn : sx / n) : 375; cam.y += (ty - cam.y) * Math.min(1, dt * 1.2); cam.x += (tx - cam.x) * Math.min(1, dt * 1.2); }
  }
  // 깃발을 끌 때 화면 가장자리에 손가락을 두면 그쪽으로 이동 (옵션)
  if (OPT.edgePan && UI.g && UI.g.type === "flagDrag" && UI.g.lx !== undefined) { const v = 420 * dt / cam.z; if (UI.g.ly < topH + 54) cam.y -= v; else if (UI.g.ly > SH - botH - 54) cam.y += v; updateDragPreview(); }
  clampCam();
}
function clampCam() {
  const hv = (SH - topH - botH) / 2 / cam.z, hx = SW / 2 / cam.z;
  const mg = W.def.journey ? -10 : 60, tp = W.def.journey ? 0 : -60; /* 여정: 맵 위 끝 바깥(검은 띠)이 안 보이게 */ cam.y = W.FH + mg - hv < tp + hv ? W.FH / 2 : Math.max(Math.min(cam.y, W.FH + mg - hv), tp + hv);
  const mx = W.def.journey ? 0 : 40; /* 여정: 맵 왼쪽·오른쪽 끝 바깥(흙길이 잘린 경계)이 안 보이게 */ cam.x = 750 + mx - hx < -mx + hx ? 375 : Math.max(Math.min(cam.x, 750 + mx - hx), -mx + hx);
  const D = W.def; if (D.bx0 !== undefined) { const m = 40; /* 0장 좁힌 전장: 경계 밖은 조금만 보이게 */ cam.x = D.bx1 - D.bx0 + 2 * m < 2 * hx ? (D.bx0 + D.bx1) / 2 : Math.max(Math.min(cam.x, D.bx1 + m - hx), D.bx0 - m + hx); cam.y = D.by1 - D.by0 + 2 * m < 2 * hv ? (D.by0 + D.by1) / 2 : Math.max(Math.min(cam.y, D.by1 + m - hv), D.by0 - m + hv); }
}
const PERF_OFF = new Set(); let stepMs = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!running || !W) return;
  const rawMs = now - lastT; { if (rawMs > 120 && rawMs < 5000 && W.t > 3) { const k = UI.spk || (UI.spk = { n: 0, max: 0 }); k.n++; k.max = Math.max(k.max, rawMs); } } /* 끊김 기록(0.12초 넘게 멈춘 화면): 결과 화면에 표시 */
  const dtMs = Math.min(100, rawMs); lastT = now; const dt = dtMs / 1000;
  ft.push(Math.min(1000, rawMs)); /* 2026-12-06: 성능 표시는 100ms로 자르지 않은 실제 간격(1초까지) — 0.3초 멈춤도 그대로 보이게. 전투 계산용 dt는 그대로 100ms 상한 */ if (ft.length > 240) ft.shift();
  if (W && !paused && !W.over && running) { const R = PREC.wid === W ? PREC : resetPrec(); R.n++; R.sum += dtMs; if (dtMs > 20) R.slow++; if (dtMs > 50) R.hitch++; R.sec += dtMs; R.secN++;
    if (R.sec >= 1000) { const f = R.secN * 1000 / R.sec; if (f < R.minFps) R.minFps = f; R.sec = 0; R.secN = 0; } const c = W.counts[0] + W.counts[1]; if (c > R.peak) R.peak = c; }
  const slow = UI.slow || UI.qOpen || UI.tutSlow || performance.now() < (UI.capSlow || 0) || (OPT.slowMode === "radial" && !!UI.radial), ts = slow ? 0.35 : UI.formOpen ? 0.5 : 1; /* 진형 고르는 동안 0.5배 */
  UI.slowNow = slow; if (slow && !paused && !W.over) { CTL.slowSec += dt; if (OPT.stratView !== "off") CTL.stratSec += dt; }
  document.body.classList.toggle("slow", slow);
  const a0 = performance.now();
  const fin = W.finale ? (performance.now() - W.finale) / 1000 : -1, fts = fin >= 0 ? (fin < 0.9 ? 0.3 : 1) : ts;
  if (fin >= 0) finaleTick(W, fin);
  if (performance.now() < (UI.hstop || 0) || performance.now() < loadHold) acc = 0; else if (!paused && (!W.over || W.finale)) { acc += dt * fts; let n = 0; const s0 = performance.now(), mx = stepMs > 6 ? 2 : 4; while (acc >= W.dt && n < mx) { step(W); acc -= W.dt; n++; } if (n === mx) acc = 0; if (n) stepMs = stepMs * 0.8 + (performance.now() - s0) / n * 0.2; zoomForCount(false); } /* 2026-12-06 멈춤: 한 틱 계산이 무거워지면(난전) 한 화면에 계산을 4번까지 몰아 해서 더 느려지는 악순환 → 6ms 넘으면 2번까지만(게임이 잠깐 느려질 뿐 화면은 안 멈춤) */
  const a1 = performance.now();
  spawnFx(W); updateCamera(dt);
  BGM.want(bgmScene(W)); if (!PERF_OFF.has("bg")) drawBg(W); if (!PERF_OFF.has("gl")) render(W, W.over ? 1 : Math.min(1, acc / W.dt)); if (!PERF_OFF.has("ov")) drawOverlay(W); /* PERF_OFF: 개발 시험용(층별 끄기로 끊김 원인 재기), 평소엔 비어 있음 */
  if (UI.fbT) { const l = performance.now() - UI.fbT; if (l >= 0 && l < 3000) CTL.lat.push(l); UI.fbT = 0; }
  const a2 = performance.now(); simMs = simMs * 0.9 + (a1 - a0) * 0.1; drawMs = drawMs * 0.9 + (a2 - a1) * 0.1;
  if (now - (frame.uiT || 0) > 200) { frame.uiT = now; updateUI(false); genBarRender(); perfTick(); autoQuality(); hintTick(); }
  if (W.over && !W.shown) { W.shown = true; UI.radial = null; UI.g = null; UI.preview = null;
    if (W.result && W.result.win) { W.finale = performance.now(); W.finStep = 0; setTimeout(() => { W.finale = 0; safeResult(); }, 3800); } else setTimeout(() => safeResult(), 900); }
}
// 승리 연출: 적 진형 붕괴(짧은 슬로우) → 도주·추격 → 아군 환호 → 승리 문구
function finaleTick(W, t) {
  if (W.finStep === 0) { W.finStep = 1; showBanner(W.result.why === "본진 점령" ? "적 본진 함락!" : "적 진형 붕괴!", true);
    for (const S of W.squads) if (S.side === 0 && S.alive && !S.routed) { const T = W.squads.filter(q => q.side === 1 && q.alive).sort((a, b) => Math.hypot(a.cx - S.cx, a.cy - S.cy) - Math.hypot(b.cx - S.cx, b.cy - S.cy))[0]; if (T) issue(W, S, S.type === "archer" ? { kind: "attack", target: T.id } : { kind: "charge", tx: T.cx, ty: T.cy, target: T.id }, "ai"); } }
  if (W.finStep === 1 && t > 1.4) { W.finStep = 2; for (const S of W.squads) if (S.side === 0 && S.alive) burst(S.cx, S.cy - 20, [1, 0.85, 0.35], 18); }
  if (W.finStep === 2 && t > 2.0) { W.finStep = 3; const G = winGrade(W) || WG[1]; showBanner(G.banner, true); if (G.k !== "narrow") for (const S of W.squads) if (S.side === 0 && S.alive) burst(S.cx, S.cy - 30, [1, 0.95, 0.6], G.k === "great" ? 26 : 12); }
}
// 승리 등급: 크게 이겼을 때만 "대승". 아군 손실률과 주인공 체력으로 판정 (소규모 판은 주인공 체력 위주)
const WG = [{ k: "narrow", t: "간신히 승리", banner: "간신히 이겼다 — 피해가 크다" }, { k: "win", t: "승리", banner: "승리!" }, { k: "great", t: "대승", banner: "대승!" }];
const WG0 = [{ k: "narrow", t: "가까스로 생존", banner: "겨우 살아남았다" }, { k: "win", t: "승리", banner: "적을 물리쳤다!" }, { k: "great", t: "완승", banner: "홀로 적을 제압했다!" }]; /* 0장: 병사 혼자 싸우는 판 */
function winGrade(W) { const r = W && W.result; if (!r || !r.win) return null; const n = (r.lost[0] || 0) + (r.left[0] || 0), loss = n ? (r.lost[0] || 0) / n : 0;
  const h = W.heroI !== undefined ? Math.min(1, Math.max(0, W.hp[W.heroI]) / CFG.units.hero.hp) : 1;
  const g = n <= 6 ? (h >= 0.85 && loss === 0 ? 2 : h >= 0.3 ? 1 : 0) : (loss <= 0.1 && h >= 0.6 ? 2 : loss <= 0.55 && h >= 0.2 ? 1 : 0);
  if (W.def && W.def.prologue) return WG0[0]; /* 프롤로그: 본진이 무너지고 혼자 빠져나옴 = 언제나 "겨우 살아남았다" */
  return (W.def && W.def.journey && !W.def.ch ? WG0 : WG)[g]; }
function fpsStats(a) { if (!a.length) return { fps: 0, p95: 0 }; const s = [...a].sort((x, y) => x - y), avg = a.reduce((x, y) => x + y, 0) / a.length; return { fps: 1000 / avg, p95: s[Math.floor(s.length * 0.95)] }; }
let loadHold = 0; let autoQ = { next: 5, done: false }; /* 2026-12-04: 전엔 첫 판 5초에 한 번 재고 낮추면 끝까지 그대로(로딩 직후 잠깐 버벅여도 이후 모든 판이 흐릿) → 판마다 6초 간격으로 재고, 먼저 잔효과(구름·낙엽)를 끄고, 그래도 30fps 아래일 때만 해상도 1.5배. 다시 부드러워지면 되돌림. 1배(아주 흐림)는 안 씀 */
const QHIST = []; // 화질 자동 조정 이력 (해상도 배율 변경)
function autoQuality() {
  if (quality !== "auto" || autoQ.done || !W || W.t < autoQ.next) return;
  const s = fpsStats(ft.slice(-90)); autoQ.next = W.t + 3; const from = qLevel - (liteFx ? 0.25 : 0); /* 2026-12-06: 6초·240프레임 → 3초·최근 90프레임(폰에서 22fps인데 2배 그대로였음) */
  if (s.fps < 40) { if (s.fps < 30 && qLevel > 1.5) { liteFx = true; qLevel = 1.5; autoQ.down = (autoQ.down || 0) + 1; resize(); } else if (!liteFx) liteFx = true; else if (qLevel > 1.25 && s.fps < 26) { qLevel = 1.25; autoQ.down++; resize(); } else return; } /* 30fps 아래면 잔효과·해상도를 한 번에 내림, 그래도 26 아래면 1.25배 */
  else if (s.fps > 56) { if (qLevel < 2 && !autoQ.down) { qLevel = 2; resize(); } else if (liteFx && s.fps > 58) liteFx = false; else return; } /* 2026-12-05 끊김: 해상도를 내렸다 올렸다 반복하면 그때마다 화면을 다시 만들어 멈칫 → 한 판에서 한 번 내리면 다시 올리지 않음 */
  else return;
  QHIST.push({ at: perfMode && perfMode.long ? ((performance.now() - perfMode.start) / 60000).toFixed(1) + "분" : W.t.toFixed(0) + "초", from, to: qLevel - (liteFx ? 0.25 : 0), fps: +s.fps.toFixed(0) }); (DEV && showBanner("화질 자동 조정"));
}
function perfTick() {
  const s = fpsStats(ft), el = $("#perf");
  if (el.style.display !== "none") { const L = CTL.lat.slice(-30); el.textContent = `FPS ${s.fps.toFixed(0)} · 느린5% ${s.p95.toFixed(1)}ms\n계산 ${simMs.toFixed(1)} · 그리기 ${drawMs.toFixed(1)}ms\n개체 ${W.counts[0] + W.counts[1]} · 그림 ${drawnU} (생략 ${culled})\n해상도 ${DPR}x · 반응 ${L.length ? Math.max(...L).toFixed(0) : "-"}ms`; }
  if (perfMode && perfMode.rec) { perfMode.win.push(...ft.slice(-12)); if (perfMode.long ? performance.now() - perfMode.wall >= 30000 : W.t - perfMode.lastRec >= 30) { const f = fpsStats(perfMode.win); perfMode.rows.push({ at: perfMode.long ? ((performance.now() - perfMode.start) / 60000).toFixed(1) + "분" : W.t.toFixed(0) + "초", fps: f.fps.toFixed(0), p95: f.p95.toFixed(1), n: W.counts[0] + W.counts[1], sim: simMs.toFixed(1), draw: drawMs.toFixed(1) }); perfMode.win = []; perfMode.lastRec = W.t; perfMode.wall = performance.now(); } }
}
function fmtTime(t) { const r = Math.max(0, W.T - t); return `${(r / 60) | 0}:${String(Math.floor(r % 60)).padStart(2, "0")}`; }

// ---- 하단 바: 전군 버튼 + 군단 칸 5개(고정 위치) + 지원군 칸 ----
let cardSig = "";
const ORDER_NAME = { hold: "대기", move: "이동", attack: "공격", defend: "방어", charge: "돌격", flank: "측면 공격", retreat: "후퇴" };
function updateUI(force) { if (W && W.heroI !== undefined && W.heroDown && !UI.heroHid) { UI.heroHid = true; /* 2026-12-03: 장수가 쓰러진 뒤엔 장수 조작(이동판·회피·무쌍)을 숨김 — 전엔 눌러도 아무 일 없는 버튼이 남아 있었음 */ for (const id of ["#joyZone", "#musouBtn", "#dodgeBtn", "#cryBtn", "#formBtn"]) $(id).style.display = "none"; }
  if (!W) return;
  cleanSel();
  $("#hAlly").textContent = DN(W.counts[0]).toLocaleString(); $("#hEnemy").textContent = DN(W.counts[1]).toLocaleString();
  const left = W.reserve.total - W.reserve.deployed, av = reserveAvailable(W);
  $("#hRes").textContent = `예비 ${left.toLocaleString()} · 손실 ${DN(W.stats.lost[0]).toLocaleString()}`; $("#hTime").textContent = fmtTime(W.t);
  $("#hTime").style.color = W.T - W.t < 30 ? "#ff8a7a" : "";
  const nextTr = W.reserve.tranches.find(t => !t.unlocked);
  const info = [];
  for (let k = 0; k < CFG.maxCorps; k++) { const C = W.corps[k]; if (!C) { info.push(null); continue; } const n = corpsAlive(W, C); if (!n) { info.push({ dead: true, C }); continue; }
    const L = corpsLeader(W, C), types = {}; for (const q of corpsSquads(C.id)) types[q.type] = (types[q.type] || 0) + q.alive;
    const tl = Object.entries(types).sort((a, b) => b[1] - a[1]).map(([t]) => TNAME[t]).join(""), mor = corpsMorale(C);
    info.push({ C, n, tl, mor, st: L.routed ? "붕괴" : ORDER_NAME[L.order.kind] || "", sel: UI.sel.includes(C.id), lock: tacticLocked(corpsSquads(C.id)) > 0 }); }
  const rein = av > 0 ? `+${av}` : left > 0 ? (nextTr ? (nextTr.by === "time" ? `t${Math.max(0, Math.ceil(nextTr.at - W.t))}` : "p") : "w") : "-";
  const sig = JSON.stringify(info.map(i => i && (i.dead ? "d" : [i.n, Math.round(i.mor / 5), i.st, i.sel, i.lock, i.tl]))) + rein + UI.sel.length + "/" + aliveCorps().length;
  if (sig !== cardSig || force) {
    cardSig = sig;
    $("#cards").innerHTML = info.map((i, k) => !i ? `<div class="card empty" data-c="${k}"><b>-</b><div class="st">빈 칸</div></div>` : i.dead ? `<div class="card empty" data-c="${k}"><b>${i.C.name}</b><div class="st">전멸</div></div>` :
      `<div class="card${i.sel ? " sel" : ""}" data-c="${k}"><div class="nm">${i.C.name} <span>${i.tl}</span></div><b>${DN(i.n) >= 10000 ? (DN(i.n) / 1000).toFixed(1) + "k" : DN(i.n).toLocaleString()}</b><div class="st">${i.st}${i.lock ? " ·⏳" : ""}</div><div class="mor"><i style="width:${i.mor}%;background:${i.mor < 15 ? "#ff6b5b" : i.mor < 30 ? "#ffd36b" : "#7fd38a"}"></i></div></div>`).join("") +
      (av > 0 ? `<div class="card rein" data-rein="1"><b>+${av >= 1000 ? (av / 1000).toFixed(1) + "k" : av}</b><div class="st">지원군 출격</div></div>` : left > 0 ? `<div class="card rein off"><b>${left >= 1000 ? (left / 1000).toFixed(1) + "k" : left}</b><div class="st">${nextTr ? (nextTr.by === "time" ? `${Math.max(0, Math.ceil(nextTr.at - W.t))}초 후` : "거점 점령") : "대기"}</div></div>` : `<div class="card rein off"><b>-</b><div class="st">지원군 없음</div></div>`);
    const all = aliveCorps().length && UI.sel.length === aliveCorps().length;
    $("#allBtn").classList.toggle("on", !!all);
    renderStrip();
  }
}
// 2개 이상 군단 선택 시에만 나오는 묶음 전술 줄 (필요할 때만 표시)
function renderStrip() {
  const el = $("#strip"), list = selSquads();
  if (UI.sel.length < (OPT.stripMode === "one" ? 1 : 2) || !list.length || false /* 2026-12-06 사장님 "측면 공격 다시": 전군을 골라도 돌격·측면·방어 줄을 보여 줌 */) { el.style.display = "none"; return; } /* 2026-12-05 전군 선택은 '한 곳으로 보내기'만 — 전군 전술은 지휘 단추로 */
  el.style.display = "flex"; el.style.bottom = botH + "px";
  const lk = tacticLocked(list) > 0;
  el.innerHTML = RAD5.map(([k, n]) => `<button data-t="${k}" ${!canTactic(k, list) || lk ? "disabled" : ""}>${radName(k, n, list)}</button>`).join("") + `<button data-t="x" style="flex:.55">✕</button>`;
}
function hint() {
  const el = $("#hint"); const msg = UI.tip ? UI.tip.msg : UI.tut ? UI.tut.msg : "";
  el.innerHTML = msg || ""; el.style.display = msg ? "block" : "none";
}
// S01 튜토리얼: 단계마다 손가락 안내 애니메이션. 해당 조작을 실제로 해야 다음 단계로
function tutor() {
  const T = UI.tut; if (!T || !W) return;
  const A = W.squads.find(q => q.side === 0 && q.alive), E1 = W.squads.find(q => q.name === "E1"), P0 = W.points.find(p => p.kind === "point");
  const flagOf = () => { const C = A && W.corps[A.corps]; return C && C._flag ? C._flag : A && A._flag ? A._flag : A ? w2s(A.cx, A.cy) : [SW / 2, SH / 2]; };
  const set = (st, msg, coach) => { if (T.st !== st) { T.st = st; T.t0 = W.t; } T.msg = msg; UI.coach = coach; hint(); };
  if (T.st === 1) set(1, "① 파란 깃발을 <b>끌어서</b> 거점(점선 원)에 놓으세요<br><small>또는: 깃발을 한 번 누르고 → 거점을 누르기</small>", { kind: "drag", from: flagOf, to: () => w2s(P0.x, P0.y) });
  else if (T.st === 2) { if (P0.owner === 0 || (E1 && E1.active)) { UI.tutSlow = true; T.st = 3; T.t0 = W.t; return tutor(); } set(2, "거점 안에 5초 머물면 점령 → 지원군 해금", null); }
  else if (T.st === 3) { // G1.2.2: 하단 버튼이 기본 (길게 누르기는 숙련자용 단축)
    const sel = A && UI.sel.includes(A.corps);
    set(3, sel ? "② 적이 옵니다! 아래 <b>「방어」</b> 버튼을 누르세요<br><small>익숙해지면: 깃발 길게 누르기로도 됩니다</small>" : "② 적이 옵니다! 파란 깃발을 <b>한 번 누르세요</b>", sel ? { kind: "el", sel: '#strip button[data-t="defend"]' } : { kind: "tap", from: flagOf }); }
  else if (T.st === 4) { if (OPT.reserveMode === "auto") return set(5, "", null); if (reserveAvailable(W) > 0) return set(4, "③ 아래 <b>초록 칸</b>을 누르면 지원군 출격", { kind: "card" }); if (W.t - T.t0 > 25) return set(5, "", null); set(4, "지원군을 기다리며 버티세요 (방어 중)", null); }
  else if (T.st === 5) { const E = nearestEnemyTo(A ? A.cx : 375, A ? A.cy : 800); if (W.counts[0] >= 40 || (E1 && !E1.alive) || W.t - T.t0 > 30) set(6, "④ 깃발을 <b>적 부대 위로 끌어</b> 놓으면 공격", { kind: "drag", from: flagOf, to: () => E ? (E._flag || w2s(E.cx, E.cy)) : [SW / 2, topH + 80] }); else set(5, "병력이 모일 때까지 거점을 지키세요", null); }
  else if (T.st === 6) { const E = nearestEnemyTo(A ? A.cx : 375, A ? A.cy : 800); set(6, W.t - T.t0 > 12 ? "④ 깃발을 <b>적 부대 위로 끌어</b> 놓으면 공격<br><small>어렵다면: 깃발을 누른 뒤 적 부대를 누르기</small>" : T.msg, { kind: "drag", from: flagOf, to: () => E ? (E._flag || w2s(E.cx, E.cy)) : [SW / 2, topH + 80] }); }
  else if (T.st === 7) { if (W.t - T.t0 > 8) { UI.tut = null; UI.coach = null; hint(); return; } set(7, "잘하셨습니다! 남은 적을 무찌르거나 맨 위 적 본진을 점령하면 승리", null); }
}
function hintAfter(kind, method, tk) {
  const T = UI.tut; if (!T) return;
  const drag = method === "drag", radial = method && method.startsWith("radial");
  if (T.st === 1 && kind === "move") { // G1.2.2: 제스처를 강제하지 않음 — 끌기든 탭이든 바로 다음 단계
    T.st = 2; if (!drag) { T.viaTap = 1; CTL.tutAlt = (CTL.tutAlt || 0) + 1; toast("잘했어요! 깃발을 <b>끌어서</b> 놓으면 한 번에 됩니다"); } }
  else if (T.st === 3 && kind === "tactic" && tk === "defend") { UI.tutSlow = false; T.st = 4; T.t0 = W.t; if (!radial) toast("좋아요! 익숙해지면 깃발을 <b>길게 눌러</b> 바로 고를 수도 있어요"); }
  else if (T.st === 4 && kind === "reserve") { T.st = 5; T.t0 = W.t; }
  else if (T.st === 6 && kind === "attack") { T.st = 7; T.t0 = W.t; if (!drag) toast("깃발을 적 위로 <b>끌어서</b> 놓아도 공격합니다"); }
  tutor();
}
// 모든 전투 공통 팁: 탭만 쓰면 끌기를, 선택만 하면 길게 누르기를 보여 줌 (익숙해지면 안 나옴)
function toast(msg, sec = 3.2) { UI.tip = { msg, until: performance.now() + sec * 1000 }; CTL.tipsShown++; hint(); }
function tipDrag(list, tx, ty) {
  if (UI.tut || LEARN.drag >= 3 || performance.now() - (UI.lastTip || 0) < 25000) return; UI.lastTip = performance.now();
  const C = W.corps[list[0].corps]; toast("팁: 깃발을 <b>바로 끌어서</b> 놓으면 선택 없이 한 번에 이동");
  UI.coach = { kind: "drag", from: () => C._flag || w2s(list[0].cx, list[0].cy), to: () => w2s(tx, ty), until: performance.now() + 3600 };
}
function tipHold(cid) {
  if (UI.tut || LEARN.radial >= 3 || performance.now() - (UI.lastTip || 0) < 20000) return; UI.lastTip = performance.now();
  const C = W.corps[cid]; toast("팁: 깃발을 <b>길게 누르면</b> 방어·포위·돌격 메뉴");
  UI.coach = { kind: "hold", from: () => C._flag || [SW / 2, SH / 2], until: performance.now() + 3000 };
}
function hintTick() {
  if (UI.tut) tutor();
  if (UI.tip && performance.now() > UI.tip.until) { UI.tip = null; hint(); }
  if (UI.coach && UI.coach.until && performance.now() > UI.coach.until) UI.coach = null;
}
// 손가락 안내 그림 (끌기 · 길게 누르기 · 칸 누르기)
function drawCoach(c) {
  const K = UI.coach; if (!K) return; const now = performance.now();
  let from; try { from = K.from ? K.from() : null; } catch (e) { return; }
  const finger = (x, y, a, press) => { c.globalAlpha = a; c.fillStyle = "rgba(255,255,255,.92)"; c.strokeStyle = "#0d1115"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, press ? 11 : 13, 0, 6.3); c.fill(); c.stroke(); c.fillStyle = "#e3b653"; c.beginPath(); c.arc(x, y, 4, 0, 6.3); c.fill(); c.globalAlpha = 1; };
  if (K.kind === "drag" && from) {
    const to = K.to(); if (!to) return; const T = 1900, p = (now % T) / T;
    const k = p < 0.18 ? 0 : p > 0.78 ? 1 : (p - 0.18) / 0.6, e = k * k * (3 - 2 * k), x = from[0] + (to[0] - from[0]) * e, y = from[1] + (to[1] - from[1]) * e;
    c.strokeStyle = "rgba(255,255,255,.55)"; c.setLineDash([3, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(from[0], from[1]); c.lineTo(to[0], to[1]); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "rgba(227,182,83,.8)"; c.lineWidth = 2; c.beginPath(); c.arc(to[0], to[1], 16 + 6 * Math.sin(now / 200), 0, 6.3); c.stroke();
    finger(x, y + 18, p > 0.9 ? (1 - p) * 10 : 1, p >= 0.18 && p <= 0.78);
  } else if (K.kind === "hold" && from) {
    const T = 1600, p = (now % T) / T, k = Math.min(1, p / 0.55);
    c.strokeStyle = "#e3b653"; c.lineWidth = 4; c.beginPath(); c.arc(from[0], from[1], 22, -Math.PI / 2, -Math.PI / 2 + k * 6.283); c.stroke();
    if (p > 0.55) { for (const [, , ang] of RAD5) { const a = (p - 0.55) / 0.45, bx = from[0] + Math.cos(ang * Math.PI / 180) * 40 * a, by = from[1] + Math.sin(ang * Math.PI / 180) * 40 * a; c.globalAlpha = 1 - a * 0.6; c.fillStyle = "#cfd8df"; c.beginPath(); c.arc(bx, by, 6, 0, 6.3); c.fill(); c.globalAlpha = 1; } }
    finger(from[0], from[1] + 18, 1, p < 0.85);
  } else if (K.kind === "tap" && from) {
    const p = (now % 1100) / 1100; c.strokeStyle = "rgba(227,182,83,.9)"; c.lineWidth = 3; c.beginPath(); c.arc(from[0], from[1], 14 + p * 18, 0, 6.3); c.globalAlpha = 1 - p; c.stroke(); c.globalAlpha = 1;
    finger(from[0], from[1] + 18 - (p < 0.3 ? 4 : 0), 1, p < 0.3);
  } else if (K.kind === "el") {
    const el = document.querySelector(K.sel); if (!el) return; const r = el.getBoundingClientRect(), p = (now % 1100) / 1100;
    c.strokeStyle = "rgba(227,182,83,.95)"; c.lineWidth = 3; c.beginPath(); c.roundRect ? c.roundRect(r.left - 4 - p * 6, r.top - 4 - p * 6, r.width + 8 + p * 12, r.height + 8 + p * 12, 12) : c.rect(r.left - 4, r.top - 4, r.width + 8, r.height + 8); c.globalAlpha = 1 - p * 0.7; c.stroke(); c.globalAlpha = 1;
    finger(r.left + r.width / 2, r.top - 18 + Math.sin(now / 180) * 5, 1, false);
  } else if (K.kind === "card") {
    const el = document.querySelector(".card.rein:not(.off)"); if (!el) return; const r = el.getBoundingClientRect(), p = (now % 1200) / 1200;
    c.strokeStyle = "rgba(127,211,138,.9)"; c.lineWidth = 3; c.beginPath(); c.arc(r.left + r.width / 2, r.top + r.height / 2, r.width * 0.6 + p * 14, 0, 6.3); c.stroke();
    finger(r.left + r.width / 2, r.top - 16 + Math.sin(now / 180) * 5, 1, false);
  }
}
// 군단 칸: 누르기 = 그 군단만 선택(다시 누르면 해제) · 길게 누르기 = 선택에 더하기/빼기 · 두 번 누르기 = 그 군단으로 화면 이동
const cardTap = { t: 0, c: -1, lp: 0, lpDone: false };
$("#cards").addEventListener("pointerdown", e => {
  const el = e.target.closest(".card"); if (!el || !W || el.dataset.rein || el.classList.contains("empty")) return;
  const k = +el.dataset.c; cardTap.lpDone = false; clearTimeout(cardTap.lp); fbMark(e);
  cardTap.lp = setTimeout(() => { cardTap.lpDone = true; const i = UI.sel.indexOf(k); if (i >= 0) UI.sel.splice(i, 1); else UI.sel.push(k); if (navigator.vibrate) try { navigator.vibrate(12); } catch (er) {} updateUI(true); }, 420);
});
$("#cards").addEventListener("pointerup", () => clearTimeout(cardTap.lp));
$("#cards").addEventListener("pointercancel", () => clearTimeout(cardTap.lp));
$("#cards").addEventListener("click", e => {
  const el = e.target.closest(".card"); if (!el || !W || W.over) return;
  if (el.dataset.rein) { if (reserveAvailable(W) > 0) { enqueue({ k: "reserve" }); CTL.perCmd.push(CTL.touches - CTL.lastCmdTouch); CTL.lastCmdTouch = CTL.touches; hintAfter("reserve"); } return; }
  if (el.classList.contains("empty") || cardTap.lpDone) return;
  const k = +el.dataset.c, now = performance.now();
  if (cardTap.c === k && now - cardTap.t < 330) { // 두 번 누르기: 화면 이동
    if (!UI.sel.includes(k)) UI.sel = [k];
    const L = corpsLeader(W, W.corps[k]); if (L) { cam.x = L.cx; cam.y = L.cy; cam.followAt = performance.now(); }
    cardTap.t = 0; updateUI(true); return;
  }
  cardTap.c = k; cardTap.t = now;
  selectOnly(k);
});
$("#allBtn").onclick = e => { if (!W) return; fbMark(e); const all = aliveCorps().map(c => c.id); UI.sel = UI.sel.length === all.length ? [] : all; updateUI(true); };
$("#strip").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled || !W) return;
  if (b.dataset.t === "x") { UI.sel = []; updateUI(true); return; }
  cmdTactic(b.dataset.t, selSquads(), "strip"); updateUI(true);
});
/* 2026-12-06 사장님 "무쌍 옆에 돌격·방어·후퇴·측면": 고른 군단이 있으면 그 군단만, 없으면 전군. 지휘(누른 채 밀기) 대신 */
const QCMD = { DIR: { charge: "up", defend: "left", retreat: "right" },
  run(k) { if (!W || W.over) return; const sel = UI.sel.length ? selSquads() : null;
    if (sel && sel.length) cmdTactic(k, sel, "strip"); else if (QCMD.DIR[k]) cmdPick(QCMD.DIR[k]); else cmdTactic(k, cmdArmy(), "strip");
    updateUI(true); } };
/* 지휘 단추: 누르면 왼쪽 위로 부채꼴(위 돌격 → 측면 → 방어 → 왼쪽 후퇴), 고르면 닫힘, 바깥 누르면 취소 */
QCMD.ANG = [90, 120, 150, 180]; QCMD.R = 130;
QCMD.open = on => { document.body.classList.toggle("qopen", on); UI.qOpen = on; if (!on) return; const r = $("#qBtn").getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  [...document.querySelectorAll("#qcmd button")].forEach((b, k) => { const a = QCMD.ANG[k] * Math.PI / 180; b.style.left = (cx + Math.cos(a) * QCMD.R - 28) + "px"; b.style.top = (cy - Math.sin(a) * QCMD.R - 28) + "px"; }); };
$("#qBtn").addEventListener("click", e => { e.stopPropagation(); QCMD.open(!UI.qOpen); });
$("#qVeil").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); QCMD.open(false); });
$("#qcmd").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; QCMD.open(false); QCMD.run(b.dataset.q); });
$("#heavyBtn").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); if (W && !W.over) enqueue({ k: "heavy" }); });
$("#slowBtn").onclick = () => { UI.slow = !UI.slow; $("#slowBtn").classList.toggle("on", UI.slow); showBanner(UI.slow ? "느리게 · 시간 0.35배" : "원래 속도"); };
$("#camBtn").onclick = () => { if (UI.ov) toggleOverview(); UI.autoCam = true; UI.manualZoom = false; cam.followAt = 0; cam.level = -1; zoomForCount(true); showBanner(W && W.heroI !== undefined && W.alive[W.heroI] ? "내 장수를 따라감" : "내 군대를 따라감"); };

// ---- 전장 터치: 깃발 끌기 = 이동/공격 · 길게 = 전술 메뉴 · 빈 곳 끌기 = 화면 이동 · 두 손가락 = 확대/축소 ----
const PT = new Map();
function inField(y) { return y >= topH && y <= SH - botH; }
function openRadial(S, pressing, e) {
  hidePick(); UI.pick = null;
  const list = UI.sel.includes(S.corps) ? selSquads() : (UI.sel = [S.corps], corpsSquads(S.corps));
  const [fx, fy] = S._flag || W.corps[S.corps]._flag || w2s(S.cx, S.cy);
  const cx = Math.max(RR + RB + 6, Math.min(SW - RR - RB - 6, fx)), cy = Math.max(topH + RR + RB + 26, Math.min(SH - botH - RR - RB - 6, fy));
  const ok = {}; for (const [k] of radItems()) ok[k] = canTactic(k, list);
  UI.radial = { S, list, cx, cy, fx, fy, pressing, hi: null, aim: null, ok, left: false, label: UI.sel.length > 1 ? `${UI.sel.length}군단` : W.corps[S.corps].name, t0: performance.now() };
  CTL.menuOpen++; if (navigator.vibrate) try { navigator.vibrate(15); } catch (er) {}
  fbMark(e); updateUI(true);
}
function radialHit(R, x, y) {
  let best = null, bd = RB + 12;
  for (const [k, , ang] of radItems()) {
    const [bx, by] = radPos(R, ang), d = Math.hypot(bx - x, by - y);
    if (ang === null) { if (d < 26 && (!R.pressing || R.left)) return k; continue; } // 가운데 버튼은 손가락이 한 번 밖으로 나갔다 돌아왔거나 탭할 때만
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}
function closeRadial(cancel) { if (cancel) CTL.menuCancel++; UI.radial = null; }
function execRadial(R, kind, aimed) {
  if (!R.ok[kind]) { closeRadial(true); return; }
  const done = cmdTactic(kind, R.list, aimed ? "radialAim" : R.pressing ? "radialDrag" : "radialTap", aimed ? R.aim : null);
  UI.radial = null; if (!done) CTL.menuCancel++; updateUI(true);
}
function dragList(S) { return UI.sel.includes(S.corps) ? selSquads() : corpsSquads(S.corps); }
function updateDragPreview() {
  const g = UI.g; if (!g || g.type !== "flagDrag") return;
  if (!inField(g.ly)) { UI.preview = { list: g.list, cancel: [g.lx, g.ly] }; return; }
  const E = hitSquad(g.lx, g.ly, 1);
  if (E) { UI.preview = { list: g.list, attack: E }; return; }
  const [wx, wy] = s2w(g.lx, g.ly);
  UI.preview = { list: g.list, targets: groupTargets(g.list, wx, wy, [g.S.cx, g.S.cy], OPT.groupLayout) };
}
ovC.addEventListener("pointerdown", e => {
  if (!W || W.over || paused) return;
  try { ovC.setPointerCapture(e.pointerId); } catch (er) {}
  PT.set(e.pointerId, { x: e.clientX, y: e.clientY });
  hidePick();
  if (PT.size === 2) { // 두 손가락: 확대/축소로 전환, 진행 중인 명령 미리보기 취소
    const g = UI.g; if (g && (g.type === "flagDrag" || (g.type === "flagPress"))) CTL.pinchCancel++;
    if (UI.radial && UI.radial.pressing) { UI.radial = null; CTL.pinchCancel++; }
    clearTimeout(g && g.lp); UI.preview = null;
    const [a, b] = [...PT.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    UI.g = { type: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: cam.zf, w: s2w(mx, my) }; UI.pinching = true; CTL.pinches++; return;
  }
  if (PT.size > 2) return;
  const x = e.clientX, y = e.clientY;
  if (UI.radial && !UI.radial.pressing) { // 탭 방식 메뉴가 열려 있음
    const R = UI.radial, k = radialHit(R, x, y);
    if (k && OPT.menuMode !== "drag") execRadial(R, k, false); else closeRadial(true);
    UI.g = { type: "consumed" }; return;
  }
  if (!inField(y)) { UI.g = null; return; }
  const pk = pickAlly(x, y), S = pk.best;
  if (S) {
    if (UI.pick) { UI.pick = null; showBanner("집결 취소"); }
    const g = UI.g = { type: "flagPress", S, key: UI.agg || S === pk.leader ? "c" + S.corps : "s" + S.id, amb: pk.amb, cands: pk.cands, x0: x, y0: y, lx: x, ly: y, t0: performance.now(), id: e.pointerId };
    g.lp = setTimeout(() => { if (UI.g === g && g.type === "flagPress") { g.type = "radial"; openRadial(S, OPT.menuMode !== "tap", null); } }, OPT.longMs);
    fbMark(e); return;
  }
  let nearFlag = false; for (const q of W.squads) if (q.alive && q.side === 0 && q._flag && Math.hypot(q._flag[0] - x, q._flag[1] - y) < OPT.flagR * 1.8) nearFlag = true;
  UI.g = { type: "ground", x0: x, y0: y, cx: cam.x, cy: cam.y, moved: false, nearFlag, t0: performance.now() };
});
ovC.addEventListener("pointermove", e => {
  const p = PT.get(e.pointerId); if (!p || !W) return; p.x = e.clientX; p.y = e.clientY;
  const g = UI.g; if (!g) return;
  const x = e.clientX, y = e.clientY;
  if (g.type === "pinch") {
    if (PT.size < 2) return; const [a, b] = [...PT.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    cam.tz = cam.zf = Math.max(0.3, Math.min(5, g.z0 * d / g.d0)); cam.z = cam.zf * baseZ(); UI.manualZoom = true;
    cam.x = g.w[0] - (mx - SW / 2) / cam.z; cam.y = g.w[1] - (my - topH - (SH - topH - botH) / 2) / cam.z; cam.followAt = performance.now(); clampCam(); return;
  }
  if (g.type === "flagPress") {
    if (Math.hypot(x - g.x0, y - g.y0) > 12) { clearTimeout(g.lp); g.type = "flagDrag"; g.list = dragList(g.S); if (!UI.sel.includes(g.S.corps)) UI.sel = [g.S.corps]; fbMark(e); updateUI(true); }
    else return;
  }
  if (g.type === "flagDrag") { g.lx = x; g.ly = y; updateDragPreview(); return; }
  if (g.type === "radial") {
    const R = UI.radial; if (!R || !R.pressing || OPT.menuMode === "tap") return;
    const dc = Math.hypot(x - R.cx, y - R.cy); if (dc > 40) R.left = true;
    const aimable = R.hi === "charge" || R.hi === "flank" || (R.hi === "rally" && corpsCount(R.list) > 1);
    if (R.aim || (aimable && dc > RR + RB + 26)) { if (dc < RR - 10) { R.aim = null; R.hi = radialHit(R, x, y); } else R.aim = { x, y }; return; }
    const k = radialHit(R, x, y); if (k !== R.hi) { R.hi = k; if (k) fbMark(e); }
    return;
  }
  if (g.type === "ground") {
    if (!g.moved && Math.hypot(x - g.x0, y - g.y0) > 12) { g.moved = true; CTL.pans++; if (g.nearFlag) CTL.panConflict++; }
    if (g.moved) { cam.followAt = performance.now(); cam.y = g.cy - (y - g.y0) / cam.z; cam.x = g.cx - (x - g.x0) / cam.z; clampCam(); }
  }
});
function selectOnly(c) { UI.sel = UI.sel.length === 1 && UI.sel[0] === c ? [] : [c]; if (UI.sel.length) tipHold(c); updateUI(true); }
function endPointer(e, cancelled) {
  const had = PT.delete(e.pointerId); const g = UI.g; if (!had || !W) return;
  if (g && g.type === "pinch") { if (PT.size === 0) { UI.g = null; UI.pinching = false; } return; }
  if (PT.size > 0) return;
  UI.g = null; if (!g) return;
  const x = e.clientX, y = e.clientY;
  if (cancelled) { clearTimeout(g.lp); UI.preview = null; if (UI.radial && UI.radial.pressing) UI.radial = null; return; }
  if (g.type === "flagPress") { clearTimeout(g.lp); // 깃발 짧게 누름 = 선택. 겹친 군단이 비슷하게 가까우면 고르는 작은 창
    if (g.amb && g.cands.length > 1) { showPick(x, y, g.cands); fbMark(e); return; }
    selectOnly(g.S.corps); fbMark(e); return; }
  if (g.type === "flagDrag") {
    UI.preview = null;
    if (!inField(y) || Math.hypot(x - g.x0, y - g.y0) < 24) { CTL.uiDropCancel++; showBanner("명령 취소"); return; } // 버튼 위나 제자리에 놓으면 취소
    const list = g.list.filter(q => q.alive); if (!list.length) return;
    const E = hitSquad(x, y, 1);
    if (E) cmdAttack(list, E, "drag"); else { const [wx, wy] = s2w(x, y); cmdMove(list, wx, wy, [g.S.cx, g.S.cy], "drag"); }
    fbMark(e); updateUI(true); return;
  }
  if (g.type === "radial") {
    const R = UI.radial; if (!R) return;
    if (OPT.menuMode === "tap") { R.pressing = false; return; }
    if (R.aim && R.hi) return execRadial(R, R.hi, true);
    if (R.hi) return execRadial(R, R.hi, false);
    if (OPT.menuMode === "drag") { closeRadial(true); return; }
    R.pressing = false; return; // 둘 다: 손을 떼면 메뉴가 남고 탭으로 고름
  }
  if (g.type === "ground" && !g.moved && inField(y)) { // 빈 전장 탭
    if (UI.pick) { const pk = UI.pick; UI.pick = null; cmdTactic(pk.kind, pk.list.filter(q => q.alive), pk.method, null, s2w(x, y)); fbMark(e); updateUI(true); return; }
    const list = selSquads();
    if (!list.length) { CTL.emptyTap++; return; }
    const E = hitSquad(x, y, 1);
    if (E) cmdAttack(list, E, "tap"); else { const [wx, wy] = s2w(x, y); cmdMove(list, wx, wy, null, "tap"); }
    fbMark(e); updateUI(true);
  }
}
ovC.addEventListener("pointerup", e => endPointer(e, false));
ovC.addEventListener("pointercancel", e => endPointer(e, true));
$("#pick").addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !W) return; hidePick(); selectOnly(+b.dataset.pc); });
// R03: 전장 전체 보기 (한 번 누르면 전체, 다시 누르면 원래 자리로)
function toggleOverview() {
  if (!W) return; const A0 = { x: cam.x, y: cam.y, z: cam.zf }; /* 2026-12-03: 순간이동하던 화면 전환을 0.35초 부드럽게 (버벅이는 느낌) */
  if (!UI.ov) { { const A = UI.camAnim; UI.ov = { x: A ? A.x1 : cam.x, y: A ? A.y1 : cam.y, tz: A ? A.z1 : cam.tz, mz: UI.manualZoom, ac: UI.autoCam }; } /* 2026-12-05 사장님 "돌아가기 눌러도 화면이 작게": 화면이 움직이는 도중(시작 연출·확대 따라가기)의 값을 저장하던 것 → 목표값 저장 */ const vh = SH - topH - botH; const D = W.def; if (D.journey) { /* 여정: 맵 바깥(검은 끝)으로 튀지 않게 — 0장은 다닐 수 있는 곳 전체, 그 뒤는 가로를 꽉 채우고 내 장수 쪽을 보여 줌 */ const bw = D.bx0 !== undefined ? D.bx1 - D.bx0 + 80 : 750, bh = D.by0 !== undefined ? D.by1 - D.by0 + 80 : W.FH, hy = W.heroI !== undefined ? W.y[W.heroI] : W.FH / 2;
      cam.tz = cam.zf = Math.max(0.3, D.bx0 !== undefined ? Math.min(vh / (bh * baseZ()), SW / (bw * baseZ())) : SW / (bw * baseZ())); cam.z = cam.zf * baseZ(); cam.x = D.bx0 !== undefined ? (D.bx0 + D.bx1) / 2 : 375; cam.y = D.by0 !== undefined ? (D.by0 + D.by1) / 2 : hy; }
    else { cam.tz = cam.zf = Math.max(0.3, Math.min(vh / ((W.FH + 120) * baseZ()), SW / (800 * baseZ()))); cam.z = cam.zf * baseZ(); cam.x = 375; cam.y = W.FH / 2; } UI.manualZoom = true; UI.autoCam = false; CTL.overview++; }
  else { const o = UI.ov; UI.ov = null; cam.x = o.x; cam.y = o.y; UI.manualZoom = o.mz; UI.autoCam = o.ac; if (o.mz) cam.tz = o.tz; else zoomForCount(true); cam.zf = cam.tz; cam.z = cam.zf * baseZ(); } /* 손으로 확대하지 않았으면 병력 수에 맞는 원래 확대로 */
  $("#ovBtn").classList.toggle("on", !!UI.ov); clampCam(); UI.camAnim = { x0: A0.x, y0: A0.y, z0: A0.z, x1: cam.x, y1: cam.y, z1: cam.zf, t0: performance.now(), d: 350 }; cam.x = A0.x; cam.y = A0.y; cam.zf = A0.z; cam.z = cam.zf * baseZ();
}
$("#ovBtn").onclick = toggleOverview;
document.addEventListener("pointerdown", () => { if (running && W && !W.over) CTL.touches++; }, true);

$("#pauseBtn").onclick = () => { if (!W) return; paused = !paused; $("#pauseBtn").classList.toggle("on", paused); if (paused) showPause(); else $("#panel").style.display = "none"; };
function showPause() {
  panel(`<h1>일시정지</h1><div class="row"><button class="btn main" id="pRes">계속</button></div><div class="row"><button class="btn" id="pRestart">다시 시작</button><button class="btn" id="pMenu">전투 선택</button></div><div class="row"><button class="btn" id="pOpt">조작 옵션</button><button class="btn" id="pPerf">성능 표시 켜기/끄기</button></div><h2>지금까지의 조작 기록</h2>${ctlTable()}`);
  $("#pRes").onclick = () => { paused = false; $("#pauseBtn").classList.remove("on"); $("#panel").style.display = "none"; };
  $("#pRestart").onclick = () => { paused = false; $("#pauseBtn").classList.remove("on"); startBattle(curId, curOpts); };
  $("#pMenu").onclick = () => { paused = false; running = false; $("#pauseBtn").classList.remove("on"); showMenu(); };
  $("#pOpt").onclick = () => showOptions(showPause);
  $("#pPerf").onclick = () => { const el = $("#perf"); el.style.display = el.style.display === "none" ? "block" : "none"; };
}
// 조작 기록 표
function latStats() { const a = [...CTL.lat].sort((x, y) => x - y); if (!a.length) return { n: 0, avg: 0, p95: 0, max: 0, over: 0 }; return { n: a.length, avg: a.reduce((s, v) => s + v, 0) / a.length, p95: a[Math.floor(a.length * 0.95)], max: a[a.length - 1], over: a.filter(v => v > 100).length }; }
function ctlSummary() {
  const c = CTL.cmd, total = Object.values(c).reduce((s, v) => s + v, 0), pc = CTL.perCmd.length ? CTL.perCmd.reduce((s, v) => s + v, 0) / CTL.perCmd.length : 0, L = latStats();
  return { total, pc, L, c };
}
function ctlTable() {
  const { total, pc, L, c } = ctlSummary();
  return `<table>
  <tr><td>명령 수 (끌기 · 탭 · 메뉴 탭 · 메뉴 끌기 · 겨누기 · 하단 줄)</td><td class="n">${total} (${c.drag} · ${c.tap} · ${c.radialTap} · ${c.radialDrag} · ${c.radialAim} · ${c.strip})</td></tr>
  <tr><td>명령 1개당 평균 터치 수</td><td class="n">${pc.toFixed(2)}</td></tr>
  <tr><td>첫 화면 반응 (평균 / 느린5% / 최대, 100ms 초과)</td><td class="n ${L.max > 100 ? "warn" : "good"}">${L.n ? `${L.avg.toFixed(0)} / ${L.p95.toFixed(0)} / ${L.max.toFixed(0)}ms (${L.over}회)` : "-"}</td></tr>
  <tr><td>오입력 의심 (1.5초 안에 다른 곳으로 정정)</td><td class="n">${CTL.fixes}</td></tr>
  <tr><td>빈 터치 (선택 없이 전장 누름)</td><td class="n">${CTL.emptyTap}</td></tr>
  <tr><td>명령 취소 (메뉴 닫음 · 두 손가락 · 버튼 위/제자리에 놓음)</td><td class="n">${CTL.menuCancel} · ${CTL.pinchCancel} · ${CTL.uiDropCancel}</td></tr>
  <tr><td>화면 이동 충돌 의심 (깃발 근처에서 시작한 화면 이동)</td><td class="n">${CTL.panConflict} / 화면 이동 ${CTL.pans}회</td></tr>
  <tr><td>전술 재정비 중 막힘 · 메뉴 연 횟수 · 확대/축소</td><td class="n">${CTL.lockBlocked} · ${CTL.menuOpen} · ${CTL.pinches}</td></tr>
  <tr><td>전술 모드(0.35배) 사용 시간</td><td class="n">${CTL.slowSec.toFixed(0)}초</td></tr></table>`;
}
function ctlText() {
  const { total, pc, L, c } = ctlSummary();
  return `조작: 명령 ${total} (끌기${c.drag} 탭${c.tap} 메뉴탭${c.radialTap} 메뉴끌기${c.radialDrag} 겨누기${c.radialAim} 하단줄${c.strip}) · 명령당 터치 ${pc.toFixed(2)} · 반응 평균${L.avg.toFixed(0)}/95%${L.p95.toFixed(0)}/최대${L.max.toFixed(0)}ms(100ms초과 ${L.over}) · 정정 ${CTL.fixes} · 빈터치 ${CTL.emptyTap} · 취소 메뉴${CTL.menuCancel}/두손가락${CTL.pinchCancel}/버튼위${CTL.uiDropCancel} · 화면이동 충돌 ${CTL.panConflict}/${CTL.pans} · 재정비막힘 ${CTL.lockBlocked} · 전술모드 ${CTL.slowSec.toFixed(0)}초\n옵션: ${JSON.stringify(OPT)}`;
}
// 조작 옵션 (방식 비교용)
const OPT_UI = [
  ["menuMode", "전술 메뉴 고르는 법", [["both", "둘 다"], ["tap", "탭만"], ["drag", "끌어 놓기만"]], "끌어 놓기: 손을 안 떼고 한 번에 끝(빠름, 손가락이 메뉴를 가림). 탭: 메뉴를 보고 고름(정확, 한 번 더 누름). 둘 다: 끌다 놓으면 실행, 그냥 떼면 메뉴가 남음."],
  ["longMs", "길게 누르기 시간", [[250, "0.25초"], [350, "0.35초"], [500, "0.5초"]], "짧으면 메뉴가 빨리 뜨지만 끌기 전에 잘못 열릴 수 있음."],
  ["flagR", "깃발 터치 반경", [[22, "22px (지름 44)"], [28, "28px (지름 56)"], [36, "36px (지름 72)"]], "크면 잡기 쉽지만 붙어 있는 부대끼리 헷갈림. 실제 폰으로 정해야 함."],
  ["groupLayout", "여러 군단 이동 배치", [["keep", "지금 모양 유지"], ["line", "전투 대형"]], "모양 유지: 예측 쉬움. 전투 대형: 방패 앞·창 다음·궁 뒤·기병 양날개로 자동 정렬."],
  ["slowMode", "전술 모드 (0.35배)", [["button", "위쪽 「느리게」 버튼"], ["radial", "메뉴 여는 동안 자동"], ["off", "끔"]], "메뉴 자동: 생각할 때만 느려져 흐름이 덜 끊김. 버튼: 원할 때 켜고 끔."],
  ["edgePan", "깃발 끌 때 가장자리 화면 이동", [[false, "끔"], [true, "켬"]], "켜면 화면 밖 먼 곳까지 한 번에 보낼 수 있지만, 화면이 움직이는 느낌이 있음."],
  ["showHit", "터치 영역 표시", [[false, "끔"], [true, "켬"]], "깃발 터치 범위를 원으로 보여 줌 (조정용)."],
  ["radialLayout", "전술 메뉴 배치", [["five", "5방향 (현재)"], ["four", "4방향 + 가운데"]], "4방향: 위 돌격·오른쪽 포위·아래 후퇴·왼쪽 방어, 가운데 재정비/집결. 방향이 단순해 손으로 외우기 쉬움."],
  ["stripMode", "아래 명령 줄", [["one", "군단 1개 선택부터"], ["multi", "2개 이상일 때만"]], "1개부터: 탭만 써도 방어·포위가 보임(처음 하는 사람용). 2개 이상: 화면이 더 넓음."],
  ["flagMode", "깃발 표시", [["auto", "축소하면 군단만"], ["corps", "항상 군단만"], ["squad", "항상 부대마다"]], "군단만: 깃발 최대 5개로 깔끔. 부대마다: 세부 위치를 보기 쉬움(지휘는 어차피 군단 단위)."],
  ["stratView", "전략 지휘 강조", [["slow", "전술 모드일 때"], ["always", "항상"], ["off", "끔"]], "군단 경계·병력·사기·경로·목표를 크게. 병사는 어둡게. 전투 계산은 같음."],
  ["reserveMode", "지원군 투입", [["manual", "직접 (칸 누르기)"], ["auto", "해금되면 자동 합류"]], "직접: 언제 넣을지가 전략이 됨. 자동: 신경 쓸 것이 줄어듦."],
  ["focus", "궁병 집중 사격 (실험)", [[false, "끔"], [true, "켬"]], "켜면 궁병이 앞줄을 노려 실제로 죽는 병사가 늘어남. 실험 결과 궁병이 너무 강해져 기본은 끔."],
  ["match", "상성 비교안", [["A", "A (2.2·2.0·0.35)"], ["B", "B (1.8·1.7·0.55)"], ["C", "C (1.8·1.85·0.35)"], ["data", "데이터 편집값"]], "창→기병 · 기병→궁병 · 궁병→방패 배율. 다음 전투부터 적용."],
];
function showOptions(back) {
  panel(`<h1>조작 옵션</h1><p>비교 시험용입니다. 기기에 저장되며 결과 복사에 함께 기록됩니다.</p>${OPT_UI.map(([k, name, vals, tip]) => `<h2 style="margin-top:12px">${name}</h2><div class="row">${vals.map(([v, l]) => `<button class="btn${OPT[k] === v ? " on gold" : ""}" data-ok="${k}" data-ov='${JSON.stringify(v)}'>${l}</button>`).join("")}</div><p style="margin-top:2px">${tip}</p>`).join("")}
  <div class="row" style="margin-top:14px"><button class="btn" id="oReset">기본값</button><button class="btn main" id="oBack">닫기</button></div>`);
  document.querySelectorAll("[data-ok]").forEach(b => b.onclick = () => { OPT[b.dataset.ok] = JSON.parse(b.dataset.ov); saveOpt(); if (W && running) $("#slowBtn").style.display = OPT.slowMode === "button" ? "" : "none"; showOptions(back); });
  $("#oReset").onclick = () => { OPT = Object.assign({}, OPT_DEF); saveOpt(); showOptions(back); };
  $("#oBack").onclick = () => back ? back() : ($("#panel").style.display = "none");
}

function panel(html) { const p = $("#panel"), head = ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [0, html.slice(0, 40)])[1]).replace(/<[^>]*>/g, ""), same = p.style.display === "block" && p._head === head, y = p.scrollTop; p.innerHTML = html; p.style.display = "block"; p._head = head; p.scrollTop = same ? y : 0; } /* 같은 화면을 다시 그릴 때(병력 추가 등)는 스크롤 유지 */
let curOpts = {};

// 결과 화면 + 모의 광고
const ALL_LOGS = [];
// 실기기 성능 기록: 평균·최저 FPS, 느린 프레임 비율, 최대 동시 병력 → 결과창에 표시 + 복사
const PREC = {}; function resetPrec() { Object.assign(PREC, { wid: W, n: 0, sum: 0, slow: 0, hitch: 0, sec: 0, secN: 0, minFps: 999, peak: 0 }); return PREC; }
function precText() { const R = PREC; if (!R.n) return ""; const avg = 1000 / (R.sum / R.n); return `[천군 성능] ${W.def.name || W.def.id} · ${navigator.userAgent.match(/iPhone|iPad|Android|Mac|Windows/)?.[0] || "?"} · 평균 ${avg.toFixed(0)}fps · 최저(1초) ${R.minFps === 999 ? "-" : R.minFps.toFixed(0)}fps · 느린 프레임(20ms↑) ${(R.slow / R.n * 100).toFixed(1)}% · 끊김(50ms↑) ${R.hitch}회 · 최대 동시 ${R.peak}명 · 화질 ${qLevel} · ${Math.round(R.sum / 1000)}초`; }
function precHtml() { const t = precText(); if (!t) return ""; return `<div style="margin-top:8px;font-size:12px;color:var(--sub);text-align:left;background:#0004;border-radius:8px;padding:8px">${t.replace("[천군 성능] ", "")}</div><div class="row"><button class="btn" id="precCopy">성능 기록 복사</button></div>`; }
function precBind() { const b = $("#precCopy"); if (!b) return; b.onclick = () => { const t = precText(); const done = () => { b.textContent = "복사됨 — 채팅에 붙여넣기"; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => { fb(); }); else fb();
  function fb() { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); done(); } catch (e) {} a.remove(); } }; }
/** 결과 화면을 띄우다 오류가 나도(폰 소리 장치 등) 화면이 "적 진형 붕괴"에서 멈춘 채 남지 않게: 실패하면 결과만 돌려보내는 간단한 화면 (2026-12-06 사장님 "적 진형 붕괴에서 멈춘다") */
function safeResult() { try { showResult(); } catch (e) { console.error("showResult", e); try { if (W.def.ext) ExtBattle.finish(W); else panel(`<div class="resbox"><h2>${W.result && W.result.win ? "승리" : "패배"}</h2></div>`); } catch (e2) { console.error(e2); } } }
function showResult() {
  try { SFX.amb(false); SFX.play(W.result && W.result.win ? "win" : "lose"); } catch (e) { console.warn("result sfx", e); } /* 2026-12-05 승리·패배 소리 (소리 오류로 결과 화면이 막히지 않게) */
  if (curOpts && curOpts.g2 !== undefined) return g2Result();
  if (W.def.ext) return ExtBattle.finish(W); /* 전략 화면이 띄운 전투: 결과를 돌려보낸다 */
  if (W.def.journey) return jResult();
  if (W.def.prologue) { addPlayTime(W.result.t); const win = W.result.win; panel(`<div class="resbox" style="text-align:center">${win ? `<p style="font-size:18px;line-height:1.9">…그날, 관군은 크게 졌다.<br>살아남은 것은 나 혼자뿐이었다.</p><p style="color:var(--sub)">며칠을 떠돌다 닿은 작은 마을.<br>그곳에도 칼을 든 자들이 있었다.</p><p style="font-size:13px;color:var(--sub)">언젠가 저 평원의 대군을 내가 이끌게 될 줄은 그때는 몰랐다.</p>` : `<h1 class="bad">쓰러졌다…</h1><p>대군 속에서 길을 잃었다. 다시 해 보자.</p>`}
    <table><tr><td>내가 벤 적</td><td class="n">${W.stats.heroKills || 0}명</td></tr><tr><td>전장에 나온 병력 (누적)</td><td class="n">${fmt(W.squads.reduce((n, S) => n + S.n0, 0))}명</td></tr><tr><td>한 번에 싸운 최대 병력</td><td class="n">${fmt(W.stats.peak || 0)}명</td></tr><tr><td>걸린 시간</td><td class="n">${Math.round(W.result.t)}초</td></tr></table></div>
    <div class="row">${!win && W.pro && W.pro.st >= 6 ? `<button class="btn main" id="proEsc">탈출 구간부터 다시</button>` : ""}${win ? `<button class="btn main" id="proNext">여정 시작 · 마을로</button>` : ""}<button class="btn ${!win && !(W.pro && W.pro.st >= 6) ? "main" : ""}" id="proAgain">${win ? "다시 보기" : "처음부터 다시"}</button><button class="btn" id="proMenu">처음 화면</button></div>`);
    if ($("#proEsc")) $("#proEsc").onclick = () => startBattle("M1P", Object.assign({}, curOpts, { def: Object.assign({}, SCN.M1P, { proSkip: true, brief: ["본진이 무너지기 직전이다.", "남쪽으로 탈출하라!"] }) }));
    $("#proAgain").onclick = () => startBattle("M1P", curOpts); if ($("#proNext")) $("#proNext").onclick = () => { running = false; JP = jLoad() || jNew(); jSave(); jStart(); }; /* 프롤로그 → 0-1 바로 */ $("#proMenu").onclick = () => { running = false; showMenu(); }; $("#panel .resbox").insertAdjacentHTML("afterend", precHtml()); precBind(); return; }
  const r = W.result, s = W.stats; ALL_LOGS.push(...W.log); saveUserReplay();
  if (perfMode && perfMode.long) { perfMode.loops++; autoQ.done = true; startBattle(curId, curOpts); return; }
  const cmds = Object.entries(s.cmds).map(([k, v]) => `${{ move: "이동", attack: "공격", defend: "방어", charge: "돌격", flank: "포위", retreat: "후퇴" }[k] || k} ${v}`).join(", ") || "없음";
  const perfT = perfMode ? `<h2>성능 기록</h2><table><tr><th>시점</th><th class="n">개체</th><th class="n">FPS</th><th class="n">느린5%</th><th class="n">계산</th><th class="n">그리기</th></tr>${perfMode.rows.map(r => `<tr><td>${r.at}</td><td class="n">${r.n}</td><td class="n">${r.fps}</td><td class="n">${r.p95}</td><td class="n">${r.sim}</td><td class="n">${r.draw}</td></tr>`).join("")}</table>` : "";
  panel(`<div class="resbox"><h1 class="${r.win ? "good" : "bad"}">${r.win ? (winGrade(W) || WG[1]).t : "패배"} <small style="font-size:14px;color:var(--sub)">${r.why} · ${r.t}초</small></h1>
  <table><tr><td>아군 최대 병력</td><td class="n">${s.maxAlly.toLocaleString()}</td></tr><tr><td>아군 손실 / 남은 병력 (부상: 체력 절반 이하)</td><td class="n">${r.lost[0].toLocaleString()} / ${r.left[0].toLocaleString()} (부상 ${(r.injured || [0])[0].toLocaleString()})</td></tr>
  <tr><td>적 손실 / 남은 병력</td><td class="n">${r.lost[1].toLocaleString()} / ${r.left[1].toLocaleString()}</td></tr><tr><td>지원군 투입</td><td class="n">${W.reserve.deployed.toLocaleString()} / ${W.reserve.total.toLocaleString()}</td></tr>
  <tr><td>명령</td><td class="n">${cmds}</td></tr><tr><td>사기 큰 변화</td><td class="n">${s.morale.length}회</td></tr>
  <tr><td>병력 회계 불일치 / 지원군 중복</td><td class="n ${s.mismatch || s.dupGrant ? "bad" : "good"}">${s.mismatch} / ${s.dupGrant}</td></tr><tr><td>결과 해시 (화질과 무관해야 함)</td><td class="n">${r.hash}</td></tr></table></div>
  <h2>전공 ${r.merit.toLocaleString()} · 모집 ${r.recruit.toLocaleString()}</h2>
  ${r.win ? `<div class="row"><button class="btn gold" id="adPost">광고 보고 모집 +50% (모의)</button></div>` : ""}
  <h2>사장님 평가 (결과 복사에 포함)</h2>${RATE.map(([k, n, lo, hi]) => `<div class="row" style="flex-wrap:nowrap"><span style="min-width:92px;font-size:13px">${n}<br><small style="color:var(--sub)">${lo} ↔ ${hi}</small></span>${[1, 2, 3, 4, 5].map(v => `<button class="btn" style="min-width:0" data-rk="${k}" data-rv="${v}">${v}</button>`).join("")}</div>`).join("")}
  <h2>조작 기록</h2>${ctlTable()}
  <h2>재현 검증</h2><p id="rpMsg">같은 시드 + 같은 틱에 같은 명령(${W.cmdLog.length}개)을 다시 넣어 화면 없이 계산합니다.</p><div class="row"><button class="btn" id="rpBtn">재현 검증 실행</button></div>
  ${perfT}
  <div class="row"><button class="btn main" id="rAgain">다시 하기</button><button class="btn" id="rMenu">전투 선택</button></div>
  <div class="row"><button class="btn" id="rCopy">결과 복사 (지피티·베파에게)</button></div>`);
  { const rb = $("#panel .resbox"); if (rb) { rb.insertAdjacentHTML("afterend", precHtml()); precBind(); } } $("#rAgain").onclick = () => startBattle(curId, curOpts); $("#rMenu").onclick = () => { running = false; showMenu(); };
  $("#rCopy").onclick = () => copy(resultText(), $("#rCopy"));
  W.rating = W.rating || {}; document.querySelectorAll("[data-rk]").forEach(b => b.onclick = () => { W.rating[b.dataset.rk] = +b.dataset.rv; document.querySelectorAll(`[data-rk="${b.dataset.rk}"]`).forEach(x => x.classList.toggle("gold", x === b)); });
  const runRp = () => { $("#rpMsg").textContent = "계산 중…"; setTimeout(() => { const v = replayCheck(); W.replayOk = v; $("#rpMsg").innerHTML = `<span class="${v.ok ? "good" : "bad"}">${v.ok ? "일치 ✓" : "불일치 ✗"}</span> 명령 ${v.n}개 · 원래 ${W.result.hash} / 재현 ${v.hash} · ${(v.ms / 1000).toFixed(1)}초 걸림`; }, 30); };
  $("#rpBtn").onclick = runRp;
  if (W.stats.maxAlly + W.stats.start[1] <= 1000 && !perfMode) runRp(); else $("#rpMsg").textContent += " (대규모 전투는 수십 초 걸려서 버튼을 눌러야 시작)";
  const ap = $("#adPost"); if (ap) ap.onclick = () => mockAd("recruit50", ok => { if (ok && !W.adPostDone) { W.adPostDone = true; r.recruit = Math.round(r.recruit * 1.5); event(W, "reward_granted", { kind: "recruit50", recruit: r.recruit }); ap.textContent = `모집 ${r.recruit} (적용됨)`; ap.disabled = true; } });
}
const RATE = [["cmd", "지휘 편의", "불편", "편함"], ["clutter", "화면 깔끔함", "복잡", "깔끔"], ["fun", "재미", "지루", "재밌음"]];
// 실제 플레이 명령 기록을 기기에 보관 (최근 8판) → 회계 회귀 시험에서 그대로 다시 돌림
function saveUserReplay() {
  if (!W || W.isPerf || !W.cmdLog.length) return;
  try { const L = JSON.parse(Save.get("sgtd_cg12_reps") || "[]"); L.push({ id: curId, def: curId in SCN ? null : W.def, seed: W.seed, so: W.startOpts, log: W.cmdLog, hash: W.result.hash, m: CFG.matchup, f: CFG.archerFocus, at: Date.now() }); while (L.length > 8) L.shift(); Save.set("sgtd_cg12_reps", JSON.stringify(L)); } catch (e) {}
}
// 무결성 검사: 같은 병사 번호가 명단에 두 번 / 다른 부대 병사가 섞임 / 군단 합계 ≠ 전체
function integrity(W) {
  let bad = 0, sum = 0;
  for (const S of W.squads) { const seen = new Set(); for (const i of S.members) { if (!W.alive[i] || W.die[i] > 0 || W.sq[i] !== S.id) continue; if (seen.has(i)) bad++; seen.add(i); } }
  for (const C of W.corps) sum += corpsAlive(W, C);
  if (sum !== W.counts[0]) bad++;
  return bad;
}
function regCase(name, def, seed, so, feed) {
  const w = createWorld(def, seed, so); let bad = 0, k = 0;
  while (!w.over && w.t < w.T + 1) { if (feed) feed(w, k++); step(w); if (w.tick % 20 === 0) bad += integrity(w); }
  const r2 = createWorld(def, seed, Object.assign({}, so, { replay: JSON.parse(JSON.stringify(w.cmdLog)) })); while (!r2.over && r2.t < r2.T + 1) step(r2);
  return { name, mismatch: w.stats.mismatch, dup: w.stats.dupGrant, bad, replay: r2.result.hash === w.result.hash, deployed: w.reserve.deployed, cmds: w.cmdLog.length };
}
function runRegression() {
  const out = [], S = id => Object.assign({ id }, SCN[id]);
  const q = (w, c) => { c.tick = w.tick; w.cmdQ.push(c); };
  const rnd = s => { let a = s; return () => (a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; };
  // 1) 합류형 지원군 반복 투입 (S01: 같은 부대에 계속 합쳐짐, 전투 중 칸 재사용)
  for (const sd of [7, 3]) out.push(regCase(`S01 합류형 반복 투입 s${sd}`, S("S01"), sd, {}, (w, k) => { if (k === 10) q(w, { k: "orders", list: [[0, { kind: "move", tx: 375, ty: 830 }]] }); if (k === 340) q(w, { k: "orders", list: [[0, { kind: "defend" }]] }); if (k === 1200) q(w, { k: "orders", list: [[0, { kind: "charge", tx: 290, ty: 300 }]] }); if (k === 420 || k === 900 || k === 1500 || k === 2300 || (k > 2300 && k % 137 === 0)) q(w, { k: "reserve" }); }));
  // 2) 부대 전멸 후 칸 재사용: 궁병을 적진에 밀어 넣어 전멸시킨 뒤 지원군 반복 투입
  out.push(regCase("S02 궁병 전멸 → 재투입", S("S02"), 7, {}, (w, k) => { if (k === 5) q(w, { k: "orders", list: [[2, { kind: "charge", tx: 375, ty: 620 }]] }); if (k % 97 === 0) q(w, { k: "reserve" }); }));
  // 3) 군단 합류: 군단 5개가 찬 뒤 지원군이 같은 병종 군단에 합쳐짐 (S05) + 무작위 명령
  { const r = rnd(11); out.push(regCase("S05 군단 합류 + 무작위 명령", S("S05"), 3, {}, (w, k) => { if (k % 61 === 0) q(w, { k: "reserve" }); if (k % 23 === 7) { const al = w.squads.filter(s => s.side === 0 && s.alive), en = w.squads.filter(s => s.side === 1 && s.alive); if (al.length && en.length) { const A = al[(r() * al.length) | 0]; q(w, { k: "orders", list: [[A.id, r() < 0.5 ? { kind: "move", tx: 100 + r() * 550, ty: 600 + r() * 1200 } : { kind: "attack", target: en[(r() * en.length) | 0].id }]] }); } } })); }
  // 4) 사장님 실제 플레이 기록 다시 돌리기
  let reps = []; try { reps = JSON.parse(Save.get("sgtd_cg12_reps") || "[]"); } catch (e) {}
  const m0 = CFG.matchup, f0 = CFG.archerFocus;
  for (const R of reps) { CFG.matchup = R.m; CFG.archerFocus = R.f; const def = R.def || S(R.id); const w = createWorld(def, R.seed, Object.assign({}, R.so, { replay: R.log })); let bad = 0; while (!w.over && w.t < w.T + 1) { step(w); if (w.tick % 20 === 0) bad += integrity(w); }
    out.push({ name: `실제 플레이 ${def.name || R.id} (명령 ${R.log.length}개)`, mismatch: w.stats.mismatch, dup: w.stats.dupGrant, bad, replay: w.result.hash === R.hash, cmds: R.log.length, user: 1 }); }
  CFG.matchup = m0; CFG.archerFocus = f0;
  return out;
}
$("#regBtn").onclick = () => {
  panel(`<h1>회계 회귀 시험</h1><p>계산 중… (수십 초 걸릴 수 있음)</p>`);
  setTimeout(() => { const t0 = performance.now(), rows = runRegression(), ok = rows.every(r => !r.mismatch && !r.dup && !r.bad && r.replay);
    const txt = `[천군 회계 회귀 시험] ${ok ? "전부 통과" : "실패 있음"} · ${((performance.now() - t0) / 1000).toFixed(0)}초
` + rows.map(r => `${r.name}: 회계 ${r.mismatch} · 중복 ${r.dup} · 명단 오류 ${r.bad} · 재현 ${r.replay ? "일치" : "불일치"}`).join("\n");
    panel(`<h1>회계 회귀 시험 <span class="${ok ? "good" : "bad"}">${ok ? "전부 통과" : "실패 있음"}</span></h1><p>합류형 반복 투입, 부대 전멸 후 칸 재사용, 군단 합류, 그리고 이 기기에 저장된 실제 플레이 기록(최근 8판)을 다시 돌려 확인합니다.</p>
    <table><tr><th>시험</th><th class="n">회계</th><th class="n">중복</th><th class="n">명단</th><th class="n">재현</th></tr>${rows.map(r => `<tr><td>${r.name}</td><td class="n ${r.mismatch ? "bad" : "good"}">${r.mismatch}</td><td class="n ${r.dup ? "bad" : "good"}">${r.dup}</td><td class="n ${r.bad ? "bad" : "good"}">${r.bad}</td><td class="n ${r.replay ? "good" : "bad"}">${r.replay ? "일치" : "불일치"}</td></tr>`).join("")}</table>
    <div class="row"><button class="btn" id="rgCopy">결과 복사</button><button class="btn" id="rgBack">닫기</button></div>`);
    $("#rgCopy").onclick = () => copy(txt, $("#rgCopy")); $("#rgBack").onclick = () => $("#panel").style.display = "none"; }, 60);
};
function replayCheck() {
  const t0 = performance.now(), R2 = createWorld(W.def, W.seed, Object.assign({}, W.startOpts, { replay: JSON.parse(JSON.stringify(W.cmdLog)) }));
  while (!R2.over && R2.t < R2.T + 1) step(R2);
  return { ok: !!R2.result && R2.result.hash === W.result.hash, hash: R2.result ? R2.result.hash : "-", n: W.cmdLog.length, ms: performance.now() - t0 };
}
function resultText() {
  const r = W.result, s = W.stats;
  let t = `[천군 G1.3 결과 · ${W.isPerf ? (perfMode && perfMode.real ? "실전 자동(S04)" : "성능 시험(단순 도형)") : "실전"}] ${W.def.name || curId} · 시드 ${W.seed}\n${navigator.userAgent}\n${r.win ? "승리" : "패배"}(${r.why}) ${r.t}초 · 아군 최대 ${s.maxAlly} · 손실 아군 ${r.lost[0]} / 적 ${r.lost[1]} · 남은 아군 ${r.left[0]} / 적 ${r.left[1]}\n`;
  t += `지원군 ${W.reserve.deployed}/${W.reserve.total} · 명령 ${JSON.stringify(s.cmds)} · 회계 불일치 ${s.mismatch} · 중복 지급 ${s.dupGrant} · 해시 ${r.hash}\n`;
  t += `FPS ${fpsStats(ft).fps.toFixed(0)} · 해상도 ${DPR}x · 사기 변화: ${s.morale.slice(0, 12).map(m => `${m.t}s ${m.sq} ${m.d}(${m.why})`).join(", ")}\n`;
  t += `화질 조정 이력 ${QHIST.map(q => `${q.at} ${q.from}x→${q.to}x`).join(", ") || "없음"} · 튜토리얼 탭 대체 ${CTL.tutAlt || 0}회\n`;
  t += `부상 아군 ${(r.injured || [0, 0])[0]} / 적 ${(r.injured || [0, 0])[1]} · 평가 ${JSON.stringify(W.rating || {})} · 전체보기 ${CTL.overview}회 · 전략강조 ${CTL.stratSec.toFixed(0)}초 · 선택창 ${CTL.ambig}회 · 팁 ${CTL.tipsShown}회 · 연출이벤트 ${JSON.stringify(CTL.ev)} · 익숙함 ${JSON.stringify(LEARN)}\n`;
  t += ctlText() + `\n상성 ${OPT.match} ${JSON.stringify(CFG.matchup)} · 재현 ${W.replayOk ? (W.replayOk.ok ? "일치" : "불일치") : "미실행"}\n`;
  if (perfMode) t += `성능: ${perfMode.rows.map(x => `${x.at} ${x.n}개체 ${x.fps}FPS/${x.p95}ms`).join(" | ")}\n`;
  return t;
}
function mockAd(kind, cb) {
  const log = W || { log: ALL_LOGS, t: 0 }; const ev = (type, d) => W ? event(W, type, d) : ALL_LOGS.push({ t: 0, type, ...d });
  ev("ad_offer", { kind }); ev("ad_accept", { kind });
  const el = $("#adv"); el.style.display = "flex"; let n = 2; $("#advT").textContent = n; let done = false;
  const iv = setInterval(() => { n--; $("#advT").textContent = n; if (n <= 0) { clearInterval(iv); if (done) return; done = true; el.style.display = "none"; ev("ad_complete", { kind }); cb(true); } }, 1000);
  $("#advCancel").onclick = () => { if (done) return; done = true; clearInterval(iv); el.style.display = "none"; ev("ad_cancel", { kind }); cb(false); };
}
function copy(text, btn) { const ok = () => { if (btn) btn.textContent = "복사됨 ✓"; }; try { navigator.clipboard.writeText(text).then(ok, fb); } catch (e) { fb(); } function fb() { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) {} ta.remove(); } }

// 메뉴