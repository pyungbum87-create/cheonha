// 자동 시뮬레이션: 출발 인생 6 × 플레이 방식 4
// 실행: node life60/dev/sim.mjs "$PWD/life60" 30   (ST=biz,balance 로 방식 고르기)
const base = process.argv[2];
const { Game } = await import(base + '/js/model/Game.js?v=6');
const { EventBus } = await import(base + '/js/core/core.js?v=6');
const { ACTIONS, SIDEJOBS } = await import(base + '/js/data.js?v=6');
const N = +process.argv[3] || 100;
const STRATS = {
  work: (g) => ['hard', 'study', g.stats.get('health') < 55 ? 'rest' : 'network'],
  saver: (g) => ['study', 'network', 'rest'],
  balance: (g) => ['network', g.stats.get('health') < 60 ? 'exercise' : 'study', g.cash < 0 ? 'rest' : 'family'],
  random: (g) => [null, null, null],
  side: (g) => ['gig', 'gig', g.stats.get('health') < 55 ? 'rest' : 'study'],
  biz: (g) => [g.biz.count ? 'manage' : 'study', 'network', g.stats.get('health') < 60 ? 'exercise' : 'family'],
};
function act(g, id) {
  if (id === 'manage') return g.manageShops();
  if (id === 'gig') { const best = SIDEJOBS.filter((s) => !g.side.lockReason(s, g) && !g.side.worked(s.id) && g.cash > g.side.startCost(s) + 100).sort((a, b) => (b.pay === 'grow' ? 150 : g.side.expect(b, g)) - (a.pay === 'grow' ? 150 : g.side.expect(a, g)))[0]; return best ? g.doSideJob(best.id) : g.doAction('health', 'rest'); }
  if (id === null) { const cats = Object.keys(ACTIONS); const c = g.rng.pick(cats); const a = g.rng.pick(ACTIONS[c]); return g.doAction(c, a.id); }
  if (id === 'family') { const f = g.family.married ? 'dinner' : (g.age < 40 ? 'dating' : 'friends'); return g.doAction('family', f) .ok ? 1 : g.doAction('family', 'parents'); }
  for (const c of Object.keys(ACTIONS)) if (ACTIONS[c].some((a) => a.id === id)) return g.doAction(c, id);
}
function play(hero, strat, seed) {
  const g = new Game(new EventBus(), hero, seed);
  let guard = 0;
  while (!g.flags.ended && guard++ < 500) {
    if (!g.career.employed && !g.career.selfEmployed) g.doAction('work', 'jobchange');
    for (const id of STRATS[strat](g)) { if (g.time <= 0) break; act(g, id); }
    while (g.time > 0) { if (g.stats.get('stress') > 60) g.doAction('health', 'rest'); else g.doAction('health', 'exercise'); if (g.time > 0) g.time--; }
    // 남는 돈 굴리기: 비상금 6개월 남기고 지수 펀드, 연금 월 20(saver/balance)
    const keep = g.living * 6;
    if (strat !== 'random' && g.cash > keep + 300) g.buy('index', Math.round(g.cash - keep));
    if ((strat === 'saver' || strat === 'balance') && g.age >= 30 && g.pension.monthly === 0) g.setPension(30);
    if (strat !== 'random' && g.loans.balance > 0 && g.cash > keep) g.repayPersonal(g.cash - keep);
    // 집: 순자산 여유 있으면 전세→내 집
    if (strat !== 'random') for (const id of ['apt', 'jeonse']) { const h = g.housing.home; if ((id === 'apt' && !h.price) || (id === 'jeonse' && h.tier < 2)) { const q = g.homeQuote(id); if (q.cashNeed < g.cash + g.portfolio.get('index').value * 0.9) { if (q.cashNeed > g.cash) g.sell('index', q.cashNeed - g.cash + 50); const r = g.moveHome(id); if (r.ok) break; } } }
    if (strat === 'balance' && g.month % 24 === 6 && g.cash > g.living * 6) { g.buyItem(g.parents.alive && g.age > 35 ? 'tripParents' : 'tripLocal'); if (!g.stuff.car && g.family.married && g.cash > 5000) g.buyItem('car2'); }
    if (strat === 'biz') { const want = g.hero === 'n2' ? 'service' : g.hero === 'n3' ? 'online' : g.rng.pick(['chicken', 'conv', 'cafe', 'unmanned']); if (g.biz.count < 1 + (g.age >= 40 ? 1 : 0) && g.age >= 30) { const q = g.shopQuote(want); if (g.cash + g.portfolio.get('index').value > q.own * 1.5) { if (g.cash < q.own) g.sell('index', q.own - g.cash + 100); g.openShop(want); } } g.biz.shops.forEach((sh, i) => { if (sh.lossRun >= 8 && sh.fund <= 0) g.closeShop(i); }); }
    const rep = g.endMonth(); { const inc = rep.income.reduce((a, x) => a + x[1], 0); g.__inc = (g.__inc || 0) + inc; g.__net = (g.__net || 0) + rep.net; } if (globalThis.TRACE && g.monthOfYear === 1 && g.age % 3 === 0) console.log(g.age, Math.round(g.cash), 'inc', rep.income.map(x=>x.join(':')).join(','), '| exp', rep.expense.map(x=>x.join(':')).join(','), rep.event?.id || '', rep.notes.join('/'));
    if (g.pending && g.pending.id === 'bizCrisis') { const o = g.pending.opts; g.resolveChoice(g.cash > -o[0].cash + 500 ? 'fix' : 'wait'); }
    for (let z = 0; z < 3 && g.pending; z++) { const p = g.pending; const k = p.opts ? (p.safe || p.opts[p.opts.length - 1].k) : 'no'; const pick = p.id === 'proposal' || p.id === 'baby' ? (g.rng.chance(0.6) ? 'yes' : 'no') : p.opts ? g.rng.pick(p.opts).k : k; g.resolveChoice(strat === 'random' ? pick : (p.id === 'proposal' || p.id === 'baby' ? pick : k)); }
    if (rep?.chapter) g.chooseGoal(g.rng.pick(['emergency', 'health', 'family', 'grow', 'pension']));
  }
  return g;
}
if (process.argv[4] === 'trace') { globalThis.TRACE = 1; play(process.argv[5], process.argv[6], +process.argv[7]); process.exit(); }
if (process.argv[4] === 'find') { for (let i = 0; i < 40; i++) { const g = play(process.argv[5], process.argv[6], 1000 + i * 7919); if (g.flags.ended.end.id === process.argv[7]) { console.log('seed', 1000 + i * 7919, g.age, g.netSeries.filter((_, j) => j % 12 === 0).join(' ')); console.log(g.housing.home.id, Math.round(g.housing.loan.balance), g.career.title, g.career.salary, g.family.married, g.family.kids.length, Math.round(g.cash), g.biz.count); break; } } process.exit(); }
if (process.argv[4]) { const g = play(process.argv[4], process.argv[5], 1000); console.log(g.netSeries.filter((_, i) => i % 24 === 0).join(" ")); console.log(g.flags.ended.s.r, g.portfolio.list.map(h=>h.id+":"+Math.round(h.value)).join(" "), g.cash, g.biz.count, g.side, g.career.salary); process.exit(); }
if (process.env.SCORES) { for (const s of process.env.SCORES.split(",")) { const acc = {}; for (let i = 0; i < N; i++) { const g = play(process.env.HERO || "m", s, 1000 + i * 7919); const sc = g.flags.ended.s.r.scores; for (const k in sc) acc[k] = (acc[k] || 0) + sc[k] / N; acc.own = (acc.own || 0) + (g.housing.owned ? 1 : 0) / N; acc.homeP = (acc.homeP||0) + g.flags.ended.s.r.homeP / N; acc.need = (acc.need||0) + g.flags.ended.s.r.need / N; acc.after = (acc.after||0) + g.flags.ended.s.r.after65 / N; acc.left = (acc.left||0) + g.flags.ended.s.r.left / N; acc.mar = (acc.mar || 0) + (g.family.married ? 1 : 0) / N; acc.kids = (acc.kids || 0) + g.family.kids.length / N; acc.bucket = (acc.bucket||0) + g.flags.ended.s.r.bucket.done.length / N; } console.log(s, JSON.stringify(Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, +v.toFixed(1)])))); } process.exit(); }
const out = {};
for (const hero of ['m', 'f', 'n1', 'n2', 'n3', 'n4']) for (const s of (process.env.ST || Object.keys(STRATS).join(',')).split(',')) {
  const ends = {}; let raw = 0, net = 0, cov = 0, early = 0; const nets = [];
  for (let i = 0; i < N; i++) { const g = play(hero, s, 1000 + i * 7919); const e = g.flags.ended; ends[e.end.id] = (ends[e.end.id] || 0) + 1; raw += e.s.raw; net += e.s.net; nets.push(e.s.net); cov += e.s.r.effective; (globalThis.SR ||= {})[hero + s] = ((globalThis.SR[hero + s]) || 0) + g.__net / g.__inc / N; if (e.end.early) early++; }
  nets.sort((a, b) => a - b);
  out[hero + '/' + s] = { raw: Math.round(raw / N), netMed: nets[N >> 1], netP90: nets[Math.floor(N * 0.9)], cov: +(cov / N).toFixed(2), early, ends };
}
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(12), 'raw', v.raw, 'net중앙', v.netMed, 'p90', v.netP90, 'cov', v.cov, 'early', v.early, 'save%', Math.round(globalThis.SR[k.replace('/', '')] * 100), JSON.stringify(v.ends));
