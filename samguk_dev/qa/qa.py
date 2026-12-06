import asyncio,json,sys,itertools
from playwright.async_api import async_playwright
def scen3():
    S=[]
    for terr,wall in [("plain",40),("plain",70),("plain",110),("mountain",70),("pass",90),("river",70)]:
        for ps in ["att","def"]:
            for ratio in [(9000,5000),(6000,6000)]:
                S.append(dict(kind="siege",ps=ps,tac=None,terr=terr,wall=wall,my=ratio[0],foe=ratio[1],mode="idle"))
    return S
def scen2():
    S=[]
    for kind,ps in [("siege","att"),("siege","def"),("field","att"),("field","def")]:
        for ratio in [(6000,6000),(1000,10000),(10000,1000),(9000,4000),(6000,9000)]:
            for mode in ["idle","bot"]:
                S.append(dict(kind=kind,ps=ps,tac=None,terr="plain",my=ratio[0],foe=ratio[1],mode=mode))
    for tac in [("fire",True),("fire",False)]:
        for ratio in [(6000,9000),(9000,4000)]:
            S.append(dict(kind="field",ps="att",tac=tac,terr="plain",my=ratio[0],foe=ratio[1],mode="bot"))
    for mm,fm in [(70,70),(60,99),(99,40)]:
        for mode in ["idle","bot"]:
            S.append(dict(kind="duel",ps="att",tac=None,terr="plain",my=5000,foe=5000,mode=mode,mm=mm,fm=fm))
    return S
def scen():
    S=[]
    for kind,ps in [("field","att"),("field","def"),("siege","att"),("siege","def"),("duel","att")]:
        tacs=[None] if kind!="field" else [None,("ambush",True),("ambush",False),("fire",True),("fire",False),("charge",True),("charge",False),("wall",True)]
        terrs=["plain","mountain"] if kind=="field" else ["plain"]
        for tac in tacs:
            for terr in terrs:
                if tac and terr!="plain": continue
                for ratio in ([(6000,9000),(9000,4000)] if kind!="duel" else [(5000,5000)]):
                    for mode in ["idle","bot"]:
                        S.append(dict(kind=kind,ps=ps,tac=tac,terr=terr,my=ratio[0],foe=ratio[1],mode=mode))
    return S
TERRS=["river","mountain","plain"]
def scen4():
    S=[]
    for terr in TERRS:
        for ps in ["att","def"]:
            for ratio in [(6000,6000),(9000,5000)]:
                for mode in ["idle","bot"]:
                    S.append(dict(kind="field",ps=ps,tac=None,terr=terr,my=ratio[0],foe=ratio[1],mode=mode))
    return S
async def run(b,sc):
    pg=await b.new_page(viewport={"width":412,"height":915})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:160]))
    await pg.goto("http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"); await pg.wait_for_timeout(1800)
    req={"v":2,"kind":sc["kind"],"ps":sc["ps"],"title":"검수","battleId":"qa","terrain":sc["terr"],"wall":sc.get("wall",70),"season":"봄","my":{"troops":sc["my"],"name":"아군","unit":"spear","morale":80,"train":50,"general":{"gid":"p","name":"이현","m":sc.get("mm",75),"i":60,"l":70},"helpers":[{"gid":"h1","name":"조운","m":90,"i":70,"l":80}],"hp":100},"foe":{"troops":sc["foe"],"name":"적군","unit":"cav","morale":80,"train":50,"general":{"gid":"e1","name":"문추","m":sc.get("fm",80),"i":40,"l":60},"hp":100}}
    if sc["tac"]: req["boost"]={"mine":sc["tac"][1],"tac":sc["tac"][0],"k":1.5}
    await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(req,ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(1500)
    await pg.get_by_text("전투 시작").first.click(); await pg.wait_for_timeout(800)
    bot = "true" if sc["mode"]=="bot" else "false"
    r=await pg.evaluate("""(bot)=>{const A=__api,W=A.W; W.allyAI=bot && !W.def.duel; W.heroBot=bot?'rush':null; let last=-1,stall=0,maxStall=0,trace=[];
      for(let i=0;i<20*600 && !W.over;i++){ A.step(W); if(i%200===0){ const tot=W.stats.lost[0]+W.stats.lost[1]; if(tot===last){stall+=10; maxStall=Math.max(maxStall,stall);} else stall=0; last=tot; const L=W.field&&W.field.wall; trace.push([W.t|0,W.counts[0],W.counts[1],L?Math.round(L.gate.hp):null]); } }
      const L=W.field&&W.field.wall;
      return {over:W.over, res:W.result?{win:W.result.win,why:W.result.why,t:W.result.t}:null, T:W.T, maxStall, counts:W.counts, gate:L?Math.round(L.gate.hp):null, ram:L&&L.ram?[L.ram.on,L.ram.hp]:null, trace:trace.filter((x,k)=>k%3===0).slice(0,40)};}""", sc["mode"]=="bot")
    await pg.close(); r["errs"]=errs; return r
async def main():
    only=sys.argv[1] if len(sys.argv)>1 else None
    S=scen2() if only=='full2' else scen3() if only=='castle' else scen4() if only=='terrain' else scen()
    if only and only not in ('full2','castle','terrain'): S=[s for s in S if s["kind"]+"_"+s["ps"]==only]
    out=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for sc in S:
            try: r=await run(b,sc)
            except Exception as e: r={"crash":str(e)[:200]}
            out.append({**sc,**r}); 
            print(sc["kind"],sc["ps"],sc["tac"],sc["terr"],sc.get("wall",""),sc["my"],sc["foe"],sc["mode"],"->",r.get("res"),"stall",r.get("maxStall"),"cnt",r.get("counts"),"gate",r.get("gate"),r.get("errs") or r.get("crash",""),flush=True)
        await b.close()
    json.dump(out,open('qa_out_%s.json'%(only or 'all'),'w'),ensure_ascii=False)
asyncio.run(main())
