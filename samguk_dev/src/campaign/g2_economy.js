// =====================================================================
// G2 1단계: 성장 경제 (계급·병력 모집·재화·패배 보호) — 지피티 승인 G2 기획서 v0.1 + 베파 검증 수정안
// 전투 규칙은 G1.3 그대로. 전투 앞뒤(출전 병력·보상)만 G2가 담당.
// =====================================================================
const G2 = {
  RANK: [{ m: 0, name: "십인장", cap: 10 }, { m: 40, name: "백인장", cap: 100 }, { m: 220, name: "천인장", cap: 1000 }, { m: 1100, name: "만인장", cap: 10000 }, { m: 30000, name: "대장군", cap: 100000 }],
  COST: { spear: 10, shield: 12, archer: 15, cavalry: 25 },
  TN: { spear: "창병", shield: "방패병", archer: "궁병", cavalry: "기병" },
  ORDER: ["shield", "spear", "archer", "cavalry"],
  // 스테이지 수치 (검증안, 확정 전): 적 병력·승리 전공·승리 군량·첫 클리어 공훈
  // 개편(G2-8): 챕터 1 = 십인장 → 백인장. 10~150명 규모. 계급은 챕터 결전 승리로만 오른다
  E: [8, 14, 20, 24, 34, 36, 64, 80, 88, 110],
  T: [10, 14, 19, 25, 33, 44, 58, 78, 100, 125], // 설계상 출전 병력 (판당 약 1.3배)
  CAP1: [10, 16, 22, 30, 40, 52, 70, 92, 120, 150], // 십인장 지휘 한도: 이긴 본전투 수에 따라 조금씩 늘어남
  UNLOCK: { spear: { c: 0 }, shield: { c: 4, why: "1-4 승리 후" }, archer: { r: 1, why: "백인장 승급 후" }, cavalry: { r: 2, why: "천인장 승급 후" } },
  MER: [10, 12, 15, 18, 22, 26, 32, 40, 50, 80],
  FOOD: [80, 130, 170, 330, 290, 600, 800, 1000, 1170, 1500], // 생존 병력 + 군량으로 다음 판 설계 병력(T)까지 모집 가능 (자동 전투 생존율 기준 ×1.15)
  HON: [5, 5, 10, 10, 15, 15, 20, 20, 30, 50],
  REPLAY: 0.3, LOSS_FOOD: 0.5, AD_DAY: 10,
  BRIEF: ["열 명의 첫 출전. 적은 여덟. 깃발을 끌어 적 위에 놓아 보세요.", "적이 둘로 나뉘어 옵니다. 한쪽씩 상대하면 수가 적어도 이깁니다.", "적이 먼저 달려옵니다. 서두르지 말고 맞받아치세요.", "적이 한자리에서 버팁니다. 부대를 둘로 나눠 양옆을 치면 쉽게 무너집니다.", "방패병이 합류했습니다. 달려드는 창병을 방패로 받아 보세요.", "좁은 통로입니다. 어디서 싸울지가 승패를 가릅니다.", "적이 방패벽을 세웠습니다. 그 뒤에 적장 왕패가 있습니다. 적장을 베면 적이 흔들립니다.", "적이 두 곳에 진을 쳤습니다. 거점을 잡으면 지원군이 빨리 옵니다.", "백인장 도전. 적 뒤에 궁병이 있습니다. 오래 끌면 불리합니다.", "챕터 1 결전. 적장 흑랑이 직접 달려옵니다. 이기면 백인장이 됩니다."],
  NAMES: ["첫 출전", "둘로 나뉜 적", "맞받아치기", "첫 포위", "방패병 합류", "좁은 통로", "방패벽", "두 진영", "백인장 도전", "십인장의 결전"],
};
function g2Def() { return { ver: 2, merit: 0, food: 0, honor: 0, troops: { spear: 10, shield: 0, archer: 0, cavalry: 0 }, cleared: [], lastWin: { spear: 10, shield: 0, archer: 0, cavalry: 0 }, ad: { day: "", n: 0 }, boost: 0 }; }
let G2P = g2Def();
try { const s = Save.get("sgtd_cg2_profile"); if (s) { const o = JSON.parse(s); G2P = o.ver === 2 ? Object.assign(g2Def(), o) : g2Def(); } } catch (e) {} // 개편 전 기록은 새로 시작
function g2Save() { try { Save.set("sgtd_cg2_profile", JSON.stringify(G2P)); } catch (e) {} }
function g2Rank() { const i = G2P.cleared.includes(9) ? 1 : 0, c = G2P.cleared.filter(x => x < 10).length;
  const cap = i === 0 ? G2.CAP1[Math.min(9, c)] : 200; return Object.assign({}, G2.RANK[i], { i, cap, c, next: G2.RANK[i + 1] ? Object.assign({}, G2.RANK[i + 1], { cap: i === 0 ? 200 : G2.RANK[i + 1].cap }) : null }); }
function g2TypeOpen(k) { const u = G2.UNLOCK[k], R = g2Rank(); return u.r !== undefined ? R.i >= u.r : R.c >= u.c || R.i > 0; }
function g2Clamp(t) { const cap = g2Rank().cap, tot = g2Total(t); if (tot > cap) { const k = cap / tot; for (const x of G2.ORDER) t[x] = Math.floor((t[x] || 0) * k); } return t; }
function g2Total(t = G2P.troops) { return G2.ORDER.reduce((n, k) => n + (t[k] || 0), 0); }
function g2AdLeft() { const d = new Date().toISOString().slice(0, 10); if (G2P.ad.day !== d) G2P.ad = { day: d, n: 0 }; return G2.AD_DAY - G2P.ad.n; }
function g2UseAd() { g2AdLeft(); G2P.ad.n++; g2Save(); }
const fmt = n => Math.floor(n).toLocaleString();

// 스테이지 전투 만들기 (적 병력·배치는 스테이지별 고정, 아군은 보유 병력)
function g2Stage(s) {
  const E = G2.E[s], FH = 1150 + s * 50, n = f => Math.max(1, Math.round(E * f));
  const en = [];
  const g = (id, type, f, x, y, ai) => en.push({ id, type, n: n(f), x, y, ai });
  const top = Math.round(FH * 0.34);
  if (s === 0) g("E1", "spear", 1, 375, top, { start: 12 });
  else if (s === 1) { g("E1", "spear", 0.5, 220, top, { start: 14 }); g("E2", "spear", 0.5, 540, top - 120, { start: 30 }); }
  else if (s === 2) { g("E1", "spear", 0.65, 375, top + 40, { start: 3, charge: true }); g("E2", "spear", 0.35, 375, top - 120, { start: 22 }); }
  else if (s === 3) g("E1", "spear", 1, 375, top + 120, { hold: true, holdPos: true });
  else if (s === 4) { g("E1", "spear", 0.7, 375, top + 40, { start: 4, charge: true }); g("E2", "spear", 0.3, 300, top - 100, { start: 20 }); }
  else if (s === 5) { g("E1", "spear", 0.55, 300, top - 60, { start: 6 }); g("E2", "shield", 0.45, 450, top - 60, { start: 6 }); }
  else if (s === 6) { g("E1", "shield", 0.6, 375, top + 100, { hold: true, holdPos: true }); g("E2", "spear", 0.4, 375, top - 20, { hold: true, holdPos: true }); en.push({ id: "BOSS", type: "cavalry", n: 1, x: 375, y: top - 110, ai: { hold: true, holdPos: true }, boss: { name: "왕패", hp: 14, dmg: 3, shock: 40 } }); }
  else if (s === 7) { g("E1", "shield", 0.3, 200, top, { hold: true, holdPos: true }); g("E2", "spear", 0.2, 200, top - 100, { start: 40 }); g("E3", "shield", 0.3, 550, top, { hold: true, holdPos: true }); g("E4", "spear", 0.2, 550, top - 100, { start: 40 }); }
  else if (s === 8) { g("E1", "shield", 0.4, 375, top + 60, { start: 18 }); g("E2", "spear", 0.275, 220, top + 20, { start: 20 }); g("E3", "spear", 0.2, 530, top + 20, { start: 20 }); g("E4", "archer", 0.1, 375, top - 100, { start: 18, hold: true }); }
  else { g("E1", "shield", 0.3, 375, top + 60, { start: 16 }); g("E2", "spear", 0.2, 210, top + 20, { start: 18 }); g("E3", "spear", 0.2, 540, top + 20, { start: 18 }); g("E4", "archer", 0.12, 375, top - 110, { start: 16, hold: true }); g("E5", "spear", 0.18, 375, top - 200, { start: 45 }); en.push({ id: "BOSS", type: "cavalry", n: 1, x: 375, y: top - 160, ai: { start: 40, charge: true }, boss: { name: "흑랑", hp: 20, dmg: 3.5, shock: 45 } }); }
  // 아군: 보유 병력 전부 출전. 1~3판은 한 번에, 이후 선발대 80% + 지원군. 12명 안팎으로 부대를 나눠 포위가 가능하게
  const T = G2P.troops, tot = g2Total(), first = s < 3 ? tot : Math.min(tot, Math.max(10, Math.round(tot * (G2.FIRST || 0.8)))), ally = [], base = FH - 200;
  const pos = { shield: [375, base], spear: [375, base + 40], archer: [375, base + 120], cavalry: [600, base + 40] };
  let used = 0; const types = G2.ORDER.filter(k => T[k] > 0);
  types.forEach((k, idx) => { const a = idx === types.length - 1 ? first - used : Math.round(first * T[k] / tot); if (a <= 0) return; used += a;
    const m = Math.max(1, Math.min(3, Math.round(a / 10))); for (let q = 0; q < m; q++) { const nn = Math.round(a * (q + 1) / m) - Math.round(a * q / m); ally.push({ id: "A" + (ally.length + 1), type: k, n: nn, x: pos[k][0] + (q - (m - 1) / 2) * 150 + (k === "spear" && types.includes("shield") ? -170 : 0), y: pos[k][1] }); } });
  const boostN = G2P.boost ? Math.max(1, Math.round(tot * 0.1)) : 0; // 전투 전 광고: 임시 지원 병력 (귀환하지 않음)
  const sent = k => ally.filter(q => q.type === k).reduce((x, q) => x + q.n, 0);
  const rest = tot - used + boostN, rTypes = []; for (const k of types) { const share = Math.round((T[k] - sent(k)) / Math.max(1, rest) * 8); for (let i = 0; i < share; i++) rTypes.push(k); }
  const def = { generals: genForBattle(), brief: [G2.BRIEF[s]], id: "G2S" + (s + 1), name: `챕터 1-${s + 1} ${G2.NAMES[s]}`, rank: g2Rank().name, limit: g2Rank().cap + boostN, FH, time: s >= 8 ? 300 : 200,
    ally, reserve: rest, reinforce: rest > 0 ? (ally.length === 1 && types.length === 1 ? { mode: "merge", into: ally[0].id } : { mode: "squads", types: rTypes.length ? rTypes : ["spear"] }) : undefined,
    enemy: en, point: { x: 375, y: Math.round(FH * 0.58) }, hq: { x: 375, y: 140 }, reservePlan: G2.PLAN || [{ at: 4, frac: 0.5 }, { at: 12, frac: 0.5 }] };
  g2VetSync(); def.vetQ = {}; { let sd = 1234 + s * 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (const k of G2.ORDER) { const L = []; G2P.vet[k].forEach((c, b) => { for (let j = 0; j < c; j++) L.push(b); }); for (let j = L.length - 1; j > 0; j--) { const r = (rnd() * (j + 1)) | 0; [L[j], L[r]] = [L[r], L[j]]; } def.vetQ[k] = L; } }
  if (s === 5) def.walls = [[0, Math.round(FH * 0.5), 300, 120], [450, Math.round(FH * 0.5), 300, 120]], def.point = { x: 375, y: Math.round(FH * 0.5) + 60 };
  if (s === 7) { delete def.point; def.points = [{ id: "W", name: "서쪽 진", x: 200, y: Math.round(FH * 0.55) }, { id: "E", name: "동쪽 진", x: 550, y: Math.round(FH * 0.55) }]; def.reservePlan = [{ at: 6, frac: 0.3 }, { point: "W", frac: 0.35 }, { point: "E", frac: 0.35 }]; }
  if (s < 3) { delete def.reinforce; def.reserve = 0; delete def.reservePlan; }
  return def;
}
// 선택 전투: 정찰(소수 정예·90초)·보급로 습격(120초). 건너뛰어도 본전투 진행 가능
G2.OPT = [
  { k: "scout", req: 1, f: 1.35, name: "정찰 · 언덕 망루", brief: "제한 시간 안에 적 망루(본진)를 빼앗아라. 병력의 1/4만 간다." },
  { k: "raid", req: 2, f: 1.35, name: "습격 · 강변 보급창", brief: "제한 시간 안에 적 보급창을 점령하라. 경비대를 옆에서 치면 빨리 무너진다." },
  { k: "scout", req: 4, name: "정찰 · 갈대밭 초소", brief: "초소 앞 궁병을 먼저 흩어 놓아라." },
  { k: "raid", req: 5, name: "습격 · 산길 군량고", brief: "순찰대가 돌아오기 전에 군량고를 차지하라." },
  { k: "scout", req: 7, f: 0.78, name: "정찰 · 옛 봉화대", brief: "기병이 있으면 길이 짧아진다." },
  { k: "raid", req: 8, name: "습격 · 적 본대 보급선", brief: "양옆 호위대를 갈라놓고 가운데를 뚫어라." }];
G2.OPTK = { scout: 1.2, raid: 1.15 };
G2.OPTR = { scout: { food: 0.2, hon: 0.2, troop: 0.25, time: 90 }, raid: { food: 0.4, hon: 0.3, troop: 1, time: 120 } };
function g2OptOpen(i) { return G2P.cleared.includes(G2.OPT[i].req); }
function g2OptStage(i) {
  const o = G2.OPT[i], R = G2.OPTR[o.k], E = G2.E[o.req], FH = 1500, top = 330, en = [], n = f => Math.max(1, Math.round(E * f * (o.f || 1)));
  const g = (id, type, f, x, y, ai) => en.push({ id, type, n: n(f), x, y, ai });
  if (o.k === "scout") { g("E1", o.req >= 4 ? "shield" : "spear", 0.1, 375, top + 40, { hold: true, holdPos: true }); g("E2", "archer", 0.06, 300, top - 80, { hold: true }); if (o.req >= 7) g("E3", "cavalry", 0.05, 560, top - 40, { start: 25, hunt: "archer" }); }
  else { g("E1", "shield", 0.25, 375, top + 60, { hold: true, holdPos: true }); g("E2", "archer", 0.12, 375, top - 70, { hold: true }); g("E3", "spear", 0.18, 160, top + 120, { start: 30 });
    if (o.req >= 5) g("E4", "spear", 0.15, 590, top + 120, { start: 40 }); if (o.req >= 8) g("E5", "cavalry", 0.08, 640, top - 40, { start: 20, hunt: "archer" }); }
  const T = G2P.troops, tot = g2Total(), send = Math.min(tot, Math.max(10, Math.round(tot * R.troop))), held = {}, ally = [], base = FH - 220;
  const first = o.k === "scout" ? send : Math.min(send, Math.max(10, Math.round(send * 0.5)));
  const pos = { shield: [375, base], spear: [215, base + 30], archer: [375, base + 120], cavalry: [560, base + 40] };
  const types = G2.ORDER.filter(k => T[k] > 0); let used = 0, sent = 0;
  const sendK = {}; types.forEach((k, idx) => { sendK[k] = idx === types.length - 1 ? send - sent : Math.round(send * T[k] / tot); sent += sendK[k]; held[k] = T[k] - sendK[k]; });
  types.forEach((k, idx) => { const a = idx === types.length - 1 ? first - used : Math.round(first * T[k] / tot); if (a > 0) { ally.push({ id: "A" + (ally.length + 1), type: k, n: a, x: pos[k][0], y: pos[k][1] }); used += a; } });
  { const tgt = send * (o.k === "scout" ? G2.OPTK.scout : G2.OPTK.raid), sm = en.reduce((x, q) => x + q.n, 0); en.forEach(q => q.n = Math.max(1, Math.round(q.n * tgt / sm))); } // 적 수 = 출전 병력 대비 비율
  const rest = send - used, rTypes = types.filter(k => sendK[k] - ((ally.find(q => q.type === k) || { n: 0 }).n) > 0);
  const tl = Math.round(R.time + Math.min(90, Math.sqrt(send) * 3) / 10) * 10;
  return { generals: genForBattle(), brief: [o.brief, `제한 시간 ${tl}초 · 적 ${fmt(en.reduce((x, q) => x + q.n, 0))}명 / 아군 ${fmt(send)}명`], id: "G2O" + (i + 1), name: `선택 ${o.name}`, rank: g2Rank().name, limit: g2Rank().cap, FH, time: tl, held,
    ally, reserve: rest, reinforce: rest > 0 ? { mode: "squads", types: rTypes.length ? rTypes : ["spear"] } : undefined,
    enemy: en, hq: { x: 375, y: 170 }, reservePlan: [{ at: 5, frac: 0.5 }, { at: 15, frac: 0.5 }] };
}
function g2OptStart(i) {
  if (!g2OptOpen(i)) return;
  perfMode = null; G2P.lastStart = JSON.parse(JSON.stringify(G2P.troops)); G2.boostUsed = 0; g2Save();
  curOpts = { def: g2OptStage(i), g2: -1, g2opt: i }; startBattle(curOpts.def.id, curOpts);
}
function g2OptResult() {
  const i = curOpts.g2opt, o = G2.OPT[i], R = G2.OPTR[o.k], r = W.result, win = !!r.win; G2P.optDone = G2P.optDone || [];
  const first = win && !G2P.optDone.includes(i), st = G2P.lastStart || G2P.troops, held = curOpts.def.held || {};
  const alive = { spear: 0, shield: 0, archer: 0, cavalry: 0 };
  for (let j = 0; j < W.hi; j++) if (W.alive[j] && !W.die[j] && W.side[j] === 0) alive[TYPES[W.type[j]]]++;
  const undeployed = Math.max(0, W.reserve.total - W.reserve.deployed), sendT = Math.max(1, g2Total(st) - g2Total(held));
  let food = 0, hon = 0;
  if (win) { const after = {}; for (const k of G2.ORDER) after[k] = (held[k] || 0) + alive[k] + Math.round(undeployed * Math.max(0, (st[k] || 0) - (held[k] || 0)) / sendT);
    G2P.troops = g2Clamp(after); G2P.lastWin = JSON.parse(JSON.stringify(G2P.troops)); const k = first ? 1 : G2.REPLAY;
    food = Math.round(G2.FOOD[o.req] * R.food * k); hon = Math.max(1, Math.round(G2.HON[o.req] * R.hon * k)); if (first) G2P.optDone.push(i); }
  else G2P.troops = JSON.parse(JSON.stringify(st)); // 패배: 출전 전 병력 그대로 복구, 보상 없음
  G2P.food += food; G2P.honor += hon; g2Save(); G2.lastReward = { food };
  const adOk = g2AdLeft() > 0;
  panel(`<div class="resbox"><h1 class="${win ? "good" : "bad"}">${win ? "성공" : "실패"} <small style="font-size:14px;color:var(--sub)">${curOpts.def.name} · ${r.t}초</small></h1>
  <table><tr><td>군량</td><td class="n">+${fmt(food)}</td></tr><tr><td>공훈</td><td class="n">+${fmt(hon)}</td></tr>
  <tr><td>보유 병력</td><td class="n">${fmt(g2Total())}명 <small style="color:var(--sub)">(출전 전 ${fmt(g2Total(st))})</small></td></tr></table>
  ${!win ? `<p>${r.why === "시간 초과" ? "시간이 다 됐습니다. " : ""}선택 전투는 져도 병력이 그대로 돌아옵니다. 보상은 없습니다.</p>` : ""}
  ${!first && win ? `<p>다시 한 선택 전투라 보상은 30%입니다.</p>` : ""}</div>
  <div class="row">${win && food > 0 && adOk ? `<button class="btn gold" id="g2AdWin">광고 보고 군량 +50% (모의)</button>` : ""}</div>
  <div class="row"><button class="btn primary" id="g2Lobby">출전 준비로</button><button class="btn" id="g2OptAgain">다시 도전</button></div>`);
  $("#g2Lobby").onclick = () => g2Lobby(); $("#g2OptAgain").onclick = () => g2OptStart(i);
  if ($("#g2AdWin")) $("#g2AdWin").onclick = () => mockAd("food50", ok => { if (!ok) return; g2UseAd(); const add = Math.round(food * 0.5); G2P.food += add; g2Save(); $("#g2AdWin").disabled = true; $("#g2AdWin").textContent = `군량 +${fmt(add)} 받음`; });
}
// 숙련도: vet[병종][b] = 살아남은 승리 b회(5 = 5회 이상)인 병사 수. 합계는 항상 보유 병력과 같게 맞춤
function g2VetSync(P = G2P) { P.vet = P.vet || {}; for (const k of G2.ORDER) { const a = P.vet[k] = P.vet[k] || [0, 0, 0, 0, 0, 0]; let d = (P.troops[k] || 0) - a.reduce((x, y) => x + y, 0);
  if (d > 0) a[0] += d; else for (let b = 0; b < 6 && d < 0; b++) { const t = Math.min(a[b], -d); a[b] -= t; d += t; } } }
function g2VetTier(b) { return b >= 5 ? 2 : b >= 2 ? 1 : 0; }
function g2VetCount(k, P = G2P) { g2VetSync(P); const a = P.vet[k]; return [a[0] + a[1], a[2] + a[3] + a[4], a[5]]; }
function g2Start(s) {
  if (s > G2P.cleared.length) return;
  g2VetSync(); perfMode = null; G2P.lastStart = JSON.parse(JSON.stringify(G2P.troops)); G2P.lastStartVet = JSON.parse(JSON.stringify(G2P.vet)); G2.boostUsed = G2P.boost; g2Save();
  curOpts = { def: g2Stage(s), g2: s }; G2P.boost = 0; g2Save(); startBattle(curOpts.def.id, curOpts);
}
// 전투 후: 생존 병력 귀환 + 보상
function g2Result() {
  if (curOpts.g2opt !== undefined) return g2OptResult();
  const rank0 = g2Rank();
  const s = curOpts.g2, r = W.result, win = !!r.win, first = win && !G2P.cleared.includes(s);
  // 귀환: 실제로 싸우고 살아남은 병사(숙련 기록 있음) + 아직 투입 안 된 병사. 임시 병력(기록 없음)은 귀환하지 않음
  const nv = {}, av = {}; for (const k of G2.ORDER) { nv[k] = [0, 0, 0, 0, 0, 0]; av[k] = [0, 0, 0, 0, 0, 0]; for (const b of (W.vetQ && W.vetQ[k]) || []) nv[k][b]++; }
  for (let i = 0; i < W.hi; i++) if (W.alive[i] && !W.die[i] && W.side[i] === 0 && W.vb[i] >= 0) av[TYPES[W.type[i]]][W.vb[i]]++;
  const VS = { up1: 0, up2: 0, deadV: 0, deadE: 0, pris: 0 }; { const aliveB = [0, 0, 0, 0, 0, 0]; for (const k of G2.ORDER) av[k].forEach((c, b) => aliveB[b] += c);
    VS.deadE = Math.max(0, W.vbSpawn[5] - aliveB[5]); VS.deadV = Math.max(0, W.vbSpawn[2] + W.vbSpawn[3] + W.vbSpawn[4] - aliveB[2] - aliveB[3] - aliveB[4]); }
  const enemyLossFrac = r.lost[1] / Math.max(1, r.lost[1] + r.left[1]);
  let mer = 0, food = 0, hon = 0, note = "";
  if (win) { const k = first ? 1 : G2.REPLAY; mer = G2.MER[s] * k; food = G2.FOOD[s] * k; hon = G2.HON[s] * (first ? 1 : G2.REPLAY);
    for (const t of G2.ORDER) av[t].forEach((c, b) => { const nb = Math.min(5, b + 1); nv[t][nb] += c; if (nb === 2) VS.up1 += c; if (nb === 5 && b === 4) VS.up2 += c; });
    const after = {}; for (const t of G2.ORDER) after[t] = nv[t].reduce((x, y) => x + y, 0); G2P.troops = after; G2P.vet = nv; if (first) G2P.cleared.push(s);
    // 포로 영입: 적 최초 병력 10% + 끝에 도망 중인 적 50% (해금된 병종만, 지휘 한도 남은 칸까지)
    const en = curOpts.def.enemy.filter(q => !q.boss), e0 = en.reduce((x, q) => x + q.n, 0), flee = W.squads.filter(q => q.side === 1 && q.routed).reduce((x, q) => x + q.alive, 0);
    const room = Math.max(0, g2Rank().cap - g2Total()), ok = G2.ORDER.filter(t => g2TypeOpen(t) && en.some(q => q.type === t));
    let p = Math.min(room, Math.round((e0 * 0.1 + flee * 0.5) * (first ? 1 : G2.REPLAY))); if (!ok.length) p = 0; VS.pris = p;
    const wsum = ok.reduce((x, t) => x + en.filter(q => q.type === t).reduce((y, q) => y + q.n, 0), 0); let given = 0;
    ok.forEach((t, idx) => { const a = idx === ok.length - 1 ? p - given : Math.round(p * en.filter(q => q.type === t).reduce((y, q) => y + q.n, 0) / wsum); given += a; G2P.troops[t] = (G2P.troops[t] || 0) + a; G2P.vet[t][0] += a; }); }
  else { // 패배 보호: 출전 직전 병력·숙련도 그대로 복구 + 군량 50% (적에게 30% 이상 피해를 줘야 지급 — 고의 패배 방지)
    G2P.troops = JSON.parse(JSON.stringify(G2P.lastStart || G2P.troops)); if (G2P.lastStartVet) G2P.vet = JSON.parse(JSON.stringify(G2P.lastStartVet)); VS.deadE = VS.deadV = 0;
    G2P.lossN = G2P.lossN || {}; const ln = G2P.lossN[s] || 0;
    if (G2P.cleared.includes(s)) note = "이미 깬 전투의 패배는 군량 보상이 없습니다.";
    else if (enemyLossFrac < 0.3) note = "적 피해 30% 미만이라 군량 보상 없음 (고의 패배 방지)";
    else if (ln >= 3) note = "같은 전투 패배 보상은 3번까지입니다.";
    else { food = G2.FOOD[s] * G2.LOSS_FOOD; G2P.lossN[s] = ln + 1; } }
  const stT = g2Total(G2P.lastStart || G2P.troops); G2.boostUsed = 0;
  G2P.merit += mer; G2P.food += food; G2P.honor += hon; g2Save(); const rank1 = g2Rank();
  G2.lastReward = { food };
  const adOk = g2AdLeft() > 0;
  panel(`<div class="resbox"><h1 class="${win ? "good" : "bad"}">${win ? (winGrade(W) || WG[1]).t : "패배"} <small style="font-size:14px;color:var(--sub)">${curOpts.def.name} · ${r.t}초</small></h1>
  <table><tr><td>전공</td><td class="n">+${fmt(mer)}</td></tr><tr><td>군량</td><td class="n">+${fmt(food)}</td></tr><tr><td>공훈</td><td class="n">+${fmt(hon)}</td></tr>
  ${W.g2gen ? `<tr><td>장군 기록</td><td class="n" style="font-size:12px">${W.g2gen.map(g => `${GEN2.INFO[g.k].name} 발동 ${(W.g2stat.act[g.k] || 0)}회·상시 ${(W.g2stat.pas[g.k] || 0)}회`).join("<br>")}</td></tr>` : ""}
  ${VS.pris ? `<tr><td><b class="good">포로 합류</b></td><td class="n"><b class="good" style="font-size:17px">+${VS.pris}명</b></td></tr>` : ""}
  ${VS.up1 || VS.up2 ? `<tr><td>숙련 승급</td><td class="n">${VS.up1 ? `<span style="color:#cfd8e6">숙련병 +${VS.up1}</span>` : ""}${VS.up2 ? ` <span style="color:#f2c14e">정예병 +${VS.up2}</span>` : ""}</td></tr>` : ""}
  ${VS.deadE || VS.deadV ? `<tr><td>전사한 고참</td><td class="n" style="color:#e08a7a">${VS.deadE ? `정예병 ${VS.deadE}명 ` : ""}${VS.deadV ? `숙련병 ${VS.deadV}명` : ""}</td></tr>` : ""}
  <tr><td>${win ? "귀환 병력" : "보유 병력"}</td><td class="n">${fmt(g2Total())}명 <small style="color:var(--sub)">(출전 ${fmt(stT)})</small></td></tr></table>
  ${rank1.i > rank0.i ? `<h2 class="good" style="text-align:center">승급! ${rank1.name} · 지휘 한도 ${fmt(rank1.cap)}명</h2>` : ""}
  ${rank1.next ? `<div style="margin:6px 0 2px;font-size:12.5px;color:var(--sub)">${rank1.name} → ${rank1.next.name} · 챕터 진행 ${rank1.c} / 10 · 지휘 한도 ${fmt(rank1.cap)}명${rank1.cap > rank0.cap ? ` <b class="good">(+${rank1.cap - rank0.cap})</b>` : ""}</div><div style="height:8px;background:#0006;border-radius:4px;overflow:hidden"><div style="height:100%;width:${rank1.c * 10}%;background:linear-gradient(90deg,#c9a24a,#f2d27a)"></div></div>` : ""}
  ${!win ? `<p>패배 보호: 출전 전 병력과 숙련도를 그대로 되돌렸습니다. ${note}</p>` : ""}
  ${!first && win ? `<p>다시 깬 전투라 보상은 30%입니다.</p>` : ""}</div>
  <div class="row">${win && food > 0 && adOk ? `<button class="btn gold" id="g2AdWin">광고 보고 군량 +50% (모의)</button>` : ""}${!win && adOk ? `<button class="btn gold" id="g2AdLoss">광고 보고 재도전 지원 병력 (모의)</button>` : ""}</div>
  <div class="row"><button class="btn main" id="g2Lobby">출전 준비로</button><button class="btn" id="g2Again">같은 전투 다시</button><button class="btn" id="g2Detail">자세한 기록</button></div>`);
  if ($("#g2AdWin")) $("#g2AdWin").onclick = () => mockAd("food50", ok => { if (!ok) return; g2UseAd(); G2P.food += G2.lastReward.food * 0.5; g2Save(); $("#g2AdWin").disabled = true; $("#g2AdWin").textContent = `군량 +${fmt(G2.lastReward.food * 0.5)} 받음`; });
  if ($("#g2AdLoss")) $("#g2AdLoss").onclick = () => mockAd("retry", ok => { if (!ok) return; g2UseAd(); const add = Math.round(G2.E[s] * 0.2), cap = g2Rank().cap; G2P.troops.spear += Math.max(0, Math.min(add, cap - g2Total())); g2Save(); $("#g2AdLoss").disabled = true; $("#g2AdLoss").textContent = "창병 지원 받음"; });
  if (rank1.i > rank0.i) g2Promo(rank0, rank1); // 승급 의식이 결과 위에 먼저 뜸
  $("#g2Lobby").onclick = () => { running = false; showMenu(); }; $("#g2Again").onclick = () => g2Start(s); $("#g2Detail").onclick = () => { const k = curOpts.g2; curOpts.g2 = undefined; showResult(); curOpts.g2 = k; };
}
// 승급 의식: 새 계급 → 지휘 한도 → 새 병종 → 합류 장군을 한 장씩
function g2Promo(r0, r1, o = {}) {
  const types = G2.ORDER.filter(k => G2.UNLOCK[k].r === r1.i), gens = o.gens === false ? [] : GEN2.LIST.filter(k => GEN2.INFO[k].unlock === r1.i);
  const cards = [[`${r1.name}`, `<div class="ptr" style="justify-content:center">${portImg("jin_full", "ptj")}${portImg(heroSkin(r1.name).slice(3))}</div><small>진무현 장군이 임명장을 내린다</small><br>${r0.name}에서 ${r1.name}(으)로 승급했습니다.<br>이제 ${fmt(r1.cap)}명을 거느리는 지휘관입니다.`],
    ["지휘 한도", `<b style="font-size:34px">${fmt(r0.cap)} → ${fmt(r1.cap)}</b><br>더 많은 병사를 모을 수 있습니다.`]];
  if (o.story) cards.splice(1, 0, ["이야기", o.story + (o.food ? `<br><br><b style="color:#ffe08a">하사 군량 +${o.food.toLocaleString()}</b><br><small>진영에서 병사를 모집하세요</small>` : "")]); /* 승급 사연 (정규군 편입 등) */
  if (types.length) cards.push(["새 병종", types.map(k => `<b style="font-size:26px">${G2.TN[k]}</b>`).join(" · ") + "<br>병력 모집에서 바로 뽑을 수 있습니다."]);
  if (gens.length) cards.push(["합류한 장군", gens.map(k => `<b style="font-size:22px">${GEN2.INFO[k].name}</b><br><small>${GEN2.INFO[k].act}</small>`).join("<br>") + `<br>장군 자리 ${genSlots()}칸`]);
  const box = document.createElement("div"); box.id = "promo";
  box.style.cssText = "position:fixed;inset:0;z-index:40;background:radial-gradient(circle at 50% 40%,#3a2a10,#050403 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#f3e3b8;padding:24px;opacity:0;transition:opacity .4s";
  document.body.appendChild(box); let k = 0;
  const show = () => { const [t, d] = cards[k]; box.innerHTML = `<div style="font-size:14px;color:#c9a24a;letter-spacing:4px">${k === 0 ? "승 급" : `${k + 1} / ${cards.length}`}</div>
    <div style="font-size:${k === 0 ? 52 : 30}px;font-weight:900;margin:10px 0 14px;text-shadow:0 0 24px #e3b65388">${t}</div><div style="font-size:16px;line-height:1.6">${d}</div>
    <button class="btn main" style="margin-top:28px;min-width:180px;flex:none;height:50px">${k < cards.length - 1 ? "다음" : "확인"}</button>`;
    box.querySelector("button").onclick = () => { k++; if (k < cards.length) show(); else { box.style.opacity = 0; setTimeout(() => box.remove(), 400); } }; };
  show(); requestAnimationFrame(() => box.style.opacity = 1);
}
// 출전 준비 (로비 + 병력 모집)
function g2Lobby() {
  const R = g2Rank(), tot = g2Total(), next = R.next, prog = next ? R.c / 10 : 1;
  const stg = G2.E.map((e, s) => { const done = G2P.cleared.includes(s), open = s <= G2P.cleared.length; return `<button class="scn" data-g2="${s}" ${open ? "" : "disabled style=\"opacity:.4\""}><b>1-${s + 1} ${G2.NAMES[s]}</b> ${done ? "✓" : open ? "" : "🔒"}<span>적 ${fmt(e)}명 · 승리 전공 ${fmt(G2.MER[s])} · 군량 ${fmt(G2.FOOD[s])} · 공훈 ${G2.HON[s]}${done ? " (다시 하기 30%)" : ""}</span></button>`; }).join("");
  const steps = R.cap < 200 ? [1, 5, 10] : R.cap < 2000 ? [10, 50, 100] : [10, 100, 1000];
  const rec = G2.ORDER.map(k => !g2TypeOpen(k) ? `<div class="row" style="opacity:.45"><span><b>${G2.TN[k]}</b> 🔒 ${G2.UNLOCK[k].why}</span></div>` : `<div class="row" style="flex-wrap:nowrap"><span style="min-width:92px"><b>${G2.TN[k]}</b> ${fmt(G2P.troops[k] || 0)}<br><small style="color:var(--sub)">${(([a, b, c]) => `신${a}${b ? ` <i style="color:#cfd8e6;font-style:normal">숙${b}</i>` : ""}${c ? ` <i style="color:#f2c14e;font-style:normal">정${c}</i>` : ""}`)(g2VetCount(k))} · 군량 ${G2.COST[k]}</small></span>${steps.map(n => `<button class="btn" data-rec="${k}" data-n="${n}" style="min-width:0;padding:0 4px">+${fmt(n)}</button>`).join("")}<button class="btn" data-rec="${k}" data-n="max" style="min-width:0;padding:0 4px">최대</button></div>`).join("");
  $("#g2").innerHTML = `<div class="resbox" style="padding:0 4px"><h1 style="font-size:20px">${R.name} <small style="font-size:13px;color:var(--sub)">지휘 한도 ${fmt(R.cap)}명</small></h1>
    <div style="height:8px;background:#2a333c;border-radius:4px;overflow:hidden;margin:4px 0"><i style="display:block;height:100%;width:${prog * 100}%;background:#e3b653"></i></div>
    <p style="margin:2px 0">챕터 1 진행 ${R.c} / 10 · 전공 ${fmt(G2P.merit)}</p>
    ${next ? `<p style="margin:2px 0;font-size:12.5px">1-10 승리 시 <b>${next.name}</b>: 지휘 한도 ${fmt(next.cap)}${G2.ORDER.filter(k => G2.UNLOCK[k].r === R.i + 1).map(k => " · " + G2.TN[k] + " 해금").join("")} · 장군 자리 ${GEN2.SLOTS[Math.min(4, R.i + 1)]}${GEN2.LIST.filter(k => GEN2.INFO[k].unlock === R.i + 1).length ? " · " + GEN2.LIST.filter(k => GEN2.INFO[k].unlock === R.i + 1).map(k => GEN2.INFO[k].name).join("·") + " 합류" : ""}</p>` : ""}
    <table><tr><td>보유 병력</td><td class="n"><b>${fmt(tot)}</b> / ${fmt(R.cap)}</td></tr><tr><td>군량</td><td class="n">${fmt(G2P.food)}</td></tr><tr><td>공훈 (장군 강화, 다음 단계)</td><td class="n">${fmt(G2P.honor)}</td></tr><tr><td>광고 보상 오늘 남은 횟수</td><td class="n">${g2AdLeft()}</td></tr></table></div>
    ${genLobbyHtml()}
    <h2>병력 모집</h2><p id="g2Msg" class="warn" style="min-height:1em"></p>${(() => { const nx = [...Array(10).keys()].find(x => !G2P.cleared.includes(x)); if (nx === undefined) return ""; const need = Math.min(R.cap, Math.floor(G2.T[nx] * 0.8)) - tot;
      return need > 0 && G2P.food < need * G2.COST.spear ? `<div class="row"><button class="btn gold" id="g2Draft">징집령: 창병 신병 ${need}명 무료 보충</button></div>` : ""; })()}${rec}
    <h2>챕터 1 — 십인장의 길</h2>
    <div class="row"><button class="btn ${G2P.boost ? "gold" : ""}" id="g2Boost" ${G2P.boost || g2AdLeft() <= 0 ? "disabled" : ""}>${G2P.boost ? "다음 전투 임시 지원군 +10% 준비됨" : "광고 보고 다음 전투 임시 지원군 +10% (모의)"}</button></div><h2 style="margin-top:10px;font-size:15px">선택 전투 <small style="font-size:12px;color:var(--sub)">건너뛰어도 됩니다 · 져도 병력 그대로</small></h2>${G2.OPT.map((o, i) => [o, i]).filter(([o, i], k, A) => g2OptOpen(i) || A.findIndex(([q, j]) => !g2OptOpen(j)) === k).map(([o, i]) => { const open = g2OptOpen(i), done = (G2P.optDone || []).includes(i), R = G2.OPTR[o.k]; return `<button class="scn" data-g2o="${i}" ${open ? "" : "disabled style=\"opacity:.4\""}><b>${o.name}</b> ${done ? "✓" : open ? "" : `🔒 1-${o.req + 1} 승리 후`}<span>${o.k === "scout" ? "병력 1/4 · 적 1.2배 · 시간 제한" : "전 병력 · 적 1.15배 · 시간 제한"} · 군량 ${fmt(Math.round(G2.FOOD[o.req] * R.food))} · 공훈 ${Math.max(1, Math.round(G2.HON[o.req] * R.hon))}${done ? " (다시 하기 30%)" : ""}</span></button>`; }).join("")}
    <h2 style="margin-top:10px;font-size:15px">본전투</h2>${stg}${R.i >= 1 ? `<button class="scn" disabled style="opacity:.5"><b>챕터 2 — 백인장의 길</b> 준비 중<span>백 명에서 천 명으로. 궁병과 함께하는 다음 이야기.</span></button>` : ""}
    <div class="row"><button class="btn" id="g2Reset" style="flex:none">진행 초기화</button></div>`;
  document.querySelectorAll("[data-rec]").forEach(b => b.onclick = () => { const k = b.dataset.rec, c = G2.COST[k], room = R.cap - g2Total(), afford = Math.floor(G2P.food / c);
    let n = b.dataset.n === "max" ? Math.min(room, afford) : Math.min(+b.dataset.n, room, afford); if (n <= 0) { const m = $("#g2Msg"); if (m) m.textContent = room <= 0 ? "지휘 한도가 가득 찼습니다. 승급하면 더 모을 수 있습니다." : "군량이 부족합니다. 전투에서 이겨 군량을 얻으세요."; return; }
    G2P.troops[k] = (G2P.troops[k] || 0) + n; G2P.food -= n * c; g2Save(); g2Lobby(); });
  document.querySelectorAll("[data-g2]").forEach(b => b.onclick = () => g2Start(+b.dataset.g2));
  document.querySelectorAll("[data-g2o]").forEach(b => b.onclick = () => g2OptStart(+b.dataset.g2o)); genLobbyBind();
  if ($("#g2Draft")) $("#g2Draft").onclick = () => { const nx = [...Array(10).keys()].find(x => !G2P.cleared.includes(x)), need = Math.min(R.cap, Math.floor(G2.T[nx] * 0.8)) - g2Total();
    if (need > 0 && G2P.food < need * G2.COST.spear) { G2P.troops.spear += need; g2VetSync(); g2Save(); } g2Lobby(); };
  if ($("#g2Boost")) $("#g2Boost").onclick = () => mockAd("reserve10", ok => { if (!ok) return; g2UseAd(); G2P.boost = 1; g2Save(); g2Lobby(); });
  $("#g2Reset").onclick = () => { if (!$("#g2Reset").dataset.sure) { $("#g2Reset").dataset.sure = 1; $("#g2Reset").textContent = "한 번 더 누르면 초기화"; return; } G2P = g2Def(); g2Save(); g2Lobby(); };
}
