import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':412,'height':860},device_scale_factor=1)
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8766/index.html');await pg.wait_for_timeout(2000)
        for n in (800,2500,4000):
            # 화면 그리기 없이 계산만 측정(실제 폰 GPU와 무관한 부분)
            r=await pg.evaluate(f"""()=>{{const g=window.__game;g.setup({n});g.marching=true;
              for(let k=0;k<1000;k++)g.step(1/60);g.hero.y=1950;g.draw();
              const t=performance.now();for(let k=0;k<120;k++)g.step(1/60);const sim=(performance.now()-t)/120;
              const t2=performance.now();for(let k=0;k<30;k++)g.draw();g.r.gl.finish();const dr=(performance.now()-t2)/30;
              let a=0;for(let i=0;i<g.army.n;i++)a+=g.army.alive[i];return [sim.toFixed(2),dr.toFixed(1),a];}}""")
            print(n,'계산ms',r[0],'그리기(소프트웨어GPU)ms',r[1],'생존',r[2])
        await pg.screenshot(path='/tmp/p1.png')
        print(errs[:3]);await b.close()
asyncio.run(main())
