import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader'])
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8768/index.html'); await pg.wait_for_timeout(2500); await pg.mouse.click(200,300); await pg.wait_for_timeout(1500)
        r=await pg.evaluate("async()=>{const o={};SND.bgm('battle');await new Promise(r=>setTimeout(r,2500));for(const [k,a] of Object.entries(SND.au))o[k]=[a.paused,+a.volume.toFixed(2),a.currentTime|0,a.duration|0];return o}")
        print(r, errs[:3]); await b.close()
asyncio.run(main())
