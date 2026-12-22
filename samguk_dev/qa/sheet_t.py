import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":412,"height":915})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto("http://localhost:8766/samguk/_dbg.html?dbg=1"); await pg.wait_for_timeout(2500)
    await pg.locator("#qsMore").click(); await pg.locator("[data-scen=\"196\"]").click()
    await pg.get_by_role("button",name="군주",exact=True).first.click()
    await pg.get_by_text("난세로 들어간다").click(); await pg.wait_for_timeout(7000)
    r=await pg.evaluate("""(()=>{ const out={}; const SHEET_FN=D.SHEET_FN; const G=D.G; const c=G.city||Object.keys(G.cities)[0]; const foe=Object.values(G.cities).find(x=>x.owner&&x.owner!==G.pfac);
      const pid=Object.values(G.people).find(p=>p.alive&&p.fac===G.pfac&&p.id!==G.pid); const arm=G.armies[0];
      const args={facinfo:foe&&foe.owner, kidmarry:null, divorce:null, war:foe&&foe.id, campaign:foe&&foe.id, raise:foe&&foe.id, plot:foe&&foe.id, assign:c, appoint:c, court:null, courtPick:'dajun', aidReq:foe&&foe.owner, works:c, transport:c, person:G.pid, army:arm&&arm.id};
      for(const k of Object.keys(SHEET_FN)){ try{ document.querySelectorAll('.sheetbg,.sheet-bg,.bg').forEach(e=>e.remove()); SHEET_FN[k](args[k]); out[k]='ok'; }catch(e){ out[k]='ERR '+e.message; } }
      return out; })()""")
    print(json.dumps(r,ensure_ascii=False)); print(errs[:5]); await b.close()
asyncio.run(main())
