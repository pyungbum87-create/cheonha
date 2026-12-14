import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for port,role in ((8768,1),(8767,None)):
            pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2); errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(f'http://localhost:{port}/index.html'); await pg.wait_for_timeout(2000)
            await pg.click('#stGo'); await pg.wait_for_timeout(500); await pg.click('#skip'); await pg.wait_for_timeout(400)
            picks=[role,0,0] if role is not None else [0,0]
            for k in picks:
                await pg.wait_for_timeout(1000); await pg.click(f'#sheet .opt >> nth={k}')
            await pg.wait_for_timeout(800)
            r=await pg.evaluate("""()=>{const g=window.__game,s=g.stage,H=s.hero;let used=0,k=0;for(;k<30*70;k++){if(s.phase!=='battle'||g.paused)break;
              let best=null,bd=1e9;for(let i=0;i<s.army.n;i++){if(s.army.alive[i]&&!s.army.lv[i]&&__TYPES[s.army.type[i]].team===1){const d=Math.hypot(s.army.x[i]-H.x,s.army.y[i]-H.y);if(d<bd){bd=d;best=i}}}
              if(best!=null&&bd>40){const dx=s.army.x[best]-H.x,dy=s.army.y[best]-H.y,d=Math.hypot(dx,dy);H.mx=dx/d;H.my=dy/d}else{H.mx=H.my=0}
              if(H.skCD<=0&&bd<200){s.heroSkill();used++}
              s.step(1/30);if(s.wantsMid&&s.wantsMid()){g.mid();break}}return {t:s.t|0,kills:H.kills,alive:H.alive,used,hp:H.hp|0}}""")
            await pg.wait_for_timeout(600); await pg.screenshot(path=f'/tmp/sk_{port}.png')
            print(port,r,errs[:3]); await pg.close()
        await b.close()
asyncio.run(main())
