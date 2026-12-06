import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader"])
    pg=await b.new_page(viewport={"width":412,"height":915},device_scale_factor=2); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1500)
    req={"v":2,"kind":"field","ps":"att","title":"t","battleId":"t","terrain":"plain","my":{"troops":6000,"name":"a","unit":"spear","general":{"gid":"p","name":"이현","m":80,"i":60,"l":70}},"foe":{"troops":6000,"name":"b","unit":"spear","general":{"gid":"guanyu","name":"관우","m":98,"i":72,"l":92}}}
    await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1200)
    await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(3500)
    await pg.evaluate("(()=>{const W=__api.W,c=__api.cam; (W.hazards||(W.hazards=[])).push({x:c.x+60,y:c.y-120,r:85,at:W.t+1.5,warn:1.5,dmg:0,burn:9,dps:0,cap:0}); window.__hz=W.hazards[W.hazards.length-1];})()")
    for k in range(9):
      await pg.wait_for_timeout(450 if k<3 else 1300); await pg.screenshot(path=f"/home/claude/fz_{k}.png")
      print(k, await pg.evaluate("(()=>{const W=__api.W,z=window.__hz;return [W.t.toFixed(1),z.at.toFixed(1),W.hazards.includes(z)]})()"))
    print(errs[:3]); await b.close()
asyncio.run(main())
