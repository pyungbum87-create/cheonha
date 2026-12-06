// =====================================================================
// 3장 · 전쟁의 주역 (천인장 → 만인장) — 판 데이터만. 규칙은 sim/objectives.js · sim/stage_events.js
// 스펙: design/ch3_spec_gpt7.md (GPT #통합7 + 베파 검증).
// 화면 1명 = 표시 3명(dm 3). 지휘 한도 표시 1,000 = 실제 334. 적 동시 상한 450, 나머지는 증원 대기열.
// 좌표: 폭 750, 적 x 150·375·600, 높이 FH×0.15(위)·0.45(가운데)·0.75(아래)
// =====================================================================
{ // 3장 전용 이름들이 다른 코드와 겹치지 않게 블록 안에 둔다
const JCV = (n, x, y, st, o = {}) => Object.assign({ type: "cavalry", n, x, y, ai: { start: st } }, o);
const JSD = (n, x, y, st, o = {}) => JSH(n, x, y, st, o);
const L = 150, M = 375, R = 600, top = f => Math.round(f * 0.15), mid = f => Math.round(f * 0.45), low = f => Math.round(f * 0.75);
const rein = (t, squads, say) => ({ type: "reinforce", when: { t }, squads, say });
const reinBelow = (v, squads, say) => ({ type: "reinforce", when: { enemyBelow: v }, squads, say });
const say = (t, text) => ({ type: "say", when: { t }, say: text });
const every = (t0, dt, n, mk, first) => Array.from({ length: n }, (_, k) => rein(t0 + dt * k, mk(k), k === 0 ? first : undefined));
const side = k => (k % 2 ? "right" : "left"), sx = k => (k % 2 ? R : L);
const B3 = { ch: 3, cap: 334, dm: 3, enemyCap: 450 }; // 3장 공통
const C3 = [
  { ...B3, name: "3-1 천인의 돌격", FH: 1800, reinMul: 0.6, gift: 120, story: "새로 얻은 기병으로 북부 진격을 시작한다.",
    intro: ["천인장의 첫 전투 · 기병이 합류했다", "적 창병 방진이 길을 막는다 · 기병은 옆구리로 돌려 쳐라"],
    enemy: () => [JSP(150, M, top(1800), 0, { ai: { start: 0, hold: true } }), JAR(80, L, top(1800), 8), JSD(70, R, top(1800), 8)],
    events: [say(5, "기병을 적 방진의 옆으로 돌려라!"), rein(40, [JSP(120, L, mid(1800), 0, { from: "left" })], "왼쪽에서 적 증원!"), reinBelow(0.4, [JCV(80, M, top(1800), 0, { ai: { start: 0, charge: true } })], "적 기병이 내려온다!")],
    reward: { food: 850, say: "천 명의 깃발이 북쪽으로 나아간다." } },
  { ...B3, name: "3-2 불타는 초소", FH: 1900, weather: "dusk", reinMul: 0.45, story: "적에게 포위된 관군을 구출한다.",
    intro: ["불타는 초소에 관군이 갇혔다 · 90초 안에 직접 달려가 구하라", "불길 속에 서 있으면 다친다"],
    npc: [{ id: "고립 관군", type: "shield", n: 1, x: M, y: Math.round(1900 * 0.3), hpMul: 3, label: "고립 관군", ai: { start: 0, holdPos: true, hold: true } }],
    objectives: [{ type: "rescue", squad: "고립 관군", r: 110, limit: 90, lv: 2, morale: 20, say: "관군: \"살았다! 천인장님을 따르라!\"" }],
    enemy: () => [JSP(90, L, mid(1900), 8), JSD(80, R, mid(1900), 8), JAR(60, M, top(1900), 0)],
    events: [say(1, "고립된 관군을 구하라! 남은 시간 90초"), { type: "hazard", when: { t: 2 }, x: 240, y: Math.round(1900 * 0.55), r: 70, warn: 2, burn: 999, dps: 0.8 }, { type: "hazard", when: { t: 2 }, x: 510, y: Math.round(1900 * 0.5), r: 70, warn: 2, burn: 999, dps: 1.2 },
      { type: "hazard", when: { t: 45 }, x: M, y: Math.round(1900 * 0.62), r: 80, warn: 3, burn: 999, dps: 1.2, say: "불길이 번진다!" }, rein(30, [JSP(180, R, mid(1900), 0, { from: "right" })], "오른쪽에서 적 증원!"), reinBelow(0.4, [JCV(187, M, top(1900), 0, { ai: { start: 0, charge: true } })], "적 기병!")],
    reward: { food: 1000, say: "초소의 관군이 부대에 합류했다." } },
  { ...B3, name: "3-3 안개 속 군략", FH: 2000, weather: "fog", raid: true, armyRaid: true, reinMul: 0.55, story: "백서린의 계책으로 적을 거꾸로 포위한다.",
    intro: ["짙은 안개 · 적 보급 지점 세 곳을 불태워라", "백서린의 계책: 미끼 부대가 물러나면 적이 따라 나온다"],
    points: [{ id: "G1", name: "보급 지점", x: L, y: Math.round(2000 * 0.2) }, { id: "G2", name: "보급 지점", x: M, y: Math.round(2000 * 0.12) }, { id: "G3", name: "보급 지점", x: R, y: Math.round(2000 * 0.2) }],
    enemy: () => [JSP(120, M, mid(2000), 6), JSD(100, L, top(2000), 0, { ai: { start: 0, hold: true } }), JAR(100, R, top(2000), 0, { ai: { start: 0, hold: true } })],
    events: [say(20, "미끼가 물러난다 · 적이 따라 나온다!"), rein(35, [JSP(180, L, mid(2000), 0, { from: "left" })], "매복이다! 왼쪽!"), rein(60, [JCV(180, R, mid(2000), 0, { from: "right", ai: { start: 0, charge: true } })], "오른쪽에서 적 기병!"), rein(90, [JSP(153, M, top(2000), 0)], "적 증원!")],
    flagOnBurn: "r33",
    reward: { food: 1000, joinNamed: [{ name: "백서린", type: "archer", lv: 4 }], say: "책사 <b>백서린</b>이 합류했다." } },
  { ...B3, name: "3-4 강을 건너라", FH: 2200, weather: "overcast", reinMul: 0.55, buff: "r33", buffMorale: 55, buffSay: "보급 방화 효과: 적 사기 저하", story: "북부로 가는 강을 건넌다.",
    intro: ["강을 건너는 다리는 세 곳뿐 · 다리 위에서는 적이 기다린다", "한 다리에 몰리지 말고 차례로 건너라", "오른쪽 끝은 얕은 여울 · 건널 수 있지만 느리고 위험하다"],
    walls: [[0, 1060, 120, 80, "water"], [180, 1060, 165, 80, "water"], [405, 1060, 165, 80, "water"]],
    zones: [{ k: "bridge", x: 120, y: 1060, w: 60, h: 80 }, { k: "bridge", x: 345, y: 1060, w: 60, h: 80 }, { k: "bridge", x: 570, y: 1060, w: 60, h: 80 }, { k: "ford", x: 630, y: 1060, w: 120, h: 80 }], river: { y0: 1060, y1: 1140 }, /* 2026-12-06 다리로 돌아가기 + 오른쪽 여울 */
    enemy: () => [JSD(160, M, top(2200), 0, { ai: { start: 0, hold: true } }), JAR(120, L, top(2200), 0, { ai: { start: 0, holdPos: true, hold: true } }), JSP(80, R, top(2200), 10)],
    events: [say(25, "다리를 건너라! 한곳에 몰리면 막힌다"), rein(45, [JSP(200, M, top(2200), 0)], "적 증원!"), { type: "wall", when: { t: 60 }, rect: [345, 1060, 60, 80, "water"], say: "가운데 다리가 무너졌다!" }, rein(80, [JAR(160, M, top(2200), 0)]), reinBelow(0.3, [JSP(140, L, top(2200), 0), JSP(140, R, top(2200), 0)], "마지막 증원이다!")],
    reward: { food: 1100, say: "부대가 강을 건넜다." } },
  { ...B3, name: "3-5 북부의 성채", FH: 1800, weather: "rain", reinMul: 0.5, story: "되찾은 성채를 적의 반격에서 지킨다.",
    intro: ["되찾은 성채 · 180초를 버텨라", "성벽 틈 두 곳을 막아라 · 거점 원 안에 적이 많으면 게이지가 준다"],
    walls: [[0, 1180, 230, 40], [300, 1180, 150, 40], [520, 1180, 230, 40]],
    objectives: [{ type: "survive", sec: 180, why: "성채를 지켜 냈다" }, { type: "gauge", x: M, y: 1400, r: 160, lose: 3, gain: 2, why: "성채 함락" }],
    enemy: () => [JSP(180, M, top(1800), 3, { ai: { start: 3, charge: true } }), JSD(100, L, top(1800), 6), JAR(100, R, top(1800), 8)],
    events: [rein(40, [JSP(200, L, mid(1800), 0, { from: "left" })], "왼쪽 성벽으로 적이 몰린다!"), rein(80, [JCV(180, R, mid(1800), 0, { from: "right", ai: { start: 0, charge: true } })], "오른쪽에서 적 기병!"), rein(120, [JSP(200, M, top(1800), 0)], "적 증원!"), rein(150, [JSD(107, M, top(1800), 0), JAR(100, M, top(1800), 0)], "마지막 공세다, 버텨라!")],
    reward: { food: 1250, say: "성채가 다시 제국의 것이 되었다." } },
  { ...B3, name: "3-6 바람의 기병", FH: 2200, weather: "dust", reinMul: 0.5, story: "윤천익과 함께 적 기병을 꺾는다.",
    intro: ["강풍 속 적 기병대", "창병으로 막고, 기병으로 옆을 쳐라 · 윤천익이 돕는다"],
    enemy: () => [JCV(160, L, top(2200), 10, { ai: { start: 10, charge: true } }), JCV(160, R, top(2200), 20, { ai: { start: 20, charge: true } }), JSP(80, M, top(2200), 12)],
    events: [say(7, "왼쪽 기병 돌격! 창병을 앞으로"), say(17, "오른쪽 기병도 온다!"), rein(45, [JCV(200, L, top(2200), 0, { from: "top", ai: { start: 0, charge: true } })], "기병 증원!"), rein(80, [JCV(200, R, top(2200), 0, { from: "top", ai: { start: 0, charge: true } })]),
      rein(110, [JSP(200, M, top(2200), 0)], "적 증원!"), reinBelow(0.3, [JCV(200, M, top(2200), 0, { ai: { start: 0, charge: true } }), JAR(133, M, top(2200), 0)])],
    reward: { food: 1400, joinNamed: [{ name: "윤천익", type: "cavalry", lv: 4 }], say: "기병장 <b>윤천익</b>이 합류했다." } },
  { ...B3, name: "3-7 끊어진 군량로", FH: 2100, weather: "night", raid: true, armyRaid: true, reinMul: 0.5, story: "묵진산의 군량 수송대를 습격한다.",
    intro: ["밤 · 적 군량 지점 네 곳을 불태워라", "적 전령이 달아나면 묵진산이 대비한다 (선택: 45초 안에 처치)"],
    points: [{ id: "G1", name: "군량 지점", x: L, y: Math.round(2100 * 0.2) }, { id: "G2", name: "군량 지점", x: R, y: Math.round(2100 * 0.2) }, { id: "G3", name: "군량 지점", x: 90, y: Math.round(2100 * 0.45) }, { id: "G4", name: "군량 지점", x: 660, y: Math.round(2100 * 0.45) }],
    objectives: [{ type: "pursuit", squad: "전령", until: 60, flag: "r37", say: "전령을 베었다! 묵진산이 대비하지 못한다", miss: "전령을 놓쳤다…" }],
    enemy: () => [JSD(140, M, mid(2100), 0, { ai: { start: 0, hold: true } }), JSP(120, L, top(2100), 6), JAR(100, R, top(2100), 6), JCV(1, R, mid(2100), 0, { id: "전령", label: "전령", hpMul: 2, ai: { start: 999 } })],
    events: [{ type: "order", when: { t: 15 }, squad: "전령", order: { kind: "move", tx: M, ty: 40 }, say: "전령이 달아난다! 45초 안에 잡아라" }].concat(every(40, 30, 5, k => [JSP(180, sx(k), top(2100), 0, { from: side(k) })], "적 증원!"), [reinBelow(0.3, [JCV(120, M, top(2100), 0, { ai: { start: 0, charge: true } }), JAR(119, M, top(2100), 0)])]),
    reward: { food: 1400, say: "묵진산의 군량이 불탔다." } },
  { ...B3, name: "3-8 세 갈래 진군", FH: 2400, reinMul: 0.45, delayFirst: { flag: "r37", sec: 30 }, delaySay: "전령 차단 효과: 적 첫 증원이 늦어진다", story: "세 방향에서 적 방어선을 조인다.",
    intro: ["적 방어선이 셋으로 나뉘었다", "부대를 세 갈래로 나눠 동시에 밀어라"],
    enemy: () => [JSP(140, L, mid(2400), 6), JSD(140, M, top(2400), 0, { ai: { start: 0, hold: true } }), JAR(140, R, mid(2400), 6)],
    events: every(30, 30, 6, k => [JSP(180, [L, M, R][k % 3], top(2400), 0, { from: ["left", "top", "right"][k % 3] })], "적 증원이 갈래마다 온다!").concat([say(75, "가운데 길에 매복이다!"), reinBelow(0.3, [JCV(167, M, top(2400), 0, { ai: { start: 0, charge: true } })], "적 기병!")]),
    reward: { food: 1550, say: "세 갈래 진군이 적 방어선을 무너뜨렸다." } },
  { ...B3, name: "3-9 얼어붙은 고개", FH: 2200, weather: "snow", reinMul: 0.4, story: "부상병을 뒤로 보내며 고개를 지킨다.",
    intro: ["눈 덮인 고개 · 부상병이 후송될 때까지 210초를 버텨라", "후송 지점 원 안을 적에게 내주지 마라"],
    objectives: [{ type: "survive", sec: 210, why: "부상병 후송 완료" }, { type: "gauge", x: M, y: 1850, r: 170, lose: 2.5, gain: 2, why: "후송 지점 함락" }],
    enemy: () => [JSP(180, M, top(2200), 4), JCV(120, L, mid(2200), 10, { ai: { start: 10, charge: true } }), JAR(100, R, top(2200), 6)],
    events: [30, 55, 80, 105, 130, 155, 180, 195].map((t, k) => rein(t, [JSP(200, sx(k), top(2200), 0, { from: k >= 5 ? "bottom" : side(k) })], k === 0 ? "적 증원!" : k === 5 ? "뒤쪽 퇴로에 적이 나타났다!" : undefined)),
    reward: { food: 1700, say: "부상병이 모두 고개를 넘었다." } },
  { ...B3, name: "3-10 철벽의 균열", FH: 2400, weather: "overcast", reinMul: 0.35, story: "다시 나타난 철악을 이번에는 벤다.",
    intro: ["철악이 묵진산의 방진을 지킨다 · 방진이 세 겹이다", "한 점에 모아 뚫어라 · 철악을 베면 적이 흔들린다"],
    enemy: () => [JSD(180, M, mid(2400), 0, { ai: { start: 0, hold: true } }), JSP(140, M, top(2400), 0, { ai: { start: 0, hold: true } }), JAR(100, L, top(2400), 6),
      { id: "철악", skin: "gcheol", type: "shield", n: 1, x: M, y: Math.round(2400 * 0.32), big: 1, label: "철악", ai: { start: 0, hold: true }, boss: { name: "철악", hp: 120, dmg: 2.2, shock: 35 } }],
    events: every(30, 25, 9, k => [JSD(100, sx(k), top(2400), 0), JSP(100, sx(k + 1), top(2400), 0)], "철악의 방진이 다시 선다!").concat([
      say(2, "철악: \"이번엔 네 목이다!\""), { type: "bossPhase", when: { bossHp: 0.5 }, dmg: 1.35, spd: 1.2, say: "철악이 갑옷을 벗어 던졌다!" }, reinBelow(0.3, [JCV(112, M, top(2400), 0, { ai: { start: 0, charge: true } })])]),
    reward: { food: 1800, say: "철악이 마침내 쓰러졌다. 묵진산의 바깥 방어선이 무너졌다." } },
  { ...B3, name: "3-11 북부 대회전", FH: 2400, reinMul: 0.3, story: "흩어진 적이 마지막 반격에 나선다.",
    intro: ["북부의 넓은 평원 · 적이 끝없이 몰려온다", "100초쯤 적 우회군이 뒤로 온다 · 부대 하나를 뒤에 남겨 두어라"],
    enemy: () => [JSP(180, M, top(2400), 4), JSD(120, L, top(2400), 6), JCV(120, R, top(2400), 12, { ai: { start: 12, charge: true } })],
    events: every(20, 20, 11, k => [JSP(120, sx(k), top(2400), 0), JCV(80, sx(k + 1), top(2400), 0, { ai: { start: 0, charge: true } })], "적이 몰려온다!").concat([say(90, "적 우회군이 뒤로 돌아온다! 뒤에 남긴 부대로 막아라"), rein(100, [JSP(150, M, low(2400), 0, { from: "bottom" })], "뒤쪽에서 적 우회군!"), reinBelow(0.3, [JAR(47, M, top(2400), 0)])]),
    reward: { food: 1950, say: "북부의 적이 무너졌다." } },
  { ...B3, name: "3-12 포위된 대영", FH: 2400, weather: "dusk", reinMul: 0.3, story: "묵진산의 본영을 에워싼다.",
    intro: ["묵진산의 본영 · 퇴로 두 곳을 막아라", "퇴로 원 안에서 아군이 더 많은 시간 15초씩 · 180초 안에 막으면 결전이 쉬워진다"],
    objectives: [{ type: "capture", points: [{ x: L, y: Math.round(2400 * 0.18), r: 110, name: "왼쪽 퇴로" }, { x: R, y: Math.round(2400 * 0.18), r: 110, name: "오른쪽 퇴로" }], need: 15, flag: "r312", flagBy: 180, why: "퇴로 봉쇄" }],
    enemy: () => [JSD(160, L, top(2400), 6), JSP(160, R, top(2400), 6), JAR(100, M, top(2400), 0)],
    events: every(20, 20, 12, k => [JSP(180, sx(k), top(2400), 0), JCV(35, sx(k + 1), top(2400), 0, { ai: { start: 0, charge: true } })], "적 증원!").concat([say(90, "적이 퇴로를 열려고 한다!")]),
    reward: { food: 2100, say: "묵진산의 본영이 포위됐다." } },
  { ...B3, name: "3-13 묵진산 결전", FH: 2400, weather: "dusk", reinMul: 0.3, buff: "r312", buffMorale: 55, buffSay: "퇴로 봉쇄 효과: 적 사기 저하", story: "묵진산을 꺾고 북부를 되찾는다.",
    intro: ["적 만인장 묵진산이 친위 방진 뒤에 있다", "묵진산을 쓰러뜨리면 적이 무너진다 · 이기면 만인장"],
    objectives: [{ type: "killBoss", why: "적장 묵진산 격파" }],
    enemy: () => [JSD(180, M, mid(2400), 0, { ai: { start: 0, hold: true } }), JSP(140, L, top(2400), 6), JAR(120, R, top(2400), 0),
      { id: "묵진산", skin: "gmuk", type: "spear", n: 1, x: M, y: top(2400), big: 1, label: "묵진산", ai: { start: 0, hold: true }, boss: { name: "묵진산", hp: 160, dmg: 2.6, shock: 45 } }],
    events: every(20, 20, 14, k => [JSP(120, sx(k), top(2400), 0), JSD(80, M, top(2400), 0)], "묵진산의 증원이 몰려온다!").concat([
      { type: "bossPhase", when: { bossHp: 0.5 }, dmg: 1.3, spd: 1.15, say: "묵진산이 친위 방진을 세운다!" }, { type: "morale", when: { bossHp: 0.5 }, side: 1, amount: 15 },
      { type: "reinforce", when: { bossHp: 0.25 }, squads: [JSD(92, M, top(2400), 0)], say: "묵진산의 친위대!" }]),
    reward: { food: 2800, title: "만인장", joinNamed: [{ name: "진무현", type: "shield", lv: 6 }], say: "묵진산이 쓰러졌다. 북부를 되찾았다! <b>만인장</b>으로 승급했다. 진무현이 처음으로 군례를 올린다." } }];
JST.push(...C3);
}
