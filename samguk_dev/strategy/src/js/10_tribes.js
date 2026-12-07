/* =====================================================================
   이민족과 정예 병종
   변방의 여섯 부족은 그 땅을 가진 세력을 약탈하거나, 손을 잡으면 원군과 고유 병종을 내준다.
   정예 병종은 전선마다 하나씩 둔다. 지형에 따라 미는 힘·버티는 힘이 달라진다.
   ===================================================================== */
const TRIBES = {
  wuhuan:{ n:'오환', gl:'오', home:['yp','bp','ji'], str:72, corps:'wuhuan', friend:{ yuanshao:50, gongsunzan:-40 }, d:'북방 초원의 기마 부족. 평야에서 따를 자가 없다.' },
  xiongnu:{ n:'남흉노', gl:'흉', home:['jny','sd'], str:68, corps:'xiongnu', friend:{}, d:'병주 일대의 말 탄 궁수들. 달리며 쏘는 화살이 무섭다.' },
  qiang:{ n:'강족', gl:'강', home:['ww','ts','ad'], str:74, corps:'qiang', friend:{ mateng:60, machao:60, dongzhuo:30, hansui:50 }, d:'서량 고원의 부족. 마씨 집안과 피로 맺어져 있다.' },
  nanman:{ n:'남만', gl:'만', home:['jg','jz'], str:70, corps:'xiang', corps2:'tengjia', friend:{ menghuo:90 }, d:'남중 밀림의 부족. 코끼리와 등나무 갑옷으로 싸운다.' },
  shanyue:{ n:'산월', gl:'월', home:['kj','yz','jy','wx'], str:62, corps:'shanyue', friend:{ sunquan:-40, sunce:-40, sunjian:-30 }, d:'강동 산속의 부족. 손씨와 오래 싸워 왔다.' },
  wuling:{ n:'무릉만', gl:'계', home:['wl','ll'], str:60, corps:'wuling', friend:{ liubei:25 }, d:'형남 산골의 부족. 산길 싸움에 능하다.' }
};
const CORPS = {
  hubao:{ n:'호표기', gl:'표', p:[1.3,1.1,1.05], h:.9, rulers:['cao','caopi'], gens:['caochun','caoxiu','caozhen'], d:'조조의 친위 기병. 백 명의 장수감에서 뽑았다. 평야 공세에 가장 강하다.' },
  qingzhou:{ n:'청주병', gl:'청', p:[1.1,1.05,1.05], h:.75, rulers:['cao','caopi'], gens:[], d:'항복한 황건 삼십만에서 가려 뽑은 보병. 좀처럼 밀리지 않는다.' },
  baier:{ n:'백이병', gl:'이', p:[1.05,1.1,1.05], h:.7, rulers:['liubei','liushan'], gens:['chendao'], d:'유비의 친위대. 흰 깃 장식을 달고 끝까지 진을 지킨다.' },
  wudang:{ n:'무당비군', gl:'비', p:[1.05,1.35,1.1], h:.85, rulers:[], gens:['wangping','zhugeliang'], tribe:'nanman', both:1, d:'남중의 용사로 꾸린 산악 부대. 산악 공세에 가장 강하다. (제갈량·왕평 + 남만과 화친)' },
  jiefan:{ n:'해번군', gl:'번', p:[1.05,1.05,1.3], h:.85, hr:.7, rulers:['sunquan','sunce','sunjian'], gens:[], d:'손씨의 친위 수군. 강 전선에서 밀고 버티는 데 모두 강하다.' },
  daji:{ n:'대극사', gl:'극', p:[1.15,1.05,1.0], h:.8, rulers:['yuanshao'], gens:['zhanghe'], d:'원소의 중갑 극병. 평야에서 단단하다.' },
  xiandeng:{ n:'선등사', gl:'등', p:[1.1,1.1,1.0], h:.75, bleed:.02, rulers:[], gens:['quyi'], d:'국의의 쇠뇌 결사대. 달려드는 기병을 쇠뇌로 꺾는다. 적 손실이 늘어난다.' },
  baima:{ n:'백마의종', gl:'백', p:[1.3,1.0,1.0], h:.95, rulers:['gongsunzan'], gens:[], d:'흰 말만 탄 공손찬의 궁기병. 평야를 휩쓴다.' },
  xianzhen:{ n:'함진영', gl:'함', p:[1.22,1.22,1.15], h:.85, rulers:[], gens:['gaoshun'], d:'고순의 칠백 정예. 어떤 땅에서든 진을 무너뜨린다.' },
  xiliang:{ n:'서량철기', gl:'철', p:[1.3,1.12,.95], h:.9, rulers:['mateng','machao','hansui','dongzhuo'], gens:['machao','pangde'], d:'서량의 철갑 기병. 평야와 고원에서 강하다.' },
  feixiong:{ n:'비웅군', gl:'웅', p:[1.2,1.1,1.0], h:.9, rulers:['dongzhuo'], gens:['lijue','guosi','huaxiong'], d:'동탁의 친위 정예.' },
  huangjin:{ n:'황건 역사', gl:'황', p:[1.15,1.05,1.05], h:1, sup:-.3, rulers:['zhangjiao'], gens:['zhangbao_hj','zhangliang'], d:'믿음으로 뭉친 장정들. 군량을 적게 먹는다.' },
  wuhuan:{ n:'오환 돌기', gl:'오', p:[1.3,1.0,.95], h:.95, tribe:'wuhuan', d:'천하 명기. 평야 공세에 강하다.' },
  xiongnu:{ n:'흉노 궁기', gl:'흉', p:[1.15,1.05,1.0], h:.9, bleed:.02, tribe:'xiongnu', d:'달리며 쏜다. 싸우는 달마다 적 손실이 늘어난다.' },
  qiang:{ n:'강족 철기', gl:'강', p:[1.2,1.2,.95], h:.9, tribe:'qiang', d:'고원의 기병. 평야와 산악 모두에서 민다.' },
  xiang:{ n:'상병(코끼리)', gl:'상', p:[1.4,1.0,.9], h:.9, fire:1, tribe:'nanman', d:'코끼리 떼. 평야에서 막을 수 없다. 다만 지략 85 이상의 적 군사는 불로 코끼리를 되돌린다.' },
  tengjia:{ n:'등갑병', gl:'등', p:[1.05,1.15,1.15], h:.6, fire:1, tribe:'nanman', d:'기름 먹인 등나무 갑옷. 칼과 화살이 들지 않아 거의 밀리지 않는다. 불에는 속수무책.' },
  shanyue:{ n:'산월 정병', gl:'월', p:[1.0,1.25,1.15], h:.85, tribe:'shanyue', d:'산과 물에 익숙한 용사들.' },
  zhishu:{ n:'직할 정예', gl:'직', p:[1.08,1.06,1.06], h:.88, any:1, d:'군주가 직접 가려 뽑은 상비군. 고유 병종이 없는 세력도 조련해 키울 수 있다.' },
  wuling:{ n:'무릉 만병', gl:'계', p:[1.0,1.25,1.05], h:.8, tribe:'wuling', d:'산길에서 나타났다 사라진다. 산악에서 강하다.' }
};
for (const k in CORPS) CORPS[k].k = k;
const TI = { plain:0, mountain:1, river:2 };
function tribeSt(id){ G.tribes = G.tribes || {}; if (!G.tribes[id]){ const r = G.pfac && fac(G.pfac) ? fac(G.pfac).ruler : null; G.tribes[id] = { rel: (TRIBES[id].friend[r] || 0), vas:0 }; } return G.tribes[id]; }
const tribeAlly = id => { const T = tribeSt(id); return T.rel >= 60 || T.vas > 0; };
function tribeFriendOf(fid, tid){ if (fid===G.pfac) return tribeAlly(tid); const f = fac(fid); return !!(f && (TRIBES[tid].friend[f.ruler]||0) >= 50); }
function corpsAvail(fid){
  const f = fac(fid); if (!f) return [];
  const L = Object.keys(CORPS).filter(k => { const c = CORPS[k]; if (c.any) return false; const byR = (c.rulers||[]).includes(f.ruler), byG = (c.gens||[]).some(g => { const p = G.people[g]; return p && p.alive!==false && p.fac===fid; }), byT = c.tribe ? tribeFriendOf(fid, c.tribe) : false;
    return c.both ? (byG && byT) : (byR || byG || (c.tribe && !c.both && byT)); });
  if (!L.length && fid===G.pfac && G.role==='ruler') L.push('zhishu');
  return L;
}
for (const c of Object.values(CORPS)) c.gl = c.n[0]; CORPS.xiang.gl = '코'; CORPS.wuhuan.gl = '환'; CORPS.baima.gl = '마'; CORPS.wuling.gl = '릉'; CORPS.xiandeng.gl = '등';
Object.assign(TRIBES.wuhuan, { gl:'오' }); TRIBES.xiongnu.gl = '흉'; TRIBES.qiang.gl = '강'; TRIBES.nanman.gl = '만'; TRIBES.shanyue.gl = '월'; TRIBES.wuling.gl = '릉';
const CORPS_V = { zhishu:'heavy', hubao:'cav', baima:'cav', xiliang:'cav', wuhuan:'cav', qiang:'cav', xiongnu:'cav', feixiong:'cav', xiang:'eleph', qingzhou:'heavy', baier:'heavy', daji:'heavy', xianzhen:'heavy', tengjia:'heavy', huangjin:'heavy', xiandeng:'ranged', jiefan:'ranged', shanyue:'ranged', wuling:'ranged', wudang:'ranged' };
// 어느 싸움에서든 그 세력의 정예 병종이 나온다: 전선에 둔 병종이 먼저, 없으면 그 땅에 가장 맞는 병종
function battleCorps(B, fid){
  if (!fid || !fac(fid)) return null; const L = corpsAvail(fid); if (!L.length) return null; const ti = TI[TERRAIN[B.to] || 'plain'] || 0;
  if (fid===G.pfac){ const F = frontsOf(G.pfac).find(f => f.my.includes(B.to) || f.foe.includes(B.to)), k = F && frState(F.id).corps; if (k && L.includes(k)) return k; }
  return L.slice().sort((a, b) => CORPS[b].p[ti] - CORPS[a].p[ti])[0];
}
function frCorps(F, S){ const k = S.corps; return k && CORPS[k] && corpsAvail(G.pfac).includes(k) ? CORPS[k] : null; }
function frFoeCorps(F){ const t = TI[frTerr(F)], L = corpsAvail(F.ef); if (!L.length) return null; const used = new Set(); for (const o of frontsOf(G.pfac)){ if (o.ef!==F.ef) continue; if (o.id===F.id) break; const k = L.filter(x => !used.has(x)).sort((a, b) => CORPS[b].p[frIdx(o)] - CORPS[a].p[frIdx(o)])[0]; if (k) used.add(k); }
  const k = L.filter(x => !used.has(x)).sort((a, b) => CORPS[b].p[t] - CORPS[a].p[t])[0]; return k ? CORPS[k] : null; }
const frIdx = F => TI[frTerr(F)];
const corpsHold = (c, terr, oppI) => !c ? 1 : c.fire && oppI >= 85 ? 1.2 : terr==='river' && c.hr ? c.hr : c.h;
const corpsPush = (c, terr, oppI) => !c ? 1 : c.fire && oppI >= 85 ? .9 : c.p[TI[terr]];
// 부족의 한 달: 약탈·원군·관계 변화
function tribeStep(ff){
  if (ff || SIM) return;
  for (const [id, T] of Object.entries(TRIBES)){
    const homes = T.home.map(city), mine = homes.filter(c => c.owner===G.pfac);
    if (G.pfac && (G.role==='ruler' || G.role==='officer')){
      const S = tribeSt(id); if (S.vas > 0) S.vas--; if (S.rel > 0 && S.vas<=0 && Math.random() < .5) S.rel--; if (S.rel < 0 && Math.random() < .3) S.rel++;
      if (mine.length && S.vas<=0 && S.rel <= -30 && Math.random() < .12 + (-S.rel)/400){ const c = pick(mine), n = Math.round(c.troops*rnd(.06, .1)); c.troops -= n; const g = Math.min(G.role==='ruler' ? G.gold : 0, Math.round(rnd(40, 120))); if (G.role==='ruler') G.gold -= g;
        for (const F of frontsOf(G.pfac)) if (F.my.includes(c.id)){ const So = frState(F.id); So.p = clamp(So.p - 8, -100, 100); }
        news(`${T.n}이(가) ${c.n} 일대를 약탈했다. 병력 -${fmt(n)}${g ? `, 금 -${g}` : ''}. 뒤가 어지러워 그쪽 전선이 흔들린다.`, false, true); }
      else if (tribeAlly(id) && Math.random() < .2){ const near = mine[0] || citiesOf(G.pfac).filter(c => c.adj.some(a => T.home.includes(a)))[0]; if (near){ const n = Math.round(rnd(800, 1500)); near.troops += n; news(`${T.n}의 원군 ${fmt(n)}이 ${near.n}에 닿았다.`, false, true); } }
    }
    // 다른 세력의 땅도 가끔 약탈당한다
    const others = homes.filter(c => c.owner && c.owner!==G.pfac && !tribeFriendOf(c.owner, id));
    if (others.length && Math.random() < .06){ const c = pick(others); c.troops = Math.round(c.troops*.92); if (visible(c.id)) news(`${T.n}이(가) ${facName(c.owner)}의 ${c.n}을(를) 약탈했다.`, false, false); }
  }
}
const tribeNear = id => { const T = TRIBES[id]; return G.pfac && citiesOf(G.pfac).some(c => T.home.includes(c.id) || c.adj.some(a => T.home.includes(a))); };
function tribeAct(id, k){
  if (G.role!=='ruler') return toast('부족과의 교섭은 군주의 일이다.', [], true);
  const T = TRIBES[id], S = tribeSt(id), R = me();
  if (!tribeNear(id)) return toast(`${T.n}의 땅과 닿아 있지 않다.`, [], true);
  if (k==='gift'){ if (!spend(200)) return toast('금 200과 행동력이 필요하다.', [], true); const v = Math.round(rnd(10, 16) + R.c/12); S.rel = clamp(S.rel + v, -100, 100); Snd.sfx('coin'); return toast(`${T.n}의 대인에게 비단과 소금을 보냈다.`, [[`관계 +${v}`, true]]); }
  if (k==='pact'){ if (S.rel < 40) return toast('관계가 40은 되어야 맹약을 맺을 수 있다.', [], true); if (!spend(400)) return toast('금 400과 행동력이 필요하다.', [], true); S.rel = 80; Snd.sfx('gong'); talkQ({ title:`${T.n}과의 맹약`, bg:'bg_camp', lines:[[null, `${T.n}의 대인이 흰 말을 잡아 그 피로 맹세했다. "그대의 적이 곧 우리의 적이다."`]] }); return toast(`${T.n}과 맹약을 맺었다. ${CORPS[T.corps].n}${T.corps2 ? '·' + CORPS[T.corps2].n : ''}을(를) 전선에 둘 수 있다.`, [['맹약', true]]); }
  if (k==='subdue'){ const base = citiesOf(G.pfac).filter(c => T.home.includes(c.id) || c.adj.some(a => T.home.includes(a))).sort((a, b) => b.troops - a.troops)[0]; if (!base || base.troops < 5000) return toast('부족의 땅 가까운 성에 병력 5천은 있어야 한다.', [], true); if (!spend(0)) return toast('이번 달 행동력이 없다.', [], true);
    const g = bestGen(base.id, G.pfac) || R, ch = clamp(.5 + ((g.m + g.l)/2 - T.str)/40 + (base.troops - 8000)/40000, .1, .9);
    if (Math.random() < ch){ base.troops = Math.round(base.troops*.92); S.vas = 36; S.rel = Math.max(S.rel, 20); Snd.sfx('win'); talkQ({ title:`${T.n} 토벌`, bg:'bg_field', lines:[[g.id===G.pid ? 'me' : g.id, `${T.n}의 본거지를 깨뜨렸습니다. 대인이 무릎을 꿇고 군마를 바쳤습니다.`]] }); return toast(`${T.n}을(를) 복속시켰다. 세 해 동안 약탈이 없고 병종을 쓸 수 있다.`, [['복속 36개월', true]]); }
    base.troops = Math.round(base.troops*.82); S.rel = clamp(S.rel - 30, -100, 100); Snd.sfx('lose'); return toast(`${g.n}의 토벌군이 ${T.n}의 유인에 걸려 크게 졌다.`, [['병력 -18%', false], ['관계 -30', false]], true); }
  if (k==='incite'){ if (S.rel < 20) return toast('관계가 20은 되어야 부탁할 수 있다.', [], true); const tg = T.home.map(city).concat(T.home.flatMap(h => city(h).adj).map(city)).filter(c => c.owner && c.owner!==G.pfac && hostile(G.pfac, c.owner)); if (!tg.length) return toast('부족이 칠 만한 적이 가까이에 없다.', [], true); if (!spend(300)) return toast('금 300과 행동력이 필요하다.', [], true);
    const ef = tg[0].owner; for (const c of tg.filter(c => c.owner===ef).slice(0, 3)) c.troops = Math.round(c.troops*.88); for (const F of frontsOf(G.pfac)) if (F.ef===ef){ const So = frState(F.id); So.p = clamp(So.p + 8, -100, 100); } S.rel -= 5; Snd.sfx('hooves');
    return toast(`${T.n}이(가) ${facName(ef)}의 뒤를 휩쓸었다.`, [['적 병력 -12%', true], [`${facName(ef)} 전선 +8`, true]]); }
}
function openTribes(){
  const rows = Object.entries(TRIBES).map(([id, T]) => { const S = tribeSt(id), near = tribeNear(id), st = S.vas > 0 ? ['복속 ' + S.vas + '개월','up'] : S.rel >= 60 ? ['맹약','gold'] : S.rel >= 20 ? ['우호','up'] : S.rel <= -30 ? ['적대','down'] : ['중립',''];
    const ruler = G.role==='ruler', b = (k, t, sub, dis) => `<button data-ta="${id}:${k}" ${dis || !ruler || !near ? 'disabled' : ''}><b>${t}</b><small>${sub}</small></button>`;
    return `<div class="trb ${near ? '' : 'far'}"><div class="trart" style="background-image:url(art/tr_${id}.webp)"></div><div class="row" style="gap:10px;align-items:center"><img class="cimg" src="art/u_${T.corps}.webp" alt="" loading="lazy"><div class="grow"><b>${T.n}</b> <span class="chip ${st[1]}">${st[0]}</span><small class="d">${T.d} · 땅: ${T.home.map(h => city(h).n).join('·')}</small></div><b class="pv">${S.rel}</b></div>
      <div class="tiny">병종: <b>${CORPS[T.corps].n}</b>${T.corps2 ? ` · <b>${CORPS[T.corps2].n}</b>` : ''} — ${tribeAlly(id) ? '지금 쓸 수 있다' : '맹약(관계 60)이나 복속하면 쓸 수 있다'}</div>
      ${near ? `<div class="thbtns q4">${b('gift','선물','금 200 · 관계 +')}${b('pact','맹약','금 400 · 관계 40 이상', S.rel < 40 || S.rel >= 60)}${b('subdue','토벌','병력 5천 · 이기면 복속')}${b('incite','적을 치게 한다','금 300 · 관계 20 이상', S.rel < 20)}</div>` : '<p class="tiny muted" style="margin:0">우리 땅과 닿아 있지 않다.</p>'}</div>`; }).join('');
  const vs_ = Object.keys(G.vassals||{}).filter(f => fac(f) && fac(f).alive).map(f => { const V = G.vassals[f]; return `<div class="trb"><div class="row" style="gap:10px;align-items:center"><span class="mg" style="--c:${facColor(f)}">속</span><div class="grow"><b>${esc(facName(f))}</b> <span class="chip gold">속국 ${V.m}개월</span><small class="d">성 ${citiesOf(f).length} · 달마다 조공 금 ${citiesOf(f).length*35} · 지금까지 ${fmt(V.sum||0)}. 우리 병력이 그들의 1.3배 아래로 떨어지면 등을 돌린다.</small></div></div><div class="thbtns q4"><button data-va="${f}" ${V.m < 12 ? 'disabled' : ''}><b>병합 권고</b><small>${V.m < 12 ? '한 해 뒤부터' : '싸움 없이 땅을 얻는다'}</small></button></div></div>`; }).join('');
  const bg = sheet(`${vs_ ? `<div class="cu-head"><h3>속국</h3><button class="icon" data-close aria-label="닫기">✕</button></div>${vs_}` : ''}<div class="cu-head"><h3>이민족</h3><button class="icon" data-close aria-label="닫기">✕</button></div><p class="small muted">변방의 부족은 그 땅을 가진 세력을 약탈한다. 손을 잡으면 원군과 고유 병종을 얻는다.${G.role!=='ruler' ? ' (교섭은 군주만 할 수 있다)' : ''}</p>${rows}`);
  bg.querySelectorAll('[data-va]').forEach(b => b.onclick = () => { vasAnnex(b.dataset.va); save(); bg.remove(); render(); });
  bg.querySelectorAll('[data-ta]').forEach(b => b.onclick = () => { const [id, k] = b.dataset.ta.split(':'); tribeAct(id, k); save(); bg.remove(); render(); if (!(G.talks && G.talks.length)) openTribes(); });
}
function openCorpsPick(fid){
  const F = frontsOf(G.pfac).find(f => f.id===fid); if (!F) return; if (G.role!=='ruler') return toast('병종 배치는 주공이 정한다.', [], true), render();
  const S = frState(fid), L = corpsAvail(G.pfac), t = frTerr(F), usedAt = k => { const o = frontsOf(G.pfac).find(x => x.id!==fid && frState(x.id).corps===k); return o ? o.name : ''; };
  const rows = L.sort((a, b) => CORPS[b].p[TI[t]] - CORPS[a].p[TI[t]]).map(k => { const c = CORPS[k]; return `<button class="mrow" data-ck="${k}"><img class="cimg" src="art/u_${k}.webp" alt="" loading="lazy"><span class="grow"><b>${c.n}${S.corps===k ? ' ✓' : ''}</b><small>${c.d}</small><small>평야 ×${c.p[0]} · 산악 ×${c.p[1]} · 강 ×${c.p[2]} · 버티기 ×${c.h}${usedAt(k) ? ` · 지금 ${usedAt(k)}` : ''}</small></span><b class="pv">×${c.p[TI[t]]}</b></button>`; }).join('');
  const bg = sheet(`<div class="cu-head"><h3>${esc(F.sec)} 전선 · 정예 병종</h3><button class="icon" data-close aria-label="닫기">✕</button></div><p class="small muted">이 전선은 <b>${FR_TERR[t][0]}</b>. 병종은 전선 하나에만 둘 수 있다. 군주·장수·부족과의 관계에 따라 쓸 수 있는 병종이 달라진다.</p><div class="mlist">${rows || '<p class="small" style="padding:12px">아직 쓸 수 있는 정예 병종이 없다. 이민족과 맹약을 맺거나, 병종을 이끄는 장수를 얻자.</p>'}</div>${S.corps ? '<button class="btn2" data-ck="" style="margin-top:8px">병종 빼기</button>' : ''}`);
  bg.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => { const k = b.dataset.ck; if (k) for (const o of Object.values(G.fronts)) if (o.corps===k) o.corps = null; S.corps = k || null; bg.remove(); save(); render(); });
}
