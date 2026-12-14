/* ===== 2. 플랫폼 (웹 · 위챗 wx · 더우인 tt 가 같은 파일을 씀) ===== */
const PF=typeof wx!=='undefined'?'wx':typeof tt!=='undefined'?'tt':'web';
const API=PF==='wx'?wx:PF==='tt'?tt:null;
const BUILD='__BUILD__';
const W=750,H=1334;
const AD_UNIT={wx:'',tt:''};          // 보상형 광고 ID
const INTER_UNIT={wx:'',tt:''};       // 전면 광고 ID (비우면 전면 광고 안 나옴)
const INTER_RULE={firstAfterGames:4,everyGames:5,minGapSec:180,afterRewardSec:90};  // 처음 4판 없음, 이후 5판마다, 최소 180초, 보상형 광고 본 뒤 90초 안에는 안 띄움
// 원격 설정: 웹·토스는 config.json을 읽어 덮어씀(업데이트 없이 기능 끄기). 위챗·더우인은 기본값.
const RC={inter:true,boost:true,gift3x:true,adBox:true,crow:true,relief:true,reliefAfter:3,reliefMoves:3};
function loadRemote(){if(API||typeof fetch==='undefined'||location.protocol==='file:'||window.__IMG)return;try{fetch('config.json?t='+Date.now()).then(r=>r.ok?r.json():null).then(o=>{if(!o)return;for(const k in o){if(k in RC)RC[k]=o[k];if(k in INTER_RULE)INTER_RULE[k]=o[k]}track('remote_config',{})}).catch(()=>{})}catch(e){}}  // 처음 4판은 없음, 이후 3판마다, 최소 150초 간격            // ← 보상형 광고 ID를 여기에 넣으면 실제 광고가 나옵니다(비어 있으면 2초 테스트 광고)
const ART=__ART__;                           // ← 그림을 넣으면 이름을 여기에 추가: 't0'~'t5'(타일), 'bg'(배경), 'logo_ko','logo_zh','logo_en'(언어별 제목)
const SAVE_KEY='hanjulpang_v2';
const QS=(()=>{const o={};try{if(PF==='web')location.search.slice(1).split('&').forEach(p=>{const a=p.split('=');if(a[0])o[a[0]]=decodeURIComponent(a[1]||'')})}catch(e){}return o})();

let cv,ctx,dpr=1,view={s:1,ox:0,oy:0};
function setupCanvas(){
  if(API){cv=API.createCanvas();const si=API.getSystemInfoSync?API.getSystemInfoSync():{windowWidth:375,windowHeight:667,pixelRatio:2};
    dpr=Math.min(2,si.pixelRatio||1);cv.width=Math.round(si.windowWidth*dpr);cv.height=Math.round(si.windowHeight*dpr)}
  else{cv=document.getElementById('game');dpr=Math.min(2.5,window.devicePixelRatio||1);const cw=window.innerWidth,ch=window.innerHeight;
    cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);cv.style.width=cw+'px';cv.style.height=ch+'px'}
  ctx=cv.getContext('2d');let top=0,bot=0;
  try{if(API){const si=API.getSystemInfoSync();const mb=API.getMenuButtonBoundingClientRect&&API.getMenuButtonBoundingClientRect();
      if(mb&&mb.bottom)top=(mb.bottom+6)*dpr;else if(si.safeArea)top=si.safeArea.top*dpr;
      if(si.safeArea&&si.screenHeight)bot=Math.max(0,(si.screenHeight-si.safeArea.bottom))*dpr}}catch(e){}
  const ah=cv.height-top-bot,s=Math.min(cv.width/W,ah/H);view={s,ox:(cv.width-W*s)/2,oy:top+(ah-H*s)/2,top};
  const p=Object.getPrototypeOf(ctx);if(p&&!p.__safe){p.__safe=true;const a=p.arc;if(a)p.arc=function(x,y,r,s2,e,c){return a.call(this,x,y,r>0&&isFinite(r)?r:0,s2,e,c)}}
}
const coords=(cx,cy)=>({x:(cx*dpr-view.ox)/view.s,y:(cy*dpr-view.oy)/view.s});
const now=()=>(typeof performance!=='undefined'?performance.now():Date.now())/1000;

/* ===== 3. 저장 ===== */
const DEF={best:0,lang:'',music:1,sfx:1,vib:1,shake:1,hammer:1,reroll:1,totalLines:0,games:0,tut:0,story:0,run:null,streak:0,starChest:0,stage:1,stars:{},tries:{},hint:3,coins:0,shopLv:0,giftAt:0,boost:{d:'',n:0},interLast:0,tips:{},daily:null,att:{day:0,last:''}};
let save=JSON.parse(JSON.stringify(DEF));
function loadSave(){try{const raw=API?API.getStorageSync(SAVE_KEY):localStorage.getItem(SAVE_KEY);if(raw){const o=typeof raw==='string'?JSON.parse(raw):raw;for(const k in DEF)if(o[k]!==undefined&&o[k]!==null)save[k]=o[k]}}catch(e){}}
function persist(){try{const s=JSON.stringify(save);API?API.setStorageSync(SAVE_KEY,s):localStorage.setItem(SAVE_KEY,s)}catch(e){}}

/* ===== 4. 언어 (한국어 · 중국어 · 영어, 첫 실행 때 기기 언어로 자동 선택) ===== */
const LANGS=['ko','zh','en'];let LANG='ko';
function detectLang(){
  if(QS.lang&&LANGS.indexOf(QS.lang)>=0)return QS.lang;if(save.lang)return save.lang;
  let l='';try{l=(API?(API.getSystemInfoSync().language||''):(navigator.language||'')).toLowerCase()}catch(e){}
  if(API)return l.indexOf('ko')===0?'ko':'zh';
  if(l.indexOf('zh')===0)return'zh';
  try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';if(/Shanghai|Chongqing|Urumqi|Harbin|Hong_Kong|Macau|Taipei/.test(tz))return'zh'}catch(e){}
  return l.indexOf('ko')===0?'ko':'en'}
const t=(ko,zh,en)=>LANG==='ko'?ko:LANG==='zh'?zh:en;
function toggleLang(){LANG=LANGS[(LANGS.indexOf(LANG)+1)%3];save.lang=LANG;persist()}

/* ===== 5. 통계 · 진동 · 소리 ===== */
const trackLog=[];
function track(name,data){try{trackLog.push(name);if(trackLog.length>200)trackLog.shift();if(PF==='wx'&&API.reportEvent)API.reportEvent(name,data||{});else if(PF==='tt'&&API.reportAnalytics)API.reportAnalytics(name,data||{})}catch(e){}}
let lastVib=0;
function vib(strong){if(!save.vib)return;const n=now();if(n-lastVib<0.05)return;lastVib=n;try{if(API){strong&&API.vibrateLong?API.vibrateLong({}):API.vibrateShort&&API.vibrateShort({type:'light'})}else if(navigator.vibrate)navigator.vibrate(strong?40:12)}catch(e){}}
const Snd={ac:null,next:0,step:0,
  init(){if(this.ac)return;try{if(API){if(API.createWebAudioContext)this.ac=API.createWebAudioContext()}else{const A=window.AudioContext||window.webkitAudioContext;if(A)this.ac=new A()}}catch(e){}},
  kick(){this.init();try{if(this.ac&&this.ac.state==='suspended')this.ac.resume()}catch(e){}},
  tone(f,d,type,v,when,slide){const ac=this.ac;if(!ac)return;try{const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+(when||0);o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);
    g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(v||0.2,t0+0.012);g.gain.exponentialRampToValueAtTime(0.0001,t0+d);o.connect(g);g.connect(ac.destination);o.start(t0);o.stop(t0+d+0.03)}catch(e){}},
  fx(name,n){if(!save.sfx)return;n=n||0;const P=[523,587,659,784,880,1047,1175,1319,1568];
    if(name==='place')this.tone(P[Math.min(n,8)]*0.5,0.12,'triangle',0.25);
    else if(name==='clear'){for(let i=0;i<4;i++)this.tone(P[Math.min(n+i,8)],0.22,'triangle',0.22,i*0.06);this.tone(P[Math.min(n+2,8)]*2,0.4,'sine',0.1,0.24)}
    else if(name==='bad')this.tone(160,0.18,'sawtooth',0.12,0,110);
    else if(name==='warn'){this.tone(440,0.12,'square',0.08);this.tone(370,0.18,'square',0.08,0.13)}
    else if(name==='land')this.tone(220,0.25,'triangle',0.25,0,90);
    else if(name==='block'){this.tone(784,0.1,'triangle',0.2);this.tone(1175,0.2,'triangle',0.2,0.09)}
    else if(name==='level'){[523,659,784,1047].forEach((f,i)=>this.tone(f,0.3,'triangle',0.2,i*0.09))}
    else if(name==='over'){[392,330,262,196].forEach((f,i)=>this.tone(f,0.35,'triangle',0.2,i*0.16))}
    else if(name==='ui')this.tone(660,0.07,'sine',0.15);
    else if(name==='pop'){const f=P[Math.min(n%9,8)];this.tone(f,0.09,'sine',0.13,0,f*1.6)}
    else if(name==='coin'){this.tone(1568,0.08,'square',0.05);this.tone(2093,0.16,'square',0.05,0.06)}
    else if(name==='combo'){[0,4,7,12].forEach((s2,i)=>this.tone(523*Math.pow(2,(s2+n*2)/12),0.25,'triangle',0.16,i*0.05))}
    else if(name==='reward'){[659,784,1047].forEach((f,i)=>this.tone(f,0.25,'sine',0.2,i*0.08))}},
  music(){ // 직접 합성한 잔잔한 반복 음악(음원 파일·저작권 없음)
    const ac=this.ac;if(!ac||!save.music||paused||hidden||scene==='loading')return;if(this.next<ac.currentTime)this.next=ac.currentTime+0.05;
    const M=[0,4,7,9,7,4,2,4, 0,4,7,12,9,7,4,2, -3,0,4,7,4,0,-1,0, -5,-1,2,7,5,2,-1,2];
    while(this.next<ac.currentTime+0.25){const i=this.step%32,w=this.next-ac.currentTime;
      this.tone(261.6*Math.pow(2,M[i]/12),0.5,'sine',scene==='play'?0.05:0.035,w);
      if(i%8===0)this.tone(130.8*Math.pow(2,[0,0,-3,-5][i/8]/12),1.6,'triangle',0.05,w);
      this.step++;this.next+=0.3}}
};

/* ===== 6. 그리기 도구 ===== */
const FONT='"Apple SD Gothic Neo","Noto Sans KR","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
function txt(s,x,y,size,col,al,wt,maxW){s=String(s);ctx.font=(wt||800)+' '+size+'px '+FONT;if(maxW){const m=ctx.measureText(s).width;if(m>maxW)ctx.font=(wt||800)+' '+Math.floor(size*maxW/m)+'px '+FONT}ctx.fillStyle=col;ctx.textAlign=al||'center';ctx.textBaseline='middle';ctx.fillText(s,x,y)}
function rr(x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath()}
function wrap(s,x,y,size,col,maxW,lh,al){ctx.font='600 '+size+'px '+FONT;const out=[];String(s).split('\n').forEach(par=>{let line='';const toks=/[ ]/.test(par)&&LANG!=='zh'?par.split(/( )/):par.split('');toks.forEach(ch=>{if(ctx.measureText(line+ch).width>maxW&&line){out.push(line);line=ch.trim()?ch:''}else line+=ch});out.push(line)});
  out.forEach((l,i)=>txt(l,x,y+i*lh,size,col,al||'center',600));return out.length*lh}
const IMG={},imgFail={};let imgDone=0,mustDone=0,restStarted=false;
const MUST_RE=/^(splash|logo_|t\d\.|bg\.|hand|mal_idle)/;const MUST=ART.filter(f=>MUST_RE.test(f)),REST=ART.filter(f=>!MUST_RE.test(f));
function imgSettled(file){imgDone++;if(MUST.indexOf(file)>=0)mustDone++;if(!restStarted&&mustDone>=MUST.length){restStarted=true;REST.forEach(f=>loadImg(f))}}
function loadImg(file,n){n=n||0;const name=file.replace(/\.\w+$/,'');const im=API?API.createImage():new Image();im.onload=()=>{IMG[name]=im;imgSettled(file)};im.onerror=()=>{if(n<8)setTimeout(()=>loadImg(file,n+1),600+n*900);else{imgFail[name]=1;imgSettled(file)}};im.src='res/'+file+(API?'':'?v='+BUILD+(n?'r'+n:''))}

const TC=[['#FF6B81','#D9415A'],['#FFA348','#DB7A1E'],['#FFD43B','#D9A900'],['#3DDC97','#1FAE70'],['#4DABFF','#237FD6'],['#B285FF','#8457DB']];
function symbol(k,cx,cy,r){ctx.beginPath();
  if(k===0){const s=r*1.05;ctx.moveTo(cx,cy+s*0.85);ctx.bezierCurveTo(cx-s*1.5,cy-s*0.1,cx-s*0.7,cy-s*1.15,cx,cy-s*0.35);ctx.bezierCurveTo(cx+s*0.7,cy-s*1.15,cx+s*1.5,cy-s*0.1,cx,cy+s*0.85)}
  else if(k===1){ctx.arc(cx,cy,r*0.9,0,7);ctx.moveTo(cx+r*0.42,cy);ctx.arc(cx,cy,r*0.42,0,7,true)}
  else if(k===2){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*0.48:r*1.08;ctx[i?'lineTo':'moveTo'](cx+Math.cos(a)*q,cy+Math.sin(a)*q)}ctx.closePath()}
  else if(k===3){const q=r*0.5;[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(d=>{ctx.moveTo(cx+d[0]*q+q*0.95,cy+d[1]*q);ctx.arc(cx+d[0]*q,cy+d[1]*q,q*0.95,0,7)})}
  else if(k===4){ctx.moveTo(cx,cy-r*1.1);ctx.bezierCurveTo(cx+r*0.2,cy-r*0.5,cx+r*0.9,cy,cx+r*0.9,cy+r*0.35);ctx.arc(cx,cy+r*0.3,r*0.9,0.05,Math.PI-0.05);ctx.bezierCurveTo(cx-r*0.9,cy,cx-r*0.2,cy-r*0.5,cx,cy-r*1.1)}
  else{ctx.moveTo(cx,cy-r*1.1);ctx.lineTo(cx+r*0.9,cy);ctx.lineTo(cx,cy+r*1.1);ctx.lineTo(cx-r*0.9,cy);ctx.closePath()}
  ctx.fill(k===1?'evenodd':'nonzero')}
function drawTile(k,cx,cy,sz,alpha,sc){if(k<0||k===null)return;sc=sc===undefined?1:sc;if(sc<=0.01)return;ctx.save();ctx.globalAlpha*=alpha===undefined?1:alpha;ctx.translate(cx,cy);ctx.scale(sc,sc);
  const h=sz/2;
  if(IMG['t'+k]){ctx.drawImage(IMG['t'+k],-h,-h,sz,sz)}
  else{ctx.fillStyle=TC[k][1];rr(-h,-h+sz*0.07,sz,sz,sz*0.24);ctx.fill();ctx.fillStyle=TC[k][0];rr(-h,-h,sz,sz*0.94,sz*0.24);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.28)';rr(-h+sz*0.1,-h+sz*0.07,sz*0.8,sz*0.3,sz*0.14);ctx.fill();
    ctx.fillStyle='rgba(0,0,0,.14)';symbol(k,0,sz*0.025,sz*0.25);ctx.fillStyle='#fff';symbol(k,0,-sz*0.01,sz*0.25)}
  ctx.restore()}
function icon(kind,cx,cy,r,col){ctx.save();ctx.translate(cx,cy);ctx.fillStyle=col;ctx.strokeStyle=col;ctx.lineCap='round';
  if(kind==='hammer'){ctx.rotate(-0.6);rr(-r*0.9,-r*0.95,r*1.8,r*0.8,r*0.2);ctx.fill();rr(-r*0.16,-r*0.3,r*0.32,r*1.4,r*0.12);ctx.fill()}
  else if(kind==='reroll'){ctx.lineWidth=r*0.3;ctx.beginPath();ctx.arc(0,0,r*0.75,0.6,5.3);ctx.stroke();ctx.beginPath();const a=5.3,x=Math.cos(a)*r*0.75,y=Math.sin(a)*r*0.75;ctx.moveTo(x+r*0.5,y-r*0.05);ctx.lineTo(x-r*0.15,y-r*0.5);ctx.lineTo(x-r*0.2,y+r*0.35);ctx.closePath();ctx.fill()}
  else if(kind==='pause'){rr(-r*0.6,-r*0.7,r*0.42,r*1.4,r*0.12);ctx.fill();rr(r*0.18,-r*0.7,r*0.42,r*1.4,r*0.12);ctx.fill()}
  else if(kind==='play'){ctx.beginPath();ctx.moveTo(-r*0.5,-r*0.75);ctx.lineTo(r*0.8,0);ctx.lineTo(-r*0.5,r*0.75);ctx.closePath();ctx.fill()}
  else if(kind==='gift'){rr(-r*0.8,-r*0.25,r*1.6,r*1.1,r*0.15);ctx.fill();rr(-r*0.95,-r*0.7,r*1.9,r*0.42,r*0.12);ctx.fill();ctx.fillStyle='rgba(255,255,255,.75)';ctx.fillRect(-r*0.13,-r*0.7,r*0.26,r*1.55)}
  else if(kind==='help'){ctx.lineWidth=r*0.24;ctx.beginPath();ctx.arc(0,-r*0.3,r*0.48,Math.PI,Math.PI*2.45);ctx.lineTo(0,r*0.35);ctx.stroke();ctx.beginPath();ctx.arc(0,r*0.82,r*0.17,0,7);ctx.fill()}
  else if(kind==='gear'){ctx.lineWidth=r*0.34;for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*0.6,Math.sin(a)*r*0.6);ctx.lineTo(Math.cos(a)*r*0.95,Math.sin(a)*r*0.95);ctx.stroke()}ctx.beginPath();ctx.arc(0,0,r*0.68,0,7);ctx.arc(0,0,r*0.28,0,7,true);ctx.fill('evenodd')}
  else if(kind==='hint'&&IMG.icon_hint){const im=IMG.icon_hint,h=r*2.3,w=h*im.width/im.height;ctx.drawImage(im,-w/2,-h/2,w,h)}
  else if(kind==='hint'){ctx.beginPath();ctx.arc(0,-r*0.25,r*0.62,Math.PI*0.8,Math.PI*2.2);ctx.lineTo(r*0.28,r*0.5);ctx.lineTo(-r*0.28,r*0.5);ctx.closePath();ctx.fill();rr(-r*0.3,r*0.6,r*0.6,r*0.18,r*0.08);ctx.fill();rr(-r*0.22,r*0.84,r*0.44,r*0.16,r*0.08);ctx.fill()}
  else if(kind==='back'){ctx.lineWidth=r*0.3;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(r*0.35,-r*0.7);ctx.lineTo(-r*0.4,0);ctx.lineTo(r*0.35,r*0.7);ctx.stroke()}
  ctx.restore()}
let btns=[];
function hit(x,y,w,h,fn){btns.push({x,y,w,h,fn})}
function btn(x,y,w,h,label,fn,o){o=o||{};const c=o.col||'#FF6B81',d=o.dark||'#D9415A';ctx.save();if(o.off)ctx.globalAlpha=0.45;
  ctx.fillStyle=d;rr(x,y+8,w,h,o.r||h*0.4);ctx.fill();ctx.fillStyle=c;rr(x,y,w,h,o.r||h*0.4);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.2)';rr(x+10,y+7,w-20,h*0.36,h*0.2);ctx.fill();
  let tx=x+w/2;if(o.icon){const im=IMG['icon_'+o.icon];if(im)ctx.drawImage(im,x+h*0.12,y+h*0.08,h*0.84,h*0.84);else icon(o.icon,x+h*0.55,y+h/2,h*0.24,o.tc||'#fff');tx+=h*0.22}
  if(label)txt(label,tx,y+h/2+1,o.size||Math.min(40,h*0.42),o.tc||'#fff','center',800,w-(o.icon?h*1.1:36));
  if(o.dot){ctx.fillStyle='#FF3B3B';ctx.beginPath();ctx.arc(x+w-10,y+8,13,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke()}
  ctx.restore();if(!o.off&&fn)hit(x,y,w,h+8,()=>{Snd.fx('ui');fn()})}
const BG=[['#FFF3DC','#FFD9B8'],['#E8F6FF','#BFE0FF'],['#EFFFE8','#C5F0C0'],['#FFEAF2','#FFC4DA'],['#F1EAFF','#D3C2FF'],['#FFF8D6','#FFE08A']];
function coverImg(im,x,y,w,h){const s=Math.max(w/im.width,h/im.height);ctx.drawImage(im,x+(w-im.width*s)/2,y+(h-im.height*s)/2,im.width*s,im.height*s)}
function fitImg(name,cx,bottom,h,flip){const im=IMG[name];if(!im)return false;const w=h*im.width/im.height;ctx.save();ctx.translate(cx,bottom);if(flip)ctx.scale(-1,1);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore();return true}
function drawChar(id,cx,bottom,h,flip){const b=Math.sin(now()*3+cx)*h*0.012;if(fitImg(id,cx,bottom+b,h,flip))return;if(id.indexOf('mal')===0&&fitImg(IMG.mal_idle?'mal_idle':'mal_point',cx,bottom+b,h,flip))return;
  ctx.save();ctx.translate(cx,bottom+b);if(flip)ctx.scale(-1,1);const u=h/100;
  if(id.indexOf('mal')===0){ctx.fillStyle='#F5A54A';ctx.beginPath();ctx.ellipse(0,-30*u,30*u,30*u,0,0,7);ctx.fill();[-1,1].forEach(d=>{ctx.beginPath();ctx.arc(d*24*u,-88*u,11*u,0,7);ctx.fill()});ctx.beginPath();ctx.arc(0,-66*u,30*u,0,7);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(-12*u,-78*u,9*u,6*u,-0.5,0,7);ctx.fill();ctx.fillStyle='#3B2A4A';
    const sad=id==='mal_sad';[-1,1].forEach(d=>{ctx.beginPath();ctx.arc(d*11*u,-64*u,4*u,0,7);ctx.fill()});ctx.lineWidth=3*u;ctx.strokeStyle='#3B2A4A';ctx.beginPath();if(sad)ctx.arc(0,-46*u,7*u,3.6,5.8);else ctx.arc(0,-56*u,7*u,0.3,2.8);ctx.stroke();
    ctx.fillStyle='#FF8FA3';[-1,1].forEach(d=>{ctx.beginPath();ctx.ellipse(d*20*u,-55*u,5*u,3*u,0,0,7);ctx.fill()});ctx.fillStyle='#fff';rr(-26*u,-40*u,52*u,26*u,8*u);ctx.fill();
    if(id==='mal_point'||id==='mal_happy'){ctx.fillStyle='#F5A54A';ctx.beginPath();ctx.ellipse(32*u,-50*u,8*u,14*u,-0.8,0,7);ctx.fill()}}
  else{ctx.fillStyle='#2E2A3A';ctx.beginPath();ctx.ellipse(0,-38*u,30*u,36*u,0,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(-20*u,-60*u);ctx.lineTo(-4*u,-92*u);ctx.lineTo(6*u,-66*u);ctx.fill();
    ctx.fillStyle='#fff';[-1,1].forEach(d=>{ctx.beginPath();ctx.arc(d*11*u,-50*u,8*u,0,7);ctx.fill()});ctx.fillStyle='#2E2A3A';[-1,1].forEach(d=>{ctx.beginPath();ctx.arc(d*11*u+2*u,-49*u,4*u,0,7);ctx.fill()});
    ctx.fillStyle='#FFA348';ctx.beginPath();ctx.moveTo(-8*u,-38*u);ctx.lineTo(8*u,-38*u);ctx.lineTo(0,-24*u);ctx.fill()}
  ctx.restore()}
function drawBg(lv){ctx.setTransform(1,0,0,1,0,0);const p=BG[((lv||1)-1)%BG.length],g=ctx.createLinearGradient(0,0,0,cv.height);g.addColorStop(0,p[0]);g.addColorStop(1,p[1]);ctx.fillStyle=g;ctx.fillRect(0,0,cv.width,cv.height);
  if(IMG.bg)coverImg(IMG.bg,0,0,cv.width,cv.height);
  ctx.setTransform(view.s,0,0,view.s,view.ox,view.oy)}
function dim(a){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(40,24,56,'+(a||0.62)+')';ctx.fillRect(0,0,cv.width,cv.height);ctx.restore();hit(-9999,-9999,99999,99999,()=>{})}
function panel(x,y,w,h){ctx.fillStyle='rgba(60,30,80,.18)';rr(x,y+10,w,h,44);ctx.fill();ctx.fillStyle='#FFFDF8';rr(x,y,w,h,44);ctx.fill()}
const INK='#3B2A4A',SUB='#8A7A99';

/* ===== 7. 매일 보상 (오늘의 미션 3개 · 7일 출석 · 광고 상자) ===== */
const today=()=>{const d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)};
const MISSIONS={
  lines:{n:15,rw:{h:1,c:40},s:()=>t('줄 15개 지우기','消除15行','Clear 15 lines')},
  score:{n:300,rw:{r:1,c:40},s:()=>t('한 판에 300점 넘기','单局超过300分','Score 300 in one game')},
  combo:{n:3,rw:{r:1,c:40},s:()=>t('콤보 3 달성','达成3连击','Reach a 3 combo')},
  games:{n:3,rw:{h:1,c:40},s:()=>t('3판 플레이','玩3局','Play 3 games')},
  multi:{n:2,rw:{h:1,c:40},s:()=>t('한 번에 두 줄 지우기 2회','一次消两行 2次','Clear 2 lines at once, twice')},
  stage:{n:2,rw:{h:1,c:40},s:()=>t('레벨 2개 깨기','通过2个关卡','Clear 2 levels')},
  block:{n:2,rw:{r:1,c:40},s:()=>t('침입 타일 2번 막기','拦截入侵方块2次','Block 2 intruders')}};
const ATT=[{c:50},{r:1,c:30},{c:80},{h:1,c:30},{c:120},{r:2,c:50},{h:2,r:2,c:300}];
function dailyInit(){const d=today();if(!save.daily||save.daily.date!==d){const ids=Object.keys(MISSIONS),s={rs:parseInt(d.replace(/-/g,''),10)};const pick=[];
    while(pick.length<3){let x=s.rs+=0x6D2B79F5;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);const id=ids[((x^x>>>14)>>>0)%ids.length];if(pick.indexOf(id)<0)pick.push(id)}
    save.daily={date:d,ms:pick,prog:{},claimed:{},cbest:0,box:0};persist()}}
const prog=id=>Math.min(MISSIONS[id].n,save.daily.prog[id]||0);
function addProg(id,n,isMax){const p=save.daily.prog;p[id]=isMax?Math.max(p[id]||0,n):(p[id]||0)+n}
const attReady=()=>save.att.last!==today();
const rewardBadge=()=>attReady()||save.daily.ms.some(id=>prog(id)>=MISSIONS[id].n&&!save.daily.claimed[id]);
function give(rw,from){save.hammer+=rw.h||0;save.reroll+=rw.r||0;save.coins+=rw.c||0;persist();Snd.fx('reward');vib();toast(t('받았어요!  ','已领取!  ','Got it!  ')+rwText(rw));track(from,rw)}
const rwText=rw=>[rw.c?t('코인','金币','Coins')+' +'+rw.c:'',rw.h?t('망치','锤子','Hammer')+' x'+rw.h:'',rw.r?t('새로고침','刷新','Reroll')+' x'+rw.r:''].filter(Boolean).join('  ');

/* ===== 7-2. 코인 · 가게 키우기 · 선물 · 시작 부스터 ===== */
const SHOP=[0,300,600,1000,1500,2200,3000,4000,5200,6600,8000];      // 다음 단계로 가는 비용 (index=현재 단계+1)
const SHOP_NAME=[()=>t('길모퉁이 노점','街角小摊','Street stall'),()=>t('작은 젤리 가게','小小果冻店','Tiny jelly shop'),()=>t('단골 많은 가게','回头客小店','Neighborhood favorite'),()=>t('골목 맛집','巷子名店','Alley hotspot'),()=>t('동네 명물','街坊名店','Local landmark'),()=>t('신문에 난 가게','上了报纸的店','In the newspaper'),()=>t('관광 명소','旅游景点','Tourist spot'),()=>t('마을 최고 가게','镇上第一店','Best in town'),()=>t('젤리 축제 주인공','果冻节主角','Jelly festival star'),()=>t('전설의 젤리 가게','传说中的果冻店','Legendary shop'),()=>t('젤리 왕국','果冻王国','Jelly kingdom')];
const PRICE={hammer:150,reroll:100,hint:80};
const shopStage=lv=>lv<3?1:lv<6?2:lv<9?3:4;   // 가게 그림 4단계
const coinBonus=()=>1+0.05*save.shopLv;
const dailyFree=()=>Math.floor(save.shopLv/3);           // 가게 3단계마다 매일 무료 망치 +1
const GIFT_SEC=3*3600;const giftLeft=()=>Math.max(0,(save.giftAt||0)+GIFT_SEC-Date.now()/1000);
const giftAmt=()=>40+save.shopLv*10;
const BOOST_MAX=3;const boostLeft=()=>save.boost.d===today()?BOOST_MAX-save.boost.n:BOOST_MAX;
function imgIcon(id,x,y,d){const im=IMG[id];if(!im)return false;const w=d*im.width/Math.max(im.width,im.height),h=d*im.height/Math.max(im.width,im.height);ctx.drawImage(im,x-w/2,y-h/2,w,h);return true}
function coinIcon(x,y,r){if(imgIcon('icon_coin',x,y,r*2.15))return;ctx.fillStyle='#E0A100';ctx.beginPath();ctx.arc(x,y+r*0.12,r,0,7);ctx.fill();ctx.fillStyle='#FFD43B';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.fillStyle='#FFF3B0';ctx.beginPath();ctx.ellipse(x-r*0.3,y-r*0.35,r*0.35,r*0.2,-0.5,0,7);ctx.fill();ctx.fillStyle='#E0A100';symbol(0,x,y+r*0.05,r*0.5)}
function coinPill(x,y){const s=String(save.coins);ctx.font='900 30px '+FONT;const w=ctx.measureText(s).width+90;ctx.fillStyle='rgba(59,42,74,.75)';rr(x,y,w,58,29);ctx.fill();coinIcon(x+30,y+29,20);txt(s,x+58,y+30,30,'#fff','left',900);return w}
function fmtTime(sec){sec=Math.ceil(sec);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s2=sec%60;return h?h+':'+('0'+m).slice(-2)+':'+('0'+s2).slice(-2):m+':'+('0'+s2).slice(-2)}
function dailyFreeCheck(){if(save.daily&&!save.daily.free&&dailyFree()>0){save.daily.free=1;save.hammer+=dailyFree();persist();toast(t('가게 보너스: 망치 +','店铺奖励: 锤子 +','Shop bonus: Hammer +')+dailyFree())}}
let boostAsk=false,interPending=false;
let lastRewardAt=0;
function showInter(){const id=INTER_UNIT[PF];if(!RC.inter||!API||!id||!API.createInterstitialAd)return;if(Date.now()/1000-lastRewardAt<INTER_RULE.afterRewardSec)return;
  const g=save.games,nowS=Date.now()/1000;if(g<INTER_RULE.firstAfterGames||(g-INTER_RULE.firstAfterGames)%INTER_RULE.everyGames!==0||nowS-(save.interLast||0)<INTER_RULE.minGapSec)return;
  try{const ad=API.createInterstitialAd({adUnitId:id});save.interLast=nowS;persist();track('inter_show',{games:g});ad.onClose&&ad.onClose(()=>resumeAudio());ad.show().catch(()=>{})}catch(e){}}

/* ===== 8. 보상형 광고 · 공유 ===== */
let adOv=null,rvAd=null,adBusy=false;
function showAd(place,onReward){track('ad_open',{place});const id=AD_UNIT[PF];
  const fail=()=>toast(t('광고를 불러오지 못했어요. 잠시 후 다시 시도해 주세요','广告加载失败，请稍后再试','Ad failed to load. Please try again later'));
  if(API&&id&&API.createRewardedVideoAd){try{if(!rvAd)rvAd=API.createRewardedVideoAd({adUnitId:id});const ad=rvAd;if(ad.offClose)ad.offClose();adBusy=true;
      let paid=false;ad.onClose(r=>{adBusy=false;resumeAudio();if(paid)return;if(!r||r.isEnded){paid=true;lastRewardAt=Date.now()/1000;track('ad_reward',{place});onReward()}else toast(t('끝까지 봐야 보상을 받아요','看完广告才能获得奖励','Watch the whole ad to get the reward'))});
      ad.show().catch(()=>ad.load().then(()=>ad.show()).catch(()=>{adBusy=false;fail()}))}catch(e){adBusy=false;fail()}return}
  adOv={t0:now(),place,onReward}}   // ID가 없으면 2초짜리 테스트 광고
function drawAd(){const p=Math.min(1,(now()-adOv.t0)/2);dim(0.88);txt(t('테스트 광고','测试广告','Test ad'),W/2,560,56,'#fff');txt(t('실제 출시 때는 이 자리에 보상형 광고가 나옵니다','正式上线后此处播放激励视频广告','A rewarded ad plays here after launch'),W/2,640,28,'#D8C9E8','center',600,640);
  ctx.fillStyle='rgba(255,255,255,.2)';rr(175,720,400,22,11);ctx.fill();ctx.fillStyle='#FFD43B';rr(175,720,400*p,22,11);ctx.fill();
  if(p>=1){const a=adOv;adOv=null;lastRewardAt=Date.now()/1000;track('ad_reward',{place:a.place});a.onReward()}}
function shareGame(score){track('share',{score:score||0});const title=t('한줄팡에서 '+(score||save.best)+'점! 넌 몇 점 나와?','我在《一行消》拿了'+(score||save.best)+'分，你能超过我吗？','I scored '+(score||save.best)+' in Line Pop! Can you beat me?');
  try{if(API&&API.shareAppMessage)API.shareAppMessage({title});else if(navigator.share)navigator.share({title:t('한줄팡','一行消','Line Pop'),text:title,url:location.href}).catch(()=>{});
    else if(navigator.clipboard){navigator.clipboard.writeText(title+' '+location.href).catch(()=>{});toast(t('복사했어요. 친구에게 붙여넣기 하세요','已复制，快去粘贴给朋友吧','Copied! Paste it to a friend'))}}catch(e){}}

/* ===== 9. 게임 진행 ===== */
const BS=630,BX=60,BY=250,CS=BS/Core.N,TS=CS-12;
const TRAY_Y=1045,TRAY_X=[160,375,590],PCS=50;
let scene='loading',prevScene='home',st=null,mode='endless',sel=0,drag=null,hammerMode=false,paused=false,hidden=false,overlay=null;
let tutKind=0,tutCell=17,lvAsk=0,goalIntro=0,hintShow=null,rotT={},dlg=[],popT={},ghosts=[],parts=[],floats=[],shakeT=0,shakeA=0,bad=null,tipMsg=null,toastMsg=null,banner=null,comboPop=0,scoreShow=0,resultT=0,newBest=false,loadT0=0,guidePage=0,resetArm=0,tutStep=0,drawErr=0;
const cellXY=i=>({x:BX+(i%Core.N)*CS+CS/2,y:BY+Math.floor(i/Core.N)*CS+CS/2});
const cellAt=(x,y)=>{if(x<BX||y<BY||x>=BX+BS||y>=BY+BS)return-1;return Math.floor((y-BY)/CS)*Core.N+Math.floor((x-BX)/CS)};
const NAME={mal:()=>t('말랑이','软软','Mallang'),crow:()=>t('까망이','乌乌','Kkamang')};
function say(arr){arr.forEach(a=>dlg.push(a))}
function drawDialog(){const d=dlg[0],n=now(),crow=d.w.indexOf('crow')===0,a=Math.min(1,(n-(d.t0||(d.t0=n)))/0.25);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(40,24,56,'+(0.4*a)+')';ctx.fillRect(0,0,cv.width,cv.height);ctx.restore();
  const cx=crow?590:150,bx=crow?40:250,by=850;ctx.globalAlpha=a;drawChar(d.w,cx,1334-(1-a)*80,400,crow);
  ctx.fillStyle='rgba(60,30,80,.2)';rr(bx,by+8,460,250,40);ctx.fill();ctx.fillStyle='#FFFDF8';rr(bx,by,460,250,40);ctx.fill();
  ctx.beginPath();ctx.moveTo(crow?bx+420:bx+40,by+250);ctx.lineTo(crow?bx+470:bx-10,by+300);ctx.lineTo(crow?bx+360:bx+100,by+250);ctx.fill();
  ctx.fillStyle=crow?'#2E2A3A':'#F5A54A';rr(bx+26,by-24,170,48,24);ctx.fill();txt(NAME[crow?'crow':'mal'](),bx+111,by+1,26,'#fff','center',900,150);
  wrap(d.s,bx+230,by+70,29,INK,400,42);txt(t('▼ 터치','▼ 点击','▼ Tap'),bx+410,by+222+Math.sin(n*6)*3,20,SUB,'right',700);ctx.globalAlpha=1}
function toast(s){toastMsg={s,t0:now()}}
function tip(s,sec){tipMsg={s,until:now()+(sec||4)}}
function go(s){prevScene=scene;scene=s;btns=[]}
function burst(x,y,col,n,big){if(parts.length>320)return;const t0=now();for(let i=0;i<n;i++){const a=Math.random()*6.28,v=(big?220:140)+Math.random()*(big?520:340);
  parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-160,t0,life:0.55+Math.random()*0.45,col,sz:10+Math.random()*16,ty:Math.random()<0.35?'star':'blob',rot:Math.random()*6,vr:(Math.random()-0.5)*12,g:820})}}
function confetti(n){const t0=now(),C=['#FF6B81','#FFA348','#FFD43B','#3DDC97','#4DABFF','#B285FF','#fff'];for(let i=0;i<n&&parts.length<420;i++)parts.push({x:Math.random()*W,y:-40-Math.random()*300,vx:(Math.random()-0.5)*160,vy:150+Math.random()*250,t0,life:2+Math.random(),col:C[i%7],sz:14+Math.random()*12,ty:'conf',rot:Math.random()*6,vr:(Math.random()-0.5)*10,g:120})}
let rings=[],beams=[],flies=[],flashT=0,flashA=0,cheer=null,raysT=0,comboWord=null,crowPop=null;
function popCrow(id,msg){if(!RC.crow||dlg.length)return;crowPop={t0:now(),id,s:msg}}
function ring(x,y,col,max){rings.push({x,y,col,max:max||120,t0:now()})}
function star5(x,y,r){ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*0.45:r;ctx[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q)}ctx.closePath();ctx.fill()}
function twinkle(x,y,r){ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.quadraticCurveTo(x,y,x,y+r);ctx.quadraticCurveTo(x,y,x-r,y);ctx.quadraticCurveTo(x,y,x,y-r);ctx.fill()}
function flash(a){flashT=now();flashA=a}
const COMBO_W=[null,null,()=>t('좋아!','不错!','Nice!'),()=>t('멋져!','真棒!','Great!'),()=>t('대단해!','厉害!','Awesome!'),()=>t('환상적!','太神了!','Amazing!'),()=>t('말랑 폭발!','软软大爆发!','Jelly Fever!')];
const COMBO_C=['#fff','#fff','#7CF5B5','#4DABFF','#B285FF','#FF6B81','#FFD43B'];
function float(s,x,y,col,size){if(floats.length>10)floats.shift();floats.push({s,x,y,col:col||'#fff',size:size||44,t0:now()})}
let _ak='',_av=null;
function ana(){const key=st.g.join(',')+'|'+st.tray.map(p=>p?p.cells.map(q=>''+q.r+q.c+q.k).join(''):'-').join('/')+'|'+sel;if(key===_ak&&_av)return _av;
  const v={dead:new Set(Core.deadCells(st.g)),okNow:[],okAny:[],can:new Set(),clr:new Set()};
  for(let i=0;i<3;i++){const pc=st.tray[i];v.okNow[i]=!!pc&&Core.anchors(st.g,pc).length>0;v.okAny[i]=v.okNow[i]||(!!pc&&Core.fits(st.g,pc))}
  const pc=st.tray[sel];if(pc)for(const a of Core.anchors(st.g,pc)){const cs=Core.cellsOf(pc,a);cs.forEach(i=>v.can.add(i));const g=st.g.slice();cs.forEach((i,j)=>g[i]=pc.cells[j].k);if(Core.fullUnits(g).length)cs.forEach(i=>v.clr.add(i))}
  _ak=key;_av=v;return v}
function bow(x,y,r){ctx.save();ctx.translate(x,y);ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.lineWidth=r*0.28;ctx.fillStyle='#FF3D7F';
  [-1,1].forEach(d=>{ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(d*r,-r*0.72);ctx.lineTo(d*r,r*0.72);ctx.closePath();ctx.stroke();ctx.fill()});
  ctx.fillStyle='#FFD43B';ctx.beginPath();ctx.arc(0,0,r*0.36,0,7);ctx.stroke();ctx.fill();ctx.restore()}
const FLAVOR=[()=>t('딸기','草莓','Strawberry'),()=>t('오렌지','橙子','Orange'),()=>t('레몬','柠檬','Lemon'),()=>t('멜론','蜜瓜','Melon'),()=>t('소다','苏打','Soda'),()=>t('포도','葡萄','Grape')];
function goalText(g){return g.ty==='u'?t('줄·상자 '+g.n+'번 터뜨리기','消除行或方框 '+g.n+' 次','Pop '+g.n+' rows or boxes'):g.ty==='f'?t(FLAVOR[g.f]()+' 젤리 '+g.n+'개 모으기','收集 '+g.n+' 个'+FLAVOR[g.f]()+'果冻','Collect '+g.n+' '+FLAVOR[g.f]()+' jellies'):g.ty==='b'?t('까망이 '+g.n+'번 막기','拦截乌乌 '+g.n+' 次','Block Kkamang '+g.n+'x'):t('리본 젤리 '+g.n+'개 팔기','卖出 '+g.n+' 个蝴蝶结果冻','Sell '+g.n+' ribbon jellies')}
function goalPos(i){const gl=st.goals.length,gw=485/gl;return{x:235+gw*i+gw/2-34,y:175}}
let gflies=[],goalPop={};
function goalFly(ev){if(!st.goals)return;let n=0;st.goals.forEach((g,gi)=>{const P=goalPos(gi);
  if(g.ty==='f')ev.cleared.forEach(o=>{if(o.k===g.f&&n<14){const c=cellXY(o.i);gflies.push({k:o.k,x:c.x,y:c.y,tx:P.x,ty:P.y,gi,t0:now()+0.25+n*0.04});n++}});
  if(g.ty==='m'&&ev.marks)ev.marks.forEach(i=>{const c=cellXY(i);gflies.push({k:-1,x:c.x,y:c.y,tx:P.x,ty:P.y,gi,t0:now()+0.25+n*0.04});n++})})}
function saveRun(){if(!st||st.over||tutStep===1||tutStep===31)return;save.run={mode,sel,st};persist()}
function clearRun(){if(save.run){save.run=null}}
function resumeRun(){const r=save.run;mode=r.mode;st=r.st;sel=r.sel||0;resetFx();dlg=[];drag=null;hammerMode=false;overlay=null;tutStep=0;scoreShow=st.score;paused=true;go('play');track('run_resume',{mode,stage:st.stage});
  if(st.stage&&st.moves<=0&&!Core.goalsDone(st)){paused=false;overlay='out';st.revT=now()}else if(Core.isStuck(st)){paused=false;afterMove()}}
const STAR_STEP=12;const starTotal=()=>{let n=0;for(const k in (save.stars||{}))n+=save.stars[k];return n};const starChestReady=()=>Math.floor(starTotal()/STAR_STEP)>(save.starChest||0);
const AREA=[()=>t('바닷가 골목','海边小巷','Seaside alley'),()=>t('시장 거리','集市大街','Market street'),()=>t('등대 언덕','灯塔山坡','Lighthouse hill'),()=>t('분수 광장','喷泉广场','Fountain square'),()=>t('꽃길 공원','花径公园','Flower park'),()=>t('축제 거리','庆典大街','Festival road')];
const STREAK_MAX=3;
const STAGE_UNLOCK_ENDLESS=5;
const endlessOpen=()=>save.stage>STAGE_UNLOCK_ENDLESS;
function askStart(m){if(m==='stage'){lvAsk=save.stage;Snd.fx('ui');return}if(RC.boost&&save.tut&&boostLeft()>0&&save.games>=2){boostAsk=m;Snd.fx('ui')}else startGame(m)}
function resetFx(){crowPop=null;gflies=[];goalPop={};rings=[];beams=[];flies=[];cheer=null;comboWord=null;popT={};ghosts=[];parts=[];floats=[];bad=null;tipMsg=null;banner=null;hintShow=null}
function startGame(m,stage){boostAsk=false;lvAsk=0;mode=m||'endless';resetFx();dailyInit();clearRun();_ak='';
  const seed=mode==='daily'?parseInt(today().replace(/-/g,''),10):(Date.now()^Math.floor(Math.random()*1e9))>>>0;let pre=0;
  if(mode==='stage'){const s=stage||save.stage;pre=s===1&&!save.tut?1:s===2&&!save.tips.t2?2:s===3&&!save.tips.t3?3:0;save.tries=save.tries||{};const tr=save.tries[s]||0;
    st=Core.newState(seed,{stage:s,tutorial:pre,tries:pre?0:tr});st.extra=0;st.bonus=pre?0:Math.min(STREAK_MAX,save.streak||0);st.moves+=st.bonus;
    if(!RC.crow){st.crow=false;st.goals=st.goals.filter(g=>g.ty!=='b');if(!st.goals.length)st.goals=[{ty:'u',n:2,have:0}]}
    st.relief=RC.relief&&!pre&&tr>=RC.reliefAfter?RC.reliefMoves:0;st.moves+=st.relief;if(st.relief)track('relief',{stage:s,tries:tr})}
  else st=Core.newState(seed,{});
  tutKind=pre;tutCell=[0,17,8,16][pre];tutStep=pre===3?31:pre?1:0;
  dlg=[];sel=0;drag=null;hammerMode=false;paused=false;overlay=null;scoreShow=0;
  if(pre===1)say([{w:'mal_happy',s:t('안녕! 난 젤리 가게 주인 말랑이야. 오늘 첫 장사를 도와줘!','你好! 我是果冻店的店长软软，来帮我开张吧!','Hi! I am Mallang, the jelly shop owner. Help me open today!')},{w:'mal_point',s:t('반짝이는 칸을 눌러서 젤리를 진열대에 놓아 봐!','点一下发光的格子，把果冻摆上货架!','Tap the glowing cell to put a jelly on the shelf!')}]);
  else if(pre===2)say([{w:'mal_point',s:t('이번엔 굵은 선으로 나뉜 상자를 봐! 상자 안에도 같은 맛은 하나씩만 들어가.','这次看看粗线围成的方框! 方框里同口味也只能有一个。','Now look at the thick-lined boxes! Each flavor fits only once per box too.')},{w:'mal_happy',s:t('대신 상자 6칸을 다 채워도 팡! 빈 칸에 포도 젤리를 놓아 봐.','不过填满方框的6格也会消除! 把葡萄果冻放进空格试试。','But filling all 6 cells of a box pops it too! Put the grape jelly in the gap.')}]);
  else if(pre===3){save.tips.multi=1;say([{w:'mal_point',s:t('묶음 젤리가 나왔어! 아래 젤리를 한 번 더 누르면 방향이 돌아가.','出现了果冻组合! 再点一次下面的果冻就能旋转。','A jelly combo! Tap it again below to rotate it.')},{w:'mal_happy',s:t('세로로 돌려서 저 세로줄의 빈 두 칸에 쏙 넣어 봐!','把它转成竖的，放进那一列的两个空格里!','Turn it upright and drop it into the two gaps in that column!')}])}
  else if(mode==='stage')goalIntro=now();
  if(mode==='stage'&&st.relief)say([{w:'mal_point',s:t('이 판이 까다롭지? 이번엔 내가 '+st.relief+'번 더 줄게. 할 수 있어!','这关有点难吧? 这次我多给你'+st.relief+'步，加油!','Tricky one, right? Here are '+st.relief+' extra moves. You can do it!')}]);
  if(mode==='stage'&&st.stage===6&&!save.tips.glow){save.tips.glow=1;persist();say([{w:'mal_point',s:t('이제 반짝임 없이 직접 찾아볼까? 막히면 전구 힌트를 눌러!','这次不发光了，自己找找看吧! 卡住了就点灯泡提示!','No more glowing cells! Find the spots yourself. Stuck? Tap the bulb hint!')}])}
  if(mode==='stage'&&Object.keys(st.marks||{}).length&&!save.tips.mark){save.tips.mark=1;persist();say([{w:'mal_happy',s:t('리본이 달린 건 손님이 주문한 젤리야! 그 젤리가 있는 줄이나 상자를 터뜨려서 팔아 줘.','系着蝴蝶结的是客人预订的果冻! 把它所在的行或方框消除，就能卖出去。','Ribbon jellies are customer orders! Pop the row or box they sit in to sell them.')}])}
  go('play');track('game_start',{mode,stage:st.stage,seed:st.seed,tries:(save.tries&&save.tries[st.stage])||0});if(tutStep)track('tut_step',{step:pre*10+1})}
const fitsAny=pc=>pc&&Core.fits(st.g,pc);
function pickSel(){if(fitsAny(st.tray[sel]))return;for(let s=0;s<3;s++)if(fitsAny(st.tray[s])){sel=s;return}for(let s=0;s<3;s++)if(st.tray[s]){sel=s;return}}
function clearFx(cells,delay0,which,gain){const t0=now(),d0=(delay0||0)+0.07;
  (which||[]).forEach((w,j)=>beams.push({w,t0:t0+(delay0||0)+j*0.05}));
  cells.forEach((o,n)=>{const d=d0+n*0.022;ghosts.push({i:o.i,k:o.k,t0:t0+d});const p=cellXY(o.i);setTimeout(()=>{if(scene!=='play')return;burst(p.x,p.y,TC[o.k][0],6);ring(p.x,p.y,TC[o.k][0],70);Snd.fx('pop',n)},d*1000)});
  if(gain&&cells.length){const c=cellXY(cells[Math.floor(cells.length/2)].i);setTimeout(()=>{if(scene==='play')flies.push({x:c.x,y:c.y,v:gain,t0:now()})},(d0+cells.length*0.022)*1000)}}
// 판 위 칸 c를 덮는 놓을 수 있는 자리 찾기 (조각의 어느 칸이 c에 오든)
function anchorFor(pc,c){const N=Core.N,r=Math.floor(c/N),cc=c%N;for(const q of pc.cells){const a=(r-q.r)*N+(cc-q.c);if(r-q.r<0||cc-q.c<0)continue;if(Core.canPlace(st.g,pc,a))return a}return-1}
function dragAnchor(pc,x,y){const w=Math.max(...pc.cells.map(q=>q.c))+1,h=Math.max(...pc.cells.map(q=>q.r))+1;const c=cellAt(x-(w-1)*CS/2,y-(h-1)*CS/2);return c}
function showBad(pc,cell){if(cell<0)return;track('invalid_place',{stage:st.stage||0});const q=pc.cells[0];let cf=[];if(st.g[cell]===-1)cf=Core.conflicts(st.g,cell,q.k);bad={cells:cf,at:cell,k:q.k,t0:now()};Snd.fx('bad');vib();
  if(cf.length&&!save.tips.bad){save.tips.bad=1;persist()}tip(t('같은 맛은 가로·세로·상자 안에 하나씩만!','同口味在横行、竖列、方框里只能有一个!','One of each flavor per row, column and box!'),3)}
function tryPlace(slot,a,cellForBad){
  if(!st||overlay||paused||st.over)return;const pc=st.tray[slot];if(!pc)return;
  if(a<0||!Core.canPlace(st.g,pc,a)){showBad(pc,cellForBad!==undefined?cellForBad:a);return}
  const ev=Core.place(st,slot,a);hintShow=null;Snd.fx('place',ev.combo);vib();
  ev.cells.forEach(i=>{popT[i]=now()});const p=cellXY(ev.cells[0]);ring(p.x,p.y,'rgba(255,255,255,.9)',70);
  if(ev.units){clearFx(ev.cleared,0,ev.which,ev.gain-ev.cells.length);Snd.fx('clear',Math.min(6,ev.combo-1+ev.units));vib(ev.units>1);shakeT=now();shakeA=ev.units>1?18:9;comboPop=now();
    float('+'+(ev.gain-ev.cells.length),p.x,p.y-30,'#FFD43B',ev.units>1?72:56);
    const big=ev.units>1||ev.combo>=4;
    if(ev.combo>=2){const c=Math.min(6,ev.combo);comboWord={s:COMBO_W[c](),col:COMBO_C[c],t0:now()+0.15,n:ev.combo};setTimeout(()=>Snd.fx('combo',c),150)}
    const hasBox=ev.which.some(w=>w.t==='b');
    if(ev.units>1)banner={s:t(ev.units+'개 한꺼번에!',ev.units+'组齐消!',ev.units+' at once!'),t0:now()+0.1,rays:true};
    else if(hasBox&&!save.tips.boxpop){save.tips.boxpop=1;persist();banner={s:t('상자 완성!','方框完成!','Box complete!'),t0:now()+0.1,rays:true}}
    if(big){flash(0.5);confetti(ev.units>1?50:25);raysT=now();if(!dlg.length)cheer={t0:now(),s:ev.units>1?t('와아! 대박!','哇! 太厉害了!','Wow!'):t('계속 가자!','继续冲!','Keep going!')}}
    goalFly(ev);addProg('lines',ev.units);if(ev.units>1)addProg('multi',1);addProg('combo',ev.combo,true);save.totalLines+=ev.units}
  if(ev.intr){const q=cellXY(ev.intr.cell);
    if(ev.intr.type==='spawn'){Snd.fx('warn');if(save.tips.intr)popCrow('crow_throw',t('까악! 받아라!','嘎! 接招!','Caw! Catch!'));if(!save.tips.intr){save.tips.intr=1;persist();say([{w:'crow_laugh',s:t('까악! 3번 뒤에 저 칸에 내 젤리를 던져 버릴 테다!','嘎嘎! 3步之后我就把果冻扔到那个格子里!','Caw! In 3 moves I\'ll toss my jelly right there!')},{w:'mal_point',s:t('숫자가 0이 되기 전에 그 칸을 먼저 채우면 막을 수 있어! 막으면 보너스 점수!','在数字归零前抢先占住那个格子就能拦住它，还有奖励分!','Fill that cell before the number hits 0 to block it. Bonus points!')}])}}
    else if(ev.intr.type==='block'){Snd.fx('block');float(t('막았다! +15','拦截! +15','Blocked! +15'),q.x,q.y-20,'#7CF5B5',44);burst(q.x,q.y,'#7CF5B5',16,true);ring(q.x,q.y,'#7CF5B5',150);flash(0.25);addProg('block',1);popCrow('crow_angry',t('흥! 막혔잖아!','哼! 被拦住了!','Hmph! Blocked!'))}
    else{popT[ev.intr.cell]=now();Snd.fx('land');shakeT=now();shakeA=10;ring(q.x,q.y,'#2E2A3A',110);burst(q.x,q.y,'#5A4A6A',8);popCrow('crow_laugh',t('까악까악!','嘎嘎嘎!','Caw caw!'));if(ev.intr.cells&&ev.intr.cells.length)clearFx(ev.intr.cells,0.15,ev.intr.which,0)}}
  if(ev.levelUp){banner={s:t('레벨 ','等级 ','Level ')+Core.level(st)+'!',t0:now()+0.3,rays:true};setTimeout(()=>{Snd.fx('level');confetti(40)},300)}
  if(tutStep===1||tutStep===31){tutStep=2;tipMsg=null;track('tut_step',{step:tutKind*10+2});
    if(tutKind===1){save.tut=1;say([{w:'mal_happy',s:t('팡! 한 줄에 6가지 맛이 다 모이면 모둠 세트 완성!','砰! 一行凑齐6种口味就是一盒什锦果冻!','Pop! All 6 flavors in one line make a mixed box!')},
      {w:'mal_point',s:t('기억할 건 하나! 같은 맛은 가로줄에도 세로줄에도 딱 하나씩만 들어가.','只要记住一点! 同口味在横行和竖列里都只能有一个。','Just remember: each flavor fits only once in a row and once in a column.')},
      {w:'mal_idle',s:t('위쪽 목표를 정해진 횟수 안에 채우면 레벨 클리어야. 한 줄 더 터뜨려 봐!','在限定步数内完成上方的目标就过关。再消一行试试!','Reach the goal at the top within the move limit. Pop one more line!')}])}
    else if(tutKind===2){save.tips.t2=1;say([{w:'mal_happy',s:t('잘했어! 가로줄·세로줄·상자, 어느 것이든 꽉 채우면 터져.','真棒! 横行、竖列、方框，哪个填满都会消除。','Nice! Rows, columns and boxes all pop when full.')}])}
    else{save.tips.t3=1;say([{w:'mal_happy',s:t('완벽해! 묶음 젤리는 돌려 가며 딱 맞는 자리를 찾는 게 요령이야.','完美! 果冻组合要边旋转边找最合适的位置。','Perfect! Rotate combos to find the spot where they fit.')}])}
    persist()}
  if(!save.tips.multi&&st.tray.some(p=>p&&p.cells.length>1)){save.tips.multi=1;persist();say([{w:'mal_point',s:t('묶음 젤리가 나왔어! 아래 젤리를 한 번 더 누르면 방향이 돌아가.','出现了果冻组合! 再点一次下面的果冻就能旋转方向。','A jelly combo! Tap it again to rotate it.')}])}
  if(!save.tips.dead&&!tutKind&&ana().dead.size){save.tips.dead=1;persist();say([{w:'mal_point',s:t('X 표시는 어떤 맛도 못 들어가는 막힌 칸이야. 옆의 줄이나 상자를 터뜨리면 다시 열려!','打X的是放不进任何口味的死格。把旁边的行或方框消掉就能重新打开!','An X marks a cell no flavor can enter. Pop a nearby row or box to reopen it!')}])}
  if(ev.win){const S0=st;setTimeout(()=>{if(st===S0)winStage()},900);banner={s:t('클리어!','过关!','Clear!'),t0:now()+0.2,rays:true};Snd.fx('level');confetti(60);return}
  pickSel();saveRun();
  if(ev.out){const S0=st;setTimeout(()=>{if(st===S0&&!st.over&&scene==='play'){overlay='out';st.revT=now();Snd.fx('over');track('out_offer',{stage:st.stage})}},500);return}
  afterMove()}
function afterMove(){if(!Core.isStuck(st)){st.soft=false;return}
  if(save.hammer>0||save.reroll>0){st.soft=true;if(!save.tips.stuck){save.tips.stuck=1;persist();say([{w:'mal_sad',s:t('어쩌지, 놓을 곳이 없어! 아래 망치로 젤리 하나를 치우거나 새로고침으로 바꿔 봐.','糟糕，没地方放了! 用下面的锤子敲掉一个，或者刷新换一批吧。','Oh no, no room! Smash one with the hammer or reroll for new jellies.')}])}tip(t('놓을 곳이 없어요! 아래 아이템을 써 보세요','没有可放的位置了! 试试下面的道具','No moves left! Try an item below'),999)}
  else endOffer()}
function endOffer(){st.soft=false;tipMsg=null;if(!st.revived){overlay='revive';st.revT=now();track('revive_offer',{score:st.score})}else if(mode==='stage')failStage();else finish()}
function finish(){if(mode==='stage'){failStage();return}overlay=null;st.over=true;clearRun();newBest=mode==='endless'&&st.score>save.best;if(newBest)save.best=st.score;if(mode==='daily')save.daily.cbest=Math.max(save.daily.cbest,st.score);
  st.earn=Math.max(1,Math.floor((st.score/20+st.units)*coinBonus()));st.doubled=false;save.coins+=st.earn;save.games++;addProg('games',1);addProg('score',st.score,true);persist();resultT=now();Snd.fx(newBest?'level':'over');go('result');setTimeout(showInter,1600);parts=[];if(newBest)setTimeout(()=>confetti(80),700);
  track('game_end',{mode,score:st.score,units:st.units,turns:st.turn,level:Core.level(st)})}
function starsFor(){const d=Core.stageDef(st.stage),r=st.moves/d.moves;return r>=0.3?3:r>=0.12?2:1}
function winStage(){if(!st||scene!=='play'||overlay==='win')return;if(dlg.length){const S0=st;setTimeout(()=>{if(st===S0)winStage()},400);return}const s=st.stage,stars=starsFor();save.stars=save.stars||{};save.stars[s]=Math.max(save.stars[s]||0,stars);if(save.stage<=s){save.stage=s+1;save.streak=(save.streak||0)+1}clearRun();
  st.earn=Math.floor((12+s+stars*5+st.moves*2)*coinBonus());st.doubled=false;st.starsWon=stars;save.coins+=st.earn;save.games++;addProg('games',1);addProg('score',st.score,true);addProg('stage',1);if(save.tries)delete save.tries[s];persist();
  overlay='win';resultT=now();setTimeout(()=>confetti(70),300);track('stage_win',{stage:s,stars,left:st.moves,tries:(save.tries&&save.tries[s])||0});setTimeout(showInter,2200)}
function failStage(){if(!st)return;const s=st.stage;st.lostStreak=save.streak||0;save.streak=0;clearRun();save.tries=save.tries||{};save.tries[s]=(save.tries[s]||0)+1;st.earn=Math.max(1,Math.floor(st.score/40));save.coins+=st.earn;save.games++;addProg('games',1);persist();st.over=true;overlay='fail';resultT=now();track('stage_fail',{stage:s,tries:save.tries[s]});setTimeout(showInter,1600)}
function useHammer(i){if(st.g[i]===-1)return;const k=st.g[i],p=cellXY(i);Core.hammer(st,i);save.hammer--;persist();hammerMode=false;burst(p.x,p.y,TC[k][0],14);Snd.fx('land');vib(true);track('item_use',{item:'hammer'});if(st.soft)tipMsg=null;if(mode==='stage'&&Core.goalsDone(st)){st.over=true;winStage();return}pickSel();saveRun();afterMove()}
function useReroll(){Core.reroll(st);save.reroll--;persist();sel=0;Snd.fx('block');track('item_use',{item:'reroll'});if(st.soft)tipMsg=null;pickSel();saveRun();afterMove()}
function useHint(){const m=Core.botMove(st,true,0);if(!m){toast(t('놓을 곳이 없어요','没有可放的位置','No moves'));return}save.hint--;persist();for(let r=0;r<(m.ro||0);r++)st.tray[m.s]=Core.rotated(st.tray[m.s]);sel=m.s;hintShow={s:m.s,a:m.a,until:now()+5};Snd.fx('reward');track('item_use',{item:'hint'})}
function itemTap(kind){if(overlay||paused)return;
  if(save[kind]<=0){showAd('item_'+kind,()=>{save[kind]++;persist();toast(kind==='hint'?t('힌트 +1','提示 +1','Hint +1'):rwText(kind==='hammer'?{h:1}:{r:1}))});return}
  if(kind==='hammer'){hammerMode=!hammerMode;if(hammerMode)tip(t('없앨 젤리를 누르세요','点一下要敲掉的果冻','Tap a jelly to smash'),5);else if(!st.soft)tipMsg=null}else if(kind==='hint'){hammerMode=false;useHint()}else{hammerMode=false;useReroll()}}
function rotateSel(s){const pc=st.tray[s];if(!pc||pc.cells.length<2)return;st.tray[s]=Core.rotated(pc);rotT[s]=now();Snd.fx('ui');hintShow=null;if(tutStep===31)tutStep=1}

/* ===== 10. 화면 ===== */
function drawBoard(){
  const n=now(),pc=st.tray[sel],N=Core.N,glow=st.glow&&(!st.stage?Core.level(st)<=2:true)&&!hammerMode&&pc&&!overlay;
  ctx.fillStyle='rgba(59,42,74,.25)';rr(BX-16,BY-4,BS+32,BS+36,44);ctx.fill();ctx.fillStyle='#6B4331';rr(BX-16,BY-16,BS+32,BS+32,44);ctx.fill();
  // 상자(2x3) 바탕을 번갈아 칠해 상자가 한눈에 보이게
  for(let b=0;b<6;b++){const bx=BX+(b%2)*3*CS,by=BY+Math.floor(b/2)*2*CS;ctx.fillStyle=(b+Math.floor(b/2))%2?'rgba(255,230,200,.10)':'rgba(0,0,0,.10)';rr(bx+2,by+2,3*CS-4,2*CS-4,20);ctx.fill()}
  // 한 칸만 남은 줄·상자는 금빛으로 숨쉬듯
  Core.UNITS.forEach((u,ui)=>{let emp=-1,cnt=0;u.cells.forEach(i=>{if(st.g[i]!==-1)cnt++;else emp=i});if(cnt!==N-1)return;const pu=0.5+0.5*Math.sin(n*5+ui);ctx.save();ctx.strokeStyle='#FFE066';ctx.lineWidth=6;ctx.globalAlpha=0.35+0.45*pu;
    if(u.t==='r')rr(BX+3,BY+u.n*CS+3,BS-6,CS-6,24);else if(u.t==='c')rr(BX+u.n*CS+3,BY+3,CS-6,BS-6,24);else rr(BX+(u.n%2)*3*CS+3,BY+Math.floor(u.n/2)*2*CS+3,3*CS-6,2*CS-6,24);ctx.stroke();ctx.restore()});
  const A=ana(),dead=A.dead,can=glow?A.can:null,clearCells=A.clr;
  for(let i=0;i<N*N;i++){const p=cellXY(i);ctx.fillStyle='#8A5B44';rr(p.x-CS/2+5,p.y-CS/2+5,CS-10,CS-10,20);ctx.fill();
    if(st.g[i]===-1){
      if(can&&can.has(i)){const pu=0.5+0.5*Math.sin(n*5+i*0.5),wc=clearCells.has(i);ctx.fillStyle='#FFE9A8';ctx.globalAlpha=wc?0.45+0.3*pu:0.16+0.1*pu;rr(p.x-CS/2+5,p.y-CS/2+5,CS-10,CS-10,20);ctx.fill();ctx.globalAlpha=1}
      if(dead.has(i)){ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x-12,p.y-12);ctx.lineTo(p.x+12,p.y+12);ctx.moveTo(p.x+12,p.y-12);ctx.lineTo(p.x-12,p.y+12);ctx.stroke()}}
    else{const a=popT[i]?Math.min(1,(n-popT[i])/0.35):1;let sx=1+Math.sin(n*2.6+i*0.9)*0.018,sy=1-Math.sin(n*2.6+i*0.9)*0.018;
      if(a<1){const e=Math.sin(a*Math.PI*2.5)*(1-a);sx=1+e*0.28;sy=1-e*0.28;if(a<0.12){sx*=0.7+a*2.5;sy*=0.7+a*2.5}}
      const wob=hammerMode?Math.sin(n*14+i)*0.03:0;ctx.save();ctx.translate(p.x,p.y+(1-sy)*TS*0.4);ctx.rotate(wob);ctx.scale(sx,sy);drawTile(st.g[i],0,0,TS,1,1);ctx.restore();
      if(st.marks&&st.marks[i]){const pu=0.5+0.5*Math.sin(n*4+i);ctx.strokeStyle='rgba(255,224,102,'+(0.5+0.4*pu)+')';ctx.lineWidth=5;rr(p.x-CS/2+5,p.y-CS/2+5,CS-10,CS-10,20);ctx.stroke();bow(p.x+CS*0.27,p.y-CS*0.27,17)}}}
  // 굵은 상자 선
  ctx.strokeStyle='#4A2C1E';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(BX+3*CS,BY+6);ctx.lineTo(BX+3*CS,BY+BS-6);[2,4].forEach(r=>{ctx.moveTo(BX+6,BY+r*CS);ctx.lineTo(BX+BS-6,BY+r*CS)});ctx.stroke();
  if(st.intr){const it=st.intr,p=cellXY(it.cell),pu=0.5+0.5*Math.sin(n*7);drawTile(it.k,p.x,p.y-6-pu*6,TS*0.8,0.35+0.3*pu);
    {const im=IMG.crow_throw||IMG.crow_laugh;if(im){const h=60,w=h*im.width/im.height;ctx.drawImage(im,p.x-CS/2-6,p.y-CS/2-14,w,h)}}
    ctx.fillStyle='#FF3B3B';ctx.beginPath();ctx.arc(p.x+CS*0.3,p.y-CS*0.3,21,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();txt(it.t,p.x+CS*0.3,p.y-CS*0.3+1,28,'#fff')}
  // 끌기 미리보기
  if(drag&&drag.moved&&st.tray[drag.slot]){const q=st.tray[drag.slot],c=dragAnchor(q,drag.x,drag.y-120);if(c>=0){let a=-1;const r0=Math.floor(c/N),c0=c%N;a=r0*N+c0;const cs=Core.cellsOf(q,a),ok=cs&&Core.canPlace(st.g,q,a);
      if(cs)cs.forEach((i,j)=>{const p=cellXY(i);ctx.fillStyle=ok?'rgba(124,245,181,.45)':'rgba(255,90,90,.35)';rr(p.x-CS/2+4,p.y-CS/2+4,CS-8,CS-8,20);ctx.fill();if(ok)drawTile(q.cells[j].k,p.x,p.y,TS,0.55)})}}
  // 힌트
  if(hintShow&&n<hintShow.until&&st.tray[hintShow.s]){const q=st.tray[hintShow.s],cs=Core.cellsOf(q,hintShow.a),pu=0.5+0.5*Math.sin(n*8);if(cs)cs.forEach((i,j)=>{const p=cellXY(i);drawTile(q.cells[j].k,p.x,p.y,TS,0.35+0.35*pu);ctx.strokeStyle='#FFE066';ctx.lineWidth=7;rr(p.x-CS/2+4,p.y-CS/2+4,CS-8,CS-8,20);ctx.stroke()})}
  ghosts=ghosts.filter(g=>n-g.t0<0.28);ghosts.forEach(g=>{const p=cellXY(g.i),b=n-g.t0;
    if(b<0){const w=Math.min(1,(b+0.07)/0.07);drawTile(g.k,p.x,p.y,TS,1,1+w*0.12);ctx.fillStyle='rgba(255,255,255,'+(0.75*w)+')';rr(p.x-TS/2*1.12,p.y-TS/2*1.12,TS*1.12,TS*1.12,26);ctx.fill()}
    else{const a=b/0.28;ctx.fillStyle='rgba(255,255,255,'+(0.9*(1-a))+')';rr(p.x-CS/2,p.y-CS/2,CS,CS,22);ctx.fill();drawTile(g.k,p.x,p.y,TS,1-a,1.12+a*0.5)}});
  beams=beams.filter(b=>n-b.t0<0.45);beams.forEach(b=>{const a=(n-b.t0)/0.45;if(a<0)return;const w=b.w,e=Math.min(1,a*3);ctx.save();ctx.globalAlpha=(1-a)*0.9;
    if(w.t==='b'){const bx=BX+(w.n%2)*3*CS,by=BY+Math.floor(w.n/2)*2*CS;ctx.fillStyle='#fff';ctx.globalAlpha=(1-a)*0.7;rr(bx-a*20,by-a*20,3*CS+a*40,2*CS+a*40,24);ctx.fill();ctx.restore();return}
    const g=w.t==='r'?ctx.createLinearGradient(BX,0,BX+BS,0):ctx.createLinearGradient(0,BY,0,BY+BS);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(0.5,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;
    const th=CS*(0.5+0.7*(1-a));if(w.t==='r'){const cy=BY+w.n*CS+CS/2;ctx.fillRect(W/2-BS*e/2-20,cy-th/2,BS*e+40,th)}else{const cx=BX+w.n*CS+CS/2;ctx.fillRect(cx-th/2,BY+BS/2-BS*e/2-20,th,BS*e+40)}ctx.restore()});
  if(bad){const a=(n-bad.t0)/0.7;if(a>=1)bad=null;else{ctx.strokeStyle='rgba(255,70,70,'+(1-a)+')';ctx.lineWidth=8;const q=cellXY(bad.at);bad.cells.forEach(c=>{const p=cellXY(c);rr(p.x-CS/2+6,p.y-CS/2+6,CS-12,CS-12,22);ctx.stroke();ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke()});drawTile(bad.k,q.x+Math.sin(a*40)*8,q.y,TS,0.5*(1-a))}}
}
function drawTutHand(){const n=now();
  if((tutStep===1||tutStep===31)&&!dlg.length){const p=tutStep===31?{x:TRAY_X[0],y:TRAY_Y-10}:cellXY(tutCell),b=Math.sin(n*5)*10;
    if(tutStep===1&&tutKind===3){const p2=cellXY(tutCell+6);ctx.strokeStyle='#FFE066';ctx.lineWidth=7;rr(p.x-CS/2+4,p.y-CS/2+4,CS-8,2*CS-8,22);ctx.stroke()}
    if(tutStep===31)tip(t('젤리를 한 번 더 눌러 돌려 봐!','再点一次果冻，把它转过来!','Tap the jelly again to rotate!'),0.5);
    if(IMG.hand){const w=130*IMG.hand.width/IMG.hand.height*1.2;ctx.drawImage(IMG.hand,p.x-w*0.3,p.y+10+b,w,156)}else{ctx.save();ctx.translate(p.x+34,p.y+52+b);ctx.fillStyle='#fff';ctx.strokeStyle='#3B2A4A';ctx.lineWidth=5;rr(-17,-34,34,72,17);ctx.fill();ctx.stroke();rr(-34,14,68,54,22);ctx.fill();ctx.stroke();ctx.restore()}}}
function drawPiece(pc,cx,cy,cs,alpha,sc){if(cs===PCS)cs=[0,88,66,50][pc.cells.length];const w=Math.max(...pc.cells.map(q=>q.c))+1,h=Math.max(...pc.cells.map(q=>q.r))+1;pc.cells.forEach(q=>drawTile(q.k,cx+(q.c-(w-1)/2)*cs,cy+(q.r-(h-1)/2)*cs,cs-4,alpha,sc))}
function drawTray(){const n=now();ctx.fillStyle='rgba(255,255,255,.55)';rr(40,TRAY_Y-95,670,190,50);ctx.fill();
  for(let s=0;s<3;s++){const pc=st.tray[s];if(!pc)continue;if(drag&&drag.moved&&drag.slot===s)continue;const A=ana(),okNow=A.okNow[s],okAny=A.okAny[s],isSel=s===sel&&!hammerMode;
    const y=TRAY_Y-(isSel?10+Math.sin(n*4)*3:0),rt=rotT[s]?Math.max(0,1-(n-rotT[s])/0.2):0;
    if(isSel){ctx.strokeStyle='#FF6B81';ctx.lineWidth=6;rr(TRAY_X[s]-95,y-82,190,164,40);ctx.stroke()}
    ctx.save();ctx.translate(TRAY_X[s],y);ctx.rotate(-rt*Math.PI/2);drawPiece(pc,0,0,PCS,okAny?1:0.3,isSel?1.05:0.95);ctx.restore();
    if(pc.cells.length>1){ctx.fillStyle=isSel?'#FF6B81':'rgba(59,42,74,.55)';ctx.beginPath();ctx.arc(TRAY_X[s]+76,y-60,19,0,7);ctx.fill();icon('reroll',TRAY_X[s]+76,y-60,10,'#fff')}
    if(!okAny){ctx.strokeStyle='#E5484D';ctx.lineWidth=10;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(TRAY_X[s]-26,y-26);ctx.lineTo(TRAY_X[s]+26,y+26);ctx.moveTo(TRAY_X[s]+26,y-26);ctx.lineTo(TRAY_X[s]-26,y+26);ctx.stroke()}
    else if(!okNow&&isSel){txt(t('돌려 봐!','转一下!','Rotate!'),TRAY_X[s],y+72,22,'#FF6B81','center',900)}}
  // 다음 조각
  if(st.next){txt(t('다음','下一个','Next'),62,918,22,SUB,'left',800);st.next.slice(0,3).forEach((pc,i)=>{if(pc)drawPiece(pc,175+i*90,918,20,0.8,1)})}
  if(drag&&drag.moved&&st.tray[drag.slot])drawPiece(st.tray[drag.slot],drag.x,drag.y-120,CS*0.92,0.95,1.02)}
function drawItems(){const y=1158;[['hammer',40,t('망치','锤子','Hammer')],['reroll',270,t('새로고침','刷新','Reroll')],['hint',500,t('힌트','提示','Hint')]].forEach(a=>{const n=save[a[0]]||0,on=a[0]==='hammer'&&hammerMode,pulse=st.soft&&n>0&&a[0]!=='hint'?Math.sin(now()*8)*4:0;
    btn(a[1],y-pulse,210,84,a[2],()=>itemTap(a[0]),{col:on?'#FFD43B':'#fff',dark:on?'#D9A900':'#D9C7B8',tc:INK,icon:a[0],size:28});
    ctx.fillStyle=n>0?'#3B2A4A':'#FF6B81';ctx.beginPath();ctx.arc(a[1]+194,y+8-pulse,24,0,7);ctx.fill();txt(n>0?n:'AD',a[1]+194,y+9-pulse,n>0?26:19,'#fff')});
  if(st.soft)btn(255,1262,240,60,t('그만하기','结束本局','End game'),()=>endOffer(),{col:'#B9A9C9',dark:'#978AA8',size:26})}
function goalIcon(g,x,y,sz){if(g.ty==='f')drawTile(g.f,x,y,sz);else if(g.ty==='m'){ctx.fillStyle='#FFF1DE';rr(x-sz/2,y-sz/2,sz,sz,sz*0.26);ctx.fill();bow(x,y,sz*0.36)}else if(g.ty==='b'){if(IMG.crow_laugh){const im=IMG.crow_laugh,h=sz*1.1,w=h*im.width/im.height;ctx.drawImage(im,x-w/2,y-h/2,w,h)}else drawChar('crow_laugh',x,y+sz/2,sz)}
  else{ctx.fillStyle='#FF6B81';rr(x-sz/2,y-sz*0.18,sz,sz*0.36,sz*0.18);ctx.fill();ctx.fillStyle='#4DABFF';rr(x-sz*0.18,y-sz/2,sz*0.36,sz,sz*0.18);ctx.fill()}}
function drawHud(){const n=now(),lv=Core.level(st);
  scoreShow+=(st.score-scoreShow)*0.2;if(Math.abs(st.score-scoreShow)<0.6)scoreShow=st.score;
  ctx.fillStyle='rgba(255,255,255,.7)';rr(30,34,76,76,26);ctx.fill();icon('pause',68,72,22,INK);hit(20,24,100,100,()=>{paused=true;Snd.fx('ui')});
  const cp=Math.max(0,1-(n-comboPop)/0.3);
  if(mode==='stage'){const d=Core.stageDef(st.stage);txt(t('레벨 ','关卡 ','Level ')+st.stage,W/2,62,36,INK,'center',900);if(d.hard){ctx.fillStyle='#E5484D';rr(W/2+90,44,110,38,19);ctx.fill();txt(t('어려움','困难','Hard'),W/2+145,64,22,'#fff','center',900)}
    txt(Math.round(scoreShow),720,64,30,SUB,'right',800);
    // 남은 횟수
    const low=st.moves<=5,pu=low?1+Math.sin(n*8)*0.06:1;ctx.fillStyle=low?'#FF6B81':'#fff';rr(30,120,190,110,34);ctx.fill();txt(t('남은 횟수','剩余步数','Moves'),125,145,22,low?'#fff':SUB,'center',800);
    ctx.save();ctx.translate(125,195);ctx.scale(pu,pu);txt(st.moves,0,0,58,low?'#fff':INK,'center',900);ctx.restore();
    // 목표
    ctx.fillStyle='rgba(255,255,255,.85)';rr(235,120,485,110,34);ctx.fill();const gl=st.goals.length,gw=485/gl;
    st.goals.forEach((g,i)=>{const x=235+gw*i+gw/2,done=g.have>=g.n,left=Math.max(0,g.n-g.have);goalIcon(g,x-34,175,54);
      if(done){ctx.fillStyle='#3DDC97';ctx.beginPath();ctx.arc(x+22,175,22,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x+11,176);ctx.lineTo(x+19,184);ctx.lineTo(x+33,166);ctx.stroke()}else{const gp=goalPop[i]?Math.max(0,1-(n-goalPop[i])/0.25):0;txt(left,x+24,177,40*(1+gp*0.4),gp?'#FF6B81':INK,'center',900)}});
    if(goalIntro&&n-goalIntro<1.6&&!dlg.length){const a=(n-goalIntro)/1.6;ctx.save();ctx.globalAlpha=a>0.8?(1-a)*5:1;ctx.fillStyle='rgba(59,42,74,.85)';rr(105,520,540,150,40);ctx.fill();txt(t('레벨 ','关卡 ','Level ')+st.stage,W/2,565,40,'#fff','center',900);txt(st.bonus?t('연승 보너스 +'+st.bonus+'번! 총 '+st.moves+'번','连胜奖励 +'+st.bonus+'步! 共'+st.moves+'步','Streak bonus +'+st.bonus+'! '+st.moves+' moves'):t(st.moves+'번 안에 목표 달성!','在'+st.moves+'步内完成目标!','Reach the goals in '+st.moves+' moves!'),W/2,622,28,'#FFE066','center',800,500);ctx.restore()}}
  else{txt(mode==='daily'?t('오늘의 도전','今日挑战','Daily'):t('최고 ','最高 ','Best ')+Math.max(save.best,st.score),720,58,28,SUB,'right',700);
    if(mode==='daily')txt(t('오늘 최고 ','今日最高 ','Today ')+Math.max(save.daily.cbest,st.score),720,94,24,SUB,'right',700);
    txt(Math.round(scoreShow),W/2,105,88*(1+cp*0.15),INK,'center',900);
    txt('Lv.'+lv,205,190,30,INK,'right',900);ctx.fillStyle='rgba(59,42,74,.15)';rr(222,179,300,22,11);ctx.fill();const f=(st.units%5)/5;if(f>0){ctx.fillStyle='#FF6B81';rr(222,179,300*f,22,11);ctx.fill()}}
  if(st.combo>1){ctx.save();ctx.translate(mode==='stage'?620:615,mode==='stage'?100:190);ctx.scale(1+cp*0.5,1+cp*0.5);ctx.fillStyle='#FF6B81';rr(-78,-22,156,44,22);ctx.fill();txt(t('콤보 x','连击 x','Combo x')+st.combo,0,1,25,'#fff');ctx.restore()}
  if(tipMsg&&n<tipMsg.until){ctx.font='700 27px '+FONT;const w=Math.min(700,ctx.measureText(tipMsg.s).width+56);ctx.fillStyle='rgba(59,42,74,.9)';rr(W/2-w/2,955-22,w,46,23);ctx.fill();txt(tipMsg.s,W/2,956,27,'#fff','center',700,w-36)}}
function drawFx(){const n=now();
  gflies=gflies.filter(f=>{const a=(n-f.t0)/0.5;if(a<0)return true;if(a>=1){goalPop[f.gi]=n;Snd.fx('pop',6);return false}const e=a*a*(3-2*a),x=f.x+(f.tx-f.x)*e,y=f.y+(f.ty-f.y)*e-Math.sin(a*Math.PI)*90,sz=TS*(1-0.45*e);if(f.k>=0)drawTile(f.k,x,y,sz,1,1);else bow(x,y,sz*0.3);return true});
  rings=rings.filter(r=>n-r.t0<0.4);rings.forEach(r=>{const a=(n-r.t0)/0.4;ctx.globalAlpha=1-a;ctx.strokeStyle=r.col;ctx.lineWidth=10*(1-a)+1;ctx.beginPath();ctx.arc(r.x,r.y,r.max*(0.2+0.8*Math.sqrt(a)),0,7);ctx.stroke()});ctx.globalAlpha=1;
  parts=parts.filter(p=>n-p.t0<p.life);parts.forEach(p=>{const a=(n-p.t0);if(a<0)return;const k=1-a/p.life,x=p.x+p.vx*a,y=p.y+p.vy*a+p.g*0.5*a*a*(p.ty==='conf'?1:1.2);ctx.globalAlpha=p.ty==='conf'?Math.min(1,k*3):k;ctx.fillStyle=p.col;
    if(p.ty==='star'){star5(x,y,p.sz*0.7*(0.4+k))}else if(p.ty==='conf'){ctx.save();ctx.translate(x+Math.sin(a*4+p.rot)*20,y);ctx.rotate(p.rot+a*p.vr);ctx.scale(1,Math.cos(a*8+p.rot));ctx.fillRect(-p.sz/2,-p.sz/4,p.sz,p.sz/2);ctx.restore()}
    else{ctx.beginPath();ctx.arc(x,y,p.sz*0.5*(0.3+0.7*k),0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.6)';ctx.beginPath();ctx.arc(x-p.sz*0.15,y-p.sz*0.15,p.sz*0.15*k,0,7);ctx.fill()}});ctx.globalAlpha=1;
  flies=flies.filter(f=>n-f.t0<0.55);flies.forEach(f=>{const a=(n-f.t0)/0.55,e=a*a*(3-2*a),x=f.x+(W/2-f.x)*e,y=f.y+(112-f.y)*e-Math.sin(a*Math.PI)*120;
    ctx.fillStyle='#FFE066';ctx.globalAlpha=0.9;twinkle(x,y,26*(1-a*0.5));ctx.globalAlpha=1;if(a>0.92&&!f.hit){f.hit=1;comboPop=now();Snd.fx('coin')}});
  if(comboWord){const a=(n-comboWord.t0)/1.0;if(a>=1)comboWord=null;else if(a>=0){const sc=a<0.18?0.3+Math.sin(a/0.18*Math.PI/2)*0.9:1.2-0.2*Math.min(1,(a-0.18)*4);ctx.save();ctx.globalAlpha=a>0.7?(1-a)/0.3:1;ctx.translate(W/2,BY+95-a*30);ctx.scale(sc,sc);ctx.rotate(Math.sin(a*20)*0.03);
    ctx.lineJoin='round';ctx.font='900 '+(56+Math.min(comboWord.n,8)*4)+'px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=14;ctx.strokeStyle='#3B2A4A';ctx.strokeText(comboWord.s,0,0);ctx.fillStyle=comboWord.col;ctx.fillText(comboWord.s,0,0);
    ctx.fillStyle='rgba(255,255,255,.55)';ctx.font='900 '+(56+Math.min(comboWord.n,8)*4)+'px '+FONT;ctx.save();ctx.beginPath();ctx.rect(-400,-60,800,34);ctx.clip();ctx.fillText(comboWord.s,0,0);ctx.restore();ctx.restore()}}
  floats=floats.filter(f=>n-f.t0<1);floats.forEach(f=>{const a=n-f.t0;ctx.globalAlpha=Math.min(1,(1-a)*2.5);ctx.lineWidth=8;ctx.strokeStyle='#3B2A4A';ctx.lineJoin='round';ctx.font='900 '+f.size+'px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText(f.s,f.x,f.y-a*90);ctx.fillStyle=f.col;ctx.fillText(f.s,f.x,f.y-a*90)});ctx.globalAlpha=1;
  if(banner){const a=(n-banner.t0)/1.3;if(a>=1)banner=null;else if(a>=0){const sc=a<0.15?Math.sin(a/0.15*Math.PI/2)*1.08:1;ctx.save();ctx.globalAlpha=a>0.75?(1-a)*4:1;ctx.translate(W/2,BY+BS/2);
    if(banner.rays){ctx.save();ctx.rotate(n*0.8);for(let i=0;i<14;i++){ctx.rotate(Math.PI/7);ctx.fillStyle=i%2?'rgba(255,230,120,.22)':'rgba(255,255,255,.18)';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-70,-520);ctx.lineTo(70,-520);ctx.fill()}ctx.restore();for(let i=0;i<6;i++){const q=n*2+i;ctx.fillStyle='#fff';twinkle(Math.cos(q)*320,Math.sin(q*1.3)*120,14+6*Math.sin(q*3))}}
    ctx.scale(sc,sc);ctx.rotate(-0.05);ctx.fillStyle='#FFD43B';rr(-290,-64,580,128,40);ctx.fill();ctx.strokeStyle='#3B2A4A';ctx.lineWidth=8;ctx.stroke();txt(banner.s,0,3,64,INK,'center',900,520);ctx.restore()}}}
function drawOverFx(){const n=now();
  if(crowPop){const a=(n-crowPop.t0)/1.5;if(a>=1||dlg.length)crowPop=null;else{const s=a<0.15?a/0.15:a>0.8?(1-a)/0.2:1,x=-110+200*Math.sin(s*Math.PI/2);ctx.save();ctx.globalAlpha=Math.min(1,s*1.5);drawChar(crowPop.id,x,BY+150,190);ctx.fillStyle='#fff';rr(x+70,BY-70,250,70,35);ctx.fill();ctx.beginPath();ctx.moveTo(x+90,BY-12);ctx.lineTo(x+70,BY+20);ctx.lineTo(x+120,BY-8);ctx.fill();txt(crowPop.s,x+195,BY-35,28,'#3B2A4A','center',900,220);ctx.restore()}}
  if(flashA&&n-flashT<0.25){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(255,255,255,'+(flashA*(1-(n-flashT)/0.25))+')';ctx.fillRect(0,0,cv.width,cv.height);ctx.restore()}
  if(cheer){const a=(n-cheer.t0)/1.6;if(a>=1||dlg.length)cheer=null;else{const s=a<0.15?a/0.15:a>0.8?(1-a)/0.2:1,x=W+60-200*Math.sin(s*Math.PI/2);ctx.save();ctx.globalAlpha=Math.min(1,s*1.5);drawChar('mal_happy',x,1334,270,true);
    ctx.fillStyle='#fff';rr(x-330,1060,240,74,37);ctx.fill();ctx.beginPath();ctx.moveTo(x-110,1120);ctx.lineTo(x-80,1150);ctx.lineTo(x-140,1128);ctx.fill();txt(cheer.s,x-210,1098,30,'#FF6B81','center',900,210);ctx.restore()}}}
function drawToast(){if(!toastMsg)return;const a=now()-toastMsg.t0;if(a>2.2){toastMsg=null;return}ctx.globalAlpha=Math.min(1,(2.2-a)*3);ctx.font='700 28px '+FONT;const w=Math.min(690,ctx.measureText(toastMsg.s).width+60);ctx.fillStyle='rgba(59,42,74,.94)';rr(W/2-w/2,1210,w,64,32);ctx.fill();txt(toastMsg.s,W/2,1243,28,'#fff','center',700,w-40);ctx.globalAlpha=1}
function header(title,back){btn(30,40,84,76,'',back||(()=>go('home')),{col:'#fff',dark:'#D9C7B8',r:28});icon('back',72,78,20,INK);txt(title,W/2,80,50,INK,'center',900,480)}

function playScreen(){const n=now();drawBg(mode==='stage'?1+Math.floor((st.stage-1)/10):Core.level(st));const sh=save.shake&&n-shakeT<0.25?(1-(n-shakeT)/0.25)*shakeA:0;
  ctx.save();if(sh)ctx.translate((Math.random()-0.5)*sh,(Math.random()-0.5)*sh);drawHud();drawBoard();drawTray();drawItems();drawTutHand();drawFx();ctx.restore();drawOverFx();
  if(dlg.length&&!overlay&&!paused)drawDialog();
  if(overlay==='revive'||overlay==='out'){const isOut=overlay==='out';dim();if(adOv||adBusy)st.revT=now()-(st.revF||0);else st.revF=now()-st.revT;const T=isOut?8:6;if(!adOv&&!adBusy&&now()-st.revT>T+0.5){finish();return}
    panel(85,360,580,640);drawChar('mal_sad',W/2,380,190);const left=Math.max(0,T-(now()-st.revT));
    if(isOut){txt(t('횟수가 다 떨어졌어!','步数用完了!','Out of moves!'),W/2,430,40,INK,'center',900,520);
      if(save.streak>0){const pz=1+Math.sin(now()*7)*0.04;ctx.save();ctx.translate(W/2,482);ctx.scale(pz,pz);txt(t('포기하면 '+save.streak+'연승이 끊겨요!','放弃就会中断'+save.streak+'连胜!','Give up and lose your '+save.streak+'-win streak!'),0,0,27,'#E5484D','center',900,520);ctx.restore()}else txt(t('조금만 더 하면 돼요','就差一点点了','So close!'),W/2,480,26,SUB,'center',700);const gl=st.goals.length;st.goals.forEach((g,i)=>{const x=W/2+(i-(gl-1)/2)*150,left2=Math.max(0,g.n-g.have);goalIcon(g,x-28,560,64);if(left2)txt(left2,x+38,562,44,'#FF6B81','center',900);else txt('✓',x+38,562,44,'#1FAE70','center',900)});
      const pu2=1+Math.sin(now()*6)*0.03;ctx.save();ctx.translate(W/2,690);ctx.scale(pu2,pu2);ctx.translate(-W/2,-690);
      btn(135,640,480,100,t('광고 보고 +5번','看广告 +5步','+5 moves (ad)'),()=>showAd('moves5',()=>{overlay=null;st.moves+=5;st.extra++;Snd.fx('reward');flash(0.3);toast(t('+5번!','+5步!','+5 moves!'));saveRun();afterMove()}),{icon:'play',col:'#3DDC97',dark:'#1FAE70',size:34});ctx.restore();
      const cost=300,ok=save.coins>=cost;btn(185,765,380,72,'',()=>{if(!ok){toast(t('코인이 부족해요','金币不足','Not enough coins'));return}save.coins-=cost;overlay=null;st.moves+=5;Snd.fx('coin');saveRun();afterMove()},{col:ok?'#F5A54A':'#D9C7B8',dark:ok?'#C97D2B':'#B9A9A0',r:36});
      txt('+5',265,801,30,'#fff','center',900);coinIcon(360,800,20);txt(cost,390,802,30,'#fff','left',900)}
    else{const gap=save.best-st.score;txt(t('어쩌지, 놓을 곳이 없어!','糟糕，没地方放了!','Oh no, no room left!'),W/2,430,40,INK,'center',900,520);txt(mode==='stage'?t('레벨 ','关卡 ','Level ')+st.stage:st.score,W/2,520,mode==='stage'?60:92,'#FF6B81','center',900);
      if(mode==='endless'&&save.best>0&&gap>0&&gap<=Math.max(80,save.best*0.5)){const pu=1+Math.sin(now()*8)*0.05;ctx.save();ctx.translate(W/2,605);ctx.scale(pu,pu);ctx.fillStyle='#FFE066';rr(-230,-28,460,56,28);ctx.fill();txt(t('최고 기록까지 '+gap+'점!','距离最高纪录还差 '+gap+' 分!','Only '+gap+' to your best!'),0,2,30,'#D9415A','center',900,420);ctx.restore()}
      else txt(t('가장 많이 찬 3줄을 비우고 이어서 해요','清空最满的3行后继续','Clear the 3 fullest rows and keep going'),W/2,605,26,SUB,'center',600,520);
      const pu2=1+Math.sin(now()*6)*0.03;ctx.save();ctx.translate(W/2,705);ctx.scale(pu2,pu2);ctx.translate(-W/2,-705);
      btn(135,655,480,100,t('광고 보고 이어하기','看广告继续','Watch ad to continue'),()=>showAd('revive',()=>{overlay=null;clearFx(Core.revive(st),0,[],0);Snd.fx('clear',3);flash(0.4);confetti(30);sel=0;pickSel();afterMove()}),{icon:'play',size:36});ctx.restore()}
    ctx.strokeStyle='#FF6B81';ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.arc(W/2,880,32,-Math.PI/2,-Math.PI/2+Math.PI*2*left/T);ctx.stroke();txt(Math.ceil(left),W/2,882,30,INK,'center',900);
    btn(255,930,240,56,t('포기하기','放弃','Give up'),()=>finish(),{col:'#B9A9C9',dark:'#978AA8',size:24})}
  if(overlay==='win')drawWin();if(overlay==='fail')drawFail();
  if(paused){dim();panel(115,400,520,540);txt(t('잠깐 멈춤','暂停','Paused'),W/2,478,52,INK,'center',900);
    btn(165,545,420,96,t('계속하기','继续','Resume'),()=>{paused=false},{icon:'play'});
    btn(165,670,420,84,t('처음부터 다시','重新开始','Restart'),()=>{if(mode==='stage'){save.tries=save.tries||{};save.tries[st.stage]=(save.tries[st.stage]||0)+1;save.streak=0;persist();startGame('stage',st.stage)}else startGame(mode)},{col:'#4DABFF',dark:'#237FD6',size:32});
    btn(165,782,200,76,t('도움말','帮助','Help'),()=>{guidePage=0;go('guide');track('guide_open')},{col:'#fff',dark:'#D9C7B8',tc:INK,size:28});
    btn(385,782,200,76,t('홈으로','主页','Home'),()=>{paused=false;go('home')},{col:'#fff',dark:'#D9C7B8',tc:INK,size:28})}}
function drawStars(cx,y,n,sz,anim){for(let i=0;i<3;i++){const x=cx+(i-1)*sz*1.25,yy=y+(i===1?-sz*0.25:0),on=i<n,a=anim?Math.min(1,Math.max(0,(now()-resultT-0.3-i*0.25)/0.25)):1;
  if(!imgIcon('icon_star0',x,yy,sz*1.15)){ctx.fillStyle='rgba(59,42,74,.18)';star5(x,yy,sz*0.55)}if(on&&a>0){ctx.save();ctx.translate(x,yy);const s=a<1?0.4+a*0.8:1;ctx.scale(s,s);if(!imgIcon('icon_star',0,0,sz*1.2)){ctx.fillStyle='#E0A100';star5(0,4,sz*0.55);ctx.fillStyle='#FFD43B';star5(0,0,sz*0.55)}ctx.restore();if(anim&&a>=1&&!drawStars['s'+i]){drawStars['s'+i]=1;Snd.fx('coin')}}}}
function drawWin(){dim(0.55);const n=now();panel(85,300,580,740);drawChar('mal_happy',W/2,330,200);txt(t('레벨 ','关卡 ','Level ')+st.stage+t(' 클리어!',' 过关!',' clear!'),W/2,385,48,INK,'center',900,520);
  drawStars(W/2,480,st.starsWon,110,true);txt(t('남은 횟수 '+st.moves+'번 → 코인 보너스 +'+st.moves*2,'剩余'+st.moves+'步 → 金币奖励 +'+st.moves*2,st.moves+' moves left → +'+st.moves*2+' coins'),W/2,572,26,SUB,'center',700,520);if(save.streak>1)txt(t(save.streak+'연승 중! 다음 판 +'+Math.min(STREAK_MAX,save.streak)+'번','连胜'+save.streak+'场! 下一关 +'+Math.min(STREAK_MAX,save.streak)+'步',save.streak+'-win streak! Next level +'+Math.min(STREAK_MAX,save.streak)+' moves'),W/2,603,24,'#FF6B81','center',900,520);
  ctx.fillStyle='#FFF4D6';rr(135,620,480,100,36);ctx.fill();coinIcon(200,670,30);txt('+'+(st.doubled?st.earn*2:st.earn),245,672,46,'#D99A00','left',900);
  if(!st.doubled){btn(395,632,200,76,t('2배','翻倍','2x'),()=>showAd('coin2x',()=>{st.doubled=true;save.coins+=st.earn;persist();Snd.fx('reward');confetti(30);track('coin_double',{v:st.earn})}),{icon:'play',col:'#3DDC97',dark:'#1FAE70',size:28})}else txt(t('2배!','翻倍!','2x!'),580,672,30,'#1FAE70','right',900);
  const pu=1+Math.sin(n*4)*0.03;ctx.save();ctx.translate(W/2,800);ctx.scale(pu,pu);ctx.translate(-W/2,-800);btn(135,750,480,110,t('다음 레벨','下一关','Next level'),()=>{for(let i=0;i<3;i++)drawStars['s'+i]=0;askStart('stage')},{icon:'play',size:42});ctx.restore();
  btn(235,885,280,72,t('홈','主页','Home'),()=>{for(let i=0;i<3;i++)drawStars['s'+i]=0;overlay=null;go('home')},{col:'#fff',dark:'#D9C7B8',tc:INK,size:28});
  if(lvAsk)drawLvStart()}
function drawFail(){dim(0.6);panel(85,340,580,620);drawChar('mal_sad',W/2,360,190);txt(t('아깝다!','好可惜!','So close!'),W/2,415,50,INK,'center',900);
  txt(st.lostStreak>1?t(st.lostStreak+'연승이 끊겼어요','中断了'+st.lostStreak+'连胜',st.lostStreak+'-win streak lost'):t('레벨 ','关卡 ','Level ')+st.stage,W/2,480,30,SUB,'center',800);const gl=st.goals.length;st.goals.forEach((g,i)=>{const x=W/2+(i-(gl-1)/2)*150,l=Math.max(0,g.n-g.have);goalIcon(g,x-28,560,64);txt(l?l:'✓',x+38,562,44,l?'#FF6B81':'#1FAE70','center',900)});
  coinIcon(330,650,22);txt('+'+st.earn,360,652,32,'#D99A00','left',900);
  btn(135,700,480,110,t('다시 도전','再试一次','Try again'),()=>askStart('stage'),{icon:'play',size:42});
  btn(235,840,280,72,t('홈','主页','Home'),()=>{overlay=null;go('home')},{col:'#fff',dark:'#D9C7B8',tc:INK,size:28});
  if(lvAsk)drawLvStart()}
// 레벨 시작 창 (목표 + 부스터)
function drawLvStart(){const s=lvAsk,d=Core.stageDef(s);dim(0.6);panel(85,290,580,790);txt(t('레벨 ','关卡 ','Level ')+s,W/2,355,52,INK,'center',900);
  if(d.hard){ctx.fillStyle='#E5484D';rr(W/2-70,392,140,40,20);ctx.fill();txt(t('어려운 판','困难关','Hard'),W/2,413,22,'#fff','center',900)}
  const gl=d.goals.length,gy=470+(3-gl)*36;d.goals.forEach((g,i)=>{const y=gy+i*74;ctx.fillStyle='#FFF6E6';rr(125,y-32,500,64,24);ctx.fill();goalIcon(g,170,y,48);txt(goalText(g),215,y+1,27,INK,'left',800,390)});
  const bonus=s===save.stage&&s>3?Math.min(STREAK_MAX,save.streak||0):0;
  txt(t(d.moves+'번 안에','在'+d.moves+'步内',d.moves+' moves'),bonus?W/2-80:W/2,705,32,INK,'center',900);if(bonus){ctx.fillStyle='#FF6B81';rr(W/2+10,683,190,44,22);ctx.fill();txt(t('연승 +'+bonus+'번','连胜 +'+bonus+'步','Streak +'+bonus),W/2+105,706,24,'#fff','center',900)}
  if(save.stars&&save.stars[s])drawStars(W/2,762,save.stars[s],44,false);
  const bl=boostLeft();if(RC.boost&&save.tut&&bl>0&&s>3){btn(135,800,480,96,t('부스터 받고 시작','领助力开始','Play with booster'),()=>showAd('boost',()=>{if(save.boost.d!==today())save.boost={d:today(),n:0};save.boost.n++;save.hammer++;save.reroll++;save.hint++;persist();track('boost_ad',{stage:s});startGame('stage',s);toast(t('망치·새로고침·힌트 +1','锤子·刷新·提示 +1','Hammer, reroll, hint +1'))}),{icon:'play',col:'#3DDC97',dark:'#1FAE70',size:32});
    txt(t('광고 보고 아이템 3종 +1 (오늘 '+bl+'번)','看广告得3种道具各+1 (今日'+bl+'次)','Ad: +1 of each item ('+bl+' left)'),W/2,920,22,SUB,'center',700,520);
    btn(135,950,480,90,t('바로 시작','直接开始','Play'),()=>startGame('stage',s),{size:36})}
  else btn(135,840,480,110,t('시작','开始','Play'),()=>startGame('stage',s),{icon:'play',size:42});
  btn(600,300,56,56,'',()=>{lvAsk=0},{col:'#fff',dark:'#D9C7B8',r:28});txt('✕',628,328,28,SUB,'center',900)}
let mapPage=-1;
function mapScreen(){drawBg(2);const per=15;if(mapPage<0)mapPage=Math.floor((save.stage-1)/per);const n=now();header(t('구역 ','区域 ','Area ')+(mapPage+1)+' · '+AREA[mapPage%AREA.length]());
  // 별 상자
  const tot=starTotal(),got=save.starChest||0,ready=starChestReady(),need=(got+1)*STAR_STEP,f=Math.min(1,(tot-got*STAR_STEP)/STAR_STEP);
  ctx.fillStyle='rgba(255,255,255,.88)';rr(40,140,670,96,36);ctx.fill();if(!imgIcon('icon_star',88,186,58)){ctx.fillStyle='#FFD43B';star5(88,188,26)}txt(Math.min(tot,need)+' / '+need,125,190,28,INK,'left',900);
  ctx.fillStyle='rgba(59,42,74,.14)';rr(265,177,250,24,12);ctx.fill();if(f>0){ctx.fillStyle='#FFD43B';rr(265,177,Math.max(24,250*f),24,12);ctx.fill()}
  const cb=ready?1+Math.sin(n*6)*0.07:1;ctx.save();ctx.translate(615,188);ctx.scale(cb,cb);if(IMG.icon_chest)ctx.drawImage(IMG.icon_chest,-44,-48,88,88);else icon('gift',0,0,28,'#FF6B81');ctx.restore();
  if(ready){ctx.fillStyle='#FF3B3B';ctx.beginPath();ctx.arc(655,152,13,0,7);ctx.fill()}
  hit(540,140,170,96,()=>{if(!starChestReady()){toast(t('별 '+(need-tot)+'개를 더 모으면 열려요','再收集'+(need-tot)+'颗星即可打开','Collect '+(need-tot)+' more stars to open'));return}save.starChest=got+1;const rw=[{c:150,h:1},{c:150,r:1},{c:200}][got%3];save.hint+=1;give(rw,'star_chest');confetti(60)});
  const base=mapPage*per;const pos=i=>{const row=Math.floor(i/3),col=row%2?2-(i%3):i%3;return{x:165+col*210,y:1120-row*185}};
  ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=16;ctx.lineCap='round';ctx.setLineDash([2,26]);ctx.beginPath();for(let i=0;i<per;i++){const p=pos(i);ctx[i?'lineTo':'moveTo'](p.x,p.y)}ctx.stroke();ctx.setLineDash([]);
  for(let i=0;i<per;i++){const s=base+i+1,p=pos(i),open=s<=save.stage,cur=s===save.stage,d=Core.stageDef(s),pu=cur?1+Math.sin(n*4)*0.06:1;
    if(!open&&IMG.node_lock){imgIcon('node_lock',p.x,p.y+4,118);txt(s,p.x,p.y+72,26,'rgba(59,42,74,.55)','center',900)}else{
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(pu,pu);ctx.fillStyle=open?(d.hard?'#C9383D':'#D9415A'):'#B9A9C9';ctx.beginPath();ctx.arc(0,8,54,0,7);ctx.fill();ctx.fillStyle=open?(d.hard?'#E5484D':'#FF6B81'):'#D9CCE3';ctx.beginPath();ctx.arc(0,0,54,0,7);ctx.fill();
    txt(s,0,2,40,'#fff','center',900);if(d.hard&&IMG.node_hard)imgIcon('node_hard',40,-40,50);ctx.restore()}if(open&&save.stars&&save.stars[s])drawStars(p.x,p.y+76,save.stars[s],30,false);
    if(cur)drawChar('mal_idle',p.x+62,p.y-20,110);if(open)hit(p.x-60,p.y-60,120,120,()=>{lvAsk=s;Snd.fx('ui')})}
  if(mapPage>0)btn(40,1230,150,76,t('이전','上页','Prev'),()=>{mapPage--},{col:'#fff',dark:'#D9C7B8',tc:INK,size:28});
  if((mapPage+1)*per<save.stage)btn(560,1230,150,76,t('다음','下页','Next'),()=>{mapPage++},{col:'#fff',dark:'#D9C7B8',tc:INK,size:28});
  drawFx();if(lvAsk)drawLvStart()}
function homeScreen(){const n=now();dailyInit();dailyFreeCheck();drawBg(1);
  for(let i=0;i<6;i++){const a=n*0.5+i*1.05;drawTile(i,375+Math.cos(a)*285,300+Math.sin(a)*78,80+Math.sin(a)*18,Math.sin(a)>0?0.95:0.45,1)}
  coinPill(30,40);const sl=t('가게 Lv.','店铺 Lv.','Shop Lv.')+(save.shopLv+1);ctx.font='900 26px '+FONT;const sw=ctx.measureText(sl).width+44;btn(720-sw,40,sw,58,sl,()=>go('shop'),{col:'#F5A54A',dark:'#C97D2B',size:26,r:29});
  const LG=IMG['logo_'+LANG];if(LG){const h=520*LG.height/LG.width;ctx.drawImage(LG,115,300-h/2,520,h)}else{ctx.lineWidth=18;ctx.strokeStyle='#fff';ctx.lineJoin='round';ctx.font='900 132px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';const nm=t('한줄팡','一行消','Mallang');ctx.strokeText(nm,W/2,300);txt(nm,W/2,300,132,INK,'center',900)}
  txt(t('같은 맛은 줄·상자에 하나씩! 꽉 채우면 팡!','同口味每行每框一个! 填满就消除!','One flavor per row, column and box. Fill to pop!'),W/2,470,30,SUB,'center',700,680);
  drawChar('mal_happy',615,690,200);txt(t('최고 점수','最高分','Best'),W/2,545,28,SUB,'center',700);txt(save.best,W/2,605,76,INK,'center',900);
  // 말랑이 선물 (3시간마다)
  const gl=giftLeft(),ready=gl<=0,gb=ready?1+Math.sin(n*6)*0.06:1;ctx.save();ctx.translate(130,600);ctx.scale(gb,gb);ctx.translate(-130,-600);
  btn(55,520,150,150,'',()=>{if(ready){overlay='gift';Snd.fx('ui')}else toast(t('다음 선물까지 ','距离下次礼物 ','Next gift in ')+fmtTime(gl))},{col:ready?'#FFE066':'#fff',dark:ready?'#D9A900':'#D9C7B8',r:40,dot:ready});
  if(IMG.icon_chest)ctx.drawImage(IMG.icon_chest,80,528,100,100);else icon('gift',130,575,30,'#FF6B81');txt(ready?t('선물!','礼物!','Gift!'):fmtTime(gl),130,646,ready?26:22,INK,'center',900);ctx.restore();
  const pu=1+Math.sin(n*3)*0.015;ctx.save();ctx.translate(W/2,750);ctx.scale(pu,pu);ctx.translate(-W/2,-750);btn(135,690,480,120,t('레벨 ','关卡 ','Level ')+save.stage,()=>askStart('stage'),{icon:'play',size:50});ctx.restore();
  if(save.streak>0){ctx.fillStyle='#FFE066';rr(440,668,200,44,22);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();txt(t(save.streak+'연승 중!','连胜'+save.streak+'场!',save.streak+'-win streak!'),540,691,24,'#D9415A','center',900,180)}
  const eo=endlessOpen();btn(135,840,232,96,t('무한 모드','无尽模式','Endless'),()=>{if(eo)askStart('endless');else toast(t('레벨 '+(STAGE_UNLOCK_ENDLESS+1)+'부터 열려요','第'+(STAGE_UNLOCK_ENDLESS+1)+'关解锁','Unlocks at level '+(STAGE_UNLOCK_ENDLESS+1)))},{col:eo?'#B285FF':'#C9BFD4',dark:eo?'#8457DB':'#A99FB4',size:30});
  btn(383,840,232,96,t('오늘의 도전','今日挑战','Daily'),()=>{if(eo)askStart('daily');else toast(t('레벨 '+(STAGE_UNLOCK_ENDLESS+1)+'부터 열려요','第'+(STAGE_UNLOCK_ENDLESS+1)+'关解锁','Unlocks at level '+(STAGE_UNLOCK_ENDLESS+1)))},{col:eo?'#4DABFF':'#C9BFD4',dark:eo?'#237FD6':'#A99FB4',size:30});
  const B=[[t('보상','奖励','Rewards'),()=>go('reward'),rewardBadge(),'chest'],[t('가게','店铺','Shop'),()=>go('shop'),save.coins>=SHOP[save.shopLv+1]&&save.shopLv<10,'shop'],[t('지도','地图','Map'),()=>{mapPage=-1;go('map')},starChestReady(),'map'],[t('설정','设置','Settings'),()=>go('settings'),false,'gear']];
  B.forEach((b,i)=>{const x=55+i*165;btn(x,975,150,125,'',b[1],{col:'#fff',dark:'#D9C7B8',r:36,dot:b[2]});const cx=x+75;
    if(b[3]==='chest'){if(IMG.icon_chest)ctx.drawImage(IMG.icon_chest,cx-38,982,76,76);else icon('gift',cx,1020,26,'#FF6B81')}else if(b[3]==='shop'){drawChar('mal_idle',cx,1062,80)}else if(b[3]==='map'){[[0,1022],[1,1004],[2,1022]].forEach((q,j)=>{ctx.fillStyle=j===1?'#FF6B81':'#4DABFF';ctx.beginPath();ctx.arc(cx-30+j*30,q[1],13,0,7);ctx.fill()});ctx.strokeStyle='#8A7A99';ctx.lineWidth=4;ctx.setLineDash([3,7]);ctx.beginPath();ctx.moveTo(cx-30,1022);ctx.lineTo(cx,1004);ctx.lineTo(cx+30,1022);ctx.stroke();ctx.setLineDash([])}else icon(b[3],cx,1020,26,b[3]==='help'?'#4DABFF':'#8457DB');txt(b[0],cx,1078,24,INK,'center',800,140)});
  if(LANG==='zh'){['抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。','适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。'].forEach((s2,i)=>txt(s2,W/2,1175+i*30,20,SUB,'center',600,720))}
  if(Object.keys(imgFail).length)txt(t('그림 일부를 못 받았어요. 새로고침 해 주세요','部分图片加载失败，请刷新','Some images failed. Please refresh'),W/2,1245,22,'#E5484D','center',600);
  txt('v'+BUILD,W/2,1300,20,'rgba(59,42,74,.45)','center',600);
  if(overlay==='gift')drawGift();if(boostAsk)drawBoost();if(lvAsk)drawLvStart()}
function drawGift(){dim();panel(105,400,540,520);if(IMG.icon_chest)ctx.drawImage(IMG.icon_chest,275,330,200,200);txt(t('말랑이의 선물','软软的礼物','Mallang\'s gift'),W/2,575,44,INK,'center',900);
  coinIcon(320,655,30);txt('+'+giftAmt(),360,657,52,'#D99A00','left',900);
  const done=(m)=>{overlay=null;save.giftAt=Math.floor(Date.now()/1000);save.coins+=giftAmt()*m;persist();Snd.fx('reward');confetti(40);toast(t('코인 +','金币 +','Coins +')+giftAmt()*m);track('gift_claim',{x:m})};
  if(RC.gift3x)btn(155,720,440,96,t('광고 보고 3배 받기','看广告领3倍','Get 3x with ad'),()=>showAd('gift3x',()=>done(3)),{icon:'play',col:'#3DDC97',dark:'#1FAE70',size:34});
  btn(235,845,280,60,t('그냥 받기','直接领取','Just take it'),()=>done(1),{col:'#B9A9C9',dark:'#978AA8',size:26})}
function drawBoost(){dim();panel(85,360,580,620);txt(t('시작 부스터','开局助力','Start booster'),W/2,430,46,INK,'center',900);
  [['icon_hammer','hammer'],['icon_reroll','reroll']].forEach((a,i)=>{const x=255+i*240;ctx.fillStyle='#FFF1DE';rr(x-90,480,180,180,40);ctx.fill();if(IMG[a[0]])ctx.drawImage(IMG[a[0]],x-70,495,140,140);else icon(a[1],x,570,40,INK);txt('+1',x+60,640,40,'#FF6B81','center',900)});
  txt(t('광고 한 번에 망치·새로고침 1개씩! (오늘 '+boostLeft()+'번)','看一次广告得锤子和刷新各1个! (今日'+boostLeft()+'次)','Hammer + Reroll for one ad! ('+boostLeft()+' left today)'),W/2,710,26,SUB,'center',700,520);
  const m=boostAsk;btn(135,755,480,100,t('광고 보고 시작','看广告开始','Watch ad & play'),()=>showAd('boost',()=>{if(save.boost.d!==today())save.boost={d:today(),n:0};save.boost.n++;save.hammer++;save.reroll++;persist();track('boost_ad',{});startGame(m);toast(t('부스터 받았어요!','已获得助力!','Booster ready!'))}),{icon:'play',col:'#3DDC97',dark:'#1FAE70',size:34});
  btn(215,885,320,64,t('그냥 시작','直接开始','Just play'),()=>startGame(m),{col:'#B9A9C9',dark:'#978AA8',size:28})}
function resultScreen(){const n=now(),a=Math.min(1,(n-resultT)/0.9);drawBg(Core.level(st));const tk=Math.floor(n*20);if(a>0&&a<1&&tk!==resultScreen.tk){resultScreen.tk=tk;Snd.fx('pop',Math.floor(a*8))}
  coinPill(30,40);
  txt(mode==='daily'?t('오늘의 도전 결과','今日挑战结果','Daily result'):t('게임 끝!','游戏结束!','Game over!'),W/2,190,58,INK,'center',900,520);
  panel(85,270,580,500);drawChar(newBest?'mal_happy':'mal_idle',610,320,190);txt(t('점수','得分','Score'),W/2,335,30,SUB,'center',700);txt(Math.round(st.score*(1-Math.pow(1-a,3))),W/2,425,124,'#FF6B81','center',900);
  if(newBest&&a>=1){ctx.save();ctx.translate(W/2,520);ctx.rotate(-0.04);const s=1+Math.sin(n*6)*0.05;ctx.scale(s,s);ctx.fillStyle='#FFD43B';rr(-150,-28,300,56,28);ctx.fill();txt(t('최고 기록!','新纪录!','New best!'),0,2,32,INK,'center',900);ctx.restore()}
  else txt(t('최고 ','最高 ','Best ')+(mode==='daily'?save.daily.cbest:save.best),W/2,520,30,SUB,'center',700);
  [[t('터뜨린 수','消除次数','Pops'),st.units],[t('최대 콤보','最高连击','Max combo'),st.stat.maxCombo],[t('레벨','等级','Level'),Core.level(st)]].forEach((r,i)=>{const x=205+i*170;txt(r[1],x,630,54,INK,'center',900);txt(r[0],x,688,24,SUB,'center',700,160)});
  // 코인 정산
  ctx.fillStyle='rgba(255,255,255,.85)';rr(85,795,580,110,36);ctx.fill();coinIcon(150,850,30);txt('+'+(st.doubled?st.earn*2:st.earn),195,852,48,'#D99A00','left',900);
  if(!st.doubled){const pu=1+Math.sin(n*5)*0.04;ctx.save();ctx.translate(530,850);ctx.scale(pu,pu);ctx.translate(-530,-850);btn(395,812,250,76,t('광고 보고 2배','看广告翻倍','2x with ad'),()=>showAd('coin2x',()=>{st.doubled=true;save.coins+=st.earn;persist();Snd.fx('reward');confetti(30);flies.push({x:530,y:850,v:st.earn,t0:now()});track('coin_double',{v:st.earn})}),{icon:'play',col:'#3DDC97',dark:'#1FAE70',size:28});ctx.restore()}
  else txt(t('2배 받았어요!','已翻倍!','Doubled!'),600,852,30,'#1FAE70','right',900);
  btn(135,940,480,112,t('다시 하기','再来一局','Play again'),()=>askStart(mode),{icon:'play',size:46});
  btn(135,1085,230,88,t('자랑하기','分享','Share'),()=>shareGame(st.score),{col:'#4DABFF',dark:'#237FD6',size:32});
  btn(385,1085,230,88,t('홈','主页','Home'),()=>go('home'),{col:'#fff',dark:'#D9C7B8',tc:INK,size:32,dot:rewardBadge()||giftLeft()<=0});
  drawFx();if(boostAsk)drawBoost()}
function rewardScreen(){dailyInit();drawBg(4);header(t('매일 보상','每日奖励','Daily rewards'));
  panel(40,150,670,450);txt(t('오늘의 미션','今日任务','Today\'s missions'),80,200,34,INK,'left',900);
  save.daily.ms.forEach((id,i)=>{const m=MISSIONS[id],y=250+i*112,p=prog(id),done=p>=m.n,cl=save.daily.claimed[id];
    txt(m.s(),80,y+18,28,INK,'left',700,400);ctx.fillStyle='rgba(59,42,74,.12)';rr(80,y+48,400,18,9);ctx.fill();if(p>0){ctx.fillStyle='#3DDC97';rr(80,y+48,400*p/m.n,18,9);ctx.fill()}
    txt(p+' / '+m.n+'   '+rwText(m.rw),80,y+86,22,SUB,'left',600,400);
    btn(510,y+10,170,70,cl?t('완료','已领取','Done'):t('받기','领取','Claim'),()=>{save.daily.claimed[id]=1;give(m.rw,'mission_claim')},{off:!done||cl,col:'#3DDC97',dark:'#1FAE70',size:28})});
  panel(40,630,670,330);txt(t('7일 출석','7日签到','7-day check-in'),80,680,34,INK,'left',900);
  ATT.forEach((rw,i)=>{const x=80+i*88,got=i<save.att.day,cur=i===save.att.day;ctx.fillStyle=got?'#3DDC97':cur&&attReady()?'#FFD43B':'rgba(59,42,74,.1)';rr(x,720,76,96,22);ctx.fill();
    txt(i+1,x+38,746,24,got?'#fff':INK,'center',900);if(!rw.h&&!rw.r)coinIcon(x+38,786,15);else icon(rw.h&&rw.r?'gift':rw.h?'hammer':'reroll',x+38,786,14,got?'#fff':INK)});
  btn(215,850,320,84,attReady()?t('출석 보상 받기','领取签到奖励','Check in'):t('내일 또 만나요','明天再来','See you tomorrow'),()=>{const rw=ATT[save.att.day];save.att.last=today();save.att.day=(save.att.day+1)%7;give(rw,'attend_claim')},{off:!attReady(),size:28});
  panel(40,990,670,170);if(IMG.icon_chest)ctx.drawImage(IMG.icon_chest,355,1015,100,100);const left=3-save.daily.box;txt(t('광고 상자','广告宝箱','Ad chest'),80,1040,34,INK,'left',900);txt(t('아이템 또는 코인 · 오늘 '+left+'번 남음','道具或金币 · 今日剩余'+left+'次','Item or coins · '+left+' left today'),80,1100,24,SUB,'left',600,260);
  btn(480,1032,200,84,t('열기','打开','Open'),()=>showAd('box',()=>{save.daily.box++;give([{h:1},{r:1},{c:80},{c:120}][Math.floor(Math.random()*4)],'box_open')}),{off:left<=0||!RC.adBox,icon:'play',col:'#B285FF',dark:'#8457DB',size:30});
  icon('hammer',285,1228,18,INK);txt('x'+save.hammer,320,1230,30,INK,'left',900);icon('reroll',430,1228,18,INK);txt('x'+save.reroll,462,1230,30,INK,'left',900)}
function shopScreen(){drawBg(3);header(t('말랑이네 가게','软软的店','Mallang\'s shop'));coinPill(30,1240);const lv=save.shopLv,n=now();
  ctx.save();rr(40,150,670,330,40);ctx.clip();const ss=shopStage(lv);if(IMG.shop1){const gr=ctx.createLinearGradient(0,150,0,480);gr.addColorStop(0,['','#FFE9D6','#FFE1EC','#E8E4FF','#FFF0C2'][ss]);gr.addColorStop(1,'#FFFFFF');ctx.fillStyle=gr;ctx.fillRect(40,150,670,330);ctx.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(110+i*140,200+(i%2)*40,30+i%3*10,0,7);ctx.fill()}ctx.fillStyle='#BFE8C8';ctx.beginPath();ctx.ellipse(W/2,388,330,34,0,0,7);ctx.fill()}else if(IMG.splash)coverImg(IMG.splash,40,-330,670,1190);else{ctx.fillStyle='#FFD9B8';ctx.fillRect(40,150,670,330)}const _ss=shopStage(lv),sh=IMG['shop'+ss];if(sh){const h=[0,170,200,230,255][ss],w=Math.min(600,h*sh.width/sh.height),hh=w*sh.height/sh.width;ctx.drawImage(sh,W/2-w/2,392-hh+Math.sin(n*2)*3,w,hh)}ctx.fillStyle='rgba(40,24,56,.35)';ctx.fillRect(40,400,670,80);ctx.restore();
  txt('Lv.'+(lv+1)+'  '+SHOP_NAME[lv](),70,440,36,'#fff','left',900,600);
  panel(40,500,670,330);txt(t('가게를 키우면','升级店铺后','Grow your shop to get'),80,550,30,INK,'left',900);
  txt(t('· 코인 보너스 +','· 金币加成 +','· Coin bonus +')+(lv*5)+'%  →  +'+((lv+1)*5)+'%',80,605,28,INK,'left',700,600);
  txt(t('· 매일 무료 망치 ','· 每日免费锤子 ','· Daily free hammers ')+dailyFree()+'  →  '+Math.floor((lv+1)/3),80,650,28,INK,'left',700,600);
  txt(t('· 선물 코인 ','· 礼物金币 ','· Gift coins ')+giftAmt()+'  →  '+(giftAmt()+10),80,695,28,INK,'left',700,600);
  if(lv<10){const cost=SHOP[lv+1],ok=save.coins>=cost;btn(135,735,480,80,'',()=>{if(!ok){toast(t('코인이 부족해요. 게임하고 모아 봐요!','金币不足，去玩几局吧!','Not enough coins. Play to earn more!'));return}save.coins-=cost;save.shopLv++;persist();Snd.fx('level');confetti(80);flash(0.4);cheer={t0:now(),s:t('가게가 커졌어!','店铺升级啦!','Shop upgraded!')};track('shop_upgrade',{lv:save.shopLv})},{col:ok?'#F5A54A':'#D9C7B8',dark:ok?'#C97D2B':'#B9A9A0',r:40});
    txt(t('가게 키우기','升级店铺','Upgrade'),300,776,32,'#fff','center',900);coinIcon(470,775,22);txt(cost,500,777,32,'#fff','left',900)}
  else txt(t('최고 단계 달성!','已达最高等级!','Max level!'),W/2,775,34,'#1FAE70','center',900);
  panel(40,850,670,370);txt(t('아이템','道具','Items'),80,885,30,INK,'left',900);
  [['hammer',t('망치','锤子','Hammer'),t('젤리 하나를 없애요','敲掉一个果冻','Remove one jelly')],['reroll',t('새로고침','刷新','Reroll'),t('아래 젤리 3개를 새로 받아요','换一组新果冻','Get 3 new jellies')],['hint',t('힌트','提示','Hint'),t('가장 좋은 자리를 알려줘요','告诉你最好的位置','Shows the best move')]].forEach((it,i)=>{const y=920+i*100;
    if(IMG['icon_'+it[0]])ctx.drawImage(IMG['icon_'+it[0]],75,y+5,85,85);else icon(it[0],118,y+48,28,'#F5A54A');txt(it[1]+'  x'+save[it[0]],190,y+32,30,INK,'left',900);txt(it[2],190,y+72,24,SUB,'left',600,260);
    const pr=PRICE[it[0]],ok=save.coins>=pr;btn(470,y+12,210,76,'',()=>{if(!ok){toast(t('코인이 부족해요','金币不足','Not enough coins'));return}save.coins-=pr;save[it[0]]++;persist();Snd.fx('coin');track('item_buy',{item:it[0]})},{col:ok?'#3DDC97':'#D9C7B8',dark:ok?'#1FAE70':'#B9A9A0',r:30});coinIcon(520,y+50,20);txt(pr,550,y+52,30,'#fff','left',900)});
  drawOverFx();drawFx()}
function settingsScreen(){drawBg(5);header(t('설정','设置','Settings'));const onoff=v=>v?t('켜짐','开','On'):t('꺼짐','关','Off');
  const rows=[[t('배경 음악','背景音乐','Music'),()=>onoff(save.music),()=>{save.music=save.music?0:1}],[t('효과음','音效','Sound effects'),()=>onoff(save.sfx),()=>{save.sfx=save.sfx?0:1}],
    [t('진동','震动','Vibration'),()=>onoff(save.vib),()=>{save.vib=save.vib?0:1;vib()}],[t('화면 흔들림','画面抖动','Screen shake'),()=>onoff(save.shake),()=>{save.shake=save.shake?0:1}],
    [t('언어','语言','Language'),()=>({ko:'한국어',zh:'中文',en:'English'})[LANG],()=>toggleLang()]];
  rows.forEach((r,i)=>{const y=170+i*118;panel(40,y,670,98);txt(r[0],80,y+50,32,INK,'left',800);const v=r[1](),on=i<4&&save[['music','sfx','vib','shake'][i]];
    btn(480,y+16,200,62,v,()=>{r[2]();persist()},{col:i===4?'#4DABFF':on?'#3DDC97':'#B9A9C9',dark:i===4?'#237FD6':on?'#1FAE70':'#978AA8',size:27})});
  btn(60,790,300,84,t('도움말','帮助','Help'),()=>{guidePage=0;go('guide');track('guide_open')},{col:'#fff',dark:'#D9C7B8',tc:INK,size:28});
  btn(390,790,300,84,t('개인정보 처리방침','隐私政策','Privacy policy'),()=>go('privacy'),{col:'#fff',dark:'#D9C7B8',tc:INK,size:28});
  const arm=now()-resetArm<3;btn(195,930,360,76,arm?t('한 번 더 누르면 지워져요','再点一次即清除','Tap again to erase'):t('진행 초기화','重置进度','Reset progress'),()=>{if(arm){const l=LANG;save=JSON.parse(JSON.stringify(DEF));save.lang=l;persist();dailyInit();resetArm=0;toast(t('초기화했어요','已重置','Reset done'))}else resetArm=now()},{col:arm?'#E5484D':'#B9A9C9',dark:arm?'#B3262B':'#978AA8',size:26});
  txt('v'+BUILD,W/2,1300,20,'rgba(59,42,74,.45)','center',600)}
function miniRow(y,arr,x0){arr.forEach((k,i)=>{const x=(x0||165)+i*84;ctx.fillStyle='#8A5B44';rr(x-38,y-38,76,76,16);ctx.fill();if(k>=0)drawTile(k,x,y,62)})}
function guideScreen(){drawBg(2);const back=prevScene==='guide'||prevScene==='privacy'||prevScene==='story'?'home':prevScene;header(t('도움말','帮助','How to play'),()=>go(back));btn(500,44,210,68,t('이야기','故事','Story'),()=>{storyPage=0;storyBack=true;go('story')},{col:'#F5A54A',dark:'#C97D2B',size:26});const n=now();
  const pages=[
    [t('같은 맛은 한 번씩만','同口味只能出现一次','Each flavor once'),t('같은 맛 젤리는 가로줄·세로줄·굵은 선 상자(2×3) 안에 하나씩만 들어가요. 6×6 스도쿠와 같은 규칙이에요.\n아래 젤리를 끌어다 놓거나, 고른 뒤 칸을 누르세요. 묶음 젤리는 한 번 더 누르면 돌아가요.','同口味果冻在横行、竖列和粗线方框(2×3)里都只能有一个，和6×6数独规则一样。\n把下面的果冻拖到格子里，或选中后点格子。组合果冻再点一次可旋转。','Each flavor appears once per row, column and thick 2×3 box, just like 6×6 sudoku.\nDrag a jelly onto the board, or select it and tap a cell. Tap a combo again to rotate it.'),()=>{miniRow(470,[0,-1,2,-1,4,-1]);miniRow(554,[-1,3,-1,-1,-1,-1]);ctx.strokeStyle='#E5484D';ctx.lineWidth=7;rr(165+3*84-38,470-38,76,76,16);ctx.stroke();drawTile(0,165+3*84,470+Math.sin(n*10)*4,62,0.5);txt('✕',165+3*84,470,56,'#E5484D')}],
    [t('꽉 채우면 팡!','填满就消除!','Fill to pop!'),t('가로줄·세로줄·상자 중 하나가 6칸 다 차면 터져요. 여러 개를 한 번에 터뜨리면 점수가 크게 올라요.\n레벨에서는 정해진 횟수 안에 위의 목표를 채우면 클리어! X 표시 칸은 어떤 맛도 못 들어가는 막힌 칸이에요.','横行、竖列或方框的6格填满就会消除，一次消多个分数更高。\n关卡里要在限定步数内完成上方目标。打X的格子是放不进任何口味的死格。','A row, column or box pops when all 6 cells fill. Pop several at once for big points.\nIn levels, reach the goals within the move limit. Cells marked X can no longer take any flavor.'),()=>{const f=(n%2)/2;miniRow(510,f<0.5?[0,1,2,3,4,-1]:f<0.75?[0,1,2,3,4,5]:[-1,-1,-1,-1,-1,-1]);if(f>=0.75)txt('+10',W/2,510,60,'#FF6B81')}],
    [t('침입 타일을 막아라','拦截入侵方块','Stop the intruders'),t('숫자가 붙은 흐린 타일은 예고예요. 숫자가 0이 되면 그 칸에 떨어져요.\n그 칸을 먼저 채우거나, 같은 모양을 같은 줄에 두면 막고 +15점!','带数字的半透明方块是预告，数字归零就会落下。\n抢先填满那个格子，或在同一行放上相同图案即可拦截并+15分!','A faded tile with a number is a warning. At 0 it lands in that cell.\nFill the cell first, or put the same shape in its line, to block it for +15!'),()=>{miniRow(510,[1,-1,-1,5,-1,2]);const x=165+2*84;drawTile(3,x,504,52,0.45+0.25*Math.sin(n*6));ctx.fillStyle='#FF3B3B';ctx.beginPath();ctx.arc(x+26,484,17,0,7);ctx.fill();txt(3-Math.floor(n%3),x+26,485,22,'#fff')}],
    [t('막히면 아이템','卡住了就用道具','Stuck? Use items'),t('망치: 타일 하나를 없애요.\n새로고침: 아래 타일 3개를 새로 받아요.\n아이템은 매일 보상과 광고 상자에서 얻어요.','锤子: 敲掉一个方块。\n刷新: 换一组新的3个方块。\n道具可通过每日奖励和广告宝箱获得。','Hammer: remove one tile.\nReroll: get 3 new tiles.\nEarn items from daily rewards and the ad chest.'),()=>{icon('hammer',285,510,44,INK);icon('reroll',465,510,44,INK)}]];
  const p=pages[guidePage];panel(40,170,670,880);txt((guidePage+1)+' / '+pages.length,W/2,225,26,SUB,'center',700);txt(p[0],W/2,300,46,INK,'center',900,600);p[2]();wrap(p[1],W/2,680,29,INK,580,46);
  btn(70,1090,280,90,t('이전','上一页','Back'),()=>{guidePage--},{off:guidePage===0,col:'#fff',dark:'#D9C7B8',tc:INK,size:32});
  btn(400,1090,280,90,guidePage<pages.length-1?t('다음','下一页','Next'):t('알겠어요','知道了','Got it'),()=>{if(guidePage<pages.length-1)guidePage++;else go('home')},{size:32})}
function privacyScreen(){drawBg(1);header(t('개인정보 처리방침','隐私政策','Privacy policy'),()=>go('settings'));panel(40,170,670,960);
  wrap(t('이 게임은 이름·전화번호·위치 같은 개인정보를 수집하지 않습니다.\n\n점수, 설정, 보상 기록은 이 기기 안에만 저장되며 서버로 보내지 않습니다. 앱을 지우거나 "진행 초기화"를 누르면 함께 지워집니다.\n\n광고가 나올 때는 광고 회사(플랫폼)가 광고 표시를 위해 기기 정보를 자체 정책에 따라 처리할 수 있습니다.\n\n플레이 통계(판 시작·종료 같은 익명 기록)는 게임 개선에만 씁니다.\n\n문의: 스토어의 개발자 연락처',
    '本游戏不收集姓名、电话、位置等个人信息。\n\n分数、设置和奖励记录仅保存在本设备中，不会上传到服务器。卸载游戏或点击“重置进度”即可删除。\n\n展示广告时，广告平台可能会按照其自身政策处理设备信息。\n\n游戏统计（如开始、结束等匿名记录）仅用于改进游戏。\n\n联系方式：请见平台的开发者信息',
    'This game does not collect personal data such as your name, phone number or location.\n\nScores, settings and reward records are stored only on this device and are never sent to a server. Uninstalling the game or tapping "Reset progress" deletes them.\n\nWhen ads are shown, the ad platform may process device information under its own policy.\n\nAnonymous play statistics (such as game start and end) are used only to improve the game.\n\nContact: see the developer contact on the store page'),80,240,27,INK,590,42,'left')}
let storyPage=0,storyBack=false,ready=false;
const STORY=[
 ()=>t('바닷가 마을의 작은 젤리 가게.\n할머니가 평생 지켜 온 이 가게를 오늘부터 말랑이가 맡게 되었어요.','海边小镇上有一家小小的果冻店。\n奶奶守护了一辈子的小店，从今天起交给软软来经营。','A little jelly shop in a seaside town.\nGrandma ran it all her life, and today Mallang takes over.'),
 ()=>t('가게의 자랑은 6가지 맛 모둠 젤리!\n진열대 한 줄에 서로 다른 맛 6개를 담으면 한 상자 완성이에요.','小店的招牌是6种口味的什锦果冻!\n货架一行摆满6种不同口味，就能装成一盒。','The shop\'s pride: the 6-flavor mixed box!\nPut 6 different flavors in one shelf line to fill a box.'),
 ()=>t('그런데 심술쟁이 까마귀 까망이가 자꾸 젤리를 던져 진열대를 엉망으로 만들어요.\n말랑이를 도와 가게를 마을 최고로 만들어 주세요!','可是捣蛋的乌鸦乌乌总是乱扔果冻，把货架弄得一团糟。\n快帮软软把小店变成镇上最棒的店吧!','But Kkamang the cheeky crow keeps tossing jellies and messing up the shelf.\nHelp Mallang make it the best shop in town!')];
function storyScreen(){const n=now();drawBg(1);const im=IMG['story'+(storyPage+1)];
  ctx.save();rr(40,150,670,670,44);ctx.clip();if(im)coverImg(im,40,150,670,670);else{const g=ctx.createLinearGradient(0,150,0,820);g.addColorStop(0,'#FFE3C2');g.addColorStop(1,'#FFC59E');ctx.fillStyle=g;ctx.fillRect(40,150,670,670);
    if(storyPage===0){ctx.fillStyle='#8A5B44';rr(150,420,450,330,20);ctx.fill();ctx.fillStyle='#FF6B81';rr(130,380,490,70,20);ctx.fill();drawChar('mal_happy',375,780,300)}
    else if(storyPage===1){for(let i=0;i<6;i++)drawTile(i,148+i*91,430+Math.sin(n*4+i)*10,80);drawChar('mal_point',375,790,260)}
    else{drawChar('mal_sad',250,790,280);drawChar('crow_laugh',530,520+Math.sin(n*3)*15,230,true);drawTile(Math.floor(n)%6,450,600+((n*300)%200),70)}}
  ctx.restore();ctx.strokeStyle='#fff';ctx.lineWidth=10;rr(40,150,670,670,44);ctx.stroke();
  panel(40,860,670,260);wrap(STORY[storyPage](),W/2,925,30,INK,600,46);
  for(let i=0;i<STORY.length;i++){ctx.fillStyle=i===storyPage?'#FF6B81':'rgba(59,42,74,.2)';ctx.beginPath();ctx.arc(W/2-30+i*30,1150,8,0,7);ctx.fill()}
  const done=()=>{save.story=1;persist();track('story_done',{page:storyPage});if(storyBack){storyBack=false;go('home')}else if(!save.tut)startGame('stage',1);else go('home')};
  btn(560,50,160,64,t('건너뛰기','跳过','Skip'),done,{col:'#fff',dark:'#D9C7B8',tc:SUB,size:24});
  btn(135,1190,480,104,storyPage<STORY.length-1?t('다음','下一页','Next'):t('가게 열기!','开店!','Open shop!'),()=>{if(storyPage<STORY.length-1)storyPage++;else done()},{size:40})}
function enterGame(){dailyInit();track('enter',{});if(save.run&&save.run.st&&!save.run.st.over&&save.story){try{resumeRun();return}catch(e){save.run=null}}if(!save.story){storyPage=0;go('story')}else if(!save.tut)startGame('endless');else go('home')}
function loadingScreen(){const n0=now()-loadT0,pp=MUST.length?mustDone/MUST.length:1;
  if(IMG.splash){ctx.setTransform(1,0,0,1,0,0);coverImg(IMG.splash,0,0,cv.width,cv.height);ctx.setTransform(view.s,0,0,view.s,view.ox,view.oy);
    const LG=IMG['logo_'+LANG];if(LG){const h=560*LG.height/LG.width;ctx.drawImage(LG,95,230-h/2,560,h)}else{const nm=t('한줄팡','一行消','Mallang');ctx.lineJoin='round';ctx.font='900 140px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=26;ctx.strokeStyle='#fff';ctx.strokeText(nm,W/2,230);ctx.lineWidth=12;ctx.strokeStyle='#FF6B81';ctx.strokeText(nm,W/2,230);txt(nm,W/2,230,140,'#3B2A4A','center',900)}
    ctx.fillStyle='rgba(59,42,74,.35)';rr(165,1170,420,26,13);ctx.fill();ctx.fillStyle='#FFD43B';rr(165,1170,420*Math.max(0.05,pp),26,13);ctx.fill();
    if(n0>6&&pp<1)txt(t('인터넷이 느려 시간이 걸리고 있어요','网络较慢，请稍候','Slow connection, hang on…'),W/2,1235,26,'#fff','center',700);
    if(pp>=1||n0>25){ready=true}
    if(ready){const a=0.6+0.4*Math.sin(now()*4);ctx.fillStyle='rgba(59,42,74,.55)';rr(175,1078,400,64,32);ctx.fill();ctx.globalAlpha=a;ctx.lineWidth=8;ctx.strokeStyle='#3B2A4A';ctx.font='900 40px '+FONT;ctx.textAlign='center';ctx.strokeText(t('화면을 터치하세요','点击屏幕开始','Tap to start'),W/2,1110);txt(t('화면을 터치하세요','点击屏幕开始','Tap to start'),W/2,1110,40,'#fff');ctx.globalAlpha=1;hit(-9999,-9999,99999,99999,enterGame)}
    if(LANG==='zh')txt('抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。',W/2,1275,17,'#fff','center',600,720);
    txt('v'+BUILD,W/2,1310,18,'rgba(255,255,255,.8)','center',600);return}
  oldLoading()}
function oldLoading(){drawBg(1);const n=now()-loadT0,p=MUST.length?mustDone/MUST.length:1;for(let i=0;i<6;i++)drawTile(i,170+i*82,560+Math.sin(n*5-i*0.6)*18,70);
  ctx.fillStyle='rgba(59,42,74,.15)';rr(175,680,400,22,11);ctx.fill();ctx.fillStyle='#FF6B81';rr(175,680,400*Math.max(0.05,p),22,11);ctx.fill();
  if(n>6)txt(t('인터넷이 느려 시간이 걸리고 있어요','网络较慢，请稍候','Slow connection, hang on…'),W/2,750,26,SUB,'center',600);
  if((p>=1&&n>0.25)||n>25){if(ART.length&&!IMG.splash&&ART.some(f=>f.indexOf('splash')===0)&&n<25)return;enterGame()}}

/* ===== 11. 입력 · 메인 루프 · 앱 생명주기 ===== */
let downAt=null;
function onDown(x,y){Snd.kick();downAt={x,y};if(scene==='play'&&dlg.length&&!overlay&&!paused)return;if(scene==='play'&&st&&!overlay&&!paused&&!adOv&&!st.over){for(let s=0;s<3;s++)if(st.tray[s]&&Math.abs(x-TRAY_X[s])<100&&Math.abs(y-TRAY_Y)<95){drag={slot:s,x,y,moved:false,wasSel:sel===s&&!hammerMode};sel=s;hammerMode=false;return}}}
function onMove(x,y){if(drag){drag.x=x;drag.y=y;if(downAt&&Math.hypot(x-downAt.x,y-downAt.y)>16)drag.moved=true}}
function onUp(x,y){const d=drag;drag=null;if(adOv)return;if(scene==='play'&&dlg.length&&!overlay&&!paused){if(dlg[0].t0&&now()-dlg[0].t0>0.3){dlg.shift();Snd.fx('ui')}return}
  if(d&&d.moved){const pc=st.tray[d.slot];if(!pc)return;const c=dragAnchor(pc,x,y-120);if(c<0)return;tryPlace(d.slot,c,c);return}
  if(d){if(d.wasSel)rotateSel(d.slot);else Snd.fx('ui');return}
  if(downAt&&Math.hypot(x-downAt.x,y-downAt.y)>40)return;
  for(let i=btns.length-1;i>=0;i--){const b=btns[i];if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){b.fn();return}}
  if(scene==='play'&&st&&!overlay&&!paused&&!st.over){const c=cellAt(x,y);if(c>=0){if(hammerMode)useHammer(c);else{const pc=st.tray[sel];if(pc)tryPlace(sel,anchorFor(pc,c),c)}}}}
function bindInput(){
  if(API){const g=(e,f)=>{const tch=(e.changedTouches&&e.changedTouches[0])||(e.touches&&e.touches[0]);if(tch){const p=coords(tch.clientX,tch.clientY);f(p.x,p.y)}};API.onTouchStart(e=>g(e,onDown));API.onTouchMove(e=>g(e,onMove));API.onTouchEnd(e=>g(e,onUp));return}
  const g=(e,f)=>{e.preventDefault();const r=cv.getBoundingClientRect(),p=coords(e.clientX-r.left,e.clientY-r.top);f(p.x,p.y)};
  cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(x){}g(e,onDown)});cv.addEventListener('pointermove',e=>g(e,onMove));cv.addEventListener('pointerup',e=>g(e,onUp));cv.addEventListener('pointercancel',()=>{drag=null});
  window.addEventListener('resize',setupCanvas);window.addEventListener('orientationchange',()=>setTimeout(setupCanvas,200))}
function resumeAudio(){try{if(Snd.ac&&Snd.ac.resume)Snd.ac.resume()}catch(e){}}
function onAppHide(){hidden=true;persist();track('app_hide',{scene});if(scene==='play'&&!overlay)paused=true;try{if(Snd.ac&&Snd.ac.suspend)Snd.ac.suspend()}catch(e){}}
function onAppShow(){hidden=false;resumeAudio()}
function frame(){
  try{btns=[];ctx.setTransform(1,0,0,1,0,0);
    if(scene==='loading')loadingScreen();else if(scene==='home')homeScreen();else if(scene==='play')playScreen();else if(scene==='result')resultScreen();
    else if(scene==='reward')rewardScreen();else if(scene==='settings')settingsScreen();else if(scene==='guide')guideScreen();else if(scene==='privacy')privacyScreen();else if(scene==='story')storyScreen();else if(scene==='shop')shopScreen();else if(scene==='map')mapScreen();
    drawToast();if(adOv)drawAd();Snd.music()}
  catch(e){drawErr++;if(drawErr<4){track('draw_error',{msg:String(e&&e.message).slice(0,80),scene});if(typeof console!=='undefined')console.error('draw_error',e)}try{ctx.restore()}catch(x){}}
  requestAnimationFrame(frame)}
function boot(){setupCanvas();loadSave();loadRemote();LANG=detectLang();loadT0=now();if(MUST.length)MUST.forEach(n=>loadImg(n));else{restStarted=true;REST.forEach(n=>loadImg(n))}bindInput();
  if(API){if(API.onHide)API.onHide(onAppHide);if(API.onShow)API.onShow(onAppShow);try{API.showShareMenu&&API.showShareMenu({});API.onShareAppMessage&&API.onShareAppMessage(()=>({title:t('한줄팡 - 젤리로 푸는 스도쿠 퍼즐!','一行消 - 用果冻玩的数独消除!','Mallang - a jelly sudoku puzzle!')}))}catch(e){}
    try{const um=API.getUpdateManager&&API.getUpdateManager();um&&um.onUpdateReady&&um.onUpdateReady(()=>um.applyUpdate())}catch(e){}}
  else document.addEventListener('visibilitychange',()=>document.hidden?onAppHide():onAppShow());
  track('first_open',{lang:LANG,pf:PF});
  if(QS.debug)window.__bepaDebug={Core,get st(){return st},get scene(){return scene},get btns(){return btns},trackLog,save:()=>save,go,startGame,finish,
    bot(n,smart){for(let i=0;i<(n||1)&&st&&scene==='play'&&!overlay&&!st.over;i++){const m=Core.botMove(st,smart!==false);if(!m)break;for(let r=0;r<(m.ro||0);r++)st.tray[m.s]=Core.rotated(st.tray[m.s]);tryPlace(m.s,m.a)}},lv(v){lvAsk=v},get overlay(){return overlay},get paused(){return paused},resume(){resumeRun()},saveRun(){saveRun()},tut(){return tutStep},startStage(s){startGame('stage',s)},win(){winStage()},fail(){failStage()},
    set(o){Object.assign(save,o);persist()},rc(o){Object.assign(RC,o)},view(){return view},ov2(v){overlay=v},boost(m){boostAsk=m},setLang(l){LANG=l},forceIntr(){if(st)st.nextIntr=st.turn},dlg(){return dlg},clearDlg(){dlg.length=0},story(p){storyPage=p||0;go('story')},enter:()=>enterGame(),pause(v){paused=v},ov(v){overlay=v},frame};
  requestAnimationFrame(frame)}
if(typeof module!=='undefined'&&typeof document==='undefined'&&!API)module.exports={Core};else boot();
