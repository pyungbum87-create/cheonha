/* ---------------- 지침 (장수의 할 일: 주공의 명 · 이달의 지침 · 동료의 부탁 · 내 뜻 · 벼슬길) ---------------- */
const DCAT = { mil:['군사','#a3322a'], civ:['내정','#2f6b3a'], plot:['계략','#5a4a7a'], ppl:['사람','#b07a1e'] };
const PATHS = {
  mu:{ n:'무관', d:'싸움으로 이름을 떨친다. 군사 지침이 자주 내려온다.', cat:'mil', t:['돌격장','선봉장','상장'], perk:['병력 상한 +1,000 · 훈련 효과 +1','병력 상한 +2,000 · 훈련 효과 +2','병력 상한 +3,000 · 훈련 효과 +3'] },
  mun:{ n:'문관', d:'다스림으로 나라를 받친다. 내정·사람 지침이 자주 내려온다.', cat:'civ', t:['주부','종사','별가'], perk:['달마다 녹봉 금 +25','녹봉 금 +50 · 신뢰가 덜 깎인다','녹봉 금 +80 · 신뢰가 덜 깎인다'] },
  chaek:{ n:'책사', d:'꾀로 판을 뒤집는다. 계략 지침이 자주 내려온다.', cat:'plot', t:['참군','군사','모주'], perk:['계략 성공 +3%','계략 성공 +6% · 정찰은 반드시 성공','계략 성공 +9% · 정찰은 반드시 성공'] } };
const PATH_XP = [0, 5, 12];
const pathLv = () => !G || !G.path ? 0 : (G.pathXp||0) >= PATH_XP[2] ? 3 : (G.pathXp||0) >= PATH_XP[1] ? 2 : 1;
const pathTitle = () => G.path ? PATHS[G.path].t[pathLv()-1] : '';
const cntOf = k => (G.cnt && G.cnt[k]) || 0;
const cntAdd = (k, n=1) => { G.cnt = G.cnt || {}; G.cnt[k] = (G.cnt[k]||0) + n; };
function myFront(){ if (!G.pfac || G.inArmy) return null; return frontsOf(G.pfac).find(f => f.my.includes(G.city)) || null; }
const dFront = d => frontsOf(G.pfac).find(f => f.id===d.f);
const lordOf = () => G.pfac && fac(G.pfac) ? person(fac(G.pfac).ruler) : null;
/* 지침 종류. mk: 지금 낼 수 있으면 조건을 돌려준다. bar: [지금, 목표]. keep: 기한까지 버티면 완수. act: 단추를 눌러 하는 일 */
const DIRS = {
  front:{ cat:'mil', n:'전선을 밀어라', mo:4, lv:3, mk(){ const F = myFront(); if (!F) return null; const p = Math.round(frState(F.id).p); if (p >= 65) return null; return { f:F.id, sec:F.sec, base:p, goal:Math.min(85, p + 22) }; },
    txt:d => `${d.sec} 전선을 ${Math.round(50 + d.goal/2)} 대 ${Math.round(50 - d.goal/2)}까지 밀어라`, bar:d => { const F = dFront(d); return F ? [Math.round(frState(F.id).p) - d.base, d.goal - d.base] : [1, 1]; } },
  hold:{ cat:'mil', n:'전선을 지켜라', mo:3, lv:2, keep:1, mk(){ const F = myFront(); if (!F) return null; const p = Math.round(frState(F.id).p); if (p < -45 || p > 40) return null; return { f:F.id, sec:F.sec, goal:p - 12 }; },
    txt:d => `석 달 동안 ${d.sec} 전선이 ${Math.round(50 + d.goal/2)} 아래로 밀리지 않게 버텨라`, ok:d => { const F = dFront(d); return !F || frState(F.id).p >= d.goal; } },
  duel:{ cat:'mil', n:'일기토로 기세를 올려라', mo:8, lv:3, mk(){ return me().m >= 60 ? { base:G.duels||0, goal:1 } : null; }, txt:() => '일기토에서 한 번 이겨라', bar:d => [(G.duels||0) - d.base, 1] },
  win:{ cat:'mil', n:'싸움에서 이겨라', mo:8, lv:3, mk(){ return { base:G.wins||0 }; }, txt:() => '전투에서 한 번 이겨라', bar:d => [(G.wins||0) - d.base, 1] },
  train:{ cat:'mil', n:'병사를 조련하라', mo:3, lv:1, mk(){ return G.train >= 92 ? null : { goal:Math.min(100, Math.round(G.train) + 12) }; }, txt:d => `훈련도를 ${d.goal}까지 올려라`, bar:d => [Math.round(G.train), d.goal] },
  troops:{ cat:'mil', n:'병사를 모아라', mo:3, lv:1, mk(){ return G.troops >= troopCap() - 400 ? null : { goal:Math.min(troopCap(), G.troops + 800) }; }, txt:d => `병력을 ${fmt(d.goal)}까지 늘려라`, bar:d => [G.troops, d.goal] },
  merit:{ cat:'mil', n:'공을 세워라', mo:4, lv:2, mk(){ return { base:G.merit, goal:25 + Math.round(G.rank*8) }; }, txt:d => `공적 ${d.goal}을 더 쌓아라`, bar:d => [Math.round(G.merit - d.base), d.goal] },
  patrol:{ cat:'mil', n:'도적을 쫓아라', mo:3, lv:1, mk(){ return G.troops >= 300 ? { n:2 } : null; }, txt:() => '성 둘레를 두 번 순찰해 도적을 쫓아라', act:{ t:'순찰을 돈다', ap:1, st:'m', df:48, ok:'도적 떼를 쫓아냈다.', no:'도적을 놓쳤다. 병사 몇이 다쳤다.', fail(){ G.troops = Math.max(0, G.troops - 40); } } },
  escort:{ cat:'mil', n:'군량을 호송하라', mo:3, lv:2, mk(){ const F = myFront(); return F ? { f:F.id, sec:F.sec, n:2 } : null; }, txt:d => `${d.sec} 전선으로 군량 수레를 두 번 호송하라`,
    act:{ t:'수레를 호송한다', ap:1, st:'l', df:50, ok:'군량이 무사히 닿았다. 전선의 보급이 넉넉해졌다.', no:'길에서 수레 몇 대를 잃었다.', win(d){ const F = dFront(d); if (F){ const S = frState(F.id); S.sup = Math.min(3, (S.sup||0) + .5); } } } },
  scout:{ cat:'plot', n:'적정을 살펴라', mo:3, lv:1, mk(){ return city(G.city).adj.some(a => city(a).owner!==G.pfac) ? { base:cntOf('scout'), goal:2 } : null; }, txt:() => '이웃한 적 성 정찰을 두 번 성공시켜라', bar:d => [cntOf('scout') - d.base, 2] },
  plot:{ cat:'plot', n:'적을 흔들어라', mo:4, lv:2, mk(){ return city(G.city).adj.some(a => city(a).owner && hostile(G.pfac, city(a).owner)) ? { base:G.plotWins||0 } : null; }, txt:() => '적 성에 계략을 한 번 성공시켜라', bar:d => [(G.plotWins||0) - d.base, 1] },
  sway:{ cat:'plot', n:'적장을 꾀어라', mo:8, lv:3, mk(){ return me().i >= 60 && city(G.city).adj.some(a => city(a).owner && hostile(G.pfac, city(a).owner)) ? { base:cntOf('sway') } : null; }, txt:() => '이간이나 회유로 적장 하나를 돌려세워라', bar:d => [cntOf('sway') - d.base, 1] },
  envoy:{ cat:'plot', n:'사신으로 가라', mo:4, lv:2, mk(){ const fs = aliveFacs().filter(f => f.id!==G.pfac && citiesOf(f.id).length); if (!fs.length) return null; const f = pick(fs); return { fid:f.id, fn:facName(f.id), n:1 }; }, txt:d => `${d.fn}에 사신으로 가서 속사정을 살피고 오라`,
    act:{ t:'사신으로 떠난다', ap:2, st:'c', df:58, ok:'환대를 받으며 그 나라의 성과 군세를 낱낱이 보고 왔다.', no:'문전에서 박대를 받고 돌아왔다.', win(d){ for (const c of citiesOf(d.fid)) G.scout[c.id] = mi() + 6; } } },
  donate:{ cat:'civ', n:'군자금을 보태라', mo:2, lv:1, mk(){ return { n:1 }; }, txt:() => '나라 살림이 어렵다. 금 150을 바쳐라', act:{ t:'금 150을 바친다', ap:0, gold:150, ok:'군자금을 바쳤다. 주공이 고개를 끄덕였다.' } },
  relief:{ cat:'civ', n:'백성을 구휼하라', mo:3, lv:2, mk(){ return { cn:city(G.city).n, n:2 }; }, txt:d => `${d.cn}의 굶주린 백성에게 곡식을 두 번 풀어라`, act:{ t:'곡식을 푼다', ap:1, gold:50, ok:'죽 솥이 걸리고 백성들이 그대의 이름을 불렀다.', win(){ const c = city(G.city); if (c.morale!=null) c.morale = Math.min(100, c.morale + 4); } } },
  develop:{ cat:'civ', n:'고을을 다스려라', mo:5, lv:2, mk(){ return G.gov && city(G.gov).dev < 10 ? { base:cntOf('a_develop'), goal:2 } : null; }, txt:() => '맡은 성의 내정을 두 번 돌보아라', bar:d => [cntOf('a_develop') - d.base, 2] },
  tribe:{ cat:'civ', n:'변방을 달래라', mo:4, lv:2, mk(){ const id = Object.keys(TRIBES).find(k => tribeNear(k) && tribeSt(k).rel < 60); return id ? { tid:id, tn:TRIBES[id].n, n:1 } : null; }, txt:d => `${d.tn}의 족장을 찾아가 달래고 오라`,
    act:{ t:'족장을 찾아간다', ap:1, gold:60, st:'c', df:52, ok:'족장과 술잔을 나누었다. 변방이 한결 잠잠해졌다.', no:'족장은 선물만 받고 말이 없었다.', win(d){ const S = tribeSt(d.tid); S.rel = Math.min(100, S.rel + 14); } } },
  recommend:{ cat:'ppl', n:'인재를 천거하라', mo:4, lv:2, mk(){ const L = npcs().filter(p => p.fac==='free' && !p.army && (p.city===G.city || city(G.city).adj.includes(p.city))); if (!L.length) return null; const p = L.sort((a, b) => (b.m + b.i + b.l) - (a.m + a.i + a.l))[0]; return { npc:p.id, pn:p.n, n:1 }; }, txt:d => `재야의 ${J(d.pn, '을')} 설득해 주공께 천거하라`,
    can:d => { const p = person(d.npc); return active(p) && p.fac==='free'; },
    act:{ t:'찾아가 설득한다', ap:1, st:'c', df:55, ok:'그가 마음을 정했다. 주공 앞에 나아가 벼슬을 받았다.', no:'그는 아직 때가 아니라며 웃기만 했다.', win(d){ const p = person(d.npc); if (active(p) && p.fac==='free'){ p.fac = G.pfac; p.city = G.city; p.loy = 62; addBond(p.id, 12); } }, fail(d){ addBond(d.npc, 3); } } },
  bond:{ cat:'ppl', n:'동료와 뜻을 맞춰라', mo:4, lv:1, mk(){ const L = npcs().filter(p => p.fac===G.pfac && !p.army && !p.female && bond(p.id) < 60 && p.id!==fac(G.pfac).ruler); if (!L.length) return null; const p = pick(L); return { npc:p.id, pn:p.n, goal:Math.round(bond(p.id)) + 15 }; }, txt:d => `${J(d.pn, '과')}의 인연을 ${d.goal}까지 쌓아라`, can:d => active(person(d.npc)) && person(d.npc).fac===G.pfac, bar:d => [Math.round(bond(d.npc)), d.goal] },
  social:{ cat:'ppl', n:'사람들과 어울려라', mo:3, lv:1, mk(){ return { base:cntOf('a_social'), goal:3 }; }, txt:() => '장수들과 세 번 교류하라 (인물 화면)', bar:d => [cntOf('a_social') - d.base, 3] },
  study:{ cat:'ppl', n:'스스로를 갈고닦아라', mo:3, lv:1, mk(){ return { base:cntOf('a_study'), goal:3 }; }, txt:() => '수련을 세 번 하라', bar:d => [cntOf('a_study') - d.base, 3] },
  teach:{ cat:'ppl', n:'공자를 가르쳐라', mo:4, lv:2, mk(){ const L = lordOf(); if (!L) return null; const k = npcs().find(q => PARENT[q.id]===L.id && q.fac===G.pfac && ageOf(q) <= 24); return k ? { npc:k.id, pn:k.n, n:2 } : null; }, txt:d => `주공의 자식 ${J(d.pn, '을')} 두 번 가르쳐라`, can:d => active(person(d.npc)),
    act:{ t:'글과 병법을 가르친다', ap:1, st:'i', df:45, ok:'공자가 하나를 들으면 둘을 깨쳤다.', no:'공자는 딴청만 피웠다.', win(d){ const k = person(d.npc), s = pick(['i','l','c']); if (k){ k[s] = clamp((k[s]||50) + 1, 1, 100); addBond(k.id, 6); } const L = lordOf(); if (L) addBond(L.id, 3); } } },
  /* 동료의 부탁 */
  a_spar:{ ask:1, cat:'ppl', n:'대련 상대', mo:3, lv:1, mk(q){ return { n:1 }; }, say:'요즘 창끝이 무뎌졌소. 한 번 겨뤄 주시겠소?', txt:d => `${d.pn}의 대련 상대가 되어 주어라`, act:{ t:'대련한다', ap:1, st:'m', df:50, ok:'땀에 젖어 마주 웃었다.', no:'한 수 밀렸지만 그는 즐거워했다.', soft:1 } },
  a_drink:{ ask:1, cat:'ppl', n:'술 한잔', mo:2, lv:1, mk(){ return { n:1 }; }, say:'속이 답답하오. 오늘 밤 술이나 한잔 받아 주시오.', txt:d => `${d.pn}의 술자리에 함께해 주어라`, act:{ t:'술자리에 간다', ap:1, gold:30, ok:'밤이 깊도록 잔을 나누었다.', win(){ PlayerHP.add(-3); } } },
  a_lend:{ ask:1, cat:'ppl', n:'급한 돈', mo:2, lv:1, mk(){ return { n:1 }; }, say:'면목 없지만… 집안에 급한 일이 생겼소. 금 120만 빌려주시겠소? 넉 달 뒤에 꼭 갚으리다.', txt:d => `${d.pn}에게 금 120을 빌려주어라`, act:{ t:'금 120을 빌려준다', ap:0, gold:120, ok:'그는 몇 번이나 고개를 숙였다.', win(d){ (G.loans = G.loans || []).push({ npc:d.by, at:mi() + 4, g:160 }); } } },
  a_vouch:{ ask:1, cat:'ppl', n:'주공께 변호', mo:3, lv:2, mk(){ return { n:1 }; }, say:'지난번 일로 주공의 눈 밖에 났소. 그대가 한마디만 거들어 주면….', txt:d => `주공 앞에서 ${J(d.pn, '을')} 변호해 주어라`, act:{ t:'주공께 아뢴다', ap:1, st:'c', df:55, ok:'주공이 노여움을 풀었다.', no:'주공이 도리어 그대까지 꾸짖었다.', win(d){ const p = person(d.by); if (p) p.loy = clamp((p.loy||60) + 8); }, fail(){ trustAdd(-3); }, soft:1 } },
  a_letter:{ ask:1, cat:'ppl', n:'서신 심부름', mo:4, lv:1, mk(){ const L = city(G.city).adj.filter(a => city(a).owner===G.pfac); return L.length ? { to:pick(L) } : null; }, say:'', txt:d => `${city(d.to).n}에 있는 ${d.pn}의 가족에게 서신을 전하라 (그 성으로 이동)`, bar:d => [G.city===d.to ? 1 : 0, 1] },
  a_drill:{ ask:1, cat:'ppl', n:'조련 돕기', mo:3, lv:1, mk(){ return { n:2 }; }, say:'새로 받은 병사들이 영 오합지졸이오. 그대 솜씨를 좀 빌립시다.', txt:d => `${d.pn}의 병사 조련을 두 번 도와라`, act:{ t:'조련을 돕는다', ap:1, st:'l', df:45, ok:'대오가 눈에 띄게 반듯해졌다.', no:'병사들이 좀처럼 따라오지 못했다.', win(){ G.train = Math.min(100, G.train + 2); } } },
  a_rival:{ ask:1, cat:'plot', n:'묵은 원한', mo:6, lv:3, mk(){ const L = city(G.city).adj.map(city).filter(c => c.owner && hostile(G.pfac, c.owner)); return L.length ? { base:G.plotWins||0, tn:pick(L).n } : null; }, say:'', txt:d => `${d.pn}의 원수가 있는 적 성에 계략을 한 번 성공시켜라`, bar:d => [(G.plotWins||0) - d.base, 1] },
};
/* 주공의 성격에 따라 지침의 결이 달라진다 */
const LORD_W = { yasim:{ mil:1.6, plot:1.3 }, yongjang:{ mil:1.9 }, gyohwal:{ plot:1.9 }, onhwa:{ civ:1.7, ppl:1.5 }, uiri:{ ppl:1.5, mil:1.2 }, sinjung:{ civ:1.6 } };
const LORD_K = { cao:{ recommend:2.5, plot:1.6, sway:1.6, scout:1.4 }, liubei:{ relief:2.5, bond:1.6, recommend:1.6, social:1.4 }, sunquan:{ hold:2.2, train:1.8, escort:1.6 }, sunce:{ front:2, duel:2, win:1.6 }, sunjian:{ front:2, win:1.8 }, yuanshao:{ donate:1.6, troops:1.8 }, dongzhuo:{ donate:2.2, patrol:1.6 }, lvbu:{ duel:2.5, win:1.8 }, liubiao:{ relief:1.6, study:1.6, hold:1.6 } };
const LORD_SAY = { mil:{ yongjang:'말보다 칼이다. 이달에는 이 일을 맡아라.', yasim:'천하는 기다려 주지 않는다. 그대가 길을 열어라.', d:'싸움터의 일이다. 그대만 한 이가 없다.' }, civ:{ onhwa:'백성이 편해야 나라가 선다. 이 일을 부탁하네.', sinjung:'안이 든든해야 밖을 칠 수 있다. 차근히 해 주게.', d:'나라 안의 일이다. 꼼꼼히 살펴라.' }, plot:{ gyohwal:'싸우지 않고 이기는 것이 으뜸이지. 그대의 꾀를 보겠네.', yasim:'적의 속을 뒤집어 놓아라.', d:'꾀를 쓸 일이다. 은밀히 움직여라.' }, ppl:{ onhwa:'사람이 곧 나라일세. 이 일은 그대 인품을 믿고 맡기네.', uiri:'의리로 맺은 사람은 배신하지 않는다. 그대가 나서 주게.', d:'사람의 일이다. 정성을 다하라.' } };
const dirSay = (cat, L) => (LORD_SAY[cat][persOf(L)] || LORD_SAY[cat].d);
function dirReward(d){ const D = DIRS[d.k], lv = D.lv, r = { gold:[50, 110, 200][lv-1], trust:[2, 4, 6][lv-1], merit:[5, 12, 22][lv-1] }; if (D.ask){ r.gold = lv===3 ? 150 : d.k==='a_letter' ? 50 : 0; r.trust = 0; r.merit = lv; r.bond = [10, 14, 18][lv-1]; } if (D.cat==='civ') r.gold = Math.round(r.gold*.6/10)*10; if (d.k==='donate'){ r.gold = 0; r.trust = 5; } if (d.k==='troops' || d.k==='patrol') r.troops = 200; return r; }
const dirRewardTxt = d => { const r = dirReward(d), a = []; if (r.gold) a.push('금 +' + r.gold); if (r.trust) a.push('신뢰 +' + r.trust); if (r.merit) a.push('공적 +' + r.merit); if (r.bond) a.push('인연 +' + r.bond); if (r.troops) a.push('병력 +' + r.troops); return a.join(' · '); };
function dirMake(k, by){ const D = DIRS[k]; let prm = null; try { prm = D.mk(by ? person(by) : null); } catch(e){ prm = null; } if (!prm) return null; const d = Object.assign({ k, id:'d' + mi() + '_' + Math.floor(Math.random()*1e6), n0:0 }, prm); if (by){ d.by = by; d.pn = person(by).n; } return d; }
function dirOffers(){
  const L = lordOf(); if (!L) return [];
  const pw = LORD_W[persOf(L)] || {}, kw = LORD_K[L.id] || {}, have = new Set((G.dirs||[]).map(d => d.k)), pc = G.path ? PATHS[G.path].cat : null;
  let pool = Object.keys(DIRS).filter(k => !DIRS[k].ask && !have.has(k)).map(k => { const d = dirMake(k); return d ? { d, w:(pw[DIRS[k].cat]||1)*(kw[k]||1)*(pc===DIRS[k].cat ? 1.5 : 1)*(DIRS[k].cat==='ppl' && G.path==='mun' ? 1.25 : 1) } : null; }).filter(Boolean);
  const out = [];
  while (out.length < 3 && pool.length){ const tot = pool.reduce((s, x) => s + x.w*(out.some(o => DIRS[o.k].cat===DIRS[x.d.k].cat) ? .35 : 1), 0); let r = Math.random()*tot, pk = pool[0]; for (const x of pool){ r -= x.w*(out.some(o => DIRS[o.k].cat===DIRS[x.d.k].cat) ? .35 : 1); if (r <= 0){ pk = x; break; } } out.push(pk.d); pool = pool.filter(x => x!==pk); }
  return out;
}
const dirsOf = ask => (G.dirs||[]).filter(d => !!DIRS[d.k].ask===!!ask);
const DIR_MAX = 2;
function dirTake(i){ const d = (G.dirOffer||[])[i]; if (!d || dirsOf(0).length >= DIR_MAX) return false; G.dirOffer.splice(i, 1); d.until = mi() + DIRS[d.k].mo; (G.dirs = G.dirs || []).push(d); return true; }
function dirDone(d){ const D = DIRS[d.k]; if (D.can && !D.can(d)) return false; if (D.act) return (d.n0||0) >= d.n; if (D.keep) return false; const b = D.bar(d); return b[0] >= b[1]; }
function dirBar(d){ const D = DIRS[d.k]; if (D.act) return [d.n0||0, d.n]; if (D.keep) return [Math.max(0, DIRS[d.k].mo - Math.max(0, d.until - mi())), DIRS[d.k].mo]; const b = D.bar(d); return [Math.max(0, Math.min(b[0], b[1])), b[1]]; }
function dirFinish(d, ok, quiet){
  const D = DIRS[d.k]; G.dirs = (G.dirs||[]).filter(x => x!==d);
  if (!ok){ if (D.ask){ addBond(d.by, -6); news(`${d.pn}의 부탁을 들어주지 못했다. (인연 -6)`, false, true); } else { const v = trustAdd(-3); news(`지침 「${D.n}」을 기한 안에 해내지 못했다. (신뢰 ${v})`, false, true); } return; }
  const r = dirReward(d), chips = []; G.gold += r.gold; if (r.gold) chips.push([`금 +${r.gold}`, true]); if (r.trust){ trustAdd(r.trust); chips.push([`신뢰 +${r.trust}`, true]); } G.merit += r.merit; chips.push([`공적 +${r.merit}`, true]);
  if (r.troops){ G.troops = Math.min(troopCap(), G.troops + r.troops); chips.push([`병력 +${r.troops}`, true]); }
  if (r.bond && d.by){ addBond(d.by, r.bond); chips.push([`${d.pn} 인연 +${r.bond}`, true]); }
  G.dirN = (G.dirN||0) + 1;
  if (G.path){ const lv0 = pathLv(); G.pathXp = (G.pathXp||0) + (PATHS[G.path].cat===D.cat || (G.path==='mun' && D.cat==='ppl') ? 2 : 1); if (pathLv() > lv0) pathUp(); }
  // 큰 지침은 가끔 능력이 오른다 (난이도가 높을수록 드물다)
  if (D.lv===3 && Math.random() < .3*(dif().pg ?? 1)){ const s = { mil:'l', civ:'g', plot:'i', ppl:'c' }[D.cat]; if (me()[s]!=null && me()[s] < 100){ me()[s]++; chips.push([`${ST[s]} +1`, true]); } }
  const msg = D.ask ? `${d.pn}의 부탁을 들어주었다.` : `지침 완수 「${D.n}」`;
  news(msg + ' (' + chips.map(c => c[0]).join(', ') + ')', false, true);
  if (!quiet){ if (G.toast && !G.toast.bad && Date.now() - G.toast.t < 1500){ G.toast.msg += ' · ' + msg; G.toast.chips = (G.toast.chips||[]).concat(chips); } else toast(msg, chips); Snd.sfx('win'); }
}
function dirCheck(quiet){ if (!G || G.role!=='officer' || !G.dirs) return; for (const d of [...G.dirs]){ const D = DIRS[d.k]; if (D.can && !D.can(d)){ G.dirs = G.dirs.filter(x => x!==d); continue; } if (dirDone(d)) dirFinish(d, true, quiet); } aimCheck(quiet); }
function dirDo(id){
  const d = (G.dirs||[]).find(x => x.id===id); if (!d || G.phase!=='act') return; const A = DIRS[d.k].act; if (!A) return;
  if (G.ap < (A.ap||0)) return toast('행동력이 모자란다.', [], true); if (A.gold && G.gold < A.gold) return toast('금이 모자란다.', [], true);
  G.ap -= (A.ap||0); if (A.gold) G.gold -= A.gold;
  const ok = !A.st || roll(A.st, A.df);
  if (ok || A.soft){ d.n0 = (d.n0||0) + 1; if (ok && A.win) A.win(d); if (!ok && A.fail) A.fail(d); toast(ok ? A.ok : A.no, ok ? [[`${d.n0}/${d.n}`, true]] : [], !ok); }
  else { if (A.fail) A.fail(d); toast(A.no || '뜻대로 되지 않았다.', [], true); }
  dirCheck();
}
/* 달마다: 기한 · 새 지침 · 동료의 부탁 · 녹봉 · 빌려준 돈 */
function dirMonth(){
  if (G.role!=='officer' || !lordOf()){ G.dirs = []; G.dirOffer = []; return; }
  G.dirs = G.dirs || [];
  for (const d of [...G.dirs]){ const D = DIRS[d.k]; if (D.can && !D.can(d)){ G.dirs = G.dirs.filter(x => x!==d); continue; } if (dirDone(d)){ dirFinish(d, true, true); continue; } if (mi() >= d.until) dirFinish(d, D.keep ? D.ok(d) : false, true); else if (D.keep && !D.ok(d)) dirFinish(d, false, true); }
  if (G.path==='mun'){ const g = [25, 50, 80][pathLv()-1]; G.gold += g; }
  for (const l of [...(G.loans||[])]) if (mi() >= l.at){ G.loans = G.loans.filter(x => x!==l); const p = person(l.npc); if (active(p)){ if (Math.random() < .85){ G.gold += l.g; addBond(p.id, 4); news(`${J(p.n, '이')} 빌려 간 돈에 이자를 얹어 갚았다. (금 +${l.g})`, false, true); } else { addBond(p.id, -8); news(`${J(p.n, '은')} 돈을 갚지 못하고 얼굴을 피한다.`, false, true); } } }
  if (!G.dirOfferAt || mi() - G.dirOfferAt >= 2 || !(G.dirOffer||[]).length){ G.dirOffer = dirOffers(); G.dirOfferAt = mi(); G.dirSeen = 0; G.dirRe = 0; }
  if (SIM){ if (dirsOf(0).length < DIR_MAX && G.dirOffer.length) dirTake(0); for (const d of G.dirs) if (DIRS[d.k].act && Math.random() < .5){ d.n0 = (d.n0||0) + 1; const A = DIRS[d.k].act; if (A.win) A.win(d); } return; }
  // 동료의 부탁: 가까운 이가 가끔 찾아온다
  if (!dirsOf(1).length && mi() - (G.askAt||0) >= 3 && Math.random() < .3){
    const L = npcs().filter(p => p.fac===G.pfac && !p.army && !p.female && p.id!==fac(G.pfac).ruler && bond(p.id) >= 10).sort((a, b) => bond(b.id) - bond(a.id)).slice(0, 5);
    if (L.length){ const q = pick(L), ks = Object.keys(DIRS).filter(k => DIRS[k].ask).sort(() => Math.random() - .5); for (const k of ks){ const d = dirMake(k, q.id); if (d){ G.askAt = mi(); G.askOffer = d; askTalk(d); break; } } }
  }
}
function askTalk(d){
  const D = DIRS[d.k], q = person(d.by), say = D.say || (d.k==='a_letter' ? `${city(d.to).n}에 두고 온 식구들이 걱정이오. 이 서신을 전해 주겠소?` : `${d.tn}에 내 원수가 있소. 그놈이 편히 잠드는 꼴은 못 보겠소. 그대의 꾀를 빌려주시오.`);
  talkQ({ title:`${q.n}의 부탁`, bg: d.k==='a_drink' ? 'bg_tavern' : d.k==='a_lend' ? 'bg_market' : d.k==='a_letter' ? 'bg_gate' : d.k==='a_vouch' ? 'bg_palace' : campBg(), slots:{ r:q.id }, lines:[[null, pick([`해 질 무렵, ${J(q.n, '이')} 찾아왔다.`, `막사 앞에서 ${J(q.n, '이')} 기다리고 있었다.`, `${J(q.n, '이')} 주위를 살피더니 다가와 앉았다.`])], [q.id, say]],
    choices:[{ t:'들어주겠다', sub:dirRewardTxt(d) + ` · ${D.mo}개월 안에`, cn:'askY' }, { t:'지금은 어렵다', sub:'인연 -2', cn:'askN' }] });
}
/* 벼슬길 */
function pathUp(){ const P = PATHS[G.path], lv = pathLv(), L = lordOf(); news(`${P.n}의 길에서 ${P.t[lv-1]}에 올랐다. (${P.perk[lv-1]})`, true, true); if (L) talkQ({ title:`${P.t[lv-1]} 임명`, bg:'bg_banquet', slots:{ r:L.id }, lines:[[null, '궁의 섬돌 아래 문무백관이 늘어섰다.'], [L.id, `${me().n}, 그동안의 일을 내 다 보았다. 오늘부터 ${J(P.t[lv-1], '으로')} 삼노라.`], ['me', '분에 넘치는 자리이오나, 맡은 바를 다하겠습니다.'], [null, `${P.t[lv-1]}: ${P.perk[lv-1]}`]] }); }
function pathAsk(){ const L = lordOf(); if (!L || G.path || SIM) return; talkQ({ title:'벼슬길을 정하다', bg:'bg_palace', slots:{ r:L.id }, lines:[[L.id, `${me().n}, 이제 그대도 한 길을 정할 때가 되었다. 어느 길로 나를 돕겠는가?`], [null, '한번 정한 길은 바꿀 수 없다. 길에 따라 내려오는 지침과 얻는 힘이 달라진다.']],
  choices:Object.entries(PATHS).map(([k, P]) => ({ t:`${P.n} — ${P.d}`, sub:P.perk[0], cn:'path', arg:k })) }); }
function promoTalk(){ const L = lordOf(); if (!L || SIM) return; talkQ({ title:`${PlayerRank.name()} 승진`, bg:'bg_palace', slots:{ r:L.id }, lines:[[null, '북이 세 번 울리고, 그대의 이름이 불렸다.'], [L.id, `${me().n}의 공이 크다. 오늘부터 ${J(PlayerRank.name(), '으로')} 삼는다. 병력 ${fmt(troopCap())}까지 거느려도 좋다.`], ['me', '이 은혜, 반드시 공으로 갚겠습니다.']] }); if (!G.path && G.rank >= 1) pathAsk(); }
/* 내 뜻: 스스로 세우는 긴 목표 */
const AIMS = {
  gov:{ n:'한 고을의 주인', d:'태수가 된다', ok:() => !!G.gov, can:() => !G.gov, st:'g' },
  top:{ n:'장수의 끝', d:'대장군에 오른다', ok:() => G.rank > 4.9, can:() => G.rank < 4.9, st:'l' },
  duel:{ n:'천하의 무인', d:'일기토에서 다섯 번 더 이긴다', mk:() => ({ base:G.duels||0 }), bar:a => [(G.duels||0) - a.base, 5], st:'m' },
  siege:{ n:'성을 깨는 자', d:'전투에서 다섯 번 더 이긴다', mk:() => ({ base:G.wins||0 }), bar:a => [(G.wins||0) - a.base, 5], st:'l' },
  plot:{ n:'장막 안의 꾀', d:'계략을 여섯 번 더 성공시킨다', mk:() => ({ base:G.plotWins||0 }), bar:a => [(G.plotWins||0) - a.base, 6], st:'i' },
  friend:{ n:'사람을 얻는 자', d:'인연 60 이상인 벗을 다섯 둔다', bar:() => [npcs().filter(p => bond(p.id) >= 60).length, 5], st:'c' },
  duty:{ n:'믿고 맡기는 신하', d:'지침을 열 번 더 완수한다', mk:() => ({ base:G.dirN||0 }), bar:a => [(G.dirN||0) - a.base, 10], st:'g' },
};
const aimBar = a => { const A = AIMS[a.k]; return A.bar ? A.bar(a) : [A.ok() ? 1 : 0, 1]; };
function aimSet(k){ const A = AIMS[k]; if (!A || (A.can && !A.can())) return; G.aim = Object.assign({ k, at:mi() }, A.mk ? A.mk() : {}); toast(`뜻을 세웠다: ${A.n}`, [[A.d, true]]); }
function aimCheck(quiet){ const a = G.aim; if (!a || !AIMS[a.k]) return; const b = aimBar(a); if (b[0] < b[1]) return; const A = AIMS[a.k], s = A.st; G.aim = null; G.aimDone = (G.aimDone||[]).concat(a.k); G.gold += 300; const chips = [['금 +300', true]]; if (me()[s]==null) me()[s] = me().i; const up = Math.min(2, 100 - me()[s]); if (up > 0){ me()[s] += up; chips.push([`${ST[s]} +${up}`, true]); }
  news(`뜻을 이루었다: ${A.n}. (${chips.map(c => c[0]).join(', ')})`, true, true); if (!quiet) toast(`뜻을 이루었다: ${A.n}`, chips); talkQ({ title:'뜻을 이루다', bg:'bg_house', lines:[[null, `${dateStr()}. 등불 아래 지난날을 돌아본다.`], ['me', `${A.d}… 마침내 해냈다. 다음은 무엇을 바라볼까.`]] }); }

/* ---------------- 튜토리얼: 신분마다 다르게, 화면의 실제 단추를 짚어 가며 ---------------- */
const openHere = () => { G.view = 'map'; G.mapMode = 'world'; G.sel = G.city; G.panel = true; };
const closeHere = () => { G.panel = false; };
const TUT = {
  ruler:[
    { t:'군주의 길', d:'그대는 한 나라의 주인이다. 땅을 넓혀 <b>천하통일</b>(47성 모두)을 이루는 것이 목표다. 싸움은 성 하나하나가 아니라 <b>전선</b>으로 한다.' },
    { sel:'.stats', pre(){ closeHere(); G.view = 'map'; G.mapMode = 'front'; }, t:'나라 살림', d:'금은 징병·계략·투자에, 총병력은 전선의 힘이다. <b>민심</b>이 낮으면 민란이 난다.' },
    { sel:'.mseg', t:'세 가지 지도', d:'<b>전선</b>: 맞붙은 나라와의 싸움을 한 장에. <b>천하</b>: 전체 지도. <b>부족</b>: 이민족 관계.' },
    { sel:'.thtabs', t:'상대할 나라', d:'국경을 맞댄 나라마다 탭이 있다. 눌러서 바꾼다.' },
    { sel:'.thsvg', t:'전선 밀기', d:'가운데 붉은 선이 <b>전선</b>이다. 달이 바뀔 때마다 병력·지형·계책에 따라 움직인다. 끝까지 밀면 <b>적 성을 빼앗고</b>, 밀리면 우리 성을 잃는다. 병력이 적어도 지형과 계책으로 뒤집을 수 있다.' },
    { sel:'.thcard', t:'전선 명령', d:'전선을 누르면 아래에 카드가 뜬다. <b>명령</b>(밀기·지키기·양동), <b>편성</b>(장수·정예 병종), <b>투자</b>(요새·훈련·첩자·잔치).' },
    { sel:'.thdip', t:'맡김', d:'일일이 정하기 귀찮으면 <b>맡김</b>을 켜라. 군사가 전선을 알아서 운영한다.' },
    { sel:'#cnBtn', t:'회의', d:'군사·장수들과 회의해 계책을 고르고 의견을 듣는다.' },
    { sel:'#nextBtn', t:'다음 달', d:'점은 행동력이다. 다 쓰거나 할 일이 없으면 눌러 한 달을 넘긴다. 이때 전선이 움직인다.' },
    { sel:'#menuBtn', t:'메뉴', d:'게임 방법·열전·이민족·설정. 이 안내는 <b>게임 방법</b>에서 다시 볼 수 있다.' } ],
  officer:[
    { t:'장수의 길', d:'그대는 한 주공을 섬기는 장수다. 주공이 맡긴 일을 해내 <b>승진</b>하고, 이름을 떨치고, 가문을 이어 간다. 나라 전체를 움직이는 건 주공의 몫이다.' },
    { sel:'.stats', pre(){ closeHere(); G.view = 'map'; G.mapMode = 'world'; }, t:'내 살림', d:'금·병력·체력. 장수는 행동력이 달마다 4번이다. 체력이 바닥나면 쓰러진다.' },
    { sel:'.dirb', t:'지침', d:'할 일이 모두 여기 있다. <b>주공의 명</b>은 승진이 걸린 큰일, <b>이달의 지침</b>은 골라 받는 일이다. 동료의 부탁과 <b>내 뜻</b>(스스로 세우는 목표)도 여기서 본다.' },
    { sel:'.cpanel .acts', pre(){ openHere(); }, t:'성에서 하는 일', d:'지금 있는 성을 누르면 할 일이 나온다. 훈련·징병·수련·정찰·계략. 적 성을 누르면 출진도 고를 수 있다.' },
    { sel:'.nav', pre(){ closeHere(); }, t:'아래 메뉴', d:'<b>군단</b>: 내 부대와 행군. <b>인물</b>: 동료와 술자리·담론으로 인연을 쌓는다. 인연이 깊으면 싸움을 돕고 부탁을 들고 온다. <b>가문</b>: 혼인과 후계.' },
    { sel:'#nextBtn', t:'다음 달', d:'행동력을 쓰고 눌러 한 달을 넘긴다. 두 달마다 평정에서 주공이 새 일을 내놓는다.' },
    { sel:'#menuBtn', t:'메뉴', d:'게임 방법·열전·설정. 이 안내는 <b>게임 방법</b>에서 다시 볼 수 있다.' } ],
  ronin:[
    { t:'재야의 길', d:'그대는 아직 누구도 섬기지 않는다. 길은 둘이다. 성주에게 <b>사관</b>해 장수가 되거나, <b>의병</b>을 모아 <b>거병</b>해 스스로 군주가 된다.' },
    { sel:'.stats', pre(){ closeHere(); G.view = 'map'; G.mapMode = 'world'; }, t:'내 살림', d:'금·의병·체력. 의병은 거병할 때 데리고 갈 병사다.' },
    { sel:'.cpanel .acts', pre(){ openHere(); }, t:'성에서 하는 일', d:'지금 있는 성을 누르면 할 일이 나온다. <b>의병 모집</b>으로 병사를 모으고, 의병이 500을 넘으면 주인 없는 성이나 약한 성을 쳐 <b>거병</b>할 수 있다. 섬기고 싶은 주인이 있으면 <b>사관</b>.' },
    { sel:'.nav', pre(){ closeHere(); }, t:'아래 메뉴', d:'<b>인물</b>에서 이름난 이들과 인연을 쌓아 두면 거병할 때 함께한다.' },
    { sel:'#nextBtn', t:'다음 달', d:'행동력을 쓰고 눌러 한 달을 넘긴다. 이웃 성으로 옮겨 다니며 때를 기다릴 수도 있다.' },
    { sel:'#menuBtn', t:'메뉴', d:'게임 방법·열전·설정. 이 안내는 <b>게임 방법</b>에서 다시 볼 수 있다.' } ] };
let TUTS = null, tutI = 0, tutWait = 0;
function tutTry(){ tutWait = 0; if (SIM || !G || !G.tutPending) return; if (G.phase==='act' && !(G.talks && G.talks.length) && !document.querySelector('.sheet-bg,.modal-bg,#tut')){ G.tutPending = 0; FirstSteps.start(); } else { tutWait = 1; setTimeout(tutTry, 1200); } }
function tutStart(force){
  if (SIM || !G) return; const r = G.role; if (!TUT[r]) return;
  META.tut = META.tut || {}; if (!force && META.tut[r]) return; META.tut[r] = 1; saveMeta(); track('tutorial', { role:r });
  document.querySelectorAll('.sheet-bg').forEach(x => x.remove()); TUTS = TUT[r]; tutI = 0; G.tutSave = { view:G.view, mapMode:G.mapMode, panel:G.panel, sel:G.sel }; tutShow();
}
function tutEnd(){ const o = document.getElementById('tut'); if (o) o.remove(); TUTS = null; if (G && G.tutSave){ Object.assign(G, G.tutSave); G.tutSave = null; render(); } }
function tutShow(){
  const old = document.getElementById('tut'); if (old) old.remove();
  const st = TUTS && TUTS[tutI]; if (!st) return tutEnd();
  if (st.pre){ st.pre(); render(); }
  requestAnimationFrame(() => setTimeout(() => {
    const el = st.sel ? document.querySelector(st.sel) : null;
    if (st.sel && (!el || !el.getBoundingClientRect().height)){ tutI++; return tutShow(); }
    if (el) el.scrollIntoView({ block:'nearest' });
    const R = el ? el.getBoundingClientRect() : null, pad = 6, vh = innerHeight;
    const n = TUTS.length, last = tutI===n - 1;
    const o = document.createElement('div'); o.id = 'tut';
    const hole = R ? `<div class="tut-hole" style="left:${R.left - pad}px;top:${R.top - pad}px;width:${R.width + pad*2}px;height:${R.height + pad*2}px"></div>` : '<div class="tut-dim"></div>';
    const below = R && R.top + R.height/2 < vh/2, at = !R ? 'top:50%;transform:translateY(-50%)' : below ? `top:${Math.min(vh - 230, R.bottom + pad + 12)}px` : `bottom:${Math.max(12, vh - R.top + pad + 12)}px`;
    o.innerHTML = `${hole}<div class="tut-box" style="${at}"><div class="tut-n">${tutI + 1} / ${n}</div><b>${st.t}</b><p>${st.d}</p><div class="tut-b"><button class="tut-skip">건너뛰기</button><button class="tut-go">${last ? '시작하자' : '다음'}</button></div></div>`;
    document.body.appendChild(o);
    o.querySelector('.tut-go').onclick = () => { tutI++; if (tutI >= n) tutEnd(); else tutShow(); };
    o.querySelector('.tut-skip').onclick = tutEnd;
  }, 60));
}
/* ---------------- 장면 그림 고르기 ---------------- */
const isWinter = () => G && (G.month===12 || G.month<=2);
function fieldBg(){ if (!G) return 'bg_field'; const m = G.month, r = Math.random(); if (isWinter() && r < .6) return 'bg_field_snow'; if (m>=6 && m<=8 && r < .35) return 'bg_field_rain'; const r2 = Math.random(); return r2 < .2 ? 'bg_field_dawn' : r2 < .4 ? 'bg_field_dusk' : 'bg_field'; }
const campBg = () => isWinter() && Math.random() < .7 ? 'bg_snowcamp' : 'bg_camp';
function battleBg(B){ const t = TERRAIN[B.to] || 'plain'; if (isSiege(B) || B.kind==='raise') return B.ps==='att' ? 'bg_siege' : 'bg_wallguard'; if (t==='river' && Math.random() < .6) return 'bg_river'; if (t==='mountain' && Math.random() < .6) return 'bg_pass'; return fieldBg(); }
const EV_BG = { frbreak:'bg_field_dusk', frduel:'bg_field_dawn', histfate:'bg_shrine', quiet:'bg_ferry', book:'bg_house', plague:'bg_market', hermit:'bg_ferry', horse:'bg_field', drink:'bg_tavern', sworn:'bg_banquet', rival:'camp', marry:'bg_house', kid:'bg_house', sick:'bg_shrine', teach:'bg_house', feast:'bg_banquet', slander:'bg_palace', bribe:'bg_wallnight', campaign:'bg_council', gift:'bg_palace', famine:'bg_market', envoy:'bg_gate', talent:'bg_market', revolt:'bg_market', bigfeast:'bg_banquet', emperor:'end_unify', rwork:'bg_market', rinvite:'bg_gate', desert:'camp', engine:'bg_siege', nightraid:'bg_wallnight', rescue:'bg_wallguard', spy:'bg_pass', peace:'bg_gate', purge:'bg_jail', newlord:'bg_palace', guandu:'s_b200_guandu', chibi:'s_b208_chibi', samgo:'bg_house', hduel:'field' };
function evBg(id){ const k = EV_BG[id]; if (!k) return ''; if (k==='camp') return campBg(); if (k==='field') return fieldBg(); return k; }
/* ---------------- 행동 ---------------- */
function spend(gold){ if (G.ap<=0) return false; if (gold && G.gold<gold) return false; G.ap--; if (gold) G.gold -= gold; return true; }
function toast(msg, chips=[], bad=false){ msg = Dynasty.fix(JF(msg)); G.toast = { msg, chips, bad, t:Date.now() }; }
/* 2026-12-06 대장간 일반 장비 (사장님 "장비를 얻어서 더 강해지게"): [이름, 칸, 능력(×5), 금]. 이름난 보물(GEAR)보다 약하고 금으로 만든다 */
const GEAR_FORGE = { f_blade1:["단련한 환도","weapon",{mu:1},280], f_blade2:["명장의 대도","weapon",{mu:2},900], f_horse1:["튼튼한 군마","horse",{yong:1},280], f_horse2:["서량 준마","horse",{yong:2},900], f_book1:["병법 필사본","book",{ji:1},240], f_book2:["태공병법 주해","book",{ji:1,yong:1},800],
  /* 2026-12-07 비싼 명품 (사장님 "무기도 좀 비싼 가격으로 몇 개 더"): 이름난 보물과 겨루거나 넘는다 */
  f_blade3:["백련강 참마도","weapon",{mu:3},2400], f_spear3:["용린 장창","weapon",{mu:3,yong:1},4200], f_bow3:["패왕궁","weapon",{mu:2,yong:2},5200], f_blade4:["현철 언월도","weapon",{mu:4},7500], f_horse3:["한혈마","horse",{yong:3},3800], f_book3:["음부경 비전","book",{ji:3,yong:1},4800],
  /* 2026-12-18 지략·정무·인망 장비 (사장님 "대부분 용병 아니면 무용인데 지략·정무·인망 아이템도 많이"): 서책은 병법서 칸, 나머지는 새 '보물' 칸 */
  b_ji1:["귀곡자","book",{ji:1},260], b_jeong1:["상군서","book",{jeong:1},260], b_in1:["논어 집주","book",{in:1},260],
  b_ji2:["전국책","book",{ji:2},1000], b_jeong2:["관자","book",{jeong:2},1000], b_in2:["춘추좌씨전","book",{in:1,jeong:1},950],
  b_jeong3:["구장산술","book",{jeong:3},4000], b_in3:["효경 고본","book",{in:3},4000], b_ji3:["맹덕신서","book",{ji:3,jeong:1},5200],
  t_fan1:["학우선","treasure",{ji:1},300], t_seal1:["청동 인장","treasure",{jeong:1},300], t_jade1:["백옥 패","treasure",{in:1},300],
  t_fan2:["깃털 부채","treasure",{ji:2},1100], t_seal2:["금인자수","treasure",{jeong:2},1100], t_jade2:["남전 옥배","treasure",{in:2},1100],
  t_robe:["팔괘 학창의","treasure",{ji:2,in:1},2800], t_ledger:["호적 대장","treasure",{jeong:2,in:1},2800], t_cup:["한실 하사 옥잔","treasure",{in:2,jeong:1},2800],
  t_lamp:["칠성등","treasure",{ji:3,jeong:1},5000], t_tally:["천자의 부절","treasure",{jeong:3,in:1},5000], t_bi:["화씨지벽","treasure",{in:4},6500] };
for (const [k, v] of Object.entries(GEAR_FORGE)) if (!GEAR[k]) GEAR[k] = v.slice(0, 3);
const GEAR_ID = Object.fromEntries(Object.entries(GEAR).map(([k, v]) => [v[0], k]));
/** 장비 창고 — 장수 한 명이 가진 장비(p.gear 이름 목록)와 칸마다 장착한 것(p.eqg). 장착한 것만 능력치에 더한다(보물 1점 = 능력 +5, 처음 세상에 있던 보물과 같은 규칙).
 *  얻으면 그 칸에서 더 좋은 것일 때 자동으로 바꿔 낀다. 빼앗기면 능력치에서 뺀다 */
class Armory {
  static SK = { mu:'m', ji:'i', yong:'l', in:'c', jeong:'g' };
  static SLOT_N = { weapon:'무기', horse:'말', book:'병법서', treasure:'보물' };
  static score(gid){ const g = GEAR[gid]; return g ? Object.values(g[2] || {}).reduce((a, b) => a + b, 0) + (GEAR_FORGE[gid] ? 0 : 0.5) : 0; } /* 같은 점수면 이름난 보물이 먼저 */
  static eq(p){ if (!p.eqg){ p.eqg = {}; for (const n of p.gear || []){ const gid = GEAR_ID[n]; if (gid && GEAR[gid] && !p.eqg[GEAR[gid][1]]) p.eqg[GEAR[gid][1]] = gid; } } return p.eqg; } /* 옛 저장: 처음부터 가진 보물은 이미 능력치에 들어가 있음 */
  static bump(p, gid, sign){ for (const [k, v] of Object.entries(GEAR[gid][2] || {})){ const f = Armory.SK[k]; p[f] = clamp(Math.round((p[f] ?? p.i ?? 50) + sign * v * 5), 1, 100); } }
  static owns(p, gid){ return (p.gear || []).includes(GEAR[gid][0]); }
  static best(p, slot){ let b = null; for (const n of p.gear || []){ const g = GEAR_ID[n]; if (g && GEAR[g] && GEAR[g][1]===slot && (!b || Armory.score(g) > Armory.score(b))) b = g; } return b; }
  /** 2026-12-18 가진 장비는 모두 능력치에 더한다(사장님 선택). p.eqAll = 능력치에 이미 더한 장비 목록. 칸마다 eqg는 전투에 쓰는 대표 장비일 뿐 */
  static cnt(p){ if (!p.eqAll){ Armory.eq(p); p.eqAll = Object.values(p.eqg).filter(g => g && GEAR[g]); } return p.eqAll; } /* 옛 저장: 끼고 있던 것만 더해져 있음 */
  static sync(p){ const C = Armory.cnt(p);
    for (const n of p.gear || []){ const g = GEAR_ID[n]; if (g && GEAR[g] && !C.includes(g)){ Armory.bump(p, g, +1); C.push(g); } }
    for (const g of [...C]) if (!GEAR[g] || !Armory.owns(p, g)){ if (GEAR[g]) Armory.bump(p, g, -1); C.splice(C.indexOf(g), 1); } }
  static refit(p, slot){ const E = Armory.eq(p), cur = E[slot]; if (cur && p.eqLock && p.eqLock[slot] && Armory.owns(p, cur)) return; E[slot] = Armory.best(p, slot) || null; }
  /** 2026-12-18 직접 장착: 칸마다 하나. 직접 고른 칸은 새 장비를 얻어도 저절로 바뀌지 않는다 */
  static wear(p, gid){ if (!p || !GEAR[gid] || !Armory.owns(p, gid)) return; const E = Armory.eq(p), sl = GEAR[gid][1]; E[sl] = gid; (p.eqLock = p.eqLock || {})[sl] = 1; }
  /** 얻기: 이미 있으면 false */
  static give(p, gid){ if (!p || !GEAR[gid] || Armory.owns(p, gid)) return false; Armory.cnt(p); (p.gear = p.gear || []).push(GEAR[gid][0]); Armory.sync(p); Armory.refit(p, GEAR[gid][1]); return true; }
  /** 빼앗기: 가진 사람 목록에서 빼고, 끼고 있었으면 다음으로 좋은 것을 낀다 */
  static take(p, gid){ if (!p || !Armory.owns(p, gid)) return false; Armory.cnt(p); const E = Armory.eq(p), slot = GEAR[gid][1]; if (E[slot]===gid) E[slot] = null; p.gear = p.gear.filter(n => n!==GEAR[gid][0]); Armory.sync(p); Armory.refit(p, slot); return true; }
  /** 적장에게서 전리품: 무기 → 말 → 병법서 순으로 끼고 있는 것 하나. 없으면 낮은 확률로 대장간급 장비 */
  static loot(foeId, chance, why){ const f = foeId && G.people[foeId], m = me(); if (!m) return null;
    if (f && Math.random() < chance){ const E = Armory.eq(f); for (const sl of ['weapon','horse','book','treasure']){ const g = E[sl]; if (g && !Armory.owns(m, g)){ Armory.take(f, g); Armory.give(m, g); return Armory.note(g, `${why} ${f.n}에게서`); } } }
    if (Math.random() < chance * 0.35){ const pool = ['f_blade1','f_horse1','f_book1','b_ji1','b_jeong1','b_in1','t_fan1','t_seal1','t_jade1'].filter(g => !Armory.owns(m, g)); if (pool.length){ const g = pool[Math.floor(Math.random()*pool.length)]; Armory.give(m, g); return Armory.note(g, '전리품'); } }
    return null; }
  static note(gid, src){ const [n] = GEAR[gid]; return `${src} ${J(n,'을')} ${/에게서$/.test(src) ? '빼앗았다' : '얻었다'} (${Armory.fx(gid)})`; }
  static fx(gid){ return Object.entries(GEAR[gid][2] || {}).map(([k, v]) => `${ST[Armory.SK[k]]} +${v*5}`).join(' · '); }
  /** 전투 화면으로 보낼 장착 장비: [{ slot, name, p(점수) }] */
  static battle(p){ if (!p) return []; const E = Armory.eq(p); return ['weapon','horse','book'].filter(sl => E[sl] && GEAR[E[sl]]).map(sl => ({ slot: sl, name: GEAR[E[sl]][0], p: Math.round(Armory.score(E[sl])) })); }
  /** 선물: 내가 가진 장비를 우리 장수에게 준다. 좋은 것일수록 인연·충성이 크게 오른다(행동력 1) */
  static giftable(){ const m = me(); return Object.values(G.people).filter(q => q.id!==G.pid && q.alive && active(q) && (G.pfac ? q.fac===G.pfac : q.city===m.city)).sort((a, b) => (b.city===m.city) - (a.city===m.city) || (a.loy||0) - (b.loy||0)).slice(0, 14); }
  static gift(gid, pid){ const m = me(), p = G.people[pid]; if (!p || !GEAR[gid] || !Armory.owns(m, gid)) return; if (Armory.owns(p, gid)) return toast(`${p.n}은(는) 이미 같은 것을 가졌다.`, [], true); if (!spend(0)) return toast('행동력이 필요하다.', [], true);
    const sc = Armory.score(gid), b = Math.round(5 + sc*4), l = Math.round(4 + sc*3); Armory.take(m, gid); Armory.give(p, gid); addBond(pid, b); p.loy = clamp((p.loy||50) + l, 0, 100);
    toast(`${p.n}에게 ${J(GEAR[gid][0],'을')} 선물했다. ${p.n}이(가) 크게 기뻐한다.`, [[`인연 +${b}`, true], [`충성 +${l}`, true], [Armory.fx(gid), true]]); }
  static forge(gid){ const F = GEAR_FORGE[gid], m = me(); if (!F || Armory.owns(m, gid)) return; if (!spend(F[3])) return toast(`금 ${F[3]}과 행동력이 필요하다.`, [], true); Armory.give(m, gid); toast(`${J(F[0],'을')} 얻었다. 가진 장비는 모두 능력치에 더해진다.`, [[Armory.fx(gid), true]]); }
}
const hasT = (p, k) => !!(p && p.tr2 && p.tr2.includes(k));
function check(stat, d){ let v = me()[stat]; const tr = me().tr; if ((tr==='맹장'&&stat==='m')||(tr==='지장'&&stat==='i')||(tr==='인덕'&&stat==='c')) v += 10; return clamp(.5 + (v-d)/50, .05, .95); }
const roll = (stat, d) => Math.random() < check(stat, d);
function trustAdd(v){ if (v<0 && me().tr==='충의') v = Math.round(v*.6); if (v<0 && G.path==='mun' && pathLv() >= 2) v = Math.round(v*.7); if (v>0 && me().tr==='인덕') v = Math.round(v*1.2); G.trust = clamp(G.trust+v); return v; }
// 원정 군량: 평소 먹이는 값은 유지비에 들어 있으므로, 원정에서 더 드는 몫만 받는다
const foodCost = (troops, months) => Math.round(troops/1000*months*6);
const plotBonus = () => clamp((me().i-65)/300, -.05, .15) + dif().plot + (hasT(me(),'gangye') ? .08 : 0) + (G.role==='officer' && G.path==='chaek' ? pathLv()*.03 : 0) + (lg('mun') >= 2 ? .06 : 0);
function plotChance(kind, cid, gid){
  const c = city(cid), dg = bestGen(cid, c.owner), res = dg ? dg.i : 40;
  if (kind==='discord'){ const t = person(gid); return clamp(.15 + (me().i-60)/120 + (me().c-60)/200 + bond(gid)/200 - (t.loy||70)/250 + plotBonus(), .03, .85); }
  return clamp(check('i', res + ({ rumor:5, arson:15, inside:10 }[kind]||10)) + plotBonus(), .03, .95);
}
// 회유: 성을 맡은 장수를 꾀어 성째로 넘겨받는다. 충성이 높거나 주군이 그 성에 있으면 거의 안 통한다
function cedeTarget(cid){ const c = city(cid); if (!c.owner || c.owner===G.pfac) return null; const F = fac(c.owner), L = peopleIn(cid, c.owner).filter(p => active(p) && !p.army); if (L.some(p => p.id===F.ruler)) return null; return (c.gov && L.find(p => p.id===c.gov)) || L.sort((a, b) => (b.l + b.i) - (a.l + a.i))[0] || null; }
function cedeChance(cid){ const c = city(cid), t = cedeTarget(cid); if (!t || !G.pfac) return 0; const F = fac(c.owner), R = person(F.ruler);
  const ours = totalTroops(G.pfac), theirs = Math.max(1, totalTroops(c.owner)), fr = frontsOf(G.pfac).filter(f => f.foe.includes(cid)).map(f => frState(f.id).p), kin = R && (PARENT[t.id]===R.id || PARENT[R.id]===t.id || HEIRS[R.id]===t.id);
  if (kin || capitalOf(c.owner)===cid) return .01;
  return clamp(.03 + (me().c - 60)/260 + (me().i - 60)/320 + bond(t.id)/260 - ((t.loy||70) - 50)/110 + clamp((ours/theirs - 1)*.06, -.06, .12) + (fr.length && Math.max(...fr) >= 60 ? .08 : 0) + (grainOf(c) <= 1 ? .06 : 0) + (citiesOf(c.owner).length <= 2 ? .05 : 0) + plotBonus()*.5, .01, .45); }
function armyPlotChance(a){ const g = a.gens.map(person).find(p => p && p.alive); return clamp(check('i', (g ? g.i : 40) + 5) + plotBonus(), .03, .95); }

