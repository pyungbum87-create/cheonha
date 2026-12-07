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
const kp = (k, size) => ptHTML(k.look || kidLook(k), G.year-k.born, k.sex==='여', facColor(G.pfac), size);
function actBtn(label, sub, attrs, enabled, cls=''){ return `<button class="act ${cls}" ${attrs} ${enabled?'':'disabled'}>${label}${sub?`<small>${esc(sub)}</small>`:''}</button>`; }
const roleText = () => G.role==='ruler' ? '군주' : G.role==='officer' ? `${RANKS[G.rank]}${G.path?' · '+pathTitle():''}${G.gov?' · '+city(G.gov).n+' 태수':''}` : '재야';

// 다시 그려도 스크롤과 열린 패널이 그대로 있게 한다 (누를 때마다 맨 위로 튀지 않게)
const KEEP_SEL = ['.page', '.view', '.cpanel', '.modal', '.tk-ch', '.cpick', '.picks'];
let keepKey = null;
function keepScroll(fn){
  const key = !G ? 'title:' + (typeof titleTab!=='undefined' ? titleTab : '') : G.phase + ':' + (G.view||'') + ':' + (G.sel||'');
  const same = key===keepKey, saved = KEEP_SEL.map(q => { const e = $app.querySelector(q); return e ? e.scrollTop : null; });
  fn();
  keepKey = key;
  if (!same) return;
  KEEP_SEL.forEach((q, i) => { const e = $app.querySelector(q); if (e && saved[i]!=null){ e.scrollTop = saved[i]; if (q==='.cpanel' || q==='.modal') e.style.animation = 'none'; } });
}
function render(){ if (SIM) return; keepScroll(render0); }
function render0(){
  if (SIM) return;
  if (!G) return renderTitle0();
  document.documentElement.style.setProperty('--fac', G.pfac ? facColor(G.pfac) : '#6f6356');
  if (G.phase==='over') return renderOver();
  if (G.phase==='succession') return renderSuccession();
  const main = G.view==='army' ? viewArmy() : G.view==='people' ? viewPeople() : G.view==='family' ? viewFamily() : viewMap();
  $app.innerHTML = viewTop() + `<main class="view ${G.view==='map'?'map':''}" id="view">${main}</main>` + viewNav() + (G.view==='map' && G.panel && G.phase==='act' ? viewPanel() : '') + viewModal() + viewTalk();
  bind(); bindTalk();
  if (G.view==='map') setupMap();
  if (G.toast && G.toast.t !== lastToastT){ lastToastT = G.toast.t; showToast(G.toast); Snd.sfx(G.toast.bad?'bad':'ok'); }
  const _B = G.battle; Snd.mode(_B && G.phase==='battle' ? 'war' : 'calm');
  if (_B && G.phase==='battle' && _B!==lastBattleObj){ lastBattleObj = _B; Snd.sfx('horn'); setTimeout(() => Snd.sfx('drum'), 700); }
  if (!_B) lastBattleObj = null;
  if (_B && _B.anim && _B.anim!==lastAnim){ lastAnim = _B.anim; vib(40); }
  if (_B && _B.res && G.phase!=='battle' && _B.res!==lastResB){ lastResB = _B.res; Snd.sfx(_B.res.win?'win':'lose'); vib(_B.res.win?[40,60,120]:200); track('battle_end', { kind:_B.kind, win:!!_B.res.win }); }
  if (G.tutPending && !tutWait){ tutWait = 1; setTimeout(tutTry, 300); }
  if (G.phase==='battle') tipOnce('battle'); else if (G.phase==='act' && G.view!=='map' && !TUTS) tipOnce(G.view);
  if (G.battle && G.battle.anim) runAnim();
  else if (G.battle && G.battle.ds) runDuelCv();
  thAnimRun(); runTrekCv(); runMelee();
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

/* ---------- 극 연출: 초상화 대화 (역사 사건 · 평정 · 교류 · 전투) ---------- */
const persOf = p => !p ? 'uiri' : p.pers || PERS[p.id] || ({ 맹장:'yongjang', 지장:'gyohwal', 인덕:'onhwa', 충의:'uiri' })[p.tr] || 'sinjung';
const LN = {
  cry:{ uiri:['의를 위해 싸운다. 물러서지 마라!','이 칼은 대의를 위해 뽑았다.'], sinjung:['서두르지 마라. 진형을 지키며 나아간다.','적의 움직임을 끝까지 살펴라.'], yongjang:['덤벼라! 내 앞을 막는 자는 모두 베겠다!','북을 울려라! 단숨에 짓밟는다!'], gyohwal:['싸움은 칼보다 머리로 이기는 법이지.','적이 우리 수를 읽기 전에 끝낸다.'], onhwa:['백성을 다치게 하지 마라. 싸움은 빨리 끝낸다.','모두 살아서 돌아가자.'], yasim:['이 땅은 내 것이 된다. 앞으로!','천하가 지켜보고 있다. 이겨라!'] },
  def:{ uiri:['이 성은 백성의 집이다. 한 걸음도 내주지 마라!'], sinjung:['성벽을 믿어라. 서두르는 쪽이 진다.'], yongjang:['성문을 열어라! 나가서 쓸어버리겠다!'], gyohwal:['들어오너라. 성 안이 너희 무덤이 될 테니.'], onhwa:['조금만 버티면 원군이 온다. 힘을 내라.'], yasim:['감히 내 성을 넘보다니!'] },
  duel:{ uiri:['정정당당히 겨뤄 보자!'], sinjung:['그 실력, 직접 확인하겠다.'], yongjang:['나와라! 한 합에 끝내 주마!'], gyohwal:['허세인지 아닌지 보자꾸나.'], onhwa:['다치게 하고 싶지는 않소. 물러서시오.'], yasim:['내 이름을 천하에 알릴 제물이 되어라!'] },
  drink:{ uiri:'그대와 마시는 술은 유난히 달구려. 오늘 일은 잊지 않겠소.', sinjung:'한 잔만 더 하겠소. 오늘은 마음이 편하오.', yongjang:'하하! 술도 싸움도 시원해야지! 한 사발 더!', gyohwal:'취한 척해도 다 듣고 있소. …그대라면 믿어도 되겠군.', onhwa:'이렇게 마주 앉으니 고향 생각이 나는구려.', yasim:'그대와 손잡으면 큰일을 할 수 있겠소.' },
  drinkX:{ uiri:'오늘은 이만 일어나겠소.', sinjung:'…술이 영 맞지 않는구려.', yongjang:'술맛이 영 별로군!', gyohwal:'그대 속을 아직 모르겠소.', onhwa:'피곤해 보이시오. 다음에 다시 합시다.', yasim:'시간이 아깝구려.' },
  talk:{ uiri:'그대의 뜻이 바르니, 사람들이 따를 것이오.', sinjung:'그 계책, 허점이 없소. 감탄했소.', yongjang:'머리 쓰는 건 질색이지만, 그대 말은 귀에 쏙 들어오는군!', gyohwal:'호오, 그 수까지 내다보다니. 만만치 않군.', onhwa:'백성을 먼저 생각하는 그 마음이 좋구려.', yasim:'그대와 내가 손잡으면 천하도 좁겠소.' },
  talkX:{ uiri:'그 말은 의에 어긋나오.', sinjung:'좀 더 생각해 보시오.', yongjang:'하품이 나오는군.', gyohwal:'그 정도로는 나를 설득 못 하오.', onhwa:'서로 생각이 조금 다르구려.', yasim:'작은 그릇의 생각이오.' },
  spar:{ uiri:'좋은 솜씨요! 등을 맡겨도 되겠소.', sinjung:'빈틈이 없구려. 한 수 배웠소.', yongjang:'하하하! 오랜만에 몸이 풀리는구나!', gyohwal:'힘만 센 줄 알았더니 꾀도 있군.', onhwa:'다친 데는 없소? 훌륭했소.', yasim:'그 실력, 썩히기 아깝군.' },
  sparX:{ uiri:'무리하지 마시오.', sinjung:'서두르면 다치오.', yongjang:'그게 다요? 더 단련하시오!', gyohwal:'쯧, 허점투성이로군.', onhwa:'상처부터 보시오.', yasim:'그 정도로는 곁에 둘 수 없소.' },
  gift:{ uiri:'마음만 받아도 충분한데… 고맙소.', sinjung:'과분한 선물이오. 잘 쓰겠소.', yongjang:'오오! 이거 좋은 물건이군!', gyohwal:'이 선물의 뜻, 알겠소.', onhwa:'이런 걸 다… 정말 고맙구려.', yasim:'선물이라… 기억해 두겠소.' },
  join:{ uiri:'그대의 뜻에 이 몸을 맡기겠소.', sinjung:'오래 지켜보았소. 함께하겠소.', yongjang:'좋다! 내 창을 그대에게 바치지!', gyohwal:'그대 밑이라면 재미있겠군. 따르겠소.', onhwa:'백성을 위한 길이라면 함께 걷겠소.', yasim:'좋소. 그대가 큰일을 이룰 사람인지 곁에서 보겠소.' },
  joinX:{ uiri:'섬기는 분이 있소. 의리를 저버릴 수는 없소.', sinjung:'아직은 때가 아니오.', yongjang:'나를 부리려면 실력부터 보이시오!', gyohwal:'조건이 그 정도요? 사양하겠소.', onhwa:'마음은 고맙지만, 사양하겠소.', yasim:'그대 그릇이 아직 작아 보이오.' },
  greet:{ uiri:'모두 수고가 많다. 오늘도 백성을 위해 힘써 다오.', sinjung:'서두르지 말고 맡은 일을 다하라.', yongjang:'싸울 준비는 되었느냐!', gyohwal:'요즘 바깥 소문이 어떠냐?', onhwa:'다들 몸은 괜찮은가?', yasim:'천하를 얻을 계책을 내놓아라.' },
  warTail:{ yongjang:' 제게 선봉을 맡겨 주십시오!', sinjung:' 군량을 넉넉히 갖춰 치면 함락할 수 있습니다.', uiri:' 백성을 괴롭히는 자들을 몰아낼 때입니다.', gyohwal:' 저들이 방심한 지금이 기회입니다.', onhwa:' 다만 백성이 다치지 않게 해 주십시오.', yasim:' 저 성을 얻으면 천하가 한 걸음 가까워집니다.' },
};
const lnP = (k, p) => { const v = LN[k][persOf(p)] || LN[k].uiri; return Array.isArray(v) ? pick(v) : v; };
function talkQ(t){ if (SIM || !G) return; (G.talks = G.talks || []).push(Object.assign({ i:0 }, t)); }
function talkWho(w){ return w==='me' ? me() : w ? person(w) : null; }
function talkSlots(T){
  const sl = { l:(T.slots||{}).l||null, r:(T.slots||{}).r||null }; let prev = null;
  for (let k=0; k<=T.i; k++){
    const w = T.lines[k] && T.lines[k][0]; if (!w) continue;
    const id = w==='me' ? G.pid : w;
    if (sl.l===id || sl.r===id){ prev = id; continue; }
    if (id===G.pid && sl.l!==prev) sl.l = id; else if (!sl.l) sl.l = id; else if (!sl.r) sl.r = id; else if (sl.l===prev) sl.r = id; else sl.l = id;
    prev = id;
  }
  return sl;
}
function viewTalk(){
  const T = G && G.talks && G.talks[0]; if (!T) return '';
  const L = T.lines[T.i] || [null,''], last = T.i >= T.lines.length-1;
  const sp = L[0] ? (L[0]==='me' ? G.pid : L[0]) : null, sl = talkSlots(T);
  const pt = (id, side) => { const f = famSpk(id); if (f) return `<div class="tk-pt ${side} ${sp===id?'on':'dim'}">${f.pt(180)}</div>`; const p = id && (id===G.pid ? me() : person(id)); if (!p) return `<div class="tk-pt ${side}"></div>`; return `<div class="tk-pt ${side} ${sp===id?'on':'dim'}">${pp(p, 180)}</div>`; };
  const who = sp ? (famSpk(sp) || (sp===G.pid ? me() : person(sp))) : null, side = sp && sp===sl.r ? 'r' : 'l';
  const bg = `background-image:${T.bg ? `url(art/${T.bg}.webp),` : ''}url(art/title.webp)`;
  const ch = last && T.choices ? `<div class="tk-ch">${T.choices.map((c,i) => `<button class="choice" data-tkc="${i}" ${c.off?'disabled':''}><span>${esc(c.t)}</span>${c.sub?`<span class="p">${esc(c.sub)}</span>`:''}</button>`).join('')}</div>` : '';
  const wipe = T.wiped ? '' : '<div class="tk-wipe"></div>'; T.wiped = 1;
  return `<div class="talk ${last && T.choices ? 'has-ch' : ''}" id="talk"><div class="tk-blur" style="${bg}"></div>${wipe}<div class="tk-band" style="${bg}"><span class="tk-title">${esc(T.title||'')}</span>${T.choices?'':`<button class="tk-skip" id="tkSkip">넘기기 ▸▸</button>`}</div>
    <div class="tk-stage">${pt(sl.l,'l')}${pt(sl.r,'r')}</div>
    <div class="tk-box ${who?side:'nar'}" id="tkBox">${who?`<span class="tk-name">${esc(who.n)}</span>`:''}<p class="tk-text">${esc(L[1])}</p>${last && T.choices ? '' : '<span class="tk-more">▼</span>'}</div>${ch}
    ${G.talks.length>1 ? `<p class="tk-q">이어서 ${G.talks.length-1}개</p>` : ''}</div>`;
}
function bindTalk(){
  const el = document.getElementById('talk'); if (!el) return;
  const T = G.talks[0];
  const adv = () => { if (T.i < T.lines.length-1){ T.i++; Snd.sfx('tap'); render(); } else if (!T.choices){ G.talks.shift(); save(); render(); } };
  el.querySelector('#tkBox').onclick = adv; el.querySelector('.tk-stage').onclick = adv;
  const sk = el.querySelector('#tkSkip'); if (sk) sk.onclick = e => { e.stopPropagation(); G.talks.shift(); save(); render(); };
  el.querySelectorAll('[data-tkc]').forEach(b => b.onclick = e => {
    e.stopPropagation(); const idx = +b.dataset.tkc, c = T.choices[idx]; G.talks.shift();
    if (c.by && person(c.by)) addBond(c.by, 2);
    if (c.sheet){ save(); render(); openSheet(c.sheet, c.arg); return; }
    let res = null;
    if (c.cn){ res = CN[c.cn](c.arg, c.arg2); }
    else if (c.act){ if (G.phase!=='act') return; G.toast = null; ACT[c.act](c.arg, c.arg2); res = G.toast ? G.toast.msg : null; if (G.dead && G.phase==='act'){ G.phase = 'succession'; G.deadAt = 'act'; } }
    // 평정은 이어서 다른 진언을 고를 수 있다
    if (T.council && !c.end && G.phase==='act'){
      const rest = T.choices.filter((x, j) => j!==idx && !(c.grp && x.grp===c.grp)).map(x => Object.assign({}, x, { off: x.off || (x.act && G.ap<=0) }));
      if (rest.some(x => !x.end)) G.talks.unshift({ title:T.title, bg:T.bg, slots:T.slots, council:1, i:0, lines:[[null, res || '그리하라 일렀다.'], [null, G.ap>0 ? `남은 행동력 ${G.ap}. 다른 진언도 듣겠는가?` : '행동력을 다 썼다. 남은 상소는 처리할 수 있다.']], choices:rest });
      else if (res) toast(res);
    } else if (res) toast(res);
    save(); render();
  });
}

/* 역사 사건 → 대화 장면 */
function histTalk(e){
  const [id, y, m, n, at, t, who, , cast, scale, aL, bL] = e;
  const near = G.city===at || city(G.city).adj.includes(at) || (G.inArmy && armyById(G.inArmy) && armyById(G.inArmy).to===at);
  if ((cast||[]).includes(G.pid) && !near) return;
  const mine = G.pfac && [...who, ...(cast||[])].some(id2 => person(id2) && person(id2).fac===G.pfac);
  const tk = TALKS[id];
  const bg = SCENES.includes(id) ? 's_'+id : tk && tk.bg ? tk.bg : scale==='event' ? 'bg_palace' : fieldBg();
  const title = `${y}년 ${m}월 · ${n}`;
  if (tk){ talkQ({ title, bg, lines: tk.lines.map(([w, s]) => [w===G.pid ? 'me' : w, s]) }); return; }
  if (!(scale==='large' || mine || near)) return;
  const sents = t.split(/(?<=[.!?])\s+/).filter(Boolean);
  talkQ({ title, bg, slots:{ l:aL && person(aL) ? aL : null, r:bL && person(bL) ? bL : null }, lines: [[null, `${y}년 ${m}월, ${city(at).n}.`], ...sents.map(s => [null, s])] });
}

/* 전투 · 일기토 앞의 한마디 */
function battleIntro(B){
  if (SIM || !B || B.kind==='hduel') return;
  const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att;
  const mp = mine.isPlayer ? me() : mine.gid && person(mine.gid), fp = foe.gid && person(foe.gid);
  const lines = [[null, `${city(B.to).n}. ${foe.name}의 군세 ${fmt(foe.troops)}이(가) 진을 쳤다.`]];
  if (fp) lines.push([fp.id, lnP(B.ps==='att' ? 'def' : 'cry', fp)]);
  if (mp) lines.push([mp.id===G.pid ? 'me' : mp.id, lnP(B.ps==='att' ? 'cry' : 'def', mp)]);
  talkQ({ title: B.relief ? `${city(B.to).n} 원군 요격` : B.field ? `${city(B.to).n} 성 밖 싸움` : B.kind==='siege' ? `${city(B.to).n} ${B.ps==='att' ? '공성전' : '수성전'}` : `${city(B.to).n} 전투`, bg:battleBg(B), lines });
}
function duelIntro(B, fp){
  if (SIM || !fp) return;
  const r = rivalOf(fp.id);
  if (r && (r.w + r.l + r.d) > 0){ const L = rivalLines(fp, r); talkQ({ title:`일기토 · ${rivalTitle(r)}`, bg:fieldBg(), lines: L }); return; }
  talkQ({ title:'일기토', bg:fieldBg(), lines:[[fp.id, lnP('duel', fp)], ['me', lnP('duel', me())]] });
}
/* 숙적 기록: 한 번 맞붙은 장수는 다음에 만나면 그 승부를 기억한다 */
function rivalOf(id){ G.rivals = G.rivals || {}; return G.rivals[id] || null; }
function rivalNote(id, out){
  if (!id || SIM) return; G.rivals = G.rivals || {};
  const r = G.rivals[id] || (G.rivals[id] = { w:0, l:0, d:0, y:G.year });
  if (out==='win') r.w++; else if (out==='lose') r.l++; else if (out==='draw') r.d++; else return;
  r.last = out; r.y = G.year; r.me = G.pid;
  META.codex = META.codex || {}; const c = META.codex[id] || (META.codex[id] = { w:0, l:0, d:0 }); if (out==='win') c.w++; else if (out==='lose') c.l++; else c.d++; saveMeta();
}
const rivalTitle = r => r.w + r.l + r.d >= 3 && Math.abs(r.w - r.l) <= 1 ? '숙명의 맞수' : r.l > r.w ? '설욕전' : r.w > r.l ? '다시 만난 적' : '끝나지 않은 승부';
function rivalLines(fp, r){
  const n = r.w + r.l + r.d, ago = G.year - (r.y||G.year), mn = me().n, cnt = ['','두','세','네','다섯','여섯'][Math.min(5, n)] || '여러';
  const ten = ago >= 3 ? `${ago}년 만이군. ` : '';
  if (r.me && r.me!==G.pid) return [[fp.id, `…${mn}이라. 네 선대와 칼을 맞댄 적이 있지. 그 피가 흐르는지 보자.`], ['me', '선대의 빚까지 오늘 갚겠다.']];
  if (n >= 3 && Math.abs(r.w - r.l) <= 1) return [[fp.id, `${ten}또 너냐, ${mn}! 이번이 ${cnt}번째다. 오늘은 끝을 보자!`], ['me', pick(['천하에 너만 한 적수는 없었다. 오늘도 즐겁게 싸우자.', '몇 번을 만나도 같다. 이긴 쪽이 이긴 거다.'])]];
  if (r.last==='lose') return [[fp.id, pick([`${ten}지난번에 목숨을 살려 준 걸 잊었나?`, `${ten}또 지러 왔느냐, ${mn}.`, `상처는 다 아물었느냐? 이번엔 그리 운이 좋지 않을 거다.`])], ['me', pick(['그날의 빚, 오늘 갚아 주마!', '그때의 내가 아니다.', '이번엔 다르다. 각오해라!'])]];
  if (r.last==='win') return [[fp.id, pick([`${ten}${mn}! 그날의 치욕, 하루도 잊은 적 없다!`, `네놈에게 진 뒤로 창을 놓은 날이 없다. 덤벼라!`, `${ten}이번엔 쉽지 않을 거다.`])], ['me', pick(['한 번 진 자는 또 진다.', '같은 결과가 날 거다.', '좋다, 더 강해졌는지 보자.'])]];
  return [[fp.id, `${ten}그날은 승부를 내지 못했지. 오늘은 결판을 내자, ${mn}.`], ['me', '바라던 바다.']];
}
function openCodex(){
  const C = META.codex || {}, ids = Object.keys(C).filter(id => G.people[id]).sort((a, b) => (C[b].w + C[b].l + C[b].d) - (C[a].w + C[a].l + C[a].d));
  const rows = ids.map(id => { const p = person(id), c = C[id], r = (G.rivals||{})[id]; return `<div class="cdx">${pp(p, 40)}<div class="grow"><b>${esc(p.n)}</b> <small class="muted">무 ${SV(p.m)}</small><div class="tiny">${c.w}승 ${c.l}패 ${c.d}무${r ? ` · 이번 천하 ${r.w}승 ${r.l}패` : ''}</div></div>${c.w + c.l + c.d >= 3 && Math.abs(c.w - c.l) <= 1 ? '<span class="chip gold">숙명</span>' : c.w > c.l ? '<span class="chip up">우세</span>' : c.l > c.w ? '<span class="chip down">열세</span>' : ''}</div>`; }).join('');
  sheet(`<h3>명장 도감 · 숙적 기록</h3><p class="small muted">일기토로 맞붙은 장수가 모든 판에 걸쳐 쌓인다. 다시 만나면 그날의 승부를 기억하고 말이 달라진다.</p>${rows || '<p class="small">아직 맞붙은 장수가 없다.</p>'}<button class="btn2" data-close>닫기</button>`);
}

/* 교류 · 등용의 대화 */
/* ---------- 교류 대화: 화제(상황에 맞게) → 상대의 말 → 내 대답 셋 중 하나(성격에 맞으면 인연↑) → 맺음말 ---------- */
// 대답 결: w 공감 · b 호기 · j 재치 · d 진지(계책)
const SOC_LIKE = { uiri:{ w:2, d:1, j:-1 }, sinjung:{ d:2, b:-1, j:0 }, yongjang:{ b:2, j:1, d:-1 }, gyohwal:{ j:2, d:1, w:-1 }, onhwa:{ w:2, j:1, b:-1 }, yasim:{ b:2, d:1, w:-1 } };
const SOC_END = {
  uiri:{ g:['그대와는 말이 통하는구려. 오늘 일은 잊지 않겠소.','이런 이야기를 나눌 사람이 곁에 있어 다행이오.'], n:['그렇구려. 생각해 보겠소.','음… 그런 길도 있겠지요.'], b:['그 말은 내 뜻과는 다르오.','…그렇게 가볍게 넘길 일은 아니오.'] },
  sinjung:{ g:['과연, 허투루 하는 말이 아니구려.','오늘 얘기는 따로 적어 두어야겠소.'], n:['일리는 있소.','그것도 한 방법이겠지요.'], b:['서두르면 일을 그르치오.','그 말엔 빈틈이 보이오.'] },
  yongjang:{ g:['하하하! 바로 그거요! 마음에 드는군!','좋다! 그 기개면 함께 싸울 만하오!'], n:['흠, 그렇소?','뭐, 나쁘지 않군.'], b:['머리 아픈 얘기는 그만하시오.','에잇, 하품이 나오는군.'] },
  gyohwal:{ g:['후후, 제법이오. 그대가 재밌어졌소.','그 말솜씨, 쓸모가 있겠구려.'], n:['그렇다 해 두지요.','속내는 아직 모르겠구려.'], b:['그런 뻔한 말로는 날 못 움직이오.','순진하시구려.'] },
  onhwa:{ g:['따뜻한 말씀, 고맙소. 마음이 놓이오.','그대 곁이라 편하구려.'], n:['그렇군요. 그런 생각도 있겠지요.','네, 무슨 뜻인지 알겠소.'], b:['…조금 거친 말씀이구려.','다들 그렇게 싸우자고만 하니.'] },
  yasim:{ g:['크게 보는 분이시군. 나도 그 판에 끼고 싶소.','그 그릇이면 천하를 담겠소.'], n:['흥, 그 정도는 누구나 하오.','두고 보겠소.'], b:['그렇게 소심해서야.','작은 정에 매이면 큰일을 못 하오.'] } };
const SEASON = () => G.month<=2 || G.month===12 ? '겨울' : G.month<=5 ? '봄' : G.month<=8 ? '여름' : '가을';
const SOC_TOPICS = {
  drink:[
    { id:'season', me:p => `${SEASON()} 밤이 깊었구려. 이 계절엔 무슨 생각이 나오?`, him:p => pick([`${SEASON()}이면 고향 들판이 떠오르오. 한 해 농사를 걱정하던 어른들 얼굴도.`, `이맘때면 늘 행군 중이었소. 이렇게 앉아 마시는 게 오랜만이오.`]),
      r:[['w','나도 그렇소. 고향 술 한 잔 따르리다.'],['j','그럼 오늘은 행군 대신 술잔으로 진격합시다!'],['d','이 계절을 넘기면 싸움도 바뀌겠지요. 그 얘기도 좀 합시다.']] },
    { id:'old', ok:p => ageOf(p) >= 45, me:p => `${ageOf(p)}이면 많은 걸 보셨겠소. 가장 오래 남는 기억이 뭐요?`, him:p => pick(['젊어서 처음 전장에 나갔을 때요. 손이 떨려 창을 놓칠 뻔했지.','먼저 간 벗들이오. 술만 들면 그 얼굴이 보이오.']),
      r:[['w','그 벗들 몫까지 함께 마십시다.'],['b','이제 남은 싸움은 이 몸이 앞장서겠소.'],['j','그래도 지금 잔 쥔 손은 하나도 안 떨리시는구려!']] },
    { id:'young', ok:p => ageOf(p) < 30, me:p => '젊은 나이에 이름을 얻었소. 꿈이 뭐요?', him:p => pick(['언젠가 천하가 내 이름을 알게 하고 싶소!','부모님께 부끄럽지 않은 사람이 되는 것이오.']),
      r:[['b','좋소! 그 꿈, 내 곁에서 이루시오.'],['w','부모님이 자랑스러워하실 거요.'],['d','이름보다 오래 남는 건 쌓은 공이오. 하나씩 해 봅시다.']] },
    { id:'bet', me:p => '술 내기 한판 어떻소? 먼저 잔을 내려놓는 쪽이 지는 거요.', him:p => pick(['하! 나한테 술 내기를 걸다니, 후회할 거요.','좋소. 다만 내일 아침 일은 책임 못 지오.']),
      r:[['b','사양 마시오. 한 동이 더!'],['j','지는 쪽이 내일 보초 서기로 합시다.'],['w','이기고 지는 게 뭐 대수요. 천천히 마십시다.']] },
    { id:'lord', ok:p => !!lordOf() && lordOf().id!==p.id && lordOf().id!==G.pid, me:p => `${lordOf().n} 공을 어찌 보오? 솔직히 말해 보시오.`, him:p => pick([`큰 그릇이지요. 다만 가끔 속을 알 수 없소.`, `모시기 어렵지만 배울 게 많은 분이오.`]),
      r:[['d','속을 알 수 없으니 큰일을 하시는 거겠지요.'],['j','쉿, 벽에도 귀가 있소.'],['w','그대 같은 사람이 곁에 있으니 든든하실 거요.']] },
    { id:'war', ok:p => (G.wins||0) > 0, me:p => '지난 싸움 얘기나 합시다. 그대는 어땠소?', him:p => pick(['솔직히 그날은 죽는 줄 알았소. 운이 좋았지.','적의 기세가 대단했소. 다음엔 더 잘할 수 있소.']),
      r:[['b','다음엔 우리가 먼저 몰아칩시다!'],['d','그날 진형이 문제였소. 다음엔 이렇게 해 보면 어떻겠소?'],['w','살아 돌아온 것만으로도 고맙소.']] } ],
  talk:[
    { id:'enemy', ok:p => !!socEnemy(), me:p => `${facName(socEnemy())}을 어찌 보시오?`, him:p => pick([`병력은 많으나 장수들 사이가 좋지 않다고 들었소.`, `저들은 지금이 가장 강할 때요. 섣불리 건드리면 안 되오.`]),
      r:[['d','그렇다면 틈을 벌리는 계책부터 씁시다.'],['b','강할 때 꺾어야 기가 꺾이는 법이오!'],['j','저들 장수들에게 술이나 한 동이 보내 볼까요? 취하면 다 털어놓겠지.']] },
    { id:'people', me:p => `${city(p.city).n} 백성들 살림은 어떻소?`, him:p => pick(['장터는 붐비지만 세금이 무겁다는 말이 돕니다.','올해 작황이 나빠 걱정입니다.','요즘은 도적이 줄어 다들 한숨 돌렸소.']),
      r:[['w','백성이 편해야 싸움도 이기는 법이오. 살피겠소.'],['d','곳간을 열 때와 닫을 때를 잘 가려야겠구려.'],['b','도적이든 흉년이든 우리가 막아 주면 되오.']] },
    { id:'world', me:p => '천하가 결국 누구 손에 들어갈 것 같소?', him:p => { const t = aliveFacs().filter(f => citiesOf(f.id).length).sort((a,b) => citiesOf(b.id).length - citiesOf(a.id).length)[0]; return t ? `지금 형세로는 ${facName(t.id)}이 가장 앞서 있소. 그러나 판은 아직 모르오.` : '아직은 누구도 모르오.'; },
      r:[['b','그 판, 우리가 뒤집읍시다.'],['d','앞선 자는 표적이 되오. 우리는 때를 기다립시다.'],['j','앞서 달리는 말이 먼저 지치는 법이지요.']] },
    { id:'scholar', ok:p => !!socFree(p), me:p => '요즘 쓸 만한 인재 소문은 없소?', him:p => { const q = socFree(p); return `${city(q.city).n}에 ${q.n}이란 자가 있소. 재주가 남다르다 들었소.`; }, tip:'scout',
      r:[['w','좋은 사람을 알려 주어 고맙소.'],['d','그 사람의 장단점을 좀 더 말해 주시오.'],['j','그대보다 낫소? 그럼 곤란한데.']] },
    { id:'book', me:p => '병법서는 무얼 즐겨 읽으시오?', him:p => pick(['손자요. 싸우지 않고 이기는 게 가장 좋다 했지요.','오자요. 장수는 병사와 함께 먹고 자야 한다 했소.','책보다 전장에서 배운 게 더 많소.']),
      r:[['d','그 말을 우리 진영에 어떻게 쓸지 함께 궁리합시다.'],['b','책은 책이고, 결국 칼끝에서 갈리지요.'],['w','그 마음가짐이 그대를 믿게 하오.']] },
    { id:'worry', me:p => '요즘 마음에 걸리는 일이 있소?', him:p => pick(['식솔들이 먼 곳에 있어 늘 걱정이오.','내가 맡은 일을 제대로 하고 있는지 모르겠소.','솔직히… 다음 싸움이 두렵소.']),
      r:[['w','걱정 마시오. 그대 일은 내 일이기도 하오.'],['b','두려움은 칼을 쥐면 사라지오. 함께 갑시다.'],['d','무엇이 걸리는지 하나씩 풀어 봅시다.']] } ],
  spar:[
    { id:'weapon', me:p => '그 무기, 손에 잘 맞소?', him:p => pick(['십 년을 쥐었소. 이제 팔의 일부요.','무게가 좀 아쉽소. 대장장이를 바꿔야겠소.']),
      r:[['b','어디 그 팔 솜씨 한번 다시 봅시다!'],['d','무게중심을 조금 앞으로 옮기면 어떻겠소?'],['j','무기 자랑은 술자리에서 마저 하시오, 하하.']] },
    { id:'horse', me:p => '말 다루는 솜씨가 좋던데, 비결이 뭐요?', him:p => pick(['말과 먼저 친해져야 하오. 먹이를 직접 주지요.','겁먹지 않는 거요. 말은 사람 마음을 다 아오.']),
      r:[['w','말도 사람도 마음이 먼저구려.'],['b','다음 돌격 때 그 솜씨를 보여 주시오!'],['j','나는 말이 나를 다루는 쪽이라…']] },
    { id:'scar', me:p => '팔의 그 흉터, 어디서 얻었소?', him:p => pick(['젊을 적 도적 떼와 싸우다 얻었소. 셋을 베고 하나에게 당했지.','국경 싸움에서 적 기병의 창끝이 스친 자리요.']),
      r:[['j','그 적이 운 좋게 한 번 맞힌 거구려!'],['w','그 상처 덕에 지금 살아 있는 거겠지요.'],['d','그때 무엇을 놓쳤는지 기억하오? 배울 게 있겠소.']] },
    { id:'rematch', me:p => '한 판 더 합시다. 이번엔 내가 이기겠소.', him:p => pick(['좋소! 대신 지면 술을 사시오.','하하, 그 말 벌써 세 번째요.']),
      r:[['b','좋소, 이번엔 끝까지 갑시다!'],['j','술은 이긴 쪽이 사는 걸로 바꿉시다.'],['d','아까 그 수, 어떻게 받으셨는지 먼저 알려 주시오.']] },
    { id:'teach', ok:p => SV(p.m) < SV(me().m), me:p => '자세를 조금 고쳐 보시겠소? 내가 봐 드리리다.', him:p => pick(['…부탁드리오. 늘 거기서 막혔소.','흥, 가르침은 필요 없소. 하지만 들어는 보지.']),
      r:[['w','천천히 하시오. 금방 늘 거요.'],['d','발끝을 반 보 앞으로. 거기서 힘이 실리오.'],['b','말보다 몸으로 배우는 게 빠르오. 다시!']] } ],
  gift:[
    { id:'gift', me:p => '작은 정성이오. 받아 주시오.', him:p => lnP('gift', p),
      r:[['w','늘 고마운 마음이오.'],['j','다음엔 더 좋은 걸로 갚으시오!'],['d','앞으로 더 큰 일을 함께하자는 뜻이오.']] } ] };
/* 사이의 깊이: 처음 · 아는 사이 · 벗 · 막역 · 의형제 — 인사·화제·맺음말이 달라진다 */
function socTier(p){ return isSworn(p.id) ? 'sworn' : bond(p.id) >= 80 ? 'close' : bond(p.id) >= 50 ? 'friend' : bond(p.id) >= 20 ? 'known' : 'new'; }
const kin = p => ageOf(p) >= ageOf(me()) ? '형님' : '아우';   // 상대를 부르는 말
const kinMe = p => ageOf(p) >= ageOf(me()) ? '아우' : '형님'; // 상대가 나를 부르는 말
const SOC_HI = {
  new:[p => '처음 뵙겠소. 말씀은 많이 들었소.', p => '이렇게 마주 앉기는 처음이구려.', p => '…무슨 일로 부르셨소?'],
  known:[p => '또 뵙는구려. 지난번 얘기가 아직 귀에 남았소.', p => '오셨소. 마침 할 얘기가 있었소.'],
  friend:[p => '왔구려! 기다리고 있었소.', p => '그대 얼굴을 보니 마음이 놓이오.', p => '하하, 오늘은 무슨 바람이 불었소?'],
  close:[p => `오, ${me().n}! 앉게, 앉아.`, p => '자네와 마주하면 시름이 다 잊히네.', p => '말 안 해도 아네. 오늘은 내가 들어 주지.'],
  sworn:[p => `${kinMe(p)}! 왔는가. 도원의 그날이 엊그제 같군.`, p => `${kinMe(p)}, 얼굴이 상했구먼. 무슨 일이 있었나?`, p => `역시 ${kinMe(p)}뿐이야. 다른 놈들과는 술맛이 안 나.`, p => `${kinMe(p)}, 오늘은 형제끼리 실컷 이야기하세.`] };
const SOC_END2 = {
  close:{ g:['자네는 언제나 내 마음을 알아주는군.','이래서 자네와 마시는 게 좋아.'], n:['자네 말이니 새겨 듣겠네.','허허, 그것도 자네다운 말이군.'], b:['자네답지 않군. 무슨 근심이라도 있나?','…오늘은 서로 말이 엇갈리는군. 괜찮네.'] },
  sworn:{ g:[p => `역시 내 ${kinMe(p)}다! 같은 날 죽기로 한 사이 아닌가.`, p => `${kinMe(p)} 말이라면 불길 속이라도 들어가겠네.`, p => '하하! 형제가 이리 마음이 맞으니 천하가 무섭지 않군.'], n:[p => `${kinMe(p)} 뜻이 그렇다면 따르겠네.`, p => '형제끼리 무슨 말이 더 필요하겠나.'], b:[p => `${kinMe(p)}, 그건 아니야. 그래도 형제니 웃고 넘기지.`, p => '쯧, 형제라도 그 말은 서운하군. …한 잔 받게.'] } };
const SOC_SWORN = [
  { id:'oath', me:p => `${kin(p)}, 우리가 처음 맹세하던 날 기억하오?`, him:p => pick([`어찌 잊겠나. 같은 날 태어나지 못했어도 같은 날 죽자고 했지.`, `그날 마신 술맛을 아직도 기억하네. 세상에서 가장 쓴 술이었지.`]),
    r:[['w',`그 맹세, 지금도 변함없소.`],['b','그러니 천하를 쥐는 날까지 우리 형제는 죽지 맙시다!'],['j','그날 누가 제일 먼저 취했는지는 기억 안 나시오?']] },
  { id:'worryB', me:p => `${kin(p)}, 요즘 혼자 끙끙 앓는 게 보이오. 털어놓으시오.`, him:p => pick(['…들켰군. 실은 지난 싸움에서 잃은 부하들이 눈에 밟히네.','형제한테는 못 숨기겠군. 집에서 기별이 끊겼어.']),
    r:[['w','그 짐, 이제 반은 내가 지겠소.'],['d','사람을 보내 알아보겠소. 걱정 말고 기다리시오.'],['b','슬픔은 적에게 갚아 줍시다. 다음 싸움엔 내가 곁에 서겠소.']] },
  { id:'tease', me:p => `${kin(p)}, 또 술독에 빠지셨다는 소문이 돌던데?`, him:p => pick(['누가 그런 소리를! …뭐, 반은 맞네.','하하, 형제가 아니면 벌써 목을 쳤을 걸세.']),
    r:[['j','소문이 틀렸다면 오늘 증명해 보시오. 딱 한 잔만 드시고 일어나시오!'],['w', p => `그래도 몸은 아끼시오. ${kin(p)} 없으면 누가 내 등을 지키오.`],['b','다음 싸움에서 이기면 실컷 마십시다!']] },
  { id:'future', me:p => `천하가 평정되면 ${kin(p)}은 무얼 하고 싶소?`, him:p => pick(['고향에 돌아가 밭을 갈며 자네들과 술이나 마시겠네.','그런 날이 올까? …온다면 자네와 함께 맞고 싶네.']),
    r:[['w','그날 첫 잔은 내가 따르리다.'],['j', p => `밭은 ${kin(p)}이 갈고 술은 내가 빚지요.`],['d','그날을 앞당기려면 지금 할 일이 많소. 함께 갑시다.']] } ];
const SOC_CLOSE = [
  { id:'secret', me:p => '그대한테만 하는 말인데… 요즘 잠을 못 이루오.', him:p => pick(['나도 그렇네. 싸움이 끝나도 귀에서 북소리가 나지.','무슨 일인가. 자네 일이면 내 일이지.']),
    r:[['w','들어 주는 것만으로 한결 낫소.'],['j','그럼 오늘 밤은 함께 지새웁시다. 술이나 하지요.'],['d','머리를 비우게 내일 말이나 달립시다.']] },
  { id:'family', me:p => '식솔들은 다 평안하시오?', him:p => pick(['덕분에. 아이가 벌써 칼을 들겠다고 난리라네.','안사람이 자네 안부를 늘 묻네.']),
    r:[['w','다음엔 내가 직접 인사드리러 가겠소.'],['j','벌써 칼을? 그대를 닮아 큰일이구려!'],['b','그 아이, 크면 내게 보내시오. 잘 키우리다.']] } ];
/* 군주가 부하와 이야기할 때: 계급·관직에 따라 인사가 다르고, 상대는 나를 '주공'이라 부른다 */
function socHiSub(p){
  const off = officeOf(p.id), r = rkOf(p), C = G.court || {};
  if (C.gun===p.id) return pick(['주공, 마침 전선의 형세를 아뢰려던 참이었습니다.', '부르셨습니까. 군략에 관한 일이라면 언제든 말씀하십시오.']);
  if (C.gunS && C.gunS.includes(p.id)) return pick(['주공, 맡겨 주신 전선은 이상 없습니다.', '부르셨습니까. 전선에서 막 돌아온 길입니다.']);
  if (C.sang===p.id) return pick(['주공, 곳간 사정은 걱정 마십시오. 무슨 일이십니까?', '나랏일로 바쁘지만, 주공의 부르심이라면 만사 제쳐 둡니다.']);
  if (C.sangS && C.sangS.includes(p.id)) return '주공, 승상을 도와 장부를 정리하던 중이었습니다.';
  if (C.elite && C.elite.includes(p.id)) return pick([`${court().eName}의 ${p.n}, 주공 곁에 있습니다!`, '주공의 등 뒤는 제가 지키겠습니다. 부르셨습니까?']);
  if (r >= 9) return pick([`${NRANKS[r]} ${p.n}, 주공을 뵙습니다.`, '주공, 군의 일로 드릴 말씀이 많습니다.']);
  if (r >= 5) return pick(['부르셨습니까, 주공.', `${NRANKS[r]} ${p.n}, 대령했습니다.`]);
  return pick(['주공께서 친히 부르시다니… 황공하옵니다!', `미천한 ${J(NRANKS[r],'을')} 기억해 주시다니요.`, '예, 예! 무엇이든 분부만 내리십시오.']);
}
/* 부하가 주공에게 하는 말(하십시오체). 화제마다 따로 쓴다 */
const SOC_SUB = {
  season:() => pick([`${SEASON()}이면 고향 들판이 떠오릅니다. 한 해 농사를 걱정하시던 어른들 얼굴도요.`, '이맘때면 늘 행군 중이었습니다. 주공과 이렇게 마주 앉으니 꿈만 같습니다.']),
  old:() => pick(['젊어서 처음 전장에 나갔을 때입니다. 손이 떨려 창을 놓칠 뻔했지요.', '먼저 간 벗들입니다. 술만 들면 그 얼굴들이 떠오릅니다.']),
  young:() => pick(['언젠가 주공 곁에서 천하에 이름을 떨치고 싶습니다!', '부모님께 부끄럽지 않은 사람이 되는 것입니다.']),
  bet:() => pick(['주공과 술 내기라니, 황송하지만… 봐 드리지는 않겠습니다!', '좋습니다. 다만 내일 아침 군무에 늦어도 꾸짖지 마십시오.']),
  war:() => pick(['솔직히 그날은 죽는 줄 알았습니다. 운이 좋았지요.', '적의 기세가 대단했습니다. 다음엔 반드시 더 잘해 보이겠습니다.']),
  enemy:() => pick(['병력은 많으나 장수들 사이가 좋지 않다고 들었습니다.', '저들은 지금이 가장 강할 때입니다. 섣불리 건드리시면 안 됩니다.']),
  people:() => pick(['장터는 붐비지만 세금이 무겁다는 말이 돕니다.', '올해 작황이 나빠 걱정입니다.', '요즘은 도적이 줄어 백성들이 한숨 돌렸습니다.']),
  world:() => { const t = aliveFacs().filter(f => citiesOf(f.id).length).sort((a,b) => citiesOf(b.id).length - citiesOf(a.id).length)[0]; return t && t.id!==G.pfac ? `지금 형세로는 ${facName(t.id)}이 가장 앞서 있습니다. 하오나 판은 아직 모릅니다.` : '지금 천하에서 주공을 앞서는 세력은 없습니다. 다만 방심은 금물입니다.'; },
  scholar:p => { const q = socFree(p); return q ? `${city(q.city).n}에 ${q.n}이란 자가 있다고 합니다. 재주가 남다르다 들었습니다.` : '아직 귀에 들어온 인재는 없습니다.'; },
  book:() => pick(['손자를 즐겨 읽습니다. 싸우지 않고 이기는 것이 으뜸이라 했지요.', '오자를 읽습니다. 장수는 병사와 함께 먹고 자야 한다 했습니다.', '책보다 전장에서 배운 것이 더 많습니다.']),
  worry:() => pick(['식솔들이 먼 곳에 있어 늘 마음이 쓰입니다.', '제가 맡은 일을 제대로 하고 있는지 모르겠습니다.', '송구하오나… 다음 싸움이 두렵습니다.']),
  weapon:() => pick(['십 년을 쥐었습니다. 이제 팔의 일부입니다.', '무게가 조금 아쉽습니다. 대장장이를 바꿔야겠습니다.']),
  horse:() => pick(['말과 먼저 친해져야 합니다. 먹이를 직접 주지요.', '겁먹지 않는 것입니다. 말은 사람 마음을 다 압니다.']),
  scar:() => pick(['젊을 적 도적 떼와 싸우다 얻었습니다. 셋을 베고 하나에게 당했지요.', '국경 싸움에서 적 기병의 창끝이 스친 자리입니다.']),
  rematch:() => pick(['좋습니다! 다만 주공께서 지시면 술을 내셔야 합니다.', '하하, 주공께서 그 말씀을 벌써 세 번째 하십니다.']),
  teach:() => pick(['…부탁드립니다. 늘 거기서 막혔습니다.', '주공께서 손수 가르쳐 주시다니, 영광입니다.']),
  gift:() => pick(['이리 귀한 것을… 감사히 받겠습니다.', '주공의 은혜, 잊지 않겠습니다.']),
  secret:() => pick(['저도 그렇습니다. 싸움이 끝나도 귀에서 북소리가 납니다.', '무슨 일이십니까. 주공의 근심이면 제 근심입니다.']),
  family:() => pick(['덕분에 평안합니다. 아이가 벌써 칼을 들겠다고 야단입니다.', '안사람이 주공의 안부를 늘 여쭙니다.']) };
const SOC_END_SUB = {
  uiri:{ g:['주공의 뜻이 바르니, 이 몸 끝까지 따르겠습니다.','오늘 말씀, 가슴에 새기겠습니다.'], n:['명심하겠습니다.','그런 길도 있겠지요.'], b:['송구하오나 그 말씀은 의에 어긋나는 듯합니다.','…가볍게 넘길 일은 아닌 듯합니다.'] },
  sinjung:{ g:['과연 주공이십니다. 허투루 하시는 말씀이 없습니다.','오늘 말씀은 따로 적어 두겠습니다.'], n:['일리가 있습니다.','그것도 한 방법이겠습니다.'], b:['서두르시면 일을 그르칩니다.','송구하오나 빈틈이 보입니다.'] },
  yongjang:{ g:['하하! 바로 그겁니다, 주공! 가슴이 뜁니다!','그 기개면 어디든 따라가겠습니다!'], n:['예, 그렇습니까.','나쁘지 않습니다.'], b:['머리 아픈 말씀은 군사들에게 하시지요.','…솔직히 하품이 납니다, 주공.'] },
  gyohwal:{ g:['후후, 주공께서 이리 재치 있으실 줄은.','그 말씀, 쓸모가 있겠습니다.'], n:['그렇다 해 두지요.','주공의 속내는 아직 모르겠습니다.'], b:['그런 말씀으로는 사람을 움직이기 어렵습니다.','순진하시군요, 주공.'] },
  onhwa:{ g:['따뜻한 말씀, 감사합니다. 마음이 놓입니다.','주공 곁이라 든든합니다.'], n:['네, 무슨 뜻인지 알겠습니다.','그런 생각도 있겠지요.'], b:['…조금 거친 말씀이십니다.','다들 싸우자고만 하니 걱정입니다.'] },
  yasim:{ g:['크게 보시는군요. 그 판에 저도 끼워 주십시오.','그 그릇이면 천하를 담으시겠습니다.'], n:['흥, 그 정도는 누구나 합니다.','두고 보겠습니다.'], b:['그리 소심하셔서야.','작은 정에 매이시면 큰일을 못 하십니다.'] } };
const toLord = t => String(t).replace(/그대/g, '주공').replace(/자네/g, '주공');
function socEnemy(){ if (!G.pfac) return null; const nb = [...new Set(citiesOf(G.pfac).flatMap(c => c.adj).map(city).filter(c => c.owner && hostile(G.pfac, c.owner)).map(c => c.owner))]; return nb.sort((a,b) => totalTroops(b)-totalTroops(a))[0] || null; }
function socFree(p){ return npcs().filter(q => q.fac==='free' && active(q) && !q.army && dist(q.city, p.city) < 40).sort((a,b) => (b.m+b.i+b.l)-(a.m+a.i+a.l))[0] || null; }
function socialTalk(p, mode, ok){
  const tier = socTier(p), extra = mode==='gift' ? [] : tier==='sworn' ? SOC_SWORN.concat(SOC_CLOSE) : tier==='close' ? SOC_CLOSE : [];
  const all = (SOC_TOPICS[mode] || SOC_TOPICS.talk).concat(extra, extra.length ? extra : []), seen = p.tk || [];
  let pool = all.filter(t => (!t.ok || t.ok(p)) && !seen.includes(t.id)); if (!pool.length) pool = all.filter(t => !t.ok || t.ok(p));
  const T = pick(pool); p.tk = [T.id, ...seen].slice(0, Math.min(3, all.length - 1));
  const sub = G.role==='ruler' && p.fac===G.pfac && tier!=='sworn';
  const lines = [[p.id, sub ? socHiSub(p) : pick(SOC_HI[tier])(p)], ['me', T.me(p)], [p.id, sub ? (SOC_SUB[T.id] ? SOC_SUB[T.id](p) : toLord(T.him(p))) : T.him(p)]];
  const opts = T.r.slice().sort(() => Math.random() - .5);
  talkQ({ title: ({ drink:'술자리', talk:'담론', spar:'무예 겨루기', gift:'선물' })[mode] + ' · ' + p.n, bg: mode==='drink' ? 'bg_tavern' : mode==='gift' ? 'bg_market' : mode==='spar' ? campBg() : 'bg_house',
    lines, choices: opts.map(([k, t]) => ({ t: typeof t === 'function' ? t(p) : t, cn:'socRep', arg:p.id, arg2: k + '|' + T.id + '|' + mode + '|' + (ok ? 1 : 0) })) });
  p.tkT = (SOC_SWORN.concat(SOC_CLOSE).some(x => x.id===T.id)) ? 1 : 0;
}
function recruitTalk(p, ok){
  talkQ({ title:'등용 · '+p.n, bg:'bg_house', lines:[['me', `${p.n}, 그대의 재주가 필요하오. 나와 함께 천하를 바로잡지 않겠소?`], [p.id, lnP(ok ? 'join' : 'joinX', p)]] });
}

/* 평정: 달마다 정청에 모여 방침을 정한다 */
function councilOn(){ return opt().council!==0; }
function councilCast(){
  const pool = npcs().filter(p => p.fac===G.pfac && active(p) && !p.army && p.id!==G.pid);
  const used = new Set(), top = f => { const q = pool.filter(p => !used.has(p.id) || pool.length <= used.size).sort((a,b) => f(b)-f(a))[0] || null; if (q) used.add(q.id); return q; };
  const ws = top(p => p.i*2+p.l*.3), wa = top(p => p.m+p.l), cv = top(p => (JEONG[p.id]||p.i)+p.c);
  return { pool, wa, ws, cv };
}
// 정세 보고: 천하의 형세와 우리 국경
function councilReport(sp){
  const fs = aliveFacs().filter(f => citiesOf(f.id).length);
  const top = fs.slice().sort((a,b) => citiesOf(b.id).length - citiesOf(a.id).length)[0];
  const nb = [...new Set(citiesOf(G.pfac).flatMap(c => c.adj).map(city).filter(c => c.owner && c.owner!==G.pfac).map(c => c.owner))];
  const enemy = nb.filter(f => !allied(G.pfac, f)).sort((a,b) => totalTroops(b)-totalTroops(a))[0];
  const ally = Object.keys(fac(G.pfac).ally || {}).filter(f => G.facs[f] && G.facs[f].alive);
  const inc = G.armies.filter(a => a.fac!==G.pfac && city(a.to).owner===G.pfac && a.state!=='return');
  let t = `천하에서 가장 큰 세력은 ${facName(top.id)}(성 ${citiesOf(top.id).length}개)입니다.`;
  if (enemy) t += ` 이웃 가운데 가장 위협이 되는 것은 ${facName(enemy)}, 병력 ${fmt(totalTroops(enemy))}입니다.`;
  if (inc.length) t += ` 지금 적군 ${inc.length}개 군단이 우리 땅으로 오고 있습니다!`;
  else if (ally.length) t += ` 동맹: ${ally.map(facName).join(', ')}.`;
  return [sp ? sp.id : null, t];
}
// 상소: 한 달에 한 번, 백성·장수·사신의 일
function petition(cast){
  const mine = citiesOf(G.pfac); if (!mine.length || Math.random() < .25) return null;
  const c = pick(mine), cv = cast.cv || cast.wa, list = [];
  if (c.dev <= 7 || G.month>=6 && G.month<=8) list.push({ w:2, who:cv, t:`${c.n}에 흉년이 들어 백성이 굶주립니다. 곳간을 여시겠습니까?`,
    ch:[{ t:`구휼한다`, sub:'금 150', cn:'relief', arg:c.id, off:G.gold<150 }, { t:'곳간을 지킨다', cn:'ignoreFamine', arg:c.id }] });
  if (c.troops >= 2500) list.push({ w:1.5, who:cast.wa, t:`${c.n} 근처에 도적 떼가 들끓습니다. 제가 군사를 이끌고 소탕하겠습니다.`,
    ch:[{ t:`${cast.wa ? cast.wa.n+'에게 ' : ''}토벌을 맡긴다`, sub:'병력 소모', cn:'bandits', arg:c.id, arg2:cast.wa && cast.wa.id }, { t:'내버려 둔다', cn:'ignoreBandits', arg:c.id }] });
  const greedy = cast.pool.filter(p => (p.loy??70) < 75 && !p.fam).sort((a,b) => (a.loy??70)-(b.loy??70))[0];
  if (greedy) list.push({ w:1.2, who:greedy, t:`주공, 그동안의 공에 비해 녹봉이 박합니다. 헤아려 주십시오.`,
    ch:[{ t:`${greedy.n}의 녹봉을 올린다`, sub:'금 80', cn:'raise', arg:greedy.id, off:G.gold<80 }, { t:'지금은 어렵다고 달랜다', cn:'refuseRaise', arg:greedy.id }] });
  list.push({ w:.8, who:null, t:`거상 한 사람이 군자금 300을 바치며 벼슬자리를 청합니다.`,
    ch:[{ t:'받고 벼슬을 내린다', sub:'금 +300', cn:'merchant', arg:1 }, { t:'돌려보낸다', sub:'인망', cn:'merchant', arg:0 }] });
  const nbs = [...new Set(mine.flatMap(x => x.adj).map(city).filter(x => x.owner && x.owner!==G.pfac && !allied(G.pfac, x.owner)).map(x => x.owner))];
  const env = nbs.find(f => totalTroops(f) < totalTroops(G.pfac));
  if (env) list.push({ w:1.3, who:null, t:`${facName(env)}에서 사신이 왔습니다. 화친을 맺고 싶다 합니다.`,
    ch:[{ t:'화친을 받아들인다', sub:'1년 동맹', cn:'envoy', arg:env }, { t:'돌려보낸다', cn:'envoyNo', arg:env }] });
  const hidden = npcs().filter(p => p.fac==='free' && active(p) && !p.army && city(p.city).owner!==G.pfac && notable(p)).sort((a,b) => (b.m+b.i+b.l)-(a.m+a.i+a.l))[0];
  if (hidden) list.push({ w:1, who:cast.ws, t:`${city(hidden.city).n}에 ${hidden.n}(이)라는 인재가 숨어 산다고 합니다. 사람을 보내 모셔 오시지요.`,
    ch:[{ t:'예물을 들려 사람을 보낸다', sub:'금 100', cn:'invite', arg:hidden.id, off:G.gold<100 }, { t:'때가 아니다', cn:'none' }] });
  const tot = list.reduce((a,x) => a+x.w, 0); let r = Math.random()*tot;
  for (const x of list){ r -= x.w; if (r <= 0) return x; }
  return list[0] || null;
}
function councilRuler(){
  const cast = councilCast(); if (!cast.pool.length) return null;
  const { wa, ws, cv } = cast, mineC = citiesOf(G.pfac), props = [];
  // 무장: 출진 · 방비 · 훈련
  if (wa){
    const cand = [];
    for (const c of mineC) for (const a of c.adj){ const t = city(a); if (!t.owner || hostile(G.pfac, t.owner)) cand.push([t, mineC.filter(x => x.adj.includes(t.id)).reduce((s,x)=>s+x.troops,0) / (t.troops + t.wall*40 + 500)]); }
    cand.sort((a,b) => b[1]-a[1]);
    if (cand.length && cand[0][1] > .9){ const t = cand[0][0];
      props.push([cand[0][1], [wa.id, `${t.n}의 수비가 ${visible(t.id) ? fmt(t.troops)+'뿐입니다.' : '얇다는 소문입니다.'}${LN.warTail[persOf(wa)]}`], { t:`${wa.n}: ${t.n} 출진`, sub:'출진 계획', sheet:'war', arg:t.id, by:wa.id, off:G.ap<=0 }]); }
    const weak = mineC.map(c => [c, threatOf(c, G.pfac) - c.troops]).filter(x => x[1] > 2000).sort((a,b) => b[1]-a[1])[0];
    const src = weak && weak[0].adj.map(city).filter(x => x.owner===G.pfac && x.troops >= 4000 && threatOf(x, G.pfac) < x.troops*.6).sort((a,b) => b.troops-a.troops)[0];
    if (weak && src) props.push([1.5, [wa.id, `${weak[0].n}이(가) 위태롭습니다. ${src.n}의 병력 절반을 옮겨 막으시지요.`], { t:`${wa.n}: ${src.n} → ${weak[0].n} 병력 이동`, sub:fmt(Math.round(src.troops*.5)), act:'transport', arg:weak[0].id, arg2:src.id, by:wa.id, again:1, off:G.ap<=0 }]);
    if (G.train < 60) props.push([.7, [wa.id, `군사들의 훈련이 ${G.train}에 머물러 있습니다. 조련하시지요.`], { t:`${wa.n}: 군사 훈련`, sub:'금 60', act:'train', by:wa.id, again:1, off:G.ap<=0 || G.gold<60 }]);
  }
  // 책사: 계략 · 정찰 · 외교
  if (ws){
    const th = G.armies.filter(a => a.fac!==G.pfac && city(a.to).owner===G.pfac && a.state!=='return').sort((a,b)=>b.troops-a.troops)[0];
    if (th) props.push([2, [ws.id, `${facName(th.fac)}의 군단 ${fmt(th.troops)}이(가) ${J(city(th.to).n,'을')} 노립니다. 유언비어로 발을 묶으십시오.`], { t:`${ws.n}: 유언비어`, sub:`${Math.round(armyPlotChance(th)*100)}%`, act:'armyPlot', arg:'rumor', arg2:th.id, by:ws.id, again:1, off:G.ap<=0 }]);
    const pc = mineC.flatMap(c => c.adj).map(city).find(t => t.owner && hostile(G.pfac, t.owner) && plotRange(t.id));
    if (pc) props.push([.9, [ws.id, `${pc.n}에 손을 써 두면, 칠 때 한결 수월할 것입니다.`], { t:`${ws.n}: ${pc.n} 계략`, sub:'계략 고르기', sheet:'plot', arg:pc.id, by:ws.id, off:G.ap<=0 }]);
    const unseen = mineC.flatMap(c => c.adj).map(city).find(t => t.owner && t.owner!==G.pfac && !visible(t.id));
    if (unseen) props.push([.6, [ws.id, `${unseen.n}의 사정을 모릅니다. 첩자를 보내 알아보겠습니다.`], { t:`${ws.n}: ${unseen.n} 정찰`, sub:'6개월', act:'scout', arg:unseen.id, by:ws.id, again:1, off:G.ap<=0 }]);
    const f = aliveFacs().filter(x => x.id!==G.pfac && !allied(G.pfac, x.id) && citiesOf(x.id).length).sort((a,b)=>citiesOf(b.id).length-citiesOf(a.id).length);
    const big = f[0], partner = big && f.find(x => x!==big && citiesOf(x.id).some(c => c.adj.some(a => city(a).owner===big.id)));
    if (partner) props.push([1, [ws.id, `${facName(big.id)}이(가) 너무 커졌습니다. ${J(facName(partner.id),'과')} 손을 잡아 함께 막으시지요.`], { t:`${ws.n}: ${facName(partner.id)}에 동맹 제안`, sub:'금 200', act:'diplo', arg:partner.id, by:ws.id, again:1, off:G.ap<=0 || G.gold<200 }]);
  }
  // 문관: 포상 · 내정 · 징병 · 등용
  if (cv){
    const low = npcs().filter(p => p.fac===G.pfac && active(p) && !p.fam && p.loy<55).sort((a,b)=>a.loy-b.loy)[0];
    if (low) props.push([1.6, [cv.id, `${low.n}의 마음이 흔들립니다(충성 ${Math.round(low.loy)}). 상을 내려 붙잡으십시오.`], { t:`${cv.n}: ${low.n} 포상`, sub:'금 120', act:'reward', arg:low.id, by:cv.id, again:1, off:G.ap<=0 || G.gold<120 }]);
    const dv = mineC.filter(c => c.dev<10).sort((a,b)=>a.dev-b.dev)[0];
    if (dv && G.gold>=devCost(dv)) props.push([.8, [cv.id, `${dv.n}의 개발이 ${dv.dev}에 머물러 있습니다. 금 ${devCost(dv)}을 들이면 세금이 달마다 ${devGain(dv)}씩 늡니다.`], { t:`${cv.n}: ${dv.n} 내정`, sub:`금 ${devCost(dv)}`, act:'develop', arg:dv.id, by:cv.id, again:1, off:G.ap<=0 }]);
    const dr = mineC.filter(c => (c.pool||0)>=600).sort((a,b)=>(b.pool||0)-(a.pool||0))[0];
    if (dr) props.push([.9, [cv.id, `${dr.n}에 장정 ${fmt(dr.pool)}명이 모여 있습니다. 병사를 모으시지요.`], { t:`${cv.n}: ${dr.n} 징병`, sub:'금 24~', act:'draft', arg:dr.id, by:cv.id, again:1, off:G.ap<=0 || G.gold<24 }]);
    const fr = npcs().find(p => p.fac==='free' && active(p) && !p.army && city(p.city).owner===G.pfac && notable(p));
    if (fr) props.push([1.4, [cv.id, `재야의 ${fr.n}이(가) ${city(fr.city).n}에 머물고 있습니다. 불러 쓰시지요.`], { t:`${cv.n}: ${fr.n} 등용`, sub:'인재', act:'recruit', arg:fr.id, by:cv.id, again:1, off:G.ap<=0 }]);
  }
  props.sort((a,b) => b[0]-a[0]);
  const use = props.slice(0, 5), pt = petition(cast);
  const lines = [[null, `${city(G.city).n}의 정청. 장수들이 모였다. 금 ${fmt(G.gold)} · 총병력 ${fmt(totalTroops(G.pfac))} · 행동력 ${G.ap}.`], councilReport(ws || cv || wa), ...use.map(x => x[1])];
  const choices = use.map(x => x[2]);
  if (pt){ lines.push([pt.who ? pt.who.id : null, pt.t]); pt.ch.forEach(c => { c.grp = 'pt'; c.t = '상소: ' + c.t; choices.push(c); }); }
  lines.push([null, '누구의 진언을 받아들이겠는가? 여러 개를 골라도 된다. (채택한 장수와 인연 +2)']);
  choices.push({ t:'평정을 마친다', end:1 });
  return { title:`${dateStr()} 평정`, bg:'bg_council', lines, choices, council:1 };
}
// 상소 처리
const CN = {
  relMed(a, b){ if (!spend(200)) return '금이 모자라 중재하지 못했다.'; nrelAdd(a, b, 40); G.npair[rkey(a, b)] = 'calm'; for (const x of [a, b]) person(x).loy = clamp(person(x).loy + 2); return JF(`${person(a).n}과(와) ${person(b).n}이(가) 마지못해 손을 맞잡았다.`); },
  relSide(w, l){ person(w).loy = clamp(person(w).loy + 8); person(l).loy = clamp(person(l).loy - 12); nrelAdd(w, l, -10); return `${person(w).n}의 손을 들어 주었다. ${person(l).n}의 얼굴이 굳었다.`; },
  relSep(id, o){ const p = person(id), cs = citiesOf(G.pfac).filter(c => c.id!==p.city && c.id!==person(o).city); for (const F of frontsOf(G.pfac)){ const S = frState(F.id); S.gens = S.gens.filter(g => g!==id); for (const r in S.r||{}) if (S.r[r]===id) S.r[r] = null; }
    if (cs.length) p.city = cs.sort((x, y) => y.troops - x.troops)[0].id; G.npair[rkey(id, o)] = 'apart'; return `${J(p.n,'을')} ${cs.length ? JF(city(p.city).n + '(으)로') : '멀리'} 보냈다. 얼굴을 안 보니 다툼은 잦아들 것이다.`; },
  relKeep(id, o){ if (!spend(500)) return '금이 모자라 붙잡지 못했다.'; const p = person(id); p.loy = clamp(p.loy + 20); nrelAdd(id, o, 25); return `${J(p.n,'이')} 금과 진심 어린 말에 마음을 돌렸다.`; },
  relLet(id){ const p = person(id); const en = [...new Set(citiesOf(G.pfac).flatMap(c => c.adj).map(city).filter(c => c.owner && hostile(G.pfac, c.owner)).map(c => c.owner))];
    for (const F of frontsOf(G.pfac)){ const S = frState(F.id); S.gens = S.gens.filter(g => g!==id); for (const r in S.r||{}) if (S.r[r]===id) S.r[r] = null; }
    if (en.length){ const f = pick(en); p.fac = f; p.city = citiesOf(f)[0].id; p.loy = 60; news(JF(`${J(p.n,'이')} ${facName(f)}(으)로 떠났다.`), true, true); } else { p.fac = 'free'; news(`${J(p.n,'이')} 벼슬을 버리고 떠났다.`, true, true); } return `${J(p.n,'이')} 떠났다.`; },
  execY(id){ ACT.executeGo(id); return null; },
  execN(id){ const p = person(id); if (p){ p.loy = clamp(p.loy + 6); for (const q of npcs()) if (q.fac===G.pfac && active(q)) q.loy = clamp(q.loy + 2); } return `${J(p.n,'을')} 살려 두었다. 장수들이 주공의 너그러움에 감복했다. (모든 장수 충성 +2)`; },
  famRep(who, a2){
    const f = famSpk(who); if (!f) return null; const [ef, tid, ix] = String(a2).split('|'), chips = []; let reply = '';
    if (who.startsWith('kid:')){ const k = G.kids.find(x => x.id===who.slice(4)); if (!k) return null; const a = G.year - k.born, band = a < 3 ? 'baby' : a < 15 ? 'child' : 'adult';
      const T = (FAM_KID[band] || []).find(t => t.id===tid); reply = T && T.r[+ix] ? T.r[+ix][3] : '';
      if (!k.pid && k.st[ef] != null){ k.st[ef] = clamp(k.st[ef] + 1, 1, 100); chips.push([`${k.n} ${ST[ef]} 잠재력 +1`, true]); }
      else if (k.pid && person(k.pid)){ addBond(k.pid, 3); chips.push(['인연 +3', true]); }
      k.love = (k.love||0) + 1; if (k.love % 5 === 0) chips.push([`${k.n}와(과)의 정이 깊어졌다`, true]);
    } else { const sp = spList().find(x => x.id===who.slice(3)); if (!sp) return null; sp.love = (sp.love||0) + 1;
      const T = FAM_SP.find(t => t.id===tid); reply = T && T.r[+ix] ? T.r[+ix][3] : '';
      if (ef==='hp' || ef==='hp2'){ const v = ef==='hp2' ? 10 : 5; G.hp = clamp(G.hp + v); chips.push([`체력 +${v}`, true]); }
      else if (ef==='gold'){ if (G.gold >= 60){ G.gold -= 60; chips.push(['금 -60', false], [G.role==='ruler' ? '민심 +2' : '명성 +', true]); trustAdd(2); } }
      else if (ef==='gold2'){ G.gold += 150; chips.push(['금 +150', true]); }
      else if (ef==='loy'){ const low = G.pfac ? npcs().filter(p => p.fac===G.pfac && active(p)).sort((a, b) => (a.loy??70) - (b.loy??70))[0] : null; if (low){ chips.push([`귀띔: ${low.n} 충성 ${Math.round(low.loy)}`, false]); } }
      else if (ef==='tip'){ G.hp = clamp(G.hp + 3); chips.push(['체력 +3', true]); }
      else if (ef==='kid'){ const k = G.kids.filter(k => !k.dead && G.year-k.born < 15)[0]; if (k){ const st = pick(['m','i','l','c']); k.st[st] = clamp(k.st[st] + 1, 1, 100); chips.push([`${k.n} ${ST[st]} +1`, true]); } }
      else chips.push(['정이 깊어졌다', true]);
      if (ef==='love' && Math.random() < .12 && G.kids.length < 8 && ageOf(me()) < 56){ const k = makeKid(sp); G.kids.push(k); chips.push([`${k.sex==='남'?'아들':'딸'} ${k.n} 탄생`, true]); news(`${k.sex==='남'?'아들':'딸'} ${J(k.n,'이')} 태어났다.`, true, true); }
    }
    talkQ({ title:f.n, bg:'bg_house', lines:[[who, reply || '…네.'], [null, pick(['잠시 말없이 함께 앉아 있었다. 바깥의 난세가 잠깐 멀게 느껴졌다.', '등불이 낮게 흔들렸다. 오랜만에 마음이 편안했다.', '창밖으로 바람이 지나갔다. 오늘 밤은 깊이 잠들 수 있을 것 같다.', '짧은 시간이었지만, 다시 싸울 힘이 생겼다.'])]] });
    toast(`${f.n}와(과) 따뜻한 시간을 보냈다.`, chips); return null;
  },
  socRep(pid, a2){
    const p = person(pid); if (!p) return;
    const [k, tid, mode, okf] = a2.split('|'), ps = persOf(p), lk = ((SOC_LIKE[ps] || SOC_LIKE.uiri)[k] || 0) - (okf==='0' ? 1 : 0), E = SOC_END[ps] || SOC_END.uiri;
    const v0 = lk >= 2 ? ri(4, 6) : lk === 1 ? ri(2, 3) : lk < 0 ? -2 : 1, v = v0 < 0 && (isSworn(pid) || bond(pid) >= 80) ? 0 : v0;
    addBond(pid, v); if (G.role==='ruler' && p.fac===G.pfac && v > 0) p.loy = clamp(p.loy + Math.ceil(v/2));
    const T = (SOC_TOPICS[mode] || []).concat(SOC_SWORN, SOC_CLOSE).find(t => t.id===tid); let extra = '';
    const tier = socTier(p), subR = G.role==='ruler' && p.fac===G.pfac && tier!=='sworn', E2 = subR ? (SOC_END_SUB[ps] || SOC_END_SUB.uiri) : SOC_END2[tier];
    if (T && T.tip==='scout' && v > 0){ const q = socFree(p); if (q){ G.scout[q.city] = Math.max(G.scout[q.city]||0, mi() + 3); extra = ` ${q.n}이(가) ${city(q.city).n}에 있다는 것을 알았다.`; } }
    talkQ({ title: ({ drink:'술자리', talk:'담론', spar:'무예 겨루기', gift:'선물' })[mode] + ' · ' + p.n, bg: mode==='drink' ? 'bg_tavern' : mode==='spar' ? campBg() : 'bg_house', lines:[[pid, (() => { const k2 = lk >= 2 ? 'g' : lk < 0 ? 'b' : 'n', L = pick(E2 ? E2[k2] : E[k2]), t2 = typeof L === 'function' ? L(p) : L; return G.role==='ruler' && p.fac===G.pfac && tier!=='sworn' ? toLord(t2) : t2; })()]] });
    toast(`${p.n}: ${lk >= 2 ? '마음이 통했다' : lk < 0 ? '말이 엇갈렸다' : '고개를 끄덕였다'}.${extra}`, [[`인연 ${v >= 0 ? '+' : ''}${v}`, v > 0]], v < 0);
    return null;
  },
  relief(cid){ const c = city(cid); G.gold -= 150; c.morale = Math.min(100, (c.morale??100) + 20); c.pool = (c.pool||0) + c.dev*80; me().c = clamp(me().c + 1); return `${c.n}의 백성이 주공의 은혜에 감읍했다. 민심이 오르고 장정이 모여든다. (인망 +1)`; },
  ignoreFamine(cid){ const c = city(cid); c.morale = Math.max(30, (c.morale??100) - 15); const n = Math.round(c.troops*.04); c.troops -= n; return `${c.n}의 민심이 흉흉하다. 굶주린 병사 ${fmt(n)}이 달아났다.`; },
  bandits(cid, gid){ const c = city(cid), g = person(gid), ok = Math.random() < clamp(.55 + ((g ? g.m+g.l : 100) - 120)/200, .3, .95), loss = Math.round(c.troops*(ok ? .03 : .08)); c.troops -= loss;
    if (ok){ G.gold += 120; if (g) addBond(g.id, 3); return `${g ? g.n+'이(가)' : '군이'} 도적을 소탕했다. 노획한 금 120. (병력 -${fmt(loss)})`; } return `토벌이 실패했다. 병력 ${fmt(loss)}을 잃었다.`; },
  ignoreBandits(cid){ const c = city(cid); G.gold = Math.max(0, G.gold - 60); return `도적이 ${c.n}의 상단을 털었다. 세금 60이 덜 걷혔다.`; },
  raise(id){ const p = person(id); G.gold -= 80; p.loy = clamp(p.loy + 12); addBond(id, 4); return `${p.n}이(가) 깊이 고개를 숙였다. (충성 +12)`; },
  refuseRaise(id){ const p = person(id); p.loy = clamp(p.loy - 6); return `${p.n}이(가) 말없이 물러갔다. (충성 -6)`; },
  merchant(take){ if (+take){ G.gold += 300; me().c = clamp(me().c - 1); for (const p of npcs().filter(q => q.fac===G.pfac && hasT(q,'chungjeol'))) p.loy = clamp(p.loy - 3); return '금 300을 얻었다. 강직한 신하들은 못마땅해한다. (인망 -1)'; }
    me().c = clamp(me().c + 1); return '벼슬은 돈으로 사는 것이 아니라며 돌려보냈다. 소문이 퍼졌다. (인망 +1)'; },
  envoy(f){ fac(G.pfac).ally[f] = 12; fac(f).ally[G.pfac] = 12; return `${J(facName(f),'과')} 1년 동안 화친을 맺었다.`; },
  envoyNo(f){ return `${facName(f)}의 사신을 돌려보냈다.`; },
  invite(id){ const p = person(id); G.gold -= 100; if (Math.random() < clamp(.35 + (me().c-60)/120 + bond(id)/150, .1, .9)){ p.fac = G.pfac; p.city = G.city; p.loy = 60; addBond(id, 8); recruitTalk(p, true); return `${p.n}이(가) 예물을 받고 찾아와 휘하에 들었다!`; }
    addBond(id, 4); return `${p.n}이(가) 예물만 받고 정중히 사양했다. (인연 +4)`; },
  none(){ return '그 일은 덮어 두었다.'; },
  // 장수의 평정
  answer(ok){ if (+ok){ trustAdd(4); G.merit += 5; return '주공이 무릎을 쳤다. "옳다, 그대 말대로 하겠다." (신뢰 +4, 공적 +5)'; } trustAdd(-1); return '주공이 고개를 저었다. "그건 아니다." (신뢰 -1)'; },
  askY(){ const d = G.askOffer; G.askOffer = null; if (!d) return ''; d.until = mi() + DIRS[d.k].mo; (G.dirs = G.dirs || []).push(d); addBond(d.by, 2); return `${d.pn}의 부탁을 받아들였다. 할 일은 「지침」에서 볼 수 있다.`; },
  askN(){ const d = G.askOffer; G.askOffer = null; if (!d) return ''; addBond(d.by, -2); return `${J(d.pn, '은')} 씁쓸히 웃으며 돌아섰다. (인연 -2)`; },
  path(k){ if (G.path || !PATHS[k]) return ''; G.path = k; G.pathXp = 0; const P = PATHS[k]; news(`${P.n}의 길을 택했다. ${P.t[0]}의 직함을 받았다.`, true, true); return `${P.n}의 길을 택했다. ${P.t[0]}: ${P.perk[0]}`; },
  dirTake(i){ const d = (G.dirOffer||[])[+i]; if (!d) return ''; const nm = DIRS[d.k].n, tx = DIRS[d.k].txt(d); return dirTake(+i) ? `지침을 받들었다: ${tx}. (${DIRS[d.k].mo}개월)` : '이미 맡은 지침이 둘이다. 먼저 끝내야 한다.'; },
  dirRe(){ if (G.dirRe) return '이미 한 번 청했다.'; G.dirRe = 1; const v = trustAdd(-1); G.dirOffer = dirOffers(); return `주공이 잠시 생각하더니 다른 일을 내놓았다. 「지침」에서 고를 수 있다. (신뢰 ${v})`; },
  dirTroops(){ G.askTroopsAt = mi(); if (Math.random() < clamp(.2 + G.trust/160 + G.rank*.05, .1, .85)){ const n = Math.min(troopCap() - G.troops, 400 + G.rank*150); G.troops += Math.max(0, n); return `주공이 병사 ${fmt(Math.max(0, n))}을 떼어 주었다.`; } trustAdd(-1); return '주공이 고개를 저었다. "지금 가진 병사로 해내라." (신뢰 -1)'; },
  help(id){ if (!spend(0)) return '행동력이 없다.'; const p = person(id); addBond(id, 6); G.merit += 2; return `${p.n}의 일을 도왔다. (인연 +6, 공적 +2)`; },
};
function councilOfficer(){
  const lord = person(fac(G.pfac).ruler); if (!lord || !active(lord) || lord.id===G.pid) return null;
  const lines = [[null, `${facName(G.pfac)}의 평정. 주공 ${lord.n} 앞에 장수들이 늘어섰다.`]], choices = [];
  const m = G.mission, key = m ? JSON.stringify([m.t, m.target||m.city||m.npc||'', m.goal]) : '';
  if (m && G.mSeen!==key){ G.mSeen = key; lines.push([lord.id, `${me().n}, ${missionText(m)}. ${m.months}개월을 주겠다.`]); }
  else lines.push([lord.id, lnP('greet', lord)]);
  // 이달의 지침: 주공이 직접 내놓는다 (두 달에 한 번)
  let dirShown = false;
  if ((G.dirOffer||[]).length && !G.dirSeen && dirsOf(0).length < DIR_MAX){ dirShown = true; G.dirSeen = 1; const d0 = G.dirOffer[0];
    lines.push([lord.id, dirSay(DIRS[d0.k].cat, lord)]); lines.push([null, `맡길 일이 ${G.dirOffer.length}가지 나왔다. 하나를 골라 받들 수 있다. (나머지는 「지침」에서 더 받을 수 있다)`]);
    G.dirOffer.forEach((d, i) => choices.push({ t:`받든다: ${DIRS[d.k].txt(d)}`, sub:`${DCAT[DIRS[d.k].cat][0]} · ${DIRS[d.k].mo}개월`, cn:'dirTake', arg:i, grp:'dir' }));
    if (!G.dirRe) choices.push({ t:'다른 일을 청합니다', sub:'신뢰 -1', cn:'dirRe', grp:'dir' }); }
  if (G.troops < troopCap() - 300 && mi() - (G.askTroopsAt||0) >= 6) choices.push({ t:'병력을 더 주십시오', sub:'신뢰가 높을수록 통한다', cn:'dirTroops' });
  // 공을 쌓았으면 상을 내린다
  if (G.merit - (G.lastPraise||0) >= 60){ G.lastPraise = G.merit; G.gold += 100; trustAdd(2); lines.push([lord.id, `${me().n}의 공이 크다. 금 100을 내리노라.`]); }
  const col = npcs().filter(p => p.fac===G.pfac && active(p) && p.id!==lord.id && p.id!==G.pid && !p.army).sort((a,b)=>bond(b.id)-bond(a.id))[0];
  const th = G.armies.find(a => a.fac!==G.pfac && city(a.to).owner===G.pfac && a.state!=='return');
  if (col) lines.push([col.id, th ? `${facName(th.fac)}의 군대가 ${city(th.to).n}(으)로 다가오고 있다 하옵니다.` : (() => { const f = aliveFacs().filter(x => x.id!==G.pfac).sort((a,b)=>citiesOf(b.id).length-citiesOf(a.id).length)[0]; return f ? `요즘 ${facName(f.id)}의 세력이 날로 커지고 있습니다. 대비해야 합니다.` : '천하가 잠시 숨을 고르고 있습니다.'; })()]);
  // 주공의 하문: 정답은 형세로 정해진다. 지략이 높으면 실마리가 보인다.
  const nbs = [...new Set(citiesOf(G.pfac).flatMap(c => c.adj).map(city).filter(c => c.owner && hostile(G.pfac, c.owner)).map(c => c.owner))];
  const foe = nbs.sort((a,b) => totalTroops(b)-totalTroops(a))[0];
  if (foe && !dirShown && Math.random() < .6){
    const r = totalTroops(G.pfac) / Math.max(1, totalTroops(foe)), right = r > 1.25 ? 0 : r < .8 ? 2 : 1;
    lines.push([lord.id, `${facName(foe)}이(가) 국경에서 병력 ${fmt(totalTroops(foe))}을 거느리고 있다. 우리는 ${fmt(totalTroops(G.pfac))}. 그대라면 어찌하겠는가?`]);
    const hint = me().i >= 75 ? right : me().i >= 60 && Math.random() < .5 ? right : -1;
    ['먼저 쳐서 기세를 꺾어야 합니다', '성을 굳게 지키며 때를 기다려야 합니다', '다른 세력과 손잡아 함께 막아야 합니다'].forEach((t, i) => choices.push({ t:'아뢴다: '+t, sub: i===hint ? '지략: 이것이 맞다' : '', cn:'answer', arg: i===right ? 1 : 0, grp:'q' }));
  }
  if (col && G.ap > 0 && Math.random() < .5) { lines.push([col.id, pick(['군량 장부가 엉망이라 큰일입니다. 좀 도와주시겠소?', '병사들 조련에 손이 모자랍니다. 함께 해 주시겠소?', '성벽 보수를 맡았는데 일손이 부족하오.'])]);
    choices.push({ t:`${col.n}을(를) 돕는다`, sub:'행동력 1', cn:'help', arg:col.id, grp:'h' }); }
  const tgt = !G.inArmy && city(G.city).owner===G.pfac && !(G.campaign && G.campaign.until>=mi()) ? city(G.city).adj.map(city).filter(c => c.owner && hostile(G.pfac, c.owner)).sort((a,b)=>a.troops-b.troops)[0] : null;
  if (tgt && G.proposed!==mi()) choices.push({ t:`진언: ${tgt.n} 공략을 청한다`, sub:`${Math.round(proposeChance()*100)}%`, act:'propose', arg:tgt.id });
  choices.push({ t:'주공을 따로 뵙는다', sub:'알현', sheet:'audience', off:G.ap<=0 });
  choices.push({ t:'물러난다', end:1 });
  lines.push([null, '그대도 한마디 아뢸 수 있다.']);
  return { title:`${dateStr()} 평정`, bg:'bg_council', slots:{ r:lord.id }, lines, choices, council:1 };
}
const proposeChance = () => clamp(.25 + G.trust/200 + G.rank*.06 + (me().i-50)*.004, .1, .9);
function queueCouncil(force){
  if (SIM || !G.pfac || G.role==='ronin' || G.inArmy && !force) return;
  if (!force && !councilOn()) return;
  const c = G.role==='ruler' ? councilRuler() : councilOfficer();
  Snd.sfx('gong');
  if (c) talkQ(c);
}

