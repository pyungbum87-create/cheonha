# 매월 사건 시험: 모든 사건의 모든 선택지를 성공·실패로 눌러 오류가 없는지, 혼담→혼례→청탁이 이어지는지, 30년 동안 얼마나 다양하게 나오는지 (서버 8123)
import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page();er=[];pg.on("pageerror",lambda e:er.append(str(e)[:300]))
    await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(2000)
    print(await pg.evaluate("""()=>{const bad=[],seen=new Set();const KID=(id,sex)=>({id,n:sex==='여'?'유영':'유준',sex,born:D.G.year-18,st:{m:60,i:60,l:60,c:60},pot:{}});
      for(const [who,y] of[['cao',207],['zhangliao',207],['huaxin',196],['liubei',207],['sunquan',207]]){for(const e of D.EVENTS){for(let k=0;k<4;k++)for(const luck of[.01,.99]){const R=Math.random;try{if(k===0&&luck===.01||1){D.newGame(who,y,'real');}const G=D.G;G.talks=[];G.gold=5000;G.month={spring:4,harvest2:10,flood:7,hunt:10,snowy:1}[e.id]||G.month;if(G.role!=='ronin'){const c={silk:'ca',ruins:'ly',tide:'jy',steppe:'jny'}[e.id];if(c){G.city=c;D.me().city=c;D.city(c).owner=G.pfac;}if(e.id==='statue')G.trust=90;if(e.id==='merit2'){G.rank=1;G.merit=50;}if(e.id==='feud'){for(const x of['guanyu','huangzhong','zhugeliang','weiyan'])Object.assign(D.person(x),{fac:G.pfac,city:G.city,active:true,alive:true,army:null});}if(e.id==='revolt')G.trust=20;}G.kids=[KID('k1','남'),KID('k2','여')];
         const ok=!e.r||(e.r==='o'&&G.role==='officer')||(e.r==='r'&&G.role==='ruler')||(e.r==='n'&&G.role==='ronin');if(!ok||e.forced)continue;
         const c={};for(const f of['npc','city','fac','kid'])if(e[f]){c[f]=e[f]();}if((e.npc&&!c.npc)||(e.city&&!c.city)||(e.fac&&!c.fac))continue;
         G.ev={id:e.id,...c};if(e.dead)G.ev.npc='dianwei';if(['kidWed','inlawAsk','repay'].includes(e.id)){const F=D.Match.find();if(!F)continue;Object.assign(G.ev,F);if(e.id!=='repay')D.Match.agree(1);}
         if(e.cond&&!e.cond())continue;G.ev.text=e.x();if(/undefined|null|NaN/.test(G.ev.text))bad.push(e.id+' 글: '+G.ev.text);G.phase='event';const L=D.evChoices();if(k>=L.length)continue;Math.random=()=>luck;D.chooseEvent(k);Math.random=R;const r=G.ev&&G.ev.res;if(!r)bad.push(e.id+k+' 결과 없음');else if(/undefined|NaN/.test(JSON.stringify(r)))bad.push(e.id+k+' '+JSON.stringify(r).slice(0,120));seen.add(e.id);}catch(x){Math.random=R;bad.push(who+' '+e.id+k+': '+x.message);}}}}
      return JSON.stringify({시험한사건:seen.size,전체:D.EVENTS.length,안나온:D.EVENTS.filter(e=>!seen.has(e.id)&&!e.forced).map(e=>e.id),bad:[...new Set(bad)].slice(0,12)})}"""))
    for who in('cao','zhangliao'):
      print(who,await pg.evaluate("""(who)=>{D.newGame(who,207,'real');const G=D.G,o={},line=[];G.kids=[{id:'k1',n:'준',sex:'남',born:190,st:{m:60,i:60,l:60,c:60}},{id:'k2',n:'영',sex:'여',born:191,st:{m:60,i:60,l:60,c:60}}];let n=0,sm=0;
        for(let m=0;m<240&&!G.dead;m++){G.talks=[];G.queue=[];G.mnews=[];D.SmallDay.month();sm+=G.mnews.length;D.Match.month();if((D.EvMemo.due()||Math.random()<.5)&&D.pickEvent()){o[G.ev.id]=(o[G.ev.id]||0)+1;n++;if(['kidMatch','kidWed','inlawAsk'].includes(G.ev.id))line.push(G.year+'.'+G.month+' '+G.ev.text.slice(0,70));D.chooseEvent(0);}G.phase='act';D.calendar(true);}
        return JSON.stringify({사건:n,종류:Object.keys(o).length,작은일:sm,가장많이:Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,4),혼담:line.slice(0,6),자식:G.kids.map(k=>[k.n,k.wed])})}""",who))
    print('오류',er[:5]);await b.close()
asyncio.run(main())
