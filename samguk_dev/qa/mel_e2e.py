import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":412,"height":915},device_scale_factor=2)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto("http://localhost:8766/samguk/?dbg=1&oldbt=1"); await pg.wait_for_timeout(2500)
    await pg.locator("#qsMore").click(); await pg.locator("[data-scen=\"196\"]").click()
    await pg.get_by_role("button",name="장수",exact=True).first.click()
    await pg.get_by_text("난세로 들어간다").click(); await pg.wait_for_timeout(7000)
    r=await pg.evaluate("""(()=>{const G=D.G; const t=D.city(G.city); G.talks=[]; const e=t.adj.map(D.city).find(x=>x.owner&&x.owner!==G.pfac);
      t.troops=8000; const a=D.createArmy({fac:e.owner, gens:[], troops:7000, from:e.id, to:t.id, kind:'attack', food:4}); a.state='siege'; a.siege=1; a.eta=0;
      G.queue.push({kind:'siege', to:t.id, fac:e.owner}); D.nextQueue(); const B=G.battle; return {ps:B.ps, stage:B.stage, planDone:B.planDone}; })()""")
    print(r)
    for t in range(15):
      if not await pg.locator('#talk .tk-box').count() or not await pg.locator('#talk .tk-box').first.is_visible(): break
      await pg.mouse.click(206,860); await pg.wait_for_timeout(500)
    print("melee btn", await pg.locator('[data-melee]').count())
    await pg.evaluate("document.querySelector('[data-melee]').click()"); await pg.wait_for_timeout(800)
    await pg.screenshot(path="/home/claude/mel_pick.png")
    await pg.locator('[data-mh]').first.click(); await pg.wait_for_timeout(1500)
    fr=pg.frame_locator('iframe[src*="battle"]'); await fr.get_by_text("전투 시작").first.click(timeout=25000); await pg.wait_for_timeout(2500)
    await pg.screenshot(path="/home/claude/mel_play.png")
    frame=[f for f in pg.frames if 'battle' in f.url][0]
    print(await frame.evaluate("(()=>{const W=__api.W; return [W.def.melee, W.points.map(p=>p.name), W.counts]})()"))
    await frame.evaluate("""(()=>{const W=__api.W; W.allyAI=true; const h=W.heroI; for(let i=0;i<20*90&&!W.over;i++){ const P=W.points.filter(p=>p.owner!==0); const B=W.squads.find(S=>S.boss&&S.alive); let tg=P.length?P.sort((a,b)=>Math.hypot(a.x-W.x[h],a.y-W.y[h])-Math.hypot(b.x-W.x[h],b.y-W.y[h]))[0]:(B?{x:B.cx,y:B.cy}:null); if(tg){const dx=tg.x-W.x[h],dy=tg.y-W.y[h],d=Math.hypot(dx,dy); W.hin=d>25?[dx/d,dy/d]:[0,0];} __api.step(W);} })()""")
    await pg.wait_for_timeout(5500)
    await pg.screenshot(path="/home/claude/mel_res.png")
    await fr.locator('#extBack').click(); await pg.wait_for_timeout(2500)
    print(await pg.evaluate("JSON.stringify((()=>{const B=D.G.battle; return {melee:B.melee&&{done:B.melee.done,res:B.melee.res,lines:B.melee.lines}, stage:B.stage, done:B.done}})())"))
    await pg.screenshot(path="/home/claude/mel_back.png")
    print(errs)
    await b.close()
asyncio.run(main())
