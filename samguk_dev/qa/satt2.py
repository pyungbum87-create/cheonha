import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for ps,terr,wall,mt,ft,bot in [("att","plain",70,9000,6000,"idle"),("att","plain",70,9000,6000,"bot"),("att","plain",40,9000,6000,"idle"),("att","plain",110,10000,6000,"bot"),("att","river",70,9000,6000,"idle"),("att","plain",70,6000,7000,"bot")]:
      pg=await b.new_page(viewport={"width":412,"height":915}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
      await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1500)
      req={"v":2,"kind":"siege","ps":ps,"title":"t","battleId":"t","terrain":terr,"wall":wall,"my":{"troops":mt,"name":"a","unit":"spear","general":{"gid":"p","name":"이현","m":80,"i":60,"l":70}},"foe":{"troops":ft,"name":"b","unit":"spear","general":{"gid":"guanyu","name":"관우","m":98,"i":72,"l":92}}}
      await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1200)
      await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(800)
      r=await pg.evaluate("""(()=>{const A=__api,W=A.W; W.heroBot=%s; W.allyAI=%s; let bt=null,ls=null; const tl=[];
        for(let t=0;t<20*300 && !W.over;t++){ A.step(W); if(bt===null&&W.field.wall.gate.breached){bt=W.t|0;} if(bt!==null&&t%%60==0){ const P=(W.capP||[])[0]; const inside=W.squads.filter(S=>S.side===1&&S.alive&&S.ai&&S.ai.lastStand).reduce((a,S)=>a+S.alive,0); tl.push([W.t|0,W.counts[0],W.counts[1],inside,P?+(P.f.toFixed(2)):null]); } }
        return {why:W.result&&W.result.why,t:W.result&&W.result.t|0,bt,tl:tl.filter((x,k)=>k%%2==0).slice(0,14)};})()""" % ("'rush'" if bot=="bot" else "'idle'", "true" if bot=="bot" else "false"))
      print(ps,terr,wall,mt,ft,bot,json.dumps(r,ensure_ascii=False),errs[:2],flush=True); await pg.close()
    await b.close()
asyncio.run(main())
