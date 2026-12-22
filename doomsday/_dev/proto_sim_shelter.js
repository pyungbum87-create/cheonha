// 쉘터 시험판 자동 플레이: 판단이 승률을 바꾸는지 확인.  node _dev/proto_sim_shelter.js [판수] [레벨]
const { RULES, Game } = require('../proto/shelter_core.js');
const N = +process.argv[2] || 200, LV = +process.argv[3] || 1, C = RULES.cols;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const threat = (g, c) => g.foes.filter(z => z.col === c).reduce((s, z) => s + z.hpLeft * (1 + Math.max(0, 300 - z.a) / 120), 0) + (g.boss && g.boss.covers(c) ? 900 : 0);
const pair = g => { for (let i = 0; i < 2 * C; i++) for (let j = i + 1; j < 2 * C; j++) if (g.slots[i] && g.slots[i].sameAs(g.slots[j])) return [j, i]; return null; };
const fill = g => { const b = g.slots.findIndex((w, i) => i >= C && w), f = g.slots.findIndex((w, i) => i < C && !w); return b >= 0 && f >= 0 ? [b, f] : null; };
const cover = g => { const sc = [0, 1, 2, 3, 4].map(c => threat(g, c)), pw = i => g.slots[i] ? g.slots[i].dps : 0; const hot = sc.indexOf(Math.max(...sc)); if (sc[hot] <= 0) return null;
  let s = hot; for (let i = 0; i < 2 * C; i++) if (pw(i) > pw(s) * 1.4 && (i >= C || sc[i] < sc[hot] * 0.45)) s = i; return s !== hot ? [s, hot] : null; };
const BOT = {
  가만히: () => null,
  아무렇게나: (g, r) => [Math.floor(r() * 10), Math.floor(r() * 10)],
  앞줄채우기만: g => fill(g),
  합치기만: g => pair(g) || fill(g),
  머리써서: g => { const w = g.boss && g.boss.warn; if (w && g.slots[w.slot]) { const t = [0, 1, 2, 3, 4].find(i => i !== w.slot && Math.abs(i - w.slot) === 1); return [w.slot, t]; } const sc = [0, 1, 2, 3, 4].reduce((s, c) => s + (threat(g, c) > 150 && !g.slots[c] ? 1 : 0), 0); return (sc && (fill(g) ? [fill(g)[0], [0, 1, 2, 3, 4].filter(c => !g.slots[c]).sort((a, b) => threat(g, b) - threat(g, a))[0]] : null)) || cover(g) || pair(g) || fill(g); },
};
for (const [name, fn] of Object.entries(BOT)) {
  let win = 0, t = 0, boss = 0, pw = 0, hp = 0, mg = 0;
  for (let i = 0; i < N; i++) { const g = new Game({ rand: rng(i * 77 + 5), level: LV }), r = rng(i + 999); let think = 0.5, seen = false;
    while (!g.over && g.t < 150) { think -= 1 / 60; if (think <= 0) { think = 0.75; const m = fn(g, r); if (m) g.move(m[0], m[1]); } g.update(1 / 60); g.events.length = 0; if (g.boss && !seen) { seen = true; boss++; pw += g.firepower; } }
    if (g.over === 'win') { win++; hp += g.hp; } t += g.t; mg += g.merges; }
  console.log(`${name}: 승률 ${Math.round(win / N * 100)}%  보스도달 ${Math.round(boss / N * 100)}%  보스때화력 ${Math.round(pw / (boss || 1))}  평균 ${(t / N).toFixed(0)}초  남은체력 ${Math.round(hp / (win || 1))}  합체 ${(mg / N).toFixed(0)}회`);
}
