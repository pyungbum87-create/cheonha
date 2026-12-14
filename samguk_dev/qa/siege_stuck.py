# 공성·수성 8판(공·수 × 평지·산·강·관문) 끼임 측정. 서버 없이 Playwright route로 파일을 직접 내줌. 실행: python3 samguk_dev/qa/siege_stuck.py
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
CASES=[(ps,terr,wall) for ps in ("att","def") for terr,wall in (("plain",70),("mountain",70),("river",50),("pass",80))]
JS="""(()=>{const A=__api,W=A.W; W.heroBot='rush'; W.allyAI=true; const L=W.field&&W.field.wall; const wy=L?L.y:0;
 if(!W._st){W._st={px:new Float32Array(W.x.length),py:new Float32Array(W.y.length),still:new Float32Array(W.x.length)};}
 const st=W._st; let maxStuck=0, stuckN=0, band=0;
 for(let s=0;s<20*5&&!W.over;s++){ A.step(W); }
 for(let i=0;i<W.n;i++){ if(!W.alive[i]||W.die[i]>0) { st.still[i]=0; continue; }
   const d=Math.hypot(W.x[i]-st.px[i],W.y[i]-st.py[i]); st.px[i]=W.x[i]; st.py[i]=W.y[i];
   const busy=W.tgt[i]>=0 && W.alive[W.tgt[i]] && Math.hypot(W.x[W.tgt[i]]-W.x[i],W.y[W.tgt[i]]-W.y[i])<60;
   if(d<4 && !busy) st.still[i]+=5; else st.still[i]=0;
   if(st.still[i]>=15 && Math.abs(W.y[i]-wy)<260){ stuckN++; band++; } if(st.still[i]>maxStuck) maxStuck=st.still[i]; }
 const g=L&&L.gate; return [Math.round(W.t), W.counts, g?[g.hp|0,g.breached]:null, stuckN, W.over, (W.result||{}).why];})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for ps,terr,wall in CASES:
      q={"v":2,"kind":"siege","ps":ps,"title":"t","battleId":f"s-{ps}-{terr}","terrain":terr,"wall":wall,"my":{"troops":9000 if ps=="att" else 6000,"name":"아군","unit":"spear","general":G1},"foe":{"troops":6000 if ps=="att" else 9000,"name":"적군","unit":"spear","general":G2}}
      pg=await b.new_page(viewport={"width":412,"height":915}); await pg.route("http://localhost:8766/**", serve); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:120]))
      await pg.goto(URL); await pg.wait_for_timeout(1000)
      await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(q,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(900)
      await pg.evaluate("window.requestAnimationFrame=()=>0"); await pg.get_by_text("전투 시작").first.click()
      hist=[]
      for k in range(60):
        r=await pg.evaluate(JS); hist.append(r)
        if r[4]: break
      mx=max(h[3] for h in hist); br=next((h[0] for h in hist if h[2] and h[2][1]),None)
      print(ps,terr,"end",hist[-1][0],hist[-1][5],"lost?",hist[-1][1],"breach@",br,"maxStuck(15s+ near wall)",mx, "stuckSeries",[h[3] for h in hist][::3], errs[:2])
      await pg.close()
    await b.close()
asyncio.run(main())
