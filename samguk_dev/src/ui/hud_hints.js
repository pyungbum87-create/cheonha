// [hud_hints.js] 상단 표시·하단 군단 막대·안내 말풍선·지휘 단추 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
function fmtTime(t) { const r = Math.max(0, W.T - t); return `${(r / 60) | 0}:${String(Math.floor(r % 60)).padStart(2, "0")}`; }

// ---- 하단 바: 전군 버튼 + 군단 칸 5개(고정 위치) + 지원군 칸 ----
let cardSig = "";
const ORDER_NAME = { hold: "대기", move: "이동", attack: "공격", defend: "방어", charge: "돌격", flank: "측면 공격", retreat: "후퇴" };
function updateUI(force) { if (W && W.heroI !== undefined && W.heroDown && !UI.heroHid) { UI.heroHid = true; /* 2026-12-03: 장수가 쓰러진 뒤엔 장수 조작(이동판·회피·무쌍)을 숨김 — 전엔 눌러도 아무 일 없는 버튼이 남아 있었음 */ for (const id of ["#joyZone", "#musouBtn", "#dodgeBtn", "#cryBtn", "#formBtn"]) $(id).style.display = "none"; }
  if (!W) return;
  SkillHud.tick(); cleanSel();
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
  /* 2026-12-07 끊김: 병사 수·사기는 싸우는 내내 바뀌어 0.2초마다 군단 막대를 통째로 다시 만들었다(폰에서 그때마다 화면 배치 다시 계산) → 모양이 같으면 숫자·사기 막대만 고친다 */
  const sig = JSON.stringify(info.map(i => i && (i.dead ? "d" : [i.st, i.sel, i.lock, i.tl]))) + rein + UI.sel.length + "/" + aliveCorps().length;
  if (sig === cardSig && !force) { const box = $("#cards"); info.forEach((i, k) => { if (!i || i.dead) return; const el = box.querySelector(`.card[data-c="${k}"]`); if (!el) return; const b = el.querySelector("b"), m = el.querySelector(".mor i"), t = DN(i.n) >= 10000 ? (DN(i.n) / 1000).toFixed(1) + "k" : DN(i.n).toLocaleString(), w = i.mor + "%"; if (b && b.textContent !== t) b.textContent = t; if (m && m.style.width !== w) { m.style.width = w; m.style.background = i.mor < 15 ? "#ff6b5b" : i.mor < 30 ? "#ffd36b" : "#7fd38a"; } }); }
  else {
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
  FLEET: { charge: "ram", flank: "fire", defend: "guard", retreat: "back" }, FLEET_SAY: { ram: "전선은 돌격하라! 들이받아라", fire: "불화살을 쏘아라!", guard: "배를 멈추고 불을 꺼라", back: "노를 거꾸로 저어라" },
  run(k) { if (!W || W.over) return; if (W.def.naval) { const o = QCMD.FLEET[k], ids = UI.sel.map(c => W.corps[c]).flatMap(C => C ? C.squads.map(i => W.squads[i].ship.id) : []); enqueue({ k: "fleet", o, ids: [...new Set(ids)] }); showBanner(QCMD.FLEET_SAY[o]); UI.sel = []; updateUI(true); return; } const sel = UI.sel.length ? selSquads() : null;
    if (sel && sel.length) cmdTactic(k, sel, "strip"); else if (QCMD.DIR[k]) cmdPick(QCMD.DIR[k]); else cmdTactic(k, cmdArmy(), "strip");
    updateUI(true); } };
/* 지휘 단추: 누르면 왼쪽 위로 부채꼴(위 돌격 → 측면 → 방어 → 왼쪽 후퇴), 고르면 닫힘, 바깥 누르면 취소 */
QCMD.ANG = [90, 120, 150, 180]; QCMD.R = 130;
QCMD.open = on => { const fb = document.querySelector('#qcmd [data-q="flank"]'); if (fb) fb.textContent = W && W.def.naval ? "불화살" : "측면"; document.body.classList.toggle("qopen", on); UI.qOpen = on; if (!on) return; const r = $("#qBtn").getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  [...document.querySelectorAll("#qcmd button")].forEach((b, k) => { const a = QCMD.ANG[k] * Math.PI / 180; b.style.left = (cx + Math.cos(a) * QCMD.R - 28) + "px"; b.style.top = (cy - Math.sin(a) * QCMD.R - 28) + "px"; }); };
$("#qBtn").addEventListener("click", e => { e.stopPropagation(); QCMD.open(!UI.qOpen); });
$("#qVeil").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); QCMD.open(false); });
$("#qcmd").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; QCMD.open(false); QCMD.run(b.dataset.q); });
$("#heavyBtn").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); if (W && !W.over) enqueue({ k: "heavy" }); });
$("#slowBtn").onclick = () => { UI.slow = !UI.slow; $("#slowBtn").classList.toggle("on", UI.slow); showBanner(UI.slow ? "느리게 · 시간 0.35배" : "원래 속도"); };
$("#camBtn").onclick = () => { if (UI.ov) toggleOverview(); UI.autoCam = true; UI.manualZoom = false; cam.followAt = 0; cam.level = -1; zoomForCount(true); showBanner(W && W.heroI !== undefined && W.alive[W.heroI] ? "내 장수를 따라감" : "내 군대를 따라감"); };
