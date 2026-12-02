# 2장 밸런스: 판마다 시드 4개, 주인공 자동(support). 목표: 4회 중 3회 이상 승리
import asyncio,sys
from playwright.async_api import async_playwright
BOT=sys.argv[1] if len(sys.argv)>1 else "support"
FROM=sys.argv[2] if len(sys.argv)>2 else "26"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg=await b.new_page(); errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(2500)
        r=await pg.evaluate('''((BOT)=>{const J=__j,A=__api;const out=[];
          for(let st='''+FROM+''';st<J.JST.length;st++){ J.jJump(st); const d=J.jDef(); const rs=[]; let peak=0;
            for(let sd=1;sd<=4;sd++){ const W=A.createWorld(d,sd,{heroBot:BOT,allyAI:true}); let pk=0; while(!W.over && W.t<W.T+1){A.step(W); if(W.counts[1]>pk)pk=W.counts[1];} peak=Math.max(peak,pk);
              const R=W.result; rs.push((R.win?A.winGrade(W).t:"패")+"/"+R.why+"/"+Math.round(R.t)+"s/"+R.left.join(":")+(W.flagsOut?"/"+Object.keys(W.flagsOut).join(","):"")); }
            out.push(d.name+" | 적최대동시 "+peak+" | "+rs.join("  ")); }
          return out})(BOT)''' .replace('(BOT)=>','(BOT)=>'), BOT) if False else None
        r=await pg.evaluate('''(BOT)=>{const J=__j,A=__api;const out=[];
          for(let st='''+FROM+''';st<J.JST.length;st++){ J.jJump(st); const d=J.jDef(); const rs=[]; let peak=0;
            for(let sd=1;sd<=4;sd++){ const W=A.createWorld(d,sd,{heroBot:BOT,allyAI:true}); let pk=0; while(!W.over && W.t<W.T+1){A.step(W); if(W.counts[1]>pk)pk=W.counts[1];} peak=Math.max(peak,pk);
              const R=W.result; rs.push((R.win?A.winGrade(W).t:"패")+"/"+R.why+"/"+Math.round(R.t)+"s/"+R.left.join(":")+(W.flagsOut?"/"+Object.keys(W.flagsOut).join(","):"")); }
            out.push(d.name+" | 적최대동시 "+peak+" | "+rs.join("  ")); }
          return out}''', BOT)
        for x in r: print(x)
        print('errors',errs[:3]); await b.close()
asyncio.run(main())
