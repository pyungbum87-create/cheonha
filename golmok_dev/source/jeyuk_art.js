// V17 제육볶음 그림. 고기 조각은 익힘·양념·그을림 단계마다 한 번만 그려 두고 다시 쓴다.
const mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*jClamp(t)),rgb=(c,a=1)=>'rgba('+c.map(v=>Math.round(v)).join(',')+','+a+')'
const jSeed=n=>{let x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x)}

class MeatSprites{
 #cache=new Map()
 static SIZE=64
 get(variant,done,sauce,char,fat){
  const q=[variant,Math.round(jClamp(done/1.4)*8),Math.round(jClamp(sauce)*5),Math.round(jClamp(char/1.3)*6)],id=q.join('_')+'_'+fat
  if(!this.#cache.has(id))this.#cache.set(id,this.#draw(q[0],q[1]/8*1.4,q[2]/5,q[3]/6*1.3,fat))
  return this.#cache.get(id)
 }
 #outline(c,v,shrink){
  const n=13;c.beginPath()
  const pts=[]
  for(let i=0;i<n;i++){
   const a=i/n*Math.PI*2,w=27*(1-shrink*.16)*(1+.16*(jSeed(v*17+i)-.5)+.07*Math.sin(a*5+v)*(1+shrink)),h=15.5*(1-shrink*.1)*(1+.36*(jSeed(v*29+i)-.5))
   pts.push([Math.cos(a)*w,Math.sin(a)*h+Math.cos(a*1.1+v)*4*(1+shrink)])
  }
  for(let i=0;i<=n;i++){const p=pts[i%n],q=pts[(i+1)%n],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;i?c.quadraticCurveTo(p[0],p[1],mx,my):c.moveTo(mx,my)}
  c.closePath()
 }
 #draw(v,done,sauce,char,fat){
  const S=MeatSprites.SIZE,el=document.createElement('canvas');el.width=el.height=S*3
  const c=el.getContext('2d');c.scale(3,3);c.translate(S/2,S/2)
  const shrink=jClamp(done),raw=fat>.8?[234,138,140]:fat>.4?[222,112,118]:[206,88,98],grey=[190,146,120],brown=[134,74,40]
  let lean=mix3(mix3(raw,grey,done/.85),brown,(done-.8)*.45+char*.55),edge=mix3(lean,[70,30,16],.45)
  lean=mix3(lean,[196,48,18],sauce*.72);edge=mix3(edge,[112,18,6],sauce*.7)
  c.save();c.translate(0,1.8);this.#outline(c,v,shrink);c.fillStyle=rgb(edge);c.fill();c.restore()
  this.#outline(c,v,shrink);c.save();c.clip()
  const g=c.createLinearGradient(-16,-17,12,18)
  g.addColorStop(0,rgb(mix3(lean,[255,226,196],.24)));g.addColorStop(.55,rgb(lean));g.addColorStop(1,rgb(mix3(lean,edge,.55)));c.fillStyle=g;c.fillRect(-32,-32,64,64)
  // 결
  for(let i=0;i<15;i++){c.beginPath();const y=-18+i*2.6;c.moveTo(-30,y+jSeed(i+v)*3);c.bezierCurveTo(-10,y-3,9,y+4,30,y+jSeed(i*3+v)*3);c.strokeStyle=rgb(i%2?mix3(lean,[255,230,205],.35):edge,.22);c.lineWidth=.8;c.stroke()}
  // 기름띠
  const fatC=mix3(mix3(mix3([255,238,228],[240,212,160],done),[196,124,62],char*.75),[222,92,36],sauce*.5)
  const streak=(x0,y0,x1,y1,w,k)=>{
   const px=(x0+x1)/2+(jSeed(k)-.5)*16,py=(y0+y1)/2+(jSeed(k+1)-.5)*13
   for(const [ww,cc] of [[w+1.1,rgb(edge,.22)],[w,rgb(fatC,.94)],[w*.3,'rgba(255,255,255,.3)']]){c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(px,py,x1,y1);c.lineWidth=ww;c.lineCap='round';c.strokeStyle=cc;c.stroke()}
  }
  if(fat>.8){ // 삼겹: 살과 기름이 층층이
   for(const [y,w] of [[-12,6.5],[-1,5.2],[10,3.6]])streak(-33,y+jSeed(v+y+20)*5-2,33,y+jSeed(v*3+y+20)*5-2,w*(1-done*.18),v*7+y+30)
  }else if(fat>.4){ // 목살: 한쪽 기름띠와 사이사이 갈라진 마블링
   const side=v%2?-1:1;streak(-30,side*13,24,side*14,4.4,v*5)
   for(let i=0;i<4;i++){const x=-19+i*11+jSeed(v*9+i)*6;streak(x,-side*(10-jSeed(v+i)*9),x+8*(jSeed(v*4+i)-.3),side*9*jSeed(v*2+i),1.1+jSeed(i+v*8)*1.7,v*13+i)}
  }else{ // 앞다리: 살이 많고 가는 힘줄
   const side=v%2?-1:1;streak(-25,side*14.5,10,side*15.5,3.2,v*5)
   for(let i=0;i<2;i++){const x=-14+i*20+jSeed(v*9+i)*8;streak(x,-9+jSeed(v+i)*7,x+12,4+jSeed(v*2+i)*6,.9,v*13+i)}
  }
  // 그을림은 가장자리와 튀어나온 곳부터
  if(char>.1)for(let i=0;i<26;i++){
   const a=jSeed(i*7+v)*6.28,r=.45+jSeed(i*3+v)*.6,x=Math.cos(a)*26*r,y=Math.sin(a)*15*r
   c.beginPath();c.ellipse(x,y,1.6+jSeed(i)*4.5*char,1+jSeed(i+4)*2.6*char,a,0,7);c.fillStyle=rgb(char>.95?[42,20,12]:[92,40,16],Math.min(.6,char*.5)*r);c.fill()
  }
  if(sauce>.1){ // 고춧가루 알갱이와 윤기
   for(let i=0;i<20*sauce;i++){c.beginPath();c.arc(jSeed(i+v*9)*54-27,jSeed(i*2+v*9)*32-16,.65,0,7);c.fillStyle=i%3?'rgba(120,12,2,.75)':'rgba(255,140,50,.7)';c.fill()}
  }
  const wet=.16+sauce*.42
  for(let i=0;i<4;i++){c.beginPath();c.ellipse(jSeed(v*11+i)*38-20,jSeed(v*13+i)*17-12,5-i*.8,1.3,-.25+jSeed(i+v)*.5,0,7);c.fillStyle='rgba(255,247,230,'+wet+')';c.fill()}
  c.restore()
  c.lineWidth=.7;this.#outline(c,v,shrink);c.strokeStyle=rgb(mix3(edge,[40,12,6],.4),.55);c.stroke()
  return el
 }
}

// 웍 안의 조각. 같은 paint 명령에 재료마다 다르게 그린다.
class WokPiece{
 constructor(b){Object.assign(this,b)}
 get gap(){return 12}
 get shadow(){return [8,5]}
 get layer(){return 1}
 red(s){return jClamp(s.sauce.in*jClamp(s.sauce.cook/26))}
 paint(c,view){}
}
class MeatPiece extends WokPiece{
 get gap(){return 24}
 get shadow(){return [22,12]}
 get layer(){return 0}
 paint(c,{s,prep,cook,sprites}){
  const th=.82+jClamp(prep.mean/10,0,.5),S=MeatSprites.SIZE,burn=Math.min(.6,s.burn*.6)
  c.scale(th,th);c.drawImage(sprites.get(this.v,s.meat.d*(.85+this.k*.18),cook,s.meat.b*(this.k+.05)+burn,prep.cut.fat),-S/2,-S/2,S,S)
 }
}
class OnionPiece extends WokPiece{
 paint(c,{s}){
  const red=this.red(s)
  const d=jClamp(s.onion.d/1.3),col=mix3(mix3([252,247,232],[242,214,140],d),[222,104,44],red*.62)
   c.lineCap='round'
   for(const [w,cc] of [[6.4,rgb(mix3(col,[90,40,14],.5),.75)],[4.8,rgb(col,1-d*.16)],[1.3,'rgba(255,255,255,.55)']]){c.beginPath();c.arc(0,8+d*3,14,-2.5-d*.15,-.62);c.lineWidth=w;c.strokeStyle=cc;c.stroke()}
 }
}
class ScallionPiece extends WokPiece{
 get layer(){return 2}
 paint(c,{s}){
  const red=this.red(s),b=this
   const d=jClamp(s.scallion.d/1.5),pale=b.v%3===0,col=mix3(mix3(pale?[232,240,190]:[86,158,62],[120,128,48],d),[150,60,20],red*.3)
   for(const [w,cc] of [[5.2,rgb(mix3(col,[20,50,10],.5),.8)],[3.4,rgb(col)],[1,rgb(mix3(col,[255,255,220],.6),.8)]]){c.beginPath();c.ellipse(0,0,7,4.6,.3,0,6.3);c.lineWidth=w*.74;c.strokeStyle=cc;c.stroke()}
 }
}
const WOK_PIECES={ // 1인분 개수 + 인분마다 늘어나는 개수
 meat:{make:MeatPiece,count:19,more:6},onion:{make:OnionPiece,count:15,more:6},scallion:{make:ScallionPiece,count:16,more:7}
}
// 튀는 방울과 김. 같은 draw 명령
class Droplet{
 constructor(o){Object.assign(this,{t:0,life:.55},o)}
 draw(c,cx,cy,dt){this.vy+=330*dt;c.beginPath();c.arc(cx+this.x,cy+this.y,this.r,0,7);c.fillStyle=this.color;c.fill()}
}
class Puff extends Droplet{
 draw(c,cx,cy){
  const k=this.t/this.life,r=this.r*(1+k*2.1),a=this.thick*Math.sin(k*Math.PI),x=cx+this.x,y=cy+this.y,g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,rgb(this.tint,a));g.addColorStop(1,rgb(this.tint,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()
 }
}
const STEAM={thick:.2,tint:[255,255,255]},SMOKE={thick:.3,tint:[120,112,108]}

class WokPainter{
 #ctx;#pan;#sprites;#img;#bits=[];#fx=[];#v={x:0,y:0,vx:0,vy:0,tx:0,ty:0};#flare=0;#toss=0
 static W=390;static H=318;static R=139
 constructor(canvas,pan,img,sprites){
  this.#ctx=canvas.getContext('2d');this.#pan=pan;this.#img=img;this.#sprites=sprites
  for(const k of ['meat','onion','scallion'])if(pan.look[k].in)this.drop(k,true)
 }
 get moving(){return this.#v}
 drop(kind,quiet=false){
  const q=this.#pan.look.qty,def=WOK_PIECES[kind],n=def.count+q*def.more
  for(let i=0;i<n;i++){
   const a=i*2.4+jSeed(i)*1.2,r=Math.sqrt((i+.5)/n)*88
   this.#bits.push(new def.make({v:i%7,x:Math.cos(a)*r,y:Math.sin(a)*r,z:quiet?0:60+jSeed(i+3)*90,vx:0,vy:0,vz:0,a:jSeed(i*5)*6.28,va:0,k:.82+jSeed(i*9)*.36,face:jSeed(i+2)>.5?1:-1}))
  }
 }
 enter(kind){WOK_PIECES[kind]?this.drop(kind):this.splash('rgba(206,50,16,.9)',26)}
 splash(color,n=16){for(let i=0;i<n;i++)this.#fx.push(new Droplet({color,x:(Math.random()-.5)*90,y:(Math.random()-.5)*60,vx:(Math.random()-.5)*130,vy:-70-Math.random()*80,r:1.5+Math.random()*2.5}))}
 toss(flare){
  this.#toss=1
  for(const b of this.#bits){b.vz=150+Math.random()*150;b.vx+=-b.x*.6+(Math.random()-.5)*150;b.vy+=-b.y*.75+(Math.random()-.5)*130;b.va=(Math.random()-.5)*13}
  if(flare){this.#flare=1}
 }
 push(dx,dy){this.#v.tx=jClamp(dx,-34,34);this.#v.ty=jClamp(dy,-26,26)}
 #physics(dt){
  const v=this.#v,ox=v.x,oy=v.y
  v.vx+=((v.tx-v.x)*320-v.vx*27)*dt;v.vy+=((v.ty-v.y)*320-v.vy*27)*dt;v.x+=v.vx*dt;v.y+=v.vy*dt
  const dx=v.x-ox,dy=v.y-oy,bits=this.#bits
  for(const b of bits){
   b.vz-=720*dt;b.z+=b.vz*dt
   if(b.z<=0){if(b.vz<-120)b.face*=-1;b.z=0;b.vz=0;const f=Math.exp(-dt*7);b.vx*=f;b.vy*=f;b.va*=f
    b.x-=dx*.85;b.y-=dy*.85
    const r=Math.hypot(b.x,b.y);if(r>70){b.vx-=b.x/r*(r-70)*7*dt*10/4;b.vy-=b.y/r*(r-70)*7*dt*10/4}}
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.va*dt
   const r=Math.hypot(b.x,b.y),M=108;if(r>M){b.x*=M/r;b.y*=M/r;b.vx*=-.3;b.vy*=-.3}
  }
  for(let i=0;i<bits.length;i++)for(let j=i+1;j<bits.length;j++){
   const a=bits[i],b=bits[j];if(a.z>4||b.z>4)continue
   const x=a.x-b.x,y=a.y-b.y,need=a.constructor===b.constructor?a.gap:9,d=x*x+y*y
   if(d<need*need&&d>.01){const l=Math.sqrt(d),f=(need-l)*.09/l;a.x+=x*f;a.y+=y*f;b.x-=x*f;b.y-=y*f}
  }
  this.#toss=Math.max(0,this.#toss-dt*2.6);this.#flare=Math.max(0,this.#flare-dt*1.5)
 }
 #flames(c,cx,cy,t){
  const f=this.#pan.look.flame;if(!f)return
  const R=WokPainter.R,n=72
  c.save();c.globalCompositeOperation='lighter'
  for(let i=0;i<n;i++){
   const a=i/n*Math.PI*2,len=(6+f*5.2)*(.86+.17*Math.sin(t*.013+i*1.9)+.12*Math.sin(t*.031+i*3.1)),x=cx+Math.cos(a)*(R-2),y=cy+Math.sin(a)*(R-2)
   c.save();c.translate(x,y);c.rotate(a+Math.PI/2)
   const g=c.createLinearGradient(0,0,0,-len);g.addColorStop(0,'rgba(60,130,255,.9)');g.addColorStop(.5,'rgba(70,165,255,.65)');g.addColorStop(1,f===3?'rgba(255,150,40,.55)':'rgba(90,190,255,0)')
   c.fillStyle=g;c.beginPath();c.moveTo(-6.5,4);c.bezierCurveTo(-8,-len*.45,-2.5,-len*.62,0,-len);c.bezierCurveTo(2.5,-len*.62,8,-len*.45,6.5,4);c.fill();c.restore()
  }
  c.restore()
 }
 #liquid(c,t){
  const s=this.#pan.look,w=s.water,k=jClamp(s.sauce.in),boil=jClamp((s.T-80)/25)
  if(s.oil&&w<20)for(let i=0;i<7+s.oil*5;i++){const a=i*2.4+Math.sin(t/1900+i)*.2,r=14+jSeed(i+40)*82;c.beginPath();c.ellipse(Math.cos(a)*r,Math.sin(a)*r,7+jSeed(i)*13,4+jSeed(i+1)*8,a,0,7);c.fillStyle='rgba(255,205,96,.17)';c.fill();c.lineWidth=.8;c.strokeStyle='rgba(255,240,190,.28)';c.stroke()}
  if(w>1||k){
   const r=36+Math.min(78,Math.sqrt(Math.max(w,k*7))*13),thick=jClamp((w+k*9)/22,.25,.95)
   const col=mix3([176,138,96],mix3([206,58,20],[120,24,8],s.burn*1.2+jClamp((12-w)/20)),k)
   c.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.283,rr=r*(1+.06*Math.sin(a*5+1)+.05*Math.sin(a*3+t/1400));c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}c.closePath()
   const g=c.createRadialGradient(-18,-24,4,0,0,r);g.addColorStop(0,rgb(mix3(col,[255,170,90],.26),thick));g.addColorStop(.8,rgb(col,thick*.92));g.addColorStop(1,rgb(mix3(col,[60,14,4],.4),thick*.5));c.fillStyle=g;c.fill()
   c.lineWidth=1.4;c.strokeStyle='rgba(255,190,120,'+.28*thick+')';c.stroke()
   const n=Math.round(boil*(12+Math.min(34,w*1.6))*(s.flame?1:.15))
   for(let i=0;i<n;i++){const p=(t/(480+jSeed(i)*420)+jSeed(i*7))%1,a=jSeed(i*3+Math.floor(t/900+jSeed(i)))*6.28,rr=Math.sqrt(jSeed(i*11))*r*.94;c.beginPath();c.arc(Math.cos(a)*rr,Math.sin(a)*rr,1+p*4.6,0,7);c.strokeStyle='rgba(255,222,180,'+(1-p)*.65+')';c.lineWidth=1;c.stroke()}
  }
  if(s.burn>.08)for(let i=0;i<36;i++){const a=jSeed(i+70)*6.28,r=Math.sqrt(jSeed(i+90))*76;c.beginPath();c.ellipse(Math.cos(a)*r,Math.sin(a)*r,3+jSeed(i)*11,2+jSeed(i+5)*6,a,0,7);c.fillStyle='rgba(22,9,5,'+Math.min(.55,s.burn*.5)+')';c.fill()}
 }
 #pieces(c){
  const s=this.#pan.look,p=this.#pan.prep
  this.#bits.sort((a,b)=>(a.z>6)-(b.z>6)||a.layer-b.layer||a.k-b.k)
  const cook=s.sauce.in*(p.marinated?jClamp(.55+s.sauce.cook/60):jClamp(.25+s.sauce.cook/40))
  const view={s,prep:p,cook,sprites:this.#sprites}
  for(const b of this.#bits){
   const [rx,ry]=b.shadow,up=b.z*.42,sc=(1+b.z/330)*b.k
   c.save();c.translate(b.x+b.z*.1,b.y+b.z*.16+3);c.rotate(b.a);c.fillStyle='rgba(10,4,2,'+(b.z>4?.18:.36)+')';c.beginPath();c.ellipse(0,0,rx*b.k,ry*b.k,0,0,7);c.fill();c.restore()
   c.save();c.translate(b.x,b.y-up);c.rotate(b.a);c.scale(sc,sc*b.face)
   b.paint(c,view)
   c.restore()
  }
  if(s.extra.nut)for(let i=0;i<34;i++){const b=this.#bits[i*5%Math.max(1,this.#bits.length)];if(!b)break;c.save();c.translate(b.x+jSeed(i)*20-10,b.y-b.z*.42+jSeed(i+9)*14-7);c.rotate(i);c.beginPath();c.ellipse(0,0,2,1.15,0,0,7);c.fillStyle='#fbe7b4';c.fill();c.restore()}
 }
 #air(c,cx,cy,dt,t){
  const s=this.#pan.look,hot=s.flame>0&&s.T>80
  if(hot&&Math.random()<dt*(6+this.#pan.wet*22))this.#fx.push(new Puff({life:1.5+Math.random(),...(s.T>232&&s.water<4||s.burn>.3?SMOKE:STEAM),x:(Math.random()-.5)*150,y:(Math.random()-.5)*90,vx:(Math.random()-.5)*15,vy:-42-Math.random()*35,r:9+Math.random()*12}))
  if(s.meat.in&&s.T>150&&s.water<14&&Math.random()<dt*26)this.#fx.push(new Droplet({life:.34,color:'rgba(255,214,130,.9)',x:(Math.random()-.5)*160,y:(Math.random()-.5)*130,vx:(Math.random()-.5)*90,vy:-50-Math.random()*60,r:1+Math.random()}))
  if(this.#flare>0){
   c.save();c.globalCompositeOperation='lighter';const f=Math.sin(Math.min(1,(1-this.#flare)*2.4)*Math.PI/2)*this.#flare
   for(let i=0;i<30;i++){const u=i/29*2-1,x=cx+u*104+Math.sin(t/55+i*2)*7,b=cy+34-u*u*62-jSeed(i)*34,h=(62+66*jSeed(i+9)+20*Math.sin(t/47+i*1.7))*(1-u*u*.45)*f*1.35,w=15+jSeed(i+3)*13,g=c.createLinearGradient(0,b,0,b-h);g.addColorStop(0,'rgba(255,70,0,0)');g.addColorStop(.22,'rgba(255,92,12,'+.34*f+')');g.addColorStop(.58,'rgba(255,172,46,'+.36*f+')');g.addColorStop(1,'rgba(255,236,150,0)');c.fillStyle=g;c.beginPath();c.moveTo(x,b);c.bezierCurveTo(x-w*1.3,b-h*.25,x-w*.5,b-h*.6,x+Math.sin(t/60+i)*9,b-h);c.bezierCurveTo(x+w*.6,b-h*.6,x+w*1.3,b-h*.25,x,b);c.fill()}
   c.restore()
  }
  this.#fx=this.#fx.filter(p=>(p.t+=dt)<p.life)
  for(const p of this.#fx){p.x+=p.vx*dt;p.y+=p.vy*dt;p.draw(c,cx,cy,dt)}
 }
 frame(dt,t){
  const c=this.#ctx,{W,H,R}=WokPainter,v=this.#v
  this.#physics(Math.min(dt,.034))
  const k=c.canvas.width/W;c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,W,H)
  const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#2d5f57');bg.addColorStop(.5,'#1f4a44');bg.addColorStop(1,'#12312e');c.fillStyle=bg;c.fillRect(0,0,W,H)
  const bx=W*.46,by=H*.5
  c.strokeStyle='#0b1c1b';c.lineWidth=13;c.beginPath();c.arc(bx,by,R+6,0,7);c.stroke();c.strokeStyle='#49635d';c.lineWidth=1.2;c.beginPath();c.arc(bx,by,R+13,0,7);c.stroke()
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.78;c.strokeStyle='#0d1716';c.lineWidth=11;c.beginPath();c.moveTo(bx+Math.cos(a)*(R-5),by+Math.sin(a)*(R-5));c.lineTo(bx+Math.cos(a)*(R+25),by+Math.sin(a)*(R+25));c.stroke();c.strokeStyle='#37504b';c.lineWidth=2;c.stroke()}
  this.#flames(c,bx,by,t)
  const lift=Math.sin(this.#toss*Math.PI)*15,cx=bx+v.x,cy=by+v.y-lift
  c.save();c.translate(cx,cy);c.rotate(v.x*.0025);const z=1+lift*.0035;c.scale(z,z)
  c.save();c.rotate(.72);const q=R/284
  if(this.#img.naturalWidth)c.drawImage(this.#img,-302*q,-297*q,900*q,600*q);else{c.fillStyle='#24211e';c.beginPath();c.arc(0,0,R,0,7);c.fill()}
  c.restore()
  const heat=jClamp((this.#pan.look.T-230)/90)
  if(heat){const g=c.createRadialGradient(0,0,5,0,0,80);g.addColorStop(0,'rgba(255,96,20,'+heat*.17+')');g.addColorStop(1,'rgba(255,96,20,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,80,0,7);c.fill()}
  this.#liquid(c,t);this.#pieces(c);c.restore()
  this.#air(c,cx,cy,dt,t)
 }
}

// 고기 썰기 화면. 덩어리가 칼 밑으로 지나가고, 누르는 박자가 두께가 된다.
class CuttingBoard{
 #ctx;#cut;#onDone;#left=60;#run=false;#since=0;#knife=0;#fallen=[];#last=0;#sprites
 static W=390;static H=214;static MM=6.4;static SPEED=9
 constructor(canvas,cut,sprites,onDone){this.#ctx=canvas.getContext('2d');this.#cut=cut;this.#sprites=sprites;this.#onDone=onDone}
 get running(){return this.#run}
 get last(){return this.#last}
 get count(){return this.#fallen.length}
 get finished(){return this.#left<=0}
 chop(){
  if(this.finished)return null
  if(!this.#run){this.#run=true;this.#since=0;this.#knife=1;return null}
  if(this.#since<.7)return null
  const mm=Math.min(this.#since,this.#left);this.#release(mm);return mm
 }
 #release(mm){
  this.#last=mm;this.#left-=mm;this.#since=0;this.#knife=1;this.#fallen.push({mm,t:0})
  if(this.#left<.8){this.#left=0;this.#onDone(this.#fallen.map(x=>x.mm))}
 }
 tick(dt){
  this.#knife=Math.max(0,this.#knife-dt*7);for(const f of this.#fallen)f.t=Math.min(1,f.t+dt*5)
  if(this.#run&&!this.finished){this.#since+=dt*CuttingBoard.SPEED;if(this.#since>=Math.min(13,this.#left))this.#release(Math.min(this.#since,this.#left))}
 }
 frame(dt){
  this.tick(Math.min(dt,.05))
  const c=this.#ctx,{W,H,MM}=CuttingBoard,k=c.canvas.width/W,kx=196,top=56,h=100,cut=this.#cut
  c.setTransform(k,0,0,k,0,0)
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#d9a468');g.addColorStop(1,'#b97f45');c.fillStyle=g;c.fillRect(0,0,W,H)
  for(let i=0;i<19;i++){c.beginPath();const y=i*12+4;c.moveTo(0,y);c.bezierCurveTo(120,y-6*jSeed(i),250,y+8*jSeed(i+4),W,y-2);c.strokeStyle='rgba(110,62,24,'+(.1+.13*jSeed(i+7))+')';c.lineWidth=1+jSeed(i)*1.6;c.stroke()}
  // 썰린 조각
  this.#fallen.forEach((f,i)=>{const back=this.#fallen.length-1-i,x=kx-34-back*17-18*f.t,y=top+h*.58+Math.sin(i*2)*5;if(x<-50)return
   c.save();c.translate(x,y);c.rotate(-.5-.2*f.t);c.fillStyle='rgba(60,24,8,.28)';c.beginPath();c.ellipse(3,9,40,20,0,0,7);c.fill();c.scale(1.45,1.45+f.mm*.03);const S=MeatSprites.SIZE,im=this.#sprites.get(i%7,0,0,0,cut.fat)
   for(let d=Math.round(f.mm);d>=0;d--)c.drawImage(im,-S/2,-S/2+d*.8,S,S);c.restore()})
  // 남은 덩어리
  const w=Math.max(0,this.#left-(this.#run?0:0))*MM,x0=kx-this.#since*MM
  if(w>1){
   c.fillStyle='rgba(70,28,10,.3)';c.beginPath();c.roundRect(x0+4,top+10,w,h,16);c.fill()
   c.save();c.beginPath();c.roundRect(x0,top,w,h,[5,24,26,5]);c.clip()
   const m=c.createLinearGradient(0,top,0,top+h);m.addColorStop(0,'#f2a3a2');m.addColorStop(.5,'#dc6f75');m.addColorStop(1,'#b34a52');c.fillStyle=m;c.fillRect(x0,top,w,h)
   const n=1+Math.round(cut.fat*3);c.fillStyle='#fff0e4';c.fillRect(x0,top,w,9+cut.fat*8)
   for(let i=1;i<n;i++){const y=top+i*h/n+6;c.beginPath();c.moveTo(x0,y);c.bezierCurveTo(x0+w*.3,y-9,x0+w*.6,y+10,x0+w,y-3);c.lineWidth=5+cut.fat*5;c.strokeStyle='#ffe9da';c.stroke()}
   for(let i=0;i<16;i++){c.beginPath();const y=top+14+i*5.6;c.moveTo(x0,y);c.bezierCurveTo(x0+w*.4,y+4,x0+w*.7,y-4,x0+w,y+2);c.lineWidth=.9;c.strokeStyle=i%2?'rgba(255,235,225,.35)':'rgba(130,24,40,.22)';c.stroke()}
   c.fillStyle='rgba(255,255,255,.28)';c.beginPath();c.ellipse(x0+w*.5,top+19,w*.38,4,0,0,7);c.fill();c.restore()
  }
  // 눈금: 3~5mm 구간
  c.fillStyle='rgba(255,250,236,.92)';c.beginPath();c.roundRect(kx-92,H-37,104,26,8);c.fill();c.fillStyle='#8cc6a4';c.fillRect(kx-5*MM,H-37,2*MM,26)
  for(let i=0;i<=13;i++){c.fillStyle='#533b24';c.fillRect(kx-i*MM-.5,H-37,1,i%5?6:11)}
  c.font='700 10px sans-serif';c.textAlign='center';c.fillText('5',kx-5*MM,H-15);c.fillText('10',kx-10*MM,H-15)
  if(this.#run&&!this.finished){c.fillStyle='#d4481f';c.fillRect(kx-this.#since*MM-1,H-41,2.5,32)}
  // 칼
  const ky=-20+this.#knife*34
  c.save();c.translate(kx,ky);c.fillStyle='rgba(50,24,8,.25)';c.fillRect(5,22,9,150)
  const b=c.createLinearGradient(-5,0,9,0);b.addColorStop(0,'#f8fbfb');b.addColorStop(.35,'#aab6ba');b.addColorStop(1,'#6b777b');c.fillStyle=b;c.beginPath();c.moveTo(-2,14);c.lineTo(7,14);c.lineTo(7,168);c.quadraticCurveTo(2,178,-2,168);c.fill()
  c.fillStyle='#3a2518';c.beginPath();c.roundRect(-5,-30,15,50,6);c.fill();c.fillStyle='#c79f62';c.beginPath();c.arc(2.5,-2,2,0,7);c.arc(2.5,10,2,0,7);c.fill();c.restore()
 }
}
