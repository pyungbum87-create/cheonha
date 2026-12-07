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
const facName = f => { if (!f) return '무주지'; const F = G.facs[f]; if (!F) return '재야'; const r = F.ruler && person(F.ruler); return r ? `${r.n}군` : '옛 세력'; };
const facColor = f => f && G.facs[f] ? G.facs[f].color : '#8f8574';
const facSeal = f => f && G.facs[f] ? G.facs[f].seal : '야';
const FAC_PAL = ['#2f5d9e','#c2412d','#a68a2a','#2f8a6a','#7a3f9a','#6f7d3a','#d27a1e','#3d3550','#b0457a','#4fa3c4','#8a4b22','#5a6a7a','#9aa52a','#c7656a','#1f6f8a','#6b2d2d'];
function colDist(a, b){ const [r1,g1,b1] = hexRgb(a), [r2,g2,b2] = hexRgb(b), rm = (r1+r2)/2; return Math.sqrt((2+rm/256)*(r1-r2)**2 + 4*(g1-g2)**2 + (2+(255-rm)/256)*(b1-b2)**2); }
// 지도에서 세력이 잘 갈리도록: 큰 세력부터 색을 지키고, 이미 쓴 색과 가까우면 팔레트에서 가장 먼 색으로 바꾼다. 깃발 글자(flag)도 겹치지 않게 고른다
function facDistinct(){
  const fs = aliveFacs().filter(f => citiesOf(f.id).length).sort((a, b) => (b.id===G.pfac) - (a.id===G.pfac) || citiesOf(b.id).length - citiesOf(a.id).length), used = [], ch = new Set();
  for (const f of fs){
    if (used.some(c => colDist(c, f.color) < 110)){ const best = FAC_PAL.filter(c => !used.includes(c)).map(c => [c, Math.min(...used.map(u => colDist(u, c)))]).sort((a, b) => b[1] - a[1])[0]; if (best) f.color = best[0]; }
    used.push(f.color);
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
const apMax = () => G.role==='ruler' ? 6 : 4;
const troopCap = () => G.role==='ronin' ? 5000 : 2500 + G.rank*2000 + (G.role==='officer' && G.path==='mu' ? pathLv()*1000 : 0);
const isSworn = id => G.sworn.includes(id);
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
