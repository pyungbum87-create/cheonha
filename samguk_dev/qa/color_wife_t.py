# 세력 색이 땅 주인이 바뀌어도 그대로인지, 부인에게 의형제 제안이 안 뜨는지 (서버: /home/claude/cheonha 에서 python3 -m http.server 8123)
import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={"width":412,"height":915});er=[];pg.on("pageerror",lambda e:er.append(str(e)[:200]))
    await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(2500)
    await pg.locator("#qsMore").click();await pg.locator('[data-scen="196"]').click()
    await pg.get_by_role("button",name="장수",exact=True).first.click();await pg.get_by_text("난세로 들어간다").click();await pg.wait_for_timeout(5000)
    print('D', await pg.evaluate("()=>Object.keys(D).join(' ')"))
    print(await pg.evaluate("""()=>{const G=D.G,cols=()=>Object.fromEntries(Object.values(G.facs).filter(f=>f.alive).map(f=>[f.id,f.color]));D.render();const a=cols(),ids=Object.keys(a),seen=[];
      for(let t=0;t<40;t++){for(const c of Object.values(G.cities))if(c.owner&&Math.random()<.25)c.owner=ids[Math.random()*ids.length|0];D.render();const n=cols();for(const k in a)if(G.facs[k].cset&&n[k]!==a[k])seen.push([t,k,a[k],n[k]]);Object.assign(a,n);}
      return JSON.stringify({바뀐색:seen.length,예:seen.slice(0,3)})}"""))
    print('오류',er);await b.close()
asyncio.run(main())
