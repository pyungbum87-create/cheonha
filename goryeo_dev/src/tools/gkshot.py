import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8767/index.html'); await pg.wait_for_timeout(2000)
        await pg.click('#stGo'); await pg.wait_for_timeout(300)
        shots=[('camp',800,1000,500),('gw',260,700,520),('ge',1340,720,520),('south',800,1500,700)]
        for n,x,y,w in shots:
            await pg.evaluate(f"()=>{{const g=window.__game;g.cine=null;g.focus=()=>[{x},{y},{w}];g.view.snap=true}}")
            await pg.wait_for_timeout(1500); await pg.screenshot(path=f'/tmp/gk_{n}.png')
        r=await pg.evaluate("()=>{const s=window.__game.stage,A=s.army,T=window.__TYPES;const c={};for(let i=0;i<A.n;i++){if(!A.alive[i])continue;const k=T[A.type[i]].key+(A.sleep[i]?'_sleep':'')+'_vd'+A.vd[i]+'_lv'+A.lv[i];c[k]=(c[k]||0)+1}return c}")
        print(r, errs[:3]); await b.close()
asyncio.run(main())
