// New ingredients and recipes append to the old indices so existing saves remain usable.
const harvest=[
 ['콩나물',4,'fff3bc'],['두부',5,'fff3df'],['된장',4,'a45528'],['미역',4,'255f47'],['소고기',15,'b64034'],['무',4,'e6f1cc'],['배추김치',6,'de461c'],['돼지고기',10,'e87d67'],['감자',5,'e2bd72'],['애호박',4,'83a734'],['순두부',6,'fff4dd'],['햄',8,'e27668'],['양파',4,'f4dbbd'],['고추장',5,'ac311d'],['오징어',12,'d39399'],['느타리',6,'b6926d'],['당근',4,'ed8120'],['숙주',4,'fcedbf'],['딸기',9,'cf3442'],['표고',7,'935b34'],['청양고추',5,'49964b'],['들깨',5,'d3b88c'],['깻잎',5,'387544'],['명란',12,'ee8460'],['유자청',7,'ffbc25'],['트러플',15,'42362a'],['양배추',4,'dae896']
]
for(let [n,c] of harvest){stockNames.push(n);costs.push(c)}
const families=['볶음','토스트','국','찌개','면','음료·과일']
const category=[1,0,4,4,5,5,1,5]
const seasonal=[
 ['콩나물국',2,49,3,0,[16,9,21],[11,17],'시원하고 맑게 끓여 주세요.'],
 ['두부 된장국',2,56,6,0,[18,17,25,9],[31,21],'구수한 국물이 좋아요.'],
 ['소고기 미역국',2,78,14,1,[19,20,9],[21,35],'미역이 부드러우면 좋겠어요.'],
 ['소고기뭇국',2,76,22,1,[20,21,9,28],[35,16],'무에 맛이 잘 배게 해 주세요.'],
 ['돼지 김치찌개',3,79,7,0,[22,23,17,9],[11,28],'김치가 푹 익으면 좋겠어요.'],
 ['된장찌개',3,71,12,1,[18,17,24,25,9],[31,28],'진한 된장 맛을 내 주세요.'],
 ['해물 순두부찌개',3,89,24,1,[26,13,11,9,8],[30,36],'부드럽고 얼큰하게 부탁해요.'],
 ['부대찌개',3,98,36,2,[27,22,12,17,9],[3,28],'햄과 김치 맛이 잘 섞이게요.'],
 ['김치볶음밥',0,62,4,0,[10,22,8,9],[27,3],'김치 향을 살려 주세요.'],
 ['제육볶음',0,80,10,0,[23,29,28,9],[11,32],'불향을 살짝 입혀 주세요.'],
 ['오징어볶음',0,86,19,1,[30,29,28,32],[9,16],'오징어는 너무 질기지 않게요.'],
 ['버섯볶음',0,59,8,0,[31,28,9],[25,32],'버섯 향이 좋으면 좋겠어요.'],
 ['감자채볶음',0,54,5,0,[24,32,28],[9,27],'살짝 아삭하게 볶아 주세요.'],
 ['소고기숙주볶음',0,94,29,1,[20,33,28,9],[11,35],'숙주의 아삭함을 살려 주세요.'],
 ['버섯 치즈 토스트',1,72,16,1,[15,0,31,3],[4,27],'버터 향이 진하면 좋겠어요.'],
 ['딸기 우유',5,55,11,0,[34,1,2],[7,5],'딸기가 조금 씹히면 좋겠어요.'],
 ['길거리 토스트',1,58,0,0,[15,0,8,42,32],[27,3,4],'양배추 달걀을 도톰하게 부탁해요.']
]
for(const [name,cat,price,study,lv,bag,extra,request] of seasonal){
 menu.push([name,+(cat===5),price,lv,bag,[],extra]);category.push(cat)
 lessons.push(study);methods.push(cat===0?[0]:cat===1?[1]:cat===5?[3,4]:[2])
 notes.push(request)
}
menu[0][4]=[15,0,3,4];menu[0][6]=[8,27,14]
menu[6][4]=[15,0,8,5];menu[6][6]=[2,34]
methods[0]=[1];methods[6]=[1];methods[1]=[0,1];methods[2]=[2];methods[3]=[0,2]
tech[1]='팬 굽기';tech[2]='냄비 끓이기'
const seasons=['봄','여름','가을','겨울'],skies=['맑음','비','무더위','쌀쌀함','눈']
const season=()=>Math.floor((s.day-1)/7)%4
const weather=()=>s.weather??0
const cropSets=[[16,25,34,33],[4,11,25,30,36],[2,24,31,35,37],[21,19,22,40]]
const lateShelf=[[35,22],[36,24],[37,28],[38,32],[39,38],[40,42],[41,54]]
function marketInit(){
 for(let [key,n] of [['stock',stockNames.length],['unit',stockNames.length],['basket',stockNames.length],['keep',stockNames.length],['hits',menu.length],['best',menu.length]]){
  let arr=s[key];if(!arr)continue
  while(arr.length<n)arr.push(key==='unit'?costs[arr.length]:0)
 }
 s.house??={};s.weather??=0;s.feature??=null
 if(s.brands[0]?.extra===15)s.brands[0].extra=8
 if(s.brands[6]?.extra===15)s.brands[6].extra=2
 if(s.order&&!s.order.cookMode)s.order.legacy=true
}
function demand(i){
 const cat=category[i]
 let n=10+(events[s.event][2].includes(i)?4:0)
 n+=[[1,3,2,0,1,2],[2,0,-1,-2,1,6],[3,2,2,3,1,0],[0,2,5,6,2,-3]][season()][cat]
 n+=[[1,1,0,0,0,1],[1,0,5,6,3,-3],[-1,0,-3,-4,0,9],[1,2,4,5,2,-2],[1,2,5,7,3,-4]][weather()][cat]
 return Math.max(3,n+(s.house[i]?2:0)+Math.min(3,Math.floor(s.hits[i]/5)))
}
function forecast(){
 if(s.day===1)return 3
 let fans=s.fans.filter(v=>v>=3).length
 let bias=s.list.reduce((a,i)=>a+demand(i),0)/s.list.length
 let n=4+s.level+Math.min(3,Math.floor(s.rep/35))+Math.floor(fans/3)+events[s.event][3]+(s.rate===0?1:s.rate===2?-1:0)+(bias>=16?1:bias<9?-1:0)
 return clamp(n,Math.max(3,s.special?.yes?s.special.n:0),Math.min(16,5+s.level*2+Math.floor(s.learn/12)))
}
function forecastMenu(n=forecast()){
 const list=s.list,booked=s.special?.yes?s.special.n:0,ids=Array(booked).fill(s.special?.i)
 const normal=Math.max(0,n-booked),weights=list.map(demand),counts=list.map(()=>0),all=sum(weights)
 for(let q=0;q<normal;q++){
  let score=weights.map((v,j)=>(q+1)*v/all-counts[j]+(normal>=list.length&&!counts[j]?2:0))
  let k=score.indexOf(Math.max(...score));counts[k]++;ids.push(list[k])
 }
 let pin=list.includes(s.feature)?s.feature:null
 if(s.day===1&&list.length===2&&list.includes(1)&&list.includes(24))return pin===1?[1,24,1]:[24,1,1]
 if(pin!==null&&normal>0){
  const j=ids.indexOf(pin,booked)
  if(j>=0)ids.splice(j,1)
  else ids.pop()
  ids.splice(booked,0,pin)
 }
 return ids
}
function rollGuests(){
 let n=forecast(),fixed=s.special?.yes?s.special.n:0
 if(s.day>2)n=Math.max(fixed,2,n+pick([-1,0,0,0,1]))
 let line=forecastMenu(n),rescue=s.smallDay===s.day||s.aidDay===s.day
 if(s.day<=2&&!fixed){
  let left=s.stock.slice(),remaining=[]
  for(const id of line){
   if(recipe(id).every(g=>left[g]>0)){
    recipe(id).forEach(g=>left[g]--);remaining.push(id)
   }
  }
  if(!remaining.length)remaining.push(s.list.find(i=>can(i)))
  line=remaining;n=line.length
 }else if(!fixed&&rescue&&!can(line[0]))line[0]=s.list.find(i=>can(i))
 if(s.day>3&&!rescue&&line.length>fixed+1&&rnd(4)===0){
  line[line.length-1]=pick(s.list.flatMap(i=>Array(demand(i)).fill(i)))
 }
 let peoplePool=people.flatMap((_,i)=>Array(s.fans[i]>=3?3:2).fill(i)),last=-1
 while(line.length){
  let slot=n-line.length,id=line.shift(),reserved=slot<fixed
  let q=1,limit=reserved||s.day<=2||rescue||s.learn<6?1:s.level>1?3:2
  while(q<limit&&line.includes(id)&&can(id)>q&&rnd(10)<5){line.splice(line.indexOf(id),1);q++}
  let f=s.day===1?slot:pick(peoplePool.filter(i=>i!==last));last=f
  s.customers.push({id,qty:q,f,fixed:reserved,budget:reserved||s.day===1||rnd(10)<(s.fans[f]>=3?7:4)?1.3:1.05,taste:s.day===1?0:rnd(5),pref:s.day<=2?0:rnd(3),wait:0,asked:false,alt:false})
 }
}
function newWeather(){
 let w=pick([[0,0,0,1,3],[0,1,2,2,2],[0,0,1,3,3],[0,1,3,4,4]][season()])
 if(s.day===1)w=0
 let e=s.day===1?0:w===1?1:w===2?2:pick([0,3,4,5,6,7].filter(v=>v!==s.event&&(w!==4||v!==3)))
 s.weather=w;return e
}
function planMorning(){
 for(const g of cropSets[season()])s.unit[g]=Math.max(2,Math.round(s.unit[g]*.78))
 let pool=available().sort((a,b)=>demand(b)-demand(a))
 s.feature=null;s.list=pool.slice(0,Math.min(2+s.level,4))
 if(s.day===1){s.list=[24,1];s.feature=24}
 if(s.day===2)s.list=unlocked(8)?[0,1,8]:[0,1,24]
 if(s.level>=1){let i=pick(pool);s.special={i,n:2+Math.min(3,s.level),bonus:45+s.level*15,yes:false}}
 s.forecast=forecast()
}
function weatherLine(){
 const cheap=cropSets[season()].filter(g=>available().some(i=>recipe(i).includes(g)))
 const hot=available().sort((a,b)=>demand(b)-demand(a)).slice(0,2)
 return '<div class="forecast"><div class="row"><span>'+seasons[season()]+' '+((s.day-1)%7+1)+'일　·　'+skies[weather()]+'</span><span>'+ (s.day===1?'첫 장사':events[s.event][0])+'</span></div><h2>오늘은 '+forecast()+'인분 예상</h2><p>'+(s.day===1?'첫 주문은 '+title(forecastMenu()[0])+'예요.':hot.map(title).join(' · ')+' 주문이 유력해요.')+'</p><small>'+(cheap.length?'제철 할인　'+cheap.map(g=>stockNames[g]).join(' · '):s.day===1?'첫날부터 토스트 2종을 골라 팔 수 있어요.':events[s.event][1])+'</small></div>'
}
function toastShortcut(){
 const chosen=s.list.includes(s.feature)&&category[s.feature]===1
 return '<div class="focus16">'+dish(chosen?s.feature:24,55)+'<div class="grow"><b>'+(chosen?title(s.feature):'토스트 장사')+'</b><small>'+(chosen?(s.special?.yes?'예약 다음 주문':'첫 주문')+' · 재료를 담아 주세요':'구울 토스트를 골라 보세요')+'</small></div>'+btn('토스트 선택','toastMenu()','mini pale')+'</div>'
}
function toastMenu(){
 modal('<h2>어떤 토스트를 구울까요?</h2><p>고른 메뉴를 첫 주문으로 받고, 오늘 예상량으로 장바구니를 다시 채워요. 예약이 있으면 예약을 먼저 받아요.</p>'+[24,0,6,22].map(i=>btn(dish(i,65)+'<div><b>'+title(i)+'</b><small>'+(unlocked(i)?seasoningLabel(i):requirement(i))+'</small></div>','featureToast('+i+')','breadChoice',!unlocked(i))).join(''))
}
function featureToast(i){
 if(s.phase!=='buy'||!unlocked(i)||category[i]!==1)return
 let others=s.list.filter(j=>j!==i)
 if(others.length>=limit()){
  let j=others.findIndex(x=>category[x]===1&&(!s.special?.yes||x!==s.special.i))
  if(j<0)j=others.findLastIndex(x=>!s.special?.yes||x!==s.special.i)
  others.splice(j,1)
 }
 s.feature=i;s.list=[i,...others];hide();s.forecast=forecast();suggest()
 if(!forecastMenu().includes(i))toast('예약으로 꽉 찼어요. 이번에는 예약을 취소해야 해요.')
 else if(!can(i,true))toast('토스트 재료가 부족해요. 장바구니를 확인하세요.')
}
let familyFilter=-1
function filters(fn){
 return '<div class="cats">'+['전체',...families].map((n,j)=>btn(n,fn+'('+(j-1)+')',familyFilter===j-1?'on':'')).join('')+'</div>'
}
function choose(i){
 if(!unlocked(i)||s.phase!=='buy')return
 if(s.list.includes(i)){
  if(s.special?.yes&&i===s.special.i)return
  if(s.list.length===1)return
  s.list=s.list.filter(x=>x!==i);if(s.feature===i)s.feature=null
 }else{
  if(s.list.length>=limit())return
  s.list.push(i);if(category[i]===1)s.feature=i
 }
 s.basket=zeros();s.forecast=forecast();draw();selectMenu(familyFilter)
}
function selectMenu(filter=-1){
 familyFilter=filter
 let list=menu.map((m,i)=>i).filter(i=>filter<0||category[i]===filter).sort((a,b)=>+unlocked(b)-+unlocked(a)||demand(b)-demand(a))
 modal('<div class="row"><h2>오늘의 메뉴판</h2><b>'+s.list.length+' / '+limit()+'</b></div><p>체크한 메뉴를 눌러 빼세요. 변경하면 장바구니를 비워요. 예약 메뉴는 예약을 취소한 뒤 뺄 수 있어요.</p>'+
 '<div class="chips">'+s.list.map(i=>btn(title(i)+(s.special?.yes&&s.special.i===i?' · 예약':' ×'),'choose('+i+')','mini pale')).join('')+'</div>'+filters('selectMenu')+
 '<div class="grid">'+list.map(i=>{let yes=s.list.includes(i),lock=!unlocked(i);return btn(dish(i,66)+'<b>'+(yes?'✓ ':'')+title(i)+'</b><small>'+(lock?requirement(i):money(price(i))+' · '+(popular(i)?'인기':'원가 '+cost(i)+'G'))+'</small>','choose('+i+')','pick '+(yes?'chosen':''),lock||!yes&&s.list.length>=limit())}).join('')+'</div>'+btn('이대로 장보기','hide()','go wide stay'),true)
}
function requirement(i){
 return [s.learn<lessons[i]?'직접 조리 '+lessons[i]+'회':'',s.level<menu[i][3]?stages[menu[i][3]]:''].filter(Boolean).join(' · ')
}
function supplies(i){
 return [...new Set([...menu[i][6],...lateShelf.filter(([g,n])=>s.learn>=n&&([1,5].includes(category[i])?[34,37,40,41]:[35,36,37,38,39,41]).includes(g)).map(a=>a[0])])].filter(g=>!menu[i][4].includes(g))
}
function book(filter=-1){
 familyFilter=filter
 let ids=menu.map((_,i)=>i).filter(i=>filter<0||category[i]===filter).sort((a,b)=>+unlocked(b)-+unlocked(a)||lessons[a]-lessons[b])
 return '<div class="pad notebook"><div class="row"><h2>조리 수첩</h2><b>'+available().length+' / '+menu.length+'종</b></div><p>직접 조리 '+s.learn+'건 · 개발점 '+s.research+'</p><details><summary>양념 33종과 거래처</summary><div class="shelf16">'+seasonNames.map((n,k)=>'<div>'+bottle(k,42)+'<b>'+n+'</b><small>'+(s.learn>=spiceAt[k]?pantry[k][3]:spiceAt[k]+'건 후')+'</small></div>').join('')+'</div><p>'+lateShelf.map(([g,l])=>stockNames[g]+(s.learn>=l?' ✓':' ('+l+'건)')).join(' · ')+'</p><p>인기 맛집부터 호평 3건을 모은 메뉴에 특선 재료를 추가할 수 있어요. 24건부터 조리 중 양념 화면에서 가게 비법을 저장해 보세요.</p></details>'+filters('switchFamily')+ids.map(i=>{
 let lock=!unlocked(i),h=s.house[i],brand=s.brands[i]
 return '<div class="card"><div class="line">'+dish(i,62)+'<div class="grow"><small>'+families[category[i]]+'　·　'+tech[methods[i][0]]+'</small><h3>'+title(i)+'</h3><small>'+(lock?requirement(i):money(base(i))+' · 호평 '+s.hits[i]+'건 · 최고 '+s.best[i]+'점')+'</small></div></div><p>'+recipe(i).map(g=>stockNames[g]).join(' · ')+'</p>'+(lock?'':(i===JEYUK.id?'<p>고기 썰기, 양념장, 재우기, 불 조절을 직접 해요.</p>'+btn('연습하기','jeyuk.practice()','mini go',!['buy','end'].includes(s.phase)):'<small>기본 간　'+seasoningLabel(i)+'</small><small>'+timing(i)+'</small><p>'+styles(i).map(a=>a[0]).join(' · ')+'</p>')+(h?'<p class="green">비법　'+esc(h.name)+' · '+mixLabel(h.mix)+'</p>':'')+(brand?'<b class="green">특선 재료　'+stockNames[brand.extra]+'</b>':'')+
 btn(brand?'특선 재료 변경 · 50G':'자체 상품 개발 · 250G + 5점','develop('+i+')','wide pale',s.level<2||s.hits[i]<3||(!brand&&s.research<5)||s.g<(brand?150:350)||!['buy','end'].includes(s.phase)))+'</div>'
 }).join('')+'</div>'
}
function switchFamily(i){$('bookList').innerHTML=book(i);hydrate($('bookList'))}
function develop(i){
 let edit=s.brands[i]
 modal('<h2>'+menu[i][0]+' · 특선 재료</h2><p>한 가지를 골라 매입 목록에 추가해요. 자체 상품 판매가는 기본보다 16G 높아요. 변경하면 장바구니를 비워요.</p><input id="brand" maxlength="14" value="'+esc(edit?.name||'우리집 '+menu[i][0])+'"><select id="extra">'+supplies(i).map(g=>'<option value="'+g+'" '+(edit?.extra===g?'selected':'')+'>'+stockNames[g]+' · 오늘 '+s.unit[g]+'G</option>').join('')+'</select>'+btn(edit?'변경 50G':'개발 250G + 5점','launch('+i+')','wide go'))
}
function launch(i){
 let name=$('brand').value.trim(),extra=+$('extra').value,edit=s.brands[i]
 if(!name||!supplies(i).includes(extra)||s.level<2||s.hits[i]<3||(!edit&&s.research<5)||!spend(edit?50:250))return
 s.brands[i]={name,extra};if(!edit)s.research-=5
 s.basket=zeros();hide();draw();businessMilestone();toast('특선 재료를 반영했어요. 장바구니를 다시 채우세요.')
}
function mixLabel(m){return m.map((v,k)=>v?seasonNames[k]+' '+v+units[k]:'').filter(Boolean).join(' · ')||'무첨가'}
function blendControls(){
 let h=s.house[guest().id]
 if(s.invite||s.level<2||s.learn<24)return '<small>인기 맛집과 직접 조리 24건부터 가게 비법을 기록해요.</small>'
 return '<section class="blend"><b>우리 가게의 비법</b>'+(h?btn(esc(h.name)+' 넣기','useMix()','wide pale')+'<small>'+mixLabel(h.mix)+'</small>':'')+btn('지금 간을 1인분 비법으로 저장','nameMix()','wide')+'</section>'
}
function nameMix(){
 if(!s.order.spice.some(v=>v>0))return modal('<h2>먼저 양념을 담아 주세요.</h2>'+btn('계량으로 돌아가기','spices()','wide go'))
 const id=guest().id,h=s.house[id]
 modal('<h2>비법 이름 짓기</h2><p>'+mixLabel(s.order.spice.map(v=>+(v/qty()).toFixed(2)))+'</p><input id="secretName" maxlength="16" value="'+esc(h?.name||s.shop+' 양념')+'"><p>이 비율을 다음 주문에 바로 쓸 수 있어요. 비법을 넣고 별 4개 이상을 받으면 팁 5G가 붙어요.</p>'+btn(h?'기존 비법 교체':'비법 저장','saveMix()','go wide'))
}
function saveMix(){
 let n=$('secretName').value.trim();if(!n||!s.order.spice.some(v=>v>0)){return nameMix()}
 if(s.level<2||s.learn<24||s.invite)return
 s.house[guest().id]={name:n,mix:s.order.spice.map(v=>+(v/qty()).toFixed(3))}
 s.order.secret=true;save();spices()
}
function useMix(){
 let h=s.house[guest().id];if(!h)return
 applySpices(seasonNames.map((_,k)=>+((h.mix[k]||0)*qty()).toFixed(2)),true)
}
