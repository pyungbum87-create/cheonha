// After-hours story orders use their own ingredients and leave the day ledger intact.
const letters=[
 {by:0,learn:3,level:0,title:'맨 처음 그 자리',ask:'첫날 만들어 주신 그 맛, 한 번만 더 먹고 싶어요. 오늘도 제 자리는 여기죠?',hint:'한꺼번에 넣고 약불에서 가끔 뒤집어요. 비비기는 생략해요.',reply:'그날 사실 저도 첫 출근이었어요. 사장님이 긴장하신 걸 보고 저도 따라 웃었죠.'},
 {by:1,learn:6,level:0,title:'막차를 기다리며',ask:'부두에서 여기까지 걸어오면 저 멀리서부터 파 볶는 냄새가 나요. 그 향을 듬뿍 담아 주세요.',hint:'파기름을 누르고 약불로 파 향 65%까지 볶은 뒤 밥과 달걀을 넣어요.',reply:'포장 봉지를 열 때마다 이 골목이 생각나겠네요. 이젠 냄새만 맡아도 길을 찾겠어요.'},
 {by:3,learn:9,level:1,title:'가게에 불을 켠 날',ask:'새 간판이 참 환하네요. 축하하는 날이니까 밥알도 전부 금빛으로 물들여 줄래요?',hint:'전부 넣고 불을 켜기 전에 두 번 비벼요. 코팅이 60%를 넘으면 약불로 익혀요.',reply:'아까 지나가던 아이가 유리창에 코를 붙이더라고요. 내일은 딸이랑 같이 올게요.'},
 {by:0,learn:12,level:1,title:'남겨 둔 한 숟갈',ask:'오늘은 제가 두 그릇 살게요. 바닥에 누룽지가 살짝 생기도록요. 한 그릇은 사장님 거예요.',hint:'약불로 뒤집으며 익힘 60%까지 익혀요. 강불로 바꾸고 뒤집지 말고 누룽지 65%에 꺼요.',reply:'첫날부터 궁금했어요. 그렇게 맛있는 볶음밥을 사장님은 왜 매번 서서 드세요? 오늘은 같이 앉아요.'}
]
function storyData(){
 s.seals??=[0,0,0,0]
 s.haptic??=true
 s.best??=Array(8).fill(0)
 s.invite??=null
}
const signed=()=>s.seals.filter(x=>x>0).length
const lockText=k=>k>signed()?'앞 편지를 먼저 완성하세요':s.learn<letters[k].learn?'직접 조리 '+(letters[k].learn-s.learn)+'회 더':s.level<letters[k].level?'사업에서 동네 가게 열기':''
const stamped=()=>'<div class="seals">'+s.seals.map((v,i)=>'<i class="'+(v?'sealed':'')+'">'+(v?'★':i+1)+'</i>').join('')+'</div>'
function mailStrip(){
 const i=signed(),lock=i<4?lockText(i):''
 return '<button class="mail" onclick="mailbox()"><span><small>골목의 편지　'+i+' / 4'+(i===4?' · 완결':lock?'':' · 도전 가능')+'</small><b>'+(i===4?'다시 보는 마지막 저녁':lock||letters[i].title)+'</b></span>'+stamped()+'<span aria-hidden="true">›</span></button>'
}
function mailbox(){
 let canPlay=['buy','end'].includes(s.phase)
 modal('<div class="kicker">골목상점　/　특별 주문</div><h2>골목의 편지</h2><p>부탁받은 볶음밥을 78점 이상으로 내면 도장을 받아요. 전용 재료를 쓰고, 돈과 재고는 그대로예요.</p>'+
 (s.ending?btn('마지막 저녁 다시 보기','finale()','wide go'):'')+(!canPlay?'<p>장보기나 마감 때 도전할 수 있어요.</p>':'')+
 letters.map((l,i)=>'<div class="letter"><div class="line">'+face(l.by,s.seals[i]?3:0,44)+'<div class="grow"><small>'+(i+1)+'장 · '+people[l.by]+'  '+(s.seals[i]?'★ '+s.seals[i]+'점':'')+'</small><h3>'+l.title+'</h3></div></div>'+(lockText(i)?'<p>'+lockText(i)+'</p>':'<p>“'+l.ask+'”</p><b>'+dishTypes[i]+'</b><small>'+l.hint+'</small>'+btn(s.seals[i]?'다시 도전':'웍 잡기','startLetter('+i+')','wide '+(s.seals[i]?'pale':'go'),!canPlay))+'</div>').join(''))
}
function startLetter(k){
 if(!letters[k]||lockText(k)||!['buy','end'].includes(s.phase)||s.invite)return
 hide()
 s.invite={k,from:s.phase,tab}
 s.customers.unshift({id:1,f:letters[k].by,qty:1,pref:0,taste:0,asked:true})
 tab=0;s.phase='line';begin(0)
}
function backFromLetter(){
 const context=s.invite
 if(!context)return
 hide();clearPan();s.customers.shift();s.order=null;s.invite=null;s.phase=context.from;tab=context.tab;draw(true)
}
function retryLetter(){
 if(!s.invite)return
 hide();clearPan();s.phase='line';begin(0)
}
function letterResult(f){
 const k=s.invite.k,l=letters[k],ok=f.style===k&&f.score>=78
 if(ok){
  s.seals[k]=Math.max(s.seals[k],f.score)
  if(signed()===4&&!s.ending)s.ending={day:s.day,name:s.shop,meals:s.learn}
  save();ping(7)
 }
 modal('<div class="kicker">'+(k+1)+'장　 /　'+l.title+'</div><div class="letterPlate">'+ricePic(f.style)+face(l.by,ok?3:1,68)+'</div><h2>'+(ok?'도장을 받았어요':'한 번 더 해 볼까요?')+'</h2><p>'+f.name+' · '+f.score+'점</p><div class="ticket">'+(ok?'“'+l.reply+'”':f.style!==k?dishTypes[k]+' 주문이에요. '+l.hint:f.note+' 78점 이상이면 성공이에요.')+'</div>'+stamped()+
 (ok?(k===3?btn('마지막 이야기 보기','backFromLetter();finale()','wide go'):btn('다음 편지 확인','backFromLetter();mailbox()','wide go')):btn('새 재료로 다시 도전','retryLetter()','wide go'))+btn('가게로 돌아가기','backFromLetter()','wide'),true)
}
function finale(){
 if(!s.ending)return
 const a=s.ending
 modal('<article class="ending">'+scene(2)+'<div class="medal" role="img" aria-label="골목의 별"></div><div class="kicker">마지막 장　 /　'+a.day+'일째 저녁</div><h2>의자를 하나 더 꺼냈다</h2><p>지은 씨가 물 두 잔을 따라 놓았다. 나는 불을 끄고, 앞치마를 풀고, 처음으로 손님 쪽에 앉았다.</p><p>“여기 앉으니까 바다가 보이네요.”</p><p>맨날 등을 지고 서 있던 바다였다. 두 사람은 누룽지까지 싹 긁어 먹었다. 가게 유리창에 저녁 불빛이 번졌다.</p><b>'+esc(a.name)+' · 골목의 별</b><small>첫 완결까지 직접 만든 주문 '+a.meals+'건　·　최고 기록 '+sum(s.seals)+' / 400</small>'+btn('가게로 돌아가기','hide()','wide go')+'</article>',true)
}
function businessEnd(){
 modal(scene(7)+'<h2>열 번째 문을 열고</h2><p>열 군데 가게, 여덟 가지 이름을 붙인 메뉴. 오늘은 모든 지점에서 같은 쪽지를 받았다.</p><div class="ticket">“첫날 볶음밥 비법 좀 알려 주세요.”</div><p>답장에는 레시피와 함께 한 줄을 더 썼다. <b>따뜻할 때, 꼭 같이 앉아서 드세요.</b></p>'+btn('계속 운영하기','hide()','wide go'),true)
}
function businessMilestone(){
 if(s.level===5&&s.branches.length===10&&Object.keys(s.brands).length>=8&&!s.empire){s.empire=s.day;save();businessEnd()}
}
function baseSeason(){
 chooseStyle(0)
}
function oilPair(){
 if(guest().id!==1)return
 if(!s.order.oil)oil()
 const i=s.order.items.findIndex(x=>x.g===9)
 if(i!==-1&&s.order.items[i].state!==1)put(i)
}
function lessonCue(){
 let o=s.order,k=s.invite?.k
 if(k==null)return ''
 let progress=[o.even,o.aroma,o.coat,o.crust][k],goal=[.46,.65,.6,.65][k]
 let title=['섞임','파 향','코팅','누룽지'][k]
 return title+' '+Math.round(progress*100)+'%'+(progress>=goal?' ✓':' · 목표 '+Math.round(goal*100)+'%')
}
function chefNote(f){
 let o=s.order,k=s.invite?.k,missing=o.items.filter(x=>!x.state),hot=o.heat>0
 if(o.burn>.65)return '탄 향이 올라와요. 멈추고 맛을 보세요.'
 if(k===1&&o.aroma<.65)return o.items[0].state===1?'밥을 한 번 눌러 덜어 두고 파를 볶아요.':!o.oil||o.items[2].state!==1?'파기름으로 기름과 대파만 넣어요.':hot?'파 향이 65%가 되면 나머지를 넣어요.':'약불로 대파의 향을 내세요.'
 if(k===1&&o.aroma>=.65&&o.items[0].state!==1)return '파 향이 났어요. 전부 넣기를 눌러 밥과 달걀을 넣어요.'
 if(missing.length)return !active().length?'재료를 탭하거나 끌어 넣으세요.':(k===1?'파 향 완성! ':'')+missing.map(v=>stockNames[v.g]).join(' · ')+'도 넣어 주세요.'
 if(!active().length)return '모두 덜어 뒀어요. 다시 넣거나 접시에 담으세요.'
 if(k===2&&o.coat<.6)return o.items[1].v>=2.8?'달걀이 이미 익었어요. 다시 만들고 가열 전에 비벼요.':'불을 켜기 전에 두 번 비벼 코팅 60%를 만들어요.'
 if(k===3&&f.least>=.58&&o.crust<.65)return '강불로 바꾸고 누룽지 65%까지 뒤집지 않아요.'
 if(k===3&&o.crust>=.65&&f.least>=.55)return '누룽지가 생겼어요! 불을 끄고 간을 봐요.'
 if(f.least>=.94)return hot?'이제 멈추고 간을 확인하세요.':o.sampled?'맛이 맞으면 접시에 담아 주세요.':'양념을 넣고 손님 취향에 맞게 조절해 보세요.'
 if(o.still>2.3&&hot&&!cold())return '바닥이 눌기 시작해요. 지금 한 번 뒤집으세요.'
 if(!hot)return cold()?'속도를 고르고 중간중간 섞어요.':'약불로 익히고 손잡이를 밀었다 당겨요.'
 if(cold())return '원하는 질감에 맞춰 속도를 조절해요.'
 return o.even<.65?'좌우로 흔들거나 밀었다가 당겨 보세요.':'골고루 섞였어요. 익힘 95%를 노려 보세요.'
}
