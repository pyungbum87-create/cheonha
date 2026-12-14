import asyncio,json,sys
from playwright.async_api import async_playwright
B='http://localhost:8765/cheonha/index.html'
async def main(jobs,out):
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def worker(q,res):
      pg=await (await b.new_context(viewport={'width':844,'height':390},service_workers='block')).new_page()
      await pg.goto(B);await pg.wait_for_timeout(1500)
      await pg.add_script_tag(path=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'bot.js'));await pg.add_script_tag(path=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'bot2.js'))
      while q:
        j=q.pop()
        await pg.evaluate("()=>{try{localStorage.removeItem('cheonha-save')}catch(e){}}")
        r=await pg.evaluate("j=>{__prep((j.o&&j.o.lv)||0);if(j.o&&j.o.bal)Object.assign(CHEONHA_BAL,j.o.bal),SCN.forEach(S=>{if(CHEONHA_BAL.scnHp[S.id]!=null)S.hp=CHEONHA_BAL.scnHp[S.id];});return __bot(j.mode,j.si,j.tier,j.fac,j.o)}",j)
        r.update(j);res.append(r);print(json.dumps(r,ensure_ascii=False),flush=True)
    q=list(jobs);res=[]
    await asyncio.gather(*[worker(q,res) for _ in range(6)])
    json.dump(res,open(out,'w'),ensure_ascii=False)
    await b.close()
jobs=json.load(open(sys.argv[1]))
asyncio.run(main(jobs,sys.argv[2]))
