function sprite(sheet,cols,rows,i,n,z){
 return '<span class="pic atlas'+sheet+'" style="--s:'+z+'px"><img data-sheet="'+sheet+'" draggable="false" alt="'+n+'" style="width:'+cols*100+'%;height:'+rows*100+'%;left:-'+i%cols*100+'%;top:-'+Math.floor(i/cols)*100+'%"></span>'
}
function food(i,z=46){return i<16?sprite(0,4,6,i,stockNames[i],z):sprite(5,6,6,i-16,stockNames[i],z)}
function dish(i,z=46){return sprite(4,5,5,i,menu[i][0],z)}
function bottle(k,z=38){
 const prod={0:30,1:31,3:32,6:33,7:34,14:27,15:28,18:29,22:35}[k]
 return sprite(prod==null?6:5,6,6,prod??k,seasonNames[k],z)
}
const tones='f9f9ea fff5d0 53220e 301f19 643013 eea51d f9dc82 c02c0e fdec70 a9580b 522311 e89776 c48825 a6572a d52809 fff2b7 fffff8 9d501c f8b915 fff7c6 4a200e b9162c f4d495 fedf8b 9d481b e7b751 ecd383 f7cb55 fff7c7 cc3405 dcac20 d18642 deba84'.split(' ').map(c=>'#'+c)
const squeeze=k=>[5,14,15,18,19,20,21].includes(k)
const shake=k=>[0,1,3,6,7,11,13,16,22,25,27,28,32].includes(k)
let pourState=null,lastDoses=[],stovePour=null
const reducedFx=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
function showPour(keys){
 lastDoses=keys
 pourState=keys.length&&!reducedFx?{keys,start:performance.now(),unit:keys.length>1?570:890}:null
 if(keys.length)crackle(.017,.08)
}
function cyclePour(p,t){
 if(!p)return null
 let time=Math.max(0,(t-p.start)/p.unit),j=Math.floor(time)
 if(j>=p.keys.length)return null
 const u=time-j
 return {k:p.keys[j],f:clamp((u-.11)/.72,0,1),u,after:p.keys.slice(j+1)}
}
function dot16(ctx,x,y,r,color,h=r){
 ctx.beginPath();ctx.fillStyle=color;ctx.ellipse(x,y,r,h,0,0,Math.PI*2);ctx.fill()
}
function line16(ctx,x,y,a,b,w,c){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=c;ctx.lineCap='round';ctx.lineWidth=w;ctx.stroke()
}
function tipXY(k,u,w,h){
 if(squeeze(k))return [w*(u*1.68-.84),h*(.68*Math.sin(u*Math.PI*5+k*.8)+.17*Math.cos(k))]
 return [w*(u*1.5-.75),h*.5*Math.sin(u*7+k)]
}
function dress(ctx,m,q,w,h,motion){
 ctx.save()
 for(let k=0;k<m.length;k++){
  if(!m[k]||motion?.after.includes(k))continue
  let ratio=motion?.k===k?motion.f:1,n=Math.max(.2,m[k]/(q*steps[k]))
  if(squeeze(k)){
   const thick=Math.min(8,2+n*1.1)
   for(const [dy,width,c] of [[2,thick+1,'#571e1059'],[0,thick,tones[k]],[-1,thick*.28,'#fff7d183']]){
    ctx.beginPath()
    for(let j=0;j<=80*ratio;j++){let [x,y]=tipXY(k,j/80,w,h);ctx.lineTo(x,y+dy)}
    ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineJoin=ctx.lineCap='round';ctx.stroke()
   }
  }else{
   let powder=shake(k),count=Math.min(60,Math.ceil(n*(powder?15:7)))
   for(let j=0;j<count*ratio;j++){
    let a=j*2.37+k,r=Math.sqrt((j+.5)/count)*.94,x=Math.cos(a)*r*w,y=Math.sin(a)*r*h
    let size=powder?([22,6,25,11].includes(k)?2.65:.8+(j%5)*.2):2.9+j%4
    ctx.globalAlpha=powder?.93:.55
    dot16(ctx,x,y+.65,size+.4,'#46150155',size*.71)
    dot16(ctx,x,y,size,tones[k],size*.64)
    if(!powder)dot16(ctx,x-.6,y-.8,1.25,'#ffffff9a',.75)
   }
   ctx.globalAlpha=1
  }
 }
 if(motion)pourHand(ctx,motion,w,h)
 ctx.restore()
}
function pourHand(ctx,p,w,h){
 const {k,f,u}=p,dry=shake(k),tube=squeeze(k),[tx,ty]=tipXY(k,f,w,h)
 let air=(1-clamp(Math.min(u*8,(1-u)*6),0,1))**2,tilt=dry?.95+.19*Math.sin(f*32):tube?.56:.91
 let bx=tx+(dry?Math.sin(f*30)*5:5)+air*49,by=ty-36-air*85+(dry?Math.cos(f*33)*5:0)
 if(f>0&&f<1){
  if(dry){
   for(let j=0;j<24;j++){
    let v=(j*.173+u*4)%1,x=bx+(tx-bx)*v+Math.sin(j*9+u)*15*v,y=by+(ty-by)*v*v
    dot16(ctx,x,y,1.6,'#52322160');dot16(ctx,x,y-.5,1.15+(j%3)*.25,tones[k])
   }
  }else{
   for(let offset of [0,1]){
    ctx.beginPath();ctx.moveTo(bx+offset,by)
    ctx.quadraticCurveTo(bx-(tube?4:9),by+7,tx+offset,ty)
    ctx.strokeStyle=offset?'#fff8cf81':tones[k];ctx.lineWidth=offset?1.1:tube?4.5:3;ctx.stroke()
   }
   dot16(ctx,tx,ty,tube?3:6,tones[k],2.4)
  }
 }
 ctx.save();ctx.translate(bx,by)
 ctx.rotate(-Math.PI+tilt+air*.91)
 // A gloved hand grips the bottle. The origin is the tip, facing down.
 const size=dry?76:88
 line16(ctx,-86,78,-21,57,43,'#20443c');line16(ctx,-63,72,-38,64,43,'#d9e8d6')
 line16(ctx,-42,65,-8,53,40,'#eb9c6a')
 for(let j=0;j<4;j++){
  line16(ctx,-21,37+j*9,14,37+j*9,10,'#b7613b');line16(ctx,-21,36+j*9,14,36+j*9,8,'#ffca91')
 }
 ctx.save()
 ctx.scale(tube?1-.084*Math.sin(Math.PI*f):1,1)
 let im=sheetsImg[6],r=im.naturalWidth/6
 if(r)ctx.drawImage(im,k%6*r,(k/6|0)*r,r,r,-size/2,dry?-10:-5,size,size)
 ctx.restore()
 line16(ctx,-28,57,-7,36,15,'#ad533c');line16(ctx,-29,56,-7,35,14,'#f8b27e')
 line16(ctx,-11,39,-7,35,8,'#ffd6b2');ctx.restore()
}
function renderPour(t=performance.now()){
 const board=$('tasteStage')
 if(!board||!$('pop').open||!s.order||training)return
 const ctx=board.getContext('2d'),o=s.order,i=guest().id
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,360,152)
 let p=cyclePour(pourState,t)
 if(!p)pourState=null
 ctx.save();ctx.translate(114,85)
 if(onToast()){
  dot16(ctx,0,5,96,'#081c1e55',59);dot16(ctx,0,1,95,'#d8c099',59);dot16(ctx,0,-1,94,'#fff5d8',59);dot16(ctx,0,0,82,'#dbccae',49)
  ctx.save();ctx.scale(.98,.68);breadFace(ctx,o,Math.max(.85,...o.sides),true);ctx.restore()
 }else{
  const im=sheetsImg[4],r=im.naturalWidth/5
  dot16(ctx,0,1,69,'#fff')
  if(r){
   ctx.save();ctx.beginPath();ctx.arc(0,0,68,0,7);ctx.clip()
   ctx.drawImage(im,(i%5)*r+2,(i/5|0)*r+2,r-4,r-4,-68,-70,136,136);ctx.restore()
  }
 }
 dress(ctx,o.spice,qty(),onToast()?65:54,onToast()?33:35,p)
 ctx.restore()
 if(p){
  ctx.fillStyle='#fff4d9';ctx.font='bold 13px sans-serif'
  ctx.fillText(seasonNames[p.k],9,18)
 }
}
function breadFace(ctx,o,v,preview=false){
 let loaf=(y,color)=>{
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-69,-29+y);ctx.bezierCurveTo(-113,-93+y,115,-93+y,69,-29+y)
  ctx.lineTo(69,49+y);ctx.quadraticCurveTo(69,62+y,55,62+y);ctx.lineTo(-55,62+y);ctx.quadraticCurveTo(-69,62+y,-69,49+y);ctx.fill()
 }
 loaf(10,'#65341d');loaf(6,'#b35c21');loaf(0,'#96401c')
 ctx.save();ctx.scale(.925,.91)
 let g=ctx.createRadialGradient(0,0,9,0,0,83)
 g.addColorStop(0,v<.43?'#fff1c0':v<.8?'#ffdc8c':v<1.21?'#ffc761':'#c77631')
 g.addColorStop(1,v<.43?'#ebc37c':v<.8?'#d18032':v<1.21?'#af541e':'#5d270e');loaf(0,g)
 for(let j=0;j<215;j++)dot16(ctx,j*41%128-64,j*61%109-54,.7+j%4*.48,j%3?'#81411046':'#fff1aa82')
 if(v>.4)for(let j=0;j<5;j++){ctx.fillStyle='#64321128';ctx.fillRect(-51+j*24,-53,6,104)}
 ctx.restore()
 const top=o.items.filter(x=>(preview||x.state===1)&&![0,15].includes(x.g)).map(x=>x.g)
 for(let id of top){
  if(id===8){
   ctx.fillStyle=v>.4?'#f9b426':'#ffd755';ctx.beginPath();ctx.roundRect(-62,-47,124,97,17);ctx.fill()
   for(let j=0;j<82;j++)dot16(ctx,j*47%113-56,j*73%85-43,3+j%5,['#ffe388','#e79021','#ffcc35','#fff1ac'][j%4],3)
  }else if(id===42||id===32||id===3){
   for(let j=0;j<(id===32?18:60);j++){
    let x=j*37%98-49,y=j*53%78-40,a=j*2.4
    line16(ctx,x,y,x+17*Math.cos(a),y+11*Math.sin(a),id===3?6:3.6,id===32?'#ff7616':id===3?['#ffb42a','#ffcf54','#ffdc72'][j%3]:['#b5c856','#f9f1b1','#e4ea9c','#a7bb40'][j%4])
   }
  }else if(id===5){
   dot16(ctx,0,0,60,'#5d2b15',45)
   for(let j=0;j<12;j++){ctx.save();ctx.translate(j*39%86-43,j*29%66-33);ctx.rotate(j*1.9);ctx.fillStyle='#3c1e12';ctx.fillRect(-10,-7,20,17);ctx.fillStyle='#84482f';ctx.fillRect(-8,-6,16,12);ctx.restore()}
  }else if(id===4){
   for(let j=0;j<3;j++){
    let a=j*2.094,x=32*Math.cos(a),y=25*Math.sin(a)
    dot16(ctx,x,y,24,'#a7270d',22);dot16(ctx,x,y,22,'#f4461c',20)
    for(let v=0;v<7;v++)dot16(ctx,x+14*Math.cos(v*.9),y+12*Math.sin(v*.9),2.6,'#ffd078',1.8)
   }
  }else for(let j=0;j<6;j++)drawPiece(ctx,id,j*37%91-40,j*51%81-36,30,j)
 }
}
function drawPiece(ctx,id,x,y,w,i){
 ctx.save();ctx.translate(x,y);ctx.rotate(i*2.38+id*.16);ctx.scale(w/24,w/24)
 const bean=id===16||id===33
 if(bean){
  ctx.lineWidth=2.5;ctx.strokeStyle='#fff3cd';ctx.beginPath();ctx.moveTo(-9,-5);ctx.bezierCurveTo(5,-10,-4,8,12,4);ctx.stroke()
  dot16(ctx,-9,-5,4,id===16?'#ffcf35':'#cbdc65',2.6)
 }else if([31,35].includes(id)){
  line16(ctx,0,7,0,-3,6,'#f2d7ac');dot16(ctx,0,-5,9,id===31?'#b98c68':'#714326',5)
  line16(ctx,-6,-4,6,-4,1.8,'#eacb9a')
 }else if([9,11,25,30,36].includes(id)){
  ctx.lineWidth=id===25?6:3;ctx.strokeStyle=({9:'#76a432',11:'#ef411e',25:'#628733',30:'#ffeece',36:'#427931'})[id]
  ctx.beginPath();ctx.ellipse(0,0,id===9?5:8,id===9?4:6,0,0,7);ctx.stroke()
  if(id===25)dot16(ctx,0,0,6,'#e3e888',5)
 }else if([19,22,20,23,38].includes(id)){
  let c=({19:'#1f4931',22:'#ef5623',20:'#935130',23:'#d38a5a',38:'#3d863d'})[id]
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-10,-3);ctx.quadraticCurveTo(1,-13,10,-4);ctx.lineTo(8,7);ctx.lineTo(-3,4);ctx.lineTo(-8,8);ctx.closePath();ctx.fill()
  line16(ctx,-6,-2,7,1,2,id===19?'#719349':id===22?'#ffb845':'#ffd29b')
 }else if([24,32,28,42].includes(id)&&!inPot()){
  line16(ctx,-10,-1,10,0,4.5,'#'+harvest[id-16][2])
 }else if(id<16){
  const im=sheetsImg[0],r=im.naturalWidth/4
  if(r)ctx.drawImage(im,id%4*r,(id>>2)*r,r,r,-12,-12,24,24)
 }else{
  const c=harvest[id-16][2]
  ctx.fillStyle='#512d2070';ctx.fillRect(-9,-4,19,14);ctx.fillStyle='#'+c;ctx.beginPath();ctx.roundRect(-10,-8,20,15,id===26?7:2);ctx.fill()
  line16(ctx,-8,-6,8,-6,2,'#ffffff88');line16(ctx,-7,6,7,6,2,'#aa4e1438')
  if(id===34){dot16(ctx,0,0,10,'#e53228',8);for(let j=0;j<5;j++)dot16(ctx,j*3-6,j%2?2:-2,1,'#ffde94')}
 }
 ctx.restore()
}
