import asyncio,json,sys,collections
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":412,"height":915},device_scale_factor=2)
        await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1800)
        req={"v":2,"kind":sys.argv[1],"ps":"att","title":"t","battleId":"t","terrain":"plain","wall":70,"my":{"troops":9000,"name":"a","unit":"spear","general":{"gid":"p","name":"이현","m":80,"i":60,"l":70},"helpers":[{"gid":"zhaoyun","name":"조운","m":96,"i":70,"l":80}]},"foe":{"troops":9000,"name":"b","unit":"cav","general":{"gid":"guanyu","name":"관우","m":98,"i":72,"l":92}}}
        await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1500)
        await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(3000)
        await pg.evaluate("(()=>{const W=__api.W; W.allyAI=true; W.heroBot='rush';})()")
        cdp=await pg.context.new_cdp_session(pg); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval",{"interval":500}); await cdp.send("Profiler.start")
        await pg.wait_for_timeout(10000)
        prof=(await cdp.send("Profiler.stop"))["profile"]
        nodes={n["id"]:n for n in prof["nodes"]}; cnt=collections.Counter(prof["samples"]); dt=prof["timeDeltas"]
        tot=collections.Counter()
        for nid,c in cnt.items():
            cf=nodes[nid]["callFrame"]; tot[(cf["functionName"] or "(anon)")+":"+str(cf["lineNumber"])]+=c
        s=sum(tot.values())
        for k,v in tot.most_common(6): print(f"{v*100/s:5.1f}% {k}")
        par={}
        for n in prof["nodes"]:
            for ch in n.get("children",[]): par[ch]=n["id"]
        pc=collections.Counter()
        for nid,c in cnt.items():
            if nodes[nid]["callFrame"]["functionName"]=="save":
                p=par.get(nid); chain=[]
                for _ in range(4):
                    if p is None: break
                    cf=nodes[p]["callFrame"]; chain.append(cf["functionName"]+":"+str(cf["lineNumber"])); p=par.get(p)
                pc[" < ".join(chain)]+=c
        for k,v in pc.most_common(5): print(v,k)
        await b.close()
asyncio.run(main())
