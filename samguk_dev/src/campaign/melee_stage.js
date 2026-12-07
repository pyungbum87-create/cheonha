// =====================================================================
// 난전 (2026-12-06 사장님 "난전을 실시간 전투로 합치자")
//  - 전략 화면 「난전」(예전 옆모습 캔버스 미니게임)을 실시간 전투 엔진 위에서 돌린다.
//  - 80초 동안 장수 + 정예 40명이 목표 셋을 노린다: 식량고(성문·충차) / 고지 둘 / 적장.
//  - 형편(유리·호각·불리·사지)에 따라 적 수·원군 파도·적 공격이 달라지고, 날씨(눈·비·산비탈 바위)도 그대로.
//  - 결과(벤 수·목표 달성·부상)는 예전 난전과 같은 꼴로 돌려보낸다 → 전략 화면이 같은 보너스를 준다.
// =====================================================================
class MeleeStage {
  /** 장면별 이름·그림: 전략 화면 meleeScene().k 와 같은 열쇠 */
  static SCENE = {
    field: { depot: "식량고", hill: "고지", img: "x_tent", imgB: "x_tent_burnt", done: "불탔다", hold: 4, goal: "식량고를 태우고, 고지를 차지하고, 적장을 노려라!" },
    att: { depot: "성문", hill: "망루", img: "p_n3gate", imgB: "p_n3gate_broken", done: "부서졌다", hold: 6, goal: "성문을 부수고, 망루를 빼앗고, 수비대장을 노려라!" },
    def: { depot: "충차", hill: "사다리 거점", img: "p_ram_up", imgB: "", done: "부서졌다", hold: 5, goal: "충차를 부수고, 사다리 거점을 치고, 적장을 노려라!" }
  };
  static SEC = 80;
  static build(q) {
    const m = q.melee || {}, sc = MeleeStage.SCENE[m.scene] || MeleeStage.SCENE.field, tr = m.tier || { cap: 84, hp: 100, dmg: 2.5, rein: [28], T: 80 }, sec = tr.T || MeleeStage.SEC;
    const FH = 1800, cap = Math.max(40, Math.min(160, tr.cap || 84)), dmgK = +(0.7 * (tr.dmg || 2.5) / 2.5).toFixed(2); /* 졸병 공격 0.7배: 장수 혼자 적진을 누비는 판 */
    const g = q.my.general || { name: q.my.name, m: 70, l: 70 }, fg = q.foe.general || { name: q.foe.name, m: 60 }, fm = fg.m || 60;
    const D = { x: 375, y: 380 }, H1 = { x: 170, y: 1060 }, H2 = { x: 585, y: 700 };
    const T = { ch: 4, cap: 334, dm: 1, n3: true, ext: true, melee: true, noComp: true, armyN: 40, bio: "field2", FH, camMin: 2.45, name: q.title || "난전", hills: [{ x: H2.x, y: H2.y, rx: 150, ry: 90, h: 22 }], reward: { food: 0, say: "" },
      heroSpd: (m.wx === "snow" ? 0.85 : 1) * GearFx.of(q.my.general).spd,
      points: [{ id: "D", name: sc.depot, x: D.x, y: D.y, owner: 1, img: sc.img, imgB: sc.imgB, hold: sc.hold, say: `${sc.depot} ${sc.done}!` },
        { id: "H1", name: "남쪽 " + sc.hill, x: H1.x, y: H1.y, owner: 1, hold: 4 }, { id: "H2", name: "북쪽 " + sc.hill, x: H2.x, y: H2.y, owner: 1, hold: 4 }],
      objectives: [{ type: "melee", sec }],
      defOver: { ports: Object.assign(ExtBattle.ports(q), { helpers: [] }), autoForm: true, forms: [], time: sec, heroDownOk: false, hero: { x: 375, y: FH - 160 } } };
    /* 적: 목표마다 지키는 부대(다가오면 나와 막고 돌아감) + 장수를 쫓는 부대. 적장은 식량고 곁을 지킨다 */
    const guard = (x, y, n, type) => ({ type, n, x, y, ai: { start: 0, holdPos: true, guard: 170, lastStand: true }, dmgMul: dmgK });
    const hunt = (x, y, n, type) => ({ type, n, x, y, ai: { start: 3 }, dmgMul: dmgK });
    const n = k => Math.max(4, Math.round(cap * k));
    const enemy = [guard(D.x - 70, D.y + 40, n(0.12), "shield"), guard(D.x + 80, D.y + 30, n(0.08), "archer"), guard(H1.x, H1.y, n(0.1), "spear"), guard(H2.x, H2.y, n(0.1), "spear"),
      hunt(260, 1150, n(0.12), "spear"), hunt(500, 1050, n(0.1), "shield"), hunt(375, 760, n(0.1), "spear"), hunt(620, 420, n(0.08), "archer")]; /* 합 약 0.9 × 형편 상한 (예전 난전과 같은 수) */
    const sk = DuelSkills.register(Object.assign({}, fg, { m: fm }));
    enemy.push({ id: fg.name, label: fg.name, skin: ExtBattle.look(fg, q.foe.unit) || { cav: "gwi", bow: "gmuk" }[q.foe.unit] || "gcheol", bsk: { cav: "gwi", bow: "gmuk" }[q.foe.unit] || "gcheol", type: "spear", n: 1, x: D.x + 40, y: D.y - 50, big: 1, eskKey: sk.keys[0], eskKeys: sk.keys, eskCdMul: sk.cdMul,
      ai: { start: 0, holdPos: true, guard: 200, lastStand: true }, boss: { name: fg.name, hp: Math.round((30 + fm * 0.6) * GearFx.of(fg).hp), dmg: +((0.7 + fm / 70) * dmgK * GearFx.of(fg).dmg).toFixed(2), shock: 25, escape: false } });
    T.enemy = () => JSON.parse(JSON.stringify(enemy));
    /* 사건: 원군 파도(형편별 시각) · 화살비(비 오면 없음) · 산비탈 바위 */
    const ev = [{ type: "look", when: { t: 0.3 }, x: D.x, y: D.y, hold: 1100 }, { type: "say", when: { t: 0.5 }, say: sc.goal }];
    (tr.rein || [28]).forEach((t, k) => ev.push({ type: "reinforce", when: { t }, say: k ? "적의 원군이 또 나타났다!" : "적의 원군이 나타났다!",
      squads: [{ type: "spear", n: n(0.16), x: k % 2 ? 690 : 60, y: 900, from: k % 2 ? "right" : "left", ai: { start: 0 }, dmgMul: dmgK }, { type: "shield", n: n(0.1), x: k % 2 ? 60 : 690, y: 600, from: k % 2 ? "left" : "right", ai: { start: 0 }, dmgMul: dmgK }] }));
    if (m.wx !== "rain") for (let t = 11; t < sec - 4; t += 12) ev.push({ type: "hazard", when: { t }, target: "hero", r: 60, warn: 1.6, dmg: Math.round(14 * dmgK), cap: 30, say: t === 11 ? "화살비가 쏟아진다! 붉은 원을 피하라" : undefined });
    if (m.wx === "rock") for (let t = 7; t < sec - 4; t += 10) ev.push({ type: "hazard", when: { t }, target: "hero", ox: t % 20 < 10 ? 50 : -50, oy: -30, r: 50, warn: 1.4, dmg: Math.round(22 * dmgK), cap: 20 });
    T.events = ev;
    const tierLine = m.tierName ? `형편 ${m.tierName}` : "";
    T.intro = [`${g.name} 무력 ${g.m} · 정예 40명`, [tierLine, m.wd || ""].filter(Boolean).join(" · "), sc.goal, `${sec}초 · 가까운 적은 저절로 벤다 · 원 안에 서 있으면 목표를 차지한다`].filter(Boolean);
    return T;
  }
  /* 첫 틱: 장수 능력치(FieldKind 공통) + 형편에 따른 장수 체력 · 무쌍 반쯤 */
  static init(W, q) { FieldKind.init(W, q); const h = W.heroI, tr = (q.melee || {}).tier || {}; if (h !== undefined) W.hp[h] *= 2 * (tr.hp || 100) / 100; /* 80초 동안 혼자 앞장서는 판: 장수 체력 2배(예전 난전도 장수가 단단했다) */ W.musou = Math.max(W.musou || 0, 40); }
  static parts(W) { const P = W.points, D = P.find(p => p.id === "D"), B = W.squads.find(S => S.side === 1 && S.boss);
    return { depot: !!(D && D.owner === 0), hills: P.filter(p => p.id !== "D" && p.owner === 0).length, boss: !!(B && (B.bossDown || !B.alive)) }; }
  static result(W, q) {
    const r = W.result || {}, h = W.heroI, dead = h === undefined || !W.alive[h] || W.die[h] > 0, p = MeleeStage.parts(W);
    return { battleId: q.battleId, kind: "melee", win: !dead, why: r.why || "", t: r.t || 0, kills: W.stats.lost[1] || 0, depot: p.depot, hills: p.hills, boss: p.boss, dead };
  }
  static title(res) { return res.dead ? "부 상" : res.depot && res.hills === 2 && res.boss ? "대 성 공" : "난전 끝"; }
  static table(W, q, res) { const sc = MeleeStage.SCENE[(q.melee || {}).scene] || MeleeStage.SCENE.field, ok = v => v ? "해냄" : "못함";
    return `<tr><td>벤 적</td><td class="n">${res.kills}명</td></tr><tr><td>${sc.depot}</td><td class="n">${ok(res.depot)}</td></tr><tr><td>${sc.hill}</td><td class="n">${res.hills} / 2</td></tr><tr><td>적장 ${ExtBattle.clean((q.foe.general || {}).name || "")}</td><td class="n">${ok(res.boss)}</td></tr>`; }
}
/** 난전 끝: 목표 셋을 모두 이루거나 시간이 다 되면 끝 (장수가 쓰러지면 HeroDown이 먼저 끝낸다) */
class MeleeRun extends Objective {
  constructor(o) { super("end"); this.o = o; }
  check(W) { const p = MeleeStage.parts(W); if (p.depot && p.hills === 2 && p.boss) return { win: true, why: "세 목표를 모두 이뤘다" }; return W.t >= this.o.sec ? { win: true, why: "난전이 끝났다" } : null; }
}
OBJECTIVE_TYPES.melee = MeleeRun;
