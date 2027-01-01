/* ---------------- 2027-01-01 행군 장면을 새 전투와 같은 병사로 ----------------
   전투(field/units)의 병사·장수 그림에서 옆걸음 장면만 잘라 세력 색을 입혀 행군 대열을 그린다. 아직 못 받았으면 false → 예전 그림으로 그린다. */
class FieldMarch {
  static sheets = {}; static cut = new Map();
  static OWN = new Set([...BODY_OWN]);
  /** 장수 그림 이름: 전용 그림이 없으면 이름 없는 부장 (field/three.js 의 look 과 같은 규칙) */
  static look(p){ if (!p) return 'gen_a'; if (FieldMarch.OWN.has(p.id)) return p.id; if ((p.i||0) >= 78 && (p.m||0) < 78) return 'gen_d'; let h = 7; for (const c of String(p.id)) h = h*31 + c.charCodeAt(0) >>> 0; return 'gen_' + 'abcea'[h%5]; }
  static sheet(k){
    const S = FieldMarch.sheets; if (S[k]) return S[k].ok ? S[k] : null; const s = S[k] = { ok:false };
    fetch(`field/units/${k}.json`).then(r => r.ok ? r.json() : Promise.reject(k)).then(u => { const i = new Image(); i.onload = () => { s.u = u; s.i = i; s.ok = true; }; i.src = `field/units/${k}.webp`; }).catch(() => {});
    return null; }
  /** 한 장면을 잘라 세력 색(붉은 천 → 세력 색)을 입힌다. 병사만 물들이고 장수는 그대로 */
  static frame(k, clip, n, col){
    const id = k + clip + n + (col||''), C = FieldMarch.cut, had = C.get(id); if (had) return had; const s = FieldMarch.sheet(k); if (!s) return null;
    const cl = Object.keys(s.u.ms), f = s.u.f[(2*cl.length + cl.indexOf(clip))*8 + n], cv = document.createElement('canvas'); cv.width = f[2]; cv.height = f[3]; const x = cv.getContext('2d', { willReadFrequently:!!col }); x.drawImage(s.i, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
    if (col){ const [r, g, b] = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)/255), y = Math.max(.15, r*.3 + g*.59 + b*.11), D = x.getImageData(0, 0, f[2], f[3]), d = D.data;
      for (let i = 0; i < d.length; i += 4){ const m = clamp((d[i] - Math.max(d[i+1], d[i+2])*1.25)/60, 0, 1); if (!d[i+3] || !m) continue; const v = d[i]*.62/y; d[i] += (Math.min(235, r*v) - d[i])*m; d[i+1] += (Math.min(235, g*v) - d[i+1])*m; d[i+2] += (Math.min(235, b*v) - d[i+2])*m; }
      x.putImageData(D, 0, 0); }
    const o = { cv, f }; C.set(id, o); return o; }
  static put(ctx, k, clip, n, x, y, s, col, left){ const o = FieldMarch.frame(k, clip, n, col); if (!o) return; const f = o.f; ctx.save(); ctx.translate(x, y); ctx.scale(left ? s : -s, s); ctx.drawImage(o.cv, f[4], f[5], f[6], f[7]); ctx.restore(); }
  static ready(L){ return ['infantry', 'spearman', 'cavalry', FieldMarch.look(L)].map(FieldMarch.sheet).every(Boolean); }
  /** 일기토: 말 탄 장수. act = {c:몸짓, p:진행 0~1}. 그림을 아직 못 받았으면 false */
  static DUEL = { idle:['idle', 0], walk:['run', 1], charge:['charge', 1], atk:['slash', 0], sp:['attack', 0], back:['slash', 0], spback:['attack', 0], hurt:['hit', 0], down:['fall', 0], win:['idle', 0] };
  static rider(ctx, k, x, y, h, left, act, tt){
    const s = FieldMarch.sheet(k); if (!s) return false; const [c0, loop] = FieldMarch.DUEL[act.c] || FieldMarch.DUEL.idle, clip = s.u.ms[c0] ? c0 : loop ? 'run' : 'attack', p = act.p || 0;
    const n = act.c==='idle' || act.c==='win' ? Math.floor(tt*6) % 8 : loop ? Math.floor(tt*11) % 8 : act.c==='back' || act.c==='spback' ? Math.min(7, 5 + Math.floor(cl01(p)*3)) : act.c==='atk' || act.c==='sp' ? Math.min(5, Math.floor(cl01(p)*6)) : Math.min(7, Math.floor(cl01(p)*8));
    ctx.fillStyle = 'rgba(20,14,8,.28)'; ctx.beginPath(); ctx.ellipse(x, y - 2, h*.42, h*.07, 0, 0, TWO_PI); ctx.fill();
    FieldMarch.put(ctx, k, clip, n, x, y, h/456, '', left); return true; }
  /** 오른쪽으로 걸어가는 대열: 뒤에서부터 보병·창병 → 깃발 → 기병 → 총대장 */
  static draw(ctx, { L, t, halt, col, y, cav, flag }){
    if (!FieldMarch.ready(L)) return false; const S = .2, st = halt ? 'idle' : 'run', fr = (i, v) => Math.floor(t*(halt ? 6 : 10) + i*v) % 8, hex = /^#[0-9a-f]{6}$/i.test(col) ? col : '#3b5f9a';
    ctx.fillStyle = 'rgba(40,32,20,.16)'; ctx.beginPath(); ctx.ellipse(230, y + 12, 250, 15, 0, 0, TWO_PI); ctx.fill();
    for (let row = 0; row < 3; row++){ const yy = y - 12 + row*13;
      for (let i = 0; i < 11; i++) FieldMarch.put(ctx, i > 6 ? 'spearman' : 'infantry', st, fr(i*3 + row*5, 1.7), 10 + i*23 + row*8 + (i*7%5), yy, S*(.92 + row*.06), hex);
      if (row===1) drawBanner(ctx, 268, yy - 4, 62, hex, t*5, -1, 0, .9);
      const n = cav > .2 ? 3 : cav > .07 ? 2 : 1; for (let i = 0; i < n; i++) FieldMarch.put(ctx, 'cavalry', st, fr(i*3 + row, 2.3), 300 + i*50 + row*12, yy + 2, S*(.92 + row*.06), hex); }
    FieldMarch.put(ctx, FieldMarch.look(L), st, fr(1, 1), 300 + (cav > .2 ? 3 : cav > .07 ? 2 : 1)*50 + 62, y + 8, S*1.16, '');
    return true; }
}
