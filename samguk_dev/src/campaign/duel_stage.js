// =====================================================================
// 삼국지 천하대결 · 실시간 일기토 판 (2026-12-06)
// 전략 화면(난세2)의 일기토를 천군 전투 그대로(같은 엔진·같은 그림) 두 장수만 겨루게 조립한다.
//  - 결투장: 보이지 않는 벽(사각) 안에 두 장수. 양쪽 병사는 벽 밖에 둘러서서 구경만 한다(멀리 세워 싸움에 끼지 않음).
//  - 적장: 기존 적장 AI(평타 + 예고 뒤 내려찍기) + 무력에 따라 고른 공용 기술 하나(모양만 빌림, 이름은 적장 이름).
//  - 끝: 적장 쓰러뜨림 = 승 / 내 장수 쓰러짐 = 패 / 60초 = 무승부. 결과는 남은 체력 비율과 함께 전략 화면의 기존 일기토 정산으로.
// 수치는 상담 권장값(추정). 실제 손맛은 사장님 폰 확인 뒤 조정.
// =====================================================================
class DuelStage {
  /* 무력 → 빌려 쓸 기술 (높을수록 예고가 화려하고 위협적, 85 이상은 체력 절반에서 분노) */
  static SKILL = [[95, "위천극"], [85, "묵진산"], [70, "혈창"], [50, "거암"], [0, "청각"]];
  static skillFor(m) { return DuelStage.SKILL.find(r => (m || 0) >= r[0])[1]; }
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
    const boss = { id: fg.name, label: fg.name, eskKey: DuelStage.skillFor(fm), skin: { cav: "gwi", bow: "gmuk" }[q.foe.unit] || "gcheol", type: "spear", n: 1, x: A.cx, y: A.y0 + 40, big: 1,
      ai: { start: 0, hunt: "hero" }, boss: { name: fg.name, hp: Math.round(DuelStage.BOSS_HP * StatMap.heroHp(fm) * (q.foe.hp ?? 100) / 100), dmg: +(DuelStage.BOSS_DMG * StatMap.heroDmg(fm)).toFixed(2), shock: 30, escape: true } };
    const crowd = DuelStage.crowd(1);
    T.enemy = () => JSON.parse(JSON.stringify([boss, ...crowd]));
    T.post = d => { d.ally = DuelStage.crowd(0); }; /* 내 병사는 모두 구경꾼 (명령할 수 없음) */
    T.events = [{ type: "look", when: { t: 0.2 }, x: A.cx, y: A.cy, hold: 900 }, { type: "say", when: { t: 0.4 }, say: `일기토! ${g.name} 대 ${fg.name}` }];
    T.intro = [`${g.name} 무력 ${g.m} 대 ${fg.name} 무력 ${fm}`, "60초 안에 적장을 쓰러뜨려라", "적장에게 다가가면 자동으로 벤다 · 붉은 표시가 뜨면 피하고 바로 반격"];
    return T;
  }
  /* 첫 틱: 전략 화면에서 이미 깎인 체력(화살 등) 반영, 무쌍 반쯤 채워 한 판에 1~2번 */
  static init(W, q) { FieldKind.init(W, q); const h = W.heroI; if (h !== undefined && q.my.hp !== undefined) W.hp[h] *= Math.max(0.2, q.my.hp / 100); W.musou = 50; }
  /* 결과: 승·패·무 + 남은 체력 비율 */
  static title(res) { return { win: "승 리", lose: "패 배", draw: "무승부" }[res.out]; }
  static table(W, q, res) { const pc = v => Math.round(v * 100) + "%", B = W.squads.find(S => S.side === 1 && S.boss);
    return `<tr><td>${ExtBattle.clean((q.my.general || {}).name || "내 장수")}</td><td class="n">체력 ${pc(res.myHpR)}</td></tr><tr><td>${ExtBattle.clean(B ? B.label : "적장")}</td><td class="n">체력 ${pc(res.foeHpR)}</td></tr><tr><td>걸린 시간</td><td class="n">${Math.round(res.t)}초</td></tr>`; }
  static result(W, q) {
    const B = W.squads.find(S => S.side === 1 && S.boss), h = W.heroI, r = W.result || {};
    const H0 = W.hpStart || [1, 1], bm = B ? B.members[0] : undefined, foeHpR = !B || B.bossDown || bm === undefined ? 0 : Math.min(1, Math.max(0, W.hp[bm] / H0[1]));
    const myHpR = h === undefined || !W.alive[h] || W.die[h] > 0 ? 0 : Math.min(1, Math.max(0, W.hp[h] / H0[0]));
    const out = r.win ? "win" : myHpR <= 0 ? "lose" : "draw";
    return { battleId: q.battleId, kind: "duel", out, win: out === "win", why: out === "draw" ? "60초 안에 승부를 가리지 못했다" : r.why || "", myHpR: +(myHpR * (q.my.hp ?? 100) / 100).toFixed(3), foeHpR: +(foeHpR * (q.foe.hp ?? 100) / 100).toFixed(3), t: r.t || 0 };
  }
}
DuelStage.BOSS_HP = 60;  /* × 창병 체력(10) */
DuelStage.BOSS_DMG = 4.2; /* × 창병 공격 */
