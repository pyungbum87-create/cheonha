import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8768/index.html'); await pg.wait_for_timeout(2000)
        await pg.click('#stGo'); await pg.wait_for_timeout(500); await pg.click('#skip'); await pg.wait_for_timeout(400)
        for k in [1,0,0]:
            await pg.wait_for_timeout(1000); await pg.click(f'#sheet .opt >> nth={k}')
        await pg.wait_for_timeout(500)
        for n,sec in enumerate([6,10]):
            await pg.evaluate(f"()=>{{const g=window.__game,s=g.stage;for(let k=0;k<{sec*30};k++)s.step(1/30);const c=s.groups[s.kC];g.focus=()=>[c.cx,c.cy,520];}}")
            await pg.wait_for_timeout(1500); await pg.screenshot(path=f'/tmp/z{n}.png')
        print(errs[:3]); await b.close()
asyncio.run(main())
