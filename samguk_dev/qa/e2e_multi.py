import asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":412,"height":915},device_scale_factor=2)
        errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        pg.on("console",lambda m: errs.append("c:"+m.text[:150]) if m.type=="error" else None)
        await pg.goto("http://localhost:8766/samguk/?dbg=1&oldbt=1"); await pg.wait_for_timeout(2500)
        await pg.locator("#qsMore").click(); await pg.locator("[data-scen=\"196\"]").click()
        await pg.get_by_role("button",name="장수",exact=True).first.click()
        await pg.get_by_text("난세로 들어간다").click(); await pg.wait_for_timeout(7000)
        await pg.evaluate("""(()=>{const G=D.G; const c=D.city(G.city); const e=c.adj.map(D.city).find(x=>x.owner&&x.owner!==G.pfac)||c.adj.map(D.city)[0]; G.troops=9000; G.talks=[]; D.beginRaise(e.id); const B=G.battle; B.def.gid=B.def.gid||'yanliang'; B.def.name=D.person(B.def.gid).n; B.def.st={m:60,i:40,l:60}; G.talks=[]; D.render(); })()""")
        await pg.wait_for_timeout(800)
        for t in range(6):
            if await pg.locator('#duelNow').count(): break
            await pg.mouse.click(206,860); await pg.wait_for_timeout(600)
        async def fight(btn, tag, bot):
            await pg.evaluate("window.__r=Math.random; Math.random=()=>0.01; document.querySelector('.sheet-bg')&&document.querySelector('.sheet-bg').remove(); document.getElementById('%s').click(); Math.random=window.__r"%btn); await pg.wait_for_timeout(2500)
            fr=pg.frame_locator('iframe[src*="battle"]'); await fr.get_by_text("전투 시작").first.click(timeout=20000); await pg.wait_for_timeout(1200)
            frame=[f for f in pg.frames if 'battle' in f.url][0]
            await frame.evaluate("(()=>{const A=__api; A.W.heroBot='rush'; A.W.allyAI=%s; for(let i=0;i<12000 && !A.W.over;i++) A.step(A.W);})()"%bot); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f"/home/claude/mm_{tag}.png")
            await fr.locator('#extBack').click(); await pg.wait_for_timeout(2500)
            st=await pg.evaluate("(()=>{const G=D.G,B=G.battle; return {phase:G.phase, done:B&&B.done, log:B&&B.log.slice(-2), frames:document.querySelectorAll('iframe').length, wrap:!!document.getElementById('rtWrap'), mor:B&&[B.att.morale,B.def.morale], tr:B&&[B.att.troops,B.def.troops]}})()")
            print(tag, json.dumps(st,ensure_ascii=False))
        # 일기토: 말 타고 겨루는 5합 (2027-01-01 난전식 일기토 삭제)
        await pg.evaluate("window.__r=Math.random; Math.random=()=>0.01; document.querySelector('.sheet-bg')&&document.querySelector('.sheet-bg').remove(); document.getElementById('duelNow').click(); Math.random=window.__r"); await pg.wait_for_timeout(1500)
        await pg.evaluate("D.G.talks=[];document.querySelectorAll('.sheet-bg,#tkBox').forEach(x=>x.remove());D.render()"); await pg.wait_for_timeout(500)
        await pg.locator('#duelAuto').click(); await pg.wait_for_timeout(9000)
        print('duel', json.dumps(await pg.evaluate("(()=>{const B=D.G.battle; return {done:B&&B.done, log:B&&B.log.slice(-2), again:!!(B&&B.ds)}; })()"),ensure_ascii=False))
        await pg.wait_for_timeout(2000)
        print('frames after', len([f for f in pg.frames if 'battle' in f.url]))
        for t in range(6):
            if await pg.locator('#rtB').count(): break
            await pg.mouse.click(206,860); await pg.wait_for_timeout(600)
        await fight('rtB','field','true')
        await pg.wait_for_timeout(2000)
        print('frames end', len([f for f in pg.frames if 'battle' in f.url]), 'errors', errs[:6])
        await b.close()
asyncio.run(main())
