// 좀비 뭉치기 자동 플레이.  node _dev/proto_sim_clump.js [판수] [단계] [손 속도(초)]
const { RULES, Game } = require('../proto/clump_core.js');
const N = +process.argv[2] || 150, LV = +process.argv[3] || 1, GAP = +process.argv[4] || 0.9;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ready = g => g.live.filter(b => b.ready).sort((a, b) => b.n - a.n);
const extra = (g, b) => { const R = RULES.blast + RULES.blastPer * b.n; return g.live.filter(o => o !== b && Math.hypot(o.x - b.x, o.y - b.y) < R + o.r * 0.5).reduce((s, o) => s + (o.ready ? 6 : o.n), 0); };
function best(g, big) { let r = null, bs = 0; for (const b of g.live) { if (!b.canFling()) continue; for (const o of g.live) { if (o === b || !o.likes(b)) continue; const p = g.predict(b, o.x - b.x, o.y - b.y); if (p.hit !== o) continue; const s = 1 + (big ? o.n * 0.9 : (o.n === 2 ? 2 : o.n === 1 ? 1 : 0.2)) + b.y / g.wall * 0.8 - o.anger * (o.n < 5 ? 0.3 : 1.5); if (s > bs) { bs = s; r = [b, o.x - b.x, o.y - b.y]; } } } return r; }
const BOT = {
  가만히: () => {},
  마구튕기기: (g, r) => { const c = ready(g)[0]; if (c && r() < 0.5) return g.burst(c); const l = g.live.filter(b => b.canFling()); const b = l[Math.floor(r() * l.length)]; if (b) g.fling(b, r() - 0.5, r() - 0.6); },
  셋되면바로: g => { const c = ready(g)[0]; if (c) return g.burst(c); const m = best(g, false); if (m) g.fling(...m); },
  무조건크게: g => { const c = ready(g).find(b => b.n >= 6); if (c) return g.burst(c); const m = best(g, true); if (m) g.fling(...m); },
  머리써서: g => { for (const c of ready(g)) { const e = extra(g, c), near = c.y > g.wall - 130; if (c.n >= 6 || c.raging || c.fuse < GAP * 1.5 || near || e >= 5) return g.burst(c); } const m = best(g, true); if (m) return g.fling(...m); const c = ready(g)[0]; if (c) g.burst(c); },
};
for (const [name, fn] of Object.entries(BOT)) { let win = 0, t = 0, wt = 0, hp = 0, k = 0, pr = 0, mx = 0;
  for (let i = 0; i < N; i++) { const g = new Game({ rand: rng(i * 77 + 5), level: LV }), r = rng(i + 999); let th = 0.8; while (!g.over && g.t < 180) { th -= 1 / 60; if (th <= 0) { th = GAP; fn(g, r); } g.update(1 / 60); g.events.length = 0; } if (g.over === 'win') { win++; wt += g.t; hp += g.hp; } t += g.t; k += g.bursts; pr += g.progress; mx += g.maxLv; }
  console.log(`${name}: 승률 ${Math.round(win / N * 100)}%  평균 ${(t / N).toFixed(0)}초  이길때 ${(wt / (win || 1)).toFixed(0)}초  남은체력 ${Math.round(hp / (win || 1))}  폭발 ${(k / N).toFixed(1)}번  제일큰뭉치 ${(mx / N).toFixed(1)}  진행 ${Math.round(pr / N * 100)}%`); }
