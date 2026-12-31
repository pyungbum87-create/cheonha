import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={"width":412,"height":915},device_scale_factor=1)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto("http://localhost:8123/samguk/?dbg=1"); await pg.wait_for_timeout(2500)
    await pg.locator("#qsMore").click(); await pg.locator("[data-scen=\"196\"]").click()
    await pg.get_by_role("button",name="장수",exact=True).first.click()
    await pg.get_by_text("난세로 들어간다").click(); await pg.wait_for_timeout(7000)
    r=await pg.evaluate("""(()=>{const G=D.G; const t=D.city(G.city); G.talks=[]; const e=t.adj.map(D.city).find(x=>x.owner&&x.owner!==G.pfac); if(!e) return 'no foe';
      t.troops=8000; const a=D.createArmy({fac:e.owner, gens:[], troops:7000, from:e.id, to:t.id, kind:'attack', food:4}); a.state='siege'; a.siege=1; a.eta=0;
      G.queue.push({kind:'siege', to:t.id, fac:e.owner}); D.nextQueue(); const B=G.battle; if(!B) return 'no battle '+[G.pfac,t.owner,G.city,G.inArmy,G.role];
      return {ps:B.ps, sortie:B.sortie, field:B.field, log:B.log}; })()""")
    print(json.dumps(r,ensure_ascii=False))
    for step in ('성 밖 싸움','수성전'):
      for t in range(8):
        if await pg.locator('#rtB').count() or await pg.locator('#sortieB').count(): break
        await pg.mouse.click(206,860); await pg.wait_for_timeout(600)
      if step=='성 밖 싸움' and await pg.locator('#sortieB').count(): await pg.locator('#sortieB').click(); await pg.wait_for_timeout(500)
      if not await pg.locator('#rtB').count(): print('단추 없음', step); break
      await pg.locator('#rtB').click()
      for _ in range(40):
        fr=[f for f in pg.frames if '/field/' in f.url]
        if fr and await fr[0].evaluate("()=>window.game?.state==='plan'"): break
        await pg.wait_for_timeout(1000)
      if not [f for f in pg.frames if '/field/' in f.url]: await pg.screenshot(path='/tmp/t/real_fail.png'); print('안 열림', step, await pg.evaluate("D.G.battle&&D.G.battle.stage"), errs, [f.url for f in pg.frames]); break
      f=[f for f in pg.frames if '/field/' in f.url][0]; print(step,'→',await f.evaluate("()=>[game.b?.def?.id,game.plan.def.name,game.plan.def.hold||0,game.plan.def.own.army,game.plan.def.enemy,game.plan.def.own.flag,game.plan.def.eflag].join(' / ')"))
      await pg.wait_for_timeout(1500); await pg.screenshot(path=f"/tmp/t/real_{step[:1]}_plan.png",timeout=120000)
      await f.evaluate("async()=>{await game.begin();game.command();game.b.begin('counter')}"); await f.evaluate("()=>{for(let t=0;t<25&&!game.b.result;t+=.05)game.b.step(.05)}"); await pg.wait_for_timeout(5000); await pg.screenshot(path=f"/tmp/t/real_{step[:1]}.png",timeout=120000)
      await f.evaluate("()=>{const b=game.b;for(let t=0;t<900&&!b.result;t+=.05)b.step(.05)}"); await pg.wait_for_timeout(2500); await f.evaluate("()=>document.getElementById('report').click()"); await pg.wait_for_timeout(500)
      await f.evaluate("()=>[...document.querySelectorAll('#res button')].find(b=>/전략 화면/.test(b.textContent)).click()"); await pg.wait_for_timeout(2500)
      r=await pg.evaluate("(()=>{const B=D.G.battle; return B?{done:B.done, field:B.field, log:B.log.slice(-2), phase:D.G.phase}:{phase:D.G.phase}})()"); print(json.dumps(r,ensure_ascii=False),'iframe',await pg.locator('iframe[src*=field]').count())
      if r.get('done',True): break
    print('오류',errs); await b.close()
asyncio.run(main())
