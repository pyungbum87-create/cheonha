/* ---------------- 2026-12-27 인재 수색 (사장님 "장수가 스스로 수색으로 장수를 찾게, 등용할지만 물어보도록") ----------------
   군주일 때 달마다 쉬고 있는 장수들이 우리 성과 이웃 성을 돌며 재야 인물을 찾아온다. 행동력·금이 들지 않고, 등용할지만 고른다.
   돌려보낸 사람은 2년 동안 다시 권하지 않는다(G.huntNo). 내정 방침 창에서 끌 수 있다. */
class TalentHunt {
  static on(){ return G.role==='ruler' && !!G.pfac && polOf().hunt!==false; }
  static places(){ const s = new Set(); for (const c of citiesOf(G.pfac)){ s.add(c.id); for (const a of c.adj) s.add(a); } return s; }
  static cands(){ const at = TalentHunt.places(), no = G.huntNo || {}; return npcs().filter(p => p.fac==='free' && active(p) && !p.army && at.has(p.city) && (no[p.id]||0) <= mi() && (Destiny.of(p) || G.pfac)===G.pfac); }
  static finders(){ return npcs().filter(p => p.fac===G.pfac && active(p) && !p.army); }
  static month(){
    if (SIM || !TalentHunt.on() || (G.talks||[]).some(t => t.hunt)) return;
    const F = TalentHunt.finders(), L = TalentHunt.cands(); if (!F.length || !L.length) return;
    if (Math.random() > Math.min(.75, .35 + F.length*.02)) return;
    const val = p => Math.pow(p.m + p.i + p.l + p.c, 2); let r = Math.random()*L.reduce((a, p) => a + val(p), 0); const p = L.find(x => (r -= val(x)) <= 0) || L[0];
    const by = F.slice().sort((a, b) => (dist(a.city, p.city) - (a.c + a.i)/8) - (dist(b.city, p.city) - (b.c + b.i)/8))[0], c = city(p.city);
    talkQ({ title:'인재 수색', bg:'bg_house', hunt:1, slots:{ l:by.id, r:p.id }, lines:[[by.id, `주공, ${c.n}을 돌아보다 ${p.n}(이)라는 인재를 찾았습니다. 뜻을 물으니 주공께서 부르시면 따르겠다 합니다. 등용하시겠습니까?`]], choices:[
      { t:`${p.n} 등용한다`, sub:`무 ${SV(p.m)} · 용 ${SV(p.l)} · 지 ${SV(p.i)} · 정 ${SV(p.g||p.i)} · 인 ${SV(p.c)}`, cn:'hunt', arg:p.id, arg2:by.id }, { t:'돌려보낸다', sub:'2년 동안 권하지 않는다', cn:'huntNo', arg:p.id } ] });
  }
  static take(id, byId){
    const p = person(id), by = person(byId); if (!p || !active(p) || p.fac!=='free') return '그새 다른 곳으로 떠나 버렸다.';
    const at = city(p.city).owner===G.pfac ? p.city : by && city(by.city).owner===G.pfac ? by.city : capitalOf(G.pfac);
    p.fac = G.pfac; p.city = at; p.loy = 65; addBond(p.id, 8); if (by) by.loy = clamp((by.loy??70) + 1);
    news(`${by ? `${by.n}의 수색으로 ` : ''}${J(p.n,'이')} ${facName(G.pfac)}에 합류했다.`, true, true); return `${J(p.n,'이')} ${J(city(at).n,'으로')} 와서 휘하에 들었다!`;
  }
  static pass(id){ G.huntNo = G.huntNo || {}; G.huntNo[id] = mi() + 24; return null; }
}
