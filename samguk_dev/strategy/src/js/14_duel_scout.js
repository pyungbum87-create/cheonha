/* ---------------- 일기토 (5합 승부: 강타 › 받아치기 › 속공 › 강타) ---------------- */
const DMOVE = { heavy:['강타','내려찍어 방어를 깨뜨린다','강'], quick:['속공','재빨리 파고들어 강타를 끊는다','속'], guard:['받아치기','자세를 낮추고 속공을 되받는다','수'] };
// 필살: 연달아 두 번 이기면(기세 2) 쓸 수 있다. 무엇으로 막든 꿰뚫지만, 받아치기에는 절반만 들어간다
const DSP = { do:'일도양단', mo:'용린창', geuk:'천극난무', geom:'섬광일섬', gung:'연환시', pyeon:'철편격' };
const DBEATS = { heavy:'guard', quick:'heavy', guard:'quick' };
const DHINT = { heavy:'적이 병기를 높이 치켜든다. 강타가 올 듯하다.', quick:'적이 앞발에 힘을 싣는다. 속공이 올 듯하다.', guard:'적이 병기를 거두며 자세를 낮춘다. 받아칠 듯하다.' };
function duelStart(B){
  const foe = B.ps==='att' ? B.def : B.att;
  const fp = foe.gid ? person(foe.gid) : null;
  B.ds = { r:1, maxR:5, mh:100, fh:100, my: me().m + (me().tr==='맹장' ? 10 : 0), fm: foe.st.m + (fp && fp.tr==='맹장' ? 5 : 0), mi: me().i, fi: foe.st.i, hist:[], rounds:[], hint:null, last:'', ms:0, fs:0, foeNext:null,
    mw: me().wtype||'geom', fw: (fp && fp.wtype)||'mo', mI: hasT(me(),'ilgi') ? 1.12 : 1, fI: hasT(fp,'ilgi') ? 1.12 : 1 };
  const pre = [];
  if (B.ds.mw==='gung' || hasT(me(),'gung')){ B.ds.fh -= 8; pre.push('먼저 쏜 화살이 적장을 스쳤다 (적 -8)'); }
  if (B.ds.fw==='gung' || hasT(fp,'gung')){ B.ds.mh -= 8; pre.push('적장의 화살이 날아들었다 (그대 -8)'); }
  const rv = fp && rivalOf(fp.id); if (rv && rv.l > rv.w){ B.ds.my += 5; pre.push('설욕의 의지가 끓는다 (무력 +5)'); }
  if (pre.length) B.ds.last = pre.join(' · ');
  B.ds.h0 = [B.ds.mh, B.ds.fh];
  duelIntro(B, fp);
  if (!SIM) setTimeout(() => tipOnce('duel'), 300);
  duelNext(B.ds);
}
/* 책략: 한 일기토에 하나씩 한 번. 실력(무력) 차이가 작을수록 잘 통하고, 크게 밀리면 거의 안 통한다 */
const DTAC = {
  taunt: ['도발', '욕', '적장을 욕보여 성나게 한다. 통하면 두 합 동안 강타만 휘두른다'],
  feint: ['거짓 패주', '꾀', '등을 돌려 달아나는 척하다 쫓아온 적을 되친다'],
  breath:['숨 고르기', '숨', '한 합을 버티며 기력을 되찾고 적의 버릇을 읽는다']
};
const duelEff = ds => clamp(1.1 - Math.abs(ds.my - ds.fm)/45 + (ds.my > ds.fm ? .2 : 0), .2, 1);
const effTxt = e => e >= .75 ? ['높음','up'] : e >= .45 ? ['보통',''] : ['낮음','down'];
function duelTac(ds, m, f, myK, foK){
  const e = duelEff(ds), base = { heavy:28, quick:18, guard:22, sp:40 }, ji = (ds.mi - ds.fi)/200;
  (ds.used = ds.used || {})[m] = 1; Snd.sfx(m==='taunt' ? 'taunt' : 'skill');
  const hitMe = k => f==='guard' ? 0 : Math.round((f==='sp' ? base.sp*(1 + ds.fs*.12) : base[f])*foK*k*rnd(.9,1.1));
  let res = 'draw', dm = 0, df = 0, line = '', heal = 0;
  if (m==='taunt'){
    const p = clamp(.3 + .45*e + ji, .1, .92);
    if (Math.random() < p){ ds.rage = 2; line = '적장의 얼굴이 붉게 달아올랐다! 이성을 잃고 강타만 휘두를 것이다.'; }
    else line = '적장은 코웃음을 칠 뿐 흔들리지 않았다.';
    dm = hitMe(.5); if (dm) line += ` 말하는 틈에 한 대 맞았다.`;
  } else if (m==='feint'){
    const chase = f==='heavy' || f==='quick' || f==='sp', p = clamp(.3 + .5*e + ji, .1, .9);
    if (!chase) line = '적장은 쫓아오지 않고 자리를 지켰다. 서로 숨만 골랐다.';
    else if (Math.random() < p){ res = 'me'; df = Math.round(34*myK*(.6 + .5*e)*rnd(.9,1.1)); ds.ms++; ds.fs = 0; line = '쫓아온 적장의 옆구리로 휙 돌아서며 되쳤다!'; }
    else { res = 'foe'; dm = hitMe(1); ds.fs++; ds.ms = 0; line = '수를 읽혔다! 등 뒤로 적의 일격이 떨어졌다.'; }
  } else {
    heal = Math.round(6 + 14*e); ds.mh = Math.min(100, ds.mh + heal); ds.read = 1;
    dm = hitMe(.6); line = `숨을 고르며 기력을 되찾았다 (+${heal}). 적의 버릇이 눈에 들어온다.`; if (dm) line += ' 그사이 몇 대를 막아 냈다.';
    if (f==='sp') ds.fs = 0;
  }
  return { res, dm, df, line, heal };
}
function duelFoePick(ds){
  if (ds.rage > 0){ ds.rage--; ds.raged = true; return 'heavy'; }
  if (ds.fs >= 2 && Math.random() < .55 + ds.fm/400) return 'sp';
  const w = { heavy: 1 + ds.fm/60, quick: 1 + (100-ds.fm)/70 + ds.fi/150, guard: 1 + ds.fi/80 };
  const last = ds.hist[ds.hist.length-1];
  if (last){
    if (last.res==='foe') w[last.f] *= 2;
    else if (last.res==='me') w[Object.keys(DBEATS).find(k => DBEATS[k]===last.m)] *= 2.2;
    if (ds.hist.length >= 2 && Math.random() < ds.fi/220){
      const cnt = {}; ds.hist.forEach(h => cnt[h.m] = (cnt[h.m]||0) + 1);
      const fav = Object.keys(cnt).sort((a,b) => cnt[b]-cnt[a])[0];
      w[Object.keys(DBEATS).find(k => DBEATS[k]===fav)] *= 2.5;
    }
  }
  let t = Object.values(w).reduce((a,b) => a+b, 0)*Math.random();
  for (const k in w){ if ((t -= w[k]) <= 0) return k; }
  return 'heavy';
}
function duelNext(ds){
  ds.foeNext = duelFoePick(ds);
  const p = clamp(.25 + (ds.mi - ds.fi)/110 + ds.mi/500, .1, .85);
  if (ds.raged){ ds.raged = false; ds.hint = 'heavy'; return; }
  if (ds.read && ds.foeNext!=='sp'){ ds.read = 0; ds.hint = ds.foeNext; return; }
  if (Math.random() < p){
    const truth = Math.random() < clamp(.78 + (ds.mi - ds.fi)/250, .55, .95);
    ds.hint = ds.foeNext==='sp' ? null : truth ? ds.foeNext : pick(Object.keys(DMOVE).filter(k => k!==ds.foeNext));
  } else ds.hint = null;
}
const DTXT = {
  me: { heavy:'강타가 적의 방어를 부수었다!', quick:'적이 내려치기 전에 속공이 먼저 파고들었다!', guard:'속공을 받아치며 반격했다!' },
  foe: { heavy:'적의 강타가 방어를 깨뜨렸다.', quick:'적의 속공이 강타의 틈을 파고들었다.', guard:'적이 속공을 받아쳤다.' }
};
function duelPick(m){
  const B = G.battle; if (!B || B.done || !B.ds || !(DMOVE[m] || m==='sp' || DTAC[m])) return;
  if (DTAC[m] && (B.ds.used||{})[m]) return;
  const ds = B.ds; if (m==='sp' && ds.ms < 2) m = 'heavy';
  const f = ds.foeNext, base = { heavy:28, quick:18, guard:22, sp:40 };
  const WD = { do:{ heavy:1.15 }, mo:{ quick:1.08, guard:1.08 }, geuk:{ quick:1.15 }, geom:{ guard:1.15 }, gung:{}, pyeon:{ heavy:1.1, guard:1.05 } };
  const myK = (1 + (ds.my - ds.fm)/160) * (ds.mI||1) * ((WD[ds.mw]||{})[m]||1), foK = (1 - (ds.my - ds.fm)/160) * (ds.fI||1) * ((WD[ds.fw]||{})[f]||1);
  let res, dm = 0, df = 0, line;
  const nm = k => k==='sp' ? '필살' : DTAC[k] ? DTAC[k][0] : DMOVE[k][0];
  if (DTAC[m]){ ({ res, dm, df, line } = duelTac(ds, m, f, myK, foK)); }
  else if (m==='sp' || f==='sp'){
    if (m==='sp' && f==='sp'){ res = 'draw'; df = Math.round(20*myK); dm = Math.round(20*foK); line = '두 필살이 정면으로 부딪쳤다! 병기가 튕겨 나간다.'; }
    else if (m==='sp'){ res = 'me'; df = Math.round(base.sp*myK*(1 + ds.ms*.12)*(f==='guard' ? .5 : 1)*rnd(.92,1.08)); line = f==='guard' ? `${DSP[ds.mw]||'필살'}! 적장이 겨우 받아냈지만 크게 흔들린다.` : `${DSP[ds.mw]||'필살'}! 막을 틈도 없이 꿰뚫었다!`; }
    else { res = 'foe'; dm = Math.round(base.sp*foK*(1 + ds.fs*.12)*(m==='guard' ? .5 : 1)*rnd(.92,1.08)); line = m==='guard' ? `적장의 ${DSP[ds.fw]||'필살'}! 받아치기로 절반은 막았다.` : `적장의 ${DSP[ds.fw]||'필살'}! 정통으로 맞았다.`; }
    if (m==='sp') ds.ms = 0; if (f==='sp') ds.fs = 0;
    if (res==='me' && f!=='sp') ds.fs = 0; if (res==='foe' && m!=='sp') ds.ms = 0;
  }
  else if (m===f){ res = 'draw'; const h = m==='guard' ? 0 : Math.round(base[m]*.35); df = Math.round(h*myK); dm = Math.round(h*foK); line = m==='guard' ? '서로 자세를 지키며 맴돈다.' : '칼과 창이 맞부딪쳐 불꽃이 튀었다.'; ds.ms = 0; ds.fs = 0; }
  else if (DBEATS[m]===f){ res = 'me'; df = Math.round(base[m]*myK*(1 + ds.ms*.12)*rnd(.88,1.12)); line = DTXT.me[m]; ds.ms++; ds.fs = 0; }
  else { res = 'foe'; dm = Math.round(base[f]*foK*(1 + ds.fs*.12)*rnd(.88,1.12)); line = DTXT.foe[f]; ds.fs++; ds.ms = 0; }
  ds.mh = Math.max(0, ds.mh - dm); ds.fh = Math.max(0, ds.fh - df);
  if (m!=='sp' && f!=='sp' && !DTAC[m]) ds.hist.push({ m, f, res }); ds.rounds.push({ k: res==='me' ? 'w' : res==='foe' ? 'l' : 'd', mh: ds.mh, fh: ds.fh, sp: m==='sp' ? 'me' : f==='sp' ? 'foe' : null, tac: DTAC[m] ? 'me' : null, h0: [Math.min(100, ds.mh + dm), Math.min(100, ds.fh + df)] });
  ds.last = `${nm(m)} 대 ${nm(f)}. ${line}${df ? ` (적 -${df})` : ''}${dm ? ` (그대 -${dm})` : ''}`;
  ds.fx = { res, m, f, dm, df, t: Date.now() };
  ds.r++;
  let out = null;
  if (ds.mh<=0 && ds.fh<=0) out = ds.rounds[ds.rounds.length-1].k==='w' ? 'win' : 'lose';
  else if (ds.fh<=0) out = 'win';
  else if (ds.mh<=0) out = 'lose';
  else if (ds.r > ds.maxR) out = ds.fh < ds.mh - 8 ? 'win' : ds.mh < ds.fh - 8 ? 'lose' : 'draw';
  if (out){ duelFinish(B, out); return 'end'; }
  duelNext(ds);
}
function duelFinish(B, out){
  if (B.ds && B.ds.tb) return tbDuelFinish(B, out);
  const ds = B.ds, mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att;
  const lr = ds.rounds[ds.rounds.length-1];
  mine.duel = true; B.lastDuel = { win: out==='win', draw: out==='draw', fled: out==='fled', cap:false, rounds: lr ? [lr] : [], hp0: lr ? lr.h0 : ds.h0 };
  if (!B.tale) rivalNote(foe.gid, out);
  if (B.tale) return taleAfterDuel(B, out);
  if (out==='win'){
    const ko = ds.fh <= 0;
    foe.morale = Math.max(0, foe.morale - (ko ? 42 : 30)); mine.morale = Math.min(130, mine.morale + 20); G.duels++; xpGain(mine.gid, 'm', 20);
    if (ko && foe.gid && duelDeath(foe.gid, me().m)){ B.lastDuel.killed = foe.gid; }
    B.log = [`${me().n}의 일격! ${J(foe.name,'이')} 쓰러졌다.`];
    if (B.lastDuel.killed){ foe.morale = Math.max(0, foe.morale - 15); B.log.push(`${J(foe.name,'이')} 그 자리에서 숨을 거두었다! 적진이 술렁인다.`); }
    else if (Math.random() < (ko ? .5 : .3)){ B.duelCap = foe.gid; B.lastDuel.cap = true; foe.morale = Math.max(0, foe.morale-20); B.log.push(`${J(foe.name,'을')} 사로잡았다!`); }
    { const L = Armory.loot(foe.gid, 1, '일기토에서 꺾은'); if (L){ B.log.push(L); B.lastDuel.loot = L; } } /* 2026-12-06 일기토 승리 → 상대가 낀 장비 하나(무기 먼저) */
  } else if (out==='lose'){
    mine.morale = Math.max(0, mine.morale - 35); foe.morale = Math.min(130, foe.morale + 15);
    let h = Math.round(rnd(15,30)*(ds.mh<=0 ? 1 : .6)); if (me().tr==='강철') h = Math.round(h*.6); if (lg('mu') >= 5) h = Math.round(h*.6);
    PlayerHP.add(-h);
    B.log = [`${foe.name}의 창끝이 그대를 스쳤다. 체력 -${h}`];
    if (ds.mh<=0 && (G.hp<=0 || (me().tr!=='강철' && Math.random()<.06))){ G.dead = '전사'; B.lastDuel.died = true; B.log.push('그대는 쓰러져 다시 일어나지 못했다.'); endB(B, B.ps==='att' ? 'def' : 'att'); }
    else if (ds.mh<=0 && foe.fid && foe.fid!==G.pfac && !SIM && Math.random() < .3){ B.pCap = foe.fid; B.log.push(`쓰러진 그대를 ${foe.name}의 병사들이 에워쌌다…`); endB(B, B.ps==='att' ? 'def' : 'att'); }
  } else if (out==='draw'){
    mine.morale = Math.max(0, mine.morale - 8); foe.morale = Math.max(0, foe.morale - 8);
    PlayerHP.add(-4);
    B.log = ['승부를 가리지 못한 채 두 장수가 병기를 거두었다.'];
  } else if (out==='fled'){
    mine.morale = Math.max(0, mine.morale - 15); foe.morale = Math.min(130, foe.morale + 8);
    B.log = ['그대는 발길을 돌려 진으로 돌아왔다. 병사들이 웅성거린다.'];
  }
  B.ds = null;
  if (B.fromPlan && !B.done){ B.fromPlan = false; B.stage = 'unit'; B.planDone = true; }   /* 전투 전에 청한 일기토면 다시 「실시간 전투」 단추가 있는 화면으로 */
  if (B.kind==='hduel'){ B.done = true; B.winner = out==='win' ? 'att' : 'def'; finishBattle(); return; }
  if (!B.done) checkEnd(B);
  if (B.done) finishBattle();
}
function duelAuto(B){
  while (B && B.ds && !B.done){
    const ds = B.ds, p = ds.hint && Math.random() < .7 ? ds.hint : null;
    const m = ds.ms >= 2 ? 'sp' : ds.fs >= 2 && Math.random() < .6 ? 'guard' : p ? Object.keys(DBEATS).find(k => DBEATS[k]===p) : pick(Object.keys(DMOVE));
    if (duelPick(m)==='end') return true;
  }
}
function duelFlee(){
  const B = G.battle; if (!B || !B.ds) return;
  duelFinish(B, 'fled');
}
function duel(){
  const B = G.battle; if (!B || B.done || B.stage==='unit' || B.ds) return;
  const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att;
  if (mine.duel || !foe.gid) return;
  if (!SIM && !DuelAsk.ask(B)) return;
  duelStart(B);
  if (SIM) duelAuto(B);
}
/* ---------------- 정찰: 지략이 높을수록 적의 수를 읽는다 ---------------- */
const SCOUT = { charge:'적진에서 말발굽 소리가 울린다. 돌격이 올 듯하다.', fire:'적이 기름과 불화살을 나른다. 화공이 올 듯하다.', ambush:'숲 쪽 새떼가 일제히 날아오른다. 복병이 있는 듯하다.', wall:'적이 방패를 세우고 대열을 좁힌다. 방진을 칠 듯하다.' };
function scoutRound(B){
  const mine = B[B.ps], foe = B.ps==='att' ? B.def : B.att;
  B.foeNext = aiTac(foe);
  const p = clamp(.22 + (mine.st.i - foe.st.i)/110 + mine.st.i/400, .12, .9);
  if (Math.random() < p){
    const truth = Math.random() < clamp(.72 + (mine.st.i - foe.st.i)/200, .55, .95);
    B.scout = { tac: truth ? B.foeNext : pick(Object.keys(TAC).filter(k => k!==B.foeNext)) };
  } else B.scout = null;
}
function retreat(){
  const B = G.battle; if (!B || B.done) return;
  if (B.stage==='unit'){ setUnit(B[B.ps], 'spear'); B.stage = null; }
  if (B.ps==='att'){ B.att.troops = Math.round(B.att.troops*.9); endB(B,'def'); B.playerRetreat = true; }
  else { B.def.troops = Math.round(B.def.troops*.5); endB(B,'att'); }
  B.log = ['퇴각을 명했다.'];
  finishBattle();
}
function finishBattle(){
  const B = G.battle;
  if (isSiege(B)){
    resolveSiege(B, false);
    if (B.playerRetreat) for (const id of B.armies){ const a = armyById(id); if (a && a.state==='siege') sendHome(a, '명을 받고'); }
  } else if (B.kind==='raise') finishRaise(B);
  else if (B.relief) Relief.finish(B, false);
  else if (B.kind==='hduel') finishHDuel(B);
  G.phase = 'battleEnd';
}
