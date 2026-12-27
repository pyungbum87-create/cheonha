/* ---------------- 2026-12-27 황제가 된 뒤 ----------------
   사장님 "선위받아도 변하는 게 없다, 장수들 말투가 똑같다".
   선양(Emperor.throne)이나 칭제 사건으로 황제가 되면 G.flags.throne 이 서고, 나라 정보는 G.reign 에 담는다.
   G.reign = { n 국호, y 연 해, cap 도성, lv 황궁 등급, dec 다음 칙령 달, q 황후, h 태자 } */
const DYN_NAME = { liubei:'한', cao:'위', caopi:'위', sunjian:'오', sunce:'오', sunquan:'오', yuanshao:'조', yuanshu:'중', machao:'양', dongzhuo:'진', lvbu:'서', simayi:'진', liubiao:'초', liuzhang:'촉', gongsunzan:'연' };
const DYN_HAIL = ['만세! 만세! 만만세!', '폐하, 이 날을 보려고 살아왔사옵니다!', '새 나라의 첫 신하가 된 것이 평생의 영광이옵니다!', '소신, 뼈가 가루가 되도록 폐하를 모시겠사옵니다!'];
const DYN_FOE = ['스스로 황제라 부르는 역적아, 천하가 너를 용서치 않는다!', '황제? 가소롭구나. 내 눈에는 도적의 우두머리일 뿐이다!', '한나라를 훔친 자가 여기 왔구나. 목을 내놓아라!'];
const CROWN = { q:['황후', () => {}], h:['태자', id => { G.heir = id; }] };
class Dynasty {
  static on(){ return !!(typeof G!=='undefined' && G && G.flags && G.flags.throne && G.role==='ruler' && G.pfac); }
  static named(f){ return Dynasty.on() && f===G.pfac && G.reign ? `${G.reign.n}나라` : null; }
  static cap(){ return Dynasty.on() && G.reign ? G.reign.cap : null; }
  /** 황제가 되는 순간 (선양 · 칭제 공통) */
  static found(cap, lv){
    G.flags.throne = G.flags.throne || mi(); G.flags.emperor = 1;
    G.reign = { n:DYN_NAME[G.pid] || G.surname || '신', y:G.year, cap:cap || capitalOf(G.pfac) || G.city, lv:lv || 0, dec:mi() };
    Dynasty.ceremony();
  }
  static ceremony(){
    const top = npcs().filter(p => p.fac===G.pfac && active(p)).sort((a, b) => bond(b.id) - bond(a.id) || (b.loy??70) - (a.loy??70)).slice(0, 2), def = G.reign.n;
    const L = [...new Set([def, '진', '초', '연', '제'])].slice(0, 4);
    talkQ({ title:'즉위식', bg:'bg_palace', lines:[[null, `${J(me().n,'이')} 면류관을 쓰고 단 위에 올랐다. 문무백관이 세 번 절하고 아홉 번 머리를 조아린다.`], ...top.map((p, i) => [p.id, DYN_HAIL[i ? 1 + hashStr(p.id)%3 : 0]]), [top[0] ? top[0].id : null, '폐하, 새 나라의 이름을 정해 주시옵소서.']],
      choices:L.map((n, i) => ({ t:`「${n}」나라라 하라`, sub:i ? '' : '그대에게 어울리는 이름', cn:'reign', arg:'name', arg2:n })) });
  }
  static CH = {
    name(n){ G.reign.n = n; news(`${J(me().n,'이')} 황제가 되어 ${n}나라를 열었다.`, true, true); return `이제 그대는 ${n}나라의 황제다. 행동력 +1, 온 나라의 세금 +15%. 지도의 도성에서 「황궁」을 열 수 있다.`; }
  };
  static choose(k, a){ return G.reign && Dynasty.CH[k] ? Dynasty.CH[k](a) : null; }
  static month(){
    if (!Dynasty.on()) return;
    if (!G.reign) return Dynasty.found(G.emp && G.emp.end==='me' ? G.emp.at : null, G.emp && G.emp.end==='me' ? G.emp.lv : 0);   /* 예전 저장: 이미 선양을 받은 판 */
    const R = G.reign, now = mi(), c = city(R.cap);
    if (!c || c.owner!==G.pfac){ const to = capitalOf(G.pfac); if (to){ R.cap = to; if (R.lv) R.lv--; G.trust = clamp(G.trust - 10); news(`도성을 잃었다. 황제의 수레가 ${J(city(to).n,'으로')} 옮겨 갔다. (민심 -10)`, true, true); } }
    if (now % 3===0){ G.trust = clamp(G.trust + 1); for (const p of npcs()) if (p.fac===G.pfac) p.loy = clamp((p.loy??70) + 1 + (R.lv > 2 ? 1 : 0)); }
    if (G.month===1){ const L = aliveFacs().filter(f => f.id!==G.pfac && citiesOf(f.id).length && (allied(G.pfac, f.id) || !hostile(G.pfac, f.id))), g = L.reduce((a, f) => a + 60 + citiesOf(f.id).length*20, 0) + citiesOf(G.pfac).length*15; G.gold += g; news(`정월 초하루, 문무백관이 궁궐에서 황제에게 새해 인사를 올렸다. ${L.length ? L.map(f => facName(f.id)).slice(0, 3).join('·') + '의 사신도 왔다. ' : ''}(금 +${fmt(g)})`, true, true); }
  }
  /** 황제의 나라는 어디서나 세금이 더 걷힌다. 도성은 황궁 등급만큼 더 */
  static tax(c){ return !Dynasty.on() ? 1 : 1.15 + (G.reign && c.id===G.reign.cap ? G.reign.lv*.1 : 0); }
  static ap(){ return Dynasty.on() ? 1 : 0; }

  /* ---- 말투: 우리 신하가 황제에게 하는 말은 궁중 말로 바꾼다 ---- */
  static subject(id){ if (!Dynasty.on() || !id || id==='me' || id===G.pid) return false; const p = person(id); return !!p && p.fac===G.pfac; }
  static say(id, t){ return Dynasty.subject(id) ? Dynasty.court(t) : Dynasty.on() && (id==='me' || id===G.pid) ? Dynasty.royal(t) : t; }
  /** 화면 글에 남은 '주공'을 바로잡는다 */
  static fix(html){ return Dynasty.on() ? Dynasty.title(String(html)) : html; }
  static title(t){ return t.replace(/주공(?!격)(이십|이시|이신|이라|이|을|은|과|으로)?/g, (m, j, i, s) => {
    const end = !/[가-힣]/.test(s[i + m.length] || ''), MAP = { '이십':'십', '이시':'시', '이신':'신', '이라':'라', '을':'를', '은':'는', '과':'와', '으로':'로' };
    if (!j) return '폐하'; if (j==='이') return end ? '폐하가' : '폐하이'; return j.length===1 && !end ? '폐하' + j : '폐하' + MAP[j]; }); }
  static court(t){
    const jong = ch => { const k = ch.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? k%28 : -1; }, cut = ch => String.fromCharCode(ch.charCodeAt(0) - jong(ch));
    let s = Dynasty.title(String(t).replace(/(그대|자네|귀공)(들)?/g, (m, a, b) => b ? m : '주공').replace(/주공가(?![가-힣])/g, '주공이').replace(/주공를/g, '주공을').replace(/주공는/g, '주공은').replace(/주공와/g, '주공과').replace(/주공라면/g, '주공이라면'));
    s = s.replace(/(^|[^가-힣])이 몸(?=[^가-힣]|은|이|도|을|에|의)/g, '$1소신').replace(/(^|[^가-힣])(제가|내가)(?![가-힣])/g, '$1소신이').replace(/(^|[^가-힣])(저는|나는)(?![가-힣])/g, '$1소신은').replace(/(^|[^가-힣])(저도|나도)(?![가-힣])/g, '$1소신도')
      .replace(/(^|[^가-힣])(저를|나를)(?![가-힣])/g, '$1소신을').replace(/(^|[^가-힣])(제게|저에게|나에게|내게)(?![가-힣])/g, '$1소신에게').replace(/(^|[^가-힣])(제|내) (?=[가-힣])/g, '$1소신의 ');
    s = s.replace(/겁니다/g, '것이옵니다').replace(/([가-힣])십시오/g, '$1시옵소서').replace(/([가-힣])(니다|니까)/g, (m, a, b) => a==='습' ? '사옵' + b : a==='옵' || jong(a)!==17 ? m : cut(a) + '옵' + b);
    s = s.replace(/([가-힣])소(?=([.!?…,]))/g, (m, a, p) => jong(a) > 0 ? a + (p==='?' ? '사옵니까' : '사옵니다') : m).replace(/시오(?=[.!…])/g, '시옵소서').replace(/([가-힣])오(?=([.!?…,]))/g, (m, a, p) => a==='시' || jong(a)!==0 ? m : a + (p==='?' ? '옵니까' : '옵니다'));
    return s.replace(/는구려/g, '나이다').replace(/([가-힣])구려/g, (m, a) => jong(a) > 0 ? a + '사옵니다' : a + '옵니다');
  }
  static royal(t){ return String(t).replace(/(^|[^가-힣])(내가|이 몸이)(?![가-힣])/g, '$1짐이').replace(/(^|[^가-힣])(나는|이 몸은)(?![가-힣])/g, '$1짐은').replace(/(^|[^가-힣])나와(?![가-힣])/g, '$1짐과').replace(/(^|[^가-힣])나도(?![가-힣])/g, '$1짐도').replace(/(^|[^가-힣])나를(?![가-힣])/g, '$1짐을').replace(/(^|[^가-힣])내게(?![가-힣])/g, '$1짐에게').replace(/(^|[^가-힣])(내|나의) (?=[가-힣])/g, '$1짐의 '); }
  static foeLine(){ return Dynasty.on() && Math.random() < .5 ? pick(DYN_FOE) : null; }

  /* ---- 칙령 ---- */
  static nb(){ return Emperor.nb().filter(f => hostile(G.pfac, f)); }
  static bowP(f){ return clamp(.1 + me().c/300 + G.reign.lv*.05 + (totalTroops(G.pfac)/Math.max(1, totalTroops(f)) - 1)*.12, .05, .85); }
  static DECREE = {
    amn:{ n:'대사령', gl:'赦', sub:'금 500 · 죄인을 풀고 세금을 덜어 준다 · 민심 +12', gold:500, run(){ G.trust = clamp(G.trust + 12); return '온 나라의 옥문이 열렸다. 백성들이 거리로 나와 만세를 불렀다.'; } },
    peer:{ n:'공신을 봉한다', gl:'封', sub:'금 400 · 모든 장수 충성 +10, 명망 +20', gold:400, run(){ for (const p of npcs()) if (p.fac===G.pfac) p.loy = clamp((p.loy??70) + 10); G.renBonus = (G.renBonus||0) + 20; return '공신들이 땅과 작위를 받고 엎드려 절했다.'; } },
    foe:{ n:'토벌의 칙령', gl:'討', sub:'이웃 적 하나의 동맹을 끊고 장수 충성 -8, 병력 -6%', pick:() => Dynasty.nb(), run:f => Emperor.EDICT.foe.run(f) },
    bow:{ n:'입조를 명한다', gl:'朝', sub:'이웃 적에게 신하의 예를 요구한다 · 받아들이면 2년 화친과 공물', pick:() => Dynasty.nb(), pct:f => Dynasty.bowP(f), run(f){ if (Math.random() > Dynasty.bowP(f)) return `${facName(f)}이(가) 칙서를 찢고 사신을 내쫓았다.`; const g = 200 + citiesOf(f).length*80; fac(G.pfac).ally[f] = 24; fac(f).ally[G.pfac] = 24; G.gold += g; return `${facName(f)}이(가) 스스로 신하라 부르며 공물 ${fmt(g)}금을 바쳤다. 2년 동안 싸우지 않는다.`; } }
  };
  static decree(k, f){ const D = Dynasty.DECREE[k], R = G.reign; if (!Dynasty.on() || mi() < R.dec) return; if (D.gold && G.gold < D.gold) return toast(`금 ${D.gold}이 필요하다.`, [], true); if (!spend(D.gold||0)) return toast('이번 달 행동력이 없다.', [], true); R.dec = mi() + 4; const t = D.run(f); Snd.sfx('gong'); news(t, true, true); toast(t); }
  static crown(k, id, name){ const R = G.reign; R[k] = id; CROWN[k][1](id); G.trust = clamp(G.trust + 5); for (const p of npcs()) if (p.fac===G.pfac) p.loy = clamp((p.loy??70) + 2); const t = `${J(name,'을')} ${CROWN[k][0]}로 세웠다.`; Snd.sfx('gong'); news(t, true, true); toast(t, [['민심 +5', true], ['충성 +2', true]]); }

  /* ---- 화면 ---- */
  static mapSvg(){ const c = Dynasty.cap() && city(Dynasty.cap()); if (!c) return ''; const y = c.y + 8.2; return `<g class="citybtn" data-sheet="palace" role="button" tabindex="0" aria-label="황궁">${icoS(c.x, c.y, `<rect x="${f1(c.x-5)}" y="${f1(y-2.4)}" width="10" height="4.2" rx="2.1" fill="#b3352a" stroke="#f2d58a" stroke-width=".4"/><text x="${f1(c.x)}" y="${f1(y+.8)}" text-anchor="middle" font-size="2.9" font-weight="800" fill="#ffe9b0" font-family="Pretendard, sans-serif">황궁</text>`)}</g>`; }
  static line(){ const c = Dynasty.cap() && city(Dynasty.cap()); return c ? `<button class="empline imp" data-sheet="palace">${pp(me(), 40)}<span class="grow"><b>${esc(G.reign.n)}나라 황제 · 황궁</b><small>도성 ${esc(c.n)} · ${EMP_LV[G.reign.lv][0]} · ${mi() < G.reign.dec ? `칙령 ${G.reign.dec - mi()}개월 뒤` : '칙령을 내릴 수 있다'}</small></span><span>▸</span></button>` : ''; }
  static cityLine(c){ return c.id===Dynasty.cap() ? Dynasty.line() : ''; }
  static open(){
    if (!Dynasty.on() || !G.reign) return toast('아직 황제가 아니다.', [], true);
    const R = G.reign, c = city(R.cap), wait = Math.max(0, R.dec - mi()), nx = EMP_LV[R.lv + 1], q = spList().find(x => x.id===R.q), kid = G.kids.find(k => k.id===R.h && !k.dead && !k.out);
    const btn = (id, gl, t, s, off) => `<button class="mrow" data-dy="${id}" ${off ? 'disabled' : ''}><span class="mg" style="--c:#b3352a">${gl}</span><span class="grow"><b>${t}</b><small>${s}</small></span></button>`;
    const bg = sheet(`<div class="cu-head"><h3>황궁</h3><button class="icon" data-close aria-label="닫기">✕</button></div><div class="row" style="gap:12px">${pp(me(), 84, 'sq')}<div><b style="font-size:20px">${esc(R.n)}나라 황제 ${esc(me().n)}</b><div class="small muted">재위 ${G.year - R.y + 1}년 · 도성 ${esc(c.n)} (${EMP_LV[R.lv][0]})<br>황후 ${q ? esc(q.n) : '없음'} · 태자 ${kid ? esc(kid.n) : '없음'}</div></div></div>
      <p class="small">황제의 나라: 행동력 +1 · 온 나라 세금 +15% · 석 달마다 민심과 충성이 오른다.</p>
      <span class="lbl">칙령 ${wait ? `· ${wait}개월 뒤에 낼 수 있다` : '· 지금 낼 수 있다'} (행동력 1 · 넉 달에 한 번)</span><div class="mlist">${Object.entries(Dynasty.DECREE).map(([k, D]) => btn('d:' + k, D.gl, D.n, D.sub, wait || G.ap <= 0 || G.gold < (D.gold||0) || (D.pick && !D.pick().length))).join('')}</div>
      <span class="lbl">황실</span><div class="mlist">${nx ? btn('build', '宮', `황궁을 넓힌다 (${nx[0]})`, `금 ${fmt(nx[1])} · 도성 세금 +10%, 개발 +1, 민심 +4, 명망 +30`, G.gold < nx[1] || G.ap <= 0) : ''}${btn('q', '后', '황후를 세운다', spList().length ? '민심 +5, 장수 충성 +2' : '아내가 없다', !!q || !spList().length)}${btn('h', '嗣', '태자를 세운다', G.kids.some(k => !k.dead && !k.out) ? '뒤를 이을 자식을 정한다 · 민심 +5, 장수 충성 +2' : '자식이 없다', !!kid || !G.kids.some(k => !k.dead && !k.out))}${btn('name', '號', '국호를 고친다', `지금은 「${esc(R.n)}」`, false)}</div>`);
    const done = () => { save(); render(); }, choose = (title, rows, fn) => { const b2 = sheet(`<h3>${title}</h3><div class="mlist">${rows}</div><button class="btn2" data-close>그만둔다</button>`); b2.querySelectorAll('[data-dp]').forEach(b => b.onclick = () => { b2.remove(); fn(b.dataset.dp); done(); }); };
    const row = (id, ic, t, s) => `<button class="mrow" data-dp="${id}">${ic}<span class="grow"><b>${esc(t)}</b><small>${s}</small></span></button>`;
    const DO = {
      build(){ if (G.gold < nx[1] || !spend(nx[1])) return toast(`금 ${fmt(nx[1])}과 행동력이 필요하다.`, [], true); R.lv++; if (c.dev < 10) c.dev++; G.trust = clamp(G.trust + 4); G.renBonus = (G.renBonus||0) + 30; Snd.sfx('gong'); news(`도성 ${c.n}에 ${J(nx[0],'을')} 세웠다.`, true, true); toast(`${nx[0]} 완성`, [['도성 세금 +10%', true], ['민심 +4', true]]); },
      q(){ choose('누구를 황후로 세울까', spList().map(s => row(s.id, ptHTML(spLook(s), 30, true, '#b3352a', 44), s.n, `애정 ${Math.round(s.love||0)}`)).join(''), id => Dynasty.crown('q', id, spList().find(s => s.id===id).n)); },
      h(){ choose('누구를 태자로 세울까', G.kids.filter(k => !k.dead && !k.out).map(k => row(k.id, kp(k, 44), k.n, `${k.sex} · ${G.year - k.born}세`)).join(''), id => Dynasty.crown('h', id, G.kids.find(k => k.id===id).n)); },
      name(){ const b2 = sheet(`<h3>국호를 고친다</h3><input id="dyN" maxlength="3" value="${esc(R.n)}" style="width:100%;font-size:18px;padding:10px"><button class="btn fac" id="dyY">이 이름으로</button><button class="btn2" data-close>그만둔다</button>`); b2.querySelector('#dyY').onclick = () => { const v = b2.querySelector('#dyN').value.trim().replace(/나라$/, ''); b2.remove(); if (v){ R.n = v; news(`국호를 「${v}」(으)로 고쳤다.`, true, true); } done(); }; }
    };
    bg.querySelectorAll('[data-dy]').forEach(b => b.onclick = () => { const [a, k] = b.dataset.dy.split(':'); bg.remove(); if (!k) DO[a](); else { const D = Dynasty.DECREE[k]; if (D.pick) return choose(D.n, D.pick().map(f => row(f, `<span class="mg" style="--c:${facColor(f)}">${esc(facFlag(f))}</span>`, facName(f), `성 ${citiesOf(f).length} · 병력 ${fmt(totalTroops(f))}${D.pct ? ` · 받아들일 가능성 ${Math.round(D.pct(f)*100)}%` : ''}`)).join(''), f => Dynasty.decree(k, f)); Dynasty.decree(k); } done(); });
  }
}
