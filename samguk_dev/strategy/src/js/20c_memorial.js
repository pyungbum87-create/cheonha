/* =====================================================================
   2027-01-01 이름난 이의 죽음 (사장님: "이름 있는 장수는 죽음에 대해 좀 더 내용을 다뤄 주면, 1주기 2주기 이런 거")
   - 누구를 다루나: 그대와 가까운 이(의형제·부인·주군·가족·인연 40 이상), 우리 장수 가운데 이름난 이, 전용 그림이 있는 천하의 명장·군주.
   - 부고 장면: 마지막 모습 → 걸어온 길(BIOS) → 남은 이의 한마디. 멀리 사는 남의 죽음은 한 달에 한 번만 다룬다.
   - 기일: 가까운 이만 1주기·2주기가 온다(G.evLater). 장례 절차는 만들지 않는다.
   이미 연대기(16b_annals)·운명의 갈림길이 장면을 보여 준 죽음은 겹쳐 보여 주지 않는다.
   ===================================================================== */
/* 앞: 병으로 눕거나 늙어 갈 때만, 뒤: 언제나 */
const LAST_WORD = {
  yongjang:['"말 위에서 죽지 못하는 것이 한이구나…"', '"내 병기는… 아직 쓸 만하다. 좋은 주인을 찾아 주게."'],
  uiri:['"먼저 가서 기다리겠소. 천천히들 오시오."', '"맹세를 다 지키지 못하고 가는구려."'],
  sinjung:['"불을 끄지 마라. 아직 볼 문서가 남았다…"', '"내가 죽거든 서두르지 말라 전하라."'],
  gyohwal:['"허허, 하늘의 수까지는 읽지 못했군."', '"마지막 패를 꺼내 보지도 못했는데…"'],
  onhwa:['"울지들 말게. 참으로 좋은 벗들이었네."', '"올봄 꽃은 볼 줄 알았는데."'],
  yasim:['"천하가… 바로 저기 있었는데."', '"십 년만, 십 년만 더 있었더라면."'] };
const DEATH_SCENE = {
  war:p => `${p.where ? p.where + '. ' : ''}화살이 빗발치는 가운데 ${J(p.n, '은')} 끝내 말에서 내려오지 않았다. 병사들이 달려갔을 때 손은 아직 병기를 쥐고 있었다.`,
  exec:p => `${J(p.n, '은')} 묶인 채로도 허리를 굽히지 않았다. 북이 세 번 울리고 형장이 조용해졌다.`,
  ill:p => p.age >= 60 ? `${J(p.n, '이')} 자리에 누운 지 여러 날이었다. 새벽닭이 울 무렵 숨소리가 가늘어지더니 이내 들리지 않았다. 향년 ${p.age}.` : p.age >= 42 ? `가벼운 기침이라 했다. 그러나 ${J(p.n, '은')} 다시 일어나지 못했다. ${p.age}살, 아직 할 일이 많은 나이였다.` : `${p.age}살. 누구도 ${J(p.n, '이')} 이렇게 일찍 갈 줄 몰랐다. 약사발이 식기도 전이었다.` };
const DEATH_BG = { war:'bg_field_dusk', exec:'bg_gate', ill:'bg_shrine' };
class Memorial {
  static OWN = new Set(BODY_OWN);
  static kind(cause){ return /전사/.test(cause||'') ? 'war' : /처형|숙청/.test(cause||'') ? 'exec' : 'ill'; }
  static near(p){ return isSworn(p.id) || isMyWife(p.id) || !!p.fam || !!p.inlaw || isInlawId(p.id) || bond(p.id) >= 40 || (G.role==='officer' && G.pfac && fac(G.pfac).ruler===p.id); }
  static famed(p){ return Memorial.OWN.has(p.id) || aliveFacs().some(f => f.ruler===p.id && citiesOf(f.id).length >= 3); }
  /** 그를 가장 그리워할 사람 (그대는 빼고): 정사의 벗·형제, 없으면 주군 */
  static mourner(p){ const L = BONDS.filter(b => b[2] >= 60 && (b[0]===p.id || b[1]===p.id)).sort((a, b) => b[2] - a[2]).map(b => person(b[0]===p.id ? b[1] : b[0])), lord = p.fac in G.facs ? person(fac(p.fac).ruler) : null; return L.concat(lord).find(q => q && q.id!==p.id && q.id!==G.pid && active(q)) || null; }
  /** 죽기 바로 전에 부른다 (친분과 세력 기록이 남아 있을 때) */
  static pass(p, cause){
    if (SIM || !G.pid || G.taleBack || G.histOffer) return; const near = Memorial.near(p), ours = p.fac===G.pfac && (Memorial.OWN.has(p.id) || p.m + p.i + p.l >= 225), famed = Memorial.famed(p); if (!near && !ours && !famed) return;
    const M = G.memo || (G.memo = { at:-9, no:[] }); if (M.no.includes(p.id)) return; if (!near && !ours && M.at===mi()) return; M.at = mi(); M.no = M.no.concat(p.id).slice(-80);
    const k = Memorial.kind(cause), q = Memorial.mourner(p), where = /^전사:/.test(cause||'') ? cause.slice(3) : '', ps = persOf(p), lines = [[null, DEATH_SCENE[k]({ n:p.n, age:ageOf(p), where })]];
    if (active(p)) lines.push([p.id, (W => k==='ill' ? pick(W) : W[1])(LAST_WORD[ps] || LAST_WORD.uiri).replace(/^"|"$/g, '')]);
    if (BIOS[p.id]) lines.push([null, `${p.n} (${p.b}~${G.year}). ${G.year===p.d ? '' : '정사는 그를 이렇게 적는다. '}${BIOS[p.id]}`]);
    if (q) lines.push([q.id, relOf2(p.id, q.id) >= 90 ? `${p.n}… 나를 두고 어찌 먼저 가는가.` : p.fac===q.fac ? `한 팔을 잃었구나. ${p.n} 같은 이를 어디서 다시 얻겠는가.` : `적이든 벗이든 ${p.n}만 한 이는 다시 없을 것이다.`]);
    if (near) lines.push(['me', isSworn(p.id) ? '같은 날 죽자던 맹세를… 그대가 먼저 어겼구려.' : isMyWife(p.id) ? '당신이 없는 집은 너무 넓소.' : '술 한 잔 올리겠소. 편히 쉬시오.']);
    talkQ({ title:`${p.n}, 지다`, bg:DEATH_BG[k], lines });
    if (near) for (const [id, mo] of [['anniv1', 12], ['anniv2', 24]]) (G.evLater || (G.evLater = [])).push({ id, at:mi() + mo, npc:p.id });
  }
  static text(y){ const p = person(G.ev.npc), q = Memorial.mourner(p); return y===1 ? `${J(p.n, '이')} 떠난 지 한 해가 되었다. ${frSeason().k==='winter' ? '무덤가에 눈이 소복하다.' : '무덤가에 풀이 무릎까지 자랐다.'}${q && q.fac===G.pfac ? ` 먼저 온 ${J(q.n, '이')} 말없이 자리를 비켜 준다.` : ''}` : `${p.n}의 두 번째 기일이다. 이제는 그 이름을 듣고도 병사들이 웃으며 옛이야기를 한다.`; }
}
EVENTS.push(
  { id:'anniv1', sequel:1, dead:1, t:'1주기', x:() => Memorial.text(1), c:() => { const n = person(G.ev.npc).n; return [
    { t:'홀로 술을 따르고 밤을 지샌다', ok:{ hp:-3, c:1, msg:`빈 잔 하나를 마주 놓았다. 바람이 ${n}의 웃음소리 같았다.` } },
    { t:'옛 부하들을 불러 함께 기린다', ok:{ bondAll:4, train:3, msg:'누군가 그의 군가를 부르기 시작했고 이내 모두가 따라 불렀다.' } },
    { t:'남은 가족에게 쌀과 비단을 보낸다 (금 100)', cost:100, ok:{ gold:-100, tr:5, msg:'답장은 짧았다. "그이가 사람을 잘 보았습니다."' } } ]; } },
  { id:'anniv2', sequel:1, dead:1, t:'2주기', x:() => Memorial.text(2), c:() => { const p = person(G.ev.npc), s = ['m', 'i', 'l', 'c'].sort((a, b) => p[b] - p[a])[0]; return [
    { t:`그가 남긴 ${({ m:'무예를 몸에 새긴다', i:'글을 다시 읽는다', l:'진법을 병사들에게 펼친다', c:'이야기를 아이들에게 들려준다' })[s]}`, ok:{ [s]:1, msg:`${p.n}에게 배운 것이 비로소 내 것이 되었다.` } },
    { t:'비석을 세운다 (금 150)', cost:150, ok:{ gold:-150, tr:4, loyAll:2, msg:`비석에는 이름 두 글자만 새겼다. 지나는 이마다 걸음을 멈췄다.` } },
    { t:'이제 보내 준다', ok:{ hp:8, msg:'오래 쥐고 있던 것을 내려놓자 어깨가 가벼워졌다.' } } ]; } }
);
for (const e of EVENTS){ e.s = EV_LB[e.id] || e.t.replace(/[^가-힣]/g, '').slice(0, 2); EVM[e.id] = e; }
