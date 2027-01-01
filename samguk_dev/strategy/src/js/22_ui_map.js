/* ---------- 상단 ---------- */
function viewTop(){
  const p = me();
  const troops = G.role==='ruler' ? totalTroops(G.pfac) : G.inArmy && armyById(G.inArmy) ? armyById(G.inArmy).troops : G.troops;
  const tr = G.role==='ruler' ? '민심' : G.role==='officer' ? '신뢰' : '명성';
  const trv = G.role==='ronin' ? G.merit : G.trust;
  return `<header class="top">
    <div class="r1">
      <button class="ptwrap" data-person="${p.id}" aria-label="내 정보">${pp(p,44)}<span class="seal">${facSeal(G.pfac)}</span></button>
      <div class="id"><b>${esc(p.n)}</b><span>${G.taleBack ? '열전 · 명장면 도전 중' : `${G.pfac?esc(facName(G.pfac))+' · ':''}${roleText()} · ${ageOf(p)}세 · ${G.surname}씨 ${G.gen}대`}</span></div>
      <button class="date" data-tome="1" style="border:0;background:none;padding:0"><b>${dateStr()}</b><span style="color:var(--red);font-weight:800">◉ ${G.inArmy && armyById(G.inArmy) ? esc(city(armyById(G.inArmy).to).n)+' 원정' : esc(city(G.city).n)}</span></button>
      ${G.reg?`<button class="icon" id="memBtn" aria-label="회귀자의 기억" style="font-size:12px;font-weight:800;letter-spacing:-.5px">기억</button>`:''}
      ${G.pfac && G.role!=='ronin' && G.phase==='act' ? `<button class="icon" id="cnBtn" aria-label="평정" style="font-size:12px;font-weight:800;letter-spacing:-.5px">회의</button>` : ''}
      <button class="icon" id="menuBtn" aria-label="메뉴">≡</button>
    </div>
    <div class="stats">
      ${G.role!=='ronin' ? `<button class="stat pol ${polOf().on?'':'off'}" data-sheet="policy"><img class="sti" src="art/ui/res_food.webp" alt="">내정 <b>${polOf().on ? POL[polOf().focus][0] : '수동'}</b></button>` : ''}
      <button class="stat gstat" data-adq="1" aria-label="금 · 광고 보고 군자금 받기"><img class="sti" src="art/ui/res_gold.webp" alt="">금 <b>${fmt(G.gold)}</b>${adLeft() > 0 ? '<i class="adp">+</i>' : ''}</button>
      <span class="stat"><img class="sti" src="art/ui/res_troops.webp" alt="">${G.role==='ruler'?'총병력':'병력'} <b>${fmt(troops)}</b></span>
      <span class="stat ${G.role!=='ronin' && trv<35?'warn':''}"><img class="sti" src="art/ui/res_morale.webp" alt="">${tr} <b>${Math.round(trv)}</b></span>
      <span class="stat ${G.hp<35?'warn':''}"><img class="sti" src="art/ui/res_hp.webp" alt="">체력 <b>${Math.round(G.hp)}</b></span>
      ${G.role==='officer' ? `<button class="stat dirb" data-sheet="dirs"><img class="sti" src="art/ui/res_ap.webp" alt="">지침 <b>${(G.dirs||[]).length + (G.mission ? 1 : 0)}${(G.dirOffer||[]).length && dirsOf(0).length < DIR_MAX ? '<i></i>' : ''}</b></button>` : ''}
    </div>
    ${FirstSteps.bar()}
    ${(() => { const o = adOffer(); return o ? `<button class="adoffer" id="adOffer"><span class="adtv">▶</span><span class="grow"><b>${o.t}</b><small>${o.s} · 광고 보기</small></span><span class="adn">오늘 ${adLeftS(o.k)}회</span></button>` : ''; })()}
    <button class="hudst" data-person="${p.id}" aria-label="내 능력치 자세히"><span class="hs"><small>훈련</small><b>${G.train}</b><i class="hsb"><i style="width:${Math.min(100, G.train)}%"></i></i></span>${G.role!=='ronin' ? `<span class="hs"><small>공적</small><b>${fmt(G.merit)}</b></span>` : ''}<span class="hsv">${[['무',p.m],['용',p.l],['지',p.i],['정',p.g||p.i],['인',p.c]].map(([k,v]) => `<span><small>${k}</small><b>${SV(v)}</b></span>`).join('')}</span></button>
  </header>`;
}
/* 2026-12-07 군령판 (사장님 "난잡 · 내 성 다스리기 작다", 지피티 상의 「UI 개편안 비교 추천」 A안+추천 표시): 엄지 닿는 곳에 이번 달 핵심 행동을 크게 모은다 */
const cmdOn = () => G.view==='map' && G.phase==='act' && !G.panel && !G.inArmy && !G.jail;
function viewCmd(){
  if (!cmdOn()) return '';
  const h = city(G.city), ap = G.ap > 0, own = h.owner===G.pfac && G.pfac;
  const Q = G.role==='ruler' ? [['내정', h.dev<10 ? `금 ${devCost(h)}` : '개발 최고', `data-act="develop" data-arg="${h.id}"`, ap && G.gold>=devCost(h) && h.dev<10, false],
      ['징병', `장정 ${fmt(h.pool||0)}`, `data-act="draft" data-arg="${h.id}"`, ap && (h.pool||0)>=200 && G.gold>=24, false],
      ['훈련', `훈련 ${G.train}`, 'data-act="train"', ap && G.gold>=60, G.train < 60]]
    : G.role==='officer' ? [['훈련', `훈련 ${G.train}`, 'data-act="train"', ap, G.train < 60], ['수련', '능력 단련', 'data-sheet="study"', ap, false], ['휴식', `체력 ${Math.round(G.hp)}`, 'data-act="rest"', ap, G.hp < 50]]
    : [['품팔이', '금 +60', 'data-act="work"', ap, G.gold < 100], ['의병', '금 40', 'data-act="draft"', ap && G.gold>=40, false], ['수련', '능력 단련', 'data-sheet="study"', ap, false]];
  return `<section class="cmd" aria-label="이번 달 할 일">
    <button class="cmd-my" data-mycity="1"><span class="cm-seal">◉</span><span class="grow"><b>${esc(h.n)}</b><small>${own ? `병력 ${fmt(h.troops)} · ` : ''}행동력 ${G.ap}/${apMax()}</small></span><span class="cm-go">내 성 다스리기 ›</span></button>
    <div class="cmd-q">${Q.map(([t, s, at, ok, rec]) => `<button ${at} ${ok ? '' : 'disabled'} class="${rec && ok ? 'rec' : ''}"><b>${t}</b><small>${s}</small>${rec && ok ? '<i>추천</i>' : ''}</button>`).join('')}</div>
  </section>`;
}
function viewNav(){
  const threats = G.armies.filter(a => a.fac!==G.pfac && G.pfac && !allied(G.pfac, a.fac) && city(a.to).owner===G.pfac && a.state!=='return').length;
  const mine = G.armies.filter(a => a.fac===G.pfac).length;
  const b = (v, ic, t, extra='') => `<button data-view="${v}" ${G.view===v?'aria-current="page"':''}><i>${ic}</i>${t}${extra}</button>`;
  return `<nav class="nav">
    ${b('map','<img class="nvi" src="art/ui/nav_map.webp" alt="">','지도')}
    ${b('army','<img class="nvi" src="art/ui/nav_army.webp" alt="">','군단', threats ? `<span class="badge">${threats}</span>` : mine ? `<span class="badge" style="background:var(--ink)">${mine}</span>` : '')}
    <button class="next" id="nextBtn" ${G.phase!=='act'?'disabled':''}><img class="nvn" src="art/ui/nav_next.webp" alt=""><b>다음 달 ▸</b><span class="ap">${Array.from({length:apMax()},(_,i)=>`<i class="${i<G.ap?'':'off'}"></i>`).join('')}</span></button>
    ${b('people','<img class="nvi" src="art/ui/nav_people.webp" alt="">','인물')}
    ${b('family','<img class="nvi" src="art/ui/nav_family.webp" alt="">','가문', Object.keys(LG).some(k => lg(k) < 5 && renown() >= LG_COST[lg(k)]) ? '<span class="badge" style="background:#a8822a" aria-label="가문 유산을 열 수 있음">유</span>' : '')}
  </nav>`;
}

/* ---------- 지도 ---------- */
function castleIcon(c, sel, adjMe, isMe, hidden){
  const x = c.x, y = c.y, s = 2.2 + c.dev*.17, roof = c.owner ? facColor(c.owner) : '#8f8574';
  let o = '';
  if (sel) o += `<rect x="${f1(x-s-2.2)}" y="${f1(y-s*1.6-1.6)}" width="${f1(2*s+4.4)}" height="${f1(s*2.5+3)}" rx="1.4" fill="none" stroke="${INK}" stroke-width=".55"/>`;
  else if (false && adjMe) o += `<rect x="${f1(x-s-1.6)}" y="${f1(y-s*1.6-1.1)}" width="${f1(2*s+3.2)}" height="${f1(s*2.5+2)}" rx="1.2" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width=".3" stroke-dasharray=".8 .6"/>`;
  if (isMe) o += `<ellipse cx="${x}" cy="${f1(y+s*.75)}" rx="${f1(s+2)}" ry="1.3" fill="#a8822a" opacity=".55"/>`;
  const kind = !c.owner && c.tribe ? 'map_camp' : !c.owner ? 'map_village' : capitalOf(c.owner)===c.id ? 'map_capital' : TERRAIN[c.id]==='pass' ? 'map_pass' : TERRAIN[c.id]==='river' && c.dev < 7 ? 'map_port' : c.dev >= 6 ? 'map_city' : 'map_town', iw = s*2.9;
  if (c.owner) o += `<ellipse cx="${x}" cy="${f1(y+s*.62)}" rx="${f1(s*1.35)}" ry="${f1(s*.42)}" fill="${roof}" opacity=".55"/>`;
  o += `<image href="art/ui/${kind}.webp" xlink:href="art/ui/${kind}.webp" x="${f1(x-iw/2)}" y="${f1(y-s*1.55)}" width="${f1(iw)}" height="${f1(iw*.82)}" preserveAspectRatio="xMidYMax meet"/>`;
  if (c.owner){ const fy = y-s*.65-4.6; o += `<line x1="${f1(x+s)}" y1="${f1(y-s*.65)}" x2="${f1(x+s)}" y2="${f1(fy)}" stroke="${INK}" stroke-width=".28"/><rect x="${f1(x+s)}" y="${f1(fy)}" width="3.3" height="3.3" rx=".35" fill="${roof}" stroke="${INK}" stroke-width=".18"/><text x="${f1(x+s+1.65)}" y="${f1(fy+2.5)}" text-anchor="middle" font-size="2.45" font-weight="800" fill="#fff" font-family="Gowun Batang, serif">${facFlag(c.owner)}</text>`; }
  else o += `<line x1="${f1(x+s)}" y1="${f1(y-s*.65)}" x2="${f1(x+s)}" y2="${f1(y-s*.65-3.2)}" stroke="${INK}" stroke-width=".25"/><path d="M${f1(x+s)} ${f1(y-s*.65-3.2)} L${f1(x+s+2.2)} ${f1(y-s*.65-2.6)} L${f1(x+s)} ${f1(y-s*.65-1.9)}Z" fill="${roof}"/>`;
  if (isMe) o += `<circle cx="${f1(x-s-1)}" cy="${f1(y-s*.9)}" r=".9" fill="#a8822a" stroke="${INK}" stroke-width=".2"/>`;
  const nw = c.n.length*3.1 + 2, ny = y-s*1.65-1.1;
  if (c.owner) o += `<rect x="${f1(x-nw/2)}" y="${f1(ny-3)}" width="${f1(nw)}" height="3.9" rx="1" fill="${roof}" stroke="${isMe?'#a8822a':INK}" stroke-width="${isMe?.5:.2}"/><text class="cname on" x="${x}" y="${f1(ny)}" text-anchor="middle">${c.n}</text>`;
  else o += `<text class="cname" x="${x}" y="${f1(ny)}" text-anchor="middle"${isMe?' style="fill:#b3352a"':''}>${c.tribe ? TRIBES[c.tribe].n + ' ' : ''}${c.n}</text>`;
  o += `<text class="ctp" x="${x}" y="${f1(y+s*.65+2.6)}" text-anchor="middle">${hidden ? '?' : (c.troops/1000).toFixed(1)+'k'}</text>`;
  if (besieged(c.id)) o += `<image class="mkb" href="art/ui/mk_battle.webp" x="${f1(x-s*1.1)}" y="${f1(y-s*2.9)}" width="${f1(s*2.2)}" height="${f1(s*2.2)}"/>`;
  return o;
}
function armyPos(a){
  const fromC = city(a.state==='return' ? a.to : a.from), toC = city(a.state==='return' ? a.home : a.to);
  const prog = a.state==='siege' ? .8 : clamp(1 - a.eta/(a.total||1), .2, .85);
  return { x: fromC.x + (toC.x-fromC.x)*prog, y: fromC.y + (toC.y-fromC.y)*prog, fromC, toC };
}
function armyMark(a){
  const { x, y, fromC, toC } = armyPos(a);
  const col = facColor(a.fac), mine = a.fac===G.pfac, threat = !mine && G.pfac && city(a.to).owner===G.pfac && a.state!=='return';
  const dx = toC.x-fromC.x, dy = toC.y-fromC.y, d = Math.hypot(dx,dy)||1, ux = dx/d, uy = dy/d;
  const ex = toC.x - ux*4.5, ey = toC.y - uy*4.5;
  let o = `<g class="${threat?'threat':''}" data-army="${a.id}" style="cursor:pointer">`;
  if (a.state!=='siege') o += `<path d="M${f1(fromC.x+ux*3)} ${f1(fromC.y+uy*3)} L${f1(ex)} ${f1(ey)}" stroke="${col}" stroke-width="${threat?.7:.5}" stroke-dasharray="${a.state==='return'?'.6 .8':'none'}" opacity=".8"/>`
    + `<path d="M${f1(ex+ux*1.6)} ${f1(ey+uy*1.6)} L${f1(ex-ux*.6-uy*1.1)} ${f1(ey-uy*.6+ux*1.1)} L${f1(ex-ux*.6+uy*1.1)} ${f1(ey-uy*.6-ux*1.1)}Z" fill="${col}"/>`;
  const w = 8.4, h = 3.6;
  o += icoS(x, y, (a.state==='siege' ? `<image href="art/ui/map_camp.webp" xlink:href="art/ui/map_camp.webp" x="${f1(x-4.5)}" y="${f1(y-8.6)}" width="9" height="7.4"/>` : `<image href="art/ui/mk_flag.webp" xlink:href="art/ui/mk_flag.webp" x="${f1(x-3)}" y="${f1(y-8.4)}" width="6" height="6.6"/>`) + `<rect x="${f1(x-w/2)}" y="${f1(y-h/2)}" width="${w}" height="${h}" rx=".8" fill="${col}" stroke="${threat?'#b3352a':'#efe5cf'}" stroke-width="${threat?.5:.3}"/>`
    + `<text x="${f1(x)}" y="${f1(y+.95)}" text-anchor="middle" font-size="2.5" font-weight="800" fill="#f6eedc" font-family="Pretendard, sans-serif">${a.state==='siege'?'⚔':''}${(a.troops/1000).toFixed(1)}k</text>`);
  return o + '</g>';
}
function mePos(){ const a = G.inArmy && armyById(G.inArmy); if (a){ const q = armyPos(a); return { x:q.x, y:q.y, army:true }; } const c = city(G.city); return { x:c.x, y:c.y, army:false }; }

/* ---------------- 영토와 전선: 성마다 땅을 나눠 칠하고(가중 보로노이), 적과 맞닿은 경계를 전선으로 긋는다 ----------------
   전선을 밀수록 우리 성의 몫이 커져 선이 실제로 적 쪽으로 옮겨 간다. */
function powerCells(sites){
  const B = [[0,0],[MAP_W,0],[MAP_W,MAP_H],[0,MAP_H]];
  return sites.map((si, i) => {
    let poly = B.map(v => ({ v, t:null }));
    for (let j = 0; j < sites.length && poly.length; j++){ if (j===i) continue; const sj = sites[j];
      const dx = sj.x - si.x, dy = sj.y - si.y; if (dx*dx + dy*dy > 2500) continue;
      const ax = 2*dx, ay = 2*dy, c = (sj.x*sj.x + sj.y*sj.y) - (si.x*si.x + si.y*si.y) - sj.w + si.w;
      const ins = v => ax*v[0] + ay*v[1] <= c, out = [];
      for (let k = 0; k < poly.length; k++){ const P = poly[k], Q = poly[(k + 1) % poly.length], iP = ins(P.v), iQ = ins(Q.v);
        if (iP) out.push(P);
        if (iP !== iQ){ const fp = ax*P.v[0] + ay*P.v[1] - c, fq = ax*Q.v[0] + ay*Q.v[1] - c, t = fp/(fp - fq), I = [P.v[0] + (Q.v[0] - P.v[0])*t, P.v[1] + (Q.v[1] - P.v[1])*t]; out.push({ v:I, t: iP ? j : P.t }); } }
      poly = out; }
    // 너무 먼 땅은 자르지 않고 둥글게 줄인다 (반지름 22)
    return poly;
  });
}
let TERR_CACHE = { k:'', v:null };
function terrSvg(){
  const cs = allCities(), fr = G.role==='ruler' && G.pfac ? frontsOf(G.pfac) : [];
  const w = {}; for (const c of cs) w[c.id] = 0;
  for (const F of fr){ const S = frState(F.id), k = S.p*.9; for (const id of F.my) w[id] += k/F.my.length*1.5; for (const id of F.foe) w[id] -= k/F.foe.length*1.5; }
  const key = cs.map(c => c.owner + ':' + Math.round(w[c.id])).join(',') + '|' + fr.map(F => F.id + frState(F.id).st + (frState(F.id).last||0)).join(',');
  if (TERR_CACHE.k===key) return TERR_CACHE.v;
  const sites = cs.map(c => ({ x:c.x, y:c.y, w:w[c.id], c })), cells = powerCells(sites);
  const path = poly => 'M' + poly.map(p => f1(p.v[0]) + ' ' + f1(p.v[1])).join('L') + 'Z';
  let fill = `<defs><mask id="landm"><rect width="${MAP_W}" height="${MAP_H}" fill="#fff"/><path d="${SEA}" fill="#000"/></mask></defs><g mask="url(#landm)" pointer-events="none">`;
  cells.forEach((poly, i) => { const c = cs[i]; if (!c.owner || poly.length < 3) return; fill += `<path d="${path(poly)}" fill="${facColor(c.owner)}" fill-opacity="${c.owner===G.pfac ? .42 : .36}"/>`; });
  // 세력 경계 (얇게)
  let border = '';
  const frontOf = {}; for (const F of fr) for (const a of F.my) for (const b of F.foe) frontOf[a + '|' + b] = F;
  const segs = {};
  cells.forEach((poly, i) => { const ci = cs[i]; for (let k = 0; k < poly.length; k++){ const P = poly[k], Q = poly[(k + 1) % poly.length]; if (P.t==null) continue; const cj = cs[P.t]; if (!ci.owner || !cj.owner || ci.owner===cj.owner) continue;
    const F = frontOf[ci.id + '|' + cj.id];
    if (F){ (segs[F.id] = segs[F.id] || []).push([P.v, Q.v]); continue; }
    if (i < P.t && !frontOf[cj.id + '|' + ci.id]) border += `<line x1="${f1(P.v[0])}" y1="${f1(P.v[1])}" x2="${f1(Q.v[0])}" y2="${f1(Q.v[1])}" stroke="${INK}" stroke-opacity=".55" stroke-width=".5"/>`; } });
  fill += border + '</g>';
  // 전선: 굵은 붉은 점선 + 이름표 + 화살표
  let front = '<g pointer-events="none">', labels = '';
  for (const F of fr){ const L = segs[F.id]; if (!L || !L.length) continue; const S = frState(F.id);
    for (const [a, b] of L){ front += `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="#fff6e6" stroke-width="1.6" stroke-linecap="round" stroke-opacity=".8"/><line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="#a3322a" stroke-width=".9" stroke-dasharray="2 1.3" stroke-linecap="round"/>`; }
    // 이름표 위치: 전선 조각들의 가운데
    let mx = 0, my = 0, n = 0; for (const [a, b] of L){ mx += a[0] + b[0]; my += a[1] + b[1]; n += 2; } mx /= n; my /= n;
    const myC = F.my.map(city), foC = F.foe.map(city), ax = foC.reduce((s, c) => s + c.x, 0)/foC.length - myC.reduce((s, c) => s + c.x, 0)/myC.length, ay = foC.reduce((s, c) => s + c.y, 0)/foC.length - myC.reduce((s, c) => s + c.y, 0)/myC.length, al = Math.hypot(ax, ay) || 1, ux = ax/al, uy = ay/al;
    const r = Math.round(clamp(50 + S.p/2, 0, 100)), push = S.st==='push' || (S.last||0) >= 8, back = S.foePush && (S.last||0) <= -8;
    if (push){ const x0 = mx - ux*6, y0 = my - uy*6, x1 = mx - ux*2.4, y1 = my - uy*2.4; front += `<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke="#2f7a4a" stroke-width="1.1" stroke-linecap="round"/><path d="M${f1(x1 + ux*2)} ${f1(y1 + uy*2)} L${f1(x1 - uy*1.3)} ${f1(y1 + ux*1.3)} L${f1(x1 + uy*1.3)} ${f1(y1 - ux*1.3)}Z" fill="#2f7a4a"/>`; }
    if (back){ const x0 = mx + ux*6, y0 = my + uy*6, x1 = mx + ux*2.4, y1 = my + uy*2.4; front += `<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke="#b3452a" stroke-width="1.1" stroke-linecap="round"/><path d="M${f1(x1 - ux*2)} ${f1(y1 - uy*2)} L${f1(x1 - uy*1.6)} ${f1(y1 + ux*1.6)} L${f1(x1 + uy*1.6)} ${f1(y1 - ux*1.6)}Z" fill="#b3452a"/>`; }
    const name = `${facName(F.ef).replace(/군$/, '')}${FR_DIR[F.dk] ? ' ' + FR_DIR[F.dk] : ''}`, txt = `${name} ${r}:${100 - r}`, wpx = txt.length*1.75 + 4, hot = S.p >= 70 || S.p <= -70;
    labels += `<g class="frlab" data-front="${F.id}" role="button" tabindex="0" aria-label="${esc(F.name)}">${icoS(mx, my, `<rect x="${f1(mx - wpx/2)}" y="${f1(my - 2.9)}" width="${f1(wpx)}" height="5.8" rx="1.4" fill="${hot ? (S.p > 0 ? '#2f6b3a' : '#8e2a1c') : '#fffaf0'}" stroke="${S.p <= -70 ? '#8e2a1c' : '#a3322a'}" stroke-width=".45"/><rect x="${f1(mx - wpx/2 + 1)}" y="${f1(my + 1.7)}" width="${f1((wpx - 2)*r/100)}" height=".7" fill="#2f8a46"/><rect x="${f1(mx - wpx/2 + 1 + (wpx - 2)*r/100)}" y="${f1(my + 1.7)}" width="${f1((wpx - 2)*(100 - r)/100)}" height=".7" fill="#c2452f"/><text x="${f1(mx)}" y="${f1(my + .7)}" text-anchor="middle" font-size="2.6" font-weight="800" fill="${hot ? '#fff' : '#3a2a1a'}" font-family="Pretendard, sans-serif">${esc(txt)}</text>`)}</g>`;
  }
  front += '</g>';
  return (TERR_CACHE = { k:key, v:{ fill, front, labels } }).v;
}
function mapSvg(){
  const sel = G.panel ? G.sel : null;
  const here = G.inArmy ? null : G.city;
  let o = `<svg viewBox="0 0 ${MAP_W} ${MAP_H}" aria-label="천하 지도" id="mapsvg">
    <defs><radialGradient id="mapv" cx=".45" cy=".45" r=".8"><stop offset=".55" stop-color="#efe5cf"/><stop offset="1" stop-color="#e0d1b0"/></radialGradient><pattern id="mtex" patternUnits="userSpaceOnUse" width="58" height="58"><image href="art/map_tex.webp" xlink:href="art/map_tex.webp" width="58" height="58"/></pattern><radialGradient id="mapvg" cx=".45" cy=".45" r=".8"><stop offset=".6" stop-color="#3a2a14" stop-opacity="0"/><stop offset="1" stop-color="#3a2a14" stop-opacity=".22"/></radialGradient></defs>
    <rect width="${MAP_W}" height="${MAP_H}" fill="url(#mapv)"/><rect width="${MAP_W}" height="${MAP_H}" fill="url(#mtex)" opacity=".85"/>
    <path d="${SEA}" fill="#9fb6c0" opacity=".45"/><path d="${SEA}" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width=".35"/>`;
  MOUNTS.forEach(([x,y], i) => { const k = MAP_DK[(i*7 + Math.round(x*3 + y)) % MAP_DK.length], w = k==='dk_peak' ? 11 : 14; o += icoS(x, y, `<image href="art/ui/${k}.webp" xlink:href="art/ui/${k}.webp" x="${f1(x - w/2)}" y="${f1(y - w*.62)}" width="${w}" height="${f1(w*.8)}" preserveAspectRatio="xMidYMax meet" opacity=".92"/>`); });
  for (const pts of RIVER_PTS) o += brush(pts, 1.25, 'flat', '#7f9fae', .85) + brush(pts, .3, 'flat', '#d9e6ea', .7);
  o += brush(HAN_PTS, .7, 'flat', '#7f9fae', .75);
  const terrLayer = terrSvg();
  o += terrLayer.fill;
  const seen = new Set();
  for (const c of allCities()) for (const a of c.adj){ const k = [c.id,a].sort().join(); if (seen.has(k)) continue; seen.add(k); const d = city(a); o += `<line x1="${c.x}" y1="${c.y}" x2="${d.x}" y2="${d.y}" stroke="${INK}" stroke-opacity=".3" stroke-width=".22" stroke-dasharray=".7 .7"/>`; }
  o += terrLayer.front;
  const adj = new Set(here ? city(here).adj : []);
  for (const c of allCities()) o += `<g class="citybtn${G.hiFac && c.owner!==G.hiFac ? ' dimc' : ''}" data-city="${c.id}" role="button" tabindex="0" aria-label="${c.n}">${icoS(c.x, c.y, `<rect x="${c.x-6}" y="${c.y-9}" width="12" height="15" fill="transparent"/>${castleIcon(c, c.id===sel, adj.has(c.id), c.id===here, !visible(c.id))}`)}</g>`;
  for (const c of allCities()){
    const s = 2.2 + c.dev*.17; let mk = '';
    if (G.role==='ruler' && c.owner===G.pfac && c.id!==G.city && !peopleIn(c.id, G.pfac).length) mk += `<circle cx="${f1(c.x+s+1.4)}" cy="${f1(c.y-s*1.3)}" r="1.5" fill="#b3352a"/><text x="${f1(c.x+s+1.4)}" y="${f1(c.y-s*1.3+.9)}" text-anchor="middle" font-size="2.3" font-weight="800" fill="#fff">!</text>`;
    if (G.plots[c.id] >= mi()) mk += `<text x="${f1(c.x-s-1.8)}" y="${f1(c.y-s*1.1)}" font-size="2.6" fill="#7b3a63">◆</text>`;
    if (G.ambush[c.id] >= mi()) mk += `<text x="${f1(c.x-s-1.8)}" y="${f1(c.y-s*1.1)}" font-size="2.6" fill="#3d7a52">▲</text>`;
    if (mk) o += icoS(c.x, c.y, mk);
  }
  o += Emperor.mapSvg();
  for (const a of G.armies) if (armyVisible(a)) o += armyMark(a);
  const m = mePos(), lab = m.army ? '원정 중' : '내 위치';
  o += `<g pointer-events="none">` + icoS(m.x, m.y, `<circle class="meping" cx="${f1(m.x)}" cy="${f1(m.y)}" r="6.4" fill="none" stroke="#b3352a" stroke-width=".8"/>
    <rect x="${f1(m.x-7)}" y="${f1(m.y-15.6)}" width="14" height="4.6" rx="2.3" fill="#b3352a"/><path d="M${f1(m.x-1.2)} ${f1(m.y-11.1)} L${f1(m.x)} ${f1(m.y-9.6)} L${f1(m.x+1.2)} ${f1(m.y-11.1)}Z" fill="#b3352a"/>
    <text x="${f1(m.x)}" y="${f1(m.y-12.4)}" text-anchor="middle" font-size="2.7" font-weight="800" fill="#fff" font-family="Pretendard, sans-serif">${lab}</text>`) + '</g>';
  return o + '</svg>';
}
function viewMap(){
  facDistinct(); const notes = []; G._hud = 0;
  const threats = G.pfac ? G.armies.filter(a => a.fac!==G.pfac && !allied(G.pfac, a.fac) && city(a.to).owner===G.pfac && a.state!=='return') : [];
  for (const a of threats.slice(0,2)) notes.push(`<button class="note danger" data-army="${a.id}"><span class="chip red">${a.state==='siege'?'공성':'접근'}</span><span class="grow"><b>${esc(facName(a.fac))}</b> ${visible(a.from)||a.state==='siege'?fmt(a.troops):'?'} → ${city(a.to).n}${a.state==='siege'?` · ${a.siege}개월째`:` · ${a.eta}개월 뒤 도착`}${(() => { const e = etaLine(city(a.to)); return e ? `<small class="etal ${/늦는다|없음/.test(e) ? 'bad' : 'ok'}">${e}</small>` : ''; })()}</span></button>`);
  if (threats.length && G.role==='ruler'){
    const tg = city(threats[0].to); notes.push(`<button class="note" data-sheet="transport" data-arg="${tg.id}"><span class="chip gold">원군</span><span class="grow"><b>${J(tg.n,'으로')} 우리 병력을 보낸다</b>&nbsp;<span class="small muted">이웃 성은 바로, 먼 성은 행군</span></span></button>`);
    const al = aliveFacs().filter(f => f.id!==G.pfac && allied(G.pfac, f.id) && citiesOf(f.id).length);
    if (al.length) notes.push(`<button class="note" data-sheet="aidReq"><span class="chip gold">원군</span><span class="grow"><b>동맹에 원군을 청한다</b>&nbsp;<span class="small muted">${al.map(f => esc(facName(f.id))).join('·')} · 금 150</span></span></button>`);
    else notes.push(`<div class="note"><span class="chip">원군</span><span class="grow small muted">동맹이 없어 원군을 청할 곳이 없다. 인물 › 천하에서 동맹을 맺어 두자.</span></div>`);
  }
  // 내가 치는 성으로 오는 적 원군
  const mineT = new Set(G.armies.filter(a => a.fac===G.pfac && a.state!=='return').map(a => a.to));
  for (const a of G.armies.filter(a => a.kind==='reinforce' && a.state==='march' && mineT.has(a.to) && hostile(G.pfac, a.fac)).slice(0,2))
    notes.push(`<button class="note danger" data-army="${a.id}"><span class="chip red">적 원군</span><span class="grow"><b>${esc(facName(a.fac))}</b> ${armyVisible(a) ? fmt(a.troops) : '?'} → ${city(a.to).n} · ${a.eta}개월 뒤 도착</span></button>`);
  if (G.role==='officer' && G.mission){
    const m = G.mission, pr = missionProg();
    const prog = m.t==='capture'||m.t==='defend' ? (pr?'완료':'') : `${fmt(Math.max(0,pr))}/${fmt(m.goal)}`;
    notes.push(`<button class="note" data-sheet="dirs"><span class="lbl">주공의 명 · ${m.months}개월</span><span class="grow"><b>${esc(missionText(m))}</b> <span class="small muted">${prog}</span></span></button>`);
  } else if (G.role==='ruler' && G.phase==='act' && !G.inArmy && !G.jail && !cmdOn()){ const h = city(G.city); notes.push(`<div class="hud"><button class="hud-my" data-mycity="1"><span class="mydot">◉</span><b>${h.n}</b><small>행동 ${G.ap}</small><span class="mygo">다스리기</span></button><span class="hud-u">통일 <b>${TribeCity.held(G.pfac)}</b>/${UNIFY_N}</span>${frontsOf(G.pfac).length ? `<button class="frsum" id="frList">${frSummary()}</button>` : ''}</div>`); G._hud = 1; }
  else if (G.role==='ruler'){ notes.push(`<div class="note"><span class="lbl">천하통일</span><span class="grow"><b>${TribeCity.held(G.pfac)} / ${UNIFY_N}성</b> <span class="small muted">${frontsOf(G.pfac).length ? '' : '성을 눌러 출진·계략'}</span></span>${frontsOf(G.pfac).length ? `<button class="frsum" id="frList">${frSummary()}</button>` : ''}</div>`); }
  else if (G.role==='ronin') notes.push(`<div class="note"><span class="lbl">재야</span><span class="grow"><b>주군을 찾거나 스스로 일어서라</b></span></div>`);
  const legend = aliveFacs().filter(f => citiesOf(f.id).length).sort((a,b)=>citiesOf(b.id).length-citiesOf(a.id).length)
    .map(f => `<button class="chip fchip ${G.hiFac===f.id ? 'on' : ''}" data-facinfo="${f.id}" style="background:${f.color}26;color:${mix(f.color,'#000000',.25)}"><i style="background:${f.color}">${esc(facFlag(f.id))}</i>${esc(facName(f.id))} ${citiesOf(f.id).length}</button>`).join('');
  if (MAPZ==null) MAPZ = ((typeof innerWidth!=='undefined' && innerWidth >= 700) ? 1.3 : 2.2) * MAP_K;
  const hasTh = (G.role==='ruler' || G.role==='officer') && G.pfac && frontsOf(G.pfac).length;
  /* 2026-12-09 모두와 동맹이라 전선이 없어도 '부족·속국' 버튼은 늘 보이게 (전선 버튼만 숨김) */
  const inFac = (G.role==='ruler' || G.role==='officer') && G.pfac;
  const seg = inFac ? `<div class="mseg">${hasTh ? `<button class="${G.mapMode!=='world' ? 'on' : ''}" data-mm="front">전선</button><button class="${G.mapMode==='world' ? 'on' : ''}" data-mm="world">천하</button>` : ''}<button data-mtribe="1">부족·속국</button></div>` : '';
  const here = city(G.city), myBar = G.phase==='act' && !G.inArmy && !G.jail && !cmdOn() ? `<button class="mybar" data-mycity="1"><span class="mydot">◉</span><span class="grow"><b>${here.n}</b>&nbsp; <small>${here.owner===G.pfac && G.pfac ? `병력 ${fmt(here.troops)} · ` : ''}행동력 ${G.ap}</small></span><span class="mygo">내 성 다스리기 ›</span></button>` : '';
  if (hasTh && G.mapMode!=='world') return `<div class="mapview th">${seg}${myBar}${viewTheater()}</div>`;
  if (myBar && !G._hud) notes.unshift(myBar); G._hud = 0;
  return `<div class="mapview">${seg}<div class="mapscroll" id="mapScroll"><div class="mapinner" id="mapInner" style="width:${Math.round(MAPZ*100)}%">${mapSvg()}</div></div>
    <div class="mapnote">${notes.join('')}</div>
    <div class="mapctl"><button id="zIn" aria-label="확대">+</button><button id="zOut" aria-label="축소">−</button><button class="me" id="toMe">내 위치</button></div></div>
    <div class="legend">${legend}</div>`;
}
function setupMap(){
  const sc = document.getElementById('mapScroll'), inner = document.getElementById('mapInner');
  if (!sc || !inner) return;
  const svg = inner.querySelector('svg'), W = () => svg.clientWidth, Hh = () => svg.clientWidth*MAP_H/MAP_W, oL = () => svg.getBoundingClientRect().left - inner.getBoundingClientRect().left, oT = () => svg.getBoundingClientRect().top - inner.getBoundingClientRect().top;
  const centerOn = (x, y) => { sc.scrollLeft = oL() + x/MAP_W*W() - sc.clientWidth/2; sc.scrollTop = oT() + y/MAP_H*Hh() - sc.clientHeight/2 + 30; };
  if (MAPS && MAPS.z===MAPZ) { sc.scrollLeft = MAPS.l; sc.scrollTop = MAPS.t; }
  else if (MAPS && MAPS.cx!=null){ centerOn(MAPS.cx, MAPS.cy); }
  else { const m = mePos(); centerOn(m.x, m.y); }
  const remember = () => { MAPS = { z:MAPZ, l:sc.scrollLeft, t:sc.scrollTop, cx:(sc.scrollLeft+sc.clientWidth/2-oL())/W()*MAP_W, cy:(sc.scrollTop+sc.clientHeight/2-30-oT())/Hh()*MAP_H }; };
  // 손가락은 정확하지 않다: 성 그림을 살짝 빗나가도 가장 가까운 성(화면 기준 34px 안)을 잡는다
  svg.addEventListener('click', e => { if (mapMoved || e.target.closest('.citybtn')) return; const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse()), lim = 34/(W()/MAP_W);
    let best = null, bd = 1e9; for (const c of allCities()){ const d = Math.hypot(c.x - q.x, c.y - 2 - q.y); if (d < bd){ bd = d; best = c; } }
    if (best && bd < lim){ G.sel = best.id; G.panel = true; render(); } });
  if (G.hiFac && G.hiFacAt !== mi()) G.hiFac = null;
  remember();
  sc.addEventListener('scroll', remember, { passive:true });
  const zoom = k => { remember(); const cx = MAPS.cx, cy = MAPS.cy; MAPZ = clamp(MAPZ*k, 1, 4*MAP_K); inner.style.width = Math.round(MAPZ*100)+'%'; centerOn(cx, cy); remember(); };
  const zi = document.getElementById('zIn'), zo = document.getElementById('zOut'), tm = document.getElementById('toMe');
  if (zi) zi.onclick = () => zoom(1.3); if (zo) zo.onclick = () => zoom(1/1.3);
  if (tm) tm.onclick = () => { const m = mePos(); centerOn(m.x, m.y); remember(); };
  sc.addEventListener('pointerdown', e => { if (e.pointerType!=='mouse') return; mapDrag = { x:e.clientX, y:e.clientY, l:sc.scrollLeft, t:sc.scrollTop }; mapMoved = false; });
  sc.addEventListener('click', e => { if (mapMoved){ e.stopPropagation(); e.preventDefault(); mapMoved = false; } }, true);
  if (!mapHandlersOn){ mapHandlersOn = true;
    window.addEventListener('pointermove', e => { if (!mapDrag) return; const el = document.getElementById('mapScroll'); if (!el) return; const dx = e.clientX-mapDrag.x, dy = e.clientY-mapDrag.y; if (Math.abs(dx)+Math.abs(dy) > 5) mapMoved = true; el.scrollLeft = mapDrag.l - dx; el.scrollTop = mapDrag.t - dy; });
    window.addEventListener('pointerup', () => { mapDrag = null; }); }
}
let mapDrag = null, mapMoved = false, mapHandlersOn = false;

/* ---------- 성 패널 ---------- */
function cityScene(c, hidden){
  const t = TERRAIN[c.id], cap = c.owner && capitalOf(c.owner)===c.id;
  const bg = besieged(c.id) ? 'bg_siege' : !c.owner ? 'bg_field_dusk' : cap ? 'bg_gate' : (t==='pass' || t==='mountain') ? 'bg_pass' : t==='river' ? 'bg_ferry' : c.dev >= 6 ? 'bg_market' : 'bg_gate';
  const col = c.owner ? facColor(c.owner) : '#8f8574';
  return `<div class="cscene${hidden ? ' fog' : ''}"><img src="art/${bg}.webp" alt="${c.n} 풍경" decoding="async"><i style="background:${col}"></i>${hidden ? '<b>정찰이 필요하다</b>' : ''}</div>`;
}
const worksBtn = c => actBtn('대형 사업', c.work ? `${WORKS[c.work.k].n} 공사 중 · ${Math.max(0, c.work.at - mi())}달 남음` : `시설 ${Object.keys(c.bld||{}).length}/${Object.keys(WORKS).length}`, `data-sheet="works" data-arg="${c.id}"`, true);
function viewPanel(){
  const cid = G.sel; if (!cid) return '';
  const c = city(cid), here = !G.inArmy && cid===G.city, adj = !G.inArmy && city(G.city).adj.includes(cid);
  const own = G.pfac && c.owner===G.pfac, enemy = !c.owner || hostile(G.pfac, c.owner);
  const vis = visible(cid);
  const gens = vis ? peopleIn(cid).filter(p => p.fac===c.owner || p.fac==='free') : [];
  const ap = G.ap>0, b = [];
  if (c.tribe && !c.owner && G.role==='ruler') b.push(actBtn('부족 교섭', '선물·맹약·귀부', 'data-tribe="1"', true));
  const ambushBtn = () => actBtn('매복','2개월 방어',`data-act="trap" data-arg="${cid}"`,ap && !(G.ambush[cid] >= mi()));
  if (enemy && G.role==='ruler'){ const o = c.adj.some(a => city(a).owner===G.pfac); if (o) b.push(actBtn('출진',`${c.adj.filter(a=>city(a).owner===G.pfac).length}곳에서 · 합동 가능`,`data-sheet="war" data-arg="${cid}"`,ap,'war')); }
  if (enemy && G.role==='officer' && adj && city(G.city).owner===G.pfac){ const pass = G.campaign && G.campaign.target===cid && G.campaign.until>=mi(); b.push(actBtn('출진', pass ? '지원군 허가됨' : `병력 ${fmt(G.troops)}`,`data-sheet="campaign" data-arg="${cid}"`,ap,'war')); }
  if (G.role!=='ronin' && plotRange(cid)) b.push(actBtn('계략',plotUsed() ? '이번 달 사용함' : '지략 판정 · 달에 1번',`data-sheet="plot" data-arg="${cid}"`,ap && !plotUsed(),'war'));
  if (!vis) b.push(actBtn('정찰','6개월 보기',`data-act="scout" data-arg="${cid}"`,ap));
  if (here){
    if (G.role==='officer'){
      b.push(actBtn('훈련','훈련 +6','data-act="train"',ap));
      b.push(actBtn('징병','금 60',`data-act="draft"`,ap && G.gold>=60 && G.troops<troopCap()));
      if (own) b.push(ambushBtn());
      b.push(actBtn('알현','주공을 뵙다','data-sheet="audience"',ap));
      if (G.gov===cid) b.push(actBtn('내정','정무 판정','data-act="develop"',ap && c.dev<10));
      if (G.gov===cid) b.push(actBtn('성벽 보수', c.wall < maxWall(c) ? `금 ${wallCost(c)} · 성벽 +${wallGain(c)}` : `성벽 최고 ${maxWall(c)}`, `data-act="repair" data-arg="${cid}"`, ap && c.wall < maxWall(c) && G.gold >= wallCost(c)));
      if (G.gov===cid) b.push(actBtn('독립','군주가 된다','data-sheet="indep"',ap,'war'));
      else if (own) b.push(actBtn('반란', G.troops < Revolt.MIN ? `병력 ${fmt(Revolt.MIN)} 이상 필요` : `성공 ${Math.round(Revolt.chance()*100)}% · 이 성을 빼앗는다`, 'data-sheet="revolt"', ap && Revolt.can(), 'war'));
      if (here && !G.inArmy) b.push(actBtn('하야','주군을 떠난다','data-sheet="resign"',ap));
    } else if (G.role==='ruler'){
      b.push(actBtn('장수 배치','행동력 없이',`data-sheet="assign" data-arg="${cid}"`,true));
      b.push(actBtn('징병',`장정 ${fmt(c.pool||0)}`,`data-act="draft" data-arg="${cid}"`,ap && (c.pool||0)>=200 && G.gold>=24));
      b.push(ambushBtn());
      b.push(actBtn('병력 받기','인접 성에서',`data-sheet="transport" data-arg="${cid}"`,ap && c.adj.some(a=>city(a).owner===G.pfac && city(a).troops>=1000)));
      b.push(actBtn('훈련','금 60','data-act="train"',ap && G.gold>=60));
      b.push(actBtn('태수 임명','행동력 없이',`data-sheet="appoint" data-arg="${cid}"`,peopleIn(cid,G.pfac).length>0));
      b.push(actBtn('내정',c.dev<10 ? `금 ${devCost(c)} · 세금 월 +${devGain(c)}` : '개발 최고',`data-act="develop" data-arg="${cid}"`,ap && G.gold>=devCost(c) && c.dev<10));
      b.push(actBtn('성벽 보수', c.wall < maxWall(c) ? `금 ${wallCost(c)} · 성벽 +${wallGain(c)}` : `성벽 최고 ${maxWall(c)}`, `data-act="repair" data-arg="${cid}"`, ap && c.wall < maxWall(c) && G.gold >= wallCost(c)));
      b.push(worksBtn(c));
      if (here && !G.inArmy) b.push(actBtn('하야','나라를 넘긴다','data-sheet="abdicate"',ap));
    } else {
      if (c.owner) b.push(actBtn('사관',`${person(fac(c.owner).ruler).n}에게`,'data-act="seek"',ap));
      b.push(actBtn('의병',`금 40 · 한도 ${fmt(troopCap())}`,`data-act="draft"`,ap && G.gold>=40 && G.troops<troopCap()));
      b.push(actBtn('군영 넓히기', Militia.lv() >= Militia.MAX ? '의병 한도 최고' : `금 ${Militia.cost()} · 한도 +${fmt(Militia.STEP)}`, 'data-act="militia"', ap && Militia.can()));
      b.push(actBtn('품팔이','금 +60','data-act="work"',ap));
      b.push(actBtn('거병', G.troops < 500 ? '의병 500 이상 필요' : c.owner && c.troops >= G.troops*2 ? `${c.n}을 친다 · 적이 훨씬 많다` : `${c.n}을 친다`,`data-sheet="raise" data-arg="${cid}"`,ap && G.troops>=500,'war'));
    }
    if (!G.inArmy){ b.push(actBtn('수련','능력 단련','data-sheet="study"',ap)); b.push(actBtn('대장간·보물','무기·서책·보물','data-sheet="forge"',ap)); b.push(actBtn('휴식','체력 +8','data-act="rest"',ap)); }
  } else {
    if (G.role==='ronin' && adj){ b.push(actBtn('이동','',`data-act="move" data-arg="${cid}"`,ap)); b.push(actBtn('거병', G.troops < 500 ? '의병 500 이상 필요' : `${c.n}을 친다`,`data-sheet="raise" data-arg="${cid}"`,ap && G.troops>=500,'war')); }
    if (G.role==='ronin' && !adj) b.push(actBtn('거병','이웃한 성만 칠 수 있다','',false,'war'));
    if (G.role!=='ronin' && own && adj) b.push(actBtn('이동','',`data-act="move" data-arg="${cid}"`,ap));
    if (G.role==='ruler' && own){
      b.push(actBtn('장수 배치','행동력 없이',`data-sheet="assign" data-arg="${cid}"`,true));
      b.push(actBtn('징병',`장정 ${fmt(c.pool||0)}`,`data-act="draft" data-arg="${cid}"`,ap && (c.pool||0)>=200 && G.gold>=24));
      b.push(ambushBtn());
      b.push(actBtn('병력 받기','인접 성에서',`data-sheet="transport" data-arg="${cid}"`,ap && c.adj.some(a=>city(a).owner===G.pfac && city(a).troops>=1000)));
      b.push(actBtn('태수 임명','행동력 없이',`data-sheet="appoint" data-arg="${cid}"`,peopleIn(cid,G.pfac).length>0));
      b.push(actBtn('내정',c.dev<10 ? `금 ${devCost(c)} · 세금 월 +${devGain(c)}` : '개발 최고',`data-act="develop" data-arg="${cid}"`,ap && G.gold>=devCost(c) && c.dev<10));
      b.push(actBtn('성벽 보수', c.wall < maxWall(c) ? `금 ${wallCost(c)} · 성벽 +${wallGain(c)}` : `성벽 최고 ${maxWall(c)}`, `data-act="repair" data-arg="${cid}"`, ap && c.wall < maxWall(c) && G.gold >= wallCost(c)));
      b.push(worksBtn(c));
    }
    if (G.role==='officer' && adj && c.owner && c.owner!==G.pfac) b.push(actBtn('망명',`${facName(c.owner)}로`,`data-sheet="defect" data-arg="${c.owner}"`,ap));
  }
  const ter = TERR_INFO[TERRAIN[cid]];
  const sieges = G.armies.filter(a => a.to===cid && a.state==='siege');
  const incoming = G.armies.filter(a => a.to===cid && a.state==='march' && armyVisible(a));
  return `<div class="panel-bg" id="panelBg"></div><section class="cpanel" aria-label="${c.n}">
    <div class="grab"><i></i></div>
    <div class="scene">${cityScene(c, !vis)}</div>
    <div class="row between"><div class="row"><span class="seal" style="width:30px;height:30px;font-size:18px;background:${facColor(c.owner)}">${facSeal(c.owner)}</span>
      <div><h3 style="font-size:21px">${c.n}</h3><div class="small muted">${c.tribe ? `<b>${TRIBES[c.tribe].n}의 본거지</b> · ` : ''}${c.tribe && !c.owner ? '독립' : esc(facName(c.owner))}${c.owner && allied(G.pfac,c.owner)?' · 동맹':''}${here?' · 지금 있는 곳':''}</div></div></div>
      <button class="icon" id="closePanel" aria-label="닫기">✕</button></div>
    <div class="kv"><div><span>병력</span><b>${vis ? fmt(c.troops) : '?'}</b></div><div><span>성벽</span><b>${vis ? c.wall : '?'}</b></div><div><span>개발</span><b>${c.dev}${G.role==='ruler' && c.owner===G.pfac ? `<small class="taxs">세금 월 ${fmt(cityTaxNow(c))}</small>` : ''}</b></div><div><span>지형</span><b>${ter[0]}</b></div></div>
    <div class="small muted">${ter[1]} · 병종 기${UTERR[TERRAIN[cid]].cav}·창${UTERR[TERRAIN[cid]].spear}·궁${UTERR[TERRAIN[cid]].bow}·수${UTERR[TERRAIN[cid]].navy}</div>
    ${Emperor.cityLine(c)}${c.unrest >= mi() ? `<div class="small" style="color:var(--red)">빼앗긴 부족이 술렁인다 · ${c.unrest - mi()}개월 동안 세금 절반. 장수를 두거나 병력 3,500 이상이면 일어나지 못한다.</div>` : ''}
    ${sieges.length ? `<div class="small" style="color:var(--red)">⚔ ${sieges.map(a => `${esc(armyName(a))} ${fmt(a.troops)} · ${a.siege}개월째`).join(', ')}</div>` : ''}
    ${incoming.length ? `<div class="small" style="color:var(--red)">▸ 진군 중: ${incoming.map(a => `${esc(facName(a.fac))} ${fmt(a.troops)} (${a.eta}개월)`).join(', ')}</div>` : ''}
    ${gens.length ? `<div class="row wrap" style="gap:6px">${gens.map(p => `<button class="ghost row" style="gap:5px;padding:3px 9px 3px 3px" data-person="${p.id}">${pp(p,24)}${esc(p.n)}${p.fac==='free'?' (재야)':''}${c.gov===p.id?' · 태수':''}</button>`).join('')}</div>` : (!vis ? '<div class="small muted">정찰하거나 우리 땅을 이 성 옆까지 넓히면 병력과 장수가 보인다.</div>' : '')}
    ${own && G.role==='ruler' && !peopleIn(cid,G.pfac).length && !here ? `<p class="small" style="color:var(--red)">장수가 없다. 적이 쳐들어오면 약한 수비대장이 지킨다.</p>` : ''}
    ${b.length ? `<div class="acts">${b.join('')}</div>` : `<p class="small muted">${G.inArmy ? '원정 중이라 성의 일을 볼 수 없다. 군단 화면에서 지휘하자.' : '멀리 떨어진 성이다. 인접한 성에서 더 많은 일을 할 수 있다.'}</p>`}
  </section>`;
}

/* ---------- 군단 ---------- */
function armyCard(a){
  const mine = a.fac===G.pfac, t = city(a.to), vis = mine || visible(a.from) || a.state==='siege' || visible(a.to);
  const gens = a.gens.map(person).filter(Boolean);
  const st = a.state==='siege' ? `${t.n} 공성 ${a.siege}개월째 · 성벽 ${t.wall} · 수비 ${visible(t.id)?fmt(t.troops):'?'}`
    : a.state==='return' ? `${city(a.home).n}(으)로 귀환 중 · ${a.eta}개월`
    : a.kind==='reinforce' ? `${t.n} 구원 중 · ${a.eta}개월 뒤 도착` : `${J(t.n,'으로')} 진군 중 · ${a.eta}개월 뒤 도착`;
  let btns = '';
  if (mine && a.state!=='return' && (G.role==='ruler' || a.player)){
    btns = `<div class="row wrap"><button class="btn2" data-act="retreatArmy" data-arg="${a.id}">퇴각</button><button class="btn2" data-act="supply" data-arg="${a.id}" ${G.ap>0 && G.gold>=foodCost(a.troops,3)?'':'disabled'}>군량 3개월 (금 ${fmt(foodCost(a.troops,3))})</button></div>`;
  } else if (!mine && G.pfac && (t.owner===G.pfac || city(a.to).adj.some(x => city(x).owner===G.pfac)) && a.state!=='return'){
    const ch = Math.round(armyPlotChance(a)*100);
    btns = `<div class="row wrap"><button class="btn2" data-act="armyPlot" data-arg="rumor" data-arg2="${a.id}" ${G.ap>0?'':'disabled'}>유언비어 ${ch}%</button><button class="btn2" data-act="armyPlot" data-arg="fire" data-arg2="${a.id}" ${G.ap>0&&G.gold>=100?'':'disabled'}>진영 화계 ${Math.max(5,ch-10)}% · 금 100</button></div>`;
  }
  return `<div class="card armycard ${mine?'':'enemy'}" style="${mine?'':''}">
    <div class="row between"><div class="row"><span class="seal" style="width:28px;height:28px;font-size:18px;background:${facColor(a.fac)}">${facSeal(a.fac)}</span><div><b>${esc(armyName(a))}</b><div class="tiny muted">${esc(facName(a.fac))}${a.player?' · 그대가 지휘':''}</div></div></div>
      <span class="chip ${a.state==='siege'?'red':''}">${a.state==='siege'?'공성':a.state==='return'?'귀환':a.kind==='reinforce'?'구원':'진군'}</span></div>
    <div class="row">${gens.map(p => pp(p,30)).join('')}<span class="small muted grow">${gens.map(p=>p.n).join(' · ') || '장수 없음'}</span></div>
    <div class="small">${st}</div>
    ${vis ? `<div class="two">${bar('병력', a.troops, a.max, facColor(a.fac), fmt(a.troops))}${bar('사기', a.morale, 100, a.morale<35?'var(--red)':'var(--gold)')}</div>${mine?bar('군량', Math.max(0,a.food), 9, a.food<2?'var(--red)':'var(--good)', `${a.food}개월`):''}` : '<div class="small muted">병력을 알 수 없다.</div>'}
    ${btns}
  </div>`;
}
/* 반란: 태수면 성을 들고 이웃 적에게 붙고, 아니면 병사를 이끌고 떠난다 */
function rebel(p){
  const c = city(p.city), gov = c.gov===p.id && c.owner===G.pfac && capitalOf(G.pfac)!==c.id;
  const to = gov ? c.adj.map(city).map(x => x.owner).filter(o => o && hostile(G.pfac, o)).sort((a, b) => totalTroops(b) - totalTroops(a))[0] : null;
  if (gov && to){ const tr = c.troops; transferCity(c, to, tr, false); p.fac = to; p.city = c.id; p.loy = 70; c.gov = p.id;
    news(`반란! ${J(p.n,'이')} ${J(c.n,'을')} 들고 ${facName(to)}에 붙었다!`, true, true);
    talkQ({ title:`${c.n} 반란`, bg:'bg_wallnight', lines:[[null, `${c.n} 성문에 ${facName(to)}의 깃발이 올랐다.`], [p.id, '오래 참았소. 더는 그대를 주공으로 모실 수 없소!']] }); }
  else { const n = Math.min(Math.round(c.troops*.2), 3000); if (c.owner===G.pfac) c.troops -= n; p.fac = 'free'; p.dis = 0; if (c.gov===p.id) c.gov = null;
    news(`${J(p.n,'이')} 불만을 품고 병사 ${fmt(n)}을 이끌고 떠났다.`, true, true); }
}
/* 감옥과 참수: 군주만. 참수하려 하면 아끼던 장수들이 말린다 */
function cellList(){ return npcs().filter(p => p.fac===G.pfac && p.cell && p.alive); }
function execPlead(p){
  const ps = npcs().filter(q => q.fac===G.pfac && active(q) && q.id!==p.id && !q.cell && (BONDS.some(b => (b[0]===p.id && b[1]===q.id) || (b[1]===p.id && b[0]===q.id)) || ['uiri','onhwa'].includes(persOf(q)) && q.loy >= 60)).sort((a, b) => b.loy - a.loy).slice(0, 2);
  const why = p.dis >= 3 ? '불만을 품었다고는 하나' : '죄가 분명치 않은데';
  const L = [[null, `${J(p.n,'을')} 끌어내어 형장에 세웠다. 장수들이 술렁인다.`]];
  ps.forEach((q, i) => L.push([q.id, i===0 ? `주공, ${why} ${J(p.n,'은')} 쓸 만한 장수입니다. 목을 베면 다른 장수들도 마음이 떠납니다!` : '부디 거두어 주십시오. 이 몸이 대신 지켜보겠습니다.']));
  if (!ps.length) L.push([null, '아무도 나서지 않는다. 모두 고개를 숙였다.']);
  return { L, ps };
}
/* 민정: 민심을 직접 돌보는 일 넷. 각각 석 달에 한 번, 행동력 1 */
const CIVIC = {
  relief:{ n:'구휼', d:'곳간을 열어 굶주린 백성에게 곡식을 푼다', cost:() => 60 + citiesOf(G.pfac).length*20, go(){ trustAdd(6); for (const c of citiesOf(G.pfac)) c.morale = Math.min(100, (c.morale??100) + 8); return [['민심 +6', true], ['성 사기 +8', true]]; }, msg:'곡식 수레가 마을마다 들어가자 백성들이 엎드려 절했다.' },
  taxcut:{ n:'세금 감면', d:'석 달 동안 세금을 40% 덜 걷는다', cost:() => 0, go(){ G.taxCut = mi() + 3; trustAdd(9); return [['민심 +9', true], ['석 달 세금 -40%', false]]; }, msg:'세금을 줄인다는 방이 붙자 장터에 웃음이 돌았다.' },
  feast:{ n:'잔치', d:'장수와 백성을 불러 크게 잔치를 연다', cost:() => 200, go(){ trustAdd(3); for (const p of npcs()) if (p.fac===G.pfac && active(p)) p.loy = clamp((p.loy??70) + 3); return [['민심 +3', true], ['모든 장수 충성 +3', true]]; }, msg:'사흘 밤낮 잔치가 이어졌다. 장수들의 얼굴에 웃음이 돌았다.' },
  tour:{ n:'순행', d:'직접 고을을 돌며 백성의 말을 듣는다', cost:() => 0, go(){ trustAdd(4); PlayerHP.add(-6); const out = [['민심 +4', true], ['체력 -6', false]]; const q = npcs().filter(p => p.fac==='free' && active(p) && citiesOf(G.pfac).some(c => c.id===p.city)).sort((a,b) => (b.m+b.i+b.l)-(a.m+a.i+a.l))[0]; if (q && Math.random() < .5){ G.scout[q.city] = mi() + 6; out.push([`${q.n} 발견`, true]); } return out; }, msg:'고을마다 백성들이 몰려나와 하소연을 늘어놓았다.' } };
function hrCard(){
  const risk = npcs().filter(p => p.fac===G.pfac && p.alive && !p.cell && !p.fam && ((p.loy??70) < REBEL_TH(p) || (p.dis||0) > 0)).sort((a, b) => (b.dis||0) - (a.dis||0) || a.loy - b.loy), cell = cellList();
  if (!risk.length && !cell.length) return `<div class="card wr"><div class="row between"><b>인사</b><span class="small muted">불만을 품은 장수가 없다</span></div></div>`;
  const row = (p, c) => `<button class="wr-hr" data-person="${p.id}">${pp(p, 34)}<span class="grow"><b>${esc(p.n)}</b> <small>${c ? '옥에 갇힘' : `충성 ${Math.round(p.loy)}${p.dis ? ` · 불만 ${p.dis}달${p.dis >= 4 ? ' · 위험' : ''}` : ''}`}${city(p.city).gov===p.id ? ' · 태수' : ''}</small></span><span class="mch">›</span></button>`;
  return `<div class="card wr"><div class="row between"><b>인사 · 불만 ${risk.length}${cell.length ? ` · 옥 ${cell.length}` : ''}</b><span class="tiny muted">충성 50(야망가 60) 미만이 6달 이어지면 반란·이탈</span></div>
    ${risk.slice(0, 6).map(p => row(p, false)).join('')}${cell.map(p => row(p, true)).join('')}
    <p class="tiny muted">눌러서 포상·승진으로 달래거나, 옥에 가두거나 참수한다. 참수하려 하면 아끼던 장수들이 말린다.</p></div>`;
}
function civicCard(){
  const t = Math.round(G.trust), fl = G.flags.civ || {}, mul = (.6 + t/250).toFixed(2), cut = (G.taxCut||0) > mi();
  return `<div class="card wr"><div class="row between"><b>민정 · 민심 ${t}</b><span class="small muted">세금 ×${mul}${cut ? ' · 감면 중' : ''}</span></div>
    <div class="wr-b" style="margin:6px 0"><i style="width:${t}%;background:${t < 40 ? '#b3352a88' : t < 60 ? '#c9a24a88' : '#4f8a5b88'}"></i><em>${t < 40 ? '위험: 민란이 날 수 있다' : t < 60 ? '보통: 조금 더 돌보자' : '안정: 세금이 잘 걷힌다'}</em></div>
    <div class="civ">${Object.entries(CIVIC).map(([k, C]) => { const w = Math.max(0, (fl[k]||-99) + 3 - mi()), cost = C.cost();
      return `<button class="civb" data-act="civic" data-arg="${k}" ${G.ap > 0 && !w && G.gold >= cost ? '' : 'disabled'}><b>${C.n}</b><small>${w ? `${w}개월 뒤` : `${cost ? `금 ${fmt(cost)} · ` : ''}${C.d}`}</small></button>`; }).join('')}</div>
    <p class="tiny muted">민심은 개발하면 +1, 징병하면 -1. 여섯 달마다 60 쪽으로 조금씩 돌아간다. 민심이 높을수록 세금이 늘고, 40 아래면 민란이 날 수 있다.</p>
    ${(() => { const U = upkeepParts(), inc = incomeNow(), net = inc - U.total; return `<details class="budget"><summary><b>나라 살림</b> <span class="small">수입 +${fmt(inc)} · 지출 -${fmt(U.total)} · <b style="color:${net < 0 ? '#a33' : '#3d6b47'}">${net >= 0 ? '+' : ''}${fmt(net)}</b>/달</span></summary>
      <div class="bud">${UP_LB.filter(([k]) => U[k]).map(([k, n]) => `<span>${n}</span><b>-${fmt(U[k])}</b>`).join('')}</div>
      <p class="tiny muted">국고 한도 ${fmt(U.cap)}(월 수입 12달치). 넘는 금은 달마다 4%가 관리 부패로 샌다. 장수 녹봉은 계급마다 오르고, 정예 병종은 숙련이 높을수록 유지비가 크다.</p></details>`; })()}</div>`;
}
/* 군무 본부: 성마다 위험도·수비·성벽과 바로 할 일, 전선 요약, 친위군 */
function warRoom(){
  const cs = citiesOf(G.pfac).map(c => { const th = threatOf(c, G.pfac), inc = G.armies.filter(a => a.to===c.id && a.fac!==G.pfac && !allied(G.pfac, a.fac) && a.state!=='return'), need = Math.round(th*1.1 + 1500);
    return { c, th, inc, need, risk: besieged(c.id) ? 3 : inc.length ? 2 : c.troops < need*.7 ? 1 : 0 }; }).sort((a, b) => b.risk - a.risk || (b.need - b.c.troops) - (a.need - a.c.troops));
  const tot = cs.reduce((a, x) => a + x.c.troops, 0), danger = cs.filter(x => x.risk >= 1).length, RK = ['안정','부족','접근','포위'], RC = ['','gold','red','red'];
  const row = x => { const c = x.c, mw = maxWall(c), cap = cityCap(c), ap = G.ap > 0;
    return `<div class="wr-row r${x.risk}"><button class="wr-nm" data-wrc="${c.id}"><b>${c.n}</b><span class="chip ${RC[x.risk]}">${RK[x.risk]}</span></button>
      <span class="wr-bars"><span class="wr-b"><i style="width:${Math.min(100, c.troops/cap*100)}%"></i><em>병 ${fmt(c.troops)}${x.th ? ` / 위협 ${fmt(Math.round(x.th))}` : ''}</em></span><span class="wr-b w"><i style="width:${Math.min(100, c.wall/mw*100)}%"></i><em>벽 ${c.wall}/${mw}</em></span></span>
      <span class="wr-acts">${x.risk >= 1 ? `<button class="ghost" data-sheet="transport" data-arg="${c.id}">원군</button>` : ''}${(c.pool||0) >= 200 ? `<button class="ghost" data-act="draft" data-arg="${c.id}" ${ap ? '' : 'disabled'}>징병</button>` : ''}${c.wall < mw*.8 ? `<button class="ghost" data-act="repair" data-arg="${c.id}" ${ap && G.gold >= wallCost(c) ? '' : 'disabled'}>보수</button>` : ''}</span></div>`; };
  const fs = frontsOf(G.pfac).map(F => { const S = frState(F.id), ph = frPhase(S.p), st = frStrat(F), v = frRoleP(F, S, 'van');
    return `<button class="wr-fr" data-view="map"><b>${esc(F.name)}</b><span class="chip ${({ bad:"red", warn:"gold" })[ph[1]] || ""}">${ph[0]} ${S.p > 0 ? '+' : ''}${S.p}</span><small>${S.st==='push' ? '공세' : '수비'}${st ? ` · ${st.n} 지휘` : ''}${v ? ` · 선봉 ${v.n}` : ''}</small></button>`; }).join('');
  const C = G.court, el = C ? C.elite.map(courtP).filter(Boolean) : [];
  return civicCard() + hrCard() + `<div class="card wr"><div class="row between"><b>군무 본부</b><span class="small muted">총병력 ${fmt(tot)} · 위험한 성 ${danger}</span></div>
    ${cs.slice(0, 12).map(row).join('')}${cs.length > 12 ? `<p class="tiny muted">그 밖의 성 ${cs.length - 12}곳은 안정</p>` : ''}</div>
    ${fs ? `<div class="card wr"><div class="row between"><b>전선</b><button class="ghost" data-sheet="court">${C && courtP(C.gun) ? `대군사 ${person(C.gun).n}` : '대군사 임명'} ›</button></div><div class="wr-frs">${fs}</div></div>` : ''}
    <div class="card wr"><div class="row between"><b>병영 · ${ELITE_TIER[Elite.st().tier][0]}</b><button class="ghost" data-sheet="elite">정예군·친위군 ›</button></div><p class="small" style="margin:0">${Object.entries(Elite.st().u).filter(([, x]) => x.n).map(([k, x]) => `${CORPS[k].n} <b>${fmt(x.n)}</b>`).join(' · ') || '아직 정예가 없다.'} · 기병 약 <b>${fmt(Horse.men())}</b></p></div>
    <div class="card wr"><div class="row between"><b>${esc(C ? C.eName : '직속 친위군')}</b><button class="ghost" data-sheet="court">편성 ›</button></div>${el.length ? `<div class="row" style="gap:8px;flex-wrap:wrap">${el.map(p => `<button class="wr-el" data-person="${p.id}">${pp(p, 40)}<small>${esc(p.n)}${p.army ? ' · 출진' : ''}</small></button>`).join('')}</div>` : '<p class="small muted">아직 친위군이 없다. 최고의 무장을 뽑아 직속으로 두자.</p>'}</div>`;
}
