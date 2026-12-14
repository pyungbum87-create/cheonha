import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':520,'height':900})
        await pg.goto('http://localhost:8765/index.html');await pg.wait_for_timeout(2000)
        await pg.evaluate("()=>{window.__game.god=true;window.__game.frozen=true;window.__game.paused=true}")
        out=[]
        # for each dir: set velocity, step frames, grab run frame and attack frames
        for d,(vx,vy) in enumerate([(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1),(0,-1),(1,-1)]):
            await pg.evaluate(f"""()=>{{const p=window.__game.player;p.x=512;p.y=900;p.dir={d};p.vx={vx}*200;p.vy={vy}*200;p.attackT=-1;p.stride=0.3;
              window.__game.ents=window.__game.ents.filter(e=>e===p);window.__game.draw();}}""")
            await pg.locator('#cv').screenshot(path=f'/tmp/r{d}.png')
            await pg.evaluate("()=>{const p=window.__game.player;p.attackT=0.25;window.__game.draw()}")
            await pg.locator('#cv').screenshot(path=f'/tmp/k{d}.png')
        await b.close()
asyncio.run(main())
