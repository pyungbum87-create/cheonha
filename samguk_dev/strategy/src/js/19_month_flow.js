/* ---------------- 내정 위임 (방침): 내정·징병·훈련·수송은 알아서, 나는 전쟁과 전략에 ---------------- */
const POL = { balanced:['균형','개발과 징병을 고르게. 전선 성은 병력을, 후방 성은 개발을 챙긴다.'], grow:['부국','개발 중심. 징병은 전선 성만 절반 수준으로 채운다.'], army:['강병','징병과 훈련 중심. 개발은 뒤로 미루고 민심이 더 빨리 닳는다.'], front:['전선','후방 성의 병력을 전선으로 보내고, 전선 성은 한도까지 징병한다.'] };
const POLP = { balanced:{ dev:1, fill:.8, train:70, floor:50, ship:1 }, grow:{ dev:2, fill:.5, train:60, floor:55, ship:0 }, army:{ dev:0, devLow:3, fill:.95, train:90, floor:40, ship:1 }, front:{ dev:1, backOnly:1, fill:1, train:80, floor:45, ship:2 } };
function polOf(){ if (!G.pol) G.pol = { on:true, focus:'balanced', reserve:600 }; return G.pol; }
function autoDomestic(){
  const pol = polOf(); G.autoRep = null;
  if (!pol.on || G.role==='ronin' || !G.pfac) return;
  const P = POLP[pol.focus] || POLP.balanced, L = [], keep = G.role==='ruler' ? pol.reserve : 50; let spent = 0;
  // 자동 내정 예산: 이번 달 남는 돈(수입-유지비)의 55%까지만 쓴다. 나머지는 출진·계략에 쓸 군자금으로 쌓인다
  const budget = G.role==='ruler' ? Math.max(150, ((G.lastIncome||0) - (G.lastUpkeep||0))*.55) + Math.max(0, G.gold - pol.reserve*6)*.3 : Infinity;
  const pay = g => { if (G.gold - g < keep || spent + g > budget) return false; G.gold -= g; spent += g; return true; };
  if (G.role==='ruler'){
    const mine = citiesOf(G.pfac), front = c => c.adj.some(a => { const o = city(a).owner; return !o || hostile(G.pfac, o); });
    const devd = [], slots = Math.max(P.dev, P.devLow ? 1 : 0) * Math.ceil(mine.length/4);
    for (const c of mine.filter(c => c.dev<10 && (!P.backOnly || !front(c)) && (P.dev>0 || c.dev<(P.devLow||0))).sort((a,b) => a.dev-b.dev)){
      if (devd.length >= slots) break; if (pay(devCost(c))){ c.dev++; devd.push(c.n); } }
    if (devd.length) L.push(`개발 ${devd.join('·')}`);
    let drafted = 0; const dn = [];
    for (const c of mine.filter(c => (c.pool||0) >= 200).sort((a,b) => (front(b)-front(a)) || (b.pool-a.pool))){
      if (dn.length >= 3 + Math.floor(mine.length/3) || G.trust < P.floor) break;
      const cap = cityCap(c), room = Math.floor(cap*(front(c) ? P.fill : Math.min(P.fill, .45)) - c.troops);
      const n = Math.min(1500, Math.floor(c.pool), room); if (n < 200) continue;
      if (!pay(Math.round(n*.12))) continue;
      c.pool -= n; c.troops += n; trustAdd(-1); drafted += n; dn.push(c.n);
    }
    if (drafted) L.push(`징병 ${fmt(drafted)}(${dn.join('·')})`);
    let ships = 0;
    if (P.ship) for (const to of mine.filter(c => front(c) && c.troops < cityCap(c)*.7)){
      if (ships >= P.ship) break;
      const from = to.adj.map(city).filter(s => s.owner===G.pfac && !front(s) && s.troops >= 2500 && s.troops >= cityCap(s)*.6).sort((a,b) => b.troops-a.troops)[0];
      if (!from) continue;
      const n = Math.min(Math.floor(from.troops*.4), Math.floor(cityCap(to)*.9 - to.troops)); if (n < 1000) continue;
      from.troops -= n; to.troops += n; ships++; L.push(`수송 ${from.n}→${to.n} ${fmt(n)}`);
    }
    if (G.train < P.train && pay(60)){ G.train = clamp(G.train+5); L.push('훈련 +5'); }
    // 충성이 흔들리는 장수에게 알아서 상을 내린다 (한 달 2명까지)
    const shaky = npcs().filter(p => p.fac===G.pfac && active(p) && !p.fam && p.loy < 58).sort((a,b) => a.loy-b.loy).slice(0, 2), rw = [];
    for (const p of shaky) if (pay(120)){ p.loy = clamp(p.loy + 15); rw.push(p.n); }
    if (rw.length) L.push(`포상 ${rw.join('·')}`);
    if (mi()%3===0){ const t = G.toast; ACT.autoAssign(); G.toast = t; }
  } else if (G.role==='officer' && !G.inArmy){
    if (G.gov && G.gov===G.city && city(G.gov).dev<10 && pol.focus!=='army' && Math.random()<.5){ const c = city(G.gov); if (roll(me().g!=null?'g':'i', 75)){ c.dev++; G.merit += 8; L.push(`${c.n} 개발 ${c.dev}`); } else G.merit += 1; }
    if (G.troops < troopCap()*(P.fill||.8)){ const c = city(G.city), n = Math.min(400 + me().c*4, troopCap()-G.troops, Math.floor(c.pool||0)); if (n >= 100 && pay(60)){ c.pool -= n; G.troops += n; L.push(`징병 ${fmt(n)}`); } }
    if (G.train < P.train && Math.random()<.5){ G.train = clamp(G.train+6); G.merit += 1; L.push('훈련 +6'); }
  }
  if (L.length) G.autoRep = { date: dateStr(), msg: '자동 내정 · ' + L.join(' / '), spent };
}
function openPolicy(){
  const bg = sheet(''), box = bg.querySelector('.sheet');
  const paint = () => {
    const pol = polOf(), ruler = G.role==='ruler';
    box.innerHTML = `<h3>내정 방침</h3><p class="small muted">${ruler ? '내정·징병·훈련·병력 수송을 매달 알아서 처리한다.' : '내 성의 개발과 내 부대의 징병·훈련을 알아서 처리한다.'} 행동력은 쓰지 않는다.</p>
      <div class="row"><button class="${pol.on?'btn':'btn2'} grow" data-pol="on:1">위임 (자동)</button><button class="${pol.on?'btn2':'btn'} grow" data-pol="on:0">직접 한다</button></div>
      ${pol.on ? `<div class="tacs">${Object.keys(POL).map(k => `<button class="tac ${pol.focus===k?'on':''}" data-pol="focus:${k}"><b>${POL[k][0]}</b><small>${POL[k][1]}</small></button>`).join('')}</div>
      ${ruler ? `<p class="small" style="margin:10px 0 4px"><b>전쟁 자금</b> · 이만큼의 금은 남겨 둔다</p><div class="row wrap">${[0,300,600,1000,2000].map(v => `<button class="${pol.reserve===v?'btn':'btn2'}" style="flex:1;min-width:58px" data-pol="res:${v}">${v}</button>`).join('')}</div>` : ''}` : ''}
      ${ruler ? `<p class="small" style="margin:10px 0 4px"><b>인재 수색</b> · 쉬는 장수들이 스스로 인재를 찾아오고, 등용할지만 묻는다</p><div class="row"><button class="${pol.hunt!==false?'btn':'btn2'} grow" data-pol="hunt:1">켬</button><button class="${pol.hunt!==false?'btn2':'btn'} grow" data-pol="hunt:0">끔</button></div>` : ''}
      <div class="card" style="margin-top:10px"><div class="tiny muted">지난 처리</div><div class="small">${G.autoRep ? esc(G.autoRep.date + ' ' + G.autoRep.msg) + (G.autoRep.spent ? ` (금 -${fmt(G.autoRep.spent)})` : '') : '아직 처리한 내역이 없다.'}</div></div>
      <button class="btn2" data-close>닫기</button>`;
    box.querySelectorAll('[data-close]').forEach(x => x.onclick = () => bg.remove());
    box.querySelectorAll('[data-pol]').forEach(b => b.onclick = () => { const [k, v] = b.dataset.pol.split(':'); const p = polOf(); ({ hunt(){ p.hunt = v==='1'; }, on(){ p.on = v==='1'; }, focus(){ p.focus = v; }, res(){ p.reserve = +v; } })[k](); save(); render(); paint(); });
  };
  paint();
}

/* ---------------- 한 달의 흐름 ---------------- */
function startMonth(first){
  G.ap = apMax(); G.toast = null;
  Emperor.month(); Dynasty.month(); Annals.month(); histTick(); histTerr(); YellowTurban.month();
  if (G.over) return endGame();
  if (G.dead){ G.phase = 'succession'; return; }
  const forced = EVENTS.some(e => e.forced && !(G.done[e.id] && !e.rep) && roleOk(e) && e.forced());
  if (!first && (forced || EvMemo.due() || (Math.random() < .5 && mi()-G.lastEvent >= 1))){ if (pickEvent()){ G.lastEvent = mi(); return; } }
  G.phase = 'act'; dataClean();
  if (G.role==='officer' && !G.dirOfferAt && lordOf()){ G.dirOffer = dirOffers(); G.dirOfferAt = mi(); G.dirSeen = 0; }
  queueCouncil(); TalentHunt.month();
}
/* 세금: 개발이 높을수록 장사·인구가 함께 늘어 한 단계 올릴 때 더 많이 오른다 (1→12+1.6, 10→280) */
const cityTax = d => d*12 + d*d*1.6;
function taxMul(){ const nC = citiesOf(G.pfac).length, eff = 1/(1 + Math.max(0, nC-6)*.05); return (.6+G.trust/250)*dif().inc*eff*(lg('mun') >= 3 ? 1.05 : 1); }
const cityTaxNow = c => Math.round(cityTax(c.dev)*taxW(c)*taxMul());
const devCost = c => 150 + c.dev*30;
const devGain = c => Math.round((cityTax(c.dev+1) - cityTax(c.dev))*taxW(c)*taxMul());
function endMonth(){
  Snd.sfx('month'); mp('month', 1);
  if (!SIM && G.month===12 && hl('med')) PlayerHP.add(hl('med')*4);
  if (G.phase!=='act') return;
  G.mnews = [];
  if (G.jail) jailTick();
  if (G.role==='ruler'){
    // 땅이 넓어질수록 관리가 어려워 걷히는 몫이 줄어든다(6성 초과분마다 5%)
    const nC = citiesOf(G.pfac).length, eff = 1/(1 + Math.max(0, nC-6)*.05);
    const inc = incomeNow();
    // 유지비(군량·녹봉): 세력이 커질수록 같이 커져 금이 끝없이 쌓이지 않는다
    const UP = upkeepParts(), up = UP.total;
    G.gold += inc - up; G.lastIncome = inc; G.lastUpkeep = up; G.lastUp = UP;
    if (UP.leak >= 50 && G.month % 3===0) news(`국고에 금이 넘쳐 관리들 손에서 새어 나간다(달마다 -${fmt(UP.leak)}). 한도 ${fmt(UP.cap)}를 넘는 금은 시설·숙련·포상에 쓰는 편이 낫다.`, false, true);
    if (G.gold < UP.merc && UP.merc){ for (const F of frontsOf(G.pfac)) frState(F.id).merc = 0; news('삯을 받지 못한 객군이 모두 떠났다.', true, true); }
    if (G.gold < 0){ const loss = Math.round(totalTroops(G.pfac)*.03); for (const c of citiesOf(G.pfac)) c.troops = Math.round(c.troops*.97); G.gold = 0; news(`군량이 모자라 병사 ${fmt(loss)}이 흩어졌다.`, true, true); }
  }
  else if (G.role==='officer'){ const s = Math.round((30 + G.rank*25 + (G.gov?20:0))*dif().inc); G.gold += s; G.lastIncome = s; if (G.month===12) G.trust = clamp(G.trust-3); }
  if (G.month%6===0 && G.role==='ruler') G.trust = clamp(G.trust + (G.trust<60 ? 2 : -1));
  if (G.month===12 && lg('mun') >= 5){ G.trust = clamp(G.trust + 3); for (const p of npcs()) if (p.fac===G.pfac && active(p)) p.loy = clamp((p.loy??70) + 2); }
  if (G.month===12 && G.role==='ruler') for (const c of citiesOf(G.pfac)){
    if (hasW(c, 'hak')){ const L = npcs().filter(p => p.fac===G.pfac && active(p) && p.city===c.id).sort(() => Math.random() - .5).slice(0, 3), up = [];
      for (const p of L){ const k = (p.g ?? p.i) < p.i ? 'g' : 'i'; if (p[k]==null) p[k] = p.i; if (p[k] < 100){ p[k]++; up.push(`${p.n} ${ST[k]}`); } }
      if (up.length) news(`${c.n} 태학에서 배움이 깊어졌다: ${up.join(', ')} +1`, false, true); }
    if (hasW(c, 'gung')){ G.trust = clamp(G.trust + 4); for (const p of npcs()) if (p.fac===G.pfac && active(p)) p.loy = clamp((p.loy??70) + 2); news('궁궐에서 신년 하례가 열렸다. 민심 +4, 장수들 충성 +2', false, true); } }
  autoDomestic();
  G.repDate = dateStr();
  monthStep(false);
  if (ageOf(me())<55 && G.hp<100 && !G.inArmy) PlayerHP.add(1);
  const _sp = spList().length && ageOf(me())<56 && G.kids.length<8 && Math.random()<.028*Math.min(2, 1+(spList().length-1)*.6) ? pick(spList()) : null;
  if (_sp){ const k = makeKid(_sp); G.kids.push(k); news(`${k.sex==='남'?'아들':'딸'} ${J(k.n,'이')} 태어났다.`, true, true); }
  if (G.role==='officer' && G.mission) evalMission();
  PlayerRank.month(); SmallDay.month(); Match.month();
  dirMonth(); sqCheck(true); relMonth(); xpMonth(); hpMonth();
  calendar(false);
  if (G.pfac && TribeCity.held(G.pfac)>=UNIFY_N && !(G.scen===184 && !G.flags.era190)) G.over = { kind:'unify' };
  else if (G.year>=280){ G.over = { kind:'era' }; news('280년, 삼국의 시대가 저물었다.', true, true); }
  if (G.hp<=0 && !G.dead) G.dead = ageOf(me())>=58 ? '노환' : '병사';
  nextQueue();
}
function nextQueue(){
  dataClean();
  while (G.queue.length){
    const q = G.queue.shift();
    if (isSiege(q)){
      const list = G.armies.filter(a => a.state==='siege' && a.to===q.to && a.fac===q.fac);
      const t = city(q.to);
      if (!list.length || t.owner===q.fac) continue;
      if (G.dead || !siegeInvolvesPlayer(list, t)){ autoSiege(q.to, q.fac, list, false); continue; }
      G.battle = buildSiege(q.to, q.fac, list, true);
      G.phase = 'battle'; battleIntro(G.battle);
      return save();
    }
    if (q.relief){ /* 원군 요격 (플레이어가 원군이거나 포위군일 때) */
      const a = armyById(q.army), t = city(q.to); if (!a) continue;
      const foes = Relief.foes(a, t); if (!foes.length || G.dead){ a.state = 'march'; a.eta = 0; if (!foes.length) arrive(a, false); else { const B = Relief.build(a, t, foes, false); while (!B.done) fight(B, aiTac(B.att), aiTac(B.def)); Relief.finish(B, false); } continue; }
      G.battle = Relief.build(a, t, foes, true);
      G.phase = 'battle'; battleIntro(G.battle);
      return save();
    }
  }
  G.battle = null;
  const mine = G.mnews.filter(n => n.mine);
  if (mine.length || G.over || G.dead){ G.phase = 'report'; return save(); }
  afterReport();
}
function afterReport(){
  G.scene = null;
  G.lastNews = G.mnews.slice();
  if (G.over) return endGame();
  if (G.dead){ G.phase = 'succession'; G.deadAt = 'report'; return save(); }
  startMonth(false);
  if (G.pfac){ dataClean(); govFill(); }
  if (!G.dead && G.mnews.length && G.phase==='act') toast(`${dateStr()} · ${G.mnews[0].t}${G.mnews.length>1?` 외 ${G.mnews.length-1}건`:''}`);
  else if (!G.dead && G.autoRep && G.phase==='act') toast(G.autoRep.msg, G.autoRep.spent ? [[`금 -${fmt(G.autoRep.spent)}`, false]] : []);
  save();
}
function afterBattle(){
  const pc = G.battle && G.battle.pCap;
  G.battle = null;
  if (G.dead){ G.phase = 'succession'; G.deadAt = 'battle'; save(); return; }
  if (pc && fac(pc) && fac(pc).alive && pc!==G.pfac) jailStart(pc);
  nextQueue();
}

/* ---------------- 포로: 싸움에서 사로잡히면 몸값·탈출·구출·협상으로 풀려나야 한다 ---------------- */
function jailRansom(){ const base = 300 + G.rank*180 + Math.round((me().m + me().i)*3); return Math.round(base*(G.role==='ruler' ? 2.2 : 1)/50)*50; }
function jailStart(cf){
  if (G.jail || G.dead) return;
  const caps = citiesOf(cf), from = city(G.city), jc = caps.sort((a,b) => dist(a.id, from.id) - dist(b.id, from.id))[0];
  if (!jc) return;
  if (G.inArmy){ const a = armyById(G.inArmy); if (a){ a.gens = a.gens.filter(g => g!==G.pid); a.player = false; if (!a.gens.length) sendHome(a); } G.inArmy = null; me().army = null; }
  G.campaign = null; if (G.role!=='ruler') G.troops = 0;
  if (G.gov){ const c = city(G.gov); if (c && c.gov===G.pid) c.gov = null; G.gov = null; }
  G.jail = { fac: cf, city: jc.id, m: 0, guard: 0, ransom: jailRansom(), home: G.pfac && G.pfac!=='free' ? G.pfac : null, tried: 0 };
  G.city = jc.id; me().city = jc.id; G.panel = false;
  news(`${J(me().n,'이')} ${facName(cf)}에게 사로잡혀 ${jc.n}에 갇혔다.`, true, true);
  const R = fac(cf).ruler;
  talkQ({ title:`${dateStr()} · ${jc.n} 옥사`, bg:'bg_jail', lines:[[null, `쇠사슬 소리와 함께 ${jc.n}의 옥문이 닫혔다.`], [R, pick([`${me().n}, 그대 같은 인물을 그냥 베기는 아깝다. 내 밑에서 일할 생각은 없는가?`, `몸값이 오기 전까지는 여기서 지내라. 도망칠 생각은 말고.`, `네 주인이 그대를 얼마로 여기는지 보자꾸나.`])], ['me', pick(['(…반드시 살아서 돌아간다.)', '(옥창 너머로 별을 센다. 길은 어딘가 있다.)'])]] });
  Snd.sfx('capture'); vib(200);
}
function jailFree(why){
  const J0 = G.jail; if (!J0) return;
  G.jail = null;
  let dest = null;
  if (G.pfac && fac(G.pfac) && fac(G.pfac).alive) dest = citiesOf(G.pfac).sort((a,b) => dist(a.id, J0.city) - dist(b.id, J0.city))[0];
  if (!dest) dest = city(J0.city).adj.map(city).find(c => c.owner!==J0.fac) || city(J0.city);
  G.city = dest.id; me().city = dest.id;
  news(`${J(me().n,'이')} ${why} ${dest.n}(으)로 돌아왔다.`, true, true);
  toast(`${why} ${dest.n}(으)로 돌아왔다.`, [['석방', true]]);
  Snd.sfx('ok');
}
// 매달 감옥에서 일어나는 일: 주군의 몸값, 의형제의 구출, 포로 교환
function jailTick(){
  const Jl = G.jail; if (!Jl) return;
  Jl.m++; Jl.guard = Math.max(0, Jl.guard - .5);
  if (!fac(Jl.fac) || !fac(Jl.fac).alive || city(Jl.city).owner!==Jl.fac){ jailFree('지키던 군대가 흩어진 틈에 옥을 빠져나와'); return; }
  const lord = G.role==='officer' && G.pfac && fac(G.pfac) && fac(G.pfac).alive && fac(G.pfac).ruler;
  if (lord && Math.random() < clamp(.04 + G.trust/260 + Jl.m*.05 + G.rank*.03, .04, .6)){
    talkQ({ title:'몸값', bg:'bg_palace', lines:[[lord, `${me().n}은(는) 내게 없어서는 안 될 사람이다. 금 ${fmt(Jl.ransom)}을 보내 데려와라.`]] });
    trustAdd(5); jailFree(`주공 ${person(lord).n}이(가) 몸값을 치러 주어`); return;
  }
  const bro = npcs().find(p => active(p) && (G.bond[p.id]??0) >= 75 && p.fac===G.pfac && !p.army && (p.m||0) >= 70);
  if (bro && Math.random() < .1 + Jl.m*.02){
    talkQ({ title:'구출', bg:'bg_jail', lines:[[bro.id, `${me().n}! 내가 왔다. 옥문은 내가 막을 테니 어서 말에 올라라!`], ['me', `${bro.n}… 이 은혜는 잊지 않겠다.`]] });
    G.bond[bro.id] = Math.min(100, (G.bond[bro.id]||0) + 10); jailFree(`${bro.n}이(가) 옥문을 부수고 구해 내어`); return;
  }
  if (Jl.m >= 8 && Math.random() < .25 + (Jl.m - 8)*.1){ jailFree('포로 교환으로 풀려나'); return; }
  if (Jl.m % 3===0) news(`옥에 갇힌 지 ${Jl.m}달째. ${facName(Jl.fac)}이(가) 계속 항복을 권한다.`, false, true);
}
function jailAct(k){
  const Jl = G.jail; if (!Jl) return;
  const p = me();
  if (k==='ransom'){ if (G.gold < Jl.ransom) return toast('금이 모자란다.', [], true); G.gold -= Jl.ransom; Snd.sfx('coin'); jailFree(`금 ${fmt(Jl.ransom)}을 치르고 풀려나`); return; }
  if (k==='cede'){ const mine = citiesOf(G.pfac); if (G.role!=='ruler' || mine.length < 2) return; const c = mine.sort((a,b) => dist(a.id, Jl.city) - dist(b.id, Jl.city))[0]; transferCity(c, Jl.fac, Math.round(c.troops*.5)); news(`${J(c.n,'을')} 내주고 풀려났다.`, true, true); jailFree(`${c.n}을(를) 내주고 풀려나`); return; }
  if (k==='bribe'){ const cost = Math.round(Jl.ransom*.35/10)*10; if (G.gold < cost) return toast('금이 모자란다.', [], true); G.gold -= cost; Snd.sfx('coin');
    if (Math.random() < clamp(.5 - Jl.guard*.12 + p.c/400, .1, .8)){ jailFree(`간수에게 금 ${fmt(cost)}을 쥐여 주고 빠져나와`); return; }
    Jl.guard += 1; toast('간수가 돈만 받고 입을 닫았다. 경계가 더 삼엄해졌다.', [[`금 -${fmt(cost)}`, false]], true); return; }
  if (k==='escape'){ Jl.tried++;
    const ch = clamp(.1 + (p.m + p.i)/700 + Jl.m*.03 - Jl.guard*.1 + (hasT(p,'sinsok') ? .08 : 0), .05, .7);
    if (Math.random() < ch){ PlayerHP.add(-5); Snd.sfx('hooves'); jailFree('밤을 틈타 옥을 부수고 말을 빼앗아'); return; }
    PlayerHP.add(-12); Jl.guard += 1.5; Snd.sfx('bad');
    toast('탈출하다 붙잡혔다. 매질을 당했다.', [['체력 -12', false]], true);
    if (G.hp <= 0){ G.dead = '옥사'; G.jail = null; }
    return 'month'; }
  if (k==='surrender'){ if (G.role==='ruler') return; const cf = Jl.fac; G.jail = null; joinFaction(cf, `${facName(cf)}에 항복해 출사했다.`, 0); G.city = Jl.city; me().city = Jl.city; return; }
  if (k==='wait') return 'month';
}
function viewJail(){
  const Jl = G.jail, c = city(Jl.city), F = fac(Jl.fac), R = F && person(F.ruler), p = me();
  const esc_ = clamp(.1 + (p.m + p.i)/700 + Jl.m*.03 - Jl.guard*.1 + (hasT(p,'sinsok') ? .08 : 0), .05, .7), bribe = Math.round(Jl.ransom*.35/10)*10;
  const pct = v => Math.round(v*100) + '%';
  const b = (k, t, d, dis) => `<button class="tac" data-jail="${k}" ${dis ? 'disabled' : ''}><b>${t}</b><small>${d}</small></button>`;
  const ruler = G.role==='ruler', canCede = ruler && citiesOf(G.pfac).length >= 2;
  return `<div class="modal jailp"><div class="ehead">${R ? pp(R, 54) : '<span class="seal w2">옥사</span>'}<div><h3>${esc(c.n)} 옥사 · ${Jl.m}달째</h3><div class="small muted">${esc(facName(Jl.fac))}에 사로잡혔다. 몸값 금 ${fmt(Jl.ransom)} · 가진 금 ${fmt(G.gold)}</div></div></div>
    <p class="small">${ruler ? '군주가 없는 나라는 오래 버티지 못한다. 재물로 사든, 땅을 내주든, 스스로 빠져나가든 길을 찾아야 한다.' : '주공이 몸값을 치러 줄지, 의형제가 구하러 올지, 스스로 빠져나갈지. 달이 갈수록 기회가 늘어난다.'}</p>
    <div class="tacs jail">
      ${b('ransom', `몸값을 치른다 · 금 ${fmt(Jl.ransom)}`, ruler ? '나라 곳간에서 치르고 바로 풀려난다' : '가문 재산으로 치르고 바로 풀려난다', G.gold < Jl.ransom)}
      ${ruler ? b('cede', '성 하나를 내준다', canCede ? '가장 가까운 성을 넘기고 풀려난다' : '내줄 성이 없다', !canCede) : ''}
      ${b('escape', `탈출한다 · 성공 ${pct(esc_)}`, '무력·지략이 높을수록, 오래 갇힐수록 쉽다. 실패하면 매질과 경계 강화')}
      ${b('bribe', `간수를 매수한다 · 금 ${fmt(bribe)}`, `통하면 바로 풀려난다 (경계 ${Jl.guard >= 2 ? '삼엄' : Jl.guard >= 1 ? '보통' : '느슨'})`, G.gold < bribe)}
      ${ruler ? '' : b('surrender', `${esc(facName(Jl.fac))}에 항복한다`, '그 세력의 장수가 되어 새 길을 걷는다')}
      ${b('wait', '때를 기다린다 (다음 달)', ruler ? '포로 교환은 여덟 달쯤부터 이야기가 나온다' : `주공의 몸값 · 의형제의 구출 · 포로 교환을 기다린다`)}
    </div></div>`;
}
const MAXSP = () => G.role==='ruler' ? 3 : 2;
function spList(){ if (!G.spouses) G.spouses = G.spouse ? [G.spouse] : []; if (G.spouses.some(spGone)) spBury(); G.spouse = G.spouses[0] || null; return G.spouses; }
/* 2026-12-17 재혼: 세상을 떠난 부인(이름 있는 여인)은 부인 자리에서 빠져 G.exSpouses에 남음 → 자리가 비면 다시 혼인할 수 있다 */
const spGone = sp => !!(sp && sp.named && G.people && G.people[sp.named] && !G.people[sp.named].alive);
function spBury(){ const gone = G.spouses.filter(spGone); G.spouses = G.spouses.filter(x => !spGone(x)); G.exSpouses = (G.exSpouses || []).concat(gone.map(x => Object.assign(x, { d: x.d || G.year }))); }
function addSpouse(sp){ sp.id = sp.id || 's'+(++G.nid); spList().push(sp); if (G.spouses.length>=3) G.flags.sp3 = 1; G.spouse = G.spouses[0]; return sp; }
const isInlawId = id => spList().some(x => x.from===id);
function makeKid(mom){
  mom = mom || G.spouse;
  const sex = Math.random()<.55 ? '남' : '여';
  const used = new Set(G.kids.map(k=>k.n));
  let n; for (let i=0;i<20;i++){ n = G.surname + pick(sex==='남'?GIVEN_M:GIVEN_F); if (!used.has(n)) break; }
  const st = {};
  for (const s of ['m','i','l','c']) st[s] = clamp(Math.round((me()[s] + mom.st[s])/2 + ri(-12,12)), 15, 95);
  const k = { id:'kid'+(++G.nid), n, sex, born:G.year, st, mom:mom.id, momN:mom.n };
  k.look = kidLook(k);
  return k;
}

/* ---------------- 계승 ---------------- */
function genParts(){
  const p = me(), yrs = G.year - G.startYear, love = spList().reduce((a, x) => a + (x.love||0), 0) + G.kids.reduce((a, k) => a + (k.love||0), 0);
  return [['공적', G.merit], ['계급', Math.round(G.rank*60)], ['살아온 해', yrs*3], ['자녀', G.kids.length*20], ['출사한 자녀', G.kids.filter(k => k.pid && !k.dead).length*30],
    ['가족의 정', Math.min(60, love*2)], ['다스리는 성', G.role==='ruler' && G.pfac ? citiesOf(G.pfac).length*40 : 0], ['역사보다 장수', p.d && G.year > p.d && G.mode==='real' ? 100 : 0]];
}
function genScore(){ return Math.round(genParts().reduce((a, x) => a + x[1], 0)); }
/* 가문 유산: 대를 이으며 쌓은 업적이 '명망'이 되고, 명망으로 이번 판 모든 가주에게 이어지는 특전을 연다(3갈래 × 5단계) */
const LG = {
  mu:{ n:'무가', gl:'武', c:'#a3322a', d:'칼로 가문을 세운다', t:[['무예 전승','가주 무력 +3'],['군문의 기세','우리 부대 출진 사기 +8'],['일문 무장','가문 출신 장수 무력·통솔 +4'],['백전의 가풍','전선 미는 힘 +6%'],['천하무쌍','가주가 싸움·일기토에서 받는 피해 -40%']] },
  mun:{ n:'문가', gl:'文', c:'#3d5a7a', d:'붓과 지혜로 가문을 지킨다', t:[['서향 전승','가주 지략 +3'],['책사의 피','계략 성공률 +6%p'],['경세의 가풍','세금 +5%'],['명문 인맥','인재 등용 성공 +12%p'],['천하의 명망','해마다 민심 +3, 장수 충성 +2']] },
  hy:{ n:'혈맥', gl:'血', c:'#3d6b47', d:'핏줄을 길고 굳게 잇는다', t:[['튼튼한 핏줄','나이 들어 깎이는 체력 -25%'],['가산 보전','대를 이을 때 금 90% 유지(원래 70%)'],['가신의 의리','대를 이을 때 인연 80% 유지, 계급이 내려가지 않음'],['영재 교육','자녀 능력 +4'],['장수 가문','나이 들어 깎이는 체력 -50%, 새 가주 능력 +3']] } };
const LG_COST = [150, 300, 450, 650, 900];
const lg = k => ((typeof G!=='undefined' && G && G.lg) || {})[k] || 0;
const renown = () => Math.max(0, Math.floor(((G.dynScore||0) + genScore())*.5) + (G.renBonus||0) - (G.lgSpent||0));
function lgHeadBonus(p){ if (!p) return; if (lg('mu') >= 1) p.m = clamp(p.m + 3); if (lg('mun') >= 1) p.i = clamp(p.i + 3); if (lg('hy') >= 5) for (const k of ['m','i','l','c']) p[k] = clamp(p[k] + 3); }
function lgFamBonus(p){ if (p && lg('mu') >= 3 && !p.lgFam){ p.lgFam = 1; p.m = clamp(p.m + 4); p.l = clamp(p.l + 4); } }
function buyLegacy(k){
  G.lg = G.lg || {}; const lv = lg(k); if (!LG[k] || lv >= 5) return; const cost = LG_COST[lv]; if (renown() < cost) return toast('명망이 모자란다.', [], true);
  G.lgSpent = (G.lgSpent||0) + cost; G.lg[k] = lv + 1; const T = LG[k].t[lv];
  if (k==='mu' && lv===0) me().m = clamp(me().m + 3);
  if (k==='mun' && lv===0) me().i = clamp(me().i + 3);
  if (k==='hy' && lv===4) for (const x of ['m','i','l','c']) me()[x] = clamp(me()[x] + 3);
  if (k==='mu' && lv===2) for (const p of npcs()) if (p.fam && p.alive && p.fac===G.pfac) lgFamBonus(p);
  Snd.sfx('win'); toast(`가문 유산 · ${LG[k].n} ${lv+1}단계 「${T[0]}」`, [[T[1], true], [`명망 -${fmt(cost)}`, false]]); news(`${G.surname}씨 가문이 ${LG[k].n}의 길을 넓혔다: 「${T[0]}」 — ${T[1]}`, false, true); save(); render();
}
function heirCands(){
  const adults = G.kids.filter(k => G.year-k.born>=15 && !k.dead && !k.out);
  const list = [];
  const h = adults.find(k => k.id===G.heir); if (h) list.push({ kid:h.id });
  adults.forEach(k => { if (!list.some(x => x.kid===k.id)) list.push({ kid:k.id }); });
  for (const q of npcs()) if (PARENT[q.id]===G.pid && (q.fac===G.pfac || (!G.pfac && q.city===G.city)) && !aliveFacs().some(f=>f.ruler===q.id) && !list.some(x=>x.npc===q.id)) list.push({ npc:q.id, hist:true });
  if (G.role==='ruler'){
    const hn = HEIRS[G.pid]; if (hn && active(person(hn)) && person(hn).fac===G.pfac && !list.some(x=>x.npc===hn)) list.push({ npc:hn });
    const b = npcs().filter(p => p.fac===G.pfac && bond(p.id)>=40 && !list.some(x=>x.npc===p.id)).sort((a,b)=>bond(b.id)-bond(a.id))[0];
    if (b) list.push({ npc:b.id });
  }
  return list;
}
function succeed(ch){
  const old = me(), score = genScore();
  G.dyn.push({ n:old.n, b:old.b, d:G.year, role:G.role, rank:G.rank, score, cause:G.dead, fac:G.pfac ? facName(G.pfac) : '재야', look:lookOf(old), age:ageOf(old) });
  G.dynScore += score;
  if (G.dead==='숙청') G.flags.purged = 1;
  old.alive = false;
  if (G.inArmy){ const a = armyById(G.inArmy); if (a){ a.gens = a.gens.filter(g => g!==old.id); a.player = false; if (!a.gens.length) sendHome(a); } G.inArmy = null; old.army = null; }
  let np;
  if (ch.kid){
    const k = G.kids.find(x => x.id===ch.kid);
    const ex = k.pid && person(k.pid) && person(k.pid).alive ? person(k.pid) : null;
    const id = ex ? ex.id : 'p'+(++G.nid);
    np = ex || { id, n:k.n, fac:G.pfac||'free', city:G.city, b:k.born, d:null, m:kidStat(k,'m'), i:kidStat(k,'i'), l:kidStat(k,'l'), c:kidStat(k,'c'),
           tr: Math.random()<.5 ? old.tr : pick(Object.keys(TRAITS)), ap:G.year, alive:true, active:true, loy:80, fam:1, look:k.look||kidLook(k), female:k.sex==='여', army:null };
    G.people[id] = np;
    for (const s of G.kids){ if (s.id===k.id || s.pid || s.dead || s.out || G.year-s.born<15 || !G.pfac) continue;
      const sid = 'p'+(++G.nid); G.people[sid] = { id:sid, n:s.n, fac:G.pfac, city:G.city, b:s.born, d:null, m:kidStat(s,'m'), i:kidStat(s,'i'), l:kidStat(s,'l'), c:kidStat(s,'c'), tr:pick(Object.keys(TRAITS)), ap:G.year, alive:true, active:true, loy:85, fam:1, look:s.look||kidLook(s), female:s.sex==='여', army:null };
      G.bond[sid] = 75; }
  } else np = person(ch.npc);
  if (np.army){ const a = armyById(np.army); if (a) a.gens = a.gens.filter(g => g!==np.id); np.army = null; }
  G.pid = np.id; np.city = G.city; np.fac = G.pfac || 'free';
  if (!SIM && hl('blood')) for (const k of ['m','i','l','c']) np[k] = clamp(np[k] + hl('blood'));
  lgHeadBonus(np); for (const q of npcs()) if (q.fam && q.alive && q.fac===G.pfac) lgFamBonus(q);
  if (G.role==='ruler') fac(G.pfac).ruler = np.id;
  else if (G.pfac && fac(G.pfac) && fac(G.pfac).ruler===np.id){ G.role = 'ruler'; G.rank = 0; G.mission = null; G.campaign = null; G.trust = 70; if (G.gov){ city(G.gov).gov = null; G.gov = null; } }
  if (G.role==='officer'){ G.rank = Math.max(0, G.rank - (lg('hy') >= 3 ? 0 : 2)); G.trust = 50; G.troops = Math.round(G.troops*.5); if (G.gov){ city(G.gov).gov = null; G.gov = null; } }
  G.gold = Math.round(G.gold*(lg('hy') >= 2 ? .9 : .7)); G.merit = 0; G.hp = 100; G.train = Math.round(G.train*.8);
  { const kk = ch.kid && G.kids.find(x => x.id===ch.kid), mom = kk && spList().find(x => x.id===kk.mom); if (mom && mom.named && person(mom.named)) person(mom.named).momOf = np.id; }
  G.spouse = null; G.spouses = []; G.exSpouses = []; G.kids = []; G.heir = null; G.gen++; G.startYear = G.year;
  for (const k of Object.keys(G.bond)) G.bond[k] = Math.round(G.bond[k]*(lg('hy') >= 3 ? .8 : .5));
  G.sworn = []; delete G.bond[np.id];
  G.dead = null;
  news(`${J(np.n,'이')} 가문을 이었다. (${G.gen}대)`, true, true);
  newMission();
  G.mnews = [];
  startMonth(true);
  save();
}
function endGame(){
  const unify = G.over && G.over.kind==='unify';
  if (!G.dynEnded){
    if (unify || G.dead || (G.over && G.over.kind==='era')){ const old = me(); const s = genScore(); G.dyn.push({ n:old.n, b:old.b, d:G.year, role:G.role, rank:G.rank, score:s, cause:unify?'통일':(G.dead||'시대의 끝'), fac:G.pfac?facName(G.pfac):'재야', look:lookOf(old), age:ageOf(old) }); G.dynScore += s; }
    if (G.dead==='숙청') G.flags.purged = 1;
    const total = G.dynScore + (unify ? 1500 : 0);
    const prev = META.best[G.firstPid] || 0;
    if (total > prev) META.best[G.firstPid] = total;
    const fameBefore = META.fame; META.fame += total;
    const got = [];
    const give = id => { if (!META.ach[id]){ META.ach[id] = 1; got.push(id); } };
    const first = G.dyn[0];
    if (first && G.firstHist && first.d > G.firstHist) give('fate');
    if (G.flags.grand) give('grand'); if (G.flags.king) give('king'); if (unify) give('unify'); if (G.flags.defected) give('turncoat');
    if (G.wins>=15) give('warlord'); if (G.duels>=5) give('duelist'); if (G.flags.swornNew) give('sworn'); if (G.gen>=3) give('dynasty');
    if (G.maxAge>=70) give('long'); if (G.flags.purged) give('purged'); if (Object.keys(META.played).length>=3) give('three'); if (total>=3000) give('score');
    if ((G.flags.sieges||0)>=10) give('siege'); if (G.flags.joint) give('joint');
    if (G.flags.abdicated) give('abdi'); if (G.flags.emperor || G.flags.throne) give('emp'); if (G.gen>=5) give('five'); if ((G.creeds||[]).length>=3) give('creed');
    if (spList().length>=3 || G.flags.sp3) give('harem'); if (G.kids.filter(k=>k.pid).length>=2 || G.flags.kidGen) give('clan'); if (unify && (G.diff==='hard'||G.diff==='nanse')) give('hardU'); if (G.plotWins>=10) give('plot'); if (total>=6000) give('score2');
    const st = unify ? 3 : (G.flags.king || G.flags.grand) ? 2 : (G.gen>=2 || total>=800) ? 1 : 0, st0 = starsOf(G.firstPid); let jadeGot = got.length*5;
    if (st > st0){ META.stars = META.stars || {}; META.stars[G.firstPid] = st; for (let i=st0;i<st;i++) jadeGot += STAR_J[i]; }
    jadeGot += Math.min(20, Math.floor(total/500)); META.jade = jade() + jadeGot;
    const unlocked = Object.entries(ALL_PICKS()).filter(([id,c]) => c > fameBefore && c <= META.fame).map(([id]) => PEOPLE_RAW.find(r=>r[0]===id)[1]);
    G.end = { total, prev, best: total>prev, got, unlocked, unify, jade:jadeGot, st, st0 };
    G.dynEnded = true;
    saveMeta();
    if (!SIM && G.slot!=null) try { localStorage.removeItem(slotKey(G.slot)); IDB.put(slotKey(G.slot), null); } catch(e) {}
  }
  G.phase = 'over';
}
function noHeir(){ G.over = { kind:'end' }; endGame(); }

