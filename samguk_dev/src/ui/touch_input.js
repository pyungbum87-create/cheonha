// [touch_input.js] 전장 터치: 깃발 끌기·길게 누르기 메뉴·화면 끌기/확대 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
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