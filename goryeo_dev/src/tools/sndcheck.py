import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
        for port in (8768,8767):
            pg=await b.new_page(viewport={'width':400,'height':860}); errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
            await pg.goto(f'http://localhost:{port}/index.html'); await pg.wait_for_timeout(2000)
            await pg.mouse.click(200,300); await pg.click('#stGo'); await pg.wait_for_timeout(300)
            r=await pg.evaluate("""async()=>{const out={};SND.bgm('battle');await new Promise(r=>setTimeout(r,1500));out.ctx=PFX.context()&&PFX.context().state;out.music=SND.music&&SND.music.mood;
              for(const k of Object.keys(Sound.MAP)){try{SND.rate={};SND.fx(k,1)}catch(e){out.err=k+e}} SND.bgm('night');await new Promise(r=>setTimeout(r,800));SND.bgm('story');await new Promise(r=>setTimeout(r,800));out.t=PFX.context().currentTime;return out}""")
            print(port,r,errs[:3]); await pg.close()
        await b.close()
asyncio.run(main())
