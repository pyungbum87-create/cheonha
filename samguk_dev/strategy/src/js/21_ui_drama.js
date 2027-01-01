/* =====================================================================
   UI
   ===================================================================== */
const $app = SIM ? null : document.getElementById('app');
let titleTab = 'reg', peopleTab = 'mine', lastToastT = 0;
const MAP_W = 175, MAP_H = 165, MAP_DK = ['dk_range', 'dk_range', 'dk_peak', 'dk_pine', 'dk_range', 'dk_trees', 'dk_hills', 'dk_rock'];
const MOUNTS = [[12,50],[22,58],[18,68],[10,78],[30,66],[56,67],[64,72],[68,66],[40,108],[30,108],[16,112],[34,132],[52,122],[60,108],[55,112],[70,108],[66,128],[100,114],[104,128],[120,112],[128,104],[120,124],[108,132],[84,132],[74,140],[80,26],[93,29],[80,46],[95,40],[106,80],[112,79],[22,22],[36,24],[52,40],[64,42],[58,49],[55,142],[28,142],[136,108],[74,84],[62,96],[20,96],[8,104],[130,8],[144,26]];
const RIVER_PTS = [
  [[22,44],[32,40],[42,32],[52,24],[62,18],[70,19],[73,28],[73,42],[71,52],[76,55],[87,53],[98,55],[110,48],[121,42],[129,38.5]],
  [[18,100],[30,96],[45,98],[55,92],[64,89],[73,89],[83,94],[91,97],[99,90],[110,96],[118,88],[126,82],[131,80],[140,78],[151,81]]
];
const HAN_PTS = [[48,72],[58,73],[68,76],[78,78],[84,85],[92,88],[99,89]];
const SEA = 'M180 21 L173.8 21.5 L150.2 29.2 L154.4 16.6 L146 13.8 L136.2 22.2 L123.6 28.5 L129.9 38.3 L142.5 39 L156.5 41 L141.8 48.8 L134.8 59.3 L142.5 68.4 L151.6 81.7 L146 89.4 L151.6 92.9 L134 119.5 L125 130 L115.9 137.8 L93.5 145.5 L69 154.5 L62 151 L48 152.4 L44 158 L40 175 L180 175Z';
let MAPZ = null, MAPS = null;
const MAP_K = 1.55, icoS = (x, y, inner) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(1/MAP_K)}) translate(${f1(-x)} ${f1(-y)})">${inner}</g>`;
function bar(label, val, max, color, txt){
  return `<div class="bar"><div class="r"><span>${label}</span><b>${txt ?? Math.round(val)}</b></div><div class="track"><i style="width:${clamp(val/max*100)}%;background:${color}"></i></div></div>`;
}
const chipsHtml = ch => `<div class="chips">${ch.map(([t,up],i)=>`<span class="chip ${up?'up':'down'}" style="animation-delay:${i*50}ms">${esc(t)}</span>`).join('')}</div>`;
const pp = (p, size, cls) => ptHTML(lookOf(p), ageOf(p), !!p.female, facColor(p.fac in G.facs ? p.fac : null), size, cls);
const kp = (k, size) => ptHTML(KidFace.of(k) || k.look || kidLook(k), G.year-k.born, k.sex==='여', facColor(G.pfac), size);
function actBtn(label, sub, attrs, enabled, cls=''){ return `<button class="act ${cls}" ${attrs} ${enabled?'':'disabled'}>${label}${sub?`<small>${esc(sub)}</small>`:''}</button>`; }
const roleText = () => G.role==='ruler' ? (Dynasty.on() ? '황제' : '군주') : G.role==='officer' ? `${PlayerRank.name()}${G.path?' · '+pathTitle():''}${G.gov?' · '+city(G.gov).n+' 태수':''}` : '재야';

/* 다시 그려도 스크롤·펼친 칸이 그대로 있게 한다 (누를 때마다 맨 위로 튀지 않게).
   2026-12-27: 달이 바뀌거나 고른 성이 바뀌어도 같은 화면이면 자리를 지킨다. 화면마다 열쇠를 따로 두고, 가로로 미는 줄도 기억한다. */
const KEEP_SEL = { '.page':'v', '.view':'v', '.mapview.th':'v', '.pane':'v', '.cpanel':'s', '.modal':'p', '.tk-ch':'t', '.cpick':'p', '.picks':'v' };
let keepKey = {};
function keepKeys(){
  if (!G){ const k = 'title:' + titleTab; return { v:k, s:k, p:k, t:k }; }
  const T = G.talks && G.talks[0];
  return { v:(G.view||'') + ':' + (G.view==='people' ? peopleTab : '') + ':' + (G.role||'') + ':' + (G.mapMode||'front'), s:'' + G.sel, p:G.phase, t:T ? T.title + T.i : '' };
}
const detKey = d => { const s = d.querySelector('summary'); return s ? s.textContent.replace(/[\d,.%+-]/g, '').trim().slice(0, 14) : ''; };
function keepScroll(fn){
  const old = keepKey, at = Object.keys(KEEP_SEL).map(q => { const e = $app.querySelector(q); return e ? [e.scrollTop, e.scrollLeft] : null; });
  const side = [...$app.querySelectorAll('.page *, .view *, .cpanel *')].filter(e => e.scrollLeft > 0 && e.id!=='mapScroll' && e.className && typeof e.className==='string').map(e => [e.className, e.scrollLeft]);
  const det = new Map([...$app.querySelectorAll('details')].map(d => [detKey(d), d.open]));
  fn(); keepKey = keepKeys(); 
  if (keepKey.v===old.v) $app.querySelectorAll('details').forEach(d => { const k = detKey(d); if (det.has(k)) d.open = det.get(k); });
  Object.entries(KEEP_SEL).forEach(([q, k], i) => { const e = $app.querySelector(q); if (!e || !at[i] || keepKey[k]!==old[k]) return; e.scrollTop = at[i][0]; e.scrollLeft = at[i][1]; if (q==='.cpanel' || q==='.modal') e.style.animation = 'none'; });
  if (keepKey.v===old.v) for (const [c, x] of side){ const e = [...$app.getElementsByClassName(c.split(' ')[0])].find(z => z.className===c && !z.scrollLeft && z.scrollWidth > z.clientWidth); if (e) e.scrollLeft = x; }
}
function render(){ if (SIM) return; Safe.render(() => keepScroll(render0)); } /* 그리기 오류로 멈추지 않게 (27_safety.js) */
function render0(){
  if (SIM) return;
  if (!G) return renderTitle0();
  document.documentElement.style.setProperty('--fac', G.pfac ? facColor(G.pfac) : '#6f6356');
  if (G.phase==='over') return renderOver();
  if (G.phase==='succession') return renderSuccession();
  const main = G.view==='army' ? viewArmy() : G.view==='people' ? viewPeople() : G.view==='family' ? viewFamily() : viewMap();
  $app.innerHTML = Dynasty.fix(viewTop() + `<main class="view ${G.view==='map'?'map':''}" id="view">${main}</main>` + viewCmd() + viewNav() + (G.view==='map' && G.panel && G.phase==='act' ? viewPanel() : '') + viewModal()) + viewTalk();
  { const t = $app.querySelector('.top'); if (t) document.documentElement.style.setProperty('--hudh', t.offsetHeight + 'px'); } /* 시트·성 창이 맨 위 상태창(능력치·훈련·공적)을 가리지 않게 */
  bind(); bindTalk(); FirstSteps.paint();
  if (G.view==='map') setupMap();
  if (G.toast && G.toast.t !== lastToastT){ lastToastT = G.toast.t; showToast(G.toast); Snd.sfx(G.toast.bad?'bad':'ok'); }
  const _B = G.battle; Snd.mode(_B && G.phase==='battle' ? 'war' : 'calm');
  if (_B && G.phase==='battle' && _B!==lastBattleObj){ lastBattleObj = _B; Snd.sfx('horn'); setTimeout(() => Snd.sfx('drum'), 700); }
  if (!_B) lastBattleObj = null;
  if (_B && _B.anim && _B.anim!==lastAnim){ lastAnim = _B.anim; vib(40); }
  if (_B && _B.res && G.phase!=='battle' && _B.res!==lastResB){ lastResB = _B.res; Snd.sfx(_B.res.win?'win':'lose'); vib(_B.res.win?[40,60,120]:200); track('battle_end', { kind:_B.kind, win:!!_B.res.win }); }
  if (G.tutPending && !tutWait){ tutWait = 1; setTimeout(tutTry, 300); }
  if (G.phase==='battle') tipOnce('battle'); else if (G.phase==='act' && G.view!=='map' && !TUTS && !FirstSteps.on()) tipOnce(G.view);
  if (G.battle && G.battle.anim) runAnim();
  else if (G.battle && G.battle.ds) runDuelCv();
  thAnimRun(); runTrekCv();
}
function showToast(t){
  const el = document.createElement('div');
  el.className = 'toast' + (t.bad ? ' bad' : '');
  el.innerHTML = `<span>${esc(t.msg)}</span>${t.chips && t.chips.length ? `<div class="chips">${t.chips.map(([x])=>`<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}`;
  const top = document.querySelector('.top');
  el.style.top = (top ? top.offsetHeight + 6 : 6) + 'px';
  $app.appendChild(el);
  setTimeout(() => el.remove(), 4600);
}

