/* ---------------- 전역 화면: 나와 적 한 나라를 한 장에. 우리 땅 | 전선 | 적 땅 ----------------
   성은 땅 위의 점. 전선(북부·중원·남부)을 밀면 선이 적 성 쪽으로 다가가고, 닿으면 그 성을 두고 결전. */
const thEnemiesCount = () => Object.keys(thEnemies()).length;
function thEnemies(){ const FS = frontsOf(G.pfac), by = {}; for (const F of FS) (by[F.ef] = by[F.ef] || []).push(F); return by; }
let TH_SEEN = 0;
function thPathD(xs, ys, H){ const line = [{ x: xs[0], y: 0 }, ...xs.map((x, i) => ({ x, y: ys[i] })), { x: xs[xs.length - 1], y: H }]; let d = `M${f1(line[0].x)} ${f1(line[0].y)}`; for (let q = 1; q < line.length; q++){ const a = line[q - 1], b = line[q], cy = (a.y + b.y)/2; d += ` C${f1(a.x)} ${f1(cy)} ${f1(b.x)} ${f1(cy)} ${f1(b.x)} ${f1(b.y)}`; } return d; }
// 달이 넘어가면 전선이 실제로 밀리는 모습을 보여 준다
function thAnimRun(){
  const svg = document.querySelector('.thsvg[data-anim]'); if (!svg || svg._run) return;
  if (G.phase!=='act' || (G.talks && G.talks.length) || document.querySelector('.modal-bg,.sheet-bg')) return;
  svg._run = 1; TH_SEEN = G.thKey;
  const A = JSON.parse(svg.dataset.anim), LS = [...svg.querySelectorAll('.thline')], PV = [...svg.parentNode.querySelectorAll('.thpv')], AR = svg.querySelector('#thA'), gs = [...svg.querySelectorAll('.thg')];
  const t0 = performance.now() + 350, dur = 1100; let snd = 0;
  const fr = now => { if (!document.body.contains(svg)) return; const u = clamp((now - t0)/dur, 0, 1), e = u < .5 ? 2*u*u : 1 - Math.pow(-2*u + 2, 2)/2;
    if (u > 0 && !snd){ snd = 1; Snd.sfx('drum'); }
    const xs = A.x0.map((x, i) => x + (A.x1[i] - x)*e), d = thPathD(xs, A.ys, A.H);
    LS.forEach(e2 => e2.setAttribute('d', d)); AR.setAttribute('d', d + ` L0 ${A.H} L0 0 Z`);
    PV.forEach(e2 => { e2.style.left = f1((xs[+e2.dataset.q] + (+e2.dataset.off))/A.W*100) + '%'; });
    gs.forEach((g, i) => g.setAttribute('transform', `translate(${f1(xs[i] - A.x1[i])} 0)`));
    if (u < 1) requestAnimationFrame(fr); else svg.classList.add('done'); };
  requestAnimationFrame(fr);
}
function viewTheater(){
  const by = thEnemies(), efs = Object.keys(by).sort((a, b) => Math.max(...by[b].map(F => Math.abs(frState(F.id).p))) - Math.max(...by[a].map(F => Math.abs(frState(F.id).p))));
  if (!efs.length) return '';
  let ef = G.thEf && by[G.thEf] ? G.thEf : (G.thSel && by[G.thSel.split('|')[0]] ? G.thSel.split('|')[0] : efs[0]); G.thEf = ef;
  const FS = by[ef], ax = FS[0].axis, myCol = facColor(G.pfac), foCol = facColor(ef);
  const selF = FS.find(F => F.id===G.thSel) || FS.slice().sort((a, b) => Math.abs(frState(b.id).p) - Math.abs(frState(a.id).p))[0];
  // 도식 배치: 구역마다 가로 띠 하나. 왼쪽 우리 성(경계·후방), 오른쪽 적 성. 전선은 띠 가운데에서 밀린 만큼 옆으로
  const W = 360, k = FS.length, H = Math.max(220, 116*k), bandH = H/k, D = 74, pos = {};
  const sorted = FS.slice().sort((a, b) => ['북부','서부'].includes(a.sec) ? -1 : ['남부','동부'].includes(a.sec) ? 1 : ['북부','서부'].includes(b.sec) ? 1 : -1);
  const used = new Set();
  sorted.forEach((F, q) => { const y0 = q*bandH;
    const place = (ids, x, side) => { const L = ids.filter(id => !used.has(id)).slice(0, 2); L.forEach((id, m) => { used.add(id); pos[id] = { x: x + (m%2 ? (side < 0 ? -22 : 22) : 0), y: y0 + bandH*(m + 1)/(L.length + 1) }; }); };
    place(F.my, W/2 - D, -1); place(F.foe, W/2 + D, 1);
    const rearMy = [...new Set(F.my.flatMap(id => city(id).adj).filter(a => city(a).owner===G.pfac && !used.has(a)))].sort((a, b) => city(b).troops - city(a).troops).slice(0, 1);
    const rearFo = [...new Set(F.foe.flatMap(id => city(id).adj).filter(a => city(a).owner===ef && !used.has(a)))].sort((a, b) => city(b).troops - city(a).troops).slice(0, 1);
    place(rearMy, 42, -1); place(rearFo, W - 42, 1);
  });
  const xOf = p => W/2 + clamp(p, -100, 100)/100*(D - 10);
  const vs = sorted.map((F, q) => { const S = frState(F.id); return { F, S, x: xOf(S.p), y: (q + .5)*bandH }; });
  const pend = !!G.thKey && TH_SEEN!==G.thKey && vs.some(o => o.S.pp != null && o.S.pp!==o.S.p);
  const x1 = vs.map(o => o.x), x0 = vs.map(o => pend && o.S.pp != null ? xOf(o.S.pp) : o.x), ys = vs.map(o => o.y);
  const d = thPathD(pend ? x0 : x1, ys, H);
  const myArea = d + ` L0 ${H} L0 0 Z`;
  const RN = seeded(hashStr('th' + ef + G.pfac));
  const deco = sorted.map((F, q) => { const t = frTerr(F), y0 = q*bandH; let o = '';
    if (t==='mountain'){ for (let m = 0; m < 7; m++){ const x = 14 + m*52 + RN()*22, w = 26 + RN()*18, h = 16 + RN()*14, y = y0 + bandH - 6 - RN()*(bandH*.55);
        const dk = m%3===1 ? 'dk_peak' : m%3===2 ? 'dk_pine' : 'dk_range', ww = w*1.5; o += `<image href="art/ui/${dk}.webp" xlink:href="art/ui/${dk}.webp" x="${f1(x + w/2 - ww/2)}" y="${f1(y - ww*.7)}" width="${f1(ww)}" height="${f1(ww*.75)}" preserveAspectRatio="xMidYMax meet" opacity=".9"/>`; } }
    else if (t==='river'){ const rx = W/2 - 8 + RN()*16; const rp = `M${f1(rx - 14)} ${f1(y0 - 4)} C${f1(rx + 26)} ${f1(y0 + bandH*.3)} ${f1(rx - 30)} ${f1(y0 + bandH*.62)} ${f1(rx + 10)} ${f1(y0 + bandH + 4)}`;
      o += `<path d="${rp}" fill="none" stroke="#3f6f88" stroke-opacity=".5" stroke-width="20" stroke-linecap="round"/><path d="${rp}" fill="none" stroke="#8fbdd2" stroke-opacity=".75" stroke-width="13" stroke-linecap="round"/><path d="${rp}" fill="none" stroke="#e8f4f8" stroke-opacity=".7" stroke-width="1.4" stroke-dasharray="7 9" stroke-linecap="round"/>`; }
    else { for (let m = 0; m < 16; m++){ const x = 10 + RN()*(W - 20), y = y0 + 10 + RN()*(bandH - 20); o += `<path d="M${f1(x)} ${f1(y)} l-2 -5 M${f1(x)} ${f1(y)} l0 -6 M${f1(x)} ${f1(y)} l2 -5" stroke="#5c6b2e" stroke-opacity=".38" stroke-width="1" stroke-linecap="round"/>`; }
      for (let m = 0; m < 2; m++){ const x = 30 + RN()*(W - 90), y = y0 + 18 + RN()*(bandH - 44); o += `<g transform="rotate(${f1(-8 + RN()*16)} ${f1(x)} ${f1(y)})" opacity=".2"><rect x="${f1(x)}" y="${f1(y)}" width="34" height="16" fill="#8a7a3a"/><path d="M${f1(x)} ${f1(y + 4)} h34 M${f1(x)} ${f1(y + 8)} h34 M${f1(x)} ${f1(y + 12)} h34" stroke="#4a4020" stroke-width=".7"/></g>`; } }
    return o; }).join('');
  const castle = (x, y, col, cap, here) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${cap ? 1.18 : 1})"><ellipse cx="0" cy="6" rx="16" ry="4.2" fill="${col}" fill-opacity=".45"/>${here ? '<circle r="19" cy="-4" fill="none" stroke="#a3322a" stroke-width="1.6" stroke-dasharray="4 3"/>' : ''}<image href="art/ui/${cap ? 'map_capital' : 'map_city'}.webp" xlink:href="art/ui/${cap ? 'map_capital' : 'map_city'}.webp" x="-17" y="-22" width="34" height="29" preserveAspectRatio="xMidYMax meet"/><path d="M13 -8 v-13" stroke="#3a2a1a" stroke-width="1"/><path d="M13 -21 l8 3 l-8 3z" fill="${col}" stroke="#3a2a1a" stroke-width=".7"/></g>`;
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="thsvg" role="img" aria-label="${esc(facName(ef))}과의 전역"${pend ? ` data-anim='${JSON.stringify({ x0, x1, ys, H, W })}'` : ''}>
    <defs><linearGradient id="thgm" x1="0" x2="1"><stop offset="0" stop-color="${myCol}" stop-opacity=".66"/><stop offset="1" stop-color="${myCol}" stop-opacity=".4"/></linearGradient>
      <linearGradient id="thgf" x1="0" x2="1"><stop offset="0" stop-color="${foCol}" stop-opacity=".34"/><stop offset="1" stop-color="${foCol}" stop-opacity=".6"/></linearGradient>
      <radialGradient id="thvg" cx=".5" cy=".5" r=".8"><stop offset=".55" stop-color="#2a1a0a" stop-opacity="0"/><stop offset="1" stop-color="#2a1a0a" stop-opacity=".3"/></radialGradient>
      <pattern id="thp" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7 L7 0" stroke="#3a2a1a" stroke-opacity=".05"/><circle cx="2" cy="2" r=".5" fill="#3a2a1a" fill-opacity=".06"/></pattern></defs>
    <rect width="${W}" height="${H}" fill="#efe4c8"/>${sorted.map((F, q) => `<image href="art/th_${frTerr(F)}.webp" x="0" y="${f1(q*bandH)}" width="${W}" height="${f1(bandH)}" preserveAspectRatio="xMidYMid slice" opacity=".7"/>`).join('')}<rect width="${W}" height="${H}" fill="url(#thgf)"/><path id="thA" d="${myArea}" fill="url(#thgm)"/>
    ${deco}<rect width="${W}" height="${H}" fill="url(#thp)"/>
    ${sorted.slice(1).map((F, q) => `<line x1="0" x2="${W}" y1="${f1((q + 1)*bandH)}" y2="${f1((q + 1)*bandH)}" stroke="#fff" stroke-opacity=".4" stroke-dasharray="2 6"/>`).join('')}
    <path class="thline" d="${d}" fill="none" stroke="#fff8e6" stroke-width="11" stroke-opacity=".5" stroke-linecap="round"/><path class="thline" d="${d}" fill="none" stroke="#3a1410" stroke-width="5.4" stroke-opacity=".85" stroke-linecap="round"/><path class="thline" d="${d}" fill="none" stroke="#d8483a" stroke-width="3" stroke-dasharray="10 7" stroke-linecap="round"/>`;
  for (const [id, P] of Object.entries(pos)){ const c = city(id), mine = c.owner===G.pfac, cap = capitalOf(c.owner)===c.id, here = c.id===G.city;
    svg += `<g class="thc" data-city="${c.id}">${castle(P.x, P.y, mine ? myCol : foCol, cap, here)}<rect x="${f1(P.x - 16)}" y="${f1(P.y - 20)}" width="32" height="30" fill="transparent"/>
      <text x="${f1(P.x)}" y="${f1(P.y + 21)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2a1f16" stroke="#fffaf0" stroke-width="3" paint-order="stroke">${esc(c.n)}</text><text x="${f1(P.x)}" y="${f1(P.y + 32)}" text-anchor="middle" font-size="9" fill="#5a4e3c" stroke="#fffaf0" stroke-width="2.5" paint-order="stroke">${mine || visible(c.id) ? fmt(c.troops) : '?'}</text></g>`; }
  svg += `<rect width="${W}" height="${H}" fill="url(#thvg)" pointer-events="none"/>`;
  // 전선 양쪽에 선 장수의 얼굴과 병종 (그림 위에 겹쳐 놓는다)
  let ov = '';
  vs.forEach((o, qi) => { const y = (qi + 1)*bandH - 22, xs_ = pend ? x0[qi] : x1[qi], van = frRoleP(o.F, o.S, 'van'), eb = frEval(o.F).en.best, cm = frCorps(o.F, o.S), cf = frFoeCorps(o.F), clash = o.S.st==='push' && o.S.fKnown && o.S.fNext!=='hold';
    const chip = (p, off, c, foe) => p ? `<span class="thpv ${foe ? 'foe' : ''}" data-q="${qi}" data-off="${off}" style="left:${f1((xs_ + off)/W*100)}%;top:${f1(y/H*100)}%">${pp(p, 30)}${c ? `<i>${c.gl}</i>` : ''}</span>` : (c ? `<span class="thpv bare ${foe ? 'foe' : ''}" data-q="${qi}" data-off="${off}" style="left:${f1((xs_ + off)/W*100)}%;top:${f1(y/H*100)}%"><i>${c.gl}</i></span>` : '');
    ov += chip(van, -24, cm, false) + chip(eb, 24, cf, true) + (clash ? `<span class="thpv bare x" data-q="${qi}" data-off="0" style="left:${f1(xs_/W*100)}%;top:${f1(y/H*100)}%"><i>⚔</i></span>` : ''); });
  vs.forEach((o0, qi) => { const o = { ...o0, y: o0.y - bandH/2 + 15, x: o0.x + 0 }; const r = Math.round(clamp(50 + o.S.p/2, 0, 100)), on = o.F.id===selF.id, txt = `${o.F.sec} 전선 ${r}:${100 - r}`, w = txt.length*7.2 + 14, dl = o.S.pp != null ? o.S.p - o.S.pp : 0;
    svg += `<g class="thg"${pend ? ` transform="translate(${f1(x0[qi] - x1[qi])} 0)"` : ''}>`;
    if (o.S.st==='feint') svg += `<path d="M${f1(o.x - 46)} ${f1(o.y + 16)} L${f1(o.x - 10)} ${f1(o.y + 16)}" stroke="#c9932a" stroke-width="4" stroke-dasharray="5 5" stroke-linecap="round"/>`;
    if (o.S.fKnown && o.S.fNext==='mass') svg += `<g><circle cx="${f1(o.x + w/2 + 2)}" cy="${f1(o.y - 9)}" r="8" fill="#a3322a" stroke="#fff" stroke-width="1.5"/><text x="${f1(o.x + w/2 + 2)}" y="${f1(o.y - 5)}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">!</text></g>`;
    if (pend && dl) svg += `<text class="thdelta" x="${f1(o.x)}" y="${f1(o.y + 38)}" text-anchor="middle" font-size="15" font-weight="800" fill="${dl > 0 ? '#1f6b36' : '#a3322a'}" stroke="#fffaf0" stroke-width="3.5" paint-order="stroke">${dl > 0 ? '▶ +' : '◀ '}${dl}</text>`;
    if (o.S.st==='push') svg += `<path d="M${f1(o.x - 46)} ${f1(o.y + 16)} L${f1(o.x - 10)} ${f1(o.y + 16)}" stroke="#2f7a4a" stroke-width="5" stroke-linecap="round"/><path d="M${f1(o.x - 4)} ${f1(o.y + 16)} l-10 -7 v14z" fill="#2f7a4a"/>`;
    if (o.S.foePush && (o.S.last||0) < 0) svg += `<path d="M${f1(o.x + 46)} ${f1(o.y + 16)} L${f1(o.x + 10)} ${f1(o.y + 16)}" stroke="#b3452a" stroke-width="5" stroke-linecap="round"/><path d="M${f1(o.x + 4)} ${f1(o.y + 16)} l10 -7 v14z" fill="#b3452a"/>`;
    svg += `<g class="thl" data-ths="${o.F.id}" role="button" tabindex="0"><rect x="${f1(o.x - w/2 + 1)}" y="${f1(o.y - 9)}" width="${f1(w)}" height="22" rx="8" fill="#000" fill-opacity=".22"/><rect x="${f1(o.x - w/2)}" y="${f1(o.y - 11)}" width="${f1(w)}" height="22" rx="8" fill="${on ? '#2a1f16' : '#fffaf0'}" stroke="${on ? '#d4a01f' : '#a3322a'}" stroke-width="${on ? 2 : 1.2}"/><text x="${f1(o.x)}" y="${f1(o.y + 4.5)}" text-anchor="middle" font-size="12" font-weight="700" fill="${on ? '#fff6dc' : '#2a1f16'}">${esc(txt)}</text></g></g>`; });
  svg += '</svg>';
  // 아래 카드: 고른 전선
  const { S, me_, en, ratio } = frEval(selF), near = selF.foe.map(city).sort((a, b) => a.troops - b.troops)[0], mineW = selF.my.map(city).sort((a, b) => a.troops - b.troops)[0];
  const hint = S.p >= 60 ? `조금만 더 밀면 ${near.n}이(가) 무너진다` : S.p <= -60 ? `더 밀리면 ${mineW.n}이(가) 위험하다` : S.p >= 20 ? '아군이 조금씩 밀고 있다' : S.p <= -20 ? '적이 조금씩 밀고 있다' : '팽팽하다';
  const ph = frPhase(S.p), cost = frSupCost(selF, S), tr = FR_TERR[frTerr(selF)], it = S.fKnown && S.fNext ? FR_INT[S.fNext] : null, multi = FS.length >= 2;
  const lastTxt = S.pp != null && S.fDid ? `지난달 ${S.p - S.pp >= 0 ? '+' : ''}${S.p - S.pp} · 적은 ${FR_INT[S.fDid][0].replace(' 태세','').replace(' 준비','').replace('대군 집결','대공세')}${S.pincer ? ' · 협공 +5' : ''}${S.lureB ? ' · 양동 덕 +7' : ''}${S.starve ? ' · 군량 부족' : ''}` : '';
  const tabs = efs.length > 1 ? `<div class="thtabs">${efs.map(f => `<button class="thtab ${f===ef ? 'on' : ''}" data-thf="${f}" style="--fc:${facColor(f)}">${esc(facName(f))}<small>${by[f].length}</small>${by[f].some(F => frState(F.id).p <= -60) ? '<i class="dot r"></i>' : by[f].some(F => frState(F.id).p >= 60) ? '<i class="dot g"></i>' : ''}</button>`).join('')}</div>` : '';
  const slot = k => { const R = FR_ROLES[k], g = frRoleP(selF, S, k); return `<button class="thslot ${g ? 'on' : ''}" data-role="${k}" data-rf="${selF.id}"><span class="gl">${R[1]}</span>${g ? pp(g, 30) : '<i class="empty">+</i>'}<span class="nm"><small>${R[0]}</small><b>${g ? esc(g.n) : '비어 있음'}</b>${g ? `<small>${({m:'무',i:'지',g:'정'})[R[2]]} ${SV(R[2]==='g' ? (g.g||g.i) : g[R[2]])}</small>` : ''}</span></button>`; };
  const supBar = `<div class="thsup"><span>군량</span><div class="sb">${[0,1,2,3,4,5].map(q => `<i class="${q < Math.floor(S.sup) ? 'on' : q < S.sup ? 'half' : ''}"></i>`).join('')}</div><b>${(Math.round(S.sup*2)/2)}개월</b><button data-tho="supply" ${S.sup >= 6 || G.role!=='ruler' ? 'disabled' : ''}>보내기 · 금 ${fmt(cost)}</button></div>`;
  const tab = G.thTab || 'cmd', ruler = G.role==='ruler', deps = frDeps(selF, S), cpc = frCorps(selF, S), cpe = frFoeCorps(selF), tix = TI[frTerr(selF)];
  const tabBtn = (k, t, badge) => `<button class="${tab===k ? 'on' : ''}" data-tht="${k}">${t}${badge ? `<i>${badge}</i>` : ''}</button>`;
  const head = `<div class="row between"><b>${esc(selF.sec)} 전선 <span class="phase ${ph[1]}">${ph[0]}</span><span class="phase terr">${tr[0]}</span></b><span class="small ${S.p <= -60 ? 'bad' : S.p >= 60 ? 'good' : 'muted'}">${hint}</span></div>${frBar(S.p)}
    <div class="thinfo"><span>아군 <b>${fmt(me_.t)}</b> · 힘 ${Math.round(ratio*100)}</span><span>적 <b>${fmt(en.t)}</b>${en.best ? ` · ${esc(en.best.n)}` : ''}</span></div>
    <div class="thtabs2">${tabBtn('cmd','명령', S.st!=='hold' || S.plan ? '●' : '')}${tabBtn('org','편성', (S.gens.length + deps.length) || '')}${tabBtn('inv','투자', (S.fort||0) || '')}</div>`;
  const cmd = `<div class="thint ${it ? it[1] : ''}"><span class="gl">눈</span><span class="grow"><b>적의 낌새: ${it ? it[0] : '알 수 없음'}</b><small>${it ? it[2] : '군사 자리에 지략 높은 장수를 두거나 첩보망을 깔면 적의 다음 수가 읽힌다.'}</small></span></div>
    ${lastTxt ? `<p class="tiny muted" style="margin:0">${lastTxt}${S.mom ? ` · <b style="color:var(--good)">기세 ${'●'.repeat(S.mom)}${'○'.repeat(3 - S.mom)} (다음 공세 +${S.mom*2})</b>` : ''}</p>` : ''}${S.planLast ? `<p class="tiny" style="margin:0"><b>지난달 계책:</b> ${esc(S.planLast)}</p>` : ''}${S.starve ? '<p class="tiny bad" style="margin:0">지난달 군량이 모자라 공세가 약했다.</p>' : ''}
    <button class="thplan ${S.plan ? 'on' : ''}" data-plan2="${selF.id}"><span class="mg" style="--c:${S.plan ? '#7a2a22' : '#b7a789'}">${S.plan ? FR_PLANS[S.plan].gl : '책'}</span><span class="grow"><small>이번 달 계책 · 병력이 적어도 판을 뒤집는 수</small><b>${S.plan ? `${FR_PLANS[S.plan].n} · 성공 ${Math.round(frPlanCh(frCtx(selF, S), S.plan)*100)}%` : '계책 없음 — 눌러서 고른다'}</b></span><span class="mch">›</span></button>
    ${ruler ? `<div class="thbtns q4"><button class="${S.st==='push' ? 'on' : ''}" data-tho="push"><b>밀어붙인다</b><small>원정길 · 군량 1</small></button><button class="${S.st==='hold' ? 'on' : ''}" data-tho="hold"><b>버틴다</b><small>덜 밀리고 군량 회복</small></button><button class="${S.st==='feint' ? 'on' : ''}" data-tho="feint" ${multi ? '' : 'disabled'}><b>양동</b><small>${multi ? '적의 눈을 끌어 옆 전선을 돕는다' : '다른 전선이 있어야 한다'}</small></button><button data-tho="shift" ${multi || thEnemiesCount() > 1 ? '' : 'disabled'}><b>병력을 돌린다</b><small>30%를 위태로운 전선으로</small></button></div>
    <button class="thauto" data-tho="auto"><span class="tgl ${S.auto ? 'on' : ''}"><i></i></span>다음 달에도 이 명령 유지</button>` : `<p class="tiny muted" style="margin:0">이 전선은 주공이 지휘한다. 그대는 건의하거나, 이 전선의 성에 있다면 선봉을 자원할 수 있다. (신뢰 ${G.trust})</p>
    <div class="thbtns"><button data-tho="sugpush">공세를 건의한다</button><button data-tho="sughold">수비를 건의한다</button><button data-tho="vol" ${selF.my.includes(G.city) && !G.inArmy ? '' : 'disabled'}>선봉을 자원한다</button></div>`}`;
  const org = `<div class="thslots">${['van','adv','rear'].map(slot).join('')}</div>
    <button class="thplan ${deps.length ? 'on' : ''}" data-deps="${selF.id}"><span class="mg" style="--c:${deps.length ? '#3b4f8a' : '#b7a789'}">부</span><span class="grow"><small>부장 ${deps.length}/4 · 미는 힘 +${Math.round((frDepK(selF, S) - 1)*100)}% · 결전에 함께 출진</small><b>${deps.length ? deps.map(p => esc(p.n)).join(' · ') : '부장 없음 — 눌러서 고른다'}</b></span><span class="mch">›</span></button>
    <div class="thcorps"><button data-corps="${selF.id}">${cpc ? `<img class="cimg" src="${corpsPic(cpc.k)}" alt="">` : `<span class="mg" style="--c:#b7a789">병</span>`}<span class="grow"><small>아군 정예</small><b>${cpc ? `${cpc.n} ×${cpc.p[tix]}` : '일반 병사'}</b></span><span class="mch">›</span></button><div class="foe">${cpe ? `<img class="cimg" src="${corpsPic(cpe.k)}" alt="">` : `<span class="mg" style="--c:#b7a789">병</span>`}<span class="grow"><small>적 정예</small><b>${cpe ? `${cpe.n} ×${cpe.p[tix]}` : '일반 병사'}</b></span></div></div>
    ${supBar}`;
  const inv = `<p class="tiny muted" style="margin:0">금을 들여 전선을 다진다. 행동력은 들지 않는다. 가진 금 <b>${fmt(G.gold)}</b></p><button class="mad" data-adg="1" ${adLeft() > 0 ? '' : 'disabled'}><span class="mg">금</span><span class="grow"><b>군자금 +${fmt(adGold())}</b><small>광고를 보고 후원을 받는다 · 오늘 ${adLeft()}/${adCapNow()}</small></span><span class="mplay">▶</span></button><div class="mlist">${Object.keys(FR_INV).map(k => { const I = FR_INV[k], lv = I.lv(selF, S), ok = I.ok(selF, S), c = I.cost(selF, S); return `<button class="mrow" data-inv="${k}" ${ok && ruler && G.gold >= c ? '' : 'disabled'}><span class="mg" style="--c:#a8822a">${I.gl}</span><span class="grow"><b>${I.n} ${I.max > 1 ? `<span class="lvd">${I.max > 3 ? `${lv}/${I.max}단계` : '●'.repeat(lv) + '○'.repeat(I.max - lv)}</span>` : lv ? '<span class="chip up">적용 중</span>' : ''}</b><small>${k==='drill' && !cpc ? '먼저 편성에서 정예 병종을 둔다.' : I.d}</small></span><b class="pv">${ok ? fmt(c) : '—'}</b></button>`; }).join('')}</div>
    ${`<details class="thhelp"><summary>전선 규칙</summary><p class="tiny">· 병력의 이점은 점점 줄어든다(두 배의 병력이 두 배의 힘은 아니다). 지형·계절·계책·적의 낌새가 맞으면 적은 병력으로도 민다.<br>· 계책: 화공(가을·평야·등갑), 매복(산악·적이 나올 때), 수공(강·여름), 거짓 퇴각(적이 쫓아올 때 +30), 야습(적이 지킬 때), 이간.<br>· 정예 병종은 전선에 하나. 지형마다 미는 힘이 다르고, 코끼리·등갑병은 지략 85 이상의 군사에게 불로 당한다. 이민족과 맹약하면 그들의 병종을 쓴다.<br>· 지형: ${tr[0]} — ${tr[3]}<br>· 적도 달마다 수비·공세·대군 집결을 정한다. 집결한 적은 버텨서 깎고, 수비하는 적은 밀어붙인다.<br>· 같은 적의 두 전선을 같은 달에 밀면 협공 +5. 양동이 통하면 옆 전선의 적 공세가 약해지고 우리 공세 +7.<br>· 돌파하면 성을 칠지, 보급로를 끊을지, 옆 전선의 뒤를 칠지 고른다.<br>· 밀어붙이면 원정길(큰길·산길·물길 → 고비 셋)을 거쳐 이번 달 미는 힘이 정해진다. 큰길은 군량 +1, 산길은 군량 -1 대신 기습.<br>· 공세 한 달에 군량 1개월분. 후방 장수의 정치가 높으면 덜 든다. 버티면 반 달분씩 찬다.<br>· 선봉은 미는 힘, 군사는 적의 공세를 꺾고 원정길 판정을 맡는다.<br>· 막대가 끝에 닿으면 결전. 이기면 같은 적의 다른 전선도 +12.</p></details>`}`;
  const card = `<div class="thcard">${head}${tab==='org' ? org : tab==='inv' ? inv : cmd}</div>`;

  const vch = G.role==='ruler' ? vasChance(ef) : 0, sea = frSeason();
  const dip = `<div class="thdip"><span class="thsea" title="${sea.d}">${sea.n}</span><span class="grow" style="white-space:nowrap">성 ${citiesOf(ef).length} · ${fmt(totalTroops(ef))}</span>${G.role==='ruler' ? `<button class="thdel ${G.frAuto ? 'on' : ''}" data-frauto="1" title="장수 배치와 공세·수비를 군사가 알아서 정한다">${G.court && courtP(G.court.gun) ? '대군사' : '맡김'} <span class="tgl ${G.frAuto ? 'on' : ''}"><i></i></span></button>` : ''}${G.role==='ruler' ? `<button data-vas="${ef}" ${vch <= 0 ? 'disabled' : ''}>복속 ${Math.round(vch*100)}%</button>` : ''}</div>`;
  return `<div class="theater">${tabs}${dip}<div class="thmap">${svg}${ov}</div>${card}</div>`;
}
// 병력을 돌린다: 이 전선의 병력 일부를 가장 위태로운 다른 전선으로
function openDepPick(id){
  if (G.role!=='ruler') return toast('부장 배치는 주공이 정한다.', [], true), render();
  const F = frontsOf(G.pfac).find(f => f.id===id); if (!F) return; const S = frState(id); S.deps = S.deps || [];
  const used = new Set(Object.values(S.r).filter(Boolean)), pool = npcs().filter(p => p.fac===G.pfac && active(p) && !p.army && F.my.includes(p.city) && !used.has(p.id)).sort((a, b) => (b.m + b.l) - (a.m + a.l));
  const rows = pool.map(p => `<button class="mrow" data-dp="${p.id}"><span>${pp(p, 36)}</span><span class="grow"><b>${esc(p.n)}${S.deps.includes(p.id) ? ' ✓' : ''}</b><small>무 ${SV(p.m)} · 통 ${SV(p.l)} · 지 ${SV(p.i)}</small></span><b class="pv">+${((p.m + p.l)/2/100*5).toFixed(1)}%</b></button>`).join('');
  const bg = sheet(`<div class="cu-head"><h3>${esc(F.sec)} 전선 · 부장 (${frDeps(F, S).length}/4)</h3><button class="icon" data-close aria-label="닫기">✕</button></div><p class="small muted">선봉·군사·후방 말고도 부장을 넷까지 데려간다. 전선이 무너져 결전이 나면 모두 함께 출진한다.</p><div class="mlist">${rows || '<p class="small" style="padding:12px">이 전선의 성에 남는 장수가 없다.</p>'}</div>`);
  bg.querySelectorAll('[data-dp]').forEach(b => b.onclick = () => { const g = b.dataset.dp, k = S.deps.indexOf(g); if (k >= 0) S.deps.splice(k, 1); else { if (frDeps(F, S).length >= 4){ toast('부장은 넷까지다.', [], true); } else { for (const o of Object.values(G.fronts)) if (o.deps){ const q = o.deps.indexOf(g); if (q >= 0) o.deps.splice(q, 1); } S.deps.push(g); } } bg.remove(); save(); render(); openDepPick(id); });
}
function openRolePick(id, k){
  if (G.role!=='ruler') return toast('장수 배치는 주공이 정한다. 선봉은 자원할 수 있다.', [], true), render();
  const F = frontsOf(G.pfac).find(f => f.id===id); if (!F) return; const S = frState(id), R = FR_ROLES[k];
  const pool = npcs().filter(p => p.fac===G.pfac && active(p) && !p.army && F.my.includes(p.city)).concat(F.my.includes(G.city) && !G.inArmy ? [me()] : []);
  const val = p => R[2]==='g' ? (p.g||p.i) : R[2]==='m' ? (p.m*1.2 + p.l*.8)/2 : p[R[2]];
  const where = p => { for (const [fid, o] of Object.entries(G.fronts||{})) for (const [r, g] of Object.entries(o.r||{})) if (g===p.id && !(fid===id && r===k)) return FR_ROLES[r][0]; return ''; };
  const rows = pool.sort((a, b) => val(b) - val(a)).map(p => `<button class="mrow" data-pk="${p.id}"><span>${pp(p, 36)}</span><span class="grow"><b>${esc(p.n)}${S.r[k]===p.id ? ' ✓' : ''}${npcHp(p) < 60 ? ` <span class="chip down">부상 ${npcHp(p)}</span>` : ''}</b><small>무 ${SV(p.m)} · 지 ${SV(p.i)} · 통 ${SV(p.l)} · 정 ${SV(p.g||p.i)}${where(p) ? ` · 지금 ${where(p)}` : ''}</small></span><b class="pv">${Math.round(val(p))}</b></button>`).join('');
  const bg = sheet(`<div class="cu-head"><h3>${esc(F.sec)} 전선 · ${R[0]}</h3><button class="icon" data-close aria-label="닫기">✕</button></div><p class="small muted">${R[3]}. 이 전선의 성에 있는 장수만 맡을 수 있다.</p><div class="mlist">${rows || '<p class="small" style="padding:12px">이 전선의 성에 장수가 없다. 군단 화면에서 장수를 옮기자.</p>'}</div>${S.r[k] ? '<button class="btn2" data-pk="" style="margin-top:8px">자리 비우기</button>' : ''}`);
  bg.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { frSetRole(id, k, b.dataset.pk || null); bg.remove(); save(); render(); });
}
function frShift(id){
  if (G.role!=='ruler') return;
  const FS = frontsOf(G.pfac), F = FS.find(f => f.id===id); if (!F) return;
  const T = FS.filter(f => f.id!==id).sort((a, b) => frState(a.id).p - frState(b.id).p)[0];
  if (!T) return toast('돌릴 다른 전선이 없다.', [], true);
  if (!spend(0)) return toast('이번 달 행동력이 없다.', [], true);
  const src = F.my.filter(c => !T.my.includes(c)).map(city).sort((a, b) => b.troops - a.troops)[0], dst = T.my.map(city).sort((a, b) => a.troops - b.troops)[0];
  if (!src || !dst) return;
  const n = Math.round(src.troops*.3); src.troops -= n; dst.troops += n;
  const S = frState(id); S.p = clamp(S.p - 8, -100, 100);
  toast(`${src.n}의 병력 ${fmt(n)}을 ${T.name}(${dst.n})으로 돌렸다.`, [[`${F.sec} 전선 -8`, false]]);
}
/* ---------------- 원정길: 출진하면 길을 고르고, 길 위의 세 고비를 넘어 목적지에 닿는다 ----------------
   큰길은 느리지만 안전하고, 산길은 빠르고 적의 허를 찌르지만 험하고, 물길은 강을 낀 곳에서만 열린다. */
const ROADS = {
  main:{ n:'큰길', gl:'큰', d:'느리지만 안전하다. 보급이 쉽고 백성의 도움을 받는다.', eta:0, pool:['supply','refugee','scout','toll','rain','inn'] },
  hill:{ n:'산길', gl:'산', d:'한 달 빠르고 적의 허를 찌른다(기습 +6). 대신 험하고 위험하다.', eta:-1, pool:['ambushR','shortcut','bandit','hermit','cliff','fog'] },
  water:{ n:'물길', gl:'물', d:'배로 한 달 빠르다. 바람과 물살에 운을 건다. 강을 낀 곳에서만.', eta:-1, pool:['storm','fisher','current','pirates','fog'] }
};
const TREK = {
  supply:{ t:'길가 고을에서 군량을 내놓겠다고 한다', o:[ { t:'값을 치르고 받는다', stat:'c', diff:40, ok:{ food:1, morale:3, log:'군량 1개월분을 얻었다.' }, no:{ food:1, log:'값을 깎느라 시간이 걸렸지만 군량은 얻었다.' } }, { t:'징발한다', stat:'l', diff:50, ok:{ food:2, morale:-4, log:'군량 2개월분. 백성의 원성이 높다.' }, no:{ food:1, morale:-8, log:'고을 사람들이 반발했다.' } } ] },
  refugee:{ t:'피난민 무리가 길을 막고 있다', o:[ { t:'군량을 나눠 준다', stat:'c', diff:30, ok:{ food:-1, recruit:600, log:'장정 수백이 따라나섰다.' }, no:{ food:-1, log:'고맙다는 인사만 남았다.' } }, { t:'길을 비키게 한다', stat:'l', diff:30, ok:{ log:'길을 비켰다.' }, no:{ eta:1, log:'길이 막혀 지체되었다.' } } ] },
  scout:{ t:'적의 척후가 앞서 달린다', o:[ { t:'기병을 보내 잡는다', stat:'m', diff:55, ok:{ intel:.15, log:'척후를 사로잡아 성의 사정을 캐냈다. (작전 성공률 +15%)' }, no:{ surprise:-8, log:'척후가 달아났다. 적이 우리 진군을 안다.' } }, { t:'거짓 정보를 흘린다', stat:'i', diff:60, ok:{ surprise:10, log:'적이 엉뚱한 곳을 지킨다.' }, no:{ log:'통하지 않았다.' } } ] },
  toll:{ t:'관문 수비대가 통행세를 요구한다', o:[ { t:'돈을 낸다 (금 80)', gold:80, stat:'c', diff:0, ok:{ log:'무사히 지났다.' }, no:{ log:'무사히 지났다.' } }, { t:'밀고 지나간다', stat:'m', diff:50, ok:{ morale:5, log:'수비대가 길을 비켰다.' }, no:{ troops:-.03, log:'작은 싸움이 벌어졌다.' } } ] },
  rain:{ t:'장맛비에 길이 진흙탕이 되었다', o:[ { t:'비가 그칠 때까지 기다린다', stat:'l', diff:0, ok:{ eta:1, morale:4, log:'한 달 늦었지만 병사들이 쉬었다.' }, no:{ eta:1, log:'한 달 늦었다.' } }, { t:'강행군한다', stat:'l', diff:60, ok:{ morale:-3, log:'진흙을 헤치고 나아갔다.' }, no:{ morale:-10, troops:-.03, log:'낙오자가 생겼다.' } } ] },
  inn:{ t:'객잔에서 이상한 서생이 말을 건다', o:[ { t:'이야기를 들어 본다', stat:'i', diff:45, ok:{ intel:.1, log:'성 안 사정을 들었다. (작전 성공률 +10%)' }, no:{ log:'허풍이었다.' } }, { t:'그냥 지나간다', stat:'l', diff:0, ok:{ log:'' }, no:{ log:'' } } ] },
  ambushR:{ t:'골짜기 위에서 돌이 굴러 떨어진다! 매복이다', o:[ { t:'정면으로 돌파한다', stat:'m', diff:60, ok:{ morale:5, log:'매복을 뚫었다!' }, no:{ troops:-.08, morale:-8, log:'큰 피해를 입었다.' } }, { t:'우회해 뒤를 친다', stat:'l', diff:65, ok:{ morale:8, recruit:300, log:'매복병을 거꾸로 사로잡아 항복받았다.' }, no:{ troops:-.05, eta:1, log:'길을 잃고 피해를 입었다.' } } ] },
  shortcut:{ t:'사냥꾼이 아무도 모르는 지름길을 안다고 한다', o:[ { t:'믿고 따라간다', stat:'i', diff:50, ok:{ eta:-1, surprise:12, log:'아무도 모르는 길로 성 뒤에 닿는다!' }, no:{ eta:1, log:'길을 잃었다.' } }, { t:'원래 길로 간다', stat:'l', diff:0, ok:{ log:'' }, no:{ log:'' } } ] },
  bandit:{ t:'산적 무리가 길을 막고 통행료를 요구한다', o:[ { t:'토벌한다', stat:'m', diff:45, ok:{ food:1, log:'산적의 창고에서 군량을 얻었다.' }, no:{ troops:-.03, log:'산적이 달아났다.' } }, { t:'우리 편으로 끌어들인다', stat:'c', diff:60, ok:{ recruit:800, log:'산적 두목이 무리를 이끌고 합류했다.' }, no:{ morale:-5, log:'협상이 틀어졌다.' } } ] },
  hermit:{ t:'초가에 사는 은자가 지나가는 군을 바라본다', o:[ { t:'예를 갖춰 찾아간다', stat:'c', diff:50, ok:{ intel:.2, log:'은자가 성의 약점을 일러 주었다. (작전 성공률 +20%)' }, no:{ log:'은자는 말없이 문을 닫았다.' } }, { t:'지나간다', stat:'l', diff:0, ok:{ log:'' }, no:{ log:'' } } ] },
  cliff:{ t:'잔도가 끊어져 있다', o:[ { t:'나무를 베어 다시 놓는다', stat:'l', diff:50, ok:{ log:'다리를 놓고 건넜다.' }, no:{ eta:1, log:'한 달이 걸렸다.' } }, { t:'말을 버리고 기어 오른다', stat:'m', diff:55, ok:{ surprise:15, morale:-5, log:'아무도 예상 못 한 곳으로 내려선다!' }, no:{ troops:-.05, log:'벼랑에서 병사를 잃었다.' } } ] },
  fog:{ t:'짙은 안개가 꼈다', o:[ { t:'안개를 틈타 나아간다', stat:'i', diff:55, ok:{ surprise:10, log:'적이 우리를 보지 못했다.' }, no:{ eta:1, log:'방향을 잃었다.' } }, { t:'멈춰서 기다린다', stat:'l', diff:0, ok:{ morale:3, log:'안개가 걷혔다.' }, no:{ morale:3, log:'안개가 걷혔다.' } } ] },
  storm:{ t:'강 위에 폭풍이 몰려온다', o:[ { t:'포구에 배를 댄다', stat:'l', diff:40, ok:{ eta:1, log:'한 달 늦었지만 무사했다.' }, no:{ eta:1, troops:-.02, log:'배 몇 척을 잃었다.' } }, { t:'그대로 건넌다', stat:'l', diff:65, ok:{ surprise:10, log:'폭풍 속에 아무도 우리를 보지 못했다.' }, no:{ troops:-.08, log:'배가 뒤집혔다!' } } ] },
  fisher:{ t:'어부들이 물길을 안내하겠다고 한다', o:[ { t:'안내를 받는다', stat:'c', diff:35, ok:{ eta:-1, log:'물살을 타고 빨리 내려갔다.' }, no:{ log:'어부들이 겁을 먹고 달아났다.' } }, { t:'적의 수채를 물어본다', stat:'i', diff:50, ok:{ intel:.15, log:'적 수군의 배치를 알아냈다. (작전 성공률 +15%)' }, no:{ log:'어부는 아는 게 없었다.' } } ] },
  current:{ t:'물살이 거꾸로 흐른다', o:[ { t:'밧줄로 배를 끈다', stat:'m', diff:45, ok:{ morale:-3, log:'땀으로 거슬러 올랐다.' }, no:{ eta:1, log:'한 달이 걸렸다.' } }, { t:'물이 바뀔 때를 기다린다', stat:'i', diff:40, ok:{ log:'때를 맞춰 나아갔다.' }, no:{ eta:1, log:'기다림이 길었다.' } } ] },
  pirates:{ t:'수적 떼가 배를 노린다', o:[ { t:'활로 쫓는다', stat:'l', diff:45, ok:{ morale:4, log:'수적이 달아났다.' }, no:{ food:-1, log:'군량선 하나를 빼앗겼다.' } }, { t:'수적을 끌어들인다', stat:'c', diff:60, ok:{ recruit:700, log:'수적들이 우리 수군이 되었다.' }, no:{ troops:-.03, log:'싸움이 났다.' } } ] }
};
function trekLead(ids){ if (G.trek && G.trek.front){ const F = frontsOf(G.pfac).find(f => f.id===G.trek.front), S = frState(G.trek.front); return (F && (frRoleP(F, S, 'adv') || frRoleP(F, S, 'van'))) || me(); } const as = ids.map(armyById).filter(Boolean); const g = as.flatMap(a => a.gens).map(person).filter(Boolean); return g.find(p => p.id===G.pid) || g.sort((a, b) => (b.m + b.i + b.l) - (a.m + a.i + a.l))[0] || me(); }
function trekStart(ids, to){
  if (SIM || !ids.length) return;
  const from = armyById(ids[0]).from, riv = TERRAIN[to]==='river' || TERRAIN[from]==='river';
  G.trek = { ids, to, from, road:null, nodes:[], i:0, log:[], riv, acc:{} };
}
/* 길과 상관없이, 계절·지형·이끄는 장수에 따라 끼어드는 고비들 */
Object.assign(TREK, {
  omen:{ t:'행군 첫날, 깃대가 바람에 부러졌다. 병사들이 흉조라며 수군거린다', o:[ { t:'"바람이 적 쪽으로 분다는 뜻이다!" 하고 외친다', stat:'c', diff:55, ok:{ morale:8, log:'병사들이 함성을 질렀다. 흉조가 길조가 되었다.' }, no:{ morale:-8, log:'수군거림이 가라앉지 않는다.' } }, { t:'점쟁이를 불러 굿을 한다 (금 60)', gold:60, stat:'c', diff:0, ok:{ morale:3, log:'병사들이 마음을 놓았다.' }, no:{ morale:3, log:'' } } ] },
  deserter:{ t:'밤사이 병사 몇이 달아나다 붙잡혔다', o:[ { t:'군율대로 벤다', stat:'l', diff:50, ok:{ morale:4, troops:-.01, log:'군기가 섰다.' }, no:{ morale:-6, troops:-.02, log:'병사들이 겁에 질렸다.' } }, { t:'사정을 듣고 용서한다', stat:'c', diff:55, ok:{ morale:7, log:'"장군을 위해 죽겠습니다." 병사들이 감복했다.' }, no:{ troops:-.03, log:'이튿날 더 많은 병사가 달아났다.' } } ] },
  plague:{ when:c => c.sea==='summer', t:'더위에 돌림병이 돈다', o:[ { t:'행군을 멈추고 병자를 돌본다', stat:'c', diff:40, ok:{ eta:1, morale:5, log:'한 달 늦었지만 병이 잡혔다.' }, no:{ eta:1, troops:-.03, log:'병은 잡혔지만 잃은 병사가 있다.' } }, { t:'병자를 두고 나아간다', stat:'l', diff:65, ok:{ troops:-.03, log:'남은 병사로 길을 재촉했다.' }, no:{ troops:-.08, morale:-8, log:'병이 온 군에 번졌다.' } } ] },
  snow:{ when:c => c.sea==='winter', t:'눈보라가 길을 지웠다', o:[ { t:'눈을 뚫고 간다. 적도 우리가 올 줄 모를 것이다', stat:'l', diff:65, ok:{ surprise:14, morale:-3, log:'눈 속의 진군! 적은 꿈에도 모른다.' }, no:{ troops:-.05, morale:-8, log:'동상에 걸린 병사가 속출했다.' } }, { t:'민가에서 눈이 그치길 기다린다', stat:'c', diff:0, ok:{ eta:1, food:-1, log:'한 달을 묵었다.' }, no:{ eta:1, food:-1, log:'' } } ] },
  harvest:{ when:c => c.sea==='autumn', t:'들판에 벼가 누렇게 익었다. 적의 땅이다', o:[ { t:'베어서 군량으로 삼는다', stat:'l', diff:40, ok:{ food:2, log:'군량 2개월분을 거두었다.' }, no:{ food:1, surprise:-6, log:'벼를 베다 적 척후에게 들켰다.' } }, { t:'손대지 않는다. 민심을 얻는다', stat:'c', diff:45, ok:{ recruit:500, morale:4, log:'"이런 군대는 처음 본다." 장정들이 따라나섰다.' }, no:{ morale:2, log:'백성들이 고개를 숙였다.' } } ] },
  thaw:{ when:c => c.sea==='spring', t:'눈 녹은 물에 다리가 떠내려갔다', o:[ { t:'뗏목을 엮어 건넌다', stat:'i', diff:50, ok:{ log:'무사히 건넜다.' }, no:{ troops:-.03, eta:1, log:'뗏목이 뒤집혔다.' } }, { t:'얕은 여울을 찾아 돈다', stat:'l', diff:40, ok:{ log:'여울을 찾았다.' }, no:{ eta:1, log:'멀리 돌았다.' } } ] },
  merchant:{ t:'서역 상인 무리가 길에서 장을 벌였다', o:[ { t:'군량을 산다 (금 120)', gold:120, stat:'c', diff:0, ok:{ food:2, log:'군량 2개월분을 샀다.' }, no:{ food:2, log:'' } }, { t:'좋은 말을 산다 (금 150)', gold:150, stat:'c', diff:0, ok:{ surprise:8, morale:4, log:'기병의 발이 빨라졌다.' }, no:{ surprise:8, log:'' } }, { t:'지나간다', stat:'l', diff:0, ok:{ log:'' }, no:{ log:'' } } ] },
  tiger:{ when:c => c.terr!=='river', t:'호랑이가 군량 수레를 끄는 소를 물어 갔다', o:[ { t:'직접 활을 들고 쫓는다', stat:'m', diff:65, ok:{ morale:10, log:'호랑이를 잡았다! 병사들이 장수를 우러러본다.' }, no:{ morale:-4, food:-1, log:'호랑이를 놓쳤다.' } }, { t:'불을 피워 쫓는다', stat:'i', diff:35, ok:{ log:'호랑이가 물러갔다.' }, no:{ food:-1, log:'소를 더 잃었다.' } } ] },
  spycatch:{ t:'수레 밑에 숨은 적의 세작을 잡았다', o:[ { t:'거짓 편지를 들려 돌려보낸다', stat:'i', diff:60, ok:{ surprise:12, intel:.1, log:'적이 거짓 정보에 속았다.' }, no:{ surprise:-6, log:'세작이 눈치채고 사실대로 고했다.' } }, { t:'캐묻는다', stat:'m', diff:45, ok:{ intel:.15, log:'적의 배치를 알아냈다. (작전 성공률 +15%)' }, no:{ log:'끝내 입을 열지 않았다.' } } ] },
  veteran:{ t:'늙은 병사가 이 길로 스무 해 전에 싸우러 간 적이 있다고 한다', o:[ { t:'불러서 길을 묻는다', stat:'c', diff:35, ok:{ eta:-1, intel:.05, log:'늙은 병사가 샛길을 일러 주었다.' }, no:{ log:'기억이 가물가물하다고 한다.' } }, { t:'흘려듣는다', stat:'l', diff:0, ok:{ log:'' }, no:{ log:'' } } ] },
  rival:{ when:c => c.m >= 70, t:'적의 척후대장이 길을 막고 일기토를 청한다', o:[ { t:'받아들인다', stat:'m', diff:72, ok:{ morale:10, surprise:5, log:'척후대장을 단칼에 베었다!' }, no:{ morale:-8, log:'승부를 내지 못하고 물러났다.' } }, { t:'화살로 쫓는다', stat:'l', diff:40, ok:{ log:'척후대가 달아났다.' }, no:{ surprise:-6, log:'척후대가 우리 진군을 알렸다.' } } ] },
  defect:{ when:c => c.c >= 65, t:'적 성에서 도망쳐 나온 하급 장교가 투항을 청한다', o:[ { t:'받아들여 길잡이로 쓴다', stat:'i', diff:55, ok:{ intel:.2, surprise:6, log:'성의 허실을 낱낱이 들었다. (작전 성공률 +20%)' }, no:{ surprise:-10, log:'거짓 투항이었다! 우리 길을 적에게 알렸다.' } }, { t:'돌려보낸다', stat:'l', diff:0, ok:{ log:'' }, no:{ log:'' } } ] }
});
const TREK_COMMON = ['omen','deserter','plague','snow','harvest','thaw','merchant','tiger','spycatch','veteran','rival','defect'];
function trekRoad(k){
  const T = G.trek; if (!T || T.road || !ROADS[k] || (k==='water' && !T.riv)) return;
  T.road = k; const R = seeded(hashStr(T.to + G.year + G.month + k + (G.thKey||0))), L = trekLead(T.ids), cx = { sea: frSeason().k, terr: TERRAIN[T.to] || 'plain', m: L.m, i: L.i, c: L.c };
  const road = ROADS[k].pool.slice().sort(() => R() - .5), common = TREK_COMMON.filter(e => !TREK[e].when || TREK[e].when(cx)).sort(() => R() - .5);
  const n = 2 + (R() < .65 ? 1 : 0) + (R() < .3 ? 1 : 0), nc = Math.min(common.length, 1 + (R() < .5 ? 1 : 0)); // 고비 2~4번: 길의 고비와 그때그때의 고비가 섞인다
  T.nodes = road.slice(0, Math.max(1, n - nc)).concat(common.slice(0, nc)).slice(0, n).sort(() => R() - .5); T.i = 0;
  trekApply({ eta: ROADS[k].eta, morale: k==='hill' ? -4 : 0, surprise: k==='hill' ? 6 : k==='water' ? 4 : 0 });
  Snd.sfx(k==='water' ? 'step' : 'hooves');
}
function trekApply(r){
  const T = G.trek, as = T.ids.map(armyById).filter(Boolean), A = T.acc;
  if (T.front){ for (const k of ['morale','troops','eta','recruit','food']) if (r[k]) A[k] = (A[k]||0) + r[k]; if (r.gold) G.gold = Math.max(0, G.gold - r.gold); }
  for (const a of as){
    if (r.food) a.food = Math.max(0, a.food + r.food);
    if (r.morale) a.morale = clamp(a.morale + r.morale, 5, 100);
    if (r.troops) a.troops = Math.max(100, Math.round(a.troops*(1 + r.troops)));
    if (r.eta){ a.eta = Math.max(1, a.eta + r.eta); a.total = Math.max(a.total, a.eta); }
  }
  if (r.recruit && as[0]){ as[0].troops += r.recruit; as[0].max += r.recruit; }
  if (r.surprise) A.surprise = clamp((A.surprise||0) + r.surprise, -20, 30);
  if (r.intel) A.intel = Math.min(.35, (A.intel||0) + r.intel);
  if (r.gold) G.gold = Math.max(0, G.gold - r.gold);
}
const trekCh = (o, L) => o.diff <= 0 ? 1 : clamp(.5 + (L[o.stat] - o.diff)/60, .1, .95);
function trekPick(j, auto){
  const T = G.trek; if (!T || !T.road || T.i >= T.nodes.length) return;
  const E = TREK[T.nodes[T.i]], L = trekLead(T.ids);
  if (auto) j = E.o.map((o, k) => [trekCh(o, L) - (o.gold && G.gold < o.gold ? 9 : 0), k]).sort((a, b) => b[0] - a[0])[0][1];
  const o = E.o[j]; if (!o) return;
  if (o.gold && G.gold < o.gold) return toast('금이 모자란다.', [], true);
  const ok = Math.random() < trekCh(o, L), r = ok ? o.ok : o.no, crit = ok && o.diff > 0 && Math.random() < .12;
  trekApply(Object.assign({}, r, o.gold ? { gold:o.gold } : {})); if (crit) trekApply(Object.assign({}, r, { eta:0 }));
  if (r.log) T.log.push(`${T.i+1}. ${r.log}${crit ? ' (대성공! 효과 두 배)' : ''}`);
  if (!auto) Snd.sfx(ok ? 'ok' : 'bad');
  T.i++;
  if (T.i >= T.nodes.length) trekEnd();
}
function trekAuto(){ const T = G.trek; if (!T) return; if (!T.road) trekRoad('main'); while (G.trek && G.trek.i < G.trek.nodes.length) trekPick(0, true); }
function trekEnd(){
  const T = G.trek, as = T.ids.map(armyById).filter(Boolean);
  for (const a of as) a.bonus = Object.assign({}, T.acc);
  if (T.front) frBonusFromTrek(T);
  T.done = true;
}
function viewTrek(){
  const T = G.trek, t = city(T.to), f = city(T.from), L = trekLead(T.ids), as = T.ids.map(armyById).filter(Boolean), a0 = as[0];
  const strip = `<div class="trek-strip"><span class="tk-c">${esc(f.n)}</span>${(T.road ? T.nodes : [0,1,2]).map((_, k) => `<i class="tk-ln"></i><span class="tk-n ${T.road ? (k < T.i ? 'done' : k===T.i && !T.done ? 'on' : '') : ''}">${T.road ? ROADS[T.road].gl : '?'}</span>`).join('')}<i class="tk-ln"></i><span class="tk-c foe">${esc(t.n)}</span></div>`;
  const stat = T.front ? `<div class="intel"><span>전선 <b>${esc((frontsOf(G.pfac).find(f => f.id===T.front)||{}).name||'')}</b></span>${T.acc.surprise ? `<span>기습 <b>${T.acc.surprise}</b></span>` : ''}${T.acc.intel ? `<span>정보 <b>+${Math.round(T.acc.intel*100)}%</b></span>` : ''}</div>` : a0 ? `<div class="intel"><span>병력 <b>${fmt(as.reduce((s, a) => s + a.troops, 0))}</b></span><span>사기 <b>${Math.round(a0.morale)}</b></span><span>군량 <b>${a0.food}개월</b></span><span>도착 <b>${a0.eta}달 뒤</b></span>${T.acc.surprise ? `<span>기습 <b>${T.acc.surprise > 0 ? '+' : ''}${T.acc.surprise}</b></span>` : ''}${T.acc.intel ? `<span>정보 <b>+${Math.round(T.acc.intel*100)}%</b></span>` : ''}</div>` : '';
  const log = T.log.length ? `<div class="log">${T.log.map(l => `<div>${esc(l)}</div>`).join('')}</div>` : '';
  const b = (k, t, d, dis) => `<button class="tac" data-trek="${k}" ${dis ? 'disabled' : ''}><b>${t}</b><small>${d}</small></button>`;
  let body;
  if (!T.road) body = `<p class="small">${esc(L.n)}: "${esc(t.n)}까지 어느 길로 가시겠습니까?"</p><div class="tacs jail">${Object.keys(ROADS).map(k => b('road:' + k, `<span class="gl">${ROADS[k].gl}</span>${ROADS[k].n}`, ROADS[k].d + (k==='water' && !T.riv ? ' (이 길에는 강이 없다)' : ''), k==='water' && !T.riv)).join('')}</div><button class="btn2" data-trek="auto">큰길로, 장수에게 맡긴다</button>`;
  else if (!T.done){ const E = TREK[T.nodes[T.i]];
    body = `<p class="small"><b>${T.i+1}번째 고비</b> · ${esc(E.t)}</p><div class="tacs jail">${E.o.map((o, j) => { const c = trekCh(o, L); return b('pick:' + j, esc(o.t), c >= 1 ? '반드시 된다' : `${({m:'무력',i:'지략',l:'통솔',c:'인덕'})[o.stat]} 판정 · 성공 ${Math.round(c*100)}%`, o.gold && G.gold < o.gold); }).join('')}</div><button class="btn2" data-trek="auto">남은 고비는 ${esc(L.n)}에게 맡긴다</button>`; }
  else if (T.front){ const S = frState(T.front); body = `<p class="result">이번 달 공세에 힘 <b>${S.bonus >= 0 ? '+' : ''}${S.bonus}</b>을 더한다. 달이 넘어가면 전선이 움직인다.</p><button class="btn" data-trek="close">진군한다</button>`; }
  else body = `<p class="result">${esc(t.n)}까지 ${a0 ? a0.eta : '?'}달. ${T.acc.surprise > 0 ? '적은 우리가 오는 줄 모른다.' : T.acc.surprise < 0 ? '적이 우리 진군을 알아챘다.' : ''}</p><button class="btn" data-trek="close">진군한다</button>`;
  return `<div class="modal trek"><div class="row between"><h3>${T.front ? '공세' : '원정길'} · ${esc(t.n)}</h3>${T.road ? `<span class="chip gold">${ROADS[T.road].n}</span>` : ''}</div><canvas id="tkcv" class="tkcv" width="640" height="220" aria-label="행군 장면"></canvas>${strip}${stat}${body}${log}</div>`;
}
function involves(a){ return a.fac===G.pfac || city(a.to).owner===G.pfac; }
function armiesStep(ff){
  for (const a of G.armies.slice()){
    if (!G.armies.includes(a)) continue;
    if (a.state==='march' || a.state==='return'){
      a.eta--; a.morale = Math.min(100, a.morale + 2);
      if (a.state==='march' && a.food>0 && a.eta<=0) {}
      if (a.eta<=0) arrive(a, ff);
    }
  }
  const groups = {}, besieged = new Set();
  for (const a of G.armies) if (a.state==='siege'){ const k = a.to+'|'+a.fac; (groups[k] = groups[k] || []).push(a); }
  for (const k of Object.keys(groups)){
    let list = groups[k].filter(a => G.armies.includes(a));
    const [tid, fid] = k.split('|');
    const t = city(tid);
    if (t.owner===fid || (t.owner && allied(fid, t.owner)) || !fac(fid) || !fac(fid).alive){ list.forEach(a => sendHome(a)); continue; }
    t.grain = Math.max(0, grainOf(t) - 1); besieged.add(tid);
    if (t.grain<=0){ t.morale = Math.max(0, (t.morale??100) - 12); if (!ff && (t.owner===G.pfac || fid===G.pfac)) news(`${t.n}: 성 안 군량이 바닥나 병사들이 굶주린다.`, false, true); }
    for (const a of list){ a.food--; a.siege++; if (a.food<0){ a.morale -= 25; if (!ff && involves(a)) news(`${armyName(a)}의 군량이 바닥났다.`, false, true); } }
    list = list.filter(a => { if (a.morale<=15 || a.troops<300){ sendHome(a, a.food<0 ? '군량이 떨어져' : '전의를 잃고', ff); return false; } return true; });
    if (!list.length) continue;
    const tot = list.reduce((s,a)=>s+a.troops,0);
    const gs0 = list.flatMap(a => a.gens).map(person), dg0 = t.gov && person(t.gov);
    const wk = (gs0.some(p => hasT(p, 'gongsung')) ? 1.4 : 1) * (hasT(dg0, 'susung') ? .7 : 1);
    t.wall = Math.max(0, t.wall - Math.round((6 + tot/1500)*wk));
    t.morale = Math.max(0, (t.morale??100) - 6);
    if (t.morale<=20 && tot > t.troops*1.5*lastStand(t.owner)){ surrender(tid, fid, list, ff); continue; }
    if (!ff && siegeInvolvesPlayer(list, t)){ G.queue.push({ kind:'siege', to:tid, fac:fid }); continue; }
    const est = siegeOdds(list, t);
    if (est < .75 && list.every(a => a.food>=2) && Math.random()<.8){ if (!ff && involves(list[0])) news(`${t.n}: ${facName(fid)}이(가) 포위를 굳히며 때를 기다린다. (성벽 ${t.wall})`, false, list[0].fac===G.pfac || t.owner===G.pfac); continue; }
    autoSiege(tid, fid, list, ff);
  }
  grainRegen(besieged);
}
// 성 안 군량(개월): 개발도와 성벽이 클수록 많이 쌓아 둔다. 포위되면 달마다 줄고, 풀리면 다시 찬다
const grainCap = c => 3 + Math.round((c.dev||3)*.6) + ((c.wall||0) >= 60 ? 1 : 0) + (c.bld && c.bld.tun ? 3 : 0);
const grainOf = c => c.grain ?? grainCap(c);
function grainRegen(besieged){ for (const c of Object.values(G.cities)) if (c.grain!=null && !besieged.has(c.id)){ c.grain = Math.min(grainCap(c), c.grain + 1); if (c.grain >= grainCap(c)) delete c.grain; } }
function genFactor(p){ return p ? .6 + (p.l+p.m)/400 : .55; }
function siegeOdds(list, t){
  const gens = list.flatMap(a => a.gens).map(person).filter(p => p && p.alive);
  const cmd = gens.slice().sort((a,b)=>(b.m+b.l)-(a.m+a.l))[0];
  const att = list.reduce((s,a)=>s+a.troops*(.4+a.morale/170),0) * genFactor(cmd) * (1 + Math.min(.2, (gens.length-1)*.05));
  const dg = bestGen(t.id, t.owner);
  const def = Math.max(1, t.troops) * (.4+(t.morale??100)/170) * genFactor(dg) * (1 + t.wall/300) * (TERRAIN[t.id]==='pass' ? 1.25 : 1) * lastStand(t.owner);
  return att/def;
}
// 작전 화면용: 같은 조건으로 여러 번 굴려 함락 확률을 어림한다
function estimateCapture(spec, tid, months, n){
  n = n || 40;
  const t = city(tid), w0 = t.wall, m0 = t.morale ?? 100;
  const total0 = spec.reduce((s,x)=>s+x.troops,0); if (total0<=0) return { p:0, m:0 };
  let wins = 0, msum = 0;
  for (let k=0;k<n;k++){
    let wall = w0, mor = m0, def = t.troops, atk = total0, aMor = 95, won = false, m = 1;
    for (; m<=months; m++){
      wall = Math.max(0, wall - Math.round(6 + atk/1500)); mor = Math.max(0, mor-6);
      if (mor<=20 && atk > def*1.5){ won = true; break; }
      t.wall = wall;
      const list = spec.map(x => ({ gens:x.gens, troops:atk*x.troops/total0, train:x.train ?? G.train, morale:aMor }));
      const att = mkArmySide(list, G.pfac); att.max = total0;
      const dg = bestGen(tid, t.owner);
      const dfs = mkSide(dg ? dg.id : null, def, 55, t.owner, false); dfs.morale = mor; dfs.max = Math.max(1, t.troops);
      setUnit(dfs, aiUnit(dfs, tid)); setUnit(att, aiUnit(att, tid, dfs.u));
      const B = { kind:'siege', to:tid, att, def:dfs, round:1, log:[] };
      while (!B.done) fight(B, aiTac(att), aiTac(dfs));
      wall = t.wall;
      if (B.winner==='att'){ won = true; break; }
      atk = att.troops; aMor = att.morale; def = dfs.troops; mor = Math.min(100, dfs.morale+10);
      if (atk < total0*.3 || aMor < 20) break;
    }
    if (won){ wins++; msum += m; }
  }
  t.wall = w0;
  return { p: wins/n, m: wins ? msum/wins : 0 };
}
function surrender(tid, fid, list, ff){
  const t = city(tid), old = t.owner;
  transferCity(t, fid, 0, ff);
  t.troops = 0; t.morale = 60; t.wall = Math.max(15, Math.round(t.wall*.8));
  const npcCmd = list.flatMap(a => a.gens).map(person).find(p => p && p.alive && p.id!==G.pid);
  const pl = list.some(a => a.player);
  for (const a of list) disband(a, tid);
  if (!t.gov && npcCmd) t.gov = npcCmd.id;
  if (pl){ G.merit += 30; G.wins++; G.flags.sieges = (G.flags.sieges||0)+1; if (list.length>1) G.flags.joint = 1; }
  if (!ff) news(`${t.n}이(가) 굶주림과 공포를 못 이겨 ${facName(fid)}에 항복했다!`, true, old===G.pfac || fid===G.pfac);
}
function siegeInvolvesPlayer(list, t){
  if (list.some(a => a.player)) return true;
  if (G.role==='ruler' && list.some(a => a.frontBreak) && (list[0].fac===G.pfac || t.owner===G.pfac)) return true;
  return t.owner===G.pfac && G.city===t.id && !G.inArmy && G.role!=='ronin' && !!G.pfac;
}
function arrive(a, ff){
  if (a.state==='return'){ disband(a, a.home); return; }
  const t = city(a.to);
  if (Relief.check(a, t, ff)) return;
  if (t.owner===a.fac){ disband(a, t.id); if (!ff && a.kind==='reinforce' && involves(a)) news(`원군이 ${t.n}에 도착했다.`, false, true); return; }
  if (a.kind==='reinforce' && t.owner && t.owner!==a.fac && allied(a.fac, t.owner)){ t.troops += a.troops; if (!ff) news(`${facName(a.fac)}의 원군 ${fmt(a.troops)}이 ${t.n}에 입성했다.`, true, t.owner===G.pfac); disband(a, null); return; }
  if (a.kind==='reinforce' || (t.owner && allied(a.fac, t.owner))){ sendHome(a, null, ff); return; }
  a.state = 'siege'; a.siege = 0;
  if (!ff && (involves(a) || visible(t.id))) news(`${armyName(a)}이(가) ${t.n}에 도착해 성을 에워쌌다.`, involves(a), involves(a));
}
function sendHome(a, why, ff){
  if (a.troops < 100 && !a.player){ disband(a, null); return; }
  let home = city(a.home||a.from).owner===a.fac ? (a.home||a.from) : (city(a.to).adj.find(x => city(x).owner===a.fac) || capitalOf(a.fac));
  if (!home){ disband(a, null); return; }
  a.state = 'return'; a.home = home; a.eta = a.to===home ? 0 : travel(a.to, home); a.kind = 'return';
  if (why && !ff && involves(a)) news(`${armyName(a)}이(가) ${why} 물러난다.`, true, true);
  if (a.eta<=0) disband(a, home);
}
function disband(a, cid){
  G.armies = G.armies.filter(x => x!==a);
  const c = cid ? city(cid) : null, ok = c && c.owner===a.fac;
  for (const g of a.gens){ const p = person(g); if (!p) continue; p.army = null;
    if (p.id===G.pid) continue;
    if (ok) p.city = cid; else { const cap = capitalOf(p.fac); if (cap) p.city = cap; else if (fac(p.fac).ruler!==p.id) p.fac = 'free'; } }
  let n = a.troops;
  if (a.player){
    G.inArmy = null; me().army = null;
    if (G.role!=='ruler'){ const mine = Math.min(troopCap(), Math.round(a.troops*a.share)); G.troops = ok ? mine : Math.round(mine*.5); n -= mine; }
    if (ok){ G.city = cid; me().city = cid; }
  }
  if (ok) c.troops += Math.max(0, n);
}
function autoSiege(tid, fid, list, ff){
  const B = buildSiege(tid, fid, list, false);
  while (!B.done) fight(B, aiTac(B.att), aiTac(B.def));
  resolveSiege(B, ff);
}

