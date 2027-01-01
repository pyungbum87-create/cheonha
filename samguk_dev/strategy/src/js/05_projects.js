/* =====================================================================
   대형 사업: 성마다 한 번에 하나씩, 몇 달에 걸쳐 짓는다. 지은 시설은 성에 남는다(성을 빼앗기면 적의 것이 된다).
   큰 세력이 쌓아 둔 금을 쓰는 곳. 시설마다 달마다 유지비가 든다.
   ===================================================================== */
const WORKS = {
  tun:{ n:'둔전', gl:'둔', cost:c => 1800 + c.dev*120, mo:6, up:10, d:'병사가 농사를 짓는다. 성 안 군량 상한 +3개월, 장정(징병 인구) 상한·회복 +30%.' },
  si:{ n:'대시장', gl:'시', cost:c => 2400 + c.dev*220, mo:8, up:0, need:c => c.dev >= 5 ? '' : '개발 5 이상', d:'큰 저잣거리를 연다. 이 성 세금 +25%.' },
  ying:{ n:'병영', gl:'영', cost:c => 2600 + c.dev*150, mo:8, up:20, d:'병사가 묵을 큰 군영. 이 성 최대 병력 +30%, 달마다 병력 회복 +50%.' },
  gwan:{ n:'관문 요새', gl:'관', cost:c => 3000 + c.dev*100, mo:9, up:15, d:'성 밖에 관문과 망루를 쌓는다. 성벽 상한 +40, 이 성을 지키는 싸움에서 힘 +8%.' },
  hak:{ n:'태학', gl:'학', cost:() => 5000, mo:12, up:25, one:1, d:'나라의 큰 학당(나라에 하나). 해마다 이 성에 있는 우리 장수 셋의 지략 또는 정무 +1.' },
  gung:{ n:'궁궐 증축', gl:'궁', cost:() => 8000, mo:12, up:30, one:1, cap:1, d:'도읍에만(나라에 하나). 군주의 위엄이 선다. 해마다 민심 +4, 우리 장수 모두 충성 +2.' }
};
/* 나라 살림의 지출(금 소모처): 세력이 클수록, 금을 쌓아 둘수록 커진다. 손을 놓아도 금이 끝없이 쌓이지 않게 한다 */
const OFF_PAY = { gun:30, gunS:15, sang:25, sangS:10, elite:8 };
// 이번 달 세금 수입(군주): 성 세금 × 민심·난이도 × 조정 × 세금 감면. 성이 셋 이하면 최소 수입 보장
function incomeNow(){ const nC0 = citiesOf(G.pfac).length; return Math.max(Math.round(citiesOf(G.pfac).reduce((a,c)=>a+cityTax(c.dev)*taxW(c),0)*taxMul()*courtIncMul()*((G.taxCut||0) > mi() ? .6 : 1)), nC0 <= 3 ? Math.round((140 + nC0*50)*dif().inc) : 0); }
const treasuryCap = () => Math.max(3000, Math.round((G.lastIncome || (G.role==='ruler' && G.pfac ? incomeNow() : 0))*12));
function upkeepParts(){
  const ps = npcs().filter(p => p.fac===G.pfac && active(p)), C = G.court;
  const troops = Math.round(totalTroops(G.pfac)/1000*2), salary = Math.round(ps.reduce((a, p) => a + 2 + rkOf(p)*1.5, 0));
  let office = 0; if (C){ if (courtP(C.gun)) office += OFF_PAY.gun; if (courtP(C.sang)) office += OFF_PAY.sang; office += C.gunS.filter(courtP).length*OFF_PAY.gunS + C.sangS.filter(courtP).length*OFF_PAY.sangS + C.elite.filter(courtP).length*OFF_PAY.elite; }
  office = Math.round(office*Math.min(1, citiesOf(G.pfac).length/5)); // 작은 나라는 관직 녹봉도 작다(성 5개 이상이면 전액)
  const corps = Object.values(G.corpsLv||{}).reduce((a, v) => a + v*v*3, 0) + Elite.upkeep(), works = worksUp(G.pfac);
  const merc = frontsOf(G.pfac).reduce((a, F) => a + (frState(F.id).merc ? mercCost(F) : 0), 0);
  const cap = treasuryCap(), leak = G.gold > cap ? Math.round((G.gold - cap)*.04) : 0;
  return { troops, salary, office, corps, works, merc, leak, cap, total: troops + salary + office + corps + works + merc + leak };
}
const UP_LB = [['troops','병사 군량'],['salary','장수 녹봉(계급)'],['office','관직 녹봉'],['corps','정예 병종'],['works','시설 유지'],['merc','객군'],['leak','국고 넘침(부패)']];
const hasW = (c, k) => !!(c && c.bld && c.bld[k]);
const worksUp = fid => citiesOf(fid).reduce((a, c) => a + Object.keys(c.bld||{}).reduce((b, k) => b + (WORKS[k] ? WORKS[k].up : 0), 0), 0);
const taxW = c => (hasW(c, 'si') ? 1.25 : 1)*(c.unrest >= mi() ? .5 : 1)*Emperor.tax(c);
function workWhyNot(c, k){ const W = WORKS[k]; if (!W) return '없는 사업';
  if (hasW(c, k)) return '완공됨'; if (c.work) return `${WORKS[c.work.k].n} 공사 중`;
  if (W.need && W.need(c)) return W.need(c);
  if (W.cap && capitalOf(c.owner)!==c.id) return '도읍에만';
  if (W.one && citiesOf(c.owner).some(o => hasW(o, k) || (o.work && o.work.k===k))) return '나라에 하나뿐';
  if (besieged(c.id)) return '포위 중'; return ''; }
// 공사가 끝났는가(달마다 모든 성). 성 주인이 바뀌면 짓던 공사는 무너진다
function workStep(c, f, pr){ if (!c.work) return; if (c.work.f!==f.id){ delete c.work; return; }
  if (mi() >= c.work.at){ const k = c.work.k; c.bld = c.bld || {}; c.bld[k] = 1; delete c.work; if (k==='gwan') c.wall = Math.min(maxWall(c), c.wall + 20);
    if (f.id===pr) news(`${c.n}의 ${WORKS[k].n} 공사가 끝났다! ${WORKS[k].d.split('.')[1] ? WORKS[k].d.split('. ').slice(1).join('. ') : ''}`, true, true); } }
const cityCap = c => Math.round((c.dev*2200 + 3000)*(hasW(c, 'ying') ? 1.3 : 1));
const besieged = cid => G.armies.some(a => a.state==='siege' && a.to===cid);
const travel = (a,b) => { const A = city(a), B = city(b); return Math.hypot(A.x-B.x, A.y-B.y) > 24 ? 2 : 1; };
const dist = (a,b) => { const A = city(a), B = city(b); return Math.hypot(A.x-B.x, A.y-B.y); };
const wavg = (list, k) => { const t = list.reduce((s,a)=>s+a.troops,0) || 1; return list.reduce((s,a)=>s+a[k]*a.troops,0)/t; };
const notable = p => PEOPLE_RAW.some(r => r[0]===p.id) || p.fam;
const playerCity = () => G.inArmy ? null : G.city;
function armyName(a){ const g = a.gens.map(person).find(p => p && p.alive); return `${g ? g.n : facName(a.fac).replace(/군$/,'')} 군단`; }
function visible(cid){
  const c = city(cid);
  if (G.scout && G.scout[cid] >= mi()) return true;
  if (!G.pfac) return cid===G.city || city(G.city).adj.includes(cid);
  if (c.owner===G.pfac || allied(G.pfac, c.owner)) return true;
  if (G.armies.some(a => a.fac===G.pfac && (a.to===cid))) return true;
  return c.adj.some(a => city(a).owner===G.pfac) || city(G.city).adj.includes(cid);
}
const armyVisible = a => a.fac===G.pfac || (G.pfac && (city(a.to).owner===G.pfac || visible(a.to) || visible(a.from))) || (!G.pfac && (a.to===G.city || a.from===G.city));
/* 계략은 한 달에 한 번(유언비어·화계·내응·이간·회유 모두) */
const plotUsed = () => ((G.flags||{}).plotM)===mi();
function plotMark(){ (G.flags || (G.flags = {})).plotM = mi(); }
const plotRange = cid => { const c = city(cid); if (!c.owner || c.owner===G.pfac || allied(G.pfac, c.owner)) return false; return G.role==='ruler' ? c.adj.some(a => city(a).owner===G.pfac) : city(G.city).adj.includes(cid) || G.armies.some(a => a.player && a.to===cid); };
function news(t, major, mine){ t = Dynasty.fix(JF(t)); G.mnews.push({ t, mine:!!mine }); if (major) { G.chron.push({ y:G.year, m:G.month, t }); if (G.chron.length > 500) G.chron.splice(0, 150); } }

/* 2026-12-07 이름 뒤 괄호(동명이인 구분용 '한복(낙양 태수)')는 화면에 안 보이게: 등용해도 '(어디 태수)'가 남던 문제 */
const baseName = n => String(n).replace(/\s*\([^)]*\)\s*$/, '');
/* 인물 만들기. fill(): 예전 저장에 없는 인물(2026-12-28 후기 장수·황건 160명)을 이어하기 때 채워 넣는다.
   이미 어른인 사람은 재야로 들어오고, 아직 어린 사람은 나이가 차면 나온다 */
class PeopleFill {
  static make(r, f, cityId, y){
    const [id,n,b,d,m,i,l,c,tr,,ap0] = r, sc = y;
    return { id, n: baseName(n), fac:f, city:cityId, b, d, m, i, l, c, g:JEONG[id]||Math.round((i+c)/2), tr, tr2:TRAITS2[id]||[], female:FEMALE.includes(id), wtype:WPN[id]||'geom', gear:[], ap: ap0 || b+16, alive: d >= sc, active:false, loy:ri(60,85), army:null };
  }
  static fill(){
    let n = 0; if (!G || !G.people) return;
    for (const r of PEOPLE_DEF){ if (G.people[r[0]] || r[3] <= G.year) continue;
      const e = careerAt(r[0], G.year), F = G.facs[e[1]], c = city(e[2]); if (!c) continue;
      G.people[r[0]] = PeopleFill.make(r, G.mode!=='virtual' && F && F.alive && e[1]!==G.pfac ? e[1] : 'free', e[2], G.year); if (G.bond) G.bond[r[0]] = 0; n++; }
    if (n) activate(true);
  }
}
function initWorld(sc){
  const S = SCEN[sc], ownerOf = {};
  for (const [f, cs] of Object.entries(S.own)) for (const c of cs) ownerOf[c] = f;
  CITY_RAW.forEach(([id,n,x,y,dev,adj]) => { const o = ownerOf[id] || null;
    G.cities[id] = { id, n, x, y, dev, adj:[...adj], owner:o, troops: o ? dev*1500 + 1500 : dev*300 + 700, gov:null, wall:0, pool:dev*400, morale:100 }; });
  allCities().forEach(c => { c.wall = maxWall(c); c.adj.forEach(a => { if (!G.cities[a].adj.includes(c.id)) G.cities[a].adj.push(c.id); }); });
  TribeCity.ensure();
  FAC_RAW.forEach(([id,seal,color]) => G.facs[id] = { id, seal, color, ruler:S.rulers[id]||null, alive:!!S.rulers[id], gold:600, ally:{} });
  for (const r of PEOPLE_DEF){
    const e = careerAt(r[0], sc); let f = e[1];
    if (f!=='free' && !S.rulers[f]) f = 'free';
    G.people[r[0]] = PeopleFill.make(r, f, e[2], sc);
  }
  const SK = { mu:'m', ji:'i', yong:'l', in:'c', jeong:'g' };
  for (const [pid, eq] of Object.entries(EQUIP0)){ const p = G.people[pid]; if (!p) continue;
    for (const gid of [eq.weapon, eq.horse, eq.book]) if (gid && GEAR[gid]){ const [gn, slot, bonus] = GEAR[gid]; p.gear.push(gn); for (const [k, v] of Object.entries(bonus||{})) p[SK[k]] = Math.min(Math.max(p[SK[k]]||0, 95), (p[SK[k]]||0) + v*5); } }
  for (const [f, rid] of Object.entries(S.rulers)){
    const p = G.people[rid]; p.fac = f; p.alive = true; if (p.ap > sc) p.ap = sc;
    if (G.cities[p.city].owner!==f) p.city = S.own[f][0];
    G.cities[p.city].troops += 3000;
  }
  for (const f of Object.values(G.facs)) if (f.alive){ const r = person(f.ruler); f.seal = SEALS[surnameOf(r.n)] || f.seal; }
  activate(true);
}
function activate(ff){
  for (const p of Object.values(G.people)){
    if (p.active || p.court || !p.alive || G.year < p.ap) continue;
    p.active = true;
    const par = PARENT[p.id] && person(PARENT[p.id]);
    if (par && active(par) && par.fac!=='free' && G.facs[par.fac] && G.facs[par.fac].alive){ p.fac = par.fac; p.city = par.army ? (capitalOf(par.fac) || p.city) : par.city; }
    else if (p.fac==='local') p.fac = city(p.city).owner || 'free';
    else if (p.fac!=='free' && !(G.facs[p.fac] && G.facs[p.fac].alive)) p.fac = 'free';
    if (p.fac!=='free' && city(p.city).owner!==p.fac){ const c = capitalOf(p.fac); if (c) p.city = c; }
    if (!ff && OFFICER_PICKS.some(o => o[0]===p.id)) news(`${J(p.n,'이')} 세상에 이름을 드러냈다 (${p.fac==='free'?'재야':facName(p.fac)}).`, true, p.fac===G.pfac);
  }
}
function capitalOf(f){
  const F = fac(f); if (!F) return null;
  const r = person(F.ruler);
  if (r && city(r.city) && city(r.city).owner===f) return r.city;
  const cs = citiesOf(f); return cs.length ? cs.sort((a,b)=>b.troops-a.troops)[0].id : null;
}

