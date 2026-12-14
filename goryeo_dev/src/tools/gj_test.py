import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2)
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
        await pg.goto('http://localhost:8768/index.html');await pg.wait_for_timeout(2000)
        await pg.click('#stGo'); await pg.wait_for_timeout(500); await pg.evaluate("()=>{const g=window.__game;g.cine.t=6.5}"); await pg.wait_for_timeout(1200); await pg.screenshot(path='/tmp/j0.png')
        await pg.click('#skip'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/j1.png')
        role=sys.argv[2] if len(sys.argv)>2 else '1'
        await pg.click(f'.opt >> nth={role}');await pg.wait_for_timeout(300); await pg.click('.opt >> nth=0');await pg.wait_for_timeout(300); await pg.click('.opt >> nth=0');await pg.wait_for_timeout(1000); await pg.screenshot(path='/tmp/jb.png')
        if role=='0':
            await pg.click('#cards button >> nth=0'); await pg.wait_for_timeout(200); await pg.mouse.click(120,420); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/jc.png')
            await pg.click('#cards button >> nth=3'); await pg.click('#orders button >> nth=0'); await pg.wait_for_timeout(300)
        keys=sys.argv[1] if len(sys.argv)>1 else ''
        async def adv(sec):
            r=await pg.evaluate(f"""()=>{{const g=window.__game,s=g.stage,H=s.hero;for(let k=0;k<{int(sec*30)};k++){{if(g.paused||s.phase!=='battle')break;
              if('{keys}'&&!H.commander){{const tgt=s.groups[s.kL];const dx=(tgt.cx||1500)-H.x,dy=(tgt.cy||1000)-H.y,d=Math.hypot(dx,dy)||1;H.mx=dx/d;H.my=dy/d;if(k%40==0)H.charge();if(k%15==0)H.attack();}}
              s.step(1/30);if(s.wantsMid()){{g.mid();break}}if(s.wantsLate()){{g.late();break}}}}return [s.t|0,s.alive,s.mors&&s.mors.map(v=>v|0),s.fleeN,s.fled,s.army.lost]}}""")
            await pg.wait_for_timeout(800); return r
        for n,sec in enumerate([8,8,10,10,15,15,20,20,30,30]):
            r=await adv(sec); print(n,r)
            await pg.screenshot(path=f'/tmp/j{n+2}.png')
            if await pg.locator('#sheet').is_visible() and await pg.locator('#sheet .opt').count(): await pg.click('#sheet .opt >> nth=0'); await pg.wait_for_timeout(300)
            if await pg.evaluate("()=>window.__game.stage.phase!=='battle'"): break
        await pg.evaluate("()=>{const g=window.__game;if(g.stage.phase==='battle'){g.stage.phase='end';g.report()}}"); await pg.wait_for_timeout(800)
        await pg.screenshot(path='/tmp/jr.png')
        print(errs[:5]);await b.close()
asyncio.run(main())
