/* ---------- 실시간 전투와 같은 병사·장수 그림 (2026-12-22 사장님 "일기토 이건 어떻게 해결": 코드로 그린 인형 → 전투 그림) ----------
   battle/anim/<이름>.webp + .json 을 그대로 쓴다. 받는 동안에는 인형 대신 아무것도 그리지 않는다(잠깐 비어 보임).
   병사 m_a*(아군)·m_e*(적군), 장수 = RT.body가 고른 몸 그림. 걸어서 싸운다(말 탄 그림은 장수마다 없어서 뺌). */
const BArt = {
  S: {}, foeCol: null, KIND: { spear:'spear', shield:'shield', bow:'archer', cav:'cav' }, H: { cav: 43 }, PACE: { cav: 1.5 },
  get(n){ let o = BArt.S[n]; if (!o){ o = BArt.S[n] = { im:new Image(), J:null }; o.im.src = 'battle/anim/' + n + '.webp'; fetch('battle/anim/' + n + '.json').then(r => r.ok ? r.json() : null).then(j => { o.J = j; }).catch(() => { delete BArt.S[n]; }); } return o.J && o.im.complete && o.im.naturalWidth ? o : null; },
  warm(list){ for (const n of list || ['m_aspear', 'm_ashield', 'm_aarcher', 'm_acav', 'm_espear', 'm_eshield', 'm_earcher', 'm_ecav']) BArt.get(n); },
  scene(A){ BArt.foeCol = A.foeCol; BArt.myCol = A.myCol; BArt.warm(); },
  /** 걷기 칸 가운데 두 발이 모인(폭이 좁은) 칸 = 서 있는 모습 */
  still(m){ if (m.st===undefined){ let b = 0; m.f.forEach((r, i) => { if (r[2] < m.f[b][2]) b = i; }); m.st = b; } return m.st; },
  /** 한 칸 그리기: h = 선 키(화면 단위) */
  cell(c, o, nm, k, x, y, h, flip, al){ const m = o.J[nm]; if (!m) return false; const f = m.f[Math.max(0, Math.min(m.n - 1, k|0))], s = h/m.b; c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); if (al != null && al < 1) c.globalAlpha *= Math.max(0, al); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(o.im, f[0], f[1], f[2], f[3], -m.ax*s, -m.ay*s, f[2]*s, f[3]*s); c.restore(); return true; },
  fig(type, col, pose){ const k = BArt.KIND[type]; return k && BArt.foeCol ? { __ba:1, k, col, pose } : null; },
  /* 자세 → 동작 칸. 자리(x·y)마다 박자를 어긋나게 */
  pick(o, n, k, pose, ph){
    const J = o.J, now = performance.now()/1000 + ph, w = nm => [nm, Math.floor(((now*(BArt.PACE[k] || 1.15)) % 1)*J[nm].n)], bow = !!J[n + '_draw>' + n + '_loose'], wE = n + '_wE';
    const st = d => J['s' + d] ? ['s' + d, 0] : ['w' + d, BArt.still(J['w' + d])], hit = d => { const p = (now*.95) % 1; if (d && J['a' + d]) return p < .4 ? ['a' + d, 0] : p < .6 ? ['a' + d, 1] : p < .8 ? ['a' + d, 2] : st(d);
      if (bow) return p < .6 ? [wE + '>' + n + '_draw', p/.6*6] : [n + '_draw>' + n + '_loose', (p - .6)/.4*6]; const a = J[wE + '>' + n + '_atk'].n; return [wE + '>' + n + '_atk', p < .35 ? p/.35*a : p < .6 ? a - 1 : (1 - p)/.4*a]; };
    return ({ run:() => w('wE'), a:() => w('wE'), b:() => w('wE'), climb:() => w('wN'), charge:() => hit(''), S:() => w('wS'), Sidle:() => st('S'), Satk:() => hit('S'), N:() => st('N'), Natk:() => hit('N') }[pose] || (() => st('E')))(); },
  blit(c, s, x, y, sc, flip, al){ const n = 'm_' + (s.col===BArt.foeCol && s.col!==BArt.myCol || (s.col===BArt.foeCol && flip) || s.foe ? 'e' : 'a') + s.k, o = BArt.get(n); if (!o) return; const h = (BArt.H[s.k] || 31)*sc, ph = (x*.137 + y*.311) % 7;
    c.save(); c.fillStyle = 'rgba(20,14,8,.3)'; c.beginPath(); c.ellipse(x, y, h*.24, h*.06, 0, 0, TWO_PI); c.fill(); c.restore();
    const [nm, k] = BArt.pick(o, n, s.k, s.pose, ph); BArt.cell(c, o, nm, k, x, y, h, flip, al); },
  /** 쓰러짐: k 0~1. 그렸으면 true (못 그리면 예전처럼 돌려서 눕힘) */
  fall(c, type, foe, x, y, sc, flip, k, al){ const K = BArt.KIND[type], n = 'm_' + (foe ? 'e' : 'a') + K, o = BArt.get(n); if (!o) return !!BArt.foeCol; const nm = n + '_wE>' + n + '_down', m = o.J[nm]; if (!m) return false; return BArt.cell(c, o, nm, cl01(k)*(m.n - 1) + .5, x, y, (BArt.H[K] || 31)*sc, flip, al); },
  /** 장수: act = { c:'idle'|'walk'|'atk'|'back'|'sp'|'hurt'|'win'|'down', p } */
  gen(c, id, x, y, h, flip, act, t){
    const o = BArt.get(id); if (!o) return false; const J = o.J; if (J.idle.b < 100) h *= 1.12; /* 키를 무기 끝까지 잰 옛 그림은 조금 키워 맞춘다 */ const seq = (list, p) => { for (const s of list) for (const nm of [id + '>' + id + s]) if (J[nm]) return [nm, cl01(p)*(J[nm].n - .01)]; return null; };
    const back = (list, p) => { for (const s of list) { const nm = id + s + '>' + id; if (J[nm]) return [nm, cl01(p)*(J[nm].n - .01)]; } return null; }, idle = ['idle', ((t*.5) % 1)*J.idle.n], p = act.p || 0;
    const r = { idle:() => idle, walk:() => ['wE', (((p % 1) + 1) % 1)*J.wE.n], atk:() => seq(['_atk'], p), back:() => back(['_atk'], p), sp:() => seq(['_sweep', '_strike', '_slam', '_atk'], p), spback:() => back(['_sweep', '_strike', '_slam', '_atk'], p), hurt:() => seq(['_hurt', '_down'], J[id + '>' + id + '_hurt'] ? p : p*.3), win:() => seq(['_command', '_taunt', '_cheer'], p), down:() => seq(['_down'], p) }[act.c];
    const [nm, k] = (r && r()) || idle; c.save(); c.fillStyle = 'rgba(20,14,8,.34)'; c.beginPath(); c.ellipse(x, y, h*.3, h*.07, 0, 0, TWO_PI); c.fill(); c.restore(); return BArt.cell(c, o, nm, k, x, y, h, flip); }
};
