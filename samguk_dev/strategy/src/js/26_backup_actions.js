/* ---------------- 백업: 파일로 내보내기·불러오기, 내 장수 공유 코드 ---------------- */
const note = (msg, chips, bad) => { if (G) return toast(msg, chips||[], bad); const bg = sheet(`<p class="small" style="${bad?'color:var(--red)':''}">${esc(msg)}</p><button class="btn2" data-close>확인</button>`); setTimeout(() => bg.remove(), 2200); };
const b64e = str => btoa(unescape(encodeURIComponent(str)));
const b64d = str => decodeURIComponent(escape(atob(str.trim())));
function exportBackup(){
  const data = { v:5, at:new Date().toISOString(), meta:META, slots:[] };
  for (let i=0;i<SLOTS;i++){ try { data.slots.push(localStorage.getItem(slotKey(i))); } catch(e) { data.slots.push(null); } }
  const blob = new Blob([JSON.stringify(data)], { type:'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `nanse-backup-${data.at.slice(0,10)}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  META.lastExport = Date.now(); saveMeta(); track('backup_export'); note('폰에 저장 파일을 내려받았다(파일 앱의 다운로드 폴더).', [['저장',true]]);
}
function importBackup(file){
  const rd = new FileReader();
  rd.onload = () => { try {
      const d = JSON.parse(rd.result); if (!d || d.v!==5 || !d.meta) throw 0;
      const keep = META.custom; META = Object.assign(META, d.meta); META.custom = mergeCustom(keep, d.meta.custom); saveMeta();
      (d.slots||[]).forEach((v, i) => { if (i < SLOTS && v){ try { localStorage.setItem(slotKey(i), v); } catch(e) {} IDB.put(slotKey(i), v); } });
      track('backup_import'); note(`저장 파일을 불러왔다. 내 장수 ${(META.custom||[]).length}명.`, [['복원',true]]); renderTitle();
    } catch(e) { note('이 파일은 난세일생 백업이 아니다.', [], true); } };
  rd.readAsText(file);
}
function cuCode(c){ return 'NS1' + b64e(JSON.stringify({ n:c.n, f:c.female?1:0, a:c.age, s:CU_STATS.map(([k]) => c.st[k]), t:c.tr, p:c.pers, w:c.w, l:c.look })); }
function cuFromCode(code){
  try { if (!code.trim().startsWith('NS1')) return null; const o = JSON.parse(b64d(code.trim().slice(3)));
    const c = cuBlank(); c.n = String(o.n||'').slice(0,6); c.female = !!o.f; c.age = clamp(+o.a||22, 16, 45);
    CU_STATS.forEach(([k], i) => c.st[k] = clamp(+o.s[i]||10, CU_STMIN, CU_STMAX));
    if (cuUsed(c) > CU_POINTS) return null;
    c.tr = (o.t||[]).filter(t => CU_TRAITS.some(x => x[0]===t)).slice(0,2); c.pers = CU_PERS.some(x=>x[0]===o.p) ? o.p : 'uiri'; c.w = CU_W.some(x=>x[0]===o.w) ? o.w : 'do';
    for (const k of Object.keys(CU_LOOK)) if (o.l && CU_LOOK[k].some(x => x[0]===o.l[k])) c.look[k] = o.l[k];
    if (o.l && FACES.includes(o.l.img)) c.look.img = o.l.img;
    return c.n ? c : null; } catch(e) { return null; }
}
function openBackup(){
  const bg = sheet(`<h3>백업</h3><p class="small muted">진행 상황은 이 기기의 브라우저에만 저장된다. 기기를 바꾸거나 기록을 지우기 전에 백업 파일을 받아 두자.</p>
    <button class="btn" id="bkOut">백업 파일 내려받기</button>
    <label class="btn2" style="text-align:center;cursor:pointer">백업 파일 불러오기<input type="file" id="bkIn" accept=".json,application/json" hidden></label>
    <span class="lbl" style="margin-top:6px">내 장수 공유 코드</span><p class="small muted">친구가 보낸 코드를 붙여 넣으면 그 장수가 내 장수에 들어온다. 내 장수의 코드는 <b>내 장수 → 고치기</b>에서 복사할 수 있다.</p>
    <input id="cuIn" placeholder="NS1로 시작하는 코드" style="font:inherit;padding:7px 9px;border:1px solid var(--line);border-radius:8px;background:var(--paper2)">
    <button class="btn2" id="cuAdd">코드로 장수 받기</button><button class="btn2" data-close>닫기</button>`);
  bg.querySelector('#bkOut').onclick = exportBackup;
  bg.querySelector('#bkIn').onchange = e => { const f = e.target.files[0]; if (f){ bg.remove(); importBackup(f); } };
  bg.querySelector('#cuAdd').onclick = () => { const c = cuFromCode(bg.querySelector('#cuIn').value); if (!c) return note('코드가 올바르지 않다.', [], true);
    if (cuList().length >= CU_MAX) return note(`내 장수는 ${CU_MAX}명까지다.`, [], true);
    c.at = Date.now(); cuList().push(c); saveMeta(); bg.remove(); renderTitle(); askFileSave(`${c.n}이(가) 내 장수에 들어왔다.`); };
}
function saveRow(){ const n = (META.custom||[]).length, last = META.lastExport, old = !last || Date.now() - last > 7*864e5;
  return `<div class="card svr${n && old ? ' warn' : ''}"><div class="grow"><b>폰에 저장</b><small>${n ? `내 장수 ${n}명 · ` : ''}${last ? `마지막 파일 저장 ${new Date(last).toLocaleDateString('ko-KR')}` : '아직 파일로 저장한 적 없음'}${n && old ? ' — 지워지기 전에 저장해 두세요' : ''}</small></div>
    <div class="svb"><button class="btn fac" id="svOut">폰에 파일로 저장</button><label class="btn2 svin">파일 불러오기<input type="file" id="svIn" accept=".json,application/json" hidden></label></div></div>`; }
function askFileSave(msg){ const bg = sheet(`<p><b>${esc(msg)}</b></p><p class="small">브라우저가 기록을 지우거나 같은 주소의 다른 게임이 저장 공간을 비우면 내 장수가 사라질 수 있습니다. <b>폰에 파일로 저장</b>해 두면 언제든 '불러오기'로 되살릴 수 있습니다.</p>
  <button class="btn fac" id="askSv">지금 폰에 파일로 저장</button><button class="btn2" data-close>나중에</button>`); bg.querySelector('#askSv').onclick = () => { bg.remove(); exportBackup(); renderTitle(); }; }
function renderTitle(){ keepScroll(renderTitle0); }
function renderTitle0(){
  const pr = prefs(), sc = pr.scen;
  if (!['reg','wei','shu','wu','qun','ruler'].includes(titleTab)) titleTab = 'reg';
  const col = KINGDOM[titleTab][2];
  document.documentElement.style.setProperty('--fac', col);
  const list = titleTab==='reg' ? [] : picksFor(titleTab, sc);
  let cont = '';
  const svs = [];
  for (let i=0;i<SLOTS;i++){ const sv = loadSlot(i); if (sv && sv.pid && sv.people && sv.people[sv.pid]) svs.push([i, sv]); }
  if (svs.length) cont = `<div class="card"><span class="lbl">저장된 게임 (${svs.length}/${SLOTS})</span>` + svs.map(([i, sv]) => { const q = sv.people[sv.pid];
    return `<div class="row between" style="gap:6px;margin-top:6px"><button class="ghost" data-cont="${i}" style="flex:1;display:flex;align-items:center;gap:8px;text-align:left;border-left:4px solid var(--red)">${ptHTML(q.look || (LOOK[q.id] ? rowLook(q.id) : DEFAULT_LOOK), sv.year - q.b, !!q.female, '#8f8574', 40)}<span><span class="small muted">칸 ${i+1}</span><br><b style="font-family:var(--display);font-weight:400">${esc(slotLabel(sv))}</b></span></button><button class="ghost" data-del="${i}">삭제</button></div>`; }).join('') + `</div>`;
  $app.innerHTML = `<div class="page">
  <div class="thero"><div class="brand"><span class="seal">난</span><div><h1>난세일생</h1><p class="small muted">장수로 태어나 군단을 이끌고, 가문을 일으켜 천하를 다투라</p></div></div></div>
  ${cont}
  <div class="tstats"><div><span>●</span><b>${jade()}</b><small>금화</small></div><div><span>★</span><b>${starTotal()}</b><small>숙명의 별</small></div><div><span>명</span><b>${fmt(META.fame)}</b><small>누적 명성</small></div></div>
  ${saveRow()}
  <div class="mgrid t4">
    <button class="mt sm" id="btnDaily" style="--c:#b3352a">${dailyDot()?'<i class="dot"></i>':''}<img class="mti" src="art/g_book.webp" alt="" style="mix-blend-mode:multiply;border-radius:10px"><b>매일 과제</b></button>
    <button class="mt sm" id="btnCu" style="--c:#6b4a8a"><img class="mti" src="art/ui/m_officer.webp" alt=""><b>내 장수</b></button>
    <button class="mt sm" id="btnHeir" style="--c:#a8822a"><img class="mti" src="art/g_yuxi.webp" alt="" style="mix-blend-mode:multiply;border-radius:10px"><b>가보</b></button>
    <button class="mt sm" id="btnAch" style="--c:#2f6b5a"><img class="mti" src="art/ui/m_ach.webp" alt=""><b>업적 ${Object.keys(META.ach).length}/${ACH.length}</b></button>
    <button class="mt sm" id="btnHelp" style="--c:#3b4f8a"><img class="mti" src="art/ui/m_help.webp" alt=""><b>게임 방법</b></button>
    <button class="mt sm" id="btnSet" style="--c:#5a6470"><img class="mti" src="art/ui/m_set.webp" alt=""><b>설정</b></button>
  </div>
  <div class="card">
    <span class="lbl">시작 시점</span>
    <div class="three">${SCEN_YEARS.map(y=>`<button class="segb" aria-pressed="${sc===y}" data-scen="${y}"><b>${y}년</b><small>${SCEN[y].short}</small></button>`).join('')}</div>
    <p class="small muted">${SCEN[sc].desc}</p>
    <span class="lbl">난이도</span>
    <div class="two" style="grid-template-columns:repeat(5,1fr)">${Object.keys(DIFF).map(k=>`<button class="segb" aria-pressed="${(pr.diff||'normal')===k}" data-diff="${k}"><b>${DIFF[k][0]}</b></button>`).join('')}</div>
    <p class="small muted">${DIFF[pr.diff||'normal'][1]}</p>
    <span class="lbl">수명 규칙</span>
    <div class="two">${[['real','현실 모드','역사 속 사망 연도 즈음에 세상을 떠난다'],['virtual','가상 모드','전사하지 않으면 천수를 누린다']].map(([k,n,d])=>`<button class="segb" aria-pressed="${pr.mode===k}" data-mode="${k}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>
  </div>
  <div class="tabs" role="tablist">${[['reg','회귀자'],['wei','위'],['shu','촉'],['wu','오'],['qun','군웅'],['ruler','군주']].map(([k,n])=>`<button class="tab" role="tab" aria-selected="${titleTab===k}" data-ttab="${k}">${n}</button>`).join('')}</div>
  ${titleTab==='reg' ? regForm(sc) : ''}<div class="grid" ${titleTab==='reg'?'hidden':''}>${list.length ? list.map(o => {
    const r = PEOPLE_RAW.find(x => x[0]===o.id), locked = META.fame < o.cost, sy = startYearFor(o.id, sc);
    return `<button class="gen${locked?' locked':''}" data-pick="${o.id}"><div class="head">${ptHTML(rowLook(o.id), sy - r[4], false, col, 50)}<div><strong>${r[1]}</strong><span class="sub">${r[4]}–${r[5]} · ${sy}년</span></div></div>
      <span class="sub">무${SV(r[6])} 지${SV(r[7])} 용${SV(r[8])} 인${SV(r[9])}</span><span class="row" style="gap:4px"><span class="chip">${r[10]}</span>${META.best[o.id] ? `<span class="best">최고 ${fmt(META.best[o.id])}</span>` : ''}</span>${locked ? `<span class="lock">명성 ${fmt(o.cost)}</span>` : ''}</button>`;
  }).join('') : '<p class="small muted">이 시점에 고를 수 있는 인물이 없다.</p>'}</div>
  <!-- 광고 자리 1: 인물 선택 화면 하단. 광고 코드를 이 div 안에 붙여넣으세요. -->
  <div class="ad-slot" data-ad="select-bottom">광고 영역<br>320 × 100</div>
  <p class="small muted" style="text-align:center">가문 점수가 명성으로 쌓여 새 인물이 열립니다. 진행은 자동 저장됩니다.</p></div>`;
  $app.querySelectorAll('[data-ttab]').forEach(b => b.onclick = () => { titleTab = b.dataset.ttab; renderTitle(); });
  $app.querySelectorAll('[data-scen]').forEach(b => b.onclick = () => { prefs().scen = +b.dataset.scen; saveMeta(); renderTitle(); });
  $app.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { prefs().diff = b.dataset.diff; saveMeta(); renderTitle(); });
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { prefs().mode = b.dataset.mode; saveMeta(); renderTitle(); });
  $app.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => openPick(b.dataset.pick));
  if (titleTab==='reg') bindRegForm(sc, pr);
  document.getElementById('btnAch').onclick = openAch;
  document.getElementById('btnCu').onclick = openCustom;
  { const o = document.getElementById('svOut'), i = document.getElementById('svIn'); if (o) o.onclick = () => { exportBackup(); renderTitle(); }; if (i) i.onchange = () => { if (i.files[0]) importBackup(i.files[0]); }; }
  document.getElementById('btnHelp').onclick = openHelp;
  document.getElementById('btnSet').onclick = openSettings;
  document.getElementById('btnDaily').onclick = openDaily; document.getElementById('btnHeir').onclick = openHeir;
  $app.querySelector('.page').insertAdjacentHTML('beforeend', `<p class="tiny muted" style="text-align:center">버전 ${BUILD}</p>`);
  Snd.mode('calm');
  $app.querySelectorAll('[data-cont]').forEach(b => b.onclick = () => { const sv = loadSlot(+b.dataset.cont); if (!sv) return renderTitle(); G = sv; G.slot = +b.dataset.cont; if (G.taleBack) taleClose(); if (G.battle){ G.battle.anim = null; if (G.battle.tb) G.battle.tb.busy = false; } G.panel = false; render(); });
  $app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const i = +b.dataset.del, sv = loadSlot(i);
    const bg = sheet(`<h3>칸 ${i+1} 삭제</h3><p class="small muted">${esc(slotLabel(sv))}<br>이 기록은 되돌릴 수 없다.</p><button class="btn2" id="dOk">삭제한다</button><button class="btn2" data-close>취소</button>`);
    bg.querySelector('#dOk').onclick = () => { bg.remove(); try { localStorage.removeItem(slotKey(i)); IDB.put(slotKey(i), null); } catch(e) {} renderTitle(); }; });
}
/* 세력 한눈에: 범례 칩·인물›천하에서 누른다. 군주·성·병력·장수·관계·성향, 지도에서 그 세력만 보기 */
const PERS_K = { uiri:['의리','약속을 지키고 배신을 싫어한다'], sinjung:['신중','이길 싸움만 한다'], yongjang:['용장','먼저 칼을 뽑는다'], gyohwal:['교활','계략과 이간을 즐긴다'], onhwa:['온화','백성과 화친을 앞세운다'], yasim:['야심','틈만 보이면 친다'] };
function openFacInfo(fid){
  const F = G.facs[fid]; if (!F) return; const r = person(F.ruler), cs = citiesOf(fid), gens = Object.values(G.people).filter(p => p.alive && p.fac===fid && p.id!==F.ruler), cap = capitalOf(fid) && city(capitalOf(fid));
  const top = gens.slice().sort((a, b) => (SV(b.m)+SV(b.l)+SV(b.i)) - (SV(a.m)+SV(a.l)+SV(a.i))).slice(0, 4), pk = PERS_K[persOf(r)] || PERS_K.sinjung;
  const me_ = fid===G.pfac, nb = !me_ && G.pfac && cs.some(c => c.adj.some(a => city(a).owner===G.pfac)), al = allied(G.pfac, fid);
  const rel = me_ ? '우리 세력' : al ? `동맹 ${G.facs[G.pfac].ally[fid]}개월` : nb ? '국경을 맞댐' : '떨어져 있음', vis = me_ || al || cs.some(c => visible(c.id));
  const bg = sheet(`<div class="cu-head"><h3><span class="fflag" style="background:${F.color}">${esc(facFlag(fid))}</span> ${esc(facName(fid))}</h3><button class="icon" data-close aria-label="닫기">✕</button></div>
    <div class="row" style="gap:10px;align-items:center">${r ? pp(r, 56) : ''}<div class="grow"><b>${r ? esc(r.n) : '?'}</b> <small class="muted">${r ? ageOf(r) + '세' : ''}</small><br><small>성향 <b>${pk[0]}</b> · ${pk[1]}</small><br><small class="${al ? 'good' : nb ? 'warnc' : 'muted'}">${rel}</small></div></div>
    <div class="fi-grid"><span>성</span><b>${cs.length}</b><span>병력</span><b>${vis ? fmt(totalTroops(fid)) : '?'}</b><span>장수</span><b>${gens.length + 1}</b><span>도읍</span><b>${cap ? esc(cap.n) : '-'}</b></div>
    ${top.length ? `<p class="small muted" style="margin:6px 0 4px">이름난 장수</p><div class="row wrap" style="gap:6px">${top.map(p => `<button class="ghost row" style="gap:5px;padding:3px 9px 3px 3px" data-person="${p.id}">${pp(p, 26)}<span>${esc(p.n)}</span></button>`).join('')}</div>` : ''}
    <div class="row" style="gap:6px;margin-top:10px">${r ? `<button class="ghost grow" data-person="${r.id}">군주 보기</button>` : ''}<button class="btn2 grow" id="fiShow">${G.hiFac===fid ? '강조 끄기' : '지도에서 이 세력만'}</button></div>
    ${G.role==='ruler' && !me_ ? `<div class="row" style="gap:6px;margin-top:6px">${al ? `<button class="ghost grow" data-act="askAid" data-arg="${fid}" ${G.ap>0&&G.gold>=150?'':'disabled'}>원군 요청 · 금 150</button>` : `<button class="ghost grow" data-act="diplo" data-arg="${fid}" ${G.ap>0&&G.gold>=200?'':'disabled'}>동맹 제안 · 금 200</button>`}</div>` : ''}`);
  bg.querySelector('#fiShow').onclick = () => { bg.remove(); if (G.hiFac===fid){ G.hiFac = null; } else { G.hiFac = fid; G.hiFacAt = mi(); G.view = 'map'; G.mapMode = 'world'; if (cap) MAPS = { cx:cap.x, cy:cap.y }; } render(); };
  bg.querySelectorAll('[data-person]').forEach(b => b.onclick = () => { bg.remove(); openSheet('person', b.dataset.person); });
  bg.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { bg.remove(); doAct(b.dataset.act, b.dataset.arg); });
}
function sheet(html){
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  bg.onclick = e => { if (e.target===bg) bg.remove(); };
  document.body.appendChild(bg);
  bg.querySelectorAll('[data-close]').forEach(x => x.onclick = () => bg.remove());
  return bg;
}
function G_FACNAME(f, sc){ const r = SCEN[sc].rulers[f]; const row = r && PEOPLE_RAW.find(x => x[0]===r); return row ? row[1]+'군의' : ''; }
function openPick(id){
  const pr = prefs(), sc = pr.scen;
  const r = PEOPLE_RAW.find(x => x[0]===id), isRuler = Object.values(SCEN[sc].rulers).includes(id);
  const cost = ALL_PICKS()[id] ?? 0, locked = META.fame < cost, startY = startYearFor(id, sc);
  const ce = careerAt(id, sc), f = ce[1]!=='free' && !SCEN[sc].rulers[ce[1]] ? 'free' : ce[1];
  const startTxt = isRuler ? '군주로 시작합니다. 군단을 편성해 천하를 다툽니다.' : f==='free' ? '재야로 시작합니다. 주군을 찾거나 스스로 일어서야 합니다.' : `${startY}년, ${startY-r[4]}세에 ${G_FACNAME(f, sc)} 장수로 시작합니다.`;
  const bg = sheet(`<div class="row">${ptHTML(rowLook(id), startY - r[4], false, KINGDOM[titleTab][2], 96, 'sq')}<div><h2 style="font-size:28px">${r[1]}</h2><div class="small muted">${r[4]}–${r[5]} · ${r[10]}<br>${TRAITS[r[10]]}</div></div></div>
    ${statBars({ m:r[6], i:r[7], l:r[8], g:JEONG[r[0]]||r[7], c:r[9] })}
    <p class="small">병종 적성 <b>${aptLine({ id, m:r[6], i:r[7], l:r[8], c:r[9], fac:r[2] })}</b> (기병·창병·궁병·수군)</p>
    <p class="small muted">${startTxt} ${pr.mode==='real' ? `역사 속 ${r[1]}은(는) ${r[5]}년에 세상을 떠났습니다.` : '가상 모드: 역사 속 수명에 묶이지 않습니다.'}</p>
    <p class="small"><b>${sc}년 시나리오</b> · ${pr.mode==='real'?'현실 모드':'가상 모드'}</p>
    ${locked ? `<button class="btn2" disabled>누적 명성 ${fmt(cost)}에 열립니다</button>` : `<p class="small" style="text-align:center">숙명의 별 <b style="color:var(--gold)">${starTxt(starsOf(id))}</b> <span class="tiny muted">★ 2대 잇기 · ★★ 군주나 대장군 · ★★★ 천하통일</span></p><button class="btn" id="go">이 인물로 시작</button>`}
    <button class="btn2" data-close>닫기</button>`);
  const go = bg.querySelector('#go'); if (go) go.onclick = () => { bg.remove(); startNew(id, sc, pr.mode, () => { G.tutPending = 1; }); };
}
function openAch(){ sheet(`<h2>업적</h2>${ACH.map(([id,h,t,d])=>`<div class="ach${META.ach[id]?'':' off'}"><span class="seal">${h}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}<button class="btn2" data-close>닫기</button>`); }
function openHelp(){
  track('guide_open');
  const sec = (t, body, open) => `<details ${open?'open':''} style="border-bottom:1px solid var(--line);padding:4px 0"><summary>${t}</summary><div class="small" style="display:flex;flex-direction:column;gap:6px;padding:2px 0 8px">${body}</div></details>`;
  const hb = sheet(`<h2>게임 방법</h2><button class="btn" id="tutAgain" style="margin:0 0 6px">${G ? `튜토리얼 다시 보기 · ${({ ruler:'군주', officer:'장수', ronin:'재야' })[G.role] || ''}` : '게임을 시작하면 튜토리얼이 나온다'}</button>
  ${sec('지도 보는 법', `<p>지도는 손가락으로 끌어서 움직이고, 오른쪽 아래 <b>+ −</b>로 확대·축소한다. <b>내 위치</b> 버튼을 누르면 그대가 있는 곳으로 돌아온다. 붉은 표식이 지금 그대가 머무는 성(원정 중이면 군단)이다.</p><p>지붕과 깃발 색이 주인 세력, 아래 숫자가 병력(k=천)이다. ?는 정찰 전이라 모르는 성이다.</p>`, true)}
  ${sec('한 달의 흐름', `<p>1. 한 턴은 <b>한 달</b>이다. 가끔 달 초에 <b>사건</b>이 일어난다. 선택지 옆 숫자는 성공 확률이다.</p><p>2. <b>행동력</b>(아래 가운데 버튼의 점)만큼 일을 한다. 장수·재야는 4번, 군주는 6번. 장수 배치처럼 행동력이 들지 않는 일도 있다.</p><p>3. <b>다음 달 ▸</b>을 누르면 천하의 군대가 움직이고 공성전이 벌어진다. 내 일이 있으면 그달의 소식이 정리된다.</p>`, true)}
  ${sec('전쟁: 군단·행군·공성', `<p>적 성을 누르고 <b>출진</b>을 고르면 작전 화면이 열린다. 인접한 우리 성마다 <b>장수</b>(첫 번째가 대장, 최대 3명)와 <b>병력 비율</b>을 고르고, <b>군량</b> 개월 수를 정한다.</p><p>여러 성에서 동시에 보내면 <b>합동 공격</b>이 된다. 부장의 능력이 더해지고 사기가 오른다.</p><p>군단은 1~2개월 행군한 뒤 성을 <b>포위</b>한다. 그 뒤 달마다 공성전이 벌어진다. 성벽은 포위할수록 깎이고, 화공과 공성 병기로 더 빨리 무너뜨릴 수 있다.</p><p>군량이 떨어지면 사기가 무너져 물러나야 한다. 군단 화면에서 <b>군량 보급</b>이나 <b>퇴각</b>을 명할 수 있다. 적도 원군을 보내니 주변 성을 살피자.</p>`, true)}
  ${sec('전투', `<p>그대가 이끄는 군단이나 그대가 있는 성이 싸우면 직접 지휘한다. 먼저 <b>병종</b>을 고르고, 3합 동안 매 합 <b>전술</b>을 고른다.</p><p>병종 상성: <b>창병 › 기병 › 궁병 › 창병</b>. 수군은 강에서만 강하다. 기병은 평지, 궁병은 산지·관문, 창병은 관문에서 강하다.</p><p>전술 상성: <b>돌격 › 화공 › 방진 › 기습 › 돌격</b>. 기병+돌격, 궁병+화공, 창병+방진, 수군+화공은 시너지가 있다.</p><p><b>일기토</b>로 적의 사기를 꺾거나 적장을 사로잡을 수 있다. 바쁠 때는 <b>맡긴다</b>로 자동 전투를 한다.</p>`)}
  ${sec('정찰·계략·매복', `<p>우리 땅과 맞닿지 않은 적 성은 병력이 <b>?</b>로 가려진다. <b>정찰</b>하면 6개월 동안 보인다.</p><p>적 성에 <b>계략</b>: 유언비어(병사 이탈·사기 저하), 화계(병력·성벽 피해), 이간(적장 빼내기), 내응(3개월 안에 치면 적 사기 붕괴).</p><p>다가오는 <b>적 군단</b>에도 유언비어와 진영 화계를 걸 수 있다. 우리 성에 <b>매복</b>을 걸면 쳐들어오는 적의 사기가 꺾인다.</p>`)}
  ${sec('장수로 살 때', `<p>주공이 <b>임무</b>를 준다. 성 공략 임무에는 <b>지원군과 부장</b>이 붙고 군량도 대 준다. 기한 안에 해내면 승진, 못 하면 신뢰가 떨어진다.</p><p>위쪽 <b>지침</b>을 누르면 할 일이 한눈에 보인다. 주공이 두 달마다 내놓는 일 셋 가운데 골라 받들고(한 번에 둘까지), 가까운 동료가 가끔 부탁을 들고 찾아온다. 스스로 <b>내 뜻</b>을 세울 수 있고, 첫 승진 때 <b>무관·문관·책사</b> 가운데 벼슬길을 고른다. 주공의 성격에 따라 내려오는 일의 결이 다르다.</p><p>임무가 없어도 <b>알현</b>이나 출진 화면의 <b>지원 요청</b>으로 공략 허가를 받을 수 있다.</p><p>편장군 이상이면 태수가 되고, 장군이 되면 그 성에서 <b>독립</b>할 수 있다. 옆 성의 다른 세력으로 <b>망명</b>도 가능하다.</p>`)}
  ${sec('군주로 살 때', `<p>성마다 <b>장정</b>이 달마다 조금씩 늘어난다. 징병은 장정 수만큼만 할 수 있다.</p><p>장수를 성에 <b>배치</b>하고 <b>태수</b>로 임명하면 그 성의 병력과 개발이 저절로 늘어난다. 인물 화면의 <b>빈 성에 자동 배치</b>도 쓸 수 있다.</p><p>출진은 그 성에 있는 장수만 지휘할 수 있으니, 공격할 성 옆에 강한 장수를 모아두자.</p>`)}
  ${sec('재야로 살 때', `<p>성의 주인에게 <b>사관</b>하면 장수가 된다. 아니면 <b>의병</b>을 모아 주인 없는 성이나 약한 성을 치는 <b>거병</b>으로 스스로 군주가 된다.</p>`)}
  ${sec('인연·가문', `<p>인물 화면에서 술자리·담론·무예 겨루기·선물로 인연을 쌓는다. 인연 60 이상인 장수는 전투를 돕고, 80 이상이면 의형제를 맺을 수 있다.</p><p>혼인하면 아이가 태어난다. 15세가 넘은 자식을 <b>후계</b>로 정해두면, 그대가 죽은 뒤 그 자식으로 이어서 플레이한다.</p>`)}
  ${sec('모드와 점수', `<p><b>현실 모드</b>는 장수들이 역사 속 사망 연도 즈음에 떠나고, <b>가상 모드</b>는 전사하지 않으면 천수를 누린다. 47성 중 36성을 차지하면 천하통일. 280년이 되면 시대가 끝난다.</p>`)}
  <button class="btn2" data-close>닫기</button>`);
  const ta = hb.querySelector('#tutAgain'); if (ta){ if (!G) ta.disabled = true; else ta.onclick = () => { hb.remove(); tutStart(true); }; }
}
function openMenu(){
  const p = me(), fc = G.pfac ? facColor(G.pfac) : '#8f8574', tl = Object.keys(META.tales||{}).length, cdx = Object.keys(META.codex||{}).length, ach = Object.keys(META.ach||{}).length;
  const MTI = { mTale:'m_tales', mCodex:'m_codex', mAch:'m_ach', mChron:'m_hist', mCu:'m_officer', mTribe:'m_tribe', mHelp:'m_help' };
  const tile = (id, gl, t, sub, c) => `<button class="mt" id="${id}" style="--c:${c}">${MTI[id] ? `<img class="mti" src="art/ui/${MTI[id]}.webp" alt="">` : `<span class="mg">${gl}</span>`}<b>${t}</b><small>${sub}</small></button>`;
  const row = (id, ic, t, sub, cls) => `<button class="mrow ${cls||''}" id="${id}"><span class="mi">${ic}</span><span class="grow"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="mch">›</span></button>`;
  const bg = sheet(`<div class="mhero" style="--fc:${fc}">${pp(p, 56)}<div class="grow"><b>${esc(p.n)}</b><small>${G.pfac ? esc(facName(G.pfac)) + ' · ' : ''}${roleText()}</small><small>${dateStr()} · ${G.gen}대째</small></div><button class="icon mclose" data-close aria-label="닫기">✕</button></div>
    <button class="mad" id="mAd" ${adLeft()>0?'':'disabled'}><span class="mg">금</span><span class="grow"><b>군자금 +${fmt(adGold())}</b><small>광고를 보고 후원을 받는다 · 오늘 ${adLeft()}/${adCapNow()}</small></span><span class="mplay">▶</span></button>
    <p class="msec">이야기</p>
    <div class="mgrid">${tile('mTale','열','열전','명장면 ' + TALES.length + '편 · 완수 ' + tl,'#b3352a')}${tile('mCodex','명','명장 도감','숙적 ' + cdx + '명','#3b4f8a')}${tile('mAch','업','업적','달성 ' + ach,'#a8822a')}${tile('mChron','연','연대기','이번 천하의 기록','#2f6b5a')}</div>
    <p class="msec">장수</p>
    <div class="mgrid">${tile('mCu','장','내 장수 부르기','만든 장수를 휘하에','#6b4a8a')}${tile('mTribe','족','이민족','오환·흉노·강·남만·산월·무릉','#6b4a3a')}${tile('mHelp','법','게임 방법','처음이라면','#5a6470')}</div>
    <p class="msec">시스템</p>
    <div class="mlist">${row('mSet','<img class="mri" src="art/ui/m_set.webp" alt="">','설정','소리 · 진동 · 평정')}${row('mCopy','⧉','저장 칸','다른 칸에 따로 저장')}${row('mTitle','⌂','처음 화면으로','진행은 자동 저장된다','dim')}</div>`);
  bg.querySelector('.sheet').classList.add('menu');
  bg.querySelector('#mCu').onclick = () => { bg.remove(); openSummon(); };
  bg.querySelector('#mChron').onclick = () => { bg.remove(); sheet(`<h3>연대기</h3><div class="news">${G.chron.slice(-80).reverse().map(c=>`<div><b>${c.y}.${c.m||1}</b> ${esc(c.t)}</div>`).join('')}</div><button class="btn2" data-close>닫기</button>`); };
  bg.querySelector('#mHelp').onclick = () => { bg.remove(); openHelp(); };
  bg.querySelector('#mAch').onclick = () => { bg.remove(); openAch(); };
  bg.querySelector('#mTale').onclick = () => { bg.remove(); openTales(); };
  bg.querySelector('#mTribe').onclick = () => { bg.remove(); openTribes(); };
  bg.querySelector('#mCodex').onclick = () => { bg.remove(); openCodex(); };
  bg.querySelector('#mSet').onclick = () => { bg.remove(); openSettings(); };
  bg.querySelector('#mAd').onclick = () => { bg.remove(); showAd('gold', () => { if (adLeft()<=0) return; const g = adGold(); adDay().n++; saveMeta(); G.gold += g; toast('후원자가 군자금을 보내왔다.', [[`금 +${fmt(g)}`,true]]); save(); render(); }); };
  bg.querySelector('#mCopy').onclick = () => { bg.remove(); save();
    const rows = []; for (let i=0;i<SLOTS;i++){ const sv = loadSlot(i); rows.push(`<button class="btn2" data-cp="${i}" style="text-align:left" ${i===G.slot?'disabled':''}>칸 ${i+1} · ${i===G.slot?'지금 플레이 중 · 자동 저장':sv?esc(slotLabel(sv))+' (덮어쓰기)':'비어 있음'}</button>`); }
    const b2 = sheet(`<h3>저장 칸 (${SLOTS}칸)</h3><p class="small muted">고른 칸에 지금 상태를 따로 저장한다. 장수마다 칸을 나눠 쓸 수 있다. 진행 중에는 지금 칸에 자동 저장된다.</p>${rows.join('')}<button class="btn2" data-close>닫기</button>`);
    b2.querySelectorAll('[data-cp]').forEach(x => x.onclick = () => { const i = +x.dataset.cp; try { const t = G.toast, sl = G.slot; G.toast = null; G.slot = i; localStorage.setItem(slotKey(i), JSON.stringify(G)); G.slot = sl; G.toast = t; b2.remove(); toast(`칸 ${i+1}에 저장했다.`, [['저장',true]]); render(); } catch(e) { b2.remove(); } }); };
  bg.querySelector('#mTitle').onclick = () => { bg.remove(); save(); G = null; renderTitle(); };
}

/* ---------- 행동 시트 ---------- */
function doAct(name, ...args){
  if (!G || G.phase!=='act') return;
  const ap0 = G.ap, sc0 = name==='scout' ? G.scout[args[0]] : 0;
  ACT[name](...args);
  if (G.ap < ap0) cntAdd('a_' + name);
  if (name==='scout' && G.scout[args[0]]!==sc0) cntAdd('scout');
  dirCheck(); sqCheck(false);
  if (G.dead && G.phase==='act'){ G.phase = 'succession'; G.deadAt = 'act'; }
  save();
  render();
}
function warSheet(tid){
  const t = city(tid), vis = visible(tid), dg = vis ? bestGen(tid, t.owner) : null;
  const srcs = t.adj.map(city).filter(c => c.owner===G.pfac);
  const plan = {}; let food = 6;
  for (const s of srcs) plan[s.id] = { pct:0, gens:[] };
  const avail = s => [...(!G.inArmy && G.city===s.id ? [me()] : []), ...peopleIn(s.id, G.pfac)].sort((a,b)=>(b.m+b.l)-(a.m+a.l));
  // 기본값: 병력이 가장 많은 성에서 절반, 그 성의 가장 뛰어난 장수 한 명 (바로 출진할 수 있게)
  const main = srcs.slice().sort((a,b) => b.troops-a.troops)[0];
  if (main && main.troops >= 3000){ plan[main.id].pct = .5; const g = avail(main).find(p => p.id!==G.pid) || avail(main)[0]; if (g) plan[main.id].gens = [g.id]; }
  const bg = sheet('');
  const box = bg.querySelector('.sheet');
  const draw = () => {
    let total = 0; const used = [], spec = [];
    for (const s of srcs){ const p = plan[s.id]; if (!p.pct) continue; const n = Math.round(s.troops*p.pct); total += n; used.push(s.id); spec.push({ troops:n, gens:p.gens.slice() }); }
    const est = vis && total ? estimateCapture(spec, tid, food) : null;
    const label = !vis ? '정찰 필요' : !est ? '-' : `함락 ${Math.round(est.p*100)}%`;
    const tone = !est ? '' : est.p>=.65 ? 'up' : est.p<.35 ? 'down' : '';
    const near = t.owner ? t.adj.map(city).filter(c => c.owner===t.owner && c.id!==tid).reduce((a,c)=>a+c.troops,0) : 0;
    const cost = foodCost(total, food), arrive = Math.max(1, ...used.map(id => travel(id, tid)), 1);
    box.innerHTML = `<div class="row between"><h3>${t.n} 공략 작전</h3><span class="chip gold">${TERR_INFO[TERRAIN[tid]][0]}</span></div>
      <div class="kv"><div><span>수비</span><b>${vis?fmt(t.troops):'?'}</b></div><div><span>성벽</span><b>${vis?t.wall:'?'}</b></div><div><span>수비 장수</span><b style="font-size:13px">${dg?esc(dg.n):vis?'없음':'?'}</b></div><div><span>적 주변 병력</span><b style="font-size:13px">${t.owner?fmt(near):'-'}</b></div></div>
      <p class="tiny muted">${TERR_INFO[TERRAIN[tid]][1]}. 적은 주변 성에서 원군을 보낼 수 있다.</p>
      ${srcs.map(s => { const p = plan[s.id], gs = avail(s);
        return `<div class="card" style="gap:6px"><div class="row between"><b>${s.n}에서</b><span class="small muted">병력 ${fmt(s.troops)} · ${travel(s.id,tid)}개월 거리</span></div>
          <div class="seg">${[0,.3,.5,.8].map(v=>`<button data-src="${s.id}" data-pct="${v}" aria-pressed="${p.pct===v}">${v?Math.round(v*100)+'%':'안 보냄'}</button>`).join('')}</div>
          ${p.pct ? `<div class="row wrap" style="gap:5px">${gs.length ? gs.map(g => { const k = p.gens.indexOf(g.id); return `<button class="ghost row" style="gap:5px;padding:3px 9px 3px 3px;${k>=0?'background:var(--ink);color:#f6eedc;border-color:var(--ink)':''}" data-gen="${g.id}" data-src="${s.id}">${pp(g,22)}${k===0?'대장 ':k>0?'부장 ':''}${esc(g.id===G.pid?'그대가 직접':g.n)} <span class="tiny" style="opacity:.7">용${SV(g.l)}</span></button>`; }).join('') : '<span class="small" style="color:var(--red)">이 성에 장수가 없다. 장수 없이 보내면 약하다.</span>'}</div>` : ''}
        </div>`; }).join('')}
      <div class="row between"><span class="lbl">군량</span><div class="seg" style="width:60%">${[3,6,9].map(v=>`<button data-food="${v}" aria-pressed="${food===v}">${v}개월</button>`).join('')}</div></div>
      <div class="card" style="background:#26201c0b"><div class="row between"><span>총병력 <b>${fmt(total)}</b>${used.length>1?' · <span class="chip up">합동</span>':''}</span><span class="chip ${tone}">${label}</span></div>
        <span class="small muted">${est && est.p ? `군량이 버티는 ${food}개월 안에 함락할 확률 · 평균 ${est.m.toFixed(1)}개월 · ` : vis ? `군량 ${food}개월 안에는 어렵다 · ` : '정찰하면 함락 확률을 볼 수 있다 · '}${arrive}개월 뒤 도착 · 군량 금 ${fmt(cost)} (보유 ${fmt(G.gold)}) · 행동력 1</span><span class="tiny muted">적 원군·계략·전술은 계산에 없다. 내응과 매복, 직접 지휘로 확률을 끌어올릴 수 있다.</span></div>
      <button class="btn fac" id="goWar" ${total>=500 && G.gold>=cost && G.ap>0 ? '' : 'disabled'}>출진</button><button class="btn2" data-close>닫기</button>`;
    box.querySelectorAll('[data-pct]').forEach(b => b.onclick = () => { const p = plan[b.dataset.src]; p.pct = +b.dataset.pct; if (p.pct && !p.gens.length){ const g = avail(city(b.dataset.src)).find(x => x.id!==G.pid) || avail(city(b.dataset.src))[0]; if (g) p.gens = [g.id]; } draw(); });
    box.querySelectorAll('[data-gen]').forEach(b => b.onclick = () => { const p = plan[b.dataset.src], id = b.dataset.gen, k = p.gens.indexOf(id); if (k>=0) p.gens.splice(k,1); else if (p.gens.length<3){ if (id===G.pid) p.gens.unshift(id); else p.gens.push(id); } draw(); });
    box.querySelectorAll('[data-food]').forEach(b => b.onclick = () => { food = +b.dataset.food; draw(); });
    box.querySelector('#goWar').onclick = () => { bg.remove(); G.panel = false; doAct('war', tid, srcs.map(s => ({ from:s.id, pct:plan[s.id].pct, gens:plan[s.id].gens })), food); };
    box.querySelectorAll('[data-close]').forEach(x => x.onclick = () => bg.remove());
  };
  draw();
}
function campaignSheet(tid){
  const t = city(tid), c = city(G.city), vis = visible(tid), dg = vis ? bestGen(tid, t.owner) : null;
  const pass = G.campaign && G.campaign.target===tid && G.campaign.until>=mi() && !G.campaign.used;
  const sup = pass ? Math.min(G.campaign.support, Math.max(0, c.troops-800)) : 0;
  const cands = peopleIn(G.city, G.pfac).filter(p => pass || bond(p.id)>=40);
  const maxD = pass ? G.campaign.deps : 1;
  let deps = cands.slice(0, maxD).map(p=>p.id), food = 6;
  const bg = sheet(''); const box = bg.querySelector('.sheet');
  const draw = () => {
    const total = G.troops + sup, cost = pass ? 0 : foodCost(total, food);
    const est = vis && total ? estimateCapture([{ troops:total, gens:[G.pid, ...deps] }], tid, pass ? Math.max(food,6) : food) : null;
    box.innerHTML = `<div class="row between"><h3>${t.n} 공략</h3><span class="chip gold">${TERR_INFO[TERRAIN[tid]][0]}</span></div>
      <div class="kv"><div><span>수비</span><b>${vis?fmt(t.troops):'?'}</b></div><div><span>성벽</span><b>${vis?t.wall:'?'}</b></div><div><span>수비 장수</span><b style="font-size:13px">${dg?esc(dg.n):vis?'없음':'?'}</b></div><div><span>거리</span><b>${travel(G.city,tid)}개월</b></div></div>
      ${pass ? `<div class="card" style="background:#fff6dd"><b>주공의 허가</b><span class="small">지원군 ${fmt(sup)} · 부장 ${maxD}명 · 군량 무상</span></div>`
        : `<div class="card"><span class="small">주공의 허가 없이 내 병력만으로 칠 수도 있다. 허가를 받으면 지원군 ${fmt(supportAmt())}과 부장 둘이 붙는다.</span><button class="btn2" id="req" ${G.ap>0?'':'disabled'}>주공께 지원 요청 (인망 ${Math.round(check('c', 55 - Math.round(G.trust/10))*100)}%)</button></div>`}
      <span class="lbl">부장 (최대 ${maxD}명${pass?'':' · 인연 40 이상'})</span>
      <div class="row wrap" style="gap:5px">${cands.length ? cands.map(p => `<button class="ghost row" style="gap:5px;padding:3px 9px 3px 3px;${deps.includes(p.id)?'background:var(--ink);color:#f6eedc;border-color:var(--ink)':''}" data-dep="${p.id}">${pp(p,22)}${esc(p.n)} <span class="tiny" style="opacity:.7">용${SV(p.l)}</span></button>`).join('') : '<span class="small muted">함께 갈 장수가 없다.</span>'}</div>
      ${pass ? '' : `<div class="row between"><span class="lbl">군량</span><div class="seg" style="width:60%">${[3,6,9].map(v=>`<button data-food="${v}" aria-pressed="${food===v}">${v}개월</button>`).join('')}</div></div>`}
      <div class="card" style="background:#26201c0b"><div class="row between"><span>총병력 <b>${fmt(total)}</b></span>${est ? `<span class="chip ${est.p>=.65?'up':est.p<.35?'down':''}">함락 ${Math.round(est.p*100)}%</span>` : '<span class="chip">정찰 필요</span>'}</div><span class="small muted">내 병력 ${fmt(G.troops)}${sup?` + 지원 ${fmt(sup)}`:''} · ${cost?`군량 금 ${fmt(cost)} · `:''}행동력 1</span></div>
      <button class="btn fac" id="go" ${total>=500 && G.gold>=cost && G.ap>0 ? '' : 'disabled'}>출진</button><button class="btn2" data-close>닫기</button>`;
    box.querySelectorAll('[data-dep]').forEach(b => b.onclick = () => { const id = b.dataset.dep, k = deps.indexOf(id); if (k>=0) deps.splice(k,1); else if (deps.length<maxD) deps.push(id); draw(); });
    box.querySelectorAll('[data-food]').forEach(b => b.onclick = () => { food = +b.dataset.food; draw(); });
    const rq = box.querySelector('#req'); if (rq) rq.onclick = () => { bg.remove(); doAct('requestSupport', tid); };
    box.querySelector('#go').onclick = () => { bg.remove(); G.panel = false; doAct('campaign', tid, deps, food); };
    box.querySelectorAll('[data-close]').forEach(x => x.onclick = () => bg.remove());
  };
  draw();
}
function openDivorce(spId){
  const sp = spList().find(x => x.id===spId); if (!sp) return;
  const mine = G.kids.filter(k => !k.dead && !k.out && (k.mom||spList()[0].id)===sp.id);
  const bg = sheet(`<h3>${esc(sp.n)} 이혼</h3><p class="small muted">이혼하면 ${J(sp.n,'이')} 떠난다. 그 사이의 자식 ${mine.length}명은 각자 아버지를 따를지 어머니를 따를지 스스로 정한다. ${sp.from ? '처가와의 관계는 크게 틀어지고 동맹도 깨진다.' : '명문가의 체면에 흠이 간다.'}</p>
    <div class="acts"><button class="btn2" id="dvOk" ${G.ap>0?'':'disabled'}>이혼한다</button></div><button class="btn2" data-close>닫기</button>`);
  const ok = bg.querySelector('#dvOk'); if (ok) ok.onclick = () => { bg.remove(); doAct('divorce', spId); };
}
function openKidMarry(kid){
  const k = G.kids.find(x => x.id===kid); if (!k) return;
  const facs = G.role==='ruler' || G.pfac ? aliveFacs().filter(f => f.id!==G.pfac) : [];
  const offs = G.pfac ? npcs().filter(p => p.fac===G.pfac && !p.inlaw && bond(p.id)>=25).sort((a,b) => bond(b.id)-bond(a.id)).slice(0, 6) : [];
  const bg = sheet(`<h3>${esc(k.n)}의 혼인</h3><p class="small muted">혼인으로 맺은 가문과는 관계가 굳어진다. 혼인한 자식은 후계 후보에서 빠진다.</p>
    ${facs.length ? `<span class="lbl">다른 세력과 (동맹 4년 · 금 200)</span><div class="acts">${facs.map(f => actBtn(`${esc(person(f.ruler).n)}의 가문`, facName(f.id), `data-mk="fac:${f.id}"`, G.ap>0 && G.gold>=200)).join('')}</div>` : ''}
    ${offs.length ? `<span class="lbl">우리 장수의 가문과 (충성 굳힘)</span><div class="acts">${offs.map(p => actBtn(`${esc(p.n)}의 가문`, `인연 ${bond(p.id)}`, `data-mk="p:${p.id}"`, G.ap>0)).join('')}</div>` : ''}
    <button class="btn2" data-close>닫기</button>`);
  bg.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => { bg.remove(); doAct('marryKid', kid, b.dataset.mk); });
}
function dirCardHtml(d, offerIdx){
  const D = DIRS[d.k], C = DCAT[D.cat], off = offerIdx!=null, b = off ? null : dirBar(d), pct = b ? Math.round(clamp(b[0]/Math.max(1, b[1]), 0, 1)*100) : 0, A = D.act, left = off ? D.mo : Math.max(0, d.until - mi());
  const who = d.by && person(d.by) ? `<span class="dq-by">${pp(person(d.by), 26)}</span>` : '';
  const actB = !off && A ? `<button class="btn fac dq-go" data-ddo="${d.id}" ${G.phase!=='act' || G.ap < (A.ap||0) || (A.gold && G.gold < A.gold) ? 'disabled' : ''}>${A.t}<small>${[A.ap ? '행동력 ' + A.ap : '', A.gold ? '금 ' + A.gold : '', A.st ? ST[A.st] + ' 판정 ' + Math.round(check(A.st, A.df)*100) + '%' : ''].filter(Boolean).join(' · ')}</small></button>` : '';
  return `<div class="dq" style="--dc:${C[1]}"><div class="dq-h">${who}<span class="dq-cat">${C[0]}</span><b>${esc(d.by ? d.pn + ' · ' + D.n : D.n)}</b><span class="dq-t">${left}개월</span></div>
    <p class="dq-x">${esc(JF(D.txt(d)))}</p>
    ${b ? `<div class="dq-bar"><i style="width:${pct}%"></i></div><div class="dq-f"><span>${D.keep ? '버티는 중' : `${fmt(b[0])} / ${fmt(b[1])}`}</span><span class="dq-r">${dirRewardTxt(d)}</span></div>` : `<div class="dq-f"><span class="dq-r">${dirRewardTxt(d)}</span>${off ? `<button class="ghost" data-dtake="${offerIdx}" ${dirsOf(0).length >= DIR_MAX ? 'disabled' : ''}>받든다</button>` : ''}</div>`}
    ${actB}${!off ? `<button class="dq-drop" data-ddrop="${d.id}">${d.by ? '못 하겠다고 전한다' : '물린다 (신뢰 -3)'}</button>` : ''}</div>`;
}
function openDirs(){
  const m = G.mission, L = lordOf(), act = dirsOf(0), asks = dirsOf(1), offers = G.dirOffer||[], a = G.aim, P = G.path ? PATHS[G.path] : null, lv = pathLv();
  const mis = m ? (() => { const pr = missionProg(), done = m.t==='capture' || m.t==='defend'; return `<div class="dq main" style="--dc:#b8862b"><div class="dq-h"><span class="dq-cat">주공의 명</span><b>${esc(L ? L.n : '')}</b><span class="dq-t">${m.months}개월</span></div><p class="dq-x">${esc(JF(missionText(m)))}</p>${done ? `<div class="dq-f"><span>${m.t==='defend' ? '기한까지 지키면 완수' : pr ? '완료' : '아직'}</span><span class="dq-r">승진 · 금 +200 · 신뢰 +10</span></div>` : `<div class="dq-bar"><i style="width:${Math.round(clamp(pr/Math.max(1, m.goal), 0, 1)*100)}%"></i></div><div class="dq-f"><span>${fmt(Math.max(0, pr))} / ${fmt(m.goal)}</span><span class="dq-r">승진 · 금 +200 · 신뢰 +10</span></div>`}</div>`; })() : '';
  const aimH = a && AIMS[a.k] ? (() => { const b = aimBar(a); return `<div class="dq" style="--dc:#3d6f8f"><div class="dq-h"><span class="dq-cat">내 뜻</span><b>${AIMS[a.k].n}</b></div><p class="dq-x">${AIMS[a.k].d}</p><div class="dq-bar"><i style="width:${Math.round(clamp(b[0]/b[1], 0, 1)*100)}%"></i></div><div class="dq-f"><span>${Math.min(b[0], b[1])} / ${b[1]}</span><span class="dq-r">금 +300 · ${ST[AIMS[a.k].st]} +2</span></div></div>`; })()
    : `<p class="small muted">스스로 세우는 긴 목표. 이루면 금 300과 능력 +2를 얻는다.</p><div class="dq-aims">${Object.entries(AIMS).filter(([k, A]) => !(A.can && !A.can()) && !(G.aimDone||[]).includes(k)).map(([k, A]) => `<button class="ghost" data-aim="${k}"><b>${A.n}</b><small>${A.d} · ${ST[A.st]} +2</small></button>`).join('')}</div>`;
  const pathH = P ? `<div class="dq" style="--dc:${DCAT[P.cat][1]}"><div class="dq-h"><span class="dq-cat">${P.n}</span><b>${P.t[lv-1]}</b><span class="dq-t">${lv} / 3단</span></div><p class="dq-x">${P.perk[lv-1]}</p>${lv < 3 ? `<div class="dq-bar"><i style="width:${Math.round(clamp(((G.pathXp||0) - PATH_XP[lv-1])/(PATH_XP[lv] - PATH_XP[lv-1]), 0, 1)*100)}%"></i></div><div class="dq-f"><span>다음: ${P.t[lv]}</span><span class="dq-r">지침을 완수하면 오른다 (${DCAT[P.cat][0]} 지침은 두 배)</span></div>` : ''}</div>`
    : `<p class="small muted">${G.rank >= 1 ? '아직 길을 정하지 않았다.' : '첫 승진 때 무관·문관·책사 가운데 한 길을 고른다.'}</p>${G.rank >= 1 ? `<div class="dq-aims">${Object.entries(PATHS).map(([k, X]) => `<button class="ghost" data-path="${k}"><b>${X.n}</b><small>${X.perk[0]}</small></button>`).join('')}</div>` : ''}`;
  const bg = sheet(`<h3>지침</h3><p class="small muted">주공의 명은 승진이 걸린 큰일, 이달의 지침은 골라서 받는 일(한 번에 ${DIR_MAX}개까지)이다.</p>
    ${mis}
    <div class="dq-sec"><b>맡은 지침</b><span>${act.length} / ${DIR_MAX}</span></div>${act.length ? act.map(d => dirCardHtml(d)).join('') : '<p class="small muted">맡은 지침이 없다. 아래에서 골라 받들 수 있다.</p>'}
    ${asks.length ? `<div class="dq-sec"><b>동료의 부탁</b></div>${asks.map(d => dirCardHtml(d)).join('')}` : ''}
    <div class="dq-sec"><b>주공이 내놓은 일</b><span>${offers.length ? '두 달마다 바뀐다' : ''}</span></div>${offers.length ? offers.map((d, i) => dirCardHtml(d, i)).join('') : '<p class="small muted">지금은 내려온 일이 없다. 다음 달을 기다리자.</p>'}
    <div class="dq-sec"><b>내 뜻</b></div>${aimH}
    <div class="dq-sec"><b>벼슬길</b></div>${pathH}
    <button class="btn2" data-close>닫기</button>`);
  const re = () => { bg.remove(); save(); render(); openDirs(); };
  bg.querySelectorAll('[data-dtake]').forEach(b => b.onclick = () => { if (dirTake(+b.dataset.dtake)) Snd.sfx('tap'); re(); });
  bg.querySelectorAll('[data-ddo]').forEach(b => b.onclick = () => { dirDo(b.dataset.ddo); re(); });
  bg.querySelectorAll('[data-ddrop]').forEach(b => b.onclick = () => { const d = (G.dirs||[]).find(x => x.id===b.dataset.ddrop); if (d) dirFinish(d, false, true); re(); });
  bg.querySelectorAll('[data-aim]').forEach(b => b.onclick = () => { aimSet(b.dataset.aim); re(); });
  bg.querySelectorAll('[data-path]').forEach(b => b.onclick = () => { toast(CN.path(b.dataset.path)); re(); });
}
/* 2026-12-06 대장간: 금으로 일반 장비. 칸마다 가장 좋은 것을 자동 장착 */
function openForge(){
    const m = me(), E = Armory.eq(m), cur = sl => E[sl] && GEAR[E[sl]] ? `${GEAR[E[sl]][0]} (${Armory.fx(E[sl])})` : '없음';
    const bg = sheet(`<h3>대장간</h3><p class="small muted">지금 장착 · 무기 ${esc(cur('weapon'))} · 말 ${esc(cur('horse'))} · 병법서 ${esc(cur('book'))}<br>이름난 보물은 일기토에서 이기거나 적장을 쓰러뜨려 빼앗는다. 칸마다 가장 좋은 것을 저절로 낀다. 무기는 실시간 전투에서 내 장수 공격, 말은 이동 속도, 병법서는 군사 사기·공격을 올린다.</p><div class="acts">${Object.entries(GEAR_FORGE).map(([k, F]) => actBtn(F[0], Armory.owns(m, k) ? '이미 가짐' : `금 ${F[3]} · ${Armory.fx(k)}`, `data-fg="${k}"`, !Armory.owns(m, k) && G.gold >= F[3] && G.ap > 0)).join('')}</div><button class="btn2" data-close>닫기</button>`);
    bg.querySelectorAll('[data-fg]').forEach(b => b.onclick = () => { bg.remove(); doAct('forge', b.dataset.fg); });
}
const SHEET_FN = { forge: openForge };
function openSheet(kind, arg){
  if (kind==='facinfo') return openFacInfo(arg);
  if (kind==='dirs') return openDirs();
  if (kind==='policy') return openPolicy();
  if (kind==='kidmarry') return openKidMarry(arg);
  if (kind==='divorce') return openDivorce(arg);
  if (kind==='war') return warSheet(arg);
  if (kind==='campaign') return campaignSheet(arg);
  if (SHEET_FN[kind]) return SHEET_FN[kind](arg);
  if (kind==='study'){
    const bg = sheet(`<h3>무엇을 수련할까</h3><p class="small muted">모든 장수와 같은 100점 척도다. 50은 보통 장수, 80은 이름난 장수, 90 이상은 천하에 손꼽히는 수준. 낮을수록 빨리 오르고 높을수록 더디다.</p><div class="acts">${['m','l','i','g','c'].map(s=>actBtn(ST[s],`현재 ${Math.round(me()[s] ?? me().i)}`,`data-s="${s}"`,true)).join('')}</div><button class="btn2" data-close>닫기</button>`);
    bg.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { bg.remove(); doAct('study', b.dataset.s); });
  } else if (kind==='audience'){
    const opts = [['report','공을 아뢴다',`인망 ${Math.round(check('c',55)*100)}%`],['troops','증원을 청한다',`인망 ${Math.round(check('c',62)*100)}%`],['advise','간언한다',`지략 ${Math.round(check('i',65)*100)}%`]];
    const bg = sheet(`<h3>주공 ${esc(lordName())}을(를) 뵙다</h3><div class="choices">${opts.map(([k,t,p])=>`<button class="choice" data-k="${k}"><span>${t}</span><span class="p">${p}</span></button>`).join('')}</div><p class="tiny muted">성 공략 허가는 적 성을 눌러 출진 화면에서 요청한다.</p><button class="btn2" data-close>닫기</button>`);
    bg.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { bg.remove(); doAct('audience', b.dataset.k); });
  } else if (kind==='raise'){
    const t = city(arg), dg = bestGen(arg, t.owner);
    const bg = sheet(`<h3>${t.n} 거병</h3><p class="small">수비: ${esc(facName(t.owner))} · 병력 ${fmt(t.troops)} · ${dg?`수비 장수 ${esc(dg.n)}`:'장수 없음'}</p><p>그대의 의병 <b>${fmt(G.troops)}</b> · 훈련 ${G.train}. 이기면 그 성의 주인이 된다.</p><button class="btn fac" id="go">거병한다</button><button class="btn2" data-close>닫기</button>`);
    bg.querySelector('#go').onclick = () => { bg.remove(); G.panel = false; doAct('raise', arg); };
  } else if (kind==='plot'){
    const c = city(arg), dg = bestGen(arg, c.owner), vis = visible(arg);
    const opts = [['rumor','유언비어','적 병력 10% 이탈, 사기 저하',0],['arson','화계','적 병력 15%, 성벽 -15',80],['inside','내응','3개월 안에 치면 적 사기 -30',120]];
    const gens = vis ? peopleIn(arg, c.owner).filter(p => !aliveFacs().some(f=>f.ruler===p.id)) : [];
    const bg = sheet(`<h3>${c.n}에 계략</h3><p class="small muted">상대 ${dg?`${esc(dg.n)} (지략 ${SV(dg.i)})`:'수비대장 (지략 40)'} · 그대의 지략 ${SV(me().i)} · 행동력 1</p>
      <div class="choices">${opts.map(([k,n,d,g])=>{ const p = Math.round(plotChance(k, arg)*100); return `<button class="choice" data-plot="${k}" ${G.gold>=g?'':'disabled'}><span><b>${n}</b>${g?` · 금 ${g}`:''}<br><span class="small muted">${d}</span></span><span class="p ${p>=60?'hi':p<40?'lo':''}">${p}%</span></button>`; }).join('')}</div>
      <span class="lbl">이간 · 금 80 · 적장을 빼내 온다 (인연 30 이상이면 우리 편으로)</span>
      ${gens.map(p=>`<div class="prow">${pp(p,32)}<span class="nm">${esc(p.n)}</span><span class="mini">인연 ${bond(p.id)}</span><button class="ghost" data-dis="${p.id}" ${G.gold>=80?'':'disabled'}>이간 ${Math.round(plotChance('discord', arg, p.id)*100)}%</button></div>`).join('') || `<p class="small muted">${vis?'빼낼 만한 장수가 없다.':'정찰해야 성 안의 장수를 알 수 있다.'}</p>`}
      <span class="lbl">회유 · 금 250 · 성을 맡은 장수가 성째로 넘어온다</span>
      ${(() => { const t = vis ? cedeTarget(arg) : null, cd = ((G.cedeCd||{})[arg]||0) > mi() || (G.cedeAll||0) > mi(); return t ? `<div class="prow">${pp(t,32)}<span class="nm">${esc(t.n)}${c.gov===t.id ? ' <span class="badge">태수</span>' : ''}</span><span class="mini">인연 ${bond(t.id)}</span><button class="ghost" data-cede="1" ${G.gold>=250 && !cd ? '' : 'disabled'}>${cd ? '때를 기다림' : `회유 ${Math.round(cedeChance(arg)*100)}%`}</button></div><p class="tiny muted" style="margin:2px 0 0">내 인덕·지략, 그 장수와의 인연이 높고 충성이 낮을수록 통한다. 우리가 강하고, 그 성이 전선에서 밀리거나 굶주리면 더 잘 통한다. 적의 도읍과 군주의 핏줄에게는 통하지 않는다.</p>` : `<p class="small muted">${vis ? '적의 군주가 이 성에 있거나, 꾈 만한 장수가 없다.' : '정찰해야 성을 맡은 장수를 알 수 있다.'}</p>`; })()}
      <button class="btn2" data-close>닫기</button>`);
    { const cb = bg.querySelector('[data-cede]'); if (cb) cb.onclick = () => { bg.remove(); doAct('plot', 'cede', arg); }; }
    bg.querySelectorAll('[data-plot]').forEach(b => b.onclick = () => { bg.remove(); doAct('plot', b.dataset.plot, arg); });
    bg.querySelectorAll('[data-dis]').forEach(b => b.onclick = () => { bg.remove(); doAct('plot', 'discord', arg, b.dataset.dis); });
  } else if (kind==='assign'){
    const c = city(arg), gens = npcs().filter(p => p.fac===G.pfac && !p.army && p.city!==arg).sort((a,b)=>(b.m+b.l)-(a.m+a.l));
    const bg = sheet(`<h3>${c.n}에 장수 배치</h3><p class="small muted">행동력이 들지 않는다. 성에 있는 장수가 출진을 지휘하고 수비를 맡는다.</p>
      ${gens.length > 3 ? sortBarHtml('assign', ['tot','m','l','i','g','c','loy'], true) : ''}<div data-slist="assign">${gens.map(p=>`<div class="prow" ${srowAttrs(p)}>${pp(p,34)}<span class="nm">${esc(p.n)}</span><span class="mini">무${SV(p.m)} 지${SV(p.i)} 용${SV(p.l)} 정${SV(p.g||p.i)} · ${aptLine(p)}<br>지금 ${esc(city(p.city).n)}${city(p.city).gov===p.id?' 태수':''}</span><button class="ghost" data-to="${p.id}">이리로</button></div>`).join('') || '<p class="small muted">보낼 장수가 없다.</p>'}</div>
      <button class="btn2" data-close>닫기</button>`);
    sortWire(bg);
    bg.querySelectorAll('[data-to]').forEach(b => b.onclick = () => { doAct('assign', b.dataset.to, arg); b.closest('.prow').remove(); });
  } else if (kind==='appoint'){
    const c = city(arg), gens = peopleIn(arg, G.pfac).sort((a,b)=>(b.i+b.l)-(a.i+a.l));
    const bg = sheet(`<h3>${c.n} 태수 임명</h3><p class="small muted">태수는 달마다 용병에 따라 병력을, 정무에 따라 개발도를 늘린다.</p>
      ${gens.map(p=>`<div class="prow">${pp(p,34)}<span class="nm">${esc(p.n)}</span><span class="mini">지${SV(p.i)} 용${SV(p.l)}</span>${c.gov===p.id?'<span class="badge">현재 태수</span>':`<button class="ghost" data-gov="${p.id}">임명</button>`}</div>`).join('')}
      <button class="btn2" data-close>닫기</button>`);
    bg.querySelectorAll('[data-gov]').forEach(b => b.onclick = () => { bg.remove(); doAct('appoint', b.dataset.gov); });
  } else if (kind==='court'){
    if (G.role!=='ruler') return; const C = court(); courtClean();
    const slot = (k, i, id) => { const p = courtP(id); return `<button class="cslot ${p ? 'on' : ''}" data-cs="${k}" data-ci="${i}">${p ? pp(p, 40) : '<span class="cempty">+</span>'}<span class="grow"><b>${k==='elite' ? esc(C.eName) : OFFICES[k][0]}</b><small>${p ? `${esc(p.n)} · ${ST[OFFICES[k][2]]} ${SV(OFFICES[k][2]==='g' ? (p.g||p.i) : p[OFFICES[k][2]])}` : '비어 있음 · 눌러서 임명'}</small></span>${p ? `<span class="cx" data-co="${k}" data-ci="${i}">해임</span>` : ''}</button>`; };
    const fs = frontsOf(G.pfac);
    const frSel = (i) => { const id = C.gunS[i]; if (!courtP(id)) return ''; return `<div class="chips" style="margin:2px 0 8px 48px">${fs.map(F => `<button class="ghost ${C.fr[id]===F.id ? 'on' : ''}" data-cf="${id}" data-fid="${F.id}" aria-pressed="${C.fr[id]===F.id}">${esc(F.name)}</button>`).join('') || '<span class="tiny muted">맡길 전선이 없다</span>'}</div>`; };
    const bg = sheet(`<div class="cu-head"><h3>조정 · 관직</h3><button class="icon" data-close aria-label="닫기">✕</button></div>
      <p class="tiny muted">관직을 주면 충성 +8. 한 사람은 한 자리만. 친위는 최대 5명.</p>
      <span class="lbl">군략</span>${slot('gun', 0, C.gun)}
      <button class="mrow" id="cAuto" role="switch" aria-checked="${!!G.frAuto}"><span class="grow"><b>대군사에게 전선을 맡긴다</b><small>${courtP(C.gun) ? '지략에 따라 공세·수비·배치를 정한다' : '대군사가 없으면 아무나 대충 정한다'}</small></span><span class="tgl ${G.frAuto ? 'on' : ''}"><i></i></span></button>
      ${slot('gunS', 0, C.gunS[0])}${frSel(0)}${slot('gunS', 1, C.gunS[1])}${frSel(1)}
      <p class="tiny muted">${OFFICES.gun[1]} ${OFFICES.gunS[1]}</p>
      <span class="lbl">내정</span>${slot('sang', 0, C.sang)}${slot('sangS', 0, C.sangS[0])}${slot('sangS', 1, C.sangS[1])}
      <p class="tiny muted">${OFFICES.sang[1]} ${OFFICES.sangS[1]} 지금 세금 ×${courtIncMul().toFixed(2)}</p>
      <span class="lbl">직속 친위군</span><div class="row" style="gap:6px"><input id="eName" maxlength="8" value="${esc(C.eName)}" style="flex:1;min-height:40px;border:1px solid var(--line);border-radius:8px;padding:0 10px;font:inherit;background:var(--paper2)"><button class="ghost" id="eSave">이름 정하기</button></div>
      ${C.elite.map((id, i) => slot('elite', i, id)).join('')}${C.elite.length < 5 ? slot('elite', C.elite.length, null) : ''}
      <p class="tiny muted">${OFFICES.elite[1]}</p>
      <button class="btn2" data-close>닫기</button>`);
    bg.querySelectorAll('[data-cs]').forEach(b => b.onclick = e => { if (e.target.closest('[data-co]')) return; bg.remove(); openSheet('courtPick', b.dataset.cs + ':' + b.dataset.ci); });
    bg.querySelectorAll('[data-co]').forEach(b => b.onclick = e => { e.stopPropagation(); doAct('courtOff', b.dataset.co, b.dataset.ci); bg.remove(); openSheet('court'); });
    bg.querySelectorAll('[data-cf]').forEach(b => b.onclick = () => { const C2 = court(); C2.fr[b.dataset.cf] = C2.fr[b.dataset.cf]===b.dataset.fid ? undefined : b.dataset.fid; if (!C2.fr[b.dataset.cf]) delete C2.fr[b.dataset.cf]; for (const [k, v] of Object.entries(C2.fr)) if (k!==b.dataset.cf && v===b.dataset.fid) delete C2.fr[k]; save(); bg.remove(); openSheet('court'); });
    bg.querySelector('#cAuto').onclick = () => { G.frAuto = !G.frAuto; save(); bg.remove(); openSheet('court'); render(); };
    bg.querySelector('#eSave').onclick = () => { const v = (bg.querySelector('#eName').value || '').trim().slice(0, 8); if (v){ court().eName = v; save(); toast(`직속 친위군의 이름을 「${v}」(으)로 정했다.`, [['친위군', true]]); } bg.remove(); openSheet('court'); render(); };
  } else if (kind==='courtPick'){
    const [k, i] = String(arg).split(':'), stat = OFFICES[k][2], C = court();
    const val = p => stat==='i' ? SV(p.i)*2 + SV(p.l)*.3 : stat==='g' ? SV(p.g||p.i)*2 + SV(p.i)*.3 : SV(p.m)*1.5 + SV(p.l);
    const pool = npcs().filter(p => p.fac===G.pfac && active(p)).sort((a,b) => val(b) - val(a));
    const bg = sheet(`<div class="cu-head"><h3>${k==='elite' ? esc(C.eName) : OFFICES[k][0]} 임명</h3><button class="icon" data-close aria-label="닫기">✕</button></div><p class="tiny muted">${OFFICES[k][1]}</p>
      ${sortBarHtml('court', ['tot','m','l','i','g','c','loy'], false)}<div data-slist="court">${pool.map(p => `<div class="prow" ${srowAttrs(p)}>${pp(p,34)}<span class="nm">${esc(p.n)}<br><small class="tiny muted">${NRANKS[rkOf(p)]}${officeOf(p.id) ? ' · ' + officeOf(p.id) : ''}</small></span><span class="mini">무${SV(p.m)} 용${SV(p.l)} 지${SV(p.i)} 정${SV(p.g||p.i)}</span><button class="ghost" data-pk="${p.id}">임명</button></div>`).join('')}</div>`);
    const pr = prefs(); pr.srt = pr.srt || {}; pr.srt.court = stat==='i' ? 'i' : stat==='g' ? 'g' : 'm'; sortWire(bg);
    bg.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { bg.remove(); doAct('courtSet', k, i, b.dataset.pk); openSheet('court'); });
  } else if (kind==='aidReq'){
    const tg = mostThreatened(), al = aliveFacs().filter(f => f.id!==G.pfac && allied(G.pfac, f.id) && citiesOf(f.id).length);
    const bg = sheet(`<h3>동맹에 원군 청하기</h3><p class="small muted">${tg ? `가장 위태로운 성: <b>${tg.n}</b> (병력 ${fmt(tg.troops)}${etaLine(tg) ? ' · ' + etaLine(tg) : ''})` : '지금 위태로운 성이 없다.'}<br>행동력 1 · 금 150. 동맹이 제 앞가림에 바쁘면 거절할 수 있다. 같은 동맹에는 석 달에 한 번.</p>
      ${al.map(f => { const src = tg && allyAidSrc(f.id, tg), cd = (G.flags['aid_' + f.id]||0) > mi();
        return `<div class="prow"><span class="nm">${esc(facName(f.id))}</span><span class="mini">${src ? `${src.n}에서 약 ${fmt(Math.round(src.troops*.3/100)*100)} · ${travel(src.id, tg.id)}개월` : '보낼 병력 없음'}${cd ? ' · 대기 중' : ''}</span><button class="ghost" data-af="${f.id}" ${src && !cd && G.ap>0 && G.gold>=150 ? '' : 'disabled'}>요청</button></div>`; }).join('')}
      <button class="btn2" data-close>닫기</button>`);
    bg.querySelectorAll('[data-af]').forEach(b => b.onclick = () => { bg.remove(); doAct('askAid', b.dataset.af); });
  } else if (kind==='works'){
    const c = city(arg), ap = G.ap > 0;
    const row = k => { const W = WORKS[k], why = workWhyNot(c, k), cost = W.cost(c), done = hasW(c, k), on = c.work && c.work.k===k;
      return `<button class="mrow" data-bw="${k}" ${!why && ap && G.gold >= cost ? '' : 'disabled'}><span class="mg" style="--c:#a8822a">${W.gl}</span><span class="grow"><b>${W.n} ${done ? '<span class="chip up">완공</span>' : on ? `<span class="chip">공사 중 · ${Math.max(0, c.work.at - mi())}달</span>` : ''}</b><small>${W.d}<br>공사 ${W.mo}달 · ${W.up ? `유지비 월 ${W.up}` : '유지비 없음'}${why && !done && !on ? ` · <b style="color:#a33">${why}</b>` : ''}</small></span><b class="pv">${done || on ? '—' : fmt(cost)}</b></button>`; };
    const bg = sheet(`<h3>${c.n} · 대형 사업</h3><p class="small muted">성마다 한 번에 하나씩 짓는다. 시작할 때 금을 모두 내고 행동력 1을 쓴다. 지은 시설은 성에 남아, 성을 빼앗기면 적의 것이 된다. 가진 금 <b>${fmt(G.gold)}</b>${ap ? '' : ' · 이번 달 행동력이 없다'}</p><div class="mlist">${Object.keys(WORKS).map(row).join('')}</div><button class="btn2" data-close>닫기</button>`);
    bg.querySelectorAll('[data-bw]').forEach(b => b.onclick = () => { bg.remove(); doAct('build', arg, b.dataset.bw); });
  } else if (kind==='transport'){
    const c = city(arg), srcs = c.adj.map(city).filter(o => o.owner===G.pfac && o.troops>=1000);
    const far = citiesOf(G.pfac).filter(o => o.id!==c.id && !c.adj.includes(o.id) && o.troops>=1500 && !besieged(o.id)).sort((a,b) => travel(a.id, c.id) - travel(b.id, c.id)).slice(0, 6);
    const bg = sheet(`<h3>${J(c.n,'으로')} 원군 보내기</h3><p class="small muted">${etaLine(c) || ''}</p>
      <span class="lbl">이웃 성 · 바로 도착 · 행동력 1</span>${srcs.map(o=>`<div class="prow"><span class="nm">${o.n}</span><span class="mini">병력 ${fmt(o.troops)}</span>${[.3,.5,.8].map(p=>`<button class="ghost" data-src="${o.id}" data-p="${p}">${Math.round(p*100)}%</button>`).join('')}</div>`).join('') || '<p class="small muted">이웃한 우리 성이 없다.</p>'}
      <span class="lbl">먼 성 · 행군해서 간다 · 행동력 1</span>${far.map(o=>`<div class="prow"><span class="nm">${o.n}</span><span class="mini">병력 ${fmt(o.troops)} · ${travel(o.id, c.id)}개월</span>${[.3,.5].map(p=>`<button class="ghost" data-far="${o.id}" data-p="${p}">${Math.round(p*100)}%</button>`).join('')}</div>`).join('') || '<p class="small muted">보낼 수 있는 먼 성이 없다.</p>'}
      <button class="btn2" data-close>닫기</button>`);
    bg.querySelectorAll('[data-far]').forEach(b => b.onclick = () => { bg.remove(); doAct('sendAid', arg, b.dataset.far, b.dataset.p); });
    bg.querySelectorAll('[data-src]').forEach(b => b.onclick = () => { bg.remove(); doAct('transport', arg, b.dataset.src, b.dataset.p); });
  } else if (kind==='abdicate'){
    const cands = npcs().filter(p => p.fac===G.pfac && active(p)).sort((a,b) => (b.fam?1000:0)+(b.m+b.i+b.l+b.c) - ((a.fam?1000:0)+(a.m+a.i+a.l+a.c))).slice(0,6);
    const bg = sheet(`<h3>하야 · 나라를 넘긴다</h3><p class="small">뒤를 이을 사람을 고른다. 나라는 그 사람이 다스리고, 그대는 원로로 남아 보좌하거나 재야로 떠날 수 있다. 군자금의 7할은 나라에 남긴다.</p>
      ${cands.length ? cands.map(p => `<div class="prow"><span class="nm">${esc(p.n)}${p.fam?' <span class="badge">자식</span>':''}</span><span class="mini">무${SV(p.m)} 지${SV(p.i)} 용${SV(p.l)} 정${SV(p.g||p.i)} 인${SV(p.c)}</span><button class="ghost" data-ab="${p.id}">고른다</button></div>`).join('') : '<p class="small muted">넘길 장수가 없다.</p>'}
      <button class="btn2" data-close>닫기</button>`);
    bg.querySelectorAll('[data-ab]').forEach(b => b.onclick = () => { bg.remove(); const p = person(b.dataset.ab);
      const b2 = sheet(`<h3>${esc(p.n)}에게 넘긴다</h3><p class="small">원로로 남으면 높은 계급의 장수로 새 군주를 섬기며 전쟁에 계속 나설 수 있다. 재야로 떠나면 어디든 떠돌다 다른 군주를 찾거나 다시 일어설 수 있다.</p>
        <button class="btn fac" id="abStay">원로로 남는다</button><button class="btn2" id="abLeave">재야로 떠난다</button><button class="btn2" data-close>취소</button>`);
      b2.querySelector('#abStay').onclick = () => { b2.remove(); doAct('abdicate', p.id, 'stay'); };
      b2.querySelector('#abLeave').onclick = () => { b2.remove(); doAct('abdicate', p.id, 'leave'); }; });
  } else if (kind==='resign'){
    const fl = npcs().filter(p => p.fac===G.pfac && p.city===G.city && !p.army && !p.gov && (isSworn(p.id) || bond(p.id)>=75 || p.fam));
    const bg = sheet(`<h3>하야</h3><p class="small">${esc(person(fac(G.pfac).ruler).n)}의 곁을 떠나 재야가 된다. 계급과 관직은 사라지고, 사병은 1,000명까지만 데려간다. 재야가 되면 어느 나라 땅이든 이동할 수 있고, 마음에 드는 군주를 찾아가 다시 출사할 수 있다.</p>
      <p class="small muted">옛 주군과의 인연 -15, 2년 동안은 옛 주군이 다시 받아주지 않는다.${fl.length ? ` 함께 떠날 수 있는 이: ${fl.map(p=>esc(p.n)).join(', ')} (의형제·자식·인연 75 이상, 새 주군에게 함께 출사)` : ''}</p>
      <button class="btn fac" id="go">하야한다</button><button class="btn2" data-close>닫기</button>`);
    bg.querySelector('#go').onclick = () => { bg.remove(); doAct('resign'); };
  } else if (kind==='defect'){
    const bg = sheet(`<h3>${esc(facName(arg))}(으)로 망명</h3><p class="small">성공 확률 인망 ${Math.round(check('c',50)*100)}%. 성공하면 계급이 한 단계 내려가고, 인연 70 이상인 같은 성의 동료가 따라올 수 있다.</p><button class="btn fac" id="go">망명한다</button><button class="btn2" data-close>닫기</button>`);
    bg.querySelector('#go').onclick = () => { bg.remove(); doAct('defect', arg); };
  } else if (kind==='indep'){
    const n = npcs().filter(p => p.fac===G.pfac && (isSworn(p.id)||bond(p.id)>=60)).length;
    const bg = sheet(`<h3>${city(G.gov).n}에서 독립</h3><p class="small">이 성과 그대의 병력으로 새 세력을 세운다. 인연 60 이상인 동료 ${n}명 중 일부가 따라올 수 있다. 옛 주군과는 적이 된다.</p><button class="btn fac" id="go">독립을 선언한다</button><button class="btn2" data-close>닫기</button>`);
    bg.querySelector('#go').onclick = () => { bg.remove(); doAct('independence'); };
  } else if (kind==='person'){
    const p = person(arg), isMe = arg===G.pid, sameFac = G.pfac && p.fac===G.pfac;
    const canTalk = !isMe && !p.army && !p.cell && (sameFac || p.city===G.city) && G.phase==='act';
    const modes = [['drink','술자리','c'],['talk','담론','i'],['spar','무예 겨루기','m'],['gift','선물 (금 60)',null]];
    let body = `<div class="row">${pp(p,84,'sq')}<div><h2 style="font-size:24px">${esc(p.n)}</h2><div class="small muted">${ageOf(p)}세 · ${p.tr} (${TRAITS[p.tr]})<br>${p.fac==='free'?'재야':esc(facName(p.fac))} · ${p.army?'원정 중':esc(city(p.city).n)}</div></div></div>
      ${statBars(p)}${(p.gear||[]).length ? `<div class="gears">${p.gear.map(n => { const gid = GEAR_ID[n], ic = GICON.includes(gid) ? gid : GEAR[gid] && GEAR[gid][1]==='book' ? 'book' : null; return `<span class="gear">${ic ? `<img loading="lazy" decoding="async" src="art/g_${ic}.webp" alt="">` : ''}<b>${esc(n)}</b></span>`; }).join('')}</div>` : ''}<p class="tiny muted" style="margin:2px 0 0">${({do:'대도',mo:'창·모',geuk:'극',geom:'검',gung:'활',pyeon:'편·추'})[p.wtype||'geom']}${(p.tr2||[]).length?' · 특성 '+p.tr2.map(t=>({ilgi:'일기당천',gima:'기마술',sujeon:'수전',gung:'궁술',hwagye:'화계',gangye:'간계',ganpa:'간파',susung:'수성',gongsung:'공성',sinsok:'신속',chise:'치세',dukmang:'덕망',yongmaeng:'용맹',chungjeol:'충절',yamang:'야망',jangsu:'강건'})[t]).join('·'):''}</p>
      <p class="small">병종 적성 <b>${aptLine(p)}</b> (기병·창병·궁병·수군)</p>`;
    if (!isMe){
      body += `<p class="small">인연 <b>${bond(p.id)}</b>${isSworn(p.id)?' · 의형제':''}${G.role==='ruler'&&sameFac?` · 충성 ${Math.round(p.loy)}`:''}</p>`;
      if (npcHp(p) < 100) body += `<p class="small"><span class="chip ${npcHp(p) < 25 ? 'down' : ''}">부상 · 체력 ${npcHp(p)}</span> <span class="muted">${npcHp(p) < 25 ? '지금 싸움에 나서면 전사할 수 있다. ' : ''}쉬면 달마다 +8(전선·군단에 있으면 +3)</span></p>`;
      if (sameFac || p.custom){ const gro = Object.entries(p.gro||{}).filter(([, v]) => v > 0), xs = Object.entries(p.xp||{}).filter(([k]) => p[k] < 100);
        if (gro.length || xs.length) body += `<div class="relw"><span class="small muted">전공 성장${p.custom ? '(내 장수 · 세 배 빠름, 평생 +40)' : '(이번 판 +12까지)'}</span>${gro.map(([k, v]) => `<span class="chip up">${ST[k]} +${v}</span>`).join('')}${xs.sort((a, b) => b[1]/xpNeed(p[b[0]]) - a[1]/xpNeed(p[a[0]])).slice(0, 2).map(([k, v]) => `<span class="chip">${ST[k]} 다음 칸 ${Math.min(99, Math.round(v/xpNeed(p[k])*100))}%</span>`).join('')}</div>`; }
      if (G.role==='ruler' && sameFac){ const R = relList(p.id); if (R.length) body += `<div class="relw"><span class="small muted">동료 사이</span>${R.map(([o, v, pr]) => `<span class="chip ${v >= 0 ? 'up' : 'down'}">${pr==='sworn' ? '의형제 ' : pr==='feud' ? '반목 ' : ''}${esc(o.n)} ${v > 0 ? '+' : ''}${Math.round(v)}</span>`).join('')}</div>`; }
      if (canTalk) body += `<div class="choices">${modes.map(([k,t,s])=>`<button class="choice" data-mode="${k}" ${G.ap>0&&(k!=='gift'||G.gold>=60)?'':'disabled'}><span>${t}</span>${s?`<span class="p">${ST[s]} ${Math.round(check(s,55)*100)}%</span>`:''}</button>`).join('')}</div>`;
      else body += '<p class="small muted">같은 세력이거나 같은 성에 있어야 교류할 수 있다.</p>';
      if (G.role==='ruler' && sameFac && !p.army && G.phase==='act'){
        const dests = p.cell ? [] : citiesOf(G.pfac).filter(c => c.id!==p.city);
        body += `<span class="lbl">다른 성으로 보내기 · 행동력 없이</span><div class="chips">${dests.map(c=>`<button class="ghost" data-send="${c.id}">${c.n}${peopleIn(c.id,G.pfac).length?'':' !'}</button>`).join('')}</div>`;
        if (!p.cell && city(p.city).owner===G.pfac && city(p.city).gov!==p.id) body += `<button class="btn2" id="appointP">${city(p.city).n} 태수로 임명</button>`;
        if (!p.fam) body += `<button class="btn2" id="reward" ${G.ap>0&&G.gold>=120?'':'disabled'}>포상 (금 120 · 충성 +15)</button>`;
        if (!p.fam) body += `<div class="row" style="gap:6px">${p.cell ? `<button class="btn2 grow" id="releaseP">옥에서 풀어 준다</button>` : `<button class="btn2 grow" id="jailP" ${G.ap>0?'':'disabled'}>옥에 가둔다</button>`}<button class="btn2 grow" id="execP" style="color:var(--red,#b3352a)" ${G.ap>0?'':'disabled'}>참수</button></div>`;
        { const r = rkOf(p), w = promoWait(p); if (r < NRANKS.length - 1) body += `<button class="btn2" id="promoteP" ${G.ap>0&&G.gold>=80+r*40&&!w?'':'disabled'}>${w ? `승진은 ${w}개월 뒤 (1년에 한 번)` : `승진: ${NRANKS[r]} → ${NRANKS[r+1]} (금 ${80+r*40} · 충성 +10 · 용병 +1)`}</button>`; }
      }
      if (G.role==='ruler' && p.fac==='free' && !p.army && city(p.city).owner===G.pfac && G.phase==='act') body += `<button class="btn fac" id="recruit" ${G.ap>0?'':'disabled'}>등용한다 (${Math.round(clamp(.45+(me().c-60)/80+bond(p.id)/200,.05,.95)*100)}%)</button>`;
      if (G.role==='ruler' && p.fac!=='free' && p.fac!==G.pfac && !p.army && city(p.city).adj.some(a=>city(a).owner===G.pfac) && G.phase==='act') body += `<button class="btn2" id="recruit" ${G.ap>0&&G.gold>=100?'':'disabled'}>빼내 오기 (금 100 · ${Math.round(clamp(.1+(me().c-60)/100+bond(p.id)/150-p.loy/300,.03,.7)*100)}%)</button>`;
      if (spList().length<MAXSP() && !isInlawId(p.id) && bond(p.id)>=50 && sameFac && !p.fam && ageOf(me())>=15 && G.phase==='act') body += `<button class="btn2" id="marryP" ${G.ap>0?'':'disabled'}>${esc(p.n)}의 딸과 혼인을 청한다</button>`;
    }
    body += '<button class="btn2" data-close>닫기</button>';
    const bg = sheet(body);
    bg.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { bg.remove(); doAct('social', arg, b.dataset.mode); });
    const on = (id, fn) => { const el = bg.querySelector(id); if (el) el.onclick = () => { bg.remove(); fn(); }; };
    on('#reward', () => doAct('reward', arg)); on('#promoteP', () => doAct('promote', arg)); on('#jailP', () => doAct('jail', arg)); on('#releaseP', () => doAct('release', arg)); on('#execP', () => doAct('execute', arg)); on('#recruit', () => doAct('recruit', arg)); on('#marryP', () => doAct('marry', arg)); on('#appointP', () => doAct('appoint', arg));
    bg.querySelectorAll('[data-send]').forEach(b => b.onclick = () => { bg.remove(); doAct('assign', arg, b.dataset.send); });
  } else if (kind==='army'){
    const a = armyById(arg); if (!a) return;
    const bg = sheet(armyCard(a) + '<button class="btn2" data-close>닫기</button>');
    bg.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { bg.remove(); doAct(b.dataset.act, b.dataset.arg, b.dataset.arg2); });
  }
}

function bind(){
  const on = (sel, fn) => $app.querySelectorAll(sel).forEach(el => el.onclick = e => fn(el, e));
  on('[data-view]', b => { G.view = b.dataset.view; G.panel = false; render(); });
  on('[data-tome]', () => { G.view = 'map'; G.panel = false; MAPS = null; render(); });
  on('#nextBtn', () => {
    if (G.phase!=='act') return;
    if (G.ap>0){ const bg = sheet(`<h3>행동력이 ${G.ap} 남았다</h3><p class="small">그래도 다음 달로 넘어갈까?</p><button class="btn" id="go">다음 달로</button><button class="btn2" data-close>더 한다</button>`); bg.querySelector('#go').onclick = () => { bg.remove(); G.panel = false; endMonth(); render(); }; }
    else { G.panel = false; endMonth(); render(); }
  });
  on('#menuBtn', () => openMenu());
  on('#memBtn', () => openMemory());
  on('[data-city]', b => { G.sel = b.dataset.city; G.panel = true; render(); });
  on('[data-fam]', b => famTalk(b.dataset.fam, b.dataset.arg));
  on('[data-mycity]', () => { G.sel = G.city; G.panel = true; render(); });
  on('[data-wrc]', b => { G.view = 'map'; G.mapMode = 'world'; G.sel = b.dataset.wrc; G.panel = true; render(); });
  $app.querySelectorAll('[data-city]').forEach(el => el.onkeydown = e => { if (e.key==='Enter'||e.key===' '){ e.preventDefault(); G.sel = el.dataset.city; G.panel = true; render(); } });
  on('[data-army]', (b, e) => { e.stopPropagation(); openSheet('army', b.dataset.army); });
  on('#closePanel', () => { G.panel = false; render(); });
  on('#panelBg', () => { G.panel = false; render(); });
  on('[data-act]', b => doAct(b.dataset.act, b.dataset.arg, b.dataset.arg2));
  on('[data-lg]', b => buyLegacy(b.dataset.lg));
  on('#cnBtn', () => { if (G.talks && G.talks.length) return; queueCouncil(true); if (!(G.talks && G.talks.length)) toast('평정에 나올 장수가 없다.', [], true); render(); });
  on('[data-sheet]', b => openSheet(b.dataset.sheet, b.dataset.arg));
  on('[data-facinfo]', b => openFacInfo(b.dataset.facinfo));
  on('[data-person]', b => openSheet('person', b.dataset.person));
  on('[data-ptab]', b => { peopleTab = b.dataset.ptab; render(); });
  sortWire($app);
  on('[data-heir]', b => { G.heir = b.dataset.heir; save(); render(); });
  on('[data-ev]', b => { chooseEvent(+b.dataset.ev); render(); });
  on('#evNext', () => { afterEvent(); render(); });
  on('[data-unit]', b => { chooseUnit(b.dataset.unit); save(); render(); });
  on('[data-tac]', b => { const B = G.battle, mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att, before = [mine.troops, foe.troops];
    playerTactic(b.dataset.tac); if (B.last) makeAnim('fight', B, before); save(); render(); });
  on('#duel', () => { duel(); save(); render(); });
  on('#tbGo', () => { tbStart(); save(); render(); });
  on('[data-tb]', b => { const [x, y] = b.dataset.tb.split(',').map(Number); tbTap(x, y); save(); render(); });
  on('[data-tba]', b => { tbAct(b.dataset.tba); save(); render(); });
  on('[data-dm]', b => { if (duelBusy()) return; const B = G.battle, inTb = !!(B.ds && B.ds.tb); if (duelPick(b.dataset.dm)==='end' && !inTb) makeAnim('duel', B, null); save(); render(); });
  on('#duelAuto', () => { const B = G.battle; if (duelAuto(B)) makeAnim('duel', B, null); save(); render(); });
  on('#duelFlee', () => { const B = G.battle; duelFlee(); if (B.lastDuel) makeAnim('duel', B, null); save(); render(); });
  on('[data-mo]', b => { const B = G.battle, dz = B.moment==='challenge' && b.dataset.mo==='0'; momentDo(+b.dataset.mo); save(); render(); });
  on('#pxFast', b => { META.prefs = Object.assign({}, META.prefs, { fast: !(META.prefs||{}).fast }); saveMeta(); b.setAttribute('aria-pressed', !!META.prefs.fast); });
  on('#autoB', () => { autoBattle(); save(); render(); });
  on('#sortieB', () => { Sortie.go(G.battle); save(); render(); });
  on('#rtB', () => RT.open());
  on('#duelRt', () => RT.duel());
  on('#duelNow', () => RT.duelNow());
  on('#blockade', () => { blockade(); save(); render(); });
  on('#retreat', () => { retreat(); save(); render(); });
  on('[data-cap]', b => { captiveDo(b.dataset.cap); save(); render(); });
  on('[data-front]', b => openFront(b.dataset.front));
  on('#frList', () => openFrontList());
  on('[data-mm]', b => { G.mapMode = b.dataset.mm; save(); render(); });
  on('[data-thf]', b => { G.thEf = b.dataset.thf; G.thSel = null; render(); });
  on('[data-ths]', b => { G.thSel = b.dataset.ths; render(); });
  on('[data-frauto]', () => { G.frAuto = !G.frAuto; toast(G.frAuto ? '전선을 군사에게 맡겼다. 달마다 알아서 배치하고 명령한다. 계책·투자·돌파 뒤 선택은 직접 한다.' : '전선을 다시 직접 지휘한다.', []); save(); render(); });
  on('[data-adg]', () => adGoldClaim());
  on('#adOffer', () => adOfferClaim());
  on('[data-adq]', () => adAsk());
  on('#bRally', () => adRallyClaim());
  on('[data-melee]', () => openMeleePick());
  on('[data-tht]', b => { G.thTab = b.dataset.tht; render(); });
  on('[data-inv]', b => { const F = frontsOf(G.pfac).find(f => f.id===G.thSel) || frontsOf(G.pfac).filter(f => f.ef===G.thEf).sort((a, b2) => Math.abs(frState(b2.id).p) - Math.abs(frState(a.id).p))[0]; if (F){ frInvest(F.id, b.dataset.inv); save(); render(); } });
  on('[data-deps]', b => openDepPick(b.dataset.deps));
  on('[data-plan2]', b => openPlanPick(b.dataset.plan2));
  on('[data-vas]', b => { vasDemand(b.dataset.vas); save(); render(); });
  on('[data-corps]', b => openCorpsPick(b.dataset.corps));
  on('[data-mtribe]', () => openTribes());
  on('[data-role]', b => openRolePick(b.dataset.rf, b.dataset.role));
  on('[data-fgf]', b => { frGens(b.dataset.fgf, b.dataset.fg); save(); render(); });
  on('[data-tho]', b => { const id = G.thSel || (document.querySelector('.thl rect[stroke-width="2"]') && document.querySelector('.thl rect[stroke-width="2"]').closest('[data-ths]').dataset.ths); const F = id && frontsOf(G.pfac).find(f => f.id===id) || frontsOf(G.pfac).filter(f => f.ef===G.thEf).sort((a, b) => Math.abs(frState(b.id).p) - Math.abs(frState(a.id).p))[0]; if (!F) return;
    const k = b.dataset.tho;
    if (k==='sugpush' || k==='sughold'){ const S = frState(F.id); if (!spend(0)) return toast('이번 달 행동력이 없다.', [], true); const ok = Math.random() < clamp(.3 + G.trust/200 + G.rank*.06 + (me().i - 50)/250, .1, .9);
      if (ok){ S.st = k==='sugpush' ? 'push' : 'hold'; S.sug = true; if (k==='sugpush') S.bonus = Math.round(4 + me().i/12); trustAdd(2); toast(`주공께서 ${F.sec} 전선 ${k==='sugpush' ? '공세' : '수비'} 건의를 받아들이셨다.`, [['신뢰 +2', true]]); }
      else { trustAdd(-1); toast('"아직 때가 아니다." 건의가 받아들여지지 않았다.', [['신뢰 -1', false]], true); } G.thSel = F.id; save(); render(); return; }
    if (k==='vol'){ frSetRole(F.id, 'van', G.pid); toast(`${F.sec} 전선의 선봉을 맡았다. 결전이 나면 그대가 앞장선다.`, [['선봉', true]]); G.thSel = F.id; save(); render(); return; }
    if (k==='supply'){ const S = frState(F.id), c = frSupCost(F, S); if (G.gold < c) return toast('금이 모자란다.', [], true); G.gold -= c; S.sup = Math.min(6, S.sup + 2); Snd.sfx('coin'); toast(`${F.name}에 군량 2개월분을 보냈다.`, [[`금 -${fmt(c)}`, false]]); }
    else if (k==='push') frPush(F.id); else if (k==='feint') frFeint(F.id); else if (k==='hold') frHold(F.id); else if (k==='shift') frShift(F.id); else if (k==='auto'){ const S = frState(F.id); S.auto = !S.auto; }
    G.thSel = F.id; save(); render(); });
  on('[data-trek]', b => { const k = b.dataset.trek; if (k==='close'){ G.trek = null; } else if (k==='auto') trekAuto(); else if (k.startsWith('road:')) trekRoad(k.slice(5)); else if (k.startsWith('pick:')) trekPick(+k.slice(5)); save(); render(); });
  on('[data-plan]', b => { planDo(b.dataset.plan); save(); render(); });
  on('[data-tale]', b => { taleChoose(b.dataset.tale); render(); });
  on('#taleClose', () => { taleClose(); save(); render(); });
  on('[data-jail]', b => { const r = jailAct(b.dataset.jail); if (G.dead && G.phase==='act'){ G.phase = 'succession'; G.deadAt = 'act'; } else if (r==='month'){ G.panel = false; endMonth(); } save(); render(); });
  on('#bNext', () => { const B = G.battle; if (B && (B.kind==='raise' || B.kind==='hduel')){ G.battle = null; G.phase = G.dead ? 'succession' : 'act'; if (G.pfac) dataClean(); save(); render(); return; } afterBattle(); render(); });
  on('#skipAnim', () => { if (anim && anim.finish) anim.finish(); });
  on('#reportNext', () => { afterReport(); render(); });
}

/* --- 도트 전투·일기토 연출 (208×117 도트를 확대) --- */
let anim = null;
const ease = x => x<.5 ? 2*x*x : 1 - (-2*x+2)**2/2;
const lerp = (a,b,t) => a + (b-a)*t;
const cl01 = v => Math.max(0, Math.min(1, v));
function makeAnim(kind, B, before){
  const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att, fp = foe.gid && person(foe.gid);
  const A = { kind, myName:mine.name, foeName:foe.name, myCol:facColor(mine.fid), foeCol:facColor(foe.fid),
    myLook: lookOf(me()), foeLook: fp ? lookOf(fp) : DEFAULT_LOOK, myRider: riderOf(me()), foeRider: fp ? riderOf(fp) : null, myAge: ageOf(me()), foeAge: fp ? ageOf(fp) : 35,
    myFemale: !!me().female, foeFemale: !!(fp && fp.female), terr: TERRAIN[B.to] || 'plain',
    castle: B.kind==='siege' ? (B.ps==='def' ? 'L' : 'R') : null, wall: B.kind==='siege' ? city(B.to).wall : 0,
    view: B.kind==='siege' ? (B.ps==='def' ? 'wall' : 'assault') : null, plan: B.plan && B.round===2 ? B.plan.k : (B.plan && ['rams','rain','oil','starve'].includes(B.plan.k) ? B.plan.k : ''), ok: B.plan ? B.plan.ok : null, grainLow: B.kind==='siege' && grainOf(city(B.to)) <= 1, myU: mine.u, foeU: foe.u, seed: (B.round||1) + B.to };
  A.myCorps = B.tale ? null : battleCorps(B, mine.fid); A.foeCorps = B.tale ? null : battleCorps(B, foe.fid);
  if (kind==='fight'){
    if (A.myCorps){ A.myName += ` · ${CORPS[A.myCorps].n}`; if (CORPS_V[A.myCorps]==='cav' && !A.view) A.myU = 'cav'; } if (A.foeCorps){ A.foeName += ` · ${CORPS[A.foeCorps].n}`; if (CORPS_V[A.foeCorps]==='cav' && !A.view) A.foeU = 'cav'; }
    const L = B.last, att = B.ps==='att';
    Object.assign(A, { myT: att?L.tA:L.tD, foeT: att?L.tD:L.tA, myAdv: att?L.mA:L.mD, foeAdv: att?L.mD:L.mA, myBf: att?L.bfA:L.bfD, foeBf: att?L.bfD:L.bfA,
      myLoss: before[0]-mine.troops, foeLoss: before[1]-foe.troops, myBefore: before[0], foeBefore: before[1] });
  } else Object.assign(A, B.lastDuel || { win:false, cap:false }, { died: !!G.dead });
  B.anim = A;
}
function runAnim(){
  const B = G.battle, A = B && B.anim, cv = document.getElementById('bcv');
  if (!A || !cv) return;
  if (anim && anim.cv===cv) return;
  if (anim && anim.stop) anim.stop();
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const me_ = anim = { raf:0, timer:0, cv };
  const stop = () => { cancelAnimationFrame(me_.raf); clearTimeout(me_.timer); };
  const finish = () => { if (anim!==me_) return; stop(); anim = null; if (G && G.battle) G.battle.anim = null; render(); };
  me_.finish = finish; me_.stop = stop;
  pxOverlays(A);
  let reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e) {}
  const draw = A.kind==='duel' ? pxDuel(ctx, A) : A.view ? pxSiege(ctx, A) : pxFight(ctx, A);
  if (reduce){ draw(1, 1); me_.timer = setTimeout(finish, 1200); return; }
  const dur = (A.kind==='duel' ? 6200 : 5200) / ((META.prefs||{}).fast ? 2 : 1), t0 = performance.now();
  let prev = 0;
  const cues = animCues(A);
  const elM = A.kind==='fight' && !A.view && CORPS_V[A.myCorps]==='eleph', elF = A.kind==='fight' && !A.view && CORPS_V[A.foeCorps]==='eleph';
  const frame = now => { if (anim!==me_) return; const t = Math.min(1, (now-t0)/dur); draw(t, prev);
    if (elM || elF){ const k = Math.min(1, Math.max(0, (t - .08)/.38)), e = k*k*(3 - 2*k), bob = t*40; for (let q = 0; q < 3; q++){ if (elM) drawElephant(ctx, 40 + e*(230 - q*26), 262 + q*30, .9, false, A.myCol, bob + q); if (elF) drawElephant(ctx, 600 - e*(230 - q*26), 262 + q*30, .9, true, A.foeCol, bob + q); } }
    for (const c of cues) if (!c.done && t >= c.t){ c.done = 1; Snd.sfx(c.k); if (c.v) vib(c.v); }
    prev = t; if (t<1) me_.raf = requestAnimationFrame(frame); else me_.timer = setTimeout(finish, 500); };
  me_.raf = requestAnimationFrame(frame);
}
/* 장면에 맞춘 효과음 시점 (애니메이션 진행도 0~1) */
// 지켜보는 일기토: 장수에게 맡긴 승부도 눈앞에서 벌어진다
function cineDuel(pa, pb, win, title){
  if (SIM || typeof document==='undefined' || !pa || !pb) return;
  const bg = sheet(`<div class="cu-head"><h3>${esc(title || '일기토')}</h3><button class="icon" data-close aria-label="닫기">✕</button></div><div class="stage px"><canvas id="ccv" width="${VW}" height="${VH}" aria-label="일기토 장면"></canvas><div class="pxcap" id="pxCap"></div><div class="pxcut none" id="pxCut"></div><div class="pxbig" id="pxBig"></div></div><p class="small" style="text-align:center;margin:8px 0 0"><b>${esc(pa.n)}</b> (무 ${SV(pa.m)}) 대 <b>${esc(pb.n)}</b> (무 ${SV(pb.m)})</p>`);
  const cv = bg.querySelector('#ccv'), ctx = cv.getContext('2d');
  const rounds = win ? [{ k:'d', mh:92, fh:88 }, { k:'w', mh:86, fh:52 }, { k:'l', mh:64, fh:46 }, { k:'w', mh:60, fh:0 }] : [{ k:'d', mh:90, fh:92 }, { k:'l', mh:55, fh:88 }, { k:'w', mh:50, fh:66 }, { k:'l', mh:0, fh:60 }];
  const A = { kind:'duel', myName:pa.n, foeName:pb.n, myCol:facColor(pa.fac), foeCol:facColor(pb.fac), myLook:lookOf(pa), foeLook:lookOf(pb), myRider:riderOf(pa), foeRider:riderOf(pb), myAge:ageOf(pa), foeAge:ageOf(pb), myFemale:!!pa.female, foeFemale:!!pb.female, terr:'plain', castle:null, seed:pa.id + pb.id, rounds, hp0:[100, 100], win:!!win, cap:false, draw:false };
  // 먼저 두 장수의 얼굴을 보여 준 뒤에 싸움이 시작된다
  const st = bg.querySelector('.stage'), vs = document.createElement('div'); vs.className = 'cinevs';
  vs.innerHTML = `<div class="cv-p l">${pp(pa, 104)}<b>${esc(pa.n)}</b><small>무력 ${SV(pa.m)}</small><em>"${esc(pick(['내가 상대해 주마!', '그 목은 내 것이다.', '오래 기다렸다.']))}"</em></div><span class="cv-x">대</span><div class="cv-p r">${pp(pb, 104)}<b>${esc(pb.n)}</b><small>무력 ${SV(pb.m)}</small><em>"${esc(pick(['나와 겨룰 자 없느냐!', '덤벼라, 애송이!', '이 창을 받아 보아라!']))}"</em></div><small class="cv-tap">누르면 시작</small>`;
  st.appendChild(vs); Snd.sfx('drum');
  pxOverlays(A); const draw = pxDuel(ctx, A), cues = animCues(A), dur = 6200; let t0 = 0; draw(0, 0);
  const go = () => { if (t0) return; vs.classList.add('out'); setTimeout(() => vs.remove(), 350); t0 = performance.now(); requestAnimationFrame(fr); };
  vs.onclick = go; setTimeout(go, 2600);
  const fr = now => { if (!document.body.contains(cv)) return; const t = Math.min(1, (now - t0)/dur); draw(t, 0); for (const c of cues) if (!c.done && t >= c.t){ c.done = 1; Snd.sfx(c.k); } if (t < 1) requestAnimationFrame(fr); };
}
function animCues(A){
  const q = [];
  if (A.kind==='duel'){
    q.push({ t:.02, k:'drum' });
    const N = (A.rounds||[]).length || 3, slot = (.80 - .17)/N;
    for (let i = 0; i < N; i++){ const rd = (A.rounds||[])[i] || {}, t = .17 + i*slot + .335*slot; q.push({ t: t - slot*.3, k:'hooves' }, { t, k: rd.sp ? 'special' : rd.k==='d' ? 'clash' : 'slash', v:30 }); if (rd.k && rd.k!=='d') q.push({ t: t + .01, k:'hit' }); }
    if (!A.draw && !A.fled) q.push({ t:.83, k: A.win ? (A.cap ? 'capture' : 'win') : 'lose' });
  } else {
    q.push({ t:.01, k:'horn' });
    for (const T of [A.myT, A.foeT]){ if (T==='charge') q.push({ t:.1, k:'hooves' }); if (T==='fire') q.push({ t:.15, k:'arrow' }, { t:.22, k:'fire' }); if (T==='wall') q.push({ t:.3, k:'shield' }); if (T==='ambush') q.push({ t:.2, k:'drum' }); }
    [.51, .57, .64, .71, .78].forEach((t, i) => q.push({ t, k: i%2 ? 'slash' : 'clash', v: i ? 0 : 40 }));
    q.push({ t:.51, k:'hit' });
  }
  return q.sort((a, b) => a.t - b.t);
}
/* 일기토 진행 중: 한 합마다 두 장수가 실제로 맞붙는 장면 (합 사이에는 대치) */
let dcv = null;
const DUEL_ROUND_MS = 1500;
function duelBusy(){ const ds = G && G.battle && G.battle.ds; return !!(ds && ds.fx && Date.now() - ds.fx.t < DUEL_ROUND_MS - 150); }
function runDuelCv(){
  const B = G.battle, ds = B && B.ds, cv = document.getElementById('dcv');
  if (!ds || !cv){ if (dcv) { cancelAnimationFrame(dcv.raf); dcv = null; } return; }
  if (dcv && dcv.cv===cv) return;
  if (dcv) cancelAnimationFrame(dcv.raf);
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const foe = ds.foeInfo || (B.ps==='att' ? B.def : B.att), fp = foe.gid && person(foe.gid);
  const base = { kind:'duel', live:true, myName: me().n, foeName: foe.name, myCol: facColor(me().fac), foeCol: facColor(foe.fid), terr: TERRAIN[B.to] || 'plain', castle:null, seed: (B.round||1) + B.to, myRider: riderOf(me()), foeRider: fp ? riderOf(fp) : null };
  const st = dcv = { cv, raf:0, key:null, draw:null, t0: performance.now(), hitAt:0 };
  const frame = now => {
    if (dcv!==st || !document.body.contains(cv)) return;
    const d = G.battle && G.battle.ds; if (!d){ dcv = null; return; }
    const fx = d.fx, el = fx ? Date.now() - fx.t : 1e9, rd = d.rounds[d.rounds.length-1];
    const key = el < DUEL_ROUND_MS && rd ? 'r' + fx.t : 'idle' + d.mh + '/' + d.fh;
    if (key!==st.key){ st.key = key; st.A = Object.assign({}, base, key[0]==='r' ? { rounds:[rd], hp0: rd.h0 } : { rounds:[{ k:'d', mh:d.mh, fh:d.fh }], hp0:[d.mh, d.fh] }); st.draw = pxDuel(ctx, st.A); st.hitAt = 0; }
    st.A.clk = (now - st.t0)/1000*1.1;
    const pd = st.draw;
    if (key[0]==='r'){
      const u = el/DUEL_ROUND_MS, t = .17 + (.80 - .17)*Math.min(.999, u);
      if (!st.hitAt && u > .34){ st.hitAt = 1; Snd.sfx(rd.sp ? 'special' : rd.k==='d' ? 'clash' : 'slash'); if (rd.k!=='d') setTimeout(() => Snd.sfx('hit'), 60); }
      pd(t, 0);
    } else pd(.169, 0);
    st.raf = requestAnimationFrame(frame);
  };
  st.raf = requestAnimationFrame(frame);
}
/* HTML 오버레이 (한글 글자·초상) */
function pxOverlays(A){
  const cut = document.getElementById('pxCut'); if (!cut) return;
  const ptAny = (L, a, f, c) => L && L.img ? `<img loading="lazy" decoding="async" src="portraits/${L.img}.webp" alt="" style="width:100%;height:100%;object-fit:cover;display:block">` : ptSvg(L, a, f, c);
  const myPt = ptAny(A.myLook, A.myAge, A.myFemale, A.myCol), foePt = ptAny(A.foeLook, A.foeAge, A.foeFemale, A.foeCol);
  if (A.kind==='duel'){
    cut.className = 'pxcut vs';
    cut.innerHTML = `<div class="band"></div><div class="vp l">${myPt}<b>${esc(A.myName)}</b>${A.myCorps ? `<img class="vpc" src="art/u_${A.myCorps}.webp" alt="">` : ''}</div><div class="vsx">VS</div><div class="vp r">${foePt}<b>${esc(A.foeName)}</b>${A.foeCorps ? `<img class="vpc" src="art/u_${A.foeCorps}.webp" alt="">` : ''}</div>`;
  } else {
    const mine = BEATS[A.myT]===A.foeT && !A.myBf, foeWin = BEATS[A.foeT]===A.myT && !A.foeBf;
    if (mine || foeWin){
      cut.className = 'pxcut ' + (mine ? 'me' : 'foe');
      cut.innerHTML = `<div class="band"></div><div class="pt0">${mine?myPt:foePt}</div><div class="tx"><small>${mine?'상성 승리':'적의 계책'} · ${esc(mine?A.myName:A.foeName)}</small><b>${TAC_CRY[mine?A.myT:A.foeT]}</b></div>`;
    } else cut.className = 'pxcut none';
  }
}
const TAC_CRY = { charge:'전군, 돌격하라!', fire:'불화살을 쏘아라!', ambush:'복병이여, 일어나라!', wall:'방진을 굳혀라!' };
function pxText(id, html, cls){ const el = document.getElementById(id); if (!el) return; if (el.dataset.h!==html){ el.dataset.h = html; el.innerHTML = html; } el.className = cls; }

