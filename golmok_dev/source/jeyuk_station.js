// V17 제육볶음 화면과 진행. 게임 본체와는 host로만 주고받는다.
class JeyukStation{
 #host;#sprites=new MeatSprites();#prep=null;#pan=null;#want=null;#guest=null;#practice=false;#after=null
 #raf=0;#last=0;#painter=null;#board=null;#beat=0;#saved=0;#drag=null;#drawer=false;#tasted=false
 constructor(host){this.#host=host}
 get practicing(){return this.#practice}
 unmount(){cancelAnimationFrame(this.#raf);this.#raf=0;this.#painter=null;this.#board=null;this.#host.sizzle(0)}
 #icon(key,z=40){return this.#host.icon(key,z)}
 #show(html){this.unmount();this.#host.render(html)}
 #btn(t,f,c='',d=false){return this.#host.btn(t,'jeyuk.'+f,c,d)}
 #bar(step){
  return '<header class="jTop"><b>제육볶음 '+(this.#practice?'연습':'아침 손질')+'</b>'+this.#btn(this.#practice?'나가기':'나중에','quit()')+'</header><ol class="jSteps">'+['고기','썰기','양념장','재우기'].map((n,i)=>'<li class="'+(i===step?'now':i<step?'did':'')+'">'+n+'</li>').join('')+'</ol>'
 }
 // ── 시작 ──
 practice(){this.#practice=true;this.#guest=null;this.#after=()=>this.#cookPractice();this.#prep=new MeatPrep({sauce:this.#host.lastSauce()});this.cutPage()}
 morning(after){this.#practice=false;this.#after=after;this.#prep=new MeatPrep({sauce:this.#host.lastSauce()});this.cutPage()}
 quit(){this.unmount();this.#practice=false;this.#host.back()}
 // ── 1. 고기 ──
 cutPage(){
  const n=this.#host.portions()
  this.#show(this.#bar(0)+'<div class="pad"><h2>어떤 고기로 볶을까요?</h2><p>'+(this.#practice?'연습은 재료값이 들지 않아요.':'오늘 쓸 고기 '+n+'인분을 한꺼번에 손질해요.')+'</p>'+JEYUK.cuts.map((c,i)=>'<button class="jCut" onclick="jeyuk.pickCut('+i+')"><canvas data-cut="'+i+'" width="216" height="168"></canvas><span><b>'+c.name+'</b><small>'+c.note+'</small><em>'+(c.price?'1인분 +'+c.price+'G':'추가 비용 없음')+'</em></span></button>').join('')+'</div>')
  document.querySelectorAll('[data-cut]').forEach(el=>{const c=el.getContext('2d'),f=JEYUK.cuts[el.dataset.cut].fat;c.scale(3,3);for(let i=0;i<6;i++){c.save();c.translate(20+i%3*16,18+(i/3|0)*18+i%3*3);c.rotate(-.35+i*.13);c.drawImage(this.#sprites.get(i,0,0,0,f),-27,-27,54,54);c.restore()}})
 }
 pickCut(i){this.#prep.chooseCut(i);this.#prep.resetSlices();this.slicePage()}
 // ── 2. 썰기 ──
 slicePage(){
  this.#show(this.#bar(1)+'<div class="pad"><h2>박자에 맞춰 썰어요</h2><p>칼 밑으로 고기가 지나가요. 누를 때마다 썰려요. 일정한 박자로 누르면 두께가 고르게 나와요.</p><canvas id="jBoard" class="jBoard" width="1170" height="642" aria-label="고기 써는 도마"></canvas><div class="jSlice"><b id="jMm">도마를 눌러 시작</b><small id="jMmNote">초록 눈금(3~5mm)이 볶기 좋은 두께예요.</small></div>'+this.#btn('썰기','chop()','wide go jBig')+'<div class="row">'+this.#btn('정육점에 부탁'+(this.#practice?'':' · 1인분 +1G'),'butcher()','pale')+this.#btn('고기 다시 고르기','cutPage()')+'</div></div>')
  const el=document.getElementById('jBoard')
  this.#board=new CuttingBoard(el,this.#prep.cut,this.#sprites,list=>{list.forEach(mm=>this.#prep.slice(mm));this.#sliced()})
  el.onpointerdown=e=>{e.preventDefault();this.chop()}
  this.#loop((dt)=>this.#board?.frame(dt))
 }
 chop(){
  const b=this.#board;if(!b||b.finished)return
  const mm=b.chop();this.#host.chopSound()
  if(mm){document.getElementById('jMm').textContent=mm.toFixed(1)+'mm';if(!b.finished)document.getElementById('jMmNote').textContent=mm<2?'너무 얇아요. 조금 천천히.':mm<3?'얇은 편이에요.':mm<=5?'좋아요, 이 박자 그대로!':mm<=6.5?'조금 두꺼워요.':'두꺼워요. 조금 빠르게.'}
 }
 butcher(){this.#prep.askButcher();this.saucePage()}
 #sliced(){
  const p=this.#prep,gap=p.thick-p.thin
  setTimeout(()=>{
   if(this.#prep!==p)return
   const text=p.mean<2.3?'종잇장처럼 얇네요. 금방 익지만 부서지기 쉬워요.':p.mean>6.2?'두툼해요. 속까지 익히려면 오래 볶아야 해요.':gap>2.4?'두께가 들쭉날쭉해요. 두꺼운 조각이 익었는지 꼭 확인하세요.':'고르게 잘 썰었어요!'
   this.#host.modal('<h2>평균 '+p.mean.toFixed(1)+'mm</h2><p>얇은 쪽 '+p.thin.toFixed(1)+'mm · 두꺼운 쪽 '+p.thick.toFixed(1)+'mm</p><div class="ticket">'+text+'</div>'+this.#btn('양념장 만들기','saucePage()','wide go')+(this.#practice?this.#btn('다시 썰기','again()','wide'):''),true)
  },380)
 }
 again(){this.#host.hide();this.#prep.resetSlices();this.slicePage()}
 // ── 3. 양념장 ──
 saucePage(){
  this.#host.hide()
  this.#show(this.#bar(2)+'<div class="pad"><h2>우리 집 양념장</h2><p>고기 1인분(200g)에 넣을 양이에요. 손님마다 입맛이 달라요. 볶을 때 더할 수는 있어도 뺄 수는 없어요.</p><div class="jBowlRow"><canvas id="jBowl" width="390" height="300"></canvas><div><b>숟가락으로 찍어 보니</b><p id="jSay"></p></div></div><details class="jMemo"><summary>수첩에 베껴 둔 인터넷 레시피</summary><p>고추장 1, 고춧가루 1, 간장 1, 설탕 1, 다진 마늘 1, 맛술 1큰술. 생강 조금.</p><p class="red">먹어 보니 내 입엔 좀 달았다.</p></details><div class="jSauce">'+JEYUK.sauce.map((x,i)=>'<div class="dose">'+this.#icon(x.key,40)+'<div><b>'+x.name+'</b><small>'+x.unit+'</small></div><div class="count16">'+this.#btn('−','dose('+i+',-1)')+'<b id="jd'+i+'"></b>'+this.#btn('＋','dose('+i+',1)')+'</div></div>').join('')+'</div></div><div class="foot">'+this.#btn('비우기','clearSauce()')+this.#btn('재우기 정하기','restPage()','go')+'</div>')
  this.#sauceView()
 }
 dose(i,n){this.#prep.adjust(JEYUK.sauce[i].key,n);this.#host.tick(n>0?i:0);this.#sauceView()}
 clearSauce(){this.#prep.useSauce({});this.#sauceView()}
 #sauceView(){
  const p=this.#prep
  JEYUK.sauce.forEach((x,i)=>{const v=p.amount(x.key);document.getElementById('jd'+i).textContent=v?(v%1?(v>1?Math.floor(v):'')+'½':v):'0'})
  const salt=p.total('salt'),sweet=p.total('sugar'),heat=p.total('heat'),clean=p.total('clean')
  const w=(v,a)=>a.find(([n])=>v<n)[1]
  document.getElementById('jSay').textContent=!p.hasSauce?'아직 빈 그릇이에요.':[w(salt,[[1.6,'간이 약해요'],[3,'간이 순해요'],[4.6,'간이 적당히 세요'],[99,'꽤 짜요']]),w(sweet,[[7,'달지 않아요'],[15,'은은하게 달아요'],[25,'달콤해요'],[99,'아주 달아요']]),w(heat,[[.5,'안 매워요'],[1.1,'살짝 매워요'],[2.1,'매콤해요'],[99,'얼얼해요']]),clean<1.4?'고기 냄새를 잡기엔 약해요':'마늘과 생강 향이 좋아요'].join('. ')+'.'
  const c=document.getElementById('jBowl').getContext('2d');c.setTransform(3,0,0,3,0,0);c.clearRect(0,0,130,100)
  const disc=(r,q,col)=>{c.beginPath();c.ellipse(65,52,r,r*q,0,0,7);c.fillStyle=col;c.fill()}
  c.fillStyle='rgba(60,30,10,.18)';c.beginPath();c.ellipse(67,62,56,34,0,0,7);c.fill();disc(57,.72,'#cfc3ae');disc(55,.7,'#fffaf0');disc(48,.68,'#e4d9c6')
  if(p.hasSauce){
   const red=jClamp(heat/1.8),dark=jClamp(p.amount('soy')/3),col=mix3(mix3([214,150,90],[186,30,12],red),[84,24,8],dark*.6),r=26+Math.min(19,(salt+sweet*.3+heat*3))
   const g=c.createRadialGradient(54,42,3,65,52,r);g.addColorStop(0,rgb(mix3(col,[255,170,120],.4)));g.addColorStop(1,rgb(col));c.beginPath();c.ellipse(65,52,r,r*.66,0,0,7);c.fillStyle=g;c.fill()
   const dots=(n,color,s,k)=>{for(let i=0;i<n;i++){const a=jSeed(i+k)*6.28,rr=Math.sqrt(jSeed(i*3+k))*r*.88;c.beginPath();c.ellipse(65+Math.cos(a)*rr,52+Math.sin(a)*rr*.66,s,s*.7,a,0,7);c.fillStyle=color;c.fill()}}
   dots(p.amount('chili')*34,'rgba(120,8,0,.8)',.9,3);dots(p.amount('garlic')*20,'#f6e3ae',1.5,50);dots(p.amount('ginger')*12,'#e3bd62',1.1,90);dots(p.amount('pepper')*14,'#2c211c',.7,130)
   c.beginPath();c.ellipse(52,40,10,3,-.4,0,7);c.fillStyle='rgba(255,255,255,.45)';c.fill()
  }
 }
 // ── 4. 재우기 ──
 restPage(){
  const p=this.#prep;if(!p.hasSauce)return this.#host.toast('양념을 하나라도 넣어 주세요.')
  const n=this.#host.portions()
  this.#show(this.#bar(3)+'<div class="pad"><h2>언제 양념을 입힐까요?</h2><p>오늘 하루 장사 방식이 정해져요.</p>'+JEYUK.rest.map((r,i)=>'<button class="jRest" onclick="jeyuk.finishPrep('+i+')"><canvas data-rest="'+i+'" width="216" height="150"></canvas><span><b>'+r.name+'</b><small>'+r.note+'</small></span></button>').join('')+(this.#practice?'':'<div class="ticket">손질 비용 1인분 '+p.costPerPortion+'G × '+n+'인분 = <b>'+p.costPerPortion*n+'G</b></div>')+this.#btn('양념장 다시 만들기','saucePage()','wide')+'</div>')
  document.querySelectorAll('[data-rest]').forEach(el=>{const c=el.getContext('2d'),k=+el.dataset.rest;c.scale(3,3);for(let i=0;i<6;i++){c.save();c.translate(20+i%3*16,16+(i/3|0)*17+i%3*2);c.rotate(-.3+i*.13);c.drawImage(this.#sprites.get(i,0,[0,.55,1][k],0,p.cut.fat),-26,-26,52,52);c.restore()}})
 }
 finishPrep(i){
  this.#prep.chooseRest(i);const p=this.#prep
  this.#host.keepSauce(p.toJSON().sauce)
  if(!this.#practice)this.#host.keepPrep(p)
  this.#after()
 }
 // ── 볶기 ──
 #cookPractice(){this.#want=JeyukCritic.want(Math.floor(Math.random()*JEYUK.wants.length));this.#guest=Math.floor(Math.random()*6);this.#pan=new JeyukPan(this.#prep,1);this.cookPage()}
 order(guest,prep,saved){
  this.#practice=false;this.#prep=prep;this.#guest=guest.f;this.#want=JeyukCritic.want(guest.want);this.#pan=new JeyukPan(prep,guest.qty,saved)
  return this.#cookHtml()
 }
 cookPage(){this.#show(this.#cookHtml());this.mount()}
 #cookHtml(){
  const p=this.#prep,q=this.#pan.look.qty,chip=(key,name,fn)=>'<button class="jChip" id="jc-'+key+'" onclick="jeyuk.'+fn+'">'+this.#icon(key,38)+'<b>'+name+'</b></button>'
  this.#drawer=false;this.#tasted=false
  return (this.#practice?'<header class="jTop"><b>제육볶음 연습</b>'+this.#btn('나가기','quit()')+'</header>':'')+'<section class="jCook"><div class="jGuest">'+this.#host.face(this.#guest,50)+'<div><small>제육볶음 '+q+'인분 · '+p.cut.name+' '+p.mean.toFixed(1)+'mm · '+(p.marinated?'양념에 재움':'양념장 따로')+'</small><b>“'+this.#want.say+'”</b></div></div>'+
  '<div class="jStage"><canvas id="jWok" width="975" height="795" aria-label="웍. 위아래로 빠르게 흔들면 뒤집혀요"></canvas><span id="jClock"></span><div id="jSense" role="status"></div></div>'+
  '<div class="jChips">'+chip('oil','식용유','oil()')+chip('meat','고기','put(\'meat\')')+chip('onion','양파','put(\'onion\')')+chip('scallion','대파','put(\'scallion\')')+(p.marinated?'':chip('sauce','양념장 ½','put(\'sauce\')'))+chip('water','물 조금','water()')+'</div>'+
  '<div class="jFire">'+JEYUK.flame.map((f,i)=>this.#btn(f.name,'fire('+i+')','jf'+i)).join('')+this.#btn('웍질','toss()','jToss')+'</div>'+
  '<div class="jDrawer" id="jDrawer" hidden>'+JEYUK.fix.map((x,i)=>'<button class="jChip" onclick="jeyuk.fix('+i+')">'+this.#icon(x.key,32)+'<b>'+x.name+'</b><small>'+x.label+'</small></button>').join('')+'</div>'+
  '<div class="jActs">'+this.#btn('맛보기','taste()','pale')+this.#btn('한 점 잘라 보기','cutOpen()','pale')+this.#btn('간 더하기','toggle()','pale jMore')+this.#btn('접시에 담기','plate()','hot jPlate')+'</div><div class="row">'+this.#btn('볶는 요령','help()','mini')+this.#btn('다시 만들기','again2()','mini red')+'</div></section>'
 }
 mount(){
  const el=document.getElementById('jWok');if(!el)return
  this.#painter=new WokPainter(el,this.#pan,this.#host.wokImage(),this.#sprites);this.#refresh()
  const at=e=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)*390/r.width,(e.clientY-r.top)*318/r.height]}
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);const [x,y]=at(e);this.#drag={x,y,peak:y,dir:0,t:e.timeStamp}}
  el.onpointermove=e=>{
   const d=this.#drag;if(!d)return;const [x,y]=at(e);this.#painter.push((x-d.x)*.5,(y-d.y)*.45)
   const dir=Math.sign(y-(d.py??y));if(dir&&dir!==d.dir){if(d.dir&&Math.abs((d.py??y)-d.peak)>26&&e.timeStamp-d.t<900)d.armed=true;d.peak=d.py??y;d.dir=dir;d.t=e.timeStamp}
   d.py=y;if(d.armed&&Math.abs(y-d.peak)>30&&e.timeStamp-d.t<330){d.armed=false;this.toss()}
  }
  el.onpointerup=el.onpointercancel=()=>{this.#drag=null;this.#painter?.push(0,0)}
  this.#beat=0;this.#saved=0
  this.#loop((dt,t)=>{
   if(!this.#host.busy()){this.#pan.step(dt*JEYUK.speed)}
   this.#painter?.frame(dt,t);this.#beat+=dt;this.#saved+=dt
   if(this.#beat>.25){this.#beat=0;this.#sense();this.#host.sizzle(this.#noise())}
   if(this.#saved>2){this.#saved=0;this.#store()}
  })
 }
 #store(){if(!this.#practice)this.#host.savePan(this.#pan.toJSON())}
 #loop(fn){
  cancelAnimationFrame(this.#raf);this.#last=0
  const run=t=>{const dt=this.#last?Math.min(.06,(t-this.#last)/1000):0;this.#last=t;this.#raf=requestAnimationFrame(run);fn(dt,t)}
  this.#raf=requestAnimationFrame(run)
 }
 #noise(){const s=this.#pan.look;if(this.#host.busy()||!s.flame||s.T<90)return 0;return Math.min(.2,.03+(s.T-90)/1100+(s.meat.in||s.sauce.in?.05:0)+(s.water>3?.03:0))}
 #sense(){
  const s=this.#pan.look,$=i=>document.getElementById(i);if(!$('jSense'))return
  const c=Math.floor(s.clock);$('jClock').textContent=(c>=60?Math.floor(c/60)+'분 ':'')+c%60+'초'
  const empty=!s.meat.in&&!s.onion.in&&!s.scallion.in&&!s.sauce.in
  $('jSense').textContent=s.burn>.45?'탄내가 확 올라와요!':s.burn>.12?'매캐한 냄새가 나기 시작해요.':
   empty?(!s.flame&&s.T<60?'웍이 차가워요.':s.T<120?'웍에 온기가 돌아요.':s.T<185?'손을 대 보니 뜨끈해요.':s.oil?'기름이 물결치고 연기가 살짝 올라와요.':'웍에서 옅은 연기가 올라와요.'):
   !s.flame?'불이 꺼졌어요. 남은 열로 조금씩 익어요.':s.water>26?'물이 자작하게 고여 보글보글 끓어요.':s.water>13?'자글자글, 물기가 졸고 있어요.':s.still>36&&s.T>170?'바닥에서 치익— 눌어붙는 소리가 나요.':s.T>170&&s.water<8?(s.sauce.in?'양념이 바닥에 닿아 빠르게 졸아요.':'치이익! 겉이 노릇해지는 소리예요.'):s.T<110?'소리가 잠잠해요. 불이 약한가 봐요.':'지글지글 볶이고 있어요.'
 }
 #refresh(){
  const s=this.#pan.look,mark=(k,on)=>document.getElementById('jc-'+k)?.classList.toggle('used',!!on)
  mark('meat',s.meat.in);mark('onion',s.onion.in);mark('scallion',s.scallion.in);mark('sauce',s.sauce.in>=1);mark('oil',s.oil>=3)
  const b=document.querySelector('#jc-sauce b');if(b)b.textContent=s.sauce.in>=1?'다 넣음':s.sauce.in?'나머지 ½':'양념장 ½'
  document.querySelectorAll('.jFire button').forEach((b,i)=>b.classList.toggle('on',i===s.flame))
  this.#sense()
 }
 #did(n){this.#host.tick(n);this.#refresh();this.#store()}
 fire(n){this.#pan.setFlame(n);this.#did(n)}
 oil(){if(!this.#pan.addOil())return this.#host.toast('기름은 이만하면 충분해요.');this.#did(2)}
 water(){this.#pan.addWater();this.#painter?.splash('rgba(220,240,250,.8)');this.#host.burst();this.#did(1)}
 put(kind){
  if(!this.#pan.add(kind))return this.#host.toast('이미 다 넣었어요.')
  this.#painter?.enter(kind)
  this.#host.burst();this.#did(4)
 }
 fix(i){this.#pan.addFix(i);this.#host.toast(JEYUK.fix[i].name+' '+JEYUK.fix[i].label+' 넣었어요.');this.#did(i)}
 toggle(){this.#drawer=!this.#drawer;document.getElementById('jDrawer').hidden=!this.#drawer}
 toss(){
  if(this.#host.busy())return
  const s=this.#pan.look;if(!s.meat.in&&!s.onion.in&&!s.scallion.in)return this.#host.toast('먼저 재료를 넣어 주세요.')
  const flare=this.#pan.toss();this.#painter?.toss(flare);this.#host.burst(flare);this.#host.buzz(flare?24:10)
 }
 taste(){this.#tasted=true;this.#host.modal('<h2>한 숟갈 맛보기</h2><div class="ticket">'+JeyukCritic.words(this.#pan)+'</div><p>손님 말을 다시 떠올려 보세요.</p><p>“'+this.#want.say+'”</p>')}
 cutOpen(){
  const done=this.#pan.taste().done,c=mix3([214,62,82],[206,160,130],jClamp((done-.35)/.65))
  this.#host.modal('<h2>제일 두꺼운 조각을 잘랐어요</h2><div class="jOpen" style="--core:'+rgb(c)+'"><i></i></div><div class="ticket">'+JeyukCritic.cutOpen(this.#pan)+'</div>')
 }
 help(){this.#host.modal('<h2>볶는 요령</h2><div class="jTips"><p><b>웍부터 달궈요.</b> 찬 웍에 고기를 넣으면 물이 나와 삶아져요.</p><p><b>고기는 잠깐 가만히.</b> 강불에서 건드리지 않아야 겉이 노릇해져요. 너무 오래 두면 타요.</p><p><b>양념은 쉽게 타요.</b> 고추장과 설탕이 들어가면 불을 줄이거나 쉬지 않고 뒤집어요. 마르면 물을 조금 부어요.</p><p><b>졸이면 짜져요.</b> 간은 마지막에 한 번 더 봐요.</p><p><b>대파는 두 가지 길.</b> 처음 기름에 볶으면 파기름, 마지막에 넣으면 산뜻해요.</p></div><p>웍을 누른 채 위아래로 빠르게 움직이거나 웍질 버튼을 눌러 뒤집어요. 창이 열려 있는 동안은 시간이 멈춰요.</p>')}
 again2(){if(this.#practice){this.#pan=new JeyukPan(this.#prep,1);return this.cookPage()}this.#host.redo()}
 plate(){
  const s=this.#pan.look
  if(!s.meat.in)return this.#host.toast('고기가 없는 제육볶음은 낼 수 없어요.')
  this.#host.modal('<h2>이대로 낼까요?</h2><p>'+(this.#tasted?'':'아직 맛을 안 봤어요. ')+(s.sauce.in?'':'양념장을 넣지 않았어요. ')+'담고 나면 되돌릴 수 없어요.</p>'+this.#btn('손님에게 내기','serve()','wide go')+this.#btn('조금 더 볶기','resume()','wide'),true)
 }
 resume(){this.#host.hide()}
 serve(){
  const r=JeyukCritic.inspect(this.#pan,this.#want);this.#host.hide();this.#host.toast('');this.unmount()
  if(this.#practice)return this.#practiceResult(r)
  this.#host.finish(r,JeyukStation.report(r))
 }
 static report(r){
  return '<div class="jReport"><h3>오늘의 복기</h3>'+(r.problems.length?r.problems.slice(0,4).map(x=>'<div class="jBad"><b>'+x.text+'</b><em>−'+x.pen+'</em><small>'+x.tip+'</small></div>').join(''):'')+r.good.map(x=>'<div class="jGood">'+x+'</div>').join('')+(!r.problems.length&&!r.good.length?'<div class="jGood">흠잡을 데가 없어요.</div>':'')+'</div>'
 }
 #practiceResult(r){
  const stars=this.#host.stars(r.score),mood=r.raw||stars<3?1:stars===5?3:2
  this.#show('<header class="jTop"><b>제육볶음 연습</b>'+this.#btn('나가기','quit()')+'</header><div class="pad"><div class="card jResult">'+this.#host.dish(150)+'<div class="jStars">'+'★'.repeat(stars)+'☆'.repeat(5-stars)+'</div><b>'+r.score+'점</b><div class="jGuest">'+this.#host.face(this.#guest,56,mood)+'<div><small>부탁한 말: '+this.#want.say+'</small><b>“'+r.text+'”</b></div></div>'+JeyukStation.report(r)+'</div>'+this.#btn('같은 고기로 다음 손님','next()','wide go')+this.#btn('양념장부터 다시','saucePage()','wide pale')+this.#btn('처음부터 손질하기','practice()','wide')+'</div>')
 }
 next(){this.#cookPractice()}
}
const jeyuk=new JeyukStation({
 btn,modal,hide,toast,
 icon(key,z){const f={gochujang:29,meat:23,onion:28,scallion:9}[key],b={chili:7,soy:4,sugar:1,garlic:6,ginger:25,mirim:26,pepper:3,sesame:9,oil:30}[key]
  return f!=null?food(f,z):b!=null?bottle(b,z):key==='sauce'?'<i class="jSaucePot" style="--s:'+z+'px"></i>':'<i class="jWater" style="--s:'+z+'px"></i>'},
 face:(i,z,m=0)=>face(i,m,z),dish:z=>dish(JEYUK.id,z),
 render(html){clearPan();$('app').className='jeyukMode';$('app').innerHTML=html;hydrate($('app'));scrollTo(0,0)},
 back(){draw(true)},
 portions:()=>Math.max(1,s.stock[23]),
 lastSauce:()=>s.sauce17||{},
 keepSauce(v){s.sauce17=v;save()},
 keepPrep(p){
  p.setDay(s.day);s.prep17=p.toJSON()
  const n=Math.min(s.g,p.costPerPortion*Math.max(1,s.stock[23]));s.g-=n;s.paid+=n;save()
 },
 wokImage:()=>sheetsImg[2],
 busy:()=>$('pop').open||document.hidden,
 sizzle:v=>crackle(v),burst:big=>crackle(big?.2:.1,big?.5:.22),chopSound:()=>{crackle(.16,.06);buzz(9)},
 tick:ping,buzz,
 savePan(o){if(s.order){s.order.jeyuk=o;save()}},
 redo:()=>discard(),
 stars:starsOf,
 finish(r,report){s.order.refund=r.raw;s.order.report=report;complete(r.score,r.text)}
})
const isJeyuk=()=>guest()?.id===JEYUK.id&&!s.invite
const jeyukReady=()=>s.prep17?.day===s.day
const jeyukWant=c=>c.f+c.taste*2+c.pref*3
function jeyukEntry(){
 return '<div class="focus16 jEntry">'+dish(JEYUK.id,58)+'<div class="grow"><b>제육볶음 제대로 볶기</b><small>고기 썰기부터 양념장, 불 조절까지 · 무료 연습</small></div>'+btn('연습하기','jeyuk.practice()','mini go')+'</div>'
}
function jeyukOrderPage(){
 const c=guest()
 return jeyuk.order({f:c.f,qty:c.qty,want:jeyukWant(c)},new MeatPrep(s.prep17),s.order.jeyuk||null)
}
