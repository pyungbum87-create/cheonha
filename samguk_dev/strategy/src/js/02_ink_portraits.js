/* =====================================================================
   INK PORTRAITS (수묵 판화풍 초상화, 코드로 그림)
   ===================================================================== */
const INK = '#26201c';
const PAPER = '#efe5cf';
const SKIN = { a:'#e7c39c', b:'#d6a77d', c:'#b4432f', d:'#bf8c63', e:'#eed0ae' };
const LOOK = {
  cao:'a,cap,#2b2b2b,goatee,,sharp,', liubei:'a,cap,#c9a227,goatee,,calm,ears', guanyu:'c,band,#3d7a52,long,,closed,thick', zhangfei:'d,helmet,#4a4a4a,wild,,round,thick',
  zhaoyun:'e,helmet,#c9ced6,none,,sharp,plumeW', zhugeliang:'e,scholar,#e9e4d4,mustache,,calm,fan', machao:'e,helmet,#c9ced6,none,,sharp,plumeW',
  huangzhong:'b,helmet,#8a6a3a,long,#e8e8e8,sharp,', weiyan:'d,helmet,#6b4a3a,full,,sharp,thick', pangtong:'d,scholar,#8a7a5a,stub,,round,', fazheng:'a,cap,#2b2b2b,goatee,,sharp,',
  jiangwei:'a,helmet,#7a8a9a,mustache,,sharp,', liushan:'e,crown,#c9a227,none,,round,', xiahoudun:'b,helmet,#555555,full,,sharp,patch', xiahouyuan:'b,helmet,#666666,mustache,,sharp,',
  zhangliao:'a,helmet,#7a7a8a,goatee,,sharp,', xuchu:'d,topknot,#2a2422,stub,,round,fat', dianwei:'d,band,#9a3326,wild,,round,fat', xuhuang:'b,helmet,#5a6a7a,full,,sharp,',
  zhanghe:'a,helmet,#6a7a8a,mustache,,sharp,', guojia:'e,scholar,#d8d2c0,none,,calm,', xunyu:'e,cap,#2b2b2b,goatee,,calm,', simayi:'a,cap,#2b2b2b,goatee,,sharp,',
  caopi:'a,crown,#c9a227,mustache,,sharp,', caorui:'e,crown,#c9a227,none,,calm,', caoren:'b,helmet,#555555,full,,sharp,',
  sunjian:'b,band,#a8382a,full,,sharp,', sunce:'a,helmet,#b8862b,stub,,sharp,plumeR', sunquan:'a,crown,#c9a227,goatee,#6b3550,sharp,eyeG',
  zhouyu:'e,cap,#2b2b2b,none,,calm,', ganning:'b,band,#c9a227,stub,,sharp,bells', taishici:'b,helmet,#666666,mustache,,sharp,', chengpu:'b,helmet,#666666,full,#bdbdbd,sharp,',
  huanggai:'b,helmet,#7a5a3a,full,#cfcfcf,sharp,', zhoutai:'d,band,#444444,stub,,round,scar', lingtong:'a,helmet,#8a8a9a,none,,sharp,', lusu:'a,cap,#2b2b2b,goatee,,calm,',
  lumeng:'b,helmet,#6a5a4a,mustache,,sharp,', luxun:'e,cap,#2b2b2b,none,,calm,', hantang:'b,helmet,#666666,full,,sharp,',
  dongzhuo:'a,crown,#c9a227,full,,round,fat', lvbu:'a,helmet,#b8862b,none,,sharp,pheasant', huaxiong:'d,helmet,#444444,wild,,round,thick', gaoshun:'b,helmet,#555555,mustache,,sharp,',
  lijue:'d,helmet,#555555,full,,round,', jiaxu:'a,cap,#2b2b2b,goatee,,sharp,', yuanshao:'a,cap,#c9a227,goatee,,calm,', yuanshu:'a,crown,#c9a227,mustache,,sharp,',
  gongsunzan:'a,helmet,#d9dde2,mustache,,sharp,plumeW', taoqian:'a,cap,#2b2b2b,long,#e8e8e8,calm,', liubiao:'a,cap,#2b2b2b,long,#bdbdbd,calm,', liuyan:'a,cap,#2b2b2b,long,#e8e8e8,calm,',
  liuzhang:'a,cap,#2b2b2b,mustache,,round,', zhanglu:'a,scholar,#c9b27a,goatee,,calm,', mateng:'b,helmet,#8a7a6a,full,,sharp,fur', hansui:'b,helmet,#7a6a5a,full,#bdbdbd,sharp,',
  pangde:'d,helmet,#555555,full,,sharp,', yanliang:'d,helmet,#555555,wild,,round,', wenchou:'d,helmet,#666666,full,,round,', jushou:'a,cap,#2b2b2b,goatee,,calm,',
  jiling:'b,helmet,#666666,full,,sharp,', wenpin:'b,helmet,#666666,mustache,,sharp,', caimao:'a,cap,#2b2b2b,mustache,,sharp,', zhangren:'b,helmet,#666666,mustache,,sharp,',
  yanyan:'b,helmet,#666666,long,#e8e8e8,sharp,', yangang:'d,helmet,#555555,stub,,round,',
  madai:'e,helmet,#c9ced6,mustache,,sharp,', guanping:'a,band,#3d7a52,none,,sharp,', guanxing:'a,band,#3d7a52,none,,closed,', zhangbao:'d,helmet,#4a4a4a,stub,,round,thick',
  menghuo:'d,band,#a8382a,wild,,round,fat', xushu:'a,cap,#2b2b2b,mustache,,calm,', masu:'e,cap,#2b2b2b,mustache,,sharp,', jiangwan:'a,cap,#2b2b2b,goatee,,calm,', feiyi:'e,cap,#2b2b2b,none,,calm,',
  chengong:'a,cap,#2b2b2b,goatee,,sharp,', yuanshang:'e,helmet,#b8862b,none,,sharp,', yuantan:'a,helmet,#8a7a6a,mustache,,round,', liucong:'e,cap,#2b2b2b,none,,round,', liuqi:'e,cap,#2b2b2b,none,,calm,',
  liru:'a,cap,#2b2b2b,goatee,,sharp,', kongrong:'a,cap,#2b2b2b,long,#bdbdbd,calm,', shixie:'a,cap,#c9a227,long,#e8e8e8,calm,', zhangxiu:'b,helmet,#7a6a5a,mustache,,sharp,',
  zhangzhao:'a,cap,#2b2b2b,long,#d9d9d9,calm,', zhugejin:'a,cap,#2b2b2b,goatee,,calm,', dengai:'b,helmet,#6a6a6a,mustache,,sharp,', zhonghui:'e,cap,#2b2b2b,none,,sharp,',
  simashi:'a,cap,#2b2b2b,mustache,,sharp,patch', simazhao:'a,cap,#2b2b2b,goatee,,sharp,', caohong:'b,helmet,#666666,full,,round,', caozhen:'a,helmet,#6a7a8a,mustache,,sharp,',
  gongsundu:'a,helmet,#7a8a8a,full,,sharp,', gongsunkang:'a,helmet,#7a8a8a,mustache,,sharp,', gongsunyuan:'a,helmet,#7a8a8a,goatee,,sharp,', guosi:'d,helmet,#555555,full,,round,',
  tianfeng:'a,cap,#2b2b2b,goatee,,sharp,', shenpei:'a,cap,#2b2b2b,full,,sharp,', kuaiyue:'a,cap,#2b2b2b,goatee,,calm,', huangzu:'b,helmet,#666666,full,,round,'
};
Object.assign(LOOK, LOOK2);
function hashStr(s){ let h = 2166136261; for (const ch of String(s)){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h>>>0; }
function seeded(seed){ let x = seed || 1; return () => { x ^= x<<13; x ^= x>>>17; x ^= x<<5; return ((x>>>0)%10000)/10000; }; }
function hexRgb(h){ const n = parseInt((h||'#777777').slice(1),16); return [n>>16&255, n>>8&255, n&255]; }
function mix(a, b, t){ const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v,i) => Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); }
const shade = (hex, k) => k<1 ? mix(hex, '#000000', 1-k) : mix(hex, '#ffffff', Math.min(1, k-1));
const f1 = v => Math.round(v*10)/10;
function crSample(pts, seg){
  if (pts.length===2){ const out=[]; for (let k=0;k<=seg;k++){ const t=k/seg; out.push([pts[0][0]+(pts[1][0]-pts[0][0])*t, pts[0][1]+(pts[1][1]-pts[0][1])*t]); } return out; }
  const P = [pts[0], ...pts, pts[pts.length-1]], out = [];
  for (let i=1;i<P.length-2;i++){ const p0=P[i-1], p1=P[i], p2=P[i+1], p3=P[i+2];
    for (let k=0;k<seg;k++){ const t=k/seg, t2=t*t, t3=t2*t;
      out.push([0,1].map(j => .5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3))); } }
  out.push(pts[pts.length-1]); return out;
}
// 붓선: 점들을 지나며 굵기가 변하는 선
function brush(pts, w, taper, color, op){
  const P = crSample(pts, 5), n = P.length, L = [], R = [];
  for (let i=0;i<n;i++){
    const t = i/(n-1);
    let k = taper==='tip' ? Math.pow(1-t,.7) : taper==='root' ? Math.pow(t,.7) : taper==='flat' ? 1 : Math.pow(Math.sin(Math.PI*t),.55);
    k = Math.max(k, .14);
    const a = P[Math.max(0,i-1)], b = P[Math.min(n-1,i+1)];
    let dx = b[0]-a[0], dy = b[1]-a[1]; const d = Math.hypot(dx,dy)||1; dx/=d; dy/=d;
    const hw = w*k/2; L.push([P[i][0]-dy*hw, P[i][1]+dx*hw]); R.push([P[i][0]+dy*hw, P[i][1]-dx*hw]);
  }
  const Q = [...L, ...R.reverse()];
  return `<path d="M${Q.map(p => f1(p[0])+' '+f1(p[1])).join('L')}Z" fill="${color||INK}"${op!=null?` opacity="${op}"`:''}/>`;
}
const mirror = pts => pts.map(([x,y]) => [100-x, y]);
const both = (pts, w, taper, color, op) => brush(pts, w, taper, color, op) + brush(mirror(pts), w, taper, color, op);

function inkSvg(L, age, female, col, opt){
  opt = opt || {};
  const child = age < 15, old = age >= 55, ex = L.extra || '';
  const uid = 'p' + hashStr([L.skin,L.hat,L.hc,L.beard,L.bc,L.eye,ex,age>>2,female,col,opt.seal||''].join('|')).toString(36);
  const R = seeded(hashStr(uid));
  const skin = SKIN[L.skin] || SKIN.a;
  const greyK = age>=66 ? .82 : age>=56 ? .55 : age>=48 ? .2 : 0;
  const hair = mix('#1d1815', '#e2ddd3', greyK);
  const beardC = L.bc ? mix(L.bc, '#e2ddd3', greyK*.6) : hair;
  const fat = ex.includes('fat');
  const fw = child ? 13.6 : female ? 12.6 : fat ? 16.2 : 14;
  const jw = child ? 10.5 : female ? 8.6 : fat ? 13 : 10.4;
  const cy = child ? 62 : female ? 63 : 64.5;
  const hat = (female || child) ? 'none' : L.hat;
  const military = !ex.includes('robe') && (hat==='helmet' || (hat==='band' && L.hc!=='#3d7a52' && !ex.includes('fan')) || (hat==='topknot'));
  const robe = mix(col, PAPER, .35), robeD = mix(col, INK, .35);
  let o = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs>
<radialGradient id="${uid}w" cx=".5" cy=".55" r=".62"><stop offset="0" stop-color="${col}" stop-opacity=".30"/><stop offset=".7" stop-color="${col}" stop-opacity=".10"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>
<linearGradient id="${uid}s" x1="0" x2="1"><stop offset="0" stop-color="${shade(skin,.8)}"/><stop offset=".28" stop-color="${skin}"/><stop offset=".72" stop-color="${skin}"/><stop offset="1" stop-color="${shade(skin,.78)}"/></linearGradient>
<linearGradient id="${uid}m" x1="0" x2="1"><stop offset="0" stop-color="${shade(L.hc||'#777777',.62)}"/><stop offset=".45" stop-color="${shade(L.hc||'#777777',1.18)}"/><stop offset="1" stop-color="${shade(L.hc||'#777777',.55)}"/></linearGradient>
<pattern id="${uid}k" width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 0 Q2 3 4 0" fill="none" stroke="${INK}" stroke-width=".45" opacity=".55"/></pattern>
<radialGradient id="${uid}v" cx=".5" cy=".45" r=".75"><stop offset=".62" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".16"/></radialGradient>
<linearGradient id="${uid}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(mix(col, PAPER, .3),1.12)}"/><stop offset="1" stop-color="${mix(col, INK, .18)}"/></linearGradient>
</defs><rect width="100" height="100" fill="${PAPER}"/><rect width="100" height="100" fill="url(#${uid}w)"/>
<path d="M-4 62 C8 50 14 46 22 52 C28 40 34 36 42 46 L42 70 L-4 70Z" fill="${INK}" opacity=".06"/><path d="M104 58 C94 44 88 42 80 50 C74 40 66 38 60 48 L60 70 L104 70Z" fill="${INK}" opacity=".05"/><path d="M-4 66 C14 58 26 62 36 60 L36 72 L-4 72Z" fill="${col}" opacity=".07"/>`;
  // ink wash flecks
  for (let i=0;i<5;i++){ const x = R()*100, y = 70+R()*30; o += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(4+R()*9)}" ry="${f1(1+R()*2)}" fill="${INK}" opacity=".05"/>`; }
  /* ---------- 몸·옷 ---------- */
  const neckY = cy - 4;
  if (female || child){
    o += `<path d="M10 100 C14 86 28 80 40 78 L60 78 C72 80 86 86 90 100Z" fill="url(#${uid}r)"/>`;
    o += brush([[10,100],[16,87],[30,80.5],[41,78]], 1.4) + brush([[90,100],[84,87],[70,80.5],[59,78]], 1.4);
    if (!child){ const sk = ex.includes('crownF') ? '#e9c46a' : mix(col, '#f6e7f0', .7);
      o += `<path d="M12 96 C20 86 30 82 40 80 C34 86 28 92 26 100 L14 100Z" fill="${sk}" opacity=".55"/><path d="M88 96 C80 86 70 82 60 80 C66 86 72 92 74 100 L86 100Z" fill="${sk}" opacity=".55"/>`; }
    o += `<path d="M40.5 77.5 L50 95 L59.5 77.5" fill="none" stroke="${robeD}" stroke-width="2.4"/>`;
    o += `<path d="M42 77 L50 92 L58 77" fill="none" stroke="#f6f0e2" stroke-width="3.4"/>` + brush([[41,77],[50,92.5]],1.1,'flat') + brush([[59,77],[50,92.5]],1.1,'flat');
    if (!child) o += `<path d="M44 81.5 Q50 85 56 81.5" fill="none" stroke="#c9a24a" stroke-width=".7"/><circle cx="50" cy="84.6" r="1.1" fill="#3f8f6f"/>`;
  } else if (military){
    const armor = hat==='helmet' ? (L.hc||'#777777') : '#77736a';
    o += `<path d="M2 100 C4 84 18 77 34 75 L66 75 C82 77 96 84 98 100Z" fill="${shade(armor,.9)}"/>`;
    o += `<path d="M20 100 C22 88 32 81 42 79 L58 79 C68 81 78 88 80 100Z" fill="url(#${uid}k)"/>`;
    o += `<circle cx="50" cy="93" r="5.4" fill="${shade(armor,1.3)}"/>` + `<circle cx="50" cy="93" r="5.4" fill="none" stroke="#b08a34" stroke-width="1"/>`;
    for (const s of [-1,1]){
      const px = 50+s*30;
      o += `<path d="M${px-s*14} 80 C${px-s*6} 74 ${px+s*8} 76 ${px+s*13} 86 L${px+s*14} 96 C${px+s*4} 92 ${px-s*8} 90 ${px-s*15} 92Z" fill="${shade(armor,1.08)}"/>`;
      o += brush([[px-s*14,80],[px-s*4,75.5],[px+s*8,77],[px+s*13,86],[px+s*14,96]], 1.5);
      o += brush([[px-s*13,84],[px+s*12,88]], .9, 'both', '#b08a34');
      o += brush([[px-s*13,88.5],[px+s*12,92]], .7, 'both', INK, .6);
    }
    o += `<path d="M38 74 C42 79 58 79 62 74 L64 80 C58 85 42 85 36 80Z" fill="${robe}"/>` + brush([[36,80],[44,84],[56,84],[64,80]], 1.2);
  } else {
    o += `<path d="M4 100 C7 85 20 78 36 76 L64 76 C80 78 93 85 96 100Z" fill="url(#${uid}r)"/>`;
    o += `<path d="M10 100 C12 90 18 84 26 81 C22 88 21 95 22 100Z" fill="${INK}" opacity=".1"/><path d="M90 100 C88 90 82 84 74 81 C78 88 79 95 78 100Z" fill="${INK}" opacity=".1"/>`;
    o += brush([[4,100],[9,88],[22,80],[37,76.5]], 1.6) + brush([[96,100],[91,88],[78,80],[63,76.5]], 1.6);
    const noble = hat==='crown' || ex.includes('noble'), trim = noble ? '#c9a24a' : '#f6f0e2';
    o += `<path d="M38.5 75.5 L53 100 L45 100 L34.5 77.5Z" fill="${robeD}"/><path d="M61.5 75.5 L50 96 L55 100 L65.5 77.5Z" fill="${robeD}" opacity=".95"/>`;
    o += `<path d="M41 75 L56 100 L49 100 L37 77Z" fill="${trim}"/><path d="M59 75 L47 96 L52 100 L63 77Z" fill="${trim}" opacity=".92"/>`;
    if (noble) for (let i=0;i<5;i++){ const t = i/4; o += `<circle cx="${f1(39.5+t*12)}" cy="${f1(77+t*20)}" r=".7" fill="#8a2b2b"/><circle cx="${f1(60.5-t*10.5)}" cy="${f1(77+t*18)}" r=".7" fill="#8a2b2b"/>`; }
    o += brush([[37,77],[49,100]], 1.2, 'flat') + brush([[63,77],[50,99]], 1.2, 'flat') + brush([[41,75],[55,100]], .8, 'flat', INK, .7);
    o += brush([[20,92],[24,99]], .8, 'both', robeD, .6) + brush([[80,90],[77,99]], .8, 'both', robeD, .6);
  }
  if (ex.includes('fur')){ o += `<path d="M26 82 C34 73 66 73 74 82 C66 79 34 79 26 82Z" fill="#e9e1cf"/>`; for (let i=0;i<28;i++){ const t = i/27, x = 27+t*46, y = 79.5 - Math.sin(t*Math.PI)*4.6 + R()*1.6; o += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(2+R()*1.4)}" ry="${f1(1.6+R())}" fill="${i%3?'#f3eee3':'#d9cfb8'}"/>`; } o += brush([[27,81],[40,76.4],[60,76.4],[73,81]], .6, 'both', INK, .35); }
  // 목
  o += `<path d="M${50-6.2} ${neckY-4} L${50-6.6} ${neckY+12} Q50 ${neckY+15} ${50+6.6} ${neckY+12} L${50+6.2} ${neckY-4}Z" fill="${shade(skin,.86)}"/>`;
  o += `<path d="M${50-6} ${neckY+1} Q50 ${neckY+5} ${50+6} ${neckY+1} L${50+6} ${neckY-3} L${50-6} ${neckY-3}Z" fill="${INK}" opacity=".16"/>`;
  /* ---------- 뒷머리 ---------- */
  if (female && !child){
    o += `<path d="M${50-fw-2} 40 C${50-fw-5} 60 ${50-fw-6} 76 ${50-fw-1} 86 L${50-fw+4} 60Z M${50+fw+2} 40 C${50+fw+5} 60 ${50+fw+6} 76 ${50+fw+1} 86 L${50+fw-4} 60Z" fill="${hair}"/>`;
  }
  /* ---------- 귀 ---------- */
  const big = ex.includes('ears') ? 1.45 : 1;
  if (hat!=='helmet'){
    for (const s of [-1,1]){ const ex0 = 50+s*(fw-.5);
      o += `<ellipse cx="${f1(ex0+s*1.2*big)}" cy="47.4" rx="${f1(2*big)}" ry="${f1(3.8*big)}" fill="${shade(skin,.9)}"/>`;
      o += brush([[ex0-s*.2,43.8],[ex0+s*2.6*big,43.6],[ex0+s*2.9*big,48.4],[ex0+s*.8,51.4]], .8, 'both');
      if (female) o += `<circle cx="${f1(ex0+s*2)}" cy="${f1(52.5*1)}" r="1" fill="#b08a34"/>`;
    }
  }
  /* ---------- 얼굴 ---------- */
  const face = `M${50-fw} 40 C${50-fw} 28 ${50-fw*.6} 22 50 22 C${50+fw*.6} 22 ${50+fw} 28 ${50+fw} 40 C${50+fw} 48 ${50+jw+1.2} 55 ${50+jw*.55} ${cy-3.6} Q50 ${cy+1} ${50-jw*.55} ${cy-3.6} C${50-jw-1.2} 55 ${50-fw} 48 ${50-fw} 40Z`;
  o += `<path d="${face}" fill="url(#${uid}s)"/>`;
  o += brush([[50-fw,36],[50-fw+.2,46],[50-jw-1.1,54.5],[50-jw*.45,cy-2.2],[50,cy],[50+jw*.45,cy-2.2],[50+jw+1.1,54.5],[50+fw-.2,46],[50+fw,36]], L.skin==='c' ? 1.4 : 1.1);
  if (!child && !female){ o += `<ellipse cx="${50-fw*.62}" cy="51.5" rx="3.6" ry="2.2" fill="${INK}" opacity=".07"/><ellipse cx="${50+fw*.62}" cy="51.5" rx="3.6" ry="2.2" fill="${INK}" opacity=".07"/>`; }
  if (!child && !female && L.skin!=='c') o += `<ellipse cx="${50-fw*.55}" cy="50.6" rx="2.8" ry="1.5" fill="#d9705f" opacity=".1"/><ellipse cx="${50+fw*.55}" cy="50.6" rx="2.8" ry="1.5" fill="#d9705f" opacity=".1"/>`;
  if (female || child) o += `<ellipse cx="${50-fw*.55}" cy="52" rx="3.2" ry="1.8" fill="#d9705f" opacity=".22"/><ellipse cx="${50+fw*.55}" cy="52" rx="3.2" ry="1.8" fill="#d9705f" opacity=".22"/>`;
  /* ---------- 눈썹 ---------- */
  const thick = ex.includes('thick');
  const browC = mix('#1d1815', '#e2ddd3', greyK*.9);
  let eye = L.eye; if (female) eye = 'calm'; if (child) eye = 'round';
  if (eye==='closed') o += both([[47.6,40.6],[44,38],[39.5,37.3],[36,38.8]], thick?2.7:2.2, 'both', browC);
  else if (eye==='round' && !child) o += both([[47.4,40.8],[44.5,38.2],[40,37.4],[36.4,37.6]], thick?3:2.3, 'root', browC);
  else if (eye==='sharp') o += both([[47.5,41],[44,39.4],[40,38.4],[36.4,37]], thick?2.6:1.9, 'both', browC);
  else o += both([[47.4,40.6],[44,39.2],[40,39],[37,40]], female||child?1.1:1.5, 'both', browC);
  /* ---------- 눈 ---------- */
  const iris = ex.includes('eyeG') ? '#2f6650' : '#1a1411';
  for (const s of [-1,1]){
    if (ex.includes('patch') && s===-1){
      o += `<ellipse cx="${50-6.6}" cy="45" rx="4.6" ry="3.6" fill="${INK}"/>`;
      o += brush([[20,38],[44,43],[56,40.5],[80,33]], .9, 'flat');
      continue;
    }
    const cx0 = 50 + s*6.6, X = d => 50 + s*d;
    if (eye==='closed'){
      o += brush([[X(2.6),45.8],[X(6.5),45],[X(11.4),42.4]], 1.6, 'both');
      o += `<circle cx="${f1(X(6.8))}" cy="44.9" r=".9" fill="${iris}"/>`;
    } else if (eye==='round'){
      const r = child ? 2.6 : 2.4;
      o += `<ellipse cx="${cx0}" cy="45.2" rx="${r+.6}" ry="${r}" fill="#f4eee2"/><circle cx="${cx0}" cy="45.4" r="${child?1.8:1.3}" fill="${iris}"/><circle cx="${f1(cx0+.5)}" cy="44.7" r=".45" fill="#fff"/>`;
      o += brush([[X(3.4),45.6],[X(4.5),43.1],[cx0,42.6],[X(8.9),43.4],[X(10),45.4]], child?1.1:1.4, 'both');
      if (!child) o += brush([[X(4),47.4],[cx0,48],[X(9.4),47]], .6, 'both', INK, .7);
    } else if (eye==='sharp'){
      o += `<path d="M${X(3)} 45.6 Q${cx0} 43 ${X(10.6)} 43.8 Q${cx0} 47.2 ${X(3)} 45.6Z" fill="#f4eee2"/><circle cx="${f1(cx0+s*.4)}" cy="45.1" r="1.25" fill="${iris}"/><circle cx="${f1(cx0+s*.4+.45)}" cy="44.6" r=".38" fill="#fff"/>`;
      o += brush([[X(2.8),45.8],[X(5.5),43.7],[X(8.5),43.2],[X(10.9),43.6]], 1.5, 'both');
      o += brush([[X(4.5),46.7],[X(8.5),46.2],[X(10.4),44.6]], .55, 'both', INK, .65);
    } else {
      o += `<path d="M${X(3)} 45.6 Q${cx0} 43.6 ${X(10.2)} 45.4 Q${cx0} 47.4 ${X(3)} 45.6Z" fill="#f4eee2"/><circle cx="${f1(cx0)}" cy="45.6" r="1.25" fill="${iris}"/><circle cx="${f1(cx0+.45)}" cy="45.1" r=".38" fill="#fff"/>`;
      o += brush([[X(2.8),45.6],[X(5.5),44.3],[X(8.4),44.3],[X(10.6),45.8]], female?1.4:1.3, 'both');
      o += `<path d="M${X(3.5)} 45.2 Q${cx0} 43.8 ${X(9.8)} 45.3 L${X(9.8)} 44.6 Q${cx0} 43.2 ${X(3.5)} 44.5Z" fill="${skin}" opacity=".5"/>`;
      if (female) o += brush([[X(10.3),45.4],[X(11.6),44.2]], .7, 'tip');
    }
  }
  if (ex.includes('patch')) {}
  /* ---------- 코·입 ---------- */
  o += brush([[48.7,45],[48.3,49.5],[47.6,52.6]], .7, 'both', INK, .6);
  o += brush([[47.2,53.4],[48.6,54.5],[50,54.8],[51.4,54.5],[52.8,53.4]], .95, 'both');
  o += `<ellipse cx="50" cy="52.6" rx="2.6" ry="1.5" fill="${INK}" opacity=".06"/>`;
  const my = cy - 6.6;
  if (female){ o += `<path d="M47.4 ${my} Q50 ${my-1} 52.6 ${my} Q50 ${my+2.2} 47.4 ${my}Z" fill="#b54a3e"/>`; }
  else o += brush([[46.2,my],[48.2,my+.5],[50,my+.7],[51.8,my+.5],[53.8,my]], 1, 'both');
  if (!female && !child) o += brush([[48.2,my+2.2],[51.8,my+2.2]], .55, 'both', INK, .45);
  /* ---------- 주름 ---------- */
  if (!child && !female && age>=36) o += both([[45.4,51.8],[44.4,54.6],[44.7,57.6]], .6, 'both', INK, Math.min(.65, (age-30)/45));
  if (!child && age>=50) o += both([[45.6,47.8],[43.4,48.6],[40,48.4]], .5, 'both', INK, .4);
  if (ex.includes('scar')) o += brush([[56,48],[60.5,52.5],[62.6,57]], .9, 'both', '#8a3a2c') + brush([[58.5,49.5],[61,48.7]], .6, 'both', '#8a3a2c');
  /* ---------- 수염 ---------- */
  if (!female && !child){
    const strand = (x, y, len, dx, w, c) => brush([[x,y],[x+dx*.4,y+len*.45],[x+dx,y+len]], w, 'tip', c);
    const must = () => both([[49.3,my-2.1],[46.6,my-1.4],[44,my+.2],[42.6,my+2.4]], 1.8, 'tip', beardC);
    if (L.beard==='mustache') o += must();
    else if (L.beard==='goatee'){ o += must(); for (let i=0;i<6;i++){ const x = 48.4+i*.65; o += strand(x, cy-1.5, 7+R()*4, (x-50)*.6, 1.3, beardC); } }
    else if (L.beard==='stub'){ for (let i=0;i<70;i++){ const a = Math.PI*(.08+.84*R()), rr = jw*.9 + R()*2.2; const x = 50 + Math.cos(a)*rr*(1.05), y = 51 + Math.sin(a)*(cy-51)*1.02; if (y<my-2.5 || (Math.abs(x-50)<3.6 && y<my+1.6 && y>my-3)) continue; o += `<circle cx="${f1(x)}" cy="${f1(y)}" r=".32" fill="${beardC}" opacity=".55"/>`; } }
    else if (L.beard==='full' || L.beard==='long' || L.beard==='wild') {
      const longB = L.beard==='long', wild = L.beard==='wild';
      const depth = longB ? 30 : wild ? 9 : 10;
      // 수염 덩어리
      o += `<path d="M${50-jw-2} 50 C${50-jw-2} ${cy-2} ${50-6} ${cy+depth*.55} 50 ${cy+depth} C${50+6} ${cy+depth*.55} ${50+jw+2} ${cy-2} ${50+jw+2} 50 C${50+jw-1} 57 ${53} ${my-1.6} 50 ${my-1.2} C${47} ${my-1.6} ${50-jw+1} 57 ${50-jw-2} 50Z" fill="${beardC}"/>`;
      o += `<path d="M46 ${my+1.2} Q50 ${my+3.4} 54 ${my+1.2} Q50 ${my+1.8} 46 ${my+1.2}Z" fill="${shade(skin,.7)}"/>`;
      const n = longB ? 26 : 18;
      for (let i=0;i<n;i++){
        const t = i/(n-1), a = Math.PI*(.02+.96*t), x = 50 - Math.cos(a)*(jw+1.6), y = 50 + Math.sin(a)*(cy-49);
        if (wild){ const ang = Math.atan2(y-48, x-50); const len = 5+R()*4; o += brush([[x,y],[x+Math.cos(ang)*len, y+Math.sin(ang)*len+1.5]], 1.6, 'tip', beardC); }
        else if (longB){ const len = 10 + Math.sin(t*Math.PI)*(depth-4) + R()*3; o += strand(x, y, len, (50-x)*.45 + (R()-.5)*2, 1.2, i%3 ? beardC : shade(beardC, greyK>.5?.75:1.6)); }
        else o += strand(x, y, 5+Math.sin(t*Math.PI)*6+R()*2, (50-x)*.25, 1.1, beardC);
      }
      o += must();
      if (wild) for (const s of [-1,1]) o += brush([[50+s*1,my-2],[50+s*5,my-1.6],[50+s*9,my-4.5]], 2.2, 'tip', beardC);
    }
  }
  /* ---------- 머리·쓰개 ---------- */
  const hairCap = `<path d="M${50-fw-.6} 41 C${50-fw-1.4} 26 ${50-fw*.5} 18.6 50 18.6 C${50+fw*.5} 18.6 ${50+fw+1.4} 26 ${50+fw+.6} 41 L${50+fw-1.2} 36 C${50+fw-2.4} 30.4 ${55} 28 50 28.6 C45 28 ${50-fw+2.4} 30.4 ${50-fw+1.2} 36Z" fill="${hair}"/>` +
    brush([[50-fw+1.8,33],[50-5,28.4],[50+5,28.4],[50+fw-1.8,33]], .6, 'both', mix(hair,'#ffffff',.25)) +
    brush([[50-fw+.4,38],[50-fw+1.3,45]], 1.6, 'tip', hair) + brush([[50+fw-.4,38],[50+fw-1.3,45]], 1.6, 'tip', hair);
  const knot = (y) => `<ellipse cx="50" cy="${y}" rx="4.6" ry="3.8" fill="${hair}"/>` + brush([[43.5,y+.2],[56.5,y-.6]], 1, 'flat', '#b08a34');
  const hc = L.hc || '#555555';
  if (hat==='helmet'){
    const plume = ex.includes('plumeW') ? '#f2efe8' : ex.includes('plumeR') ? '#b8392a' : '#a8382a';
    if (ex.includes('pheasant')){ o += brush([[47,14],[38,4],[22,-1],[6,4]], 3.4, 'tip', '#a8792c') + brush([[53,14],[62,4],[78,-1],[94,4]], 3.4, 'tip', '#a8792c');
      for (let i=1;i<6;i++){ o += brush([[47-i*7,10-i*1.6],[46-i*7,7-i*1.2]], .8, 'flat', INK, .6) + brush([[53+i*7,10-i*1.6],[54+i*7,7-i*1.2]], .8, 'flat', INK, .6); } }
    else for (let i=0;i<7;i++) o += brush([[50,12],[50+(i-3)*1.6,7],[50+(i-3)*3.4,2.5+R()*2]], 1.5, 'tip', plume);
    for (const s of [-1,1]){
      o += `<path d="M${50+s*(fw+3)} 36 L${50+s*(fw+3.4)} 55 L${50+s*(fw-1)} 57 L${50+s*(fw-.6)} 40Z" fill="${shade(hc,.85)}"/>`;
      o += `<path d="M${50+s*(fw+3)} 36 L${50+s*(fw+3.4)} 55 L${50+s*(fw-1)} 57 L${50+s*(fw-.6)} 40Z" fill="url(#${uid}k)"/>`;
      o += brush([[50+s*(fw+3),36],[50+s*(fw+3.4),55],[50+s*(fw-1),57]], 1.1);
    }
    o += `<path d="M${50-fw-3} 38 C${50-fw-3.4} 22 ${50-fw*.5} 12.6 50 12.4 C${50+fw*.5} 12.6 ${50+fw+3.4} 22 ${50+fw+3} 38Z" fill="url(#${uid}m)"/>`;
    o += brush([[50-fw-3,38],[50-fw-3.2,26],[50-fw*.55,14.6],[50,12.4],[50+fw*.55,14.6],[50+fw+3.2,26],[50+fw+3,38]], 1.3);
    o += `<path d="M${50-fw-3.6} 34.2 Q50 28.6 ${50+fw+3.6} 34.2 L${50+fw+3.6} 38.6 Q50 33.4 ${50-fw-3.6} 38.6Z" fill="${shade(hc,.55)}"/>`;
    o += brush([[50-fw-3.6,38.6],[50,33.4],[50+fw+3.6,38.6]], 1.1);
    for (let i=-3;i<=3;i++) o += `<circle cx="${f1(50+i*4.4)}" cy="${f1(35.9 - (1-Math.abs(i)/3.5)*2.6)}" r=".7" fill="#c9a24a"/>`;
    o += brush([[50,13],[50,32]], 1.8, 'both', shade(hc,1.45));
    o += `<path d="M50 25.6 L53.4 30.6 L50 33.2 L46.6 30.6Z" fill="#c9a24a"/>` + brush([[46.6,30.6],[50,25.6],[53.4,30.6],[50,33.2],[46.6,30.6]], .6, 'flat');
    o += `<ellipse cx="50" cy="12.2" rx="2.2" ry="1.6" fill="#c9a24a"/>`;
  } else if (hat==='band'){
    const wrap = L.hc==='#3d7a52';
    if (wrap){
      o += `<path d="M${50-fw-1.6} 41 C${50-fw-2.6} 22 ${50-fw*.4} 13.6 50 13.4 C${50+fw*.4} 13.6 ${50+fw+2.6} 22 ${50+fw+1.6} 41 L${50+fw-1} 34.6 Q50 27.2 ${50-fw+1} 34.6Z" fill="${hc}"/>`;
      o += brush([[50-fw+1,34.6],[50,27.6],[50+fw-1,34.6]], 1.2) + brush([[50-fw-1.6,41],[50-fw-2.3,24],[50,13.4],[50+fw+2.3,24],[50+fw+1.6,41]], 1.2);
      o += brush([[40,20],[48,17],[56,19]], .7, 'both', INK, .5) + brush([[38,26],[47,23],[60,24.5]], .7, 'both', INK, .5);
      o += brush([[50+fw+1,34],[50+fw+6,44],[50+fw+5,58]], 3, 'tip', hc) + brush([[50+fw+1,34],[50+fw+9,40],[50+fw+11,52]], 2.6, 'tip', shade(hc,.8));
    } else {
      o += hairCap + knot(17.5);
      o += `<path d="M${50-fw-1} 33.6 Q50 27 ${50+fw+1} 33.6 L${50+fw+1} 37.8 Q50 31.4 ${50-fw-1} 37.8Z" fill="${hc}"/>` + brush([[50-fw-1,37.8],[50,31.4],[50+fw+1,37.8]], .9);
      o += brush([[50+fw,35.5],[50+fw+5,42],[50+fw+6.5,52]], 2.6, 'tip', hc) + brush([[50+fw,35.5],[50+fw+8,39],[50+fw+11,47]], 2.2, 'tip', shade(hc,.8));
      if (ex.includes('bells')) o += `<circle cx="${50+fw+6.4}" cy="53" r="1.6" fill="#c9a24a"/><circle cx="${50+fw+11}" cy="48" r="1.4" fill="#c9a24a"/>` + brush([[50+fw+5.4,53.6],[50+fw+7.4,53.6]],.5,'flat');
    }
  } else if (hat==='cap' || hat==='crown'){
    o += hairCap + knot(19);
    const capC = hat==='crown' ? '#1d1a18' : (L.hc==='#e9e4d4' ? '#e9e4d4' : '#1d1a18');
    o += `<path d="M43.6 23 L42.4 11.6 Q50 8.4 57.6 11.6 L56.4 23Z" fill="${capC}"/>` + brush([[43.6,23],[42.4,11.6],[50,9.2],[57.6,11.6],[56.4,23]], .8);
    o += brush([[44,16],[56,15.4]], .5, 'flat', capC==='#1d1a18' ? '#5a534c' : INK, .6);
    o += brush([[37,21.6],[63,21.6]], 1.4, 'flat', hat==='crown'?'#c9a24a':(L.hc==='#c9a227'?'#c9a24a':'#b08a34'));
    if (hat==='crown'){
      o += `<path d="M30 9 L70 6 L70 9.4 L30 12.4Z" fill="#1d1a18"/>` + brush([[30,12.4],[70,9.4]], .7, 'flat', '#c9a24a');
      for (const x of [32,35,38,62,65,68]){ const y0 = 12.2 - (x-30)*.075; o += `<line x1="${x}" y1="${f1(y0)}" x2="${x}" y2="${f1(y0+9)}" stroke="${INK}" stroke-width=".35"/>`; for (let k=1;k<5;k++) o += `<circle cx="${x}" cy="${f1(y0+k*2.1)}" r=".75" fill="${k%2?'#c9a24a':'#3f7a6a'}"/>`; }
    }
  } else if (hat==='scholar'){
    o += hairCap;
    const sc = L.hc==='#e9e4d4' ? '#cfd8d4' : hc;
    o += `<path d="M${50-fw+.2} 32.4 C${50-fw-.6} 24 ${50-fw+1} 15.6 ${50-6} 14.6 Q50 17.6 ${50+6} 14.6 C${50+fw-1} 15.6 ${50+fw+.6} 24 ${50+fw-.2} 32.4 Q50 27 ${50-fw+.2} 32.4Z" fill="${sc}"/>`;
    o += brush([[50-fw+.2,32.4],[50-fw-.4,23],[50-6,14.6],[50,17.4],[50+6,14.6],[50+fw+.4,23],[50+fw-.2,32.4]], 1) + brush([[50-fw+.2,32.4],[50,27.2],[50+fw-.2,32.4]], .9);
    for (const x of [-7,-3.5,0,3.5,7]) o += brush([[50+x*.8,17.4+Math.abs(x)*.1],[50+x,28.6-Math.abs(x)*.25]], .45, 'both', INK, .45);
    o += brush([[50-fw-1,33],[50+fw+1,33]], .9, 'flat', shade(sc,.7));
    o += brush([[50+fw-1,30],[50+fw+5,40],[50+fw+6,58]], 2, 'tip', sc) + brush([[50+fw-1,30],[50+fw+8,36],[50+fw+11,54]], 1.8, 'tip', shade(sc,.86));
  } else if (hat==='topknot'){
    o += hairCap + knot(17) + brush([[45,17],[38,12]], 1.2, 'tip', '#a8382a') + brush([[55,17],[62,12]], 1.2, 'tip', '#a8382a');
  } else if (female && !child && ex.includes('twin')){
    o += hairCap + `<circle cx="38" cy="16" r="6.4" fill="${hair}"/><circle cx="62" cy="16" r="6.4" fill="${hair}"/>`;
    o += brush([[33,14],[38,10.6],[43,14]], .6, 'both', mix(hair,'#ffffff',.3)) + brush([[57,14],[62,10.6],[67,14]], .6, 'both', mix(hair,'#ffffff',.3));
    o += `<circle cx="33" cy="20" r="1.7" fill="#d9705f"/><circle cx="67" cy="20" r="1.7" fill="#d9705f"/>` + brush([[38,22],[30,30]], .8, 'tip', '#d9705f') + brush([[62,22],[70,30]], .8, 'tip', '#d9705f');
  } else if (female && !child){
    o += hairCap;
    o += `<ellipse cx="50" cy="15" rx="9" ry="6.2" fill="${hair}"/><ellipse cx="50" cy="9.4" rx="5.6" ry="4.2" fill="${hair}"/>`;
    if (ex.includes('crownF')) o += `<path d="M40 14 L43 6 L47 11 L50 3.5 L53 11 L57 6 L60 14Z" fill="#c9a24a"/><circle cx="50" cy="6.6" r="1.4" fill="#b8392a"/>` + brush([[60,13],[72,22]], .8, 'flat', '#c9a24a') + `<circle cx="72" cy="22.6" r="1.4" fill="#3f8f6f"/>`;
    o += brush([[41,15],[50,12.6],[59,15]], .6, 'both', mix(hair,'#ffffff',.3));
    o += brush([[58,13],[70,6]], 1, 'flat', '#c9a24a') + `<circle cx="70.4" cy="5.6" r="1.6" fill="#b8392a"/><circle cx="66" cy="9.6" r="1" fill="#c9a24a"/><circle cx="68" cy="10.6" r="1" fill="#c9a24a"/>`;
    o += `<circle cx="40" cy="17" r="2" fill="#d9705f"/><circle cx="40" cy="17" r=".8" fill="#f6d36b"/>`;
  } else if (child){
    o += hairCap + `<circle cx="40" cy="20" r="4.6" fill="${hair}"/><circle cx="60" cy="20" r="4.6" fill="${hair}"/>` + brush([[36,21],[44,19]], .8, 'flat', '#a8382a') + brush([[56,19],[64,21]], .8, 'flat', '#a8382a');
  } else o += hairCap + knot(18);
  /* ---------- 소품 ---------- */
  if (ex.includes('fan')){
    o += `<g transform="translate(78 86) rotate(-14)"><path d="M0 0 L-12 -24 Q0 -32 12 -24Z" fill="#f8f4ea"/>`;
    for (let i=-4;i<=4;i++) o += `<path d="M0 0 L${i*2.8} ${-27+Math.abs(i)*.6}" stroke="${INK}" stroke-width=".35" opacity=".6"/>`;
    o += `<path d="M0 0 L-12 -24 Q0 -32 12 -24Z" fill="none" stroke="${INK}" stroke-width=".8"/><rect x="-1.2" y="0" width="2.4" height="13" fill="#7a5a34"/></g>`;
  }
  if (opt.seal){ o += `<rect x="83" y="83" width="13" height="13" rx="1.6" fill="#b3352a"/><text x="89.5" y="93.4" text-anchor="middle" font-size="9.6" fill="#f6eedc" font-family="Gowun Batang, serif">${opt.seal}</text>`; }
  return o + '</svg>';
}

/* META */
let META = { fame:0, best:{}, ach:{}, played:{} };
if (!SIM) try { const m = JSON.parse(localStorage.getItem('sgtd_n5-meta')); if (m) META = Object.assign(META, m); } catch(e) {}
/* 이중 저장: localStorage와 함께 IndexedDB에도 한 벌 더. 같은 주소의 다른 게임이 localStorage를 비워도 되살린다 */
const IDB = { db:null, open(){ if (this.p) return this.p; this.p = new Promise(res => { try { const r = indexedDB.open('sgtd_nanse', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { this.db = r.result; res(this.db); }; r.onerror = () => res(null); } catch(e) { res(null); } }); return this.p; },
  async put(k, v){ const db = await this.open(); if (!db) return; try { db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch(e) {} },
  async get(k){ const db = await this.open(); if (!db) return null; return new Promise(res => { try { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result ?? null); q.onerror = () => res(null); } catch(e) { res(null); } }); } };
const saveMeta = () => { if (SIM) return; const j = JSON.stringify(META); try { localStorage.setItem('sgtd_n5-meta', j); } catch(e) {} if (IDB.ready) IDB.put('meta', j); }; // 시작 때 되살리기 확인이 끝나기 전엔 예비 사본을 덮어쓰지 않는다
// 내 장수 합치기(같은 id는 더 늦게 고친 쪽)
function mergeCustom(a, b){ const m = new Map(); for (const c of [...(a||[]), ...(b||[])]) if (c && c.id){ const o = m.get(c.id); if (!o || (c.at||0) >= (o.at||0)) m.set(c.id, c); } return [...m.values()]; }
// 시작할 때: localStorage가 비었거나 내 장수가 빠졌으면 IndexedDB 사본으로 되살린다. 브라우저에 '지우지 말아 달라'고 요청
async function storageGuard(){
  if (SIM || typeof indexedDB==='undefined'){ IDB.ready = 1; return; }
  let restored = 0;
  try { const j = await IDB.get('meta'); if (j){ const m = JSON.parse(j), had = (META.custom||[]).length, merged = mergeCustom(META.custom, m.custom);
      if (!localStorage.getItem('sgtd_n5-meta')){ META = Object.assign(META, m); restored = 1; }
      if (merged.length > had){ META.custom = merged; restored = 1; } if (restored) try { localStorage.setItem('sgtd_n5-meta', JSON.stringify(META)); } catch(e) {} }
    for (let i = 0; i < SLOTS; i++){ const k = slotKey(i), v = await IDB.get(k), l = localStorage.getItem(k); if (v && !l){ try { localStorage.setItem(k, v); restored = 1; } catch(e) {} } else if (l && l!==v) IDB.put(k, l); }
  } catch(e) {}
  IDB.ready = 1; saveMeta(); // 합친 최신 상태를 양쪽에 다시 적는다
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(x => x || navigator.storage.persist()).catch(() => {}); } catch(e) {}
  if (restored && !G){ renderTitle(); note('지워졌던 내 장수·저장을 예비 저장소에서 되살렸다.', [['복원',true]]); }
}
const ACH = [
  ['fate','운','운명을 거스르다','첫 장수가 역사 속 사망 연도보다 오래 살기'],
  ['grand','장','대장군','최고 계급에 오르기'],
  ['king','왕','자립','독립하거나 거병해서 군주가 되기'],
  ['unify','통','천하통일','천하의 4분의 3을 차지하기'],
  ['turncoat','반','두 주군','다른 세력으로 망명하기'],
  ['warlord','승','백전백승','한 가문에서 전투 15번 이기기'],
  ['duelist','무','만인지적','일기토 5번 이기기'],
  ['sworn','의','의형제','의형제를 새로 맺기'],
  ['dynasty','가','삼대','가문을 3대까지 잇기'],
  ['long','수','천수','70세 넘기기'],
  ['purged','형','토사구팽','숙청당하기'],
  ['three','삼','삼국유람','위·촉·오 장수로 모두 시작하기'],
  ['score','명','청사에 남다','가문 점수 3000 넘기기'],
  ['siege','성','공성의 달인','한 가문에서 성 10개 함락하기'],
  ['joint','합','합종연횡','합동 공격으로 성 함락하기'],
  ['abdi','양','선양','군주 자리를 스스로 넘기기'],
  ['emp','제','칭제','황제의 자리에 오르기'],
  ['five','세','오대 명문','가문을 5대까지 잇기'],
  ['creed','훈','가훈 삼조','한 가문에서 가훈 3개 세우기'],
  ['harem','혼','삼처','부인을 셋 두기'],
  ['clan','족','부자 출진','자식 둘 이상을 장수로 출사시키기'],
  ['plot','모','신산귀모','한 가문에서 계략 10번 성공하기'],
  ['hardU','난','난세의 패자','어려움 이상에서 천하통일'],
  ['score2','사','만고의 이름','가문 점수 6000 넘기기']
];

