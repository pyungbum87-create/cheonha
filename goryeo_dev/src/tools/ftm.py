import asyncio,sys
from playwright.async_api import async_playwright
async def run(b,port):
    pg=await b.new_page(viewport={'width':400,'height':860},device_scale_factor=2)
    await pg.goto(f'http://localhost:{port}/index.html'); await pg.wait_for_timeout(2000)
    await pg.click('#stGo'); await pg.wait_for_timeout(500); await pg.click('#skip'); await pg.wait_for_timeout(400)
    for k in [1,0,0]:
        await pg.wait_for_timeout(1000); await pg.click(f'#sheet .opt >> nth={k}')
    await pg.wait_for_timeout(500)
    await pg.evaluate("()=>{const s=window.__game.stage;for(let k=0;k<30*60;k++){s.step(1/30);if(s.wantsMid&&s.wantsMid())s.applyMid&&s.applyMid('hold')}}")
    ft=await pg.evaluate("""async()=>{const s=window.__game.stage,ts=[];let st=0;for(let i=0;i<60;i++){const a=performance.now();s.step(1/30);st+=performance.now()-a}
      let last=performance.now();for(let i=0;i<60;i++){await new Promise(r=>requestAnimationFrame(r));const n=performance.now();ts.push(n-last);last=n}ts.sort((a,b)=>a-b);return {step:+(st/60).toFixed(2),frame:ts[30]|0}}""")
    await pg.close(); return ft
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for port in (8790,8768,8790,8768): print(port,await run(b,port))
        await b.close()
asyncio.run(main())
