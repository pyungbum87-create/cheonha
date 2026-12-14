const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const errs=[];const out=process.argv[2]||'shots';require('fs').mkdirSync(out,{recursive:true});
for(const lang of (process.argv[3]||'ko,zh,en').split(',')){const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true});
 p.on('pageerror',e=>errs.push(lang+' '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(lang+' '+m.text())});
 if(lang==='zh')await p.addInitScript(()=>{window.__hangul=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,...a){if(/[가-힣]/.test(s))window.__hangul.push(String(s));return f.call(this,s,...a)}});
 await p.goto('file://'+process.cwd()+'/web/index.html?debug=1&lang='+lang);await p.waitForTimeout(1200);
 const D=(f,a)=>p.evaluate(f,a),S=async(n,w)=>{await p.waitForTimeout(w||250);await p.screenshot({path:`${out}/${lang}_${n}.png`})};
 const s=Math.min(390/750,844/1334),oy=(844-1334*s)/2,X=x=>x*s,Y=y=>oy+y*s;
 await D(()=>__bepaDebug.enter());await S('01_story');
 await D(()=>{__bepaDebug.set({story:1});__bepaDebug.startStage(1)});await S('02_tut_dialog',400);
 await D(()=>__bepaDebug.clearDlg());await S('03_tut_board');
 await p.mouse.click(X(60+5*105+52),Y(250+2*105+52));await S('04_tut_after',500);
 await D(()=>__bepaDebug.clearDlg());
 await D(()=>{__bepaDebug.set({tips:{multi:1,glow:1,intr:1,stuck:1,bad:1}});__bepaDebug.startStage(12)});await S('05_stage12',1800);
 // 묶음 조각 고르고 돌리기 → 끌기
 const pcs=await D(()=>__bepaDebug.st.tray.map(p=>p&&p.cells.length));const ms=pcs.findIndex(n=>n>1);
 if(ms>=0){const tx=[160,375,590][ms];await p.mouse.click(X(tx),Y(1045));await p.mouse.click(X(tx),Y(1045));await S('06_rotated',150)}
 const m=await D(()=>{const d=__bepaDebug,st=d.st;for(let s=0;s<3;s++){const pc=st.tray[s];if(!pc)continue;const a=d.Core.anchors(st.g,pc);if(a.length){const w=Math.max(...pc.cells.map(q=>q.c))+1,h=Math.max(...pc.cells.map(q=>q.r))+1;return{s,a:a[0],w,h}}}});
 if(m){const tx=[160,375,590][m.s],r=Math.floor(m.a/6),c=m.a%6,cx=60+c*105+(m.w)*105/2,cy=250+r*105+(m.h)*105/2+120;
  await p.mouse.move(X(tx),Y(1045));await p.mouse.down();for(let k=1;k<=8;k++)await p.mouse.move(X(tx+(cx-tx)*k/8),Y(1045+(cy-1045)*k/8));await S('07_drag',100);await p.mouse.up();
  console.log(lang,'drag placed:',await D(()=>__bepaDebug.st.turn)===1?'OK':'FAIL')}
 await D(()=>__bepaDebug.bot(6));await S('08_midgame',500);
 await D(()=>{const st=__bepaDebug.st;__bepaDebug.forceIntr();__bepaDebug.bot(1)});await S('09_crow',400);
 await D(()=>{__bepaDebug.st.moves=0;__bepaDebug.ov2('out');__bepaDebug.st.revT=performance.now()/1000});await S('10_outmoves',300);
 await D(()=>{__bepaDebug.ov2(null);__bepaDebug.fail()});await S('11_fail',600);
 await D(()=>{__bepaDebug.startStage(12);__bepaDebug.st.moves=9;__bepaDebug.win()});await S('12_win',1500);
 await D(()=>__bepaDebug.lv(19));await S('13_lvstart_hard',300);
 await D(()=>{__bepaDebug.lv(0);__bepaDebug.set({stage:23,stars:{1:3,2:3,3:2,4:3,5:1,6:2,7:3,8:3,9:1,10:2,11:3,12:2,13:3,14:3,15:2,16:1,17:3,18:2,19:1,20:3,21:2,22:3},coins:1500});__bepaDebug.go('map')});await S('14_map',300);
 await D(()=>__bepaDebug.go('home'));await S('15_home',300);
 await D(()=>__bepaDebug.go('shop'));await S('16_shop',300);
 await D(()=>{__bepaDebug.startGame('endless')});await D(()=>__bepaDebug.bot(25));await S('17_endless',500);
 await D(()=>__bepaDebug.finish());await S('18_result',1200);
 await D(()=>{__bepaDebug.go('guide')});await S('19_guide');
 if(lang==='zh')console.log('hangul drawn in zh:',[...new Set(await D(()=>window.__hangul))].filter(x=>!/한국어/.test(x)));
 await p.close()}
console.log('errors:',errs.slice(0,8));await b.close()})();
