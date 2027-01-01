/* ---------------- 2027-01-01 정사의 부름 (현실 모드 · 회귀자가 아닐 때) ----------------
   사장님: "현실모드는 회귀자가 아닐 경우 정사의 흐름대로 이어지게, 촉 장수는 유비에게·위는 위로·오는 오로 강하게".
   - 인물마다 언제 누구를 섬겼는지(01_data 의 경력 + DEST_AT 의 달 단위 기록)를 읽어, 그때의 세력이 살아 있으면 달마다 그쪽으로 간다.
   - 그때까지 다른 AI 세력은 위·촉·오의 사람을 데려가지 못한다. 제 주군을 섬기는 동안은 이간·회유가 거의 통하지 않는다.
   - 그대가 군주일 때: 제 주군이 그대면 스스로 찾아온다. 남의 사람을 데리고 있으면 떠날 수 있다(의형제·가족·인연 80·충성 90 이상은 남는다).
   가상 모드와 회귀자는 예전 그대로(역사가 바뀔 수 있다). */
const DEST_AT = {
  guanyu:[[194,12,'shu']], zhangfei:[[194,12,'shu']], zhaoyun:[[200,7,'shu']], jianyong:[[194,12,'shu']], sunqian:[[194,12,'shu']], mizhu:[[194,12,'shu']], mifang:[[194,12,'shu']],
  huangzhong:[[208,12,'shu']], weiyan:[[208,12,'shu']], maliang:[[209,3,'shu']], masu:[[209,3,'shu']], jiangwan:[[209,3,'shu']],
  liyan:[[213,6,'shu']], fazheng:[[214,5,'shu']], huangquan:[[214,5,'shu']], yanyan:[[214,5,'shu']], wuyi:[[214,5,'shu']], machao:[[214,5,'shu']], madai:[[214,5,'shu']],
  mengda:[[214,5,'shu'],[220,7,'wei']], wangping:[[219,5,'shu']], jiangwei:[[228,3,'shu']],
  xuhuang:[[196,8,'wei']], zhangliao:[[198,12,'wei']], zangba:[[198,12,'wei']], chendeng:[[198,12,'wei']], chenggui:[[198,12,'wei']], sunguan:[[198,12,'wei']],
  jiaxu:[[199,11,'wei']], zhangxiu:[[199,11,'wei']], zhanghe:[[200,10,'wei']], simayi:[[208,6,'wei']], wenpin:[[208,9,'wei']], kuaiyue:[[208,9,'wei']], pangde:[[215,7,'wei']], yanpu:[[215,7,'wei']],
};
const DEST_SKIP = new Set(['liubei', 'xiandi', 'fushou', 'dongguiren']);   /* 세력·황실 이야기가 따로 움직이는 사람 */
class Destiny {
  static lines = new Map();
  static on(){ return !!G && G.mode==='real' && !G.reg; }
  /** [[달 번호, 세력], …] 시간 순서 */
  static line(id){
    let L = Destiny.lines.get(id); if (L) return L;
    const row = PEOPLE_DEF.find(r => r[0]===id), at = (DEST_AT[id] || []).map(([y, m, f]) => [y*12 + m, f]);
    L = (row ? careerOf(row) : []).filter(x => x[1]!=='free').map(x => [x[0]*12 + 1, x[1]]);
    if (at.length) L = L.filter(x => x[0] < at[0][0] && x[1]!==at[0][1]).concat(at);
    Destiny.lines.set(id, L); return L;
  }
  static alive(fid){ const F = fid && G.facs[fid]; return !!(F && F.alive && F.ruler && (citiesOf(fid).length || F.guest)); }
  /** 지금 정사대로라면 섬기고 있을 세력 (없거나 망했으면 null) */
  static of(p){
    if (!Destiny.on() || !p || DEST_SKIP.has(p.id)) return null;
    if (HD_RESERVE[p.id]) return p.fac===HD_RESERVE[p.id][0] ? p.fac : null;   /* 서서·제갈량·방통은 역사 감독이 맡는다 */
    let f = null; for (const [t, x] of Destiny.line(p.id)) if (t <= mi()) f = x;
    return Destiny.alive(f) ? f : null;
  }
  /** 위·촉·오의 사람은 제 세력이 아닌 AI 가 데려가지 못한다 */
  static blocks(p, fid){
    if (!Destiny.on() || !CORE_OF.has(p.id) || !CORE_OF.get(p.id).size) return false;
    const L = Destiny.line(p.id); return !L.some(x => x[1]===fid) && L.some(x => CORE_FACS.has(x[1]) && (x[0] > mi() || Destiny.alive(x[1])));
  }
  /** 마음을 돌릴 확률 배율: to = 데려가려는 세력 */
  static sway(p, to){
    const d = Destiny.of(p); if (!d) return null;
    return p.fac===d ? .05 : d===to ? 1.8 : .15;
  }
  /** 그대 곁에 남을 까닭이 있는 사람 */
  static stays(p){ return isSworn(p.id) || isMyWife(p.id) || p.fam || p.inlaw || isInlawId(p.id) || bond(p.id) >= 80 || (p.loy ?? 70) >= 90; }
  /** 아직 죽을 해가 아닌 위·촉·오의 사람은 남의 싸움에서 좀처럼 죽지 않는다(그대의 장수는 예외) */
  static spared(p){ return Destiny.on() && p.fac!==G.pfac && (p.d||0) > G.year && Destiny.line(p.id).some(x => CORE_FACS.has(x[1])) && Math.random() < .9; }
  /** 정사에서 끝내 다른 주군을 섬기는 사람 (남의 세력을 물려받지 않게) */
  static elsewhere(p, fid){ return Destiny.on() && Destiny.line(p.id).some(([t, x]) => x!==fid && CORE_FACS.has(x) && t > mi() - 12) ? 1 : 0; }
  /** 군주 자리에 있지만 정사에서는 남에게 귀순한 사람(장수·마초·사섭 …): 때가 되면 땅은 정사의 주인에게, 몸은 새 주군에게 */
  static submit(ff){
    for (const F of aliveFacs()){
      const r = person(F.ruler), d = r && r.id!==G.pid && F.id!==G.pfac && !r.army ? Destiny.of(r) : null;
      if (!d || d===F.id || Math.random() > .2) continue;
      const own = HistoryDirector.snapNext();
      for (const c of citiesOf(F.id)){ if (G.armies.some(a => a.to===c.id && a.fac===G.pfac)) continue; const w = own[c.id]; transferCity(c, w!==F.id && Destiny.alive(w) ? w : d, c.troops*.7, true); }
      if (citiesOf(F.id).length) continue;
      const L = npcs().filter(p => p.fac===F.id); HistoryDirector.join(r, d, null); destroyFaction(F.id, true);
      for (const p of L) if (p.id!==r.id && p.fac==='free' && !Destiny.of(p)) HistoryDirector.join(p, d, null);
      if (!ff) news(`${J(r.n,'이')} ${person(G.facs[d].ruler).n}에게 귀순했다.`, true, d===G.pfac);
    }
  }
  /** 유비는 몇 번이고 다시 일어선다: 세력이 흩어져도 223년 전이면 형주(신야) 주인에게 의탁해 깃발을 다시 든다 */
  static revive(ff){
    const lb = person('liubei'), S = G.facs.shu; if (!lb || !lb.alive || !active(lb) || lb.id===G.pid || lb.army || S.alive || mi() < 196*12 || G.year >= 223 || HistoryDirector.pRuled(lb.fac) || aliveFacs().some(f => f.ruler==='liubei') || Math.random() > .25) return;
    const hc = ['xn', 'jx', 'xy', 'll', 'cd'].map(city).find(c => c && c.owner && c.owner!=='wei' && !HistoryDirector.pRuled(c.owner)) || allCities().find(c => c.owner && c.owner!=='wei' && !c.tribe && !HistoryDirector.pRuled(c.owner)); if (!hc) return;
    S.alive = true; S.ruler = 'liubei'; S.ally = {}; S.gold = 600; S.guest = { host:hc.owner, city:hc.id, until:mi() + 24, at:mi() };
    HistoryDirector.follow([lb.fac]); lb.fac = 'shu'; for (const p of npcs()) if (p.fac==='__lb') p.fac = 'shu';
    for (const p of npcs()) if (p.fac==='shu' && !p.army) p.city = hc.id;
    if (!ff) news(`유비가 흩어진 무리를 다시 모아 ${hc.n}에 몸을 의탁했다. 아직 뜻을 꺾지 않았다.`, true, false);
  }
  static step(ff){
    if (!Destiny.on()) return;
    Destiny.revive(ff); Destiny.submit(ff);
    const rulers = new Set(aliveFacs().map(f => f.ruler));
    for (const p of npcs()){
      if (p.army || p.cell || p.id===G.protect || rulers.has(p.id) || (G.retinue && G.retinue.includes(p.id))) continue;
      const d = Destiny.of(p); if (!d || d===p.fac) continue;
      const mine = HistoryDirector.pRuled(p.fac), toMe = HistoryDirector.pRuled(d);
      if (mine && Destiny.stays(p)) continue;
      const k = p.fac==='free' ? .2 : mine ? .06 : citiesOf(p.fac).length >= 3 ? .06 : .14;
      if (Math.random() > (ff ? k*1.5 : k)) continue;
      Destiny.go(p, d, ff, mine, toMe);
    }
  }
  static go(p, d, ff, mine, toMe){
    const lord = person(G.facs[d].ruler), old = p.fac; for (const c of citiesOf(old)) if (c.gov===p.id) c.gov = null;
    HistoryDirector.join(p, d, null); if (ff) return;
    if (toMe) news(`${J(p.n,'이')} 그대의 이름을 듣고 먼 길을 찾아왔다. 이제 그대의 장수다.`, true, true);
    else if (mine) news(`${J(p.n,'이')} 편지 한 장을 남기고 ${lord.n}에게 떠났다. 마음에 둔 주군이 따로 있었다.`, true, true);
    else if (notable(p)) news(`${J(p.n,'이')} ${lord.n}을(를) 주군으로 섬기기로 했다.`, true, d===G.pfac || old===G.pfac);
    if (mine && !SIM) talkQ({ title:`떠나는 ${p.n}`, bg:'bg_gate', lines:[[null, `이른 새벽, ${p.n}의 막사가 비어 있었다.`], [p.id, `그동안의 은혜는 잊지 않겠소. 허나 내가 섬길 분은 ${lord.n} 한 분이오.`], [null, '현실 모드에서는 장수들이 정사의 주군을 찾아간다. 인연 80이나 충성 90이 넘는 이는 곁에 남는다.']] });
  }
}
