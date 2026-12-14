import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8768/index.html'); await pg.wait_for_timeout(2500)
        for seed in (1,2,3):
            r=await pg.evaluate(f"""()=>{{const S=new window.__Stage({seed});S.setRole&&S.setRole('cmd');S.applyPre('deep','left');const out=[];let k=0;
              while(!S.done()&&k<30*430){{S.step(1/30);k++;if(k%(30*15)===0){{const A=S.army,c=S.cmd;out.push([S.t|0,S.groups[S.kG].mode,A.alive[c],A.y[c]|0,A.st[c]])}}
              if(S.wantsMid())S.applyMid('hold');else if(S.wantsLate())S.applyLate('keep');}}
              const r=S.result();return [r.g,Math.round(r.kDone*100),S.t|0,JSON.stringify(S.evs)]}}""")
            print(r)
        print(errs[:3]); await b.close()
asyncio.run(main())
