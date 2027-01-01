# 전투 화면에서 아무 단추·부대·땅이나 눌러 오류·이상한 글자·안 보이는 단추를 찾는다: python3 field_monkey.py [누름] (서버 8123)
import asyncio,sys,json,random
from playwright.async_api import async_playwright
K=int(sys.argv[1]) if len(sys.argv)>1 else 160
STEP=r"""()=>{const vis=b=>{const r=b.getBoundingClientRect();if(r.width<5||r.height<5||b.disabled||r.bottom<0||r.top>innerHeight)return 0;const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&b.contains(e)};
 const bad=(document.body.innerText.match(/.{0,20}(undefined|NaN|\[object).{0,20}/)||[])[0];const P=c=>{const m=c.match(/rgba?\(([^)]+)/);return m?m[1].split(',').map(Number):[0,0,0,0]},lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
 const low=[];for(const b of document.querySelectorAll('button'))if(vis(b)){const s=getComputedStyle(b);let bg=P(s.backgroundColor);if(s.backgroundImage.includes('gradient'))bg=P(s.backgroundImage.match(/rgba?\([^)]+\)/g).pop());if((bg[3]??1)<.6)continue;for(const t of b.querySelectorAll('b,small,i,span')){if(!t.textContent.trim())continue;const a=lum(P(getComputedStyle(t).color)),d=lum(bg),k=(Math.max(a,d)+.05)/(Math.min(a,d)+.05);if(k<3.8)low.push(b.id+'.'+b.className+' '+t.textContent.trim().slice(0,10)+' '+k.toFixed(1))}}
 const L=[...document.querySelectorAll('button')].filter(b=>vis(b)&&!/^(back|report)$/.test(b.id));const b=L[Math.random()*L.length|0];if(b)b.click();return {t:b?(b.id||b.textContent.trim().slice(0,12)):'-',bad,low,st:window.game&&game.state}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']);pg=await b.new_page(viewport={'width':412,'height':915});er=[];tr=[];pg.on("pageerror",lambda e:er.append((str(e)[:200],tr[-3:])))
    await pg.goto("http://localhost:8123/samguk/field/");await pg.wait_for_timeout(9000);n=await pg.evaluate("document.querySelectorAll('#fights button').length");print('전투',n)
    for i in range(n):
      await pg.goto("http://localhost:8123/samguk/field/");await pg.wait_for_function("document.querySelectorAll('#fights button').length>0",timeout=60000);await pg.wait_for_timeout(1500)
      nm=await pg.evaluate("i=>{const b=document.querySelectorAll('#fights button')[i];const t=b.textContent.slice(0,24);b.click();return t}",i);low=set();bad=set();st=set()
      for k in range(K):
        try:r=await pg.evaluate(STEP)
        except Exception as e:er.append((str(e)[:160],tr[-3:]));break
        tr.append(r['t']);st.add(r['st']);low|=set(r['low']);bad|={r['bad']} if r['bad'] else set()
        if k%5==0:await pg.mouse.click(random.randint(20,390),random.randint(140,640))
        if k%9==0 and r['st']=='battle':await pg.evaluate("()=>{for(let t=0;t<4&&game.b&&!game.b.result;t+=.05)game.b.step(.05)}")
        await pg.wait_for_timeout(40)
      await pg.screenshot(path=f'/tmp/fm_{i}.png',timeout=120000);print(i,nm,'상태',st,'글씨 흐림',sorted(low)[:8],'이상',list(bad)[:3],flush=True)
    print('오류',er[:6]);await b.close()
asyncio.run(main())
