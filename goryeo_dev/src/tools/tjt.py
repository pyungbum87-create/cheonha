import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
        await pg.goto('http://localhost:8776/index.html'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='/tmp/tj_0.png')
        await pg.click('#stGo'); await pg.wait_for_timeout(3500); await pg.screenshot(path='/tmp/tj_1.png')
        await pg.click('#skip'); await pg.wait_for_timeout(1200); await pg.screenshot(path='/tmp/tj_2.png')
        d1=sys.argv[1] if len(sys.argv)>1 else '0'; d2=sys.argv[2] if len(sys.argv)>2 else '1'
        await pg.click(f'#sheet .opt >> nth={d1}'); await pg.wait_for_timeout(1200); await pg.click(f'#sheet .opt >> nth={d2}'); await pg.wait_for_timeout(1200); await pg.click(f'#sheet .opt >> nth={sys.argv[3] if len(sys.argv)>3 else 0}'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/tj_3.png')
        bot=sys.argv[3] if len(sys.argv)>3 else '1'
        for n in range(8):
            r=await pg.evaluate(f"""()=>{{const g=window.__game,s=g.stage,H=s.hero,A=s.army,T=window.__TYPES;for(let k=0;k<30*20;k++){{if(g.paused||s.phase!=='battle')break;
              if('{bot}'==='1'&&H.alive){{let best=null,bd=1e9;for(let i=0;i<A.n;i++){{if(A.alive[i]&&T[A.type[i]].team===0&&!T[A.type[i]].civ){{const d=Math.hypot(A.x[i]-H.x,A.y[i]-H.y);if(d<bd){{bd=d;best=i}}}}}}
                if(best!=null&&bd>50){{const dx=A.x[best]-H.x,dy=A.y[best]-H.y,d=Math.hypot(dx,dy);H.mx=dx/d;H.my=dy/d}}else{{H.mx=H.my=0}} if(H.skCD<=0&&bd<150)s.heroSkill();}}
              s.step(1/30);if(s.wantsMid()){{g.mid();break}}if(s.wantsLate()){{g.late();break}}if(s.done()){{s.phase='end';g.report();break}}}}
              return [s.t|0,s.alive,Math.round(s.eMor),Math.round(s.aMor),s.st.gateOpen,s.st.wallTaken,s.st.withdraw,H.hp|0]}}""")
            print(n,r); await pg.wait_for_timeout(900); await pg.screenshot(path=f'/tmp/tj_b{n}.png')
            if await pg.locator('#sheet .opt').count() and await pg.locator('#sheet').is_visible():
                await pg.wait_for_timeout(1000); await pg.click('#sheet .opt >> nth=0'); await pg.wait_for_timeout(300)
            if await pg.evaluate("()=>window.__game.stage.phase!=='battle'"): break
        await pg.screenshot(path='/tmp/tj_r.png'); print(errs[:5]); await b.close()
asyncio.run(main())
