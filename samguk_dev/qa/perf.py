import asyncio,json,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--enable-gpu-rasterization"]); pg=await b.new_page(viewport={"width":412,"height":915},device_scale_factor=2)
        await pg.add_init_script("""(()=>{const R=window.requestAnimationFrame; window.__fr=[]; window.requestAnimationFrame=f=>R(t=>{const a=performance.now(); f(t); const d=performance.now()-a; if(window.__on) window.__fr.push(d);});})()""")
        await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1800)
        kind,ps=sys.argv[1],sys.argv[2]
        req={"v":2,"kind":kind,"ps":ps,"title":"t","battleId":"t","terrain":"plain","wall":70,"my":{"troops":9000,"name":"a","unit":"spear","general":{"gid":"p","name":"이현","m":80,"i":60,"l":70},"helpers":[{"gid":"zhaoyun","name":"조운","m":96,"i":70,"l":80}]},"foe":{"troops":9000,"name":"b","unit":"cav","general":{"gid":"guanyu","name":"관우","m":98,"i":72,"l":92}}}
        await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1500)
        await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(3000)
        # step timing
        st=await pg.evaluate("""(()=>{const A=__api,W=A.W; W.allyAI=true; W.heroBot='rush'; const ts=[]; for(let i=0;i<1200;i++){const a=performance.now(); A.step(W); ts.push(performance.now()-a);} ts.sort((a,b)=>a-b); return {avg:(ts.reduce((s,x)=>s+x,0)/ts.length).toFixed(2), p95:ts[Math.floor(ts.length*.95)].toFixed(2), max:ts[ts.length-1].toFixed(1), n:W.hi, t:W.t|0};})()""")
        await pg.evaluate("window.__on=1"); await pg.wait_for_timeout(8000)
        fr=await pg.evaluate("(()=>{const f=window.__fr.slice().sort((a,b)=>a-b); return {n:f.length, avg:(f.reduce((s,x)=>s+x,0)/f.length).toFixed(1), p95:f[Math.floor(f.length*.95)].toFixed(1), max:f[f.length-1].toFixed(1), over50:f.filter(x=>x>50).length}})()")
        print(kind,ps,'step',st,'frame',fr)
        await b.close()
asyncio.run(main())
