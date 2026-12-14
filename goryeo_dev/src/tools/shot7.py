import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8767/index.html'); await pg.wait_for_timeout(2000)
        await pg.click('#stGo'); await pg.wait_for_timeout(2500); await pg.screenshot(path='/tmp/gi1.png')
        await pg.wait_for_timeout(3500); await pg.screenshot(path='/tmp/gi2.png')
        pg2=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2); pg2.on('pageerror',lambda e:errs.append(str(e)))
        await pg2.goto('http://localhost:8768/index.html'); await pg2.wait_for_timeout(2000)
        await pg2.click('#stGo'); await pg2.wait_for_timeout(500); await pg2.click('#skip')
        for k in [1,0,0]:
            await pg2.wait_for_timeout(1000); await pg2.click(f'#sheet .opt >> nth={k}')
        await pg2.wait_for_timeout(500)
        r=await pg2.evaluate("""()=>{const g=window.__game,s=g.stage,H=s.hero,A=s.army;let k=0;for(;k<30*60;k++){
          let best=null,bd=1e9;for(let i=0;i<A.n;i++){if(A.alive[i]&&__TYPES[A.type[i]].team===1){const d=Math.hypot(A.x[i]-H.x,A.y[i]-H.y);if(d<bd){bd=d;best=i}}}
          if(best!=null&&bd>60){const dx=A.x[best]-H.x,dy=A.y[best]-H.y,d=Math.hypot(dx,dy);H.mx=dx/d;H.my=dy/d}else{H.mx=H.my=0}
          s.step(1/30); if(H.atkT>.24&&H.atkT<.3&&bd<90)break; if(s.wantsMid&&s.wantsMid()){g.mid();break}}
          g.focus=()=>[H.x,H.y,380]; g.speed=0; H.update=()=>{H.atkT=.27;H.fl=0}; const c=s.groups[s.kG]; return {t:s.t|0,atk:H.atkT,cmdMode:c.mode,cmdAlive:A.alive[s.cmd],cmdY:A.y[s.cmd]|0}}""")
        await pg2.wait_for_timeout(2500); await pg2.screenshot(path='/tmp/ha.png'); print(r, errs[:3]); await b.close()
asyncio.run(main())
