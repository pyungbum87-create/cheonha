// =====================================================================
// 4장 · 천군 (만인장 → 대장군) — 판 데이터만. 규칙은 sim/objectives.js · sim/stage_events.js
// 스펙: design/ch4_spec.md (설계서 4장 표 + GPT #통합8-2 아이디어 + 베파 확정).
// 화면 1명 = 표시 30명(dm 30, 4-14만 300). 지휘 한도 표시 10,000 = 실제 334. 적 동시 상한 450.
// "화면 밖 전선" = 가장자리 거점 게이지(drift: 아무도 없으면 서서히 밀림). 새 조작 버튼 없음.
// =====================================================================
{
const JCV = (n, x, y, st, o = {}) => Object.assign({ type: "cavalry", n, x, y, ai: { start: st } }, o);
const JSD = (n, x, y, st, o = {}) => JSH(n, x, y, st, o);
const L = 150, M = 375, R = 600, top = f => Math.round(f * 0.15), mid = f => Math.round(f * 0.45), low = f => Math.round(f * 0.75);
const rein = (t, squads, say) => ({ type: "reinforce", when: { t }, squads, say });
const reinBelow = (v, squads, say) => ({ type: "reinforce", when: { enemyBelow: v }, squads, say });
const say = (t, text) => ({ type: "say", when: { t }, say: text });
const every = (t0, dt, n, mk, first) => Array.from({ length: n }, (_, k) => rein(t0 + dt * k, mk(k), k === 0 ? first : undefined));
const sx = k => (k % 2 ? R : L), sd = k => (k % 2 ? "right" : "left");
const CH = (x) => Object.assign({ ai: { start: 0, charge: true } }, x || {});
const front = (side, FH, name) => ({ type: "gauge", x: side === "L" ? 50 : 700, y: Math.round(FH * 0.5), r: 120, lose: 1.5, gain: 3, drift: 0.3, name, why: name + " 붕괴" });
const garrison = (side, FH, n) => ({ id: (side === "L" ? "왼쪽" : "오른쪽") + " 수비대", type: "shield", n, x: side === "L" ? 60 : 690, y: Math.round(FH * 0.5), label: (side === "L" ? "왼쪽" : "오른쪽") + " 수비대", ai: { start: 0, holdPos: true, hold: true } }); /* 다른 지역 관군: 전선을 지키지만 혼자서는 오래 못 버틴다 */
const B4 = { ch: 4, cap: 334, dm: 30, enemyCap: 450 }; // 4장 공통
const WI = (o) => Object.assign({ id: "위천극", skin: "gwi", type: "spear", n: 1, x: M, y: 330, big: 1, label: "위천극", ai: { start: 0, hold: true } }, o);
const C4 = [
  { ...B4, name: "4-1 만인의 깃발", FH: 2000, weather: "dawn", reinMul: 0.5, gift: 60, story: "제국의 여러 부대가 주인공 아래 모인다.",
    intro: ["만인장의 첫 전투 · 흩어진 관군이 깃발 아래 모인다", "부대 카드 하나가 이제 수천 명이다 · 전선 단위로 움직여라"],
    enemy: () => [JSP(150, M, top(2000), 0, { ai: { start: 0, hold: true } }), JSD(120, L, mid(2000), 10), JAR(80, R, top(2000), 6)],
    events: [say(4, "아군 부대들이 합류한다!"), { type: "reinforce", when: { t: 20 }, squads: [{ side: 0, type: "spear", n: 80, x: L, y: 1820, from: "bottom" }, { side: 0, type: "shield", n: 80, x: R, y: 1820, from: "bottom" }], say: "관군 합류! 깃발이 늘어난다" },
      rein(30, [JSP(120, L, top(2000), 0, { from: "left" }), JSP(120, R, top(2000), 0, { from: "right" })], "적이 양쪽에서 온다!"), rein(90, [JCV(80, M, top(2000), 0, CH())], "적 기병!"), reinBelow(0.3, [JSD(120, M, top(2000), 0)])],
    reward: { food: 1000, say: "만인의 깃발이 하나로 모였다." } },
  { ...B4, name: "4-2 이름 없는 병사들", FH: 2000, weather: "rain", reinMul: 0.45, story: "예전의 자신 같은 말단 병사들을 구한다.",
    intro: ["빗속에서 관군 세 곳이 무너지고 있다", "직접 달려가 무너지는 지점을 되찾아라 (점령)"],
    objectives: [{ type: "capture", points: [{ x: L, y: 1300, r: 110, name: "왼쪽 진지" }, { x: R, y: 1000, r: 110, name: "오른쪽 진지" }, { x: M, y: 650, r: 110, name: "가운데 진지" }], need: 10, why: "세 진지 구원" }],
    enemy: () => [JSP(90, L, 1250, 0, CH()), JSD(90, R, 950, 6), JAR(60, M, 560, 0, { ai: { start: 0, hold: true } }), JSP(80, M, top(2000), 20)],
    events: [say(3, "말단 병사들이 버티고 있다! 구하러 가라"), { type: "morale", when: { t: 40 }, side: 0, amount: -10, say: "아군 사기가 흔들린다!" }, rein(45, [JSP(150, L, top(2000), 0, { from: "left" })]), rein(100, [JSP(150, R, top(2000), 0, { from: "right" })], "적 증원!"), rein(150, [JCV(100, M, top(2000), 0, CH())], "적 기병!")],
    reward: { food: 1050, say: "구한 병사들이 함성을 지른다. \"천인장님… 아니, 만인장님!\"" } },
  { ...B4, name: "4-3 어둠 속의 진군", FH: 2100, weather: "night", raid: true, armyRaid: true, reinMul: 0.45, story: "위천극의 바깥 진지를 기습한다.",
    intro: ["달 없는 밤 · 적 진지 세 곳을 불태워라", "횃불 순찰대에 들키면 적 기병이 온다 · 순찰대(선택)를 50초 안에 베어라"],
    points: [{ id: "G1", name: "적 진지", x: L, y: Math.round(2100 * 0.18) }, { id: "G2", name: "적 진지", x: M, y: Math.round(2100 * 0.1) }, { id: "G3", name: "적 진지", x: R, y: Math.round(2100 * 0.18) }],
    objectives: [{ type: "pursuit", squad: "순찰대", until: 50, flag: "r43", say: "순찰대를 베었다! 적이 눈치채지 못했다", miss: "순찰대가 나팔을 불었다!" }],
    enemy: () => [JCV(20, M, mid(2100), 0, { id: "순찰대", label: "순찰대", ai: { start: 999 } }), JSD(120, M, top(2100), 0, { ai: { start: 0, hold: true } }), JAR(100, L, top(2100), 0, { ai: { start: 0, hold: true } }), JSP(100, R, top(2100), 0, { ai: { start: 0, hold: true } })],
    events: [{ type: "order", when: { t: 8 }, squad: "순찰대", order: { kind: "move", tx: 680, ty: 300 }, say: "횃불 순찰대가 지나간다" }, rein(50, [JCV(120, L, top(2100), 0, CH({ from: "left" })), JCV(120, R, top(2100), 0, CH({ from: "right" }))], "적 기병이 깨어났다!"), rein(110, [JSP(160, M, top(2100), 0)], "적 증원!"), reinBelow(0.3, [JSD(100, M, top(2100), 0)])],
    flagOnBurn: "r43b",
    reward: { food: 1100, say: "위천극의 바깥 진지가 불탔다." } },
  { ...B4, name: "4-4 무너지는 국경", FH: 2200, reinMul: 0.4, story: "빼앗겼던 국경을 되찾는다.",
    intro: ["국경 요새 세 곳을 되찾아라", "요새 원 안에서 아군이 더 많으면 점령된다 · 세 곳을 동시에 노려라"],
    objectives: [{ type: "capture", points: [{ x: L, y: 520, r: 120, name: "서쪽 요새" }, { x: M, y: 330, r: 120, name: "중앙 요새" }, { x: R, y: 520, r: 120, name: "동쪽 요새" }], need: 15, why: "국경 탈환" }],
    enemy: () => [JSD(120, L, 500, 0, { ai: { start: 0, hold: true } }), JSP(120, M, 320, 0, { ai: { start: 0, hold: true } }), JAR(100, R, 500, 0, { ai: { start: 0, hold: true } })],
    events: every(40, 40, 5, k => [JSP(150, [L, M, R][k % 3], top(2200), 0, { from: ["left", "top", "right"][k % 3] })], "요새로 적 증원!").concat([rein(120, [JCV(120, M, top(2200), 0, CH())], "적 기병!")]),
    reward: { food: 1100, say: "국경의 깃발이 다시 올랐다." } },
  { ...B4, name: "4-5 제국의 마지막 성", FH: 1900, weather: "rain", reinMul: 0.35, story: "제국의 핵심 성을 적의 총공격에서 지킨다.",
    intro: ["밤비 속 제국의 마지막 성 · 200초를 버텨라", "성벽 틈 세 곳을 교대로 막아라 · 성문 원을 내주면 진다"],
    walls: [[0, 1200, 130, 40], [200, 1200, 140, 40], [410, 1200, 140, 40], [620, 1200, 130, 40]],
    objectives: [{ type: "survive", sec: 200, why: "성을 지켜 냈다" }, { type: "gauge", x: M, y: 1450, r: 170, lose: 2.5, gain: 2, name: "성문", why: "성문 함락" }],
    enemy: () => [JSP(180, M, top(1900), 2, CH()), JSD(120, L, top(1900), 6), JAR(120, R, top(1900), 6)],
    events: [say(30, "공성탑과 사다리가 다가온다!"), rein(40, [JSD(160, L, mid(1900), 0, { from: "left" })], "왼쪽 성벽!"), rein(70, [JSD(160, R, mid(1900), 0, { from: "right" })], "오른쪽 성벽!"), rein(100, [JSP(200, M, top(1900), 0, CH())], "정면 총공격!"),
      rein(140, [JCV(150, L, top(1900), 0, CH()), JCV(150, R, top(1900), 0, CH())], "적 기병!"), rein(170, [JSP(200, M, top(1900), 0, CH()), JAR(120, M, top(1900), 0)], "마지막 공세다, 버텨라!")],
    reward: { food: 1200, say: "제국의 마지막 성이 버텨 냈다." } },
  { ...B4, name: "4-6 붉은 파도", FH: 2400, weather: "dawn", reinMul: 0.4, story: "몰려 있던 관군이 총반격을 시작한다.",
    intro: ["붉은 새벽 · 총반격이다", "적 방진 세 겹을 차례로 뚫어라 · 뚫을 때마다 아군 사기가 오른다"],
    enemy: () => [JSD(110, M, low(2400) - 300, 0, { ai: { start: 0, hold: true } }), JSD(110, M, mid(2400), 0, { ai: { start: 0, hold: true } }), JSP(110, M, top(2400), 0, { ai: { start: 0, hold: true } }), JAR(50, L, top(2400), 10), JAR(50, R, top(2400), 10)],
    events: [say(3, "붉은 깃발이 파도처럼 밀려간다!"), { type: "morale", when: { enemyBelow: 0.8 }, side: 0, amount: 12, say: "첫 방진 돌파! 사기가 오른다" }, { type: "morale", when: { enemyBelow: 0.55 }, side: 0, amount: 12, say: "두 번째 방진 돌파!" },
      rein(60, [JCV(120, L, top(2400), 0, CH({ from: "left" }))], "적 기병이 옆을 노린다!"), rein(120, [JCV(120, R, top(2400), 0, CH({ from: "right" }))]), reinBelow(0.3, [JSP(150, M, top(2400), 0)], "적의 마지막 방진!")],
    reward: { food: 1250, say: "붉은 파도가 적 방진을 삼켰다." } },
  { ...B4, name: "4-7 적의 심장부", FH: 2200, weather: "night", raid: true, armyRaid: true, reinMul: 0.4, buff: "r43b", buffMorale: 55, buffSay: "바깥 진지 방화 효과: 적 사기 저하", story: "위천극의 지휘 거점을 습격한다.",
    intro: ["밤 · 위천극의 지휘 거점 네 곳을 불태워라", "적 긴급 집결 나팔이 울리면 사방에서 몰려온다"],
    points: [{ id: "T1", name: "지휘 거점", x: L, y: 1300 }, { id: "T2", name: "지휘 거점", x: R, y: 1000 }, { id: "T3", name: "지휘 거점", x: L, y: 600 }, { id: "T4", name: "지휘 거점", x: R, y: 300 }],
    enemy: () => [JSD(100, L, 1250, 0, { ai: { start: 0, hold: true } }), JSP(100, R, 950, 6), JAR(80, M, 600, 0, { ai: { start: 0, hold: true } }), JSD(100, R, 280, 0, { ai: { start: 0, hold: true } })],
    events: [say(60, "적 긴급 집결 나팔!"), rein(70, [JSP(150, L, mid(2200), 0, { from: "left" }), JSP(150, R, mid(2200), 0, { from: "right" })], "사방에서 적이 몰려온다!"), rein(130, [JCV(150, M, top(2200), 0, CH())], "적 기병!"), rein(180, [JSP(150, M, low(2200), 0, CH({ from: "bottom" }))], "뒤쪽에서 적!")],
    flagOnBurn: "r47",
    reward: { food: 1300, say: "위천극의 지휘망이 끊어졌다." } },
  { ...B4, name: "4-8 천리의 전선", FH: 2200, reinMul: 0.4, story: "여러 지역의 관군이 동시에 진격한다.",
    intro: ["화면 밖에도 전선이 있다 · 왼쪽·오른쪽 전선 게이지를 지켜라", "전선 원에 아무도 없으면 서서히 밀린다 · 0이 되면 진다"],
    npc: [garrison("L", 2200, 40), garrison("R", 2200, 40)],
    objectives: [{ type: "survive", sec: 210, why: "천리 전선을 지켜 냈다" }, front("L", 2200, "왼쪽 전선"), front("R", 2200, "오른쪽 전선")],
    enemy: () => [JSP(150, M, top(2200), 4), JSD(100, L, mid(2200), 10), JSD(100, R, mid(2200), 10)],
    events: every(30, 30, 6, k => [JSP(150, sx(k), mid(2200), 0, CH({ from: sd(k) }))], "옆구리 전선에 적이 몰린다!").concat([say(80, "옆구리 전선 붕괴 경보!"), rein(120, [JCV(150, M, top(2200), 0, CH())], "적 기병!")]),
    reward: { food: 1300, say: "천 리에 걸친 전선이 함께 나아간다." } },
  { ...B4, name: "4-9 사라진 퇴로", FH: 2400, weather: "dusk", reinMul: 0.35, delayFirst: { flag: "r47", sec: 30 }, delaySay: "지휘망 차단 효과: 적 첫 증원이 늦어진다", story: "적 주력을 넓은 평원으로 몰아낸다.",
    intro: ["적이 거꾸로 우리를 에워싸려 한다", "좌우 퇴로를 점령해 포위망을 좁혀라"],
    objectives: [{ type: "capture", points: [{ x: 80, y: 700, r: 110, name: "서쪽 퇴로" }, { x: 670, y: 700, r: 110, name: "동쪽 퇴로" }], need: 15, why: "포위 완성" }],
    enemy: () => [JSP(160, M, mid(2400), 4), JSD(120, L, top(2400), 0, { ai: { start: 0, hold: true } }), JSD(120, R, top(2400), 0, { ai: { start: 0, hold: true } })],
    events: every(30, 30, 7, k => [JSP(150, sx(k), top(2400), 0)], "적 증원!").concat([rein(70, [JCV(120, L, low(2400), 0, CH({ from: "left" })), JCV(120, R, low(2400), 0, CH({ from: "right" }))], "적이 거꾸로 포위한다!")]),
    reward: { food: 1350, say: "적 주력이 평원으로 밀려났다." } },
  { ...B4, name: "4-10 위천극의 등장", FH: 2200, weather: "rain", reinMul: 0.35, story: "위천극과 처음 맞붙지만 그가 물러난다.",
    intro: ["번개 치는 빗속 · 적 총사령관 위천극이 직접 나섰다", "친위대를 뚫고 위천극을 몰아붙여라 (체력을 절반 넘게 깎으면 물러난다)"],
    objectives: [{ type: "killBoss", why: "위천극 퇴각" }],
    enemy: () => [JSD(150, M, mid(2200), 0, { ai: { start: 0, hold: true } }), JSP(120, L, top(2200), 6), JAR(100, R, top(2200), 6), WI({ boss: { name: "위천극", hp: 220, dmg: 3.0, shock: 50, escape: true } })],
    events: every(25, 25, 8, k => [JSP(120, sx(k), top(2200), 0), JSD(60, M, top(2200), 0)], "위천극의 친위대가 몰려온다!").concat([say(2, "위천극: \"그 평원에서 살아남은 놈이 너였나.\""), { type: "bossPhase", when: { bossHp: 0.7 }, dmg: 1.3, spd: 1.15, say: "위천극이 칼을 고쳐 잡는다!" }]),
    reward: { food: 1450, say: "위천극이 \"마지막 평원에서 보자\"며 물러났다." } },
  { ...B4, name: "4-11 마지막 예비대", FH: 2200, weather: "dusk", reinMul: 0.35, story: "남은 관군이 최후의 결전에 합류한다.",
    intro: ["병력이 바닥나고 있다 · 세 전선을 버텨라", "부대를 나눠 왼쪽·오른쪽 전선과 가운데를 지켜라 · 120초에 예비대가 온다"],
    npc: [garrison("L", 2200, 40), garrison("R", 2200, 40)],
    objectives: [{ type: "survive", sec: 220, why: "예비대와 함께 버텨 냈다" }, front("L", 2200, "왼쪽 전선"), front("R", 2200, "오른쪽 전선")],
    enemy: () => [JSP(160, M, top(2200), 4), JSD(120, L, mid(2200), 8), JSD(120, R, mid(2200), 8)],
    events: every(25, 25, 8, k => [JSP(140, sx(k), mid(2200), 0, CH({ from: sd(k) }))], "전선마다 적이 밀려온다!").concat([say(60, "병력 소진 경고! 조금만 버텨라"), { type: "reinforce", when: { t: 120 }, squads: [{ side: 0, type: "spear", n: 120, x: L, y: 2000, from: "bottom" }, { side: 0, type: "cavalry", n: 60, x: R, y: 2000, from: "bottom" }], say: "마지막 예비대가 도착했다!" }]),
    reward: { food: 1500, say: "남은 관군이 모두 깃발 아래 모였다." } },
  { ...B4, name: "4-12 돌아온 평원", FH: 2400, reinMul: 0.35, story: "처음 패했던 평원에 돌아온다.",
    intro: ["그날의 평원이다 · 홀로 살아남았던 곳", "평원 가운데 옛 깃발 자리를 되찾아라"],
    objectives: [{ type: "capture", points: [{ x: M, y: 900, r: 130, name: "옛 깃발 자리" }], need: 25, why: "평원 탈환" }],
    enemy: () => [JSD(150, M, 900, 0, { ai: { start: 0, hold: true } }), JSP(140, L, top(2400), 6), JAR(100, R, top(2400), 6)],
    events: [say(3, "그날 쓰러진 깃발이 아직 저기 있다…"), { type: "hazard", when: { t: 60 }, x: 230, y: 1250, r: 80, warn: 3, burn: 999, dps: 1.2, say: "그날처럼 평원이 불탄다!" }, { type: "hazard", when: { t: 60 }, x: 520, y: 1150, r: 80, warn: 3, burn: 999, dps: 1.2 }]
      .concat(every(40, 35, 6, k => [JSP(150, sx(k), top(2400), 0), JCV(60, sx(k + 1), top(2400), 0, CH())], "적 증원!")),
    reward: { food: 1600, say: "옛 깃발 자리에 다시 붉은 깃발이 섰다." } },
  { ...B4, name: "4-13 천군의 진격", FH: 2400, weather: "dusk", reinMul: 0.3, story: "모든 장수가 힘을 합쳐 적 본영을 뚫는다.",
    intro: ["장수 다섯이 모두 출전한다", "적 본영 원을 점령하라 · 적의 최후 공세를 받아넘겨라"],
    objectives: [{ type: "capture", points: [{ x: M, y: 360, r: 140, name: "적 본영" }], need: 20, flag: "r413", flagBy: 240, why: "적 본영 돌파" }],
    enemy: () => [JSD(150, M, 380, 0, { ai: { start: 0, hold: true } }), JSP(110, L, mid(2400), 4), JSP(110, R, mid(2400), 4), JAR(80, M, top(2400), 0)],
    events: every(25, 25, 9, k => [JSP(130, sx(k), top(2400), 0), JSD(60, M, top(2400), 0)], "적의 최후 공세!").concat([{ type: "morale", when: { t: 60 }, side: 0, amount: 15, say: "장수들이 함께 외친다 · 전군 사기 상승!" }, rein(120, [JCV(120, L, top(2400), 0, CH({ from: "left" })), JCV(120, R, top(2400), 0, CH({ from: "right" }))], "적 기병!")]),
    reward: { food: 1800, say: "천군이 적 본영을 뚫었다." } },
  { ...B4, dm: 300, name: "4-14 천군 · 최후의 결전", FH: 2400, weather: "dusk", reinMul: 0.24, buff: "r413", buffMorale: 55, buffSay: "본영 돌파 효과: 적 사기 저하", story: "위천극을 베고 전쟁을 끝낸다.",
    intro: ["십만 대군이 내 깃발 아래 섰다 · 마지막 결전", "위천극을 베어라 · 이기면 대장군"],
    objectives: [{ type: "killBoss", why: "위천극 격파" }],
    enemy: () => [JSD(180, M, mid(2400), 0, { ai: { start: 0, hold: true } }), JSP(140, L, top(2400), 6), JAR(120, R, top(2400), 0), WI({ y: top(2400), boss: { name: "위천극", hp: 270, dmg: 3.0, shock: 60 } })],
    events: every(22, 22, 11, k => [JSP(120, sx(k), top(2400), 0), JSD(70, M, top(2400), 0)], "위천극의 대군이 몰려온다!").concat([
      { type: "bossPhase", when: { bossHp: 0.75 }, dmg: 1.2, spd: 1.1, say: "위천극이 앞으로 나선다!" },
      { type: "bossPhase", when: { bossHp: 0.5 }, dmg: 1.25, spd: 1.1, say: "위천극의 친위대가 몰려온다!" }, { type: "reinforce", when: { bossHp: 0.5 }, squads: [JSD(70, M, top(2400), 0)] },
      { type: "bossPhase", when: { bossHp: 0.25 }, dmg: 1.3, spd: 1.15, say: "위천극이 마지막 힘을 짜낸다!" }, { type: "morale", when: { bossHp: 0.25 }, side: 0, amount: 20, say: "전군 함성! 천군이여, 나아가라!" }]),
    reward: { food: 0, title: "대장군", say: "위천극이 쓰러졌다. 전쟁이 끝났다. <b>대장군</b>으로 임명되었다. 십만 대군이 경례한다. 홀로 살아남았던 병사가, 살아남은 전우들과 함께 고향으로 돌아간다." } }];
JST.push(...C4);
}
