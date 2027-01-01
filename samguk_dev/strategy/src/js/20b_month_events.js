/* =====================================================================
   2027-01-01 매월 사건 다양화 (사장님: "매월 적용되는 이벤트를 더 다양한 방식으로", "내 자식과 다른 장수의 자식 혼인 이벤트")
   네 가지 방식으로 나온다.
   ① 고르는 사건: 계절·지역·벼슬·관계에 맞는 것만. 본 적이 적은 사건이 먼저 나온다(EvMemo).
   ② 이어지는 사건: 고른 결과가 몇 달 뒤 돌아온다. 선택지의 ok:{ later:[사건 id, 달 수] } → G.evLater, 때가 되면 꼭 나온다(SEQUEL).
   ③ 이달의 작은 일(SmallDay): 화면을 멈추지 않고 월간 소식에 한 줄과 작은 효과.
   ④ 자식 혼담(Match): 다른 장수가 제 자식과의 혼인을 청한다 → 혼례 → 손주. 이름이 사서에 없는 자식은 「○○의 딸·아들」로만 부른다.
   선택지 효과 글쇠는 20_save.js applyEff 와 같고, 새 글쇠는 EV_FX 표에 둔다. */
const EV_FX = {
  later: ([id, mo]) => { (G.evLater || (G.evLater = [])).push({ id, at: mi() + mo, npc: G.ev.npc || null, kid: G.ev.kid || null, mate: G.ev.mate || null, fac: G.ev.fac || null }); return []; },
  match: v => Match.agree(v), wedding: v => Match.wedding(v), horse: v => { G.horseBuy = Math.max(G.horseBuy||0, mi()) + v; return [[`기병 비율 +5% · ${v}개월`, true]]; },
  pool: v => { const c = city(G.city); c.pool = (c.pool||0) + v; return [[`${c.n} 장정 +${fmt(v)}`, true]]; },
  grainC: v => { const c = city(G.city); c.grain = Math.max(0, Math.min(grainCap(c), grainOf(c) + v)); return [[`${c.n} 군량 ${v > 0 ? '+' : ''}${v}개월`, v > 0]]; },
  tribe: ([k, v]) => { const S = tribeSt(k); S.rel = clamp(S.rel + v, -100, 100); return [[`${TRIBES[k].n} 관계 ${v > 0 ? '+' : ''}${v}`, v > 0]]; }
};
const inSeason = s => () => frSeason().k===s, EV_SEASON = s => () => inSeason(s)() && !G.inArmy, EV_REGION = (...r) => () => r.includes(RT.region(G.city)) && !G.inArmy;
const evTribe = () => Object.keys(TRIBES).find(k => TribeCity.of(k).adj.includes(G.city) && !tribeOwn(k)) || null;
const evPair = () => { const L = mates().filter(p => p.city===G.city && p.id!==G.pid && !p.army); for (const a of shuffle(L)) for (const b of L) if (a!==b && relOf2(a.id, b.id) <= -10) return [a.id, b.id]; return null; };
const relOf2 = (a, b) => { const x = BONDS.find(q => (q[0]===a && q[1]===b) || (q[0]===b && q[1]===a)); return x ? x[2] : 0; };
EVENTS.push(
  /* ---- 계절 ---- */
  { id:'spring', t:'봄갈이', cond:() => EV_SEASON('spring')() && G.role==='ruler', x:() => `${city(G.city).n}의 들에 쟁기가 나섰다. 그런데 소가 모자란다.`, c:() => [
    { t:'군마를 내어 밭을 갈게 한다', ok:{ tr:5, train:-4, later:['harvest2', 6], msg:'말이 쟁기를 끌자 농부들이 웃음을 터뜨렸다. 가을을 기다려 보자.' } },
    { t:'소를 사서 나눠 준다 (금 180)', cost:180, ok:{ gold:-180, tr:7, later:['harvest2', 6], msg:'소 한 마리에 마을 하나가 살아난다.' } },
    { t:'때가 되면 알아서 간다', ok:{ tr:-2, msg:'늦게 간 밭은 늦게 여문다.' } } ] },
  { id:'flood', t:'장마와 둑', cond:EV_SEASON('summer'), x:() => `사흘째 비가 그치지 않는다. ${city(G.city).n}의 둑이 위태롭다.`, c:() => [
    { t:'병사들과 밤새 둑을 쌓는다', chk:['l', 55], ok:{ tr:6, hp:-4, mer:5, msg:'새벽에 비가 멎었다. 둑은 무너지지 않았다.' }, no:{ hp:-8, tr:1, grainC:-1, msg:'둑 한쪽이 터졌다. 그래도 사람은 다치지 않았다.' } },
    { t:'백성부터 높은 곳으로 옮긴다', ok:{ tr:4, grainC:-1, msg:'곡식은 젖었지만 사람은 모두 살았다.' } },
    { t:'물길을 돌려 성 밖 웅덩이로 뺀다', chk:['i', 65], ok:{ tr:5, i:1, msg:'돌린 물길이 새 논이 되었다.' }, no:{ tr:-3, grainC:-1, msg:'물길이 엉뚱한 마을로 흘렀다.' } } ] },
  { id:'hunt', t:'가을 사냥', cond:() => EV_SEASON('autumn')() && mates().length > 1, npc:selMate, x:() => `하늘이 높고 말이 살찌는 때다. ${J(N(), '이')} 활을 메고 사냥을 청한다.`, c:() => [
    { t:'호랑이를 쫓아 깊이 들어간다', chk:['m', 68], ok:{ m:1, bondN:12, mer:4, msg:'화살 한 대로 호랑이를 눕혔다. 가죽은 벗에게 주었다.' }, no:{ hp:-10, bondN:8, msg:'호랑이는 놓치고 서로를 업고 내려왔다.' } },
    { t:'몰이꾼 병사들과 진법을 겸해 사냥한다', ok:{ train:5, bondN:6, msg:'사냥이 곧 훈련이 되었다.' } },
    { t:'사슴만 몇 마리 잡아 마을에 나눈다', ok:{ tr:4, bondN:4, msg:'저녁 연기가 집집마다 올랐다.' } } ] },
  { id:'snowy', t:'눈에 갇힌 밤', cond:EV_SEASON('winter'), npc:selMate, x:() => `큰눈으로 길이 끊겼다. ${J(N(), '과')} 화로 하나를 사이에 두고 밤을 보내게 되었다.`, c:() => [
    { t:'젊은 날의 꿈을 묻는다', ok:{ bondN:12, msg:`${J(N(), '이')} 아무에게도 하지 않은 이야기를 꺼냈다.` } },
    { t:'바둑을 둔다', chk:['i', 60], ok:{ i:1, bondN:6, msg:'새벽닭이 울 때 한 집 차이로 이겼다.' }, no:{ bondN:8, msg:'내리 세 판을 졌다. 상대가 몹시 즐거워했다.' } },
    { t:'땔감을 병사들 막사로 보낸다', ok:{ tr:3, hp:-4, loyAll:1, msg:'장수가 떨며 잤다는 소문이 진중에 퍼졌다.' } } ] },
  /* ---- 지역 ---- */
  { id:'silk', t:'서역 상단', cond:EV_REGION('west'), x:() => '모래바람을 뚫고 서역 상단이 들어왔다. 낙타마다 짐이 가득하다.', c:() => [
    { t:'한혈마를 산다 (금 300)', cost:300, ok:{ gold:-300, horse:12, msg:'땀이 피처럼 붉다는 말들이 마구간에 들어왔다.' } },
    { t:'비단을 맡겨 이문을 나눈다 (금 200)', cost:200, ok:{ gold:-200, later:['caravan', 7], msg:'상단의 우두머리가 반쪽 동전을 건넸다. "돌아와 맞춰 봅시다."' } },
    { t:'길을 지켜 주고 통행세를 받는다', ok:{ gold:120, msg:'상단은 무사히 지나갔다.' } } ] },
  { id:'tide', t:'강 위의 도적', cond:EV_REGION('south', 'east'), x:() => '밤마다 방울 소리를 내는 배가 나타나 상선을 턴다고 한다.', c:() => [
    { t:'상선으로 꾸며 꾀어낸다', chk:['i', 62], ok:{ mer:10, tp:300, msg:'배를 덮은 거적 아래 병사들이 숨어 있었다. 도적들이 무릎을 꿇었다.' }, no:{ gold:-80, msg:'방울 소리는 비웃듯 멀어졌다.' } },
    { t:'우두머리를 만나 군에 들라고 권한다', chk:['c', 66], ok:{ tp:700, tr:-2, msg:'"밥만 배불리 준다면!" 수적 수백이 수군이 되었다.' }, no:{ hp:-5, msg:'술만 얻어 마시고 쫓겨났다.' } } ] },
  { id:'steppe', t:'변방의 사자', cond:() => !G.inArmy && G.role!=='ronin' && !!evTribe(), x:() => `${TRIBES[evTribe()].n}의 사자가 이웃에서 말과 가죽을 끌고 왔다. "장이라도 서게 해 주시오."`, c:() => { const k = evTribe() || 'wuhuan'; return [
    { t:'국경에 장을 연다', ok:{ tribe:[k, 12], gold:60, msg:'소금과 가죽이 오가니 화살이 오가지 않았다.' } },
    { t:'씨름으로 사내다움을 겨룬다', chk:['m', 70], ok:{ tribe:[k, 20], m:1, msg:'부족의 장사가 그대의 손을 번쩍 들어 주었다.' }, no:{ tribe:[k, 8], hp:-7, msg:'땅에 메다꽂혔지만 모두 껄껄 웃었다.' } },
    { t:'첩자일지 모른다. 돌려보낸다', ok:{ tribe:[k, -10], msg:'사자는 말없이 말머리를 돌렸다.' } } ]; } },
  { id:'ruins', t:'무너진 옛 도읍', cond:() => !G.inArmy && ['ly','ca'].includes(G.city), x:() => '불탄 궁궐 터에서 노인이 기와 조각을 줍고 있다. 옛 태학의 서기였다고 한다.', c:() => [
    { t:'남은 책을 함께 찾는다', ok:{ i:2, hp:-3, msg:'그을린 죽간 스무 수레를 건졌다.' } },
    { t:'노인에게 아이들을 가르치게 한다', ok:{ tr:5, fam:2, msg:'폐허에 글 읽는 소리가 돌아왔다.' } } ] },
  /* ---- 벼슬·자리 ---- */
  { id:'merit2', t:'공을 가로챈 상관', r:'o', cond:() => (G.rank||0) < 3 && G.merit >= 20, x:() => '그대가 세운 공이 장부에는 상관의 이름으로 적혀 있다.', c:() => [
    { t:'주공께 사실대로 아뢴다', chk:['c', 58], ok:{ mer:15, tr:4, msg:'장부가 고쳐졌다. 상관은 눈을 마주치지 못했다.' }, no:{ tr:-5, msg:'"공을 다투는 자는 많다." 주공의 답은 짧았다.' } },
    { t:'입을 다물고 빚으로 달아 둔다', ok:{ later:['favor', 8], msg:'상관이 술 한 병을 말없이 놓고 갔다.' } },
    { t:'병사들 앞에서 웃어넘긴다', ok:{ train:4, bondAll:2, msg:'병사들은 누가 싸웠는지 다 안다.' } } ] },
  { id:'audit', t:'곳간의 쥐', cond:() => !G.inArmy && (G.role==='ruler' || !!G.gov), x:() => '장부의 군량과 곳간의 군량이 맞지 않는다. 쥐치고는 너무 많이 먹었다.', c:() => [
    { t:'창고지기들을 한 사람씩 떼어 묻는다', chk:['i', 60], ok:{ gold:160, tr:3, msg:'셋의 말이 모두 달랐다. 숨긴 곡식이 나왔다.' }, no:{ tr:-3, msg:'엉뚱한 사람이 울며 끌려갔다.' } },
    { t:'사흘 안에 채워 놓으면 묻지 않겠다 한다', chk:['c', 55], ok:{ gold:110, tr:2, msg:'밤사이 곳간이 도로 찼다.' }, no:{ gold:-40, msg:'범인은 밤사이 달아났다.' } },
    { t:'본보기로 목을 벤다', ok:{ tr:-4, train:5, msg:'곳간은 조용해졌다. 너무 조용해졌다.' } } ] },
  { id:'feud', t:'등 돌린 두 장수', r:'r', cond:() => !!evPair(), x:() => { const P = evPair(); return `${J(person(P[0]).n, '과')} ${J(person(P[1]).n, '이')} 군막에서 칼자루에 손을 얹었다. 장수들이 둘로 갈라 섰다.`; }, c:() => [
    { t:'둘을 불러 한 상에 앉힌다', chk:['c', 64], ok:{ loyAll:3, tr:3, msg:'술잔을 부딪친 것은 아니지만 칼은 내려놓았다.' }, no:{ loyAll:-2, msg:'상이 뒤엎어졌다.' } },
    { t:'각자 다른 성으로 떼어 놓는다', ok:{ tr:1, msg:'서로 보지 않으니 큰소리도 없다.' } },
    { t:'다음 싸움의 공으로 가리라 한다', ok:{ train:6, loyAll:-1, msg:'양쪽 군영에서 새벽부터 창 부딪는 소리가 난다.' } } ] },
  { id:'statue', t:'살아 있는 사당', r:'r', cond:() => G.trust >= 75, x:() => '백성들이 그대의 사당을 짓고 향을 피운다. 아직 살아 있는데도.', c:() => [
    { t:'헐고 그 나무로 다리를 놓는다', ok:{ tr:5, c:1, msg:'다리 이름은 결국 그대의 이름이 되었다.' } },
    { t:'고마운 마음만 받는다', ok:{ hp:5, tr:2, msg:'향 냄새가 나쁘지 않았다.' } } ] },
  { id:'inn', t:'객잔의 내기', r:'n', x:() => '객잔 한구석, 눈먼 노인이 내기를 건다. "내 이야기 셋 가운데 하나만 참말이오."', c:() => [
    { t:'첫째 — 땅에 묻힌 투구', chk:['i', 55], ok:{ gold:220, msg:'투구 안에는 금붙이가 들어 있었다.' }, no:{ hp:-3, msg:'밤새 땅만 팠다.' } },
    { t:'둘째 — 다리 밑의 협객', chk:['c', 55], ok:{ tp:350, msg:'협객이 무리를 이끌고 따라나섰다.' }, no:{ gold:-40, msg:'협객이 아니라 소매치기였다.' } },
    { t:'셋째 — 이야기 값만 치른다', ok:{ gold:-10, i:1, msg:'노인이 세상 돌아가는 형편을 들려주었다.' } } ] },
  /* ---- 사람 ---- */
  { id:'loan', t:'벗의 부탁', npc:selMate, cond:() => G.gold >= 200, x:() => `${J(N(), '이')} 한참을 망설이다 입을 열었다. "금을 조금 빌릴 수 있겠소? 까닭은 묻지 말아 주시오."`, c:() => [
    { t:'묻지 않고 내준다 (금 150)', cost:150, ok:{ gold:-150, bondN:12, later:['repay', 9], msg:`${N()}은(는) 깊이 고개를 숙였다.` } },
    { t:'까닭을 들어야겠다', chk:['c', 58], ok:{ bondN:8, gold:-60, msg:'죽은 부하의 어머니를 모시고 있었다. 함께 쌀을 보냈다.' }, no:{ bondN:-8, msg:'"없던 말로 합시다."' } },
    { t:'거절한다', ok:{ bondN:-5, msg:'문이 조용히 닫혔다.' } } ] },
  { id:'oldsoldier', t:'외팔이 노병', cond:() => G.role!=='ronin', x:() => '팔 하나를 잃은 노병이 군문 앞에서 떠나지 않는다. "갈 곳이 없습니다. 말똥이라도 치우겠습니다."', c:() => [
    { t:'신병의 교관으로 삼는다', ok:{ train:7, bondAll:1, msg:'그의 남은 팔은 둘보다 매서웠다.' } },
    { t:'밭과 소를 주어 살게 한다 (금 80)', cost:80, ok:{ gold:-80, tr:5, later:['soldierson', 14], msg:'노병은 군기를 향해 오래 절했다.' } },
    { t:'규율대로 돌려보낸다', ok:{ tr:-3, msg:'병사들이 그 뒷모습을 지켜보았다.' } } ] },
  { id:'portrait', t:'초상을 그리는 화공', x:() => '떠도는 화공이 그대의 얼굴을 그리고 싶다고 한다. "백 년 뒤에도 남을 얼굴입니다."', c:() => [
    { t:'갑옷을 갖춰 입고 앉는다', ok:{ mer:4, gold:-40, msg:'그림 속 장수는 그대보다 조금 더 사나웠다.' } },
    { t:'병사들을 함께 그려 달라 한다', ok:{ tr:4, bondAll:2, msg:'이름 없는 얼굴 스물이 족자에 남았다.' } },
    { t:'적장의 얼굴을 아는지 묻는다', chk:['i', 58], ok:{ i:1, mer:6, msg:'화공의 짐 속에 적장들의 초상이 있었다.' }, no:{ msg:'화공은 웃기만 했다.' } } ] },
  /* ---- 이어지는 사건 (때가 되면 나온다) ---- */
  { id:'harvest2', sequel:1, t:'가을걷이', x:() => '봄에 도와준 마을에서 수레가 줄지어 들어온다. 맨 앞에는 봄에 본 그 농부가 탔다.', c:() => [
    { t:'곡식을 받는다', ok:{ gold:260, grainC:1, msg:'수레마다 햇곡식이 가득했다.' } }, { t:'절반은 돌려보낸다', ok:{ gold:130, tr:8, pool:400, msg:'그 마을 장정들이 수레를 따라 군문으로 들어왔다.' } } ] },
  { id:'caravan', sequel:1, t:'돌아온 반쪽 동전', x:() => '잊을 만할 때 상단이 돌아왔다. 우두머리가 반쪽 동전을 내민다. 아귀가 꼭 맞는다.', c:() => [
    { t:'이문을 나눈다', ok:{ gold:520, msg:'비단 한 필이 금 세 근이 되어 돌아왔다.' } }, { t:'이문 대신 말을 달라 한다', ok:{ gold:200, horse:12, msg:'사막을 건넌 말들이 마당을 메웠다.' } } ] },
  { id:'favor', sequel:1, r:'o', t:'갚은 빚', x:() => '공을 가로챘던 상관이 찾아왔다. "그때 입을 다물어 준 것을 잊지 않았네."', c:() => [
    { t:'주공 앞에서 내 이름을 말해 달라 한다', ok:{ tr:10, mer:20, msg:'이튿날 조회에서 그대의 이름이 세 번 불렸다.' } }, { t:'병사를 더 받게 해 달라 한다', ok:{ tp:800, msg:'새 병사들이 그대의 깃발 아래 섰다.' } } ] },
  { id:'repay', sequel:1, t:'돌아온 금', x:() => `${J(N(), '이')} 보따리를 내려놓았다. "늦었소. 이자는 내 목숨으로 셈해 주시오."`, c:() => [
    { t:'금을 받는다', ok:{ gold:220, bondN:8, msg:'보따리는 빌려준 것보다 무거웠다.' } }, { t:'마음만 받는다', ok:{ bondN:22, msg:`${J(N(), '은')} 그날 밤 오래 울었다고 한다.` } } ] },
  { id:'soldierson', sequel:1, t:'노병의 아들', x:() => '밭을 받은 노병의 아들이 또래 수십을 이끌고 왔다. "아버지께서 이제 저희 차례라 하셨습니다."', c:() => [
    { t:'곁에 두고 가르친다', ok:{ tp:500, train:3, msg:'아버지를 닮아 눈매가 매서웠다.' } }, { t:'돌아가 아버지를 모시라 한다', ok:{ tr:7, c:1, msg:'이 이야기는 고을마다 퍼졌다.' } } ] },
  /* ---- 자식 혼담 ---- */
  { id:'kidMatch', w:1.6, t:'자식의 혼담', cond:() => !!Match.find(), x:() => Match.text(), c:() => Match.choices() },
  { id:'kidWed', sequel:1, t:'혼례날', cond:() => Match.alive(), x:() => `${Match.kid().n}의 혼례날이다. 붉은 비단이 대문에 걸리고, 사돈 ${J(Match.par().n, '이')} 술동이를 지고 들어선다.`, c:() => [
    { t:'온 성 안에 잔치를 연다 (금 250)', cost:250, ok:{ gold:-250, wedding:3, tr:4, bondAll:3, msg:'사흘 밤낮 북소리가 그치지 않았다.' } },
    { t:'가까운 이들만 모은다', ok:{ wedding:2, hp:5, msg:'조촐했지만 웃음이 많은 밤이었다.' } },
    { t:'혼수를 헐벗은 백성에게 돌린다', ok:{ wedding:1, tr:9, msg:'신랑 신부가 손수 쌀을 펐다.' } } ] },
  { id:'inlawAsk', sequel:1, t:'사돈의 청탁', cond:() => Match.alive(), x:() => `사돈 ${J(Match.par().n, '이')} 조카의 자리를 부탁한다. 그 조카가 영 시원치 않다는 게 문제다.`, c:() => [
    { t:'작은 자리를 내준다', ok:{ bondN:10, tr:-3, msg:'조카는 첫날부터 늦잠을 잤다.' } },
    { t:'시험을 보게 한다', chk:['i', 55], ok:{ bondN:6, tr:4, msg:'뜻밖에 셈이 빠른 사람이었다.' }, no:{ bondN:-6, msg:'답안지는 백지였다.' } },
    { t:'웃으며 술로 넘긴다', ok:{ hp:-3, bondN:2, msg:'사돈도 웃었다. 이튿날 둘 다 일어나지 못했다.' } } ] }
);

/** 본 적이 적은 사건이 먼저, 이어지는 사건은 때가 되면 꼭 */
class EvMemo {
  static weight(e){ return (e.w||1)/(1 + ((G.evSeen||{})[e.id]||0)*.8); }
  static saw(e){ const S = G.evSeen || (G.evSeen = {}); S[e.id] = (S[e.id]||0) + 1; }
  static due(){ const L = G.evLater || [], i = L.findIndex(x => x.at <= mi()); if (i < 0) return null; return L[i]; }
  /** 때가 된 뒷이야기를 꺼낸다. 관련된 사람이 죽었거나 떠났으면 조용히 지운다 */
  static take(){ for (let x; (x = EvMemo.due()); ){ G.evLater = G.evLater.filter(y => y!==x); const e = EVM[x.id], p = x.npc && person(x.npc); if (!e || !roleOk(e) || (x.npc && !active(p))) continue; G.ev = { id:x.id, npc:x.npc, kid:x.kid, mate:x.mate, fac:x.fac }; if (e.cond && !e.cond()) continue; return [e, G.ev]; } return null; }
}

/* ---------------- 자식 혼담 ---------------- */
class Match {
  static age(k){ return G.year - k.born; }
  static single(k){ return !k.dead && !k.out && !k.wed && Match.age(k) >= 15 && Match.age(k) <= 32; }
  static taken(id){ return G.kids.some(k => k.wed && k.wed.mate===id); }
  /** 실존하는 자식 장수(관흥·장포 …)가 짝이 될 만하면 그 사람, 아니면 「○○의 딸·아들」 */
  static mateOf(k, p){ return Object.keys(PARENT).filter(c => PARENT[c]===p.id).map(person).find(c => c && active(c) && !!c.female!==(k.sex==='여') && !c.wed && !Match.taken(c.id) && ageOf(c) >= 15 && Math.abs(ageOf(c) - Match.age(k)) <= 12) || null; }
  static parents(){ const ok = p => active(p) && p.id!==G.pid && !p.fam && !p.female && ageOf(p) >= 33 && ageOf(p) <= 66 && !isInlawId(p.id) && !G.kids.some(k => k.wed && k.wed.from===p.id);
    const own = mates().filter(p => ok(p) && bond(p.id) >= 20), far = G.role==='ruler' ? aliveFacs().filter(f => f.id!==G.pfac && !f.tribe && citiesOf(f.id).length).map(f => person(f.ruler)).filter(p => p && ok(p)) : []; return own.concat(far); }
  /** 이번 달에 들어올 혼담 (한 달 안에서는 같은 답) */
  static find(){ const F = G.matchNow; if (F && F.at===mi()) return F.kid ? F : null; const o = G.matchNow = { at:mi() }; if (!G.pid || G.inArmy) return null; const K = (G.kids||[]).filter(Match.single), P = K.length ? Match.parents() : []; if (!P.length) return null;
    const k = pick(K), p = P.map(x => [x, bond(x.id)/100 + Math.random() + (Match.mateOf(k, x) ? .8 : 0)]).sort((a, b) => b[1] - a[1])[0][0], m = Match.mateOf(k, p); o.kid = k.id; o.npc = p.id; o.mate = m ? m.id : null; return o; }
  static kid(){ return G.kids.find(k => k.id===(G.ev || {}).kid); } static par(){ return person((G.ev || {}).npc); }
  static alive(){ const k = Match.kid(), p = Match.par(); return !!(k && !k.dead && !k.out && p && active(p)); }
  static mateN(k, p, mid){ const m = mid && person(mid); return m ? m.n : `${p.n}의 ${k.sex==='여' ? '아들' : '딸'}`; }
  static text(){ const F = Match.find(), k = G.kids.find(x => x.id===F.kid), p = person(F.npc), m = F.mate && person(F.mate), far = p.fac!==G.pfac; Object.assign(G.ev, { kid:F.kid, npc:F.npc, mate:F.mate });
    return `${far ? `${facName(p.fac)}에서 사자가 왔다. ` : ''}${J(p.n, '이')} ${Match.age(k)}살 ${J(k.n, '을')} 눈여겨보았다고 한다. "${m ? `내 아들 ${m.n}` : `내 ${k.sex==='여' ? '아들' : '딸'}`}${k.sex==='여' ? '의 짝으로 댁의 따님을' : '을 댁의 아드님에게'} ${k.sex==='여' ? '맞고 싶소.' : '보내고 싶소.'} 두 집안이 하나가 되면 좋지 않겠소."`; }
  static choices(){ const k = Match.kid(), p = Match.par(); if (!k || !p) return [{ t:'없던 일이 되었다', ok:{ msg:'혼담은 흐지부지되었다.' } }]; return [
    { t:'흔쾌히 승낙한다', ok:{ match:1, later:['kidWed', 2], msg:`사주단자가 오갔다. 두 달 뒤가 길일이다.` } },
    { t:`${k.n}의 마음부터 묻는다`, chk:['c', 55], ok:{ match:2, later:['kidWed', 3], msg:`${J(k.n, '이')} 한참 뒤에 고개를 끄덕였다. 귀 끝이 붉었다.` }, no:{ bondN:-2, msg:`${J(k.n, '은')} 아직 마음이 없다고 했다. 억지로 시킬 일은 아니다.` } },
    { t:'아직 어리다며 사양한다', ok:{ bondN:-4, msg:`${J(p.n, '은')} 아쉬워하면서도 웃어 주었다.` } } ]; }
  static agree(v){ const k = Match.kid(), p = Match.par(); k.wed = { from:p.id, mate:G.ev.mate || null, n:Match.mateN(k, p, G.ev.mate), y:G.year, happy:v }; addBond(p.id, 10); return [[`${k.n} 정혼`, true], [`${p.n} 인연 +10`, true]]; }
  static wedding(v){
    const k = Match.kid(), p = Match.par(), out = [[`${J(k.n, '과')} ${k.wed.n} 혼인`, true]]; k.wed.done = G.year; addBond(p.id, 10 + v*5); out.push([`${p.n} 인연 +${10 + v*5}`, true]); if (k.wed.mate) addBond(k.wed.mate, 30);
    for (const s of ['m', 'i', 'l', 'c']) k.st[s] = clamp(k.st[s] + (k.wed.happy||1), 1, 100);
    if (p.fac===G.pfac){ bindInlaw(p); out.push(['인척 장수', true]); } else if (fac(p.fac) && fac(p.fac).ruler===p.id && G.pfac){ for (const [a, b] of [[G.pfac, p.fac], [p.fac, G.pfac]]) fac(a).ally[b] = Math.max(fac(a).ally[b]||0, 48); out.push([`${facName(p.fac)} 동맹 4년`, true]); }
    (G.evLater || (G.evLater = [])).push({ id:'inlawAsk', at:mi() + ri(8, 20), npc:p.id, kid:k.id });
    news(`${me().n}의 ${k.sex==='여' ? '딸' : '아들'} ${J(k.n, '이')} ${J(k.wed.n, '과')} 혼인했다. 두 집안이 사돈이 되었다.`, true, true); return out; }
  /** 혼인한 자식의 손주 (한 해에 한 번꼴, 셋까지) */
  static month(){ for (const k of G.kids||[]) if (k.wed && k.wed.done && !k.dead && !k.out && (k.wed.kids||0) < 3 && G.year > k.wed.done && Match.age(k) < 45 && Math.random() < .035){ k.wed.kids = (k.wed.kids||0) + 1; PlayerHP.add(5); news(`손주가 태어났다! ${J(k.n, '과')} ${k.wed.n}의 ${['첫째', '둘째', '셋째'][k.wed.kids - 1]}다. 온 집안이 들썩인다. (체력 +5)`, true, true); } }
  static badge(k){ return k.wed ? `<span class="badge">${esc(k.wed.n)}${k.wed.done ? '과(와) 혼인' : '과(와) 정혼'}${k.wed.kids ? ` · 손주 ${k.wed.kids}` : ''}</span>` : ''; }
}

/* ---------------- 이달의 작은 일: 멈추지 않고 소식 한 줄 ---------------- */
const SMALL_DAY = [
  [() => 1, () => '시장에서 그대를 흉내 내는 광대를 보았다. 꽤 닮아서 금 열 냥을 주었다.', () => { trustAdd(1); }],
  [inSeason('spring'), () => '군막 처마에 제비가 집을 지었다. 병사들이 길조라며 깃대를 옮겨 세웠다. 훈련 +1', () => { G.train = clamp(G.train + 1); }],
  [inSeason('summer'), () => '우물이 마를 뻔했는데 병사 하나가 새 물줄기를 찾았다. 그대는 그에게 술을 내렸다. 체력 +3', () => PlayerHP.add(3)],
  [inSeason('autumn'), () => '길가 감나무가 휘도록 열렸다. 주인 없는 나무라 병사들과 나눠 먹었다. 체력 +3', () => PlayerHP.add(3)],
  [inSeason('winter'), () => '눈 위에 난 발자국을 따라가 얼어 죽을 뻔한 아이를 구했다.', () => { trustAdd(2); }],
  [() => mates().length > 2, () => { const p = pick(mates().filter(p => p.id!==G.pid)); addBond(p.id, 4); return `${J(p.n, '이')} 고향에서 온 귤을 나눠 주었다. 인연 +4`; }, () => {}],
  [() => mates().length > 2, () => { const p = pick(mates().filter(p => p.id!==G.pid)); addBond(p.id, 5); return `한밤중 성벽 위에서 ${J(p.n, '과')} 마주쳤다. 둘 다 잠이 오지 않는 밤이었다. 인연 +5`; }, () => {}],
  [() => (G.kids||[]).some(k => !k.dead && !k.out && G.year - k.born >= 4 && G.year - k.born <= 12), () => { const k = pick(G.kids.filter(k => !k.dead && !k.out && G.year - k.born >= 4 && G.year - k.born <= 12)), s = pick(['m', 'i', 'c']); k.st[s] = clamp(k.st[s] + 1, 1, 100); return `${J(k.n, '이')} ${({ m:'나무칼로 허수아비를 쓰러뜨렸다', i:'어른도 막히는 글귀를 풀어냈다', c:'싸우던 아이들을 화해시켰다' })[s]}. ${ST[s]} +1`; }, () => {}],
  [() => spList().length, () => `${spList()[0].n}이(가) 새로 지은 전포를 내주었다. 안감에 부적이 꿰매어 있다. 체력 +2`, () => PlayerHP.add(2)],
  [() => G.role==='ruler', () => { const c = pick(citiesOf(G.pfac)); c.pool = (c.pool||0) + 200; return `${c.n}에 떠돌던 사람들이 짐을 풀었다. 장정 +200`; }, () => {}],
  [() => G.role==='ruler' && G.gold > 400, () => '누군가 밤새 관아 담장에 정치를 꾸짖는 시를 적었다. 틀린 말이 없어 지우지 않았다.', () => { trustAdd(1); }],
  [() => G.role==='officer', () => '밤 순찰 중 졸고 있는 초병을 보았다. 대신 창을 들고 서 있었더니 이튿날 온 부대가 알고 있었다. 훈련 +2', () => { G.train = clamp(G.train + 2); }],
  [() => G.role==='officer' && G.troops > 800, () => '병사들이 그대의 구령을 흉내 내며 논다. 놀이가 제법 진법 꼴을 갖췄다. 훈련 +1', () => { G.train = clamp(G.train + 1); }],
  [() => G.role==='ronin', () => '길에서 만난 장사꾼과 사흘을 함께 걸었다. 헤어질 때 노자를 쥐여 주었다. 금 +30', () => { G.gold += 30; }],
  [() => !!G.pfac && Object.keys(TRIBES).some(tribeNear), () => { const k = Object.keys(TRIBES).find(tribeNear), S = tribeSt(k); S.rel = clamp(S.rel + 2, -100, 100); return `국경에서 길 잃은 ${TRIBES[k].n} 아이를 돌려보냈다. 관계 +2`; }, () => {}],
  [() => G.year >= 190, () => '길손이 먼 나라 소식을 들려주었다. 어디나 사람 사는 일은 비슷하고, 어디나 전쟁이라 했다.', () => {}]
];
class SmallDay { static month(){ if (SIM || G.dead || Math.random() > .4) return; const S = G.evDay || (G.evDay = []), L = SMALL_DAY.map((x, i) => [x, i]).filter(([x, i]) => !S.includes(i) && x[0]()); if (!L.length) return; const [d, i] = pick(L); S.push(i); if (S.length > 7) S.shift(); const t = d[1](); d[2](); news(t, false, true); } }
for (const e of EVENTS){ e.s = EV_LB[e.id] || e.t.replace(/[^가-힣]/g, '').slice(0, 2); EVM[e.id] = e; }
