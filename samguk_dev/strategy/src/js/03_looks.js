/* =====================================================================
   LOOKS
   ===================================================================== */
const DEFAULT_LOOK = { skin:'b', hat:'helmet', hc:'#6a6a6a', beard:'stub', bc:'', eye:'round', extra:'' };
/** 놀이 도중 새로 만드는 실존 인물(부족 우두머리·군주의 혈육)의 얼굴: 전용 그림이 있으면 그것, 없으면 수묵 얼굴 */
const INK_OWN = new Set('k_caofang k_gongsunfan k_hemiao k_hexian k_lili k_liuxun k_macheng k_shihui k_shiyi k_sunliang k_taoshang k_taoying k_yuanyao k_zhangfang k_zhangfu k_zhangquan tb_agui tb_beigong tb_feizhan tb_gaoding tb_huchuquan tb_louban tb_midang tb_panlin tb_qiuliju tb_qubei tb_tadun tb_yufuluo tb_zulang'.split(' '));
const inkFace = id => ({ img: INK_OWN.has(id) ? id : 'face' + String(1 + hashStr(id)%12).padStart(2, '0'), skin:'a', hat:'none', hc:'', beard:'none', bc:'', eye:'calm', extra:'' });
function lookOf(p){
  if (p.fam && !(p.look && p.look.img)) return KidFace.look(p) || p.look;
  if (p.look) return p.look;
  if (PORTRAITS.includes(p.id)) return { img:p.id, skin:'a', hat:'none', hc:'', beard:'none', bc:'', eye:'calm', extra:'' };
  // 그림 초상화가 없는 장수는 수묵 얼굴 16장 가운데 하나를 쓴다 (만화풍 얼굴이 섞이지 않게)
  if (NAMED_IDS.has(p.id) && !(typeof G!=='undefined' && G && p.id===G.pid && G.reg)){ const f = p.female || FEMALE.includes(p.id), h = hashStr(p.id + p.n); return { img: 'face' + String(f ? 13 + h%4 : 1 + h%12).padStart(2,'0'), skin:'a', hat:'none', hc:'', beard:'none', bc:'', eye:'calm', extra:'' }; }
  const r = seeded(hashStr(p.id + p.n)), mil = (p.m||50)+(p.l||50) >= (p.i||50)+(p.c||50);
  return { skin:'abde'[Math.floor(r()*4)], hat: mil ? (r()<.8 ? 'helmet' : 'band') : (r()<.75 ? 'cap' : 'scholar'),
    hc:['#555555','#666666','#7a6a5a','#6a7a8a','#8a7a6a','#4a5560'][Math.floor(r()*6)], beard:['none','stub','mustache','goatee','full'][Math.floor(r()*5)], bc:'', eye:['sharp','calm','round'][Math.floor(r()*3)], extra:'' };
}
/* 말 탄 장수의 생김새: 초상화 자료(쓰개·수염·피부)와 병기·상징 색에서 만든다 */
const CAPE_SIG = { guanyu:'#2f6b3a', guanping:'#2f6b3a', guanxing:'#2f6b3a', zhangfei:'#2b2b2b', zhaoyun:'#e9e6df', machao:'#eeeeee', madai:'#e0e0e0', lvbu:'#a3322a', cao:'#2f3b66', liubei:'#b8952f', sunjian:'#a8382a', sunce:'#b8452a', sunquan:'#8a2a2a', dianwei:'#5a2a20', xuchu:'#4a3a2a', gongsunzan:'#e9e6df', huangzhong:'#8a6a3a', ganning:'#a8862b', taishici:'#5a6a2a', dongzhuo:'#4a1a1a', yuanshao:'#b8952f', menghuo:'#6a3a1a' };
const HORSE_SIG = { lvbu:'#9e2a1f', guanyu:'#9e2a1f', zhaoyun:'#ece8de', gongsunzan:'#ece8de', machao:'#ece8de', zhangfei:'#1d1916', liubei:'#e6dfd0', cao:'#3b2a22', xiahoudun:'#2c2420', sunce:'#8a5a32' };
const RWPN = { do:'blade', mo:'spear', geuk:'halberd', geom:'sword', gung:'bow', pyeon:'mace' };
function riderOf(p){
  if (!p) return null;
  let L = p.look || null;
  if (!L && LOOK[p.id]){ const a = LOOK[p.id].split(','); L = { skin:a[0], hat:a[1], hc:a[2], beard:a[3], bc:a[4], eye:a[5], extra:a.slice(6).join(',') }; }
  if (!L || L.img) L = lookOf(Object.assign({}, p, { id: p.id + '#r' }));
  const h = hashStr(p.id || p.n || 'x'), ex = L.extra || '';
  const wt = p.wtype || 'geom';
  return { skin: L.skin || 'a', hat: L.hat || 'helmet', hc: L.hc || '#555555', beard: p.female ? 'none' : (L.beard || 'none'), bc: L.bc || '', extra: ex,
    fat: /fat/.test(ex), cape: CAPE_SIG[p.id] || null, horse: HORSE_SIG[p.id] || ['#6a4326','#d9d3c4','#2c2420','#8a5a32','#4a3020','#b08050'][(h>>3)%6],
    weapon: p.id==='zhangfei' ? 'snake' : (RWPN[wt] || 'spear') };
}
function kidLook(k){
  const P = lookOf(me()), r = seeded(hashStr(k.id + k.n));
  return { skin: P.skin==='c' ? 'b' : (r()<.7 ? P.skin : 'abde'[Math.floor(r()*4)]), hat: r()<.55 ? (P.hat==='crown' ? 'cap' : P.hat) : (r()<.5 ? 'helmet' : 'cap'), hc: r()<.6 ? P.hc : '#666666',
    beard: ['none','stub','mustache','goatee','full'][Math.floor(r()*5)], bc:'', eye: r()<.6 ? (P.eye==='closed' ? 'sharp' : P.eye) : ['sharp','calm','round'][Math.floor(r()*3)], extra:'' };
}
/* 자식 초상 (2026-12-27): 아이 얼굴 kid01~24, 어른 얼굴 ya01~24 (1~7·13~18 아들, 8~12·19~24 딸, 같은 번호 = 같은 사람).
   그림 파일이 있으면 쓰고, 어른 그림이 없으면 기존 얼굴 16장, 아이 그림이 없으면 붓 그림을 쓴다. 형제끼리 겹치지 않게 나눈다 */
class KidFace {
  static BOYS = [1,2,3,4,5,6,7,13,14,15,16,17,18]; static GIRLS = [8,9,10,11,12,19,20,21,22,23,24];
  static no(k, girl){
    if (k.fc) return k.fc; const L = girl ? KidFace.GIRLS : KidFace.BOYS, used = new Set(typeof G!=='undefined' && G ? [...(G.kids||[]), ...Object.values(G.people).filter(p => p.fam)].map(x => x!==k && x.fc) : []), free = L.filter(n => !used.has(n)), from = free.length ? free : L;
    return k.fc = from[hashStr((k.id||'') + (k.n||''))%from.length];
  }
  static img(n, girl, age){ const z = String(n).padStart(2, '0'), a = age < 15 ? ['kid' + z] : ['ya' + z, 'face' + String(girl ? 13 + n%4 : 1 + (n*5)%12).padStart(2, '0')]; return a.find(x => PORTRAITS.includes(x)) || null; }
  static mk(img){ return img ? { img, skin:'a', hat:'none', hc:'', beard:'none', bc:'', eye:'calm', extra:'' } : null; }
  static look(p){ const k = !p.fc && typeof G!=='undefined' && G && (G.kids||[]).find(x => x.pid===p.id); if (k) p.fc = KidFace.no(k, k.sex==='여'); return KidFace.mk(KidFace.img(KidFace.no(p, !!p.female), !!p.female, ageOf(p))); }
  static of(k){ const g = k.sex==='여'; return KidFace.mk(KidFace.img(KidFace.no(k, g), g, G.year - k.born)); }
}
/* 아내 초상: 그림 초상(여성 얼굴 4종) 중 다른 아내와 겹치지 않게. 예전 붓 그림 얼굴도 여기서 바꾼다 */
function spLook(sp){
  if (sp.look && sp.look.img) return sp.look;
  const used = new Set(spList().filter(x => x!==sp && x.look && x.look.img).map(x => x.look.img)), all = ['face13','face14','face15','face16'];
  const free = all.filter(f => !used.has(f)), img = (free.length ? free : all)[hashStr(sp.id + sp.n) % (free.length || all.length)];
  sp.look = { img, skin:'a', hat:'none', hc:'', beard:'none', bc:'', eye:'calm', extra:'' }; return sp.look;
}
function spouseLook(){ return { skin: Math.random()<.5 ? 'e' : 'a', hat:'none', hc:'', beard:'none', bc:'', eye:'calm', extra:'' }; }
const PT_CACHE = new Map();
function ptSvg(L, age, female, col){
  const key = [L.skin,L.hat,L.hc,L.beard,L.bc,L.eye,L.extra,age,female?1:0,col].join('|');
  let s = PT_CACHE.get(key);
  if (!s){ s = inkSvg(L, age, female, col); if (PT_CACHE.size > 500) PT_CACHE.clear(); PT_CACHE.set(key, s); }
  return s;
}
function ptHTML(L, age, female, col, size, cls){ if (L && L.img) return `<span class="pt ${cls||''}" style="width:${size}px;height:${size}px"><img loading="lazy" decoding="async" src="portraits/${L.img}.webp" alt="" style="width:100%;height:100%;object-fit:cover;display:block"></span>`; return `<span class="pt ${cls||''}" style="width:${size}px;height:${size}px">${ptSvg(L, age, female, col)}</span>`; }

