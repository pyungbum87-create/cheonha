# 전투·일기토·행군 화면을 사진으로 확인: python3 scene_t.py → /tmp/sc_*.png (서버 8123)
import asyncio,json
from playwright.async_api import async_playwright
HIDE="setInterval(()=>document.querySelectorAll('.sheet-bg [data-close]').forEach(b=>/알겠다/.test(b.textContent)&&b.click()),200)"   # 도움말 창 닫기
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']);pg=await b.new_page(viewport={'width':412,'height':915});er=[];pg.on("pageerror",lambda e:er.append(str(e)[:300]));await pg.add_init_script(HIDE)
    await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(1500)
    r=await pg.evaluate("""()=>{D.newGame('liubei',207,'real');const G=D.G;G.talks=[];const t=D.city(G.city);t.troops=10000;const e=t.adj.map(D.city).find(c=>c.owner&&c.owner!==G.pfac);const gs=Object.values(G.people).filter(p=>p.fac==='wei'&&p.active&&p.alive).sort((a,b)=>b.m-a.m).slice(0,5);const a=D.createArmy({fac:'wei',gens:gs.map(g=>g.id),troops:20000,from:e.id,to:t.id,kind:'attack',food:5});a.state='siege';a.siege=1;a.eta=0;t.wall=0;G.queue=[{kind:'siege',to:t.id,fac:'wei'}];D.nextQueue();G.talks=[];D.render();return [G.battle.ps,G.battle.def.helpers,G.battle.att.helpers]}""");print(r)
    for _ in range(8):
      if await pg.locator('[data-plan=""]').count(): await pg.locator('[data-plan=""]').click();await pg.wait_for_timeout(300)
      if await pg.locator('#rtB').count(): break
      await pg.mouse.click(206,880);await pg.wait_for_timeout(500)
    await pg.screenshot(path='/tmp/sc_menu.png');await pg.locator('#rtB').click()
    for _ in range(60):
      f=[f for f in pg.frames if '/field/' in f.url]
      if f and await f[0].evaluate("()=>window.game?.state==='plan'"): break
      await pg.wait_for_timeout(1000)
    f=f[0];await pg.screenshot(path='/tmp/sc_plan.png',timeout=120000)
    await f.evaluate("async()=>{await game.begin()}");print('상태',await f.evaluate("()=>[game.state,game.speed,game.b.units.map(u=>(u.side.i?'적 ':'아 ')+u.name+' '+(u.general.known?u.general.name:'-')+(u.corp?'/'+u.corp:'')+' '+u.startMen).join(' · '),JSON.stringify(game.b.def.colors)].join('\\n')"))
    await pg.wait_for_timeout(3500);await pg.screenshot(path='/tmp/sc_map0.png',timeout=120000)
    await f.evaluate("()=>{game.b.begin('center');for(let t=0;t<45&&!game.b.result;t+=.05)game.b.step(.05)}");await pg.wait_for_timeout(3000);await pg.screenshot(path='/tmp/sc_map.png',timeout=120000)
    await f.evaluate("()=>game.show('hill')");await pg.wait_for_timeout(4000);await pg.screenshot(path='/tmp/sc_hill.png',timeout=120000)
    await f.evaluate("()=>game.show('watch')");await pg.wait_for_timeout(4000);await pg.screenshot(path='/tmp/sc_watch.png',timeout=120000)
    print('오류',er[:4]);await pg.close()
    pg=await b.new_page(viewport={'width':412,'height':915});pg.on("pageerror",lambda e:er.append(str(e)[:300]));await pg.add_init_script(HIDE);await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(1500)
    await pg.evaluate("""()=>{D.newGame('cao',207,'real');const G=D.G;G.talks=[];const t=D.city(G.city),e=D.citiesOf(G.pfac).flatMap(c=>c.adj.map(D.city)).find(c=>c.owner&&c.owner!==G.pfac);const s=e.adj.map(D.city).find(c=>c.owner===G.pfac);const a=D.createArmy({fac:G.pfac,gens:[G.pid],troops:9000,from:s.id,to:e.id,kind:'attack',food:6,player:true});D.trekStart([a.id],e.id);G.trek.road='main';G.trek.nodes=['inn'];D.render()}""")
    await pg.wait_for_timeout(5000);await pg.screenshot(path='/tmp/sc_trek.png')
    await pg.evaluate("""()=>{const G=D.G;G.trek=null;const a=G.armies.find(x=>x.player);a.state='siege';a.siege=1;a.eta=0;const t=D.city(a.to);const g=Object.values(G.people).find(p=>p.id==='guanyu');g.city=t.id;g.fac=t.owner;G.queue=[{kind:'siege',to:t.id,fac:G.pfac}];D.nextQueue();const B=G.battle;B.stage='unit';B.planDone=true;B.def.gid='guanyu';B.def.name='관우';G.talks=[];D.duelStart(B);G.talks=[];D.render()}""");await pg.wait_for_timeout(2500);await pg.screenshot(path='/tmp/sc_duel.png')
    await pg.evaluate("()=>{const c=document.querySelector('[data-dm=heavy]');c&&c.click()}");
    for k in range(5): await pg.screenshot(path=f'/tmp/sc_d{k}.png')
    await pg.wait_for_timeout(700);await pg.screenshot(path='/tmp/sc_duel2.png')
    for _ in range(3):
      if await pg.locator('#duelAuto').count(): await pg.locator('#duelAuto').click();await pg.wait_for_timeout(9000)
    await pg.screenshot(path='/tmp/sc_duel3.png');print('일기토 뒤',await pg.evaluate("()=>[D.G.battle&&D.G.battle.stage,!!document.querySelector('#rtB'),D.G.phase]"))
    print('오류',er[:4]);await b.close()
asyncio.run(main())
