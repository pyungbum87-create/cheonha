import asyncio,sys,json
from playwright.async_api import async_playwright
# 어색한 동작 수치: 방향 깜빡임, 제자리 걸음, 떨림
URL=sys.argv[1]; MODE=sys.argv[2]
METRIC="""(sec)=>{const g=window.__game,s=g.stage,A=s.army;let flips=0,treads=0,walkers=0,jit=0,samples=0;
 const pf=new Float32Array(A.n),pdx=new Float32Array(A.n),pdy=new Float32Array(A.n),lastFlip=new Float32Array(A.n).fill(-9),rx=A.rx;let quick=0;
 for(let i=0;i<A.n;i++)pf[i]=A.face[i];
 for(let k=0;k<sec*30;k++){if(s.phase!=='battle'||g.paused)break;
  const X=Float32Array.from(A.rx||A.x),Y=Float32Array.from(A.ry||A.y);s.step(1/30);if(s.wantsMid&&s.wantsMid()){g.mid();break}
  const RX=A.rx||A.x,RY=A.ry||A.y;
  for(let i=0;i<A.n;i++){if(!A.alive[i]||A.gone[i])continue;samples++;
   if(A.face[i]!==pf[i]){flips++;if(s.t-lastFlip[i]<.5)quick++;lastFlip[i]=s.t;pf[i]=A.face[i];}
   const dx=RX[i]-X[i],dy=RY[i]-Y[i],d=Math.hypot(dx,dy);
   if((A.wk||A.mv)[i]&&A.st[i]===0){walkers++;if(d<.15)treads++;}
   if(d>.2&&d<4&&dx*pdx[i]+dy*pdy[i]<0)jit++; pdx[i]=dx;pdy[i]=dy;}}
 return {t:s.t|0,flipsPerUnitMin:+(flips/samples*30*60).toFixed(2),quickFlipPct:+(quick/Math.max(1,flips)*100).toFixed(1),treadPct:+(treads/Math.max(1,walkers)*100).toFixed(1),jitterPerUnitSec:+(jit/samples*30).toFixed(3)}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':860})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL);await pg.wait_for_timeout(2500)
        await pg.screenshot(path='/tmp/story_'+('gj' if '8768' in URL else 'gk')+'.png'); await pg.click('#stGo'); await pg.wait_for_timeout(600); await pg.click('#skip');await pg.wait_for_timeout(400)
        for k in range(4):
            if await pg.locator('#sheet .opt').count() and await pg.locator('#sheet').is_visible():
                await pg.wait_for_timeout(1000); await pg.click('#sheet .opt >> nth=0'); await pg.wait_for_timeout(400)
        await pg.wait_for_timeout(500)
        out=[]
        for k in range(3): out.append(await pg.evaluate(METRIC,15))
        print(json.dumps(out,ensure_ascii=False)); print(errs[:3]); await b.close()
asyncio.run(main())
