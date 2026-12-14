# 눈으로 검수: 장마다 시작·중반·후반·전체 보기 4장을 찍어 한 장으로 묶음
import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image
async def run(b, k):
    pg = await b.new_page(viewport={'width': 400, 'height': 860}, device_scale_factor=1)
    await pg.goto(f'http://localhost:8790/ch/{k}/index.html'); await pg.wait_for_timeout(1800)
    shots = []
    async def snap(n): p = f'/tmp/s_{k}_{n}.png'; await pg.screenshot(path=p); shots.append(p)
    await snap('story'); await pg.click('#stGo'); await pg.wait_for_timeout(2200); await snap('intro')
    if await pg.is_visible('#skip'): await pg.click('#skip'); await pg.wait_for_timeout(900)
    for _ in range(4):
        if await pg.locator('#sheet').is_visible() and await pg.locator('#sheet .opt').count(): await pg.click('#sheet .opt >> nth=0'); await pg.wait_for_timeout(1000)
    for sec in (25, 50, 70):
        await pg.evaluate(f"""()=>{{const g=window.__game,s=g.stage;for(let k=0;k<30*{sec}&&s.phase==='battle';k++){{s.step(1/30);if(g.paused)break;}}}}""")
        if await pg.locator('#sheet').is_visible() and await pg.locator('#sheet .opt').count(): await pg.click('#sheet .opt >> nth=0'); await pg.wait_for_timeout(900)
        await pg.wait_for_timeout(1500); await snap(f't{sec}')
    await pg.evaluate("()=>{window.__game.view.full=true}"); await pg.wait_for_timeout(2500); await snap('full')
    await pg.close()
    ims = [Image.open(p).resize((300, 645)) for p in shots]; o = Image.new('RGB', (300 * len(ims), 645))
    for i, im in enumerate(ims): o.paste(im, (i * 300, 0))
    o.save(f'/tmp/sheet_{k}.png')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for k in sys.argv[1:]:
            try: await run(b, k); print(k, 'ok', flush=True)
            except Exception as e: print(k, 'FAIL', str(e)[:150], flush=True)
        await b.close()
asyncio.run(main())
