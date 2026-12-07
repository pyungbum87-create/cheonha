/* =====================================================================
   전선: 성 하나하나가 아니라 적과 맞닿은 지역 전선을 밀고 당긴다.
   매달 전선마다 밀어붙일지 버틸지 정하고, 밀어붙일 때는 원정길(길 고르기·고비 셋)을 거친다.
   막대가 끝까지 밀리면 그 전선의 성을 두고 결전(공성/수성)이 벌어진다.
   ===================================================================== */
const FR_DIR = new Proxy({}, { get:(o, k) => k });
const cen = L => L.length ? [L.reduce((a, c) => a + c.x, 0)/L.length, L.reduce((a, c) => a + c.y, 0)/L.length] : [0, 0];
// 적 한 나라와 맞닿은 경계를 축(우리→적)에 수직으로 셋(북부·중원·남부)까지 나눈다
function theaterAxis(myB, foB){
  const cm = cen(myB), cf = cen(foB); let ux = cf[0] - cm[0], uy = cf[1] - cm[1]; const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L;
  let vx = -uy, vy = ux; const vert = Math.abs(vy) >= Math.abs(vx); if ((vert && vy < 0) || (!vert && vx < 0)){ vx = -vx; vy = -vy; }
  return { cm, cf, u:[ux, uy], v:[vx, vy], names: vert ? ['북부','중원','남부'] : ['서부','중원','동부'], mid:[(cm[0] + cf[0])/2, (cm[1] + cf[1])/2] };
}
function frontsOf(fid){
  if (!fid || !G.facs[fid]) return [];
  const groups = {};
  for (const c of citiesOf(fid)) for (const nid of c.adj){ const n = city(nid); if (!n.owner || n.owner===fid || !hostile(fid, n.owner)) continue; (groups[n.owner] = groups[n.owner] || []).push([c, n]); }
  const out = [];
  for (const [ef, pairs] of Object.entries(groups)){
    const ax = theaterAxis([...new Set(pairs.map(p => p[0]))], [...new Set(pairs.map(p => p[1]))]);
    const pv = pr => ((pr[0].x + pr[1].x)/2 - ax.mid[0])*ax.v[0] + ((pr[0].y + pr[1].y)/2 - ax.mid[1])*ax.v[1];
    const sorted = pairs.slice().sort((a, b) => pv(a) - pv(b)), n = sorted.length, k = n >= 5 ? 3 : n >= 2 ? 2 : 1;
    const parts = []; for (let q = 0; q < k; q++) parts.push(sorted.slice(Math.floor(q*n/k), Math.floor((q + 1)*n/k)));
    const nm = k===3 ? ax.names : k===2 ? [ax.names[0], ax.names[2]] : [ax.names[1]];
    parts.forEach((P, q) => { if (!P.length) return; const id = ef + '|' + ['a','b','c'][k===2 && q===1 ? 2 : k===1 ? 1 : q];
      out.push({ id, ef, sec: nm[q], dk: nm[q], my:[...new Set(P.map(p => p[0].id))], foe:[...new Set(P.map(p => p[1].id))], pairs: P.map(p => [p[0].id, p[1].id]), name: `${facName(ef)} · ${nm[q]} 전선`, axis: ax }); });
  }
  return out;
}
function frState(id){ G.fronts = G.fronts || {}; const S = G.fronts[id] || (G.fronts[id] = { p:0, gens:[], st:'hold', bonus:0 }); if (!S.r){ S.r = { van:S.gens[0]||null, adv:S.gens[1]||null, rear:S.gens[2]||null }; } if (S.sup==null) S.sup = 3; return S; }
/* 전선 체계
   단계: 위기(-100~-70) · 열세 · 대치(-30~30) · 우세 · 돌파 직전(70~100)
   장수 세 자리: 선봉(무력·통솔 → 미는 힘) · 군사(지략 → 적의 공세를 꺾고 원정길 판정) · 후방(정치 → 군량 소모를 줄임)
   군량: 공세 한 달에 1개월분. 버티면 조금 찬다. 바닥나면 공세가 약해진다. 큰길로 가면 +1, 산길은 -1 */
const FR_ROLES = { van:['선봉','선','m','무력·통솔이 높을수록 세게 민다'], adv:['군사','군','i','지략이 높을수록 적의 공세를 꺾고 원정길 판정이 좋아진다'], rear:['후방','후','g','정치가 높을수록 군량을 아낀다'] };
function frPhase(p){ return p <= -70 ? ['위기','bad'] : p < -30 ? ['열세','warn'] : p <= 30 ? ['대치',''] : p < 70 ? ['우세','good'] : ['돌파 직전','hot']; }
function frRoleP(F, S, k){ const p = person(S.r[k]); if (!p || !active(p) || p.fac!==G.pfac || p.army) return null; if (p.id===G.pid ? !(F.my.includes(G.city) && !G.inArmy) : !F.my.includes(p.city)) return null; return p; }
function frSetRole(id, k, gid){ const S = frState(id); for (const o of Object.values(G.fronts)) for (const r of Object.keys(o.r||{})) if (o.r[r]===gid) o.r[r] = null; S.r[k] = gid || null; S.gens = Object.values(S.r).filter(Boolean); }
/* 전선 지형: 그 전선에 걸친 성들의 땅이 싸움의 성격을 정한다 */
const FR_TERR = { plain:['평야','평',1.15,'밀고 밀리는 폭이 크다. 선봉의 힘이 그대로 드러난다.'], mountain:['산악','산',.7,'밀리는 폭이 작다. 버티면 적의 공세가 반쯤만 통한다. 산길 원정 +4.'], river:['강','강',.85,'강을 건너 미는 쪽이 힘들다. 물길 원정 +5. 버티는 쪽 손실이 적다.'] };
function frTerr(F){ const L = [...F.my, ...F.foe].map(id => TERRAIN[id] || 'plain'), n = L.length, m = L.filter(t => t==='mountain').length, r = L.filter(t => t==='river').length; return m >= n/3 && m >= r ? 'mountain' : r >= n/3 ? 'river' : 'plain'; }
/* 적의 낌새: 적도 달마다 전선별로 수비·공세·집결(큰 공세)을 정한다. 군사의 지략이 높으면 미리 읽힌다 */
const FR_INT = { hold:['수비 태세','', '적은 이번 달 지킬 생각이다. 밀기 좋은 때다.'], push:['공세 준비','warn','적이 밀고 나올 것이다.'], mass:['대군 집결','bad','적이 이 전선에 힘을 모았다. 버티면 적이 크게 다치고, 맞밀면 크게 밀린다.'] };
function frPlanFoe(FS){
  const by = {}; for (const F of FS) (by[F.ef] = by[F.ef] || []).push(F);
  for (const [ef, L] of Object.entries(by)){
    const br = brain(ef), a = br ? br.a : .4, ev = L.map(F => [F, frEval(F)]), weak = ev.slice().sort((x, y) => x[1].ratio - y[1].ratio)[0][0];
    for (const [F, e] of ev){ const S = e.S, timid = e.ratio > .68;
      S.fNext = timid ? (Math.random() < .15 ? 'push' : 'hold') : F===weak && Math.random() < .3 + a*.5 ? 'mass' : Math.random() < .25 + a*.35 ? 'push' : 'hold';
      const adv = frAdv(F, S); S.fKnown = ((G.spy||{})[ef] > mi()) || Math.random() < clamp(.3 + ((adv ? adv.i : 35) - (e.en.best ? e.en.best.i : 50))/80 + (adv ? .15 : 0), .08, .95); }
  }
}
/* 부장: 전선마다 넷까지. 한 사람당 미는 힘이 조금씩 오른다 (무력·통솔 평균 80이면 +4%). 결전이 나면 함께 출진한다 */
function frDeps(F, S){ const used = new Set(Object.values(S.r||{}).filter(Boolean)); return (S.deps||[]).map(person).filter(p => p && active(p) && p.fac===G.pfac && !p.army && !used.has(p.id) && (p.id===G.pid ? F.my.includes(G.city) && !G.inArmy : F.my.includes(p.city))); }
const frDepK = (F, S) => 1 + frDeps(F, S).reduce((a, p) => a + (p.m + p.l)/2/100*.05, 0);
/* 금을 쓰는 곳: 진지(덜 밀림)·병종 숙련(미는 힘)·첩보망(적의 낌새가 늘 보임)·객군(달마다 돈을 내는 용병, 힘 +15%) */
const FR_INV = {
  fort:{ n:'진지 구축', gl:'진', max:3, cost:(F, S) => 180*((S.fort||0) + 1), lv:(F, S) => S.fort||0, d:'목책과 참호를 판다. 단계마다 버틸 때 12% 덜 밀린다. 전선이 무너지면 한 단계 잃는다.', ok:(F, S) => (S.fort||0) < 3, go:(F, S) => { S.fort = (S.fort||0) + 1; } },
  drill:{ n:'병종 숙련', gl:'숙', max:10, cost:(F, S) => drillCost(((G.corpsLv||{})[S.corps])||0), lv:(F, S) => ((G.corpsLv||{})[S.corps])||0, d:'이 전선의 정예 병종을 조련한다. 미는 힘 1~3단계 +4%씩, 4~10단계 +3%씩. 5단계: 버틸 때 10% 덜 밀림 · 8단계: 이 전선 우리 병사 소모 -15% · 성 싸움에서 단계마다 힘 +2%. 병종을 다른 전선으로 옮겨도 남는다.', ok:(F, S) => !!frCorps(F, S) && (((G.corpsLv||{})[S.corps])||0) < 10, go:(F, S) => { G.corpsLv = G.corpsLv || {}; G.corpsLv[S.corps] = (G.corpsLv[S.corps]||0) + 1; } },
  spy:{ n:'첩보망', gl:'첩', max:1, cost:() => 150, lv:(F) => (G.spy||{})[F.ef] > mi() ? 1 : 0, d:'이 적의 진영에 세작을 심는다. 여섯 달 동안 이 적의 모든 전선에서 낌새가 읽힌다.', ok:(F) => !((G.spy||{})[F.ef] > mi()), go:(F) => { G.spy = G.spy || {}; G.spy[F.ef] = mi() + 6; for (const o of frontsOf(G.pfac)) if (o.ef===F.ef) frState(o.id).fKnown = true; } },
  merc:{ n:'객군 고용', gl:'객', max:1, cost:(F, S) => S.merc ? 0 : mercCost(F), lv:(F, S) => S.merc ? 1 : 0, d:'떠돌이 무사·용병을 산다. 고용하는 동안 이 전선 힘 +15%. 다음 달부터 달마다 같은 값을 유지비로 내고, 금이 모자라면 떠난다. 고용 중에 누르면 해고.', ok:() => true, go:(F, S) => { S.merc = S.merc ? 0 : 1; } }
};
function frInvest(id, k){ const F = frontsOf(G.pfac).find(f => f.id===id), I = FR_INV[k]; if (!F || !I || G.role!=='ruler') return; const S = frState(id); if (!I.ok(F, S)) return; const c = I.cost(F, S); if (G.gold < c) return toast('금이 모자란다. 투자 탭 위의 후원(광고)으로 군자금을 받을 수 있다.', [], true); G.gold -= c; const was = k==='merc' && S.merc; I.go(F, S); Snd.sfx('coin'); toast(was ? `${F.sec} 전선 · 객군을 해고했다` : `${F.sec} 전선 · ${I.n}`, c ? [[`금 -${fmt(c)}`, false]].concat(k==='merc' ? [[`다음 달부터 월 ${fmt(c)}`, false]] : []) : []); }
// 숙련 비용: 1~3단계는 싸고(220·440·660), 그 뒤로 가파르게 오른다(10단계까지 합 약 3만 7천)
const drillCost = lv => Math.round(220*(lv + 1)*(1 + Math.max(0, lv - 2)*.5));
const drillK = lv => 1 + .04*Math.min(lv, 3) + .03*Math.max(0, lv - 3);
const frSupCost = (F, S) => Math.round(frEval(F).me_.t/1000*6 + 40);
const frPow = (ids, gens, fid) => { const t = ids.reduce((s, id) => s + (city(id).troops||0), 0); const g = (gens && gens.length ? gens.map(person).filter(Boolean) : ids.map(id => bestGen(id, fid)).filter(Boolean)); const best = g.sort((a, b) => (b.m + b.l) - (a.m + a.l))[0]; return { t, k: genFactor(best), best }; };
const mercCost = F => 80 + Math.round(frPow(F.my, null, G.pfac).t/1000*5);
function frEval(F){
  const S = frState(F.id), van = frRoleP(F, S, 'van'), me_ = frPow(F.my, van ? [van.id] : [], G.pfac), en = frPow(F.foe, null, F.ef);
  if (van) me_.k = .6 + (van.m*1.2 + van.l*.8)/500;
  me_.k *= frDepK(F, S);
  if (S.rift > 0) en.k *= .8;
  if (S.mole > 0) en.k *= .88;
  if (S.merc && G.role==='ruler') me_.k *= 1.15;
  if (lg('mu') >= 4) me_.k *= 1.06;
  if (G.role==='ruler') me_.k *= frPairK(S);
  const a = Math.pow(me_.t, .8)*me_.k, b = Math.pow(en.t, .8)*en.k; // 병력의 이점은 점점 줄어든다: 두 배의 병력이 두 배의 힘은 아니다
  return { S, me_, en, ratio: a/(a + b || 1) };
}
