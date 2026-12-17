// Compact service view. Keep heat, mixing and plating within thumb reach.
function riceOil(){
 if(!s.order.items[0].state)oilPair()
 else oil()
}
function orderCard(){
 pause()
 let k=s.invite.k
 modal('<div class="kicker">특별 주문　/　'+(k+1)+'장</div><h2>'+dishTypes[k]+'</h2><p>“'+letters[k].ask+'”</p><div class="ticket">'+letters[k].hint+'</div><p>기본 간을 맞추고 78점 이상으로 완성하세요. 약불로 익힘 95% 전후가 가장 좋아요.</p>')
}
function exitLetter(){
 pause();modal('<h2>가게로 돌아갈까요?</h2><p>이번 그릇은 내려놓고 다음에 다시 도전할 수 있어요.</p>'+btn('가게로 돌아가기','backFromLetter()','wide go'))
}
function updateCues(f){
 let o=s.order
 const seasoning=document.querySelector('.pass .pale')
 if(seasoning)seasoning.textContent=sauceName()+(o.sampled?' ✓':'')
 let cue=$('cue')
 if(cue)cue.textContent=s.invite?lessonCue():f.least>=.94?'완성 구간':o.heat&&o.still>2?'한 번 섞기':''
 if(guest().id===1){
  const b=document.querySelector('[onclick="riceOil()"]')
  if(b)b.textContent=o.items[0].state?'기름':'파기름'
 }
 if(f.least>=.94&&!o.chimed&&o.heat){
  o.chimed=true;ping(6);buzz(18)
 }
 if(pan?.classList)pan.classList.toggle('lit',Boolean(o.heat))
}
function buzz(ms){
 if(s.haptic&&!training&&typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(ms)}catch{}
}
let frying=null,noiseBuffer=null
function crackle(volume=0,duration=0){
 if(!s?.sound||!audio||audio.state!=='running')return
 try{
  if(!noiseBuffer){
   noiseBuffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
   const buf=noiseBuffer.getChannelData(0)
   let prev=0,snap=0
   for(let n=0;n<buf.length;n++){
    let v=Math.random()-.5;if(Math.random()<.003)snap=.75
    buf[n]=(v-prev)*(.18+snap);prev=v;snap*=.88
   }
  }
  if(!duration&&frying){
   frying.gain.setTargetAtTime(volume,audio.currentTime,.05);return
  }
  if(!volume)return
  let a=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
  a.buffer=noiseBuffer;a.loop=!duration;filter.type='lowpass';filter.frequency.value=duration?1350:4600
  a.connect(filter);filter.connect(gain);gain.connect(audio.destination)
  gain.gain.value=volume;a.start()
  if(duration){gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);a.stop(audio.currentTime+duration)}
  else frying=gain
 }catch{}
}
function kitchenSound(){
 if(frying&&(!pan||!s.sound||!s.order?.heat||cold())){
  frying.gain.setTargetAtTime(0,audio.currentTime,.03);return
 }
 if(pan&&s.order?.heat&&!cold())crackle(.055+s.order.heat*.065)
}
function castFlame(ctx,cx,cy,t,h){
 ctx.save()
 ctx.globalCompositeOperation='lighter'
 const glow=ctx.createRadialGradient(cx,cy,57,cx,cy,157)
 glow.addColorStop(0,'rgba(20,40,90,0)');glow.addColorStop(.7,h>1?'#e675294d':'#2382ce40');glow.addColorStop(1,'#0000')
 ctx.fillStyle=glow;ctx.fillRect(cx-170,cy-140,340,280)
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24, r=128+h*6+Math.sin(t*.03+i)*2
  let x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.55
  const len=9+h*6+4*Math.sin(t/63+i*19)
  ctx.fillStyle=h>1?'#fb6821bc':'#348ef8db'
  ctx.beginPath();ctx.moveTo(x-5,y);ctx.quadraticCurveTo(x,y-len*.28,x+Math.cos(a)*9,y-len);ctx.quadraticCurveTo(x+9,y+6,x-5,y);ctx.fill()
  ctx.fillStyle='#72b9ff';ctx.beginPath();ctx.ellipse(x,y,3,4,0,0,Math.PI*2);ctx.fill()
 }
 ctx.restore()
}
// Render simulation at a stable refresh rate even on high-Hz touchscreens.
function panStep(v,dt){
 let x=v.x,y=v.y
 v.vx??=0;v.vy??=0
 let steps=Math.max(1,Math.ceil(dt/.012)),d=dt/steps
 for(let i=0;i<steps;i++){
  v.vx+=((v.tx-v.x)*410-v.vx*31)*d
  v.vy+=((v.ty-v.y)*410-v.vy*31)*d
  v.x+=v.vx*d;v.y+=v.vy*d
 }
 return [v.x-x,v.y-y]
}
function handleKeys(e){
 if(!pan||$('pop').open||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.matches?.('input,select,textarea'))return
 const fn={Space:()=>training?tryFlip():primaryAction(),Digit0:()=>power(0),Digit1:()=>power(1),Digit2:()=>power(2),KeyA:batch,KeyF:fold,KeyS:spices,Enter:plate,Escape:pause}[e.code]
 if(!fn||training&&e.code!=='Space'||e.target?.matches?.('button:focus-visible')&&['Space','Enter'].includes(e.code))return
 e.preventDefault();fn()
}
document.addEventListener('keydown',handleKeys)


function sideBowls(o){
 const positions=['leftBottom','rightTop','leftTop','rightBottom']
 let html=o.items.slice(0,4).map((x,i)=>'<button class="side '+positions[i]+'" id="side'+i+'" aria-label="'+stockNames[x.g]+' 그릇" onclick="put('+i+')">'+food(x.g,44)+'</button>').join('')
 if(o.method<2&&!onToast()&&o.items.length<4)html+='<button class="side rightBottom" id="oilBowl" aria-label="기름 그릇" onclick="oil()"><span class="oilPool"></span></button>'
 return html
}
