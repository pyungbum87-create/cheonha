/* ---------------- 작전 회의: 싸우기 전에 군사가 처지에 맞는 계책을 올린다 ----------------
   성 안 군량이 바닥이면 굶기고, 강가면 물을 끌어들이고, 지략이 앞서면 땅굴·내응을 노린다. */
// 난전에 나설 장수를 고르고, 싸움의 형편(유리·호각·불리·사지)을 미리 본다
function meleeCands(B){ const mine = B[B.ps], ids = new Set(); if (mine.gid) ids.add(mine.gid);
  for (const a of (B.armies||[]).map(armyById).filter(Boolean)) if (a.fac===mine.fid) a.gens.forEach(g => ids.add(g));
  if (B.ps==='def') peopleIn(B.to, mine.fid).forEach(p => ids.add(p.id)); if (!B.remote) ids.add(G.pid);
  return [...ids].map(person).filter(p => p && p.alive!==false).sort((a, b) => b.m - a.m).slice(0, 6); }
function meleeTier(B){ const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att, r = (mine.troops*(mine.morale/100))/(foe.troops*(foe.morale/100) || 1);
  return r >= 1.5 ? { k:0, n:'유리', cls:'up', cap:58, dmg:2, hp:120, rein:[40], T:80, rew:1, d:'아군이 많다. 적이 드문드문하다.' } : r >= .8 ? { k:1, n:'호각', cls:'', cap:84, dmg:2.5, hp:100, rein:[28], T:80, rew:1.2, d:'양쪽이 팽팽하다.' } : r >= .5 ? { k:2, n:'불리', cls:'down', cap:100, dmg:2.9, hp:105, rein:[22, 50], T:80, rew:1.6, d:'적이 많다. 원군이 두 번 온다. 대신 전과의 효과가 크다.' } : { k:3, n:'사지', cls:'down', cap:116, dmg:3.3, hp:105, rein:[18, 40, 60], T:72, rew:2.2, d:'적이 구름 같다. 살아 돌아오는 것만으로도 이름이 남는다. 전과의 효과가 두 배가 넘는다.' }; }
function meleeScene(B){ const sea = frSeason().k, t = TERRAIN[B.to] || 'plain';
  const base = isSiege(B) && !B.field ? (B.ps==='att' ? { k:'att', n:'공성 난전', depot:'성문', hill:'망루', dd:'성문을 부수면 성벽이 절반만 힘을 쓴다. 망루를 차지하면 화살비가 멎는다.' } : { k:'def', n:'수성 난전', depot:'충차', hill:'사다리 거점', dd:'다가오는 충차를 부숴야 한다. 남겨 두면 성문이 흔들린다.' }) : { k:'field', n:'야전 난전', depot:'식량고', hill:'고지', dd:'식량고를 태우고 고지를 차지한다.' };
  base.wx = sea==='winter' ? 'snow' : sea==='summer' ? 'rain' : t==='mountain' ? 'rock' : ''; base.wd = base.wx==='snow' ? '눈밭이라 말이 느리다.' : base.wx==='rain' ? '비가 와서 화살비가 없다. 대신 불이 잘 안 붙는다.' : base.wx==='rock' ? '산비탈에서 바위가 굴러 온다.' : ''; return base; }
/* 난전 정산 (실시간 난전·예전 난전 공통): 벤 수 → 적 병력, 목표 → 사기·성벽·적장 통솔 */
function meleeApply(B, res, hp_){
  const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att, fp = foe.gid && person(foe.gid), TR = meleeTier(B), SC = meleeScene(B), lines = [], chips = [];
  const kl = Math.min(.2, res.kills*.0007*TR.rew); foe.troops = Math.max(100, Math.round(foe.troops*(1 - kl))); lines.push(`${J(hp_.n,'이')} 난전에서 ${res.kills}명을 베었다 (적 병력 -${Math.round(kl*100)}%).`);
  const mo = v => Math.round(v*Math.min(1.6, TR.rew));
  if (res.depot){ foe.morale = clamp(foe.morale - mo(15), 0, 130); if (SC.k==='att'){ B.wallK = Math.min(B.wallK ?? 1, .5); lines.push(`성문을 부쉈다! 성벽이 절반만 힘을 쓴다. 적 사기 -${mo(15)}.`); } else if (SC.k==='def') lines.push(`적의 충차를 부쉈다! 적 사기 -${mo(15)}.`); else lines.push(`적의 식량고가 불탔다! 적 사기 -${mo(15)}.`); chips.push([`${SC.depot} 파괴`, true]); }
  else if (SC.k==='def'){ mine.morale = clamp(mine.morale - 8, 0, 130); lines.push('충차가 성문에 닿았다. 아군 사기 -8.'); }
  if (res.hills){ mine.morale = clamp(mine.morale + 6*res.hills, 0, 130); lines.push(`${SC.hill} ${res.hills}곳을 차지했다. 아군 사기 +${6*res.hills}.`); chips.push([`${SC.hill} ${res.hills}`, true]); }
  if (TR.k >= 2 && !res.dead){ mine.morale = clamp(mine.morale + 8, 0, 130); lines.push(`${TR.n}의 싸움에서 살아 돌아왔다. 아군 사기 +8.`); }
  if (res.boss){ foe.morale = clamp(foe.morale - mo(15), 0, 130); foe.st.l = Math.round(foe.st.l*.85); lines.push(`${foe.name}을(를) 말에서 떨어뜨렸다! 적의 지휘가 흔들린다.`); chips.push(['적장 격파', true]); if (fp) rivalNote(fp.id, 'win'); }
  if (res.dead){ mine.morale = clamp(mine.morale - 12, 0, 130); lines.push(`${J(hp_.n,'이')} 다쳐 물러났다. 아군 사기 -12.`); if (hp_.id===G.pid) PlayerHP.add(-10); chips.push(['부상', false]); }
  B.melee = { done:true, res, lines, chips }; B.log = (B.log||[]).concat(lines);
}
function openMeleePick(){
  const B = G.battle; if (!B || (B.melee && B.melee.done)) return;
  const L = meleeCands(B), T = meleeTier(B), Sc = meleeScene(B), cm = battleCorps(B, B[B.ps].fid), cf = battleCorps(B, (B.ps==='att' ? B.def : B.att).fid);
  const rows = L.map(p => `<button class="mrow" data-mh="${p.id}"><span>${pp(p, 40)}</span><span class="grow"><b>${esc(p.n)}</b><small>무 ${SV(p.m)} (칼의 힘) · 통 ${SV(p.l)} (말의 빠르기)</small></span><b class="pv">${SV(p.m)}</b></button>`).join('');
  const bg = sheet(`<div class="cu-head"><h3>${Sc.n} <span class="chip ${T.cls}">${T.n}</span></h3><button class="icon" data-close aria-label="닫기">✕</button></div>
    <p class="small muted">${T.d} ${Sc.dd} ${Sc.wd}</p><div class="intel"><span>아군 병종 <b>${cm ? CORPS[cm].n : '일반 병사'}</b>${cm ? `<img class="cvimg" src="${corpsPic(cm)}" alt="">` : ''}</span><span>적 병종 <b>${cf ? CORPS[cf].n : '일반 병사'}</b>${cf ? `<img class="cvimg" src="${corpsPic(cf)}" alt="">` : ''}</span><span>시간 <b>${T.T}초</b></span></div>
    <span class="lbl">누가 나설 것인가</span><div class="mlist">${rows}</div>`);
  bg.querySelectorAll('[data-mh]').forEach(b => b.onclick = () => { bg.remove(); Snd.sfx('horn'); if (!SIM) RT.melee(b.dataset.mh); }); /* 난전은 실시간 전투 엔진에서만 (옛 캔버스 난전 ink5 삭제 2026-12-17) */
}
function strategistFor(B){
  const pool = G.inArmy && armyById(G.inArmy) ? armyById(G.inArmy).gens.map(person) : peopleIn(B.ps==='def' ? B.to : G.city, G.pfac);
  const best = pool.filter(p => p && p.alive && p.id!==G.pid).sort((a, b) => b.i - a.i)[0];
  return best && best.i > me().i ? best : me();
}
const PLANS = {
  starve: { n:'고사 작전', gl:'량', side:'att', siege:1, ok:(B,t) => grainOf(t) <= 2, d:(B,t) => `성 안 군량이 ${grainOf(t)}개월뿐이다. 성을 에워싸고 굶주림이 무너뜨리게 한다. 적 사기가 합마다 크게 꺾인다.`, ch:() => 1,
    go:(B,m,f,t,ok) => { f.morale -= 10*(3 - grainOf(t)); B.per = { def:-10 }; return '굶주린 수비병들이 성벽 위에서 비틀거린다.'; } },
  tunnel: { n:'땅굴', gl:'혈', side:'att', siege:1, ok:(B,t) => TERRAIN[B.to]!=='river', d:() => '밤마다 성벽 밑으로 굴을 판다. 통하면 성벽이 쓸모없어진다. 들키면 굴이 무너져 병사를 잃는다.', ch:(B,mi,fi) => clamp(.4 + (mi - fi)/120, .15, .85),
    go:(B,m,f,t,ok) => { if (ok){ B.wallK = 0; f.morale -= 10; return '땅굴이 성벽 밑을 꿰뚫었다! 성벽 한쪽이 무너져 내린다.'; } m.troops = Math.round(m.troops*.94); return '굴이 들켜 무너졌다. 파던 병사들이 묻혔다.'; } },
  inside: { n:'내응', gl:'내', side:'att', siege:1, ok:() => true, d:(B,t) => `성 안의 불만 세력과 몰래 손을 잡는다. 통하면 싸움 중에 성문이 열린다.${G.plots[B.to] ? ' (미리 심어 둔 첩자가 있다)' : ''}`, ch:(B,mi,fi) => clamp(.25 + (mi - fi)/150 + (G.plots[B.to] ? .3 : 0), .1, .85),
    go:(B,m,f,t,ok) => { if (ok){ f.morale -= 25; B.wallK = .5; return '약속한 밤, 성 안에서 성문이 열렸다!'; } m.morale -= 5; return '밀서가 들켜 내통한 자들이 처형되었다.'; } },
  flood: { n:'수공', gl:'수', side:'att', siege:1, ok:() => TERRAIN[B_.to]==='river', d:() => '강둑을 터 물을 성으로 끌어들인다. 성벽이 무르고 수비군이 물에 잠긴다.', ch:(B,mi,fi) => clamp(.5 + (mi - fi)/150, .2, .9),
    go:(B,m,f,t,ok) => { if (ok){ t.wall = Math.max(5, t.wall - 25); f.troops = Math.round(f.troops*.9); B.wallK = .6; return '강물이 성을 덮쳤다! 성벽이 무너지고 수비군이 떠내려간다.'; } m.troops = Math.round(m.troops*.96); return '물길을 잘못 잡아 아군 진영이 잠겼다.'; } },
  rams: { n:'공성 병기', gl:'차', side:'att', siege:1, cost:150, ok:() => true, d:() => '충차와 운제를 만든다 (금 150). 성벽의 힘이 절반으로 준다. 반드시 통한다.', ch:() => 1,
    go:(B) => { B.wallK = Math.min(B.wallK ?? 1, .5); return '충차가 성문을 두드리고 운제가 성벽에 걸렸다.'; } },
  lure: { n:'유인', gl:'유', side:'att', siege:1, ok:(B,t,f) => f.st.m > f.st.i, d:(B,t,f) => `${f.name}은(는) 용맹하나 꾀가 얕다. 거짓으로 물러나 성 밖으로 끌어낸다. 통하면 첫 합은 성벽 없이 싸운다.`, ch:(B,mi,fi) => clamp(.35 + (mi - fi)/100, .15, .85),
    go:(B,m,f,t,ok) => { if (ok){ B.lure = 1; B.field = 1; f.morale -= 8; return '적장이 성문을 열고 뛰쳐나왔다! 성벽 밖에서 맞붙는다.'; } m.morale -= 6; return '적장은 성문을 열지 않았다. 헛걸음이다.'; } },
  rain: { n:'화살비', gl:'시', side:'def', siege:1, ok:() => true, d:() => '성가퀴마다 궁수를 세운다. 성벽의 힘이 커지고 적 사기가 합마다 떨어진다.', ch:() => 1,
    go:(B) => { B.wallK = 1.6; B.per = { att:-5 }; return '성벽 위에 궁수가 빽빽이 섰다.'; } },
  scorch: { n:'청야', gl:'야', side:'def', siege:1, ok:() => true, d:() => '성 밖 들판의 곡식을 거두고 우물을 메운다. 적의 군량이 줄어 오래 버티지 못한다.', ch:() => 1,
    go:(B,m,f) => { const L = (B.armies||[]).map(armyById).filter(Boolean); L.forEach(a => a.food = Math.max(0, a.food - 2)); const low = L.some(a => a.food <= 1); if (low){ f.morale -= 15; B.per = { att:-6 }; } return low ? '들판이 텅 비었다. 적의 군량이 바닥을 보인다.' : '들판을 비웠다. 적이 군량을 아끼기 시작한다.'; } },
  oil: { n:'끓는 기름', gl:'유', side:'def', siege:1, ok:() => true, d:() => '성벽 위에 기름 솥과 바위를 올린다. 첫 합에 성벽을 오르는 적이 크게 다친다.', ch:() => 1,
    go:(B) => { B.oil = 1; return '기름 솥이 끓기 시작했다.'; } },
  empty: { n:'공성계', gl:'공', side:'def', siege:1, ok:(B,t,f,m) => m.troops < f.troops*.5 && Math.max(me().i, strategistFor(B).i) >= 75, d:(B,t,f) => `성문을 활짝 열고 성루에서 거문고를 탄다. ${f.name}이(가) 복병을 의심하면 그대로 물러간다. 들키면 사기가 무너진다.`, ch:(B,mi,fi) => clamp(.3 + (mi - fi)/80, .1, .85),
    go:(B,m,f,t,ok) => { if (ok){ B.emptyWin = 1; return `${f.name}이(가) 성문 안을 한참 노려보더니 군을 돌렸다!`; } m.morale -= 20; return '적이 꿰뚫어 보고 활짝 열린 성문으로 몰려든다!'; } },
  sally: { n:'결사대', gl:'사', side:'def', siege:1, ok:() => true, d:() => '밤에 성문을 열고 결사대를 내보낸다. 통하면 적 진영이 불타고, 실패하면 결사대를 잃는다.', ch:(B,mi,fi,m,f) => clamp(.4 + (m.st.m - f.st.l)/150, .15, .85),
    go:(B,m,f,t,ok) => { if (ok){ f.morale -= 18; f.troops = Math.round(f.troops*.94); return '결사대가 적 진영에 불을 지르고 돌아왔다!'; } m.troops = Math.round(m.troops*.92); return '결사대가 매복에 걸려 돌아오지 못했다.'; } },
  ambushF: { n:'매복', gl:'복', side:'any', siege:0, ok:() => TERRAIN[B_.to]==='mountain', d:() => '산길 양쪽 숲에 병사를 숨긴다. 통하면 적 사기가 무너지고 기습이 잘 통한다.', ch:(B,mi,fi) => clamp(.45 + (mi - fi)/120, .2, .9),
    go:(B,m,f,t,ok) => { if (ok){ f.morale -= 15; B.boost = { side:B.ps, tac:'ambush', k:1.5 }; return '숲에서 함성이 터졌다! 적의 대열이 흐트러진다.'; } return '적 척후가 복병을 찾아냈다.'; } },
  fireF: { n:'화공 준비', gl:'화', side:'any', siege:0, ok:() => true, d:() => '바람을 기다려 섶과 기름을 쌓는다. 첫 화공이 1.6배, 역풍이 없다.', ch:() => 1,
    go:(B) => { B.boost = { side:B.ps, tac:'fire', k:1.6 }; return '섶더미 위로 바람이 적진 쪽으로 분다.'; } },
  backwater: { n:'배수진', gl:'배', side:'any', siege:0, ok:(B,t,f,m) => m.troops < f.troops, d:() => '강을 등지고 진을 친다. 물러날 곳이 없으니 사기가 크게 오르지만, 지면 더 크게 진다.', ch:() => 1,
    go:(B,m) => { m.morale = Math.min(130, m.morale + 30); B.backwater = 1; return '병사들이 이를 악물었다. 살길은 앞에만 있다.'; } }
};
for (const P of Object.values(PLANS)) P.gl = ({ '고사 작전':'굶', '땅굴':'굴', '내응':'내', '수공':'물', '공성 병기':'충', '유인':'꾀', '화살비':'살', '청야':'청', '끓는 기름':'기', '공성계':'빈', '결사대':'결', '매복':'매', '화공 준비':'불', '배수진':'배' })[P.n] || P.n[0];
let B_ = null;
function planOffers(B){
  B_ = B;
  const t = city(B.to), m = B[B.ps], f = B.ps==='att' ? B.def : B.att, siege = isSiege(B);
  const ks = Object.keys(PLANS).filter(k => { const P = PLANS[k]; if (P.siege && !siege) return false; if (!P.siege && siege) return false; if (P.side!=='any' && P.side!==B.ps) return false; try { return P.ok(B, t, f, m); } catch(e) { return false; } });
  const prio = k => (k==='starve' || k==='flood' || k==='empty' || k==='ambushF') ? 0 : 1;
  const R = seeded(hashStr(B.to + G.year + G.month));
  return ks.sort((a, b) => prio(a) - prio(b) || R() - .5).slice(0, 3);
}
function planDo(k){
  const B = G.battle; if (!B || B.planDone) return;
  B.planDone = 1; B_ = B;
  if (!k || !PLANS[k]){ B.log = ['작전 없이 정면으로 맞선다.']; return; }
  const P = PLANS[k], t = city(B.to), m = B[B.ps], f = B.ps==='att' ? B.def : B.att, S = strategistFor(B);
  if (P.cost){ if (G.gold < P.cost){ B.planDone = 0; return toast('금이 모자란다.', [], true); } G.gold -= P.cost; }
  const mi = Math.max(me().i, S.i), fi = f.st.i;
  const ok = Math.random() < Math.min(.95, P.ch(B, mi, fi, m, f) + (P.ch(B, mi, fi, m, f) < 1 ? (B.intel||0) : 0));
  const line = P.go(B, m, f, t, ok);
  m.morale = clamp(m.morale, 0, 130); f.morale = clamp(f.morale, 0, 130);
  B.plan = { k, ok }; B.log = [`${S.n}의 계책 「${P.n}」 — ${line}`];
  Snd.sfx(ok ? 'skill' : 'bad');
  if (B.emptyWin){ B.done = true; B.winner = 'def'; B.planOnly = 1; finishBattle(); }
}
function planHtml(B){
  const ks = B.planKs || (B.planKs = planOffers(B));
  const S = strategistFor(B), t = city(B.to), f = B.ps==='att' ? B.def : B.att, mi = Math.max(me().i, S.i);
  B_ = B;
  const intel = `<div class="intel"><span>적 병력 <b>${fmt(f.troops)}</b></span>${isSiege(B) ? `<span>성벽 <b>${t.wall}</b></span><span>성 안 군량 <b class="${grainOf(t) <= 2 ? 'bad' : ''}">${grainOf(t)}개월</b></span>` : ''}<span>적장 지략 <b>${SV(f.st.i)}</b></span></div>`;
  const card = k => { const P = PLANS[k], c0 = P.ch(B, mi, f.st.i, B[B.ps], f), ch = c0 >= 1 ? 1 : Math.min(.95, c0 + (B.intel||0)); return `<button class="tac" data-plan="${k}"><b><span class="gl">${P.gl}</span>${P.n}${ch >= 1 ? ' <span class="chip up">확실</span>' : ` <span class="chip ${ch >= .6 ? 'up' : ch < .35 ? 'down' : ''}">성공 ${Math.round(ch*100)}%</span>`}</b><small>${esc(P.d(B, t, f))}</small></button>`; };
  return `<div class="plan"><div class="mhead"><span class="seal w2">작전</span><b>작전 회의</b></div>
    <div class="row" style="gap:8px;align-items:flex-start">${pp(S, 44)}<p class="small" style="margin:0"><b>${esc(S.n)}</b>: ${S.id===G.pid ? '(스스로 계책을 짠다)' : ks.length ? `"${pick(['적의 약점이 보입니다.', '정면으로 부딪치기 전에 쓸 수가 있습니다.', '이렇게 해 보시지요.'])}"` : '"뾰족한 수가 보이지 않습니다. 정면으로 맞서시지요."'}</p></div>
    ${intel}<div class="tacs jail">${ks.map(card).join('')}</div>
    ${B.melee && B.melee.done ? `<div class="card" style="background:#eef6ea"><b class="small">난전 결과</b><div class="tiny">${B.melee.lines.map(esc).join('<br>')}</div></div>` : `<button class="thplan" data-melee="1"><span class="mg" style="--c:#a3322a">난</span><span class="grow"><small>직접 싸움터를 달린다 · 약 80초 · 싸움마다 한 번</small><b>난전 — 식량고·고지·적장을 노린다</b></span><span class="mch">›</span></button>`}
    <button class="btn2" data-plan="">작전 없이 싸운다</button></div>`;
}
/* 결정적 순간: 합 사이에 가끔 찾아오는 선택 */
const MOMENTS = {
  challenge: { ok:(B,m,f) => f.gid && !m.duel, t:(B,m,f) => `적장 ${J(f.name,'이')} 홀로 진 앞으로 나와 외친다. "나와 겨룰 자 없느냐!"`,
    c:[['일기토에 응한다', '무용 승부. 이기면 적 사기가 크게 꺾인다'], ['화살 세례로 답한다', '적 사기 -6, 아군 사기 -4']] },
  wind: { ok:() => true, t:() => '바람의 방향이 바뀌었다. 적진 쪽으로 거세게 분다.',
    c:[['다음 합에 화공을 준비한다', '다음 합 화공 위력 ×1.5, 역풍 없음'], ['신경 쓰지 않는다', '']] },
  flank: { ok:() => true, t:(B,m,f) => `${f.name}의 진형 옆구리가 비었다!`,
    c:[['별동대로 우회한다', '성공하면 적 사기 -18·병력 감소, 실패하면 아군 손실'], ['진형을 지킨다', '']] },
  rally: { ok:(B,m) => m.morale < 60, t:() => '아군의 기세가 흔들린다. 병사들이 뒤를 돌아본다.',
    c:[['직접 선두에 선다', '사기 +22, 체력 감소 위험'], ['북을 울려 다독인다', '사기 +8']] },
  gate: { ok:B => isSiege(B) && B.ps==='att' && city(B.to).wall < 50, t:() => '무너진 성벽 틈으로 성문이 잠시 열렸다!',
    c:[['결사대를 밀어 넣는다', '성공하면 수비군 큰 타격'], ['기다린다', '']] },
  sally: { ok:B => isSiege(B) && B.ps==='def', t:(B,m,f) => `${f.name}의 진영이 밤이 되자 느슨해졌다.`,
    c:[['야습을 나간다', '성공하면 적 사기 -20, 실패하면 아군 손실'], ['성문을 굳게 닫는다', '아군 사기 +5']] }
};
function pickMoment(B){
  if ((B.moments||0) >= 2 || Math.random() > .45) return;
  const m = B[B.ps], f = B.ps==='att' ? B.def : B.att;
  const ks = Object.keys(MOMENTS).filter(k => MOMENTS[k].ok(B, m, f) && !(B.seen||[]).includes(k));
  if (!ks.length) return;
  const k = pick(ks);
  B.moment = k; B.moments = (B.moments||0) + 1; B.seen = [...(B.seen||[]), k];
}
function momentDo(i){
  const B = G.battle; if (!B || !B.moment) return;
  const k = B.moment, m = B[B.ps], f = B.ps==='att' ? B.def : B.att, side = B.ps;
  B.moment = null; const L = [];
  if (k==='challenge'){ if (i===0) return duel(); f.morale = Math.max(0, f.morale-6); m.morale = Math.max(0, m.morale-4); L.push('화살비가 쏟아지자 적장은 물러났지만, 병사들 사이에 겁쟁이라는 소리가 돈다.'); }
  if (k==='wind'){ if (i===0){ B.boost = { side, tac:'fire', k:1.5 }; L.push('불화살과 기름을 준비시켰다. 다음 합에 화공을 펼치면 바람을 탄다.'); } else L.push('바람은 그대로 지나갔다.'); }
  if (k==='flank'){ if (i===0){ const p = clamp(.35 + m.st.l/250 + (m.u==='cav' ? .15 : 0), .2, .85);
      if (Math.random() < p){ f.morale = Math.max(0, f.morale-18); const d = Math.round(f.troops*.06); f.troops -= d; L.push(`별동대가 적의 옆구리를 꿰뚫었다! 적 -${fmt(d)}, 적 사기가 흔들린다.`); }
      else { const d = Math.round(m.troops*.05); m.troops -= d; m.morale = Math.max(0, m.morale-8); L.push(`우회가 간파당했다. 별동대가 포위되어 -${fmt(d)}.`); } } else L.push('진형을 흐트러뜨리지 않았다.'); }
  if (k==='rally'){ if (i===0){ m.morale = Math.min(130, m.morale+22); const h = Math.round(rnd(2,9)); PlayerHP.add(-h); L.push(`그대가 칼을 들고 앞장서자 병사들이 함성을 질렀다! 사기 +22, 체력 -${h}`); } else { m.morale = Math.min(130, m.morale+8); L.push('북소리에 병사들이 다시 대열을 갖췄다. 사기 +8'); } }
  if (k==='gate'){ if (i===0){ if (Math.random() < .5 + m.st.m/400){ const d = Math.round(f.troops*.12); f.troops -= d; f.morale = Math.max(0, f.morale-15); L.push(`결사대가 성문 안으로 뛰어들었다! 수비군 -${fmt(d)}`); }
      else { const d = Math.round(m.troops*.06); m.troops -= d; L.push(`성문이 다시 닫혔다. 결사대 -${fmt(d)}`); } } else L.push('성문은 곧 다시 닫혔다.'); }
  if (k==='sally'){ if (i===0){ if (Math.random() < .4 + m.st.i/300){ f.morale = Math.max(0, f.morale-20); const d = Math.round(f.troops*.05); f.troops -= d; L.push(`야습 성공! 적 진영에 불길이 치솟는다. 적 -${fmt(d)}`); }
      else { const d = Math.round(m.troops*.07); m.troops -= d; L.push(`적이 대비하고 있었다. 야습대 -${fmt(d)}`); } } else { m.morale = Math.min(130, m.morale+5); L.push('성문을 굳게 닫고 병사들을 쉬게 했다.'); } }
  B.log = L;
  checkEnd(B);
  if (B.done) finishBattle();
}
function blockade(){
  const B = G.battle; if (!B || B.done || !isSiege(B) || B.ps!=='att') return;
  const t = city(B.to);
  t.wall = Math.max(0, t.wall - 5); t.morale = Math.max(0, (t.morale??100) - 6);
  B.done = true; B.blockade = true;
  B.res = { lines:[`공격하지 않고 ${J(t.n,'을')} 단단히 에워쌌다. 성벽 ${t.wall}, 수비 사기 ${Math.round(t.morale)}.`], chips:[['성벽 -5', true], ['적 사기 -6', true]], win:false, captive:null };
  G.phase = 'battleEnd';
}
function autoBattle(){
  const B = G.battle; if (!B || B.done) return;
  if (B.stage==='unit'){ const mine = B[B.ps]; setUnit(mine, aiUnit(mine, B.to, (B.ps==='att'?B.def:B.att).u)); B.stage = null; }
  B.auto = true; B.moment = null;
  while (!B.done){ const mine = B[B.ps]; const t = aiTac(mine); playerTactic(t); }
}
/* ---- 일기토 신청: 적장이 받을지 정한다 (2026-12-06 사장님 "무조건 일기토가 되면 안 된다")
   받을 확률 = 기본 0.55 + 무력 차이(적이 강할수록 잘 받음) + 성향 + 특성 − 병력이 크게 앞서면 굳이 안 받음 − 군주는 몸을 사림. 한 전투에 한 번만 청할 수 있다 */
const DuelAsk = {
  PERS: { yongjang:.3, uiri:.15, yasim:.1, gyohwal:-.1, sinjung:-.2, onhwa:-.25 },
  NO: { yongjang:'오늘은 네놈 목을 칠 때가 아니다. 군을 물려라!', uiri:'장수의 목숨은 병사들의 것이다. 함부로 걸 수 없다.', yasim:'내 목숨은 천하를 위해 아껴 두겠다.', gyohwal:'하하, 그런 수에 넘어갈 줄 알았느냐?', sinjung:'필부의 용기에 응할 까닭이 없다.', onhwa:'무의미한 피는 흘리지 않겠소.' },
  chance(B){ const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att, fp = foe.gid && G.people[foe.gid]; if (!fp) return 0;
    const my = me().m + (me().tr==='맹장' ? 10 : 0), fm = foe.st.m + (fp.tr==='맹장' ? 5 : 0), r = (foe.troops||1)/Math.max(1, mine.troops||1);
    return clamp(.55 + (fm - my)/80 + (DuelAsk.PERS[persOf(fp)]||0) + (fp.tr==='맹장' ? .25 : 0) - (r > 1.5 ? .15 : 0) - (aliveFacs().some(f => f.ruler===fp.id) ? .15 : 0), .08, .97); },
  label(B){ const c = DuelAsk.chance(B); return c >= .7 ? '응할 듯하다' : c >= .4 ? '응할지 모른다' : '거절할 듯하다'; },
  hard(B){ const foe = B.ps==='att' ? B.def : B.att, d = foe.st.m - me().m; return d <= -10 ? '쉬움' : d <= 10 ? '대등' : d <= 20 ? '어려움' : d <= 30 ? '매우 어려움' : '무모함'; },
  /* 청한다 → 받으면 true. 거절하면 기록·사기 변화·대사 */
  ask(B){ const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att, fp = foe.gid && G.people[foe.gid]; if (!fp) return false;
    if (Math.random() < DuelAsk.chance(B)) return true;
    mine.duel = true; const coward = foe.st.m < me().m;
    mine.morale = Math.min(130, (mine.morale||80) + (coward ? 8 : 3)); if (coward) foe.morale = Math.max(0, (foe.morale||80) - 6);
    B.log.push(`${J(foe.name,'이')} 일기토를 거절했다.${coward ? ' 적진에서 웅성거림이 인다. (적 사기 −6)' : ''}`);
    talkQ({ title:'일기토 거절', bg:fieldBg(), lines:[[fp.id, DuelAsk.NO[persOf(fp)] || DuelAsk.NO.sinjung]] }); toast(`${J(foe.name,'이')} 일기토를 거절했다`); return false; }
};
/* ---- 삼국지 천하대결: 결전을 실시간 전투 화면(battle/)에서 치른다. 상황을 보내고 결과(손실 비율·승패)를 받아 그대로 반영 ---- */
/* 체형 그림: gkang 날렵한 창수 · ghan 수염 난 거구(방패) · gcheol 중갑 거한 · gmuk 키 큰 흑갑 · gwi 도포 검객 · gjin 책사 · gbaek 여장수 · gyun 기마(기병 대장일 때 전투 쪽에서) */
const BODY = { own: new Set('guanyu zhaoyun sunce yuanshao zhangfei lvbu liubei cao machao huangzhong zhugeliang sunquan zhouyu simayi xiahoudun zhangliao xuchu dianwei ganning taishici dongzhuo jiangwei weiyan luxun lumeng sunfuren zhanghe xuhuang xiahouyuan caoren yanliang wenchou huaxiong pangtong guojia menghuo pangde'.split(' ')), /* 전용 전투 그림이 있는 인물 → 'g'+id (battle/anim). tools/hero/hero_sheet.py가 추가함 */
  over: { menghuo:'gcheol', xuchu:'ghan', dianwei:'ghan', zhangfei:'ghan', huangzhong:'ghan', lvbu:'gmuk', taishici:'gmuk', zhaoyun:'gkang', machao:'gkang', zhugeliang:'gjin', simayi:'gjin', zhouyu:'gwi', luxun:'gwi' },
  rules: [[p => p.female, 'gbaek'], [p => p.i >= 85 && p.m < 72, 'gjin'], [p => p.m >= 93, 'gcheol'], [p => p.m >= 86 && p.l >= 78, 'gmuk'], [p => p.m >= 80, 'ghan'], [p => p.i >= 78 && p.m < 80, 'gwi']] };
/* 수군전 (2026-12-22): 강을 낀 성의 성 밖 싸움·원군 요격·거병은 배 싸움으로. 공성·수성은 그대로 */
const NAVY = { on: B => TERRAIN[B.to]==='river' && !(isSiege(B) && city(B.to).wall > 0 && !B.field) };
/* 2026-12-31 대군 전투(field/): 성을 치거나 지키면 성 전투, 평야면 평야 전투, 강이면 배 싸움을 새 화면으로 연다(사장님 "우리 전투씬에 맞게 녹여서").
   일기토·난전과, 설정에서 「예전 전투 화면」을 켰을 때는 battle/ 그대로. 새 화면이 열리지 않는 기기도 예전 화면으로 넘어간다 */
const FieldRT = {
  KINDS: new Set(['field', 'naval', 'siege']), WAIT: 30000, broken: false,
  old: () => FieldRT.broken || opt().oldbt || /[?&]oldbt=1/.test(location.search), /* 주소 뒤 oldbt=1 은 예전 전투 시험용 */
  use: req => !FieldRT.old() && FieldRT.KINDS.has(req.kind),
  /** 병종 그림을 미리 받아 둔다(3D 화면은 폰 메모리를 쓰므로 미리 띄우지 않는다) */
  warm(){ if (FieldRT.old()) return; for (const n of ['field.min.js', 'atlas.webp', 'props.webp', 'trees.webp', ...['infantry', 'spearman', 'archer', 'cavalry', 'gen_a'].flatMap(u => [`units/${u}.webp`, `units/${u}.json`])]) fetch('field/' + n).catch(() => {}); },
  make(){ const fr = document.createElement('iframe'); fr.src = 'field/?ext=1'; fr.allow = 'autoplay'; document.body.appendChild(fr); return fr; }
};
const RT = {
  open(){
    const B = G.battle; if (!B || B.done) return;
    if (B.stage==='unit'){ const mine = B[B.ps]; setUnit(mine, aiUnit(mine, B.to, (B.ps==='att'?B.def:B.att).u)); B.stage = null; }
    const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att, t = city(B.to);
    const req = { title: NAVY.on(B) ? `${t.n} 수군전` : B.field ? `${t.n} 성 밖 싸움` : B.relief ? `${t.n} 원군 요격` : isSiege(B) ? `${t.n} ${B.ps==='att' ? '공성전' : '수성전'}` : `${t.n} 전투`, kind: NAVY.on(B) ? 'naval' : isSiege(B) && t.wall > 0 && !B.field ? 'siege' : 'field', ps: B.ps,
      my: { troops: Math.round(mine.troops), name: mine.name, unit: mine.u }, foe: { troops: Math.round(foe.troops), name: foe.name, unit: foe.u }, terrain: TERRAIN[B.to] || 'plain' };
    /* 장수·도우미·사기·훈련·계책을 함께 보낸다 (전투에서 계책 성공 여부를 다시 판정하지 않음) */
    const gen = s => ({ gid: s.gid || null, name: s.name, m: s.st.m, i: s.st.i, l: s.st.l, img: RT.img(s.gid), look: RT.body(s.gid), gear: s.gid && G.people[s.gid] ? Armory.battle(G.people[s.gid]) : [] }); /* 2026-12-06 장착 장비 → 전투 효과 */
    req.v = 2; req.battleId = `${G.year}-${G.month}-${B.to}-${B.round}`; req.city = B.to; req.region = RT.region(B.to); /* 2026-12-07 지역별 지형 소품 */ req.season = ['겨울','겨울','봄','봄','봄','여름','여름','여름','가을','가을','가을','겨울'][(G.month||1)-1];
    req.my.general = gen(mine); req.foe.general = B.duelCap && B.duelCap===foe.gid ? null : gen(foe); /* 일기토에서 사로잡은 적장은 전장에 다시 나오지 않음 */ req.my.morale = mine.morale; req.foe.morale = foe.morale; req.my.train = mine.train; req.foe.train = foe.train; req.wall = t.wall || 0;
    const named = (x, k) => (x.helpers || []).slice(0, k).map(n => { const p = Object.values(G.people).find(q => q.n===n); return p ? { gid: p.id, name: p.n, m: p.m, i: p.i, l: p.l, img: RT.img(p.id), look: RT.body(p.id) } : { name: n, m: 60, i: 60, l: 60 }; }); req.my.helpers = named(mine, 4); req.foe.helpers = named(foe, 5); /* 적의 부장들도 대군 전투에서 부대를 이끈다 */
    for (const [o, x] of [[req.my, mine], [req.foe, foe]]){ const f = x.fid || (G.people[x.gid] || {}).fac, F = G.facs[f]; if (F){ o.flag = facFlag(f); const r = person(F.ruler); if (r) o.army = F.nm ? F.nm + '군' : r.n + '군'; } } /* 깃발 글자와 군대 이름(대군 전투) */
    /* 2027-01-01 정예 부대와 기병 비율: 새 전투에서 그 이름의 부대가 나오고 기병 수가 달라진다 */
    for (const [o, x] of [[req.my, mine], [req.foe, foe]]){ const e = Elite.of(B, x.fid); o.cav = Horse.of(x); if (e){ const ti = TI[TERRAIN[B.to] || 'plain'] || 0; o.elite = { n:CORPS[e.k].n, men:e.n, v:CORPS_V[e.k], k:Elite.mul(e, ti, x.fid) }; } }
    req.boost = B.boost && B.boost.tac ? { mine: B.boost.side===B.ps, tac: B.boost.tac, k: B.boost.k || 1 } : null;
    RT.frame(req, res => RT.apply(res));
  },
  /* 전투 화면 미리 불러 두기: 게임 시작 몇 초 뒤 화면 밖에 몰래 띄워 두면(그림·동작까지 준비), 단추를 눌렀을 때 바로 시작한다.
     한 번 싸운 전투 화면은 버리고 새로 준비한다(전투 상태가 남지 않게) */
  fr: null, ready: false,
  /** 전략 지도 위치 → 지역(전투 지형 소품 고르기용). 지도 x 17~160, y 13~153 */
  region(cid){ const c = city(cid); if (!c) return 'central'; const { x, y } = c; return y < 45 ? 'north' : x < 60 ? (y > 80 ? 'southwest' : 'west') : y >= 95 ? 'south' : x >= 100 && y >= 70 ? 'east' : 'central'; },
  img(id){ const p = id && G.people[id], L = p && lookOf(p); return L && L.img ? L.img : null; },
  /** 전투 체형 (2026-12-07 사장님  caoren huaxiong guojia pangde"덩치 큰·수염·키 큰·여성 장수"): 장수마다 그림을 따로 만들 수 없어 8가지 체형 그림을 나눠 쓰고 이름표로 구분한다 */
  body(id){ const p = id && G.people[id]; if (!p) return null; if (BODY.own.has(id)) return 'g' + id; if (BODY.over[id]) return BODY.over[id]; for (const [ok, k] of BODY.rules) if (ok(p)) return k; return 'gkang'; }, /* 전략 화면 초상화 파일 이름 (portraits/<img>.webp) */
  warm(){
    if (SIM || RT.fr) return;
    const fr = document.createElement('iframe'); fr.src = 'battle/?ext=1'; fr.allow = 'autoplay'; fr.tabIndex = -1; fr.setAttribute('aria-hidden', 'true');
    fr.style.cssText = 'position:fixed;left:-200vw;top:0;width:100vw;height:100vh;border:0;visibility:hidden;pointer-events:none;z-index:9999;display:block;background:#000';
    RT.fr = fr; RT.ready = false; document.body.appendChild(fr);
  },
  /* 전투 화면을 띄우고 결과 하나만 받는다 (같은 battleId 결과는 한 번만 정산) */
  frame(req, done){
    if (document.getElementById('rtWrap')) return;
    const field = FieldRT.use(req); if (!field) RT.warm(); const fr = field ? FieldRT.make() : RT.fr; let up = !field && RT.ready;
    const wrap = document.createElement('div'); wrap.id = 'rtWrap'; wrap.style.cssText = 'position:fixed;inset:0;z-index:9998;background:#120e0a;display:grid;place-items:center;color:#e9dcc0;font-size:15px;letter-spacing:2px';
    wrap.innerHTML = '<div style="text-align:center"><div style="font-size:22px;font-weight:800;margin-bottom:10px">전장으로 향하는 중</div><div style="opacity:.7">처음 한 번은 그림을 받느라 조금 걸립니다</div></div>'; document.body.appendChild(wrap);
    fr.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;display:block;z-index:9999;background:transparent';
    const calm = document.createElement('style'); calm.textContent = 'body>*:not(iframe):not(#rtWrap){visibility:hidden!important}body>*:not(iframe):not(#rtWrap) *{animation-play-state:paused!important;visibility:hidden!important}'; wrap.appendChild(calm); /* 싸우는 동안 뒤의 지도는 그리지 않는다(wrap 이 사라지면 함께 풀린다) */
    fr.removeAttribute('aria-hidden'); fr.tabIndex = 0;
    const send = () => fr.contentWindow.postMessage({ type:'sgtd-battle', req }, location.origin);
    const old = () => { if (up) return; FieldRT.broken = true; clearTimeout(late); window.removeEventListener('message', onMsg); wrap.remove(); fr.remove(); RT.frame(req, done); }, late = field ? setTimeout(() => old(), FieldRT.WAIT) : 0; /* 새 화면이 안 열리면 예전 전투로 */
    const H = { 'sgtd-fallback': old, 'sgtd-ready': () => { up = true; clearTimeout(late); if (!field) RT.ready = true; send(); },
      'sgtd-result': d => { if (!d.res || d.res.battleId!==req.battleId) return; window.removeEventListener('message', onMsg); wrap.remove(); fr.remove(); if (!field){ RT.fr = null; RT.ready = false; } try { done(d.res); } catch(e){ console.error('rt result', e); Safe.errLine('전투 결과 반영: ' + e.message); if (G.battle && !G.battle.done){ G.battle.stage = 'unit'; G.battle.planDone = true; } save(); render(); } if (!field) setTimeout(() => RT.warm(), 1500); } }; /* 결과 반영이 실패해도 전투 창이 멈춘 채 남지 않게: 빠른 결판으로 이어 갈 수 있다 */
    const onMsg = e => { if (e.origin!==location.origin || !e.data || e.source!==fr.contentWindow) return; const f = H[e.data.type]; if (f) f(e.data); }; /* 전투 화면이 보내는 말 → 처리 표 */
    window.addEventListener('message', onMsg);
    if (up) send();
  },
  onReady(e){ if (RT.fr && e.source===RT.fr.contentWindow && e.data && RT.READY.has(e.data.type)) RT.ready = true; },
  READY: new Set(['sgtd-ready']),
  /* 일기토를 실시간 결투로: 두 장수만 결투장 안, 병사들은 둘러서서 구경. 결과(승·패·무, 남은 체력)는 기존 일기토 정산(duelFinish)에 그대로 */
  duel(){
    const B = G.battle; if (!B || B.done || !B.ds) return; const ds = B.ds, foe = B.ps==='att' ? B.def : B.att, t = city(B.to), m = me();
    const req = { v: 2, kind: 'duel', ps: B.ps, title: `${t.n} 일기토`, battleId: `${G.year}-${G.month}-${B.to}-${B.round}-duel`, terrain: TERRAIN[B.to] || 'plain',
      my: { troops: Math.round(B[B.ps].troops), name: B[B.ps].name, unit: B[B.ps].u, general: { gid: G.pid || null, name: m.n, m: ds.my, i: ds.mi, l: m.l, img: RT.img(G.pid), look: RT.body(G.pid), gear: Armory.battle(m) }, hp: ds.mh },
      foe: { troops: Math.round(foe.troops), name: foe.name, unit: foe.u, general: { gid: foe.gid || null, name: foe.name, m: ds.fm, i: ds.fi, l: foe.st.l, img: RT.img(foe.gid), look: RT.body(foe.gid), wpn: ds.fw, tr: (foe.gid && G.people[foe.gid] || {}).tr || null, gear: foe.gid && G.people[foe.gid] ? Armory.battle(G.people[foe.gid]) : [] }, hp: ds.fh } };
    RT.frame(req, res => RT.duelApply(res));
  },
  /* 결전 전에 바로 일기토 신청 → 실시간 결투 화면 */
  duelNow(){
    const B = G.battle; if (!B || B.done || B.ds) return; const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att; if (mine.duel || !foe.gid) return;
    if (!DuelAsk.ask(B)){ save(); render(); return; } /* 적장이 거절할 수도 있다 */
    const n = (G.talks||[]).length; B.rtDuel = true; duelStart(B); /* 병종 고르기 단계는 그대로 둔다 → 일기토 뒤에도 「실시간 전투」 단추가 남음 */ if (G.talks) G.talks.length = n; /* 카드 일기토 소개 대화는 건너뜀 (전투 화면이 소개를 보여 줌) */
    save(); render(); RT.duel();
  },
  duelApply(res){
    const B = G.battle; if (!B || B.done || !B.ds) return; const ds = B.ds, h0 = [ds.mh, ds.fh];
    ds.mh = clamp(Math.round(100*(res.myHpR ?? 1)), 0, 100); ds.fh = clamp(Math.round(100*(res.foeHpR ?? 1)), 0, 100);
    const out = res.out==='win' || res.out==='lose' || res.out==='draw' ? res.out : 'draw';
    ds.rounds.push({ k: out==='win' ? 'w' : out==='lose' ? 'l' : 'd', mh: ds.mh, fh: ds.fh, sp: null, tac: null, h0 });
    duelFinish(B, out);
    if (!B.done && !B.tb){ B.stage = 'unit'; B.planDone = true; } /* 실시간 일기토 뒤엔 「실시간 전투」 단추가 있는 화면으로 (빠른 결판으로 넘어가지 않게) */
    save(); render();
  },
  /* 난전: 실시간 전투 엔진의 「난전 모드」(80초, 장수+정예, 목표 셋). 결과는 meleeApply로 예전과 같은 보너스 */
  melee(hid){
    const B = G.battle; if (!B || B.done || (B.melee && B.melee.done)) return; const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att, t = city(B.to), hp_ = person(hid) || me();
    const TR = meleeTier(B), SC = meleeScene(B), gen = s => s ? ({ gid: s.id || null, name: s.n, m: s.m, i: s.i, l: s.l, img: RT.img(s.id), look: RT.body(s.id) }) : null, fp = foe.gid && person(foe.gid);
    const req = { v: 2, kind: 'melee', ps: B.ps, title: `${t.n} ${SC.n}`, battleId: `${G.year}-${G.month}-${B.to}-${B.round}-melee`, terrain: TERRAIN[B.to] || 'plain',
      season: ['겨울','겨울','봄','봄','봄','여름','여름','여름','가을','가을','가을','겨울'][(G.month||1)-1],
      melee: { scene: SC.k, wx: SC.wx, wd: SC.wd, tierName: TR.n, tier: { k: TR.k, cap: TR.cap, dmg: TR.dmg, hp: TR.hp, rein: TR.rein, T: TR.T } },
      my: { troops: Math.round(mine.troops), name: mine.name, unit: mine.u, general: gen(hp_), morale: mine.morale, train: mine.train }, foe: { troops: Math.round(foe.troops), name: foe.name, unit: foe.u, general: fp ? gen(fp) : { gid: null, name: foe.name, m: foe.st.m, i: foe.st.i, l: foe.st.l }, morale: foe.morale } };
    RT.frame(req, res => { const G2 = G.battle; if (!G2 || G2!==B) return; meleeApply(B, { kills: res.kills|0, depot: !!res.depot, hills: Math.min(2, res.hills|0), boss: !!res.boss, dead: !!res.dead }, hp_); save(); render(); });
  },
  apply(res){
    const B = G.battle; if (!B || B.done) return; const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att;
    mine.troops = Math.max(0, Math.round(mine.troops*(1 - res.myLossR))); foe.troops = Math.max(0, Math.round(foe.troops*(1 - res.foeLossR)));
    mine.morale = clamp(Math.round((mine.morale ?? 80) + (res.win ? 10 : -25)), 0, 100); foe.morale = clamp(Math.round((foe.morale ?? 80) + (res.win ? -30 : 5)), 0, 100);
    B.log.push(`실시간 전투 ${res.win ? '승리' : '패배'} · 아군 ${Math.round(res.myLossR*100)}% · 적군 ${Math.round(res.foeLossR*100)}% 잃음`);
    if (res.foeGeneralDown && foe.gid){ B.log.push(`${J(foe.name,'을')} 전장에서 쓰러뜨렸다!`); hurtGen(foe.gid, 25, city(B.to).n); if (res.win && mine.isPlayer){ const L = Armory.loot(foe.gid, 0.45, '쓰러뜨린'); if (L) B.log.push(L); } } /* 2026-12-06 적장 격파 → 장비 전리품 45% */ /* 적장 부상·전사 판정은 난세2 기존 규칙(hurtGen) */
    if (res.heroDown && mine.isPlayer) B.log.push('그대가 전장에서 쓰러졌다가 겨우 몸을 일으켰다.');
    if (B.field){ /* 성 밖 싸움 한 합: 끝나면 수비군은 성 안으로, 다음은 공성전 (한쪽이 무너졌으면 그대로 끝) */
      B.round++; Sortie.after(B, res.win ? B.ps : (B.ps==='att' ? 'def' : 'att')); checkEnd(B);
      if (!B.done){ B.stage = 'unit'; B.planDone = true; save(); render(); return; }
      finishBattle(); save(); render(); return; }
    endB(B, res.win ? B.ps : (B.ps==='att' ? 'def' : 'att')); finishBattle(); save(); render();
  }
};
if (typeof window!=='undefined' && !SIM){ window.addEventListener('message', RT.onReady); (function wait(){ if (G && G.pid && G.phase && G.phase!=='title'){ globalThis.SG_PLAYING = 1; setTimeout(() => { if (FieldRT.old()) RT.warm(); else FieldRT.warm(); }, 6000); } else setTimeout(wait, 1500); })(); }
/* 2026-12-07 시작 느림(사장님, 중국 접속): 예전엔 첫 화면 4초 뒤 전투 화면(약 8MB)과 옛 동작 그림(약 5MB)을 함께 받아 첫 화면·시작 단추와 회선을 다퉜다.
   이제 실제로 게임에 들어간 뒤(SG_PLAYING) 6초 뒤에 준비한다 */
