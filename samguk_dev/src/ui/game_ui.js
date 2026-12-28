// =====================================================================
// 5. 진행·입력·UI
// =====================================================================
let W = null, running = false, paused = false, acc = 0, lastT = 0, curId = null, adPre = false, perfMode = null;
const ft = []; let simMs = 0, drawMs = 0;
function startBattle(id, opts = {}) { UI.spk = null; document.body.classList.toggle("duel", !!(opts.def && opts.def.duel)); document.body.classList.toggle("naval", !!(opts.def && opts.def.naval)); /* 일기토: 군대 지휘 화면 숨김 */ autoQ.next = 5; autoQ.down = 0; if (quality === "auto") { const learned = +(Save.get("sgtd_cg_qlv") || 2); const want = Math.max(1.25, Math.min(2, learned || 2)); if (qLevel !== want) { qLevel = want; resize(); } } /* 2026-12-07 끊김: 이 폰에서 지난번에 낮춘 화질로 바로 시작(판마다 2배로 시작했다가 낮추며 멈칫하던 것) */ pxPreload(); loadHold = performance.now() + 2500; try { const d0 = opts.def || {}; const redo = AtlasFit.plan(d0); if (redo) reAtlas(); animLoad([HeroArt.has(d0.heroLook) ? d0.heroLook : heroSkin(d0.rank).slice(3), "cspear", "cshield", ...(typeof JP !== "undefined" && JP && JP.comp ? JP.comp.map(c => c.look || GSK[c.name]) : []), ...(d0.npc || []).map(e => e.skin), ...(d0.enemy || []).map(e => e.skin), ...(!d0.journey || d0.ch ? ["m_aspear", "m_ashield", "m_espear", "m_eshield", "m_earcher", "m_ecav", "m_aarcher", "m_acav"] : [])].filter(c => !ANIMX || ANIMX.includes(c))).then(() => { loadHold = 0; }, () => { loadHold = 0; }); } catch (e) { loadHold = 0; } /* 2026-12-05 끊김: 그림을 다 불러 아틀라스에 넣을 때까지(최대 2.5초) 전투 시간을 멈춤 — 싸우는 도중에 아틀라스를 다시 만들며 멈칫하던 것 */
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
  else if (!opts.perf && !opts.script && LEARN.drag < 1 && !W.def.naval) firstCoach();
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
  const ctrl = def.naval ? `<div class="gest"><div><b>왼쪽 끌기</b><span>기함을<br>몬다</span></div><div><b>지휘</b><span>돌격·불화살<br>방어·후퇴</span></div><div><b>활·기술</b><span>저절로<br>쏜다</span></div></div><p>배 이름표를 누르고 지휘를 누르면 그 배만 움직인다</p>` : army ? `<div class="gest"><div><b>끌어 놓기</b><span>깃발을 끌어<br>이동 · 적 위면 공격</span></div><div><b>깃발 누르기</b><span>그 군단만<br>돌격·측면·방어</span></div><div><b>두 손가락</b><span>확대·축소</span></div></div>
    <p><b>지휘</b> 단추를 누르면 돌격·측면·방어·후퇴 중 고른다(군단을 골라 두면 그 군단만) · 진형은 명령에 따라 저절로 바뀐다</p>`
    : `<div class="gest"><div><b>왼쪽 끌기</b><span>주인공 이동<br>공격은 자동</span></div><div><b>회피</b><span>적 공격을<br>피한다</span></div><div><b>기술</b><span>시간이 차면<br>저절로 나간다</span></div></div>
    ${def.duel ? "<p>결투장 밖으로는 나갈 수 없다 · 둘러선 병사들은 구경만 한다</p>" : "<p><b>지휘</b> = 눌러서 돌격·측면·방어·후퇴 · 장수 기술은 양쪽 모두 저절로 나간다</p>"}`;
  panel(`<div class="resbox brief"><h1>${def.name}</h1>${def.story ? storyBox(def) : ""}${def.journey ? portRow(def) : ""}${def.brief.map(t => `<p class="bline">${t}</p>`).join("")}</div>
  <details class="ctrl"${seen ? "" : " open"}><summary>조작 방법</summary>${ctrl}</details>
  <div class="row"><button class="btn main" id="bGo" style="min-height:54px;font-size:18px">전투 시작</button></div>`);
  $("#bGo").onclick = () => { try { Save.set("sgtd_m1_ctrl_" + (army ? "a" : "h"), "1"); } catch (e) {} $("#panel").style.display = "none"; paused = false; lastT = performance.now(); acc = 0; if (!UI.tut && LEARN.drag < 1 && !W.def.naval) firstCoach(); if (UI.tut) tutor(); if (W && W.def.city) cityIntro(); };
}
/* 2026-12-07 공성·수성 시작 연출 (지피티 상의 B안): 성 전체를 멀리서 보여 준 뒤 0.7초 머물고 1.8초 동안 내 장수에게 다가간다. 같은 맵에서 카메라만 움직임 */
function cityIntro() { const C = W.def.city, L = W.def.cityWall, z0 = Math.max(SW / (750 * baseZ()), Math.min(SH * 0.85 / (1050 * baseZ()), SW / (750 * baseZ()))), vh = SH / (z0 * baseZ()) / 2, cy = Math.max(vh, Math.min(W.FH - vh, L ? (L.y + (C.inY0 + C.inY1) / 2) / 2 : W.FH / 2)); /* 맵 밖(검은 곳)이 보이지 않게 */
  UI.camAnim = { x0: 375, y0: cy, z0, x1: cam.x, y1: cam.y, z1: cam.zf, t0: performance.now() + 700, d: 1800 }; cam.x = 375; cam.y = cy; cam.zf = z0; cam.z = z0 * baseZ(); }
const ZOOMS = [[20, 4.3], [45, 4.0], [90, 3.2], [150, 2.5], [400, 1.75], [1200, 1.1], [4000, 0.85], [1e9, 0.68]]; /* 2026-12-04: 47명 판이 2.8배로 너무 멀다(사장님) → 원래 표의 약 1.5배를 90명까지 유지하고 천천히 줄임 */ /* 2026-12-02 오후: 병력 적을 때 1.3~1.5배 더 크게(20명 이하 4.3) → 1200명부터 전과 같음 */
const busy = () => UI.sel.length > 0 || !!UI.g || !!UI.radial || !!UI.pick || !!UI.ov;
function zoomOf(lv) { if (W && W.def.naval) return NavalStage.ZOOM; return Math.max(W && W.def.prologue ? Math.max(ZOOMS[lv][1], 1.75) : ZOOMS[lv][1], (W && W.def.camMin) || 0); } /* 삼국지 천하대결: 판마다 최소 확대(병사가 너무 작아지지 않게) */ /* 2026-12-05 프롤로그: 병사가 너무 작다(사장님) → 조금 가까이 (화면 안 병사 수가 줄어 가벼워짐) */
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
  if (UI.camAnim) { const A = UI.camAnim, p = Math.max(0, Math.min(1, (performance.now() - A.t0) / A.d)), e = 1 - (1 - p) ** 3; cam.zf = A.z0 + (A.z1 - A.z0) * e; cam.z = cam.zf * baseZ(); cam.x = A.x0 + (A.x1 - A.x0) * e; cam.y = A.y0 + (A.y1 - A.y0) * e; if (p >= 1) { UI.camAnim = null; clampCam(); } return; }
  if (!UI.pinching) { cam.zf += (cam.tz - cam.zf) * Math.min(1, dt * 1.6); }
  cam.z = cam.zf * baseZ();
  // G1.1: 선택·명령 입력 중에는 자동 추적하지 않음. 손으로 옮긴 뒤 6초간도 멈춤
  if (W.heroI !== undefined && W.alive[W.heroI] && !busy()) { const hv = W.hin || [0, 0]; cam.lx = (cam.lx || 0) + (hv[0] * 40 - (cam.lx || 0)) * Math.min(1, dt * 2); cam.ly = (cam.ly || 0) + (hv[1] * 55 - (cam.ly || 0)) * Math.min(1, dt * 2); // 가는 방향 앞을 더 보여줌
    cam.x += (W.x[W.heroI] + cam.lx - cam.x) * Math.min(1, dt * 5); cam.y += (W.y[W.heroI] + cam.ly - (W.naval ? 165 : 30 / cam.zf) - cam.y) * Math.min(1, dt * 5); }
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
  const rawMs = now - lastT; { if (rawMs > 120 && rawMs < 5000 && W.t > 3) { const k = UI.spk || (UI.spk = { n: 0, max: 0, sim: 0, draw: 0, etc: 0 }); k.n++; k.max = Math.max(k.max, rawMs); const js = frame.lastSim + frame.lastDraw; /* 2026-12-07: 끊김 원인 나누기 — 바로 앞 화면의 계산·그리기 시간이 끊김의 절반을 넘으면 그쪽, 아니면 기타(GPU·메모리 정리·브라우저) */
    if (js > rawMs * 0.5) { if (frame.lastSim >= frame.lastDraw) k.sim++; else k.draw++; } else k.etc++; } } /* 끊김 기록(0.12초 넘게 멈춘 화면): 결과 화면에 표시 */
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
  BGM.want(bgmScene(W)); if (!PERF_OFF.has("bg")) { NavalPainter.alpha = W.over ? 1 : Math.min(1, acc / W.dt); drawBg(W); } if (!PERF_OFF.has("gl")) render(W, W.over ? 1 : Math.min(1, acc / W.dt)); if (!PERF_OFF.has("ov")) drawOverlay(W); /* PERF_OFF: 개발 시험용(층별 끄기로 끊김 원인 재기), 평소엔 비어 있음 */
  if (UI.fbT) { const l = performance.now() - UI.fbT; if (l >= 0 && l < 3000) CTL.lat.push(l); UI.fbT = 0; }
  const a2 = performance.now(); simMs = simMs * 0.9 + (a1 - a0) * 0.1; drawMs = drawMs * 0.9 + (a2 - a1) * 0.1; frame.lastSim = a1 - a0; frame.lastDraw = a2 - a1;
  if (now - (frame.uiT || 0) > 200) { frame.uiT = now; updateUI(false); genBarRender(); perfTick(); autoQuality(); hintTick(); }
  if (W.over && !W.shown) { W.shown = true; UI.radial = null; UI.g = null; UI.preview = null;
    if (W.result && W.result.win) { W.finale = performance.now(); W.finStep = 0; setTimeout(() => { W.finale = 0; safeResult(); }, 3800); } else setTimeout(() => safeResult(), 900); }
}
// 승리 연출: 적 진형 붕괴(짧은 슬로우) → 도주·추격 → 아군 환호 → 승리 문구
function finaleTick(W, t) {
  if (W.finStep === 0) { W.finStep = 1; showBanner(W.result.why === "본진 점령" ? "적 본진 함락!" : "적 진형 붕괴!", true);
    for (const S of W.squads) if (S.side === 0 && S.alive && !S.routed) { const T = W.squads.filter(q => q.side === 1 && q.alive).sort((a, b) => Math.hypot(a.cx - S.cx, a.cy - S.cy) - Math.hypot(b.cx - S.cx, b.cy - S.cy))[0]; if (T) issue(W, S, RANGED.has(S.type) ? { kind: "attack", target: T.id } : { kind: "charge", tx: T.cx, ty: T.cy, target: T.id }, "ai"); } }
  if (W.finStep === 1 && t > 1.4) { W.finStep = 2; for (const S of W.squads) if (S.side === 0 && S.alive) burst(S.cx, S.cy - 20, [1, 0.85, 0.35], 18); }
  if (W.finStep === 2 && t > 2.0) { W.finStep = 3; const G = winGrade(W) || WG[1]; showBanner(G.banner, true); if (G.k !== "narrow") for (const S of W.squads) if (S.side === 0 && S.alive) burst(S.cx, S.cy - 30, [1, 0.95, 0.6], G.k === "great" ? 26 : 12); }
}
// 승리 등급: 크게 이겼을 때만 "대승". 아군 손실률과 주인공 체력으로 판정 (소규모 판은 주인공 체력 위주)
const WG = [{ k: "narrow", t: "간신히 승리", banner: "간신히 이겼다 — 피해가 크다" }, { k: "win", t: "승리", banner: "승리!" }, { k: "great", t: "대승", banner: "대승!" }];
const WG0 = [{ k: "narrow", t: "가까스로 생존", banner: "겨우 살아남았다" }, { k: "win", t: "승리", banner: "적을 물리쳤다!" }, { k: "great", t: "완승", banner: "홀로 적을 제압했다!" }]; /* 0장: 병사 혼자 싸우는 판 */
function winGrade(W) { const r = W && W.result; if (!r || !r.win) return null; const n = (r.lost[0] || 0) + (r.left[0] || 0), loss = n ? (r.lost[0] || 0) / n : 0;
  const h = W.heroI !== undefined ? Math.min(1, Math.max(0, W.hp[W.heroI]) / (W.heroCap || CFG.units.hero.hp)) : 1;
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
  try { Save.set("sgtd_cg_qlv", String(qLevel)); } catch (e) {}
  QHIST.push({ at: perfMode && perfMode.long ? ((performance.now() - perfMode.start) / 60000).toFixed(1) + "분" : W.t.toFixed(0) + "초", from, to: qLevel - (liteFx ? 0.25 : 0), fps: +s.fps.toFixed(0) }); (DEV && showBanner("화질 자동 조정"));
}
function perfTick() {
  const s = fpsStats(ft), el = $("#perf");
  if (el.style.display !== "none") { const L = CTL.lat.slice(-30); el.textContent = `FPS ${s.fps.toFixed(0)} · 느린5% ${s.p95.toFixed(1)}ms\n계산 ${simMs.toFixed(1)} · 그리기 ${drawMs.toFixed(1)}ms\n개체 ${W.counts[0] + W.counts[1]} · 그림 ${drawnU} (생략 ${culled})\n해상도 ${DPR}x · 반응 ${L.length ? Math.max(...L).toFixed(0) : "-"}ms`; }
  if (perfMode && perfMode.rec) { perfMode.win.push(...ft.slice(-12)); if (perfMode.long ? performance.now() - perfMode.wall >= 30000 : W.t - perfMode.lastRec >= 30) { const f = fpsStats(perfMode.win); perfMode.rows.push({ at: perfMode.long ? ((performance.now() - perfMode.start) / 60000).toFixed(1) + "분" : W.t.toFixed(0) + "초", fps: f.fps.toFixed(0), p95: f.p95.toFixed(1), n: W.counts[0] + W.counts[1], sim: simMs.toFixed(1), draw: drawMs.toFixed(1) }); perfMode.win = []; perfMode.lastRec = W.t; perfMode.wall = performance.now(); } }
}