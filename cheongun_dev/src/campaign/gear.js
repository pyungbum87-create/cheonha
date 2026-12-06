// =====================================================================
// 천군 · 장비 (2026-12-06 사장님 "장비를 얻어서 더 강해지게" — 천군만의 이름. 삼국지 이름은 쓰지 않는다)
// 칸 3개: 무기(내 장수 공격·무쌍) · 갑옷(내 장수가 받는 피해) · 군기(병사 공격)
// 얻기: 진영 대장간(군량) · 적장을 처음 쓰러뜨린 판의 전리품. 칸마다 가장 좋은 것을 저절로 낀다.
// 저장: JP.gear = [장비 키], JP.eq = { weapon, armor, banner }
// =====================================================================
/** 장비 표: 키 → { n 이름, s 칸, p 점수, cost 군량(대장간), ch 열리는 장, drop 전리품 전용 } */
const JGEAR = {
  w_iron:   { n: "단련 철도", s: "weapon", p: 1, cost: 120, ch: 0 },
  w_black:  { n: "흑철 장창", s: "weapon", p: 2, cost: 900, ch: 1 },
  w_wolf:   { n: "흑랑의 이빨창", s: "weapon", p: 3, drop: true },
  w_sky:    { n: "천극 파진도", s: "weapon", p: 4, drop: true },
  a_cloth:  { n: "누빈 무명갑", s: "armor", p: 1, cost: 100, ch: 0 },
  a_leather:{ n: "가죽 찰갑", s: "armor", p: 2, cost: 700, ch: 1 },
  a_bear:   { n: "흑곰 가죽 갑옷", s: "armor", p: 2, drop: true },
  a_scale:  { n: "철악의 흑철 비늘갑", s: "armor", p: 3, drop: true },
  b_copy:   { n: "낡은 군략 두루마리", s: "banner", p: 1, cost: 1600, ch: 2 },
  b_north:  { n: "북방 수호 군기", s: "banner", p: 2, cost: 7000, ch: 3 },
  b_muk:    { n: "묵진산의 흑운기", s: "banner", p: 3, drop: true }
};
/** 적장을 처음 쓰러뜨린 판 → 전리품 (판 번호) */
const JGEAR_DROP = { 2: "a_bear", 15: "w_wolf", 25: "a_scale", 38: "b_muk", 48: "w_sky" };
class JArmory {
  static SLOT_N = { weapon: "무기", armor: "갑옷", banner: "군기" };
  /** 점수 1당 효과: 무기 공격 +8%, 갑옷 받는 피해 -7%, 군기 병사 공격 +5% */
  static FX = { weapon: (o, p) => { o.dmg *= 1 + 0.08 * p; }, armor: (o, p) => { o.taken *= 1 - 0.07 * p; }, banner: (o, p) => { o.troop *= 1 + 0.05 * p; } };
  static TXT = { weapon: p => `공격 +${8 * p}%`, armor: p => `받는 피해 -${7 * p}%`, banner: p => `병사 공격 +${5 * p}%` };
  static fix(JP) { JP.gear = JP.gear || []; JP.eq = JP.eq || {}; }
  static score(k) { const g = JGEAR[k]; return g ? g.p + (g.drop ? 0.5 : 0) : 0; } /* 같은 점수면 전리품이 먼저 */
  static refit(JP, slot) { let b = null; for (const k of JP.gear) if (JGEAR[k] && JGEAR[k].s === slot && (!b || JArmory.score(k) > JArmory.score(b))) b = k; JP.eq[slot] = b; }
  static give(JP, k) { JArmory.fix(JP); if (!JGEAR[k] || JP.gear.includes(k)) return false; JP.gear.push(k); JArmory.refit(JP, JGEAR[k].s); return true; }
  static on(JP, k) { return !!(JP.eq && JP.eq[JGEAR[k].s] === k); }
  static fxText(k) { const g = JGEAR[k]; return JArmory.TXT[g.s](g.p); }
  /** 장착한 장비 → 배율 묶음 */
  static mods(JP) { JArmory.fix(JP); const o = { dmg: 1, taken: 1, troop: 1 }; for (const s in JP.eq) { const k = JP.eq[s]; if (k && JGEAR[k]) JArmory.FX[s](o, JGEAR[k].p); } return o; }
  /** 판 데이터에 반영 (jDef 끝에서) */
  static apply(JP, d) { const o = JArmory.mods(JP); if (o.dmg === 1 && o.taken === 1 && o.troop === 1) return;
    d.heroMul = (d.heroMul || 1) * o.dmg; d.heroTaken = (d.heroTaken || CFG.heroTaken) * o.taken;
    for (const a of d.ally || []) if (!a.comp) a.dmgMul = (a.dmgMul || 1) * o.troop;
    const L = ["weapon", "armor", "banner"].filter(s => JP.eq[s]).map(s => `${JGEAR[JP.eq[s]].n}(${JArmory.fxText(JP.eq[s])})`); if (L.length && d.brief) d.brief.push("장비 · " + L.join(" · ")); }
  /** 이긴 판의 전리품 (처음 한 번). 결과 표에 넣을 줄 */
  static drop(JP, stage) { const k = JGEAR_DROP[stage]; if (!k || !JArmory.give(JP, k)) return ""; const on = JArmory.on(JP, k);
    return `<tr><td>전리품 · ${JGEAR[k].n}</td><td class="n">${on ? `장착 (${JArmory.fxText(k)})` : "보관"}</td></tr>`; }
  static forge(JP, k) { const g = JGEAR[k]; if (!g || g.drop || JP.gear.includes(k) || JP.food < g.cost) return false; JP.food -= g.cost; JArmory.give(JP, k); return true; }
  /** 진영 화면의 장비 칸 + 대장간 */
  static campHtml(JP, ch) { JArmory.fix(JP);
    const slot = s => { const k = JP.eq[s]; return `<div class="tr"><div class="ti">${JArmory.SLOT_N[s]}</div><div class="tn"><b>${k ? JGEAR[k].n : "없음"}</b><small>${k ? JArmory.fxText(k) : "대장간에서 만들거나 적장에게서 빼앗는다"}</small></div></div>`; };
    const shop = Object.keys(JGEAR).filter(k => !JGEAR[k].drop && JGEAR[k].ch <= ch && !JP.gear.includes(k) && JArmory.score(k) > JArmory.score(JP.eq[JGEAR[k].s])) /* 지금 낀 것보다 좋은 것만 */.map(k => `<button class="btn tb" data-forge="${k}" ${JP.food < JGEAR[k].cost ? "disabled" : ""}>${JGEAR[k].n}<small>군량 ${JGEAR[k].cost} · ${JArmory.fxText(k)}</small></button>`).join("");
    return `<div class="csec"><div class="ch">장비 <small>칸마다 가장 좋은 것을 저절로 낀다</small></div>${["weapon", "armor", "banner"].map(slot).join("")}${shop ? `<div class="ch" style="margin-top:8px">대장간 <small>군량으로 만든다</small></div><div class="row" style="flex-wrap:wrap">${shop}</div>` : ""}</div>`; }
}
