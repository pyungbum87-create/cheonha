import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':420,'height':860},device_scale_factor=2)
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html');await pg.wait_for_timeout(2000)
        await pg.click('#bGod')
        await pg.keyboard.down('w');await pg.keyboard.down('d');await pg.wait_for_timeout(1500)
        await pg.keyboard.up('d');await pg.wait_for_timeout(300);await pg.keyboard.up('w')
        await pg.keyboard.press('j')
        for i in range(5):
            await pg.wait_for_timeout(85)
            await pg.locator('#cv').screenshot(path=f'/tmp/a{i}.png')
        await pg.click('#bDemo')
        for i in range(8):
            await pg.wait_for_timeout(1250 if i==0 else 2600)
            await pg.locator('#cv').screenshot(path=f'/tmp/d{i}.png')
        print('errors',errs)
        await b.close()
asyncio.run(main())
