# 아무 단추나 누르는 시험: 보이는 단추를 무작위로 눌러 오류·이상한 글자·멈춤을 찾는다. python3 monkey_t.py [판 수] [누름 수]  (서버 8123)
import asyncio,json,sys,random
from playwright.async_api import async_playwright
N=int(sys.argv[1]) if len(sys.argv)>1 else 4;K=int(sys.argv[2]) if len(sys.argv)>2 else 500
STEP="""()=>{const top=[...document.querySelectorAll('.sheet-bg')].pop()||document.querySelector('#tkBox')?.closest('.talk')||document;const vis=b=>{const r=b.getBoundingClientRect();if(!(r.width>4&&r.height>4)||b.disabled||r.bottom<0||r.top>innerHeight)return false;const e=document.elementFromPoint(Math.min(innerWidth-2,Math.max(1,r.x+r.width/2)),Math.min(innerHeight-2,Math.max(1,r.y+r.height/2)));return !!e&&(b===e||b.contains(e)||e.contains(b)&&0);};
 const SKIP=/처음 화면으로|모든 기록|파일로|불러오기|공유|생을 마|실시간 전투|실시간 수군전|하야|나라를 넘/;let L=[...document.querySelectorAll('button,#tkBox,summary')].filter(b=>vis(b)&&!SKIP.test(b.textContent)&&!['mTitle','sReset'].includes(b.id));
 const txt=document.body.innerText.match(/.{0,30}(undefined|NaN|\\[object|\\$\\{).{0,30}/);const G=D.G;
 if(!L.length)return {none:1,ph:G&&G.phase,txt:txt&&txt[0],html:document.body.innerText.slice(0,160)};
 const nx=L.find(b=>b.id==='nextBtn'),b=nx&&Math.random()<.35?nx:L[Math.random()*L.length|0],t=(b.id?'#'+b.id+' ':'')+b.textContent.trim().replace(/\\s+/g,' ').slice(0,40);b.click();return {t,ph:G&&G.phase,ym:G&&G.year+'.'+G.month,txt:txt&&txt[0]};}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();seen=set()
    for n,(w,y,m) in enumerate([('cao',200,'real'),('zhangliao',207,'real'),('huaxin',196,'virtual'),('sunquan',207,'real'),('liubei',207,'real'),('zhangfei',219,'real')][:N]):
      pg=await b.new_page(viewport={'width':412,'height':915});er=[];tr=[];pg.on("pageerror",lambda e:er.append((str(e)[:200],tr[-3:])));pg.on("response",lambda r:er.append(('없음 '+r.url[-60:],tr[-1:])) if r.status>=400 else None);pg.on("dialog",lambda d:asyncio.ensure_future(d.dismiss()))
      await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(1500);await pg.evaluate("([w,y,m])=>{D.newGame(w,y,m);D.G.gold=3000;D.render()}",[w,y,m]);none=0;txt=set();r={}
      for i in range(K):
        try:r=await pg.evaluate(STEP)
        except Exception as e:er.append((str(e)[:160],tr[-3:]));break
        if r.get('none'):
          none+=1
          if none>25:await pg.screenshot(path=f'/tmp/mk_{w}.png');txt.add('멈춤 '+json.dumps(r,ensure_ascii=False)[:260]+' '+str(tr[-4:]));break
          await pg.wait_for_timeout(400);continue
        none=0;tr.append(r['t']);
        if r.get('txt'):txt.add(r['txt'].replace('\n',' ')+' ← '+str(tr[-2:]))
        await pg.wait_for_timeout(25)
      print(w,'누름',len(tr),'끝',r.get('ym'),r.get('ph'),'종류',len(set(tr)));
      for x in er:
        if x[0] not in seen:seen.add(x[0]);print('  오류',x)
      for x in list(txt)[:5]:print('  이상',x)
      await pg.close()
    await b.close()
asyncio.run(main())
