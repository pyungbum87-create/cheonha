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
/* 2026-12-22 첫 화면: '바로 시작' 셋을 맨 위에. 연도·난이도·세력·얼굴은 「직접 고르기」를 눌렀을 때만.
   처음 온 사람(저장·명성·해 본 인물 없음)에게는 과제·가보·업적·저장 상자를 숨긴다 */
class QuickStart {
  static open = false;
  static SC = 196;
  static ROLES = [ ['officer', '장수로 시작', '섬길 주군을 고른다 · 유비·손책·원소·여포 누구든', '추천'], ['ruler', '군주로 시작', '성 하나로 나라를 세운다', ''], ['ronin', '무명으로 시작', '떠돌며 때를 기다린다', ''] ];
  static fresh(n){ return !n && !META.fame && !Object.keys(META.played || {}).length && !(META.custom || []).length; }
  static card(){
    const btn = ([r, t, d, tag]) => `<button class="qsb${tag ? ' rec' : ''}" data-qs="${r}"><span class="grow"><b>${t}</b><small>${d}</small></span>${tag ? `<i>${tag}</i><span aria-hidden="true">›</span>` : ''}</button>`, [first, ...rest] = QuickStart.ROLES;
    return `<div class="card qs"><span class="lbl">바로 시작 · ${QuickStart.SC}년 ${SCEN[QuickStart.SC].short}</span>${btn(first)}<div class="qstwo">${rest.map(btn).join('')}</div>
      <button class="qsmore" id="qsMore" aria-expanded="${QuickStart.open}"><b>${QuickStart.open ? '직접 고르기 접기 ▲' : '직접 고르기 ▼'}</b><span><i>연도</i><i>난이도</i><i>인물</i><i>세력</i></span>${QuickStart.open ? '' : '<small>관우·조운·제갈량이 되거나, 앞일을 아는 <b>회귀자</b>로 시작할 수 있다</small>'}</button></div>`;
  }
  static mini(){ return `<div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap"><button class="ghost" id="btnHelp">게임 방법</button><button class="ghost" id="btnSet">설정</button><label class="ghost svin">저장 파일 불러오기<input type="file" id="svIn" accept=".json,application/json" hidden></label></div>`; }
  /** 장수로 시작: 섬길 주군을 고른다 */
  static FAME = ['lvb', 'yuan', 'wu', 'shu', 'wei'];
  static lords(){
    const sc = QuickStart.SC, own = f => (SCEN[sc].own[f] || []).length, L = regFacs(sc).filter(([f]) => own(f)).sort(([a], [b]) => QuickStart.FAME.indexOf(b) - QuickStart.FAME.indexOf(a) || own(b) - own(a));
    const bg = sheet(`<h3>누구를 섬길까</h3><p class="small muted">${sc}년 ${SCEN[sc].short}. 고른 주군의 말단 장수로 시작한다.</p><div class="lordpick">${L.map(([f, r]) => { const P = PEOPLE_DEF.find(x => x[0]===r); return `<button data-lord="${f}">${ptHTML(rowLook(r), sc - P[2], false, '#8f8574', 52)}<span><b>${baseName(P[1])}</b><small>성 ${own(f)}곳</small></span>${f==='wei' ? '<i>추천</i>' : ''}</button>`; }).join('')}</div><button class="btn2" data-close>닫기</button>`);
    bg.querySelectorAll('[data-lord]').forEach(b => b.onclick = () => { bg.remove(); QuickStart.go('officer', b.dataset.lord); });
  }
  static go(role, lord){
    const sc = QuickStart.SC, d = Object.assign({}, regDraft, { role }), cs = regCities(sc, role), fs = regFacs(sc);
    if (!d.name) d.name = '이현'; if (!d.face) d.face = FACES[0] || '';
    d.fac = role==='officer' ? (fs.find(([f]) => f===(lord || 'wei')) || fs[0])[0] : null;
    if (role!=='officer') d.city = role==='ruler' ? cs[0] : cs.includes('ji') ? 'ji' : cs[0];
    track('quick_start', { role }); startNew({ ...d, know:'0', sc, mode:'real' }, sc, 'real', () => { G.tutPending = 1; });
  }
  static bind(){
    $app.querySelectorAll('[data-qs]').forEach(b => b.onclick = () => b.dataset.qs==='officer' ? QuickStart.lords() : QuickStart.go(b.dataset.qs));
    const m = document.getElementById('qsMore'); if (m) m.onclick = () => { QuickStart.open = !QuickStart.open; renderTitle(); if (QuickStart.open) document.querySelector('.pickbig')?.scrollIntoView({ behavior:'smooth', block:'start' }); };
  }
}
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
  ${QuickStart.card(svs.length)}
  ${QuickStart.open ? `  <div class="card pickbig">
    <span class="lbl">시작 시점</span>
    <div class="three">${SCEN_YEARS.map(y=>`<button class="segb" aria-pressed="${sc===y}" data-scen="${y}"><b>${y}년</b><small>${SCEN[y].short}</small></button>`).join('')}</div>
    <p class="small muted">${SCEN[sc].desc}</p>
    <span class="lbl">난이도</span>
    <div class="two" style="grid-template-columns:repeat(5,1fr)">${Object.keys(DIFF).map(k=>`<button class="segb" aria-pressed="${(pr.diff||'normal')===k}" data-diff="${k}"><b>${DIFF[k][0]}</b></button>`).join('')}</div>
    <p class="small muted">${DIFF[pr.diff||'normal'][1]}</p>
    <span class="lbl">역사</span>
    <div class="two">${[['real','현실 모드','정사의 흐름대로 간다. 위·촉·오 장수는 제 주군을 찾아가고, 역사 속 나이에 세상을 떠난다'],['virtual','가상 모드','누가 누구를 섬길지 모른다. 전사하지 않으면 천수를 누린다']].map(([k,n,d])=>`<button class="segb" aria-pressed="${pr.mode===k}" data-mode="${k}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>
  </div>
  <div class="tabs picktabs" role="tablist">${[['reg','나만의 인물'],['wei','위'],['shu','촉'],['wu','오'],['qun','군웅'],['ruler','군주']].map(([k,n])=>`<button class="tab" role="tab" aria-selected="${titleTab===k}" data-ttab="${k}">${n}</button>`).join('')}</div>
  ${titleTab==='reg' ? regForm(sc) : ''}<div class="grid" ${titleTab==='reg'?'hidden':''}>${list.length ? list.map(o => {
    const r = PEOPLE_RAW.find(x => x[0]===o.id), locked = META.fame < o.cost, sy = startYearFor(o.id, sc);
    return `<button class="gen${locked?' locked':''}" data-pick="${o.id}"><div class="head">${ptHTML(rowLook(o.id), sy - r[4], false, col, 50)}<div><strong>${r[1]}</strong><span class="sub">${r[4]}–${r[5]} · ${sy}년</span></div></div>
      <span class="sub">무${SV(r[6])} 지${SV(r[7])} 용${SV(r[8])} 인${SV(r[9])}</span><span class="row" style="gap:4px"><span class="chip">${r[10]}</span>${META.best[o.id] ? `<span class="best">최고 ${fmt(META.best[o.id])}</span>` : ''}</span>${locked ? `<span class="lock">명성 ${fmt(o.cost)}</span>` : ''}</button>`;
  }).join('') : '<p class="small muted">이 시점에 고를 수 있는 인물이 없다.</p>'}</div>
  <!-- 광고 자리 1: 인물 선택 화면 하단. 광고 코드를 이 div 안에 붙여넣으세요. -->
  <div class="ad-slot" data-ad="select-bottom">광고 영역<br>320 × 100</div>
  ` : ''}
  ${QuickStart.fresh(svs.length) ? QuickStart.mini() : `  <div class="tstats"><div><span>●</span><b>${jade()}</b><small>금화</small></div><div><span>★</span><b>${starTotal()}</b><small>숙명의 별</small></div><div><span>명</span><b>${fmt(META.fame)}</b><small>누적 명성</small></div></div>
  ${saveRow()}
  <div class="mgrid t4">
    <button class="mt sm" id="btnDaily" style="--c:#b3352a">${dailyDot()?'<i class="dot"></i>':''}<img class="mti" src="art/g_book.webp" alt="" style="mix-blend-mode:multiply;border-radius:10px"><b>매일 과제</b></button>
    <button class="mt sm" id="btnCu" style="--c:#6b4a8a"><img class="mti" src="art/ui/m_officer.webp" alt=""><b>내 장수</b></button>
    <button class="mt sm" id="btnHeir" style="--c:#a8822a"><img class="mti" src="art/g_yuxi.webp" alt="" style="mix-blend-mode:multiply;border-radius:10px"><b>가보</b></button>
    <button class="mt sm" id="btnAch" style="--c:#2f6b5a"><img class="mti" src="art/ui/m_ach.webp" alt=""><b>업적 ${Object.keys(META.ach).length}/${ACH.length}</b></button>
    <button class="mt sm" id="btnHelp" style="--c:#3b4f8a"><img class="mti" src="art/ui/m_help.webp" alt=""><b>게임 방법</b></button>
    <button class="mt sm" id="btnSet" style="--c:#5a6470"><img class="mti" src="art/ui/m_set.webp" alt=""><b>설정</b></button>
  </div>`}
  <p class="small muted" style="text-align:center">가문 점수가 명성으로 쌓여 새 인물이 열립니다. 진행은 자동 저장됩니다.</p></div>`;
  $app.querySelectorAll('[data-ttab]').forEach(b => b.onclick = () => { titleTab = b.dataset.ttab; renderTitle(); });
  $app.querySelectorAll('[data-scen]').forEach(b => b.onclick = () => { prefs().scen = +b.dataset.scen; saveMeta(); renderTitle(); });
  $app.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { prefs().diff = b.dataset.diff; saveMeta(); renderTitle(); });
  $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { prefs().mode = b.dataset.mode; saveMeta(); renderTitle(); });
  $app.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => openPick(b.dataset.pick));
  QuickStart.bind();
  if (titleTab==='reg') bindRegForm(sc, pr);
  for (const [id, fn] of [['btnAch', openAch], ['btnCu', openCustom], ['btnDaily', openDaily], ['btnHeir', openHeir]]){ const e = document.getElementById(id); if (e) e.onclick = fn; } /* 처음 온 사람에게는 없는 단추 */
  { const o = document.getElementById('svOut'), i = document.getElementById('svIn'); if (o) o.onclick = () => { exportBackup(); renderTitle(); }; if (i) i.onchange = () => { if (i.files[0]) importBackup(i.files[0]); }; }
  document.getElementById('btnHelp').onclick = openHelp;
  document.getElementById('btnSet').onclick = openSettings;
  $app.querySelector('.page').insertAdjacentHTML('beforeend', `<p class="tiny muted" style="text-align:center">버전 ${BUILD}</p>`);
  Snd.mode('calm');
  $app.querySelectorAll('[data-cont]').forEach(b => b.onclick = () => { const sv = loadSlot(+b.dataset.cont); if (!sv) return renderTitle(); G = sv; G.slot = +b.dataset.cont; if (G.people && G.people[G.pid]) Armory.sync(G.people[G.pid]); { PeopleFill.fill(); TribeCity.ensure(); Emperor.ensure(); const fx = SaveCheck.repair(G); if (fx.length) setTimeout(() => toast(`저장 파일에서 이상한 값 ${fx.length}곳을 고쳐 불러왔다.`), 300); } /* 망가진 저장으로 멈추지 않게 */ if (G.taleBack) taleClose(); if (G.battle){ G.battle.anim = null; if (G.battle.tb) G.battle.tb.busy = false; } G.panel = false; render(); });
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
/* 같은 창을 다시 여는 것(누른 뒤 새로 그리기)이면 보던 자리와 펼친 칸을 그대로 둔다 */
const SheetKeep = { last:null,
  key:el => { const h = el.querySelector('h2,h3'); return h ? h.textContent.replace(/[\d,.%+-]/g, '').trim() : ''; },
  note(bg){ const el = bg.querySelector('.sheet'); if (el) SheetKeep.last = { k:SheetKeep.key(el), y:el.scrollTop, t:Date.now(), d:new Map([...el.querySelectorAll('details')].map(d => [detKey(d), d.open])) }; },
  back(bg){ const L = SheetKeep.last, el = bg.querySelector('.sheet'); if (!L || !L.k || !el || Date.now() - L.t > 500 || SheetKeep.key(el)!==L.k) return; el.querySelectorAll('details').forEach(d => { if (L.d.has(detKey(d))) d.open = L.d.get(detKey(d)); }); el.style.animation = 'none'; el.scrollTop = L.y; } };
function sheet(html){
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${Dynasty.fix(html)}</div>`;
  { const rm = bg.remove.bind(bg); bg.remove = () => { if (bg.isConnected) SheetKeep.note(bg); rm(); }; }
  bg.onclick = e => { if (e.target===bg) bg.remove(); };
  document.body.appendChild(bg); SheetKeep.back(bg);
  /* 2027-01-01 아무리 긴 창이라도 위에서 바로 닫을 수 있게: 머리에 닫기가 없고 맨 아래에만 있는 창에 ✕ 를 붙인다 */
  { const sh = bg.firstElementChild, last = [...sh.querySelectorAll('[data-close]')]; if (last.length && !last.some(x => x.classList.contains('icon')) && sh.scrollHeight > sh.clientHeight + 40){ const x = document.createElement('button'); x.className = 'icon sheet-x'; x.textContent = '✕'; x.dataset.close = ''; x.setAttribute('aria-label', '닫기'); sh.prepend(x); } }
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
  ${sec('전쟁: 군단·행군·공성', `<p>적 성을 누르고 <b>출진</b>을 고르면 작전 화면이 열린다. 인접한 우리 성마다 <b>장수</b>(첫 번째가 대장, 최대 5명 · 실시간 전투엔 대장과 부장 넷까지 함께 나간다)와 <b>병력 비율</b>을 고르고, <b>군량</b> 개월 수를 정한다.</p><p>여러 성에서 동시에 보내면 <b>합동 공격</b>이 된다. 부장의 능력이 더해지고 사기가 오른다.</p><p>군단은 1~2개월 행군한 뒤 성을 <b>포위</b>한다. 그 뒤 달마다 공성전이 벌어진다. 성벽은 포위할수록 깎이고, 화공과 공성 병기로 더 빨리 무너뜨릴 수 있다.</p><p>군량이 떨어지면 사기가 무너져 물러나야 한다. 군단 화면에서 <b>군량 보급</b>이나 <b>퇴각</b>을 명할 수 있다. 적도 원군을 보내니 주변 성을 살피자.</p>`, true)}
  ${sec('전투', `<p>그대가 이끄는 군단이나 그대가 있는 성이 싸우면 직접 지휘한다. 먼저 <b>병종</b>을 고르고, 3합 동안 매 합 <b>전술</b>을 고른다.</p><p>병종 상성: <b>창병 › 기병 › 궁병 › 창병</b>. 수군은 강에서만 강하다. 기병은 평지, 궁병은 산지·관문, 창병은 관문에서 강하다.</p><p>전술 상성: <b>돌격 › 화공 › 방진 › 기습 › 돌격</b>. 기병+돌격, 궁병+화공, 창병+방진, 수군+화공은 시너지가 있다.</p><p><b>일기토</b>로 적의 사기를 꺾거나 적장을 사로잡을 수 있다. 바쁠 때는 <b>맡긴다</b>로 자동 전투를 한다.</p>`)}
  ${sec('정찰·계략·매복', `<p>우리 땅과 맞닿지 않은 적 성은 병력이 <b>?</b>로 가려진다. <b>정찰</b>하면 6개월 동안 보인다.</p><p>적 성에 <b>계략</b>: 유언비어(병사 이탈·사기 저하), 화계(병력·성벽 피해), 이간(적장 빼내기), 내응(3개월 안에 치면 적 사기 붕괴).</p><p>다가오는 <b>적 군단</b>에도 유언비어와 진영 화계를 걸 수 있다. 우리 성에 <b>매복</b>을 걸면 쳐들어오는 적의 사기가 꺾인다.</p>`)}
  ${sec('장수로 살 때', `<p>주공이 <b>임무</b>를 준다. 성 공략 임무에는 <b>지원군과 부장</b>이 붙고 군량도 대 준다. 기한 안에 해내면 공적이 크게 쌓이고, 못 하면 신뢰가 떨어진다. 벼슬은 백인장에서 대장군까지 열세 단계이며 <b>공적·1년·신뢰</b>가 차면 오른다(지침 화면에서 확인). 태수가 되면 <b>독립</b>, 아니어도 지금 있는 성에서 <b>반란</b>을 일으킬 수 있다.</p><p>위쪽 <b>지침</b>을 누르면 할 일이 한눈에 보인다. 주공이 두 달마다 내놓는 일 셋 가운데 골라 받들고(한 번에 둘까지), 가까운 동료가 가끔 부탁을 들고 찾아온다. 스스로 <b>내 뜻</b>을 세울 수 있고, 첫 승진 때 <b>무관·문관·책사</b> 가운데 벼슬길을 고른다. 주공의 성격에 따라 내려오는 일의 결이 다르다.</p><p>임무가 없어도 <b>알현</b>이나 출진 화면의 <b>지원 요청</b>으로 공략 허가를 받을 수 있다.</p><p>편장군 이상이면 태수가 되고, 장군이 되면 그 성에서 <b>독립</b>할 수 있다. 옆 성의 다른 세력으로 <b>망명</b>도 가능하다.</p>`)}
  ${sec('군주로 살 때', `<p>성마다 <b>장정</b>이 달마다 조금씩 늘어난다. 징병은 장정 수만큼만 할 수 있다.</p><p>장수를 성에 <b>배치</b>하고 <b>태수</b>로 임명하면 그 성의 병력과 개발이 저절로 늘어난다. 인물 화면의 <b>빈 성에 자동 배치</b>도 쓸 수 있다.</p><p>출진은 그 성에 있는 장수만 지휘할 수 있으니, 공격할 성 옆에 강한 장수를 모아두자.</p>`)}
  ${sec('재야로 살 때', `<p>성의 주인에게 <b>사관</b>하면 장수가 된다. 아니면 <b>의병</b>을 모아(한도 5,000, 「군영 넓히기」로 30,000까지) 주인 없는 성이나 약한 성을 치는 <b>거병</b>으로 스스로 군주가 된다.</p>`)}
  ${sec('인연·가문', `<p>인물 화면에서 술자리·담론·무예 겨루기·선물로 인연을 쌓는다. 인연 60 이상인 장수는 전투를 돕고, 80 이상이면 의형제를 맺을 수 있다.</p><p>혼인하면 아이가 태어난다. 15세가 넘은 자식을 <b>후계</b>로 정해두면, 그대가 죽은 뒤 그 자식으로 이어서 플레이한다.</p>`)}
  ${sec('모드와 점수', `<p><b>현실 모드</b>는 장수들이 역사 속 사망 연도 즈음에 떠나고, <b>가상 모드</b>는 전사하지 않으면 천수를 누린다. 47성을 모두 차지하면 천하통일(속국의 성도 병합해야 한다). 280년이 되면 시대가 끝난다.</p>`)}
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

