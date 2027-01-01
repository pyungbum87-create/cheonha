/* ---------------- 계절 과업(군주): 철마다(3달) 지금 형편에 맞는 목표 셋. 하나마다 금·명망, 셋 다 하면 명망·민심 더 ---------------- */
const SEASON_N = ['봄','여름','가을','겨울'];
const seasonId = () => G.year*4 + Math.floor((G.month-1)/3);
const sqWorks = () => citiesOf(G.pfac).reduce((a, c) => a + Object.keys(c.bld||{}).length + (c.work ? 1 : 0), 0);
const sqOfficers = () => npcs().filter(p => p.fac===G.pfac && active(p)).length;
const sqEnemyNb = () => citiesOf(G.pfac).some(c => c.adj.some(a => city(a).owner && hostile(G.pfac, city(a).owner)));
const SQ = {
  take:{ n:'성 하나를 빼앗아라', ok:sqEnemyNb, cur:() => citiesOf(G.pfac).length, g:1, gold:600, ren:40 },
  win:{ n:'싸움에서 두 번 이겨라', ok:sqEnemyNb, cur:() => G.wins||0, g:2, gold:400, ren:30 },
  front:{ n:'전선 하나를 크게 밀어붙여라', ok:() => frontsOf(G.pfac).length > 0 && Math.max(0, ...frontsOf(G.pfac).map(F => frState(F.id).p)) < 60, cur:() => Math.max(0, ...frontsOf(G.pfac).map(F => frState(F.id).p)), goal:b => Math.min(100, Math.max(50, b + 40)), gold:350, ren:25 },
  dev:{ n:'성을 세 번 개발하라', ok:() => citiesOf(G.pfac).some(c => c.dev < 10), cur:() => cntOf('a_develop'), g:3, gold:250, ren:20 },
  recruit:{ n:'인재 한 명을 얻어라', ok:() => true, cur:sqOfficers, g:1, gold:250, ren:25 },
  build:{ n:'대형 사업을 하나 시작하라', ok:() => G.gold >= 2500, cur:sqWorks, g:1, gold:200, ren:30 },
  drill:{ n:'정예 병종을 한 단계 조련하라', ok:() => frontsOf(G.pfac).some(F => frCorps(F, frState(F.id))), cur:() => Object.values(G.corpsLv||{}).reduce((a, b) => a + b, 0), g:1, gold:200, ren:20 },
  plot:{ n:'계략을 한 번 성공시켜라', ok:sqEnemyNb, cur:() => G.plotWins||0, g:1, gold:300, ren:25 },
  trust:{ n:'민심을 70까지 끌어올려라', ok:() => G.trust < 66, cur:() => G.trust, abs:1, g:70, gold:250, ren:25 },
  duel:{ n:'일기토에서 이겨라', ok:() => sqEnemyNb() && me().m >= 70, cur:() => G.duels||0, g:1, gold:300, ren:30 },
  troops:{ n:'총병력을 1할 늘려라', ok:() => true, cur:() => totalTroops(G.pfac), pct:.1, gold:250, ren:20 }
};
function sqGoal(t){ const Q = SQ[t.k]; return Q.goal ? Q.goal(t.base) : Q.abs ? Q.g : Q.pct ? Math.round(t.base*(1 + Q.pct)) : t.base + Q.g; }
function sqNew(){
  const ks = shuffle(Object.keys(SQ).filter(k => SQ[k].ok())).slice(0, 3);
  G.sq = { s:seasonId(), tasks:ks.map(k => ({ k, base:SQ[k].cur(), done:0 })), all:0 }; cntAdd('sqN', ks.length); for (const k of ks) cntAdd('sqn_' + k);
  news(`${SEASON_N[(G.month-1)/3|0]}의 과업이 정해졌다: ${ks.map(k => SQ[k].n).join(' · ')}`, false, true);
}
// 달마다·행동 뒤: 끝낸 과업에 보상을 주고, 철이 바뀌면 새 과업
function sqCheck(newMonth){
  if (!G || G.role!=='ruler' || !G.pfac || !citiesOf(G.pfac).length) return;
  if (!G.sq || G.sq.s!==seasonId()){ if (newMonth || !G.sq) sqNew(); return; }
  for (const t of G.sq.tasks){ if (t.done) continue; const Q = SQ[t.k]; if (Q.cur() >= sqGoal(t)){ t.done = 1; cntAdd('sq'); cntAdd('sq_' + t.k); G.gold += Q.gold; G.renBonus = (G.renBonus||0) + Q.ren;
    Snd.sfx('coin'); toast(`과업 완수 「${Q.n}」`, [[`금 +${fmt(Q.gold)}`, true], [`명망 +${Q.ren}`, true]]); news(`과업 완수: ${Q.n}`, false, true); } }
  if (!G.sq.all && G.sq.tasks.length && G.sq.tasks.every(t => t.done)){ G.sq.all = 1; cntAdd('sqAll'); G.renBonus = (G.renBonus||0) + 40; G.trust = clamp(G.trust + 3); toast('이번 철 과업을 모두 이뤘다!', [['명망 +40', true], ['민심 +3', true]]); }
}
/* ---------------- 장수끼리의 관계: 같은 성·전선에서 성격 궁합대로 친분·원한이 쌓이고, 결의·반목·이탈 사건이 스스로 터진다 ---------------- */
const PCOMP = { uiri:{ uiri:8, onhwa:6, yongjang:4, yasim:-10, gyohwal:-6 }, sinjung:{ sinjung:4, gyohwal:4, onhwa:3, yongjang:-8 }, yongjang:{ yongjang:6, yasim:2, gyohwal:-6 },
  gyohwal:{ gyohwal:2, yasim:2 }, onhwa:{ onhwa:4, sinjung:3, yasim:-4 }, yasim:{ yasim:-8 } };
const pcomp = (a, b) => (PCOMP[a] && PCOMP[a][b]) ?? (PCOMP[b] && PCOMP[b][a]) ?? 0;
const rkey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
function nrel(a, b){ G.nrel = G.nrel || {}; const k = rkey(a, b); if (G.nrel[k]==null){ const h = BONDS.find(x => (x[0]===a && x[1]===b) || (x[0]===b && x[1]===a));
  G.nrel[k] = h ? (h[2] >= 0 ? Math.min(90, h[2]) : Math.max(-90, h[2] - 10)) : Math.round(pcomp(persOf(person(a)), persOf(person(b)))*1.5); } return G.nrel[k]; }
function nrelAdd(a, b, v){ const k = rkey(a, b); nrel(a, b); G.nrel[k] = Math.max(-100, Math.min(100, G.nrel[k] + v)); return G.nrel[k]; }
const npairOf = (a, b) => ((G.npair || {})[rkey(a, b)]) || '';
// 한 전선에 선 장수들 사이의 결의(+6%)·반목(-7%)
function frPairK(S){ const ids = [...new Set([...(S.gens||[]), ...Object.values(S.r||{})].filter(Boolean))]; let k = 1;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++){ const pr = npairOf(ids[i], ids[j]); if (pr==='sworn') k *= 1.06; else if (pr==='feud') k *= .93; } return Math.max(.8, Math.min(1.2, k)); }
const REL_PLEDGE = { uiri:'{b}, 그대와는 생사를 함께하고 싶소. 오늘부터 형제가 됩시다.', sinjung:'오래 지켜보았소. {b} 같은 이라면 등을 맡길 수 있겠소.', yongjang:'하하! {b}, 그대만 한 사내는 처음이오. 술잔을 들어 형제의 의를 맺읍시다!',
  gyohwal:'{b}, 그대와 나라면 천하를 손바닥 위에서 굴릴 수 있겠구려.', onhwa:'{b}, 이 난세에 마음 맞는 이를 만난 것이 큰 복이오.', yasim:'{b}, 함께 큰 공을 세웁시다. 공은 나누되 뜻은 하나로.' };
const REL_FEUD = { uiri:'{b}의 처신은 의리가 없소. 같은 깃발 아래 설 수 없소!', sinjung:'{b}이(가) 또 멋대로 움직였소. 이대로면 군이 무너집니다.', yongjang:'{b} 그 겁쟁이와는 한 진영에 못 있겠소! 칼로 가립시다!',
  gyohwal:'{b}이(가) 뒤에서 제 험담을 하고 다닌다 들었습니다. 그냥 두실 겁니까?', onhwa:'{b}과(와)는 아무리 애써도 뜻이 맞지 않습니다…', yasim:'{b}이(가) 제 공을 가로챘습니다. 주공께서 가려 주십시오.' };
const relFill = (t, b) => JF(t.replace(/\{b\}/g, b.n));
/* 2026-12-09 사서·연의에서 이미 의형제인 짝(BONDS 넷째 값 1: 도원결의 등)은 처음부터 결의 상태 → '의형제를 맺었다' 사건이 다시 뜨지 않게 */
function seedSworn(){ G.npair = G.npair || {}; for (const x of BONDS) if (x[3]===1 && person(x[0]) && person(x[1]) && !G.npair[rkey(x[0], x[1])]) G.npair[rkey(x[0], x[1])] = 'sworn'; }
function relMonth(){
  if (!G) return; seedSworn();
  if (G.role!=='ruler' || !G.pfac) return;
  const ps = npcs().filter(p => p.fac===G.pfac && active(p) && p.id!==G.pid), byCity = {};
  for (const p of ps) (byCity[p.city] = byCity[p.city] || []).push(p);
  const near = new Set(); for (const F of frontsOf(G.pfac)){ const S = frState(F.id), ids = [...new Set([...(S.gens||[]), ...Object.values(S.r||{})].filter(Boolean))]; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) near.add(rkey(ids[i], ids[j])); }
  for (const L of Object.values(byCity)) for (let i = 0; i < L.length && i < 14; i++) for (let j = i + 1; j < L.length && j < 14; j++) near.add(rkey(L[i].id, L[j].id));
  for (const k of near){ const [a, b] = k.split('|'), pa = person(a), pb = person(b); if (!pa || !pb) continue; nrelAdd(a, b, pcomp(persOf(pa), persOf(pb))*.08 + (Math.random() - .5)*1.6); }
  G.npair = G.npair || {}; if ((G.relEvAt||0) > mi() - 3 || SIM) return;
  // 사건 하나: 결의 → 반목 → 이탈 위기 순으로 찾는다
  const cand = [...near].map(k => [k, G.nrel[k]]).filter(([k]) => { const [a, b] = k.split('|'); return person(a) && person(b) && active(person(a)) && active(person(b)); });
  const sw = cand.find(([k, v]) => v >= 75 && !G.npair[k]);
  if (sw){ const [a, b] = sw[0].split('|').map(person); G.npair[sw[0]] = 'sworn'; a.loy = clamp(a.loy + 5); b.loy = clamp(b.loy + 5); G.relEvAt = mi();
    talkQ({ title:JF(`결의 · ${a.n}과(와) ${b.n}`), bg:'bg_tavern', lines:[[null, JF(`${city(a.city).n}의 밤. ${a.n}과(와) ${b.n}이(가) 술잔을 마주하고 앉았다.`)], [a.id, relFill(REL_PLEDGE[persOf(a)], b)], [b.id, relFill(REL_PLEDGE[persOf(b)], a)], [null, '두 장수가 의형제를 맺었다. 같은 전선에 서면 힘 +6%, 함께 출진하면 사기 +5.']] });
    news(JF(`${a.n}과(와) ${b.n}이(가) 의형제를 맺었다.`), true, true); return; }
  const fd = cand.filter(([k, v]) => v <= -55 && !['feud','apart','calm','sworn'].includes(G.npair[k])).sort((x, y) => x[1] - y[1])[0];
  if (fd){ const [a, b] = fd[0].split('|').map(person); G.npair[fd[0]] = 'feud'; G.relEvAt = mi(); const lo = a.loy <= b.loy ? a : b;
    if (fd[1] <= -80 && lo.loy < 50){ const other = lo===a ? b : a;
      talkQ({ title:`이탈 위기 · ${lo.n}`, bg:'bg_wallnight', lines:[[null, JF(`${J(lo.n,'이')} 짐을 꾸린다는 소식이 들어왔다. ${other.n}과(와)의 원한이 끝내 터진 것이다.`)], [lo.id, relFill(REL_FEUD[persOf(lo)], other)]],
        choices:[{ t:'금 500으로 붙잡는다', sub:`${lo.n} 충성 +20 · 원한 조금 풀림`, cn:'relKeep', arg:lo.id, arg2:other.id }, { t:'떠나게 둔다', sub:JF(`${lo.n}이(가) 떠난다`), cn:'relLet', arg:lo.id }] }); return; }
    talkQ({ title:JF(`반목 · ${a.n}과(와) ${b.n}`), bg:'bg_council', lines:[[null, JF(`${a.n}과(와) ${b.n}의 사이가 험악하다. 군막 안에 칼 소리가 날 지경이다.`)], [a.id, relFill(REL_FEUD[persOf(a)], b)], [b.id, relFill(REL_FEUD[persOf(b)], a)]],
      choices:[{ t:'둘을 불러 중재한다', sub:'금 200 · 원한 +40 풀림 · 둘 다 충성 +2', cn:'relMed', arg:a.id, arg2:b.id }, { t:`${a.n}의 편을 든다`, sub:`${a.n} 충성 +8 · ${b.n} 충성 -12`, cn:'relSide', arg:a.id, arg2:b.id },
        { t:`${b.n}의 편을 든다`, sub:`${b.n} 충성 +8 · ${a.n} 충성 -12`, cn:'relSide', arg:b.id, arg2:a.id }, { t:'떼어 놓는다', sub:JF(`${lo.n}을(를) 다른 성으로 보낸다`), cn:'relSep', arg:lo.id, arg2:(lo===a ? b : a).id }] }); }
}
/* ---------------- 전공 성장: 전선·성 싸움·일기토·계략·다스림으로 경험이 쌓여 능력이 오른다 ----------------
   우리 장수는 이번 판에서 능력마다 +12까지, 내 장수는 세 배 빨리, 평생 능력마다 +40까지 자란다(판이 끝나도 남는다). 높은 능력일수록 한 칸 오르기 어렵다. */
const XP_CAP_N = 12, XP_CAP_CU = 40;
const xpNeed = v => Math.round(20 + v*.6);
const cuCarry = p => { const c = (META.custom||[]).find(x => x.id===p.id); return (c && c.gr) || {}; };
function xpGain(id, k, v){
  const p = person(id); if (!p || !p.alive || id===G.pid || !(p.fac===G.pfac || p.custom)) return;
  if (k==='g' && p.g==null) k = 'i';
  p.xp = p.xp || {}; p.gro = p.gro || {}; p.xp[k] = (p.xp[k]||0) + v*(p.custom ? 3 : 1);
  // 내 장수: 판에 들어올 때 이미 가진 성장(gr0)을 빼고 남은 만큼만 더 자란다(평생 +40)
  const g0 = p.gr0 ? (p.gr0[k]||0) : Math.max(0, (cuCarry(p)[k]||0) - (p.gro[k]||0)), cap = p.custom ? Math.max(0, XP_CAP_CU - g0) : XP_CAP_N;
  while (p.xp[k] >= xpNeed(p[k]||0) && (p.gro[k]||0) < cap && (p[k]||0) < 100){ p.xp[k] -= xpNeed(p[k]||0); p[k] = (p[k]||0) + 1; p.gro[k] = (p.gro[k]||0) + 1; (G.xpUps = G.xpUps || []).push([p.id, k]); }
}
const xpMany = (ids, k, v) => { for (const id of new Set(ids.filter(Boolean))) xpGain(id, k, v); };
// 달마다: 전선에 선 장수(선봉·참모·후방·부장)와 태수가 경험을 쌓는다
function xpMonth(){
  if (!G || !G.pfac) return;
  for (const F of frontsOf(G.pfac)){ const S = frState(F.id), R = S.r || {}, push = S.st==='push' ? 1.5 : 1;
    if (R.van){ xpGain(R.van, 'm', 3*push); xpGain(R.van, 'l', 3*push); }
    if (R.adv) xpGain(R.adv, 'i', 4*push);
    if (R.rear){ xpGain(R.rear, 'g', 3); xpGain(R.rear, 'l', 1); }
    for (const id of (S.gens||[])) if (!Object.values(R).includes(id)){ xpGain(id, 'm', 1.5*push); xpGain(id, 'l', 1.5*push); } }
  for (const c of citiesOf(G.pfac)) if (c.gov && c.gov!==G.pid){ xpGain(c.gov, 'g', 2); xpGain(c.gov, 'c', .7); }
  // 이번 달 오른 능력 알림: 내 장수는 크게, 나머지는 한 줄로
  const U = G.xpUps || []; if (!U.length) return; G.xpUps = [];
  const by = {}; for (const [id, k] of U) (by[id] = by[id] || {})[k] = ((by[id]||{})[k]||0) + 1;
  const txt = id => `${person(id).n} ${Object.entries(by[id]).map(([k, v]) => `${ST[k]}+${v}`).join(' ')}`;
  const cu = Object.keys(by).filter(id => person(id).custom), ot = Object.keys(by).filter(id => !person(id).custom);
  if (cu.length) news(`내 장수가 전공으로 성장했다: ${cu.map(txt).join(', ')}`, true, true);
  if (ot.length) news(`전공으로 능력이 오른 장수: ${ot.slice(0, 6).map(txt).join(', ')}${ot.length > 6 ? ` 외 ${ot.length - 6}명` : ''}`, false, true);
  try { cuKeepGrowth(); } catch(e) {}
}
function relList(id){ const out = []; for (const [k, v] of Object.entries(G.nrel||{})){ const [a, b] = k.split('|'); if (a!==id && b!==id) continue; const o = person(a===id ? b : a); if (!o || !o.alive) continue; if (v >= 50 || v <= -40 || (G.npair||{})[k]) out.push([o, v, (G.npair||{})[k]||'']); }
  return out.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 5); }
function sqCard(){
  if (G.role!=='ruler' || !G.sq) return '';
  const left = 3 - (G.month-1)%3, sn = SEASON_N[(G.month-1)/3|0];
  return `<div class="card sqc"><div class="row between"><b>${sn}의 과업</b><span class="small muted">${left}달 남음 · ${G.sq.tasks.filter(t => t.done).length}/${G.sq.tasks.length}</span></div>
    ${G.sq.tasks.map(t => { const Q = SQ[t.k], g = sqGoal(t), c = Q.cur(), st = Q.abs ? 0 : t.base, pct = t.done ? 100 : Math.max(0, Math.min(100, Math.round((c - st)/Math.max(1, g - st)*100)));
      return `<div class="sqt ${t.done ? 'ok' : ''}"><span class="grow">${t.done ? '✓ ' : ''}${Q.n}<small>금 ${fmt(Q.gold)} · 명망 ${Q.ren}</small></span><i style="--w:${pct}%"></i></div>`; }).join('')}
    <small class="muted">셋 다 이루면 명망 +40 · 민심 +3. 명망은 가문 유산에 쓴다.</small></div>`;
}
function viewArmy(){
  const mine = G.armies.filter(a => a.fac===G.pfac);
  const threats = G.pfac ? G.armies.filter(a => a.fac!==G.pfac && (city(a.to).owner===G.pfac) && a.state!=='return') : [];
  const others = G.armies.filter(a => a.fac!==G.pfac && !threats.includes(a) && armyVisible(a) && a.state!=='return');
  let head = '';
  if (G.role==='officer'){
    const m = G.mission;
    if (m){ const pr = missionProg();
      head += `<div class="card" style="border-left:4px solid var(--gold)"><span class="lbl">주공 ${esc(lordName())}의 명 · ${m.months}개월 남음</span><b style="font-family:var(--display);font-size:18px;font-weight:400">${esc(missionText(m))}</b>
        <span class="small muted">${m.t==='capture'?(pr?'완료':'아직'):m.t==='defend'?'기한까지 지키면 완수':`${fmt(Math.max(0,pr))} / ${fmt(m.goal)}`}</span></div>`; }
    head += `<button class="btn2" data-sheet="dirs" style="margin:0">지침 보기 · 맡은 일 ${(G.dirs||[]).length} · 받을 수 있는 일 ${(G.dirOffer||[]).length}</button>`;
    if (G.campaign && G.campaign.until>=mi() && !G.campaign.used) head += `<div class="card"><b>${city(G.campaign.target).n} 공략 허가</b><span class="small">지원군 ${fmt(G.campaign.support)} · 부장 ${G.campaign.deps}명 · 군량 무상 · ${G.campaign.until-mi()}개월 안에 출진</span>
      <button class="btn fac" data-sheet="campaign" data-arg="${G.campaign.target}" ${G.inArmy?'disabled':''}>출진 계획 세우기</button></div>`;
  }
  head += Dynasty.line();
  if (G.role==='ruler' && !G.sq) sqCheck(true);
  if (G.role==='ruler') head += sqCard() + warRoom();
  if (G.role==='ruler') head += `<details class="card"><summary><b>작전 세우는 법</b></summary><span class="small muted">지도에서 적 성을 눌러 <b>출진</b>을 고르면, 인접한 여러 성에서 장수와 병력을 골라 한꺼번에 보낼 수 있다(합동 공격). 군단은 다음 달 도착해 달마다 공성한다.</span></details>`;
  return `<div class="pane">${head}
    <div class="sec"><h3>우리 군단</h3><span class="small muted">${mine.length}개</span></div>
    ${mine.length ? mine.map(armyCard).join('') : '<p class="small muted">출정 중인 군단이 없다.</p>'}
    <div class="sec"><h3>다가오는 적</h3><span class="small muted">${threats.length}개</span></div>
    ${threats.length ? threats.map(armyCard).join('') : '<p class="small muted">우리 땅을 노리는 군대는 보이지 않는다.</p>'}
    ${others.length ? `<div class="sec"><h3>천하의 전선</h3></div>${others.slice(0,8).map(armyCard).join('')}` : ''}
  </div>`;
}

/* ---------- 인물 ---------- */
// 능력치 다섯 칸: 90+ 금색, 80+ 붉은색, 70+ 먹색, 그 아래는 옅게
const gradeCls = v => v>=90 ? 'g5' : v>=80 ? 'g4' : v>=70 ? 'g3' : v>=50 ? 'g2' : 'g1';
const statBars = p => `<div class="sbars">${[['무용',p.m],['용병',p.l],['지략',p.i],['정무',p.g||p.i],['인망',p.c]].map(([k,v]) => `<div class="${gradeCls(SV(v))}"><span>${k}</span><i><b style="width:${SV(v)}%"></b></i><em>${SV(v)}</em></div>`).join('')}</div>`;
const stat5 = p => `<span class="stat5">${[['무',p.m],['용',p.l],['지',p.i],['정',p.g||p.i],['인',p.c]].map(([k,v]) => `<span class="${gradeCls(SV(v))}"><i>${k}</i>${SV(v)}</span>`).join('')}</span>`;
/* ---------- 장수 목록 정렬·거르기: 줄마다 값(data-*)을 달고 화면에서 바로 다시 줄 세운다 ---------- */
const SORTK = { bond:['인연',1], loy:['충성 낮은',0], m:['무용',1], l:['용병',1], i:['지략',1], g:['정무',1], c:['인망',1], tot:['종합',1], age:['젊은',0] };
const FILK = { all:'전체', gov:'태수', army:'원정 중', idle:'놀고 있음', risk:'충성 위험' };
function srowAttrs(p){
  const loy = p.fac===G.pfac ? Math.round(p.loy??70) : 100, gov = city(p.city).gov===p.id && !p.army, role = Object.values(G.fronts||{}).some(S => Object.values(S.r||{}).concat(S.deps||[]).includes(p.id)) || !!courtRole(p.id);
  const fl = [gov ? 'gov' : '', p.army ? 'army' : '', !gov && !p.army && !role ? 'idle' : '', G.role==='ruler' && loy < 45 ? 'risk' : ''].filter(Boolean).join(' ');
  return `data-bond="${bond(p.id)}" data-loy="${loy}" data-m="${SV(p.m)}" data-l="${SV(p.l)}" data-i="${SV(p.i)}" data-g="${SV(p.g||p.i)}" data-c="${SV(p.c)}" data-tot="${SV(p.m)+SV(p.l)+SV(p.i)+SV(p.g||p.i)+SV(p.c)}" data-age="${ageOf(p)}" data-fl="${fl}"`;
}
function sortBarHtml(key, keys, fil){
  const pr = prefs(), st = (pr.srt||{})[key] || keys[0], fv = (pr.fil||{})[key] || 'all';
  return `<div class="sortbar" data-sk="${key}"><span class="sbl">정렬</span>${keys.map(k => `<button class="sbt" data-sort="${k}" aria-pressed="${k===st}">${SORTK[k][0]}</button>`).join('')}</div>${fil ? `<div class="sortbar" data-fk="${key}"><span class="sbl">보기</span>${Object.keys(FILK).filter(k => G.role==='ruler' || k!=='risk').map(k => `<button class="sbt" data-fil="${k}" aria-pressed="${k===fv}">${FILK[k]}<i data-cnt="${k}"></i></button>`).join('')}</div>` : ''}`;
}
function sortApply(root, key){
  const list = root.querySelector(`[data-slist="${key}"]`); if (!list) return;
  const pr = prefs(), st = (pr.srt||{})[key], fv = (pr.fil||{})[key] || 'all';
  const rows = [...list.querySelectorAll(':scope > [data-tot]')];
  if (st && SORTK[st]){ const dir = SORTK[st][1] ? -1 : 1; rows.sort((a, b) => dir*((+a.dataset[st]) - (+b.dataset[st]))).forEach(r => list.appendChild(r)); }
  for (const r of rows) r.style.display = fv==='all' || (r.dataset.fl||'').split(' ').includes(fv) ? '' : 'none';
  root.querySelectorAll(`[data-fk="${key}"] [data-cnt]`).forEach(i => { const k = i.dataset.cnt; i.textContent = ' ' + (k==='all' ? rows.length : rows.filter(r => (r.dataset.fl||'').split(' ').includes(k)).length); });
  root.querySelectorAll(`[data-sk="${key}"] [data-sort]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.sort===st));
  root.querySelectorAll(`[data-fk="${key}"] [data-fil]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.fil===fv));
}
function sortWire(root){
  root.querySelectorAll('[data-sk]').forEach(bar => { const key = bar.dataset.sk; const pr = prefs(); pr.srt = pr.srt || {}; if (!pr.srt[key]) pr.srt[key] = bar.querySelector('[data-sort]').dataset.sort;
    bar.querySelectorAll('[data-sort]').forEach(b => b.onclick = e => { e.stopPropagation(); pr.srt[key] = b.dataset.sort; saveMeta(); sortApply(root, key); }); sortApply(root, key); });
  root.querySelectorAll('[data-fk]').forEach(bar => { const key = bar.dataset.fk; const pr = prefs(); pr.fil = pr.fil || {};
    bar.querySelectorAll('[data-fil]').forEach(b => b.onclick = e => { e.stopPropagation(); pr.fil[key] = b.dataset.fil; saveMeta(); sortApply(root, key); }); sortApply(root, key); });
}
function prowHtml(p){
  const bd = bond(p.id), col = bd>=60 ? 'var(--good)' : bd<0 ? 'var(--red)' : 'var(--gold)';
  const badges = [isSworn(p.id)?'<span class="badge">의형제</span>':'', aliveFacs().some(f=>f.ruler===p.id)?`<span class="badge" style="background:var(--ink)">${Dynasty.on() && p.id===G.pid ? '황제' : '군주'}</span>`:'', p.fam?'<span class="badge" style="background:var(--good)">가족</span>':'', p.army?'<span class="badge" style="background:var(--red)">원정</span>':''].join(' ');
  const loy = G.role==='ruler' && p.fac===G.pfac ? Math.round(p.loy) : null;
  return `<button class="rcard" data-person="${p.id}" ${srowAttrs(p)}>${pp(p,52)}<span class="rc-main">
      <span class="rc-top"><b class="rc-nm">${esc(p.n)}</b>${badges}${p.fac===G.pfac && G.pfac && p.id!==G.pid ? `<span class="badge rk">${officeOf(p.id) ? esc(officeOf(p.id)) : NRANKS[rkOf(p)]}</span>` : ''}<span class="rc-sub">${p.army ? '원정 중' : esc(city(p.city).n)}${city(p.city).gov===p.id && !p.army?' · 태수':''} · ${ageOf(p)}세</span></span>
      ${stat5(p)}
      <span class="rc-bot"><span class="rc-bar"><i style="width:${clamp((bd+100)/2)}%;background:${col}"></i></span><span class="tiny">인연 ${bd}</span>${loy!=null?`<span class="rc-bar"><i style="width:${loy}%;background:${loy<45?'var(--red)':'#5a7d9a'}"></i></span><span class="tiny">충성 ${loy}</span>`:''}</span>
    </span></button>`;
}
function viewPeople(){
  const tabs = [['mine', G.pfac?'우리 세력':'이 성'], ['free','재야'], ['world','천하']];
  let body = '';
  if (peopleTab==='free'){
    const frees = npcs().filter(p => p.fac==='free' && !p.army && (visible(p.city))).sort((a,b)=>(b.m+b.i+b.l+b.c)-(a.m+a.i+a.l+a.c));
    body = `${frees.length > 3 ? sortBarHtml('free', ['tot','m','l','i','g','c','bond','age'], false) : ''}<div class="card" data-slist="free"><div class="small muted">재야 인물은 우리 성에 있을 때 등용할 수 있다.</div>${frees.length ? frees.map(prowHtml).join('') : '<p class="small muted">보이는 재야 인물이 없다.</p>'}</div>`;
  } else if (peopleTab==='world'){
    const fs = aliveFacs().filter(f => citiesOf(f.id).length || armiesOf(f.id).length).sort((a,b)=>citiesOf(b.id).length-citiesOf(a.id).length);
    body = `<div class="card">${fs.map(f => { const r = person(f.ruler); return `<div class="prow"><button class="fiopen" data-facinfo="${f.id}" aria-label="${esc(facName(f.id))} 정보">${r?pp(r,38):''}</button><span class="mini" style="color:var(--ink)" data-facinfo="${f.id}"><span class="fflag" style="background:${f.color};width:18px;height:18px;font-size:11px">${esc(facFlag(f.id))}</span> <b>${esc(facName(f.id))}</b> · ${citiesOf(f.id).length}성 · 병력 ${fmt(totalTroops(f.id))}${allied(G.pfac,f.id)?` · <b style="color:var(--good)">동맹 ${fac(G.pfac).ally[f.id]}개월</b>`:''}</span>
      ${G.role==='ruler' && allied(G.pfac,f.id) ? `<button class="ghost" data-act="askAid" data-arg="${f.id}" ${G.ap>0&&G.gold>=150?'':'disabled'}>원군 요청</button>` : ''}
      ${G.role==='ruler' && f.id!==G.pfac && !allied(G.pfac,f.id) ? `<button class="ghost" data-act="diplo" data-arg="${f.id}" ${G.ap>0&&G.gold>=200?'':'disabled'}>동맹 제안</button>` : ''}</div>`; }).join('')}</div>`;
  } else {
    const mine = (G.pfac ? npcs().filter(p => p.fac===G.pfac) : peopleIn(G.city)).sort((a,b)=>bond(b.id)-bond(a.id));
    body = `${G.role==='ruler' ? `<div class="row between"><span class="small muted">장수를 눌러 교류·배치·포상</span><span class="row" style="gap:6px"><button class="ghost" data-sheet="court">조정 · 관직</button><button class="ghost" data-act="autoAssign">빈 성 자동 배치</button></span></div>` : '<span class="small muted">장수를 눌러 교류하자. 인연이 깊으면 전투를 돕고 의형제를 맺는다.</span>'}
      ${mine.length > 3 ? sortBarHtml('mine', ['bond','loy','m','l','i','g','c','tot','age'].filter(k => G.role==='ruler' || k!=='loy'), !!G.pfac) : ''}
      <div class="card" data-slist="mine">${mine.length ? mine.map(prowHtml).join('') : '<p class="small muted">아무도 없다.</p>'}</div>`;
  }
  return `<div class="pane"><div class="seg">${tabs.map(([k,n])=>`<button data-ptab="${k}" aria-pressed="${peopleTab===k}">${n}</button>`).join('')}</div>${body}</div>`;
}

/* ---------- 가문 ---------- */
/* ---------- 가족과 보내는 시간: 아내·자녀와의 대화(한 달에 한 번씩, 행동력 없이) ---------- */
function famSpk(id){
  if (typeof id!=='string') return null;
  if (id.startsWith('sp:')){ const sp = spList().find(x => x.id===id.slice(3)); return sp ? { n:sp.n, pt:z => ptHTML(spLook(sp), Math.max(16, ageOf(me())-3), true, facColor(G.pfac), z) } : null; }
  if (id.startsWith('kid:')){ const k = G.kids.find(x => x.id===id.slice(4)); return k ? { n:k.n, pt:z => kp(k, z) } : null; }
  return null;
}
const callMe = k => me().f ? '어머니' : '아버지';
/* 아내 화제: r = [결, 내 말, 효과, 아내의 대답] — 대답이 내 말에 이어지도록 */
const FAM_SP = [
  { id:'war', ok:() => G.pfac && G.armies.some(a => a.fac!==G.pfac && city(a.to).owner===G.pfac && a.state!=='return'), sp:'또 적이 쳐들어온다는 소문이 돌아요. 이번엔 언제 떠나시나요?',
    r:[['w','걱정 마시오. 반드시 돌아오겠소.','hp','…그 말, 꼭 지키셔야 해요. 문 앞에 등불을 켜 두고 기다릴게요.'],['d','이번 싸움은 길게 끌지 않을 것이오. 계책이 있소.','tip','당신 눈빛을 보니 마음이 놓이네요. 계책이 잘 맞기를 빌게요.'],['j','떠나기 전에 당신 밥부터 실컷 먹고 가야겠소.','hp','어머, 그럼 오늘은 당신 좋아하는 걸로 상을 차릴게요.']] },
  { id:'tired', ok:() => G.hp < 70, sp:'얼굴이 많이 상하셨어요. 오늘 밤만이라도 쉬세요.',
    r:[['w','당신 말을 듣겠소. 오늘은 쉬리다.','hp2','그래요. 제가 곁에서 부채질해 드릴게요.'],['b','쉴 틈이 없소. 그래도 당신이 있어 버티오.','hp','…그럼 약탕이라도 드시고 가세요. 억지로라도요.'],['j','당신이 끓여 주는 탕 한 그릇이면 다 낫소.','hp2','후후, 그럼 세 그릇은 드셔야겠네요.']] },
  { id:'kids', ok:() => G.kids.some(k => !k.dead && G.year-k.born >= 3 && G.year-k.born < 15), sp:() => { const k = G.kids.filter(k => !k.dead && G.year-k.born >= 3 && G.year-k.born < 15).sort((a,b) => b.born-a.born)[0]; return `${J(k.n,'이')} 요즘 당신 흉내를 내요. 막대기를 칼처럼 들고 마당을 뛰어다닌답니다.`; },
    r:[['w','하하, 그 녀석. 내일은 같이 놀아 줘야겠소.','kid','아이가 들으면 밤새 잠을 못 잘 거예요. 기다리던 말이거든요.'],['d','그렇다면 제대로 된 스승을 붙여 줍시다.','kid','좋아요. 글도 같이 배우게 해 주세요. 칼만 알면 안 되니까요.'],['j','막대기로 나를 이기면 진짜 칼을 주겠다고 전하시오.','kid','그 말 하시면 정말 덤빌걸요? 다치지 않게 봐 주세요.']] },
  { id:'baby', ok:() => G.kids.some(k => !k.dead && G.year-k.born < 3), sp:() => { const k = G.kids.filter(k => !k.dead && G.year-k.born < 3)[0]; return `${J(k.n,'이')} 오늘 처음으로 걸음마를 떼었어요! 당신이 봤어야 했는데.`; },
    r:[['w','못 본 게 한이오. 다음엔 꼭 곁에 있겠소.','love','괜찮아요. 내일 또 걸을 테니 그때 손뼉 쳐 주세요.'],['j','벌써 걷다니, 날 닮아 성미가 급한가 보오.','love','어머, 저를 닮아 야무진 거예요.'],['d','건강하게 자라니 그것으로 됐소. 고맙소, 당신 덕이오.','hp','…그 말 들으니 그동안 고생이 다 녹네요.']] },
  { id:'home', sp:sp => sp.from && person(sp.from) && person(sp.from).alive ? `아버님(${person(sp.from).n})께서 기별을 보내셨어요. 당신 소식을 궁금해하신대요.` : '친정에서 기별이 왔어요. 다들 당신 소식을 궁금해한대요.',
    r:[['w','한번 함께 찾아뵙시다.','love','정말요? 어머니께서 무척 기뻐하실 거예요.'],['d','선물을 넉넉히 보내 안부를 전합시다.','gold','고마워요. 친정에서도 당신을 다시 볼 거예요.'],['j','내 소문이 좋게 났길 바라오.','love','후후, 제가 좋게만 말씀드렸으니 걱정 마세요.']] },
  { id:'money', ok:() => G.gold < 300, sp:'곳간이 비어 간다고 들었어요. 제 패물이라도 보탤까요?',
    r:[['w','그 마음만 받겠소. 당신 것은 당신이 지니시오.','love','…당신은 늘 그러시지요. 그래도 필요하면 꼭 말해 주세요.'],['d','고맙소. 이번만 빌리고 꼭 갚겠소.','gold2','갚긴요. 당신 일이 곧 우리 집 일인걸요.'],['b','걱정 마시오. 곧 적의 곳간을 털어 오겠소.','love','그 말이 더 무서워요. 무사히만 돌아오세요.']] },
  { id:'moon', sp:'오늘 달이 참 밝네요. 우리 처음 만난 날도 이랬지요.',
    r:[['w','기억하오. 그날 당신은 고운 옷을 입었었지.','love','그걸 기억하세요? …괜히 얼굴이 뜨거워지네요.'],['j','그날 내가 너무 떨어서 말도 못 했던 것도 기억하오?','love','기억하고말고요. 인사만 세 번 하셨잖아요.'],['d','천하가 평정되면 매일 이렇게 달을 봅시다.','love','약속이에요. 그날까지 제가 기다릴게요.']] },
  { id:'advice', ok:() => G.role==='ruler' && npcs().some(p => p.fac===G.pfac && active(p) && p.loy < 50), sp:'사람들 말을 좀 들었는데요… 당신 휘하에 마음이 떠난 이가 있대요.',
    r:[['d','누구인지 짚이는 데가 있소?','loy','이름까지는… 다만 요즘 당신을 피한다고 하더군요.'],['w','당신이 내 귀가 되어 주는구려. 고맙소.','loy','안채에서 들리는 말도 쓸모가 있답니다.'],['b','마음이 떠났다면 붙잡지 않겠소.','love','…그래도 너무 매정하게는 마세요. 사람 마음은 돌아오기도 하니까요.']] },
  { id:'season', sp:() => `${SEASON()}이에요. 올해는 집에서 ${SEASON()==='겨울' ? '설' : '명절'}을 함께 보낼 수 있을까요?`,
    r:[['w','이번엔 꼭 함께하겠소.','hp','그럼 아이들한테도 말해 둘게요. 다들 좋아할 거예요.'],['d','싸움이 끝나는 대로 돌아오리다.','love','…늘 그 말씀이시죠. 그래도 믿을게요.'],['j','당신 떡국이면 적군도 휴전할 거요.','hp','그럼 적진에도 한 솥 보내 드릴까요?']] },
  { id:'garden', sp:'뒤뜰에 매화를 심었어요. 내년 봄이면 필 거예요.',
    r:[['w','꽃 피면 그 아래서 술 한잔합시다.','love','좋아요. 그날은 아무 일도 없었으면 좋겠네요.'],['j','매화보다 당신이 먼저 피었구려.','love','…정말, 그런 말은 어디서 배우셨어요?'],['d','매화는 추위를 견뎌야 피지요. 우리도 그렇소.','hp','그 말, 오래 기억할게요.']] },
  { id:'jealous', ok:() => spList().length >= 2, sp:'요즘 다른 방에만 자주 가시던데요…',
    r:[['w','미안하오. 오늘은 당신 곁에 있겠소.','love','…말로만 하지 마세요. 오늘은 놓아 드리지 않을 거예요.'],['j','당신 얼굴 보면 일이 손에 안 잡혀서 피했소.','love','핑계도 참… 그래도 듣기 싫진 않네요.'],['b','집안일로 다툴 때가 아니오.','gold','…알겠어요. 다만 저도 사람이라는 건 잊지 마세요.']] },
  { id:'dream', sp:'어젯밤 꿈에 커다란 용이 우리 집 지붕에 앉았어요.',
    r:[['d','길몽이구려. 집안에 좋은 일이 있을 거요.','love','그렇죠? 아침부터 마음이 들떴어요.'],['j','용이 지붕을 부수진 않았소?','hp','어머, 그런 걸 왜 물으세요! …안 부쉈어요.'],['w','당신이 그런 꿈을 꿔 주니 든든하오.','love','당신한테 좋은 일만 생기라고 빌었더니 그런가 봐요.']] } ];
const SP_HI = [sp => '오셨어요? 마침 차를 끓이던 참이에요.', sp => '어머, 오늘은 일찍 들어오셨네요.', sp => '당신 발소리는 멀리서도 알겠어요.', sp => '잠깐만 앉아 계세요. 할 얘기가 있어요.'];
const KID_HI = { baby:['(엄마 품에서 고개를 돌려 이쪽을 본다)', '(옹알옹알 무언가를 말한다)'], child:k => [`${callMe(k)}! 오셨어요?`, `${callMe(k)}, 오늘은 저랑 놀아 주시는 거예요?`, '(문 뒤에 숨었다가 와락 튀어나온다)'], adult:k => [`${callMe(k)}, 부르셨습니까.`, `오셨습니까, ${callMe(k)}. 마침 여쭐 게 있었습니다.`] };
/* 자녀 화제: r = [결, 내 말, 능력(m/i/l/c), 아이의 대답] */
const FAM_KID = {
  baby:[
    { id:'hold', me:'어디 보자, 우리 아기.', kid:'(방긋 웃으며 손가락을 꼭 쥔다)', r:[['w','이 작은 손으로 나를 붙잡는구나.','c','(손가락을 놓지 않고 꼭 쥐고 있다)'],['b','손힘이 세구나! 장수가 되겠어.','m','(까르르 웃으며 발을 버둥거린다)'],['d','네가 자랄 세상은 지금보다 평안하게 해 주마.','i','(눈을 깜빡이며 가만히 바라본다)']] },
    { id:'cry', me:'왜 우느냐, 어디 아프냐?', kid:'(으앙— 하고 더 크게 운다)', r:[['w','그래그래, 아비가 왔다.','c','(울음을 그치고 품에 얼굴을 묻는다)'],['j','이 울음소리면 적군도 도망가겠구나.','m','(딸꾹질을 하며 울음을 멈춘다)'],['d','배가 고픈 게로구나. 유모를 부르마.','i','(유모 품에 안기자 금세 잠이 든다)']] },
    { id:'word', me:'자, 말해 보거라. 아—버—지.', kid:'아… 아빠!', r:[['w','오냐, 내 새끼!','c','(아빠! 아빠! 하고 계속 부른다)'],['j','하하, 첫마디가 나라니. 어미가 서운하겠구나.','c','(뭔지도 모르고 따라 웃는다)'],['d','말이 빠르구나. 글도 일찍 깨치겠어.','i','(무슨 뜻인지 아는 듯 고개를 끄덕인다)']] } ],
  child:[
    { id:'why', kid:k => `${callMe(k)}는 왜 맨날 싸우러 가요?`, r:[['w','너희가 웃으며 살 수 있게 하려고 그런단다.','c','그럼 제가 크면 대신 싸워 드릴게요!'],['d','싸우지 않고 이기는 게 제일이지만, 아직은 그럴 수가 없구나.','i','싸우지 않고 이기는 방법… 저도 생각해 볼래요.'],['b','나쁜 사람들이 우리 땅을 넘보니까 혼내 주러 가지!','m','저도 혼내 줄래요! 이얍!']] },
    { id:'sword', kid:k => `${callMe(k)}, 저도 칼 쓰는 거 가르쳐 주세요!`, r:[['b','좋다! 먼저 발 디디는 법부터다.','m','이렇게요? …으앗, 넘어졌어요!'],['d','칼보다 먼저 왜 칼을 드는지부터 생각해 보자.','i','음… 지키려고요? 맞아요?'],['w','다치면 안 되니 나무칼로 하자꾸나.','c','나무칼도 좋아요! 대신 매일 해 주세요!']] },
    { id:'book', kid:k => '이 책은 너무 어려워요. 꼭 읽어야 해요?', r:[['d','어려운 걸 견디는 게 공부란다. 같이 읽어 보자.','i','…같이 읽으니까 조금 알 것 같아요.'],['w','오늘은 재밌는 옛이야기부터 들려주마.','c','와! 호랑이 나오는 걸로요!'],['j','다 읽으면 말 타러 데려가 주마.','m','정말요? 그럼 오늘 밤 안에 다 읽을래요!']] },
    { id:'friend', kid:k => '동무랑 싸웠어요… 걔가 먼저 놀렸단 말이에요.', r:[['w','먼저 손 내미는 쪽이 더 큰 사람이란다.','c','…내일 제가 먼저 사과할게요.'],['b','맞서는 건 좋다. 하지만 약한 아이를 괴롭히면 안 된다.','m','저 안 괴롭혔어요! 걔가 저보다 커요!'],['d','왜 놀렸는지 먼저 물어보았느냐?','i','…아니요. 내일 물어볼게요.']] },
    { id:'star', kid:k => '밤하늘 별은 왜 저렇게 많아요?', r:[['d','옛사람들은 별을 보고 길을 찾고 날씨를 읽었단다.','i','그럼 저도 별 보는 법 배울래요!'],['w','먼저 간 사람들이 우리를 지켜보는 거란다.','c','그럼 할아버지도 저기 계세요?'],['j','네가 착하게 굴 때마다 하나씩 늘어난단다.','c','그럼 오늘 하나 늘었겠네요!']] },
    { id:'horse', kid:k => `${callMe(k)} 말 타 보고 싶어요! 큰 말이요!`, r:[['b','좋다, 내 앞에 태워 주마. 꽉 잡거라!','m','우와아— 빨라요! 더 빨리요!'],['w','처음엔 조랑말부터 친해지자꾸나.','c','조랑말 이름은 제가 지어도 돼요?'],['d','말을 타려면 먼저 말을 돌보는 법을 알아야 한다.','l','그럼 오늘부터 제가 여물 줄게요!']] },
    { id:'lie', kid:k => '…사실 아까 꽃병, 제가 깼어요.', r:[['w','솔직하게 말해 줘서 고맙다. 그거면 됐다.','c','(눈물을 글썽이며 고개를 끄덕인다)'],['d','숨기지 않은 것은 잘했다. 다음엔 조심하거라.','i','네… 다음엔 뛰지 않을게요.'],['b','사내라면 제 잘못은 제가 치우는 거다.','m','네! 조각은 제가 다 주울게요!']] },
    { id:'war_game', kid:k => '동무들이랑 전쟁놀이 했는데 제가 대장 했어요!', r:[['b','이겼느냐? 그럼 장수감이로구나!','m','네! 제가 맨 앞에서 돌격했어요!'],['d','어떤 진을 쳤느냐? 말해 보거라.','l','음… 언덕에 숨었다가 한꺼번에 나갔어요!'],['w','다친 동무는 없고?','c','다들 괜찮아요. 진 애들한테 떡도 나눠 줬어요.']] } ],
  adult:[
    { id:'dream', kid:k => `${callMe(k)}, 저도 이제 어른입니다. 제 뜻대로 살아도 되겠습니까?`, r:[['w','네 뜻을 들어 보자. 무엇을 하고 싶으냐?','c','…천하를 돌며 사람들을 만나 보고 싶습니다.'],['b','가문의 이름에 걸맞게만 하거라.','m','명심하겠습니다. 이름을 더럽히는 일은 없을 겁니다.'],['d','뜻을 세웠다면 먼저 계획을 들고 오너라.','i','알겠습니다. 정리해서 다시 여쭙겠습니다.']] },
    { id:'wed', kid:k => '혼담이 들어온다던데… 저는 아직 마음이 없습니다.', r:[['w','네 마음이 먼저다. 서두르지 말거라.','c','감사합니다. 그 말씀이 제일 듣고 싶었습니다.'],['d','혼인은 가문의 일이기도 하니 잘 생각해 보거라.','i','…예. 가문을 생각해서 신중히 고르겠습니다.'],['j', k => k.sex==='남' ? '그럼 이 아비가 대신 장가가랴?' : '그럼 이 아비가 대신 시집가랴?','c','하하, 그건 어머니께서 가만 안 두실 겁니다.']] },
    { id:'serve', kid:k => `${callMe(k)} 곁에서 싸우고 싶습니다. 저를 데려가 주십시오.`, r:[['b','좋다. 다음 출진에 함께 가자.','m','감사합니다! 실망시키지 않겠습니다!'],['d','먼저 병법을 익히고 와라. 그래야 살아 돌아온다.','l','…예. 병서부터 다시 읽겠습니다.'],['w','네가 다칠까 겁이 나는구나… 그래도 네 뜻이라면.','c','걱정 마십시오. 반드시 살아서 곁을 지키겠습니다.']] },
    { id:'heir', kid:k => `언젠가 제가 ${callMe(k)}의 뒤를 이을 수 있을까요?`, r:[['d','그 자리는 받는 게 아니라 증명하는 것이다.','i','…예. 증명해 보이겠습니다.'],['w','네가 원한다면 그 길을 함께 닦아 주마.','c','그 말씀, 평생 잊지 않겠습니다.'],['b','먼저 장수들이 너를 따르게 만들어라.','l','장수들과 먼저 어울리겠습니다.']] },
    { id:'mother', kid:k => '요즘 어머니께서 많이 적적해하십니다.', r:[['w','오늘 저녁은 다 같이 먹자꾸나.','c','어머니께서 기뻐하실 겁니다. 제가 말씀드리겠습니다.'],['d','네가 자주 찾아뵙거라. 그게 효도다.','i','예, 매일 문안드리겠습니다.'],['j','내가 너무 바빴구나. 네가 대신 혼 좀 나 주련?','c','하하, 그건 사양하겠습니다.']] } ] };
function famTalk(kind, id){
  const fl = G.flags.famT || (G.flags.famT = {}); if (fl[id]===mi()) return toast('이번 달에는 이미 함께 시간을 보냈다.', [], true), render();
  fl[id] = mi();
  if (kind==='sp'){
    const sp = spList().find(x => x.id===id); if (!sp) return; const seen = sp.tk || [];
    let pool = FAM_SP.filter(t => (!t.ok || t.ok()) && !seen.includes(t.id)); if (!pool.length) pool = FAM_SP.filter(t => !t.ok || t.ok());
    const T = pick(pool); sp.tk = [T.id, ...seen].slice(0, 5); const txt = typeof T.sp==='function' ? T.sp(sp) : T.sp, w = 'sp:' + sp.id;
    talkQ({ title:`${sp.n}와(과) 보내는 저녁`, bg:'bg_house', lines:[[w, pick(SP_HI)(sp)], [w, txt]], choices: T.r.map((r, i) => [r, i]).sort(() => Math.random() - .5).map(([[k, t, ef], i]) => ({ t, cn:'famRep', arg:w, arg2: ef + '|' + T.id + '|' + i })) });
  } else {
    const k = G.kids.find(x => x.id===id); if (!k || k.dead) return; const a = G.year - k.born, band = a < 3 ? 'baby' : a < 15 ? 'child' : 'adult', L = FAM_KID[band], seen = k.tk || [], w = 'kid:' + k.id;
    let pool = L.filter(t => !seen.includes(t.id)); if (!pool.length) pool = L; const T = pick(pool); k.tk = [T.id, ...seen].slice(0, Math.min(4, L.length - 1));
    const hi = KID_HI[band], hiL = typeof hi==='function' ? pick(hi(k)) : pick(hi);
    const lines = [[w, hiL]].concat(T.me ? [['me', T.me], [w, T.kid]] : [[w, T.kid(k)]]);
    talkQ({ title:`${k.n}와(과) 보내는 시간`, bg:'bg_house', lines, choices: T.r.map((r, i) => [r, i]).sort(() => Math.random() - .5).map(([[kk, t, st], i]) => ({ t: typeof t==='function' ? t(k) : t, cn:'famRep', arg:w, arg2: st + '|' + T.id + '|' + i })) });
  }
  render();
}
function lgCard(){
  const r = renown(), nx = Object.keys(LG).some(k => lg(k) < 5 && r >= LG_COST[lg(k)]);
  return `<details class="lgc" ${nx ? 'open' : ''}><summary><span class="lgart" role="img" aria-label="가문의 도장과 칼"></span><b>가문 유산</b> <span class="chip gold">명망 ${fmt(r)}</span>${nx ? ' <span class="chip up">열 수 있음</span>' : ''}</summary>
    <p class="tiny muted">명망 = (지난 대의 가문 점수 + 이번 대 점수)의 절반 − 쓴 명망. 한 번 연 유산은 이번 판의 모든 가주에게 이어진다.</p>
    ${Object.entries(LG).map(([k, L]) => { const lv = lg(k), cost = LG_COST[lv];
      return `<div class="lgrow" style="--c:${L.c}"><span class="lgs">${L.gl}</span><div class="grow"><b>${L.n}</b><span class="small muted"> · ${L.d} · ${lv}/5</span>
        <div class="lgt">${L.t.map((t, i) => `<span class="${i < lv ? 'on' : i===lv ? 'nx' : ''}" title="${esc(t[1])}">${i+1}</span>`).join('')}</div>
        ${lv < 5 ? `<small>다음: <b>${L.t[lv][0]}</b> — ${L.t[lv][1]}</small>` : '<small>모두 열었다</small>'}</div>
        ${lv < 5 ? `<button class="btn2 lgb" data-lg="${k}" ${r >= cost ? '' : 'disabled'}>명망 ${fmt(cost)}</button>` : ''}</div>`; }).join('')}
  </details>`;
}
function viewFamily(){
  const kids = G.kids.map(k => {
    const a = G.year-k.born, canEdu = a>=5 && a<=16 && G.ap>0, adult = a>=15;
    const ft = !k.dead && !k.out ? `<button class="ghost" data-fam="kid" data-arg="${k.id}" ${(G.flags.famT||{})[k.id]===mi() ? 'disabled' : ''}>${a < 5 ? '안아 주기' : a < 15 ? '함께 놀기' : '이야기 나누기'}</button>` : '';
    return `<div class="prow" style="flex-wrap:wrap">${kp(k,40)}<span class="nm">${esc(k.n)} ${G.heir===k.id?'<span class="badge">후계</span>':''}${k.momN?`<br><span class="small muted">모 ${esc(k.momN)}</span>`:''}</span>
      <span class="mini">${k.sex} · ${a}세<br>무${SV(kidStat(k,'m'))} 지${SV(kidStat(k,'i'))} 용${SV(kidStat(k,'l'))} 인${SV(kidStat(k,'c'))} <span class="muted">(잠재 ${SV(k.st.m)}/${SV(k.st.i)}/${SV(k.st.l)}/${SV(k.st.c)})</span></span>
      <div class="row wrap" style="width:100%;gap:5px">${ft}${a>=5&&a<=16 ? ['m','i','l','c'].map(s=>`<button class="ghost" data-act="educate" data-arg="${k.id}" data-arg2="${s}" ${canEdu?'':'disabled'}>${ST[s]} 교육</button>`).join('') : ''}
      ${adult && !k.pid && !k.out && !k.dead ? `<button class="ghost" data-act="enlist" data-arg="${k.id}" ${G.ap>0&&G.pfac?'':'disabled'}>장수로 출사</button>${k.wed ? '' : `<button class="ghost" data-sheet="kidmarry" data-arg="${k.id}">혼인 맺기</button>`}` : ''}
      ${G.heir!==k.id && adult && !k.out && !k.dead ? `<button class="ghost" data-heir="${k.id}">후계로 지정</button>` : ''}
      ${k.pid && !k.dead ? `<span class="badge">장수${person(k.pid) && person(k.pid).army ? ' · 출정 중' : ''}</span>` : ''}${Match.badge(k)}${k.out && k.left ? `<span class="badge">어머니를 따라감${k.pid?' · 장수':''}</span>` : k.out ? `<span class="badge">${esc(k.outN||'')} 가문과 혼인</span>` : ''}${k.dead ? `<span class="badge" style="background:#8a2a22">${k.dead}년 전사</span>` : ''}</div></div>`;
  }).join('');
  const canWed = spList().length<MAXSP();
  const matches = !canWed ? [] : mates().filter(p => bond(p.id)>=50 && !p.fam && !isInlawId(p.id) && ageOf(p)>=30).sort((a,b)=>bond(b.id)-bond(a.id)).slice(0,4);
  const allyFacs = G.role==='ruler' && canWed ? aliveFacs().filter(f=>f.id!==G.pfac && !(person(f.ruler) && isInlawId(f.ruler))).sort((a,b)=>citiesOf(b.id).length-citiesOf(a.id).length).slice(0,4) : [];
  const histKids = npcs().filter(q => PARENT[q.id]===G.pid);
  return `<div class="pane">
  <div class="card"><div class="row between"><h3>${G.surname}씨 가문 · ${G.gen}대</h3><span class="chip gold">가문 점수 ${fmt(G.dynScore)} + 이번 대 ${fmt(genScore())}</span></div>
    <details class="gscore"><summary class="small">가문 점수 올리는 법</summary><div class="gs-grid">${genParts().map(([k, v]) => `<span>${k}</span><b>${fmt(v)}</b>`).join('')}</div><p class="tiny muted">공적은 싸움·임무로, 계급은 승진으로 오른다. 해마다 +3, 자녀 한 명 +20, 출사한 자녀 +30, 아내·자녀와 시간을 보낼수록 '가족의 정'(최대 60). 군주면 성 하나에 +40. 대가 끝나면(죽거나 물려주면) 이번 대 점수가 가문 점수에 더해지고, 천하통일이면 +1500.</p></details>
    <p class="small muted">자식이 15세가 되면 장수로 출사시켜 곁에서 싸우게 하거나, 다른 가문과 혼인시켜 관계를 굳힐 수 있다. 그대가 죽으면 후계자가 이어서 플레이한다.</p>
    ${lgCard()}
    ${(G.creeds||[]).length ? `<div class="row" style="flex-wrap:wrap;gap:4px"><span class="small muted">가훈</span>${G.creeds.map(id => { const c = CREED.find(x=>x[0]===id); return `<span class="chip">${c[1]} ${c[2]}</span>`; }).join('')}</div>` : ''}
    ${spList().length ? spList().map((sp,i) => `<div class="row between"><div class="row">${ptHTML(spLook(sp), Math.max(16, ageOf(me())-3), true, facColor(G.pfac), 40)}<span>${i===0?'정실':'부인'} <b>${esc(sp.n)}</b> <span class="small muted">(${sp.y}년 혼인${sp.from&&person(sp.from)?' · '+esc(person(sp.from).n)+'의 딸':''})</span></span></div><span class="row" style="gap:5px"><button class="ghost" data-fam="sp" data-arg="${sp.id}" ${(G.flags.famT||{})[sp.id]===mi() ? 'disabled' : ''}>함께 시간 보내기</button><button class="ghost" data-sheet="divorce" data-arg="${sp.id}">이혼</button></span></div>`).join('') : '<div class="row"><span class="small">배우자 없음</span></div>'}
    ${canWed && ageOf(me())>=15 ? `<div class="acts">${actBtn('명문가 혼담','금 300','data-act="marry" data-arg="noble"',G.ap>0&&G.gold>=300)}
      ${matches.map(p=>actBtn(brideOf(p),`인연 ${bond(p.id)}`,`data-act="marry" data-arg="${p.id}"`,G.ap>0)).join('')}
      ${namedBrides().map(p=>actBtn(`${p.n}에게 청혼`,`인연 ${bond(p.id)}${bond(p.id)<50?' · 50부터':''}`,`data-act="wedNamed" data-arg="${p.id}"`,G.ap>0&&bond(p.id)>=50)).join('')}
      ${allyFacs.map(f=>actBtn(brideOf(person(f.ruler)),'혼인 동맹 · 금 400',`data-act="marry" data-arg="fac:${f.id}"`,G.ap>0&&G.gold>=400)).join('')}</div>` : ''}
  </div>
  <div class="card"><h3>자녀</h3>${kids || '<p class="small muted">아직 자녀가 없다. 혼인하면 아이가 태어날 수 있다.</p>'}
    ${histKids.length ? `<span class="lbl">역사 속 자녀</span>${histKids.map(prowHtml).join('')}` : ''}</div>
  ${G.dyn.length ? `<div class="card"><h3>선대</h3>${G.dyn.map((d,i)=>`<div class="prow">${d.look?ptHTML(d.look, d.age||50, false, '#8f8574', 34, 'gray'):''}<span class="nm">${i+1}대 ${esc(d.n)}</span><span class="mini">${d.b}–${d.d} · ${esc(d.fac)} · ${esc(d.cause)}</span><b>${fmt(d.score)}</b></div>`).join('')}</div>` : ''}
  </div>`;
}

