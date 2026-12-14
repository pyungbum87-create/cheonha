import asyncio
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
        await pg.wait_for_timeout(800)
        r=await pg.evaluate("""()=>{const g=window.__game,s=g.stage;let k=0,log=[];for(;k<30*60;k++)s.step(1/30);s.bossCharge();s.ev_b=1;for(k=0;k<30*20;k++){if(s.phase!=='battle')break;
          s.step(1/30);if(s.wantsBoss()){s.applyBoss('block');log.push('boss@'+(s.t|0));g.paused=false;s.camEv={x:s.army.x[s.boss],y:s.army.y[s.boss],until:s.t+99};break}
          if(s.wantsMid())s.applyMid(s.midOpts?s.midOpts[0]:'hold');}
          for(let j=0;j<30*4;j++)s.step(1/30);
          return {n:s.army.n,t:s.t|0,log,dust:(s.dusts||[]).length,stuck:(s.stuck||[]).length,boss:s.army.alive[s.boss],bossIn:!!s.st.bossIn}}""")
        print(r)
        await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/fx1.png')
        # frame time: 120 frames of render+step
        ft=await pg.evaluate("""async()=>{const ts=[];let last=performance.now();for(let i=0;i<90;i++){await new Promise(r=>requestAnimationFrame(r));const n=performance.now();ts.push(n-last);last=n}ts.sort((a,b)=>a-b);return [ts[45]|0,ts[80]|0]}""")
        await pg.evaluate("()=>{document.getElementById('sheet').style.display='none';document.getElementById('lowBtn').click()}"); await pg.wait_for_timeout(300)
        ft2=await pg.evaluate("""async()=>{const ts=[];let last=performance.now();for(let i=0;i<90;i++){await new Promise(r=>requestAnimationFrame(r));const n=performance.now();ts.push(n-last);last=n}ts.sort((a,b)=>a-b);return [ts[45]|0,ts[80]|0]}""")
        print('frame ms hi',ft,'low',ft2, errs[:3])
        await b.close()
asyncio.run(main())
