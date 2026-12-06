SETUP="""(()=>{const W=__api.W; W.allyAI=true; W.heroBot='rush'; const cx=375, cy=W.FH/2;
  for(let i=0;i<W.hi;i++){ if(!W.alive[i]) continue; const a=Math.random()*6.28, r=Math.sqrt(Math.random())*140; W.x[i]=W.px[i]=cx+Math.cos(a)*r; W.y[i]=W.py[i]=cy+Math.sin(a)*r*0.8; }
  for(const S of W.squads){ S.cx=cx; S.cy=cy; } const c=__api.cam; c.x=cx; c.y=cy; return [typeof render, typeof drawOverlay, typeof drawBg, typeof glC, typeof liteFx]; })()"""

MEAS2="""(async()=>{ const g=[]; let l=performance.now(); await new Promise(res=>{ const f=()=>{const t=performance.now(); g.push(t-l); l=t; if(g.length<30) requestAnimationFrame(f); else res();}; requestAnimationFrame(f);}); g.sort((a,b)=>a-b); const p=__api.perf; return [Math.round(g[15]), +p.simMs.toFixed(1), +p.drawMs.toFixed(1), p.P, p.OFX, p.CORPSE]; })()"""
