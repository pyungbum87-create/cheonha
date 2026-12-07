/* ---------- 모달 (사건·전투·소식) ---------- */
function viewModal(){
  if (G.phase==='event') return `<div class="modal-bg">${viewEvent()}</div>`;
  if (G.phase==='battle' || G.phase==='battleEnd') return `<div class="modal-bg">${viewBattle()}</div>`;
  if (G.phase==='report') return `<div class="modal-bg">${viewReport()}</div>`;
  if (G.phase==='act' && G.jail && !G.dead) return `<div class="modal-bg">${viewJail()}</div>`;
  if (G.phase==='act' && G.trek) return `<div class="modal-bg">${viewTrek()}</div>`;
  return '';
}
function evArt(){ if (!G.ev) return ''; if (G.ev.bg===undefined) G.ev.bg = evBg(G.ev.id); return G.ev.bg ? `<div class="evart" style="background-image:url(art/${G.ev.bg}.webp)"></div>` : ''; }
function viewEvent(){
  const ev = EVM[G.ev.id];
  const head = G.ev.npc && person(G.ev.npc) ? pp(person(G.ev.npc), 54) : G.ev.kid && kidById(G.ev.kid) ? kp(kidById(G.ev.kid), 54) : `<span class="seal${ev.s.length > 1 ? ' w2' : ''}">${ev.s}</span>`;
  if (G.ev.res){
    const r = G.ev.res;
    return `<div class="modal">${evArt()}<div class="ehead">${head}<div><h3>${ev.t}</h3><div class="small muted">${esc(r.t)}</div></div></div>
      <p class="result ${r.ok?'':'bad'}">${esc(r.msg)}</p>${chipsHtml(r.chips)}
      <button class="btn" id="evNext">${G.dead ? '생의 끝' : '확인'}</button></div>`;
  }
  return `<div class="modal">${evArt()}<div class="ehead">${head}<div><h3>${ev.t}</h3><div class="small muted">${dateStr()}</div></div></div>
    ${G.ev.id==='frduel' && G.frDuelOffer && person(G.frDuelOffer.foe) ? (() => { const f = person(G.frDuelOffer.foe); return `<div class="evpt">${pp(f, 92)}<div><b>${esc(f.n)}</b><small>${esc(facName(f.fac))} · 무력 ${SV(f.m)} · 통솔 ${SV(f.l)}</small></div></div>`; })() : ''}
    ${(() => { const o = G.ev.id==='histfate' ? G.histOffer : G.ev.id==='hduel' ? G.hduelOffer : null; return o && SCENES.includes(o.id) ? `<img loading="lazy" decoding="async" class="rscene" src="art/s_${o.id}.webp" alt="">` : ''; })()}
    <p>${esc(G.ev.text)}</p>
    <div class="choices">${evChoices().map((c,i)=>{
      let tag = '';
      if (c.chk){ const p = Math.round(check(c.chk[0], c.chk[1])*100); tag = `<span class="p ${p>=60?'hi':p<40?'lo':''}">${ST[c.chk[0]]} ${p}%</span>`; }
      return `<button class="choice" data-ev="${i}" ${c.cost && G.gold<c.cost?'disabled':''}><span>${esc(c.t)}</span>${tag}</button>`;
    }).join('')}</div></div>`;
}
function viewReport(){
  const items = G.mnews.slice().sort((a,b) => (b.mine?1:0)-(a.mine?1:0)).slice(0, 14);
  return `<div class="modal"><div class="ehead"><span class="seal w2">소식</span><div><h3>${G.repDate||dateStr()}의 소식</h3><div class="small muted">${G.lastIncome ? `수입 금 +${fmt(G.lastIncome)}${G.role==='ruler' && G.lastUpkeep ? ` · 유지비 -${fmt(G.lastUpkeep)}` : ''}` : ''}</div></div></div>
    ${G.scene ? `<img loading="lazy" decoding="async" class="rscene" src="art/s_${G.scene}.webp" alt="">` : ''}
    <div class="news">${items.map(n => `<div class="${n.mine?'mine':''}">${esc(n.t)}</div>`).join('') || '<div>조용한 달이었다.</div>'}</div>
    ${G.dead ? `<p class="result bad">${esc(me().n)}의 숨이 멎었다.</p>` : ''}
    <button class="btn" id="reportNext">${G.over ? (G.over.kind==='era'?'시대의 끝':'천하통일!') : G.dead ? '생의 끝' : `${dateStr()}을 맞는다`}</button></div>`;
}
function sideHtml(s, label){
  const hint = s.isPlayer ? (s.helpers.length ? `함께: ${s.helpers.join(', ')}` : '') : (s.helpers && s.helpers.length ? `부장: ${s.helpers.join(', ')}` : tendency(s));
  const face = s.isPlayer ? pp(me(),36) : s.gid && person(s.gid) ? pp(person(s.gid),36) : ptHTML(DEFAULT_LOOK, 35, false, facColor(s.fid), 36);
  return `<div class="side"><span class="lbl">${label}${s.joint>1?` · 합동 ${s.joint}군단`:''}</span><div class="row">${face}<h3>${esc(s.name)}</h3></div>
    <div class="st">무 ${SV(s.st.m)} · 지 ${SV(s.st.i)} · 용 ${SV(s.st.l)}</div>
    ${s.u ? `<div><span class="chip gold">${UNITS[s.u][0]} · 적성 ${s.apt}</span></div>` : '<div><span class="chip">병종 선택 중</span></div>'}
    ${bar('병력', s.troops, s.max, 'var(--fac)', fmt(s.troops))}
    ${bar('사기', s.morale, 100, s.morale<35?'var(--red)':'var(--gold)')}
    ${hint ? `<div class="tiny muted">${esc(hint)}</div>` : ''}</div>`;
}
function tendency(s){ const m = Math.max(s.st.m, s.st.i, s.st.l); return m===s.st.m ? '성향: 돌격을 즐긴다' : m===s.st.i ? '성향: 화공을 노린다' : '성향: 기습과 방진에 능하다'; }
const TGL = { charge:'돌', fire:'불', ambush:'습', wall:'방' };
function duelHtml(B, foe){
  B.ds.foeInfo = { gid: foe.gid || null, name: foe.name, fid: foe.fid };
  const ds = B.ds, fp = foe.gid && person(foe.gid), now = Date.now(), fx = ds.fx && now - ds.fx.t < 1400 ? ds.fx : null, dly = fx ? `animation-delay:-${now - fx.t}ms` : '';
  const bar = (v, side) => `<div class="vhp ${side}"><i style="width:${clamp(v,0,100)}%"></i><b>${Math.round(Math.max(0,v))}</b></div>`;
  const pips = n => `<span class="vpip">${[0,1,2].map(i => `<i class="${i<n?'on':''}"></i>`).join('')}</span>`;
  const card = k => `<button class="tac dm" data-dm="${k}"><b><span class="gl">${DMOVE[k][2]}</span>${DMOVE[k][0]}${ds.hint && DBEATS[k]===ds.hint ? ' <span class="chip up">간파 우위</span>' : ''}</b><small>${DMOVE[k][1]}</small></button>`;
  const spOn = ds.ms >= 2;
  const L = fx ? (fx.res==='me' ? 'lunge' : fx.res==='foe' ? 'hit' : 'clash') : '', R = fx ? (fx.res==='foe' ? 'lunge' : fx.res==='me' ? 'hit' : 'clash') : '';
  const pop = fx ? `${fx.df ? `<span class="vpop r" style="${dly}">-${fx.df}</span>` : ''}${fx.dm ? `<span class="vpop l" style="${dly}">-${fx.dm}</span>` : ''}${fx.res==='draw' && !fx.df && !fx.dm ? `<span class="vpop c" style="${dly}">막았다</span>` : ''}` : '';
  const spCut = fx && (fx.m==='sp' || fx.f==='sp') ? `<div class="vcut ${fx.m==='sp' ? 'me' : 'foe'}" style="${dly}"><b>${esc(fx.m==='sp' ? DSP[ds.mw]||'필살' : DSP[ds.fw]||'필살')}</b></div>` : '';
  const warn = ds.fs >= 2 ? '<p class="vwarn">적장의 기세가 넘친다! 필살이 올 수 있다 — 받아치기면 절반만 맞는다.</p>' : '';
  return `<div class="duelp vs"><div class="vhead"><span class="seal w2">결투</span><b>일기토</b><span class="chip">${Math.min(ds.r, ds.maxR)}합 / ${ds.maxR}</span></div>
    <div class="vbars"><div><div class="vname"><span class="vface">${pp(me(), 40)}</span><b>${esc(me().n)}</b><small>무 ${Math.round(me().m)}${ds.my > me().m ? '+'+Math.round(ds.my - me().m) : ''}</small>${pips(ds.ms)}</div>${bar(ds.mh,'me')}</div><div class="vvs">대</div><div class="r"><div class="vname"><span class="vface">${fp ? pp(fp, 40) : ptHTML(DEFAULT_LOOK, 35, false, facColor(foe.fid), 40)}</span><b>${esc(foe.name)}</b><small>무 ${fp ? Math.round(fp.m) + (ds.fm > fp.m ? '+'+Math.round(ds.fm - fp.m) : '') : ds.fm}</small>${pips(ds.fs)}</div>${bar(ds.fh,'foe')}</div></div>
    <div class="varena cv"><canvas id="dcv" width="${VW}" height="${VH}" aria-label="일기토 장면"></canvas>${pop}${spCut}</div>
    ${ds.last ? `<p class="dlog">${esc(ds.last)}</p>` : ''}${warn}
    <p class="scout ${ds.hint ? '' : 'dim'}"><span class="seal sm ${ds.hint ? '' : 'dim'}">첩</span>${ds.hint ? esc(DHINT[ds.hint]) : `적의 수를 읽지 못했다. (지략 ${ds.mi} 대 ${ds.fi})`}</p>
    <div class="tacs three">${Object.keys(DMOVE).map(card).join('')}</div>
    <div class="dtacs">${Object.keys(DTAC).map(k => { const u = (ds.used||{})[k], e = effTxt(duelEff(ds)); return `<button class="dtac" data-dm="${k}" ${u ? 'disabled' : ''}><b><span class="gl">${DTAC[k][1]}</span>${DTAC[k][0]}</b><small>${u ? '이미 썼다' : `효과 <span class="chip ${e[1]}">${e[0]}</span>`}</small></button>`; }).join('')}</div>
    <button class="tac dm sp ${spOn ? 'on' : ''}" data-dm="sp" ${spOn ? '' : 'disabled'}><b><span class="gl">필</span>필살 · ${esc(DSP[ds.mw]||'필살')}</b><small>${spOn ? '기세가 찼다! 무엇이든 꿰뚫는다 (받아치기에는 절반)' : '두 번 연달아 이기면 쓸 수 있다'}</small></button>
    <div class="row"><button class="btn main grow" id="duelRt">실시간 일기토</button><button class="btn2 grow" id="duelAuto">알아서 겨룬다</button><button class="btn2" id="duelFlee">물러난다</button></div>
    <p class="tiny muted">강타 › 받아치기 › 속공 › 강타. 이길 때마다 기세(●)가 쌓이고, 두 번이면 필살. 책략은 하나씩 한 번, 무력 차이가 작을수록 잘 통한다.${ds.rage > 0 || ds.raged ? ' <b>적장이 성나 있다 — 강타만 온다!</b>' : ''}</p></div>`;
}
function viewBattle(){
  const B = G.battle, t = city(B.to);
  const title = B.title ? B.title : B.kind==='raise' ? `${t.n} 거병` : B.ps==='def' ? `${t.n} 수성전` : `${t.n} 공성전`;
  const sub = `<span class="chip gold">${TERR_INFO[TERRAIN[B.to]][0]}</span>${B.kind==='siege'?`<span class="chip">성벽 ${t.wall}</span>`:''}`;
  if (B.anim) return `<div class="modal"><div class="row between"><h3>${title}</h3><span class="row">${sub}<span class="chip">${B.anim.kind==='duel'?'일기토':Math.min(B.round-1,3)+'합'}</span></span></div>
    <div class="stage px"><canvas id="bcv" width="${VW}" height="${VH}" aria-label="전투 장면"></canvas><div class="pxcap" id="pxCap"></div><div class="pxcut none" id="pxCut"></div><div class="pxbig" id="pxBig"></div>
    <div class="pxbtns"><button class="pxb" id="pxFast" aria-pressed="${!!(META.prefs||{}).fast}">2배속</button><button class="pxb" id="skipAnim">건너뛰기</button></div></div></div>`;
  if (B.melee && B.melee.on && !B.ds) return `<div class="modal mel">${meleeHtml(B)}</div>`;
  if (B.tale && !B.ds) return `<div class="modal">${taleHtml(B)}</div>`;
  const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att;
  let ctrl = '';
  if (G.phase==='battle' && B.ds){
    const te = B.ds.tb && B.tb ? tbById(B.tb, B.ds.tb.e) : null;
    ctrl = duelHtml(B, te ? { gid:te.gid, name:te.name, fid:foe.fid } : foe);
  } else if (G.phase==='battle' && B.tb){
    ctrl = tbHtml(B);
  } else if (G.phase==='battle' && B.stage==='unit' && !B.planDone && !B.tale && B.ps){
    ctrl = planHtml(B);
  } else if (G.phase==='battle' && B.stage==='unit'){
    const tr = TERRAIN[B.to];
    const card = u => {
      const apt = aptOf(me(), u), k = APT_MUL[apt] * UTERR[tr][u] * (foe.u ? (UBEATS[u]===foe.u ? 1.25 : UBEATS[foe.u]===u ? .8 : 1) : 1);
      const rel = !foe.u ? '' : UBEATS[u]===foe.u ? '<b style="color:var(--good)">상성 우위</b> · ' : UBEATS[foe.u]===u ? '<b style="color:var(--red)">상성 열세</b> · ' : '';
      return `<button class="tac" data-unit="${u}"><b>${UNITS[u][0]} <span class="small">적성 ${apt}</span></b><small>${rel}지형 ×${UTERR[tr][u].toFixed(2)}</small><small>종합 <b style="color:${k>=1.1?'var(--good)':k<.9?'var(--red)':'var(--ink)'}">${Math.round(k*100)}%</b></small></button>`;
    };
    ctrl = `${Sortie.ui(B)}<button class="btn tbgo" id="rtB"><b>${B.field ? '실시간 전투 · 성 밖 싸움' : '실시간 전투'}</b><small>장수를 직접 움직이며 군단을 지휘한다</small></button>${foe.gid && !mine.duel ? `<button class="btn tbgo" id="duelNow"><b>일기토 신청 · ${esc(foe.name)}</b><small>무력 ${SV(me().m)} 대 ${SV(foe.st.m)} · ${DuelAsk.hard(B)} · 적장이 ${DuelAsk.label(B)} · 이기면 적 사기가 크게 꺾인다</small></button>` : ''}
      <details class="quick"><summary>빠른 결판 · 병종을 골라 3합 승부</summary><p class="small">${foe.u ? `적은 <b>${J(UNITS[foe.u][0],'을')}</b> 앞세웠다.` : '적의 병종은 아직 알 수 없다.'} 어떤 병종으로 싸울까?</p>
      <div class="tacs">${Object.keys(UNITS).map(card).join('')}</div></details>
      <div class="row wrap"><button class="btn2 grow" id="autoB">장수들에게 맡긴다</button>${B.kind==='siege' && B.ps==='att' ? '<button class="btn2 grow" id="blockade">포위만 유지</button>' : ''}<button class="btn2" id="retreat">${B.ps==='def'?'성을 버린다':'퇴각'}</button></div>
      ${B.kind==='siege' && B.ps==='att' ? `<p class="tiny muted">포위만 유지하면 이번 달은 싸우지 않고 성벽과 수비 사기를 깎는다. 군량 ${Math.min(...B.armies.map(armyById).filter(Boolean).map(a=>a.food))}개월 남음.</p>` : ''}`;
  } else if (G.phase==='battle' && B.moment && MOMENTS[B.moment]){
    const M = MOMENTS[B.moment];
    ctrl = `<div class="moment"><div class="mhead"><span class="seal w2">승부</span><b>결정적 순간</b></div><p>${esc(M.t(B, mine, foe))}</p>
      <div class="mchoices">${M.c.map(([t, d], i) => `<button class="tac" data-mo="${i}"><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</button>`).join('')}</div></div>`;
  } else if (G.phase==='battle'){
    const tacBtn = k => `<button class="tac" data-tac="${k}"><b><span class="gl">${TGL[k]}</span>${TAC[k][0]}${mine.u && (USYN[mine.u]||{})[k] ? ' <span class="chip up">시너지</span>' : ''}${B.boost && B.boost.side===B.ps && B.boost.tac===k ? ' <span class="chip up">순풍</span>' : ''}${B.scout && BEATS[k]===B.scout.tac ? ' <span class="chip up">간파 우위</span>' : ''}</b><small>${TAC[k][2]} ${mine.st[TAC[k][1]]} · ${TAC[BEATS[k]][0]}에 강함</small></button>`;
    const scoutLine = B.scout ? `<p class="scout"><span class="seal sm">첩</span>${esc(SCOUT[B.scout.tac])}</p>` : `<p class="scout dim"><span class="seal sm dim">첩</span>적의 움직임을 읽지 못했다. (지략 ${SV(mine.st.i)} 대 ${SV(foe.st.i)})</p>`;
    ctrl = `${scoutLine}<div class="tacs">${['charge','fire','ambush','wall'].map(tacBtn).join('')}</div>
      <div class="row">${foe.gid && !mine.duel ? `<button class="btn2 grow" id="duel">일기토 (무${SV(me().m)} 대 ${SV(foe.st.m)})</button>` : ''}<button class="btn2" id="autoB">맡긴다</button><button class="btn2" id="retreat">${B.ps==='def'?'성을 버린다':'퇴각'}</button></div>
      <p class="tiny muted">상성: 돌격 › 화공 › 방진 › 기습 › 돌격. 3합 안에 수비를 무너뜨리지 못하면 포위가 다음 달로 이어진다.</p>`;
  } else {
    const r = B.res;
    ctrl = `<p class="result ${r.win?'':'bad'}">${esc(r.lines.join(' '))}</p>${chipsHtml(r.chips)}`;
    if (r.captive){
      const p = person(r.captive);
      ctrl += `<div class="card" style="background:#fff6dd"><div class="row">${pp(p,40)}<div><b>${esc(p.n)}을(를) 사로잡았다</b><div class="tiny muted">무${SV(p.m)} 지${SV(p.i)} 용${SV(p.l)} 정${SV(p.g||p.i)} 인${SV(p.c)} · 인연 ${bond(p.id)}</div></div></div>
        <div class="row">${G.pfac?`<button class="btn2 grow" data-cap="recruit">등용</button>`:''}<button class="btn2 grow" data-cap="release">석방</button><button class="btn2 grow" data-cap="execute">처형</button></div></div>`;
    } else {
      if (r.capMsg) ctrl += `<p class="small">${esc(r.capMsg)}</p>`;
      if (!r.win && !G.dead && !B.rallied && !B.blockade && adLeftS('rally') && G.pfac !== undefined) ctrl += `<button class="mad" id="bRally"><span class="mg">병</span><span class="grow"><b>패잔병 수습 · 병력 +${fmt(Math.round(aidTroops()*.8/50)*50)}</b><small>광고를 보고 흩어진 병사를 다시 모은다 · 오늘 ${adLeftS('rally')}회</small></span><span class="mplay">▶</span></button>`;
      ctrl += `<button class="btn" id="bNext">${G.dead?'생의 끝':'계속'}</button>`;
    }
  }
  return `<div class="modal${B.tb && G.phase==='battle' ? ' tbmodal' : ''}"><div class="row between"><h3>${title}</h3><span class="row">${sub}<span class="chip">${G.phase==='battle' ? (B.ds?'일기토':B.tb?'지휘':B.stage==='unit'?'포진':`${Math.min(B.round,3)} / 3합`) : B.blockade ? '포위' : B.winner===B.ps ? '승리' : '패배'}</span></span></div>
    ${B.ds || (B.tb && G.phase==='battle') ? '' : `<div class="sides">${sideHtml(mine,'아군')}${sideHtml(foe,'적군')}</div>`}
    ${B.log && B.log.length && !B.ds && !(B.tb && G.phase==='battle') ? `<div class="log">${B.log.map(l=>`<div>${esc(l)}</div>`).join('')}</div>` : ''}
    ${ctrl}</div>`;
}

/* ---------- 계승·종료 ---------- */
const EPI = { '노환':'노환으로 눈을 감았다', '병사':'병으로 세상을 떠났다', '전사':'전장에서 쓰러졌다', '숙청':'주군의 칼 아래 생을 마쳤다' };
let lastDeadGen = -1, lastResB = null, lastAnim = null, lastOver = null, lastBattleObj = null;
function renderSuccession(){
  const p = me(), cands = heirCands(), sc = genScore();
  $app.innerHTML = `<div class="page"><div class="card tomb"><div class="endart" style="background-image:url(art/${G.dead==='전사' ? 'end_charge' : 'end_tomb'}.webp)"></div>
    ${pp(p,84,'gray sq')}<h2>${esc(p.n)}</h2>
    <div class="epi">${G.gen}대 · ${roleText()}</div>
    <p>${p.b}–${G.year}. ${ageOf(p)}세에 ${EPI[G.dead]||'세상을 떠났다'}.</p>
    ${p.d && G.mode==='real' ? `<p class="small muted">${G.year>p.d?`역사 속 ${p.n}보다 ${G.year-p.d}년 더 살았다.`:G.year<p.d?`역사 속 ${p.n}보다 ${p.d-G.year}년 일찍 떠났다.`:'역사와 같은 해에 떠났다.'}</p>` : ''}
    <div class="scorebox"><div><span>이번 대 점수</span><b>${fmt(sc)}</b></div><div><span>공적</span><b>${fmt(G.merit)}</b></div><div><span>자녀</span><b>${G.kids.length}</b></div></div>
    <p class="small" style="text-align:center">이 대의 업적으로 가문의 <b>명망 ${fmt(renown())}</b>을 쓸 수 있다. 새 가주가 되면 <b>가문 화면 → 가문 유산</b>에서 이어지는 특전을 열자.${G.lg && Object.keys(G.lg).length ? ` 지금까지 연 유산: ${Object.entries(G.lg).map(([k, v]) => `${LG[k].n} ${v}단계`).join(', ')}` : ''}</p>
  </div>
  ${G.dead!=='숙청' && G.flags.revGen!==G.gen ? `<div class="card"><h3>천명을 붙잡는다</h3><p class="small muted">광고를 보면 이번 대에 한 번, 죽음의 문턱에서 돌아온다.</p><button class="btn2" id="reviveBtn">▶ 광고 보고 되살아나기</button></div>` : ''}
  <div class="card"><h3>${cands.length ? '누가 뒤를 이을 것인가' : '가문의 대가 끊겼다'}</h3>
    ${cands.length ? cands.map((c,i)=>{
      if (c.kid){ const k = G.kids.find(x => x.id===c.kid); return `<button class="choice" data-succ="${i}">${kp(k,44)}<span class="grow"><b>${esc(k.n)}</b> · ${G.year-k.born}세 ${k.sex}<br><span class="small muted">무${SV(kidStat(k,'m'))} 지${SV(kidStat(k,'i'))} 용${SV(kidStat(k,'l'))} 인${SV(kidStat(k,'c'))}</span></span><span class="p">자식</span></button>`; }
      const q = person(c.npc); return `<button class="choice" data-succ="${i}">${pp(q,44)}<span class="grow"><b>${esc(q.n)}</b> · ${ageOf(q)}세<br><span class="small muted">무${SV(q.m)} 지${SV(q.i)} 용${SV(q.l)} 정${SV(q.g||q.i)} 인${SV(q.c)}</span></span><span class="p">${PARENT[q.id]===G.pid?'자식':HEIRS[G.pid]===q.id?'정통 후계':'양자'}</span></button>`;
    }).join('') : `<p class="small muted">성인이 된 자식이 없다. ${esc(G.surname)}씨 가문의 이야기는 여기서 끝난다.</p><button class="btn" id="noHeir">가문의 기록을 본다</button>`}
  </div></div>`;
  $app.querySelectorAll('[data-succ]').forEach(b => b.onclick = () => { succeed(cands[+b.dataset.succ]); render(); openCreed(); });
  const nh = document.getElementById('noHeir'); if (nh) nh.onclick = () => { noHeir(); render(); };
  const rv = document.getElementById('reviveBtn'); if (rv) rv.onclick = () => showAd('revive', revive);
  Snd.mode('calm'); if (lastDeadGen!==G.gen){ lastDeadGen = G.gen; Snd.sfx('lose'); track('gen_end', { gen:G.gen, cause:G.dead, age:ageOf(p) }); }
}
function renderOver(){
  const e = G.end;
  $app.innerHTML = `<div class="page"><div class="card tomb"><div class="endart" style="background-image:url(art/${e.unify ? 'end_unify' : G.over && G.over.kind==='era' ? 'end_retire' : 'end_tomb'}.webp)"></div>
    <span class="seal" style="width:60px;height:60px;font-size:40px;background:var(--red)">${e.unify?'통':'가'}</span><h2>${esc(G.surname)}씨 가문</h2>
    <div class="epi">${e.unify ? '천하를 하나로 만들었다' : G.over && G.over.kind==='era' ? '삼국의 시대를 끝까지 살아냈다' : `${G.gen}대에 걸친 이야기`}</div>
    <div class="scorebox"><div><span>가문 점수</span><b>${fmt(e.total)}</b></div><div><span>전투 승리</span><b>${G.wins}</b></div><div><span>함락한 성</span><b>${G.flags.sieges||0}</b></div></div>
    <p class="small">${e.best ? '<b style="color:var(--gold)">최고 기록!</b> ' : ''}명성 +${fmt(e.total)} (누적 ${fmt(META.fame)})</p>
    <p class="small"><b style="color:var(--gold)">금화 +${e.jade||0}</b> · 숙명의 별 ${starTxt(Math.max(e.st||0, e.st0||0))}${(e.st||0)>(e.st0||0)?' <b style="color:var(--red)">새 별!</b>':''}<br><span class="tiny muted">★ 2대 잇기 · ★★ 군주나 대장군 · ★★★ 천하통일</span></p>
    ${e.got.length ? `<div class="unlock">새 업적: ${e.got.map(id=>`<b>${ACH.find(a=>a[0]===id)[2]}</b>`).join(', ')}</div>` : ''}
    ${e.unlocked.length ? `<div class="unlock">새로 열린 인물: ${e.unlocked.map(n=>`<b>${esc(n)}</b>`).join(', ')}</div>` : ''}
    <div style="width:100%">${G.dyn.map((d,i)=>`<div class="prow">${d.look?ptHTML(d.look, d.age||50, false, '#8f8574', 34, 'gray'):''}<span class="nm">${i+1}대 ${esc(d.n)}</span><span class="mini">${d.b}–${d.d} · ${esc(d.fac)} · ${esc(d.cause)}</span><b>${fmt(d.score)}</b></div>`).join('')}</div>
    <div style="display:flex;flex-direction:column;gap:8px;width:100%"><button class="btn2" id="shareBtn">결과 자랑하기</button><button class="btn" id="again">같은 인물로 다시 하기</button><button class="btn2" id="other">다른 인물로</button></div>
  </div>
  <!-- 광고 자리 2: 게임 종료 화면. 광고 코드를 이 div 안에 붙여넣으세요. -->
  <div class="ad-slot" data-ad="end-bottom">광고 영역<br>320 × 100</div></div>`;
  const first = G.firstPid, sc = G.scen, md = G.mode;
  document.getElementById('again').onclick = () => startNew(first, sc, md);
  document.getElementById('other').onclick = () => { G = null; renderTitle(); };
  document.getElementById('shareBtn').onclick = () => shareResult(`난세일생 · ${G.surname}씨 가문 ${G.gen}대, 가문 점수 ${fmt(e.total)}점${e.unify?' · 천하통일!':''}`);
  if (lastOver!==e){ lastOver = e; Snd.sfx(e.unify?'win':'lose'); track('game_over', { unify:!!e.unify, gen:G.gen, total:e.total, diff:G.diff }); }
}

/* ---------- 타이틀 ---------- */
function prefs(){ if (!META.prefs) META.prefs = { scen:196, mode:'real' }; return META.prefs; }
function rowLook(id){ const r = PEOPLE_RAW.find(x => x[0]===id); return lookOf({ id, n:r[1], m:r[6], i:r[7], l:r[8], c:r[9] }); }

