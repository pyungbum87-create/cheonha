# 공성·수성 화면 캡처: python3 samguk_dev/qa/siege_shot.py att|def 5,60,100  → /tmp/t/gs_<att|def>_<초>.png
import asyncio,json,os,mimetypes,sys
from playwright.async_api import async_playwright
from urllib.parse import urlparse, unquote
async def serve(route):
  path=unquote(urlparse(route.request.url).path); f="/home/claude/cheonha"+path
  if f.endswith("/"): f+="index.html"
  if os.path.isfile(f): await route.fulfill(path=f, content_type=mimetypes.guess_type(f)[0] or "application/octet-stream")
  else: await route.fulfill(status=404, body="")
URL="http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"
G1={"gid":"p","name":"이현","m":80,"i":60,"l":70}; G2={"gid":"guanyu","name":"관우","m":98,"i":72,"l":92}
async def main():
  ps=sys.argv[1]; times=[int(x) for x in sys.argv[2].split(',')]
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--use-gl=swiftshader","--enable-webgl"])
    q={"v":2,"kind":"siege","ps":ps,"title":"t","battleId":f"g-{ps}","terrain":"plain","wall":70,"my":{"troops":9000 if ps=="att" else 6000,"name":"아군","unit":"spear","general":G1},"foe":{"troops":6000 if ps=="att" else 9000,"name":"적군","unit":"spear","general":G2}}
    pg=await b.new_page(viewport={"width":412,"height":915}); await pg.route("http://localhost:8766/**", serve)
    await pg.goto(URL); await pg.wait_for_timeout(1000)
    await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(q,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(900)
    await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(3000)
    for T in times:
      await pg.evaluate(f"(()=>{{const A=__api,W=A.W; W.heroBot='rush'; W.allyAI=true; while(W.t<{T}&&!W.over) A.step(W); const c=A.cam,g=W.field.wall.gate; A.UI.camAnim=null; c.follow=false; c.x=g.x; c.y=W.field.wall.y-60; c.zf=c.tz=1.6;}})()")
      await pg.wait_for_timeout(1800); os.makedirs("/tmp/t", exist_ok=True); await pg.screenshot(path=f"/tmp/t/gs_{ps}_{T}.png")
    await b.close()
asyncio.run(main())
