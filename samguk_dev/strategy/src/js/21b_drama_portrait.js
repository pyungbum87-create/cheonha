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
    <div class="tk-box ${who?side:'nar'}" id="tkBox">${who?`<span class="tk-name">${esc(who.n)}</span>`:''}<p class="tk-text">${esc(Dynasty.say(L[0], L[1]))}</p>${last && T.choices ? '' : '<span class="tk-more">▼</span>'}</div>${ch}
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
  if (fp) lines.push([fp.id, Dynasty.foeLine() || lnP(B.ps==='att' ? 'def' : 'cry', fp)]);
  if (mp) lines.push([mp.id===G.pid ? 'me' : mp.id, lnP(B.ps==='att' ? 'cry' : 'def', mp)]);
  talkQ({ title: B.relief ? `${city(B.to).n} 원군 요격` : B.field ? `${city(B.to).n} 성 밖 싸움` : isSiege(B) ? `${city(B.to).n} ${B.ps==='att' ? '공성전' : '수성전'}` : `${city(B.to).n} 전투`, bg:battleBg(B), lines });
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
