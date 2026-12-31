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
    r=await pg.evaluate("""(()=>{const G=D.G; const t=D.city(G.city); G.talks=[]; const e=t.adj.map(D.city).find(x=>x.owner&&x.owner!==G.pfac); if(!e) return 'no foe';
      t.troops=8000; const a=D.createArmy({fac:e.owner, gens:[], troops:7000, from:e.id, to:t.id, kind:'attack', food:4}); a.state='siege'; a.siege=1; a.eta=0;
      G.queue.push({kind:'siege', to:t.id, fac:e.owner}); D.nextQueue(); const B=G.battle; if(!B) return 'no battle '+[G.pfac,t.owner,G.city,G.inArmy,G.role];
      return {ps:B.ps, sortie:B.sortie, field:B.field, log:B.log}; })()""")
    print(json.dumps(r,ensure_ascii=False))
    for t in range(6):
      if await pg.locator('#sortieB').count(): break
      await pg.mouse.click(206,860); await pg.wait_for_timeout(600)
    await pg.screenshot(path="/home/claude/sortie1.png")
    print("button", await pg.locator('#sortieB').count())
    if await pg.locator('#sortieB').count():
      await pg.locator('#sortieB').click(); await pg.wait_for_timeout(500)
      print(await pg.evaluate("JSON.stringify({f:D.G.battle.field, log:D.G.battle.log.slice(-2)})"))
      await pg.locator('#rtB').click()
      fr=pg.frame_locator('iframe[src*="battle"]'); await fr.get_by_text("전투 시작").first.click(timeout=20000); await pg.wait_for_timeout(1200)
      frame=[f for f in pg.frames if 'battle' in f.url][0]
      print("kind", await frame.evaluate("[!!(__api.W.field && __api.W.field.wall), __api.W.def.title||0]"))
      await frame.evaluate("(()=>{const A=__api; A.W.heroBot='rush'; A.W.allyAI=true; for(let i=0;i<12000 && !A.W.over;i++) A.step(A.W);})()"); await pg.wait_for_timeout(5500)
      await fr.locator('#extBack').click(); await pg.wait_for_timeout(2500)
      print(await pg.evaluate("JSON.stringify((()=>{const B=D.G.battle; return B?{done:B.done, field:B.field, round:B.round, log:B.log.slice(-3), phase:D.G.phase}:{phase:D.G.phase}})())"))
      await pg.screenshot(path="/home/claude/sortie2.png")
    print(errs)
    await b.close()
asyncio.run(main())
