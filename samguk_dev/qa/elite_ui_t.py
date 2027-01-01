# 정예·부족 전쟁 화면 시험: 장수의 정예 청하기, 부족 창, 대연합 첩보와 대답, 부족 세력의 침공을 새 전투로 (서버 8123)
import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']);pg=await b.new_page(viewport={'width':412,'height':915});er=[];pg.on("pageerror",lambda e:er.append(str(e)[:300]))
    await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(1500)
    print('장수:',await pg.evaluate("""()=>{D.newGame('zhangliao',207,'real');const G=D.G;G.talks=[];G.trust=95;G.rank=3;let n=0;while(!G.myEl&&n++<40){G.ap=3;D.Elite.ask();}return [G.role,G.pfac,G.myEl,n]}"""))
    await pg.evaluate("D.G.talks=[];D.render();D.openTribes()");await pg.wait_for_timeout(500);await pg.screenshot(path='/tmp/el3.png')
    r=await pg.evaluate("""()=>{document.querySelectorAll('.sheet-bg,[class*=sheet]').forEach(x=>x.remove());D.newGame('yuanshao',200,'real');const G=D.G;G.talks=[];G.gold=5000;const P={g:'n',tgt:G.pfac,ks:['wuhuan','xiongnu'],at:D.mi()+3};G.trWar={plan:P,last:D.mi()};D.TribeWar.warn(P);D.render();return G.talks.length+' '+G.tr}""");await pg.wait_for_timeout(600);await pg.screenshot(path='/tmp/el4.png')
    print('연합:',await pg.evaluate("""()=>{const G=D.G;G.talks=[];const a=[D.tribeSt('wuhuan').rel,D.tribeSt('xiongnu').rel];for(const k of['wuhuan','xiongnu'])D.tribeSt(k).rel=-10;const P=G.trWar.plan;G.trWar.plan=null;D.TribeWar.burst(P,false);return [a,G.mnews.map(x=>x.t),D.aliveFacs().filter(f=>f.tribe).map(f=>[f.nm,f.ruler,D.totalTroops(f.id),Object.keys(f.ally)]),G.armies.filter(a=>/^tb_/.test(a.fac)).map(a=>[a.fac,a.to,a.troops,a.gens])]}"""))
    print('달 넘김:',await pg.evaluate("""()=>{const G=D.G;const o=[];for(let i=0;i<10;i++){D.monthStep(false);D.calendar(false);G.talks=[];o.push(D.aliveFacs().filter(f=>f.tribe).map(f=>f.nm+D.citiesOf(f.id).length+'/'+D.totalTroops(f.id)).join(' '));G.queue=[];}return o}"""))
    r=await pg.evaluate("""()=>{const G=D.G;D.newGame('yuanshao',200,'real');const H=D.G;H.talks=[];D.tribeSt('wuhuan').rel=-40;D.tribeSt('wuhuan').vas=0;const t=D.TribeWar.rise('wuhuan',false,H.pfac,true);if(!t)return'봉기 안 됨';const a=H.armies.find(x=>x.fac==='tb_wuhuan');a.state='siege';a.siege=1;a.eta=0;H.city=a.to;D.me().city=a.to;H.queue=[{kind:'siege',to:a.to,fac:a.fac}];H.talks=[];D.nextQueue();const B=H.battle;return B?{ps:B.ps,att:B.att.name,n:B.att.troops,hs:[B.att.hs,B.def.hs],el:[D.Elite.of(B,B.att.fid),D.Elite.of(B,B.def.fid)]}:'전투 없음'}""");print('침공:',json.dumps(r,ensure_ascii=False))
    for _ in range(8):
      if await pg.locator('#rtB').count(): break
      await pg.mouse.click(206,860);await pg.wait_for_timeout(600)
    await pg.screenshot(path='/tmp/el5.png')
    if await pg.locator('#rtB').count():
      await pg.locator('#rtB').click()
      for _ in range(50):
        f=[f for f in pg.frames if '/field/' in f.url]
        if f and await f[0].evaluate("()=>window.game?.state==='plan'"): break
        await pg.wait_for_timeout(1000)
      f=f[0];await pg.wait_for_timeout(1500);await pg.screenshot(path='/tmp/el6.png',timeout=120000)
      await f.evaluate("async()=>{await game.begin();game.command();game.b.begin('counter')}")
      print('부대:',await f.evaluate("()=>game.b.units.map(u=>(u.side.i?'적 ':'아 ')+u.name+' '+u.startMen+(u.elite>1?' ×'+u.elite.toFixed(2):'')).join(' · ')"))
      await f.evaluate("()=>{for(let t=0;t<900&&!game.b.result;t+=.05)game.b.step(.05)}");print('결과:',await f.evaluate("()=>JSON.stringify(game.b.result)"))
    print('오류',er[:5]);await b.close()
asyncio.run(main())
