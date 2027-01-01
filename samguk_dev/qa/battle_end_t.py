# (서버 8123) 전투 끝까지: 여러 상황을 실제로 열고 끝내 결과가 반영되는지
import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    for who,to,att,tr,foe,wall in(('sunquan','jx','def',9000,16000,0),('cao','rn','def',12000,7000,70),('zhangliao',None,'def',5000,5000,50),('liubei',None,'def',3000,15000,60)):
      pg=await b.new_page(viewport={'width':412,'height':915});er=[];pg.on("pageerror",lambda e:er.append(str(e)[:250]))
      await pg.add_init_script("setInterval(()=>document.querySelectorAll('.sheet-bg [data-close]').forEach(b=>/알겠다/.test(b.textContent)&&b.click()),200)")
      await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(1500)
      r=await pg.evaluate("""([w,to,tr,foe,wall])=>{D.newGame(w,207,'real');const G=D.G;G.talks=[];const t=D.city(G.city);t.troops=tr;t.wall=wall;const e=D.aliveFacs().filter(f=>f.id!==G.pfac)[0].id,ec=D.citiesOf(e)[0];const a=D.createArmy({fac:e,gens:[],troops:foe,from:ec.id,to:t.id,kind:'attack',food:5});a.state='siege';a.siege=1;a.eta=0;G.queue=[{kind:'siege',to:t.id,fac:e}];D.nextQueue();G.talks=[];D.render();return [t.n,G.battle&&G.battle.ps]}""",[who,to,tr,foe,wall])
      for _ in range(8):
        if await pg.locator('[data-plan=""]').count():await pg.locator('[data-plan=""]').click();await pg.wait_for_timeout(300)
        if await pg.locator('#rtB').count():break
        await pg.mouse.click(206,880);await pg.wait_for_timeout(400)
      await pg.locator('#rtB').click();f=None
      for _ in range(50):
        L=[f for f in pg.frames if '/field/' in f.url]
        if L and await L[0].evaluate("()=>window.game?.state==='plan'"):f=L[0];break
        await pg.wait_for_timeout(800)
      await f.evaluate("async()=>{await game.begin();game.b.begin('pincer');for(let t=0;t<1500&&!game.b.result;t+=.05)game.b.step(.05)}");await pg.wait_for_timeout(3500)
      kind=await f.evaluate("()=>game.b.def.id+' '+JSON.stringify(game.b.result)");await pg.screenshot(path=f'/tmp/sc_end_{who}.png',timeout=90000)
      await f.evaluate("()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='결과 보기').click()");await pg.wait_for_timeout(1500);btn=await f.evaluate("()=>[...document.querySelectorAll('#res button')].filter(b=>b.offsetWidth).map(b=>b.textContent)");await f.evaluate("()=>{const b=[...document.querySelectorAll('#res button')].filter(b=>b.offsetWidth).pop();b&&b.click()}");await pg.wait_for_timeout(2500)
      print(who,r,kind,btn,await pg.evaluate("()=>{const B=D.G.battle;return [D.G.phase,B&&B.done,B&&B.log.slice(-1),document.querySelectorAll('iframe').length]}"),er[:3]);await pg.close()
    await b.close()
asyncio.run(main())
