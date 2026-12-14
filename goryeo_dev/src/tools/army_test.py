import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':412,'height':860},device_scale_factor=2)
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type in('error','warning') and errs.append(m.text))
        await pg.goto('http://localhost:8766/index.html');await pg.wait_for_timeout(3000)
        await pg.screenshot(path='/tmp/a1.png')
        await pg.wait_for_timeout(9000)
        await pg.screenshot(path='/tmp/a2.png')
        await pg.keyboard.press('c');await pg.wait_for_timeout(1800)
        await pg.screenshot(path='/tmp/a3.png')
        await pg.click('#bZoom');await pg.keyboard.press('g');await pg.wait_for_timeout(4000)
        await pg.screenshot(path='/tmp/a4.png')
        print(await pg.inner_text('#perf'));print(errs[:5])
        await b.close()
asyncio.run(main())
