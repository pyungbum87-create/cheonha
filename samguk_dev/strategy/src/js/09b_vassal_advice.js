/* ---------------- 2026-12-22 속국·병합 진언 ----------------
   속국·병합은 싸우지 않고 땅을 넓히는 가장 빠른 길인데 전선·부족 창 안에 숨어 있어 모르고 지나치기 쉬웠다 → 평정에서 신하가 직접 권하고 바로 실행하게 한다.
   받아들일 가능성 50% 이상일 때만 권하고, 조공·한 해 뒤 병합·등 돌릴 위험도 함께 알린다. */
class VassalAdvice {
  static MIN = .5;
  /** 국경을 맞댔고, 속국이 아니고, 반년 대기가 끝난 세력 가운데 가장 가능성 높은 곳 */
  static target(){
    const vs = G.vassals || {}, cd = G.vasCd || {};
    return [...new Set(citiesOf(G.pfac).flatMap(c => c.adj.map(a => city(a).owner)))]
      .filter(f => f && f!==G.pfac && fac(f) && fac(f).alive && !vs[f] && (cd[f]||0) <= mi())
      .map(f => [f, vasChance(f)]).filter(x => x[1] >= VassalAdvice.MIN)
      .sort((a, b) => b[1]*citiesOf(b[0]).length - a[1]*citiesOf(a[0]).length)[0] || null;
  }
  /** 병합을 권할 수 있는 속국 (한 해가 지남) */
  static ripe(){ return Object.keys(G.vassals || {}).filter(f => fac(f) && fac(f).alive && G.vassals[f].m >= 12).sort((a, b) => G.vassals[b].m - G.vassals[a].m)[0] || null; }
  /** 평정 진언 목록에 더할 것 [무게, 대사, 선택지] */
  static props(who){
    if (!who || G.role!=='ruler') return [];
    const out = [], off = G.ap <= 0, r = VassalAdvice.ripe(), t = VassalAdvice.target();
    if (r) out.push([2.6, [who.id, `속국 ${J(facName(r),'이')} 우리를 섬긴 지 ${G.vassals[r].m}달입니다. 이제 땅을 합치자고 권할 때입니다. 장수 가운데 떠나는 이도 있을 것입니다.`], { t:`${who.n}: ${facName(r)} 병합 권고`, sub:`성 ${citiesOf(r).length}`, act:'vasAnnex', arg:r, by:who.id, again:1, off }]);
    if (t) out.push([2.3, [who.id, `주공, 싸우지 않고도 땅을 넓힐 수 있습니다. ${facName(t[0])}에게 복속을 요구하시지요. 조공을 바치게 하고, 한 해 뒤에는 병합도 권할 수 있습니다. 다만 우리가 약해지면 등을 돌립니다.`], { t:`${who.n}: ${facName(t[0])} 복속 요구`, sub:`가능성 ${Math.round(t[1]*100)}%`, act:'vasDemand', arg:t[0], by:who.id, again:1, off }]);
    return out;
  }
  /** 속국이 된 지 꼭 한 해: 소식으로 알린다 */
  static notice(ef, V){ if (V.m===12) news(`속국 ${J(facName(ef),'이')} 우리를 섬긴 지 한 해가 되었다. 이제 병합을 권할 수 있다. (회의 또는 지도의 부족·속국)`, true, true); }
}
