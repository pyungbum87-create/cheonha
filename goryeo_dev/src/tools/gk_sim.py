import asyncio,json,sys
from playwright.async_api import async_playwright
JS="""(args)=>{const [d1,d2,mid,late,seed]=args; const S=new window.__Stage(seed); S.applyPre(d1,d2); let k=0;
 while(!S.done() && k<12000){ S.step(1/30); k++;
   if(S.wantsMid()){ let m=mid; const det=S.detGroup!=null&&S.groups[S.detGroup].alive>0&&S.groups[S.detGroup].inLogged; if(m==='signal'&&!det)m='block'; if(m==='block'&&det)m='signal'; S.applyMid(m);} 
   else if(S.wantsLate()) S.applyLate(late);}
 const r=S.result(); r.L=S.hidden.alert; r.br=S.hidden.breach; r.ins=S.hidden.insider; return r;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(); errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8767/index.html');await pg.wait_for_timeout(2500)
        print('errors',errs)
        combos=[(d1,d2,m,l) for d1 in ['scout','insider','gather'] for d2 in ['front','left','right','rear','decoy'] for m in ['reserve','signal','evac'] for l in ['pursue','guard','withdraw']]
        import random; random.seed(1); combos=[c for c in combos if c[1]==sys.argv[3]] if len(sys.argv)>3 else combos; combos=random.sample(combos,min(len(combos),int(sys.argv[1]) if len(sys.argv)>1 else 20))
        out=[]
        for c in combos:
            gs=[]
            for seed in range(int(sys.argv[2]) if len(sys.argv)>2 else 3):
                r=await pg.evaluate(JS,[*c,1000+seed*7919])
                gs.append(r)
            out.append((c,gs))
            print(c,' | '.join(f"{r['g']} 탈환{int(r['taken'])} 백성{r['saved']} 적사{r['eKill']} 도{r['eFled']} 아손{r['aLoss']}/{r['aStart']} {int(r['t'])}s L{r['L']}{'B' if r['br'] else '-'}{r['ins'][0]}" for r in gs),flush=True)
        print('errors',errs[:3])
        await b.close()
asyncio.run(main())
