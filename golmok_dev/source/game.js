
const sheets=['@@ASSET:plates.webp@@','@@ASSET:human.webp@@','@@ASSET:steel.webp@@','@@ASSET:morsels.png@@','@@ASSET:dishes.png@@','@@ASSET:produce.png@@','@@ASSET:pantry.png@@'],key='golmok_save',$=x=>document.getElementById(x)
const stockNames=['식빵','우유','사과','치즈','토마토','초콜릿','녹차','포도','달걀','대파','밥','고추','면','새우','바질','버터'],costs=[5,5,6,7,5,8,7,8,5,3,5,3,6,10,4,6],people=['지은','도현','민준','선영','준호','수진']
const menu=[
 ['치즈 토스트',0,44,0,[0,3,4],[3,1,0],[15,8,14]],
 ['달걀 볶음밥',0,48,0,[10,8,9],[3,2,0],[13,11,15]],
 ['새우 얼큰면',0,67,1,[12,13,11,9],[4,2,1,0],[8,3]],
 ['토마토 파스타',0,65,1,[4,12,15,14],[4,3,1,0],[13,3]],
 ['사과 스무디',1,43,0,[2,1,7],[3,2,0],[5,6]],
 ['과일 컵',1,45,0,[7,2,1],[1,2,0],[5,6]],
 ['초코 토스트',0,56,0,[0,8,5],[3,2,0],[15,2]],
 ['말차 라테',1,46,1,[6,1,5],[3,1,0],[7,2]]
]
const stages=['포장마차','동네 가게','인기 맛집','프랜차이즈','전국 체인','식품 대기업']
const needs=[[750,12],[1900,30],[4400,65],[10500,120],[25000,200]]
const events=[
 ['바닷바람 부는 날','산책객이 몰려요. 토스트와 과일 컵이 인기예요.',[0,5],0],
 ['비 오는 오후','유동 인구가 줄고 따뜻한 한 끼를 찾아요.',[1,2,3],-1],
 ['한낮 무더위','시원한 음료 주문이 늘어요. 보관 공간이 2칸 줄어요.',[4,5,7],1],
 ['야구 경기','단체 손님이 왔어요. 밥과 면이 인기예요.',[1,2,3],2],
 ['디저트 축제','달콤한 메뉴가 인기예요. 초콜릿 도매가가 올라요.',[4,6,7],1],
 ['부두 직거래','새우와 과일이 반값이에요.',[2,4,5],0],
 ['골목 공사','손님은 적지만 점심시간에 볶음밥을 찾아요.',[0,1],-2],
 ['방송 촬영','오늘은 한정판 상품에 추가 팁 15G가 붙어요.',[0,3,6],2]]
const pick=a=>a[Math.floor(Math.random()*a.length)],rnd=n=>Math.floor(Math.random()*n),sum=a=>a.reduce((v,w)=>v+w,0),zeros=()=>Array(stockNames.length).fill(0),esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),money=n=>n.toLocaleString('ko-KR')+'G'
const btn=(t,f,c='',d=false)=>'<button class="'+c+'" onclick="'+esc(f)+'" '+(d?'disabled':'')+'>'+t+'</button>'
function hydrate(root){root.querySelectorAll('img[data-sheet]:not([src])').forEach(el=>{el.onerror=()=>{el.parentElement.classList.add('fail');el.parentElement.textContent=el.alt};el.src=sheets[el.dataset.sheet]})}
function modal(html,custom=false){$('pop').innerHTML=html+(custom?'':btn('닫기','hide()','wide'));hydrate($('pop'));if(!$('pop').open)$('pop').showModal();$('pop').scrollTop=0}
function hide(){$('pop').close()}
let timer,s,tab=0,fx='',audio
function toast(t){clearTimeout(timer);$('notice').textContent=t;timer=setTimeout(()=>$('notice').textContent='',2300)}
function ping(k=0){if(!s.sound)return;try{audio??=new AudioContext();audio.resume();let a=audio.createOscillator(),g=audio.createGain();a.connect(g);g.connect(audio.destination);a.frequency.value=370*2**(k/7);g.gain.value=.045;g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.23);a.start();a.stop(audio.currentTime+.24)}catch{}}
let memory=false
const lessons=[0,0,15,21,9,6,12,18]
const unlocked=(i)=>s.learn>=lessons[i]&&s.level>=menu[i][3]
const qty=()=>guest()?.qty||1
function face(i,m=0,w=63){return '<span class="pic expression" style="--s:'+w+'px"><img data-sheet="1" style="width:600%;left:-'+i*100+'%;top:-'+m*100+'%" alt="'+people[i]+'"></span>'}
function scene(i){return '<div class="scene" style="background-position:'+i%2*100+'% '+(i>>1)*100/3+'%"></div>'}
function startToast16(){
 if(s.phase!=='buy'||s.day!==1)return
 s.intro=2;s.list=[24,1];s.feature=24;suggest();openDay()
}
function opening(){
 return '<div class="novel">'+scene(s.intro)+'<div class="pad"><b class="chapter">골목상점　 /　마흔셋의 첫 장사</b><h2>'+(s.intro?'웍은 오늘 처음 잡았다':'마흔셋, 다시 시작')+'</h2><p>'+(s.intro?'중고 포장마차를 샀다. 메뉴는 길거리 토스트와 달걀 볶음밥. 웍을 한 번 흔들었더니 밥알이 죄다 앞치마에 붙었다. 손님 오기 전에 연습부터 해 보자.':'직업란에 ‘무직’이라고 적고 펜을 내려놨다. 먹는 일이라면 자신 있는데, 내 손으로 밥 한 끼 만들어 본 적은 없다.')+'</p><p>'+(s.intro?'언젠가는 이 포장마차의 이름을 단 가게를 전국에 열고 싶다.':'식어 가는 볶음밥을 보다가 문득 생각했다. 내가 제일 좋아하는 이 한 그릇으로 먹고살 수는 없을까?')+'</p>'+btn(s.intro?'웍질 연습하기':'포장마차를 보러 간다',s.intro?'practice()':'s.intro=1;draw(true)','wide go')+(s.phase==='buy'&&s.day===1?btn('길거리 토스트부터 굽기','startToast16()','wide pale'):'')+btn('제육볶음 연습 · 새로 만든 요리법','jeyuk.practice()','wide pale')+btn('바로 장보기 · 토스트와 볶음밥','s.intro=2;draw(true)','wide skip')+'</div></div>'
}
let training=null
function practice(){
 hide();s.intro=2;save();$('app').className='tutorial'
 training={old:s.order,t:0,shown:false,success:false}
 s.order={items:[10,8,9].map(g=>({g,goal:9,v:0,state:1})),mixed:0,still:1,heat:0,method:0,spice:[]}
 clearPan()
 $('app').innerHTML='<header><b>첫 수업 · 웍질</b><span>무료 연습</span></header><div class="pad"><h2 id="lesson">먼저 손잡이를 보세요</h2><p>손잡이를 위로 밀었다가 손가락을 떼지 말고 아래로 당겨요. 가볍게 좌우로 흔들면 밥이 풀려요.</p><div class="cook"><canvas id="wok" width="1000" height="490"></canvas></div>'+motionBar()+'<div id="lessonText" class="ticket">주황색 점을 보세요. 천천히 밀고 빠르게 당겨요.</div><div class="row act">'+btn('다시 보기','replay()')+btn('버튼으로 연습','tryFlip()','pale')+'</div>'+btn(training.old?'조리로 돌아가기':'첫 장사 시작하기','leavePractice()','wide go')+'<p>연습 중에는 재료가 줄거나 타지 않아요. 실전에서도 웍질 버튼을 쓸 수 있어요.</p></div>'
 bindPan();scrollTo(0,0)
}
function replay(){training.t=0;cool=0;meter(0,'시범 · 밀고 당기기');training.shown=false;training.success=false;$('lesson').textContent='먼저 손잡이를 보세요';$('lessonText').textContent='먼저 위로 밀고, 방향을 바꿔 아래로 당겨요.'}
function tryFlip(){training.shown=true;toss()}
function leavePractice(){let o=training.old;clearPan();training=null;s.order=o;draw(true)}
function practiceFrame(dt){
 let a=training;a.t+=dt
 if(!a.shown&&!hold){
 let t=a.t
 let y=t<.35?0:t<1.25?-24*(t-.35)/.90:t<1.45?-24+48*(t-1.25)/.20:Math.max(0,24-(t-1.45)*60)
 vessel.ty=y
 if(t>=1.44&&t-dt<1.44)toss(0,.69,true,1)

 if(t>=2.45){a.shown=true;vessel.ty=0;$('lesson').textContent='이번엔 직접 해 보세요';$('lessonText').textContent='주황색 점을 따라 위로 밀고 아래로 당겨 보세요.'}
 }
}
function pointerDemo(t){
 if(training.success)return
 let ctx=pan.getContext('2d'),phase=(t%1800)/1800
 let y=training.shown?phase<.55?157-83*phase/.55:phase<.68?74+110*(phase-.55)/.13:184-27*(phase-.68)/.32:145+vessel.ty*2.3
 ctx.save();ctx.setTransform(2,0,0,2,0,0);ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(412,76);ctx.lineTo(412,189);ctx.lineTo(399,176);ctx.moveTo(412,189);ctx.lineTo(425,176);ctx.stroke();ctx.beginPath();ctx.arc(412,y,14,0,Math.PI*2);ctx.fillStyle='#ff853b';ctx.fill();ctx.stroke();ctx.restore()
}

function progressText(){
 let next=menu.map((_,i)=>i).filter(i=>!unlocked(i)).sort((a,b)=>lessons[a]-lessons[b])[0]
 return next==null?'기본 메뉴 25종을 모두 익혔어요. 나만의 메뉴를 개발해 보세요.':menu[next][0]+'까지 '+(s.learn<lessons[next]?'직접 조리 '+(lessons[next]-s.learn)+'회 더':stages[menu[next][3]]+' 필요')+(menu[next][3]>s.level&&s.learn<lessons[next]?' · 가게 창업 필요':'')
}
function dayNote(){
 return '<div class="line note">'+(s.day===1?face(0,0,48):dish(s.list[0],53))+'<div class="grow"><b>'+(s.learn<3?'첫 과제 · 주문 세 건 직접 조리':'직접 조리 '+s.learn+'회 · 오늘의 도전')+'</b><small>'+progressText()+'</small></div>'+btn('웍 연습','practice()','mini pale')+'</div>'
}
function journal(){
 let fresh=available().filter(i=>!s.known.includes(i))
 return '<div class="card diary">'+scene(s.level===5?3:s.served?2:1)+'<div><b>마흔셋의 장사 일기 · '+s.day+'일</b><p>'+(s.scraps?'오늘 '+s.scraps+'인분을 버렸다. 다음에는 불부터 끄고 간을 보자.':s.served?(s.day===1?'처음으로 내 손으로 만든 음식을 팔았다. 손님이 첫 숟갈을 뜰 때는 나도 모르게 숨을 참았다.':s.stars>=4*s.served?'빈 접시가 돌아오니 오늘의 고생이 싹 풀렸다.':'손님이 남긴 말을 적어 뒀다. 내일은 조금 더 잘할 수 있겠지.'):'내일은 손님 수부터 다시 가늠해 보자.')+'</p><small>'+(fresh.length?'새 메뉴 · '+fresh.map(i=>menu[i][0]).join(', '):progressText())+'</small></div></div>'
}
function redoCost(){let missing=recipe(guest().id).map(i=>Math.max(0,qty()-s.stock[i])*Math.ceil(s.unit[i]*1.3));return s.redos===0&&s.day===1?0:sum(missing)}
function discard(){
 if(s.invite)return retryLetter()
 pause();let n=redoCost()
 modal('<h2>같은 주문을 다시 만들까요?</h2><p>지금 조리 중인 '+qty()+'인분을 버리고 다시 시작해요. 손님은 기다려 줘요.</p><div class="ticket">'+(s.day===1&&!s.redos?'첫날 한 번은 연습용 재료를 지원해요. 재고와 돈은 그대로예요.':'보유 재료를 먼저 쓰고 부족한 양만 시세보다 30% 비싸게 사요. 추가 비용 '+money(n))+'</div>'+btn(n>s.g?'잔액 부족 · 현재 음식 수정 가능':'버리고 다시 조리','redo()','wide hot',n>s.g)+btn('계속 요리하기','hide()','wide'))
}
function redo(){
 if(training||s.phase!=='cook')return
 let n=redoCost();if(n>s.g)return
 let m=s.order.method
 if(s.day===1&&!s.redos)recipe(guest().id).forEach(i=>s.stock[i]+=qty())
 else recipe(guest().id).forEach(i=>s.stock[i]=Math.max(s.stock[i],qty()))
 s.redos++;s.scraps+=qty();s.paid+=n;s.g-=n;hide();s.phase='line';begin(m);toast('새 재료로 다시 시작해요.')
}
function seasoningLabel(i){return formula(i).map((v,k)=>v?seasonNames[k]+' '+v+units[k]:'').filter(Boolean).join(' · ')}
function handoff(q,c){
 let mood=q.stars<3?1:q.stars===5?3:2
 return '<div class="handoff"><div class="waiting">'+face(c.f,0,103)+'</div><div class="response">'+face(c.f,mood,103)+'</div><div class="dishIn">'+(q.i===1?ricePic(q.variant):dish(q.i,117))+'</div></div>'
}

function save(){if(training)return;try{localStorage.setItem(key,JSON.stringify(s))}catch{memory=true}}
function reset(){hide();tab=0;s={intro:0,learn:0,day:1,g:200,level:0,rep:0,stock:zeros(),fans:Array(6).fill(0),hits:Array(menu.length).fill(0),brands:{},history:[],cold:0,staff:0,shop:'골목상점',branches:[],research:0,sound:true,loans:0,ads:0};morning()}
const popular=i=>demand(i)>=15,recipe=i=>[...menu[i][4],...(s.brands[i]?[s.brands[i].extra]:[])],title=i=>s.brands[i]?esc(s.brands[i].name):menu[i][0],base=i=>menu[i][2]+(s.brands[i]?16:0)+Math.min(10,Math.floor(s.hits[i]/3)*2),price=i=>Math.round(base(i)*[.85,1,1.25][s.rate]),available=()=>menu.map((_,i)=>i).filter(unlocked),expense=()=>[9,25,41,70,110,180][s.level]+s.staff*8,capacity=()=>Math.max(0,3+s.cold*6-(s.event===2?2:0)),limit=()=>3+Math.min(s.level,3)
function morning(){
 storyData()
 marketInit();let event=newWeather()
 Object.assign(s,{known:available(),scraps:0,portions:0,redos:0,event,phase:'buy',start:s.g,basket:zeros(),rate:1,paid:0,revenue:0,tips:0,served:0,missed:0,stars:0,auto:0,customers:[],order:null,delivery:0,sales:[],unit:costs.map((v,i)=>Math.max(2,Math.round((v+rnd(5)-2)*(event===5&&[2,7,13].includes(i)?.5:event===4&&i===5?1.7:1)))),forecast:Math.max(3,4+s.level+events[event][3]+Math.min(2,Math.floor(s.rep/35))),special:null})
 planMorning()
 tab=0;draw(true)
}
const total=()=>sum(s.basket.map((n,i)=>n*s.unit[i])),have=(i,b=false)=>s.stock[i]+(b?s.basket[i]:0),can=(id,b=false)=>Math.min(...recipe(id).map(i=>have(i,b))),cost=id=>sum(recipe(id).map(i=>s.unit[i]))
function suggest(){
 s.basket=zeros();let left=s.g-expense(),count=0,used=zeros()
 for(let id of forecastMenu()){
 let need=recipe(id).filter(i=>have(i,true)<=used[i])
 if(sum(need.map(i=>s.unit[i]))>left)continue
 need.forEach(i=>{s.basket[i]++;left-=s.unit[i]});recipe(id).forEach(i=>used[i]++);count++
 }
 draw();toast(count+'인분 기준으로 담았어요. 실제 주문은 달라질 수 있어요.')
}
function step(t,f,g,n){return '<div class="step">'+btn('−',f,'',n<=0)+'<span>'+t+'</span>'+btn('+',g)+'</div>'}
function adjust(i,n){s.basket[i]=Math.max(0,Math.min(40,s.basket[i]+n));draw()}
function portion(i,n){recipe(i).forEach(g=>s.basket[g]=Math.max(0,Math.min(40,s.basket[g]+n)));draw()}

function cheapest(){
 return s.list.map(id=>({id,missing:recipe(id).filter(i=>!s.stock[i])}))
 .map(x=>({...x,need:sum(x.missing.map(i=>s.unit[i]))})).sort((a,b)=>a.need-b.need)[0]
}
function shortfall(){return Math.max(0,expense()+cheapest().need-s.g)}
function recovery(){
 let x=cheapest(),gap=shortfall(),left=s.g-expense()-total()
 if(!gap&&left>=0&&s.list.some(i=>can(i,true)))return ''
 if(!gap&&!total()&&s.g>=expense()+2*cost(x.id)&&!s.special?.yes)return ''
 return '<section class="rescue"><b>'+title(x.id)+' 한 그릇으로 시작하기</b><p>운영비 '+expense()+'G · 재고를 쓰면 추가 매입 '+x.need+'G</p>'+
 (gap?'<p>'+gap+'G가 더 필요해요. 지원금은 한 번에 150G씩 받을 수 있어요.</p>'+btn('재기 지원금 150G 받기','aid()','go wide'):
 btn('1인분만 준비하기','minimumCart()','go wide'))+'</section>'
}
function minimumCart(){
 if(s.phase!=='buy'||shortfall())return
 let x=cheapest();s.smallDay=s.day;s.basket=zeros();x.missing.forEach(i=>s.basket[i]++);draw();toast(title(x.id)+' 1인분 준비 완료')
}
function buying(){
 let left=s.g-total()-expense(),plan=forecastMenu()
 return '<div class="pad today">'+weatherLine()+toastShortcut()+jeyukEntry()+'<div class="row shopLine"><h2>오늘 팔 메뉴 <small>'+s.list.length+' / '+limit()+'</small></h2>'+btn('메뉴 변경','selectMenu()','go mini')+'</div>'+
 s.list.map(i=>'<div class="card"><div class="line">'+dish(i,49)+'<div class="grow"><h3>'+title(i)+'</h3><small>'+'예상 '+plan.filter(id=>id===i).length+'인분 · 원가 '+cost(i)+' → '+price(i)+'G</small></div>'+step(can(i,true)+'','portion('+i+',-1)','portion('+i+',1)',sum(recipe(i).map(j=>s.basket[j])))+'</div><div class="line wrap">'+recipe(i).map(j=>'<small>'+food(j,23)+' '+stockNames[j]+' '+s.unit[j]+'G</small>').join('')+'</div></div>').join('')+
 btn('예상 손님 수만큼 담기','suggest()','wide pale')+
 '<div class="prices">'+['할인 −15%','기본 가격','고급 +25%'].map((v,i)=>btn(v,'s.rate='+i+';draw()',s.rate===i?'on':'')).join('')+'</div><small>'+['둘째 날부터 할인하면 예상 주문이 1인분 늘어요.','기본 가격은 모든 손님의 예산 안에 들어요.','예산이 낮은 손님은 할인을 요구해요.'][s.rate]+'</small>'+
 (s.special?contract():'')+mailStrip()+dayNote()+
 '<details '+(s.details?'open':'')+' ontoggle="s.details=this.open"><summary>낱개 구매와 재고 확인 · '+sum(s.basket)+'개</summary>'+stockNames.map((n,i)=>!available().some(id=>recipe(id).includes(i))&&!s.stock[i]?'':'<div class="border line">'+food(i,35)+'<div class="grow">'+n+' <b>'+s.unit[i]+'G</b><small>보유 '+s.stock[i]+'개 · '+(s.unit[i]-costs[i]>=0?'+':'')+(s.unit[i]-costs[i])+'G</small></div>'+step(s.basket[i],'adjust('+i+',-1)','adjust('+i+',1)',s.basket[i])+'</div>').join('')+'</details><p>재료가 겹치면 메뉴별 최대 수량을 동시에 팔 수 없어요. 매입 후에는 추가 구매가 어려워요.</p>'+
 (left<0?'<p class="red">'+(-left)+'G 부족해요. 수량을 줄여 주세요.</p>':'')+
 recovery()+
 '</div><div class="foot"><div><small>매입 '+total()+' + 운영 '+expense()+'G</small><b>잔액 '+money(left)+'</b></div>'+btn('매입하고 영업 시작','openDay()','go',left<0||!s.list.some(i=>can(i,true)))+'</div>'
}
function aid(){if(s.phase==='buy'&&shortfall()){s.g+=150;s.start+=150;s.loans++;s.aidDay=s.day;if(!shortfall())suggest();else draw();toast(shortfall()?'지원금 수령 · 아직 '+shortfall()+'G 부족해요.':'150G 수령 · 예상 수량을 다시 담았어요.')}}
function contract(){let c=s.special;return '<div class="card"><b>근처 사무실 예약 · '+title(c.i)+' '+c.n+'개</b><p>앞 '+c.n+'팀이 이 메뉴를 주문해요. 모두 팔면 +'+c.bonus+'G, 실패하면 위약금 30G예요.</p>'+btn(c.yes?'예약 취소':'예약 받기','reserve()','wide '+(c.yes?'':'pale'))+'</div>'}
function reserve(){let c=s.special;c.yes=!c.yes;if(c.yes&&!s.list.includes(c.i)){if(s.list.length>=limit())s.list.pop();s.list.push(c.i)}suggest()}
function openDay(){
 if(s.phase!=='buy'||s.g<total()+expense()||!s.list.some(i=>can(i,true)))return
 if(s.special?.yes&&!s.list.includes(s.special.i)){toast('예약 메뉴를 추가하거나 예약을 취소해 주세요');return}
 s.forecast=forecast();s.paid=total();s.g-=s.paid+expense();s.stock=s.stock.map((n,i)=>n+s.basket[i])
 rollGuests()
 s.phase='line';nextGuest()
 if(s.phase==='line'&&s.list.includes(JEYUK.id)&&s.stock[23]>0&&!jeyukReady())jeyuk.morning(()=>draw(true))
}
const guest=()=>s.customers[0],tech=['웍 볶기','팬 굽기','냄비 끓이기','블렌더','볼에 버무리기']
const methods=[[1,0],[0,1],[2,0],[1,0,2],[3,4],[4,3],[1,0],[3,4]]
const notes=['노릇하게 구워 주세요.','밥알이 고슬고슬했으면 해요.','면을 탱글하게 부탁해요.','소스가 잘 배면 좋겠어요.','부드럽게 갈아 주세요.','과일 식감을 살려 주세요.','빵은 살짝 바삭하게요.','거품을 풍성하게 내 주세요.']
function nextGuest(){
 clearPan();s.phase='line';s.order=null
 if(!guest())return closeDay()
 if(!s.list.some(i=>can(i))){s.missed+=s.customers.length;s.customers=[];return closeDay()}
 tab=0;draw(true)
}
function customerLine(c){return '<div class="line visitor">'+face(c.f,0,74)+'<div class="grow"><small>'+people[c.f]+' · '+(c.fixed?'예약 손님':s.fans[c.f]>=3?'단골 손님':'방문 손님')+'</small><h3>“'+title(c.id)+' '+c.qty+'인분 주세요!”</h3><p style="margin:0">'+(c.asked?wishText(c)+' '+texture(c):wishText(c))+'</p></div></div>'}
function texture(c){
 if(c.id===JEYUK.id)return ''
 if(category[c.id]===1)return ['양면을 노릇하게 구워 주세요.','조금 연하게 구워 주세요.','좀 더 바삭하게 구워 주세요.'][c.pref]
 if([2,3].includes(category[c.id]))return [notes[c.id],'담백하게 끓여 주세요.','조금 더 깊게 우려 주세요.'][c.pref]
 return c.pref===0?notes[c.id]:menu[c.id][1]?(c.pref===1?'조금만 섞어 주세요.':'곱게 섞어 주세요.'):(c.pref===1?'부드럽게 익혀 주세요.':'평소보다 더 익혀 주세요.')}
function linePage(){
 let c=guest(),i=c.id,expensive=price(i)>base(i)*c.budget&&!c.discount
 return '<div class="pad"><div class="row"><h2>손님 맞이</h2><b>남은 손님 '+s.customers.length+'팀</b></div><div class="card">'+customerLine(c)+(!c.asked&&i!==JEYUK.id?btn('어떤 식감을 좋아하세요?','ask()','wide pale'):'')+'</div>'+
 '<div class="card"><div class="line">'+dish(i,74)+'<div class="grow"><h2>'+title(i)+'</h2><b>'+money(c.qty*(c.discount?base(i):price(i)))+'</b> · 재고 '+can(i)+'인분</div></div><div class="line wrap">'+recipe(i).map(g=>'<small class="'+(s.stock[g]?'':'red')+'">'+food(g,28)+stockNames[g]+' ×'+s.stock[g]+'</small>').join('')+'</div>'+
 (can(i)<c.qty?'<p class="red">재료가 부족해요. 다른 메뉴를 권해 보세요.</p>':expensive?'<p>“조금 비싸네요. '+base(i)*c.qty+'G면 살게요.”</p>'+btn('가격 맞춰 드리기','guest().discount=true;draw()','wide go'):
 '<p>'+(i===JEYUK.id?(jeyukReady()?'아침에 손질한 고기로 바로 볶아요.':'고기 손질부터 시작해요.'):'조리법을 고르세요. 중간에 도구를 바꿔도 돼요.')+'</p><div class="row act">'+(methods[i]).map((m,j)=>btn(tech[m],'begin('+m+')',j?'pale':'go')).join('')+'</div>'+
 (s.staff&&s.auto<s.staff*2?btn('직원에게 맡기기 · 오늘 '+(s.staff*2-s.auto)+'회 남음','delegate()','wide'):''))
 +'</div>'+
 (!c.alt&&!c.fixed?s.list.filter(j=>j!==i&&can(j)>=c.qty).map(j=>btn(title(j)+' 권하기 · 수락 '+(popular(j)?85:65)+'%','substitute('+j+')','wide')).join(''):'')+
 btn('정중히 거절하기','miss()','wide')+'<div class="card"><b>오늘 매출 '+money(s.revenue)+'</b><p>판매 '+s.served+'건 · 놓친 주문 '+s.missed+'건</p>'+btn('남은 손님을 보내고 마감','early()','mini')+'</div></div>'
}
function ask(){guest().asked=true;draw();ping(1)}
function substitute(id){let c=guest();if(c.alt||c.fixed)return;c.alt=true;if(rnd(100)<(popular(id)?85:65)){c.id=id;c.discount=false;draw();toast('“좋아요. 그걸로 주세요!”')}else{miss();toast('원래 메뉴를 원하셔서 돌아갔어요.')}}
function miss(){s.missed++;s.customers.shift();nextGuest()}
function early(){modal('<h2>손님 '+s.customers.length+'팀을 보낼까요?</h2>'+btn('오늘 영업 종료','hide();s.missed+=s.customers.length;s.customers=[];closeDay()','wide hot'))}
const cold=()=>s.order.method>=3
function begin(m,byStaff=false){
 let c=guest(),i=c.id;if(s.phase!=='line'||!methods[i].includes(m)||(!s.invite&&can(i)<c.qty))return
 if(isJeyuk()&&!byStaff&&!jeyukReady())return jeyuk.morning(()=>begin(m))
 let bag=s.invite?[10,8,9]:recipe(i);if(!s.invite)bag.forEach(g=>s.stock[g]-=c.qty)
 let times=bag.map((g,k)=>[9,11,14,3,5,15].includes(g)&&k>0?0:([6,3,5,3,5,3,5,4,5,0,6,0,7,5,0,0][g]||0))
 s.order={method:m,even:0,oil:0,temp:0,coat:0,aroma:0,crust:0,dry:0,items:bag.map((g,k)=>({g,goal:times[k],v:0,state:0})),spice:seasonNames.map(()=>0),mixed:0,burn:0,late:false,elapsed:0,heat:0,still:0,sampled:false,seen:false}
 stovePour=null;lastDoses=[];prepOrder(s.order,i)
 for(let x of s.order.items)if(x.g>=16)x.goal=[9,11,14,18,29,36,37,38,40,41].includes(x.g)?0:[20,23,24].includes(x.g)?6:4
 if(onToast())for(let x of s.order.items)x.goal=x.g===0?5:0
 if(inPot())for(let x of s.order.items)x.goal=Math.min(4,x.goal)
 if(!s.order.items.some(x=>x.goal))s.order.items[0].goal=4
 s.phase='cook';draw(true)
}
function delegate(){if(s.auto>=s.staff*2||!can(guest().id))return;begin(methods[guest().id][0],true);s.auto++;s.order.delegated=true;complete(80,'직원이 기본 레시피로 조리했어요.')}
function backToStove(){
 stovePour=lastDoses.length&&!reducedFx?{keys:lastDoses.slice(),start:performance.now(),unit:lastDoses.length>1?510:780}:null;pourState=null;lastDoses=[];hide();syncCook()
 if(s.order.wasHeating)toast(cold()?'잠시 멈췄어요. 속도를 다시 골라 주세요.':'간을 보는 동안 불을 껐어요. 더 익히려면 불을 켜세요.')
 s.order.wasHeating=false;save()
}
const active=()=>s.order.items.filter(x=>x.state===1),label=(o)=>o.goal===0?'마지막':o.goal+'초'
// The tactile cooking layout is in counter.js.
function cookHelp(){if(s.invite)return orderCard();if(isJeyuk()&&s.phase==='cook')return jeyuk.help();pause();if(!training&&guest().id!==1)return modal('<h2>'+title(guest().id)+'</h2><p>'+timing(guest().id)+'</p><p>'+methodNote()+'</p>');modal('<h2>내 방식으로 요리하기</h2><p>양옆 그릇이나 아래 재료를 누르면 넣고, 다시 누르면 덜어 둬요. 웍에 끌어 넣어도 돼요. 한꺼번에 넣어도 돼요. 중간에 도구를 바꾸거나 불을 끄고 간을 볼 수 있어요.</p><div class="ticket"><b>볶음밥으로 해 볼 만한 실험</b><p>한꺼번에 넣고 골고루 섞으면 포근한 집밥이 돼요. 기름에 대파부터 볶으면 파 향이 나요. 밥과 달걀을 미리 비비면 노란빛이 돌고, 팬에 넓게 펴서 강불에 두면 바삭하게 눌어요.</p></div><p>가볍게 흔들면 재료가 풀려요. 밀었다 당기면 뒤집혀요. 강한 불은 수분이 빨리 날아가고 한곳에 오래 두면 탈 수 있어요. 차가운 요리는 섞을수록 부드러워져요.</p><p>조리와 계량은 게임용으로 단순화했어요.</p>')}

let frame=0,last=0,prevUI=0,pan=null,parts=[],pulse=0,hold=null,vessel={x:0,y:0,tx:0,ty:0}
const sheetsImg=sheets.map(src=>{let im=new Image;im.src=src;return im})
function clearPan(){jeyuk.unmount();if(frying)frying.gain.setTargetAtTime(0,audio.currentTime,.03);cancelFood();if(motionOn||pan)stopTilt();resetMotion();cancelAnimationFrame(frame);pan=null;parts=[];hold=null;vessel={x:0,y:0,tx:0,ty:0};last=0;pulse=0}
function pause(){if(s.order){s.order.heat=0;kitchenSound();save();if(pan)syncCook()}}
function power(n){let o=s.order;if(n&&inPot()&&!o.broth)return toast('먼저 육수를 부으세요.');if(n&&!active().length&&!inPot())return toast('먼저 재료를 넣으세요');o.heat=n;ping(n);kitchenSound();syncCook();save()}
const right=x=>Math.abs(x.v-x.goal)<=1.2
function put(k){
 let o=s.order,x=o.items[k]
 if(onToast()){
  if(k===0&&x.state)return
  if(k>0&&o.melt<.98)return toast('약불로 버터를 먼저 녹여 주세요.')
 }
 if(!x.state){
 if(parts[k]){dropFood(parts[k]);parts[k].z=76;parts[k].vz=24;parts[k].spin=2}

 x.state=1;ping(k);buzz(9)
 }else{x.state=x.state===1?2:1;if(x.state===1)dropFood(parts[k]);ping(1)}
 if(!active().length){o.heat=0;kitchenSound()}
 syncCook();save()
}
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
let bits=[],strength=0,tipPower=0,caption='',cool=0,panTilt=0,travel=0,driftX=0,driftY=0,mixTimer=0
const serving=()=>training?1:qty()
let motionOn=false,motionBase=null,watchdog=0,motionRequest=0,dragFood=null
function motionControls(){
 return '<div class="tiltTools"><button id="tiltBtn" onclick="toggleTilt()" aria-pressed="false">기울이기 켜기</button><button id="recenter" onclick="centerTilt()" hidden>중심 재설정</button><small id="tiltNote" role="status">터치로 밀고 당기거나 휴대폰을 기울여요.</small></div>'
}
function motionMessage(t){
 let b=$('tiltBtn');if(!b)return
 b.textContent=motionOn?'센서 끄기':'기울이기 켜기'
 b.setAttribute?.('aria-pressed',String(motionOn));$('recenter').hidden=!motionOn
 $('tiltNote').textContent=t
}
function stopTilt(t='손잡이를 터치해서 조리해요.'){
 motionRequest++
 if(motionOn)window.removeEventListener('devicemotion',motionEvent)
 motionOn=false;motionBase=null;clearTimeout(watchdog)
 if(!hold)vessel.tx=vessel.ty=0
 if(pan)motionMessage(t)
}
function centerTilt(){
 motionBase=null;vessel.tx=vessel.ty=0
 motionMessage('편한 각도로 잠깐 고정해 주세요.')
}
async function toggleTilt(){
 if(motionOn)return stopTilt()
 const D=window.DeviceMotionEvent,req=++motionRequest
 if(!window.isSecureContext||!D)return motionMessage('센서는 HTTPS와 지원 기기가 필요해요. 터치로 조리할 수 있어요.')
 try{
  if(typeof D.requestPermission==='function'&&await D.requestPermission()!=='granted'){
   if(req===motionRequest)motionMessage('권한을 허용하지 않아 터치로 조리해요.')
   return
  }
  if(req!==motionRequest||!pan||document.hidden)return
  motionOn=true;centerTilt()
  if(training)training.shown=true
  window.addEventListener('devicemotion',motionEvent,{passive:true})
  checkSignal()
 }catch{if(req===motionRequest)stopTilt('센서를 사용할 수 없어요. 터치로 조리해요.')}
}
function checkSignal(){
 clearTimeout(watchdog)
 watchdog=setTimeout(()=>{if(motionOn)stopTilt('센서 신호가 없어요. 터치로 조리해요.')},2600)
}
function motionEvent(e){
 const a=e.accelerationIncludingGravity
 if(!motionOn||!pan||document.hidden||!a||![a.x,a.y,a.z].every(Number.isFinite)||Math.hypot(a.x,a.y,a.z)<.1)return
 checkSignal()
 const angle=window.screen?.orientation?.angle??window.orientation??0
 const r=angle*Math.PI/180
 motionSample(a.x*Math.cos(r)+a.y*Math.sin(r),-a.x*Math.sin(r)+a.y*Math.cos(r),a.z,e.timeStamp,angle)
}
function motionSample(x,y,z,t,angle){
 if(!motionBase||angle!==motionBase.angle||t-motionBase.t>650){
  vessel.tx=vessel.ty=0
  motionBase={x,y,z,bx:x,by:y,t,angle,ready:t+320,armed:0,last:-1000,side:-1000}
  return
 }
 const m=motionBase,dt=clamp((t-m.t)*.001,.001,.08),f=1-Math.exp(-dt*5)
 let dx=x-m.x,dy=y-m.y,dz=z-m.z
 m.x+=f*dx;m.y+=f*dy;m.z+=f*dz;m.t=t
 if(t<m.ready){m.bx=m.x;m.by=m.y;return}
 if(!m.live){m.live=true;motionMessage('좌우로 섞고, 앞뒤로 작게 움직여 뒤집어요.')}
 if(hold||dragFood||$('pop').open){m.armed=0;return}
 vessel.tx=clamp((m.x-m.bx)*11,-46,46);vessel.ty=clamp((m.by-m.y)*7,-24,24)
 if(!active().length||t-m.last<570)return
 if(m.armed&&t-m.armed>410)m.armed=0
 const axis=m.armed?m.axis:Math.abs(dy)>Math.abs(dz)?1:2
 const v=axis===1?dy:dz
 if(Math.abs(v)>2.1&&Math.abs(v)>Math.abs(dx)*.67){
  if(m.armed&&v*m.sign<0&&t-m.armed>40&&cool<=0){
   toss(dx*7,clamp(.32+Math.abs(v)*.092,.45,.94),false,Math.sign(v))
   m.last=t;m.armed=0
   return
  }
  if(!m.armed){m.armed=t;m.sign=Math.sign(v);m.axis=axis}
 }
 if(Math.abs(dx)>1.55&&Math.abs(dx)>Math.abs(v)&&t-m.side>230&&cool<=0){
  sweep(.27,Math.sign(dx));meter(.27,'흔들어 섞는 중');m.side=t
 }
}
function cancelFood(){
 if(dragFood){dragFood.ghost?.remove();dragFood=null}
 pan?.classList?.remove('dropOK')
}
function dragIngredients(){
 if(training)return
 s.order.items.forEach((x,i)=>{
  wireBowl($('item'+i),i,x,()=>put(i))
  const side=$('side'+i)
  if(side&&side.classList)wireBowl(side,i,x,()=>put(i))
 })
 let oilBowl=$('oilBowl')
 if(oilBowl&&oilBowl.classList)wireBowl(oilBowl,-1,{g:-1,state:0},oil)
}
function wireBowl(el,i,x,add){
  el.ondragstart=()=>false
  el.onpointerdown=e=>{
   if(e.button!==0||dragFood||hold)return
   el.setPointerCapture(e.pointerId)
   dragFood={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  const inside=e=>{
   let r=pan.getBoundingClientRect()
   return Math.hypot((e.clientX-r.left-r.width*.46)/(r.width*.34),(e.clientY-r.top-r.height*.55)/(r.height*.43))<=1
  }
  el.onpointermove=e=>{
   let d=dragFood
   if(!d||d.id!==e.pointerId||!pan)return
   if(!d.ghost&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>9){
    d.ghost=document.createElement('b');d.ghost.className='dropFood'+(i<0?' oilGhost':'')
    d.ghost.innerHTML=i<0?'<span>기름</span>':food(x.g,42)+'<span>'+stockNames[x.g]+'</span>';hydrate(d.ghost);document.body.appendChild(d.ghost)
   }
   if(!d.ghost)return
   d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px'
   pan.classList.toggle('dropOK',inside(e))
  }
  el.onpointerup=e=>{
   if(!dragFood||dragFood.id!==e.pointerId)return
   if(dragFood.ghost){
    el.onclick=ev=>{if(ev.detail===0||performance.now()>el.ignoreUntil)add()}
    el.ignoreUntil=performance.now()+400
    if(pan&&inside(e)&&x.state!==1)add()
   }
   cancelFood()
  }
  el.onpointercancel=el.onlostpointercapture=e=>{if(dragFood?.id===e.pointerId)cancelFood()}
}

function motionBar(){return motionControls()+'<div class="control"><div class="row"><b id="moveText">살살 흔들면 재료가 퍼져요</b><small id="force">힘 0%</small></div><div class="track"><i id="needle"></i></div><div class="row"><small>흔들기</small><small>고르게 뒤집기</small><small>강하게</small></div></div>'}
function meter(f,t){
 strength=f;caption=t
 if($('moveText')){$('moveText').textContent=t;$('force').textContent='힘 '+Math.round(f*100)+'%';$('needle').style.left=Math.round(f*100)+'%'}
}
function resetMotion(){
 bits=[];strength=tipPower=cool=panTilt=travel=driftX=driftY=mixTimer=0
}
function makeFood(){
 resetMotion()
 for(let p of parts){
 let kind=p.x.g
 p.fine=[10,8,9,11,3].includes(kind)&&s.order.method<2
 if(!p.fine)continue
 let count=Math.round(({10:1230,8:62,9:47,11:14,3:36})[kind]*(1+.19*(serving()-1)))
 for(let i=0;i<count;i++){
 let a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*(kind===10?98:83)
 let x=Math.cos(a)*r+(kind===8?20:kind===9?-19:0),y=Math.sin(a)*r
 bits.push({parent:p,kind,x,y,z:0,u:0,v:0,w:0,a:Math.random()*6.28,spin:0,
 b:Math.random(),scorch:0,since:0,face:Math.random(),size:.73+Math.random()*.56,rad:kind===10?2.04:kind===8?5.4:3.85})
 }
 }
 bits.sort((a,b)=>a.b-b.b);bits.forEach((b,i)=>b.index=i)
}
function dropFood(p){
 for(let b of bits)if(b.parent===p){
 b.x=b.x*.58;b.y=b.y*.55;b.z=50+Math.random()*55;b.w=0
 b.u=b.x*(1.4+Math.random());b.v=b.y*(1.4+Math.random());b.spin=(b.b-.5)*9
 }
}
function recordMix(f){
 let o=s.order
 if(o.still>.36){o.mixed++;o.still*=1-f
 if(!training){o.even=Math.min(1,o.even+f*(active().length>1?.29:.08))
 if(active().some(x=>x.g===8&&x.v<2.5)&&active().some(x=>x.g===10))o.coat=Math.min(1,o.coat+f*.05)}}
}
function sweep(f,side=1){
 if(!active().length)return
 for(let b of bits)if(b.parent.x.state===1&&b.z<1){
 b.u+=side*(35+f*74)*(1+b.y/155);b.v+=side*b.x*.85;b.spin+=side*2
 }
 for(let p of parts)if(p.x.state===1&&!p.fine){p.vx+=side*85;p.vy-=p.py}
 if(mixTimer<=0){recordMix(.42);mixTimer=.35}
 meter(f,'살살 풀기 · 바닥을 따라 섞여요')
}
function toss(dx=0,f=.66,demo=false,direction=1){
 if(!training&&(onToast()||inPot()))return primaryAction()
 if(!active().length||cool>0&&!demo)return
 let o=s.order
 if(o.method>1&&!training){recordMix(1);cool=.25;ping(1);for(let p of parts){p.vx=-p.py*4;p.vy=p.px*2;p.spin=4}return}
 let power=clamp(f/(1+.095*(serving()-1)),0,1)
 if(power<.36){sweep(power,Math.sign(dx)||direction);return}
 cool=.32+.14*power;pulse=1;tipPower=power;panTilt=direction
 let label=power<.5?'낮게 뒤집기':power<=.82?'고른 뒤집기':'큰 뒤집기 · 착지까지 기다려요'
 meter(power,label);recordMix(power<.5?.65:1)
 if(!demo){ping(power>.82?4:2);crackle(.38,.24);buzz(power>.8?23:12)}
 if(training&&!demo){
 training.shown=true;training.success=true;$('lesson').textContent=power<.5?'조금 더 빠르게 당겨 보세요':power>.82?'힘을 조금만 빼 보세요':'좋아요! 밥알이 고르게 뒤집혔어요'
 $('lessonText').textContent='이번 힘 '+Math.round(power*100)+'% · '+label+'. '+'초록 구간에 맞춰 다시 해보세요.'
 }
 for(let b of bits)if(b.parent.x.state===1&&b.z<5){
 let edge=clamp(.52-direction*b.y/200,0,1),lift=clamp(.22+.55*edge+.55*b.b,.26,1.1)
 if(b.b>power+.32&&edge<.65){b.v+=direction*100;continue}
 b.w=(40+417*power)*lift
 b.v=direction*(70+power*86)-b.y*.92+(b.b-.5)*94
 b.u=clamp(dx,-55,55)*1.25-b.x*.36+(Math.random()-.5)*(95+power*185)
 b.spin=direction*(4+12*b.b);b.since=0
 }
 for(let p of parts)if(p.x.state===1&&!p.fine){
 p.vz=45+power*(300+Math.random()*88);p.vx=-p.px*3+clamp(dx,-42,42)
 p.vy=-p.py*2+direction*55;p.spin=direction*(3+power*6)
 }
}
function strokeStart(x,y,t,id){
 if(cool<=0)meter(0,'한 방향으로 밀고 반대로 당겨요')
 hold={id,baseX:x,baseY:y,lastX:x,lastY:y,t,start:y,from:t,peak:y,peakT:t,dir:0,primed:0,history:[[t,y]]}
 if(training){training.shown=true;training.t=3;vessel.ty=0}
 travel=0
}
function strokeMove(x,y,t){
 let h=hold;if(!h)return
 const dx=x-h.lastX,dy=y-h.lastY
 if(t-h.t>360){strokeStart(x,y,t,h.id);return}
 h.t=t;h.lastX=x;h.lastY=y
 vessel.tx=clamp((x-h.baseX)*.44,-50,50)
 vessel.ty=clamp((y-h.baseY)*.34,-26,25)
 travel+=Math.min(28,Math.hypot(dx,dy))
 if(!h.dir&&Math.abs(y-h.start)>5)h.dir=Math.sign(y-h.start)
 if(h.dir&&h.dir*(y-h.peak)>0){h.peak=y;h.peakT=t}
 if(h.dir&&h.dir*(h.peak-y)>6){
 let prev=Math.abs(h.peak-h.start)
 h.primed=prev>=25?prev:0;h.from=h.peakT;h.start=h.peak;h.peak=y;h.peakT=t;h.dir=-h.dir;h.fired=false
 }
 let dist=Math.abs(y-h.start),speed=dist/Math.max(55,t-h.from)
 let f=clamp(.5*dist/90+.5*speed/1.15,0,1)
 if(!h.fired&&h.primed&&dist>=38&&speed>.29&&cool<=0){
 let force=f*clamp(h.primed/48,.76,1)
 if((dist>=59||force>.82)&&force>=.36){toss(x-h.baseX,force,false,h.dir);h.fired=true;travel=0}
 }
 if(!h.fired&&cool<=0){
 if(travel>=46){sweep(Math.min(.32,f*.42),Math.sign(dx)||Math.sign(dy)||1);travel=0}
 if(h.primed&&dist>6)meter(Math.min(.35,f*.5),'조금 더 길고 빠르게 당겨요')
 else if(dist>=25)meter(.23,'반대로 당기면 뒤집혀요')
 }
}
function strokeEnd(cancel=false){
 if(!cancel&&hold&&hold.primed&&!hold.fired&&cool<=0){
 let d=Math.abs(hold.lastY-hold.start),speed=d/Math.max(55,hold.t-hold.from)
 if(d>=38&&speed>.29)toss(hold.lastX-hold.baseX,clamp(.5*d/90+.5*speed/1.15,0,1)*clamp(hold.primed/48,.76,1),false,hold.dir)
 }
 hold=null;vessel.tx=vessel.ty=0
}
function bindPan(){
 pan=$('wok');dragIngredients()
 parts=s.order.items.map((x,i)=>({x,px:Math.cos(i*2.4)*55,py:Math.sin(i*2.4)*29,z:0,vx:0,vy:0,vz:0,spin:0,a:0}))
 makeFood()
 const point=e=>{let rect=pan.getBoundingClientRect();return [(e.clientX-rect.left)*500/rect.width,(e.clientY-rect.top)*245/rect.height,e.timeStamp]}
 if(!training&&s.order.method!==0){
  pan.onclick=()=>primaryAction();syncCook();frame=requestAnimationFrame(loop);return
 }
 pan.onpointerdown=e=>{if(e.button!==0||hold||dragFood)return;pan.setPointerCapture(e.pointerId);strokeStart(...point(e),e.pointerId)}
 pan.onpointermove=e=>{if(hold?.id===e.pointerId)strokeMove(...point(e))}
 pan.onpointerup=e=>{if(hold?.id===e.pointerId){strokeMove(...point(e));strokeEnd()}}
 pan.onpointercancel=pan.onlostpointercapture=e=>{if(hold?.id===e.pointerId)strokeEnd(true)}
 syncCook();frame=requestAnimationFrame(loop)
}
const mapGrid=new Int32Array(1600)
function stepFood(dt,ax,ay){
 let bins=mapGrid,o=s.order;bins.fill(-1)
 for(let b of bits){
 if(b.parent.x.state!==1)continue
 b.u-=ax;b.v-=ay
 if(b.z<1){b.u+=vessel.x*dt*3.7;b.v+=vessel.y*dt*5.1}
 b.w-=1120*dt;b.z+=b.w*dt
 if(b.z<=0){
 if(b.w<-90){b.face=1-b.face;b.spin*=.45;b.w*=-.105;b.u+=b.x*.9;b.since=0}else b.w=0
 b.z=0
 let r=(b.x*b.x+b.y*b.y)/15129
 b.u-=dt*b.x*(1+16*r*r);b.v-=dt*b.y*(1+16*r*r)
 let damp=Math.exp(-dt*(5.2+2*b.b));b.u*=damp;b.v*=damp;b.spin*=damp
 if(o.heat){
 b.since+=dt*o.heat
 if(Math.hypot(b.u,b.v)>60)b.since*=.95
 if(b.since>3.5)b.scorch=Math.min(1,b.scorch+dt*.24*o.heat)
 }
 }else{b.u*=1-dt*.3;b.v*=1-dt*.3}
 b.x+=b.u*dt;b.y+=b.v*dt;b.a+=b.spin*dt
 let r2=b.x*b.x+b.y*b.y
 if(r2>130*130){
 let r=Math.sqrt(r2),nx=b.x/r,ny=b.y/r,v=Math.max(0,b.u*nx+b.v*ny)
 b.x=nx*130;b.y=ny*130;b.u-=1.32*v*nx;b.v-=1.32*v*ny
 }
 if(b.z>1)continue
 let hash=820+Math.floor(b.x/8)+Math.floor(b.y/8)*40
 for(let j=-40;j<=40;j+=40)for(let i=-1;i<=1;i++){
 for(let cur=bins[hash+i+j];cur>=0;cur=bits[cur].link){let other=bits[cur]
 let x=b.x-other.x,y=b.y-other.y,rr=b.rad+other.rad,d2=x*x+y*y
 if(d2>=rr*rr||d2<.00001)continue
 let d=Math.sqrt(d2),f=(rr-d)*.32/d
 b.x+=f*x;other.x-=f*x;b.y+=f*y;other.y-=f*y
 }
 }
 b.link=bins[hash];bins[hash]=b.index
 }
}
function grains(ctx,dt,cx,cy,dx,dy){
 if(!bits.length)return
 let n=Math.max(1,Math.min(3,Math.ceil(dt*53))),vx=dx/Math.max(.007,dt),vy=dy/Math.max(.007,dt)
 let ax=clamp((vx-driftX)*.51,-128,128),ay=clamp((vy-driftY)*.96,-190,190)
 driftX=vx;driftY=vy
 for(let i=0;i<n;i++)stepFood(dt/n,ax/n,ay/n)
 let sauce=s.order.spice[2]||0,egg=parts.find(p=>p.x.g===8&&p.x.state===1),yellow=egg?clamp(egg.x.v/6,0,1):0
 if(training)yellow=.75
 for(let layer=0;layer<2;layer++)for(let b of bits){
 if(b.parent.x.state!==1||Number(b.z>2)!==layer)continue
 let x=cx+b.x,y=cy+b.y*.515-(b.x*b.x+b.y*b.y)*.00048
 if(layer){ctx.fillStyle='#19120825';ctx.beginPath();ctx.ellipse(x,y,2,1,0,0,6.29);ctx.fill()}
 let size=b.size*(b.kind===10?.31:.74),shade=b.b,heat=b.parent.x.v/Math.max(1,b.parent.x.goal),brown=b.scorch+Math.max(0,heat-1)*.76
 y-=b.z*.88
 ctx.save();ctx.translate(x,y);ctx.scale(size,size*.85);ctx.rotate(b.a)
 if(sheetsImg[3].naturalWidth&&[10,8,9].includes(b.kind)){
 let slot=b.kind===10?(brown>.66?6:brown>.3?4:yellow+shade*.36+(s.order.coat||0)*.62+Math.min(.45,sauce*.08)>.89?2:0)+(b.face>.5?1:0):b.kind===8?8+Math.floor(shade*4):12+Math.floor(shade*4)
 let w=b.kind===10?14:b.kind===9?13:18
 ctx.fillStyle='#140b044d';ctx.beginPath();ctx.ellipse(.5,1.4,w*.41,w*(b.kind===10?.19:.35),0,0,6.29);ctx.fill()
 ctx.drawImage(sheetsImg[3],slot%4*128,(slot>>2)*128,128,128,-w/2,-w/2,w,w)
 }else if(b.kind===10){
 let gold=yellow*.55+Math.min(.5,sauce*.045)+Math.min(.2,heat*.2)
 let tone=brown+gold*.44+shade*.27
 ctx.fillStyle='#2c1a0d4d';ctx.beginPath();ctx.ellipse(.6,1.4,5.9,2.8,0,0,6.29);ctx.fill()
 ctx.fillStyle=tone>1.08?'#874426':tone>.82?'#c57b31':tone>.55?'#e8ab50':tone>.37?'#ffcf70':tone>.23?'#f5deac':'#fff1d5'
 ctx.beginPath();ctx.ellipse(0,0,5.7,2.55,0,0,6.29);ctx.fill()
 ctx.fillStyle=brown>.55?'#ffd09265':'#fffdf0ab';ctx.beginPath();ctx.ellipse(-.4,-.86,3.7,.79,0,0,6.29);ctx.fill()
 }else if(b.kind===8){
 ctx.fillStyle=brown>.63?'#b26b24':heat<.25&&!training?'#ff9f16':shade>.3?'#ffc331':'#ffdc65'
 ctx.beginPath();ctx.moveTo(-8,0);ctx.quadraticCurveTo(-7,-8,0,-5);ctx.quadraticCurveTo(7,-8,8,1);ctx.quadraticCurveTo(4,9,-3,5);ctx.closePath();ctx.fill()
 ctx.fillStyle='#fff6b8';ctx.beginPath();ctx.ellipse(-2,-2,4,1.6,0,0,6.29);ctx.fill()
 }else if(b.kind===3){ctx.fillStyle='#ffd95e';ctx.fillRect(-7,-2,14,4)}
 else{
 ctx.lineWidth=3.6;ctx.strokeStyle=b.kind===9?(shade>.5?'#497b2d':'#80ae3c'):'#b83320';ctx.beginPath();ctx.ellipse(0,0,5,3.8,0,0,6.29);ctx.stroke()
 ctx.lineWidth=1.3;ctx.strokeStyle=b.kind===9?'#b9dc6a':'#ff8962';ctx.beginPath();ctx.ellipse(0,0,5,3.8,0,3,5.8);ctx.stroke()
 }
 ctx.restore()
 }
}

const dishTypes=['집밥 볶음밥','파기름 볶음밥','황금 볶음밥','눌은 볶음밥']
function ricePic(k){return '<div class="riceArt" style="background-position:'+k%2*100+'% '+(k>>1)*100+'%"></div>'}
function flavour(){
 let o=s.order,c=guest(),rice=c.id===1
 if(onToast()||inPot())return stationGrade(o,c)
 let core=o.items.filter(x=>x.goal>0),least=Math.min(...core.map(x=>x.v/x.goal)),over=sum(core.map(x=>Math.max(0,x.v/x.goal-1.55)))
 let style=o.crust>=.65?3:o.aroma>=.65?1:o.coat>=.6?2:0
 let name=rice?dishTypes[style]:tech[o.method]
 let textureLost=cold()?Math.max(0,o.dry-1):Math.max(0,o.dry-1.35)
 let quality=Math.max(0,Math.round(100-Math.max(0,.94-least)*62-Math.min(22,over*13)-o.burn*10-textureLost*18-Math.max(0,o.oil-2)*5))
 let bonus=rice?Math.round(5*Math.max(o.crust,o.aroma,o.coat)):0
 let fit=c.pref===0?(o.even>.45):c.pref===1?o.dry<.78:o.dry>=.58
 let balance=Math.min(1,o.even+o.coat*.25)
 let score=clamp(Math.round(quality-taste().score-(1-balance)*19-(fit?0:6)+bonus),10,100)
 let note=least<.78?'조금 더 익히면 좋겠어요.':o.burn>.75?'탄맛이 남아요. 다음에는 바닥을 한 번 더 섞어 주세요.':taste().score>=6?taste().text:balance<.51?'한쪽에 재료가 몰려 있어요.':over>.35?'오래 익혀서 식감이 조금 질겨요.':!fit?'제가 원한 식감과는 조금 달라요.':rice?['포근한 달걀과 밥이 잘 어울려요.','대파 향이 입안에 은근히 퍼져요.','밥알마다 달걀이 곱게 입혀졌네요!','누룽지처럼 바삭한 바닥이 별미예요.'][style]:'간이 잘 배고 식감도 마음에 들어요!'
 return {style,name,least,quality,score,note}
}
function batch(){
 let o=s.order
 if(onToast()&&o.melt<.98)return butterStart()
 if(inPot()&&!o.broth)pourStock()
 if(o.items.every(x=>x.state===1))return
 o.items.forEach((x,k)=>{if(x.state!==1)put(k)});syncCook()
}
function oil(){if(onToast()||inPot()||cold())return;let o=s.order;if(o.oil>=4)return toast('기름은 네 번까지 둘러요.');o.oil++;syncCook();save();toast(o.oil<=2?'기름을 둘렀어요.':'기름이 많으면 느끼해질 수 있어요.')}
function fold(){
 if(onToast()||inPot())return primaryAction()
 let o=s.order;if(!active().length)return toast('먼저 재료를 넣어 주세요.')
 if(cool>.1)return
 sweep(.28,Math.random()<.5?-1:1);o.still*=.3
 if(o.items.some(x=>x.g===8&&x.state===1&&x.v<2.8)&&o.items.some(x=>x.g===10&&x.state===1))o.coat=Math.min(1,o.coat+.36)
 o.even=Math.min(1,o.even+.11);cool=.28;syncCook()
}
function switchTool(){pause();modal('<h2>조리 도구 바꾸기</h2><p>현재 익힘과 양념은 유지돼요. 웍은 열이 빨리 오르고 팬은 눌어붙는 면이 넓어요. 냄비는 수분을 오래 지켜요.</p>'+methods[guest().id].map(m=>btn(tech[m],'changeMethod('+m+')','wide '+(s.order.method===m?'go':''))).join(''))}
function changeMethod(m){if(!methods[guest().id].includes(m)||s.invite)return;let o=s.order;if(m!==o.method){o.method=m;prepOrder(o,guest().id)}hide();draw()}
function advanceCook(dt){
 cool=Math.max(0,cool-dt);mixTimer=Math.max(0,mixTimer-dt)
 let o=s.order;if(onToast()||inPot())return stationTick(o,dt);if(!o.heat)return
 let set=[0,.72,1.48][o.heat],a=active(),load=1+.14*(qty()-1)+.045*Math.max(0,a.length-1)
 o.temp+=(set-o.temp)*(1-Math.exp(-dt*(o.method===0?2.5:1.7)/load))
 let flux=dt*o.temp/load*(o.method===0?1.12:1),rice=a.find(x=>x.g===10),egg=a.find(x=>x.g===8),onion=a.find(x=>x.g===9)
 o.elapsed+=dt;o.still+=flux
 for(let x of a){
 let rate=x.g===8&&rice?.state===1?.78:x.g===8?1.04:1
 x.v+=flux*rate
 }
 if(onion&&o.oil&&!rice)o.aroma=Math.min(1,o.aroma+flux*.53)
 if(rice&&egg&&egg.v<3&&o.still<1.5)o.coat=Math.min(1,o.coat+flux*.045)
 if(rice&&o.still>1.15&&o.temp>.83)o.crust=Math.min(1,o.crust+flux*(o.method===1?.45:.3))
 if(!cold()){
 if(a.some(x=>x.goal))o.dry+=flux*(o.method===2?.022:o.temp>1?.102:.065)
 let threshold=(o.method===2?6.8:3.35)+Math.min(2,o.oil)*.5
 if(o.still>threshold)o.burn+=flux*(o.temp>.98?.62:.24)
 }else{o.dry+=flux*(o.method===3?.115:.075)}
 if(o.burn>2.7||a.some(x=>x.goal&&x.v>x.goal*2.4+1.5)){o.heat=0;kitchenSound();toast('과조리 방지로 멈췄어요')}
}
function describe(x){
 if(!x.state)return '＋ 넣기'
 let ratio=x.v/(x.goal||4)
 if(x.state===2)return '덜어 둠'
 if(!x.goal)return ratio<.3?'산뜻함':ratio<1.45?'향이 남':'부드러움'
 return ratio<.45?(cold()?'덩어리':'익는 중'):ratio<.78?(cold()?'굵은 입자':'절반 익음'):ratio<1.55?(cold()?'잘 섞임':'익었어요'):'과조리'
}
function syncCook(){
 if(training)return
 let o=s.order,f=flavour()
 updateCues(f)
 $('done').value=clamp(f.least,0,1);$('ready').textContent=(cold()?'혼합':'익힘')+' '+Math.round(f.least*100)+'% · '+(o.burn>.65?'불을 꺼 주세요':f.least>1.55?'과조리 주의':f.least>=.94?'지금이 좋아요':f.least>=.55?'담기 가능':'준비 중')
 $('badge').textContent=tech[o.method]+' · '+(!o.heat?'정지':cold()?'섞는 중':o.temp<.55?'예열':o.temp<1?'은근한 열':'높은 열')
 $('state').textContent=cold()?'혼합 '+Math.round(o.even*100)+'%':(guest().id===1?f.name:tech[o.method])+(o.oil?' · 기름 '+o.oil:'')
 let note=(onToast()||inPot())?'':chefNote(f);if($('tip').textContent!==note)$('tip').textContent=note
 const special=stationInfo(f)
 if(special){
  $('state').textContent=special.state;$('ready').textContent=special.label;$('cue').textContent=special.cue;$('tip').textContent=special.tip
 }
 const metrics=special?special.values:[['섞임',o.even],cold()?['부드러움',o.dry]:['수분',1-o.dry/1.65],cold()?['혼합도',f.least]:o.burn>.5?['탄 향',o.burn]:o.crust>0?['누룽지',o.crust]:o.aroma>0?['파 향',o.aroma]:guest().id===1?['코팅',o.coat]:['구운 향',o.dry]]
 const sensory=$('sensory')
 if(!sensory.firstElementChild)sensory.innerHTML=metrics.map(([n])=>'<div><span></span><progress max="1"></progress></div>').join('')
 if(sensory.children)metrics.forEach(([n,v],i)=>{const el=sensory.children[i];el.firstChild.textContent=n;el.lastChild.value=clamp(v,0,1)})
 o.items.forEach((x,k)=>{
 let el=$('item'+k),label=describe(x)
 if(onToast()&&x.state===1)label=x.g===15?(o.melt>=.98?'녹음':'녹이는 중'):x.g===0?'굽기':'올림'
 let side=$('side'+k)
 if(side?.classList){side.classList.toggle('empty',x.state===1);side.setAttribute('aria-pressed',String(x.state===1))}
 el.className='ing '+(!x.state?'':x.state===2?'':label==='과조리'?'over':x.goal&&x.v<x.goal*.78?'in':'ok')
 $('val'+k).textContent=label
 })
 for(let n=0;n<3;n++)document.querySelector('.p'+n).className='p'+n+(o.heat===n?' on':'')
}
function plate(){
 pause();let o=s.order,c=guest(),f=flavour(),missing=o.items.filter(x=>!x.state)
 if(missing.length)return toast(stockNames[missing[0].g]+'도 넣어 주세요.')
 if(canPlate())return toast(canPlate())
 if(f.least<.55)return toast('아직 조리가 덜 된 재료가 있어요.')
 modal('<div style="text-align:center">'+(c.id===1?ricePic(f.style):dish(c.id,145))+'<h2>'+title(c.id)+'</h2><p>'+f.name+' · '+o.mixed+(onToast()?'회 뒤집음':'회 섞음')+'</p></div>'+o.items.map(x=>'<div class="row border"><span>'+food(x.g,29)+' '+stockNames[x.g]+'</span><b>'+(onToast()?(x.g===15?'버터 코팅':x.g===0?'양면 구이':'완료'):describe({...x,state:1}))+'</b></div>').join('')+'<p><b>'+styleName(o.spice,c.id,c.qty)+'</b> · '+taste().text+'</p>'+btn(sauceName()+' · 다시 보기','spices()','pale wide')+btn('손님에게 제공','serve()','wide go')+btn('조금 더 조리하기','hide()','wide')+btn('버리고 다시 만들기','discard()','wide red'))
}
function serve(){
 if(s.phase!=='cook'||training||s.order.items.some(x=>!x.state))return
 let f=flavour();if(f.least<.55||canPlate())return
 hide();if(s.invite)return letterResult(f)
 complete(f.score,f.note)
}

function loop(t){if(!pan)return
 if(last&&t-last<14){frame=requestAnimationFrame(loop);return}
 let dt=last?Math.min(.08,(t-last)/1000):0;last=t
 if(training){cool=Math.max(0,cool-dt);mixTimer=Math.max(0,mixTimer-dt);practiceFrame(dt)}else advanceCook(dt);renderPan(dt,t);if(training)pointerDemo(t);else if(pourState)renderPour(t)
 if(t-prevUI>120){syncCook();prevUI=t}
 if(!training&&s.order.heat&&(!s.order.savedAt||Math.abs(s.order.elapsed-s.order.savedAt)>2)){s.order.savedAt=s.order.elapsed;save()}
 frame=requestAnimationFrame(loop)
}
function renderPan(dt,t){
 let ctx=pan.getContext('2d'),o=s.order,v=vessel;ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,500,245)
 let [dx,dy]=panStep(v,dt)
 pulse=Math.max(0,pulse-dt*2.15)
 let cx=228+v.x,cy=134+v.y-12*tipPower*Math.sin(pulse*Math.PI)
 function ellipse(x,y,w,h,c){ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*Math.PI);ctx.fillStyle=c;ctx.fill()}
 ellipse(228,151,147,77,'#080b0a88')
 if(o.heat&&!cold())castFlame(ctx,228,149,t,o.heat)
 else if(cold())ellipse(228,146,141,74,'#78aec7')
 ctx.save();ctx.translate(cx,cy);ctx.rotate(v.x*.0036+panTilt*tipPower*.17*Math.sin(pulse*2*Math.PI));ctx.scale(1,1+v.y*.0042+.08*tipPower*Math.sin(pulse*Math.PI*2))
 if(o.method===0&&sheetsImg[2].naturalWidth){
 ctx.save();ctx.beginPath();ctx.ellipse(-1,0,149,90,0,0,Math.PI*2);ctx.clip()
 ctx.drawImage(sheetsImg[2],-157,-91,462,182);ctx.restore()
 panHandle(ctx,true)
 if(o.oil){ellipse(0,8,47+o.oil*15,21+o.oil*9,'#e8ad3235')}
 }else{
 if(o.method===1)panHandle(ctx,false)
 ellipse(0,10,153,84,cold()?'#719ca4':'#191d1c')
 let rim=ctx.createLinearGradient(-148,0,148,0)
 for(let [a,c] of [[0,'#858a8b'],[.16,'#d9dee0'],[.34,'#565b60'],[.54,'#a9aeae'],[.73,'#ece8dd'],[1,'#747575']])rim.addColorStop(a,c)
 ellipse(0,0,154,88,cold()?'#fff':rim)
 let g=ctx.createRadialGradient(0,12,7,0,0,147)
 g.addColorStop(0,cold()?'#dbf9ff':o.method===2?'#4e5962':'#616966');g.addColorStop(1,cold()?'#7eb4be':o.method===2?'#161e20':'#202724')
 ellipse(0,0,149,84,g)
 if(!cold()&&o.method!==2){
 for(let j=0;j<12;j++){ctx.beginPath();ctx.lineWidth=j===1?1.1:.52;ctx.strokeStyle=j===1?'#ffffff45':'#ffffff12';ctx.ellipse(0,0,146-j*1.6,82-j*.9,0,.46+j*.06,2.94-j*.017);ctx.stroke()}
 for(let y of [-7,9]){ellipse(136,y,5.2,4,'#101416');ellipse(136,y-1,4.4,3.2,rim);ellipse(135,y-2,2,1,'#fff9')}
 }

 }
 if(o.heat&&!onToast()&&!inPot())for(let j=0;j<18;j++){let a=(t/900+j*.41)%1;ellipse(Math.sin(j*8)*95,38*Math.cos(j*4)-a*22,2+a*3,1+a*2,'#ffffff52')}
 ctx.restore()
 ctx.save();ctx.translate(cx,cy);ctx.rotate(v.x*.0036+panTilt*tipPower*.17*Math.sin(pulse*2*Math.PI));ctx.scale(1,1+v.y*.0042+.08*tipPower*Math.sin(pulse*Math.PI*2));ctx.translate(-cx,-cy)
 if(onToast()||inPot()){
  ctx.restore()
  if(onToast())toastArt(ctx,o,t)
  else {potArt(ctx,o,t);tossPieces(ctx,o,t);if(o.broth){ctx.save();ctx.translate(228,132);dress(ctx,o.spice,qty(),107,49,cyclePour(stovePour,t));ctx.restore()}}
  if(o.heat)for(let i=0;i<5;i++){let r=(t/1600+i*.21)%1;ellipse(cx+Math.sin(i*49+r*5)*69,cy-10-r*101,6+r*10,12+r*14,'rgba(255,255,255,'+(.15-r*.15)+')')}
  return
 }
 if(!active().length){ctx.textAlign='center';ctx.font='bold 19px sans-serif';ctx.fillStyle=cold()?'#23464f':'white';ctx.fillText('그릇을 여기에 끌어 놓으세요',cx,cy+4)}
 grains(ctx,dt,cx,cy,dx,dy);ctx.restore();let served=0
 for(let p of parts){
 let x=p.x;if(!x.state)continue
 let held=x.state===2;if(p.fine&&!held)continue
 p.vx-=dx*3;p.vy-=dy*3
 p.vz-=dt*930;p.z+=p.vz*dt
 if(p.z<0){p.z=0;p.vz=0;p.spin*=.8;p.a*=.84}
 p.px+=p.vx*dt;p.py+=p.vy*dt;p.a+=p.spin*dt
 p.vx*=Math.exp(-dt*(p.z?1:5));p.vy*=Math.exp(-dt*(p.z?1:5))
 if(Math.abs(p.px)>104){p.px=Math.sign(p.px)*103;p.vx*=-.55}
 if(Math.abs(p.py)>48){p.py=Math.sign(p.py)*47;p.vy*=-.55}
 let xx=held?31:cx+p.px,yy=held?38+served++*45:cy+p.py-p.z,size=held?43:68+(training?0:(qty()-1)*9)
 if(held)ellipse(xx,yy,26,22,'#fff8ec')
 else ellipse(xx,cy+p.py+20,32,10,'#0003')
 let id=x.g,im=sheetsImg[0],w=im.naturalWidth/4
 ctx.save();ctx.translate(xx,yy);ctx.rotate(held?0:p.a)
 let level=x.goal?Math.min(1.45,x.v/x.goal):0
 if(!cold()&&level>0)ctx.filter='sepia('+Math.round(level*26)+'%) saturate(1.3) brightness('+(1-.16*level)+')'
 if(x.g===3||x.g===15||x.g===5)ctx.scale(1+level*.25,1-level*.22)
 if(cold()&&id===1){ellipse(0,0,size*.9,size*.52,'#fff7e8c9');ellipse(7,-3,size*.66,size*.38,'#fffef3ae')}
 else if(id>=16){for(let j=0;j<12;j++)drawPiece(ctx,id,Math.sin(j*2.4)*j*3,Math.cos(j*2.4)*j*2,16+j%4,j)}
 else if(w){ctx.drawImage(im,id%4*w,(id%16>>2)*w,w,w,-size/2,-size/2,size,size)}
 else{ctx.fillStyle='white';ctx.fillText(stockNames[x.g],0,0)}
 if(x.goal&&x.v>x.goal*1.55)ellipse(0,0,size*.43,size*.36,'#602d0f88')
 ctx.restore()}
 if(!training&&active().length&&o.spice.some(Boolean)){
  ctx.save();ctx.translate(cx,cy);dress(ctx,o.spice,qty(),82,41,cyclePour(stovePour,t));ctx.restore()
 }
 if(o.heat&&!cold())for(let i=0;i<5;i++){let r=(t/1800+i*.21)%1;ellipse(cx+Math.sin(i*49+r*5)*75,cy-20-r*103,7+r*10,13+r*14,'rgba(255,255,255,'+(.19-r*.19)+')')}
}

const starsOf=score=>score>=91?5:score>=78?4:score>=62?3:score>=45?2:1
function complete(score,text){
 if(s.phase!=='cook')return
 clearPan();let c=guest(),i=c.id,stars=starsOf(score)
 let amount=c.discount?base(i):price(i),tip=stars>=4?(stars===5?12:5)+(s.fans[c.f]>=3?6:0)+(s.brands[i]&&s.event===7?15:0):0
 if(!s.order.delegated&&!s.invite&&stars>=4&&taste().score<=2){
  tip+=4;text=wish(c)[0]+' 맛이 딱 제 취향이에요! '+text
 }
 if(s.order.secret&&stars>=4&&s.house[i]?.mix.some(v=>v>0))tip+=5
 amount*=c.qty;if(!s.order.delegated){s.learn++;s.best[i]=Math.max(s.best[i],score)}s.portions+=c.qty;
 if(stars<3)amount=Math.floor(amount*.5)
 if(s.order.refund){amount=0;s.rep=Math.max(0,s.rep-2)}
 s.served++;s.stars+=stars;s.revenue+=amount+tip;s.tips+=tip;s.g+=amount+tip
 if(stars>=4){s.fans[c.f]++;s.hits[i]++;s.rep+=stars===5?2:1;s.research++}
 if(c.fixed)s.special.sold=(s.special.sold||0)+1
 s.sales.push({variant:s.order.delegated?0:flavour().style,i,stars,amount,tip,text,score,method:s.order.method,spice:s.order.spice,mix:s.order.mixed,auto:s.order.delegated,refund:s.order.refund,report:s.order.report});s.phase='review';s.order=null;ping(stars);draw(true)
}
function review(){
 let q=s.sales.at(-1),c=guest()
 return '<div class="pad"><div class="card" style="text-align:center">'+handoff(q,c)+'<h2>'+title(q.i)+' '+c.qty+'인분</h2><div style="color:#ba7113;font-size:26px;letter-spacing:2px">'+'★'.repeat(q.stars)+'☆'.repeat(5-q.stars)+'</div><p>'+q.score+'점 · '+tech[q.method]+(q.i===1?' · '+dishTypes[q.variant]:'')+'</p>'+(q.auto?'':'<small style="margin-bottom:10px">'+q.spice.map((v,k)=>v?seasonNames[k]+' '+v+units[k]:'').filter(Boolean).join(' · ')+'</small>')+'<div class="ticket">'+'<h3>'+people[c.f]+'의 한마디</h3>“'+q.text+'”</div><div class="row"><b>판매 '+q.amount+'G · 팁 '+q.tip+'G</b><strong>+'+money(q.amount+q.tip)+'</strong></div><p>'+(q.refund?'덜 익은 고기라 전액 환불했어요. 명성도 2점 떨어졌어요.':q.stars<3?'낮은 평점으로 절반을 환불했어요.':q.stars>=4?'명성 +'+(q.stars===5?2:1)+' · 개발점 +1 · '+people[c.f]+' 호감도 '+s.fans[c.f]:'별 4개부터 명성과 개발점을 얻어요.')+'</p>'+(q.report||'')+btn(s.customers.length>1&&s.list.some(i=>can(i))?'다음 손님 맞이하기':'영업 마감하기','finishReview()','wide go')+'</div></div>'
}
function finishReview(){if(s.phase!=='review')return;s.customers.shift();nextGuest()}
function closeDay(){
 if(s.phase==='end')return
 s.phase='end';s.delivery=s.special?.yes?(s.special.sold===s.special.n?s.special.bonus:-30):0
 s.branchEarn=0
 s.branches.forEach(b=>{b.last=Math.round((popular(b.id)?1.5:1)*(55+rnd(56)+s.hits[b.id]*.7)*(s.brands[b.id]?1.35:1))-45;s.branchEarn+=b.last})
 s.g+=s.delivery+s.branchEarn
 s.keep=zeros();let left=capacity()
 stockNames.map((_,i)=>i).sort((a,b)=>s.unit[b]-s.unit[a]).forEach(i=>{s.keep[i]=Math.min(left,s.stock[i]);left-=s.keep[i]})
 s.history.unshift({day:s.day,net:s.g-s.start,sold:s.served,missed:s.missed,stars:s.served?(s.stars/s.served).toFixed(1):'–',revenue:s.revenue,spent:s.paid+expense()});s.history.length=Math.min(60,s.history.length)
 tab=0;draw(true)
}
function keep(i,n){if(n===1&&sum(s.keep)>=capacity())return toast('다른 재료를 먼저 빼 주세요.');s.keep[i]=Math.min(s.stock[i],Math.max(0,s.keep[i]+n));draw()}
function tomorrow(){if(s.phase!=='end')return;s.day++;s.stock=s.keep.slice();morning()}
function goal(){
 let n=needs[s.level]
 return !n?s.empire?btn('열 번째 문을 열고 · 결말 다시 보기','businessEnd()','go wide'):'<div class="ticket"><b>식품 대기업 · 직영점 10곳과 자체 상품 8종</b><p>현재 '+s.branches.length+'곳 · 상표 '+Object.keys(s.brands).length+'개</p></div>':
 '<div class="card"><div class="row"><b>다음 목표 · '+stages[s.level+1]+'</b>'+btn('사업 보기','view(1)','mini pale')+'</div><progress value="'+Math.min(s.g/(n[0]+100),s.rep/n[1],1)+'" max="1"></progress><small>투자 '+money(n[0])+' + 여유금 100G · 명성 '+s.rep+' / '+n[1]+'</small></div>'
}
function result(){
 let d=s.history[0]
 return '<div class="pad">'+mailStrip()+journal()+'<div class="ticket"><small>'+s.day+'일차 결산 · 평점 '+d.stars+'</small><h2>오늘 순현금흐름 '+(d.net>=0?'+':'')+money(d.net)+'</h2><p>판매 '+s.portions+'인분 · 폐기 '+s.scraps+'인분 · 놓친 주문 '+d.missed+'건 · '+(sum(s.stock)?'남은 재료 '+sum(s.stock)+'개':'재고 소진')+'</p></div><div class="card">'+[['판매액 (팁 '+s.tips+'G 포함)',s.revenue],['매입비',-s.paid],['운영비',s.paid-d.spent],['예약 정산',s.delivery],['지점 이익',s.branchEarn]].map(a=>'<div class="row"><span>'+a[0]+'</span><b>'+money(a[1])+'</b></div>').join('')+'</div>'+goal()+
 (sum(s.stock)?'<div class="card"><h3>내일 쓸 재료 · '+sum(s.keep)+' / '+capacity()+'</h3><p>비싼 재료부터 보관했어요. 보관하지 않은 '+(sum(s.stock)-sum(s.keep))+'개는 내일 폐기돼요.</p>'+s.stock.map((v,i)=>v?'<div class="border row"><span>'+food(i,31)+stockNames[i]+' ×'+v+'</span>'+step(s.keep[i],'keep('+i+',-1)','keep('+i+',1)',s.keep[i])+'</div>':'').join('')+'</div>':'')+'</div><div class="foot">'+btn('사업 확장','view(1)')+btn('다음 날 장보기','tomorrow()','go')+'</div>'
}
function spend(cost){if(s.g<cost+100||!['buy','end'].includes(s.phase))return false;s.g-=cost;if(s.phase==='buy')s.start-=cost;return true}
function expand(){let n=needs[s.level];if(!n||s.rep<n[1]||!spend(n[0]))return;s.level++;draw(true);ping(7);modal((s.level===5?scene(3)+'<p>첫날 웍에서 튀어나온 밥알이 아직도 생각난다. 이제 이 도시의 수많은 사람들에게 내가 만든 한 끼가 닿는다.</p>':hero())+'<h2>'+stages[s.level]+' 오픈!</h2><p>'+unlocks[s.level]+'</p>')}
const unlocks=['재료를 사고 손님을 직접 맞아요.','예약 주문과 직원 채용, 면 요리와 말차 라테가 열려요.','자체 브랜드를 개발하고 메뉴를 5개까지 팔 수 있어요.','지점을 열고 상권에 맞게 메뉴를 배정하세요.','지점을 6개까지 운영할 수 있어요.','직영점 10곳과 자체 브랜드 8종에 도전하세요.']
const cap=()=>[0,0,0,3,6,10][s.level]
function invest(type){let n=type==='cold'?180*(s.cold+1):340*(s.staff+1);if(s[type]>=3||!spend(n))return;s[type]++;if(type==='cold'&&s.phase==='end'){let left=capacity()-sum(s.keep);for(let i=0;i<stockNames.length;i++){let n=Math.min(left,s.stock[i]-s.keep[i]);s.keep[i]+=n;left-=n}}draw()}
function biz(){
 let n=needs[s.level],locked=!['buy','end'].includes(s.phase)
 return '<div class="pad"><h2>'+stages[s.level]+' · 명성 '+s.rep+'</h2><p>별 4개는 명성 1점, 별 5개는 2점이에요. 투자는 영업 전후에만 가능하며 여유금 100G를 남겨요.</p><div class="card"><h3>나의 상호</h3><input id="name" maxlength="14" value="'+esc(s.shop)+'">'+btn('이름 저장','renameShop()','mini')+'</div>'+
 stages.map((v,i)=>'<div class="card"><b class="'+(i<=s.level?'green':'')+'">'+(i<s.level?'✓ ':i===s.level?'현재 · ':'')+(i+1)+'. '+v+'</b><p>'+unlocks[i]+'</p>'+(i>s.level?'<small>'+money(needs[i-1][0])+' · 명성 '+needs[i-1][1]+'</small>':'')+(i===s.level+1?btn('확장하기','expand()','go wide',locked||s.g<n[0]+100||s.rep<n[1]):'')+'</div>').join('')+
 '<div class="card"><b>냉장고 '+s.cold+'단계</b><p>보관 공간 6칸 추가 · 오늘 마감분부터 적용</p>'+btn('증설 '+180*(s.cold+1)+'G','invest("cold")','wide pale',locked||s.cold>=3||s.g<180*(s.cold+1)+100)+'</div>'+
 (s.level?'<div class="card"><b>직원 '+s.staff+'명</b><p>한 명당 매일 2건 자동 조리 · 일당 8G</p>'+btn('직원 채용 '+340*(s.staff+1)+'G','invest("staff")','wide pale',locked||s.staff>=3||s.g<340*(s.staff+1)+100)+'</div>':'')+
 (cap()?'<div class="card"><h2>직영점 '+s.branches.length+' / '+cap()+'</h2><p>주력 메뉴와 그날의 인기에 따라 매일 지점 이익이 달라져요. 자체 상품은 수익에 유리해요.</p>'+s.branches.map((b,i)=>'<b>'+(i+1)+'호점 · 최근 이익 '+b.last+'G</b>'+selectDish(i,b.id)).join('')+btn('지점 개설 900G','openBranch()','wide go',locked||s.g<1000||s.branches.length>=cap())+'</div>':'')+btn('가게로 돌아가기','view(0)','wide')+'</div>'
}
function renameShop(){s.shop=$('name').value.trim()||'골목상점';draw();toast('상호를 저장했어요')}
function selectDish(n,id){return '<select onchange="s.branches['+n+'].id=+this.value;save()">'+available().map(i=>'<option value="'+i+'" '+(id===i?'selected':'')+'>'+title(i)+(popular(i)?' · 오늘 인기':'')+'</option>').join('')+'</select>'}
function openBranch(){if(s.branches.length<cap()&&spend(900)){s.branches.push({id:s.list[0],last:0});draw();businessMilestone()}}

function logbook(){return '<div class="pad"><h2>단골과 장부</h2>'+mailStrip()+'<p>호평 3번부터 단골이 되어 팁 6G를 더 줘요.</p><div class="grid">'+people.map((n,i)=>'<div class="line">'+face(i,s.fans[i]>=3?3:0,42)+'<b>'+n+' ♥ '+s.fans[i]+'</b></div>').join('')+'</div><div class="card">'+s.history.map(d=>'<div class="row border"><b>'+d.day+'일</b><span>'+d.sold+'건 · ★ '+d.stars+'</span><strong>'+money(d.net)+'</strong></div>').join('')+'<small>최근 60일 · 투자와 지원금을 제외한 영업 현금흐름</small></div>'+btn(s.sound?'효과음 끄기':'효과음 켜기','s.sound=!s.sound;draw()','wide')+btn(s.haptic?'진동 끄기':'진동 켜기','s.haptic=!s.haptic;draw()','wide')+btn('새로 시작','confirmReset()','wide')+'</div>'}
function confirmReset(){modal('<h2>이 게임의 진행 기록을 지울까요?</h2>'+btn('기록 삭제 후 시작','reset()','hot wide'))}
function help(){if(s.phase==='cook'&&!tab)return cookHelp();pause();modal('<h2>포장마차에서 대기업까지</h2><p>① 예상 손님 수를 보고 오늘 팔 메뉴와 수량을 골라요. 7일마다 계절이 바뀌어요. 날씨와 가격, 단골 수를 보고 예상 수량을 조정하세요. 매입한 재료는 공유해요. 같은 우유를 두 메뉴에서 쓸 수 있어요.</p><p>② 손님 취향을 물어보고 조리법을 고르세요. 조리 시간은 재료마다 달라요. 늦게 넣거나 익은 것부터 빼세요.</p><p>③ 맛보기로 양념을 맞추고 음식을 제공하세요. 좋은 평가를 받으면 명성과 개발점이 올라가요.</p><p>④ 마감 때 남은 재료를 고르고 사업 탭에서 확장하세요. 운영비는 가게를 열 때 빠져요.</p><p>첫날 장사를 마치면 ‘골목의 편지’에서 특별 주문을 확인하세요. 편지 네 장을 완성하면 마지막 이야기가 열려요. 조리와 계량은 게임 안에서만 쓰는 수치예요.</p>'+btn('현재 목표 보기','hide();view(1)','wide go'))}
function hero(){let i=[4,5,5,6,6,7][s.level];return '<div class="hero" style="background-position:'+i%2*100+'% '+(i>>1)*100/3+'%"><b>'+stages[s.level]+' · 명성 '+s.rep+'</b></div>'}
function view(i){pause();tab=i;draw(true)}
function draw(top=false){
 clearPan();storyData();save();$('app').className=s.intro<2?'prologue':s.phase==='cook'&&!tab?'playMode':'';if(s.intro<2){$('app').innerHTML=opening();return}
 let play=s.phase==='cook'&&!tab
 $('app').innerHTML='<header><h1 class="cut">'+esc(s.shop)+'</h1><b>'+s.day+'일차</b><strong>'+money(s.g)+'</strong>'+btn('?','help()')+'</header>'+
 (memory?'<small>이 환경은 저장을 지원하지 않아요.</small>':'')+
 (play?'':(tab===1?hero():'')+'<nav>'+['가게','사업','레시피','장부'].map((n,i)=>btn(n,'view('+i+')',tab===i?'on':'')).join('')+'</nav>')+
 (tab?tab===2?'<div id="bookList">'+book()+'</div>':[null,biz,book,logbook][tab]():({buy:buying,line:linePage,cook:()=>isJeyuk()?jeyukOrderPage():workshop(),review:review,end:result})[s.phase]())
 hydrate($('app'));if(play)isJeyuk()?jeyuk.mount():bindPan()
 if(top)scrollTo(0,0)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();stopTilt();cancelFood();if(hold)strokeEnd(true)}})
window.addEventListener('pagehide',()=>{pause();stopTilt();cancelFood()})
// @@FLAVORS@@
// @@PLATING@@
// @@MARKET@@
// @@COOKWORK@@
// @@STORY@@
// @@COUNTER@@
// @@JEYUK_MODEL@@
// @@JEYUK_ART@@
// @@JEYUK_STATION@@
try{s=JSON.parse(localStorage.getItem(key))}catch{}
for(const old of ['bepa-wok16','bepa-wok15','bepa-wok14'])if(!s)try{s=JSON.parse(localStorage.getItem(old))}catch{}
if(s){
 storyData();marketInit()
 if(s.order){
  s.order.heat=0
  while(s.order.spice.length<seasonNames.length)s.order.spice.push(0)
  if(s.order.legacy){
   let o=s.order,i=guest().id
   if(category[i]===1){
    o.method=1;prepOrder(o,i)
    let bread=o.items.find(x=>x.g===0)
    let amount=bread?Math.min(1,bread.v/(bread.goal||6)):0
    o.sides=[amount,amount];o.melt=amount>0?1:0
    o.items=[{g:15,goal:0,v:o.melt,state:o.melt?1:0},...o.items.filter(x=>x.g!==15)]
    for(let x of o.items)x.goal=x.g===0?5:0
   }
   delete o.legacy
  }
 }
 if(s.phase==='buy'&&!s.weather)s.forecast=forecast()
 draw()
}else reset()
