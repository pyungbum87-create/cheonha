// [result_panels.js] 일시정지·설정·결과 화면·리플레이·회귀 시험 화면 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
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