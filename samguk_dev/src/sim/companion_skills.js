// =====================================================================
// 장수 스킬 자동 발동 (여정) — 버튼 없이 조건이 맞으면 스스로 쓴다
//  - CompanionSkill: 공통 틀(추상). 하위 클래스는 ready()만 구현(다형성).
//  - 실제 효과(피해 증감·사기)는 기존 장군 효과(g2Activate)를 그대로 쓴다. 재사용 60초.
//  - 장수가 쓰러져 있으면 쓰지 않는다.
// =====================================================================
class CompanionSkill {
  constructor(g) { if (new.target === CompanionSkill) throw new Error("CompanionSkill은 추상 클래스입니다"); this.k = g.k; this.owner = g.owner; }
  /** 지금 쓸 상황인지. 하위 클래스가 반드시 구현. */
  ready(W) { throw new Error(this.constructor.name + ".ready()를 구현해야 합니다"); }
  alive(W) { return W.squads.some(S => S.compRef && S.compRef.name === this.owner && S.alive); }
  update(W) { if ((W.g2cd[this.k] || 0) > W.t || !this.alive(W) || !this.ready(W)) return; g2Activate(W, this.k); const C = W.squads.find(S => S.compRef && S.compRef.name === this.owner); W.fxq.push({ k: "banner", text: `${(C && C.compRef.disp) || this.owner} · ${GEN2.INFO[this.k].act}` }); }
}
class VanguardCharge extends CompanionSkill { // 강철운: 20명 이상이 돌격해 적과 맞붙기 직전
  ready(W) { for (const S of W.squads) { if (S.side || !S.charging || S.alive < 20) continue;
      for (const E of W.squads) if (E.side === 1 && E.alive && Math.hypot(E.cx - S.cx, E.cy - S.cy) < 70) return true; } return false; }
}
class ShieldWall extends CompanionSkill { // 한태산: 20명 이상 싸우는 중, 최근 3초 동안 아군 전체 체력의 8% 넘게 잃음
  ready(W) { let eng = 0; for (const S of W.squads) if (!S.side && S.alive && S.engaged) eng += S.alive; if (eng < 20) return false;
    const H = W.hpHist; return H && H.length >= 2 && (H[0].hp - H[H.length - 1].hp) >= 0.08 * H[0].max; }
}
class Rally extends CompanionSkill { // 진무현 등: 아군 사기가 많이 떨어지면
  ready(W) { let s = 0, n = 0; for (const S of W.squads) if (!S.side && S.alive && !S.hero) { s += S.morale; n++; } return n > 0 && s / n < 45; }
}
const SKILL_FOR = { gang: VanguardCharge, han: ShieldWall, jin: Rally, baek: Rally, yun: VanguardCharge };
function allyHpSample(W) { let hp = 0, max = 0; for (let i = 0; i < W.hi; i++) if (!W.side[i] && W.alive[i] && W.die[i] <= 0) { hp += Math.max(0, W.hp[i]); max += CFG.units[TYPES[W.type[i]]].hp; } return { t: W.t, hp, max }; }
function runCompanionSkills(W) {
  if (!W.def.journey || !W.g2gen) return;
  if (!W.cskills) W.cskills = W.g2gen.filter(g => SKILL_FOR[g.k] && g.owner).map(g => new SKILL_FOR[g.k](g));
  if (W.cskills.some(s => s instanceof ShieldWall) && W.tick % 15 === 0) { const H = W.hpHist || (W.hpHist = []); H.push(allyHpSample(W)); while (H.length && W.t - H[0].t > 3) H.shift(); }
  for (const s of W.cskills) s.update(W);
}
