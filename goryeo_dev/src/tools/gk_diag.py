import asyncio,sys
from playwright.async_api import async_playwright
JS="""(args)=>{const [d1,d2,mid,late,seed]=args; const S=new window.__Stage(seed); S.applyPre(d1,d2); let k=0, out=[];
 const A=S.army; while(!S.done() && k<12000){ S.step(1/30); k++;
   if(S.wantsMid()){ let m=mid; const dg=S.detGroup!=null?S.groups[S.detGroup]:null; const det=dg&&dg.alive>5&&(dg.inn>3||dg.inLogged); if(m==='signal'&&!det)m='block'; if(m==='block'&&det)m='signal'; S.applyMid(m); out.push('MID '+m+' t'+S.t.toFixed(0));}
   else if(S.wantsLate()){ S.applyLate(late); out.push('LATE t'+S.t.toFixed(0));}
   if(k%300==0){ let inn=0,lv=0,cl=0,out2=0; for(let i=0;i<A.n;i++){ if(!A.alive[i]||A.type[i]!==0)continue; if(A.inn[i])inn++; if(A.lv[i])lv++; if(A.cl[i])cl++; }
     out.push(`t${S.t.toFixed(0)} a${S.alive&&S.alive.a} e${S.alive&&S.alive.e} ew${S.alive&&S.alive.ew} gate${S.st.gateHp|0} alarm${+S.st.alarm} rout${+S.st.routed} eMor${(S.eMor||0)|0} aMor${(S.aMor||0)|0} inn${inn} lv${lv} cl${cl} lostA${A.lost[0]} lostE${A.lost[1]} intr${S.intruder?S.intruder.map(v=>v|0):'-'}`);} }
 out.push(JSON.stringify(S.result())); out.push(S.log.map(e=>e.t.toFixed(0)+' '+e.s).join(' / ')); return out.join('\\n');}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(); errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8767/index.html');await pg.wait_for_timeout(2500)
        print('errors',errs)
        a=sys.argv[1:]
        print(await pg.evaluate(JS,[a[0],a[1],a[2],a[3],int(a[4])]))
        print('errors',errs[:3]); await b.close()
asyncio.run(main())
