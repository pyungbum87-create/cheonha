import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2)
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8767/index.html');await pg.wait_for_timeout(1500)
        await pg.click('#skip'); await pg.wait_for_timeout(300)
        await pg.click('.opt >> nth=0');await pg.wait_for_timeout(300); await pg.click('.opt >> nth=0');await pg.wait_for_timeout(300)
        async def adv(sec,keys=''):
            await pg.evaluate(f"""()=>{{const g=window.__game,s=g.stage,H=s.hero;for(let k=0;k<{int(sec*30)};k++){{if(g.paused||s.phase!=='battle')break;
              H.mx={1 if 'd' in keys else -1 if 'a' in keys else 0};H.my={-1 if 'w' in keys else 1 if 's' in keys else 0};const m=Math.hypot(H.mx,H.my);if(m){{H.mx/=m;H.my/=m;}}
              if('{keys}'.includes('k')&&k%40==0)H.charge(); if('{keys}'.includes('j')&&k%15==0)H.attack();
              s.step(1/30);if(s.wantsMid()){{g.mid();break}}if(s.wantsLate()){{g.late();break}}}}}}""")
            await pg.wait_for_timeout(900)
        await adv(2); await pg.screenshot(path='/tmp/h1.png')
        await adv(5,'w'); await pg.screenshot(path='/tmp/h2.png')
        await adv(4,'wk'); await pg.screenshot(path='/tmp/h3.png')
        for n in range(4,9):
            if await pg.locator('#sheet').is_visible(): await pg.click('#sheet .opt >> nth=0'); await pg.wait_for_timeout(300)
            await adv(4,'wkj'); await pg.screenshot(path=f'/tmp/h{n}.png')
        print(errs, await pg.evaluate("()=>{const H=window.__game.stage.hero;return [H.x|0,H.y|0,H.hp|0,H.kills,H.alive]}"));await b.close()
asyncio.run(main())
