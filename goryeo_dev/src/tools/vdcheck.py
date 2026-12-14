import asyncio,sys
from playwright.async_api import async_playwright
# 걷는 병사 중 '보는 방향'과 '실제로 가는 방향'이 어긋난 비율
JS="""(sec)=>{const g=window.__game,s=g.stage,A=s.army;let bad=0,tot=0;const k0=Math.round(sec*30);for(let k=0;k<k0;k++){ if(g.paused||s.phase!=='battle')break; const X=Float32Array.from(A.x),Y=Float32Array.from(A.y); s.step(1/30);
 if(k%10)continue; for(let i=0;i<A.n;i++){ if(!A.alive[i]||!A.wk[i]||A.st[i]!==0)continue; const dx=A.x[i]-X[i],dy=A.y[i]-Y[i],d=Math.hypot(dx,dy); if(d<.3)continue; tot++;
  const want=Math.abs(dy)>Math.abs(dx)*1.6?(dy<0?1:2):Math.abs(dx)>Math.abs(dy)*1.6?0:-1; if(want<0)continue; if(want!==A.vd[i]&&!(want===0&&A.vd[i]===0)) bad++; }}
 return {t:s.t|0,tot,badPct:+(bad/Math.max(1,tot)*100).toFixed(1)}}"""
async def main():
    url=sys.argv[1]; picks=[int(x) for x in sys.argv[2:]]
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(url); await pg.wait_for_timeout(2500); await pg.click('#stGo'); await pg.wait_for_timeout(500); await pg.click('#skip')
        for k in picks:
            await pg.wait_for_timeout(1100); await pg.click(f'#sheet .opt >> nth={k}')
        await pg.wait_for_timeout(600)
        for n in range(3): print(await pg.evaluate(JS,12))
        print(errs[:3]); await b.close()
asyncio.run(main())
