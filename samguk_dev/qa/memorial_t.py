# 이름난 이의 죽음과 1주기·2주기: python3 memorial_t.py → /tmp/me_*.png (서버 8123)
import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':412,'height':915});er=[];pg.on("pageerror",lambda e:er.append(str(e)[:300]))
    await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(1500)
    print(await pg.evaluate("""()=>{const o=[],J=JSON.stringify;const tt=()=>D.G.talks.map(t=>t.title+': '+t.lines.map(l=>(l[0]||'-')+' '+l[1]).join(' / '));
      for(const [me,y,who,c] of [['liubei',207,'zhangfei','전사:장판'],['cao',200,'guojia','병사'],['cao',207,'zhouyu','병사'],['cao',207,'lvbu','처형'],['cao',207,'machao','병사'],['zhaoyun',207,'liubei','병사']]){
        D.newGame(me,y,'real');D.G.talks=[];const q=D.G.people[who];if(!q||!q.alive){o.push(me+' '+who+' 없음');continue}D.killNpc(q,c);o.push(me+' ▶ '+J(tt())+' 기일 '+J((D.G.evLater||[]).map(x=>[x.id,x.at-D.mi()])))}
      return o.join(' ~~ ')}"""))
    await pg.evaluate("()=>{D.newGame('liubei',207,'real');D.G.talks=[];D.killNpc(D.G.people.zhangfei,'전사:장판');D.render()}")
    for i in range(12):
      await pg.wait_for_timeout(900);await pg.screenshot(path=f'/tmp/me_{i}.png')
      if not await pg.evaluate("()=>D.G.talks.length"): break
      await pg.mouse.click(206,860)
    for n in (1,2):
      print(await pg.evaluate("""n=>{const G=D.G,L=G.evLater.find(x=>x.id==='anniv'+n);L.at=D.mi();const r=D.EvMemo.take();if(!r)return '안 나옴';G.event=r[0].id;G.ev=r[1];return r[0].t+' '+r[0].x()+' | '+r[0].c().map(c=>c.t).join(' / ')}""",n))
    print('오류',er);await b.close()
asyncio.run(main())
