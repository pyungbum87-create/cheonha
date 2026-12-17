"""Launch an isolated, loopback-only QA harness. Open the printed URL in Chrome."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse
import time
game=(Path(__file__).resolve().parent.parent/'play/shop-v16.html').read_text(encoding='utf8')
fixture=r"""
<script>
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const mode=location.pathname.slice(1)
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const click=a=>{let b=[...document.querySelectorAll('button')].find(b=>b.getAttribute('onclick')===a);check(b&&!b.disabled,a);b.click()}
window.onerror=m=>document.title='FAIL '+m
onload=async()=>{
try{
reset();
if(['stew','toast','market'].includes(mode)){
 await Promise.all(sheetsImg.map(im=>im.decode()))
 if(mode==='market'){s.intro=2;draw();suggest();document.title='PASS 43 art';return}
 click('startToast16()')
 check(guest().id===24,'toast first');click('begin(1)');click('butterStart()');for(let k=0;k<36;k++)advanceCook(.05);click('batch()')
 for(let k=0;k<73;k++)advanceCook(.05);click('primaryAction()');for(let k=0;k<82;k++)advanceCook(.05)
 power(0);syncCook();click('spices()');click('baseSeason()')
 check(document.getElementById('seasoning').scrollWidth<=innerWidth,'seasoning width')
 await wait(200)
 if(mode==='stew'){
  click('backToStove()');click('plate()');click('serve()');check(s.phase==='review','toast served')
  s.phase='line';s.stock=zeros().map(()=>5);s.customers=[{id:12,qty:1,asked:true,taste:4,pref:0,f:3}];s.learn=24;begin(2)
  pourStock();batch();power(2);for(let k=0;k<20;k++)advanceCook(.05);power(1);for(let k=0;k<80;k++)advanceCook(.05)
  power(0);syncCook();click('spices()');click('chooseStyle(2)');await wait(180);click('backToStove()')
 }
 document.title='PASS '+mode+' '+innerWidth
 return
}
s.list=[1];click('s.intro=1;draw(true)');click('practice()');await wait(240)
strokeStart(200,180,100,1);strokeMove(200,90,270);strokeMove(200,170,340);strokeEnd()
check(training.success,'gesture');click('leavePractice()');click('suggest()');click('openDay()')
let stats=''
for(let i=0;i<3;i++){
 click('ask()');click('begin(0)');click('batch()');click('power(1)')
 await wait(230)
 check(document.body.scrollWidth<=innerWidth,'overflow')
 check(JSON.parse(localStorage.getItem(key)).phase==='cook','autosave')
 let bottom=Math.ceil(document.querySelector('.pass').getBoundingClientRect().bottom)
 check(bottom<=innerHeight+1,'dock '+bottom)
 stats=innerWidth+'x'+innerHeight+' dock '+bottom
 click('spices()');click('baseSeason()');click('backToStove()')
 click('power(1)');for(let k=1;k<=180;k++){advanceCook(.05);if(k%20===0)toss()}
 power(0);click('plate()');click('serve()');click('finishReview()')
}
check(s.phase==='end'&&s.served===3,'sales')
const money0=s.g
click('mailbox()');click('startLetter(0)');click('batch()')
click('spices()');click('baseSeason()');click('backToStove()')
power(1);for(let k=1;k<=180;k++){advanceCook(.05);if(k%20===0)toss()}power(0)
click('plate()');click('serve()');click('backFromLetter()')
check(signed()===1&&s.g===money0&&s.phase==='end','letter')
document.title='PASS '+stats+' / 3 sales + letter'
if(mode==='first'){reset();return}
if(mode==='day'){tomorrow();suggest();return}
if(mode==='shop')return
if(mode==='final'){s.ending={day:7,meals:14,name:s.shop};s.seals=[92,98,99,93];finale();return}
click('mailbox()');click('startLetter(0)')
if(mode==='empty')return
click('batch()');await wait(550)
power(1);for(let k=1;k<117;k++){advanceCook(.05);if(k%20===0)toss()}power(0);syncCook()
}catch(e){document.title='FAIL '+e.message}
}
</script>
"""
class Local(BaseHTTPRequestHandler):
 def do_GET(self):
  name=urlparse(self.path).path
  if name=='/play':s=game
  elif name in ['/','/views','/wide','/dishes']:
   groups={'/dishes':[(360,760,'toast'),(390,815,'stew'),(412,790,'market')],'/':[(320,640,'empty'),(360,720,'wok'),(412,815,'shop')],'/views':[(360,740,'first'),(384,790,'day'),(412,785,'final')],'/wide':[(1080,780,'wok')]}
   s='<!doctype html><meta charset="utf-8"><title>V16 tests</title><style>*{margin:0;border:none}body{display:flex;gap:10px;background:#bbb}</style>'+''.join('<iframe src="/%s" width="%d" height="%d"></iframe>'%(m,w,h) for w,h,m in groups[name])+'<script>setInterval(()=>document.title=[...document.querySelectorAll("iframe")].map(f=>f.contentDocument.title).join(" | "),350)</script>'
  elif name[1:] in ['empty','wok','shop','first','day','final','toast','stew','market']:
   s=game.replace('golmok_save','v17-test-'+name[1:]).replace('bepa-wok16','qa15-'+name[1:]).replace('bepa-wok15','qa14-'+name[1:]).replace('bepa-wok14','qa13-'+name[1:]).replace('</html>',fixture+'</html>')
  else:
   self.send_error(404);return
  buf=s.encode()
  self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(buf)));self.end_headers();self.wfile.write(buf)
with ThreadingHTTPServer(('127.0.0.1',8795),Local) as http:
 print("http://127.0.0.1:8795/",flush=True)
 http.timeout=2
 end=time.monotonic()+140
 while time.monotonic()<end:http.handle_request()

