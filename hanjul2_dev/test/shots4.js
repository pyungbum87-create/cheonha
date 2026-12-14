const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const errs=[];const out='shots';
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true});p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/web/index.html?debug=1&lang=ko');await p.waitForTimeout(1200);
const D=(f,a)=>p.evaluate(f,a),S=async(n,w)=>{await p.waitForTimeout(w||300);await p.screenshot({path:`${out}/x_${n}.png`})};
for(const lv of [0,4,7,10]){await D(l=>{__bepaDebug.set({story:1,tut:1,shopLv:l,coins:50});__bepaDebug.go('shop')},lv);await S('shop'+lv,400)}
await D(()=>{__bepaDebug.set({stage:20,stars:{1:3,2:2}});window.__mp=1;__bepaDebug.go('map')});await S('map',400);
await D(()=>{__bepaDebug.set({tips:{t2:1,t3:1,multi:1,glow:1,intr:1,stuck:1,bad:1,dead:1,mark:1}});__bepaDebug.startStage(14);__bepaDebug.clearDlg();
 for(let i=0;i<60;i++){__bepaDebug.clearDlg();if(__bepaDebug.st.intr)break;__bepaDebug.bot(1)}});await S('intr',200);
console.log('errors',errs);await b.close()})();
