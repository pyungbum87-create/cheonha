# 모든 화면을 돌아다니며 단추 종류마다 사진과 글씨 대비를 모은다: python3 buttons_t.py [판 수] [누름 수] → /tmp/btn/*.png, /tmp/btn.json (서버 8123)
import asyncio,json,sys,os,re,pathlib
from playwright.async_api import async_playwright
sys.path.insert(0,os.path.dirname(__file__));src=pathlib.Path(__file__).with_name('monkey_t.py').read_text();STEP=re.search(r'STEP="""(.*?)"""',src,re.S).group(1).encode().decode('unicode_escape').encode('latin1').decode('utf8') if 0 else eval(re.search(r'STEP=(""".*?""")',src,re.S).group(1))
N=int(sys.argv[1]) if len(sys.argv)>1 else 4;K=int(sys.argv[2]) if len(sys.argv)>2 else 400
LOOK=r"""()=>{const S=window.__S||(window.__S={});const P=c=>{const m=c&&c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const v=m[1].split(/[ ,\/]+/).map(Number);return [v[0],v[1],v[2],v[3]??1]};
 const G=c=>{const L=(c.match(/(rgba?\([^)]+\)|color\(srgb [^)]+\))/g)||[]).map(P).filter(Boolean);if(!L.length)return null;const n=L.length;return [0,1,2,3].map(i=>L.reduce((a,x)=>a+x[i],0)/n)};
 const over=(a,b)=>{const k=a[3];return [0,1,2].map(i=>a[i]*k+b[i]*(1-k)).concat(1)};
 const bg=e=>{const st=[];for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);if(s.backgroundImage.includes('gradient')){const g=G(s.backgroundImage);if(g)st.push(g)}if(s.backgroundImage.includes('url('))st.push([NaN,0,0,1]);const c=P(s.backgroundColor);if(c&&c[3]>0){st.push(c);if(c[3]>=1)break}}let r=[239,229,207,1];for(const c of st.reverse())r=over(c,r);return r};
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
 const out=[];for(const b of document.querySelectorAll('button,[role=button],summary,[data-close],a')){const r=b.getBoundingClientRect();if(r.width<6||r.height<6||r.bottom>innerHeight||r.top<0||r.right>innerWidth+2||r.left<-2)continue;const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!e||!b.contains(e))continue;
  const par=b.parentElement.className&&String(b.parentElement.className).split(' ')[0]||'';const sig=(par+'>'+b.tagName.toLowerCase()+'.'+[...b.classList].sort().join('.')+(b.getAttribute('aria-pressed')==='true'?'[눌림]':'')+(b.getAttribute('aria-selected')==='true'?'[고름]':'')+(b.disabled?'[꺼짐]':''));
  let low=99,lt='',fs=99;const w=document.createTreeWalker(b,4);let op=1;for(let x=b;x;x=x.parentElement)op*=+getComputedStyle(x).opacity;
  while(w.nextNode()){const t=w.currentNode;if(!t.data.trim())continue;const p=t.parentElement,s=getComputedStyle(p);const B=bg(p);if(isNaN(B[0]))continue;let c=P(s.color);if(!c)continue;c=over([c[0],c[1],c[2],c[3]*op],B);const a=lum(c),d=lum(B),k=(Math.max(a,d)+.05)/(Math.min(a,d)+.05);fs=Math.min(fs,parseFloat(s.fontSize));if(k<low){low=k;lt=t.data.trim().slice(0,16)}}
  const o=S[sig];if(o&&o.low<=low+.05)continue;S[sig]={low};const cs=getComputedStyle(b);out.push({sig,low:+low.toFixed(2),lt,fs,txt:(b.innerText||b.textContent||'').replace(/\s+/g,' ').slice(0,30),h:Math.round(r.height),rad:cs.borderRadius,bg:cs.backgroundColor,bor:cs.borderTopWidth+' '+cs.borderTopColor,clip:{x:Math.max(0,r.x-3),y:Math.max(0,r.y-3),width:Math.min(r.width+6,406),height:Math.min(r.height+6,300)}})}return out}"""
async def main():
  os.makedirs('/tmp/btn',exist_ok=True);[os.remove('/tmp/btn/'+f) for f in os.listdir('/tmp/btn')];R={}
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def one(i,w,y,m):
      ctx=await b.new_context(viewport={'width':412,'height':915});pg=await ctx.new_page();pg.on("dialog",lambda d:asyncio.ensure_future(d.dismiss()))
      await pg.goto("http://localhost:8123/samguk/?dbg=1");await pg.wait_for_timeout(1500);await pg.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important}')
      async def look():
        for o in await pg.evaluate(LOOK):
          q=R.get(o['sig']);
          if q and q['low']<=o['low']+.05: continue
          n=q['n'] if q else len(R);o['n']=n;R[o['sig']]=o
          try: await pg.screenshot(path=f'/tmp/btn/{n}.png',clip=o['clip'],timeout=4000)
          except Exception: pass
      await look()
      if w: await pg.evaluate("([w,y,m])=>{D.newGame(w,y,m);D.G.gold=5000;D.render()}",[w,y,m])
      for k in range(K):
        try:r=await pg.evaluate(STEP);await pg.wait_for_timeout(30);await look()
        except Exception as e:print(w,str(e)[:120]);break
        if r.get('none'):await pg.wait_for_timeout(400)
      await ctx.close()
    L=[(None,0,''),('cao',200,'real'),('zhangliao',207,'real'),('huaxin',196,'virtual'),('sunquan',207,'real'),('liubei',207,'real'),('zhangfei',219,'real'),('yuanshao',200,'real')][:N]
    await asyncio.gather(*[one(i,*x) for i,x in enumerate(L)]);await b.close()
  json.dump(R,open('/tmp/btn.json','w'),ensure_ascii=False,indent=0);B=sorted(R.values(),key=lambda o:o['low'])
  print('종류',len(R));[print(o['n'],o['low'],o['sig'],'|',o['lt'],'|',o['txt'],o['fs'],o['h'],o['rad'],o['bg']) for o in B if o['low']<4.5]
asyncio.run(main())
