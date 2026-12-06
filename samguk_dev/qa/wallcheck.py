import asyncio,json,sys
from playwright.async_api import async_playwright
CASES=[("att","plain",70),("def","plain",70),("att","plain",120),("def","plain",120),("att","river",70),("def","mountain",70),("att","pass",90)]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for ps,terr,wall in CASES:
            pg=await b.new_page(viewport={"width":412,"height":915}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
            await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1500)
            req={"v":2,"kind":"siege","ps":ps,"title":"t","battleId":"t","terrain":terr,"wall":wall,"my":{"troops":7000,"name":"a","unit":"spear","general":{"gid":"p","name":"이현","m":80,"i":60,"l":70}},"foe":{"troops":7000,"name":"b","unit":"cav","general":{"gid":"e","name":"장수","m":70,"i":60,"l":70}}}
            await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1200)
            await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(800)
            r=await pg.evaluate("""(()=>{const A=__api,W=A.W; W.allyAI=true; W.heroBot='rush'; const TY=['shield','spear','archer','cavalry','hero']; const bad={}; let n=0;
              for(let t=0;t<20*240 && !W.over;t++){ A.step(W); if(t%10) continue;
                for(let i=0;i<W.hi;i++){ if(!W.alive[i]||W.die[i]>0) continue; if(W.field.pin.has(i)) continue; const x=W.x[i],y=W.y[i];
                  for(const w of W.walls){ const [wx,wy,ww,wh,tag,pass,kinds,only]=w; if(only&&!(W.side[i]===only.side&&only.kinds.has(TY[W.type[i]]))) continue; if(pass===W.side[i]&&(!kinds||kinds.has(TY[W.type[i]]))) continue; if(x>wx+2&&x<wx+ww-2&&y>wy+2&&y<wy+wh-2){ const k=(tag||'r')+':'+W.side[i]+':'+TY[W.type[i]]; bad[k]=(bad[k]||0)+1; n++; if(n<6) bad['ex'+n]=[Math.round(x),Math.round(y),Math.round(wx),Math.round(wy),Math.round(ww),Math.round(wh),W.t|0]; } } } }
              return {n,bad,res:W.result&&W.result.why,t:W.t|0};})()""")
            print(ps,terr,wall,json.dumps(r,ensure_ascii=False)[:400],errs[:2],flush=True); await pg.close()
        await b.close()
asyncio.run(main())
