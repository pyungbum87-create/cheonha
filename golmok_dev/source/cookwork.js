const modeFor=(i,m)=>category[i]===1?'toast':m===2?(category[i]===3?'stew':'soup'):m>2?'cool':m===1?'skillet':'wok'
const onToast=()=>s.order?.cookMode==='toast',inPot=()=>['soup','stew'].includes(s.order?.cookMode)
function prepOrder(o,id){
 o.cookMode=modeFor(id,o.method);o.face=0;o.sides=[0,0];o.melt=0;o.flips=0
 o.broth=0;o.boiled=false;o.simmer=0;o.extract=0;o.stir=0;o.turn=0
}
function methodNote(){
 let o=s.order
 if(onToast())return '팬에 버터를 넣고 약불로 녹여요. 빵과 속재료를 올리고 양면을 각각 90~110%로 구워요. 빵을 탭하거나 뒤집개를 눌러 뒤집을 수 있어요.'
 if(inPot())return '육수를 붓고 재료를 넣은 뒤 강불로 끓이세요. 끓기 시작하면 약불로 줄이고 가끔 저어요. '+(o.cookMode==='stew'?'찌개는 충분히 졸여야 맛이 깊어져요.':'국은 수분이 너무 줄지 않게 해 주세요.')
 if(cold())return '재료를 넣고 속도를 고르세요. 가끔 섞고 주문한 질감에 맞춰 멈춰요.'
 return '재료를 넣고 불을 켜요. 웍을 좌우로 흔들면 섞이고 밀었다 당기면 뒤집혀요. 95% 부근에서 불을 끄고 간을 보세요.'
}
function pourStock(){
 const o=s.order;if(!inPot())return
 o.broth=Math.min(1,o.broth+(o.broth?.2:1));ping(2);syncCook();save()
}
function turnBread(){
 const o=s.order
 if(!o.items.some(x=>x.g===0&&x.state===1))return toast('식빵을 팬에 올려 주세요.')
 if(o.turn>0)return
 o.turn=.36;o.face=1-o.face;o.flips++;o.mixed++;buzz(12);ping(3);syncCook();save()
}
function stirPot(){
 let o=s.order
 if(!o.broth||!active().length)return toast('육수와 재료를 먼저 넣으세요.')
 if(o.stir>0)return
 o.stir=.62;o.mixed++;o.still=0;o.even=Math.min(1,o.even+.35);ping(1);syncCook();save()
}
function primaryAction(){
 if(onToast())turnBread()
 else if(inPot())stirPot()
 else if(s.order.method===1)fold()
 else toss()
}
function stationTick(o,dt){
 o.turn=Math.max(0,o.turn-dt);o.stir=Math.max(0,o.stir-dt)
 if(!o.heat)return
 const hot=o.heat===2,load=1+(qty()-1)*.10
 o.elapsed+=dt;o.temp+=((hot?1.49:.74)-o.temp)*(1-Math.exp(-dt*2.1/load))
 const a=active(),flux=dt*o.temp/load
 if(onToast()){
  if(a.some(x=>x.g===15))o.melt=Math.min(1,o.melt+flux*1.8)
  if(a.some(x=>x.g===0)&&o.turn<=0){
   o.sides[o.face]+=flux/2.75
   o.burn+=Math.max(0,o.sides[o.face]-1.2)*flux*1.4
  }
  for(let x of a)x.v=x.g===15?o.melt:x.g===0?Math.min(...o.sides)*x.goal:x.v+flux
  if(Math.max(...o.sides)>=1.72){power(0);toast('한쪽이 너무 익어 불을 껐어요. 뒤집어 주세요.')}
 }else{
  if(!o.broth){power(0);return}
  const stew=o.cookMode==='stew'
  if(o.temp>=1||o.elapsed>=5&&o.temp>.65)o.boiled=true
  if(!o.boiled)return
  o.still+=dt;o.simmer+=dt
  o.extract+=dt*(hot?.79:1)/(stew?8:5.6)/load
  o.broth=Math.max(0,o.broth-dt*(hot?.092:.027))
  for(let x of a)x.v+=flux*1.28
  if(o.still>4.8)o.even=Math.max(0,o.even-dt*.025)
  if(o.broth<.2){o.burn+=.3;power(0);toast('육수가 줄었어요. 조금 더 부어 주세요.')}
  if(o.extract>=1.6){power(0);toast('충분히 끓여서 불을 껐어요.')}
 }
}
function stationGrade(o,c){
 let score,least,note,name
 if(onToast()){
  const [a,b]=o.sides,aim=[1,.86,1.12][c.pref]
  least=Math.min(a,b,o.melt)
  let penalty=(Math.abs(a-aim)+Math.abs(b-aim))*38+Math.abs(a-b)*20+o.burn*14
  score=100-penalty-taste().score;name='버터 팬 토스트'
  note=Math.min(a,b)<.8?'한 면을 더 구우면 좋겠어요.':Math.max(a,b)>1.23?'가장자리가 조금 썼어요.':Math.abs(a-b)>.19?'양쪽이 조금 다르게 익었어요.':taste().score>6?taste().text:'겉은 바삭하고 안쪽은 부드러워요. 버터 향이 참 좋네요.'
 }else{
  const stew=o.cookMode==='stew',goal=[1,.86,1.13][c.pref],body=stew?.67:.84
  let core=o.items.filter(x=>x.goal),doneness=Math.min(...core.map(x=>x.v/x.goal))
  least=Math.min(o.extract,doneness)
  score=100-40*Math.abs(o.extract-goal)-45*Math.max(0,.92-doneness)-Math.abs(o.broth-body)*39-(1-o.even)*14-o.burn*23-taste().score
  name=stew?'은근히 졸인 찌개':'맑게 끓인 국물'
  note=o.broth<.45?'국물이 많이 졸았네요.':o.extract<.8?'조금 더 우려내면 좋겠어요.':o.even<.45?'국물을 골고루 저어 주세요.':taste().score>6?taste().text:stew?'재료마다 진한 국물이 잘 배었어요.':'국물이 시원하고 깔끔해요!'
 }
 return {name,least,quality:Math.round(score),style:0,note,score:clamp(Math.round(score),10,100)}
}
function stationInfo(f){
 const o=s.order,missing=o.items.filter(x=>!x.state),hot=o.heat>0
 if(onToast()){
  const [a,b]=o.sides.map(x=>Math.round(x*100))
  return {state:(o.face?'뒷면':'앞면')+' 굽기',label:'앞 '+a+'%　뒤 '+b+'%',cue:o.melt<1?'버터 '+Math.round(o.melt*100)+'%':f.least>=.88?'양면 완성':o.sides[o.face]>=.9?'지금 뒤집기':'노릇하게',values:[['앞면',o.sides[0]],['뒷면',o.sides[1]],['버터',o.melt]],
   tip:!o.items[0].state?'버터를 탭해서 팬에 올려요.':o.melt<1?hot?'버터가 녹으면 빵을 올려요.':'약불을 켜서 버터를 녹이세요.':missing.length?'빵과 속재료를 올리세요.':!o.items.some(x=>x.g===0&&x.state===1)?'덜어 둔 빵을 다시 올리세요.':f.least>=.88?(o.sampled?'주문과 소스를 확인한 뒤 담으세요.':'불을 끄고 소스를 뿌린 뒤 담으세요.'):o.sides[o.face]>=.9?'뒤집개로 반대쪽을 구우세요.':!hot?'약불로 양면을 90~110%까지 구워요.':'빵을 탭하거나 뒤집개를 눌러요.'}
 }
 if(inPot())return {state:o.boiled?'우리는 중':'육수 데우기',label:'우림 '+Math.round(o.extract*100)+'% · 국물 '+Math.round(o.broth*100)+'%',cue:o.boiled&&o.heat===2?'약불로 줄이기':!o.broth?'육수 먼저':o.boiled?'보글보글':'가열 준비',values:[['온도',o.temp],['우림',o.extract],['국물',o.broth]],tip:!o.broth?'냄비에 육수를 부으세요.':missing.length?'재료를 넣고 강불로 끓여요.':!o.boiled?'강불로 끓인 다음 약불로 줄여요.':o.broth<.35?'육수를 조금 보충해 주세요.':o.heat===2?'약불로 줄이고 가끔 저어 주세요.':f.least>=.9?'국물이 우러났어요. 간을 보고 담으세요.':o.still>1.6?'국자로 한 번 저어 주세요.':'약불로 은근하게 끓여요.'}
 return null
}
function canPlate(){
 let o=s.order
 if(onToast()&&(o.melt<.94||Math.min(...o.sides)<.62))return '버터를 녹이고 빵의 양면을 62% 이상 구워 주세요.'
 if(inPot()&&(!o.boiled||o.broth<.25||o.extract<.7))return '국물을 보충하고 우림을 70% 이상으로 올려 주세요.'
 return ''
}
function workshop(){
 const o=s.order,c=guest(),inv=s.invite,wok=o.method===0
 let controls=onToast()?btn('버터 녹이기','butterStart()','pale')+btn('빵과 속재료 올리기','batch()'):inPot()?btn('육수 붓기','pourStock()','pale')+btn('재료 넣기','batch()'):btn('전부 넣기','batch()','pale')+(cold()?'':btn('기름',c.id===1?'riceOil()':'oil()'))+(wok?btn('비비기','fold()'):'')
 if(methods[c.id].length>1&&!inv)controls+=btn('도구 변경','switchTool()')
 let main=onToast()?'뒤집개':inPot()?'국자 젓기':wok?'웍질':cold()?'섞기':'뒤집기'
 return '<section class="kitchen kitchen15"><div class="line orderTop">'+face(c.f,0,42)+'<div class="grow"><b>'+(inv?dishTypes[inv.k]:title(c.id)+'　'+c.qty+'인분')+'</b><small>'+(inv?letters[inv.k].title:texture(c)+' '+wishText(c))+'</small></div>'+btn(inv?'주문서':'조리법',inv?'orderCard()':'cookHelp()','mini')+'</div>'+
 '<div class="bench"><div class="cook"><canvas id="wok" width="1000" height="490" aria-label="'+main+' 조리대"></canvas><span id="badge"></span><span id="cue"></span>'+sideBowls(o)+'</div><div class="tray">'+o.items.map((x,i)=>'<button class="ing" id="item'+i+'" onclick="put('+i+')">'+food(x.g,40)+'<b>'+stockNames[x.g]+'</b><small id="val'+i+'"></small></button>').join('')+'</div></div>'+
 '<div class="station"><div class="thermo"><div class="row"><b id="state"></b><span id="ready"></span></div><progress id="done" max="1"></progress><div id="sensory" class="sensory"></div></div><div id="tip" class="actionNote" role="status"></div><div class="opt">'+controls+'</div>'+
 '<div class="heatDock"><div class="fires">'+[0,1,2].map(n=>btn((cold()?['정지','천천히','빠르게']:['불 끄기','약불','강불'])[n],'power('+n+')','p'+n)).join('')+btn(main,'primaryAction()','flip')+'</div><div class="pass">'+btn(sauceName(),'spices()','pale')+btn('접시에 담기　→','plate()','go')+'</div></div>'+
 (wok?'<div class="feedback">'+motionBar()+'</div>':'')+'<div class="row extra">'+(inv?btn('편지 나가기','exitLetter()','mini'):wok?btn('웍 시범','pause();practice()','mini'):'<small>'+tech[o.method]+'</small>')+btn('다시 만들기',inv?'retryLetter()':'discard()','mini red')+'</div></div></section>'
}
function butterStart(){
 if(!onToast())return
 if(!s.order.items[0].state)put(0)
 if(s.order.melt<1)power(1)
}
function panHandle(ctx,wok){
 ctx.save();ctx.translate(128,-3);ctx.rotate(wok?.13:.045)
 function piece(x,y,w,h,r,colors){
  let g=ctx.createLinearGradient(0,y,0,y+h)
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
  ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
 }
 let chrome=['#333d42','#cedbdf','#788286','#3f464a','#20262b'],brass=['#674126','#ffdf92','#b57227','#643413']
 piece(1,-8,41,22,6,chrome)
 piece(32,-13,92,33,14,['#191814','#2c2119'])
 piece(30,-15,94,31,13,wok?['#47210d','#be713b','#96522b','#603115','#351d12']:['#172828','#36635e','#224b47','#102626','#0e1b1a'])
 piece(31,-14,9,29,3,wok?brass:chrome)
 ctx.lineWidth=.9;ctx.strokeStyle=wok?'#3c190c66':'#a7cdc755'
 for(let i=0;i<8;i++){
  ctx.beginPath()
  if(wok){ctx.moveTo(42,i*3-11);ctx.bezierCurveTo(63,i*3-6,77,i*3-13,100,i*3-9)}
  else{ctx.moveTo(48+i*6,-9);ctx.lineTo(45+i*6,8)}
  ctx.stroke()
 }
 for(let [x,r,c] of [[109,6,'#dcb879'],[109,4,'#191a17'],[49,2.4,'#f1cb80']]){
  ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,0,r,0,Math.PI*2);ctx.fill()
 }
 ctx.restore()
}
function toastArt(ctx,o,t){
 const bread=o.items.find(x=>x.g===0)
 ctx.save();ctx.translate(228,132)
 if(o.items[0].state){
  ctx.fillStyle='#ffcf4b85';ctx.beginPath();ctx.ellipse(0,0,25+75*o.melt,14+39*o.melt,-.12,0,7);ctx.fill()
  if(o.melt<1){ctx.fillStyle='#ffe795';ctx.fillRect(-22,-16,44*(1-o.melt),32)}
  if(o.heat)for(let i=0;i<38;i++){let a=i*2.4;ctx.fillStyle='#fff3bbab';ctx.beginPath();ctx.arc(Math.cos(a)*95,Math.sin(a)*48,1.6+Math.sin(i+t/109),0,7);ctx.fill()}
 }
 if(bread.state===1){
  let a=o.turn/.36
  ctx.translate(0,-32*Math.sin(a*Math.PI));ctx.rotate(-.12);ctx.scale(1,Math.abs(Math.cos(a*Math.PI))*.74+.025)
  breadFace(ctx,o,o.sides[o.face])
  dress(ctx,o.spice,qty(),65,39,cyclePour(stovePour,t))
 }
 ctx.restore()
}
function potArt(ctx,o,t){
 ctx.save();ctx.translate(228,132)
 for(let k of [-1,1]){ctx.strokeStyle='#282625';ctx.lineWidth=12;ctx.beginPath();ctx.ellipse(k*139,0,27,23,0,0,7);ctx.stroke()}
 if(o.broth){
  let g=ctx.createRadialGradient(-25,-19,3,0,0,144)
  const id=guest().id,shade=({8:['#ffefc3','#b88a48'],9:['#d8a354','#86461b'],10:['#879744','#273f29'],11:['#f6e3b6','#927552'],13:['#c48538','#603616']})[id]||['#ef7837','#a32711']
  g.addColorStop(0,shade[0]);g.addColorStop(1,shade[1])
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,3,143,72,0,0,7);ctx.fill()
  if(o.heat)for(let i=0;i<34;i++){
   let a=i*2.4,r=30+i*37%95
   ctx.beginPath();ctx.strokeStyle='#ffedb898';ctx.lineWidth=1.3;ctx.arc(r*Math.cos(a),r*.47*Math.sin(a),1+(o.boiled?5:1)*((i+t/700)%1),0,7);ctx.stroke()
  }
 }
 if(o.stir>0){ctx.save();ctx.rotate(o.stir*5);ctx.fillStyle='#64351e';ctx.fillRect(22,-6,130,12);ctx.fillStyle='#9d562d';ctx.beginPath();ctx.ellipse(25,0,23,15,0,0,7);ctx.fill();ctx.restore()}
 ctx.restore()
}
function tossPieces(ctx,o,t){
 for(let i=0;i<o.items.length;i++){
  let x=o.items[i];if(x.state!==1||x.g===18)continue
  for(let j=0;j<([16,19].includes(x.g)?25:x.g===12?4:9);j++){
   let a=i*3.39+j*2.4+o.mixed*.28+o.stir*2,r=28+(i*39+j*61)%80
   drawPiece(ctx,x.g,228+Math.cos(a)*r,134+Math.sin(a)*r*.51+(o.boiled?2*Math.sin(t/185+j):0),(x.g===12?56:x.g===9?14:24)+(i+j)%7,j)
  }
 }
}
