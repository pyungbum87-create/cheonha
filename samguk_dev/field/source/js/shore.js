// 장마다 다른 강변을 한 번만 그린다.
export function landscape(canvas,season,dawn){
 const g=canvas.getContext('2d');
 let seed=87+season;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 function path(points,color,weight=0){
   g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
   if(weight){g.lineWidth=weight;g.strokeStyle=color;g.stroke();}
   else{g.fillStyle=color;g.fill();}
 }
 const ink='#193b4d';
 g.fillStyle=['#f7d2a3','#cfe8e6','#f5ce91','#b3d6e4'][season];g.fillRect(0,0,1200,260);
 g.beginPath();g.arc(830,dawn?56:93,49,0,7);g.fillStyle='#fffefa';g.fill();
 for(let j=0;j<4;j++){
   const p=[[0,182]];
   for(let x=0;x<=1200;x+=3){
     const h=162-(120-22*j)*(0.55+0.19*Math.sin(x*.021+j)+.28*Math.cos(x*.009+j*3)+rand()*.05)*Math.min(1,Math.abs(x-820)/360);
     p.push([x,h]);
   }
   path([...p,[1200,182]],['#c3cebc','#93b7ac','#649398','#386679'][j]);
 }
 g.fillStyle="#78abb2";g.fillRect(0,167,1200,100);
 if(season===1){for(const side of [-1,1]){g.save();g.translate(600,0);g.scale(side,1);path([[70,185],[155,136],[191,53],[263,38],[286,0],[600,0],[600,195]],"#355768");g.restore();}}
 if(season===2){g.fillStyle="#536670";g.fillRect(0,134,1200,34);for(let x=0;x<1200;x+=16)g.fillRect(x,125,10,12);for(let x=80;x<1200;x+=250){g.fillStyle="#7c4634";g.fillRect(x,75,62,93);path([[x-20,78],[x+5,58],[x+59,58],[x+82,78]],ink);g.fillStyle="#fddca1";for(let j=0;j<3;j++)g.fillRect(x+10+j*16,87,8,18);}}
 for(let i=0;i<540;i++){
   let x=rand()*1200,y=166+rand()*94;
   path([[x,y],[x+rand()*85,y+rand()]],i%4?'#ffffff95':'#27252a55',rand()*2);
 }
 for(let i=0;i<9;i++){
   let x=430+rand()*210,y=24+rand()*57;
   path([[x-9,y-3],[x,y+1],[x+6,y-4],[x,y+4]],ink);
 }
 const x=dawn?595:740-season*50;
 g.translate(x,0);
 path([[-109,191],[-64,199],[69,199],[106,187],[76,210],[-78,210]],ink);
 path([[-60,198],[-49,178],[-10,173],[11,197]],ink);
 path([[27,199],[21,123],[25,122],[30,199]],ink);
 path([[24,124],[99,110],[77,126],[103,135],[25,148]],'#1746a1');
 path([[37,197],[50,161],[57,162],[62,199]],ink);
 path([[41,164],[54,154],[66,163]],ink);
 path([[49,174],[99,220]],ink,3);g.translate(-x,0);
 for(let i=0;i<170;i++){
   let a=rand()*415,b=rand()*(165-a*.32),c=a+rand()*70;
   path([[a,260],[c,260-b],[a+4,260]],ink);
   path([[c,260-b],[c+30,224-b],[c+6,258-b]],ink);
 }
 for(let i=0;i<100;i++){
   const a=966+rand()*245,h=(a-960)*.66*rand()+18;
   path([[a-18,203],[a,203-h],[a+20,204]],ink);
 }
 path([[865,215],[1010,197],[1200,182],[1200,246]],ink);
 if(season===3)for(let i=0;i<450;i++){g.fillStyle='#fff9';g.fillRect(rand()*1200,rand()*260,3,3);}
}
