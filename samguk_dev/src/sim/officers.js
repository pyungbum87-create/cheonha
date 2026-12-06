// =====================================================================
// 부장 (적 정예 지휘관) — 기존 적 그림에 색·크기·이름표·금색 고리만 더한다 (새 그림 없음)
//  - 살아 있는 동안 소속 부대(host)를 강하게 하고, 쓰러지면 그 부대 강화가 풀리고 사기가 꺾인다(참수).
//  - 선택 목표: 안 베어도 이길 수 있다. 판별 "첫 승리"에서 벤 부장만 현상금(군량)을 준다.
//  - 효과 종류(atk·guard·spd)는 OfficerEffect 하위 클래스로 나눠 다형성으로 적용/해제한다.
// 스펙: design/officers_ads_gpt5.md (GPT #통합5 + 베파 검증)
// =====================================================================
class OfficerEffect {
  constructor(v) { if (new.target === OfficerEffect) throw new Error("OfficerEffect는 추상 클래스입니다"); this.v = v; }
  apply(H) { throw new Error(this.constructor.name + ".apply()를 구현해야 합니다"); }
  remove(H) { throw new Error(this.constructor.name + ".remove()를 구현해야 합니다"); }
}
class AttackAura extends OfficerEffect { apply(H) { H.offAtk = 1 + this.v; } remove(H) { H.offAtk = 1; } }
class GuardAura extends OfficerEffect { apply(H) { H.offGuard = 1 - this.v; } remove(H) { H.offGuard = 1; } }
class SpeedAura extends OfficerEffect { apply(H) { H.spdMul = (H.spdMul || 1) * (1 + this.v); } remove(H) { H.spdMul = (H.spdMul || 1) / (1 + this.v); } }
const OFFICER_EFFECTS = { atk: AttackAura, guard: GuardAura, spd: SpeedAura };
// 부장 명단 (base = 어떤 적 위에 세우나: skin 이름 또는 병종)
const OFFICERS = {
  적구: { base: "thug", tint: [1.25, 0.55, 0.5], scale: 1.15, eff: ["atk", 0.08], hp: 6, atk: 1.5, bounty: 15 },
  독아: { base: "bandit", tint: [0.55, 0.55, 0.6], scale: 1.15, eff: ["spd", 0.10], hp: 7, atk: 1.6, bounty: 20 },
  거암: { base: "brute", tint: [1.2, 0.95, 0.6], scale: 1.2, eff: ["guard", 0.10], hp: 9, atk: 1.5, bounty: 25 },
  청각: { base: "spear", tint: [1.35, 1.15, 0.55], scale: 1.2, eff: ["atk", 0.10], hp: 8, atk: 1.7, bounty: 30 },
  철문: { base: "shield", tint: [0.5, 0.5, 0.55], scale: 1.3, eff: ["guard", 0.15], hp: 12, atk: 1.5, bounty: 40 },
  비우: { base: "archer", tint: [1.1, 0.7, 1.3], scale: 1.15, eff: ["atk", 0.12], hp: 6, atk: 1.8, bounty: 35 },
  질풍: { base: "cavalry", tint: [1.3, 1.3, 1.35], scale: 1.2, eff: ["spd", 0.15], hp: 10, atk: 2.0, bounty: 50 },
  혈창: { base: "spear", tint: [1.35, 0.5, 0.45], scale: 1.25, eff: ["atk", 0.12], hp: 12, atk: 1.9, bounty: 60 },
};
/** 판의 적 목록에 부장을 세운다 (기반 그림과 같은 적 부대 옆). 맞는 부대가 없으면 그 부장은 건너뛴다. */
function placeOfficers(enemy, names) {
  const used = new Set();
  for (const nm of names || []) { const O = OFFICERS[nm]; if (!O) continue;
    const k = enemy.findIndex((e, i) => !used.has(i) && !e.boss && !e.officer && (e.n > 1 || e.skin === "brute") && (e.skin === O.base || (!e.skin && e.type === O.base)));
    if (k < 0) continue; used.add(k); const H = enemy[k]; H.id = H.id || "H" + k + "_" + nm;
    enemy.push({ id: nm, type: H.type, skin: H.skin, n: 1, x: H.x, y: H.y - 24, ai: H.ai ? JSON.parse(JSON.stringify(H.ai)) : undefined, hpMul: O.hp * Math.min(H.hpMul || 1, 1), dmgMul: O.atk * Math.min(H.dmgMul || 1, 1), // 배수는 일반 병사 기준 (덩치처럼 원래 센 적 위에 또 곱하지 않음) label: "부장 " + nm,
      officer: { name: nm, host: H.id, tint: O.tint, scale: O.scale, eff: O.eff, bounty: O.bounty } }); }
  return enemy;
}
/** 0.5초마다: 살아 있는 부장은 소속 부대를 강화, 쓰러진 부장은 강화 해제 + 사기 -30 (한 번만) */
function officerTick(W) {
  if (W.tick % 15 !== 0) return;
  for (const S of W.squads) { const o = S.officer; if (!o) continue; const H = W.squads.find(q => q.name === o.host); if (!H) continue;
    if (!S.offFx) S.offFx = new OFFICER_EFFECTS[o.eff[0]](o.eff[1]);
    if (S.alive && !S.offOn) { S.offOn = true; S.offFx.apply(H); }
    else if (!S.alive && !S.offDone) { S.offDone = true; if (S.offOn) S.offFx.remove(H); S.offOn = false; addMorale(W, H, -30, "부장 전사");
      (W.officersDown || (W.officersDown = [])).push(o.name); W.fxq.push({ k: "banner", text: `부장 ${jo(o.name, "을/를")} 베었다! 적 부대가 흔들린다` }); } }
}
