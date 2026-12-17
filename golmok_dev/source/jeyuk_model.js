// V17 제육볶음 규칙. 화면(DOM)을 모르고 숫자만 다룬다. 값은 1인분 기준이고 시간은 조리 시간(초)이다.
const JEYUK={
 id:17,speed:8, // 실제 1초 = 조리 8초
 cuts:[
  {key:'front',name:'앞다리살',price:0,gamey:.9,fat:.25,tough:0,note:'싸고 고기 맛이 진해요. 두꺼우면 질겨요.'},
  {key:'neck',name:'목살',price:3,gamey:.72,fat:.5,tough:.35,note:'살과 기름이 고루 섞여 무난해요.'},
  {key:'belly',name:'삼겹살',price:5,gamey:.82,fat:1,tough:.55,note:'고소하지만 기름이 많이 나와요.'}
 ],
 // salt·sugar·water는 g, heat는 매운 정도, clean은 잡내를 잡는 힘
 sauce:[
  {key:'gochujang',name:'고추장',unit:'큰술',step:.5,cost:0,salt:1.2,sugar:5,heat:.5,water:8},
  {key:'chili',name:'고춧가루',unit:'큰술',step:.5,cost:1,heat:1},
  {key:'soy',name:'간장',unit:'큰술',step:.5,cost:.5,salt:2.5,water:12},
  {key:'sugar',name:'설탕',unit:'큰술',step:.5,cost:.3,sugar:12},
  {key:'garlic',name:'다진 마늘',unit:'큰술',step:.5,cost:1,clean:1,water:5},
  {key:'ginger',name:'다진 생강',unit:'작은술',step:.5,cost:.6,clean:1},
  {key:'mirim',name:'맛술',unit:'큰술',step:.5,cost:.6,sugar:4,clean:.8,water:9},
  {key:'pepper',name:'후추',unit:'꼬집',step:1,cost:.2,clean:.4,heat:.05}
 ],
 rest:[
  {key:'base',name:'밑간만 해 두기',soak:.35,tender:.1,note:'양념장은 볶을 때 따로 넣어요. 양을 손님마다 조절할 수 있어요.'},
  {key:'half',name:'양념에 30분 재우기',soak:.72,tender:.25,note:'맛이 잘 배요. 처음부터 양념이 들어가 센 불에 타기 쉬워요.'},
  {key:'long',name:'양념에 반나절 재우기',soak:1,tender:.5,note:'고기가 부드럽고 맛이 깊어요. 이미 밴 간은 되돌릴 수 없어요.'}
 ],
 flame:[{name:'끄기',t:22,p:0},{name:'약불',t:150,p:.36},{name:'중불',t:215,p:1},{name:'강불',t:305,p:1.75}],
 fix:[ // 볶으면서 조금씩 더하는 간
  {key:'soy',name:'간장',label:'½큰술',add:{salt:1.25},water:6},
  {key:'sugar',name:'설탕',label:'½큰술',add:{sugar:6}},
  {key:'chili',name:'고춧가루',label:'½큰술',add:{heat:.5}},
  {key:'sesame',name:'참기름',label:'1작은술',add:{nut:1}},
  {key:'pepper',name:'후추',label:'1꼬집',add:{clean:.4,heat:.05}}
 ],
 normal:{salt:[1.2,1.75],sweet:[5,9.5],heat:[1,2.05],water:[8,28],char:[.28,1.15]},
 wants:[
  {say:'늘 먹던 제육이 생각나서요. 밥이랑 먹기 딱 좋게 해 주세요.',r:{}},
  {say:'요즘 속이 쓰려서요. 많이 안 맵게 될까요?',r:{heat:[.15,1]}},
  {say:'오늘 좀 답답하네요. 땀 쭉 빠지게 해 주세요!',r:{heat:[2.15,3.7]}},
  {say:'밥에 쓱쓱 비벼 먹으려고요. 양념 좀 자작하게요.',r:{water:[27,55]}},
  {say:'의사 선생님이 짜게 먹지 말래요. 심심하게 부탁해요.',r:{salt:[.75,1.22]}},
  {say:'물기 없이 바싹, 불향 확 나게 볶아 주세요.',r:{water:[0,15],char:[.62,1.4]}},
  {say:'애랑 나눠 먹을 거예요. 달달하고 순하게요.',r:{sweet:[7.8,13],heat:[.15,1.15]}},
  {say:'난 단 음식이 영 별로야. 칼칼하게만 해 줘요.',r:{sweet:[1,6],heat:[1.2,2.6]}}
 ]
}
const jClamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))

// 아침 손질 결과: 부위, 썬 두께, 양념 비율, 재우기
class MeatPrep{
 #d
 constructor(d={}){this.#d={cut:0,slices:[],butcher:false,sauce:{},rest:0,day:0,...d}}
 toJSON(){return {...this.#d,slices:[...this.#d.slices],sauce:{...this.#d.sauce}}}
 get cut(){return JEYUK.cuts[this.#d.cut]}
 get cutIndex(){return this.#d.cut}
 get rest(){return JEYUK.rest[this.#d.rest]}
 get restIndex(){return this.#d.rest}
 get marinated(){return this.#d.rest>0}
 get day(){return this.#d.day}
 get butcher(){return this.#d.butcher}
 get slices(){return [...this.#d.slices]}
 chooseCut(i){this.#d.cut=i}
 chooseRest(i){this.#d.rest=i}
 setDay(n){this.#d.day=n}
 slice(mm){this.#d.slices.push(+mm.toFixed(1))}
 resetSlices(){this.#d.slices=[];this.#d.butcher=false}
 askButcher(){this.#d.slices=Array(15).fill(4);this.#d.butcher=true}
 amount(key){return this.#d.sauce[key]||0}
 adjust(key,n){
  const row=JEYUK.sauce.find(x=>x.key===key)
  this.#d.sauce[key]=jClamp(this.amount(key)+row.step*n,0,row.step*8)
 }
 useSauce(o){this.#d.sauce={...o}}
 get mean(){const a=this.#d.slices;return a.length?a.reduce((x,y)=>x+y,0)/a.length:4}
 // 두꺼운 쪽 조각. 덜 익는지는 평균이 아니라 이 조각이 정한다.
 get thick(){const a=this.slices.sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)*.86)]:4}
 get thin(){const a=this.slices.sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)*.14)]:4}
 total(prop){return JEYUK.sauce.reduce((n,x)=>n+(x[prop]||0)*this.amount(x.key),0)}
 get hasSauce(){return this.total('salt')+this.total('heat')+this.total('sugar')>0}
 get costPerPortion(){return Math.round(this.cut.price+(this.butcher?1:0)+this.total('cost'))}
}

// 웍 안에서 일어나는 일
class JeyukPan{
 #s;#prep
 constructor(prep,qty=1,saved=null){
  this.#prep=prep
  this.#s=saved||{qty,T:22,flame:0,oil:0,water:0,clock:0,still:0,burn:0,smoke:0,aroma:0,tosses:0,
   meat:{in:0,d:0,b:0,juice:50,at:0},onion:{in:0,d:0,juice:14},scallion:{in:0,d:0},sauce:{in:0,cook:0},
   extra:{salt:0,sugar:0,heat:0,clean:0,nut:0}}
 }
 toJSON(){return JSON.parse(JSON.stringify(this.#s))}
 get prep(){return this.#prep}
 get look(){return this.#s} // 그리기용 읽기 전용
 get wet(){return jClamp(this.#s.water/18)}
 get load(){return 1+.4*(this.#s.qty-1)}
 setFlame(n){this.#s.flame=n}
 #cool(n){this.#s.T=Math.max(Math.min(this.#s.T,70),this.#s.T-n)}
 addOil(){if(this.#s.oil>=3)return false;this.#s.oil++;return true}
 addWater(){this.#s.water+=18;this.#cool(45);return true}
 addFix(i){
  const x=JEYUK.fix[i];this.#s.water+=x.water||0
  for(const [k,v] of Object.entries(x.add))this.#s.extra[k]+=v
 }
 // 같은 명령(add), 재료마다 다른 동작. 새 재료는 여기에 한 줄만 더한다.
 #enter={
  meat:()=>{
   const s=this.#s;s.meat.at=s.T;this.#cool(58*Math.sqrt(this.load));s.still=0
   if(this.#prep.marinated){s.sauce.in=1;s.water+=this.#prep.total('water')*.72}
   return this.#once(s.meat)
  },
  onion:()=>{this.#cool(24);return this.#once(this.#s.onion)},
  scallion:()=>{this.#cool(8);return this.#once(this.#s.scallion)},
  sauce:()=>{
   const s=this.#s
   if(this.#prep.marinated||!this.#prep.hasSauce)return false
   s.sauce.in+=.5;s.water+=this.#prep.total('water')*.5;this.#cool(16);return true
  }
 }
 #once(part){part.in=1;return true}
 add(kind){return this.#s[kind]?.in<1?this.#enter[kind]():false}
 toss(){
  const s=this.#s;s.still=0;s.tosses++;s.T=Math.max(22,s.T-3)
  const fat=s.oil*.4+this.#prep.cut.fat*jClamp(s.meat.d)
  const flare=s.flame===3&&s.T>190&&s.water<14&&fat>.35&&s.meat.in>0
  if(flare)s.smoke=Math.min(.6,s.smoke+.11)
  return flare
 }
 step(dt){
  const s=this.#s,f=JEYUK.flame[s.flame],load=this.load,wet=this.wet
  s.clock+=dt
  const goal=Math.min(f.t,f.t+(108-f.t)*Math.pow(wet,.7))
  s.T+=(goal-s.T)*(1-Math.exp(-dt/(24*Math.sqrt(load))))
  const boil=jClamp((s.T-78)/27)
  s.water=Math.max(0,s.water-f.p*boil*(.14+.62*wet)/load*dt)
  if(!s.meat.in&&!s.onion.in&&!s.scallion.in&&!s.sauce.in)return
  s.still+=dt
  const rested=jClamp(s.still/15,.25,1)
  if(s.meat.in){
   const m=s.meat
   m.d+=jClamp((s.T-52)/125,0,1.5)*dt/(88*Math.pow(this.#prep.mean/4,1.15))
   const cold=m.at<140?1.6:1
   const out=m.d>.25?Math.min(m.juice,m.juice*.0062*cold*dt*jClamp((s.T-60)/45)):0
   m.juice-=out;s.water+=out
   if(s.T>148&&s.water<12)m.b=Math.min(1.4,m.b+(s.T-143)/100*rested*(this.#prep.marinated?1.35:1)*dt/118)
   const dry=s.oil+this.#prep.cut.fat*jClamp(m.d)*1.3<.6?1.8:1
   if(s.T>185&&s.still>42)s.burn+=(s.T-180)/100*dry*dt/62
  }
  if(s.onion.in){
   s.onion.d+=jClamp((s.T-62)/105,0,1.5)*dt/85
   const out=Math.min(s.onion.juice,s.onion.juice*.007*dt*jClamp(s.onion.d*2));s.onion.juice-=out;s.water+=out
  }
  if(s.scallion.in){
   s.scallion.d+=jClamp((s.T-62)/105,0,1.5)*dt/55
   if(s.oil&&!s.sauce.in&&s.T>115)s.aroma=Math.min(1,s.aroma+dt/45)
  }
  if(s.sauce.in){
   s.sauce.cook+=dt*jClamp((s.T-70)/55,0,1.3)
   if(s.water<7&&s.T>158)s.burn+=(s.T-152)/95*rested*s.sauce.in*(.65+this.#prep.total('sugar')/60)*(this.#prep.marinated?.55:1)*dt/72
  }
 }
 // 지금 이 순간의 맛. 물이 줄면 같은 소금도 더 짜진다.
 taste(){
  const s=this.#s,p=this.#prep,k=s.sauce.in
  const mass=200-(50-s.meat.juice)+(s.onion.in?38:0)+(s.scallion.in?14:0)+s.water+30*k
  const g=name=>p.total(name)*k+(s.extra[name]||0)
  const baseSalt=p.marinated?0:.5 // 밑간
  return {
   salt:(g('salt')+baseSalt)*.94/mass*100,sweet:(g('sugar')+(s.onion.in?2.5*jClamp(s.onion.d):0))/mass*100,
   heat:g('heat')*255/mass,water:s.water,char:jClamp(s.meat.b*.62+s.smoke,0,1.5),
   done:s.meat.d*Math.pow(p.mean/Math.max(p.thick,p.mean),1.15),over:Math.max(0,s.meat.d-2.55-p.cut.tough-p.rest.tender),
   soak:p.rest.soak+jClamp(s.sauce.cook/75)*.5*k-Math.max(0,p.mean-5)*.09,
   pasty:k?jClamp(1-s.sauce.cook/34):0,
   gamey:p.cut.gamey-Math.min(.62,(p.total('clean')*(p.marinated?1:.8)+s.extra.clean)*.21)-Math.min(.25,s.meat.b*.28),
   onion:s.onion.in?s.onion.d:0,burn:s.burn,nut:s.extra.nut,aroma:s.aroma,
   grease:Math.max(0,s.oil*.5+p.cut.fat*jClamp(s.meat.d)-1.55)
  }
 }
}

// 손님의 입. 벗어난 만큼 깎고 이유를 말로 남긴다.
class JeyukCritic{
 static want(i){return JEYUK.wants[i%JEYUK.wants.length]}
 static inspect(pan,want){
  const t=pan.taste(),p=pan.prep,range={...JEYUK.normal,...want.r},out=[]
  const bad=(pen,text,tip)=>{if(pen>=1.5)out.push({pen:Math.round(pen),text,tip})}
  const axis=(v,[lo,hi],scale,max,low,high)=>{
   if(v<lo)bad(Math.min(max,(lo-v)/scale),low[0],low[1]);else if(v>hi)bad(Math.min(max,(v-hi)/scale),high[0],high[1])
  }
  const raw=t.done<1
  if(raw)bad(60,'고기 속에 핏기가 남아 있어요.',p.thick>p.mean*1.35?'두껍게 썰린 조각이 덜 익었어요. 고르게 썰거나 더 볶아요.':'내기 전에 한 점 잘라서 속을 확인해요.')
  axis(t.salt,range.salt,.028,26,['간이 싱거워요.','간장을 조금 더하거나 물기를 더 날려요.'],['너무 짜요.','간장을 줄이거나 물을 조금 부어요. 졸일수록 짜져요.'])
  axis(t.sweet,range.sweet,.24,20,['단맛이 모자라요.','설탕을 조금 더해요.'],['많이 달아요.','설탕이나 맛술을 줄여요. 고추장에도 단맛이 있어요.'])
  axis(t.heat,range.heat,.03,26,['맵지가 않아요.','고춧가루를 더해요.'],['너무 매워요.','고춧가루를 줄이거나 양념장을 반만 넣어요.'])
  axis(t.water,range.water,1.15,20,['양념이 바싹 말랐어요.','물을 조금 붓고 바로 불을 줄여요.'],['국물이 흥건해요. 볶음보다 찜 같아요.','웍을 달군 뒤 고기를 넣고 강불에서 물기를 날려요.'])
  axis(t.char,range.char,.0128,22,[t.char<.06?'볶은 게 아니라 삶은 고기 같아요.':'구운 향이 약해요.','양념 전에 강불에서 고기를 잠깐 가만히 둬요.'],['그을린 맛이 강해요.','조금 더 자주 뒤집어요.'])
  bad(Math.min(34,t.burn*34),'양념 탄 맛이 나요.',p.marinated?'재운 고기는 중불로 볶아요. 마르면 물을 조금 부어요.':'양념장을 넣은 뒤에는 불을 줄이거나 쉬지 않고 뒤집어요.')
  bad(Math.min(22,t.over*20),'고기가 질겨졌어요.','고기가 익으면 오래 끌지 말고 담아요.')
  bad(Math.min(14,(.78-t.soak)*34),'양념이 고기에 안 배고 겉돌아요.',p.mean>5.5?'고기를 얇게 썰면 잘 배요.':'양념을 넣고 조금 더 볶거나 미리 재워요.')
  bad(t.pasty*16,'고추장이 덜 볶여 텁텁해요.','양념장을 넣고 자글자글 끓을 때까지 볶아요.')
  bad(Math.min(18,(t.gamey-.33)*48),'돼지 냄새가 조금 나요.','생강, 마늘, 맛술, 후추로 잡아요.')
  if(p.thin<2)bad(Math.min(9,(2-p.thin)*8),'고기가 얇아서 부스러져요.','3~5mm로 고르게 썰어요.')
  bad(Math.min(12,(p.thick-p.thin-2.2)*2.6),'조각마다 두께가 달라 익은 정도가 제각각이에요.','칼질 박자를 일정하게 맞춰요.')
  if(p.mean>6.2)bad(Math.min(12,(p.mean-6.2)*6),'고기가 두툼해서 먹기 불편해요.','3~5mm로 고르게 썰어요.')
  if(!pan.look.onion.in)bad(6,'양파가 없네요.','양파는 단맛과 식감을 더해요.')
  else if(t.onion<.35)bad(5,'양파가 생으로 씹혀요.','양파를 조금 더 일찍 넣어요.')
  else if(t.onion>2.1)bad(Math.min(8,(t.onion-2.1)*9+2),'양파가 흐물흐물해요.','양파는 고기가 거의 익었을 때 넣어요.')
  if(!pan.look.scallion.in)bad(4,'대파 향이 없어 아쉬워요.','대파는 처음에 기름에 볶거나 마지막에 넣어요.')
  bad(Math.min(9,t.grease*12),'기름이 많아 느끼해요.','삼겹살은 기름을 따로 두르지 않아도 돼요.')
  bad(Math.min(8,Math.max(0,t.nut-2)*4),'참기름 향이 너무 세요.','참기름은 불을 끄고 한 번이면 충분해요.')
  const good=[]
  if(t.char>=.45&&t.char<=range.char[1]&&t.burn<.12)good.push('불향이 은근히 올라와요.')
  if(t.soak>=.95)good.push('양념이 고기 속까지 배었어요.')
  if(t.aroma>.5)good.push('파기름 향이 참 좋아요.')
  if(t.nut>=1&&t.nut<=2)good.push('끝에 참기름 향이 고소해요.')
  if(t.over===0&&!raw&&pan.look.meat.d<2.3)good.push('고기가 촉촉해요.')
  out.sort((a,b)=>b.pen-a.pen)
  const bonus=Math.min(4,good.length)
  const lost=out.reduce((a,x)=>a+x.pen,0)
  const score=raw?Math.min(30,Math.max(10,60-lost)):jClamp(Math.round(98-lost+bonus),10,100)
  return {score,raw,problems:out,good,taste:t,text:out.length&&out[0].pen>4?out[0].text:good.slice(0,2).join(' ')||'집에서 먹던 제육 같아요. 잘 먹었습니다.'}
 }
 // 주방에서 직접 맛본 말. 손님 취향과 비교해 주지 않는다.
 static words(pan){
  const t=pan.taste(),say=(v,a)=>a.find(([n])=>v<n)[1],o=[]
  if(!pan.look.sauce.in)return '아직 양념 맛이 안 나요. 고기 맛뿐이에요.'
  if(t.pasty>.35)o.push('고추장이 날것 같아요')
  o.push(say(t.salt,[[.8,'싱거워요'],[1.22,'간이 심심해요'],[1.75,'간이 맞아요'],[2.1,'짭짤해요'],[99,'짜요']]))
  o.push(say(t.sweet,[[3,'단맛이 거의 없어요'],[6,'살짝 달아요'],[9.5,'달콤해요'],[99,'많이 달아요']]))
  o.push(say(t.heat,[[.4,'하나도 안 매워요'],[1,'순해요'],[2.1,'매콤해요'],[99,'꽤 매워요']]))
  if(t.burn>.2)o.push('탄 맛이 섞였어요')
  if(t.gamey>.42)o.push('고기 냄새가 나요')
  return o.join(' · ')
 }
 static cutOpen(pan){
  const t=pan.taste()
  if(!pan.look.meat.in)return '고기부터 넣어 주세요.'
  return t.done<.45?'겉만 익고 속은 붉어요.':t.done<.85?'속이 아직 분홍빛이에요.':t.done<1?'거의 다 됐어요. 두꺼운 조각 가운데만 살짝 분홍빛이에요.':t.over>0?'다 익었는데 결이 뻣뻣해졌어요.':'속까지 익었어요. 육즙이 맑아요.'
 }
}
