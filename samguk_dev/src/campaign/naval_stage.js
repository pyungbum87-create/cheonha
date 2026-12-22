// =====================================================================
// 수군전 판 (2026-12-22): 강을 낀 성의 야전·강 싸움을 배 싸움으로. 규칙 = sim/fleet.js, 그림 = render/naval_painter.js
//  - 앞줄 3척 + 뒷줄(기함 가운데). 병력 차이는 배 수(3~7척)로, 통솔·훈련·사기는 야전과 같은 배율로 반영.
//  - 내 장수는 기함에 타고 왼쪽 끌기로 기함을 몬다. 돌격·불화살·방어·후퇴는 지휘 단추.
// =====================================================================
class NavalStage {
  static ZOOM = 1.78; /* 뱃길 셋이 한 화면에 */
  static CREW = { spear: 5, archer: 8 }; static FLAG = { spear: 5, archer: 10 };
  static count(q, mine) { const a = (mine ? q.my : q.foe).troops || 3000, b = (mine ? q.foe : q.my).troops || 3000; return Math.max(3, Math.min(7, Math.round(5 * Math.pow(a / b, 0.4)))); }
  /* 배 자리: 앞줄 가운데 → 양옆 → 뒷줄(가운데 = 기함) → 뒷줄 양옆 */
  static place(n, side, FH) { const front = side ? 560 : FH - 560, back = side ? 330 : FH - 330, L = Fleet.LANES, spots = [[1, 0], [0, 0], [2, 0], [0, 1], [2, 1], [1, 2]], out = [{ lane: 1, x: L[1], y: back, flag: true }];
    for (let k = 0; k < n - 1; k++) { const [ln, row] = spots[k % spots.length]; out.push({ lane: ln, x: L[ln], y: row === 2 ? back + (side ? -190 : 190) : row ? back : front, flag: false }); }
    return out.map((o, k) => Object.assign(o, { side, key: (side ? "e" : "a") + k })); }
  static build(q) {
    const FH = 1560, g = q.my.general || { name: q.my.name, m: 70, l: 70 }, fg = q.foe.general || { name: q.foe.name, m: 60, l: 50 }, na = NavalStage.count(q, true), ne = NavalStage.count(q, false), A = NavalStage.place(na, 0, FH), E = NavalStage.place(ne, 1, FH);
    const men = na * 13 + 2, dm = Math.max(1, Math.round((q.my.troops || 3000) / men)), fl = StatMap.troop(fg.l || 50) * StatMap.train(q.foe.train);
    const T = { ch: 4, cap: 334, dm, enemyCap: 450, n3: true, ext: true, naval: true, noComp: true, bio: "field2", FH, camMin: 1.86, name: q.title || "수군전", hills: [], reward: { food: 0, say: "" }, objectives: [{ type: "fleet" }],
      heroSpd: 1, defOver: { naval: true, fleet: [...A, ...E], ports: ExtBattle.ports(q), forms: [], time: Fleet.SEC + 6, heroDownOk: true, hero: { x: A[0].x, y: A[0].y } } };
    const crew = (o, k, side) => { const C = o.flag ? NavalStage.FLAG : NavalStage.CREW; return ["archer", "spear"].map(t => ({ id: (side ? "적선" : "우리배") + k + t, type: t, n: C[t], x: o.x, y: o.y, ship: o.key, ai: side ? { start: 0, holdPos: true } : undefined, dmgMul: side ? +fl.toFixed(3) : 1, corps: side ? undefined : NavalStage.NAME(k) })); };
    const enemy = E.flatMap((o, k) => crew(o, k, 1));
    if (fg.gid) enemy.push({ id: fg.name, label: fg.name, skin: HeroArt.has(fg.look) ? fg.look : ExtBattle.look(fg, "spear") || "gmuk", bsk: "gmuk", type: "spear", n: 1, x: E[0].x, y: E[0].y, ship: "e0", big: 1, ai: { start: 0, holdPos: true }, boss: { name: fg.name, hp: Math.round((26 + fg.m * 0.5) * GearFx.of(fg).hp), dmg: 1, shock: 10, escape: true } });
    T.enemy = () => JSON.parse(JSON.stringify(enemy)); T.post = d => { d.ally = A.flatMap((o, k) => crew(o, k, 0)); };
    T.events = [{ type: "look", when: { t: 0.2 }, x: 375, y: FH / 2, hold: 1300 }, { type: "say", when: { t: 0.5 }, say: "북을 울려라! 전선은 앞으로!" }];
    T.intro = [`우리 배 ${na}척 대 적선 ${ne}척`, `${g.name} 무력 ${g.m}·통솔 ${g.l}  ·  ${fg.name} 무력 ${fg.m}·통솔 ${fg.l || 50}`, "적 기함을 가라앉히면 승리 · 우리 기함을 지켜라", "왼쪽 끌기 = 기함 몰기 · 지휘 = 돌격(들이받기)·불화살·방어(불 끄기)·후퇴"];
    return T;
  }
  static NAME(k) { return k ? k + "선" : "기함"; }
  /* 아래 군단 칸 = 배 한 척씩 (기함·1선~4선, 더 있으면 마지막 칸에 함께) */
  static init(W, q) { FieldKind.init(W, q); W.corps.length = 0;
    for (const s of W.naval.ships) { if (s.side) continue; let C = W.corps[Math.min(s.id, CFG.maxCorps - 1)]; if (!C) { C = { id: W.corps.length, name: NavalStage.NAME(s.id), type: "archer", squads: [] }; W.corps.push(C); } for (const S of W.squads) if (S.ship === s && !S.hero) { S.corps = C.id; C.squads.push(S.id); } } }
  static result(W, q) { const r = FieldKind.result(W, q), c = s => W.naval.ships.filter(x => x.side === s); r.myLossR *= 0.8; r.foeLossR *= 0.8; /* 물에 빠진 병사 다섯에 하나는 건져 올린다 */ return Object.assign(r, { ships: [c(0).filter(s => !s.sink).length, c(0).length, c(1).filter(s => !s.sink).length, c(1).length] }); }
  static title(res) { return res.win ? "승 리" : "패 배"; }
  static table(W, q, res) { const s = res.ships; return `<tr><td>우리 배</td><td class="n">${s[1]}척 → ${s[0]}척</td></tr><tr><td>적선</td><td class="n">${s[3]}척 → ${s[2]}척</td></tr>` + FieldKind.table(W, q, res); }
}
ExtBattle.KINDS.naval = NavalStage;
