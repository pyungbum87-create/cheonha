import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':520,'height':900})
        await pg.goto('http://localhost:8765/index.html');await pg.wait_for_timeout(2000)
        await pg.evaluate("()=>{const g=window.__game;g.paused=true;g.ents=g.ents.filter(e=>e===g.player||e.constructor.name!=='Arrow')}")
        shots=[('dir=2;p.attackT=-1;p.vx=0;p.vy=0','i0'),('dir=6;p.side=1;p.attackT=-1;p.vx=0;p.vy=0','i1'),
               ('dir=2;p.attackT=0.03','f0'),('dir=2;p.attackT=0.12','f1'),('dir=2;p.attackT=0.22','f2'),('dir=2;p.attackT=0.38','f3'),('dir=1;p.attackT=0.22','f4')]
        for js,n in shots:
            await pg.evaluate("()=>{const g=window.__game,p=g.player;p.x=512;p.y=1180;p."+js+";g.draw()}")
            await pg.locator('#cv').screenshot(path=f'/tmp/{n}.png')
        await b.close()
asyncio.run(main())
