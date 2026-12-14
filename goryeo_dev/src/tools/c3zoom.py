import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2)
        await pg.goto('http://localhost:8769/index.html'); await pg.wait_for_timeout(2500); await pg.click('#stGo'); await pg.wait_for_timeout(500); await pg.click('#skip')
        for k in (0,0):
            await pg.wait_for_timeout(1100); await pg.click(f'#sheet .opt >> nth={k}')
        await pg.evaluate("()=>{const g=window.__game,s=g.stage;for(let k=0;k<90;k++)s.step(1/30);g.focus=()=>[roadX(s.colY+400)||1000,s.colY+400,480]}")
        await pg.wait_for_timeout(2500); await pg.screenshot(path='/tmp/c3z.png'); await b.close()
asyncio.run(main())
