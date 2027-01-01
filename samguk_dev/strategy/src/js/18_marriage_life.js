/** 사돈이 된 우리 장수는 한 집안이 된다 */
function bindInlaw(p){ p.inlaw = 1; p.loy = 100; }
/* 2026-12-07 명문가 혼담 (사장님 "영향력 있는 가문과의 결혼은 최소 20~30%는 권유"): 실제 후한 말 명문 가문. 지역은 전략 지도 RT.region 기준.
   혼담은 자격이 되면(부인 자리 남음·17~50세) 4~8달마다 한 번 들어온다(1년에 약 두 번). 받아들이면 그 가문 장수들과 인연이 깊어진다 */
const CLANS = [
  { s:'원', at:'여남', rg:['central','north'], kin:['yuanshao','yuanshu'], d:'사세삼공의 원씨' },
  { s:'양', at:'홍농', rg:['central','west'], kin:['yangbiao'], d:'사세태위의 양씨' },
  { s:'순', at:'영천', rg:['central'], kin:['xunyu','xunyou'], d:'영천 순씨' },
  { s:'진', at:'영천', rg:['central'], kin:['chenqun'], d:'영천 진씨' },
  { s:'사마', at:'하내', rg:['central','north'], kin:['simayi','simalang'], d:'하내 사마씨' },
  { s:'견', at:'중산', rg:['north'], kin:[], d:'중산 견씨' },
  { s:'제갈', at:'낭야', rg:['east','central','south'], kin:['zhugejin','zhugeliang'], d:'낭야 제갈씨' },
  { s:'미', at:'동해', rg:['east','central'], kin:['mizhu','mifang'], d:'동해의 거상 미씨' },
  { s:'채', at:'양양', rg:['south','central'], kin:['caimao'], d:'양양 채씨' },
  { s:'괴', at:'양양', rg:['south'], kin:['kuaiyue','kuailiang'], d:'양양 괴씨' },
  { s:'육', at:'오군', rg:['east','south'], kin:['luxun'], d:'오군 육씨' },
  { s:'고', at:'오군', rg:['east'], kin:['guyong'], d:'오군 고씨' },
  { s:'주', at:'오군', rg:['east'], kin:['zhuhuan'], d:'오군 주씨' },
  { s:'마', at:'부풍', rg:['west','southwest'], kin:['machao'], d:'부풍 마씨' }
];
/* 딸이 사서에 남은 장수만 "OO의 딸"(관우·장비·조조·손견·손책·손권·유비·원술·여포·비의·동승·복완), 나머지는 "O씨 집안 규수"(누이·조카딸 등 집안 여인) */
const KNOWN_DAUGHTER = new Set(['guanyu','zhangfei','caocao','sunjian','sunce','sunquan','liubei','yuanshu','lvbu','feiyi','dongcheng','fuwan']);
const brideOf = p => p ? (KNOWN_DAUGHTER.has(p.id) ? `${p.n}의 딸` : `${surnameOf(p.n)}씨 집안 규수`) : '';
class Clan {
  static eligible(){ return G.phase && spList().length < MAXSP() && ageOf(me()) >= 17 && ageOf(me()) <= 50; }
  /** 이번 달 혼담이 들어올 차례인가 (한 달에 여러 번 불려도 같은 답) */
  static due(){ if (!Clan.eligible()) return false; if (G.nobleNext == null) G.nobleNext = mi() + 2 + (G.year % 3); return mi() >= G.nobleNext; }
  /** 내 성 지역 가문 우선, 아직 혼인 안 한 가문 */
  static pick(){ const rg = typeof RT !== 'undefined' && RT.region ? RT.region(G.city) : 'central', used = new Set(spList().map(x => x.n));
    const L = CLANS.filter(c => !used.has(c.s + '씨')), near = L.filter(c => c.rg.includes(rg)); return pick(near.length ? near : L.length ? L : CLANS); }
  static kin(c){ return c.kin.map(id => G.people[id]).filter(p => p && p.alive); }
}
/* ---------------- 이름 있는 여인과의 혼인 ---------------- */
const HUSBAND = { bianshi:['cao',179], dingshi:['cao',175], mishi:['liubei',196], ganshi:['liubei',194], wushi:['sunjian',175], yanshi:['lvbu',180], fushou:['xiandi',195], dongguiren:['xiandi',195],
  zhenshi:['yuanxi',196], daqiao:['sunce',199], xiaoqiao:['zhouyu',199], diaochan:['lvbu',192], huangshi_zg:['zhugeliang',200], zoushi:['zhangji',190], sunfuren:['liubei',209], caiyan:['xiandi',999] };
/* 청혼 성공 확률: 인연·내 매력, 다른 세력 사람이면 조금 낮음 */
const wedChance = p => clamp(.3 + (bond(p.id)-50)/100 + (me().c-50)/150 - (p.fac!=='free' && p.fac!==G.pfac ? .15 : 0), .1, .9);
/* 인물 창용: 지금 청혼할 수 있나, 안 되면 까닭 */
function wedWhyNot(p){
  if (!p || !p.female || p.id===G.pid || me().female) return 'x';
  if (p.momOf===G.pid) return 'x';
  if (p.wed && !wedWidow(p)) return p.wed===G.pid ? '이미 그대의 부인이다' : '이미 혼인했다';
  const h = HUSBAND[p.id];
  if (!canWedNamed(p)){ if (ageOf(p) < 16) return '아직 어리다'; if (ageOf(p) > 40) return '혼인할 나이가 지났다';
    if (h && h[0]==='xiandi') return '이미 황실에 든 몸이다';
    if (h){ const hp = person(h[0]), hn = hp ? hp.n : '다른 이'; return G.year >= h[1] ? `이미 ${J(hn, '과')} 혼인한 몸이다` : `${J(hn, '과')} 맺어질 사이다(역사 ${h[1]}년). ${J(hn, '이')} 살아 있는 동안은 청혼할 수 없다`; }
    return '지금은 청혼할 수 없다'; }
  if (spList().length >= MAXSP()) return '부인 자리가 가득 찼다'; if (ageOf(me()) < 15) return '그대가 아직 어리다';
  if (bond(p.id) < 50) return `인연 50부터 (지금 ${bond(p.id)})`;
  return '';
}
/* 2026-12-17 혼인했던 상대(예전 주인공 등)가 세상을 떠났으면 다시 혼인할 수 있다 */
function wedWidow(p){ const h = p && p.wed && person(p.wed); return !!(p && p.wed && p.wed!==G.pid && (!h || !h.alive)); }
function canWedNamed(p){
  if (!p || !p.female || !active(p) || (p.wed && !wedWidow(p)) || p.momOf===G.pid || p.id===G.pid || me().female) return false;
  if (ageOf(p) < 16 || ageOf(p) > 40) return false;
  /* 2026-12-17 역사 속 짝이 살아 있으면 혼인 전이라도 청혼할 수 없다 (예: 손책이 살아 있는 동안 대교) */
  const h = HUSBAND[p.id]; if (h && h[0]!=='xiandi'){ const hp = person(h[0]); if (hp && hp.alive && hp.id!==G.pid) return false; }
  if (h && h[0]==='xiandi'){ const hp = person('xiandi'); if (hp && hp.alive && p.id!=='caiyan') return false; }
  return true;
}
/* 2026-12-14 여장수 등 이름 있는 여인: 같은 성·같은 세력이거나 인연 30 이상이면 혼인 목록에 보임(인물 창에서는 언제든 청혼 가능 여부를 볼 수 있음) */
const namedBrides = () => npcs().filter(p => canWedNamed(p) && (p.city===G.city || (G.pfac && p.fac===G.pfac) || bond(p.id)>=30)).sort((a,b) => bond(b.id)-bond(a.id)).slice(0,4);
const ACT = {
  train(){ const cost = G.role==='ruler' ? 60 : 0; if (!spend(cost)) return; const v = G.role==='ruler'?5:6 + (G.path==='mu' ? pathLv() : 0); G.train = clamp(G.train+v); if (G.role==='officer') G.merit += 1;
    toast('병사들이 땀을 흘렸다.', [[`훈련 +${v}`,true], ...(cost?[[`금 -${cost}`,false]]:[])]); },
  draft(cid){
    if (G.role==='ruler'){ const c = city(cid||G.city); if (!c || c.owner!==G.pfac) return; const n = Math.min(1500, Math.floor(c.pool||0)); if (n<200) return toast(`${c.n}에는 더 모을 장정이 없다. 다음 달을 기다리자.`, [], true);
      const cost = Math.round(n*.12); if (!spend(cost)) return; c.pool -= n; c.troops += n; trustAdd(-1); toast(`${c.n}에서 장정 ${fmt(n)}을 모았다.`, [[`병력 +${fmt(n)}`,true],[`금 -${cost}`,false],['민심 -1',false]]); return; }
    const c = city(G.city), cost = G.role==='ronin' ? 40 : 60, want = (G.role==='ronin'?300:400) + me().c*4;
    if (G.troops >= troopCap()) return toast(G.role==='ronin' ? '더는 거느릴 수 없다. 「군영 넓히기」로 의병 한도를 늘릴 수 있다.' : '더는 거느릴 수 없다. 계급이 오르면 병력 한도가 늘어난다.', [], true);
    const n = Math.min(want, troopCap()-G.troops, Math.floor(c.pool||0));
    if (n<100) return toast(`${c.n}에는 더 모을 장정이 없다.`, [], true);
    if (!spend(cost)) return;
    c.pool -= n; G.troops += n;
    toast(G.role==='ronin' ? '그대의 이름을 듣고 의병들이 모여들었다.' : '새 병사들이 부대에 들어왔다.', [[`병력 +${fmt(n)}`,true],[`금 -${cost}`,false]]);
  },
  study(stat){ if (!spend(0)) return; if (me()[stat]==null) me()[stat] = me().i; const v0 = me()[stat], up = Math.random() < (clamp(.75 - v0/160, .12, .6)*(dif().pg ?? 1) + (G.reg && FOCUS[G.reg.focus] && FOCUS[G.reg.focus][2]===stat ? .15 : 0)), gain = up ? (v0<60 ? ri(1,3) : v0<80 ? ri(1,2) : 1) : 0; if (up) me()[stat] = clamp(v0+gain, 1, 100); PlayerHP.add(-1);
    toast(up ? `${ST[stat]} 수련이 결실을 맺었다. (${v0} → ${me()[stat]})` : `${ST[stat]} 수련에 매진했다. 아직 큰 변화는 없다.`, up ? [[`${ST[stat]} +${gain}`,true]] : []); },
  forge(gid){ Armory.forge(gid); },
  vasDemand(ef){ vasDemand(ef); },
  vasAnnex(ef){ vasAnnex(ef); },
  gift(gid, pid){ Armory.gift(gid, pid); },
  rest(){ if (!spend(0)) return; PlayerHP.add(8); toast('푹 쉬며 몸을 추슬렀다.', [['체력 +8',true]]); },
  repair(cid){
    const c = city(cid||G.city);
    if (c.owner!==G.pfac || c.wall >= maxWall(c) || (G.role!=='ruler' && G.gov!==c.id)) return;
    const g = wallGain(c), cost = wallCost(c); if (!spend(cost)) return;
    c.wall = Math.min(maxWall(c), c.wall + g); if (G.role!=='ruler') G.merit += 4;
    toast(besieged(c.id) ? `포위 속에서 무너진 성벽을 급히 메웠다.` : `${c.n}의 성벽을 보수했다.`, [[`성벽 ${c.wall}/${maxWall(c)}`, true], [`금 -${cost}`, false]]);
  },
  build(cid, k){ const c = city(cid), W = WORKS[k]; if (G.role!=='ruler' || !c || c.owner!==G.pfac || !W || workWhyNot(c, k)) return;
    const cost = W.cost(c); if (G.gold < cost) return toast('금이 모자란다.', [], true); if (!spend(cost)) return;
    c.work = { k, f:G.pfac, at:mi() + W.mo }; Snd.sfx('coin');
    toast(`${c.n}에 ${W.n} 공사를 시작했다. ${W.mo}달 뒤 완공.`, [[`금 -${fmt(cost)}`, false], [W.up ? `완공 뒤 유지비 월 ${W.up}` : '유지비 없음', true]]); },
  develop(cid){
    const c = city(cid||G.city);
    if (G.role==='ruler'){ if (c.owner!==G.pfac || c.dev>=10) return; const gain = devGain(c), cost = devCost(c); if (!spend(cost)) return; c.dev++; trustAdd(1); toast(`${c.n}의 논밭과 시장을 넓혔다.`, [[`개발 ${c.dev}`,true],[`세금 월 +${gain}`,true],[`금 -${cost}`,false]]); return; }
    if (G.gov!==c.id || G.city!==c.id || c.dev>=10 || !spend(0)) return;
    if (roll(me().g!=null?'g':'i', 75)){ c.dev++; G.merit += 8; toast(`태수로서 ${c.n}을(를) 잘 다스렸다.`, [[`개발 ${c.dev}`,true],['공적 +8',true]]); }
    else { G.merit += 1; toast('공사가 지지부진했다.', [['공적 +1',true]], true); }
  },
  move(cid){ const c = city(cid); if (G.inArmy || !city(G.city).adj.includes(cid)) return; if (G.role!=='ronin' && c.owner!==G.pfac) return; if (!spend(0)) return; G.city = cid; me().city = cid; G.sel = cid; for (const id of (G.retinue||[])){ const p = person(id); if (p && p.fac==='free' && active(p)) p.city = cid; } toast(`${c.n}(으)로 이동했다.`); },
  transport(cid, fromId, pct){ const from = city(fromId), to = city(cid); pct = +pct || .5;
    if (G.role!=='ruler' || to.owner!==G.pfac || from.owner!==G.pfac || !from.adj.includes(cid) || from.troops<1000 || !spend(0)) return;
    const n = Math.round(from.troops*pct); from.troops -= n; to.troops += n; toast(`${from.n}에서 ${to.n}(으)로 병력 ${fmt(n)}을 옮겼다.`, [[`${to.n} +${fmt(n)}`,true]]); },
  assign(id, cid){
    const p = person(id), c = city(cid);
    if (G.role!=='ruler' || !active(p) || p.army || p.fac!==G.pfac || c.owner!==G.pfac || p.city===cid) return;
    for (const x of allCities()) if (x.gov===id) x.gov = null;
    p.city = cid; if (!c.gov) c.gov = id;
    toast(`${J(p.n,'을')} ${c.n}(으)로 보냈다.${c.gov===id?' 태수를 맡긴다.':''}`, [[`${p.n} → ${c.n}`,true]]);
  },
  appoint(id){
    const p = person(id), c = city(p.city);
    if (G.role!=='ruler' || !active(p) || p.army || p.fac!==G.pfac || c.owner!==G.pfac) return;
    for (const x of allCities()) if (x.gov===id) x.gov = null;
    c.gov = id; toast(`${J(p.n,'을')} ${c.n} 태수로 임명했다.`, [['태수 임명',true]]);
  },
  autoAssign(){
    if (G.role!=='ruler') return;
    const mine = citiesOf(G.pfac), gens = npcs().filter(p => p.fac===G.pfac && !p.army);
    const cnt = c => gens.filter(p => p.city===c.id).length;
    const front = c => c.adj.some(a => hostile(G.pfac, city(a).owner) || !city(a).owner) ? 1 : 0;
    const moved = [];
    const empty = mine.filter(c => cnt(c)===0 && c.id!==G.city).sort((a,b) => (front(b)-front(a)) || (b.troops-a.troops));
    for (const c of empty){
      const donors = mine.filter(d => cnt(d) >= (d.id===G.city ? 1 : 2)).sort((a,b) => cnt(b)-cnt(a));
      if (!donors.length) break;
      const d = donors[0];
      const pool = gens.filter(p => p.city===d.id && d.gov!==p.id).sort((a,b) => (b.m+b.l)-(a.m+a.l));
      const g = front(c) ? pool[0] : pool[pool.length-1];
      if (!g) continue;
      for (const x of allCities()) if (x.gov===g.id) x.gov = null;
      g.city = c.id; c.gov = g.id; moved.push(`${g.n}→${c.n}`);
    }
    for (const c of mine) if (!c.gov || !(person(c.gov) && person(c.gov).city===c.id)){ const best = gens.filter(p => p.city===c.id).sort((a,b) => ((b.g||b.i)*1.5+b.l*.5)-((a.g||a.i)*1.5+a.l*.5))[0]; if (best) c.gov = best.id; }
    toast(moved.length ? '장수들을 비어 있는 성으로 보냈다.' : '더 보낼 장수가 없다. 인재를 등용해 빈 성을 채우자.', moved.map(t => [t,true]), !moved.length);
  },
  scout(cid){
    if (!spend(0)) return;
    if ((G.role==='officer' && G.path==='chaek' && pathLv() >= 2) || roll('i', 35)){ G.scout[cid] = mi()+6; const c = city(cid), dg = bestGen(cid, c.owner);
      toast(`첩자가 ${c.n}의 사정을 알아왔다. 병력 ${fmt(c.troops)}${dg?`, 수비 장수 ${dg.n}`:''}. 6개월 동안 보인다.`, [['정찰 성공',true]]); if (G.role==='officer') G.merit += 2; }
    else toast('첩자가 돌아오지 않았다.', [], true);
  },
  plot(kind, cid, gid){
    const c = city(cid); if (!plotRange(cid)) return;
    if (plotUsed()) return toast('계략은 한 달에 한 번만 꾸밀 수 있다. 다음 달을 기다리자.', [], true);
    if (kind==='cede'){ G.cedeCd = G.cedeCd || {}; if ((G.cedeCd[cid]||0) > mi()) return toast('얼마 전에 밀사를 보냈다. 반년은 기다려야 한다.', [], true); if ((G.cedeAll||0) > mi()) return toast('귀순 소문이 퍼져 적의 태수들이 몸을 사린다. 석 달은 기다려야 한다.', [], true); if (!cedeTarget(cid)) return; }
    const cost = { rumor:0, arson:80, discord:80, inside:120, cede:250 }[kind]; if (cost===undefined || !spend(cost)) return; plotMark();
    const win = (txt, chips, mer) => { G.plotWins = (G.plotWins||0)+1; xpGain(gid, 'i', 15); if (G.role==='officer'){ G.merit += mer; chips.push([`공적 +${mer}`,true]); } toast(txt, chips); news(txt, false, true); };
    const lose = txt => { if (Math.random()<.3 && G.role==='officer'){ trustAdd(-4); toast(txt+' 계략이 들통나 주공의 체면이 깎였다.', [['신뢰 -4',false]], true); } else toast(txt, [], true); };
    const ch = plotChance(kind, cid, gid);
    if (kind==='rumor'){
      if (Math.random()<ch){ const n = Math.round(c.troops*.1); c.troops -= n; c.morale = Math.max(30, (c.morale??100)-15); win(`${c.n}에 유언비어를 퍼뜨렸다. 병사 ${fmt(n)}이 달아나고 민심이 흔들린다.`, [[`적 병력 -${fmt(n)}`,true],['적 사기 -15',true]], 6); }
      else lose(`${c.n}의 백성들은 소문을 믿지 않았다.`);
    } else if (kind==='arson'){
      if (Math.random()<ch){ const n = Math.round(c.troops*.15); c.troops -= n; c.wall = Math.max(0, c.wall-15); win(`${c.n}의 군량고와 성문에 불을 질렀다! 병사 ${fmt(n)}이 흩어졌다.`, [[`적 병력 -${fmt(n)}`,true],['성벽 -15',true]], 9); }
      else lose(`${c.n}의 경비가 삼엄해 불을 놓지 못했다.`);
    } else if (kind==='discord'){
      const t = person(gid); if (!active(t) || t.city!==cid || t.fac!==c.owner || t.army || aliveFacs().some(f=>f.ruler===gid)) return;
      if (Math.random() < ch*CoreLoyal.k(t, G.pfac)){
        if (G.pfac && bond(gid) >= 30){ t.fac = G.pfac; t.city = G.role==='ruler' ? (c.adj.find(a=>city(a).owner===G.pfac) || G.city) : G.city; t.loy = 55; cntAdd('sway'); win(`이간계가 통했다! ${J(t.n,'이')} 주군을 버리고 우리 편이 되었다.`, [[`${t.n} 합류`,true]], 15); }
        else { t.fac = 'free'; cntAdd('sway'); win(`이간계가 통했다! ${J(t.n,'이')} 주군과 등을 지고 떠났다.`, [['적장 이탈',true]], 10); }
      } else { addBond(gid, -10); lose(`${J(t.n,'은')} 흔들리지 않았다.`); }
    } else if (kind==='cede'){
      const t = cedeTarget(cid), old = c.owner, R = person(fac(old).ruler); G.cedeCd[cid] = mi() + 6;
      if (Math.random() < cedeChance(cid)){
        t.fac = G.pfac; t.loy = 60; transferCity(c, G.pfac, Math.round(c.troops*.6)); G.cedeAll = mi() + 3; t.city = cid; c.gov = t.id; addBond(t.id, 15);
        cntAdd('sway'); talkQ({ title:`${c.n} 태수의 귀순`, bg:'bg_gate', lines:[[t.id, pick(['주군은 이 성을 버린 지 오래요. 성문을 열 테니 백성만은 지켜 주시오.', '난세에 누구를 섬길지는 내가 정하겠소. 이 성을 들어 귀공께 바치오.'])], ['me', '그대의 결단을 잊지 않겠소. 이 성은 그대로 그대가 맡으시오.'], [R ? R.id : null, `${t.n}, 이 배은망덕한 놈이…!`]] });
        win(`${J(t.n,'이')} ${c.n}을(를) 들어 우리에게 넘어왔다! 싸움 없이 성 하나를 얻었다.`, [[`${c.n} 획득`,true],[`${t.n} 합류`,true]], 40); Snd.sfx('win');
        if (R) addBond(R.id, -30);
      } else { addBond(t.id, -15); t.loy = Math.min(100, (t.loy||70) + 8); lose(`${J(t.n,'은')} 밀서를 불태웠다. "나를 어찌 보고!" 도리어 충성이 굳어졌다.`); }
    } else if (kind==='inside'){
      if (Math.random()<ch){ G.plots[cid] = mi()+3; win(`${c.n} 안에 내응할 자를 심어두었다. 3개월 안에 이 성을 치면 적의 사기가 무너진다.`, [['내응 준비',true]], 5); }
      else lose(`${c.n}에 심으려던 자가 붙잡혔다.`);
    }
  },
  armyPlot(kind, aid){
    const a = armyById(aid); if (!a || !G.pfac || a.fac===G.pfac || allied(G.pfac, a.fac)) return;
    if (!(city(a.to).owner===G.pfac || city(a.from).adj.some(x => city(x).owner===G.pfac) || city(a.to).adj.some(x => city(x).owner===G.pfac))) return;
    const cost = kind==='fire' ? 100 : 0; if (!spend(cost)) return;
    if (Math.random() < armyPlotChance(a) - (kind==='fire'?.1:0)){
      if (kind==='fire'){ const n = Math.round(a.troops*.12); a.troops -= n; a.food = Math.max(0, a.food-2); toast(`${armyName(a)}의 진영에 불을 질렀다! 병사 ${fmt(n)}과 군량 2개월분이 타버렸다.`, [[`적 병력 -${fmt(n)}`,true],['적 군량 -2',true]]); }
      else { a.morale = Math.max(5, a.morale-20); toast(`${armyName(a)}에 유언비어를 퍼뜨렸다. 병사들이 술렁인다.`, [['적 사기 -20',true]]); }
      G.plotWins = (G.plotWins||0)+1;
    } else toast('계략이 간파당했다.', [], true);
  },
  trap(cid){
    const c = city(cid||G.city); if (!G.pfac || c.owner!==G.pfac || !spend(0)) return;
    G.ambush[c.id] = mi()+2; G.ambushPow = Math.round(15 + me().i/5);
    toast(`${c.n} 주변에 매복병을 숨겼다. 2개월 안에 이 성을 치는 적은 사기가 ${G.ambushPow} 꺾인다.`, [['매복',true]]);
  },
  war(target, plan, food){
    const t = city(target); if (G.role!=='ruler' || !hostile(G.pfac, t.owner) && t.owner) return;
    if (t.owner===G.pfac) return;
    plan = (plan||[]).filter(p => p.pct>0 && city(p.from).owner===G.pfac && city(p.from).adj.includes(target));
    if (!plan.length) return;
    let total = 0; for (const p of plan) total += Math.round(city(p.from).troops*p.pct);
    const cost = foodCost(total, food);
    if (G.gold < cost) return toast(`군량을 대기에 금이 모자란다. (필요 금 ${fmt(cost)})`, [], true);
    if (!spend(cost)) return;
    const tids = [];
    for (const p of plan){
      const c = city(p.from), n = Math.round(c.troops*p.pct); if (n<300) continue;
      c.troops -= n;
      const gens = (p.gens||[]).filter(g => g===G.pid ? (G.city===p.from && !G.inArmy) : (person(g) && person(g).fac===G.pfac && person(g).city===p.from && !person(g).army)).slice(0, LEAD_MAX);
      const pl = gens.includes(G.pid);
      for (const g of gens) if (c.gov===g) c.gov = null;
      tids.push(createArmy({ fac:G.pfac, gens, troops:n, from:p.from, to:target, kind:'attack', food, train:G.train, player:pl }).id);
    }
    trekStart(tids, target);
    news(`${J(t.n,'을')} 향해 군단 ${plan.length}개, 병력 ${fmt(total)}이 출진했다.`, true, true);
    toast(`출진! ${plan.length>1?'합동 공격 · ':''}병력 ${fmt(total)} · 군량 ${food}개월`, [[`금 -${fmt(cost)}`,false]]);
  },
  campaign(target, deps, food){
    if (G.role!=='officer' || G.inArmy) return;
    const t = city(target), c = city(G.city);
    if (!c.adj.includes(target) || !(hostile(G.pfac, t.owner) || !t.owner) || c.owner!==G.pfac) return;
    const pass = G.campaign && G.campaign.target===target && G.campaign.until>=mi();
    const sup = pass ? Math.min(G.campaign.support, Math.max(0, c.troops-800)) : 0;
    const total = G.troops + sup;
    if (total < 500) return toast('병력이 모자라 출진할 수 없다.', [], true);
    const cost = pass ? 0 : foodCost(total, food);
    if (!spend(cost)) return;
    c.troops -= sup;
    const ds = (deps||[]).filter(id => { const p = person(id); return p && active(p) && !p.army && p.city===G.city && p.fac===G.pfac && (pass || bond(id)>=40); }).slice(0, pass ? LEAD_MAX - 1 : 4);
    const share = G.troops/total;
    G.troops = 0;
    const na = createArmy({ fac:G.pfac, gens:[G.pid, ...ds], troops:total, from:G.city, to:target, kind:'attack', food: pass ? Math.max(food, 6) : food, train:G.train, player:true, share });
    trekStart([na.id], target);
    if (pass) G.campaign.used = true;
    news(`${me().n}의 군단이 ${J(t.n,'을')} 향해 출진했다.`, true, true);
    toast(`출진! 병력 ${fmt(total)}${sup?` (지원군 ${fmt(sup)})`:''}${ds.length?` · 부장 ${ds.map(id=>person(id).n).join(', ')}`:''}`, cost?[[`금 -${cost}`,false]]:[]);
  },
  retreatArmy(aid){ const a = armyById(aid); if (!a || a.fac!==G.pfac || a.state==='return') return; if (G.role==='officer' && !a.player) return; sendHome(a, '명을 받고'); toast(`${armyName(a)}에 퇴각을 명했다.`); },
  supply(aid){ const a = armyById(aid); if (!a || a.fac!==G.pfac || a.state==='return') return; const cost = foodCost(a.troops, 3); if (!spend(cost)) return; a.food += 3; toast(`${armyName(a)}에 군량 3개월분을 보냈다.`, [[`금 -${cost}`,false]]); },
  requestSupport(target){
    if (G.role!=='officer' || !spend(0)) return;
    if (roll('c', 55 - Math.round(G.trust/10))){ G.campaign = { target, until:mi()+4, support:supportAmt(), deps:3 }; trustAdd(-2); toast(`주공께서 ${city(target).n} 공략을 허락하셨다. 지원군 ${fmt(supportAmt())}과 부장 2명을 붙여 주신다. 4개월 안에 출진하자.`, [['출진 허가',true]]); }
    else { trustAdd(-4); toast('"아직 때가 아니다." 주공께서 허락하지 않으셨다.', [['신뢰 -4',false]], true); }
  },
  audience(kind){
    if (AUDIENCE_X[kind]) return AUDIENCE_X[kind]();
    if (G.role!=='officer' || !spend(0)) return;
    if (kind==='report'){ if (roll('c',55)){ const v = trustAdd(6); toast(`주공 ${J(lordName(),'이')} 그대의 공을 치하했다.`, [[`신뢰 +${v}`,true]]); } else { trustAdd(-2); toast('주공께서 건성으로 들으셨다.', [['신뢰 -2',false]], true); } }
    else if (kind==='troops'){ const c = city(G.city); if (roll('c',62) && G.troops<troopCap() && c.troops>2000){ const n = Math.min(1000, troopCap()-G.troops, c.troops-1500); G.troops += n; c.troops -= n; trustAdd(-2); toast('증원 요청이 받아들여졌다.', [[`병력 +${fmt(n)}`,true],['신뢰 -2',false]]); } else { trustAdd(-5); toast('"그대 부대도 제대로 못 쓰면서 병사를 더 달라는가!"', [['신뢰 -5',false]], true); } }
    else { if (roll('i',65)){ const v = trustAdd(8); G.merit += 6; toast('그대의 간언이 받아들여졌다.', [[`신뢰 +${v}`,true],['공적 +6',true]]); } else { const v = trustAdd(-6); toast('주공의 얼굴이 굳었다.', [[`신뢰 ${v}`,false]], true); } }
  },
  propose(cid){
    if (G.role!=='officer' || G.proposed===mi()) return;
    G.proposed = mi(); const t = city(cid), lord = person(fac(G.pfac).ruler);
    if (Math.random() < proposeChance()){
      G.campaign = { target:cid, until:mi()+6, support:supportAmt(), deps:3 }; G.trust = clamp(G.trust+2);
      talkQ({ title:'평정', bg:'bg_council', lines:[[lord.id, `좋다. ${t.n} 공략을 그대에게 맡기겠다. 지원군 ${fmt(supportAmt())}을 내주마. 여섯 달 안에 출진하라.`]] });
      toast(`${t.n} 공략 허가! 지원군 ${fmt(supportAmt())}`, [['신뢰 +2',true]]);
    } else {
      G.trust = clamp(G.trust-1);
      talkQ({ title:'평정', bg:'bg_council', lines:[[lord.id, pick(['아직은 때가 아니다. 맡은 일에 힘써라.','그대의 뜻은 알겠다. 허나 지금은 군사를 움직일 수 없다.','성급하구나. 공을 더 쌓은 뒤에 다시 말하라.'])]] });
      toast('진언이 받아들여지지 않았다.', [['신뢰 -1',false]], true);
    }
  },
  social(id, mode){
    const p = person(id); if (!active(p)) return;
    const cost = mode==='gift' ? 60 : 0; if (!spend(cost)) return;
    const stat = { drink:'c', talk:'i', spar:'m' }[mode];
    let v, msg, chips = [];
    if (mode==='gift'){ v = 8; msg = `${p.n}에게 귀한 선물을 보냈다.`; chips.push(['금 -60',false]); }
    else if (roll(stat, 55)){ v = ri(8,13); msg = mode==='drink' ? `${p.n}과(와) 밤새 술잔을 기울이며 흉금을 털어놓았다.` : mode==='talk' ? `${p.n}과(와) 천하의 형세를 논했다. 서로 감탄했다.` : `${p.n}과(와) 창을 맞댔다. 서로의 실력을 인정했다.`; }
    else { v = 2; msg = mode==='spar' ? `${p.n}과(와) 겨루다 다쳤다.` : `${p.n}과(와)의 자리가 어색하게 끝났다.`; if (mode==='spar'){ PlayerHP.add(-6); chips.push(['체력 -6',false]); } }
    addBond(id, v); if (G.role==='ruler' && p.fac===G.pfac) p.loy = clamp(p.loy + v/2);
    socialTalk(p, mode, v>=8);
    chips.unshift([`${p.n} 인연 +${v}`, true]);
    toast(msg, chips);
  },
  jail(id){ const p = person(id); if (G.role!=='ruler' || !p || p.fac!==G.pfac || p.army || p.cell || p.fam) return; if (!spend(0)) return;
    p.cell = mi(); if (city(p.city).gov===p.id) city(p.city).gov = null; courtClean(); for (const S of Object.values(G.fronts||{})) for (const k of Object.keys(S.r||{})) if (S.r[k]===id) S.r[k] = null;
    for (const q of npcs()) if (q.fac===G.pfac && active(q) && q.id!==id && !q.cell) q.loy = clamp(q.loy - (BONDS.some(b => (b[0]===id && b[1]===q.id) || (b[1]===id && b[0]===q.id)) ? 8 : 1));
    toast(`${J(p.n,'을')} 옥에 가두었다.`, [['장수들 충성 -1', false]], true); },
  release(id){ const p = person(id); if (!p || !p.cell) return; p.cell = 0; p.dis = 0; p.loy = clamp(p.loy + 12); addBond(id, 5); toast(`${J(p.n,'을')} 풀어 주었다. 은혜를 잊지 않겠다며 엎드렸다.`, [['충성 +12', true], ['인연 +5', true]]); },
  executeGo(id){ const p = person(id); if (!p || p.fac!==G.pfac) return; const { ps } = execPlead(p); p.alive = false; p.active = false; p.cell = 0; G.flags.execs = (G.flags.execs||0) + 1;
    for (const q of npcs()) if (q.fac===G.pfac && active(q)){ const close = BONDS.some(b => (b[0]===id && b[1]===q.id) || (b[1]===id && b[0]===q.id)); q.loy = clamp(q.loy + (close ? -20 : ps.includes(q) ? -8 : persOf(q)==='yasim' ? 2 : p.dis >= 3 ? 1 : -4)); q.dis = Math.max(0, (q.dis||0) - (p.dis >= 3 ? 2 : 0)); }
    if (notable(p)) trustAdd(-3); dataClean();
    toast(`${p.n}의 목이 떨어졌다.${p.dis >= 3 ? ' 불만을 품던 자들이 몸을 낮춘다.' : ' 장수들이 겁에 질렸다.'}`, [[p.dis >= 3 ? '다른 장수 불만 -2' : '장수들 충성 -4', p.dis >= 3]], true); },
  civic(k){
    if (G.role!=='ruler') return; const fl = G.flags.civ || (G.flags.civ = {}); if ((fl[k]||-99) + 3 > mi()) return toast('얼마 전에 한 일이다. 석 달 뒤에 다시 할 수 있다.', [], true);
    const C = CIVIC[k], cost = C.cost(); if (!spend(cost)) return; fl[k] = mi(); const chips = C.go(); if (cost) chips.push([`금 -${fmt(cost)}`, false]); toast(C.msg, chips); },
  promote(id){ const p = person(id); if (G.role!=='ruler' || !p || p.fac!==G.pfac) return; const r = rkOf(p); if (r >= NRANKS.length - 1) return;
    if (promoWait(p) > 0) return toast(`${J(p.n,'은')} 올린 지 얼마 안 됐다. ${promoWait(p)}개월 뒤에 다시 올릴 수 있다.`, [], true);
    if (r + 1 === NRANKS.length - 1 && npcs().some(q => q.fac===G.pfac && q.id!==id && q.rk===NRANKS.length - 1)) return toast('대장군은 한 사람뿐이다.', [], true);
    const cost = 80 + r*40; if (!spend(cost)) return; p.rk = r + 1; p.rkAt = mi(); p.loy = clamp((p.loy??70) + 10); addBond(id, 2);
    const up = rankUp(p); promoTalkN(p);
    toast(`${J(p.n,'을')} ${NRANKS[p.rk]}(으)로 올렸다.`, [[NRANKS[p.rk], true], ...up, ['충성 +10', true], [`금 -${cost}`, false]]); },
  execute(id){ const p = person(id); if (G.role!=='ruler' || !p || p.fac!==G.pfac || p.army || p.fam) return; if (!spend(0)) return;
    const { L } = execPlead(p); talkQ({ title:`${p.n} 처형`, bg:'bg_siege', lines:L, choices:[{ t:'그래도 벤다', sub:'다른 장수의 충성이 흔들린다', cn:'execY', arg:id }, { t:'살려 둔다', sub:'모든 장수 충성 +2', cn:'execN', arg:id }] }); },
  courtSet(slot, i, pid){ courtSet(slot, +i, pid); const p = person(pid); const auto = slot==='gun' && !G.frAuto; if (auto) G.frAuto = true; toast(`${J(p.n,'을')} ${slot==='elite' ? court().eName : OFFICES[slot][0]}에 임명했다.${auto ? ' 전선 지휘도 대군사에게 맡겼다(조정에서 끌 수 있다).' : ''}`, [['충성 +8', true]]); },
  courtOff(slot, i){ const C = court(); if (slot==='gun' || slot==='sang') C[slot] = null; else if (slot==='elite') C.elite.splice(+i, 1); else C[slot][+i] = null; },
  sendAid(to, from, pct){ const t = city(to), f = city(from); if (G.role!=='ruler' || t.owner!==G.pfac || f.owner!==G.pfac || f.troops < 1500) return; if (!spend(0)) return;
    const n = Math.round(f.troops*(+pct||.4)/100)*100, g = peopleIn(f.id, G.pfac).filter(p => !p.army && f.gov!==p.id).sort((a,b) => (b.m+b.l)-(a.m+a.l))[0]; f.troops -= n;
    const a = createArmy({ fac:G.pfac, gens:g ? [g.id] : [], troops:n, from:f.id, to:t.id, kind:'reinforce', food:3 }); toast(`${f.n}에서 ${J(t.n,'으로')} 원군 ${fmt(n)} 출발 · ${a.eta}개월 뒤 도착`, [['원군', true]]); },
  reward(id){ const p = person(id); if (G.role!=='ruler' || p.fac!==G.pfac || !spend(120)) return; p.loy = clamp(p.loy+15); addBond(id, 6);
    toast(`${p.n}에게 상을 내렸다.`, [['충성 +15',true],['인연 +6',true],['금 -120',false]]); },
  recruit(id){
    const p = person(id); if (!active(p) || p.army || G.role!=='ruler' || p.fac===G.pfac) return;
    const free = p.fac==='free';
    if (free && city(p.city).owner!==G.pfac) return;
    if (!spend(free?0:100)) return;
    const lb = lg('mun') >= 4 ? .12 : 0, ch = free ? clamp(.45 + (me().c-60)/80 + bond(id)/200 + lb, .05, .95) : clamp(.1 + (me().c-60)/100 + bond(id)/150 - p.loy/300 + lb, .03, .75);
    const ok = Math.random()<ch; recruitTalk(p, ok);
    if (ok){ p.fac = G.pfac; if (!free) p.city = G.city; p.loy = 55; addBond(id, 10); toast(`${J(p.n,'이')} 그대의 뜻에 함께하기로 했다!`, [[`${p.n} 합류`,true]]); news(`${J(p.n,'이')} ${facName(G.pfac)}에 합류했다.`, true, true); }
    else { addBond(id, -3); toast(`${J(p.n,'은')} 정중히 거절했다.`, [], true); }
  },
  askAid(fid){
    if (G.role!=='ruler' || !allied(G.pfac, fid) || !fac(fid).alive) return;
    const fl = G.flags, key = 'aid_' + fid; if ((fl[key]||0) > mi()) return toast('얼마 전에 원군을 청했다. 조금 더 기다리자.', [], true);
    const tg = mostThreatened(); if (!tg) return toast('지금은 원군이 필요할 만큼 위태로운 성이 없다.', [], true);
    const src = allyAidSrc(fid, tg); if (!src) return toast(`${facName(fid)}에는 내줄 병력이 없다.`, [], true);
    if (!spend(150)) return;
    fl[key] = mi() + 3;
    const ch = clamp(.55 + (fac(G.pfac).ally[fid] > 12 ? .1 : 0) + (me().c - 60)/200 - (threatOf(src, fid) > src.troops*.7 ? .3 : 0), .15, .9);
    if (Math.random() < ch){ const a = sendAllyAid(fid, src, tg, .3); toast(`${J(facName(fid),'이')} 원군 ${fmt(a.troops)}을 보냈다. ${tg.n}에 ${a.eta}개월 뒤 도착.`, [['원군', true], ['금 -150', false]]); news(`동맹 ${facName(fid)}의 원군이 ${J(tg.n,'으로')} 향한다.`, true, true); }
    else toast(`${J(facName(fid),'이')} 제 코가 석 자라며 원군을 미뤘다.`, [['금 -150', false]], true);
  },
  diplo(fid){
    if (G.role!=='ruler' || !fac(fid).alive || allied(G.pfac, fid) || !spend(200)) return;
    const ch = clamp(.2 + (citiesOf(G.pfac).length - citiesOf(fid).length)*.04 + (me().c-60)/150, .05, .8);
    if (Math.random()<ch){ fac(G.pfac).ally[fid] = 36; fac(fid).ally[G.pfac] = 36; for (const a of armiesOf(fid)) if (city(a.to).owner===G.pfac) sendHome(a); for (const a of armiesOf(G.pfac)) if (city(a.to).owner===fid) sendHome(a);
      toast(`${J(facName(fid),'과')} 3년 동맹을 맺었다.`, [['동맹',true],['금 -200',false]]); news(`${J(facName(G.pfac),'과')} ${facName(fid)}이(가) 동맹을 맺었다.`, true, true); }
    else toast(`${J(facName(fid),'이')} 동맹 제의를 거절했다.`, [['금 -200',false]], true);
  },
  wedNamed(id){
    const p = person(id); if (spList().length>=MAXSP() || ageOf(me())<15 || !canWedNamed(p) || bond(id)<50 || !spend(0)) return;
    const ch = wedChance(p);
    if (Math.random() < ch){
      addSpouse({ n:p.n, st:{ m:p.m, i:p.i, l:p.l, c:p.c }, from:null, named:p.id, y:G.year, look:lookOf(p) });
      p.wed = G.pid; p.fam = 1; p.fac = G.pfac || 'free'; p.city = G.city; p.loy = 100; G.bond[id] = 100;
      if (!G.pfac){ G.retinue = G.retinue || []; G.retinue.push(id); }
      toast(`${J(p.n,'과')} 혼례를 올렸다. 이제 한 집안이다.`, [['혼인',true]]); news(`${J(me().n,'이')} ${J(p.n,'과')} 혼인했다.`, true, true);
    } else { addBond(id, -10); toast(`${J(p.n,'이')} 아직 마음을 열지 않았다.`, [[`${p.n} 인연 -10`,false]], true); }
  },
  marry(target){
    if (spList().length>=MAXSP() || ageOf(me())<15) return;
    if (target==='noble'){ if (!spend(300)) return; const s = pick(NOBLE); addSpouse({ n:`${s}씨`, st:{ m:ri(30,60), i:ri(45,80), l:ri(30,60), c:ri(55,85) }, from:null, y:G.year, look:spouseLook() });
      toast(`명문가 ${s}씨 집안과 혼례를 올렸다.`, [['혼인',true],['금 -300',false]]); news(`${J(me().n,'이')} ${s}씨와 혼인했다.`, true, true); return; }
    if (target.startsWith('fac:')){
      const fid = target.slice(4); if (G.role!=='ruler' || !fac(fid).alive || !spend(400)) return;
      const r = person(fac(fid).ruler);
      if (isInlawId(r.id)) return;
      if (Math.random() < clamp(.35 + (me().c-60)/100, .1, .85)){ const s = surnameOf(r.n); addSpouse({ n:`${s}씨`, st:{ m:ri(30,60), i:ri(50,80), l:ri(30,60), c:ri(60,90) }, from:r.id, y:G.year, look:spouseLook() });
        fac(G.pfac).ally[fid] = 60; fac(fid).ally[G.pfac] = 60; addBond(r.id, 30);
        toast(`${brideOf(r)}와(과) 혼인했다. 두 세력이 5년 동맹을 맺는다.`, [['혼인',true],['동맹 5년',true]]); news(`${J(facName(G.pfac),'과')} ${facName(fid)}이(가) 혼인 동맹을 맺었다.`, true, true); }
      else toast(`${J(r.n,'이')} 혼담을 거절했다.`, [['금 -400',false]], true);
      return;
    }
    const p = person(target); if (!active(p) || bond(target)<50 || isInlawId(target) || !spend(0)) return;
    const s = surnameOf(p.n);
    addSpouse({ n:`${s}씨`, st:{ m:Math.round(p.m*.7), i:Math.round(p.i*.8), l:Math.round(p.l*.7), c:Math.round(p.c*.85) }, from:p.id, y:G.year, look:spouseLook() });
    if (G.pfac && p.fac===G.pfac) p.inlaw = 1;
    addBond(target, 25); toast(`${brideOf(p)}와(과) 혼인했다. 이제 한 가족이다.`, [['혼인',true],[`${p.n} 인연 +25`,true]]); news(`${J(me().n,'이')} ${p.n}의 딸과 혼인했다.`, true, true);
  },
  enlist(kidId){
    if (G.kids.filter(k=>k.pid).length>=1) G.flags.kidGen = 1;
    const k = G.kids.find(x => x.id===kidId); if (!k || k.pid || k.dead || k.out || !G.pfac || G.year-k.born<15 || !spend(0)) return;
    const id = 'p'+(++G.nid);
    G.people[id] = { id, n:k.n, fac:G.pfac, city:G.city, b:k.born, d:null, m:kidStat(k,'m'), i:kidStat(k,'i'), l:kidStat(k,'l'), c:kidStat(k,'c'), tr:pick(Object.keys(TRAITS)), ap:G.year, alive:true, active:true, loy:95, fam:1, look:k.look||kidLook(k), female:k.sex==='여', army:null };
    k.pid = id; G.bond[id] = 80;
    toast(`${J(k.n,'이')} 장수로 군에 들어갔다. 이제 한 부대를 맡길 수 있다.`, [[`${k.n} 출사`,true]]); news(`${J(k.n,'이')} 아버지 곁에서 장수로 출사했다.`, true, true);
  },
  marryKid(kidId, target){
    const k = G.kids.find(x => x.id===kidId); if (!k || k.pid || k.dead || k.out || G.year-k.born<15) return;
    if (target.startsWith('fac:')){
      const fid = target.slice(4), f = fac(fid); if (!f || !f.alive || !G.pfac || fid===G.pfac || !spend(200)) return;
      const r = person(f.ruler);
      if (Math.random() < clamp(.4 + (me().c-60)/100, .15, .9)){
        k.out = fid; k.outN = facName(fid); if (G.heir===k.id) G.heir = null;
        fac(G.pfac).ally[fid] = Math.max(fac(G.pfac).ally[fid]||0, 48); f.ally[G.pfac] = Math.max(f.ally[G.pfac]||0, 48); addBond(r.id, 20);
        toast(`${J(k.n,'이')} ${r.n}의 가문과 혼인했다. 두 세력이 4년 동맹을 맺는다.`, [['혼인 동맹',true],['금 -200',false]]); news(`${me().n}의 ${k.sex==='여'?'딸':'아들'} ${J(k.n,'이')} ${facName(fid)}과 혼인으로 맺어졌다.`, true, true);
      } else toast(`${J(r.n,'이')} 혼담을 거절했다.`, [['금 -200',false]], true);
      return;
    }
    if (target.startsWith('p:')){
      const p = person(target.slice(2)); if (!p || !active(p) || p.fac!==G.pfac || !spend(0)) return;
      k.out = p.id; k.outN = p.n; if (G.heir===k.id) G.heir = null; bindInlaw(p); addBond(p.id, 25);
      toast(`${J(k.n,'이')} ${p.n}의 가문과 혼인했다. ${p.n}은(는) 이제 한 집안이다.`, [['인척 장수',true],[`${p.n} 인연 +25`,true]]); news(`${me().n}의 ${k.sex==='여'?'딸':'아들'} ${J(k.n,'이')} ${p.n}의 가문과 혼인했다.`, true, true);
    }
  },
  divorce(spId){
    const sp = spList().find(x => x.id===spId); if (!sp || !spend(0)) return;
    const first = spList()[0];
    G.spouses = spList().filter(x => x!==sp); G.spouse = G.spouses[0] || null;
    let stay = 0, go = 0, goGen = 0; const parts = [];
    for (const k of G.kids){
      if (k.dead || k.out || (k.mom||first.id)!==sp.id) continue;
      const a = G.year-k.born, pp = k.pid && person(k.pid);
      let ch = .5 + (me().c-60)/250 + (G.heir===k.id?.2:0) + (pp?.15:0) + (a<10?.1:0) - (a>=15 && sp.from ? .1:0);
      if (pp && pp.army) ch = 1;
      if (Math.random() < clamp(ch, .15, .92)){ stay++; continue; }
      go++; k.out = 'mom'; k.left = 1; k.outN = sp.n; if (G.heir===k.id) G.heir = null;
      if (pp){ goGen++; const rp = sp.from && person(sp.from), nf = rp && rp.fac!=='free' && G.facs[rp.fac] && G.facs[rp.fac].alive ? rp.fac : 'free';
        pp.fac = nf; pp.fam = 0; pp.loy = 50; pp.inlaw = 0; G.bond[pp.id] = 20; if (nf!=='free'){ const c = capitalOf(nf); if (c) pp.city = c; } }
    }
    if (sp.from){ const p = person(sp.from);
      if (p){ addBond(p.id, -35); if (p.fac===G.pfac){ p.loy = clamp(p.loy-30); p.inlaw = G.kids.some(k => k.out===p.id) ? 1 : 0; }
        const f2 = Object.values(G.facs).find(f => f.alive && f.ruler===p.id);
        if (f2 && G.pfac){ delete fac(G.pfac).ally[f2.id]; delete f2.ally[G.pfac]; } } }
    G.merit = Math.max(0, G.merit-5);
    toast(`${J(sp.n,'과')} 이혼했다. 자식 ${stay}명은 곁에 남고 ${go}명은 어머니를 따라갔다${goGen?` (장수 ${goGen}명 이탈)`:''}.`, [['이혼',false],[`곁에 ${stay}`,true],[`떠남 ${go}`,false]]);
    news(`${J(me().n,'이')} ${J(sp.n,'과')} 이혼했다.`, true, true);
  },
  educate(kid, stat){ const k = G.kids.find(x => x.id===kid); if (!k) return; const a = G.year-k.born; if (a<5 || a>16 || !spend(0)) return;
    const v = ri(1,3); k.st[stat] = clamp(k.st[stat]+v, 1, 100); toast(`${k.n}에게 ${ST[stat]}을(를) 가르쳤다.`, [[`${k.n} ${ST[stat]} 잠재력 +${v}`,true]]); },
  seek(){ const c = city(G.city); if (G.role!=='ronin' || !c.owner || !spend(0)) return;
    if (c.owner===G.exFac && mi()<G.exUntil){ toast(`${person(fac(c.owner).ruler).n}이(가) 떠난 자를 다시 받을 수 없다며 문을 닫았다.`, [], true); return; }
    const ch = clamp(.4 + (Math.max(me().m,me().i,me().l)-70)/60 + (me().c-60)/100, .1, .95);
    if (Math.random()<ch) joinFaction(c.owner, `${person(fac(c.owner).ruler).n}이(가) 그대를 맞아들였다.`);
    else toast(`${person(fac(c.owner).ruler).n}이(가) 그대를 받아주지 않았다.`, [], true); },
  work(){ if (G.role!=='ronin' || !spend(0)) return; G.gold += 60; toast('글을 써주고 품을 팔아 노자를 벌었다.', [['금 +60',true]]); },
  resign(){
    if (G.role!=='officer' || G.inArmy || !spend(0)) return;
    const old = G.pfac, lord = person(fac(old).ruler), follow = [];
    for (const p of npcs().filter(p => p.fac===old && p.city===G.city && !p.army && !p.gov && (isSworn(p.id) || bond(p.id)>=75 || p.fam))) if (p.fam || Math.random()<.5){ p.fac = 'free'; p.loy = 60; follow.push(p); }
    if (lord) addBond(lord.id, -15);
    if (G.gov){ city(G.gov).gov = null; G.gov = null; }
    G.pfac = null; G.role = 'ronin'; me().fac = 'free'; G.rank = 0; G.mission = null; G.campaign = null;
    G.troops = Math.min(G.troops, 1000); G.exFac = old; G.exUntil = mi() + 24;
    G.retinue = follow.map(p => p.id);
    toast(`관인을 내려놓고 ${J(facName(old),'을')} 떠났다. 이제 재야의 몸이다.${follow.length ? ' '+J(follow.map(p=>p.n).join(', '),'이')+' 뒤따랐다.' : ''}`, [['하야',false],...(follow.length?[[`따르는 이 ${follow.length}`,true]]:[])]);
    news(`${J(me().n,'이')} ${facName(old)}에서 하야했다.`, true, true);
  },
  abdicate(sid, mode){
    if (G.role!=='ruler' || G.inArmy) return;
    const fid = G.pfac, F = fac(fid), sp = person(sid);
    if (!sp || !active(sp) || sp.fac!==fid || sp.id===G.pid || !spend(0)) return;
    const kid = G.kids.find(k => k.pid===sid);
    if (sp.army){ const a = armyById(sp.army); if (a){ a.gens = a.gens.filter(g => g!==sid); if (!a.gens.length) sendHome(a); } sp.army = null; }
    const cap = capitalOf(fid); if (cap) sp.city = cap;
    F.ruler = sid; F.seal = SEALS[surnameOf(sp.n)] || F.seal; sp.loy = 100; addBond(sid, 20);
    for (const c of citiesOf(fid)) if (c.gov===sid) c.gov = null;
    F.gold = (F.gold||0) + Math.round(G.gold*.7); G.gold = Math.round(G.gold*.3);
    G.flags.abdicated = 1;
    news(`${J(me().n,'이')} 물러나고 ${J(sp.n,'이')} ${kid?'아버지의 뒤를 이어 ':''}군주가 되었다.`, true, true);
    if (mode==='stay'){
      joinFaction(fid, '', 4); G.trust = kid ? 95 : 85;
      for (const p of npcs()) if (p.fac===fid) addBond(p.id, 5);
      toast(`${sp.n+'에게'} 나라를 넘기고 원로로 남았다. 이제 새 군주를 보좌한다.`, [['하야',false],['원로',true],[`${sp.n} 즉위`,true]]);
    } else {
      G.pfac = null; G.role = 'ronin'; me().fac = 'free'; G.rank = 0; G.mission = null; G.campaign = null; G.gov = null;
      G.troops = Math.min(G.troops, 1000); G.retinue = [];
      toast(`${sp.n+'에게'} 나라를 넘기고 홀로 길을 떠났다. 이제 재야의 몸이다.`, [['하야',false],['재야',false],[`${sp.n} 즉위`,true]]);
    }
  },
  defect(fid){
    if (G.role!=='officer' || G.inArmy || fid===G.pfac || !fac(fid).alive) return;
    const dest = city(G.city).adj.map(city).find(c => c.owner===fid); if (!dest || !spend(0)) return;
    if (!roll('c', 50)){ const v = trustAdd(-15); toast('망명 시도가 발각될 뻔했다. 뜻을 이루지 못했다.', [[`신뢰 ${v}`,false]], true); return; }
    const old = G.pfac, follow = [];
    for (const p of npcs().filter(p => p.fac===old && p.city===G.city && !p.army && (isSworn(p.id) || bond(p.id)>=70))) if (Math.random()<.6){ p.fac = fid; p.city = dest.id; follow.push(p.n); }
    G.flags.defected = 1;
    joinFaction(fid, `그대는 ${facName(old)}을(를) 떠나 ${facName(fid)}에 몸을 의탁했다.${follow.length ? ' '+follow.join(', ')+'이(가) 뒤따랐다.' : ''}`, Math.max(0, G.rank-1));
    G.city = dest.id; me().city = dest.id; G.sel = dest.id;
    news(`${J(me().n,'이')} ${facName(fid)}(으)로 망명했다.`, true, true);
  },
  independence(force){
    if (G.role!=='officer' || !G.gov || G.inArmy) return;
    if (!force && (G.gov!==G.city || !spend(0))) return;
    const c = city(G.gov), old = G.pfac;
    G.city = c.id; me().city = c.id;
    const follow = [];
    for (const p of npcs().filter(p => p.fac===old && !p.army && (isSworn(p.id) || bond(p.id)>=60))) if (Math.random()<.55){ p.fac = 'tmp'; follow.push(p); }
    createPlayerFaction();
    c.owner = G.pfac; c.gov = null; G.gov = null; c.troops += G.troops; G.troops = 0;
    follow.forEach(p => { p.fac = G.pfac; p.city = c.id; p.loy = 70; });
    G.trust = 60; G.gold += 300;
    toast(`${c.n}에서 독립을 선언했다!${follow.length ? ' '+follow.map(p=>p.n).join(', ')+'이(가) 그대를 따랐다.' : ''}`, [['군주 즉위',true]]);
    if (citiesOf(old).length===0) destroyFaction(old);
  },
  revolt(){ if (!Revolt.can() || !spend(0)) return; Revolt.go(); },
  militia(){ if (!Militia.can()) return; const c = Militia.cost(); if (!spend(c)) return; G.militia = Militia.lv() + 1; toast(`군영을 넓혔다. 이제 의병을 ${fmt(troopCap())}까지 거느릴 수 있다.`, [[`의병 한도 ${fmt(troopCap())}`, true], [`금 -${c}`, false]]); },
  raise(target){
    const t = city(target); if (G.role!=='ronin' || G.troops<500 || !(t.id===G.city || city(G.city).adj.includes(t.id))) return;
    if (!spend(0)) return; G.toast = null;
    beginRaise(target);
  }
};
function joinFaction(fid, msg, rank){
  G.pfac = fid; me().fac = fid; G.role = 'officer'; G.tutPending = 1; G.rank = rank ?? (Math.max(me().m,me().i,me().l)>=90 ? 1 : 0); PlayerRank.start();
  G.trust = 60; G.gov = null;
  const rt = (G.retinue||[]).map(person).filter(p => p && p.fac==='free' && active(p)); for (const p of rt){ p.fac = fid; p.city = G.city; p.loy = Math.max(p.loy, 75); } G.retinue = [];
  if (rt.length) msg = (msg||'') + ` ${rt.map(p=>p.n).join(', ')}도 함께 출사했다.`;
  for (const p of npcs()) if (p.fac===fid && (G.bond[p.id]??0) < 15) G.bond[p.id] = 15;
  newMission();
  if (msg) toast(msg, [['출사',true]]);
}

