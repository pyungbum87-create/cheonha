import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2)
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8767/index.html');await pg.wait_for_timeout(2500)
        await pg.screenshot(path='/tmp/g1.png')
        await pg.click('.opt >> nth=0');await pg.wait_for_timeout(400)
        await pg.screenshot(path='/tmp/g2.png')
        await pg.click('.opt >> nth=1');await pg.wait_for_timeout(300)
        # 빠르게 진행: 화면 그리기는 두고 계산만 앞당김
        async def adv(sec):
            await pg.evaluate(f"()=>{{const g=window.__game;for(let k=0;k<{int(sec*30)};k++){{if(g.paused||g.stage.phase!=='battle')break;g.stage.step(1/30);if(g.stage.wantsMid()){{g.mid();break}}if(g.stage.wantsLate()){{g.late();break}}}}}}")
            await pg.wait_for_timeout(700)
        await adv(9); await pg.screenshot(path='/tmp/g3.png')
        for _ in range(6):
            await adv(10)
            if await pg.locator('#sheet').is_visible(): break
        await pg.screenshot(path='/tmp/g4.png')
        if await pg.locator('#sheet .opt').count(): await pg.click('.opt >> nth=0')
        await adv(6); await pg.screenshot(path='/tmp/g5.png')
        for _ in range(10):
            await adv(10)
            if await pg.locator('#sheet').is_visible(): break
        if await pg.locator('#sheet .opt').count(): await pg.click('.opt >> nth=1')
        for _ in range(12):
            await adv(10)
            if await pg.locator('#again').count(): break
            if await pg.evaluate("()=>window.__game.stage.done()"): await pg.evaluate("()=>{const g=window.__game;g.stage.phase='end';g.report()}");break
        await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/g6.png')
        print(errs);await b.close()
asyncio.run(main())
