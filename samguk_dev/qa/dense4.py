import asyncio,json
from playwright.async_api import async_playwright
exec(open('dense2.py').read().split('async def main')[0])
MEAS2="""(async()=>{ const g=[]; let l=performance.now(); await new Promise(res=>{ const f=()=>{const t=performance.now(); g.push(t-l); l=t; if(g.length<30) requestAnimationFrame(f); else res();}; requestAnimationFrame(f);}); g.sort((a,b)=>a-b); const p=__api.perf; return [Math.round(g[15]), +p.simMs.toFixed(1), +p.drawMs.toFixed(1), p.P, p.OFX, p.CORPSE]; })()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader"]); pg=await b.new_page(viewport={"width":412,"height":915},device_scale_factor=2)
    await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1800)
    req={"v":2,"kind":"field","ps":"att","title":"t","battleId":"t","terrain":"plain","my":{"troops":12000,"name":"a","unit":"spear","general":{"gid":"p","name":"이현","m":80,"i":60,"l":70}},"foe":{"troops":12000,"name":"b","unit":"spear","general":{"gid":"guanyu","name":"관우","m":98,"i":72,"l":92}}}
    await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1500)
    await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(1500)
    print("spread", await pg.evaluate(MEAS2))
    await pg.evaluate(SETUP); await pg.wait_for_timeout(300)
    for off in [[],["ov"],["gl"],["bg"],["ov","gl","bg"],[]]:
      await pg.evaluate(f"(()=>{{const s=__api.PERF_OFF; s.clear(); for(const k of {json.dumps(off)}) s.add(k);}})()")
      print("dense off",off, await pg.evaluate(MEAS2))
    await b.close()
asyncio.run(main())
