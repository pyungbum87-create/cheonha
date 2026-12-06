import asyncio,json,sys
from playwright.async_api import async_playwright
SC=sys.argv[1] if len(sys.argv)>1 else "field"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader"]); pg=await b.new_page(viewport={"width":412,"height":915},device_scale_factor=2); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:300]))
    await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1500)
    req={"v":2,"kind":"melee","ps":"att","title":"허창 야전 난전","battleId":"m1","terrain":"plain","melee":{"scene":SC,"wx":"" if SC!="def" else "rock","tierName":"호각","tier":{"k":1,"cap":84,"dmg":2.5,"hp":100,"rein":[28],"T":80}},
      "my":{"troops":6000,"name":"a","unit":"spear","general":{"gid":"p","name":"이현","m":80,"i":60,"l":70}},"foe":{"troops":6000,"name":"b","unit":"spear","general":{"gid":"guanyu","name":"관우","m":98,"i":72,"l":92}}}
    await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1500)
    await pg.screenshot(path=f"/home/claude/mel_intro_{SC}.png")
    await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(2500)
    await pg.screenshot(path=f"/home/claude/mel_a_{SC}.png")
    print(await pg.evaluate("(()=>{const W=__api.W; return {pts:W.points.map(p=>[p.id,p.name,p.owner,p.img]), sq:W.squads.length, counts:W.counts, T:W.T, hero:W.heroI}})()"))
    # bot run
    r=await pg.evaluate("(()=>{const W=__api.W; W.allyAI=true; const h=W.heroI; let log=[]; for(let i=0;i<20*90&&!W.over;i++){ const P=W.points.filter(p=>p.owner!==0); const B=W.squads.find(S=>S.boss&&S.alive); let tg=P.length?P.sort((a,b)=>Math.hypot(a.x-W.x[h],a.y-W.y[h])-Math.hypot(b.x-W.x[h],b.y-W.y[h]))[0]:(B?{x:B.cx,y:B.cy}:null); if(tg){const dx=tg.x-W.x[h],dy=tg.y-W.y[h],d=Math.hypot(dx,dy); W.hin=d>25?[dx/d,dy/d]:[0,0];} if(i%20==0 && W.musou>=100) __api.enqueue({k:'musou'}); __api.step(W); if(i%200==0) log.push([W.t|0, W.points.map(p=>p.owner+':'+p.prog.toFixed(1)).join(','), Math.round(W.hp[h])]); } return {over:W.over, why:W.result&&W.result.why, t:W.result&&W.result.t, pts:W.points.map(p=>p.owner), lost:W.stats.lost, log}})()")
    print(json.dumps(r,ensure_ascii=False))
    await pg.wait_for_timeout(5000); await pg.screenshot(path=f"/home/claude/mel_end_{SC}.png"); print(errs)
    await b.close()
asyncio.run(main())
