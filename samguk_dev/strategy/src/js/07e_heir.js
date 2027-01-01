/* =====================================================================
   2027-01-01 후계: 피가 먼저 (사장님: "강제적으로 자식이나 혈연한테 최대한 물려주는 방향으로 어느 군주든")
   순서: ① 자식·형제·조카(KIN, 정사의 친족) ② 정사의 유언·동맹 후계(HEIRS, 죽은 사람은 건너뛰고 그다음) ③ 의형제 ④ 오래 섬긴 부하 가운데 나은 사람.
   어린 자식도 다섯 살이면 물려받는다. 자료에 없던 친족은 정사에 이름이 있는 사람만 그때 만들어 넣는다(KIN_NEW, 출생 연도·능력은 추정).
   ===================================================================== */
const KIN = {
  zhangjiao:['zhangliang_hj', 'zhangbao_hj'], zhangliang_hj:['zhangbao_hj', 'zhangjiao'], zhangbao_hj:['zhangliang_hj', 'zhangjiao'], zhangyan:['k_zhangfang'],
  hejin:['k_hemiao', 'k_hexian', 'heyan'], dongzhuo:['dongmin'], lijue:['k_lili'], zhangji:['zhangxiu'], zhangxiu:['k_zhangquan'],
  yuanshao:['yuanshang', 'yuantan', 'yuanxi'], yuanshang:['yuanxi', 'yuantan'], yuantan:['yuanshang', 'yuanxi'], yuanxi:['yuanshang', 'yuantan'], yuanshu:['k_yuanyao'],
  gongsunzan:['gongsunxu', 'gongsunyue', 'k_gongsunfan'], gongsunxu:['gongsunyue', 'k_gongsunfan'], gongsundu:['gongsunkang', 'gongsungong'], gongsunkang:['gongsunyuan', 'gongsungong'], gongsungong:['gongsunyuan'], gongsunyuan:['gongsungong'],
  taoqian:['k_taoshang', 'k_taoying'], k_taoshang:['k_taoying'], liuyu:['liuyu_son'], liuyao:['liuji_wu'], lvbu:['lvbudaughter'], yanbaihu:['yanyu'], zhangmiao:['zhangchao'], wanglang:['wangsu'],
  cao:['caoang', 'caopi', 'caozhang', 'caozhi', 'caoren', 'caohong'], caoang:['caopi', 'caozhang', 'caozhi'], caopi:['caorui', 'caozhang', 'caozhi', 'caozhen'], caorui:['k_caofang', 'caozhi', 'caoshuang'], k_caofang:['caoshuang', 'caoxi'],
  sunjian:['sunce', 'sunquan', 'sunyi', 'sunben', 'sunjing'], sunce:['sunquan', 'sunyi', 'sunben', 'sunjing'], sunquan:['sundeng', 'sunhe_wu', 'k_sunliang', 'sunhuan', 'sunyu_wu', 'sunshao_wu'], sundeng:['sunhe_wu', 'k_sunliang'], sunhe_wu:['k_sunliang'],
  liubei:['liushan', 'liufeng', 'liuchen'], liushan:['liuchen', 'liufeng'], liubiao:['liucong', 'liuqi'], liucong:['liuqi'], liuqi:['liucong'], liuyan:['liufan', 'liuzhang'], liufan:['liuzhang'], liuzhang:['k_liuxun'],
  zhanglu:['k_zhangfu', 'zhangwei'], zhangwei:['k_zhangfu'], mateng:['machao', 'maxiu', 'matie', 'madai'], machao:['k_macheng', 'maxiu', 'matie', 'madai'], shixie:['k_shihui', 'k_shiyi'],
  simayi:['simashi', 'simazhao', 'simafu'], simashi:['simazhao'], guanyu:['guanping', 'guanxing'], zhangfei:['zhangbao']
};
/* id: [이름, 출생, 사망, 무, 지, 통, 매, 관계] */
const KIN_NEW = {
  k_zhangfang:['장방', 190, 250, 55, 50, 60, 58, '아들'], k_hemiao:['하묘', 145, 189, 45, 35, 48, 42, '아우'], k_hexian:['하함', 165, 200, 30, 48, 35, 50, '아들'], k_lili:['이리', 168, 200, 66, 30, 56, 32, '조카'],
  k_zhangquan:['장천', 188, 219, 55, 48, 56, 52, '아들'], k_yuanyao:['원요', 178, 230, 42, 48, 45, 50, '아들'], k_gongsunfan:['공손범', 160, 199, 62, 48, 60, 50, '사촌 아우'], k_taoshang:['도상', 160, 220, 32, 48, 38, 58, '맏아들'], k_taoying:['도응', 164, 222, 30, 50, 36, 56, '둘째 아들'],
  k_caofang:['조방', 232, 274, 25, 42, 30, 45, '양자'], k_sunliang:['손량', 243, 260, 28, 62, 35, 55, '아들'], k_liuxun:['유순', 190, 245, 62, 52, 62, 58, '아들'], k_zhangfu:['장부', 192, 250, 45, 52, 50, 58, '아들'], k_macheng:['마승', 210, 260, 65, 45, 58, 52, '아들'],
  k_shihui:['사휘', 180, 227, 50, 48, 50, 48, '아들'], k_shiyi:['사일', 145, 228, 35, 58, 42, 60, '아우']
};
/** 군주가 바뀐 뒤 또 비면 그다음 */
const WILL = { dongmin:'lijue', k_lili:'guosi', k_hemiao:'huangfusong', k_hexian:'huangfusong', gongsunyue:'gongsunxu' };
const willOf = id => HEIRS[id] || WILL[id];
const sealOf = r => SEALS[surnameOf(r.n)] || surnameOf(r.n)[0];
class Heir {
  /** 그 사람의 친족 차례: KIN 표 → 자료의 자식(PARENT) → 같은 부모의 형제 */
  static kin(id){ const dad = PARENT[id], L = [...(KIN[id] || []), ...Object.keys(PARENT).filter(c => PARENT[c]===id), ...Object.keys(PARENT).filter(c => dad && PARENT[c]===dad && c!==id)]; return [...new Set(L)]; }
  /** 아직 없는 친족은 만든다 */
  static get(id){ const p = person(id), k = KIN_NEW[id]; if (p || !k) return p; if (G.year > k[2] || G.year - k[1] < 5) return null;
    const q = G.people[id] = { ...PeopleFill.make([id, ...k.slice(0, 7), 'a', '', k[1] + 15], 'free', G.city, G.year), active:false, look:inkFace(id) }; if (G.bond) G.bond[id] = 0; return q; }
  static ok(p, fid){ if (!p || !p.alive || p.court || G.year - p.b < 5 || p.cell || aliveFacs().some(f => f.ruler===p.id)) return false; if (p.id===G.pid) return G.pfac===fid && G.role!=='ruler'; return !(HistoryDirector.pRuled(p.fac) && p.fac!==fid); }
  static first(ids, fid){ for (const id of ids){ const p = Heir.get(id); if (Heir.ok(p, fid)) return p; } return null; }
  /** 정사의 후계를 따라가되 죽은 사람은 건너뛴다 */
  static will(id, fid){ const seen = new Set(); for (let h = willOf(id); h && !seen.has(h); h = willOf(h)){ seen.add(h); const p = person(h); if (p && p.active && Heir.ok(p, fid)) return p; if (h===G.pid && p && p.alive) return p; } return null; }
  static sworn(id, fid){ return BONDS.filter(b => b[3] && (b[0]===id || b[1]===id)).map(b => person(b[0]===id ? b[1] : b[0])).find(p => p && active(p) && p.fac===fid && Heir.ok(p, fid)) || null; }
  static vet(id, fid){ const old = person(id), L = npcs().filter(p => p.fac===fid && active(p)); if (G.pid && G.pfac===fid && G.role==='officer') L.push(me());
    const score = p => p.m + p.i + p.l + p.c + (PEOPLE_DEF.some(r => r[0]===p.id) && Destiny.line(p.id).some(x => x[1]===fid) ? 90 : 0) + Math.max(0, relOf2(p.id, id)) + (p.id===G.pid ? (G.rank||0)*15 : 0) - (Destiny.elsewhere(p, fid) + YellowTurban.refuses(p, fid))*1000;
    return L.sort((a, b) => score(b) - score(a))[0] || null; }
  /** {p, why} 또는 null */
  static pick(fid, id){ const a = Heir.first(id==='taoqian' ? [] : Heir.kin(id), fid); if (a) return { p:a, why:Heir.word(id, a.id) }; const w = Heir.will(id, fid); if (w) return { p:w, why:'뜻을 이은' }; const t = Heir.first(Heir.kin(id), fid); if (t) return { p:t, why:Heir.word(id, t.id) };
    const s = Heir.sworn(id, fid); if (s) return { p:s, why:'의형제' }; const v = Heir.vet(id, fid); return v ? { p:v, why:'' } : null; }
  static word(old, id){ const k = KIN_NEW[id]; if (k) return k[7]; const a = person(old), b = person(id); return PARENT[id]===old ? (b.female ? '딸' : '아들') : id==='lvbudaughter' ? '딸' : PARENT[id] && PARENT[id]===PARENT[old] ? '형제' : Math.abs(a.b - b.b) < 16 ? '아우' : '혈육'; }
  /** 군주 자리에 앉힌다: 이름·인장·깃발 글자를 한꺼번에 바꾼다 (깃발만 옛 글자로 남던 문제) */
  static crown(fid, p){ const F = fac(fid), cap = capitalOf(fid); p.active = true; p.fac = fid; if (cap && !p.army && p.id!==G.pid) p.city = cap; p.loy = 100; F.ruler = p.id; if (!F.tribe){ F.seal = sealOf(p); F.flag = null; } }
}
