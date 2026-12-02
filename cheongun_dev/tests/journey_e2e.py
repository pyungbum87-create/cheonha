# 2장 1판부터 4-14까지 실제 결과 처리(jResult)·모집으로 이어서 플레이 (경제·승급·장수 합류 점검)
import asyncio,sys
from playwright.async_api import async_playwright
FROM=int(sys.argv[1]) if len(sys.argv)>1 else 16
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader']); pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(2500)
        await pg.evaluate(f'__j.jJump({FROM})')
        for it in range(int(sys.argv[2]) if len(sys.argv)>2 else 70):
            r=await pg.evaluate('''()=>{const J=__j,A=__api; let JP=J.JP; const T=J.JST[JP.stage]; if(!T) return {end:true,title:JP.title,lv:JP.lv,comp:JP.comp.map(c=>c.name+c.lv).join(",")};
              const army=()=>Object.values(JP.army).reduce((a,b)=>a+b,0);
              if(T.gift && !JP.flags["gift"+JP.stage]){ JP.army.spear+=T.gift; JP.vet.spear[0]+=T.gift; JP.flags["gift"+JP.stage]=1; }
              const need=T.ch&&(!T.raid||T.armyRaid)?Math.round((T.cap||0)*0.6)-JP.comp.length-army():0; if(need>0){JP.army.spear+=need; JP.vet.spear[0]+=need;}
              JP.snap=JSON.stringify({lv:JP.lv,xp:JP.xp,food:JP.food,comp:JP.comp,army:JP.army,vet:JP.vet});
              const d=J.jDef(); const W=A.createWorld(d,1+(JP.fails[JP.stage]||0),{heroBot:JP.stage<16?"guard":"support",allyAI:true}); while(!W.over && W.t<W.T+1) A.step(W);
              W.shown=true; A.setW(W); const st=JP.stage, before=army(); J.jResult(); JP=J.JP;
              // 모집: 군량으로 지휘 한도까지 (창35·방25·궁20·기20)
              const T2=J.J ? null : J.JST[JP.stage]; let bought=0;
              if(T2 && T2.ch){ const cost={spear:10,shield:12,archer:15,cavalry:25}; const open=["spear","shield"].concat(JP.title!=="십인장"&&JP.title!=="말단 병사"?["archer"]:[]).concat(["천인장","만인장","대장군"].includes(JP.title)?["cavalry"]:[]);
                const w={spear:.35,shield:.25,archer:.2,cavalry:.2}; let guard=0;
                while(JP.comp.length+army()<T2.cap && guard++<5000){ const tot=army()+0.0001; let k=open.sort((a,b)=>(JP.army[a]/tot-w[a])-(JP.army[b]/tot-w[b]))[0]; if(JP.food<cost[k]){ k=open.find(q=>JP.food>=cost[q]); if(!k) break; } JP.food-=cost[k]; JP.army[k]++; JP.vet[k][0]++; bought++; } }
              if(T2 && !T2.ch && JP.title==="십인장"){ while(JP.comp.length<10 && JP.food>=40){ JP.food-=40; J.jAdd(JP.comp.length%2?"shield":"spear"); bought++; } }
              return {name:T.name,win:!!W.result.win,why:W.result.why,t:Math.round(W.result.t),left:W.result.left.join(":"),armyIn:before,armyOut:army(),bought,food:JP.food,title:JP.title,stageNow:JP.stage,comp:JP.comp.map(c=>c.name+c.lv).join(","),fails:JP.fails[st]||0}}''')
            if r.get('end'): print('END',r); break
            print(f"{r['name']:<16} {'승' if r['win'] else '패'} {r['why']:<12} {r['t']:>3}s 남은 {r['left']:<8} 출전병 {r['armyIn']:>3}→{r['armyOut']:>3} 모집+{r['bought']:<3} 군량 {r['food']:<5} {r['title']} 패배누적{r['fails']} | {r['comp']}")
        print('errors',errs[:3]); await b.close()
asyncio.run(main())
