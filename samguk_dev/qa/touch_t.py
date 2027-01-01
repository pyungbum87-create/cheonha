# 전투 손가락 조작 시험: 부대 위에서 두 손가락 확대·끌기에도 부대가 안 잡히고, 톡 누르면 잡히고, 둘러보기면 안 잡힌다 (서버 8123)
import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']);c=await b.new_context(viewport={'width':412,'height':915},has_touch=True,is_mobile=True);pg=await c.new_page();er=[];pg.on("pageerror",lambda e:er.append(str(e)[:300]))
    await pg.goto("http://localhost:8123/samguk/field/");await pg.wait_for_timeout(6000)
    await pg.evaluate("async()=>{document.getElementById('title').hidden=true;const B=[...document.querySelectorAll('#fights button')];B[B.length-3].click();await game.begin()}");await pg.wait_for_timeout(1500)
    S="()=>({sel:game.hud.sel&&game.hud.sel.name,z:+game.R.view.zoom.toFixed(2),x:+game.R.view.x.toFixed(0),cmd:game.b.units.filter(u=>!u.side.i).map(u=>u.tactic.id).join()})"
    Q="()=>{const l=game.hud.lb.find(l=>!l.u.side.i&&l.u.name==='중앙군');const r=l.box.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]}";q=await pg.evaluate(Q);cdp=await c.new_cdp_session(pg)
    async def T(t,pts):await cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    x,y=q;print('처음',await pg.evaluate(S))
    await T('touchStart',[(x,y)]);await T('touchStart',[(x,y),(x+40,y+40)])
    for k in range(8):await T('touchMove',[(x-k*6,y-k*6),(x+40+k*6,y+40+k*6)]);await pg.wait_for_timeout(20)
    await T('touchEnd',[(x-42,y-42)]);await T('touchEnd',[]);print('두 손가락 확대',await pg.evaluate(S))
    await T('touchStart',[(x,y)])
    for k in range(8):await T('touchMove',[(x+k*10,y)]);await pg.wait_for_timeout(20)
    await T('touchEnd',[]);print('한 손가락 끌기',await pg.evaluate(S));await pg.evaluate("()=>{game.R.view.zoom=1;game.R.view.x=game.R.view.z=0}");await pg.wait_for_timeout(700)
    x,y=await pg.evaluate(Q);await pg.touchscreen.tap(x,y);await pg.wait_for_timeout(500);print('톡',await pg.evaluate(S));await pg.screenshot(path='/tmp/sc_touch.png');await pg.evaluate("()=>game.hud.select(null)")
    await pg.touchscreen.tap(*(await pg.evaluate("()=>{const r=document.getElementById('look').getBoundingClientRect();return[r.x+20,r.y+20]}")));await pg.touchscreen.tap(x,y);await pg.wait_for_timeout(200);print('둘러보기 켜고 톡',await pg.evaluate(S))
    await pg.evaluate("()=>document.getElementById('zin').click()");print('＋',await pg.evaluate(S));print('오류',er);await b.close()
asyncio.run(main())
