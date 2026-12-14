# 전체 검수: 장마다 처음부터 끝까지 자동으로 돌리며 오류·undefined/NaN·시간·등급·방향 어긋남을 셈
import asyncio, sys, json, re
from playwright.async_api import async_playwright
CASTLE = {'anyung', 'hh1', 'tongju'}
async def run(b, k):
    pg = await b.new_page(viewport={'width': 400, 'height': 860}, device_scale_factor=1); errs = []; bad = set()
    pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
    await pg.goto(f'http://localhost:8790/ch/{k}/index.html'); await pg.wait_for_timeout(1800)
    async def scan(tag):
        t = await pg.evaluate("()=>[...document.querySelectorAll('#sheet,#rep,#hud,#chips,#log,#story')].map(e=>e.innerText).join(' ')")
        for w in ('undefined', 'NaN', 'null'):
            if re.search(r'\b' + w + r'\b', t): bad.add(f'{tag}:{w}')
    await scan('story'); await pg.click('#stGo'); await pg.wait_for_timeout(600)
    if k == 'seohui':
        await pg.click('#opts .go'); 
        for _ in range(5): await pg.click('#opts .opt >> nth=0'); await pg.wait_for_timeout(200); await pg.click('#opts .go'); await pg.wait_for_timeout(200)
        await pg.wait_for_timeout(500); await scan('report'); g = await pg.evaluate("()=>document.querySelector('#rep .grade').textContent")
        await pg.close(); return dict(k=k, g=g, t=0, err=errs, bad=sorted(bad))
    if await pg.is_visible('#skip'): await pg.click('#skip'); await pg.wait_for_timeout(900)
    enemy = 0 if k in CASTLE else 1
    mis = [0, 0, 0, 0]; T = 0
    for n in range(60):
        if await pg.locator('#sheet').is_visible() and await pg.locator('#sheet .opt').count():
            await scan(f'sheet{n}'); await pg.click('#sheet .opt >> nth=0'); await pg.wait_for_timeout(1000); continue
        r = await pg.evaluate("""(E)=>{const g=window.__game,s=g.stage,H=s.hero,A=s.army,TY=window.__TYPES;let mm=0,mt=0,fl=0,fs=0;const PV=s.__pv||(s.__pv={});
          for(let k=0;k<30*10;k++){if(g.paused||s.phase!=='battle')break;
            if(H&&H.alive&&!H.commander){let best=null,bd=1e9;for(let i=0;i<A.n;i+=3){if(A.alive[i]&&TY[A.type[i]].team===E&&!A.lv[i]){const d=Math.hypot(A.x[i]-H.x,A.y[i]-H.y);if(d<bd){bd=d;best=i}}}
              if(best!=null&&bd>60){const dx=A.x[best]-H.x,dy=A.y[best]-H.y,d=Math.hypot(dx,dy);H.mx=dx/d*(E===0?1:1);H.my=dy/d}else{H.mx=H.my=0} if(H.skCD<=0&&bd<150&&s.heroSkill)s.heroSkill();}
            s.step(1/30);
            if(k%15===0)for(let i=0;i<A.n;i+=5){if(A.alive[i]&&A.wk[i]&&!A.lv[i]){fs++;if((PV[i]===1&&A.vd[i]===2)||(PV[i]===2&&A.vd[i]===1))fl++;PV[i]=A.vd[i];}else delete PV[i];}
            if(k%30===0)for(let i=0;i<A.n;i+=5){if(!A.alive[i]||!A.wk[i]||A.lv[i]||A.cl&&A.cl[i])continue;const dx=A.x[i]-A.ox[i],dy=A.y[i]-A.oy[i];if(Math.abs(dy)>Math.abs(dx)*1.6&&Math.abs(dy)>.4){mt++;const want=dy<0?1:2;if(A.vd[i]&&A.vd[i]!==want)mm++;}}
            if(s.wantsBoss&&s.wantsBoss()){g.bossSheet();break}if(s.wantsMid&&s.wantsMid()){g.mid();break}if(s.wantsLate&&s.wantsLate()){g.late();break}if(s.done()){s.phase='end';g.report();break}}
          return [s.phase,s.t,mm,mt,fl,fs]}""", enemy)
        mis[0] += r[2]; mis[1] += r[3]; mis[2] += r[4]; mis[3] += r[5]; T = r[1]
        if r[0] != 'battle': break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(700); await scan('report')
    g = await pg.evaluate("()=>{const e=document.querySelector('.grade');return e?e.textContent:'-'}")
    mb = await pg.evaluate("()=>{const e=document.getElementById('metaBox');return e?e.innerText.replace(/\\n/g,' '):'(없음)'}")
    await pg.close()
    return dict(k=k, g=g, t=round(T), facing=f"{mis[0]}/{mis[1]} flip {mis[2]}/{mis[3]}", err=errs[:2], bad=sorted(bad), meta=mb[:40])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for k in sys.argv[1:]:
            try: print(json.dumps(await run(b, k), ensure_ascii=False), flush=True)
            except Exception as e: print(k, 'FAIL', str(e)[:200], flush=True)
        await b.close()
asyncio.run(main())
