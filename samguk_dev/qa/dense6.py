import asyncio,json,collections
from playwright.async_api import async_playwright
from dcommon import SETUP, MEAS2
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":412,"height":915})
    await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1800)
    req={"v":2,"kind":"field","ps":"att","title":"t","battleId":"t","terrain":"plain","my":{"troops":12000,"name":"a","unit":"spear","general":{"gid":"p","name":"이현","m":80,"i":60,"l":70}},"foe":{"troops":12000,"name":"b","unit":"spear","general":{"gid":"guanyu","name":"관우","m":98,"i":72,"l":92}}}
    await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1500)
    await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(1000)
    await pg.evaluate("__api.UI.hstop=performance.now()+1e9")
    await pg.evaluate(SETUP)
    # time raw sim steps (no render) dense
    r=await pg.evaluate("""(()=>{const A=__api,W=A.W; const t=[]; for(let k=0;k<200;k++){const a=performance.now(); A.step(W); t.push(performance.now()-a);} t.sort((a,b)=>a-b); return [t[100].toFixed(2), t[190].toFixed(2), t[199].toFixed(2), W.counts]})()""")
    print("step ms med/p95/max (desktop CPU)", r)
    await pg.evaluate(SETUP)
    cdp=await pg.context.new_cdp_session(pg); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval",{"interval":100}); await cdp.send("Profiler.start")
    await pg.evaluate("(()=>{const A=__api,W=A.W; for(let k=0;k<200;k++) A.step(W);})()")
    prof=(await cdp.send("Profiler.stop"))["profile"]
    nodes={n["id"]:n for n in prof["nodes"]}; cnt=collections.Counter(prof["samples"]); self_=collections.Counter()
    for nid,c in cnt.items():
      cf=nodes[nid]["callFrame"]; self_[(cf["functionName"] or "(anon)")+":"+str(cf["lineNumber"])]+=c
    s=sum(cnt.values()); [print(f"  {v*100/s:5.1f}% {k}") for k,v in self_.most_common(14)]
    par={}
    for n in prof["nodes"]:
      for ch in n.get("children",[]): par[ch]=n["id"]
    pc=collections.Counter()
    for nid,c in cnt.items():
      if nodes[nid]["callFrame"]["functionName"] in ("getBoundingClientRect","(anon)"):
        q=par.get(nid); ch=[]
        for _ in range(5):
          if q is None: break
          cf=nodes[q]["callFrame"]; ch.append((cf["functionName"] or "anon")+":"+str(cf["lineNumber"])); q=par.get(q)
        pc[nodes[nid]["callFrame"]["functionName"]+" < "+" < ".join(ch)]+=c
    [print(v,k) for k,v in pc.most_common(8)]
    await b.close()
asyncio.run(main())
