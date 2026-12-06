import asyncio,json,time,sys
from playwright.async_api import async_playwright
CASES=[("siege","att","plain",70),("siege","def","plain",70),("field","att","plain",0),("duel","att","plain",0)]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader"])
    for kind,ps,terr,wall in CASES:
      pg=await b.new_page(viewport={"width":412,"height":915}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
      await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1500)
      req={"v":2,"kind":kind,"ps":ps,"title":"t","battleId":"t","terrain":terr,"wall":wall,"boost":{"mine":True,"tac":"fire"} if kind=="field" else None,"my":{"troops":9000,"name":"a","unit":"spear","general":{"gid":"p","name":"이현","m":80,"i":60,"l":70}},"foe":{"troops":8000,"name":"b","unit":"spear","general":{"gid":"guanyu","name":"관우","m":98,"i":72,"l":92}}}
      await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1200)
      await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(500)
      await pg.evaluate("(()=>{const W=__api.W; W.heroBot='rush'; W.allyAI=true; window.__rf=0; window.__mx=0; let l=performance.now(); const f=()=>{const n=performance.now(); window.__mx=Math.max(window.__mx,n-l); l=n; window.__rf++; requestAnimationFrame(f)}; requestAnimationFrame(f); document.querySelector('#spdBtn')&&0;})()")
      last=None; stuck=0; t0=time.time(); log=[]
      while time.time()-t0<70:
        await asyncio.sleep(5)
        try: r=await asyncio.wait_for(pg.evaluate("(()=>{const W=__api.W; const r=[+W.t.toFixed(1), window.__rf, Math.round(window.__mx), W.over?1:0, (W.hazards||[]).length, W.squads.length]; window.__mx=0; return r})()"),10)
        except Exception as e: log.append(("HANG",str(e)[:80])); stuck+=1; 
        else:
          log.append(r)
          if r[3]: break
      print(kind,ps,log,errs[:3],flush=True); await pg.close()
    await b.close()
asyncio.run(main())
