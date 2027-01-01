# 10년씩 진행하며 세계가 어긋나지 않는지 본다(죽은 군주·남의 태수·유령 군단·이상한 글자·부고 장면 수): python3 long_t.py [달] (서버 8123)
import asyncio,json,sys
from playwright.async_api import async_playwright
K=int(sys.argv[1]) if len(sys.argv)>1 else 120
L=[('dongzhuo',190,'real'),('sunjian',190,'virtual'),('liubei',196,'real'),('zhangliao',207,'real'),('simayi',228,'real'),('jiangwei',228,'real'),('yuanshu',196,'virtual'),('mateng',207,'real'),('hejin',184,'real')]
JS="""async([w,y,m,K])=>{const out=[],add=t=>{const k=t.replace(/[0-9]+\\.[0-9]+ /,'');if(!out.some(o=>o.includes(k)))out.push(D.G.year+'.'+D.G.month+' '+k)};const scan=t=>{const x=document.body.innerText.match(/.{0,24}(undefined|NaN|\\[object|\\$\\{).{0,24}/);if(x)add(t+' ▶ '+x[0].replace(/\\n/g,' '))};
 D.newGame(w,y,m);const G=D.G;let nEv=0,die=0,an=0,far=0;const t0=performance.now();let slow=0;
 for(let i=0;i<K&&!G.dead&&!G.over;i++){let g=0;while(G.phase!=='act'&&g++<12&&!G.dead){if(G.phase==='event'){D.render();scan('사건 '+G.ev.id);if(/^anniv/.test(G.ev.id))an++;D.chooseEvent(0);D.render();scan('결과');D.afterEvent?D.afterEvent():G.phase='act';nEv++}else{G.battle=null;G.queue=[];G.phase='act'}}
  for(const t of G.talks){if(/, 지다$/.test(t.title||''))die++;const s=JSON.stringify(t.lines||[]);if(/undefined|NaN/.test(s))add('대화 '+t.title+' '+s.slice(0,160))}G.talks=[];G.queue=[];
  const a=performance.now();try{D.monthStep(false);D.calendar(false);D.startMonth&&D.startMonth()}catch(e){add('달 '+e.message+' '+(e.stack||'').split('\\n')[1]);break}slow=Math.max(slow,performance.now()-a);
  for(const f of D.aliveFacs()){const r=G.people[f.ruler];if(!r||!r.alive)add('군주 없음 '+f.id+' '+f.ruler);else if(r.fac!==f.id)add('군주 소속 다름 '+f.id+' '+r.n+' '+r.fac);if(!D.citiesOf(f.id).length&&!f.guest&&!G.armies.some(x=>x.fac===f.id)&&(f.__n=(f.__n||0)+1)>1)add('땅 없는 나라 '+f.id)}
  for(const c of Object.values(G.cities)){if(c.gov){const q=G.people[c.gov];if(!q||!q.alive||(q.fac!==c.owner))add('태수 어긋남 '+c.id+' '+(q?q.n+' '+q.fac+'/'+c.owner:c.gov))}if(!(c.troops>=0)||!Number.isFinite(c.troops))add('병력 이상 '+c.id+' '+c.troops)}
  for(const a of G.armies){if(!(a.troops>0))add('빈 군단 '+a.id+' '+a.troops);for(const g of a.gens||[]){const q=G.people[g];if(!q||!q.alive)add('죽은 장수 군단 '+(q&&q.n));else if(q.army!==a.id&&g!==G.pid)add('군단 기록 어긋남 '+q.n)}}
  for(const q of Object.values(G.people))if(q.alive&&q.active&&q.fac!=='free'&&!(q.fac in G.facs))add('없는 나라 소속 '+q.n+' '+q.fac);
  if(!Number.isFinite(G.gold))add('금 이상 '+G.gold);
  if(i%8===0)for(const v of['map','army','people','family']){G.view=v;try{D.render();scan(v)}catch(e){add(v+' '+e.message)}await new Promise(r=>setTimeout(r,3))}}
 return [w+' '+y+'→'+G.year+'.'+G.month,G.role,G.pfac,'나라'+D.aliveFacs().length,'사건'+nEv,'부고'+die,'기일'+an,'가장느린달'+Math.round(slow)+'ms',out.slice(0,12)]}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def one(w,y,m):
      c=await b.new_context(viewport={'width':412,'height':915});pg=await c.new_page();er=[];pg.on("pageerror",lambda e:er.append(str(e)[:300]))
      await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(2000)
      try:r=await pg.evaluate(JS,[w,y,m,K])
      except Exception as e:r=[w,y,str(e)[:300]]
      print(json.dumps(r,ensure_ascii=False)[:1600],'오류',er[:3],flush=True);await c.close()
    for i in range(0,len(L),3):await asyncio.gather(*[one(*x) for x in L[i:i+3]])
    await b.close()
asyncio.run(main())
