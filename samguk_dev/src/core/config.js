const DEV = /[?&]dev=1/.test(location.search); if (DEV) document.body.classList.add("devmode"); // 개발자 메뉴는 주소 뒤에 ?dev=1
// =====================================================================
// 0. 밸런스 데이터 (데이터 편집 화면에서 수정 가능, 실험값)
// =====================================================================
/* 조사 붙이기: jo("유비", "을/를") → "유비를" (받침 있으면 앞, 없으면 뒤. 으로/로는 ㄹ받침이면 로) */
function jo(w, pair) { w = String(w || ""); const [a, b] = pair.split("/"), c = w.charCodeAt(w.length - 1) - 0xac00; if (c < 0 || c > 11171) return w + a + "(" + b + ")"; const jong = c % 28; return w + (jong && !(b === "로" && jong === 8) ? a : b); }
const DEFAULT_CFG = {
  tickHz: 20, battleTime: 180,
  units: {
    shield:  { name: "방패병", hp: 14, dmg: 2.0, cd: 1.0, range: 5, speed: 24, r: 6.5 },
    spear:   { name: "창병",   hp: 10, dmg: 2.4, cd: 1.0, range: 14, speed: 27, r: 6 },
    archer:  { name: "궁병",   hp: 7,  dmg: 1.9, cd: 1.7, range: 175, melee: 0.8, speed: 24, r: 6 },
    cavalry: { name: "기병",   hp: 17, dmg: 3.4, cd: 0.9, range: 6, speed: 62, r: 9 },
    hero:    { name: "주인공", hp: 200, dmg: 4.5, cd: 0.32, range: 10, speed: 42, r: 8 }, // 걷기 속도: 보병(24~27)의 약 1.6배 // M1: 직접 조작하는 주인공
  },
  // 공격자 → 대상 배율
  matchup: { spear: { cavalry: 2.2 }, cavalry: { archer: 2.0, spear: 0.6 }, archer: { shield: 0.35 }, shield: { archer: 1.3 } },
  morale: { start: 80, waver: 30, rout: 15, reinforce: 8, capture: 10, loss15: -12, flanked: -20, recoverDelay: 5, recoverRate: 2, recoverMax: 60, effBase: 0.7, effPer: 0.004 },
  orders: { defendTaken: 0.75, chargeFirst: 1.3, vsDefSpear: 0.6, chargeSpeed: 1.6, flankBonus: 1.5, flankTime: 30, shieldFront: 0.6, shieldArrowFront: 1, sideRear: 1.5, lock: 1.0, defendSpacing: 0.72 },
  reserve: { unlockAt: [30, 70, 110], share: 0.25 },
  capture: { radius: 70, hold: 5 },
  spacing: 13, aspect: 2.4, maxSquad: 400, meleeSlots: 3, maxCorps: 5,
  // G1.2 R05: 부대가 클수록 진형을 깊게 (가로 폭 제한). 150명 이하 2.4 → 400명 이상 1.0
  formAspect: { base: 2.4, min: 1.0, from: 150, to: 400 },
  // G1.2 집중 사격 실험: 궁병이 무작위 N명 중 가장 가까운(앞줄) 병사를 노림. 1 = 끔(G1.1 방식). 실험 결과 X4·S03 교훈이 깨져 기본은 끔
  archerFocus: 1, archerNoMelee: false,
};
// 상성 비교안 (지피티 G1.1 밸런스 결정): A = G1 값, B = 완화안
const MATCH_SETS = { A: { spear: { cavalry: 2.2 }, cavalry: { archer: 2.0, spear: 0.6 }, archer: { shield: 0.35 }, shield: { archer: 1.3 } },
  B: { spear: { cavalry: 1.8 }, cavalry: { archer: 1.7, spear: 0.6 }, archer: { shield: 0.55 }, shield: { archer: 1.3 } },
  C: { spear: { cavalry: 1.8 }, cavalry: { archer: 1.85, spear: 0.6 }, archer: { shield: 0.35 }, shield: { archer: 1.3 } } };
let CFG = JSON.parse(JSON.stringify(DEFAULT_CFG));
CFG.matchup = JSON.parse(JSON.stringify(MATCH_SETS.C)); // 기본 상성 C (A는 비교용 보존)
try { const s = Save.get("sgtd_cg_cfg"); if (s) CFG = Object.assign(CFG, JSON.parse(s)); } catch (e) {}

// 시나리오: 아군 위치는 화면 아래(y 큼), 적은 위
const SCN = {
  S01: { name: "S01 소규모 평야 (튜토리얼)", rank: "십인장", limit: 100, desc: "10명으로 시작. 깃발 끌기 → 길게 눌러 방어 → 지원군 → 공격을 차례로 배웁니다.", FH: 1500,
    ally: [{ id: "A1", type: "spear", n: 10, x: 375, y: 1150 }], reserve: 90, reinforce: { mode: "merge", into: "A1" },
    enemy: [{ id: "E1", type: "spear", n: 20, x: 375, y: 520, ai: { start: 24 } }, { id: "E2", type: "shield", n: 20, x: 290, y: 300, ai: { trigger: 230 } }, { id: "E3", type: "archer", n: 20, x: 460, y: 270, ai: { trigger: 260, hold: true } }],
    point: { x: 375, y: 820 }, hq: { x: 375, y: 150 }, hints: true, startZoom: 1.35, startY: 960,
    brief: ["열 명으로 시작합니다. 적은 60명. 혼자서는 못 이깁니다.", "① 파란 깃발을 <b>끌어서</b> 거점(점선 원)에 놓으세요. 5초 머물면 점령 → 지원군.", "② 적이 거점을 되찾으러 오면 깃발을 누르고 아래 <b>「방어」</b> 버튼.", "③ 지원군으로 커지면 깃발을 <b>적 위로 끌어</b> 공격. 적 본진을 점령하면 승리."] },
  S02: { name: "S02 평야 3부대", rank: "백인장", limit: 500, desc: "38초에 적 기병이 궁병을 노리고, 70초에 본대가 밀려온다. 그 전에 거점과 지원군으로 판을 짜라.", FH: 1600,
    ally: [{ id: "A1", type: "shield", n: 40, x: 375, y: 1360 }, { id: "A2", type: "spear", n: 35, x: 220, y: 1390 }, { id: "A3", type: "archer", n: 25, x: 375, y: 1470 }], reserve: 400, reinforce: { mode: "squads", types: ["spear", "shield", "archer", "spear"] },
    enemy: [{ id: "E1", type: "shield", n: 160, x: 375, y: 620, ai: { start: 70, trigger: 240 } }, { id: "E2", type: "spear", n: 120, x: 170, y: 580, ai: { start: 75, trigger: 240 } }, { id: "E3", type: "archer", n: 110, x: 375, y: 430, ai: { start: 70, hold: true } }, { id: "E4", type: "cavalry", n: 110, x: 600, y: 540, ai: { start: 38, hunt: "archer" } }],
    point: { x: 375, y: 920 }, hq: { x: 375, y: 150 },
    brief: ["38초에 적 기병 110명이 <b>궁병</b>을 노리고 달려옵니다. 창병은 기병에게 강하고, 「방어」하면 돌격도 받아냅니다.", "70초에 적 본대(방패·창·궁 390명)가 옵니다. 거점에서 방패병 「방어」로 받으세요.", "본대와 기병이 합류하기 전에 하나씩 깨는 것(각개격파)이 핵심입니다. 무작정 전군 돌격은 적이 서로 도우러 와서 집니다."] },
  S03: { name: "S03 좁은 통로", rank: "백인장", limit: 500, desc: "적 350명이 통로를 넘어온다. 어디서 막느냐에 따라 결과가 바뀐다. 통로 안이 거점이다.", FH: 1700,
    walls: [[0, 760, 300, 120], [450, 760, 300, 120]],
    ally: [{ id: "A1", type: "shield", n: 80, x: 375, y: 1060 }, { id: "A2", type: "spear", n: 60, x: 290, y: 1100 }, { id: "A3", type: "archer", n: 60, x: 400, y: 1190 }], reserve: 200, reinforce: { mode: "squads", types: ["spear", "shield", "archer", "spear"] },
    enemy: [{ id: "E1", type: "shield", n: 110, x: 375, y: 520, ai: { start: 20 } }, { id: "E2", type: "spear", n: 110, x: 250, y: 440, ai: { start: 22 } }, { id: "E3", type: "archer", n: 70, x: 400, y: 330, ai: { start: 22, hold: true } }, { id: "E4", type: "cavalry", n: 60, x: 560, y: 420, ai: { start: 28 } }],
    point: { x: 375, y: 820 }, hq: { x: 375, y: 140 },
    brief: ["적 350명이 좁은 통로를 넘어옵니다.", "통로 안(거점)에 방패·창을 넣고 「방어」하면 적은 한 번에 몇 명씩만 싸울 수 있습니다. 궁병은 뒤에서 쏩니다.", "통로 밖 평지로 나가 싸우면 둘러싸여 집니다."] },
  M1P: { name: "M1 프롤로그 · 평원의 패전", rank: "말단 병사", limit: 99999, time: 400, heroMul: 0.8, prologue: true, desc: "1,000명이 넘는 대전투 속 말단 병사. 패전과 탈출.", FH: 2200,
    hero: { x: 375, y: 1520 },
    ally: [{ id: "A1", type: "shield", n: 115, x: 375, y: 1430 }, { id: "A2", type: "spear", n: 130, x: 170, y: 1460 }, { id: "A3", type: "spear", n: 130, x: 580, y: 1460 }, { id: "A4", type: "archer", n: 70, x: 375, y: 1590 }],
    reserve: 0, /* 2026-12-05 끊김: 폰에서 1,300명 넘게 겹치면 멈칫 → 처음 병력 약 13% 줄임 (증원·기병 포함 최대 약 1,150) */
    enemy: [{ id: "E1", type: "shield", n: 155, x: 375, y: 900, ai: { start: 3 } }, { id: "E2", type: "spear", n: 145, x: 160, y: 880, ai: { start: 4 } }, { id: "E3", type: "spear", n: 145, x: 590, y: 880, ai: { start: 4 } }, { id: "E4", type: "archer", n: 80, x: 375, y: 740, ai: { start: 5, hold: true } }],
    brief: ["관군과 반란군이 맞붙은 평원.", "너는 이름 없는 말단 병사다.", "왼쪽 아래를 끌어 이동 · 공격은 자동"] },
  M1: { name: "M1 무쌍 시험 · 평원 대전투", rank: "말단 병사", limit: 99999, time: 300, heroMul: 1, desc: "주인공을 직접 조작해 1,000명이 뒤엉킨 전장에서 싸운다 (M1-a 시험).", FH: 2200,
    hero: { x: 375, y: 1500 },
    ally: [{ id: "A1", type: "shield", n: 120, x: 375, y: 1420 }, { id: "A2", type: "spear", n: 130, x: 180, y: 1450 }, { id: "A3", type: "spear", n: 130, x: 570, y: 1450 }, { id: "A4", type: "archer", n: 60, x: 375, y: 1560 }],
    reserve: 0,
    enemy: [{ id: "E1", type: "shield", n: 150, x: 375, y: 900, ai: { start: 4 } }, { id: "E2", type: "spear", n: 160, x: 170, y: 880, ai: { start: 5 } }, { id: "E3", type: "spear", n: 160, x: 580, y: 880, ai: { start: 5 } }, { id: "E4", type: "archer", n: 60, x: 375, y: 760, ai: { start: 6, hold: true } }, { id: "E5", type: "cavalry", n: 40, x: 90, y: 820, ai: { start: 40, hunt: "archer" } }],
    hq: { x: 375, y: 200 },
    brief: ["말단 병사로 평원 대전투에 섰다.", "왼쪽 아래 원을 끌어 이동 · 공격은 자동 · 무쌍은 오른쪽 버튼", "아군 부대는 알아서 싸운다. 깃발을 끌면 명령도 된다."] },
  S04: { name: "S04 대규모 평야", rank: "만인장", limit: 10000, time: 300, desc: "500명 선발대가 4,500명 지원군과 합류해 6,000명과 맞선다. 제한 시간 5분.", FH: 2600,
    ally: [{ id: "A1", type: "shield", n: 150, x: 375, y: 2330 }, { id: "A2", type: "spear", n: 150, x: 200, y: 2370 }, { id: "A3", type: "archer", n: 100, x: 375, y: 2470 }, { id: "A4", type: "cavalry", n: 100, x: 570, y: 2390 }],
    reserve: 4500, reinforce: { mode: "squads", types: ["shield", "spear", "archer", "spear", "cavalry", "shield"] },
    enemy: [{ id: "E1", type: "shield", n: 900, x: 375, y: 980, ai: { start: 22 } }, { id: "E2", type: "spear", n: 700, x: 160, y: 950, ai: { start: 24 } }, { id: "E3", type: "spear", n: 700, x: 590, y: 950, ai: { start: 24 } }, { id: "E4", type: "archer", n: 700, x: 375, y: 760, ai: { start: 22, hold: true } },
      { id: "E5", type: "shield", n: 800, x: 260, y: 640, ai: { start: 45 } }, { id: "E6", type: "spear", n: 700, x: 490, y: 640, ai: { start: 45 } }, { id: "E7", type: "cavalry", n: 500, x: 110, y: 760, ai: { start: 30, hunt: "archer" } }, { id: "E8", type: "cavalry", n: 500, x: 640, y: 760, ai: { start: 30, hunt: "archer" } }, { id: "E9", type: "archer", n: 500, x: 375, y: 470, ai: { start: 45, hold: true } }],
    point: { x: 375, y: 1650 }, hq: { x: 375, y: 170 },
    brief: ["5분짜리 대군 전투. 적 6,000명.", "지원군 칸을 제때 눌러 출격시키고, 「전군」으로 묶어 움직이세요.", "적 기병 1,000명이 30초부터 궁병을 노립니다. 창병 「방어」로 받으세요."] },
};
// G1.2 중간 목표 전쟁: 거점 2개가 각각 지원군을 줌. 두 가지 이상의 전략으로 이길 수 있게 설계
SCN.S05 = { name: "S05 두 거점 전쟁", rank: "천인장", limit: 3000, time: 300, desc: "서쪽 언덕과 동쪽 나루가 각각 지원군을 줍니다. 중앙을 버틸지, 측면을 돌지 고르는 전쟁.", FH: 2000,
  ally: [{ id: "A1", type: "shield", n: 150, x: 375, y: 1760 }, { id: "A2", type: "spear", n: 150, x: 210, y: 1790 }, { id: "A3", type: "archer", n: 100, x: 375, y: 1870 }, { id: "A4", type: "cavalry", n: 100, x: 560, y: 1790 }],
  reserve: 1200, reinforce: { mode: "squads", types: ["shield", "spear", "archer", "spear"] }, reservePlan: [{ at: 40, frac: 0.25 }, { point: "W", frac: 0.25 }, { point: "E", frac: 0.25 }, { at: 120, frac: 0.25 }],
  points: [{ id: "W", name: "서쪽 언덕", x: 140, y: 1250 }, { id: "E", name: "동쪽 나루", x: 610, y: 1250 }],
  enemy: [{ id: "E1", type: "shield", n: 260, x: 375, y: 900, ai: { start: 70 } }, { id: "E2", type: "spear", n: 220, x: 230, y: 870, ai: { start: 75 } }, { id: "E3", type: "archer", n: 180, x: 375, y: 760, ai: { start: 70, hold: true } },
    { id: "E4", type: "spear", n: 160, x: 610, y: 980, ai: { trigger: 220 } }, { id: "E5", type: "cavalry", n: 130, x: 140, y: 700, ai: { start: 50, hunt: "archer" } }, { id: "E6", type: "shield", n: 220, x: 375, y: 520, ai: { start: 110 } }, { id: "E7", type: "archer", n: 130, x: 540, y: 470, ai: { start: 110, hold: true } }],
  hq: { x: 375, y: 180 },
  brief: ["거점이 두 개입니다. <b>서쪽 언덕</b>과 <b>동쪽 나루</b>를 잡을 때마다 지원군 300명이 해금됩니다.", "동쪽 나루는 적 창병 160명이 지킵니다. 서쪽은 비어 있지만 50초에 적 기병이 내려옵니다.", "70초에 적 중앙 본대, 110초에 2진이 옵니다. 중앙에서 버틸지, 측면으로 돌아 포위할지 고르세요."] };
// 1만 지휘 시험: 양쪽 5,000명, 아군은 사람이 지휘 (군단 5개 · 부대 최대 400명)
SCN.C10 = (() => { const al = [], en = [], T = ["shield", "spear", "archer", "spear", "cavalry"], X = [375, 170, 375, 580, 660], Y = [1900, 1960, 2080, 1960, 1900];
  const ROW = [0, 1, 3, 2, 4]; // 군단별 줄: 방패 앞, 창 2줄, 궁, 기병 뒤 (G1.2: 군단끼리 겹치지 않게 줄 배치)
  for (let c = 0; c < 5; c++) for (let k = 0; k < 3; k++) { const n = c === 4 ? 250 : 350; al.push({ id: "A" + (c * 3 + k + 1), corps: (c + 1) + "군", type: T[c], n, x: 150 + k * 225, y: 1450 + ROW[c] * 235 }); }
  const ET = ["shield", "spear", "spear", "archer", "cavalry", "shield", "spear", "archer", "cavalry", "shield", "spear", "archer", "spear", "shield"], EX = [375, 180, 570, 375, 100, 260, 490, 260, 650, 375, 180, 490, 570, 375], EY = [900, 860, 860, 700, 760, 600, 600, 520, 760, 560, 640, 520, 640, 440];
  let left = 5000; ET.forEach((t, k) => { const n = k === ET.length - 1 ? left : 357; left -= n; en.push({ id: "E" + (k + 1), type: t, n, x: EX[k], y: EY[k], ai: { start: 20 + (k % 3) * 4, hunt: t === "cavalry" ? "archer" : undefined } }); });
  return { name: "1만 지휘 시험", rank: "만인장", limit: 99999, time: 300, desc: "아군 5,000 (군단 5개) vs 적 5,000. 대규모 전투 중 군단 선택·이동·전술이 편한지 확인.", FH: 2600, ally: al, reserve: 0, enemy: en, point: { x: 375, y: 1500 }, hq: { x: 375, y: 200 },
    brief: ["군단 5개를 지휘하는 시험입니다.", "「전군」 또는 아래 칸 <b>길게 누르기</b>로 여러 군단을 골라 깃발을 끌면 함께 움직입니다.", "「전체 지도」 버튼으로 전장 전체를 보고, 「느리게」로 천천히 지휘해 보세요."] }; })();
// 전술 비교 실험 (같은 시드, 명령 유무만 다름)
const EXP = [
  { id: "X1", name: "기병 돌격을 창병이 받기", q: "창병이 가만히 있을 때 vs 「방어」", FH: 1200,
    ally: [{ id: "A1", type: "spear", n: 120, x: 375, y: 800 }], enemy: [{ id: "E1", type: "cavalry", n: 110, x: 375, y: 300, ai: { start: 1, charge: true } }],
    script: [{ t: 0.5, sq: "A1", o: "defend" }] },
  { id: "X2", name: "두 부대로 포위", q: "정면으로 같이 밀 때 vs 「포위」", FH: 1300,
    ally: [{ id: "A1", type: "spear", n: 110, x: 290, y: 950 }, { id: "A2", type: "shield", n: 110, x: 460, y: 950 }], enemy: [{ id: "E1", type: "shield", n: 260, x: 375, y: 520, ai: { hold: true, holdPos: true } }],
    base: [{ t: 0.5, sq: "A1", o: "move", tx: 330, ty: 560 }, { t: 0.5, sq: "A2", o: "move", tx: 420, ty: 560 }],
    script: [{ t: 0.5, sq: "A1", o: "flank", target: "E1", partner: "A2" }] },
  { id: "X3", name: "좁은 통로에서 막기", q: "통로 밖 평지로 나가 싸울 때 vs 통로 안에 들어가 「방어」", FH: 1700, walls: [[0, 760, 300, 120], [450, 760, 300, 120]],
    ally: [{ id: "A1", type: "shield", n: 120, x: 375, y: 1000 }, { id: "A2", type: "spear", n: 90, x: 375, y: 1060 }], enemy: [{ id: "E1", type: "spear", n: 130, x: 300, y: 380, ai: { start: 1 } }, { id: "E2", type: "shield", n: 100, x: 450, y: 380, ai: { start: 1 } }],
    base: [{ t: 0.5, sq: "A1", o: "move", tx: 375, ty: 560 }, { t: 0.5, sq: "A2", o: "move", tx: 375, ty: 620 }],
    script: [{ t: 0.5, sq: "A1", o: "move", tx: 375, ty: 835 }, { t: 0.6, sq: "A2", o: "move", tx: 375, ty: 905 }, { t: 9, sq: "A1", o: "defend" }, { t: 10, sq: "A2", o: "defend" }] },
  { id: "X4", name: "반대 상황: 궁병 앞에서 버티기", q: "「방어」로 버틸 때 vs 「돌격」으로 궁병 덮치기", FH: 1200,
    ally: [{ id: "A1", type: "shield", n: 120, x: 375, y: 690 }], enemy: [{ id: "E1", type: "archer", n: 160, x: 375, y: 520, ai: { hold: true, holdPos: true } }],
    base: [{ t: 0.5, sq: "A1", o: "defend" }],
    script: [{ t: 0.5, sq: "A1", o: "charge", tx: 375, ty: 520 }] },
];
