// 열차 시험판 자동 플레이: 판단이 승률을 바꾸는지 확인.  node _dev/proto_sim.js [판수] [레벨]
const { RULES, Game } = require('../proto/train_core.js');
const N = +process.argv[2] || 200, LV = +process.argv[3] || 1;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const add = (st, p) => { const s = st.map(c => ({ ...c })); s.push({ id: p.id, lv: p.lv }); while (s.length > 1 && s.at(-1).id === s.at(-2).id && s.at(-1).lv === s.at(-2).lv) { s.pop(); s.at(-1).lv++; } if (s.length > RULES.maxCars) s.shift(); return s; };
const worth = s => { const w = s.reduce((a, c) => a + Math.pow(RULES.grow, c.lv - 1), 0); let pot = 0; for (let i = 1; i < s.length; i++) if (s[i].id === s[i - 1].id && s[i].lv < s[i - 1].lv) pot += 0.35 * Math.pow(RULES.grow, s[i].lv - 1); return w + pot; };
const rowsOf = g => { const m = {}; for (const p of g.pickups) if (p.a > 20 && !p.taken) (m[p.row] = m[p.row] || []).push(p); return Object.values(m).sort((a, b) => a[0].a - b[0].a); };
const danger = (g, l, a) => g.foes.filter(z => !z.dead && z.lane === l && z.a > -10 && z.a < a).reduce((s, z) => s + z.bite * (0.35 + 0.65 * z.life) + z.danger, 0);
const avoid = g => { const b = g.boss; if (!b || !b.warn || !b.warn.lanes.includes(g.train.lane)) return null; return [0, 1, 2].filter(l => !b.warn.lanes.includes(l)); };
const BOT = {
  가만히: () => 1,
  아무데나: (g, s) => { const r = rowsOf(g)[0]; const k = r ? r[0].row : -1; if (s.k !== k) { s.k = k; s.l = Math.floor(s.rand() * 3); } return s.l; },
  안전만: g => [0, 1, 2].sort((a, b) => danger(g, a, 330) - danger(g, b, 330) || Math.abs(a - g.train.lane) - Math.abs(b - g.train.lane))[0],
  같은칸만: g => { const r = rowsOf(g)[0]; if (!r) return g.train.lane; const t = g.train.tail; const m = r.find(p => t && p.id === t.id && p.lv === t.lv) || r.find(p => t && p.id === t.id) || r[0]; return m.lane; },
  머리써서: g => {
    const rows = rowsOf(g), st = g.train.cars.map(c => ({ id: c.id, lv: c.lv })), pw = g.train.power, far = rows[0] ? rows[0][0].a : 300;
    let best = g.train.lane, bs = -1e9;
    for (let l = 0; l < 3; l++) {
      const p = rows[0] && rows[0].find(q => q.lane === l), s1 = p ? add(st, p) : st; let v = worth(s1);
      if (rows[1]) v = Math.max(v, ...rows[1].map(q => worth(add(s1, q))));
      const d = Math.max(0, danger(g, l, Math.min(far + 20, 420)) - pw * far / 1500), low = 1 + Math.max(0, 60 - g.hp) / 25;
      const sc = v * 9 - d * low - Math.abs(l - g.train.lane) * 0.5; if (sc > bs) { bs = sc; best = l; }
    }
    return best;
  },
};
for (const [name, fn] of Object.entries(BOT)) {
  let win = 0, t = 0, pw = 0, boss = 0, hp = 0, mv = 0; const by = {};
  for (let i = 0; i < N; i++) {
    const g = new Game({ rand: rng(i * 77 + 5), level: LV }), s = { rand: rng(i + 999) }; let think = 0, seen = false;
    while (!g.over && g.t < 120) {
      think -= 1 / 60;
      if (think <= 0) { think = 0.25; let l = fn(g, s); const f = avoid(g); if (f && name !== '가만히' && s.rand() < 0.75) l = f.includes(l) ? l : f[0]; if (l !== g.train.lane) mv++; g.steer(l); }
      g.update(1 / 60); g.events.length = 0; if (g.boss && !seen) { seen = true; boss++; pw += g.train.power; }
    }
    if (g.over === 'win') { win++; hp += g.hp; } else by[g.lostBy] = (by[g.lostBy] || 0) + 1; t += g.t;
  }
  console.log(`${name}: 승률 ${Math.round(win / N * 100)}%  보스도달 ${Math.round(boss / N * 100)}%  보스때화력 ${Math.round(pw / (boss || 1))}  평균 ${(t / N).toFixed(0)}초  남은체력 ${Math.round(hp / (win || 1))}  선로이동 ${(mv / N).toFixed(0)}회`, JSON.stringify(by));
}
