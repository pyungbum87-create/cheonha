// 가짜 wx 환경에서 실행: 오류 없이 켜지고, 터치·저장·숨김/복귀가 되는지
const fs=require('fs');const store={};let hide,show,ts,te;const ev=[];
const ctxStub=new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:10}):k==='createLinearGradient'?()=>({addColorStop(){}}):(k in o?o[k]:()=>{}),set:(o,k,v)=>(o[k]=v,true)});
global.wx={createCanvas:()=>({width:0,height:0,getContext:()=>ctxStub}),getSystemInfoSync:()=>({windowWidth:375,windowHeight:812,screenHeight:812,pixelRatio:3,language:'zh_CN',safeArea:{top:44,bottom:778}}),getMenuButtonBoundingClientRect:()=>({top:48,bottom:80,left:281,right:368}),
 getStorageSync:k=>store[k],setStorageSync:(k,v)=>store[k]=v,onTouchStart:f=>ts=f,onTouchMove(){},onTouchEnd:f=>te=f,onHide:f=>hide=f,onShow:f=>show=f,
 reportEvent:(n)=>ev.push(n),vibrateShort(){},showShareMenu(){},onShareAppMessage(){},createImage:()=>{const o={width:100,height:100};let src='';Object.defineProperty(o,'src',{set(v){src=v;setTimeout(()=>o.onload&&o.onload(),5)},get(){return src}});return o},createWebAudioContext:()=>null};
let frames=0;global.requestAnimationFrame=f=>{if(frames++<400)setTimeout(f,16)};
eval(fs.readFileSync('wx/game.js','utf8'));
setTimeout(()=>{const top=(80+6)*2,bot=34*2,ah=1624-top-bot,s=Math.min(750/750,ah/1334),oy=top+(ah-1334*s)/2;const tap=(x,y)=>{const e={changedTouches:[{clientX:x*s/2,clientY:(y*s+oy)/2}]};ts(e);te(e)};
 const seq=[[375,700],[640,82],[375,700],[375,700],[375,700],[60+5*105+52,250+2*105+52]];let k=0;const iv=setInterval(()=>{if(k<seq.length)tap(...seq[k++]);else{clearInterval(iv);hide();show();const sv=JSON.parse(store.hanjulpang_v2);
  console.log('frames',frames,'events',[...new Set(ev)].join(','),'| 튜토리얼 첫 줄:',sv.tut===1?'OK':'FAIL','| 저장:',!!store.hanjulpang_v2)}},450)},700);
