import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for ps,terr,wall,kind in [("def","plain",70,"siege"),("att","plain",70,"siege"),("att","river",70,"siege"),("att","plain",0,"field"),("att","plain",0,"duel")]:
      pg=await b.new_page(viewport={"width":412,"height":915}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
      await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1500)
      req={"v":2,"kind":kind,"ps":ps,"title":"t","battleId":"t","terrain":terr,"wall":wall,"my":{"troops":7000,"name":"a","unit":"spear","general":{"gid":"p","name":"이현","m":80,"i":60,"l":70}},"foe":{"troops":7000,"name":"b","unit":"cav","general":{"gid":"guanyu","name":"관우","m":98,"i":72,"l":92}}}
      await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1200)
      await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(800)
      r=await pg.evaluate("""(()=>{const A=__api,W=A.W,i=W.heroI; const TY=['shield','spear','archer','cavalry','hero']; let bad=0,oob=0,n=0,ex=[];
        const inWall=()=>{const x=W.x[i],y=W.y[i]; for(const w of W.walls){const [wx,wy,ww,wh,tag,pass,kinds,only]=w; if(only&&!(W.side[i]===only.side&&only.kinds.has('hero'))) continue; if(pass===W.side[i]&&(!kinds||kinds.has('hero'))) continue; if(x>wx+2&&x<wx+ww-2&&y>wy+2&&y<wy+wh-2) return w;} return null;};
        const ws=W.walls.filter(w=>w[2]<2000);
        for(let k=0;k<120;k++){ const w=ws[k%Math.max(1,ws.length)]; if(w&&ws.length){ W.x[i]=w[0]+Math.random()*w[2]; W.y[i]=w[1]+(Math.random()<.5?-8:w[3]+8); } else { W.x[i]=20+Math.random()*710; W.y[i]=W.FH*(k%2?0.03:0.97); }
          A.step(W); if(inWall()) continue; const a=Math.random()*6.28; W.hin=[Math.cos(a),Math.sin(a)]; W.dodgeCd=0; W.fxq.length=0; A.enqueue?A.enqueue({k:'dodge'}):null; 
          if(!A.enqueue){ } for(let t=0;t<25;t++) A.step(W); n++; const iw=inWall(); if(iw){bad++; if(ex.length<3) ex.push([W.x[i]|0,W.y[i]|0,iw.slice(0,5).map(v=>typeof v=='number'?v|0:v)]);} if(W.x[i]<0||W.x[i]>750||W.y[i]<0||W.y[i]>W.FH){ oob++; if(ex.length<4) ex.push(['o',W.x[i]|0,W.y[i]|0]);} W.hin=[0,0]; }
        return {n,bad,oob,ex,FW:W.FW,FH:W.FH,hasEnq:!!A.enqueue};})()""")
      print(kind,ps,terr,json.dumps(r,ensure_ascii=False)[:400],errs[:2],flush=True); await pg.close()
    await b.close()
asyncio.run(main())
