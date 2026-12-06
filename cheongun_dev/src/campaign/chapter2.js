// =====================================================================
// 2장 · 백인장의 전쟁 (백인장 → 천인장) — 판 데이터만. 규칙은 sim/objectives.js · sim/stage_events.js
// 스펙: design/ch2_spec_gpt4.md (GPT #통합4 + 베파 검증). 적 동시 상한 150, 나머지는 증원 대기열.
// 좌표: 폭 750, 적 x 150·375·600, 높이 FH×0.15(위)·0.45(가운데)
// =====================================================================
{ // 2장 전용 이름들이 다른 코드와 겹치지 않게 블록 안에 둔다
const JCV = (n, x, y, st, o = {}) => Object.assign({ type: "cavalry", n, x, y, ai: { start: st } }, o);
const JSD = (n, x, y, st, o = {}) => JSH(n, x, y, st, o);
const L = 150, M = 375, R = 600, top = f => Math.round(f * 0.15), mid = f => Math.round(f * 0.45);
const rein = (t, squads, say) => ({ type: "reinforce", when: { t }, squads, say });
const reinBelow = (v, squads, say) => ({ type: "reinforce", when: { enemyBelow: v }, squads, say });
const say = (t, text) => ({ type: "say", when: { t }, say: text });
const C2 = [
  { name: "2-1 백인의 깃발", ch: 2, cap: 100, FH: 1600, story: "백인장이 되어 궁병을 이끌고 북쪽으로 진군한다.",
    intro: ["백인장의 첫 전투 · 궁병이 합류했다", "궁병은 뒤에 두고, 창·방패가 앞을 막는다"],
    enemy: () => [JSP(40, L, top(1600), 6), JSP(40, M, top(1600), 10), JCV(20, R, mid(1600), 20, { ai: { start: 20, charge: true } })],
    events: [say(15, "궁병 일제 사격! 적이 다가오기 전에 쏟아부어라"), say(20, "적 정찰 기병이 옆으로 돌아온다!"), reinBelow(0.5, [JSP(30, M, top(1600), 0)], "적 증원이 내려온다")],
    reward: { food: 160, say: "백인의 깃발이 북쪽으로 나아간다." } },
  { name: "2-2 철벽의 길", ch: 2, cap: 100, FH: 1700, weather: "overcast", story: "적 궁병의 화살비를 방패병으로 뚫는다.",
    intro: ["적 궁병이 길을 막고 있다", "방패병을 앞세워 화살비를 버티며 다가가라"],
    enemy: () => [JSD(40, M, mid(1700), 0, { ai: { hold: true } }), JAR(40, L, top(1700), 0, { ai: { start: 0, hold: true, holdPos: true } }), JAR(40, R, top(1700), 0, { ai: { start: 0, hold: true, holdPos: true } })],
    events: [say(8, "화살비가 온다! 방패병을 앞으로"), reinBelow(0.5, [JSP(60, M, top(1700), 0)], "적 창병이 길을 막으러 온다")],
    reward: { food: 180, say: "방패벽이 화살비를 뚫었다." } },
  { name: "2-3 붉은 선봉", ch: 2, cap: 100, FH: 1800, weather: "dusk", story: "고립된 강철운을 구해 동료로 맞는다.",
    intro: ["선봉장 강철운이 적진 한가운데 고립됐다", "75초 안에 직접 달려가 구하라"],
    npc: [{ id: "강철운", skin: "gkang", type: "spear", n: 1, x: M, y: Math.round(1800 * 0.27), hpMul: 3, label: "강철운", ai: { start: 0, holdPos: true, hold: true } }],
    objectives: [{ type: "rescue", squad: "강철운", r: 100, limit: 75, lv: 3, say: "강철운: \"늦지 않았군, 백인장!\"" }],
    enemy: () => [JSP(40, L, mid(1800), 4), JSP(40, R, mid(1800), 4), JSD(40, M, top(1800), 0, { ai: { hold: true } })],
    events: [say(1, "강철운을 구하라! 남은 시간 75초"), rein(35, [JSP(40, L, top(1800), 0)], "적 증원!"), reinBelow(0.4, [JSP(40, R, top(1800), 0)])],
    reward: { food: 200, joinNamed: [{ name: "강철운", type: "spear", lv: 3 }], say: "선봉장 <b>강철운</b>이 합류했다." } },
  { name: "2-4 협곡의 매복", ch: 2, cap: 100, FH: 1900, weather: "fog", raid: true, armyRaid: true, story: "협곡의 적을 기습해 철악의 증원을 막는다.",
    intro: ["안개 낀 협곡 · 적 보급 지점 두 곳을 불태워라", "적 전령이 달아나면 철악이 미리 대비한다 (선택: 45초 안에 처치)"],
    points: [{ id: "G1", name: "보급 지점", x: L, y: Math.round(1900 * 0.22) }, { id: "G2", name: "보급 지점", x: R, y: Math.round(1900 * 0.22) }],
    objectives: [{ type: "pursuit", squad: "전령", until: 55, flag: "r24", say: "전령을 베었다! 철악이 대비하지 못한다", miss: "전령을 놓쳤다…" }],
    enemy: () => [JSP(40, L, mid(1900), 6), JSD(40, M, top(1900), 0, { ai: { hold: true } }), JAR(39, R, top(1900), 0, { ai: { start: 0, hold: true } }), JCV(1, M, mid(1900), 0, { id: "전령", label: "전령", hpMul: 2, ai: { start: 999 } })],
    events: [{ type: "order", when: { t: 10 }, squad: "전령", order: { kind: "move", tx: M, ty: 40 }, say: "전령이 달아난다! 45초 안에 잡아라" },
      { type: "hazard", when: { t: 20 }, x: M, y: Math.round(1900 * 0.6), r: 80, warn: 3, dmg: 70, say: "낙석 주의!" },
      rein(35, [JSP(60, L, top(1900), 0)], "적 증원!"), reinBelow(0.5, [JSP(40, M, top(1900), 0), JAR(30, R, top(1900), 0)])],
    reward: { food: 160, say: "협곡의 보급 지점이 불탔다." } },
  { name: "2-5 무너지지 않는 방패", ch: 2, cap: 100, FH: 1600, weather: "rain", buff: "r24", buffMorale: 65, story: "한태산과 함께 거점을 지키고 그를 동료로 맞는다.",
    intro: ["빗속의 거점 · 150초를 버텨라", "거점 원 안에 적이 더 많으면 게이지가 줄어든다"],
    npc: [{ id: "한태산", skin: "ghan", type: "shield", n: 1, x: M, y: Math.round(1600 * 0.78), hpMul: 3, label: "한태산", ai: { start: 0, holdPos: true, hold: true, guard: 150 } }], /* guard: 거점 원(150) 안에 들어온 적만 나가 막고, 110 넘게 멀어지면 돌아옴 */
    objectives: [{ type: "survive", sec: 150, why: "거점을 지켜 냈다" }, { type: "gauge", x: M, y: Math.round(1600 * 0.78), r: 150, lose: 3, gain: 2, why: "거점 함락" }],
    enemy: () => [JSP(60, L, top(1600), 3, { ai: { start: 3, charge: true } }), JSD(30, M, top(1600), 6), JAR(30, R, top(1600), 8)],
    events: [rein(40, [JSP(60, R, mid(1600), 0)], "오른쪽에서도 적이 온다!"), rein(80, [JSP(60, L, top(1600), 0)], "적 증원!"), rein(110, [JSP(40, M, top(1600), 0), JAR(20, M, top(1600), 0)], "마지막 공세다, 버텨라!")],
    reward: { food: 200, joinNamed: [{ name: "한태산", type: "shield", lv: 3 }], say: "노장 <b>한태산</b>이 합류했다." } },
  { name: "2-6 두 개의 전선", ch: 2, cap: 100, reinMul: 0.55, FH: 2000, story: "적의 양면 공격에 부대를 나눠 맞선다.",
    intro: ["적이 양쪽에서 온다", "부대를 둘로 나눠 두 전선을 지켜라"],
    enemy: () => [JSP(45, L, mid(2000), 5), JSD(35, R, mid(2000), 5), JAR(20, L, top(2000), 0), JAR(20, R, top(2000), 0)],
    events: [rein(25, [JSP(60, L, top(2000), 0)], "왼쪽 증원!"), rein(50, [JSP(60, R, top(2000), 0)], "오른쪽 증원!"), say(55, "한쪽 전선이 밀린다! 부대를 돌려라"), reinBelow(0.4, [JSP(60, M, top(2000), 0), JSD(30, M, top(2000), 0)])],
    reward: { food: 220, say: "두 전선을 모두 지켜 냈다." } },
  { name: "2-7 기병의 그림자", ch: 2, cap: 100, reinMul: 0.6, outMul: 1.6, FH: 2100, weather: "dust", story: "철악이 보낸 기병대를 창병으로 막는다.",
    zones: [{ k: "forest", x: 0, y: 900, w: 220, h: 340 }, { k: "forest", x: 530, y: 900, w: 220, h: 340 }], /* 2026-12-06 양옆 숲: 기병이 느려지고 화살을 막아 줌 */
    intro: ["모래바람 속 적 기병대", "기병은 창병으로 막는다 · 궁병은 뒤로", "양옆 숲에 들어가면 적 기병이 느려진다 · 숲은 화살도 막아 준다"],
    enemy: () => [JCV(30, L, top(2100), 8, { hpMul: 1.2, ai: { start: 8, charge: true } }), JCV(30, R, top(2100), 15, { hpMul: 1.2, ai: { start: 15, charge: true } }), JSP(40, M, top(2100), 10), JAR(40, M, Math.round(2100 * 0.08), 0)],
    events: [say(5, "왼쪽 기병 돌격! 창병을 앞으로"), say(12, "오른쪽 기병도 온다!"), rein(40, [JCV(60, L, top(2100), 0, { from: "top", hpMul: 1.2, ai: { start: 0, charge: true } })], "기병 증원!"), rein(70, [JCV(60, R, top(2100), 0, { from: "top", hpMul: 1.2, ai: { start: 0, charge: true } })]), reinBelow(0.4, [JSP(50, L, top(2100), 0), JSP(50, R, top(2100), 0), JSD(40, M, top(2100), 0)])],
    reward: { food: 240, say: "적 기병대가 창끝에 꺾였다." } },
  { name: "2-8 마지막 보급로", ch: 2, cap: 100, reinMul: 0.6, FH: 2400, story: "결전에 쓸 군량 수송대를 지켜 낸다.",
    intro: ["군량 수레를 북쪽 끝까지 지켜라", "수레가 부서지면 진다 · 절반 넘게 지키면 다음 전투 사기 상승"],
    npc: [{ id: "군량 수레", type: "shield", n: 1, x: M, y: 2400 - 300, hpMul: 60, dmgMul: 0, label: "군량 수레", ai: { start: 0 } }],
    objectives: [{ type: "escort", squad: "군량 수레", y: 250, flag: "r28", keep: 0.5, why: "군량 수레 도착", lost: "군량 수레가 부서졌다" }],
    enemy: () => [JSP(50, L, mid(2400), 4), JSP(50, R, mid(2400), 4), JAR(40, M, top(2400), 0)],
    events: [{ type: "order", when: { t: 8 }, squad: "군량 수레", order: { kind: "move", tx: M, ty: 240 } }, rein(25, [JCV(60, R, mid(2400), 0, { ai: { start: 0, charge: true } })], "적 기병!"),
      { type: "order", when: { t: 50 }, squad: "군량 수레", order: { kind: "hold" }, say: "수레 바퀴가 빠졌다! 15초 버텨라" }, rein(50, [JSP(60, L, mid(2400), 0)]),
      { type: "order", when: { t: 65 }, squad: "군량 수레", order: { kind: "move", tx: M, ty: 240 }, say: "수레가 다시 움직인다" },
      rein(80, [JSP(60, L, mid(2400), 0)]), rein(110, [JCV(60, R, top(2400), 0, { ai: { start: 0, charge: true } })], "기병 증원!"), rein(140, [JSP(60, L, top(2400), 0), JSP(60, R, top(2400), 0)])],
    reward: { food: 260, say: "군량이 무사히 도착했다." } },
  { name: "2-9 천군의 전야", ch: 2, cap: 100, reinMul: 0.3, FH: 2200, weather: "night", buff2: "r28", story: "철악의 바깥 지휘 거점을 무너뜨린다.",
    intro: ["밤 · 적 지휘 천막 두 곳 (선택: 50초 안에 불태우면 적 동요)", "30초 뒤 적 증원 나팔이 울린다"],
    points: [{ id: "T1", name: "지휘 천막", x: L, y: Math.round(2200 * 0.2) }, { id: "T2", name: "지휘 천막", x: R, y: Math.round(2200 * 0.2) }],
    enemy: () => [JSD(50, M, top(2200), 30), JSP(50, M, mid(2200), 6), JAR(40, R, top(2200), 20)],
    events: [say(20, "적 증원 나팔! 30초 뒤 몰려온다"), { type: "morale", when: { burned: true, before: 50 }, side: 1, amount: -10, say: "천막이 불타 적이 동요한다!" },
      rein(50, [JSP(60, L, top(2200), 0), JSP(60, R, top(2200), 0)], "적 증원!"), rein(80, [JCV(60, L, top(2200), 0, { ai: { start: 0, charge: true } }), JCV(60, R, top(2200), 0, { ai: { start: 0, charge: true } })], "기병 증원!"),
      rein(110, [JSP(60, L, top(2200), 0), JSP(60, R, top(2200), 0)]), rein(140, [JSD(50, L, top(2200), 0), JSD(50, R, top(2200), 0), JAR(50, M, top(2200), 0), JAR(50, M, top(2200), 0)], "마지막 증원이다!")],
    flagOnBurn: "r29",
    reward: { food: 280, say: "철악의 바깥 진영이 무너졌다." } },
  { name: "2-10 철악 결전", ch: 2, outMul: 1.6, cap: 100, reinMul: 0.3, FH: 2400, weather: "dusk", story: "철악을 꺾어 내쫓고 천인장에 임명된다.",
    intro: ["적장 철악이 직접 버티고 있다", "철악을 쓰러뜨리면 적이 무너진다 · 이기면 천인장"],
    objectives: [{ type: "killBoss", why: "적장 철악 퇴각" }],
    enemy: () => [JSD(50, L, mid(2400), 6), JSP(50, R, mid(2400), 6), JAR(40, M, top(2400), 0), { id: "철악", skin: "gcheol", type: "shield", n: 1, x: M, y: top(2400), big: 1, label: "철악", ai: { start: 0, hold: true }, boss: { name: "철악", hp: 100, dmg: 2.2, shock: 35, escape: true } }],
    events: [30, 55, 80, 105, 130, 155, 180].map((t, k) => rein(t, [JSP(60, k % 2 ? R : L, top(2400), 0), JSD(60, M, top(2400), 0)], k === 0 ? "철악의 증원이 몰려온다!" : undefined)).concat([
      { type: "bossPhase", when: { bossHp: 0.5 }, dmg: 1.35, spd: 1.2, say: "철악이 갑옷을 벗어 던졌다!" }, { type: "morale", when: { bossHp: 0.5 }, side: 1, amount: 10 },
      { type: "reinforce", when: { bossHp: 0.25 }, squads: [JSD(19, M, top(2400), 0)], say: "철악의 친위대!" }]),
    delayFirst: { flag: "r29", sec: 20 },
    reward: { food: 400, title: "천인장", freeArmy: { cavalry: 25 }, say: "철악이 \"다음엔 네 목이다!\"라며 달아났다. <b>천인장</b>으로 승급했다!" } }];
JST.push(...C2);
}
