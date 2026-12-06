// =====================================================================
// 삼국지 천하대결 · 전략 화면(난세2)과 전투 화면을 잇는 다리 (2026-12-06, v2)
// 전략 화면이 battle/?ext=1 을 띄우고 postMessage로 "싸울 상황(BattleRequest)"을 보낸다.
// 전투가 끝나면 "결과(BattleResult)"를 돌려보낸다. 전투 규칙은 천군 그대로, 판 데이터만 상황으로 조립한다.
//
// BattleRequest v2 = { title, kind:"field"|"siege", ps:"att"|"def", terrain, season, wall, battleId,
//   my/foe:{ troops, name, unit, morale, train, general:{gid,name,m,i,l}, helpers:[{gid,name,m,i,l}] },
//   boost:{ mine, tac:"ambush"|"fire"|"charge"|"wall", k } }   (계책 성공 여부는 전략에서 이미 정해짐 — 다시 판정하지 않음)
// BattleResult = { win, why, t, myLossR, foeLossR, heroDown, foeGeneralDown, battleId }
// =====================================================================

/** 능력치(100점, 70 = 보통) → 전투 배율. 상담 변환식(추정값, 밸런스 시험으로 조정) */
class StatMap {
  static heroDmg(m) { return 0.5 + m / 140; }
  static heroHp(m) { return 0.65 + m / 200; }
  static troop(l) { return 0.65 + l / 200; }
  static train(t) { return 0.8 + (t || 50) / 250; }
}

/** 계책·상황별 시작 연출: 판 데이터(언덕·사건·배치)만 더한다. 새 병력을 만들지 않는다(매복 = 기존 병력 일부를 언덕에) */
class ScenarioBuilder {
  static RUSH = new Set(["spear", "cavalry"]); /* 복병으로 보낼 병종 */
  static CAV = new Set(["cavalry"]);
  constructor(q, T) { this.q = q; this.T = T; this.M = 375; this.lines = []; this.events = []; this.posts = []; }
  get mine() { return this.q.boost && this.q.boost.mine; }
  get tac() { return this.q.boost && this.q.boost.tac; }
  build() {
    const f = { ambush: "ambush", fire: "fire", charge: "charge", wall: "wall" }[this.tac];
    if (f && this.mine) this[f + "Mine"](); else if (f) this[f + "Foe"]();
    return this;
  }
  ambushMine() { /* 매복 성공: 아군 병력 약 1/4이 오른쪽 언덕 위에 숨어 있다가 4초 뒤 적 옆구리로 */
    const hy = Math.round(this.T.FH * 0.45); this.T.hills.push({ x: 650, y: hy, rx: 230, ry: 120, h: 34 });
    this.lines.push("매복 성공 · 언덕 위 복병이 4초 뒤 적의 옆구리를 친다");
    this.posts.push(d => { const L = d.ally.filter(a => !a.comp && ScenarioBuilder.RUSH.has(a.type)), tot = d.ally.filter(a => !a.comp).reduce((n, a) => n + a.n, 0); let moved = 0, k = 0;
      for (const a of L) { if (moved > tot * 0.27 || k >= 4) break; a.id = "복병" + (++k); a.x = 600 + (k % 2) * 80; a.y = hy - 30 + (k > 2 ? 50 : 0); moved += a.n; } });
    this.events.push({ type: "say", when: { t: 1.5 }, say: "매복 성공! 언덕 위 복병이 때를 기다린다" }, { type: "look", when: { t: 1.5 }, x: 640, y: hy, hold: 2600 });
    for (let k = 1; k <= 4; k++) this.events.push({ type: "order", when: { t: 4 }, squad: "복병" + k, order: { kind: "charge", tx: this.M - 40, ty: 470 } });
    this.events.push({ type: "morale", when: { t: 4.2 }, side: 1, amount: -15, say: "복병이 적의 옆구리를 찔렀다! 적 사기가 흔들린다" });
  }
  ambushFoe() { /* 매복 당함: 4초 뒤 오른쪽에서 적 복병 (적 병력 일부를 떼어 냄) */
    const n = Math.max(20, Math.round(this.T._foeUnits * 0.22)); this.T._foeCut = n;
    this.lines.push("적의 매복이 숨어 있다 · 오른쪽 옆구리를 조심하라");
    this.events.push({ type: "reinforce", when: { t: 4 }, say: "적 복병이다! 오른쪽 옆구리!", squads: [{ type: "spear", n, x: 735, y: this.T.FH - 520, ai: { start: 0, charge: true } }] });
    this.events.push({ type: "look", when: { t: 4 }, x: 690, y: this.T.FH - 520, hold: 1600 }, { type: "morale", when: { t: 4.2 }, side: 0, amount: -10 });
  }
  fireMine() { /* 화공 성공: 적진에 불길 세 곳(12초간 탄다) */
    this.lines.push("화공 성공 · 적진에 불길이 번진다");
    for (const [x, y] of [[this.M - 150, 430], [this.M + 150, 430], [this.M, 320]]) this.events.push({ type: "hazard", when: { t: 1 }, x, y, r: 85, warn: 1.2, dmg: 6, burn: 12, dps: 1.6, cap: 30 }); /* 2026-12-06 검수: 불 한 번에 부대가 통째로 녹던 것 → 한 번에 최대 30명, 약하게 오래 */
    this.events.push({ type: "look", when: { t: 0.8 }, x: this.M, y: 400, hold: 2400 }, { type: "morale", when: { t: 2.4 }, side: 1, amount: -10, say: "화공! 적진이 불길에 휩싸였다" });
  }
  fireFoe() { /* 적의 화공: 우리 진영 앞에 불길 */
    this.lines.push("적의 화공 · 진영 앞에 불길이 오른다, 불을 피해 움직여라");
    const y = this.T.FH - 330; for (const x of [this.M - 160, this.M + 160]) this.events.push({ type: "hazard", when: { t: 1.5 }, x, y, r: 80, warn: 1.5, dmg: 5, burn: 10, dps: 1.3, cap: 30 });
    this.events.push({ type: "morale", when: { t: 3 }, side: 0, amount: -8, say: "적이 불을 질렀다!" });
  }
  chargeMine() { /* 돌격 계책: 기병이 앞줄에서 시작, 2초 뒤 돌격 + 사기 */
    this.lines.push("돌격 계책 · 기병이 앞줄에서 2초 뒤 돌격한다");
    this.posts.push(d => { let k = 0; for (const a of d.ally) if (!a.comp && ScenarioBuilder.CAV.has(a.type)) { a.id = "돌격" + (++k); a.y -= 170; } });
    for (let k = 1; k <= 3; k++) this.events.push({ type: "order", when: { t: 2 }, squad: "돌격" + k, order: { kind: "charge", tx: this.M, ty: 480 } });
    this.events.push({ type: "morale", when: { t: 2 }, side: 0, amount: 10, say: "돌격하라! 함성이 전장을 덮는다" });
  }
  chargeFoe() { this.lines.push("적이 돌격해 온다 · 창병으로 받아라"); this.events.push({ type: "allOut", when: { t: 3 } }); }
  wallMine() { this.lines.push("방진 계책 · 아군 사기가 높다"); this.events.push({ type: "morale", when: { t: 1 }, side: 0, amount: 12, say: "방진을 굳혔다!" }); }
  wallFoe() { this.lines.push("적이 방진을 굳혔다 · 옆과 뒤를 노려라"); this.events.push({ type: "morale", when: { t: 1 }, side: 1, amount: 12 }); }
}

class ExtBattle {
  static get on() { try { return new URLSearchParams(location.search).get("ext") === "1"; } catch (e) { return false; } }
  /* 병종 비율: 전략 화면의 주력 병종을 조금 더 많이 */
  static mix(unit) {
    const m = { shield: 0.26, spear: 0.34, archer: 0.22, cavalry: 0.18 }, main = { spear: "spear", cav: "cavalry", bow: "archer", shield: "shield", inf: "shield" }[unit];
    if (main) { for (const k in m) m[k] *= 0.8; m[main] += 0.2; }
    return m;
  }
  static unitType(unit) { return { cav: "cavalry", bow: "archer", spear: "spear" }[unit] || "spear"; }
  static stage(q) { return ExtBattle.kind(q).build(q); }
  static kind(q) { return ExtBattle.KINDS[q.kind] || FieldKind; }
  /* 소개 화면 초상화: 내 장수·적장·도우미 (전략 화면 초상화 파일 이름) */
  static ports(q) { const g = x => x ? { name: x.name, img: x.img || null } : null; return { me: g(q.my.general || { name: q.my.name }), foe: g(q.foe.general || { name: q.foe.name }), helpers: (q.my.helpers || []).map(g) }; }
  static clean(t) { return String(t || "").replace(/[<>&]/g, ""); }
  static start(q) {
    ExtBattle.req = q;
    const T = ExtBattle.stage(q); JST.push(T); const st = JST.length - 1;
    jJump(st); JP.title = "만인장"; /* 주인공 차림 고정(그림 하나만 싣는다) */
    /* 동료 장수 = 난세2 도우미 장수 (기술·그림은 천군 동료 것을 빌리고 이름만 바꿔 보여 준다). 일기토엔 나오지 않음 */
    const POOL = ["강철운", "한태산", "백서린", "윤천익", "진무현"], H = T.duel ? [] : q.my.helpers || [];
    JP.comp = H.map((h, i) => ({ name: POOL[i], disp: h.name, type: ExtBattle.unitType(q.my.unit), lv: Math.max(1, Math.min(10, Math.round((h.m || 60) / 10))), xp: 0, gid: h.gid })); JP.sel = JP.comp.map((c, i) => i); JP.selManual = true;
    { const room = T.duel ? 12 : 334 - JP.comp.length, m = T._my || ExtBattle.mix(q.my.unit); JP.army = { spear: Math.round(room * m.spear), shield: Math.round(room * m.shield), archer: Math.round(room * m.archer), cavalry: 0 }; JP.army.cavalry = room - JP.army.spear - JP.army.shield - JP.army.archer; JP.vet = jZeroV(); for (const k of JTYPES) JP.vet[k] = [JP.army[k], 0, 0, 0, 0, 0]; }
    jStart();
  }
  /* 첫 틱: 장수 능력치 등 반영 (판 종류별 처리는 각 클래스) */
  static init(W) {
    W.extInit = true; const q = ExtBattle.req; if (!q) return;
    ExtBattle.kind(q).init(W, q);
    const h = W.heroI, B = W.squads.find(S => S.side === 1 && S.boss), bm = B && B.members[0]; W.hpStart = [h !== undefined ? W.hp[h] : 1, bm !== undefined ? W.hp[bm] : 1]; /* 결과에 쓸 시작 체력 */
  }
  /* 끝: 결과 화면을 보여 주고, 단추를 누르면 전략 화면으로 결과를 보낸다 */
  static finish(W) {
    const q = ExtBattle.req || {}, K = ExtBattle.kind(q), res = K.result(W, q), clean = ExtBattle.clean;
    panel(`<div class="resbox" style="text-align:center"><h1>${clean(q.title)}</h1><h2 style="font-size:28px;margin:6px 0">${K.title(res)}</h2><p>${clean(res.why)}</p>
      <table>${K.table(W, q, res)}</table>
      <div class="row" style="margin-top:12px"><button class="btn main" id="extBack">전략 화면으로</button></div></div>`);
    const b = document.getElementById("extBack"); if (b) b.onclick = () => { b.disabled = true; try { parent.postMessage({ type: "sgtd-result", res }, location.origin); } catch (e) {} };
  }
  static listen() {
    if (!ExtBattle.on) return; document.body.classList.add("ext");
    { const fb = document.getElementById("fleeBtn"); if (fb) fb.onclick = () => { if (W && W.def.duel && !W.over) { W.fled = true; endBattle(W, false, "물러났다"); } }; } /* 일기토: 물러나기 */ /* 전략 화면에서 온 전투: 계급 표시 등 천군 전용 글자 숨김 */
    window.addEventListener("message", e => { if (e.origin !== location.origin || !e.data || e.data.type !== "sgtd-battle" || ExtBattle.req) return; ExtBattle.start(e.data.req); });
    try { parent.postMessage({ type: "sgtd-ready" }, location.origin); } catch (e) {}
    /* 미리 불러 두기: 전략 화면이 몰래 띄워 둔 동안 병사·장수 동작 그림을 받아 아틀라스까지 만들어 둔다 */
    try { animLoad(ExtBattle.WARM); } catch (e) {}
  }
}

/** 야전·공성·수성: 양군 전투 (계책 연출 포함) */
class FieldKind {
  static build(q) {
    const MY_UNITS = 300, dm = Math.max(1, Math.round((q.my.troops || 3000) / MY_UNITS)), foeUnits = Math.max(40, Math.min(450, Math.round((q.foe.troops || 3000) / dm)));
    const siege = q.kind === "siege", weDefend = siege && q.ps === "def", FH = siege ? 1700 : 1800, M = 375;
    const T = { ch: 4, cap: 334, dm, enemyCap: 450, n3: true, ext: true, bio: "field2", FH, camMin: siege ? 2.3 : 2.2, _foeUnits: foeUnits,
      name: q.title || (siege ? (weDefend ? "수성전" : "공성전") : "야전"), hills: [], reward: { food: 0, say: "" }, _my: ExtBattle.mix(q.my.unit) };
    if (q.terrain === "mountain" || q.terrain === "pass") T.hills.push({ x: M, y: FH - 290, rx: 380, ry: 170, h: 40 }, { x: 120, y: 760, rx: 220, ry: 110, h: 28 });
    else if (q.terrain === "forest") T.hills.push({ x: 120, y: 900, rx: 220, ry: 110, h: 26 });
    if (siege) T.cityWall = weDefend ? { y: 1180, depth: 130, top: 62, gate: { x: M, w: 84, hp: 220 }, attSide: 1, ladders: [190, 560], ladderAt: 14 } : { y: 760, depth: 130, top: 62, gate: { x: M, w: 84, hp: 150 }, attSide: 0, ladders: [190, 560], ladderAt: 14 };
    T.objectives = [{ type: "stalemate", sec: 45, after: 60 }]; /* 공통: 45초 동안 아무도 안 쓰러지면 남은 힘으로 판정 */
    if (siege && weDefend) T.objectives = [{ type: "survive", sec: 240, why: "성을 지켜 냈다" }, { type: "stalemate", sec: 45, after: 60, edge: 0.5 }]; /* 수성은 절반만 남아도 지킨 것 */
    if (siege && !weDefend) T.objectives.push({ type: "capture", points: [{ x: M, y: 430, r: 120, name: "관아" }], need: 10, minRatio: 0.4, why: "관아를 점령해 성을 함락했다" }); /* 성 안 관아를 10초 지키면 승리 (적 전멸까지 안 가도 됨) */
    const sc = new ScenarioBuilder(q, T).build(), fu = foeUnits - (T._foeCut || 0);
    /* 적군: 병종 비율대로 부대 + 적장(이름 있는 대장) */
    const fm = ExtBattle.mix(q.foe.unit), fl = StatMap.troop((q.foe.general || {}).l || 50) * StatMap.train(q.foe.train), enemy = [];
    const put = (type, n, x, y, st) => { if (n > 0) enemy.push({ type, n, x, y, ai: { start: st }, dmgMul: +fl.toFixed(3), morale: q.foe.morale }); };
    if (siege && !weDefend) { put("archer", Math.round(fu * 0.3), M, 560, 0); put("spear", Math.round(fu * 0.4), M, 330, 0); put("shield", Math.round(fu * 0.3), M, 250, 0); }
    else { put("shield", Math.round(fu * fm.shield), M - 170, 420, 0); put("spear", Math.round(fu * fm.spear), M + 170, 420, 0); put("archer", Math.round(fu * fm.archer), M, 300, 3); put("cavalry", Math.round(fu * fm.cavalry), M + 230, 560, 0); }
    const fg = q.foe.general;
    if (fg && fg.gid) enemy.push({ id: fg.name, skin: { cav: "gwi", bow: "gmuk" }[q.foe.unit] || "gcheol", type: ExtBattle.unitType(q.foe.unit) === "archer" ? "spear" : ExtBattle.unitType(q.foe.unit), n: 1, x: M, y: siege && !weDefend ? 300 : 360, big: 1, label: fg.name,
      ai: { start: 6 }, boss: { name: fg.name, hp: Math.round(40 + fg.m * 0.8), dmg: +(0.7 + fg.m / 70).toFixed(2), shock: 25, escape: true } });
    T.enemy = () => JSON.parse(JSON.stringify(enemy));
    T.events = sc.events; T.post = d => { for (const f of sc.posts) f(d); }; T.defOver = { ports: ExtBattle.ports(q) };
    /* 시작 소개(컷인): 장수·병력·상황·목표 */
    const g = q.my.general || { name: q.my.name, m: 70, l: 70 }, f2 = fg || { name: q.foe.name, m: 40, l: 45 };
    T.intro = [`병력 ${(q.my.troops || 0).toLocaleString()} 대 ${(q.foe.troops || 0).toLocaleString()}`, `${g.name} 무력 ${g.m}·통솔 ${g.l}  ·  ${f2.name} 무력 ${f2.m}·통솔 ${f2.l}`, ...sc.lines,
      `${q.season || ""} · ${siege ? (weDefend ? "성문을 지켜라" : "성문을 부숴라") : "적군을 무너뜨려라"}${fg && fg.gid ? ` · 적장 ${fg.name}` : ""}`];
    return T;
  }
  /* 첫 틱: 내 장수 능력치·아군 통솔·훈련·사기 반영 */
  static init(W, q) {
    const g = q.my.general || { m: 70, l: 70 };
    const H = W.squads[W.heroS]; if (H) { H.dmgMul = (H.dmgMul || 1) * StatMap.heroDmg(g.m); for (const m of H.members) W.hp[m] *= Math.min(1.2, StatMap.heroHp(g.m)); }
    const k = StatMap.troop(g.l) * StatMap.train(q.my.train);
    for (const S of W.squads) if (S.side === 0 && !S.hero) { S.dmgMul = (S.dmgMul || 1) * k; if (q.my.morale !== undefined) S.morale = Math.min(S.morale, q.my.morale); }
  }
  static result(W, q) {
    const r = W.result || {}, s0 = (W.stats.start[0] || 0) + (W.stats.deployed[0] || 0), s1 = (W.stats.start[1] || 0) + (W.stats.deployed[1] || 0), boss = W.squads.find(S => S.side === 1 && S.boss);
    return { battleId: q.battleId, win: !!r.win, why: r.why || "", t: r.t || 0,
      myLossR: s0 ? Math.min(1, (W.stats.lost[0] || 0) / s0) : 0, foeLossR: s1 ? Math.min(1, (W.stats.lost[1] || 0) / s1) : 0, heroDown: !!W.heroDown, foeGeneralDown: !!(boss && !boss.alive) };
  }
  static table(W, q, res) {
    const n = x => Math.round(x).toLocaleString(), my0 = q.my ? q.my.troops : 0, fo0 = q.foe ? q.foe.troops : 0, boss = W.squads.find(S => S.side === 1 && S.boss);
    return `<tr><td>아군</td><td class="n">${n(my0)} → ${n(my0 * (1 - res.myLossR))} (손실 ${Math.round(res.myLossR * 100)}%)</td></tr><tr><td>적군</td><td class="n">${n(fo0)} → ${n(fo0 * (1 - res.foeLossR))} (손실 ${Math.round(res.foeLossR * 100)}%)</td></tr>
      ${boss ? `<tr><td>적장 ${ExtBattle.clean(boss.label)}</td><td class="n">${res.foeGeneralDown ? "쓰러뜨림" : "놓침"}</td></tr>` : ""}<tr><td>내 장수</td><td class="n">${res.heroDown ? "부상" : "무사"}</td></tr>`;
  }
  static title(res) { return res.win ? "승 리" : "패 배"; }
}
ExtBattle.KINDS = { duel: DuelStage };
ExtBattle.WARM = ["hero5", "cspear", "cshield", "gkang", "ghan", "gwi", "gcheol", "gmuk", "m_aspear", "m_ashield", "m_aarcher", "m_acav", "m_espear", "m_eshield", "m_earcher", "m_ecav"]; /* 야전·공성·수성 = FieldKind(기본) */
