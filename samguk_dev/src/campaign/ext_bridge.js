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
  /** 전략 화면이 정한 체형 그림(look). 기병 대장은 말 탄 그림(여장수 제외). 그림이 준비 안 됐으면 null → 예전 그림 */
  static look(g, unit) { const k = g && g.look; if (!k || !ExtBattle.LOOKS.has(k)) return null; if (HeroArt.has(k)) return k; return ExtBattle.unitType(unit) === "cavalry" && k !== "gbaek" ? "gyun" : k; }
  static unitType(unit) { return { cav: "cavalry", bow: "archer", spear: "spear" }[unit] || "spear"; }
  static stage(q) { const T = ExtBattle.kind(q).build(q), g = q.my.general; if (g && HeroArt.OWN.has(g.look)) T.heroLook = g.look; /* 내 장수도 전용 그림 */ return T; }
  static kind(q) { return ExtBattle.KINDS[q.kind] || FieldKind; }
  /* 소개 화면 초상화: 내 장수·적장·도우미 (전략 화면 초상화 파일 이름) */
  static ports(q) { const g = x => x ? { name: x.name, img: x.img || null } : null; return { me: g(q.my.general || { name: q.my.name }), foe: g(q.foe.general || { name: q.foe.name }), helpers: (q.my.helpers || []).map(g) }; }
  static clean(t) { return String(t || "").replace(/[<>&]/g, ""); }
  static start(q) {
    ExtBattle.req = q; BGM.prime(["battle", "boss"]); /* 곡을 미리 받아 둠(싸우는 도중 받느라 끊기지 않게) */
    const T = ExtBattle.stage(q); JST.push(T); const st = JST.length - 1;
    jJump(st); JP.title = "만인장"; /* 주인공 차림 고정(그림 하나만 싣는다) */
    /* 동료 장수 = 난세2 도우미 장수 (기술·그림은 천군 동료 것을 빌리고 이름만 바꿔 보여 준다). 일기토엔 나오지 않음 */
    const POOL = ["강철운", "한태산", "백서린", "윤천익", "진무현"], H = T.duel || T.noComp ? [] : q.my.helpers || []; /* 일기토·난전: 동료 장수 없이 */
    JP.comp = H.map((h, i) => ({ name: POOL[i], disp: h.name, look: ExtBattle.look(h, q.my.unit), type: ExtBattle.look(h, q.my.unit) === "gbaek" ? "archer" : ExtBattle.unitType(q.my.unit), /* 여장수 그림은 활 쏘는 동작이라 궁수로 */ lv: Math.max(1, Math.min(10, Math.round((h.m || 60) / 10))), xp: 0, gid: h.gid })); JP.sel = JP.comp.map((c, i) => i); JP.selManual = true;
    { const room = T.armyN || (T.duel ? 12 : 334 - JP.comp.length), m = T._my || ExtBattle.mix(q.my.unit); JP.army = { spear: Math.round(room * m.spear), shield: Math.round(room * m.shield), archer: Math.round(room * m.archer), cavalry: 0 }; JP.army.cavalry = room - JP.army.spear - JP.army.shield - JP.army.archer; JP.vet = jZeroV(); for (const k of JTYPES) JP.vet[k] = [JP.army[k], 0, 0, 0, 0, 0]; }
    jStart();
  }
  /* 첫 틱: 장수 능력치 등 반영 (판 종류별 처리는 각 클래스) */
  static init(W) {
    W.extInit = true; const q = ExtBattle.req; if (!q) return;
    document.body.classList.toggle("siegedef", !!(W.field && W.field.wall && W.field.wall.attSide)); /* 수성 때만 「성문 열고 출격」 단추 */
    ExtBattle.kind(q).init(W, q); PassiveSkills.setup(W, q); W.musou = 0; /* 무쌍 없음: 모든 장수가 기술을 스스로 쓴다 */
    const h = W.heroI, B = W.squads.find(S => S.side === 1 && S.boss), bm = B && B.members[0]; W.hpStart = [h !== undefined ? W.hp[h] : 1, bm !== undefined ? W.hp[bm] : 1]; /* 결과에 쓸 시작 체력 */
  }
  /* 끝: 결과 화면을 보여 주고, 단추를 누르면 전략 화면으로 결과를 보낸다 */
  static finish(W) {
    const q = ExtBattle.req || {}, K = ExtBattle.kind(q), res = K.result(W, q), clean = ExtBattle.clean;
    panel(`<div class="resbox" style="text-align:center"><h1>${clean(q.title)}</h1><h2 style="font-size:28px;margin:6px 0">${K.title(res)}</h2><p>${clean(res.why)}</p>
      <table>${K.table(W, q, res)}${UI.spk && UI.spk.n ? `<tr><td>화면 끊김</td><td class="n">${UI.spk.n}번 · 가장 길게 ${(UI.spk.max / 1000).toFixed(2)}초<br><small>계산 ${UI.spk.sim || 0} · 그리기 ${UI.spk.draw || 0} · 기타 ${UI.spk.etc || 0}</small></td></tr>` : ""}</table>
      <div class="row" style="margin-top:12px"><button class="btn main" id="extBack">전략 화면으로</button></div></div>`);
    const b = document.getElementById("extBack"); if (b) b.onclick = () => { b.disabled = true; try { parent.postMessage({ type: "sgtd-result", res }, location.origin); } catch (e) {} };
  }
  static listen() {
    if (!ExtBattle.on) return; document.body.classList.add("ext");
    { const seen = new Set(), show = m => { if (!m || seen.has(m) || seen.size > 5) return; seen.add(m); let d = document.getElementById("errLine"); if (!d) { d = document.createElement("div"); d.id = "errLine"; d.style.cssText = "position:fixed;left:6px;right:6px;bottom:2px;z-index:99;font:11px/1.3 monospace;color:#ff9a8a;background:rgba(0,0,0,.6);padding:2px 6px;pointer-events:none;white-space:pre-wrap"; document.body.appendChild(d); } d.textContent = ("오류: " + m).slice(0, 300); };
      window.addEventListener("error", e => show(e.message + (e.lineno ? " @" + e.lineno : ""))); window.addEventListener("unhandledrejection", e => show(String(e.reason && e.reason.message || e.reason))); } /* 2026-12-06: 폰에서 멈출 때 원인을 화면에 한 줄로 남김(사장님이 캡처해 주실 수 있게) */
    { const sb = document.getElementById("sallyBtn"); if (sb) sb.onclick = () => { const F = W && W.field; if (!F || !F.sally || W.over) return; showBanner(F.sally.toggle(W)); sb.textContent = F.wall.gate.open && !F.wall.gate.breached ? "성문 닫기" : "성문 열고 출격"; }; } /* 수성: 성문 열고 출격 */
    { const fb = document.getElementById("fleeBtn"); if (fb) fb.onclick = () => { if (W && W.def.duel && !W.over) { W.fled = true; endBattle(W, false, "물러났다"); } }; } /* 일기토: 물러나기 */ /* 전략 화면에서 온 전투: 계급 표시 등 천군 전용 글자 숨김 */
    window.addEventListener("message", e => { if (e.origin !== location.origin || !e.data || e.data.type !== "sgtd-battle" || ExtBattle.req) return; ExtBattle.start(e.data.req); });
    try { parent.postMessage({ type: "sgtd-ready" }, location.origin); } catch (e) {}
    /* 미리 불러 두기: 전략 화면이 몰래 띄워 둔 동안 병사·장수 동작 그림을 받아 아틀라스까지 만들어 둔다 */
    try { animLoad(ExtBattle.WARM); } catch (e) {}
    /* 성·지형·기술 효과 그림도 미리 받아 풀어 둔다 (싸우는 도중 처음 그릴 때 그림을 푸느라 멈칫하던 것) */
    try { for (const k of ExtBattle.WARM_BG) { bioImg(k); const i = BIOI[k]; if (i && i.decode) i.decode().catch(() => {}); } for (const k of ExtBattle.WARM_FX) { skTex(k); const i = SKT[k]; if (i && i.decode) i.decode().catch(() => {}); } } catch (e) {}
  }
}

/** 성 종류 6가지 (2026-12-06 사장님 "성이 다 똑같으면 재미없다", 지피티 상담 「공성전 설계 개선」).
 *  같은 성벽 그림을 쓰되 성문 위치·사다리 수·성벽 높이·성문 체력·지형(언덕·강·협곡)·관아 점령 시간을 바꿔 싸우는 법이 달라지게.
 *  난세2 지형(산·강·관문)으로 먼저 고르고, 평지는 성벽 수치(30~130)로 토성·평지성·대도시를 고른다. 수치는 상담 권장값(시험 전) */
class CastleKind {
  static LIST = {
    earth: { name: "토성", tip: "성벽이 낮다 · 사다리로 금방 오른다", top: 0.65, gate: 0.5, lad: [0.18, 0.82], hp: 0.6, need: 6, climb: 0.65 },
    plain: { name: "평지성", tip: "성문과 사다리 두 갈래 · 수비군이 성문을 열고 출격하기도 한다", top: 1, gate: 0.5, lad: [0.18, 0.82], hp: 1, need: 8 },
    mount: { name: "산성", tip: "오르막을 올라 쳐야 한다 · 사다리는 한 곳뿐", top: 1.15, gate: 0.65, lad: [0.3], hp: 1, need: 8, hill: true },
    pass: { name: "관문", tip: "양옆이 벼랑 · 사다리 없이 성문을 깨야 한다", top: 1.3, gate: 0.5, lad: [], hp: 1.3, need: 8, canyon: true },
    river: { name: "하천성", tip: "성 앞이 강 · 다리 두 곳으로만 건넌다", top: 1, gate: 0.3, lad: [0.6, 0.85], hp: 1, need: 8, river: true },
    metro: { name: "대도시", tip: "성벽이 높고 성문이 단단하다 · 사다리 네 곳으로 나눠 오른다", top: 1.4, gate: 0.5, lad: [0.1, 0.25, 0.75, 0.9], hp: 1.8, need: 12, rows: 2 }
  };
  static TERRAIN = { mountain: "mount", river: "river", pass: "pass" };
  static pick(q) { const k = CastleKind.TERRAIN[q.terrain] || ((q.wall || 60) < 55 ? "earth" : (q.wall || 60) < 90 ? "plain" : "metro"); return Object.assign({ key: k }, CastleKind.LIST[k]); }
  /* 판 데이터에 성벽·지형을 붙인다. weDefend = 우리가 지킴(적이 위에서 옴) */
  static apply(T, q, weDefend) {
    const C = CastleKind.pick(q), W0 = 750, gx = Math.round(W0 * C.gate), y = weDefend ? 1180 : 760, top = Math.round(62 * C.top), depth = 130, wallK = Math.max(0.6, Math.min(1.4, (q.wall || 60) / 70));
    const lad = C.lad.map(r => Math.round(W0 * r)).filter(x => Math.abs(x - gx) > 170) /* 2026-12-09 넓은 성문(200) + 누각 그림과 겹치지 않게 */;
    T.cityWall = { y, depth, top, gate: { x: gx, w: 200, hp: Math.round((weDefend ? 220 : 150) * C.hp * wallK) }, attSide: weDefend ? 1 : 0, ladders: lad, ladderAt: 14, climb: C.climb, rows: C.rows || 1 };
    const front = y - depth - top, out = weDefend ? -1 : 1, edge = weDefend ? front : y; /* 성 바깥쪽 가장자리 */
    if (C.hill) T.hills.push({ x: gx, y: edge + out * 240, rx: 330, ry: 150, h: 44 }, { x: lad[0] || 200, y: edge + out * 200, rx: 200, ry: 110, h: 30 });
    if (C.river) { const ry0 = weDefend ? front - 130 : y + 60, bridges = [gx, lad[0]].filter(v => v !== undefined).sort((a, b) => a - b); let x = -60; T.walls = T.walls || [];
      const hw = b => b === gx ? 80 : 38; /* 2026-12-09 성문 앞 다리는 넓은 성문에 맞춰 넓게 */
      for (const b of bridges) { if (b - hw(b) > x) T.walls.push([x, ry0, b - hw(b) - x, 70, "water"]); x = b + hw(b); } T.walls.push([x, ry0, 870 - x, 70, "water"]);
      T._bridges = bridges.map(b => ({ x: b, y: ry0, w: hw(b) * 2, h: 70 })); } /* 다리 그림(지나갈 수 있는 곳) */
    if (C.canyon) { T.walls = (T.walls || []).concat([[-60, 0, 210, T.FH], [600, 0, 210, T.FH]]); }
    T._castle = C; CityInterior.apply(T, weDefend); return C;
  }
}

/** 2026-12-06 지형 (사장님 "지형을 활용한 방식"): 전략 지도의 지역 지형(TERRAIN) → 야전 전장 모양. 공성·수성·일기토는 그대로.
 *  강: 가운데 강 + 여울목 두 곳(건너는 동안 느리고 아픔) / 산지·숲: 언덕 + 숲 두 곳(화살 덜 맞음·기병 느림, 오른쪽 숲에 적 기병 매복) / 평지: 기병 돌격 +15% */
class TerrainKit {
  static LAYOUT = {
    river: T => { const y0 = Math.round(T.FH * 0.5) - 55, h = 110, F = [[105, 135], [515, 135]]; T.walls = T.walls || []; let x = -60;
      for (const [fx, fw] of F) { T.walls.push([x, y0, fx - x, h, "water"]); x = fx + fw; } T.walls.push([x, y0, 870 - x, h, "water"]);
      T.zones = F.map(([fx, fw]) => ({ k: "ford", x: fx, y: y0, w: fw, h })); T.river = { y0, y1: y0 + h };
      return ["강을 사이에 둔 싸움 · 여울목 두 곳으로만 건넌다 (건너는 동안 느리고 약하다)"]; },
    mountain: T => { T.zones = [{ k: "forest", x: 15, y: 640, w: 235, h: 290 }, { k: "forest", x: 495, y: 600, w: 240, h: 280 }]; T._ambush = { x: 615, y: 740 };
      return ["산지 · 숲에선 화살이 덜 맞고 기병이 느리다 · 숲에 복병이 숨어 있을 수 있다"]; },
    plain: () => ["평지 · 탁 트여 기병 돌격이 강하다"]
  };
  static ALIAS = { forest: "mountain", pass: "mountain" };
  static CAV = new Set(["cavalry"]);
  static OPEN = { field: 1 }; /* 기병 보너스가 붙는 판 종류 */
  static apply(T, q) { const f = TerrainKit.LAYOUT[TerrainKit.ALIAS[q.terrain] || q.terrain]; return f ? f(T) : []; }
  /* 2026-12-07 지형 소품 묶음 (사장님 "똑같은 언덕만 쓰지 말고 스테이지별로 나누고 섞어서"): [그림, 월드 높이, 비중]. 모두 같은 들판 바닥 위에 그린 그림(ChatGPT 「Generate Terrain Props Image」) */
  static PACKS = { /* 큰 땅 조각(edge)은 맵 양옆 가장자리에만, 싸우는 가운데엔 작은 돌·덤불(mid·fl)만 */
    dry: { edge: [["ridge", 150, 3], ["rockridge", 140, 2], ["scrub", 120, 2], ["gully", 130, 1], ["boulders", 46, 2], ["bush", 32, 2]], mid: [["boulders", 26, 1], ["bush", 28, 1]], fl: [["boulders", 30, 1], ["bush", 28, 1]] },
    rocky: { edge: [["rockridge", 150, 3], ["outcrop", 130, 2], ["ridge", 150, 1], ["boulders", 50, 3]], mid: [["boulders", 28, 2], ["bush", 26, 1]], fl: [["boulders", 34, 2], ["bush", 26, 1]] },
    ruin: { edge: [["fence", 120, 2], ["deadtree", 150, 2], ["gully", 130, 1], ["ridge", 150, 2], ["debris", 90, 1], ["bush", 32, 2]], mid: [["boulders", 26, 1], ["bush", 28, 1]], fl: [["boulders", 30, 1], ["bush", 28, 1]] },
    green: { edge: [["knoll", 140, 3], ["hedge", 110, 2], ["mossrock", 120, 1], ["bamboo", 150, 1], ["bush", 32, 2]], mid: [["bush", 28, 2], ["boulders", 26, 1]], fl: [["bush", 30, 2], ["boulders", 28, 1]] },
    river: { edge: [["reedbed", 120, 3], ["knoll", 140, 2], ["mossrock", 120, 1], ["hedge", 110, 1], ["bush", 32, 1]], mid: [["bush", 28, 1], ["boulders", 26, 1]], fl: [["bush", 28, 1], ["boulders", 28, 1]] }
  };
  /* 지역(전략 지도 동서남북, 전략 화면이 req.region으로 보냄): 하북(북) 메마른 땅 · 중원 전란의 흔적 · 서쪽 산악 · 강동(동남) 물가 · 남쪽 푸른 땅. 지형(산·강)이 있으면 그쪽을 조금 더 */
  static REGION = { north: { dry: 3, rocky: 2 }, central: { dry: 2, ruin: 2, green: 1 }, west: { rocky: 3, dry: 1 }, southwest: { green: 2, rocky: 2 }, east: { river: 3, green: 2 }, south: { green: 3, river: 1 } };
  static TERR = { mountain: { rocky: 3 }, pass: { rocky: 3 }, forest: { green: 2 }, river: { river: 3 } };
  /** 판마다: 지역·지형 비중으로 주 묶음 하나 + 버금 묶음 조금(같은 성은 늘 같은 모습, 지역을 옮기면 조금씩 바뀜) */
  static pack(q, siege) { let h = 7; for (const ch of String(q.city || q.battleId || q.title || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const W = Object.assign({}, TerrainKit.REGION[q.region] || TerrainKit.REGION.central); for (const [k, v] of Object.entries(TerrainKit.TERR[q.terrain] || {})) W[k] = (W[k] || 0) + v; if (siege) W.ruin = (W.ruin || 0) + 1;
    const ks = Object.keys(W).sort((a, b) => W[b] - W[a]), tot = ks.reduce((s, k) => s + W[k], 0); let v = (h % 1000) / 1000 * tot, main = ks[0]; for (const k of ks) { if ((v -= W[k]) < 0) { main = k; break; } }
    const second = ks.find(k => k !== main) || main, a = TerrainKit.PACKS[main], b = TerrainKit.PACKS[second];
    const mix = k => a[k].concat(b === a ? [] : b[k].map(e => [e[0], e[1], e[2] * 0.3]));
    return { pack: { edge: mix("edge"), mid: mix("mid"), fl: mix("fl") }, seed: 1000 + (h % 90000), main }; }
}
/** 2026-12-06 장비 효과 (사장님 "장비를 얻어서 더 강해지게"): 전략 화면에서 장착한 장비(general.gear = [{slot, name, p}]) → 전투 배율.
 *  무기 = 장수 공격·기술 +8%/점, 말 = 장수 이동 +6%/점, 병법서 = 군사 공격 +3%/점·사기 +5/점. 적장의 무기·말도 적장에게 같은 식으로 */
class GearFx {
  static SLOT = { weapon: (o, p) => { o.dmg *= 1 + 0.08 * p; }, horse: (o, p) => { o.spd *= 1 + 0.06 * p; o.hp *= 1 + 0.04 * p; }, book: (o, p) => { o.troop *= 1 + 0.03 * p; o.mor += 5 * p; } };
  static TXT = { weapon: p => `공격 +${8 * p}%`, horse: p => `이동 +${6 * p}%`, book: p => `군사 공격 +${3 * p}%` };
  static of(g) { const o = { dmg: 1, spd: 1, hp: 1, troop: 1, mor: 0 }; for (const e of (g && g.gear) || []) { const f = GearFx.SLOT[e.slot]; if (f) f(o, Math.max(0, Math.min(4, e.p || 1))); } return o; }
  static line(g) { const L = ((g && g.gear) || []).filter(e => GearFx.TXT[e.slot]); return L.length ? `장비 · ${L.map(e => `${e.name}(${GearFx.TXT[e.slot](e.p || 1)})`).join(" · ")}` : ""; }
}
/** 야전·공성·수성: 양군 전투 (계책 연출 포함) */
class FieldKind {
  static build(q) {
    const MY_UNITS = 300, dm = Math.max(1, Math.round((q.my.troops || 3000) / MY_UNITS)), foeUnits = Math.max(40, Math.min(450, Math.round((q.foe.troops || 3000) / dm)));
    const siege = q.kind === "siege", weDefend = siege && q.ps === "def", FH = siege ? 1700 : 1800, M = 375;
    const T = { ch: 4, cap: 334, dm, enemyCap: 450, n3: true, ext: true, bio: "field2", FH, camMin: 2.45, /* 2026-12-06 사장님 "병사 더 크게": 확대 2.2→2.45 + 병사 그림 15% (상담: 확대만 키우면 시야가 너무 좁아짐) */ _foeUnits: foeUnits,
      name: q.title || (siege ? (weDefend ? "수성전" : "공성전") : "야전"), hills: [], reward: { food: 0, say: "" }, _my: ExtBattle.mix(q.my.unit) };
    if (q.terrain === "mountain" || q.terrain === "pass") T.hills.push({ x: M, y: FH - 290, rx: 380, ry: 170, h: 40 }, { x: 120, y: 760, rx: 220, ry: 110, h: 28 });
    else if (q.terrain === "forest") T.hills.push({ x: 120, y: 900, rx: 220, ry: 110, h: 26 });
    if (siege) { T.hills.length = 0; CastleKind.apply(T, q, weDefend); } /* 성 종류에 따라 성벽·지형 */
    const terrLines = siege ? [] : TerrainKit.apply(T, q); /* 야전만: 강·숲·평지 */
    { const gx = GearFx.of(q.my.general); T.heroSpd = gx.spd; } /* 내 장수 말 → 이동 (판 데이터로 넘김) */
    T.objectives = [{ type: "stalemate", sec: 45, after: siege ? 115 : 60 }]; /* 공통: 45초 동안 아무도 안 쓰러지면 남은 힘으로 판정 */
    if (siege && weDefend) T.objectives = [{ type: "survive", sec: 240, why: "성을 지켜 냈다" }, { type: "stalemate", sec: 45, after: 60, edge: 0.5 }]; /* 수성은 절반만 남아도 지킨 것 */
    if (siege && !weDefend) T.objectives.push({ type: "capture", points: [{ x: T.cityWall.gate.x, y: 430, r: 120, name: "관아" }], need: Math.round(T._castle.need * 1.6) /* 2026-12-06: 성문 뚫고 금방 끝나던 것 → 관아를 더 오래 지켜야 함락 */, minRatio: 0.4, clear: true /* 관아 둘레 적을 몰아내야 점령 진행 */, why: "관아를 점령해 성을 함락했다" }); /* 성 안 관아를 10초 지키면 승리 (적 전멸까지 안 가도 됨) */
    const sc = new ScenarioBuilder(q, T).build(), fu = foeUnits - (T._foeCut || 0);
    /* 적군: 병종 비율대로 부대 + 적장(이름 있는 대장) */
    const fm = ExtBattle.mix(q.foe.unit), fl = StatMap.troop((q.foe.general || {}).l || 50) * StatMap.train(q.foe.train), enemy = [];
    const put = (type, n, x, y, st, hold) => { if (n > 0) enemy.push({ type, n, x, y, ai: hold ? { start: st, holdPos: true, guard: hold } : { start: st }, dmgMul: +fl.toFixed(3), morale: q.foe.morale }); };
    if (siege && !weDefend) { const gx = T.cityWall.gate.x, inY = T.cityWall.y - T.cityWall.depth - T.cityWall.top - 70; put("archer", Math.round(fu * 0.3), M, inY, 0); /* 성벽 바로 안쪽 (예전 560은 높은 성벽 속이었다) */ put("spear", Math.round(fu * 0.3), gx + 110, 440, 0, 170); put("shield", Math.round(fu * 0.25), gx - 110, 440, 0, 170); /* 성문이 뚫릴 때까지 관아 앞을 지킴(성 밖으로 나가지 않음) */ put("cavalry", Math.round(fu * 0.15), gx, 490, 0); } /* 2026-12-07 사장님 "적이 관아 뒤에서 머뭇거림": 관아(밑동 y 360) 뒤였던 수비대를 관아 앞마당(성문 쪽)에 주둔 */ /* 기병 = 출격 부대 */
    else { put("shield", Math.round(fu * fm.shield), M - 170, 420, 0); put("spear", Math.round(fu * fm.spear), M + 170, 420, 0); put("archer", Math.round(fu * fm.archer), M, 300, 3); put("cavalry", Math.round(fu * fm.cavalry), M + 230, 560, 0); }
    if (T._ambush) for (const e of enemy) if (TerrainKit.CAV.has(e.type)) { e.x = T._ambush.x; e.y = T._ambush.y; e.ai = { start: 9999 }; } /* 들킬 때까지 숲에서 움직이지 않음 */ /* 산지: 적 기병은 오른쪽 숲에 숨어 기다림 */
    const fg = q.foe.general;
    if (fg && fg.gid) enemy.push({ id: fg.name, skin: ExtBattle.look(fg, q.foe.unit) || { cav: "gwi", bow: "gmuk" }[q.foe.unit] || "gcheol", bsk: { cav: "gwi", bow: "gmuk" }[q.foe.unit] || "gcheol", type: ExtBattle.unitType(q.foe.unit) === "archer" ? "spear" : ExtBattle.unitType(q.foe.unit), n: 1, x: siege && !weDefend ? T.cityWall.gate.x : M, y: siege && !weDefend ? 420 : 360, big: 1, label: fg.name, /* 공성: 적장은 관아 바로 앞 */
      ai: siege && !weDefend ? { start: 6, holdPos: true, guard: 200 } : { start: 6 }, boss: { name: fg.name, hp: Math.round((40 + fg.m * 0.8) * GearFx.of(fg).hp), dmg: +((0.7 + fg.m / 70) * GearFx.of(fg).dmg).toFixed(2), shock: 25, escape: true } }); /* 적장 장비(무기·말)도 반영 */
    T.enemy = () => JSON.parse(JSON.stringify(enemy));
    T.events = sc.events; T.post = d => { for (const f of sc.posts) f(d); }; { const P = TerrainKit.pack(q, siege); T.defOver = Object.assign(T.defOver || {}, { ports: ExtBattle.ports(q), bridges: T._bridges || null, autoForm: true, forms: [], propPack: P.pack, propSeed: P.seed }); } /* 성 안 건물(city)은 CastleKind.apply에서 먼저 넣음 */ if (siege && weDefend) T.defOver.hero = { x: T.cityWall.gate.x, y: T.cityWall.y + 140 }; /* 2026-12-07 수성: 내 장수는 성문 바로 안쪽에서 시작(예전엔 성 안 맨 끝 빈터라 한참 걸어와야 했다) */ /* 진형 단추 없음 · 명령에 따라 자동 */
    /* 시작 소개(컷인): 장수·병력·상황·목표 */
    const g = q.my.general || { name: q.my.name, m: 70, l: 70 }, f2 = fg || { name: q.foe.name, m: 40, l: 45 };
    T.intro = [`병력 ${(q.my.troops || 0).toLocaleString()} 대 ${(q.foe.troops || 0).toLocaleString()}`, `${g.name} 무력 ${g.m}·통솔 ${g.l}  ·  ${f2.name} 무력 ${f2.m}·통솔 ${f2.l}`, ...[GearFx.line(q.my.general)].filter(Boolean), ...terrLines, ...sc.lines,
      ...(siege ? [`${T._castle.name} · ${T._castle.tip}`] : []),
      `${q.season || ""} · ${siege ? (weDefend ? "성문을 지켜라 · 「성문 열고 출격」으로 나가 싸울 수도 있다" : "성문을 부수거나 사다리로 올라 관아를 점령하라") : "적군을 무너뜨려라"}${fg && fg.gid ? ` · 적장 ${fg.name}` : ""}`];
    return T;
  }
  /* 첫 틱: 내 장수 능력치·아군 통솔·훈련·사기 반영 */
  static init(W, q) {
    const g = q.my.general || { m: 70, l: 70 };
    W.def.heroName = g.name || null; /* 2026-12-07 내 장수 이름표 */
    const gx = GearFx.of(g); const H = W.squads[W.heroS]; if (H) { H.dmgMul = (H.dmgMul || 1) * StatMap.heroDmg(g.m) * gx.dmg; for (const m of H.members) W.hp[m] *= Math.min(1.2, StatMap.heroHp(g.m)) * gx.hp; } W.def.heroMul = (W.def.heroMul || 1) * gx.dmg; /* 2026-12-06 무기 → 장수 공격·무쌍·강타, 말 → 체력 조금 */
    const k = StatMap.troop(g.l) * StatMap.train(q.my.train) * gx.troop;
    for (const S of W.squads) if (S.side === 0 && !S.hero) { S.dmgMul = (S.dmgMul || 1) * k; if (q.my.morale !== undefined) S.morale = Math.min(S.morale, q.my.morale); S.morale = Math.min(130, S.morale + gx.mor); } /* 병법서 → 군사 공격·사기 */
    if (TerrainKit.OPEN[q.kind] && (q.terrain || "plain") === "plain") for (const S of W.squads) if (TerrainKit.CAV.has(S.type) && !S.hero) S.dmgMul = (S.dmgMul || 1) * 1.15; /* 평지: 기병 돌격 +15% */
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
ExtBattle.LOOKS = new Set([...HeroArt.OWN, "gkang", "ghan", "gcheol", "gmuk", "gwi", "gjin", "gbaek", "gyun"]);
ExtBattle.KINDS = { duel: DuelStage, melee: MeleeStage };
ExtBattle.WARM_BG = ["f_fire1", "f_fire2", "f_fire3", "f_fire4", "f_smoke1", "f_smoke2", "f_smoke3", "f_embers", /* 2026-12-07 끊김: 불·연기는 처음 그릴 때 풀리느라 멈칫 → 미리 풀어 둠 */ "t_field2", "x_tent", "x_tent_burnt", "x_flag", "p_n3wall", "p_gatew", "p_gatew_broken", "p_gatein", "p_gatein_broken", "p_ladder", "p_ram_up", "p_ram_down", "t_river", "t_canyon", "p_n3hill", "p_ridge", "p_bush", "p_boulders", "p_n_standard", "p_tree_pine", "p_tree_leaf", "p_reeds", "x_rock1", "x_rock2", "x_rock3", "x_rock4", "f_fire1", "f_fire2", "f_fire3", "f_fire4"];
ExtBattle.WARM_FX = ["sk_slash", "sk_ring", "sk_thrust", "sk_dust", "sk_circle", "sk_flame"];
/* 2026-12-07 장수 체형 그림(g*)은 판마다 쓰는 것만 전투 시작 때 싣는다: 다 미리 실으면 그림 묶음(아틀라스)이 폰 한도 8192px에 닿는다 */
ExtBattle.WARM = [/* 전용 그림이 없는 장수일 때만 쓰는 hero5는 판이 정해진 뒤 받는다 */ "cspear", "cshield", "m_aspear", "m_ashield", "m_aarcher", "m_acav", "m_espear", "m_eshield", "m_earcher", "m_ecav"]; /* 야전·공성·수성 = FieldKind(기본) */
