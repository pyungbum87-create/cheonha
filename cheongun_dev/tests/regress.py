# 회귀 테스트: 여정 16판 × 시드 3 + 프롤로그 + 내장 회귀. 결과 해시를 기준값과 비교
import asyncio,json,sys,os
from playwright.async_api import async_playwright
BASE='/home/claude/m1/tests/baseline.json'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg=await b.new_page(); errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(2500)
        r=await pg.evaluate('''(()=>{const J=__j,A=__api;const out={};
          for(let st=0;st<J.JST.length;st++){ J.jJump(st); const d=J.jDef();
            for(let sd=1;sd<=3;sd++){ const W=A.runHeadless(d,sd,{heroBot:"support",allyAI:true}); const R=W.result; out[st+":"+sd]=[R.hash,R.why,Math.round(R.t*10)/10,R.left.join("/")]; } }
          let reg=null; try{ reg=A.runRegression?String(JSON.stringify(A.runRegression())).slice(0,400):null }catch(e){ reg="ERR "+e.message }
          out.reg=reg; return out})()''')
        await pg.close()
        pg=await b.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html?dev=1'); await pg.wait_for_timeout(2500)
        await pg.evaluate('''(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.offsetParent&&x.textContent.includes("프롤로그"));b&&b.click()})()''')
        await pg.wait_for_timeout(1500)
        await pg.evaluate('''(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.offsetParent&&/전투 시작|출전/.test(x.textContent));b&&b.click()})()''')
        await pg.wait_for_timeout(5000)
        r['render_ok']=await pg.evaluate('!!(__api.W && __api.W.t>1)')
        await b.close()
    r['errors']=errs[:5]
    if '--save' in sys.argv: json.dump(r,open(BASE,'w'),ensure_ascii=False,indent=0); print('saved',len(r)); return
    B=json.load(open(BASE)); diff=[k for k in B if B.get(k)!=r.get(k)]
    print('DIFF',len(diff),diff[:10]); 
    for k in diff[:6]: print(k,B.get(k),'->',r.get(k))
    print('errors',errs[:3])
asyncio.run(main())
