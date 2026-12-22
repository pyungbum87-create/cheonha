import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={"width":412,"height":915}); pg=await ctx.new_page()
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto("http://localhost:8766/samguk/_dbg.html?dbg=1"); await pg.wait_for_timeout(2500)
    await pg.locator("#qsMore").click(); await pg.locator("[data-scen=\"196\"]").click(); await pg.get_by_role("button",name="군주",exact=True).first.click()
    await pg.get_by_text("난세로 들어간다").click(); await pg.wait_for_timeout(6000)
    # 일부러 망가뜨린 저장
    r=await pg.evaluate("""(()=>{const G=D.G; const k=Object.keys(localStorage).find(k=>k.includes('slot')||k.includes('sgtd_n5')); const c=Object.values(G.cities)[0]; c.troops=NaN; G.gold=NaN; G.armies.push({id:'zz',to:'nowhere',home:Object.keys(G.cities)[0],troops:NaN,state:'march',fac:G.pfac}); G.phase='weird';
      const fixed=D.SaveCheck? D.SaveCheck.repair(G) : (typeof SaveCheck!=='undefined'? SaveCheck.repair(G):'no'); return fixed;})()""")
    print(json.dumps(r,ensure_ascii=False)[:400]); print(errs[:3]); await b.close()
asyncio.run(main())
