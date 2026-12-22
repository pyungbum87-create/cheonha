// ===== M1-c 여정판: 0장 6전투를 대군 엔진으로. 주인공 레벨·동료·군량 저장, 패배 시 출전 직전 상태 =====
const JN = ["석구", "두칠", "만복", "길삼", "판돌", "칠성", "억쇠", "개똥", "막동", "삼봉", "용팔", "덕배"];
const JTH = (n, x, y, st, o = {}) => Object.assign({ type: "spear", n, x, y, hpMul: 0.7, dmgMul: 0.5, skin: "thug", ai: { start: st } }, o); // 불량배
const JBD = (n, x, y, st, o = {}) => Object.assign({ type: "spear", n, x, y, hpMul: 0.9, dmgMul: 0.62, skin: "bandit", ai: { start: st } }, o); // 도적
const JBR = (x, y, st, o = {}) => Object.assign({ type: "shield", n: 1, x, y, hpMul: 9, dmgMul: 2.5, big: 1, skin: "brute", ai: { start: st } }, o); // 덩치
const JST = [
  { name: "마을의 불량배", intro: ["불량배들이 마을 청년을 둘러쌌다!", "청년에게 달려가 구하고 불량배 10명을 제압하라"], /* 2026-12-04 사장님 "구해 주는 이야기인데 아무도 없다" → 구할 사람(석구)을 실제로 둠 */
    npc: [{ id: "석구", skin: "cspear", type: "spear", n: 1, x: 375, y: 575, hpMul: 3, dmgMul: 0.4, label: "석구", ai: { start: 0, holdPos: true, hold: true } }],
    objectives: [{ type: "rescue", squad: "석구", r: 70, limit: 60, lv: 1, morale: 10, say: "석구: \"형님, 살았소! 저도 싸우겠소!\"" }], enemy: [JTH(3, 375, 520, 1)], /* 2026-12-05 사장님 "밑에서 적이 안 온다": 아래·옆 무리를 처음부터 세워 두던 것(멀어서 안 움직임) → 증원으로 뒤·골목에서 쫓아옴 */
    events: [{ type: "reinforce", when: { t: 12, orFew: 1 }, squads: [JTH(3, 375, 1500, 0, { from: "bottom", ai: { start: 0, hunt: "hero" } })], say: "뒤에서 불량배 패거리가 몰려온다!" },
      { type: "reinforce", when: { t: 26, orFew: 1 }, squads: [JTH(4, 690, 700, 0, { from: "right", ai: { start: 0, hunt: "hero" } })], say: "골목에서 패거리가 더 튀어나온다!" }], reward: { join: ["spear"], food: 20, say: "구해 준 마을 청년 <b>석구</b>가 따라나섰다. \"형님, 저도 데려가 주시오!\"" } },
  { name: "도적 떼", intro: ["도적들이 마을 사람을 끌고 간다!", "멀리 붙잡힌 두칠을 90초 안에 구하라 · 지휘 단추를 위로 밀면 동료가 돌격, 아래로 밀면 따라옴"],
    npc: [{ id: "두칠", skin: "cshield", type: "shield", n: 1, x: 680, y: 920, hpMul: 3, dmgMul: 0.4, label: "두칠", ai: { start: 0, holdPos: true, hold: true } }],
    objectives: [{ type: "rescue", squad: "두칠", r: 70, limit: 90, lv: 1, morale: 10, say: "두칠: \"은혜는 잊지 않겠습니다!\"" }], enemy: [JBD(7, 375, 450, 1), JBD(7, 680, 860, 14)], reward: { join: ["shield"], food: 30, say: "도적에게 잡혀 있던 <b>두칠</b>이 합류했다." } },
  { name: "도적 두목 흑곰", intro: ["도적 두목 출현!", "두목을 쓰러뜨리면 도적들이 무너진다"], enemy: [Object.assign(JBD(1, 375, 420, 2), { type: "cavalry", skin: "chief", spdMul: 0.6, boss: { name: "흑곰", hp: 40, dmg: 3, shock: 50 } }), JBD(5, 250, 470, 2), JBD(5, 500, 470, 2)],
    events: [{ type: "say", when: { t: 1.5 }, say: "흑곰: \"겁도 없이 내 앞에 서다니! 저놈부터 짓밟아라!\"" }, { type: "say", when: { bossHp: 0.5 }, say: "멀리서 관군의 깃발이 보인다… 조금만 더 버텨라!" }], /* 2026-12-04 이야기 연출 */ reward: { join: ["spear", "shield"], food: 60, title: "십인장", say: "관군 장수 <b>진무현</b>: \"혼자서 도적 떼를 막아 내다니. 오늘부터 자네는 <b>십인장</b>일세.\" 관군 <b>만복</b>·<b>길삼</b> 합류 · 이제 군량으로 병사를 모집할 수 있다." } },
  { name: "밤 기습 · 산적 망루", events: [{ type: "say", when: { t: 2 }, say: "만복: \"쉿… 경비가 졸고 있습니다. 지금입니다.\"" }, { type: "reinforce", when: { t: 14 }, squads: [JBD(3, 375, 1500, 0, { from: "bottom", ai: { start: 0, hunt: "hero" } })], say: "매복이다! 뒤쪽 수풀에서 산적이 튀어나왔다!" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ raid: true, intro: ["소수 정예 밤 기습", "망루 곁에 8초 서 있으면 불이 붙는다 · 경비가 몰려온다"], points: [{ id: "T1", name: "서쪽 망루", x: 210, y: 520 }, { id: "T2", name: "동쪽 망루", x: 560, y: 440 }],
    enemy: [JBD(4, 210, 590, 0, { ai: { holdPos: true } }), JBD(4, 560, 510, 0, { ai: { holdPos: true } }), JBD(3, 380, 820, 0, { ai: { holdPos: true } })], reward: { food: 20, say: "망루가 불타며 산적들이 밤새 동요했다." } },
  { name: "산적 소굴 소탕", events: [{ type: "say", when: { t: 1.5 }, say: "산적: \"관군 개들이 기어들어 왔다! 덩치들, 밟아 버려라!\"" }, { type: "reinforce", when: { enemyBelow: 0.55 }, squads: [JBD(4, 40, 560, 0, { from: "left", ai: { start: 0, hunt: "hero" } }), JBD(4, 710, 520, 0, { from: "right", ai: { start: 0, hunt: "hero" } })], say: "소굴 양옆 굴에서 산적이 쏟아져 나온다!" }, { type: "say", when: { enemyBelow: 0.2 }, say: "길삼: \"저기 빼앗긴 군량 수레가 보입니다!\"" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ lair: true, intro: ["십인장의 첫 임무", "산적 소굴을 소탕하라 · 덩치 큰 장사가 둘 있다"], enemy: [JBD(6, 375, 450, 1), JBR(375, 380, 1, { label: "덩치" }), JBD(6, 120, 700, 12), JBR(120, 640, 12, { label: "덩치" })], reward: { food: 80, say: "소굴에서 군량을 되찾았다." } },
  { name: "마을 방어", events: [{ type: "say", when: { t: 3 }, say: "석구: \"놈들이 북쪽 길로 옵니다! 우물을 지켜야 해요!\"" }, { type: "say", when: { t: 9 }, say: "마을 아이: \"동쪽 밭에서도 와요!\"" }, { type: "hazard", when: { t: 20 }, x: 610, y: 1180, r: 70, warn: 2.5, dmg: 25, burn: 9, dps: 5, say: "산적이 초가에 불을 질렀다! 불길을 피해라!" }, { type: "say", when: { t: 24 }, say: "두칠: \"덩치가 옵니다! 우물 앞을 막아요!\"" }, { type: "say", when: { t: 26 }, say: "기습! 마을 뒤편으로 산적이 숨어 들어왔다!" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ defend: true, intro: ["산적 잔당이 복수하러 왔다!", "마을 우물을 지켜라 · 세 방향에서 온다"], points: [{ id: "W", name: "우물", x: 375, y: 980, owner: 0 }],
    enemy: [JBD(6, 375, 300, 1, { ai: { start: 1, goal: [375, 980] } }), JBD(6, 700, 900, 9, { ai: { start: 9, goal: [375, 980] } }), JBD(6, 50, 1000, 17, { ai: { start: 17, goal: [375, 980] } }), JBR(375, 250, 24, { ai: { start: 24, goal: [375, 980] } }), JBD(6, 375, 1480, 26, { ai: { start: 26, goal: [375, 980] } })], reward: { food: 100, say: "마을을 지켜 냈다. 마을 사람들이 십인장을 칭송한다." } }];
// ----- 1장 (십인장 → 백인장): 친위대 + 일반 부대. 적은 내 병력의 1.1~1.3배 (시험값) -----
const JSP = (n, x, y, st, o = {}) => Object.assign({ type: "spear", n, x, y, ai: { start: st } }, o), JSH = (n, x, y, st, o = {}) => Object.assign({ type: "shield", n, x, y, ai: { start: st } }, o), JAR = (n, x, y, st, o = {}) => Object.assign({ type: "archer", n, x, y, ai: { start: st, hold: true } }, o);
const C1 = [
  { name: "1-1 첫 부대", events: [{ type: "say", when: { t: 2 }, say: "진무현: \"흑운국 선봉이다. 네 부대를 믿어라.\"" }, { type: "say", when: { enemyBelow: 0.45 }, say: "만복: \"십인장님! 적이 흔들립니다!\"" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ ch: 1, cap: 12, gift: 6, intro: ["십인장의 첫 부대", "진영에서 군량으로 모집한 병사가 내 부대다 · 아래 카드가 부대다"], enemy: A => [JSP(Math.round(A * 0.6), 300, 520, 2), JSP(Math.round(A * 0.55), 480, 460, 8)], reward: { food: 60, say: "첫 부대로 첫 승리를 거뒀다." } },
  { name: "1-2 깃발 끌기", events: [{ type: "say", when: { t: 2 }, say: "만복: \"깃발만 가리키십시오. 어디든 갑니다!\"" }, { type: "reinforce", when: { t: 30 }, squads: [JSP(5, 375, 1500, 0, { from: "bottom", ai: { start: 0, hunt: "hero" } })], say: "적 척후대가 뒤로 돌아왔다! 깃발을 지켜라!" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ ch: 1, cap: 16, intro: ["부대 깃발을 끌어 적 위에 놓으면 공격한다", "주인공은 부대 곁에서 함께"], enemy: A => [JSP(Math.round(A * 0.6), 180, 480, 2), JSP(Math.round(A * 0.6), 560, 420, 12)], reward: { food: 80, say: "부대가 명령을 따라 움직이기 시작했다." } },
  { name: "1-3 맞받아치기", ch: 1, cap: 22, intro: ["적이 피난민 쪽으로 달려온다!", "피난민을 지켜라 · 부대는 버티고, 나는 옆으로 돌아 친다"], /* 2026-12-04 이야기 연출: 대사 그대로 피난민을 실제로 둠 */
    npc: [{ id: "피난민", skin: "cspear", type: "spear", n: 4, x: 375, y: 1230, hpMul: 6, dmgMul: 0, label: "피난민", ai: { start: 0, holdPos: true, hold: true } }],
    objectives: [{ type: "escort", squad: "피난민", y: -1e9, lost: "피난민을 지키지 못함" }],
    events: [{ type: "say", when: { t: 2 }, say: "피난민: \"살려 주십시오! 아이들이 있습니다!\"" }], enemy: A => [JSP(Math.round(A * 0.8), 375, 600, 1, { ai: { start: 1, charge: true } }), JSP(Math.round(A * 0.4), 375, 400, 18)], reward: { food: 100, say: "맞받아쳐 적을 무너뜨렸다." } },
  { name: "1-4 기습 · 적 군량고", events: [{ type: "say", when: { t: 2 }, say: "길삼: \"군량고만 태우면 흑랑의 진격이 늦어집니다.\"" }, { type: "reinforce", when: { t: 12 }, squads: [JBD(4, 375, 1500, 0, { from: "bottom", hpMul: 1.2, ai: { start: 0, hunt: "hero" } })], say: "들켰다! 뒤쪽에서 경비대가 쫓아온다!" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ ch: 1, raid: true, cap: 22, intro: ["소수 정예 기습", "군량고에 불을 지르면 다음 전투 적 사기가 떨어진다"], points: [{ id: "G", name: "군량고", x: 375, y: 460 }], enemy: A => [JBD(5, 375, 540, 0, { ai: { holdPos: true } }), JBD(4, 200, 700, 0, { ai: { holdPos: true } }), JBD(4, 560, 700, 0, { ai: { holdPos: true } })], reward: { food: 40, say: "군량고가 불탔다. 적 진영이 술렁인다.", flag: "r14" } },
  { name: "1-5 방패병 부대", events: [{ type: "say", when: { t: 1 }, say: "두칠: \"창병이 돌격해 옵니다! 방패를 세워라!\"" }, { type: "say", when: { enemyBelow: 0.4 }, say: "적 백부장: \"물러서지 마라! 흑랑 장군께 목이 날아간다!\"" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ ch: 1, cap: 30, unlock: "shield", intro: ["방패병을 모집할 수 있다", "달려드는 창병을 방패로 받아라"], enemy: A => [JSP(Math.round(A * 0.75), 375, 560, 2, { ai: { start: 2, charge: true } }), JSP(Math.round(A * 0.45), 300, 420, 16)], buff: "r14", reward: { food: 120, say: "방패벽이 적의 돌격을 막아 냈다." } },
  { name: "1-6 좁은 통로", events: [{ type: "say", when: { t: 2 }, say: "만복: \"이 길 양옆 벼랑이 수상합니다…\"" }, { type: "hazard", when: { t: 22 }, target: "hero", x: 375, y: 760, r: 75, warn: 3, dmg: 35, say: "낙석! 벼랑 위에서 바위가 굴러온다!" }, { type: "reinforce", when: { t: 34 }, squads: [JSP(6, 375, 1500, 0, { from: "bottom", ai: { start: 0, hunt: "hero" } })], say: "매복이다! 적이 통로 뒤를 막았다!" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ ch: 1, cap: 40, walls: [[0, 700, 290, 110], [460, 700, 290, 110]], intro: ["좁은 통로", "어디서 싸울지가 승패를 가른다"], enemy: A => [JSP(Math.round(A * 0.65), 300, 420, 4), JSH(Math.round(A * 0.55), 450, 420, 4)], reward: { food: 150, say: "통로 끝에서 적을 막아 냈다." } },
  { name: "1-7 첫 포위", ch: 1, cap: 52, intro: ["방패벽 뒤에 백성들이 갇혀 있다", "양옆을 쳐서 벽을 무너뜨리고 백성들에게 달려가라 (150초)"], /* 2026-12-04 이야기 연출 */
    npc: [{ id: "갇힌 백성", skin: "cspear", type: "spear", n: 3, x: 375, y: 400, hpMul: 3, dmgMul: 0, label: "갇힌 백성", ai: { start: 0, holdPos: true, hold: true } }],
    objectives: [{ type: "rescue", squad: "갇힌 백성", r: 80, limit: 150, flee: true, morale: 15, say: "백성들: \"관군이다! 살았다!\"" }],
    events: [{ type: "say", when: { t: 2 }, say: "길삼: \"저 벽 너머에 백성들이 있습니다!\"" }], enemy: A => [JSH(Math.round(A * 0.7), 375, 620, 0, { ai: { hold: true, holdPos: true } }), JSP(Math.round(A * 0.5), 375, 500, 0, { ai: { hold: true, holdPos: true } })], reward: { food: 180, say: "포위된 방패벽이 무너졌다." } },
  { name: "1-8 기습 · 성문", events: [{ type: "say", when: { t: 2 }, say: "석구: \"성벽 위 횃불이 꺼졌습니다. 지금입니다!\"" }, { type: "hazard", when: { t: 18 }, target: "hero", x: 520, y: 640, r: 70, warn: 2.5, dmg: 30, say: "성벽 위에서 화살비! 성문 앞을 벗어나라!" }, { type: "hazard", when: { t: 42 }, target: "hero", ox: 30, x: 420, y: 760, r: 70, warn: 2.5, dmg: 30, say: "또 화살비다!" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ ch: 1, raid: true, cap: 52, intro: ["밤에 성문을 연다", "성공하면 다음 전투에서 옆길로 들어갈 수 있다"], points: [{ id: "D", name: "성문", x: 560, y: 420 }], enemy: A => [JBD(6, 560, 500, 0, { ai: { holdPos: true } }), JBD(5, 300, 650, 0, { ai: { holdPos: true } })], reward: { food: 50, say: "성문이 열렸다.", flag: "r18" } },
  { name: "1-9 백인장 도전", events: [{ type: "say", when: { t: 2 }, say: "두칠: \"적 궁병이 방패 뒤에 숨어 있습니다!\"" }, { type: "hazard", when: { t: 12 }, target: "hero", oy: -40, x: 375, y: 900, r: 95, warn: 2.5, dmg: 28, say: "적 궁병의 화살비! 흩어져라!" }, { type: "hazard", when: { t: 30 }, target: "hero", ox: -40, x: 260, y: 820, r: 90, warn: 2.5, dmg: 28 }, { type: "say", when: { enemyBelow: 0.5 }, say: "만복: \"궁병이 드러났습니다! 지금 치십시오!\"" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ ch: 1, cap: 70, intro: ["적 뒤에 궁병이 있다", "오래 끌면 불리하다"], enemy: A => [JSH(Math.round(A * 0.45), 375, 560, 14), JSP(Math.round(A * 0.35), 200, 520, 16), JSP(Math.round(A * 0.3), 550, 520, 16), JAR(Math.round(A * 0.15), 375, 380, 14)], side: "r18", reward: { food: 220, say: "적 궁병대까지 무너뜨렸다." } },
  { name: "1-10 적장 결전", events: [{ type: "say", when: { t: 2 }, say: "흑랑: \"두 번은 없다고? 그 말, 무덤에서 되새겨라!\"" }, { type: "say", when: { t: 33 }, say: "흑랑이 직접 말을 달려온다!" }, { type: "reinforce", when: { bossHp: 0.6 }, squads: [JSP(6, 40, 760, 0, { from: "left", ai: { start: 0, hunt: "hero" } }), JSP(6, 710, 760, 0, { from: "right", ai: { start: 0, hunt: "hero" } })], say: "흑랑: \"숨겨 둔 친위대, 나와라!\" 양옆에서 기습!" }, { type: "bossPhase", when: { bossHp: 0.3 }, dmg: 1.2, spd: 1.12, say: "흑랑이 분노했다! 공격이 거세진다" }, { type: "morale", when: { bossHp: 0.3 }, side: 0, amount: 10, say: "두칠: \"조금만 더! 놈도 지쳤습니다!\"" }], /* 2026-12-05 이야기 연출·기습 (사장님 "매번 스토리와 연결, 기습 연출 더") */ ch: 1, cap: 92, intro: ["적장 흑랑이 직접 달려온다", "적장을 베면 적이 무너진다 · 이기면 백인장"], enemy: A => [JSH(Math.round(A * 0.36), 375, 580, 12), JSP(Math.round(A * 0.32), 200, 540, 14), JSP(Math.round(A * 0.32), 550, 540, 14), JAR(Math.round(A * 0.1), 375, 400, 12), { skin: "wolf", type: "cavalry", n: 1, x: 375, y: 300, ai: { start: 35, charge: true }, boss: { name: "흑랑", hp: 60, dmg: 2.5, shock: 45 } }], reward: { food: 300, title: "백인장", say: "적장 흑랑을 베었다. <b>백인장</b>으로 승급했다!" } }];
let JP = null; JST.push(...C1);
const JBIO = { 3: "forest", 4: "forest", 6: "farm", 7: "farm", 8: "plain", 9: "farm", 10: "plain", 11: "canyon", 12: "plain", 13: "gate", 14: "gate", 15: "plain" }; // 장별 지형
function jBio(st, T) { let q = null; try { q = new URLSearchParams(location.search).get("bg"); } catch (e) {} const b = q && BIO[q] && (T.ch || JBIO[st]) ? q : T.bio || JBIO[st] || null; if (b) bioPre(b); if (T.raid) ["fire1", "fire2", "fire3", "fire4", "smoke1", "smoke2", "smoke3", "embers"].forEach(k => bioImg("f_" + k)); return b; }
function bioPre(b) { const B = BIO[b]; for (const k of [B.g, B.p, B.water && "water", B.wall && "canyon"]) if (k) bioImg("t_" + k); for (const e of [...B.edge, ...B.mid, ...B.fl]) bioImg("p_" + e[0]); if (B.top) B.top.forEach(k => bioImg("p_" + k)); if (B.wall) bioImg("p_boulders"); }
// 여정 병종 (지휘 병력). 해금: 방패병 = 판 unlock, 궁병 = 백인장, 기병 = 천인장
const JTYPES = ["spear", "shield", "archer", "cavalry"], JTN = { spear: "창병", shield: "방패병", archer: "궁병", cavalry: "기병" }, JCOST = { spear: 10, shield: 12, archer: 15, cavalry: 25 }, JROW = { shield: 960, spear: 1010, cavalry: 1040, archer: 1065 };
const JRANK = ["말단 병사", "십인장", "백인장", "천인장", "만인장", "대장군"]; const JPFOOD = { "십인장": 120, "백인장": 700, "천인장": 2600, "만인장": 300, "대장군": 0 };
const JPROMO = { /* 2026-12-02 승급 사연: 갑자기 정규군이 생기는 느낌을 없앰 */
  "십인장": "도적 떼를 막아 낸 소문이 현청까지 닿았다.<br>징집관이 찾아와 너를 <b>관군(나라의 군대)</b>에 편입시켰다.<br>이제 나라가 내리는 <b>군량으로 병사를 모집</b>해 내 부대를 꾸린다.<br><small>진영 화면에서 군량으로 창병·방패병을 뽑으세요</small>",
  "백인장": "현의 수비대장이 너의 부대를 정식 <b>백인대</b>로 올렸다.<br>국경에서 적의 선봉이 내려오고 있다는 급보가 들어왔다.<br>궁병을 뽑을 수 있게 되었다.",
  "천인장": "주(州)의 도독이 천인대를 맡겼다.<br>이제 진무현 장군의 본진 아래에서 <b>전선 하나</b>를 책임진다.<br>철악은 달아났지만, 그 뒤에 더 큰 적이 있다.",
  "만인장": "조정이 만인장의 인수(도장)를 내렸다.<br>북방 전선 전체가 네 손에 달렸다.<br>적의 총대장 <b>위천극</b>이 움직이기 시작했다.",
  "대장군": "천군의 대장군. 이제 나라의 모든 군대가 네 명령을 기다린다." };
function jRankI(t) { return Math.max(0, JRANK.indexOf(t)); }
function jTypeOpen(k) { return k === "spear" || (k === "shield" && JST.slice(0, JP.stage + 1).some(t => t.unlock === "shield")) || (k === "archer" && jRankI(JP.title) >= 2) || (k === "cavalry" && jRankI(JP.title) >= 3); }
function jZero() { const o = {}; for (const k of JTYPES) o[k] = 0; return o; } function jZeroV() { const o = {}; for (const k of JTYPES) o[k] = [0, 0, 0, 0, 0, 0]; return o; }
function jNew() { return { v: 1, stage: 0, lv: 1, xp: 0, food: 0, title: "말단 병사", comp: [], ni: 0, sel: [], raidRes: undefined, army: jZero(), vet: jZeroV(), flags: {}, fails: {} }; }
function jJump(st) { // 시험용: 그 판에 맞는 계급·동료·병력을 채워 바로 이동
  const jp = jNew(), C = [["석두", "spear", 1], ["강철", "shield", 1], ["판돌", "spear", 2], ["칠성", "shield", 2]], plan = [6, 12, 18, 18, 22, 30, 42, 42, 58, 78];
  jp.stage = st; jp.lv = st < 6 ? 1 + (st >> 1) : 4; jp.title = st >= 4 ? "십인장" : "말단 병사"; jp.food = 200; jp.flags = {};
  const nc = st < 1 ? 0 : st < 2 ? 1 : st < 4 ? 2 : 4; jp.comp = C.slice(0, nc).map(([name, type, lv]) => ({ name, type, lv, xp: 0, kk: 0 })); jp.ni = nc;
  if (st >= 16) { jp.title = "백인장"; jp.lv = 6; const ns = [["강철운", "spear", 3, 19], ["한태산", "shield", 3, 21]]; for (const [name, type, lv, from] of ns) if (st >= from) jp.comp.push({ name, type, lv, xp: 0, kk: 0 }); { const room = 100 - jp.comp.length; jp.army = { spear: Math.round(room * 0.45), shield: Math.round(room * 0.3), archer: 0, cavalry: 0 }; jp.army.archer = room - jp.army.spear - jp.army.shield; } jp.vet = jZeroV(); for (const k of JTYPES) { const n = jp.army[k], e = Math.round(n * 0.2), v = Math.round(n * 0.4); jp.vet[k] = [n - e - v, 0, v, 0, 0, e]; } jp.lv = 8;
    if (st >= 26) { jp.title = st >= 39 ? "만인장" : "천인장"; jp.lv = st >= 39 ? 14 : 11; if (st >= 39) jp.comp.push({ name: "진무현", type: "shield", lv: 6, xp: 0, kk: 0 }); for (const c of jp.comp) c.lv = Math.min(10, c.lv + 2); for (const [name, type, lv, from] of [["백서린", "archer", 4, 29], ["윤천익", "cavalry", 4, 32]]) if (st >= from) jp.comp.push({ name, type, lv: lv + (st >= 39 ? 2 : 0), xp: 0, kk: 0 });
      const room = 334 - jp.comp.length; jp.army = { spear: Math.round(room * 0.35), shield: Math.round(room * 0.25), archer: Math.round(room * 0.2), cavalry: 0 }; jp.army.cavalry = room - jp.army.spear - jp.army.shield - jp.army.archer; jp.vet = jZeroV(); for (const k of JTYPES) { const n = jp.army[k], e = Math.round(n * 0.2), v = Math.round(n * 0.4); jp.vet[k] = [n - e - v, 0, v, 0, 0, e]; } } } // 1장을 거친 군대처럼: 숙련 40%·정예 20%
  else if (st >= 6) { const tot = plan[st - 6]; jp.army = { spear: Math.round(tot * (st >= 10 ? 0.65 : 1)), shield: st >= 10 ? Math.round(tot * 0.35) : 0 }; jp.vet = { spear: [jp.army.spear, 0, 0, 0, 0, 0], shield: [jp.army.shield, 0, 0, 0, 0, 0] }; }
  if (JST[st].raid) jp.sel = jp.comp.map((c, k) => k).slice(0, Math.min(jp.comp.length, JST[st].ch ? 3 : 2)); if (JST[st].lair) jp.raidRes = 1;
  JP = jp; jSave(); }
function jFix() { JP.army = Object.assign(jZero(), JP.army || {}); JP.vet = Object.assign(jZeroV(), JP.vet || {}); JP.flags = JP.flags || {}; JP.fails = JP.fails || {}; for (const k of JTYPES) { const a = JP.vet[k]; let d = JP.army[k] - a.reduce((x, y) => x + y, 0); if (d > 0) a[0] += d; else for (let b = 0; b < 6 && d < 0; b++) { const t = Math.min(a[b], -d); a[b] -= t; d += t; } } }
function jArmy() { return JP.army ? JTYPES.reduce((n, k) => n + (JP.army[k] || 0), 0) : 0; }
function jSave() { try { Save.set("sgtd_cg_m1j", JSON.stringify(JP)); } catch (e) {} }
function jLoad() { try { const s = Save.get("sgtd_cg_m1j"); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function jSlots() { const r = jRankI(JP.title); return r < 2 ? 99 : [0, 0, 3, 4][r] || 5; } /* 출전 칸: 백인장3·천인장4·만인장+5 (0·1장은 소규모라 제한 없음) */
function jLimit(T) { const sl = jSlots(); return T && T.raid && !T.armyRaid ? Math.min(T.ch ? 3 : 2, sl) : sl; }
function jPick(T) { const lim = Math.min(jLimit(T), JP.comp.length); if (JP.comp.length < 2) return null; if (!JP.selManual) JP.sel = []; /* 0·1장(칸 제한 없음)도 쉬게 할 동료를 고를 수 있음 */ JP.sel = (JP.sel || []).filter((i, k, a) => i < JP.comp.length && a.indexOf(i) === k).slice(0, lim);
  if (JP.sel.length < lim && !JP.selManual) { const GN = { "강철운": 1, "한태산": 1, "백서린": 1, "윤천익": 1, "진무현": 1 }, rest = JP.comp.map((c, i) => [c, i]).filter(([, i]) => !JP.sel.includes(i)).sort((a, b) => (b[0].lv + (GN[b[0].name] ? 3 : 0)) - (a[0].lv + (GN[a[0].name] ? 3 : 0)) || b[1] - a[1]); /* 기본 명단: 이름 있는 장수(스킬 보유) 우선 */ while (JP.sel.length < lim && rest.length) JP.sel.push(rest.shift()[1]); }
  return JP.sel; } /* 칸보다 동료가 많으면 출전 명단(기본: 레벨 높은 순) */
function jAdd(type) { const c = { name: JN[JP.ni++ % JN.length], type, lv: 1, xp: 0 }; JP.comp.push(c); if (JP.selManual && JP.sel && JP.sel.length < jLimit(JST[JP.stage] || {})) JP.sel.push(JP.comp.length - 1); return c; } /* 새 동료는 자리가 남으면 바로 출전 명단에 */
/* 2026-12-02 사장님: 스토리 내내 우리가 수적으로 불리(적 최소 2배), 여러 방향에서 몰려옴.
   적 수는 출전 병력이 적어도 줄지 않음(기준 = 이 판 지휘 한도의 85%). 모자라는 만큼 왼쪽·오른쪽·위에서 증원으로 나눠 보냄. */
function jOutnumber(T, d, A) {
  if (T.raid && !T.armyRaid && !T.noOutnumber && !(typeof window !== "undefined" && window.__noOut)) { /* 2026-12-02 사장님: 기습도 적이 훨씬 많아야 — 경비 1.5배 + 25초·55초에 순찰대가 옆에서 합류 */
    d.capHold = 8; /* 불 붙이는 데 8초 (예전 5초) */
    let sum = 0; for (const e of d.enemy) if (!e.boss && e.n) { e.n = Math.ceil(e.n * 1.5); e.hpMul = (e.hpMul || 1) * 1.3; e.dmgMul = (e.dmgMul || 1) * 1.12; sum += e.n; } /* 기습 경비는 정예: 체력 1.5배·공격 1.3배 */
    if (sum) { d.events = d.events || []; [[25, "left", 0.3], [55, "right", 0.3]].forEach(([t, from, k]) => { const sq = { type: "spear", n: Math.max(3, Math.round(sum * k)), x: from === "left" ? 70 : 680, y: Math.round(d.FH * 0.45), from, hpMul: 1.3, ai: { start: 0, hunt: "hero" } }; jScale(T, sq); d.events.push({ type: "reinforce", when: { t }, squads: [sq], say: (from === "left" ? "왼쪽" : "오른쪽") + "에서 순찰대가 달려온다!" }); }); }
    return; }
  if (!T.ch || T.raid || T.noOutnumber || (typeof window !== "undefined" && window.__noOut)) return;
  const ref = Math.max(A + 1, Math.round((T.cap || A) * 0.85)), now = d.enemy.reduce((n, e) => n + (e.n || 0), 0) + (d.events || []).reduce((n, v) => n + (v.squads || []).reduce((m, q) => m + (q.n || 0), 0), 0), need = Math.ceil(ref * (T.outMul || (T.ch === 1 && JST.indexOf(T) < 9 ? 1.7 : 2))) - now; /* 1-1~1-3은 1.7배(배우는 판), 그 뒤로 2배 */
  if (need < 4) return; const FH = d.FH, plan = [[18, "left", "spear", 60, FH * 0.45], [40, "right", "shield", 690, FH * 0.4], [65, "left", "spear", 80, FH * 0.3], [90, "right", "spear", 670, FH * 0.35]], k = need > 60 ? 4 : need > 25 ? 3 : 2;
  d.events = d.events || [];
  for (let q = 0; q < k; q++) { const [t, from, type, x, y] = plan[q], n = Math.round(need * (q + 1) / k) - Math.round(need * q / k); if (n <= 0) continue;
    const sq = { type, n, x, y: Math.round(y), from, ai: { start: 0 } }; jScale(T, sq); d.events.push({ type: "reinforce", when: T.ch === 1 ? { t, orFew: Math.max(3, Math.round(ref * 0.12)) } : { t }, squads: [sq], say: (from === "left" ? "왼쪽" : "오른쪽") + "에서 적 증원!" }); } }
function jDef() {
  jFix(); const T = JST[JP.stage], A = JP.comp.length + jArmy(), bio = jBio(JP.stage, T), d = { theme: T.ch || bio ? "plain" : "village", bio, walls: T.ch ? T.walls : bio ? [] : vilWalls(), journey: true, dodgeTier: ["백인장", "천인장", "만인장"].some(r => String(JP.title || "").includes(r)) || T.ch >= 2 ? 2 : 1, /* 회피: 십인장까지 슬쩍 비키기, 백인장 승급부터 번개 대시 */ ch: T.ch || 0, id: "J" + JP.stage, name: T.name, rank: JP.title, limit: 99999, time: T.ch ? (T.ch >= 2 ? 420 : 360) : 300, FH: T.FH || 1500, weather: T.weather, objectives: T.objectives, enemyCap: T.enemyCap || (T.ch >= 2 ? 150 : undefined), dm: T.dm || 1, events: T.events ? jEvents(T) : undefined, heroTaken: T.ch === 1 ? 0.68 : T.ch ? 0.5 : 0.3, /* 2026-12-02: 십인장(0·1장) 라인이 너무 쉬움 → 장수가 더 아프게 */ heroDownOk: !!(T.ch && (!T.raid || T.armyRaid)), aloneMul: T.ch && !T.raid ? 4 : 2, heroMul: (T.ch === 1 ? 0.7 : 0.8) + (JP.lv - 1) * (T.ch ? 0.04 : 0.08),
    raid: T.raid, defend: T.defend, lair: T.lair, hero: { x: 375, y: T.FH ? T.FH - 140 : T.raid ? 1350 : 1080 }, ally: [], reserve: 0, enemy: JSON.parse(JSON.stringify(typeof T.enemy === "function" ? T.enemy(Math.max(6, A, T.ch && T.cap && !T.raid ? Math.round(T.cap * 0.85) : 0)) : T.enemy)), points: T.points ? JSON.parse(JSON.stringify(T.points)) : undefined, brief: [...T.intro] };
  if (T.n3) Object.assign(d, { hills: T.hills, cityWall: T.cityWall, camMin: T.camMin, heroLook: T.heroLook, ext: !!T.ext, zones: T.zones || null, river: T.river || null, heroSpd: T.heroSpd || 1 }, T.defOver || {}); /* defOver: 일기토처럼 판 규칙을 통째로 바꾸는 값 */ /* 삼국지 천하대결: 언덕·성벽·최소 확대 */
  const PK = jPick(T); JP.comp.forEach((c, i) => { if (PK && !PK.includes(i)) return; d.ally.push({ id: c.name, type: c.type, n: 1, x: 375 + (i % 5 - 2) * 28, y: d.hero.y + 36 + (i / 5 | 0) * 22, comp: c }); });
  if ((!T.raid || T.armyRaid) && T.ch) { // 일반 부대: 병종별로 10명 안팎씩 나눠 배치 (포위 가능), 숙련 기록은 vetQ로 병사마다
    const army = Object.assign({}, JP.army); let sd = 99 + JP.stage * 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; d.vetQ = {};
    for (const k of JTYPES) { const L = []; JP.vet[k].forEach((c, b) => { for (let q = 0; q < c; q++) L.push(b); }); for (let q = L.length - 1; q > 0; q--) { const r = (rnd() * (q + 1)) | 0; [L[q], L[r]] = [L[r], L[q]]; } d.vetQ[k] = L;
      const n = army[k]; if (!n) continue; const m = Math.max(1, Math.min(4, Math.round(n / 12))); for (let q = 0; q < m; q++) { const nn = Math.round(n * (q + 1) / m) - Math.round(n * q / m); if (nn > 0) d.ally.push({ id: k + q, type: k, n: nn, x: 375 + (q - (m - 1) / 2) * 150 + (k === "spear" && army.shield ? 0 : 0), y: T.FH ? T.FH - 180 + (JROW[k] - 1010) : JROW[k], morale: (T.buff2 && JP.flags[T.buff2]) || JP.adMorale ? 90 : undefined }); } }
    if (T.side && JP.flags[T.side]) { const sq = d.ally.find(a => !a.comp && a.type === "spear"); if (sq) { sq.x = 70; sq.y = 640; d.brief.push("성문 기습 성공: 창병 한 부대가 옆길로 들어와 있다"); } } }
  if (T.buff && JP.flags[T.buff]) { for (const e of d.enemy) e.morale = T.buffMorale || 60; d.brief.push(T.buffSay || (T.buff === "r24" ? "전령 차단 효과: 적 사기 저하" : "군량고 방화 효과: 적 사기 저하")); }
  if (T.buff2 && JP.flags[T.buff2]) d.brief.push("군량 수송 성공: 아군 사기 상승");
  if (T.delayFirst && JP.flags[T.delayFirst.flag]) d.brief.push(T.delaySay || "천막 방화 효과: 적 첫 증원이 늦어진다");
  if (T.ext) { if (T.post) T.post(d); } else jOutnumber(T, d, A); /* 전략 화면이 띄운 전투: 병력비는 전략 그대로(적 2배 규칙 끔), 계책 배치 */
  placeOfficers(d.enemy, T.officers); for (const e of d.enemy) jScale(T, e); // 부장 세우기 (sim/officers.js) → 장별 능력 배율
  { const B = (T.officers || []).filter(nm => d.enemy.some(e => e.officer && e.officer.name === nm)); if (B.length) d.brief.push((JP.bounty && JP.bounty[JP.stage] ? "부장: " : "현상금: ") + B.map(nm => `${nm}${JP.bounty && JP.bounty[JP.stage] ? "" : " 군량 +" + OFFICERS[nm].bounty}`).join(" · ")); }
  for (const n of T.npc || []) d.ally.push(Object.assign({ npc: true }, JSON.parse(JSON.stringify(n))));
  const gk = { "강철운": "gang", "한태산": "han", "백서린": "baek", "윤천익": "yun", "진무현": "jin" }; d.generals = JP.comp.filter((c, i) => gk[c.name] && !(PK && !PK.includes(i))).map(c => { const lv = Math.min(4, (c.lv - 1) >> 1); return { k: gk[c.name], p: lv, a: lv, owner: c.name }; }); // 이름 있는 장수 → 스킬 (자동 발동)
  if (T.lair && JP.raidRes) { if (JP.raidRes >= 2) d.enemy = d.enemy.filter((e, i) => i !== 3); for (const e of d.enemy) e.dmgMul = (e.dmgMul || 1) * 0.8; d.brief = [...T.intro, JP.raidRes >= 2 ? "밤 기습 효과: 덩치 1명 감소 · 적 공격 약화" : "밤 기습 효과: 적 공격 약화"]; }
  if (T.lair && JP.raidRes === 0) d.brief = [...T.intro, "기습 실패 — 적이 경계 태세다"];
  if (JP.adMorale) { d.brief.push("광고 보급: 아군 사기 +10"); delete JP.adMorale; }
  if (JP.freeNote) { d.brief.push(`병력이 모자라 창병 ${JP.freeNote * (T.dm || 1)}명이 무료로 합류했다`); delete JP.freeNote; }
  if ((JP.fails[JP.stage] || 0) >= 3) { for (const e of d.enemy) e.dmgMul = (e.dmgMul || 1) * 0.9; d.brief.push("거듭된 패배로 적이 방심했다 · 적 공격 약화"); } // 막힘 방지 (중첩 없음)
  if (!T.ch) jCompact(d);
  jHarder(d, T.ch || 0); d.forms = jForms(); /* 진형 해금 */
  { const st = T.ext ? null : JSTORY[JP.stage] || (T.story ? [["", T.story]] : null); if (st && !(JP.fails[JP.stage] > 0)) d.story = st; } /* 이야기: 처음 도전할 때만 */
  return d;
}
/* 2026-12-02 밤: 판마다 전투 전 짧은 이야기 (사장님 "초반에 그냥 죽이기만 하는 느낌", 지피티 상의 '천군 초반 스토리 기획').
   관통 동기: 홀로 살아남은 병사, 이제는 누구도 버리고 가지 않겠다. [화자, 대사] — 화자 ""는 서술. 다시 도전할 땐 생략 */
const JSTORY = {
  0: [["", "패잔병이 흘러든 마을은 무법천지였다."], ["나", "그 청년에게서 손 떼라."]],
  1: [["석구", "도적들이 마을 사람들을 끌고 갔습니다!"], ["나", "아직 늦지 않았다. 가자."]],
  2: [["두칠", "흑곰이 살아 있는 한 또 당할 겁니다."], ["나", "오늘로 끝낸다."]],
  3: [["진무현", "산적들이 관군의 군량을 약탈했다."], ["만복", "저 군량이면 마을도 겨울을 날 텐데요."]],
  4: [["길삼", "저 소굴에 빼앗긴 군량이 있습니다."], ["나", "우리 것이 아니다. 백성들의 것이다."]],
  5: [["석구", "산적 놈들이 우물까지 노리고 있습니다!"], ["나", "이번에는 아무도 빼앗기지 않는다."]],
  6: [["진무현", "흑운국 선봉대가 이곳까지 내려왔다."], ["나", "이번엔 혼자가 아니군."]],
  7: [["만복", "십인장님 깃발이라면 어디든 따르겠습니다."], ["나", "내 깃발 아래서 살아남아라."]],
  8: [["두칠", "저놈들이 피난민들 쪽으로 몰려옵니다!"], ["나", "우리가 막지 않으면 갈 곳이 없다."]],
  9: [["진무현", "흑랑이 군량을 모아 대군을 준비 중이다."], ["나", "더 많은 마을이 당하기 전에 막는다."]],
  10: [["두칠", "놈들이 길을 막고 버티고 있습니다."], ["나", "저 너머에도 우리 백성이 있다."]],
  11: [["만복", "이 길 너머가 흑랑이 빼앗은 성입니다."], ["나", "멀리 돌아갈 시간은 없다."]],
  12: [["길삼", "빠져나온 백성들이 적에게 갇혔습니다!"], ["나", "한 사람도 버리고 가지 않는다."]],
  13: [["석구", "성 안에도 아직 백성들이 남아 있답니다."], ["나", "오늘 저 성을 되찾는다."]],
  14: [["두칠", "저희는 십인장님만 믿습니다."], ["나", "믿어 준 만큼 살아서 돌아가자."]],
  15: [["흑랑", "제국의 병사들은 도망치는 데 익숙하더군."], ["나", "두 번은 없다."]]
};
/* 2026-12-04 난이도 1차 (사장님 "더 어렵게", 지피티 상의 '천군 개선안 논의'): 자동 봇이 2~4장을 거의 다 이김 → 적 수·체력·공격을 장별로 조금씩.
   한꺼번에 많이 올리지 않고 봇 승률을 보며 단계적으로 (0·1장은 그대로) */
const JDIFF = [{ n: 1.18, hp: 1.12, dmg: 1.16, from: 3 }, { n: 1.15, hp: 1.1, dmg: 1.12 }, /* 2026-12-05 2차: 사장님 "난이도 조금만 더" → 0·1장 한 단계, 2장+ 적 수 +5% */ /* 2026-12-04 사장님 '십인장부터 너무 쉽다': 0장 셋째 판부터·1장도 살짝 */ { n: 1.2, hp: 1.1, dmg: 1.07 }, { n: 1.25, hp: 1.12, dmg: 1.1 }, { n: 1.25, hp: 1.12, dmg: 1.1 }];
function jForms() { const f0 = JST.findIndex(t => t.ch === 1), k = JP.stage - f0; if (f0 < 0 || k < 0) return []; return FORM_ORDER.slice(0, k < 2 ? 2 : k < 4 ? 3 : 4); } /* 2026-12-04 진형: 1장 첫 판 방원·어린 → 3번째 판 학익 → 5번째 판 장사 */
function jHarder(d, ch) { const k = JDIFF[ch]; if (!k || JP.stage < (k.from || 0)) return; const up = q => { if (!q || (q.side === undefined ? 1 : q.side) !== 1 || !(q.n > 0)) return; /* 적 부대만 (증원은 side 없으면 적) */ q.n = Math.max(1, Math.round(q.n * k.n)); q.hpMul = (q.hpMul || 1) * k.hp; q.dmgMul = (q.dmgMul || 1) * k.dmg; };
  d.enemy.forEach(up); for (const e of d.events || []) (e.squads || []).forEach(up); }
/* 2026-12-02 밤: 0장 전장 줄이기 (사장님 "처음 하는 사람이 바로 액션 쾌감을") — 장수 시작점(375,1080) 쪽으로 모든 좌표를 0.55배로 모으고, 그 바깥은 못 가게(bx0~by1) 막음. 마을 그림도 같은 비율(render.js JCMP) */
const JC_SKIP = new Set(["comp", "officer"]); /* 좌표를 옮기지 않을 안쪽 칸(동료 기록·부장 정보) */
function jCompact(d) { const K = JCMP.k, tx = x => Math.round(jcx(x, true)), ty = y => Math.round(jcy(y, true));
  const walk = o => { if (!o || typeof o !== "object") return; if (Array.isArray(o)) { o.forEach(walk); return; } if (typeof o.x === "number" && typeof o.y === "number") { o.x = tx(o.x); o.y = ty(o.y); } if (typeof o.r === "number" && o.x !== undefined) o.r = Math.round(o.r * Math.max(K, 0.75)); for (const k in o) if (!JC_SKIP.has(k) && o[k] && typeof o[k] === "object") walk(o[k]); };
  if (d.objectives) d.objectives = JSON.parse(JSON.stringify(d.objectives)); d.hero = { x: tx(d.hero.x), y: ty(d.hero.y) }; walk(d.enemy); walk(d.events); walk(d.objectives); walk(d.points);
  d.ally.forEach((a, i) => { if (a.comp) { a.x = d.hero.x + (i % 5 - 2) * 28; a.y = d.hero.y + 36 + (i / 5 | 0) * 22; } else { const c = a.comp; delete a.comp; walk(a); if (c) a.comp = c; } });
  for (const e of d.events || []) if (e.rect) e.rect = [tx(e.rect[0]), ty(e.rect[1]), e.rect[2] * K, e.rect[3] * K];
  if (d.theme === "village") d.walls = vilWalls(true); else d.walls = (d.walls || []).map(w => [tx(w[0]), ty(w[1]), w[2] * K, w[3] * K].concat(w.slice(4)));
  d.vk = K; d.bx0 = tx(20); d.bx1 = tx(730); d.by0 = ty(170); d.by1 = ty(1500); }
const JCH = { 2: { hp: 0.65, dmg: 0.6 }, 3: { hp: 0.65, dmg: 0.6 }, 4: { hp: 0.8, dmg: 0.72 } }; // 장별 적 능력치 배율 (밸런스 시험값, 결정 기록에 남김)
function jScale(T, e) { const k = JCH[T.ch]; if (!k || e.boss || e.side === 0) return e; e.hpMul = (e.hpMul || 1) * k.hp; e.dmgMul = (e.dmgMul || 1) * k.dmg; return e; }
function jEvents(T) { const ev = JSON.parse(JSON.stringify(T.events)); for (const e of ev) for (const q of e.squads || []) { jScale(T, q); if (T.reinMul) q.n = Math.max(5, Math.round(q.n * T.reinMul)); } if (T.ch >= 2) ev.push({ type: "allOut", when: { t: 240 } }, { type: "allOut", when: { t: 330 } }); if (T.delayFirst && JP.flags[T.delayFirst.flag]) { const f = ev.find(e => e.type === "reinforce" && e.when && e.when.t !== undefined); if (f) f.when.t += T.delayFirst.sec; } return ev; }
/* 2026-12-02 프롤로그: 첫 판 전에 적 총대장 위천극이 먼저 등장해 위압감을 줌 (처음 한 번) */
function jPrologue(done) {
  const L = [["북방 · 흑운 진영", "검은 깃발 수만 개가 들판을 덮었다."], ["위천극", "\"남쪽의 나라는 썩었다. 성 하나, 마을 하나… 남김없이 거두어라.\""], ["위천극", "\"막아서는 자가 있다면, 그 이름을 내게 가져와라.\""], ["그 무렵, 국경의 평원", "이름 없는 말단 병사 하나가 떨리는 손으로 창을 쥐었다."]];
  Save.set("sgtd_m1_prolog_seen", "1"); BGM.want("boss");
  const box = document.createElement("div"); box.id = "prolog"; box.style.cssText = "position:fixed;inset:0;z-index:45;background:radial-gradient(circle at 50% 35%,#2a0d0d,#050303 72%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#f3e3b8;padding:24px;opacity:0;transition:opacity .5s";
  document.body.appendChild(box); let k = 0;
  const show = () => { const [who, t] = L[k], boss = who === "위천극"; box.innerHTML = `${boss ? `<img src="por/gwi.webp" style="width:min(62vw,260px);filter:drop-shadow(0 0 28px #c0302088);margin-bottom:12px" onerror="this.style.display='none'">` : `<div style="height:40px"></div>`}<div style="font-size:${boss ? 30 : 15}px;font-weight:900;color:${boss ? "#ff8a6a" : "#c9a24a"};letter-spacing:${boss ? 6 : 3}px;margin-bottom:12px">${who}</div><div style="font-size:18px;line-height:1.7;max-width:340px">${t}</div><div style="margin-top:26px;font-size:12px;color:#9a8a6a">눌러서 계속 · ${k + 1}/${L.length}</div>`; box.style.opacity = 1; };
  box.onclick = () => { k++; if (k < L.length) show(); else { box.style.opacity = 0; setTimeout(() => { box.remove(); done(); }, 450); } };
  show(); }
function jStart() { if (JP && JP.stage === 0 && !Save.get("sgtd_m1_prolog_seen")) return jPrologue(jStart); jFix(); JP.swapNote = ""; { const T = JST[JP.stage], need = 0; /* 무료 최소 병력 보충 없앰 (2026-12-02) */ if (need > 0) { JP.army.spear += need; JP.vet.spear[0] += need; JP.freeNote = need; } } /* 막힘 방지: 최소 병력 무료 보충 */ JP.snap = JSON.stringify({ lv: JP.lv, xp: JP.xp, food: JP.food, comp: JP.comp, army: JP.army, vet: JP.vet }); jSave(); perfMode = null; curOpts = { allyAI: false }; startBattle("J", Object.assign({}, curOpts, { def: jDef() })); }
function jResult() {
  const r = W.result, win = !!r.win, T = JST[JP.stage]; let html = "", joined = [], adRow = "", adFood = 0; addPlayTime(r.t);
  if (win) { const hk = W.stats.heroKills || 0; JP.xp += hk; while (JP.xp >= 10 + JP.lv * 6) { JP.xp -= 10 + JP.lv * 6; JP.lv++; joined.push(`나 Lv ${JP.lv}`); }
    const ups = []; for (const S of W.squads) if (S.compRef) { const c = JP.comp.find(q => q.name === S.compRef.name); if (!c) continue; c.xp = (c.xp || 0) + Math.min(S.compRef.kk || 0, 20) + 2; while (c.lv < 10 && c.xp >= 10 + 3 * c.lv * c.lv) { c.xp -= 10 + 3 * c.lv * c.lv; c.lv++; /* 성장 곡선: 대장군 즈음 Lv10 */ ups.push(`${c.name} Lv ${c.lv}${c.lv === 4 ? " (숙련 장수!)" : c.lv === 7 ? " (★명장!)" : ""}`); } }
    for (const c of JP.comp) if (!W.squads.some(S => S.compRef && S.compRef.name === c.name)) { c.xp = (c.xp || 0) + 6; while (c.lv < 10 && c.xp >= 10 + 3 * c.lv * c.lv) { c.xp -= 10 + 3 * c.lv * c.lv; c.lv++; ups.push(`${c.name} Lv ${c.lv} (훈련)`); } } /* 출전하지 않은 장수도 진영에서 훈련 */
    let armyNote = "";
    if (T.ch && (!T.raid || T.armyRaid)) { // 일반 부대 귀환 + 숙련 승급 + 포로
      const nv = jZeroV(); let up1 = 0, up2 = 0, dead = 0, spawned = 0;
      for (const k of JTYPES) for (const b of (W.vetQ && W.vetQ[k]) || []) nv[k][b]++;
      for (let i = 0; i < W.hi; i++) if (W.alive[i] && !W.die[i] && W.side[i] === 0 && W.vb[i] >= 0) { const k = TYPES[W.type[i]]; if (!nv[k]) continue; const nb = Math.min(5, W.vb[i] + 1); nv[k][nb]++; if (nb === 2) up1++; if (nb === 5 && W.vb[i] === 4) up2++; }
      JP.vet = nv; JP.army = jZero(); for (const k of JTYPES) JP.army[k] = nv[k].reduce((a, b) => a + b, 0);
      let hurt = 0; { const before = JP.snap ? JSON.parse(JP.snap).army || {} : {}; for (const k of JTYPES) { const h = Math.floor(Math.max(0, (before[k] || 0) - JP.army[k]) * 0.5); JP.army[k] += h; JP.vet[k][0] += h; hurt += h; } } /* 부상병 회복: 쓰러진 병사의 절반은 다음 판에 신병으로 돌아온다 */
      const cap = (JST[JP.stage + 1] && JST[JP.stage + 1].cap) || T.cap || 120, room = Math.max(0, cap - JP.comp.length - jArmy()), e0 = W.def.enemy.filter(e => !e.boss).reduce((a, e) => a + e.n, 0);
      const pris = 0 && Math.min(room, Math.round(e0 * 0.1)); /* 2026-12-02 사장님: 무료 병력 합류 없앰 (포로 합류 끔) */ JP.army.spear += pris; JP.vet.spear[0] += pris;
      armyNote = `${pris ? `<tr><td class="good">포로 합류</td><td class="n good">+${pris * (T.dm || 1)}명</td></tr>` : ""}${up1 || up2 ? `<tr><td>숙련 승급</td><td class="n">${up1 ? `숙련병 +${up1}` : ""} ${up2 ? `정예병 +${up2}` : ""}</td></tr>` : ""}${hurt ? `<tr><td>부상병 회복</td><td class="n">+${(hurt * (T.dm || 1)).toLocaleString()}명</td></tr>` : ""}<tr><td>부대 귀환</td><td class="n">${(jArmy() * (T.dm || 1)).toLocaleString()}명</td></tr>`; }
    const R = T.reward; JP.food += R.food || 0; const nj = (R.join || []).map(t => jAdd(t).name);
    for (const c of R.joinNamed || []) if (!JP.comp.some(q => q.name === c.name)) JP.comp.push({ name: c.name, type: c.type, lv: c.lv || 1, xp: 0 });
    for (const k in (0 && R.freeArmy) || {}) { JP.army[k] = (JP.army[k] || 0) + R.freeArmy[k]; JP.vet[k][0] += R.freeArmy[k]; }
    let bountyRow = ""; { const D = W.officersDown || []; if (D.length) { JP.bounty = JP.bounty || {}; const first = !JP.bounty[JP.stage], g = first ? D.reduce((n, nm) => n + OFFICERS[nm].bounty, 0) : 0; JP.bounty[JP.stage] = 1; JP.food += g; bountyRow = `<tr><td>부장 처치 · ${D.join("·")}</td><td class="n">${g ? "군량 +" + g : "(현상금은 첫 승리만)"}</td></tr>`; } }
    Object.assign(JP.flags, W.flagsOut || {}); if (T.flagOnBurn && W.points.length && W.points.every(p => p.owner === 0)) JP.flags[T.flagOnBurn] = 1; if (R.title) { JP.title = R.title; JP.food += JPFOOD[R.title] || 0; } /* 승급 하사 군량: 병사는 공짜로 안 주고, 늘어난 지휘 한도를 채울 군량만 준다 */ if (T.raid && !T.ch) JP.raidRes = 2; if (R.flag) JP.flags[R.flag] = 1; delete JP.fails[JP.stage]; JP.stage++; delete JP.snap; jSave();
    const down = W.squads.filter(S => S.guard && !S.alive).length;
    adFood = Math.round((R.food || 0) * 0.5); if (JP.stage >= 7 && adFood > 0 && adCan("win")) adRow = `<div class="row"><button class="btn" id="adWin">광고 보고 군량 +${adFood} <small>(오늘 ${adLeft("win")}회)</small></button></div>`;
    html = `<h1 class="good">${(winGrade(W) || WG[1]).t}<small>${T.name}</small></h1><div class="ptr">${portImg(heroSkin(JP.title).slice(3))}${(R.join || []).map(t => portImg("c" + t, "pts")).join("")}</div><p>${R.say}</p><table><tr><td>내가 벤 적</td><td class="n">${hk * (T.dm || 1)}명</td></tr>${armyNote}${down ? `<tr><td>전투불능 동료</td><td class="n">${down}명 (회복해 복귀)</td></tr>` : ""}${bountyRow}<tr><td>군량</td><td class="n">+${R.food || 0}</td></tr>${[...joined, ...ups].length ? `<tr><td>성장</td><td class="n">${[...joined, ...ups].join(" · ")}</td></tr>` : ""}</table>`;
    if (R.title && jRankI(R.title) >= 1) setTimeout(() => { try { const i = jRankI(R.title) - 1; g2Promo({ name: JRANK[i], cap: [0, 10, 100, 1000, 10000][i] }, { name: R.title, cap: [0, 10, 100, 1000, 10000, 100000][i + 1], i }, { gens: false, story: JPROMO[R.title], food: JPFOOD[R.title] }); } catch (e) {} }, 300); // 승급 의식 (장수 합류는 판 이야기로)
  } else { if (jRankI(JP.title) >= 2 && adCan("loss")) adRow = `<div class="row"><button class="btn" id="adLoss">광고 보고 다음 출전 사기 +10 <small>(오늘 ${adLeft("loss")}회)</small></button></div>`; const fl = (JP.fails && JP.fails[JP.stage]) || 0; Object.assign(JP, JSON.parse(JP.snap)); JP.fails = JP.fails || {}; JP.fails[JP.stage] = fl + 1; jSave();
    html = `<h1 class="bad">${r.why === "우물을 빼앗김" ? "우물을 빼앗겼다…" : T.raid ? "기습이 들켰다…" : "쓰러졌다…"}</h1><p>출전 직전 상태로 다시 합니다. 동료·부대·레벨은 그대로입니다.</p>`; }
  panel(`<div class="resbox">${html}</div>${adRow}<div class="row">${win ? `<button class="btn main" id="jCamp">진영으로</button>` : `<button class="btn main" id="jRetry">${T.raid ? "다시 기습" : "다시 싸운다"}</button>${T.raid ? `<button class="btn" id="jGive">이대로 다음으로</button>` : ""}<button class="btn" id="jCamp">진영으로</button>`}</div>`);
  $("#panel .resbox").insertAdjacentHTML("afterend", precHtml()); precBind();
  $("#jCamp").onclick = () => { running = false; jCamp(); }; if ($("#jRetry")) $("#jRetry").onclick = jStart;
  if ($("#adWin")) $("#adWin").onclick = () => adOffer("win", () => { JP.food += adFood; jSave(); $("#adWin").disabled = true; $("#adWin").textContent = `군량 +${adFood} 받음`; });
  if ($("#adLoss")) $("#adLoss").onclick = () => adOffer("loss", () => { JP.adMorale = 1; jSave(); $("#adLoss").disabled = true; $("#adLoss").textContent = "다음 출전 사기 +10 준비됨"; });
  if ($("#jGive")) $("#jGive").onclick = () => { if (!T.ch) JP.raidRes = W.points.filter(p => p.owner === 0).length; else if (W.points.every(p => p.owner === 0) && T.reward.flag) JP.flags[T.reward.flag] = 1; JP.stage++; delete JP.snap; jSave(); running = false; jCamp(); };
}
function jCamp() { BGM.want("village");
  jFix(); $("#menu").style.display = "none"; hideGuardBtns(); const done = JP.stage >= JST.length, T = JST[JP.stage], cap = T && T.ch ? T.cap : JP.title === "십인장" ? 10 : 0, cost = JCOST, gift = 0, /* 무료 배속 없앰 */ tot = JP.comp.length + jArmy() + gift;
  const shieldOpen = JST.slice(0, JP.stage + 1).some(t => t.unlock === "shield");
  const list = JP.comp.map((c, i) => `<tr><td>${c.name} <small style="color:var(--sub)">${c.type === "shield" ? "방패" : "창"}</small></td><td class="n">Lv ${c.lv}</td></tr>`).join("") || `<tr><td colspan=2>아직 동료가 없다</td></tr>`;
  const vc = k => { const a = JP.vet[k]; return `신${a[0] + a[1]}${a[2] + a[3] + a[4] ? ` 숙${a[2] + a[3] + a[4]}` : ""}${a[5] ? ` 정${a[5]}` : ""}`; };
  const army = T && T.ch || jArmy() ? `<table><tr><td><b>일반 부대</b></td><td class="n">${(jArmy() * ((T && T.dm) || 1)).toLocaleString()}명</td></tr>${JTYPES.filter(k => k === "spear" || jTypeOpen(k) || JP.army[k]).map(k => `<tr><td>${JTN[k]} ${(JP.army[k] * ((T && T.dm) || 1)).toLocaleString()}</td><td class="n">${vc(k)}</td></tr>`).join("")}</table>` : "";
  const PK = T ? jPick(T) : null, sel = PK ? `<p>${T.raid && !T.armyRaid ? "기습에 데려갈" : "출전할"} 동료를 고르시오 <small style="color:var(--sub)">(${JP.sel.length}/${Math.min(jLimit(T), JP.comp.length)} · 누르면 넣고 빼기, 꽉 차면 먼저 고른 동료와 바뀜)</small></p><div class="row" style="flex-wrap:wrap">${JP.comp.map((c, i) => `<button class="btn ${JP.sel.includes(i) ? "main" : ""}" data-js="${i}" style="flex:none">${c.name} Lv ${c.lv}</button>`).join("")}</div>` : "";
  const need = PK ? Math.min(jLimit(T), JP.comp.length) : 0;
  const raidNote = T && T.lair && JP.raidRes !== undefined ? `<p class="good">밤 기습 결과: ${JP.raidRes >= 2 ? "망루 2곳 방화 → 덩치 1명 감소 · 적 공격 약화" : JP.raidRes === 1 ? "망루 1곳 방화 → 적 공격 약화" : "실패 → 효과 없음"}</p>` : T && ((T.buff && JP.flags[T.buff]) || (T.side && JP.flags[T.side])) ? `<p class="good">기습 성공 효과가 이번 전투에 적용됩니다.</p>` : "";
  const dm = (T && T.dm) || 1, recBtn = (k, label) => `<button class="btn" data-rec="${k}" ${tot >= cap || JP.food < cost[k] ? "disabled" : ""}>${label} +${dm} (군량 ${cost[k]})</button><button class="btn" data-rec5="${k}" ${tot + 5 > cap || JP.food < cost[k] * 5 ? "disabled" : ""}>+${5 * dm}</button>`;
  /* 2026-12-02 진영 화면 개편: 위 요약 카드 → 다음 전투 → 출전 동료(눌러서 넣고 빼기) → 병력 모집 → 아래 고정 출전 버튼 */
  const capN = cap ? (dm > 1 ? Math.round(cap * dm / 10) * 10 : cap) : 0, totN = tot * dm, pct = capN ? Math.min(100, Math.round(totN / capN * 100)) : 0;
  const GK = { "강철운": "gkang", "한태산": "ghan", "백서린": "gbaek", "윤천익": "gyun", "진무현": "gjin" }, TI = { spear: "창", shield: "방패", archer: "궁", cavalry: "기병" };
  const compCard = (c, i) => { const on = !PK || JP.sel.includes(i), pk = GK[c.name] || "c" + (c.type === "shield" ? "shield" : "spear"); return `<button class="cc${on ? " on" : ""}${GK[c.name] ? " named" : ""}" ${PK ? `data-js="${i}"` : "disabled"}><img src="por/${pk}.webp" alt="" onerror="this.style.visibility='hidden'"><b>${c.name}</b><small>${TI[c.type] || ""} · Lv ${c.lv}</small>${PK ? `<i>${on ? "출전" : "휴식"}</i>` : ""}</button>`; };
  const typeRow = k => `<div class="tr"><div class="ti">${TI[k] || k}</div><div class="tn"><b>${JTN[k]}</b><small>${(JP.army[k] * dm).toLocaleString()}명 · ${vc(k)}</small></div>${T && T.ch ? `<button class="btn tb" data-rec="${k}" ${tot >= cap || JP.food < cost[k] ? "disabled" : ""}>+${dm}<small>군량 ${cost[k]}</small></button><button class="btn tb" data-rec5="${k}" ${tot + 5 > cap || JP.food < cost[k] * 5 ? "disabled" : ""}>+${5 * dm}<small>군량 ${cost[k] * 5}</small></button>` : ""}</div>`;
  const types = T && T.ch ? JTYPES.filter(k => k === "spear" || jTypeOpen(k) || JP.army[k]) : [];
  panel(`<div class="camp">
    <div class="chead"><img class="cp" src="por/${heroSkin(JP.title).slice(3)}.webp" alt="" onerror="this.style.display='none'"><div class="cinfo"><div class="crank">${JP.title}<small>Lv ${JP.lv}</small></div><div class="cchips"><span>군량 <b>${JP.food.toLocaleString()}</b></span>${cap ? `<span>지휘 <b>${totN.toLocaleString()}</b> / ${capN.toLocaleString()}</span>` : ""}</div>${cap ? `<div class="cbar"><i style="width:${pct}%"></i></div>` : ""}</div></div>
    ${done ? "" : `<div class="cnext"><small>다음 전투</small><b>${T.name}</b>${(T.intro || []).slice(0, 2).map(t => `<p>${t}</p>`).join("")}${raidNote}</div>`}
    <div class="csec"><div class="ch">친위대 · 동료 <small>${PK ? `출전 ${JP.sel.length}/${need} · 눌러서 넣고 빼기` : `${JP.comp.length}명`}</small></div>${PK && JP.swapNote ? `<p class="cswap">${JP.swapNote}</p>` : ""}<div class="cgrid">${JP.comp.map(compCard).join("") || `<p class="cempty">아직 동료가 없다</p>`}</div></div>
    ${cap ? `<div class="csec"><div class="ch">${T && T.ch ? "병력 모집" : "동료 모집"} <small>군량으로 뽑는다</small></div>${T && T.ch ? types.map(typeRow).join("") : `<div class="row"><button class="btn" id="jRecS" ${tot >= cap || JP.food < 40 ? "disabled" : ""}>창병 동료 (군량 40)</button>${shieldOpen || true ? `<button class="btn" id="jRecD" ${tot >= cap || JP.food < 40 ? "disabled" : ""}>방패병 동료 (군량 40)</button>` : ""}</div>`}</div>` : ""}
    ${T && T.ch && jRankI(JP.title) >= 1 && adCan("box") ? `<div class="row"><button class="btn" id="adBox">보급 상자 (광고) 군량 +${[0, 30, 150, 750, 3000, 10000][jRankI(JP.title)]} <small>(오늘 ${adLeft("box")}회)</small></button></div>` : ""}
    ${done ? `${JP.title === "대장군" ? `<div class="resbox" style="text-align:center"><h1>천군</h1><p style="line-height:1.9">한 자루 칼로 살아남았던 말단 병사가<br>십만 대군의 경례를 받는다.<br>살아남은 전우들과 함께, 이제 고향으로 돌아간다.</p><p><b>대장군 ${JP.lv}레벨 · 함께한 장수 ${JP.comp.length}명</b></p></div>` : ""}<p>${JP.title === "대장군" ? "여정을 모두 마쳤습니다. 끝까지 함께해 주셔서 고맙습니다." : "시험판 여정은 여기까지입니다."}</p><div class="row"><button class="btn" id="jReset">처음부터 다시</button><button class="btn" id="jMenu">처음 화면</button></div>`
      : `<div class="cfoot"><button class="btn" id="jMenu">처음 화면</button><button class="btn main cgo" id="jGo" ${need && JP.sel.length < 1 ? "disabled" : ""}>${T.raid ? "기습 출발" : "출전"} ▶</button></div>`}
    <div class="row" style="margin-top:10px"><button class="btn" id="jReset2" style="border-color:#a8402a;color:#ffb29a">처음부터 다시 (초기화)</button></div><div class="resbox dev" style="margin-top:10px"><p style="margin:0 0 6px;color:var(--sub)">시험용 · 판 바로 가기 (동료·병력 자동 준비)</p><select id="jJump" style="width:100%;padding:8px;font-size:15px"><option value="">판을 고르세요</option>${JST.map((q, k) => `<option value="${k}">${k < 6 ? "0장 " + (k + 1) + "." : ""} ${q.name}${q.boss || /두목|적장/.test(q.name) ? " (적장)" : /소굴|방어/.test(q.name) ? " (덩치)" : ""}</option>`).join("")}</select></div></div>`);
  if ($("#adBox")) $("#adBox").onclick = () => adOffer("box", () => { JP.food += [0, 30, 150, 750, 3000, 10000][jRankI(JP.title)]; jSave(); jCamp(); });
  if ($("#jJump")) $("#jJump").onchange = e => { if (e.target.value !== "") { jJump(+e.target.value); jCamp(); } };
  const recC = t => { if (tot < cap && JP.food >= 40) { JP.food -= 40; jAdd(t); jSave(); jCamp(); } };
  if ($("#jRecS")) $("#jRecS").onclick = () => recC("spear"); if ($("#jRecD")) $("#jRecD").onclick = () => recC("shield");
  const recA = (k, n) => { n = Math.min(n, cap - tot, Math.floor(JP.food / cost[k])); if (n <= 0) return; JP.food -= n * cost[k]; JP.army[k] += n; JP.vet[k][0] += n; jSave(); jCamp(); };
  document.querySelectorAll("[data-rec]").forEach(b => b.onclick = () => recA(b.dataset.rec, 1)); document.querySelectorAll("[data-rec5]").forEach(b => b.onclick = () => recA(b.dataset.rec5, 5));
  document.querySelectorAll("[data-js]").forEach(b => b.onclick = () => { const i = +b.dataset.js; const out = !JP.sel.includes(i) && JP.sel.length >= need ? JP.sel[0] : -1; JP.sel = JP.sel.includes(i) ? JP.sel.filter(x => x !== i) : JP.sel.length < need ? [...JP.sel, i] : [...JP.sel.slice(1), i]; /* 꽉 찼으면 가장 먼저 고른 동료와 바꿈 */ JP.swapNote = out >= 0 ? `${JP.comp[out].name} 대신 ${JP.comp[i].name} 출전` : ""; /* 2026-12-04: 바뀐 사람을 글로 알림 */ JP.selManual = true; jSave(); jCamp(); });
  jResetBtn($("#jReset2")); if ($("#jGo")) $("#jGo").onclick = () => { if (gift) { const g = Math.max(0, Math.min(gift, cap - JP.comp.length - jArmy())); JP.army.spear += g; JP.vet.spear[0] += g; JP.flags["gift" + JP.stage] = 1; jSave(); } jStart(); }; if ($("#jReset")) $("#jReset").onclick = () => { JP = jNew(); jSave(); jCamp(); }; $("#jMenu").onclick = () => { $("#panel").style.display = "none"; showMenu(); };
}
window.__j = { get JP() { return JP; }, set JP(v) { JP = v; }, jDef, jStart, jNew, JST, jAdd, jJump, jResult, jCamp };
window.__t = { Objective, StageEvent, Weather, SaveStore, MemorySaveStore, useSaveStore, getSave: () => Save, Battle, buildObjectives, EVENT_TYPES, WEATHER, OBJECTIVE_TYPES, CompanionSkill, OFFICERS, OfficerEffect, AdService, useAdService, adCan, adLeft, adOffer, AD_RULES }; // 시험용: 클래스 구조 점검
function hideGuardBtns() { for (const id of ["#gCharge", "#cryBtn"]) if ($(id)) $(id).style.display = "none"; }
/* 2026-12-02 사장님: 처음부터 다시 시험하도록 여정 초기화 (두 번 눌러야 지워짐) */
function jResetBtn(b) { if (!b) return; b.onclick = () => { if (!b._arm) { b._arm = 1; const t = b.textContent; b.textContent = "정말 지울까요? 한 번 더 누르세요"; setTimeout(() => { b._arm = 0; b.textContent = t; }, 3000); return; }
  for (const k of ["sgtd_cg_m1j", "sgtd_m1_pro_seen", "sgtd_m1_prolog_seen"]) Save.remove(k); JP = null; showBanner("여정을 초기화했습니다 · 프롤로그부터 시작"); setTimeout(() => location.reload(), 600); }; }
function showMenu() {
  if (ExtBattle.on) { $("#menu").style.display = "none"; $("#g2").innerHTML = ""; if (!ExtBattle.lis) { ExtBattle.lis = 1; ExtBattle.listen(); } return; } /* 전략 화면이 띄운 전투 화면: 메뉴·제목 음악 없이 상황을 기다린다 */
  BGM.want("title");
  $("#bot").style.visibility = ""; if (DEV) g2Lobby(); else $("#g2").innerHTML = ""; // 통합 후: 여정 하나만. G2 로비는 개발 메뉴(?dev=1)에서만
  if (ExtBattle.on) { $("#menu").style.display = "none"; $("#g2").innerHTML = ""; if (!ExtBattle.lis) { ExtBattle.lis = 1; ExtBattle.listen(); } return; } /* 전략 화면이 띄운 전투 화면: 메뉴 없이 상황을 기다린다 */
  if (!DEV) { /* 삼국지 천하대결 전투 시험판: 첫 화면 = 시험 판 2개 (여정·프롤로그는 개발 메뉴에서만) */
    $("#g2").innerHTML = `<div class="resbox" style="padding:10px 6px;margin-bottom:10px"><h1>삼국지 천하대결</h1><p style="margin:6px 0">전투 시험판 · 천군 방식 전투에 언덕 높이와 성벽을 더했다</p><div class="row"><button class="btn main" id="t3Siege">수성 · 성문을 지켜라</button></div><div class="row" style="margin-top:8px"><button class="btn main" id="t3Hill">야전 · 언덕 위 매복</button></div><p style="margin:8px 0 0;font-size:11px;color:#8a8070">빌드 __BUILD__ (한국 시각)</p></div>`;
    $("#menu").style.display = "block"; $("#panel").style.display = "none"; $("#scnList").innerHTML = "";
    const go = k => { jJump(JST.length - k); jStart(); }; $("#t3Siege").onclick = () => go(2); $("#t3Hill").onclick = () => go(1); return; }
  if (!DEV && !jLoad() && !Save.get("sgtd_m1_pro_seen")) { Save.set("sgtd_m1_pro_seen", "1"); perfMode = null; curOpts = { allyAI: true }; jPrologue(() => startBattle("M1P", curOpts)); return; } /* 2026-12-02: 맨 처음, 전투 전에 위천극 등장 */ // 처음 켜면 바로 프롤로그 (터치 0번)
  $("#g2").insertAdjacentHTML("afterbegin", `<div class="resbox" style="padding:6px 4px;margin-bottom:10px"><h1>출정</h1><p style="margin:4px 0">주인공을 직접 움직여 싸운다. 아군 부대는 깃발 명령에 따라 함께 싸운다.</p><div class="row"><button class="btn main" id="m1J">여정 이어하기</button></div><p style="margin:4px 0;font-size:11px;color:#8a8070">빌드 __BUILD__ (한국 시각)</p><div class="row"><button class="btn" id="m1Reset" style="border-color:#a8402a;color:#ffb29a">처음부터 다시 (초기화)</button></div><div class="row"><button class="btn" id="m1Pro">프롤로그 · 평원의 패전</button><button class="btn dev" id="m1Go">평원 대전투 시험</button></div></div>`); jResetBtn($("#m1Reset")); $("#m1Go").onclick = () => { perfMode = null; curOpts = { allyAI: true }; startBattle("M1", curOpts); }; $("#m1J").onclick = () => { JP = jLoad() || jNew(); jCamp(); }; $("#m1Pro").onclick = () => { perfMode = null; curOpts = { allyAI: true }; startBattle("M1P", curOpts); }; if ($("#joyZone")) { $("#joyZone").style.display = "none"; $("#musouBtn").style.display = "none"; }
  $("#menu").style.display = "block"; $("#panel").style.display = "none";
  $("#scnList").innerHTML = Object.entries(SCN).map(([k, s]) => `<button class="scn" data-s="${k}"><b>${s.name}</b> · ${s.rank}<span>${s.desc}</span><span>선발대 ${s.ally.reduce((n, a) => n + a.n, 0).toLocaleString()} · 예비군 ${s.reserve.toLocaleString()} · 적 ${s.enemy.reduce((n, a) => n + a.n, 0).toLocaleString()}</span></button>`).join("");
  document.querySelectorAll("#scnList .scn").forEach(b => b.onclick = () => { perfMode = null; curOpts = {}; startBattle(b.dataset.s); });
}
$("#adPre").onclick = () => { if (adPre) return; W = null; mockAd("reserve10", ok => { if (ok) { adPre = true; $("#adPre").classList.add("on"); $("#adPre").textContent = "예비군 +10% 적용됨 (다음 전투)"; } }); };
$("#optBtn").onclick = () => showOptions(null);
$("#qualBtn").onclick = () => { quality = quality === "auto" ? "high" : quality === "high" ? "low" : "auto"; $("#qualBtn").textContent = "화질: " + { auto: "자동", high: "최고(기기 해상도)", low: "저사양" }[quality]; autoQ.done = false; qLevel = 2; resize(); };
$("#logBtn").onclick = () => { const t = ALL_LOGS.map(e => JSON.stringify(e)).join("\n") || "(아직 기록 없음)"; panel(`<h1>기록 (${ALL_LOGS.length}건)</h1><p>battle_start · command_issued · command_resolved · reinforcement_unlocked · reinforcement_deployed · battle_end · ad_offer · ad_accept · ad_complete · reward_granted</p><textarea readonly>${t.replace(/</g, "&lt;")}</textarea><div class="row"><button class="btn" id="lgCopy">복사</button><button class="btn" id="lgBack">닫기</button></div>`); $("#lgCopy").onclick = () => copy(t, $("#lgCopy")); $("#lgBack").onclick = () => $("#panel").style.display = "none"; };
$("#dataBtn").onclick = () => {
  panel(`<h1>밸런스 데이터</h1><p>수치를 바꾸고 저장하면 다음 전투부터 적용됩니다. 모든 값은 실험값입니다.</p><textarea id="cfgT">${JSON.stringify(CFG, null, 1)}</textarea><div class="row"><button class="btn main" id="cfgSave">저장</button><button class="btn" id="cfgReset">기본값</button><button class="btn" id="cfgBack">닫기</button></div><p id="cfgMsg"></p>`);
  $("#cfgSave").onclick = () => { try { CFG = JSON.parse($("#cfgT").value); try { Save.set("sgtd_cg_cfg", JSON.stringify(CFG)); } catch (e) {} $("#cfgMsg").textContent = "저장됨"; } catch (e) { $("#cfgMsg").textContent = "형식 오류: " + e.message; } };
  $("#cfgReset").onclick = () => { CFG = JSON.parse(JSON.stringify(DEFAULT_CFG)); try { Save.remove("sgtd_cg_cfg"); } catch (e) {} $("#cfgT").value = JSON.stringify(CFG, null, 1); };
  $("#cfgBack").onclick = () => $("#panel").style.display = "none";
};
// 전술 비교 실험
function runExperiments(sd) {
  const seed = sd || +$("#seed").value || 7, rows = [];
  for (const x of EXP) {
    const def = Object.assign({ limit: 99999 }, x);
    const a = runHeadless(def, seed, { script: x.base || [] }), b = runHeadless(def, seed, { script: x.script });
    rows.push({ x, a: a.result, b: b.result, a2: runHeadless(def, seed, { script: x.base || [] }).result });
  }
  return rows;
}
$("#cmpBtn").onclick = () => {
  panel(`<h1>전술 비교 실험</h1><p>계산 중… (같은 시드, 명령만 다름)</p>`);
  setTimeout(() => {
    const t0 = performance.now(), rows = runExperiments(), ms = performance.now() - t0;
    const fmt = r => `<span class="${r.win ? "good" : "bad"}">${r.win ? "승" : "패"}</span> ${r.t}초<br>아군 손실 ${r.lost[0]} · 적 손실 ${r.lost[1]}`;
    let txt = `[천군 전술 비교] 시드 ${+$("#seed").value || 7}\n`;
    const html = rows.map(({ x, a, b, a2 }) => { txt += `${x.id} ${x.name}: 기준 ${a.win ? "승" : "패"} ${a.t}s 손실 ${a.lost[0]}/${a.lost[1]} → 전술 ${b.win ? "승" : "패"} ${b.t}s 손실 ${b.lost[0]}/${b.lost[1]} · 재현 ${a.hash === a2.hash ? "일치" : "불일치"}\n`;
      return `<tr><td colspan="2"><b>${x.id}</b> ${x.name} <span style="color:var(--sub)">· ${x.q}</span> <span class="${a.hash === a2.hash ? "good" : "bad"}">(재현 ${a.hash === a2.hash ? "일치" : "불일치"})</span></td><td rowspan="2" style="vertical-align:middle"><button class="btn" data-watch="${x.id}" style="min-height:40px;min-width:52px">전술 보기</button></td></tr><tr><td>기준: ${fmt(a)}</td><td>전술: ${fmt(b)}</td></tr>`; }).join("");
    panel(`<h1>전술 비교 실험</h1><p>같은 시드에서 명령만 바꿔 끝까지 계산한 결과입니다(${ms.toFixed(0)}ms). X4는 전술이 오히려 불리하거나 다른 선택이 필요한 경우를 보여 줍니다. 「재현」은 같은 조건을 두 번 돌려 결과가 똑같은지 확인한 것입니다.</p>
    <table>${html}</table>
    <div class="row"><button class="btn" id="xCopy">결과 복사</button><button class="btn" id="xBack">닫기</button></div>`);
    $("#xCopy").onclick = () => copy(txt, $("#xCopy")); $("#xBack").onclick = () => $("#panel").style.display = "none";
    document.querySelectorAll("[data-watch]").forEach(b => b.onclick = () => { const x = EXP.find(e => e.id === b.dataset.watch); perfMode = null; curOpts = { def: Object.assign({ limit: 99999, name: x.id + " " + x.name + " (전술 관전)" }, x), script: x.script }; startBattle(x.id, curOpts); });
  }, 50);
};
// 성능 시험: 양측 합계 N, 양쪽 모두 자동
function perfDef(N) {
  const half = N / 2, mk = (side, k, type, frac, x, y) => ({ id: (side ? "E" : "A") + k, type, n: Math.round(half * frac), x, y, ai: { start: 2 } });
  const FH = 2600;
  return { name: `성능 시험 ${N.toLocaleString()}`, FH, limit: 99999,
    ally: [mk(0, 1, "shield", 0.3, 375, 1750), mk(0, 2, "spear", 0.25, 200, 1800), mk(0, 3, "spear", 0.15, 560, 1800), mk(0, 4, "archer", 0.2, 375, 1950), mk(0, 5, "cavalry", 0.1, 650, 1850)],
    enemy: [mk(1, 1, "shield", 0.3, 375, 850), mk(1, 2, "spear", 0.25, 550, 800), mk(1, 3, "spear", 0.15, 190, 800), mk(1, 4, "archer", 0.2, 375, 650), mk(1, 5, "cavalry", 0.1, 100, 750)] };
}
document.querySelectorAll("[data-perf]").forEach(b => b.onclick = () => { const N = +b.dataset.perf; perfMode = { rec: true, rows: [], win: [], lastRec: 0, start: performance.now(), wall: performance.now() }; curOpts = { def: perfDef(N), allyAI: true, perf: true }; startBattle("PERF", curOpts); $("#perf").style.display = "block"; });
// F05: 장시간 시험 2종 — 「성능 장면」(단순 도형 1만, 양쪽 자동) / 「실전 S04」(실제 전투 규칙·시나리오, 양쪽 자동, 지원군 자동)
function startLong(real) {
  QHIST.length = 0; autoQ.done = false;
  perfMode = { rec: true, long: true, real, rows: [], win: [], lastRec: 0, start: performance.now(), wall: performance.now(), loops: 0, lat: [] };
  if (real) { const d = JSON.parse(JSON.stringify(Object.assign({ id: "S04" }, SCN.S04))); for (const q of d.ally) q.ai = { start: 1 }; delete d.brief; curOpts = { def: d, allyAI: true, autoReserve: true, perf: true }; startBattle("S04", curOpts); }
  else { curOpts = { def: perfDef(10000), allyAI: true, perf: true }; startBattle("PERF", curOpts); }
  $("#perf").style.display = "block";
  setTimeout(function chk() { if (!perfMode || !perfMode.long) return; perfMode.lat.push(...CTL.lat.splice(0));
    if (performance.now() - perfMode.start >= 600000) { const pm = perfMode; perfMode = Object.assign(pm, { long: false }); running = false; const f = pm.rows, first = f[0], last = f[f.length - 1];
      const L = [...pm.lat].sort((x, y) => x - y), lt = L.length ? `입력 반응 ${L.length}회 · 평균 ${(L.reduce((a, b) => a + b, 0) / L.length).toFixed(0)} · 최대 ${L[L.length - 1].toFixed(0)}ms` : "입력 반응: 시험 중 화면을 누르지 않음";
      const name = pm.real ? "실전 10분 (S04 실제 전투, 양쪽 자동)" : "성능 장면 10분 (단순 도형 1만, 양쪽 자동)";
      panel(`<h1>${name} 완료</h1><p>${first ? `처음 ${first.fps} → 마지막 ${last.fps} FPS` : ""} · 전투 ${pm.loops}회 반복 · ${lt}</p>
      <p>화질 자동 조정: ${QHIST.length ? QHIST.map(q => `${q.at} ${q.from}x→${q.to}x (FPS ${q.fps})`).join(", ") : "없음"}</p>
      <table><tr><th>시점</th><th class="n">개체</th><th class="n">FPS</th><th class="n">느린5%</th><th class="n">계산</th><th class="n">그리기</th></tr>${f.map(r => `<tr><td>${r.at}</td><td class="n">${r.n}</td><td class="n">${r.fps}</td><td class="n">${r.p95}</td><td class="n">${r.sim}</td><td class="n">${r.draw}</td></tr>`).join("")}</table>
      <h2>발열 (사장님 손 느낌)</h2><div class="row">${["차가움", "미지근", "따뜻", "뜨거움"].map(h => `<button class="btn" data-heat="${h}">${h}</button>`).join("")}</div>
      <div class="row"><button class="btn" id="hCopy">결과 복사</button><button class="btn" id="hBack">전투 선택</button></div>`);
      let heat = "미입력"; document.querySelectorAll("[data-heat]").forEach(b => b.onclick = () => { heat = b.dataset.heat; document.querySelectorAll("[data-heat]").forEach(x => x.classList.toggle("gold", x === b)); });
      $("#hCopy").onclick = () => copy(`[천군 ${name}]\n${navigator.userAgent}\n해상도 ${DPR}x · 화질 ${quality} · 발열 ${heat} · ${lt}\n화질 조정 이력: ${QHIST.map(q => `${q.at} ${q.from}x→${q.to}x(FPS ${q.fps})`).join(", ") || "없음"}\n` + f.map(r => `${r.at} ${r.n}개체 ${r.fps}FPS 느린5% ${r.p95}ms 계산${r.sim} 그리기${r.draw}`).join("\n"), $("#hCopy")); $("#hBack").onclick = showMenu; } else setTimeout(chk, 2000); }, 2000);
}
$("#perf10").onclick = () => startLong(false);
$("#real10").onclick = () => startLong(true);

addEventListener("resize", () => { resize(); });
resize();
Promise.all([loadArt(), loadEnv()]).then(() => { if (!initGL()) document.body.innerHTML = '<p style="padding:20px">이 기기에서 WebGL을 쓸 수 없습니다.</p>';
else { showMenu(); requestAnimationFrame(frame); } });
window.__api = { PERF_OFF, get perf() { return { simMs, drawMs, P: P.length, OFX: OFX.length, CORPSE: CORPSE.list.length }; }, get CORPSE() { return CORPSE; }, g2VetSync, g2VetCount, G2, g2Stage, g2OptStage, g2Result, g2Lobby, get G2P() { return G2P; }, set G2P(v) { G2P = v; }, setCur(v) { curOpts = v; }, setW(v) { W = v; }, get cam() { return cam; }, get UI() { return UI; }, SCN, EXP, createWorld, issue, runHeadless, runExperiments, startBattle, get W() { return W; }, CFG: () => CFG, step, winGrade, replayCheck, enqueue, runRegression, integrity, get CTL() { return CTL; }, UI, OPT: () => OPT, w2s, s2w, MATCH_SETS };