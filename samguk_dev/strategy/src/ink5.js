/* 코끼리 (상병): 등에 병사를 태운 큰 몸집 */
function drawElephant(c, x, y, sc, flip, col, t){
  if (paEleph(c, x, y, sc, flip, col, t)) return;
  c.save(); c.translate(x, y); c.scale(flip ? -sc : sc, sc); const w = Math.sin(t*1.6), g = '#8d8478', gd = '#6e665c';
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#2a251f'; c.lineWidth = 1.6;
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 2, 30, 6, 0, 0, TWO_PI); c.fill();
  c.fillStyle = gd; for (const [lx, ph] of [[-16, 0], [10, 1.6]]){ c.beginPath(); c.rect(lx + Math.sin(t*1.6 + ph)*3, -16, 9, 18); c.fill(); c.stroke(); }
  c.fillStyle = g; c.beginPath(); c.ellipse(-2, -26, 26, 17, 0, 0, TWO_PI); c.fill(); c.stroke();
  for (const [lx, ph] of [[-22, 1.6], [4, 0]]){ c.beginPath(); c.rect(lx + Math.sin(t*1.6 + ph)*3, -16, 10, 18); c.fill(); c.stroke(); }
  c.beginPath(); c.ellipse(24, -32, 13, 12, 0, 0, TWO_PI); c.fill(); c.stroke();
  c.fillStyle = gd; c.beginPath(); c.ellipse(17, -34, 7, 10, -.3, 0, TWO_PI); c.fill(); c.stroke();
  c.strokeStyle = g; c.lineWidth = 7; c.beginPath(); c.moveTo(34, -28); c.quadraticCurveTo(44, -14 + w*3, 38 + w*2, -2); c.stroke(); c.strokeStyle = '#2a251f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(37.5, -28); c.quadraticCurveTo(47.5, -14 + w*3, 41.5 + w*2, -2); c.stroke();
  c.strokeStyle = '#f4ecd8'; c.lineWidth = 3; c.beginPath(); c.moveTo(30, -24); c.quadraticCurveTo(40, -20, 44, -27); c.stroke();
  c.fillStyle = '#1a140f'; c.beginPath(); c.arc(28, -35, 1.4, 0, TWO_PI); c.fill();
  c.strokeStyle = '#2a251f'; c.lineWidth = 1.4; c.fillStyle = col; c.beginPath(); c.rect(-18, -46, 30, 9); c.fill(); c.stroke(); c.fillStyle = '#b08050'; c.beginPath(); c.rect(-16, -56, 26, 11); c.fill(); c.stroke();
  c.fillStyle = '#dcb88e'; for (const hx of [-9, 3]){ c.beginPath(); c.arc(hx, -60, 3.6, 0, TWO_PI); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(3, -60); c.lineTo(22, -72); c.stroke();
  c.restore();
}
/* ---------- 원정길 장면: 행군하는 군대와 길 위의 고비를 그림으로 ---------- */
let tkcv = null;
function runTrekCv(){
  const cv = document.getElementById('tkcv'), T = G && G.trek;
  if (!cv || !T){ if (tkcv){ cancelAnimationFrame(tkcv.raf); tkcv = null; } return; }
  if (tkcv && tkcv.cv===cv) return;
  if (tkcv) cancelAnimationFrame(tkcv.raf);
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, L = trekLead(T.ids), rd = riderOf(L), col = facColor(G.pfac);
  const st = tkcv = { cv, raf:0, t0: performance.now() }, trekCorps = (() => { const F = T.front && frontsOf(G.pfac).find(f => f.id===T.front); return (F && frState(F.id).corps) || (corpsAvail(G.pfac)[0] || null); })();
  const R = seeded(hashStr('tk' + T.to + (T.road||'')));
  const trees = Array.from({ length: 14 }, () => ({ x: R()*900, s: .6 + R()*.7, k: R() })), hills = Array.from({ length: 6 }, () => ({ x: R()*900, w: 120 + R()*160, h: 40 + R()*70 }));
  const rocks = Array.from({ length: 6 }, () => ({ x: 200 + R()*400, d: R()*1.2, r: 5 + R()*7 }));
  const frame = now => {
    if (tkcv!==st || !document.body.contains(cv)) return;
    const t = (now - st.t0)/1000, road = T.road || 'main', ev = T.road && !T.done ? T.nodes[T.i] : null, halt0 = !T.road, sp = halt0 ? 0 : 46, scRaw = t*sp, EVS = 260, sc = ev ? Math.min(scRaw, EVS) : scRaw, halt = halt0 || (ev && scRaw >= EVS), evDx = ev ? (EVS - sc)*.6 : 0;
    if (!paTrek(ctx, road, sc, W, H)){ const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, road==='water' ? '#cfdfe6' : '#eadfc4'); sky.addColorStop(1, '#f4ecd8'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // 먼 산
    for (const h of hills){ const x = ((h.x - sc*.15) % 900 + 900) % 900 - 130, hh = h.h*(road==='hill' ? 1.6 : road==='water' ? .6 : 1); ctx.fillStyle = 'rgba(90,80,64,.22)'; ctx.beginPath(); ctx.moveTo(x, 120); ctx.lineTo(x + h.w/2, 120 - hh); ctx.lineTo(x + h.w, 120); ctx.fill(); }
    // 땅 또는 물
    if (road==='water'){ ctx.fillStyle = '#8fb6c8'; ctx.fillRect(0, 118, W, H); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.4; for (let i = 0; i < 22; i++){ const x = ((i*61 - sc*(.5 + (i%3)*.2)) % (W + 40) + W + 40) % (W + 40) - 20, y = 128 + (i*37 % 66); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 7, y - 3, x + 14, y); ctx.stroke(); } }
    else { ctx.fillStyle = road==='hill' ? '#cdbf9c' : '#dccfa8'; ctx.fillRect(0, 118, W, H); ctx.fillStyle = road==='hill' ? '#b9a67c' : '#c9b888'; ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(W, 142); ctx.lineTo(W, 176); ctx.lineTo(0, 186); ctx.fill();
      for (const tr of trees){ const x = ((tr.x - sc*(.6 + tr.k*.3)) % 900 + 900) % 900 - 60, y = tr.k < .5 ? 132 : 196, s = tr.s*(tr.k < .5 ? .7 : 1.1); ctx.fillStyle = '#5a4630'; ctx.fillRect(x - 1.5*s, y - 14*s, 3*s, 14*s); ctx.fillStyle = road==='hill' ? 'rgba(60,84,58,.85)' : 'rgba(86,112,62,.8)'; ctx.beginPath(); ctx.moveTo(x - 10*s, y - 10*s); ctx.lineTo(x, y - 34*s); ctx.lineTo(x + 10*s, y - 10*s); ctx.fill(); } } }
    // 목적지 성 (도착하면 지평선에)
    if (T.done && paUiDraw(ctx, 'map_capital', W - 76, 124, 110)){} else if (T.done){ const x = W - 110; ctx.fillStyle = '#b9a988'; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.5; ctx.fillRect(x, 92, 70, 30); ctx.strokeRect(x, 92, 70, 30); for (let i = 0; i < 5; i++) ctx.fillRect(x + i*15, 86, 9, 7); drawBanner(ctx, x + 35, 90, 30, '#a3322a', t*5, 1, 1, .8); }
    // 고비의 그림
    const hazard = ev && ['ambushR','bandit','pirates','scout','toll','deserter','rival','spycatch'].includes(ev), camp = ev && ['supply','refugee','inn','hermit','fisher','shortcut','merchant','veteran','harvest','defect','omen'].includes(ev);
    ctx.save(); ctx.translate(evDx, 0);
    if (hazard && road==='water' && paShip(ctx, W - 90, 176, '#5a5048', t*.25, true)){} else if (hazard) for (let i = 0; i < 5; i++){ const x = W - 150 + i*24, y = (road==='water' ? 150 : 160) + (i%2)*10; if (road==='water'){ ctx.fillStyle = '#4a3a28'; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.lineTo(x + 9, y + 6); ctx.lineTo(x - 9, y + 6); ctx.fill(); } blitFig(ctx, figSprite(i%2 ? 'bow' : 'spear', '#5a5048', Math.sin(t*6 + i) > 0 ? 'charge' : 'idle'), x, y, .62, true, 12, 37); }
    if (camp && paUiDraw(ctx, 'map_camp', W - 120, 168, 96)){} else if (camp){ const x = W - 130; ctx.fillStyle = '#8a6a44'; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x - 22, 150); ctx.lineTo(x, 128); ctx.lineTo(x + 22, 150); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e6d8b4'; ctx.fillRect(x - 16, 150, 32, 16); ctx.strokeRect(x - 16, 150, 32, 16); puff(ctx, x + 8, 120 - (t*14 % 26), 6 + (t*4 % 6), .3, '120,110,100'); blitFig(ctx, figSprite('spear', '#8a7a5a', 'idle'), x + 36, 170, .56, true, 12, 37); }
    ctx.restore();
    if (ev==='ambushR' || ev==='cliff') for (const r of rocks){ const k = ((t + r.d) % 1.4)/1.4, y = 40 + k*130; ctx.fillStyle = '#6a5c48'; ctx.beginPath(); ctx.arc(r.x + k*30, y, r.r, 0, TWO_PI); ctx.fill(); if (k > .9) puff(ctx, r.x + 30, 172, 14, .35, '150,130,100'); }
    // 행군 대열
    const baseY = road==='water' ? 158 : 168, bob = halt ? 0 : Math.sin(t*9)*1.5;
    if (road==='water') for (let b = 0; b < 3; b++){ const x = 80 + b*120, y = baseY + Math.sin(t*2 + b)*2; if (paShip(ctx, x, y + 14, col, t*.25 + b*.37)) continue; ctx.fillStyle = '#5a4630'; ctx.strokeStyle = '#2a1f16'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 46, y); ctx.lineTo(x + 46, y); ctx.lineTo(x + 34, y + 12); ctx.lineTo(x - 34, y + 12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46); ctx.stroke(); ctx.fillStyle = '#efe4c8'; ctx.beginPath(); ctx.moveTo(x + 2, y - 44); ctx.quadraticCurveTo(x + 30, y - 30, x + 2, y - 10); ctx.fill(); ctx.stroke(); for (let i = 0; i < 4; i++) blitFig(ctx, figSprite('spear', col, 'idle'), x - 26 + i*16, y + 2, .5, false, 12, 37); }
    else if (FieldMarch.draw(ctx, { L, t, halt, col, y:baseY, cav:Horse.fac(G.pfac) })){} else { for (let i = 0; i < 9; i++){ const x = 60 + i*26, y = baseY + (i%2)*8 + (halt ? 0 : Math.abs(Math.sin(t*9 + i))*1.6); blitFig(ctx, figSprite(i%4===3 ? 'bow' : 'spear', col, !halt && Math.sin(t*9 + i) > 0 ? 'charge' : 'idle'), x, y, .6, false, 12, 37); }
      if (paReady() && paOk('t_roll')) paDraw(ctx, paAt('t_roll', halt ? 0 : (t*1.1) % 1), 22, baseY + 20, 92/PA_MAN.t_roll.w, false, col);
      const cv_ = CORPS_V[trekCorps]; if (cv_==='eleph') for (let i = 0; i < 2; i++) drawElephant(ctx, 190 + i*64, baseY + 22 + i*6, .7, false, col, t*4 + i); else if (cv_==='cav') for (let i = 0; i < 3; i++) blitFig(ctx, figSprite('cav', col, !halt && Math.sin(t*10 + i) > 0 ? 'a' : halt ? 'idle' : 'b'), 380 + i*44, baseY + 16 + (i%2)*8, .7, false, 28, 38);
      drawBanner(ctx, 120, baseY - 6, 56, col, t*5, -1, 0, .9); drawHorseman(ctx, 330, baseY + 14 + bob, .78, false, col, { t: t*5, g: t*2.2, run: !halt, wa: -1.0, weapon: rd ? rd.weapon : 'spear', horse: rd ? rd.horse : '#6a4326', look: rd });
      if (!halt) for (let k = 0; k < 3; k++){ const ag = (t*1.6 + k/3) % 1; puff(ctx, 296 - ag*30, baseY + 12 - ag*8, 5 + ag*12, .25*(1 - ag), '176,154,120'); } }
    // 날씨
    if (ev==='rain' || ev==='storm'){ ctx.strokeStyle = 'rgba(70,90,110,.55)'; ctx.lineWidth = 1; for (let i = 0; i < 70; i++){ const x = (i*53 + t*260) % (W + 60) - 30, y = (i*97 + t*520) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 13); ctx.stroke(); } ctx.fillStyle = ev==='storm' ? 'rgba(30,40,60,.28)' : 'rgba(60,70,90,.12)'; ctx.fillRect(0, 0, W, H); if (ev==='storm' && Math.sin(t*3.1) > .97){ ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(0, 0, W, H); } }
    if (ev==='snow'){ ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 90; i++){ const x = (i*71 + t*40 + Math.sin(t + i)*10) % W, y = (i*53 + t*70) % H; ctx.fillRect(x, y, 2, 2); } ctx.fillStyle = 'rgba(240,244,250,.3)'; ctx.fillRect(0, 0, W, H); }
    if (ev==='plague'){ ctx.fillStyle = 'rgba(255,190,90,.14)'; ctx.fillRect(0, 0, W, H); }
    if (ev==='tiger'){ const x = W - 150 + Math.sin(t*2)*10; ctx.fillStyle = '#c98a2a'; ctx.strokeStyle = '#2a1f16'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(x, 164, 20, 9, 0, 0, TWO_PI); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(x - 20, 158, 7, 0, TWO_PI); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#2a1f16'; for (let i = -1; i < 3; i++){ ctx.beginPath(); ctx.moveTo(x + i*8, 156); ctx.lineTo(x + i*8 + 2, 170); ctx.stroke(); } }
    if (ev==='fog') for (let i = 0; i < 9; i++) puff(ctx, (i*97 + t*18) % (W + 120) - 60, 90 + (i*41 % 90), 60, .34, '250,250,246');
    if (ev==='current'){ ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++){ const x = W - ((t*80 + i*110) % (W + 40)); ctx.beginPath(); ctx.moveTo(x, 190 + i*4); ctx.lineTo(x + 26, 190 + i*4); ctx.stroke(); } }
    st.raf = requestAnimationFrame(frame);
  };
  st.raf = requestAnimationFrame(frame);
}
