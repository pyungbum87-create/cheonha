import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':420,'height':860},device_scale_factor=2)
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
        await pg.goto('http://localhost:8765/index.html');await pg.wait_for_timeout(2500)
        await pg.screenshot(path='/tmp/s1.png')
        # move up-right & attack toward shields
        await pg.keyboard.down('w');await pg.keyboard.down('d');await pg.wait_for_timeout(1300)
        await pg.keyboard.up('d');await pg.wait_for_timeout(500);await pg.keyboard.up('w')
        await pg.click('#bBox')
        await pg.keyboard.press('j');await pg.wait_for_timeout(230)
        await pg.screenshot(path='/tmp/s2.png')
        await pg.wait_for_timeout(600);await pg.keyboard.press('j');await pg.wait_for_timeout(900)
        await pg.keyboard.press('c');await pg.wait_for_timeout(2000)
        await pg.screenshot(path='/tmp/s3.png')
        await pg.click('#bDemo');await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/s4.png')
        print('errors',errs)
        await b.close()
asyncio.run(main())
