import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':520,'height':900})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
        await pg.goto('http://localhost:8765/index.html');await pg.wait_for_timeout(2500)
        await pg.locator('#cv').screenshot(path='/tmp/v1.png')
        await pg.evaluate("()=>{window.__game.god=true}")
        await pg.keyboard.down('s');await pg.wait_for_timeout(300);await pg.keyboard.up('s');await pg.keyboard.press('j');await pg.wait_for_timeout(250)
        await pg.locator('#cv').screenshot(path='/tmp/v2.png')
        await pg.wait_for_timeout(800)
        await pg.locator('#cv').screenshot(path='/tmp/v3.png')
        await pg.keyboard.down('w');await pg.wait_for_timeout(2300);await pg.keyboard.up('w')
        for i in range(6): await pg.keyboard.press('j');await pg.wait_for_timeout(500)
        await pg.locator('#cv').screenshot(path='/tmp/v4.png')
        print(errs);await b.close()
asyncio.run(main())
