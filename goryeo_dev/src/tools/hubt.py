import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8790/index.html'); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/hub1.png')
        await pg.click('a.ch >> nth=0'); await pg.wait_for_timeout(2500)
        await pg.click('#stGo'); await pg.wait_for_timeout(500); await pg.click('#skip'); await pg.wait_for_timeout(900)
        for k in range(3):
            if await pg.locator('#sheet').is_visible() and await pg.locator('#sheet .opt').count(): await pg.click('#sheet .opt >> nth=0'); await pg.wait_for_timeout(1100)
        await pg.evaluate("()=>{const g=window.__game,s=g.stage;for(let k=0;k<30*5;k++)s.step(1/30);}"); await pg.wait_for_timeout(500)
        r=await pg.evaluate("()=>{const s=window.__game.stage;return [s.metaApplied,s.metaMor,s.hero&&s.hero.maxHp]}")
        await pg.evaluate("()=>{const g=window.__game;g.stage.phase='end';g.report();}"); await pg.wait_for_timeout(800)
        await pg.screenshot(path='/tmp/hub2.png')
        await pg.click('.mbAd'); await pg.wait_for_timeout(3400); await pg.click('#adMock .go'); await pg.wait_for_timeout(500)
        txt=await pg.inner_text('#metaBox'); print(r, txt.replace('\n',' | '))
        await pg.click('.mbBack'); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/hub3.png')
        await pg.click('.tabs button >> nth=1'); await pg.wait_for_timeout(400); await pg.click('[data-up="hp"]'); await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/hub4.png')
        print(await pg.inner_text('#pts'), errs[:3]); await b.close()
asyncio.run(main())
