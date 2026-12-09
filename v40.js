/* 천하등용 v40 — 출시 전 아트 통일
   - 타이틀: 세로 키 아트(art/title_key.webp), 로고 판(art/ui/logo_plate.webp) + 굵은 명조 금빛 글자, 위(로고)·아래(메뉴) 분리
   - 공통 버튼: 옻칠 나무 / 붉은 옻칠 / 돌(비활성) 9-slice (art/ui/btn_*.webp)
   - 전투 하단: 장미목 패널(art/ui/hud.webp) + 같은 버튼 그림 */
(function(){'use strict';
const ZH=document.documentElement.lang.startsWith('zh');
const FB=ZH?'"Songti SC","STSong","Noto Serif SC"':'"Song Myung"',FS=ZH?'"PingFang SC","Hiragino Sans GB","Noto Sans SC"':'"Gowun Dodum"';
/* 로고 글꼴: 필요한 글자만 받아 용량 최소화 (OFL) */
try{const l=document.createElement('link');l.rel='stylesheet';
  l.href='https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@900&family=Noto+Serif+SC:wght@900&display=swap&text='+encodeURIComponent('천하등용天下登用');document.head.appendChild(l);}catch(e){}

const css=`
#title{background:linear-gradient(to bottom,rgba(10,5,2,0) 52%,rgba(18,10,5,.78) 66%,rgba(14,8,4,.96) 82%,#120a06),url(art/title_key.webp) center top/cover no-repeat!important}
#title .inner{margin:0!important;min-height:100%;justify-content:space-between;gap:0!important;max-width:420px}
#tTop{display:flex;flex-direction:column;align-items:center;gap:2px;padding-top:max(40px,4vh)}
#tBot{display:flex;flex-direction:column;align-items:center;gap:6px;padding-bottom:6px;width:100%}
#title .logo{width:min(96%,370px);aspect-ratio:720/163;background:url(art/ui/logo_plate.webp) center/100% 100% no-repeat;display:flex;align-items:center;justify-content:center;font-size:0!important;text-shadow:none!important;margin:2px 0}
#title .logo span{font-family:'Noto Serif KR','Noto Serif SC','Song Myung',serif;font-weight:900;font-size:clamp(36px,11vw,50px);line-height:1;letter-spacing:.1em;padding-left:.1em;
  background:linear-gradient(#fff1c8,#e3b866 45%,#a8702e);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 2px 0 #3a0e08) drop-shadow(0 0 2px rgba(40,8,4,.9))}
#title p.tag{color:#f3e4c4;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.8)}
#title .tag.tl{font-size:13px;max-width:300px}
#title #meritTop{font-size:13px;color:#f2c14e}
#title #ver{font-size:10px!important}
#title .row{gap:8px!important}
#title #mEnd,#title #mScn{min-width:min(78vw,300px);font-size:19px;padding:4px 8px}
#title .row.sub .btn{min-width:min(37vw,145px);font-size:15px;padding:2px 6px}
.btn{border-style:solid!important;border-width:10px 18px!important;border-color:transparent!important;
  border-image:url(art/ui/btn_wood.webp) 30 52 fill / 10px 18px stretch!important;background:none!important;box-shadow:none!important;border-radius:0!important;
  text-shadow:0 1px 2px #000;color:#fff2d8}
.btn small{color:#f2d49a!important}
.btn.red,#title #mScn,.btn.primary{border-image-source:url(art/ui/btn_red.webp)!important}
.btn:disabled,.btn.off{border-image-source:url(art/ui/btn_stone.webp)!important;filter:none!important;opacity:.85!important;color:#d8ccbc}
.btn:active{transform:translateY(1px) scale(.98)}
.lang,#bQuest{border:2px solid #c69a50!important;background:radial-gradient(#5a3420,#2a160c)!important;border-radius:16px!important;border-image:none!important;border-width:2px!important;padding:5px 12px!important;color:#ffe7ab!important;box-shadow:0 2px 6px rgba(0,0,0,.6)!important}
`;
const st=document.createElement('style');st.id='v40css';st.textContent=css;document.head.append(st);

/* 타이틀 구조: 위(로고)·아래(메뉴) */
function layoutTitle(){const t=document.querySelector('#title .inner');if(!t||document.getElementById('tTop'))return;
  const lg=t.querySelector('.logo');if(!lg)return;if(!lg.querySelector('span')){const s=document.createElement('span');s.textContent=lg.textContent.trim();lg.textContent='';lg.append(s);}
  const top=document.createElement('div');top.id='tTop';const bot=document.createElement('div');bot.id='tBot';
  const kids=[...t.children];const iL=kids.indexOf(lg);
  // 로고 앞 태그 + 로고 + 바로 다음 설명(.tl) → 위
  kids.slice(0,iL+1).forEach(e=>top.append(e));const tl=t.querySelector('.tag.tl');if(tl)top.append(tl);
  [...t.children].forEach(e=>bot.append(e));
  // 공적·버전은 메뉴 아래로
  ['meritTop','ver'].forEach(id=>{const e=document.getElementById(id);if(e)bot.append(e);});
  t.append(top,bot);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',layoutTitle);else layoutTitle();
setTimeout(layoutTitle,800);

/* ---------------- 캔버스: 9-slice 그리기 ---------------- */
const UI={};['btn_red','btn_wood','btn_stone','hud'].forEach(k=>{const im=new Image();im.src='art/ui/'+k+'.webp';UI[k]=im;});
const ok=im=>im&&im.complete&&im.naturalWidth>0;
function nine(g,im,x,y,w,h,s,d){const iw=im.naturalWidth,ih=im.naturalHeight;const[st,sr,sb,sl]=s,[dt,dr,db,dl]=d;
  const sx=[0,sl,iw-sr,iw],sy=[0,st,ih-sb,ih],dx=[x,x+dl,x+w-dr,x+w],dy=[y,y+dt,y+h-db,y+h];
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){const sw=sx[i+1]-sx[i],sh=sy[j+1]-sy[j],ww=dx[i+1]-dx[i],hh=dy[j+1]-dy[j];if(sw>0&&sh>0&&ww>0&&hh>0)g.drawImage(im,sx[i],sy[j],sw,sh,dx[i],dy[j],ww,hh);}}
window.V40Nine=nine;window.V40UI=UI;

const prevButton=window.button;
window.button=function(id,x,y,w,h,label,sub,opt={}){
  const im=opt.dis?UI.btn_stone:opt.hot?UI.btn_red:UI.btn_wood;
  if(!ok(im))return prevButton.apply(this,arguments);
  BTN.push({id,x,y,w,h,f:opt.f});
  const b=Math.min(9,h*.22),e=Math.min(15,w*.16);
  ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
  nine(ctx,im,x,y,w,h,[30,52,30,52],[b,e,b,e]);ctx.restore();
  if(opt.col&&!opt.dis&&opt.col!=='#d6a94a'&&!opt.hot){ctx.strokeStyle=opt.col;ctx.globalAlpha=.55;ctx.lineWidth=1;rr(ctx,x+3,y+3,w-6,h-6,3);ctx.stroke();ctx.globalAlpha=1;}
  if(G&&G.pressId===id&&performance.now()-G.pressAt<160){ctx.fillStyle='rgba(255,240,200,.28)';rr(ctx,x+2,y+2,w-4,h-4,4);ctx.fill();}
  const big=h>=60,dc=opt.dis?'#c8bba8':'#fff2d8',sc=opt.dis?'#a89a88':'#ffd98a';
  if(big){txt(label,x+w/2,y+h/2+2,20,dc,'center',FB,2);if(sub)txt(sub,x+w/2,y+h/2+22,12,sc,'center',FS,2);}
  else{txt(label,x+w/2,y+(sub?h/2-1:h/2+5),sub?12.5:13.5,dc,'center',FS,2);if(sub)txt(sub,x+w/2,y+h/2+12,9.5,sc,'center',FS,2);}
};

/* 전투 하단 패널 */
if(typeof window.drawHUD==='function'){const o=window.drawHUD;window.drawHUD=function(){
  try{if(ok(UI.hud)&&window.V33L){ctx.save();ctx.globalAlpha=.97;const L=window.V33L;nine(ctx,UI.hud,0,L.panel,W,H-L.panel,[22,22,22,22],[9,9,9,9]);ctx.restore();}}catch(e){}
  return o.apply(this,arguments);};}

/* 결과 창 문장(승리·함락) */
{const c2=document.createElement('style');c2.textContent=`#rTitle.v40w,#rTitle.v40l{width:min(94%,380px);margin:0 auto;display:flex;justify-content:center;box-sizing:border-box;font-size:clamp(20px,6.4vw,32px)!important;line-height:1.1;text-align:center;padding:0 16%}
#rTitle.v40w{aspect-ratio:600/263;background:url(art/ui/res_win.webp) center/100% 100% no-repeat;align-items:flex-end;padding-bottom:11%;color:#fff1c8}
#rTitle.v40l{aspect-ratio:600/251;background:url(art/ui/res_lose.webp) center/100% 100% no-repeat;align-items:center;padding-top:3%;color:#e8d8c0}`;document.head.append(c2);
 let res=null;['defeat','victory'].forEach(fn=>{if(typeof window[fn]!=='function')return;const o=window[fn];window[fn]=function(){res=fn==='victory'?'w':'l';return o.apply(this,arguments);};});
 if(typeof window.showResult==='function'){const o=window.showResult;window.showResult=function(){const r=o.apply(this,arguments);const t=document.getElementById('rTitle');if(t){t.classList.remove('v40w','v40l');if(res)t.classList.add(res==='w'?'v40w':'v40l');}res=null;return r;};}}
})();
