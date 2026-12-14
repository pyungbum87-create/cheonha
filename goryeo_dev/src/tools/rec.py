import asyncio,base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader'])
        pg=await b.new_page(); await pg.goto('http://localhost:8768/index.html'); await pg.wait_for_timeout(2000); await pg.mouse.click(200,300)
        for mood,sec in (('story',22),('battle',22),('night',16)):
            d=await pg.evaluate(f"""async()=>{{SND.bgm(null);await new Promise(r=>setTimeout(r,300));SND.bgm('{mood}');const c=PFX.context(),dst=c.createMediaStreamDestination();SND.mg.connect(dst);
              if('{mood}'==='battle'){{const iv=setInterval(()=>{{SND.rate={{}};SND.fx(['hit','hit','die','bow','hitCav'][Math.random()*5|0],.6)}},180);setTimeout(()=>clearInterval(iv),{sec*1000})}}
              const PL=PFX.context().destination;const mr=new MediaRecorder(dst.stream,{{mimeType:'audio/webm'}}),ch=[];mr.ondataavailable=e=>ch.push(e.data);mr.start();await new Promise(r=>setTimeout(r,{sec*1000}));mr.stop();await new Promise(r=>mr.onstop=r);SND.mg.disconnect(dst);
              const bl=new Blob(ch);const buf=new Uint8Array(await bl.arrayBuffer());let s='';for(let i=0;i<buf.length;i++)s+=String.fromCharCode(buf[i]);return btoa(s)}}""")
            open(f'/tmp/m_{mood}.webm','wb').write(base64.b64decode(d)); print(mood,len(d))
        await b.close()
asyncio.run(main())
