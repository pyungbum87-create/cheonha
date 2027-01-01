/* =====================================================================
   ENGINE
   ===================================================================== */
/** 내 체력(G.hp, 0~100)은 이 한 곳으로만 바꾼다 (2026-12-07 정리: 흩어진 `G.hp = clamp(G.hp ± …)` 19곳 → PlayerHP.add) */
const PlayerHP = { add(v){ G.hp = clamp(G.hp + v); return G.hp; } };
let G = null;
const person = id => G.people[id];
const me = () => G.people[G.pid];
const city = id => G.cities[id];
const fac = id => G.facs[id];
const allCities = () => Object.values(G.cities);
const citiesOf = f => allCities().filter(c => c.owner===f);
const aliveFacs = () => Object.values(G.facs).filter(f => f.alive);
const facName = f => { if (!f) return '무주지'; const F = G.facs[f]; if (!F) return '재야'; const dn = Dynasty.named(f); if (dn) return dn; if (F.nm) return F.nm; const r = F.ruler && person(F.ruler); return r ? `${r.n}군` : '옛 세력'; };
const facColor = f => f && G.facs[f] ? G.facs[f].color : '#8f8574';
const facSeal = f => f && G.facs[f] ? G.facs[f].seal : '야';
/* 2026-12-14 세력 색: 서로 확실히 갈리는 14색(위 파랑·촉 초록·오 빨강 + 금·주황·청록·자홍·연두·보라·하늘·갈색·분홍·남색·올리브) */
const FAC_PAL = ["#2f5d9e","#2f8a57","#c2412d","#e0b020","#e8731c","#18a8b0","#c8388a","#9cc22a","#7d3fb0","#78c4f0","#8a5426","#f09aa8","#1f2a6e","#5b6b1a"];
/* 팔레트가 모자랄 때(세력 15개 넘음): 색상환 24칸 × 밝기 2단을 후보로 */
let FAC_EX = null;
const FAC_EXTRA = () => FAC_EX || (FAC_EX = [...Array(48)].map((_, k) => { const h = (k % 24) * 15, l = k < 24 ? .42 : .62, a = .55 * Math.min(l, 1 - l), f = n => { const q = (n + h / 30) % 12, v = l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)); return Math.round(v * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }));
function colDist(a, b){ const [r1,g1,b1] = hexRgb(a), [r2,g2,b2] = hexRgb(b), rm = (r1+r2)/2; return Math.sqrt((2+rm/256)*(r1-r2)**2 + 4*(g1-g2)**2 + (2+(255-rm)/256)*(b1-b2)**2); }
// 지도에서 세력이 잘 갈리도록: 큰 세력부터 색을 지키고, 이미 쓴 색과 가까우면 팔레트에서 가장 먼 색으로 바꾼다. 깃발 글자(flag)도 겹치지 않게 고른다
function facDistinct(){
  const BIG3 = { wei:3, shu:2, wu:1 }; // 위·촉·오는 익숙한 색을 먼저 지킴
  const fs = aliveFacs().filter(f => citiesOf(f.id).length).sort((a, b) => (b.cset||0) - (a.cset||0) || (b.id===G.pfac) - (a.id===G.pfac) || (BIG3[b.id]||0) - (BIG3[a.id]||0) || citiesOf(b.id).length - citiesOf(a.id).length), used = [], ch = new Set();
  // 2026-12-14 이웃한 세력끼리는 더 멀리 떨어진 색을: 이웃이면 거리 160, 아니면 90 넘게. 모자라면 '이웃은 거리 ×0.6'으로 쳐서 가장 먼 색
  const nb = {}; for (const c of allCities()) if (c.owner) for (const a of c.adj){ const o = city(a).owner; if (o && o!==c.owner) (nb[c.owner] = nb[c.owner] || new Set()).add(o); }
  const own = [];
  for (const f of fs){
    if (!f.cset){ // 한 번 정한 색은 세력이 살아 있는 동안 바꾸지 않는다(예전에는 땅이 바뀔 때마다 다시 골라 색이 왔다 갔다 했다)
      if (!f.base) f.base = f.color;
      f.color = f.base; const N = nb[f.id] || new Set(), score = c => Math.min(1e9, ...own.map(([u, id]) => colDist(u, c) * (N.has(id) ? .6 : 1)));
      if (own.some(([u, id]) => colDist(u, f.color) < (N.has(id) && !BIG3[f.id] ? 160 : 90))){ const pool = FAC_PAL.concat(FAC_EXTRA()).filter(c => !used.includes(c)), best = pool.map(c => [c, score(c)]).sort((x, y) => y[1] - x[1])[0]; if (best) f.color = best[0]; }
      f.cset = 1;
    }
    own.push([f.color, f.id]);
    used.push(f.color);
    if (!f.tribe && person(f.ruler)) f.seal = sealOf(person(f.ruler));   /* 깃발 글자는 늘 지금 군주의 성 */
    const r = person(f.ruler), cp = capitalOf(f.id) && city(capitalOf(f.id)), cand = [f.seal].concat(r ? [...r.n].reverse() : [], cp ? [...cp.n] : []).filter(Boolean); f.flag = f.flag && cand.includes(f.flag) && !ch.has(f.flag) ? f.flag : cand.find(c => !ch.has(c)) || f.seal; ch.add(f.flag);
  }
}
const facFlag = f => f && G.facs[f] ? (G.facs[f].flag || G.facs[f].seal) : '';
const allied = (a,b) => !!(a && b && G.facs[a] && (G.facs[a].ally[b]||0) > 0);
const hostile = (a,b) => !!(b && a!==b && !allied(a,b));
const ageOf = p => G.year - p.b;
const active = p => p && p.alive && p.active && !p.cell;
const npcs = () => Object.values(G.people).filter(p => active(p) && p.id!==G.pid);
const peopleIn = (cid, f) => npcs().filter(p => p.city===cid && !p.army && (f===undefined || p.fac===f));
const bestGen = (cid, f) => peopleIn(cid, f).sort((a,b) => (b.m+b.l)-(a.m+a.l))[0];
const bond = id => G.bond[id] ?? 0;
const addBond = (id, v) => { G.bond[id] = clamp(bond(id)+v, -100, 100); };
const apMax = () => G.role==='ruler' ? 6 + Dynasty.ap() : 4;
const troopCap = () => G.role==='ronin' ? Militia.cap() : 2500 + Math.round(G.rank*2000/100)*100 + (G.role==='officer' && G.path==='mu' ? pathLv()*1000 : 0);
const isMyWife = id => { const p = person(id); return !!p && !!p.wed && p.wed===G.pid; };
const isSworn = id => G.sworn.includes(id) && !isMyWife(id); // 부부는 의형제로 치지 않는다
const lordName = () => G.pfac && fac(G.pfac) && person(fac(G.pfac).ruler) ? person(fac(G.pfac).ruler).n : '';
const mates = () => G.pfac ? npcs().filter(p => p.fac===G.pfac) : peopleIn(G.city);
const armies = () => G.armies;
const armiesOf = f => G.armies.filter(a => a.fac===f);
const armyById = id => G.armies.find(a => a.id===id);
const totalTroops = f => citiesOf(f).reduce((a,c) => a+c.troops, 0) + armiesOf(f).reduce((a,x) => a+x.troops, 0);
const growth = a => clamp((a-3)/14, .15, 1);
const kidStat = (k, s) => Math.min(100, Math.round(k.st[s]*growth(G.year-k.born)) + (lg('hy') >= 4 ? 4 : 0));
const mi = () => G.year*12 + G.month;
const dateStr = () => `${G.year}년 ${G.month}월`;
/* 성벽 보수: 한 번에 최고치의 1/3(포위 중이면 절반 효과), 금 = 올리는 양 × 5 */
const wallGain = c => Math.max(1, Math.min(maxWall(c) - c.wall, Math.round(maxWall(c)/3*(besieged(c.id) ? .5 : 1))));
const wallCost = c => Math.max(30, wallGain(c)*5);
const maxWall = c => 30 + c.dev*5 + ({ pass:30, mountain:15, river:5 }[TERRAIN[c.id]] || 0) + (c.bld && c.bld.gwan ? 40 : 0);
