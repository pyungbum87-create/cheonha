# 정예군·기병·부족 전쟁 시험: python3 elite_tribe_t.py [판 수]  (서버 8123)
# ① 사람 손 없이 196→229년: 봉기·대연합 횟수, 부족이 차지한 성, 끝난 뒤 세력 수  ② 화면: 병영·맡기기·이민족·전선 병종·알현 오류 0  ③ 옛 저장처럼 G.el 이 없는 판
import asyncio,sys,json
from playwright.async_api import async_playwright
N=int(sys.argv[1]) if len(sys.argv)>1 else 6
RUN="""([mode,y0,who])=>{D.newGame(who,y0,mode);const G=D.G,o={rise:{},max:{},lg:0,left:0,held:0,stuck:0},was={},born={};let lp=null;
 while(G.year<y0+33&&!G.dead){G.mnews=[];D.monthStep(true);D.calendar(true);if(G.trWar&&G.trWar.plan&&G.trWar.plan!==lp){lp=G.trWar.plan;o.lg++;}
  for(const f of Object.values(G.facs))if(f.tribe){const k=f.tribe,n=f.alive?D.citiesOf(f.id).length:0;if(f.alive&&born[k]!==f.since){born[k]=f.since;(o.rise[k]=o.rise[k]||[]).push(Math.floor((f.since-1)/12));}if(f.alive){o.max[k]=Math.max(o.max[k]||0,n);if(n>1)o.held++;}
   if(f.alive&&!n&&!G.armies.some(a=>a.fac===f.id))o.stuck++;}}
 o.left=D.aliveFacs().filter(f=>f.tribe).length;return o}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':412,'height':915});er=[];pg.on("pageerror",lambda e:er.append(str(e)[:300]))
    await pg.add_init_script("if(location.hash!=='#ui')globalThis.__SIM=true");await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(1500)
    for mode in('real','virtual'):
      for y in(196,219):
        R=[await pg.evaluate(RUN,[mode,y,'huaxin']) for _ in range(N)]
        print('==',mode,y,'| 판마다 봉기',[sum(len(v) for v in r['rise'].values()) for r in R],'대연합',[r['lg'] for r in R],'최대 성',[max(r['max'].values() or [0]) for r in R],'점거한 달',[r['held'] for r in R],'멈춘 세력',sum(r['stuck'] for r in R));print('  ',[r['rise'] for r in R][:3])
    print('오류',er[:4]);er.clear();await pg.close()
    pg=await b.new_page(viewport={'width':412,'height':915});pg.on("pageerror",lambda e:er.append(str(e)[:300]));await pg.goto("http://localhost:8123/samguk/?dbg=1#ui");await pg.wait_for_timeout(1500)
    for who,y in(('cao',200),('liubei',207),('sunquan',207),('gongsunzan',190),('zhangjiao',184)):
      r=await pg.evaluate("""([w,y])=>{D.newGame(w,y,'real');const G=D.G;G.gold=9000;G.ap=5;const s=D.Elite.st(),o={role:G.role,tier:s.tier,u:Object.fromEntries(Object.entries(s.u).map(([k,x])=>[k,[x.n,x.to.length]])),cav:D.Horse.men(),pct:+D.Horse.fac(G.pfac).toFixed(2),tot:D.totalTroops(G.pfac)};for(let i=0;i<4;i++){G.ap=5;D.Elite.up();}o.t2=s.tier;for(const k of D.corpsAvail(G.pfac)){for(let i=0;i<8;i++){G.ap=5;G.gold=9e4;D.Elite.make(k);}}o.after=Object.fromEntries(Object.entries(s.u).map(([k,x])=>[k,x.n]));o.up=D.Elite.upkeep();return o}""",[who,y]);print(who,y,json.dumps(r,ensure_ascii=False))
      if who=='cao':
        await pg.evaluate("D.G.talks=[];document.querySelectorAll('#tkBox').forEach(x=>x.remove());D.render();D.G.talks=[];D.openElite()");await pg.wait_for_timeout(700);await pg.screenshot(path='/tmp/el1.png')
        await pg.locator('[data-eg]').first.click();await pg.wait_for_timeout(400);await pg.locator('[data-p]').first.click();await pg.wait_for_timeout(400);await pg.screenshot(path='/tmp/el2.png');await pg.locator('#elBack').click();await pg.wait_for_timeout(300)
    print('화면 오류',er[:4]);await b.close()
asyncio.run(main())
