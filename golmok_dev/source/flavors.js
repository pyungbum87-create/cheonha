// V16 seasoning ids are append-only. A recipe measure is a game unit, not a real-world conversion.
const pantry=[
 ['소금',.25,'g','짠맛',[3]],['설탕',1,'g','단맛',[0,2]],['굴소스',1,'ml','짭짤한 감칠맛',[1.2,.4,1.5]],['후추',.1,'g','알싸한 향',[0,0,0,0,0,1,1]],
 ['간장',1,'ml','짠맛과 구수함',[1.4,0,.8]],['꿀',2,'ml','달고 향긋함',[0,3,0,0,0,0,.6]],['다진 마늘',1,'g','진한 마늘 향',[0,0,.5,0,0,.4,2]],['고춧가루',1,'g','칼칼함',[0,0,0,0,0,3,.5]],
 ['레몬즙',1,'ml','산뜻한 신맛',[0,0,0,1.8,0,0,.5]],['참기름',1,'ml','고소한 끝맛',[0,0,0,0,1,0,2]],['국간장',1,'ml','맑고 짭짤함',[1.7,0,.7]],['새우젓',1,'g','짠맛과 바다 향',[1.7,0,1,0,0,0,.6]],
 ['들기름',1,'ml','진한 들깨 향',[0,0,0,0,1.2,0,1.9]],['계피',.1,'g','따뜻한 단향',[0,.3,0,0,0,0,2]],['케첩',2,'g','새콤달콤',[.3,.8,.4,1.1]],['마요네즈',2,'g','부드럽고 고소함',[.3,.1,0,.25,1.6]],
 ['미원',.1,'g','감칠맛 한 꼬집',[.15,0,2.5]],['참치액',1,'ml','간과 감칠맛',[1.1,0,1.5,0,0,0,.3]],['허니머스터드',2,'g','달콤하고 톡 쏨',[.3,.9,0,.8,.5,.4,.3]],['연유',2,'g','달고 부드러움',[0,2,0,0,.8]],
 ['초코시럽',2,'ml','진한 초콜릿',[0,1.7,0,0,.6,0,.7]],['딸기잼',2,'g','새콤한 과일 향',[0,1.5,0,.6,0,0,.6]],['통깨',1,'g','고소한 식감',[0,0,0,0,.6,0,1.2]],['식초',1,'ml','깔끔한 신맛',[0,0,0,2]],
 ['멸치액젓',1,'ml','짭짤한 발효 향',[1.6,0,1.4,0,0,0,.6]],['다진 생강',.5,'g','산뜻한 알싸함',[0,0,0,0,0,.7,1.3]],['맛술',2,'ml','은은한 단향',[0,1,0,0,0,0,.5]],['치킨스톡',.5,'g','진한 육수 맛',[1.1,0,1.8,0,.3]],
 ['파르메산',1,'g','치즈 풍미',[.6,0,.9,0,1,0,.7]],['고추기름',1,'ml','매콤한 기름 향',[0,0,0,0,.5,2,.5]],['올리브유',1,'ml','부드러운 풀 향',[0,0,0,0,1,0,.8]],['바닐라시럽',2,'ml','달콤한 바닐라 향',[0,2,0,0,0,0,1.4]],['들깻가루',1,'g','구수하고 걸쭉함',[0,0,.3,0,1,0,1.3]]
]
const seasonNames=pantry.map(r=>r[0]),steps=pantry.map(r=>r[1]),units=pantry.map(r=>r[2])
const spiceAt=[0,0,0,0,0,0,0,0,0,0,0,3,6,5,0,0,0,0,0,0,0,0,0,3,3,6,6,8,12,10,0,9,12]
// Three house styles per dish. Numbers are step counts for one portion.
const menus16=[
 [['케첩 마요',14,3,15,2],['허니 치즈',18,3,5,1],['갈릭 마요',15,3,6,1,3,1]],
 [['파 향 소금',0,2,3,1],['중화풍',2,3,4,1,9,1],['감칠맛',4,2,16,1,22,1]],
 [['얼큰 마늘',7,2,6,1,10,2],['참치액 해물',17,2,7,1,6,1],['불맛',29,2,27,2,3,1]],
 [['마늘 오일',30,3,6,2,0,1],['치즈 후추',28,3,3,1,30,1],['매콤 토마토',7,1,30,2,0,1]],
 [['새콤 사과',8,2,1,3],['꿀 사과',5,3,8,1],['시나몬',13,1,5,2]],
 [['상큼 과일',8,2,5,1],['연유 한 줄',19,2],['딸기 소스',21,2,8,1]],
 [['초코 듬뿍',20,3,19,1],['딸기 쇼콜라',21,2,20,2],['솔티 초코',0,1,20,3]],
 [['정통 말차',1,3],['연유 말차',19,3],['바닐라 말차',31,2,1,1]],
 [['맑은 국물',10,1,0,1,6,1],['참치액 국물',17,2,6,1],['칼칼한 해장',11,2,7,1,6,1]],
 [['된장 본맛',6,1,10,1],['멸치 풍미',24,1,6,1],['살짝 매콤',7,1,17,1]],
 [['참기름 국간장',9,2,10,2,6,1],['들깨 미역',12,1,32,2,10,2],['바다 향',17,2,24,1,9,1]],
 [['맑은 소고기',10,2,6,1,3,1],['경상도식',7,2,24,1,6,1,10,1],['진한 무국',17,2,16,1,3,1]],
 [['칼칼한 김치',7,1,6,2,1,1],['새우젓 한술',11,1,7,1,6,1],['참치액 한술',17,1,6,1,16,1]],
 [['구수한 집밥',6,1,7,1],['들깨 된장',32,2,12,1],['깊은 감칠맛',17,1,16,1,6,1]],
 [['고추기름',29,2,10,1,6,1],['해물 풍미',24,1,17,1,7,1],['순한 국물',11,1,6,1,9,1]],
 [['진한 육수',27,2,6,1,7,1],['매운 부대',29,2,7,1,4,1],['분식집',14,1,7,1,16,1]],
 [['고소한 김치',9,1,22,1,1,1],['불향 간장',4,2,7,1,1,1],['분식집',14,2,16,1,1,1]],
 [['생강 마늘',25,1,6,2,4,2,1,2],['매운 제육',7,2,6,1,9,1,1,1],['단짠 제육',26,2,4,2,5,1,22,1]],
 [['매콤 오징어',7,1,6,1,4,2,1,1],['새콤 오징어',23,2,1,2,7,1],['불맛 오징어',29,2,2,2,6,1]],
 [['들기름 버섯',12,2,0,1,6,1],['굴소스 버섯',2,3,3,1],['통깨 간장',4,2,22,1,9,1]],
 [['소금 후추',0,2,3,1],['깨소금',0,1,22,2,9,1],['감칠맛',0,1,16,1,6,1]],
 [['굴소스 숙주',2,3,6,1,3,1],['간장 생강',4,3,25,1,26,1],['매운 숙주',29,2,4,1,2,1]],
 [['갈릭 치즈',6,1,15,2,3,1],['더블 치즈',28,2,15,1],['머스터드',18,2,15,1]],
 [['생딸기',1,3,8,1],['딸기 연유',19,3],['딸기 바닐라',21,2,31,1]],
 [['길거리 기본',14,3,15,2,1,1],['허니마요',18,3,15,2],['달콤 케첩',14,3,1,3]]
]
function pantryFor(i){
 let cat=category[i]
 const options=i===6?[20,19,21,13,5,0,31,1]:cat===1?[14,15,18,1,3,5,6,28,21,0]:cat===5?(i===7?[19,31,1,5,20]:[1,5,8,19,21,13,31]):cat===0?[0,3,2,4,16,17,6,9,22,1,7,12,25,26,29,27,23]:i===3?[0,3,6,28,30,1,7,8,27]:[10,0,6,17,16,24,11,7,3,9,12,27,29,32,1]
 return [...new Set([...menus16[i].flatMap(a=>a.filter((_,j)=>j%2===1)),...options])].filter(k=>spiceAt[k]<=s.learn)
}
function styles(i){return menus16[i].filter(a=>a.every((x,n)=>n%2===0||s.learn>=spiceAt[x]))}
function measure(a,q=1){
 const m=steps.map(()=>0)
 for(let j=1;j<a.length;j+=2)m[a[j]]=+(a[j+1]*steps[a[j]]*q).toFixed(2)
 return m
}
function formula(i){return measure(styles(i)[0]||menus16[i][0])}
function wish(c){
 const list=styles(c.id),j=c.taste===2?1:c.taste===4?2:0
 return list[j%list.length]
}
function target(c){
 const a=wish(c).slice()
 if(c.taste===1&&a[2]>1)a[2]--
 else if(c.taste===3)a[2]++
 return measure(a,c.qty)
}
function wishText(c){
 if(c.id===JEYUK.id)return '“'+JeyukCritic.want(jeyukWant(c)).say+'”'
 const pick=wish(c)
 return '“'+pick[0]+'” 부탁해요.'+([1,3].includes(c.taste)&&(c.taste===3||pick[2]>1)?' '+seasonNames[pick[1]]+(c.taste===1?' 살짝 덜!':' 살짝 더!'):'')
}
function vector(a,q){
 let v=[0,0,0,0,0,0,0]
 a.forEach((amount,k)=>{if(amount&&pantry[k])pantry[k][4].forEach((w,j)=>v[j]+=amount/steps[k]/q*w)})
 return v
}
const traits=['짠맛','단맛','감칠맛','새콤함','고소함','매운맛','향']
function taste(){
 let c=guest(),o=s.order,a=o.spice,b=target(c),x=vector(a,c.qty),y=vector(b,c.qty)
 let d=x.map((v,k)=>v-y[k]),diff=d.map(Math.abs),peak=diff.indexOf(Math.max(...diff))
 let fit=sum(diff),signature=wish(c)[1],missing=!a[signature]
 let score=Math.min(40,Math.round(fit*1.96+(missing?5:0)))
 let note=score<=2?'원하던 '+wish(c)[0]+' 맛이에요!':traits[peak]+(d[peak]>0?' 과해요.':' 부족해요.')
 if(score>2){
  let offset=b.map((v,k)=>(v-(a[k]||0))/steps[k])
  let k=missing?signature:offset.map(Math.abs).indexOf(Math.max(...offset.map(Math.abs)))
  if(offset[k])note+=' '+seasonNames[k]+(offset[k]>0?' 조금 더':' 조금 덜')
 }
 return {score,text:note,x,y}
}
function styleName(a,id,q=1){
 const exact=styles(id).find(style=>measure(style,q).every((v,k)=>Math.abs(v-(a[k]||0))<.01))
 return exact?.[0]||(a.some(Boolean)?'내 배합':'양념 전')
}
function sauceName(){return onToast()?'소스 뿌리기':cold()?'시럽·토핑':inPot()?'국물 간 보기':'양념 넣기'}
function timing(i){
 if(i===6)return '빵을 다 구운 뒤 초콜릿과 시럽으로 마무리해요.'
 if(category[i]===1)return '양면을 구운 뒤 불을 끄고 소스를 뿌려요.'
 if(category[i]===5)return '갈기 전에 단맛을 정하고 마지막에 토핑을 올려요.'
 if([2,3].includes(category[i])||i===2)return '끓기 시작할 때 간을 보세요. 졸아들면 짠맛이 진해져요.'
 return '재료가 익기 시작하면 양념을, 불을 끈 뒤 향기름과 깨를 넣어요.'
}
function chooseStyle(j){
 const c=guest(),a=styles(c.id)[j]
 if(!a)return
 applySpices(measure(a,c.qty))
}
function applySpices(arr,secret=false){
 let o=s.order
 o.spice=arr;o.sampled=true;o.secret=secret
 showPour(arr.map((v,i)=>v?i:-1).filter(i=>i>=0))
 sampleView();ping(2);save()
}
function spice(k,n){
 let o=s.order,v=o.spice[k]
 if(n>0&&!pantryFor(guest().id).includes(k))return
 o.spice[k]=+clamp(v+steps[k]*n,0,steps[k]*12*qty()).toFixed(2)
 if(o.spice[k]!==v){
  o.secret=false;o.sampled=true;ping(k);buzz(8)
  if(n>0)showPour([k]);else showPour([])
 }
 refreshMix();save()
}
function sampleView(){
 const c=guest(),id=c.id,o=s.order,box=$('seasoning')
 const list=[...new Set([...pantryFor(id),...o.spice.map((v,k)=>v?k:-1).filter(k=>k>=0)])]
 box.innerHTML='<div class="mixHead"><div class="row"><h2>'+sauceName()+' · '+qty()+'인분</h2>'+btn('비우기','applySpices(steps.map(()=>0))','mini')+'</div><div class="mise"><canvas id="tasteStage" width="720" height="304" role="img" aria-label="양념을 더하는 모습"></canvas><div id="tasteLabel"></div></div><b class="request">'+wishText(c)+'</b><div id="feedback16" role="status"></div><div class="presets">'+styles(id).map((a,j)=>btn(a[0],j?'chooseStyle('+j+')':'baseSeason()','mixPick')).join('')+'</div></div>'+
 '<div class="mixList"><div class="line"><strong>직접 계량</strong><small>그림을 눌러도 넣을 수 있어요</small></div>'+list.map(k=>'<div class="dose">'+btn(bottle(k,41),'spice('+k+',1)','touchJar',spiceAt[k]>s.learn)+'<div><b>'+seasonNames[k]+'</b><small>'+pantry[k][3]+'</small></div><div class="count16">'+btn('−','spice('+k+',-1)')+'<b id="amount'+k+'"></b>'+btn('+','spice('+k+',1)')+'</div></div>').join('')+'<p>'+timing(id)+'</p>'+blendControls()+'<small>계량과 맛의 변화는 게임용 수치예요.</small></div><div class="finishMix">'+btn('맛보기','sample()','pale')+btn('적용하고 돌아가기','backToStove()','go')+'</div>'
 hydrate(box);refreshMix()
}
function refreshMix(){
 const c=guest(),o=s.order,t=taste(),style=styleName(o.spice,c.id,qty())
 $('feedback16').textContent=o.sampled?t.text:'배합을 고르거나 양념을 직접 넣어 보세요.'
 for(let k=0;k<steps.length;k++){
  let el=$('amount'+k);if(!el)continue
  el.textContent=(o.spice[k]||0)+units[k]
  if(el.parentElement){el.parentElement.parentElement.classList.toggle('dosed',!!o.spice[k]);el.previousElementSibling.disabled=!o.spice[k];el.nextElementSibling.disabled=o.spice[k]>=steps[k]*12*qty()||s.learn<spiceAt[k]}
 }
 $('seasoning').querySelectorAll('.mixPick').forEach(b=>b.classList.toggle('chosen',b.textContent===style))
 const axes=t.x.map((v,k)=>k).sort((a,b)=>Math.max(t.x[b],t.y[b])-Math.max(t.x[a],t.y[a])).slice(0,3)
 $('tasteLabel').innerHTML='<b>'+style+'</b>'+axes.map(j=>'<div>'+traits[j]+'<i><em style="width:'+Math.min(100,t.x[j]*10)+'%"></em><u style="left:'+Math.min(98,t.y[j]*10)+'%"></u></i></div>').join('')+'<small>│ 손님 취향</small>'
 renderPour()
}
function sample(){
 s.order.sampled=true;refreshMix();ping(1)
 const t=taste()
 $('feedback16').textContent=t.score<=2?'✓ 맛보기 성공 · 취향 보너스 +4G 조건 달성':t.text+' · 불은 꺼져 있어요.'
 save()
}
function spices(){
 if(!$('pop').open)s.order.wasHeating=!!s.order.heat
 pause();showPour([])
 modal('<div id="seasoning"></div>',true);sampleView()
}
