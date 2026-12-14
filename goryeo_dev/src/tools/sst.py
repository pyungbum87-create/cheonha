import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8775/index.html'); await pg.wait_for_timeout(2000)
        await pg.click('#stGo'); await pg.wait_for_timeout(500); await pg.click('#skip'); await pg.wait_for_timeout(900)
        await pg.click(f'#sheet .opt >> nth={sys.argv[1]}'); await pg.wait_for_timeout(1000); await pg.click('#sheet .opt >> nth=2'); await pg.wait_for_timeout(1000)
        mid=sys.argv[2]
        r=await pg.evaluate(f"""()=>{{const g=window.__game,s=g.stage,out=[];for(let k=0;k<30*430;k++){{if(s.phase!=='battle')break;s.step(1/30);
          if(s.wantsMid()){{s.applyMid('{mid}');}} if(s.wantsLate())s.applyLate('keep'); if(k%(30*20)===0)out.push([s.t|0,s.alive[0],s.alive[1],Math.round(s.mor(0)),Math.round(s.mor(1))]); if(s.done()){{s.phase='end';break}}}}
          const r=s.result();return [r.g,s.t|0,r.kKill,r.gLoss,!!s.st.gRouted,!!s.st.kRouted,out]}}""")
        print(r, errs[:3]); await b.close()
asyncio.run(main())
