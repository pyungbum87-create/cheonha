import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':412,'height':860},device_scale_factor=2)
        await pg.goto('http://localhost:8766/index.html');await pg.wait_for_timeout(2000)
        await pg.evaluate("()=>{const g=window.__game;g.setup(1500);g.marching=true;for(let k=0;k<840;k++)g.step(1/60);g.hero.x=1024;g.hero.y=2150;g.camInit=false;g.input.cav=true;for(let k=0;k<70;k++)g.step(1/60);g.draw()}")
        await pg.screenshot(path='/tmp/m1.png')
        await pg.evaluate("()=>{const g=window.__game;for(let k=0;k<50;k++)g.step(1/60);g.draw()}")
        await pg.screenshot(path='/tmp/m2.png')
        await pg.evaluate("()=>{const g=window.__game;g.input.gen=true;for(let k=0;k<260;k++)g.step(1/60);g.draw()}")
        await pg.screenshot(path='/tmp/m3.png')
        await b.close()
asyncio.run(main())
