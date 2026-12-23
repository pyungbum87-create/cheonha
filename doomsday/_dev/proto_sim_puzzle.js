// 색깔 줄 / 좀비 던지기 자동 플레이.  node _dev/proto_sim_puzzle.js [판수] [레벨]
const C = require('../proto/color_core.js'), T = require('../proto/toss_core.js');
const N = +process.argv[2] || 150, LV = +process.argv[3] || 1;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function run(title, Game, bots, gap, act) {
  console.log('== ' + title + ' ' + LV + '단계');
  for (const [name, fn] of Object.entries(bots)) { let win = 0, t = 0, mg = 0, hp = 0, pr = 0, wt = 0;
    for (let i = 0; i < N; i++) { const g = new Game({ rand: rng(i * 77 + 5), level: LV }), r = rng(i + 999); let think = 0.8; while (!g.over && g.t < 180) { think -= 1 / 60; if (think <= 0) { think = gap; const m = fn(g, r); if (m != null) act(g, m); } g.update(1 / 60); g.events.length = 0; } if (g.over === 'win') { win++; hp += g.hp; wt += g.t; } t += g.t; mg += g.merges; pr += g.progress; }
    console.log(`${name}: 승률 ${Math.round(win / N * 100)}%  평균 ${(t / N).toFixed(0)}초  이길때 ${(wt / (win || 1)).toFixed(0)}초  남은체력 ${Math.round(hp / (win || 1))}  합체·폭발 ${(mg / N).toFixed(1)}  진행 ${Math.round(pr / N * 100)}%`); }
}
const useful = (g, col) => (g.boss && g.boss.color === col ? 9 : 0) + g.exposed().filter(z => z.color === col).reduce((s, z) => s + 1 + Math.max(0, 200 - z.a) / 60, 0);
const have = (g, col) => g.slots.filter(s => s && !s.big && s.color === col).length, free = g => g.slots.filter(s => !s).length;
run('색깔 줄', C.Game, {
  가만히: () => null, 마구누르기: (g, r) => Math.floor(r() * 3),
  한줄만: () => 0,
  보이는색만: g => { let b = null, bs = 0; g.lines.forEach((l, i) => { const u = useful(g, l[0].color) - have(g, l[0].color) * 2; if (u > bs) { bs = u; b = i; } }); return b; },
  머리써서: g => { const f = free(g); if (!f) return null; let b = null, bs = 0.5; g.lines.forEach((l, i) => { const p = l[0], n = have(g, p.color), u = useful(g, p.color); let s = u - n * 1.2; if (n === 2) s += 8; if (n === 1 && f > 2 && g.lines.some((q, j) => (j !== i ? q[0] : q[1]).color === p.color)) s += 3.5; if (l[1] && f > 1) s += useful(g, l[1].color) * 0.25; if (!u && f < 3 && n < 2) s -= 6; if (u && f === 5) s += 1; if (s > bs) { bs = s; b = i; } }); return b; },
}, 0.6, (g, m) => g.send(m));
const sim = (cols, f, t) => { const c = cols.map(l => l.slice()); c[t].push(c[f].pop()); let tot = 0, ch = 0; for (;;) { const s = T.Game.runs(c); if (!s.length) break; ch++; const h = T.Game.flood(c, s); tot += h.size * (1 + 0.6 * (ch - 1)); for (let i = 0; i < c.length; i++) c[i] = c[i].filter((p, k) => !h.has(i * 100 + k)); } return { c, tot }; };
const moves = cols => { const o = []; for (let f = 0; f < 6; f++) { const p = cols[f][cols[f].length - 1]; if (!p || p.bag) continue; for (let t = 0; t < 6; t++) if (t !== f && cols[t].length < T.RULES.max) o.push([f, t]); } return o; };
const tail = l => { let n = 0; for (let i = l.length - 1; i >= 0 && l[i].sameAs(l[l.length - 1]); i--) n++; return n; };
const state = c => c.reduce((s, l) => s + (l.length ? (tail(l) >= 2 ? 1.6 : 0) : 0.3) - Math.max(0, l.length - 5) ** 2 * 0.55, 0);
run('좀비 던지기', T.Game, {
  가만히: () => null, 마구던지기: (g, r) => [Math.floor(r() * 6), Math.floor(r() * 6)],
  보이는것만: g => { let b = null, bs = 0; for (const m of moves(g.cols)) { const s = sim(g.cols, ...m).tot || (tail(g.cols[m[1]]) && g.front(m[0]).sameAs(g.front(m[1])) ? 0.5 : 0); if (s > bs) { bs = s; b = m; } } return b; },
  머리써서: g => { let b = null, bs = -1e9; for (const m of moves(g.cols)) { const a = sim(g.cols, ...m); let k = 0; for (const n of moves(a.c)) k = Math.max(k, sim(a.c, ...n).tot); const s = a.tot * 1.2 + k + state(a.c); if (s > bs) { bs = s; b = m; } } return b; },
}, 1.0, (g, m) => g.toss(m[0], m[1]));
