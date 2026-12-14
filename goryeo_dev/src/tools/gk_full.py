import asyncio,json,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':500,'height':900},device_scale_factor=2)
        await pg.goto('http://localhost:8767/index.html');await pg.wait_for_timeout(1500)
        await pg.click('#stGo'); await pg.wait_for_timeout(500); await pg.click('#skip'); await pg.wait_for_timeout(300)
        await pg.click('.opt >> nth=0');await pg.wait_for_timeout(300); await pg.click('.opt >> nth=0');await pg.wait_for_timeout(300)
        out=sys.argv[1] if len(sys.argv)>1 else '/tmp/full.png'
        js=sys.argv[2] if len(sys.argv)>2 else ''
        await pg.evaluate("()=>{const g=window.__game;"+js+"}")
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=out)
        print(await pg.evaluate("()=>{const v=window.__game.view;return [v.cam.x,v.cam.y,v.cz,v.dpr]}"))
        await b.close()
asyncio.run(main())
