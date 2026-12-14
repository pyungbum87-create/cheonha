import asyncio,sys
from playwright.async_api import async_playwright
d2=sys.argv[1] if len(sys.argv)>1 else 'front'; tag=sys.argv[2] if len(sys.argv)>2 else 'a'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2)
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8767/index.html');await pg.wait_for_timeout(1500)
        if tag=='a':
            # 시작 연출을 시계로 앞당겨 찍기
            for t,name in [(1.4,'i1'),(4.2,'i2'),(6.8,'i3'),(9.4,'i4'),(12.0,'i5')]:
                await pg.evaluate(f"()=>{{const g=window.__game; if(g.cine) g.cine.t={t}-0.05; g.view.snap=true;}}"); await pg.wait_for_timeout(900)
                await pg.screenshot(path=f'/tmp/{tag}_{name}.png')
        await pg.click('#skip'); await pg.wait_for_timeout(500); await pg.screenshot(path=f'/tmp/{tag}_b1.png')
        await pg.click('.opt >> nth=0');await pg.wait_for_timeout(400); await pg.screenshot(path=f'/tmp/{tag}_b2.png')
        k={'front':0,'left':1,'right':2,'rear':3,'decoy':4}[d2]
        await pg.click(f'.opt >> nth={k}');await pg.wait_for_timeout(300)
        async def adv(sec):
            await pg.evaluate(f"()=>{{const g=window.__game;for(let k=0;k<{int(sec*30)};k++){{if(g.paused||g.stage.phase!=='battle')break;g.stage.step(1/30);if(g.stage.wantsMid()){{g.mid();break}}if(g.stage.wantsLate()){{g.late();break}}}}}}")
            await pg.wait_for_timeout(900)
        n=0
        for sec in [12,6,6,6,8,8,10,10,10,10,10,10,10]:
            await adv(sec); n+=1; await pg.screenshot(path=f'/tmp/{tag}_c{n}.png')
            if await pg.locator('#sheet').is_visible() and await pg.locator('#sheet .opt').count():
                await pg.click('#sheet .opt >> nth=1' if n<5 else '#sheet .opt >> nth=0'); await pg.wait_for_timeout(300)
            if await pg.evaluate("()=>window.__game.stage.phase!=='battle'"): break
            if await pg.evaluate("()=>window.__game.stage.done()"): break
        await pg.evaluate("()=>{const g=window.__game;if(g.stage.phase==='battle'){g.stage.phase='end';g.report()}}"); await pg.wait_for_timeout(900)
        await pg.screenshot(path=f'/tmp/{tag}_r.png')
        print(errs);await b.close()
asyncio.run(main())
