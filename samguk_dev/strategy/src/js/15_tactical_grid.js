/* =====================================================================
   전장 지휘: 격자 위에서 부대를 직접 움직이는 전투 (7×9칸, 공격군이 아래)
   ===================================================================== */
const TBW = 7, TBH = 9, TB_TURNS = 10;
const BF2U = new Set(['spear','cav','bow']); // 새 병사 모형 그림이 있는 병종 (art/bf/u_<병종>_a|e.webp)
const TB_TN = { p:'평지', f:'숲', r:'강', m:'산', w:'성벽', g:'성문', b:'다리', k:'본영' };
const TB_MOVE = { cav:4, spear:3, bow:3 };
const TB_COST = { p:1, f:2, r:9, m:3, b:1, k:1, g:1, w:1 };
const TB_DEF = { p:1, f:.8, r:1.25, m:.75, b:1.1, k:.9, g:.9, w:.6 };
const WIND = [[0,-1,'↑'],[1,0,'→'],[0,1,'↓'],[-1,0,'←']];
const tbU = (tb, x, y) => tb.units.find(u => !u.out && u.x===x && u.y===y);
const tbT = (tb, x, y) => (x<0 || y<0 || x>=TBW || y>=TBH) ? null : tb.g[y][x];
const tbDist = (a, b) => Math.abs(a.x-b.x) + Math.abs(a.y-b.y);
const tbRange = (tb, u, x, y) => TG_RANGED.has(u.type) ? (tbT(tb, x??u.x, y??u.y)==='w' ? 3 : 2) : 1;
const tbById = (tb, id) => tb.units.find(u => u.id===id);
let rndFix = 0;
/* 장수 전법: 기력이 70 이상 모이면 쓸 수 있다. 장수의 능력·특성으로 정해진다. */
const TB_SK = {
  charge:{ n:'돌격', d:'붙어 있는 적에게 1.7배 공격. 반격을 받지 않고 적 사기 -15.', need:'melee' },
  volley:{ n:'일제사격', d:'사거리 안 적과 그 옆 적까지 화살비. 옆 적은 절반 피해.', need:'range' },
  wall:{ n:'철벽', d:'이 부대와 붙어 있는 아군이 다음 차례까지 받는 피해 40% 감소.', need:'self' },
  confuse:{ n:'혼란', d:'3칸 안의 적 하나를 어지럽혀 다음 차례를 쉬게 한다. 지략 차이로 성공률이 정해진다.', need:'r3' },
  rally:{ n:'고무', d:'2칸 안 아군 사기 +20, 병력 5% 회복.', need:'self' },
  blaze:{ n:'화계', d:'2칸 안 한 칸과 그 주변 숲에 반드시 불을 놓는다. 비가 오면 쓸 수 없다.', need:'r2' },
};
const TB_SP_COST = 70;
function tbSkillOf(p, type){
  if (!p) return TG_MOUNTED.has(type) ? 'charge' : TG_RANGED.has(type) ? 'volley' : 'wall';
  const t = p.tr2 || [], c = [];
  if (t.includes('hwagye') || p.i >= 90) c.push(['blaze', p.i]);
  if (t.includes('gangye') || t.includes('ganpa') || p.i >= 85) c.push(['confuse', p.i - 2]);
  if (t.includes('dukmang') || p.c >= 90) c.push(['rally', p.c - 4]);
  if (t.includes('ilgi') || t.includes('yongmaeng') || TG_MOUNTED.has(type) && p.m >= 80) c.push(['charge', p.m]);
  if (TG_RANGED.has(type) || t.includes('gung')) c.push(['volley', (p.l + p.m)/2]);
  if (t.includes('susung') || type==='spear' && p.l >= 75) c.push(['wall', p.l - 3]);
  if (!c.length) return TG_MOUNTED.has(type) ? 'charge' : TG_RANGED.has(type) ? 'volley' : 'wall';
  return c.sort((a,b) => b[1]-a[1])[0][0];
}
function tbFx(tb, u, txt, cls){ (tb.fx = tb.fx || []).push({ x:u.x, y:u.y, txt, cls, t:Date.now() }); if (tb.fx.length > 12) tb.fx = tb.fx.slice(-12); }
function tbCut(tb, u){ tb.cut = { gid:u.gid, name:u.name, sk:TB_SK[u.sk].n, side:u.side, t:Date.now() }; }
// 전법 대상 칸: 어디를 누르면 쓸 수 있는지
function tbSkTargets(tb, u){
  const foes = tb.units.filter(o => !o.out && o.side!==u.side && !o.hidden), out = [];
  const need = TB_SK[u.sk].need;
  if (need==='melee') for (const f of foes) if (tbDist(u, f)===1) out.push([f.x, f.y]);
  if (need==='range') for (const f of foes) if (tbDist(u, f) <= tbRange(tb, u)) out.push([f.x, f.y]);
  if (need==='r3') for (const f of foes) if (tbDist(u, f) <= 3) out.push([f.x, f.y]);
  if (need==='r2') for (let y=0;y<TBH;y++) for (let x=0;x<TBW;x++){ const d = Math.abs(x-u.x)+Math.abs(y-u.y), t = tbT(tb, x, y); if (d>=1 && d<=2 && 'pfbk'.includes(t)) out.push([x, y]); }
  if (need==='self') out.push([u.x, u.y]);
  return out;
}
function tbSkill(B, u, x, y){
  const tb = B.tb, k = u.sk; if (!k || u.sp < TB_SP_COST || u.out) return false;
  const d = tbU(tb, x, y);
  if (!tbSkTargets(tb, u).some(([a,b]) => a===x && b===y)) return false;
  if (k==='blaze' && tb.rain) return false;
  u.sp -= TB_SP_COST; u.hidden = false; tbCut(tb, u);
  Snd.sfx({ charge:'hooves', volley:'arrow', wall:'shield', confuse:'skill', rally:'drum', blaze:'fire' }[k] || 'skill');
  if (k==='charge'){ const dm = tbHit(tb, d, tbPow(tb, u, d, true)*1.7); d.morale = clamp(d.morale-15, 0, 130); tbFx(tb, d, '-'+fmt(dm), 'big'); tb.log.push(`${u.name}의 돌격! ${d.name} -${fmt(dm)}, 반격 없음`); tbCheckRout(B, d); }
  else if (k==='volley'){ const dm = tbHit(tb, d, tbPow(tb, u, d, false)*1.15); tbFx(tb, d, '-'+fmt(dm), 'big'); let line = `${u.name}의 일제사격! ${d.name} -${fmt(dm)}`;
    for (const o of tb.units.filter(o => !o.out && o.side===d.side && o!==d && tbDist(o, d)===1)){ const s = tbHit(tb, o, tbPow(tb, u, o, false)*.5); tbFx(tb, o, '-'+fmt(s)); line += ` · ${o.name} -${fmt(s)}`; tbCheckRout(B, o); }
    tb.log.push(line); tbCheckRout(B, d); }
  else if (k==='wall'){ for (const o of tb.units.filter(o => !o.out && o.side===u.side && tbDist(o, u)<=1)){ o.wallT = tb.turn + 1; tbFx(tb, o, '철벽', 'buff'); } tb.log.push(`${u.name}의 철벽! 주변 아군이 방패를 세웠다.`); }
  else if (k==='confuse'){ const ch = clamp(.55 + (u.i - d.i)/100, .15, .92);
    if (Math.random() < ch){ d.stun = 1; d.morale = clamp(d.morale-10, 0, 130); tbFx(tb, d, '혼란', 'debuff'); tb.log.push(`${u.name}의 계략! ${d.name} 부대가 혼란에 빠졌다.`); }
    else { tbFx(tb, d, '간파', 'miss'); tb.log.push(`${d.name}이(가) ${u.name}의 계략을 꿰뚫어 보았다.`); } }
  else if (k==='rally'){ for (const o of tb.units.filter(o => !o.out && o.side===u.side && tbDist(o, u)<=2)){ o.morale = clamp(o.morale+20, 0, 130); o.troops = Math.min(o.max, o.troops + Math.round(o.max*.05)); tbFx(tb, o, '사기↑', 'buff'); } tb.log.push(`${u.name}이(가) 병사들을 북돋웠다!`); }
  else if (k==='blaze'){ tb.fire[x+','+y] = 3; for (const [dx,dy] of WIND){ const nx = x+dx, ny = y+dy; if (tbT(tb, nx, ny)==='f') tb.fire[nx+','+ny] = 2; }
    if (d && d.side!==u.side){ const dm = tbHit(tb, d, d.troops*.18); tbFx(tb, d, '-'+fmt(dm), 'big'); d.hidden = false; tbCheckRout(B, d); } tb.log.push(`${u.name}의 화계! 불길이 번진다.`); }
  return true;
}
// 예상: 공격하면 얼마나 주고 받는가 (확률 없이 평균값)
function tbForecast(tb, a, d){
  const melee = tbDist(a, d)===1, avg = (x, y, m) => { rndFix = 1; const v = tbPow(tb, x, y, m); rndFix = 0; return v; };
  const dmg = Math.min(d.troops, Math.round(avg(a, d, melee)*(a.hidden ? 1.5 : 1)));
  const back = melee && !a.hidden ? Math.min(a.troops, Math.round(avg(d, Object.assign({}, a), true)*(TG_RANGED.has(d.type) ? .45 : .6)*((d.troops-dmg)/Math.max(1, d.troops)))) : 0;
  const adv = UBEATS[a.type]===d.type ? 1 : UBEATS[d.type]===a.type ? -1 : 0;
  return { dmg, back, adv, rout: d.troops - dmg <= d.max*.15 };
}
// 별 세 개: 이기기 · 5턴 안에 · 아군 부대가 하나도 무너지지 않기
function tbStars(B, w){
  const tb = B.tb; if (!tb || w!==B.ps) return 0;
  return 1 + (tb.turn <= 5 ? 1 : 0) + (tb.units.some(u => u.side===B.ps && u.out) ? 0 : 1);
}

function tbStart(){
  const B = G.battle; if (!B || B.done || B.tb || B.kind==='hduel') return;
  const t = city(B.to), terr = TERRAIN[B.to] || 'plain', siege = isSiege(B) && t.wall > 0 && !B.field;
  const g = []; for (let y=0;y<TBH;y++) g.push(Array(TBW).fill('p'));
  const sprinkle = (ch, n, y0, y1) => { for (let i=0;i<n;i++){ const x = ri(0,TBW-1), y = ri(y0,y1); if (g[y][x]==='p') g[y][x] = ch; } };
  if (terr==='mountain'){ sprinkle('m',6,3,6); sprinkle('f',5,3,6); }
  else if (terr==='pass'){ for (let y=3;y<=6;y++){ g[y][0] = 'm'; g[y][TBW-1] = 'm'; if (y<6){ g[y][1] = Math.random()<.6 ? 'm' : 'f'; g[y][TBW-2] = Math.random()<.6 ? 'm' : 'f'; } } sprinkle('f',2,4,6); }
  else if (terr==='river'){ for (let x=0;x<TBW;x++) g[5][x] = 'r'; g[5][1] = 'b'; g[5][5] = 'b'; if (Math.random()<.5) g[5][3] = 'b'; sprinkle('f',4,3,6); }
  else { sprinkle('f',6,3,6); sprinkle('m',1,3,6); }
  if (siege){ for (let x=0;x<TBW;x++) g[2][x] = 'w'; g[2][3] = 'g'; }
  g[0][3] = 'k';
  const attPool = B.kind==='raise' ? (G.retinue||[]).map(person) : (B.armies||[]).map(armyById).filter(Boolean).flatMap(a => a.gens).map(person);
  const defPool = t.owner ? peopleIn(B.to, t.owner).filter(p => active(p)) : [];
  const build = (side, s, pool) => {
    const cmd = s.gid ? person(s.gid) : null;
    const gens = [cmd, ...pool.filter(p => p && p.alive && (!cmd || p.id!==cmd.id)).sort((a,b) => (b.m+b.l)-(a.m+a.l))].filter(Boolean).slice(0,5);
    const n = clamp(Math.max(gens.length, Math.ceil(s.troops/4000)), 2, 5), wts = Array.from({ length:n }, (_, i) => i===0 ? 1.4 : 1), W = wts.reduce((a,b) => a+b, 0);
    const us = wts.map((w, i) => { const p = gens[i] || null, tr = Math.max(1, Math.round(s.troops*w/W));
      let type = ['spear','bow','spear','cav','bow'][i];
      if (p){ const sc = u => APT_MUL[aptOf(p,u)] + (u==='cav' ? (p.m-60)/400 : u==='bow' ? (p.i-60)/400 : (p.l-60)/400); type = ['cav','spear','bow'].sort((a,b) => sc(b)-sc(a))[0]; }
      return { id:side[0]+i, side, gid: p ? p.id : null, name: p ? p.n : (i===0 ? s.name : '부장'), m: p ? p.m : 45, i: p ? p.i : 40, l: p ? p.l : 48, t2: p ? (p.tr2||[]).slice() : [],
        type, troops:tr, max:tr, morale:clamp(Math.round(s.morale), 30, 120), train:s.train||50, cmd:i===0, x:0, y:0, done:false, moved:false, hidden:false, out:false, dueled:false, sk: tbSkillOf(p, type), sp: 40 + (p && p.i >= 80 ? 10 : 0), stun:0 }; });
    // 정예 병종: 한 부대가 그 세력의 병종이 된다 (지형 배수의 60%만큼 세다)
    const ck = B.tale ? null : battleCorps(B, s.fid), cu = ck && (us[1] || us[0]); if (cu){ cu.corps = ck; const v = CORPS_V[ck]; cu.type = v==='cav' ? 'cav' : v==='ranged' ? 'bow' : 'spear'; if (!cu.gid) cu.name = CORPS[ck].n; cu.sk = tbSkillOf(cu.gid ? person(cu.gid) : null, cu.type); }
    return us;
  };
  const att = build('att', B.att, attPool), def = build('def', B.def, defPool);
  [[3,8],[2,7],[4,7],[1,8],[5,8]].forEach(([x,y], i) => { if (att[i]){ att[i].x = x; att[i].y = y; g[y][x] = 'p'; } });
  [[3,1],[2,2],[4,2],[1,1],[5,1]].forEach(([x,y], i) => { if (def[i]){ def[i].x = x; def[i].y = y; if (!siege) g[y][x] = 'p'; } });
  const gate = siege ? Math.round(t.wall*.5) + 15 : 0;
  B.tb = { g, units:[...att, ...def], turn:1, wind:ri(0,3), rain:Math.random()<.12, fire:{}, gate, gate0:gate, siege, sel:null, act:null,
    log:[siege ? '성문을 부수고 본영을 점령하라.' : '적 부대를 무너뜨리거나 본영을 점령하라.'].slice(0, B.ps==='att' ? 1 : 0).concat(B.ps==='def' ? [`${TB_TURNS}턴 동안 버텨 내면 이긴다.`] : []) };
  B.stage = null; B.scout = null; B.moment = null;
  if (!SIM) setTimeout(() => tipOnce('tb'), 300);
  if (B.ps==='def') tbAi(B, 'att');
}
function tbPass(tb, u, x, y){ const t = tbT(tb, x, y); if (!t) return false; if (t==='w') return u.side==='def'; if (t==='g') return u.side==='def' || tb.gate<=0; return true; }
function tbReach(tb, u){
  const mp = TB_MOVE[u.type] + (u.t2.includes('sinsok') ? 1 : 0), best = { [u.x+','+u.y]:0 }, q = [[u.x,u.y,0]];
  while (q.length){ q.sort((a,b) => a[2]-b[2]); const [x,y,c] = q.shift();
    for (const [dx,dy] of WIND){ const nx = x+dx, ny = y+dy; if (!tbPass(tb, u, nx, ny)) continue;
      const o = tbU(tb, nx, ny); if (o && o.side!==u.side) continue;
      const tt = tbT(tb, nx, ny); let cost = TB_COST[tt]; if (TG_MOUNTED.has(u.type) && (tt==='m' || tt==='f')) cost++;
      let nc = c + cost; if (nc > mp){ if (c!==0) continue; nc = mp; }
      const k = nx+','+ny; if (best[k]===undefined || best[k] > nc){ best[k] = nc; q.push([nx,ny,nc]); } } }
  for (const k of Object.keys(best)){ const [x,y] = k.split(',').map(Number); const o = tbU(tb, x, y); if (o && o!==u) delete best[k]; }
  return best;
}
function tbPow(tb, a, d, melee){
  let k = .10 + a.l/900 + a.m/1500;
  const cti = TI[TERRAIN[G.battle.to] || 'plain'] || 0; if (a.corps && CORPS[a.corps]) k *= 1 + (CORPS[a.corps].p[cti] - 1)*.6; if (d.corps && CORPS[d.corps]) k *= .5 + CORPS[d.corps].h*.5;
  if (UBEATS[a.type]===d.type) k *= 1.25; else if (UBEATS[d.type]===a.type) k *= .8;
  if (TG_RANGED.has(a.type) && melee) k *= .7;
  k *= TB_DEF[tbT(tb, d.x, d.y)] || 1;
  if (TG_MOUNTED.has(a.type) && melee && tbT(tb, a.x, a.y)==='p') k *= 1.1;
  k *= (.6 + a.morale/250) * (.7 + a.train/300);
  if (melee && a.t2.includes('yongmaeng')) k *= 1.1;
  if (TG_RANGED.has(a.type) && a.t2.includes('gung')) k *= 1.15;
  if (TG_MOUNTED.has(a.type) && a.t2.includes('gima')) k *= 1.1;
  if (d.t2.includes('susung') && 'wk'.includes(tbT(tb, d.x, d.y))) k *= .85;
  const flank = tb.units.filter(o => !o.out && o.side===a.side && o!==a && tbDist(o, d)===1).length;
  if (d.wallT >= tb.turn) k *= .6;
  return a.troops * k * (1 + Math.min(2, flank)*.12) * (rndFix ? 1 : rnd(.85, 1.15));
}
function tbHit(tb, d, dmg){ dmg = Math.min(d.troops, Math.round(dmg)); d.troops -= dmg; d.morale = clamp(d.morale - dmg/d.max*70, 0, 130); return dmg; }
function tbCheckRout(B, u){
  const tb = B.tb; if (!tb || u.out) return;
  if (u.troops <= u.max*.15 || u.morale <= 8){ u.out = true; u.troops = Math.round(u.troops*.6); tb.log.push(`${u.name} 부대가 무너졌다!`);
    if (u.cmd) for (const o of tb.units) if (!o.out && o.side===u.side) o.morale = clamp(o.morale-22, 0, 130); }
}
function tbAttack(B, a, d){
  const tb = B.tb, melee = tbDist(a, d)===1, amb = a.hidden ? 1.5 : 1; a.hidden = false;
  const dm = tbHit(tb, d, tbPow(tb, a, d, melee)*amb); let line = `${amb>1 ? '매복! ' : ''}${a.name} → ${d.name} -${fmt(dm)}`;
  Snd.sfx(melee ? (amb > 1 ? 'slash' : 'clash') : 'arrow');
  tbFx(tb, d, '-'+fmt(dm), amb>1 ? 'big' : ''); a.sp = Math.min(100, (a.sp||0) + 10); d.sp = Math.min(100, (d.sp||0) + 10);
  if (melee && d.troops>0 && amb===1){ const cm = tbHit(tb, a, tbPow(tb, d, a, true)*(TG_RANGED.has(d.type) ? .45 : .6)); line += ` · 반격 -${fmt(cm)}`; tbFx(tb, a, '-'+fmt(cm), 'back'); }
  a.morale = clamp(a.morale+3, 0, 130); tb.log.push(line); tbCheckRout(B, d); tbCheckRout(B, a);
}
function tbGate(B, a){
  const tb = B.tb; a.hidden = false;
  const dm = Math.round(clamp(a.troops/500, 2, 14) * (a.t2.includes('gongsung') ? 1.6 : 1));
  tb.gate = Math.max(0, tb.gate - dm);
  tb.log.push(tb.gate<=0 ? `${a.name}이(가) 성문을 부쉈다! 성 안으로 길이 열렸다.` : `${a.name}이(가) 성문을 두드린다. (성문 ${tb.gate})`);
}
function tbFire(B, a, x, y){
  const tb = B.tb, t = tbT(tb, x, y), d = tbU(tb, x, y); a.hidden = false;
  if (tb.rain){ tb.log.push('비가 내려 불이 붙지 않는다.'); return; }
  if (!t || !'pfbk'.includes(t)){ tb.log.push('그곳에는 불을 놓을 수 없다.'); return; }
  const ch = clamp(.55 + (a.i - (d ? d.i : 50))/120 + (a.t2.includes('hwagye') ? .15 : 0) + (t==='f' ? .1 : 0), .15, .95);
  if (Math.random() < ch){ tb.fire[x+','+y] = 2; tb.log.push(`${a.name}의 화공! 불길이 치솟았다.`); if (d){ tbHit(tb, d, d.troops*.12); d.hidden = false; tbCheckRout(B, d); } }
  else tb.log.push(`${a.name}의 화공은 불이 붙지 않았다.`);
}
function tbMove(B, u, x, y){
  const tb = B.tb; u.x = x; u.y = y; u.moved = true; u.hidden = false;
  for (const h of tb.units.filter(o => !o.out && o.hidden && o.side!==u.side && tbDist(o, u)===1)){ tbAttack(B, h, u); if (u.out) break; }
}
function tbDuelAuto(B, a, d){
  const tb = B.tb; a.dueled = d.dueled = true; a.hidden = false;
  const win = Math.random() < clamp(.5 + (a.m - d.m)/70, .08, .92), W = win ? a : d, L = win ? d : a;
  L.morale = clamp(L.morale-30, 0, 130); L.troops = Math.round(L.troops*.92); W.morale = clamp(W.morale+12, 0, 130);
  tb.log.push(`일기토! ${J(W.name,'이')} ${J(L.name,'을')} 꺾었다.`); tbCheckRout(B, L);
}
function tbDuelStart(B, u, e){
  const ep = person(e.gid);
  B.ds = { r:1, maxR:5, mh:100, fh:100, my: me().m + (me().tr==='맹장' ? 10 : 0), fm: e.m + (ep && ep.tr==='맹장' ? 5 : 0), mi: me().i, fi: e.i, hist:[], rounds:[], hint:null, last:'', ms:0, fs:0, foeNext:null,
    mw: me().wtype||'geom', fw: (ep && ep.wtype)||'mo', mI: hasT(me(),'ilgi') ? 1.12 : 1, fI: hasT(ep,'ilgi') ? 1.12 : 1, tb:{ u:u.id, e:e.id } };
  duelNext(B.ds);
  if (SIM) duelAuto(B);
}
function tbDuelFinish(B, out){
  const tb = B.tb, ds = B.ds, u = tbById(tb, ds.tb.u), e = tbById(tb, ds.tb.e);
  rivalNote(e && e.gid, out);
  B.ds = null; u.dueled = e.dueled = true; u.hidden = false;
  B.lastDuel = { win: out==='win', draw: out==='draw', fled: out==='fled', cap:false, rounds: ds.rounds };
  if (out==='win'){ const ko = ds.fh<=0; e.morale = clamp(e.morale - (ko ? 45 : 32), 0, 130); e.troops = Math.round(e.troops*.9); u.morale = clamp(u.morale+15, 0, 130); G.duels++; xpGain(u.gid, 'm', 20);
    tb.log.push(`일기토 승리! ${J(e.name,'이')} 말에서 떨어졌다.`);
    if (ko && e.gid && duelDeath(e.gid, me().m)){ e.out = true; tb.log.push(`${J(e.name,'이')} 그 자리에서 숨을 거두었다!`); B.lastDuel.killed = e.gid; }
    if (ko && !B.lastDuel.killed && Math.random()<.4){ e.out = true; e.troops = Math.round(e.troops*.6); B.duelCap = e.gid; tb.log.push(`${J(e.name,'을')} 사로잡았다! 부대가 흩어진다.`); if (e.cmd) for (const o of tb.units) if (!o.out && o.side===e.side) o.morale = clamp(o.morale-22, 0, 130); }
    else tbCheckRout(B, e);
  } else if (out==='lose'){ u.morale = clamp(u.morale-30, 0, 130); e.morale = clamp(e.morale+12, 0, 130);
    let h = Math.round(rnd(12,24)*(ds.mh<=0 ? 1 : .6)); if (me().tr==='강철') h = Math.round(h*.6); if (lg('mu') >= 5) h = Math.round(h*.6); G.hp = clamp(G.hp - h);
    tb.log.push(`일기토에서 밀렸다. 체력 -${h}`);
    if (ds.mh<=0 && G.hp<=0){ G.dead = '전사'; B.lastDuel.died = true; return tbFinish(B, B.ps==='att' ? 'def' : 'att'); }
    tbCheckRout(B, u);
  } else if (out==='draw'){ u.morale = clamp(u.morale-8, 0, 130); e.morale = clamp(e.morale-8, 0, 130); tb.log.push('승부를 가리지 못하고 말머리를 돌렸다.'); }
  else { u.morale = clamp(u.morale-15, 0, 130); tb.log.push('그대는 말머리를 돌려 진으로 돌아왔다.'); }
  tbDoneUnit(B, u);
}
function tbDoneUnit(B, u){ const tb = B.tb; if (!tb) return; u.done = true; tb.sel = null; tb.act = null; tbCheck(B); }
function tbCheck(B){
  const tb = B.tb; if (!tb || B.done) return true;
  const alive = s => tb.units.some(u => !u.out && u.side===s);
  if (!alive('def')) return tbFinish(B, 'att');
  if (!alive('att')) return tbFinish(B, 'def');
  if (tb.units.some(u => !u.out && u.side==='att' && tbT(tb, u.x, u.y)==='k')) return tbFinish(B, 'att');
  if (tb.turn > TB_TURNS) return tbFinish(B, 'def');
  return false;
}
function tbFinish(B, w){
  const tb = B.tb, t = city(B.to);
  const sum = s => tb.units.filter(u => u.side===s).reduce((a,u) => a+u.troops, 0);
  const mor = s => { const us = tb.units.filter(u => u.side===s && !u.out); return us.length ? us.reduce((a,u) => a+u.morale, 0)/us.length : 10; };
  B.att.troops = sum('att'); B.def.troops = sum('def'); B.att.morale = clamp(mor('att'), 0, 130); B.def.morale = clamp(mor('def'), 0, 130);
  if (tb.siege && tb.gate0) t.wall = Math.round(t.wall * Math.max(0, tb.gate)/tb.gate0);
  B.log = [w===B.ps ? '전장을 제압했다!' : B.ps==='att' && tb.turn > TB_TURNS ? '날이 저물도록 성을 무너뜨리지 못했다.' : '전열이 무너졌다.', ...tb.log.slice(-2)];
  const st = tbStars(B, w); B.tbStars = st;
  if (st){ const bonus = st*8; G.merit += bonus; B.log.push(`별 ${'★'.repeat(st)}${'☆'.repeat(3-st)} · 공적 +${bonus}`); }
  B.tbTurns = tb.turn; B.tb = null; B.ds = null;
  endB(B, w); finishBattle();
  return true;
}
function tbRoundEnd(B){
  const tb = B.tb; if (!tb || B.done) return;
  for (const k of Object.keys(tb.fire)){ const [x,y] = k.split(',').map(Number), u = tbU(tb, x, y);
    if (u){ tbHit(tb, u, u.troops*.1); u.morale = clamp(u.morale-8, 0, 130); u.hidden = false; tb.log.push(`${u.name} 부대가 불길에 휩싸였다.`); tbCheckRout(B, u); } }
  if (!tb.rain) for (const k of Object.keys(tb.fire)){ const [x,y] = k.split(',').map(Number), [dx,dy] = WIND[tb.wind], nk = (x+dx)+','+(y+dy), nt = tbT(tb, x+dx, y+dy);
    if (nt && !tb.fire[nk] && (nt==='f' || ('pbk'.includes(nt) && Math.random()<.35))) tb.fire[nk] = 3; }
  for (const k of Object.keys(tb.fire)) if (--tb.fire[k] <= 0) delete tb.fire[k];
  if (Math.random()<.3) tb.wind = ri(0,3);
  tb.turn++;
  for (const u of tb.units){ u.done = false; u.moved = false; if (!u.out) u.sp = Math.min(100, (u.sp||0) + 25); if (u.stun > 0 && !u.out){ u.stun--; u.done = true; tb.log.push(`${u.name} 부대는 혼란에 빠져 움직이지 못한다.`); } }
  if (tb.log.length > 30) tb.log = tb.log.slice(-12);
  tbCheck(B);
}
function tbAiUnit(B, u){
  const tb = B.tb; if (!tb || B.done || u.out || u.done) return;
  const ai = u.side===B.ps ? .6 : dif().ai, foes = tb.units.filter(o => !o.out && o.side!==u.side && !o.hidden);
  const reach = tbReach(tb, u), hold = tb.siege && u.side==='def' && tb.gate>0;
  const near = pos => foes.length ? foes.slice().sort((a,b) => tbDist(pos,a)-tbDist(pos,b))[0] : null;
  let best = null;
  for (const k of Object.keys(reach)){ const [x,y] = k.split(',').map(Number), pos = { x, y };
    if (hold && y>2) continue;
    let sc = tb.fire[k] ? -40 : 0, tgt = null; const r = tbRange(tb, u, x, y);
    for (const f of foes){ const d = tbDist(pos, f); if (d>r) continue;
      const v = 50 + (1 - f.troops/f.max)*20 + (UBEATS[u.type]===f.type ? 15 : UBEATS[f.type]===u.type ? -10*ai : 0) + (f.cmd ? 8 : 0) - (TG_RANGED.has(u.type) && d===1 ? 20 : 0); if (!tgt || v>tgt.v) tgt = { f, v }; }
    if (tgt) sc += tgt.v;
    sc += (1 - TB_DEF[tbT(tb, x, y)])*30*ai;
    const nf = near(pos);
    const goal = u.side==='att' ? (tb.siege && tb.gate>0 ? { x:3, y:3 } : tb.siege || !nf ? { x:3, y:0 } : nf) : (hold ? pos : nf || pos);
    sc -= tbDist(pos, goal)*3;
    if (u.side==='att' && tbT(tb, x, y)==='k') sc += 200;
    if (u.side==='att' && tb.siege && tb.gate>0 && !TG_RANGED.has(u.type) && Math.abs(x-3)+Math.abs(y-2)===1) sc += 45;
    if (!best || sc>best.sc) best = { x, y, sc, tgt: tgt && tgt.f };
  }
  if (!best){ u.done = true; return; }
  if (best.x!==u.x || best.y!==u.y) tbMove(B, u, best.x, best.y);
  if (u.out || B.done){ u.done = true; return; }
  if (u.sk && u.sp >= TB_SP_COST && Math.random() < .55 + ai*.4){
    const ts = tbSkTargets(tb, u), k = u.sk; let pickT = null;
    if (k==='wall'){ if (foes.filter(f => tbDist(u, f)<=2).length >= 2) pickT = ts[0]; }
    else if (k==='rally'){ const mine = tb.units.filter(o => !o.out && o.side===u.side); if (mine.reduce((a,o)=>a+o.morale,0)/mine.length < 75) pickT = ts[0]; }
    else if (k==='blaze'){ if (!tb.rain) pickT = ts.filter(([x,y]) => { const o = tbU(tb, x, y); return o && o.side!==u.side; }).sort(() => Math.random()-.5)[0]; }
    else pickT = ts.map(([x,y]) => [x, y, tbU(tb, x, y)]).filter(z => z[2]).sort((a,b) => (b[2].cmd - a[2].cmd) || (a[2].troops - b[2].troops))[0];
    if (pickT && tbSkill(B, u, pickT[0], pickT[1])){ u.done = true; return; }
  }
  const tgt = best.tgt && !best.tgt.out && tbDist(u, best.tgt) <= tbRange(tb, u) ? best.tgt : null;
  if (tgt && u.gid && tgt.gid && !u.dueled && !tgt.dueled && tbDist(u, tgt)===1 && u.m - tgt.m >= 12 && Math.random() < .35*ai) tbDuelAuto(B, u, tgt);
  else if (tgt && !tb.rain && u.i>=70 && tbDist(u, tgt)===2 && 'pf'.includes(tbT(tb, tgt.x, tgt.y)) && !tb.fire[tgt.x+','+tgt.y] && Math.random() < ai*.5) tbFire(B, u, tgt.x, tgt.y);
  else if (tgt) tbAttack(B, u, tgt);
  else if (u.side==='att' && tb.siege && tb.gate>0 && Math.abs(u.x-3)+Math.abs(u.y-2)===1) tbGate(B, u);
  else if (tbT(tb, u.x, u.y)==='f' && ai>=.6 && Math.random()<.4 && !foes.some(f => tbDist(u, f)<=1)) u.hidden = true;
  u.done = true;
}
function tbAi(B, side){
  const tb = B.tb; if (!tb) return;
  for (const u of tb.units.filter(o => o.side===side).sort((a,b) => (a.cmd?1:0)-(b.cmd?1:0))){ if (B.done || !B.tb) return; tbAiUnit(B, u); if (B.tb) tbCheck(B); }
}
function tbEndTurn(){
  const B = G.battle; if (!B || !B.tb || B.done || B.ds || B.tb.busy) return;
  B.tb.sel = null; B.tb.act = null; B.tb.aim = null; B.tb.peek = null;
  if (SIM){
    if (B.ps==='att'){ tbAi(B, 'def'); if (B.tb && !B.done) tbRoundEnd(B); }
    else { tbRoundEnd(B); if (B.tb && !B.done) tbAi(B, 'att'); }
    return;
  }
  // 적의 차례: 부대 하나씩 움직이며 보여 준다
  const run = (side, then) => {
    const q = B.tb.units.filter(o => o.side===side).sort((a,b) => (a.cmd?1:0)-(b.cmd?1:0)).map(u => u.id); B.tb.busy = true;
    const step = () => {
      if (!B.tb || B.done || G.battle!==B){ if (B.tb) B.tb.busy = false; save(); render(); return; }
      const id = q.shift();
      if (id===undefined){ B.tb.busy = false; then(); return; }
      const u = tbById(B.tb, id);
      if (!u || u.out || u.done) return step();
      tbAiUnit(B, u); if (B.tb) tbCheck(B); save(); render(); setTimeout(step, (META.prefs||{}).fast ? 260 : 560);
    };
    step();
  };
  if (B.ps==='att') run('def', () => { if (B.tb && !B.done) tbRoundEnd(B); save(); render(); });
  else { tbRoundEnd(B); save(); render(); if (B.tb && !B.done) run('att', () => { save(); render(); }); }
}
function tbAuto(){
  const B = G.battle; let guard = 0;
  while (B && B.tb && !B.done && guard++ < 60){ if (B.ds){ duelAuto(B); continue; } tbAi(B, B.ps); if (B.tb && !B.done) tbEndTurn(); }
}
function tbTap(x, y){
  const B = G.battle, tb = B && B.tb; if (!tb || B.done || B.ds || tb.busy) return;
  const u = tbU(tb, x, y), s = tb.sel ? tbById(tb, tb.sel) : null;
  tb.peek = null;
  if (s && !s.done && !s.out){
    const d = Math.abs(x-s.x) + Math.abs(y-s.y);
    if (tb.act==='fire'){ if (d>=1 && d<=2){ tbFire(B, s, x, y); tbDoneUnit(B, s); } else tb.act = null; return; }
    if (tb.act==='skill'){ if (tbSkill(B, s, x, y)) tbDoneUnit(B, s); else tb.act = null; return; }
    // 적을 한 번 누르면 예상 피해를 보여 주고, 한 번 더 누르면 공격한다
    if (u && u.side!==s.side && !u.hidden && d <= tbRange(tb, s)){ if (tb.aim===u.id){ tb.aim = null; tbAttack(B, s, u); tbDoneUnit(B, s); } else tb.aim = u.id; return; }
    if (!u && tbT(tb, x, y)==='g' && tb.gate>0 && s.side==='att' && d===1){ tbGate(B, s); tbDoneUnit(B, s); return; }
    if (!u && !s.moved && tbReach(tb, s)[x+','+y]!==undefined){ tbMove(B, s, x, y); if (s.out){ tb.sel = null; } tbCheck(B); return; }
  }
  tb.aim = null;
  if (u && u.side===B.ps && !u.done) { tb.sel = u.id; tb.act = null; } else if (!u || u.side===B.ps){ tb.sel = null; tb.act = null; }
  else if (u && u.side!==B.ps && !u.hidden){ tb.peek = u.id; tb.sel = null; tb.act = null; }
}
function tbAct(k){
  const B = G.battle, tb = B && B.tb; if (!tb || B.done || B.ds || tb.busy) return;
  if (k==='end') return tbEndTurn();
  if (k==='auto') return tbAuto();
  const s = tb.sel ? tbById(tb, tb.sel) : null; if (!s || s.done || s.out) return;
  if (k==='fire'){ tb.act = tb.act==='fire' ? null : 'fire'; return; }
  if (k==='skill'){ if (s.sp < TB_SP_COST) return; if (TB_SK[s.sk].need==='self'){ if (tbSkill(B, s, s.x, s.y)) tbDoneUnit(B, s); return; } tb.act = tb.act==='skill' ? null : 'skill'; tb.aim = null; return; }
  if (k==='go' && tb.aim){ const e = tbById(tb, tb.aim); tb.aim = null; if (e && !e.out){ tbAttack(B, s, e); tbDoneUnit(B, s); } return; }
  if (k==='hide'){ if (tbT(tb, s.x, s.y)==='f'){ s.hidden = true; tb.log.push(`${s.name} 부대가 숲에 몸을 숨겼다.`); tbDoneUnit(B, s); } return; }
  if (k==='wait') return tbDoneUnit(B, s);
  if (k==='duel'){ const e = tb.units.filter(o => !o.out && !o.hidden && o.side!==s.side && o.gid && !o.dueled && tbDist(o, s)===1).sort((a,b) => b.m-a.m)[0];
    if (!e || !s.gid || s.dueled) return;
    if (s.gid===G.pid) tbDuelStart(B, s, e); else { tbDuelAuto(B, s, e); tbDoneUnit(B, s); } }
}
function tbHtml(B){
  const tb = B.tb, flip = B.ps==='def', s = tb.sel ? tbById(tb, tb.sel) : null, now = Date.now();
  const reach = s && !s.moved && !s.done ? tbReach(tb, s) : {}, rg = s && !s.done ? tbRange(tb, s) : 0;
  const aim = tb.aim ? tbById(tb, tb.aim) : null, peek = tb.peek ? tbById(tb, tb.peek) : null;
  const skT = s && tb.act==='skill' ? new Set(tbSkTargets(tb, s).map(([x,y]) => x+','+y)) : null;
  // 적 위협 범위: 적을 누르면 그 부대가 다음 차례에 닿을 수 있는 칸
  let threat = null;
  if (peek){ threat = new Set(); const r = tbReach(tb, peek); for (const k of Object.keys(r)){ const [x,y] = k.split(',').map(Number), rr = tbRange(tb, peek, x, y);
    for (let yy=0; yy<TBH; yy++) for (let xx=0; xx<TBW; xx++) if (Math.abs(xx-x)+Math.abs(yy-y) <= rr) threat.add(xx+','+yy); } }
  const GL = { cav:'기', spear:'창', bow:'궁' }, fx = (tb.fx||[]).filter(f => now - f.t < 1300);
  let cells = '';
  for (let ry=0; ry<TBH; ry++){ const y = flip ? TBH-1-ry : ry;
    for (let rx=0; rx<TBW; rx++){ const x = flip ? TBW-1-rx : rx, t = tb.g[y][x], k = x+','+y, u = tbU(tb, x, y), mine = u && u.side===B.ps;
      const show = u && (mine || !u.hidden), d = s ? Math.abs(x-s.x)+Math.abs(y-s.y) : 99;
      let cls = `tbc t-${t}`;
      const hv = (x*7 + y*13) % 10;
      if (t==='p'){ if (hv < 3) cls += ' v1'; else if (hv > 7) cls += ' v2'; }
      if ((t==='f' || t==='m') && (x*5 + y*3) % 2) cls += ' alt';
      if (t==='w'){ if (rx===0) cls += ' wl'; else if (rx===TBW-1) cls += ' wr'; }
      if (tb.fire[k]) cls += ' fire';
      if (t==='g' && tb.gate<=0) cls += ' open';
      if (threat && threat.has(k)) cls += ' ht';
      if (skT){ if (skT.has(k)) cls += ' hs'; }
      else if (s && tb.act==='fire'){ if (d>=1 && d<=2) cls += ' hf'; }
      else if (s && show && !mine && d<=rg) cls += aim===u ? ' ha aim' : ' ha';
      else if (s && !u && t==='g' && tb.gate>0 && s.side==='att' && d===1) cls += ' ha';
      else if (s && !u && reach[k]!==undefined) cls += ' hm';
      let inner = '';
      if (show){ const p = u.gid ? person(u.gid) : null, pct = clamp(u.troops/u.max*100, 0, 100), ready = u.sk && u.sp >= TB_SP_COST;
        const mini = BF2U.has(u.type);
        if (mini && t!=='p') cls += ' occ';
        inner = `<span class="tbu ${mine?'me':'foe'}${mini?' mini':''}${u.done&&mine?' done':''}${s===u?' sel':''}${u.hidden?' hid':''}${u.cmd?' cmd':''}${ready?' ready':''}">${mini ? `<img decoding="async" class="tbspr" src="art/bf/u_${u.type}_${mine?'a':'e'}.webp" alt="">${p ? pp(p, 30) : ''}` : p ? pp(p, 30) : `<img loading="lazy" decoding="async" class="tbimg" src="art/u_${u.corps || u.type}.webp" alt="">`}<i class="tbty">${GL[u.type]}</i>${u.corps ? `<i class="tbcp" title="${CORPS[u.corps].n}">${CORPS[u.corps].gl}</i>` : ''}<b>${u.troops>=1000 ? (u.troops/1000).toFixed(1)+'k' : u.troops}</b>${u.stun?'<i class="tbst">난</i>':u.wallT>=tb.turn?'<i class="tbst w">순</i>':''}<em style="width:${pct}%"></em><u style="width:${clamp(u.sp||0,0,100)}%"></u></span>`; }
      else if (t==='g' && tb.gate>0) inner = `<span class="tbl">문 ${tb.gate}</span>`;
      else if (t==='k') inner = `<span class="tbl">본</span>`;
      inner += fx.filter(f => f.x===x && f.y===y).map((f, i) => `<span class="tbfx ${f.cls||''}" style="animation-delay:${i*90 - (now - f.t)}ms">${esc(f.txt)}</span>`).join('');
      cells += `<button class="${cls}" style="--x:${rx};--y:${ry}" data-tb="${k}" aria-label="${TB_TN[t]}">${inner}</button>`; } }
  const cut = tb.cut && now - tb.cut.t < 1500 ? tb.cut : null, cp = cut && cut.gid ? person(cut.gid) : null;
  const cutHtml = cut ? `<div class="tbcut ${cut.side===B.ps ? 'me' : 'foe'}" style="animation-delay:-${now - cut.t}ms">${cp ? pp(cp, 120) : ''}<div><small>${esc(cut.name)}</small><b>${esc(cut.sk)}</b></div></div>` : '';
  const w = WIND[tb.wind], wd = flip ? WIND[(tb.wind+2)%4][2] : w[2];
  const canDuel = s && s.gid && !s.dueled && tb.units.some(o => !o.out && !o.hidden && o.side!==s.side && o.gid && !o.dueled && tbDist(o, s)===1);
  let info;
  if (s && aim){ const f = tbForecast(tb, s, aim);
    info = `<div class="tbfc"><div class="row between"><b>${esc(s.name)} → ${esc(aim.name)}</b>${f.adv>0?'<span class="chip up">상성 ▲</span>':f.adv<0?'<span class="chip down">상성 ▼</span>':''}</div>
      <div class="fcrow"><span>적에게</span><b class="neg">-${fmt(f.dmg)}</b>${f.rout?'<span class="chip down">무너뜨림</span>':''}</div>
      <div class="fcrow"><span>반격</span><b>${f.back ? '-'+fmt(f.back) : '없음'}</b></div>
      <div class="fcrow"><span>지형</span><b>${TB_TN[tbT(tb, aim.x, aim.y)]}</b></div></div>`; }
  else if (s) info = `<b>${esc(s.name)}</b> ${UNITS[s.type][0]} ${fmt(s.troops)} · 사기 ${Math.round(s.morale)} · ${TB_TN[tbT(tb, s.x, s.y)]}${s.moved?' · 이동함':''}<br><span class="tiny">전법 <b>${TB_SK[s.sk].n}</b> · 기력 ${Math.round(s.sp)}/${TB_SP_COST} — ${TB_SK[s.sk].d}</span>`;
  else if (peek) info = `<b style="color:var(--red)">${esc(peek.name)}</b> ${UNITS[peek.type][0]} ${fmt(peek.troops)} · 사기 ${Math.round(peek.morale)}<br><span class="tiny">붉은 칸이 다음 차례에 이 부대가 닿을 수 있는 곳. 전법 <b>${TB_SK[peek.sk].n}</b>${peek.sp>=TB_SP_COST?' (준비됨!)':''}</span>`;
  else info = '아군 부대를 눌러 고른다. 푸른 칸은 이동, 붉은 칸은 공격. 적을 누르면 위협 범위가 보인다.';
  const ready = s && s.sp >= TB_SP_COST, skBtn = s ? `<button class="btn2 skb ${ready?'on':''}" data-tba="skill" aria-pressed="${tb.act==='skill'}" ${ready && !(s.sk==='blaze' && tb.rain) ? '' : 'disabled'}><b>${TB_SK[s.sk].n}</b><small>${ready ? '전법' : `기력 ${Math.round(s.sp)}/${TB_SP_COST}`}</small></button>` : '';
  const acts = s && !s.done ? (aim ? `<div class="tbacts aim"><button class="btn" data-tba="go">공격한다</button><button class="btn2" data-tb="${s.x},${s.y}">취소</button></div>` : `<div class="tbacts">${skBtn}
      <button class="btn2" data-tba="fire" aria-pressed="${tb.act==='fire'}" ${tb.rain?'disabled':''}>화공</button>
      <button class="btn2" data-tba="hide" ${tbT(tb, s.x, s.y)==='f'?'':'disabled'}>매복</button>
      <button class="btn2" data-tba="duel" ${canDuel?'':'disabled'}>일기토</button>
      <button class="btn2" data-tba="wait">대기</button></div>`) : '';
  const left = tb.units.filter(o => o.side===B.ps && !o.out && !o.done).length;
  const lost = tb.units.some(u => u.side===B.ps && u.out);
  const stars = `<div class="tbstar"><span class="on">★ 승리</span><span class="${tb.turn<=5?'on':'off'}">★ 5턴 안에</span><span class="${lost?'off':'on'}">★ 무너진 부대 없이</span></div>`;
  return `<div class="tbwrap"><div class="tbgridw"><div class="tbgrid bf2">${cells}</div>${cutHtml}</div>
    <div class="tbside"><div class="row between"><span class="chip">${Math.min(tb.turn, TB_TURNS)} / ${TB_TURNS}턴</span><span class="chip gold">바람 ${wd}${tb.rain?' · 비':''}</span>${tb.siege?`<span class="chip">성문 ${Math.max(0,tb.gate)}</span>`:''}</div>
      ${stars}
      <div class="small tbinfo">${info}</div>${tb.act==='fire' ? '<p class="tiny" style="color:var(--red)">불을 놓을 칸을 누른다 (2칸 안). 불은 바람을 타고 번진다.</p>' : tb.act==='skill' ? `<p class="tiny" style="color:#a8740c">${TB_SK[s.sk].n}: 노란 칸을 누른다.</p>` : ''}
      ${acts}
      <div class="log tblog">${tb.log.slice(-3).map(l => `<div>${esc(l)}</div>`).join('')}</div>
      ${tb.busy ? '<div class="tbbusy">적의 차례…</div>' : `<div class="row"><button class="btn grow" data-tba="end">턴 종료${left ? ` (남은 부대 ${left})` : ''}</button><button class="btn2" data-tba="auto">맡긴다</button></div>`}</div></div>`;
}


