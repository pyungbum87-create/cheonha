// =====================================================================
// 삼국지 천하대결 · 실시간 일기토 판 (2026-12-06)
// 전략 화면(난세2)의 일기토를 천군 전투 그대로(같은 엔진·같은 그림) 두 장수만 겨루게 조립한다.
//  - 결투장: 보이지 않는 벽(사각) 안에 두 장수. 양쪽 병사는 벽 밖에 둘러서서 구경만 한다(멀리 세워 싸움에 끼지 않음).
//  - 적장: 기존 적장 AI(평타 + 예고 뒤 내려찍기) + 무력에 따라 고른 공용 기술 하나(모양만 빌림, 이름은 적장 이름).
//  - 끝: 적장 쓰러뜨림 = 승 / 내 장수 쓰러짐 = 패 / 60초 = 무승부. 결과는 남은 체력 비율과 함께 전략 화면의 기존 일기토 정산으로.
// 수치는 상담 권장값(추정). 실제 손맛은 사장님 폰 확인 뒤 조정.
// =====================================================================
/* 일기토 적장 기술 고르기 (2026-12-06 사장님 "용맹·지략 등 특출난 상대는 기술이 달라야")
   - 이름난 장수는 전용 기술(모양은 공용 기술을 빌리고 이름·위력만 다름)
   - 그 밖은 가장 높은 능력치로 갈래: 무력형(근접 강타), 지략형(화살비·독연·불길·매복), 통솔형(철벽·호령)
   - 기술 수: 가장 높은 능력치 75 미만 1개, 75~89 2개, 90 이상 3개 (상담: 무력이 높을수록 기술 수·연계가 늘어남)
   - 지략이 높을수록 기술을 더 자주 씀(재사용 대기 × (1.2 − 지력/330)), 활을 쓰는 장수는 연환시를 먼저 */
class DuelSkills {
  static TPL = { line: { cd: 10, dmg: 12, len: 170, tier: 2 }, quake: { cd: 11, dmg: 11, r: 75, tier: 2, knock: 140 }, spin: { cd: 12, dmg: 9, r: 42, tier: 2 }, back: { cd: 10, dmg: 11, len: 160, tier: 2 },
    fan: { cd: 11, dmg: 12, len: 200, tier: 3 }, swords: { cd: 13, dmg: 12, r: 42, tier: 4 }, roar: { cd: 13, dmg: 8, r: 100, tier: 2 }, hunt: { cd: 12, dmg: 10, len: 120, tier: 2 }, volley: { cd: 11, dmg: 7, r: 38, tier: 2 },
    venom: { cd: 12, dmg: 9, len: 130, tier: 2 }, ripple: { cd: 13, dmg: 11, r: 55, tier: 3 }, triple: { cd: 10, dmg: 9, r: 30, tier: 2 }, frenzy: { cd: 14, tier: 2 }, wall: { cd: 15, tier: 1 } };
  static FAMOUS = {
    lvbu: [["무쌍난무", "swords"], ["적토 돌파", "back"], ["패왕의 포효", "roar"]], guanyu: [["청룡언월 · 일도양단", "line"], ["오관참장", "fan"], ["관공의 노기", "frenzy"]],
    zhangfei: [["장판교의 포효", "roar"], ["장팔사모 난격", "spin"], ["만인지적", "frenzy"]], zhaoyun: [["칠진칠출", "hunt"], ["백룡창", "line"], ["단기 돌파", "back"]],
    machao: [["서량철기", "back"], ["금마초 돌격", "hunt"], ["복수의 창", "fan"]], huangzhong: [["백보천양", "volley"], ["노익장", "frenzy"], ["정군산 일격", "line"]],
    xuchu: [["호치의 괴력", "quake"], ["나체 돌격", "frenzy"]], dianwei: [["쌍철극 회선", "spin"], ["악래의 분노", "frenzy"]], zhangliao: [["소요진 돌격", "hunt"], ["요래요래", "roar"], ["합비의 창", "fan"]],
    ganning: [["금범적 습격", "hunt"], ["백기 야습", "back"]], taishici: [["쌍극 연격", "triple"], ["신의의 궁술", "volley"]], xiahoudun: [["발시담목", "frenzy"], ["맹장의 일격", "line"]],
    sunce: [["소패왕 돌격", "back"], ["강동의 포효", "roar"], ["패왕창", "fan"]], yanliang: [["하북의 창", "line"], ["백마 돌격", "back"]], wenchou: [["하북의 칼", "spin"], ["연환 강격", "triple"]],
    huaxiong: [["사수관 내려찍기", "quake"], ["서량 맹장", "frenzy"]], zhugeliang: [["팔진도", "ripple"], ["동남풍 화공", "volley"], ["공성계", "wall"]], zhouyu: [["적벽의 불길", "ripple"], ["연환계", "venom"]],
    simayi: [["매복 연격", "hunt"], ["독연", "venom"], ["목우유마의 진", "wall"]], cao: [["간웅의 호령", "roar"], ["의천검", "line"], ["호표기 돌격", "back"]], liubei: [["쌍고검", "spin"], ["인덕의 함성", "roar"]],
  };
  /* 장수별 기술 색 (상담: 관우 녹색, 장비 자색, 조운 청백, 여포 적흑, 제갈량·황충 금빛…). 그 밖은 갈래 색 */
  static COL = { guanyu: [0.3, 1, 0.45], zhangfei: [0.72, 0.35, 1], zhaoyun: [0.75, 0.9, 1], lvbu: [1, 0.12, 0.12], zhugeliang: [1, 0.85, 0.35], huangzhong: [1, 0.8, 0.3], zhouyu: [1, 0.5, 0.15], simayi: [0.55, 0.3, 1], cao: [0.4, 0.6, 1], machao: [0.85, 0.95, 1], sunce: [1, 0.45, 0.2], liubei: [0.4, 0.9, 0.6] };
  static KIND_COL = { might: [1, 0.25, 0.15], wit: [0.65, 0.4, 1], lead: [0.45, 0.7, 1] };
  static MIGHT = [["강격", "line"], ["내려찍기", "quake"], ["회선참", "spin"], ["왕복참", "back"], ["삼연창", "fan"], ["천검 강림", "swords"]];
  static WIT = [["화살비", "volley"], ["독연", "venom"], ["화계 · 불길 고리", "ripple"], ["매복 연격", "hunt"]];
  static LEAD = [["철벽", "wall"], ["호령", "roar"], ["진격 내려찍기", "quake"]];
  /* g = { gid, m, i, l, wpn } → { list: [[이름, 모양]], cdMul } */
  static pick(g) {
    const m = g.m || 60, i = g.i || 50, l = g.l || 50, top = Math.max(m, i, l), n = top >= 90 ? 3 : top >= 75 ? 2 : 1;
    let list = DuelSkills.FAMOUS[g.gid];
    if (!list) { const pool = m >= i && m >= l ? DuelSkills.MIGHT : i >= l ? DuelSkills.WIT : DuelSkills.LEAD, st = pool === DuelSkills.MIGHT ? (m >= 95 ? 3 : m >= 85 ? 2 : m >= 70 ? 1 : 0) : i >= 90 && pool === DuelSkills.WIT ? 1 : 0;
      list = pool.slice(st, st + n); if (list.length < n) list = list.concat(pool.slice(0, n - list.length)); }
    if (DuelSkills.BOW.has(g.wpn) && !list.some(x => x[1] === "volley")) list = [["연환시", "volley"], ...list].slice(0, Math.max(1, n));
    const kind = m >= i && m >= l ? "might" : i >= l ? "wit" : "lead";
    return { list: list.slice(0, Math.max(n, DuelSkills.FAMOUS[g.gid] ? 2 : 1)), cdMul: +(1.2 - i / 330).toFixed(3), col: DuelSkills.COL[g.gid] || DuelSkills.KIND_COL[kind] };
  }
  /* 적 기술 표(ESK)에 이 적장 기술을 등록하고 키 목록을 돌려준다 (위력은 무력에 비례) */
  static register(g, tag = "") { const P = DuelSkills.pick(g), k = 0.6 + (g.m || 60) / 250;
    const keys = P.list.map(([n, kind], j) => { const key = `${tag}D${j}:${n}`, T = DuelSkills.TPL[kind]; ESK[key] = Object.assign({ n, k: kind, col: P.col }, T, T.dmg ? { dmg: +(T.dmg * k).toFixed(1) } : {}); return key; });
    return { keys, names: P.list.map(x => x[0]), cdMul: P.cdMul, col: P.col }; }
}
DuelSkills.BOW = new Set(["gung"]);

class DuelStage {
  /* 결투장 (월드 좌표): 안쪽 x0~x1, y0~y1. 벽 두께 30 */
  static A = { x0: 245, x1: 505, y0: 650, y1: 870, cx: 375, cy: 760 };
  static walls() { const A = DuelStage.A, t = 30, w = A.x1 - A.x0 + 2 * t, h = A.y1 - A.y0;
    return [[A.x0 - t, A.y0 - t, w, t, "ring"], [A.x0 - t, A.y1, w, t, "ring"], [A.x0 - t, A.y0, t, h, "ring"], [A.x1, A.y0, t, h, "ring"]]; }
  /* 구경꾼: 적은 위쪽, 아군은 아래쪽 (결투장 가장자리에서 85 넘게 떨어져 싸움에 끼지 않음) */
  static crowd(side) { const y = side ? DuelStage.A.y0 - 105 : DuelStage.A.y1 + 105, L = [];
    for (const [k, x] of [[1, 270], [2, 375], [3, 480]]) L.push({ id: (side ? "적 관중" : "아군 관중") + k, type: k === 2 ? "shield" : "spear", n: 12, x, y, ai: { holdPos: true }, npc: side ? undefined : true, watch: true });
    return L; }
  static build(q) {
    const A = DuelStage.A, g = q.my.general || { name: q.my.name, m: 70 }, fg = q.foe.general || { name: q.foe.name, m: 60 }, fm = fg.m || 60;
    const T = { ch: 4, cap: 334, dm: 1, n3: true, ext: true, duel: true, bio: "field2", FH: 1500, camMin: 2.9, name: q.title || "일기토", hills: [], reward: { food: 0, say: "" },
      walls: DuelStage.walls(), arena: { x: A.cx, y: A.cy, rx: (A.x1 - A.x0) / 2 + 8, ry: (A.y1 - A.y0) / 2 + 8 },
      defOver: { hero: { x: A.cx, y: A.y1 - 40 }, aloneMul: 1, heroDownOk: false, time: 60, duel: true, arena: null, forms: [] },
      objectives: [{ type: "killBoss", why: `적장 ${jo(fg.name, "을/를")} 쓰러뜨렸다` }] };
    T.defOver.arena = T.arena; T.defOver.ports = Object.assign(ExtBattle.ports(q), { helpers: [] });
    /* 적장: 체력·공격은 상담 변환식(무력 70 = 1배). 기본값은 결투가 20~40초에 끝나도록 잡은 시험값 */
    const sk = DuelSkills.register(Object.assign({}, fg, { m: fm }));
    const boss = { id: fg.name, label: fg.name, eskKey: sk.keys[0], eskKeys: sk.keys, eskCdMul: sk.cdMul, skin: ExtBattle.look(fg, q.foe.unit) || { cav: "gwi", bow: "gmuk" }[q.foe.unit] || "gcheol", bsk: { cav: "gwi", bow: "gmuk" }[q.foe.unit] || "gcheol", type: "spear", n: 1, x: A.cx, y: A.y0 + 40, big: 1,
      ai: { start: 0, hunt: "hero" }, boss: { name: fg.name, hp: Math.round(DuelStage.BOSS_HP * StatMap.heroHp(fm) * (q.foe.hp ?? 100) / 100), dmg: +(DuelStage.BOSS_DMG * StatMap.heroDmg(fm)).toFixed(2), shock: 30, escape: true } };
    const crowd = DuelStage.crowd(1);
    T.enemy = () => JSON.parse(JSON.stringify([boss, ...crowd]));
    T.post = d => { d.ally = DuelStage.crowd(0); }; /* 내 병사는 모두 구경꾼 (명령할 수 없음) */
    T.events = [{ type: "look", when: { t: 0.2 }, x: A.cx, y: A.cy, hold: 900 }, { type: "say", when: { t: 0.4 }, say: `일기토! ${g.name} 대 ${fg.name}` }];
    T.intro = [`${g.name} 무력 ${g.m} 대 ${fg.name} 무력 ${fm}`, `${fg.name}의 기술 · ${sk.names.join(" · ")}`, "60초 안에 적장을 쓰러뜨려라", "적장에게 다가가면 자동으로 벤다 · 붉은 표시가 뜨면 피하고 바로 반격"];
    return T;
  }
  /* 두 장수는 결투장 안에만 (기술 밀쳐내기가 벽을 뚫고 나가던 것: 2026-12-06 검수) */
  static keep(W) { const A = DuelStage.A, m = 10, B = W.squads.find(S => S.boss), ids = [W.heroI, ...(B ? B.members : [])];
    for (const i of ids) { if (i === undefined || !W.alive[i]) continue; const x = Math.min(A.x1 - m, Math.max(A.x0 + m, W.x[i])), y = Math.min(A.y1 - m, Math.max(A.y0 + m, W.y[i])); if (x !== W.x[i] || y !== W.y[i]) { W.x[i] = x; W.y[i] = y; W.kx[i] = 0; W.ky[i] = 0; } } }
  /* 첫 틱: 전략 화면에서 이미 깎인 체력(화살 등) 반영, 무쌍 반쯤 채워 한 판에 1~2번 */
  static init(W, q) { FieldKind.init(W, q); { const B = W.squads.find(S => S.boss); if (B) B.eskT = 4; } /* 첫 기술은 4초 뒤부터 (시작하자마자 맞던 것) */ const h = W.heroI; if (h !== undefined && q.my.hp !== undefined) W.hp[h] *= Math.max(0.2, q.my.hp / 100); W.musou = 50; W.dodgeBox = DuelStage.A; /* 회피가 울타리 밖을 겨누면 옆으로 */ }
  /* 결과: 승·패·무 + 남은 체력 비율 */
  static title(res) { return { win: "승 리", lose: "패 배", draw: "무승부", fled: "물러남" }[res.out]; }
  static table(W, q, res) { const pc = v => Math.round(v * 100) + "%", B = W.squads.find(S => S.side === 1 && S.boss);
    return `<tr><td>${ExtBattle.clean((q.my.general || {}).name || "내 장수")}</td><td class="n">체력 ${pc(res.myHpR)}</td></tr><tr><td>${ExtBattle.clean(B ? B.label : "적장")}</td><td class="n">체력 ${pc(res.foeHpR)}</td></tr><tr><td>걸린 시간</td><td class="n">${Math.round(res.t)}초</td></tr>`; }
  static result(W, q) {
    const B = W.squads.find(S => S.side === 1 && S.boss), h = W.heroI, r = W.result || {};
    const H0 = W.hpStart || [1, 1], bm = B ? B.members[0] : undefined, foeHpR = !B || B.bossDown || bm === undefined ? 0 : Math.min(1, Math.max(0, W.hp[bm] / H0[1]));
    const myHpR = h === undefined || !W.alive[h] || W.die[h] > 0 ? 0 : Math.min(1, Math.max(0, W.hp[h] / H0[0]));
    const out = r.win ? "win" : W.fled ? "fled" : myHpR <= 0 ? "lose" : "draw";
    return { battleId: q.battleId, kind: "duel", out, win: out === "win", why: { draw: "60초 안에 승부를 가리지 못했다", fled: "말머리를 돌려 진으로 돌아왔다" }[out] || r.why || "", myHpR: +(myHpR * (q.my.hp ?? 100) / 100).toFixed(3), foeHpR: +(foeHpR * (q.foe.hp ?? 100) / 100).toFixed(3), t: r.t || 0 };
  }
}
DuelStage.BOSS_HP = 60;  /* × 창병 체력(10) */
DuelStage.BOSS_DMG = 4.2; /* × 창병 공격 */
