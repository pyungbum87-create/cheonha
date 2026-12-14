import asyncio,sys
from playwright.async_api import async_playwright
async def run(b,port,picks):
    pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=1); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(f'http://localhost:{port}/index.html'); await pg.wait_for_timeout(2000)
    await pg.click('#stGo'); await pg.wait_for_timeout(500); await pg.click('#skip'); await pg.wait_for_timeout(900)
    for k in picks:
        if await pg.locator('#sheet').is_visible() and await pg.locator('#sheet .opt').count(): await pg.click(f'#sheet .opt >> nth={k}'); await pg.wait_for_timeout(1100)
    await pg.evaluate("()=>{const s=window.__game.stage;for(let k=0;k<30*35;k++)s.step(1/30);s.nearDefeat=()=>true;}")
    await pg.wait_for_timeout(1500)
    for _ in range(3):
        if await pg.locator('#sheet').is_visible() and await pg.locator('#sheet .opt').count(): await pg.click('#sheet .opt >> nth=0'); await pg.wait_for_timeout(1200)
    await pg.evaluate("()=>{window.__game.stage.nearDefeat=()=>true}"); await pg.wait_for_timeout(800)
    vis=await pg.is_visible('#adHelp')
    n0=await pg.evaluate("()=>window.__game.stage.army.n")
    if vis:
        await pg.click('#adHelp'); await pg.wait_for_timeout(3500); await pg.click('#adMock .go'); await pg.wait_for_timeout(600)
    n1=await pg.evaluate("()=>[window.__game.stage.army.n,window.__game.stage.adUsed,ADS.left(),window.__game.paused]")
    await pg.screenshot(path=f'/tmp/ad_{port}.png'); print(port,vis,n0,n1,errs[:2]); await pg.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for port,picks in ((8767,[0,0,0,0]),(8768,[1,0,0]),(8769,[0,0])): await run(b,port,picks)
        await b.close()
asyncio.run(main())
