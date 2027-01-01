# 현실 모드가 정사대로 흐르는지: 196년부터 228년까지 사람 손 없이 여러 판 돌려 판도 일치도와 주요 장수의 주군을 본다. python3 destiny_t.py [판 수]
import asyncio,sys,json,collections
from playwright.async_api import async_playwright
N=int(sys.argv[1]) if len(sys.argv)>1 else 6
WHO={'zhaoyun':('조운','shu',208),'huangzhong':('황충','shu',214),'weiyan':('위연','shu',214),'guanyu':('관우','shu',208),'zhangfei':('장비','shu',208),'machao':('마초','shu',218),'zhangliao':('장료','wei',208),'xuhuang':('서황','wei',208),'zhanghe':('장합','wei',208),'simayi':('사마의','wei',214),'taishici':('태사자','wu',200),'ganning':('감녕','wu',208),'lumeng':('여몽','wu',208),'luxun':('육손','wu',208)}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page();er=[];pg.on("pageerror",lambda e:er.append(str(e)[:200]))
    await pg.add_init_script("globalThis.__SIM=true");await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(2000)
    for name,reg in(('정사(현실 모드)',0),('예전(회귀자)',1)):
      R=[]
      for _ in range(N):
        R.append(await pg.evaluate("""([reg,who])=>{D.newGame('huaxin',196,'real');const G=D.G;if(reg)G.reg={hist:100,low:100,seen:{},focus:'ji'};const o={m:{},c:{},w:{}};
          while(G.year<229){G.mnews=[];D.monthStep(true);D.calendar(true);if(G.month===6){for(const k in who)if(who[k][2]===G.year){const q=D.person(k);o.w[k]=q.alive?q.fac:'죽음';}
            if([200,208,215,220,228].includes(G.year)){o.m[G.year]=D.histMatch();if(G.year>=208&&!D.citiesOf('shu').length){const l=D.person('liubei');o.x=(o.x||'')+G.year+JSON.stringify([l.alive,l.fac,l.city,G.facs.shu.alive,G.facs.shu.guest,G.hd.did]);}o.c[G.year]=['wei','shu','wu'].map(f=>D.citiesOf(f).length).join('/');}}}
          G.reg=null;return o}""",[reg,WHO]))
      print('==',name,'판도 일치도',{y:round(sum(r['m'][y] for r in R)/N) for y in R[0]['m']},'\n  위/촉/오 성:',[r['c'] for r in R][:4],[r['x'] for r in R if r.get('x')])
      print('  제 주군',{WHO[k][0]:f"{sum(r['w'].get(k)==WHO[k][1] for r in R)}/{N} "+','.join(sorted({r['w'].get(k) or '-' for r in R}-{WHO[k][1]})) for k in WHO})
    print('오류',er[:3]);await b.close()
asyncio.run(main())
