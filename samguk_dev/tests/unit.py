# 단위 시험: 추상 클래스 보호, 사건 발동, 조건 다형성, 날씨 그리기
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg=await b.new_page(); errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(2500)
        r=await pg.evaluate('''(()=>{const J=__j,A=__api,T=__t;const out=[];
          out.push("abstract Objective: "+(()=>{try{new T.Objective();return "NOT BLOCKED"}catch(e){return "blocked"}})());
          out.push("abstract StageEvent: "+(()=>{try{new T.StageEvent({});return "NOT BLOCKED"}catch(e){return "blocked"}})());
          out.push("abstract Weather: "+(()=>{try{new T.Weather();return "NOT BLOCKED"}catch(e){return "blocked"}})());
          J.jJump(7); const d=Object.assign({},J.jDef(),{events:[{type:"reinforce",when:{t:5},say:"적 증원!",squads:[{type:"spear",n:8,x:375,y:300,ai:{start:0}}]},{type:"morale",when:{enemyBelow:0.5},side:0,amount:12,say:"함성"}]});
          const W=A.createWorld(d,1,{heroBot:"support",allyAI:true}); const n0=W.squads.length; let banners=[];
          for(let k=0;k<60*30&&!W.over;k++){A.step(W); for(const f of W.fxq) if(f.k==="banner") banners.push(f.text);}
          out.push("squads "+n0+" -> "+W.squads.length+" ; events done "+W.stageEvents.map(e=>e.constructor.name+":"+e.done).join(",")+" ; banners "+[...new Set(banners)].join("|"));
          out.push("objectives "+W.objectives.map(o=>o.constructor.name+"/"+o.phase).join(","));
          J.jJump(3); const d3=J.jDef(); const W3=A.createWorld(d3,1,{}); A.step(W3); out.push("raid objectives "+W3.objectives.map(o=>o.constructor.name).join(","));
          J.jJump(7); const dd=J.jDef(); const Bt=new T.Battle(dd,2,{heroBot:"support",allyAI:true}); const rb=Bt.run(); const Wh=A.runHeadless(dd,2,{heroBot:"support",allyAI:true});
          out.push("Battle==runHeadless "+(rb.hash===Wh.result.hash)+" grade "+rb.grade+" squads "+Bt.squads(0).length);
          let priv="hidden"; try{ if(Bt.W||Bt["#W"]) priv="EXPOSED" }catch(e){} out.push("W private: "+priv);
          const real=T.getSave(); const mem=new T.MemorySaveStore(); T.useSaveStore(mem); T.getSave().setJSON("x",{a:1}); out.push("memory save "+JSON.stringify(mem.getJSON("x"))+" localStorage untouched "+(localStorage.getItem("x")===null)); T.useSaveStore(real);
          return out})()''')
        for x in r: print(x)
        await pg.close()
        for wk in ['rain','night','fog','snow','dusk']:
            pg=await b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(f'http://localhost:8765/index.html?dev=1&weather={wk}'); await pg.wait_for_timeout(2000)
            await pg.evaluate('''(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.offsetParent&&x.textContent.includes("여정 이어하기"));b&&b.click()})()''')
            await pg.wait_for_timeout(800); await pg.select_option('#jJump','7'); await pg.wait_for_timeout(300); await pg.click('#jGo'); await pg.wait_for_timeout(800)
            await pg.evaluate('''(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.offsetParent&&x.textContent.includes("전투 시작"));b&&b.click()})()''')
            await pg.wait_for_timeout(3500); await pg.screenshot(path=f'/tmp/wx_{wk}.png'); await pg.close()
        print('errors',errs[:3]); await b.close()
asyncio.run(main())
